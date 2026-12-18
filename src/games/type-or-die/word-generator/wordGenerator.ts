import { BOSS_NAMES, BOSS_PHRASES_BY_DIFFICULTY } from '../../../data/sentences';
import { BONUS_WORDS, HEART_WORDS, WORDS_BY_DIFFICULTY } from '../../../data/words';
import { DIFFICULTY_MAP } from '../config/constants';
import type { Difficulty, WordKind } from '../config/types';

function hashString(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class WordGenerator {
  private rng: () => number;
  private recentWords: string[] = [];
  private maxRecent = 24;

  constructor(dailySeed?: string) {
    if (dailySeed) {
      this.rng = createMulberry32(hashString(`type-or-die:${dailySeed}`));
    } else {
      this.rng = Math.random;
    }
  }

  public random(): number {
    return this.rng();
  }

  public pickWord(
    difficulty: Difficulty,
    wave: number,
    activeWords: Set<string>,
    activeFirstChars: Set<string>,
    kind: WordKind,
  ): string {
    let pool: string[];
    if (kind === 'bonus') {
      pool = BONUS_WORDS;
    } else if (kind === 'heart') {
      pool = HEART_WORDS;
    } else {
      // Slightly broaden vocabulary as waves climb so progression feels fresh
      pool = [...WORDS_BY_DIFFICULTY[difficulty]];
      if (difficulty === 'beginner' && wave >= 4) {
        pool = [...pool, ...WORDS_BY_DIFFICULTY.easy.slice(0, 30)];
      } else if (difficulty === 'easy' && wave >= 5) {
        pool = [...pool, ...WORDS_BY_DIFFICULTY.normal.slice(0, 30)];
      } else if (difficulty === 'normal' && wave >= 5) {
        pool = [...pool, ...WORDS_BY_DIFFICULTY.hard.slice(0, 30)];
      } else if (difficulty === 'hard' && wave >= 5) {
        pool = [...pool, ...WORDS_BY_DIFFICULTY.expert.slice(0, 25)];
      }
    }

    const preferUniqueFirst = DIFFICULTY_MAP[difficulty].preferUniqueFirstChar && kind === 'normal';

    const available = pool.filter((w) => !activeWords.has(w) && !this.recentWords.includes(w));
    const fallback = pool.filter((w) => !activeWords.has(w));
    let candidates = available.length > 0 ? available : fallback.length > 0 ? fallback : pool;

    if (preferUniqueFirst) {
      const uniqueFirst = candidates.filter((w) => !activeFirstChars.has(w[0]));
      if (uniqueFirst.length > 0) {
        candidates = uniqueFirst;
      }
    }

    const chosen = candidates[Math.floor(this.rng() * candidates.length)];
    this.recentWords.push(chosen);
    if (this.recentWords.length > this.maxRecent) {
      this.recentWords.shift();
    }
    return chosen;
  }

  public pickBossName(bossNumber: number): string {
    return BOSS_NAMES[(bossNumber - 1) % BOSS_NAMES.length];
  }

  public pickBossPhrase(difficulty: Difficulty, usedPhrases: Set<string>): string {
    const pool = BOSS_PHRASES_BY_DIFFICULTY[difficulty];
    const unused = pool.filter((p) => !usedPhrases.has(p));
    const list = unused.length > 0 ? unused : pool;
    const chosen = list[Math.floor(this.rng() * list.length)];
    usedPhrases.add(chosen);
    return chosen;
  }

  public pickNextKind(
    wave: number,
    canSpawnHeart: boolean,
    wordsSinceSpecial: number,
  ): WordKind {
    if (wordsSinceSpecial < 4) return 'normal';
    const roll = this.rng();
    if (canSpawnHeart && roll < 0.08) return 'heart';
    if (roll < (wave >= 2 ? 0.16 : 0.11)) return 'bonus';
    return 'normal';
  }
}
