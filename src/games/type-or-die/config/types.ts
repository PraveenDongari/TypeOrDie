export type GameState = 'HOME' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type GameMode =
  | 'classic'
  | 'time-attack'
  | 'endless'
  | 'boss'
  | 'daily';

export type Difficulty = 'beginner' | 'easy' | 'normal' | 'hard' | 'expert';

export type ThemeId = 'obsidian' | 'paper' | 'amber' | 'forest' | 'cobalt';

export type WordKind = 'normal' | 'bonus' | 'heart' | 'boss';

export interface FallingWord {
  id: number;
  text: string;
  kind: WordKind;
  /** X center normalized in [0..1] of arena width */
  x: number;
  /** Y center in pixels relative to arena height */
  y: number;
  /** Fall speed in pixels per second (at current reference height) */
  speed: number;
  /** Spawn timestamp (game elapsed ms) */
  spawnedAt: number;
  /** For boss enemies: remaining HP phases and display name */
  bossName?: string;
  bossHp?: number;
  bossMaxHp?: number;
  /** Visual width cache */
  locked?: boolean;
  hitFlash?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
  vy: number;
  life: number;
  maxLife: number;
  scale: number;
}

export interface HudSnapshot {
  score: number;
  lives: number;
  maxLives: number;
  combo: number;
  highestCombo: number;
  multiplier: number;
  wordsCompleted: number;
  wordsMissed: number;
  correctChars: number;
  incorrectChars: number;
  wpm: number;
  accuracy: number;
  elapsedSeconds: number;
  timeRemaining: number | null;
  wave: number;
  bossActive: boolean;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossesDefeated: number;
  activeWordText: string | null;
  activeTyped: string;
  hasError: boolean;
  muted: boolean;
  rewardedLifeUsed: boolean;
  streakBanner: string | null;
}

export interface RoundResult {
  mode: GameMode;
  difficulty: Difficulty;
  dateKey: string;
  score: number;
  wpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  wordsCompleted: number;
  wordsMissed: number;
  longestCombo: number;
  elapsedSeconds: number;
  bossesDefeated: number;
  previousBestScore: number;
  previousBestWpm: number;
  isNewBestScore: boolean;
  isNewBestWpm: boolean;
  newlyUnlockedAchievements: string[];
  newlyUnlockedThemes: ThemeId[];
  rewardedLifeUsed: boolean;
}

export interface ModeRecord {
  bestScore: number;
  bestWpm: number;
  bestAccuracy: number;
  bestCombo: number;
  bestWords: number;
  gamesPlayed: number;
}

export interface DailyRecord {
  dateKey: string;
  score: number;
  wpm: number;
  accuracy: number;
  wordsCompleted: number;
  completedAt: string;
}

export interface PlayerProgress {
  version: number;
  bestScore: number;
  bestWpm: number;
  bestAccuracy: number;
  bestCombo: number;
  totalWordsCompleted: number;
  totalGamesPlayed: number;
  totalBossesDefeated: number;
  totalPlayTimeSeconds: number;
  bestSurvivalSeconds: number;
  modeRecords: Record<string, ModeRecord>;
  dailyRecords: Record<string, DailyRecord>;
  achievements: string[];
  unlockedThemes: ThemeId[];
  selectedTheme: ThemeId;
  selectedMode: GameMode;
  selectedDifficulty: Difficulty;
  muted: boolean;
}

export interface ThemePalette {
  id: ThemeId;
  name: string;
  unlockLabel: string;
  bg: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  accentHover: string;
  accentInk: string;
  good: string;
  warn: string;
  danger: string;
  canvasGrid: string;
  dangerZone: string;
  wordBg: string;
  wordBorder: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  check: (progress: PlayerProgress, lastRound: RoundResult) => boolean;
}

export interface ModeConfig {
  id: GameMode;
  label: string;
  shortDesc: string;
  startingLives: number;
  maxLives: number;
  timeLimitSeconds: number | null;
  hasBosses: boolean;
  isDaily: boolean;
  usesLives: boolean;
}

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  shortDesc: string;
  baseSpeed: number; // px/sec on a 560px reference arena
  speedIncrement: number; // per wave
  maxSpeed: number;
  baseSpawnMs: number;
  minSpawnMs: number;
  spawnDecayMs: number; // per word completed
  maxConcurrent: number;
  scoreMultiplier: number;
  preferUniqueFirstChar: boolean;
  bossPhases: number;
}
