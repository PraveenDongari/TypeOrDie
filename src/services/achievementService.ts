import type {
  AchievementDef,
  PlayerProgress,
  RoundResult,
  ThemeId,
} from '../games/type-or-die/config/types';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-blood',
    title: 'First Clear',
    description: 'Destroy your first 10 words in a single game.',
    check: (_p, r) => r.wordsCompleted >= 10,
  },
  {
    id: 'combo-10',
    title: 'Locked In',
    description: 'Reach a 10x consecutive word combo.',
    check: (_p, r) => r.longestCombo >= 10,
  },
  {
    id: 'combo-25',
    title: 'Unstoppable Flow',
    description: 'Reach a 25x consecutive word combo.',
    check: (_p, r) => r.longestCombo >= 25,
  },
  {
    id: 'speed-50',
    title: 'Brisk Hands',
    description: 'Finish a round at 50 WPM or faster.',
    check: (_p, r) => r.wpm >= 50 && r.wordsCompleted >= 5,
  },
  {
    id: 'speed-80',
    title: 'Velocity Club',
    description: 'Finish a round at 80 WPM or faster.',
    check: (_p, r) => r.wpm >= 80 && r.wordsCompleted >= 8,
  },
  {
    id: 'speed-100',
    title: 'Triple Digits',
    description: 'Reach 100 WPM or higher in a round.',
    check: (_p, r) => r.wpm >= 100 && r.wordsCompleted >= 10,
  },
  {
    id: 'precision-98',
    title: 'Razor Clean',
    description: 'Finish with 98% accuracy or higher (20+ words).',
    check: (_p, r) => r.accuracy >= 98 && r.wordsCompleted >= 20,
  },
  {
    id: 'boss-slayer',
    title: 'Boss Breaker',
    description: 'Defeat a sentence boss enemy.',
    check: (_p, r) => r.bossesDefeated >= 1,
  },
  {
    id: 'survivor-120',
    title: 'Two-Minute Stand',
    description: 'Survive for at least 120 seconds.',
    check: (_p, r) => r.elapsedSeconds >= 120,
  },
  {
    id: 'century-words',
    title: 'Century Club',
    description: 'Complete 100 lifetime words.',
    check: (p) => p.totalWordsCompleted >= 100,
  },
  {
    id: 'daily-runner',
    title: 'Daily Challenger',
    description: 'Complete a Daily Challenge run.',
    check: (_p, r) => r.mode === 'daily' && r.wordsCompleted >= 1,
  },
];

interface ThemeUnlockRule {
  themeId: ThemeId;
  check: (p: PlayerProgress, r: RoundResult) => boolean;
}

const THEME_UNLOCK_RULES: ThemeUnlockRule[] = [
  {
    themeId: 'paper',
    check: (p) => p.totalWordsCompleted >= 25,
  },
  {
    themeId: 'amber',
    check: (p, r) => Math.max(p.bestWpm, r.wpm) >= 50 && r.wordsCompleted >= 5,
  },
  {
    themeId: 'forest',
    check: (p, r) => Math.max(p.bestCombo, r.longestCombo) >= 10,
  },
  {
    themeId: 'cobalt',
    check: (p, r) => p.totalBossesDefeated >= 1 || r.bossesDefeated >= 1,
  },
];

export function evaluateUnlocks(
  progress: PlayerProgress,
  round: RoundResult,
): { newAchievements: string[]; newThemes: ThemeId[] } {
  const newAchievements: string[] = [];
  for (const def of ACHIEVEMENTS) {
    if (!progress.achievements.includes(def.id) && def.check(progress, round)) {
      newAchievements.push(def.id);
    }
  }

  const newThemes: ThemeId[] = [];
  for (const rule of THEME_UNLOCK_RULES) {
    if (!progress.unlockedThemes.includes(rule.themeId) && rule.check(progress, round)) {
      newThemes.push(rule.themeId);
    }
  }

  return { newAchievements, newThemes };
}
