import { DIFFICULTY_MAP } from '../games/type-or-die/config/constants';
import type { Difficulty, WordKind } from '../games/type-or-die/config/types';

/** Standard typing convention: 5 characters = 1 word */
export function calculateWpm(correctChars: number, elapsedSeconds: number): number {
  if (elapsedSeconds < 1 || correctChars <= 0) return 0;
  const minutes = elapsedSeconds / 60;
  return Math.round((correctChars / 5) / minutes);
}

export function calculateAccuracy(correctChars: number, incorrectChars: number): number {
  const total = correctChars + incorrectChars;
  if (total === 0) return 100;
  return Math.round((correctChars / total) * 100);
}

export function getComboMultiplier(combo: number): number {
  if (combo >= 30) return 5;
  if (combo >= 20) return 4;
  if (combo >= 10) return 3;
  if (combo >= 5) return 2;
  return 1;
}

export interface WordScoreBreakdown {
  basePoints: number;
  speedBonus: number;
  multiplier: number;
  totalPoints: number;
}

export function calculateWordScore(
  text: string,
  kind: WordKind,
  combo: number,
  difficulty: Difficulty,
  normalizedY: number, // 0 at top, 1 at danger zone
): WordScoreBreakdown {
  const diff = DIFFICULTY_MAP[difficulty];
  const multiplier = getComboMultiplier(combo);
  const lengthPoints = Math.max(10, text.length * 10);

  let kindBonus = 1;
  if (kind === 'bonus') kindBonus = 2.5;
  if (kind === 'boss') kindBonus = 2.0;

  const basePoints = Math.round(lengthPoints * diff.scoreMultiplier * kindBonus);

  // Fast typing bonus when destroyed in upper 45% of the arena
  let speedBonus = 0;
  if (normalizedY < 0.45) {
    speedBonus = Math.round((0.45 - normalizedY) * 90 * diff.scoreMultiplier);
  }

  const totalPoints = (basePoints + speedBonus) * multiplier;
  return { basePoints, speedBonus, multiplier, totalPoints };
}
