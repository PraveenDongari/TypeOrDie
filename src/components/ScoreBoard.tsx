import { Pause, Play } from 'lucide-react';
import type { HudSnapshot } from '../games/type-or-die/config/types';
import { ComboDisplay } from './ComboDisplay';
import { LivesDisplay } from './LivesDisplay';

interface ScoreBoardProps {
  hud: HudSnapshot;
  usesLives: boolean;
  isPaused: boolean;
  onTogglePause: () => void;
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return mins > 0 ? `${mins}:${String(rem).padStart(2, '0')}` : `${rem}s`;
}

export function ScoreBoard({
  hud,
  usesLives,
  isPaused,
  onTogglePause,
}: ScoreBoardProps) {
  const urgentTime = hud.timeRemaining !== null && hud.timeRemaining <= 10;

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-b px-4 py-2.5 sm:px-5"
      style={{
        backgroundColor: 'var(--tod-surface)',
        borderColor: 'var(--tod-border)',
      }}
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
        <div className="flex items-baseline gap-2 whitespace-nowrap shrink-0">
          <span className="text-xs font-medium" style={{ color: 'var(--tod-text-muted)' }}>
            Score
          </span>
          <span className="font-mono-game text-base font-bold" style={{ color: 'var(--tod-text)' }}>
            {hud.score.toLocaleString()}
          </span>
        </div>

        <div className="flex items-baseline gap-2 whitespace-nowrap shrink-0">
          <span className="text-xs font-medium" style={{ color: 'var(--tod-text-muted)' }}>
            WPM
          </span>
          <span className="font-mono-game text-base font-bold" style={{ color: 'var(--tod-text)' }}>
            {hud.wpm}
          </span>
        </div>

        <div className="flex items-baseline gap-2 whitespace-nowrap shrink-0">
          <span className="text-xs font-medium" style={{ color: 'var(--tod-text-muted)' }}>
            Accuracy
          </span>
          <span
            className="font-mono-game text-base font-bold"
            style={{
              color:
                hud.accuracy >= 95
                  ? 'var(--tod-good)'
                  : hud.accuracy < 80
                    ? 'var(--tod-danger)'
                    : 'var(--tod-text)',
            }}
          >
            {hud.accuracy}%
          </span>
        </div>

        <ComboDisplay combo={hud.combo} multiplier={hud.multiplier} />

        {hud.timeRemaining !== null ? (
          <div className="flex items-baseline gap-2 whitespace-nowrap shrink-0">
            <span className="text-xs font-medium" style={{ color: 'var(--tod-text-muted)' }}>
              Time
            </span>
            <span
              className="font-mono-game text-base font-bold"
              style={{ color: urgentTime ? 'var(--tod-danger)' : 'var(--tod-warn)' }}
            >
              {formatClock(hud.timeRemaining)}
            </span>
          </div>
        ) : (
          <div className="flex items-baseline gap-2 whitespace-nowrap shrink-0">
            <span className="text-xs font-medium" style={{ color: 'var(--tod-text-muted)' }}>
              Wave
            </span>
            <span className="font-mono-game text-base font-bold" style={{ color: 'var(--tod-text)' }}>
              {hud.wave}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-4 shrink-0">
        <LivesDisplay lives={hud.lives} maxLives={hud.maxLives} usesLives={usesLives} />
        <button
          type="button"
          onClick={onTogglePause}
          aria-label={isPaused ? 'Resume game' : 'Pause game'}
          className="flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{
            backgroundColor: 'var(--tod-surface-elevated)',
            borderColor: 'var(--tod-border)',
            color: 'var(--tod-text)',
            outlineColor: 'var(--tod-accent)',
          }}
        >
          {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          <span>{isPaused ? 'Resume' : 'Pause'}</span>
        </button>
      </div>
    </div>
  );
}
