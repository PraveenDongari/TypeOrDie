import { Check, Lock, X } from 'lucide-react';
import {
  DIFFICULTY_LIST,
  MODE_LIST,
  THEME_LIST,
} from '../games/type-or-die/config/constants';
import type { PlayerProgress, ThemeId } from '../games/type-or-die/config/types';
import { ACHIEVEMENTS } from '../services/achievementService';
import { getModeRecord } from '../services/statisticsService';

interface StatsModalProps {
  progress: PlayerProgress;
  onSelectTheme: (themeId: ThemeId) => void;
  onClose: () => void;
}

export function StatsModal({ progress, onSelectTheme, onClose }: StatsModalProps) {
  const dailyEntries = Object.values(progress.dailyRecords)
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .slice(0, 7);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(9, 13, 19, 0.78)' }}
      onClick={onClose}
    >
      <div
        className="max-h-[86vh] w-full max-w-2xl overflow-y-auto rounded-lg border p-5 sm:p-6 shadow-xl"
        style={{
          backgroundColor: 'var(--tod-surface)',
          borderColor: 'var(--tod-border)',
          color: 'var(--tod-text)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--tod-border)' }}>
          <h2 className="font-display text-2xl font-bold tracking-tight">
            Records, Themes &amp; Achievements
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close records dialog"
            className="flex h-9 w-9 items-center justify-center rounded-md border cursor-pointer"
            style={{
              backgroundColor: 'var(--tod-surface-elevated)',
              borderColor: 'var(--tod-border)',
              color: 'var(--tod-text)',
            }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Summary row */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MiniStat label="Best Score" value={progress.bestScore.toLocaleString()} />
          <MiniStat label="Best WPM" value={String(progress.bestWpm)} />
          <MiniStat label="Total Words" value={progress.totalWordsCompleted.toLocaleString()} />
          <MiniStat label="Longest Combo" value={`${progress.bestCombo}x`} />
        </div>

        {/* Unlockable Themes */}
        <section className="mt-6">
          <h3 className="text-sm font-semibold">Visual Themes</h3>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {THEME_LIST.map((theme) => {
              const unlocked = progress.unlockedThemes.includes(theme.id);
              const selected = progress.selectedTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectTheme(theme.id)}
                  className="flex items-center justify-between rounded-md border px-3 py-2.5 text-left transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                  style={{
                    backgroundColor: 'var(--tod-bg)',
                    borderColor: selected ? 'var(--tod-accent)' : 'var(--tod-border)',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="h-6 w-6 shrink-0 rounded border"
                      style={{
                        backgroundColor: theme.bg,
                        borderColor: theme.accent,
                        borderWidth: 2,
                      }}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{theme.name}</div>
                      <div className="text-xs truncate" style={{ color: 'var(--tod-text-muted)' }}>
                        {unlocked ? 'Unlocked' : theme.unlockLabel}
                      </div>
                    </div>
                  </div>
                  {selected ? (
                    <Check className="h-4 w-4 shrink-0" style={{ color: 'var(--tod-accent)' }} />
                  ) : !unlocked ? (
                    <Lock className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--tod-text-muted)' }} />
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>

        {/* Achievements */}
        <section className="mt-6">
          <h3 className="text-sm font-semibold">
            Achievements ({progress.achievements.length}/{ACHIEVEMENTS.length})
          </h3>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = progress.achievements.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className="flex items-start gap-2.5 rounded-md border px-3 py-2"
                  style={{
                    backgroundColor: 'var(--tod-bg)',
                    borderColor: unlocked ? 'var(--tod-good)' : 'var(--tod-border)',
                    opacity: unlocked ? 1 : 0.65,
                  }}
                >
                  <div className="mt-0.5 shrink-0">
                    {unlocked ? (
                      <Check className="h-4 w-4" style={{ color: 'var(--tod-good)' }} />
                    ) : (
                      <Lock className="h-3.5 w-3.5" style={{ color: 'var(--tod-text-muted)' }} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold">{ach.title}</div>
                    <div className="text-[11px]" style={{ color: 'var(--tod-text-muted)' }}>
                      {ach.description}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Mode Personal Bests */}
        <section className="mt-6">
          <h3 className="text-sm font-semibold">Personal Bests by Mode</h3>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--tod-border)', color: 'var(--tod-text-muted)' }}>
                  <th className="py-2 pr-3 font-medium">Mode</th>
                  <th className="py-2 pr-3 font-medium">Difficulty</th>
                  <th className="py-2 pr-3 font-medium text-right">Best Score</th>
                  <th className="py-2 pr-3 font-medium text-right">Best WPM</th>
                  <th className="py-2 font-medium text-right">Games</th>
                </tr>
              </thead>
              <tbody>
                {MODE_LIST.flatMap((m) =>
                  DIFFICULTY_LIST.map((d) => {
                    const rec = getModeRecord(progress, m.id, d.id);
                    if (rec.gamesPlayed === 0) return null;
                    return (
                      <tr
                        key={`${m.id}-${d.id}`}
                        className="border-b"
                        style={{ borderColor: 'var(--tod-border)' }}
                      >
                        <td className="py-1.5 pr-3 font-medium">{m.label}</td>
                        <td className="py-1.5 pr-3" style={{ color: 'var(--tod-text-muted)' }}>{d.label}</td>
                        <td className="font-mono-game py-1.5 pr-3 text-right">{rec.bestScore.toLocaleString()}</td>
                        <td className="font-mono-game py-1.5 pr-3 text-right">{rec.bestWpm}</td>
                        <td className="font-mono-game py-1.5 text-right">{rec.gamesPlayed}</td>
                      </tr>
                    );
                  }),
                )}
              </tbody>
            </table>
            {progress.totalGamesPlayed === 0 && (
              <p className="py-3 text-xs" style={{ color: 'var(--tod-text-muted)' }}>
                Finish your first round to start tracking personal records.
              </p>
            )}
          </div>
        </section>

        {/* Daily challenge log */}
        {dailyEntries.length > 0 && (
          <section className="mt-6">
            <h3 className="text-sm font-semibold">Recent Daily Challenges</h3>
            <div className="mt-2 space-y-1.5">
              {dailyEntries.map((d) => (
                <div
                  key={d.dateKey}
                  className="flex items-center justify-between rounded border px-3 py-1.5 text-xs"
                  style={{ backgroundColor: 'var(--tod-bg)', borderColor: 'var(--tod-border)' }}
                >
                  <span className="font-mono-game font-medium">{d.dateKey}</span>
                  <span className="font-mono-game" style={{ color: 'var(--tod-text-muted)' }}>
                    {d.score.toLocaleString()} pts · {d.wpm} WPM · {d.accuracy}%
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div
      className="rounded-md border p-2.5"
      style={{ backgroundColor: 'var(--tod-bg)', borderColor: 'var(--tod-border)' }}
    >
      <div className="text-[11px]" style={{ color: 'var(--tod-text-muted)' }}>
        {label}
      </div>
      <div className="font-mono-game text-lg font-bold">{value}</div>
    </div>
  );
}
