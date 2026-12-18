import { STORAGE_KEY, THEME_MAP } from '../games/type-or-die/config/constants';
import type { PlayerProgress, ThemeId } from '../games/type-or-die/config/types';

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultProgress(): PlayerProgress {
  return {
    version: 1,
    bestScore: 0,
    bestWpm: 0,
    bestAccuracy: 0,
    bestCombo: 0,
    totalWordsCompleted: 0,
    totalGamesPlayed: 0,
    totalBossesDefeated: 0,
    totalPlayTimeSeconds: 0,
    bestSurvivalSeconds: 0,
    modeRecords: {},
    dailyRecords: {},
    achievements: [],
    unlockedThemes: ['obsidian'],
    selectedTheme: 'obsidian',
    selectedMode: 'classic',
    selectedDifficulty: 'normal',
    muted: false,
  };
}

export function loadProgress(): PlayerProgress {
  const fallback = createDefaultProgress();
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return fallback;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const merged: PlayerProgress = {
      ...fallback,
      ...parsed,
      modeRecords: parsed.modeRecords ?? {},
      dailyRecords: parsed.dailyRecords ?? {},
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      unlockedThemes: Array.isArray(parsed.unlockedThemes) && parsed.unlockedThemes.length > 0
        ? Array.from(new Set(['obsidian', ...parsed.unlockedThemes])) as ThemeId[]
        : ['obsidian'],
    };
    if (!THEME_MAP[merged.selectedTheme] || !merged.unlockedThemes.includes(merged.selectedTheme)) {
      merged.selectedTheme = 'obsidian';
    }
    return merged;
  } catch {
    return fallback;
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private-browsing errors cleanly
  }
}

export function applyThemeToDocument(themeId: ThemeId): void {
  if (typeof document === 'undefined') return;
  const theme = THEME_MAP[themeId] ?? THEME_MAP.obsidian;
  const root = document.documentElement;
  root.style.setProperty('--tod-bg', theme.bg);
  root.style.setProperty('--tod-surface', theme.surface);
  root.style.setProperty('--tod-surface-elevated', theme.surfaceElevated);
  root.style.setProperty('--tod-border', theme.border);
  root.style.setProperty('--tod-text', theme.text);
  root.style.setProperty('--tod-text-muted', theme.textMuted);
  root.style.setProperty('--tod-accent', theme.accent);
  root.style.setProperty('--tod-accent-hover', theme.accentHover);
  root.style.setProperty('--tod-accent-ink', theme.accentInk);
  root.style.setProperty('--tod-good', theme.good);
  root.style.setProperty('--tod-warn', theme.warn);
  root.style.setProperty('--tod-danger', theme.danger);
  root.style.setProperty('--tod-canvas-grid', theme.canvasGrid);
  root.style.setProperty('--tod-danger-zone', theme.dangerZone);
}
