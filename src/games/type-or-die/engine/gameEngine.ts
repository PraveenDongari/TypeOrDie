import {
  DANGER_ZONE_HEIGHT,
  DIFFICULTY_MAP,
  MODE_MAP,
  REFERENCE_ARENA_HEIGHT,
  THEME_MAP,
} from '../config/constants';
import type {
  Difficulty,
  FallingWord,
  FloatingText,
  GameMode,
  GameState,
  HudSnapshot,
  Particle,
  ThemeId,
  ThemePalette,
  WordKind,
} from '../config/types';
import { WordGenerator } from '../word-generator/wordGenerator';
import { audioEngine } from './audioEngine';
import {
  calculateAccuracy,
  calculateWordScore,
  calculateWpm,
  getComboMultiplier,
} from '../../../services/scoreService';
import { getTodayDateKey } from '../../../services/storageService';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onGameOver: (snapshot: HudSnapshot) => void;
  onInputSync: (value: string) => void;
  onErrorPulse: () => void;
}

export class TypeOrDieEngine {
  public state: GameState = 'HOME';
  public mode: GameMode = 'classic';
  public difficulty: Difficulty = 'normal';
  public theme: ThemePalette = THEME_MAP.obsidian;

  public words: FallingWord[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public shakeTime = 0;
  public shakeIntensity = 0;
  public dangerFlash = 0;

  private canvasWidth = 800;
  private canvasHeight = REFERENCE_ARENA_HEIGHT;
  private generator = new WordGenerator();
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private hudEmitAccum = 0;

  private nextWordId = 1;
  private nextTextId = 1;

  private score = 0;
  private lives = 3;
  private maxLives = 5;
  private combo = 0;
  private highestCombo = 0;
  private wordsCompleted = 0;
  private wordsMissed = 0;
  private correctChars = 0;
  private incorrectChars = 0;
  private elapsedSeconds = 0;
  private spawnTimerMs = 0;
  private wordsSinceSpecial = 0;
  private wordsSinceLastBoss = 0;
  private bossesDefeated = 0;
  private usedBossPhrases = new Set<string>();
  private streakBanner: string | null = null;
  private streakBannerTimer = 0;
  private rewardedLifeUsed = false;

  private lockedWordId: number | null = null;
  private activeTyped = '';
  private errorFlashTimer = 0;

  constructor(callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
  }

  public setTheme(themeId: ThemeId): void {
    this.theme = THEME_MAP[themeId] ?? THEME_MAP.obsidian;
  }

  public setViewport(width: number, height: number): void {
    const prevHeight = this.canvasHeight;
    this.canvasWidth = Math.max(260, width);
    this.canvasHeight = Math.max(300, height);
    // Rescale existing Y positions gracefully when resizing
    if (prevHeight > 0 && Math.abs(prevHeight - this.canvasHeight) > 2) {
      const ratio = this.canvasHeight / prevHeight;
      for (const w of this.words) {
        w.y *= ratio;
      }
    }
  }

  public start(mode: GameMode, difficulty: Difficulty): void {
    this.stopLoop();
    this.mode = mode;
    this.difficulty = difficulty;
    const modeCfg = MODE_MAP[mode];

    this.generator = new WordGenerator(modeCfg.isDaily ? getTodayDateKey() : undefined);
    this.words = [];
    this.particles = [];
    this.floatingTexts = [];
    this.usedBossPhrases.clear();

    this.score = 0;
    this.lives = modeCfg.startingLives;
    this.maxLives = modeCfg.maxLives;
    this.combo = 0;
    this.highestCombo = 0;
    this.wordsCompleted = 0;
    this.wordsMissed = 0;
    this.correctChars = 0;
    this.incorrectChars = 0;
    this.elapsedSeconds = 0;
    this.spawnTimerMs = 250;
    this.wordsSinceSpecial = 0;
    this.wordsSinceLastBoss = 0;
    this.bossesDefeated = 0;
    this.streakBanner = null;
    this.streakBannerTimer = 0;
    this.rewardedLifeUsed = false;
    this.lockedWordId = null;
    this.activeTyped = '';
    this.errorFlashTimer = 0;
    this.shakeTime = 0;
    this.dangerFlash = 0;

    this.state = 'PLAYING';
    this.callbacks.onInputSync('');

    // Immediately spawn the opening word so gameplay starts with zero dead air
    this.spawnWord('normal');
    this.emitHud();
    this.startLoop();
  }

  public pause(): void {
    if (this.state !== 'PLAYING') return;
    this.state = 'PAUSED';
    this.stopLoop();
    this.emitHud();
  }

  public resume(): void {
    if (this.state !== 'PAUSED') return;
    this.state = 'PLAYING';
    this.lastTimestamp = performance.now();
    this.emitHud();
    this.startLoop();
  }

  public grantRewardedExtraLife(): boolean {
    if (this.state !== 'GAME_OVER' || this.rewardedLifeUsed) return false;
    this.rewardedLifeUsed = true;
    this.lives = 1;
    // Clear words that already entered the bottom 38% so the player gets a fair recovery window
    const safeCutoff = (this.canvasHeight - DANGER_ZONE_HEIGHT) * 0.62;
    this.words = this.words.filter((w) => w.kind === 'boss' ? false : w.y < safeCutoff);
    this.lockedWordId = null;
    this.activeTyped = '';
    this.callbacks.onInputSync('');
    this.spawnWord('normal');
    this.state = 'PLAYING';
    this.lastTimestamp = performance.now();
    audioEngine.playHeartGain();
    this.spawnFloatingText(
      this.canvasWidth / 2,
      this.canvasHeight * 0.35,
      '+1 EXTRA LIFE',
      this.theme.good,
      1.25,
    );
    this.emitHud();
    this.startLoop();
    return true;
  }

  public stop(): void {
    this.stopLoop();
    this.state = 'HOME';
    this.words = [];
    this.particles = [];
    this.floatingTexts = [];
    this.lockedWordId = null;
    this.activeTyped = '';
  }

  public destroy(): void {
    this.stopLoop();
  }

  private getWave(): number {
    return 1 + Math.floor(this.wordsCompleted / 8);
  }

  private getActiveBoss(): FallingWord | undefined {
    return this.words.find((w) => w.kind === 'boss');
  }

  public getLockedWord(): FallingWord | undefined {
    if (this.lockedWordId === null) return undefined;
    return this.words.find((w) => w.id === this.lockedWordId);
  }

  public selectWordById(id: number): boolean {
    if (this.state !== 'PLAYING') return false;
    const exists = this.words.find((w) => w.id === id);
    if (!exists) return false;
    this.lockedWordId = exists.id;
    this.activeTyped = '';
    this.errorFlashTimer = 0;
    this.callbacks.onInputSync('');
    this.emitHud();
    return true;
  }

  public clearSelection(): void {
    if (this.state !== 'PLAYING') return;
    this.lockedWordId = null;
    this.activeTyped = '';
    this.errorFlashTimer = 0;
    this.callbacks.onInputSync('');
    this.emitHud();
  }

  public appendText(chunk: string): void {
    if (this.state !== 'PLAYING') return;
    this.handleInput(this.activeTyped + chunk);
  }

  public handleInput(rawNext: string): void {
    if (this.state !== 'PLAYING') return;

    const prev = this.activeTyped;
    // Allow Space to cancel/switch target when not typing a boss sentence
    const lockedBefore = this.getLockedWord();
    if (
      rawNext.length > prev.length &&
      rawNext.endsWith(' ') &&
      lockedBefore &&
      lockedBefore.kind !== 'boss'
    ) {
      this.clearSelection();
      return;
    }

    // Normalize lowercase and trim leading whitespace
    const normalized = rawNext.toLowerCase().replace(/^\s+/, '');

    if (normalized.length === 0) {
      this.activeTyped = '';
      this.lockedWordId = null;
      this.callbacks.onInputSync('');
      this.emitHud();
      return;
    }

    // Backspace handling
    if (normalized.length < prev.length) {
      this.activeTyped = normalized;
      if (this.activeTyped.length === 0) {
        this.lockedWordId = null;
      } else {
        const locked = this.getLockedWord();
        if (!locked || !locked.text.startsWith(this.activeTyped)) {
          this.lockedWordId = this.findBestMatchId(this.activeTyped);
        }
      }
      this.callbacks.onInputSync(this.activeTyped);
      this.emitHud();
      return;
    }

    // Character(s) added — check locked target first, else find best falling match
    let target = this.getLockedWord();
    if (!target || !target.text.startsWith(normalized)) {
      const candidateId = this.findBestMatchId(normalized);
      const matched = candidateId !== null ? this.words.find((w) => w.id === candidateId) : undefined;
      if (matched) {
        target = matched;
        this.lockedWordId = matched.id;
      } else {
        // Mismatch: penalize accuracy cleanly without losing flow
        this.incorrectChars += Math.max(1, normalized.length - prev.length);
        this.errorFlashTimer = 0.22;
        audioEngine.playError();
        this.callbacks.onErrorPulse();
        // Revert input to last valid prefix so players can recover effortlessly
        this.callbacks.onInputSync(prev);
        this.emitHud();
        return;
      }
    }

    const addedChars = Math.max(0, normalized.length - prev.length);
    this.correctChars += addedChars;
    this.activeTyped = normalized;
    this.errorFlashTimer = 0;

    if (target.text === this.activeTyped) {
      this.completeWord(target);
      this.activeTyped = '';
      this.lockedWordId = null;
      this.callbacks.onInputSync('');
    } else {
      audioEngine.playKeyTick();
      this.callbacks.onInputSync(this.activeTyped);
    }

    this.emitHud();
  }

  private findBestMatchId(prefix: string): number | null {
    const matches = this.words.filter((w) => w.text.startsWith(prefix));
    if (matches.length === 0) return null;
    // Always prioritize the word closest to the danger zone (highest Y)
    matches.sort((a, b) => b.y - a.y);
    return matches[0].id;
  }

  private completeWord(word: FallingWord): void {
    const pxX = word.x * this.canvasWidth;
    const dangerY = this.canvasHeight - DANGER_ZONE_HEIGHT;
    const normalizedY = Math.max(0, Math.min(1, word.y / Math.max(1, dangerY)));

    if (word.kind === 'boss') {
      const remainingHp = (word.bossHp ?? 1) - 1;
      const breakdown = calculateWordScore(
        word.text,
        'boss',
        this.combo,
        this.difficulty,
        normalizedY,
      );
      this.combo += 1;
      this.highestCombo = Math.max(this.highestCombo, this.combo);
      this.wordsCompleted += 1;
      this.score += breakdown.totalPoints;

      this.spawnBurst(pxX, word.y, this.theme.accent, 22);

      if (remainingHp <= 0) {
        // Boss defeated!
        this.bossesDefeated += 1;
        this.score += Math.round(400 * DIFFICULTY_MAP[this.difficulty].scoreMultiplier);
        this.words = this.words.filter((w) => w.id !== word.id);
        this.triggerShake(7, 0.35);
        this.spawnBurst(pxX, word.y, this.theme.warn, 42);
        this.spawnFloatingText(
          pxX,
          word.y - 14,
          `BOSS DEFEATED +${breakdown.totalPoints + Math.round(400 * DIFFICULTY_MAP[this.difficulty].scoreMultiplier)}`,
          this.theme.warn,
          1.2,
        );
        if (MODE_MAP[this.mode].usesLives && this.lives < this.maxLives) {
          this.lives += 1;
          this.spawnFloatingText(pxX, word.y + 18, '+1 LIFE', this.theme.good, 1.0);
        }
        this.wordsSinceLastBoss = 0;
        this.streakBanner = `Boss ${this.bossesDefeated} defeated`;
        this.streakBannerTimer = 2.4;
        this.spawnTimerMs = 950;
        audioEngine.playBossDefeat();
      } else {
        // Advance boss to next phrase phase & nudge upward slightly for crisp feedback
        word.bossHp = remainingHp;
        word.text = this.generator.pickBossPhrase(this.difficulty, this.usedBossPhrases);
        word.y = Math.max(58, word.y - 42);
        word.hitFlash = 0.28;
        this.triggerShake(4, 0.16);
        this.spawnFloatingText(
          pxX,
          word.y - 10,
          `SHIELD BREAK +${breakdown.totalPoints}`,
          this.theme.accent,
          1.05,
        );
        audioEngine.playWordClear(this.combo + 3, true);
      }
      return;
    }

    // Standard, bonus, or heart word destroyed
    this.words = this.words.filter((w) => w.id !== word.id);
    this.combo += 1;
    this.highestCombo = Math.max(this.highestCombo, this.combo);
    this.wordsCompleted += 1;
    this.wordsSinceLastBoss += 1;

    const breakdown = calculateWordScore(
      word.text,
      word.kind,
      this.combo,
      this.difficulty,
      normalizedY,
    );
    this.score += breakdown.totalPoints;

    let burstColor = this.theme.good;
    if (word.kind === 'bonus') burstColor = this.theme.warn;
    if (word.kind === 'heart') burstColor = '#f45b69';

    this.spawnBurst(pxX, word.y, burstColor, word.kind === 'bonus' ? 24 : 15);
    this.spawnFloatingText(
      pxX,
      word.y,
      breakdown.speedBonus > 0
        ? `+${breakdown.totalPoints} FAST`
        : `+${breakdown.totalPoints}`,
      burstColor,
      word.kind === 'bonus' ? 1.15 : 1.0,
    );

    if (word.kind === 'heart' && MODE_MAP[this.mode].usesLives) {
      if (this.lives < this.maxLives) {
        this.lives += 1;
        this.spawnFloatingText(pxX, word.y - 22, '+1 LIFE', this.theme.good, 1.05);
      } else {
        this.score += 150;
        this.spawnFloatingText(pxX, word.y - 22, 'MAX +150', this.theme.good, 1.0);
      }
      audioEngine.playHeartGain();
    } else {
      audioEngine.playWordClear(this.combo, word.kind === 'bonus');
    }

    // Streak milestone celebrations
    if (this.combo > 0 && this.combo % 10 === 0) {
      const mult = getComboMultiplier(this.combo);
      const bonus = 100 * mult;
      this.score += bonus;
      this.streakBanner = `${this.combo} streak · +${bonus} bonus`;
      this.streakBannerTimer = 2.0;
      this.spawnFloatingText(
        this.canvasWidth / 2,
        this.canvasHeight * 0.22,
        `${this.combo}x STREAK +${bonus}`,
        this.theme.warn,
        1.18,
      );
    }

    // Extra breathing room when screen becomes empty
    if (this.words.length === 0) {
      this.spawnTimerMs = Math.min(this.spawnTimerMs, 260);
    }
  }

  private spawnWord(forcedKind?: WordKind): void {
    const modeCfg = MODE_MAP[this.mode];
    const diffCfg = DIFFICULTY_MAP[this.difficulty];
    const wave = this.getWave();

    if (forcedKind === 'boss') {
      const maxHp = diffCfg.bossPhases;
      const bossNumber = this.bossesDefeated + 1;
      const phrase = this.generator.pickBossPhrase(this.difficulty, this.usedBossPhrases);
      const speedScale = this.canvasHeight / REFERENCE_ARENA_HEIGHT;
      const bossSpeed = Math.min(28, 12 + wave * 1.4) * speedScale;
      const boss: FallingWord = {
        id: this.nextWordId++,
        text: phrase,
        kind: 'boss',
        x: 0.5,
        y: 52,
        speed: bossSpeed,
        spawnedAt: this.elapsedSeconds * 1000,
        bossName: this.generator.pickBossName(bossNumber),
        bossHp: maxHp,
        bossMaxHp: maxHp,
      };
      this.words.push(boss);
      this.streakBanner = `Boss incoming: ${boss.bossName}`;
      this.streakBannerTimer = 2.4;
      audioEngine.playBossAppear();
      return;
    }

    const activeTexts = new Set(this.words.map((w) => w.text));
    const activeFirst = new Set(this.words.map((w) => w.text[0]));
    const canSpawnHeart = modeCfg.usesLives && this.lives < this.maxLives;
    const kind = forcedKind ?? this.generator.pickNextKind(wave, canSpawnHeart, this.wordsSinceSpecial);

    if (kind === 'normal') {
      this.wordsSinceSpecial += 1;
    } else {
      this.wordsSinceSpecial = 0;
    }

    const text = this.generator.pickWord(this.difficulty, wave, activeTexts, activeFirst, kind);
    const speedScale = this.canvasHeight / REFERENCE_ARENA_HEIGHT;
    const baseSpeed = Math.min(
      diffCfg.maxSpeed,
      diffCfg.baseSpeed + (wave - 1) * diffCfg.speedIncrement,
    );
    const jitter = 0.9 + this.generator.random() * 0.24;
    const speed = baseSpeed * jitter * (kind === 'bonus' ? 1.18 : 1) * speedScale;

    // Pick horizontal slot that avoids overlapping recent top words
    const padX = this.canvasWidth < 480 ? 0.2 : 0.14;
    let chosenX = padX + this.generator.random() * (1 - padX * 2);
    const topWords = this.words.filter((w) => w.y < 140);
    for (let attempt = 0; attempt < 6; attempt++) {
      const candidate = padX + this.generator.random() * (1 - padX * 2);
      const tooClose = topWords.some((w) => Math.abs(w.x - candidate) < 0.22);
      if (!tooClose) {
        chosenX = candidate;
        break;
      }
    }

    this.words.push({
      id: this.nextWordId++,
      text,
      kind,
      x: chosenX,
      y: 28,
      speed,
      spawnedAt: this.elapsedSeconds * 1000,
    });
  }

  private startLoop(): void {
    this.stopLoop();
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      if (this.state !== 'PLAYING') return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
      this.lastTimestamp = now;
      this.update(dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private update(dt: number): void {
    const modeCfg = MODE_MAP[this.mode];
    const diffCfg = DIFFICULTY_MAP[this.difficulty];
    const dangerY = this.canvasHeight - DANGER_ZONE_HEIGHT;

    this.elapsedSeconds += dt;

    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.dangerFlash > 0) this.dangerFlash = Math.max(0, this.dangerFlash - dt * 2.5);
    if (this.errorFlashTimer > 0) this.errorFlashTimer = Math.max(0, this.errorFlashTimer - dt);
    if (this.streakBannerTimer > 0) {
      this.streakBannerTimer -= dt;
      if (this.streakBannerTimer <= 0) {
        this.streakBanner = null;
      }
    }

    // Time limit check (Time Attack / Daily)
    if (modeCfg.timeLimitSeconds !== null && this.elapsedSeconds >= modeCfg.timeLimitSeconds) {
      this.elapsedSeconds = modeCfg.timeLimitSeconds;
      this.triggerGameOver();
      return;
    }

    // Spawner logic
    const bossActive = Boolean(this.getActiveBoss());
    const shouldSpawnBoss =
      modeCfg.hasBosses &&
      !bossActive &&
      this.wordsSinceLastBoss >= 10 &&
      this.words.length === 0;

    if (shouldSpawnBoss) {
      this.spawnWord('boss');
    } else if (!bossActive) {
      this.spawnTimerMs -= dt * 1000;
      const bossSoon = modeCfg.hasBosses && this.wordsSinceLastBoss >= 10;
      const maxConcurrent = Math.min(
        diffCfg.maxConcurrent + Math.floor(this.getWave() / 3),
        10,
      );
      if (this.spawnTimerMs <= 0 && !bossSoon && this.words.length < maxConcurrent) {
        this.spawnWord();
        const nextInterval = Math.max(
          diffCfg.minSpawnMs,
          diffCfg.baseSpawnMs - this.wordsCompleted * diffCfg.spawnDecayMs,
        );
        this.spawnTimerMs = nextInterval * (0.88 + this.generator.random() * 0.24);
      }
    }

    // Move falling words & check danger zone impact
    const survivors: FallingWord[] = [];
    for (const word of this.words) {
      word.y += word.speed * dt;
      if (word.hitFlash && word.hitFlash > 0) {
        word.hitFlash = Math.max(0, word.hitFlash - dt);
      }

      if (word.y >= dangerY) {
        this.wordsMissed += 1;
        this.combo = 0;
        if (this.lockedWordId === word.id) {
          this.lockedWordId = null;
          this.activeTyped = '';
          this.callbacks.onInputSync('');
        }

        const pxX = word.x * this.canvasWidth;
        this.spawnBurst(pxX, dangerY, this.theme.danger, 18);
        this.dangerFlash = 0.85;
        this.triggerShake(6, 0.22);

        if (modeCfg.usesLives) {
          const damage = word.kind === 'boss' ? Math.max(1, this.lives) : 1;
          this.lives = Math.max(0, this.lives - damage);
          this.spawnFloatingText(pxX, dangerY - 18, word.kind === 'boss' ? 'BREACH!' : '-1 LIFE', this.theme.danger, 1.15);
          audioEngine.playLifeLost();
          if (this.lives <= 0) {
            this.words = survivors;
            this.triggerGameOver();
            return;
          }
        } else {
          // Time Attack: missing a word breaks combo without ending the round
          this.spawnFloatingText(pxX, dangerY - 18, 'MISS', this.theme.danger, 1.0);
          audioEngine.playError();
        }
      } else {
        survivors.push(word);
      }
    }
    this.words = survivors;

    // Update particles
    const nextParticles: Particle[] = [];
    for (const p of this.particles) {
      p.life += dt;
      if (p.life < p.maxLife) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 190 * dt;
        p.alpha = 1 - p.life / p.maxLife;
        nextParticles.push(p);
      }
    }
    this.particles = nextParticles;

    // Update floating score texts
    const nextTexts: FloatingText[] = [];
    for (const t of this.floatingTexts) {
      t.life += dt;
      if (t.life < t.maxLife) {
        t.y += t.vy * dt;
        t.alpha = Math.max(0, 1 - t.life / t.maxLife);
        nextTexts.push(t);
      }
    }
    this.floatingTexts = nextTexts;

    // Throttled HUD updates (~12 Hz) for silky React rendering
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private triggerGameOver(): void {
    this.state = 'GAME_OVER';
    this.stopLoop();
    audioEngine.playGameOver();
    const snapshot = this.buildHudSnapshot();
    this.callbacks.onHudUpdate(snapshot);
    this.callbacks.onGameOver(snapshot);
  }

  private triggerShake(intensity: number, duration: number): void {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    this.shakeIntensity = intensity;
    this.shakeTime = duration;
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 70 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 2.5 + Math.random() * 3.5,
        color,
        alpha: 1,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.25,
      });
    }
  }

  private spawnFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    scale = 1,
  ): void {
    this.floatingTexts.push({
      id: this.nextTextId++,
      x: Math.max(64, Math.min(this.canvasWidth - 64, x)),
      y,
      text,
      color,
      alpha: 1,
      vy: -42,
      life: 0,
      maxLife: 0.9,
      scale,
    });
  }

  public getActiveTyped(): string {
    return this.activeTyped;
  }

  public hasErrorFlash(): boolean {
    return this.errorFlashTimer > 0;
  }

  public buildHudSnapshot(): HudSnapshot {
    const modeCfg = MODE_MAP[this.mode];
    const boss = this.getActiveBoss();
    const locked = this.getLockedWord();
    const timeRemaining =
      modeCfg.timeLimitSeconds !== null
        ? Math.max(0, modeCfg.timeLimitSeconds - this.elapsedSeconds)
        : null;

    return {
      score: this.score,
      lives: this.lives,
      maxLives: this.maxLives,
      combo: this.combo,
      highestCombo: this.highestCombo,
      multiplier: getComboMultiplier(this.combo),
      wordsCompleted: this.wordsCompleted,
      wordsMissed: this.wordsMissed,
      correctChars: this.correctChars,
      incorrectChars: this.incorrectChars,
      wpm: calculateWpm(this.correctChars, this.elapsedSeconds),
      accuracy: calculateAccuracy(this.correctChars, this.incorrectChars),
      elapsedSeconds: this.elapsedSeconds,
      timeRemaining,
      wave: this.getWave(),
      bossActive: Boolean(boss),
      bossName: boss?.bossName ?? null,
      bossHp: boss?.bossHp ?? 0,
      bossMaxHp: boss?.bossMaxHp ?? 0,
      bossesDefeated: this.bossesDefeated,
      activeWordText: locked?.text ?? null,
      activeTyped: this.activeTyped,
      hasError: this.errorFlashTimer > 0,
      muted: audioEngine.isMuted(),
      rewardedLifeUsed: this.rewardedLifeUsed,
      streakBanner: this.streakBanner,
    };
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate(this.buildHudSnapshot());
  }
}
