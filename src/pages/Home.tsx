import { Play } from 'lucide-react';
import {
  DIFFICULTY_LIST,
  MODE_LIST,
  THEME_LIST,
} from '../games/type-or-die/config/constants';
import type {
  Difficulty,
  GameMode,
  PlayerProgress,
  ThemeId,
} from '../games/type-or-die/config/types';
import { getModeRecord } from '../services/statisticsService';
import { getTodayDateKey } from '../services/storageService';

interface HomeProps {
  progress: PlayerProgress;
  selectedMode: GameMode;
  selectedDifficulty: Difficulty;
  onSelectMode: (mode: GameMode) => void;
  onSelectDifficulty: (diff: Difficulty) => void;
  onSelectTheme: (themeId: ThemeId) => void;
  onStartGame: () => void;
}

export function Home({
  progress,
  selectedMode,
  selectedDifficulty,
  onSelectMode,
  onSelectDifficulty,
  onSelectTheme,
  onStartGame,
}: HomeProps) {
  const modeRecord = getModeRecord(progress, selectedMode, selectedDifficulty);
  const currentMode = MODE_LIST.find((m) => m.id === selectedMode) ?? MODE_LIST[0];
  const currentDiff =
    DIFFICULTY_LIST.find((d) => d.id === selectedDifficulty) ?? DIFFICULTY_LIST[2];
  const todayKey = getTodayDateKey();
  const todayDaily = progress.dailyRecords[todayKey];

  return (
    <div
      className="mx-auto w-full max-w-5xl rounded-lg border px-6 py-8 sm:px-10 sm:py-10"
      style={{
        backgroundColor: 'var(--tod-surface)',
        borderColor: 'var(--tod-border)',
      }}
    >
      {/* Hero header */}
      <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
        <div className="max-w-xl">
          <h1
            className="font-display font-extrabold tracking-tight leading-none"
            style={{
              fontSize: 'clamp(2.75rem, 6vw, 4.25rem)',
              color: 'var(--tod-text)',
            }}
          >
            TYPE <span style={{ color: 'var(--tod-accent)' }}>OR</span> DIE
          </h1>
          <p className="mt-2.5 text-sm sm:text-base leading-relaxed" style={{ color: 'var(--tod-text-muted)' }}>
            Destroy falling words before they cross the danger line. Train your speed, accuracy, and rhythm with instant arcade restarts.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartGame}
          className="flex h-12 w-full sm:w-auto items-center justify-center gap-2.5 rounded-md px-8 text-base font-bold cursor-pointer transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{
            backgroundColor: 'var(--tod-accent)',
            color: 'var(--tod-accent-ink)',
            outlineColor: 'var(--tod-accent)',
          }}
        >
          <Play className="h-4 w-4 fill-current" />
          <span>Play Now</span>
        </button>
      </div>

      {/* Personal best strip */}
      <div
        className="mt-6 grid grid-cols-2 gap-4 border-y py-4 sm:grid-cols-4"
        style={{ borderColor: 'var(--tod-border)' }}
      >
        <div>
          <div className="text-xs font-medium" style={{ color: 'var(--tod-text-muted)' }}>
            Best WPM
          </div>
          <div className="font-mono-game mt-0.5 text-2xl font-bold" style={{ color: 'var(--tod-text)' }}>
            {progress.bestWpm}
          </div>
        </div>
        <div>
          <div className="text-xs font-medium" style={{ color: 'var(--tod-text-muted)' }}>
            Best Score
          </div>
          <div className="font-mono-game mt-0.5 text-2xl font-bold" style={{ color: 'var(--tod-text)' }}>
            {progress.bestScore.toLocaleString()}
          </div>
        </div>
        <div>
          <div className="text-xs font-medium" style={{ color: 'var(--tod-text-muted)' }}>
            {currentMode.label} Best
          </div>
          <div className="font-mono-game mt-0.5 text-2xl font-bold" style={{ color: 'var(--tod-text)' }}>
            {modeRecord.bestScore.toLocaleString()}
          </div>
        </div>
        <div>
          <div className="text-xs font-medium" style={{ color: 'var(--tod-text-muted)' }}>
            Words Cleared
          </div>
          <div className="font-mono-game mt-0.5 text-2xl font-bold" style={{ color: 'var(--tod-text)' }}>
            {progress.totalWordsCompleted.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Mode selector */}
      <div className="mt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold" style={{ color: 'var(--tod-text)' }}>
            Game Mode
          </h2>
          <span className="text-xs" style={{ color: 'var(--tod-text-muted)' }}>
            {currentMode.shortDesc}
            {selectedMode === 'daily' && todayDaily
              ? ` · Today's best: ${todayDaily.score.toLocaleString()} pts (${todayDaily.wpm} WPM)`
              : ''}
          </span>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {MODE_LIST.map((mode) => {
            const active = mode.id === selectedMode;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onSelectMode(mode.id)}
                className="flex h-11 items-center justify-center rounded-md border px-3 text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  backgroundColor: active
                    ? 'var(--tod-surface-elevated)'
                    : 'var(--tod-bg)',
                  borderColor: active ? 'var(--tod-accent)' : 'var(--tod-border)',
                  color: active ? 'var(--tod-text)' : 'var(--tod-text-muted)',
                  outlineColor: 'var(--tod-accent)',
                }}
              >
                {mode.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Difficulty selector */}
      <div className="mt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold" style={{ color: 'var(--tod-text)' }}>
            Difficulty
          </h2>
          <span className="text-xs" style={{ color: 'var(--tod-text-muted)' }}>
            {currentDiff.shortDesc} · {currentDiff.scoreMultiplier}x score multiplier
          </span>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {DIFFICULTY_LIST.map((diff) => {
            const active = diff.id === selectedDifficulty;
            return (
              <button
                key={diff.id}
                type="button"
                onClick={() => onSelectDifficulty(diff.id)}
                className="flex h-11 items-center justify-center rounded-md border px-3 text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  backgroundColor: active
                    ? 'var(--tod-surface-elevated)'
                    : 'var(--tod-bg)',
                  borderColor: active ? 'var(--tod-accent)' : 'var(--tod-border)',
                  color: active ? 'var(--tod-text)' : 'var(--tod-text-muted)',
                  outlineColor: 'var(--tod-accent)',
                }}
              >
                {diff.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer row: compact instructions + unlocked theme swatches */}
      <div
        className="mt-6 flex flex-col justify-between gap-4 border-t pt-4 sm:flex-row sm:items-center"
        style={{ borderColor: 'var(--tod-border)' }}
      >
        <p className="text-xs leading-relaxed" style={{ color: 'var(--tod-text-muted)' }}>
          Type any falling word directly — no Enter key needed. Gold words grant 2.5x points, heart words restore lives, and streaks multiply your score.
        </p>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-medium" style={{ color: 'var(--tod-text-muted)' }}>
            Theme
          </span>
          {THEME_LIST.map((theme) => {
            const unlocked = progress.unlockedThemes.includes(theme.id);
            const selected = progress.selectedTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                disabled={!unlocked}
                title={unlocked ? theme.name : `${theme.name} (${theme.unlockLabel})`}
                aria-label={unlocked ? `Select ${theme.name} theme` : `${theme.name} theme locked: ${theme.unlockLabel}`}
                onClick={() => onSelectTheme(theme.id)}
                className="h-6 w-6 rounded border cursor-pointer transition-transform disabled:opacity-30 disabled:cursor-not-allowed"
                style={{
                  backgroundColor: theme.bg,
                  borderColor: selected ? theme.accent : 'var(--tod-border)',
                  borderWidth: selected ? 2 : 1,
                  transform: selected ? 'scale(1.12)' : 'scale(1)',
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
