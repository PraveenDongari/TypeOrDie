import { evaluateUnlocks } from './achievementService';
import { getTodayDateKey, saveProgress } from './storageService';
import type {
  Difficulty,
  GameMode,
  ModeRecord,
  PlayerProgress,
  RoundResult,
} from '../games/type-or-die/config/types';

export function getModeKey(mode: GameMode, difficulty: Difficulty): string {
  return `${mode}:${difficulty}`;
}

export function getModeRecord(
  progress: PlayerProgress,
  mode: GameMode,
  difficulty: Difficulty,
): ModeRecord {
  const key = getModeKey(mode, difficulty);
  return (
    progress.modeRecords[key] ?? {
      bestScore: 0,
      bestWpm: 0,
      bestAccuracy: 0,
      bestCombo: 0,
      bestWords: 0,
      gamesPlayed: 0,
    }
  );
}

export interface RoundInput {
  mode: GameMode;
  difficulty: Difficulty;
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
  rewardedLifeUsed: boolean;
}

export function recordRoundResult(
  current: PlayerProgress,
  input: RoundInput,
): { updatedProgress: PlayerProgress; result: RoundResult } {
  const dateKey = getTodayDateKey();
  const key = getModeKey(input.mode, input.difficulty);
  const existingMode = getModeRecord(current, input.mode, input.difficulty);

  const previousBestScore = existingMode.bestScore;
  const previousBestWpm = existingMode.bestWpm;
  const isNewBestScore = input.score > previousBestScore && input.score > 0;
  const isNewBestWpm = input.wpm > previousBestWpm && input.wordsCompleted >= 3;

  const updatedMode: ModeRecord = {
    bestScore: Math.max(existingMode.bestScore, input.score),
    bestWpm: Math.max(existingMode.bestWpm, input.wordsCompleted >= 3 ? input.wpm : 0),
    bestAccuracy: Math.max(existingMode.bestAccuracy, input.wordsCompleted >= 3 ? input.accuracy : 0),
    bestCombo: Math.max(existingMode.bestCombo, input.longestCombo),
    bestWords: Math.max(existingMode.bestWords, input.wordsCompleted),
    gamesPlayed: existingMode.gamesPlayed + 1,
  };

  const next: PlayerProgress = {
    ...current,
    bestScore: Math.max(current.bestScore, input.score),
    bestWpm: Math.max(current.bestWpm, input.wordsCompleted >= 3 ? input.wpm : 0),
    bestAccuracy: Math.max(current.bestAccuracy, input.wordsCompleted >= 5 ? input.accuracy : 0),
    bestCombo: Math.max(current.bestCombo, input.longestCombo),
    totalWordsCompleted: current.totalWordsCompleted + input.wordsCompleted,
    totalGamesPlayed: current.totalGamesPlayed + 1,
    totalBossesDefeated: current.totalBossesDefeated + input.bossesDefeated,
    totalPlayTimeSeconds: current.totalPlayTimeSeconds + Math.round(input.elapsedSeconds),
    bestSurvivalSeconds: Math.max(
      current.bestSurvivalSeconds,
      Math.round(input.elapsedSeconds),
    ),
    modeRecords: {
      ...current.modeRecords,
      [key]: updatedMode,
    },
    dailyRecords: { ...current.dailyRecords },
    achievements: [...current.achievements],
    unlockedThemes: [...current.unlockedThemes],
  };

  if (input.mode === 'daily') {
    const existingDaily = next.dailyRecords[dateKey];
    if (!existingDaily || input.score > existingDaily.score) {
      next.dailyRecords[dateKey] = {
        dateKey,
        score: input.score,
        wpm: input.wpm,
        accuracy: input.accuracy,
        wordsCompleted: input.wordsCompleted,
        completedAt: new Date().toISOString(),
      };
    }
  }

  const baseResult: RoundResult = {
    ...input,
    dateKey,
    previousBestScore,
    previousBestWpm,
    isNewBestScore,
    isNewBestWpm,
    newlyUnlockedAchievements: [],
    newlyUnlockedThemes: [],
  };

  const { newAchievements, newThemes } = evaluateUnlocks(next, baseResult);
  next.achievements = Array.from(new Set([...next.achievements, ...newAchievements]));
  next.unlockedThemes = Array.from(new Set([...next.unlockedThemes, ...newThemes]));

  const finalResult: RoundResult = {
    ...baseResult,
    newlyUnlockedAchievements: newAchievements,
    newlyUnlockedThemes: newThemes,
  };

  saveProgress(next);
  return { updatedProgress: next, result: finalResult };
}
