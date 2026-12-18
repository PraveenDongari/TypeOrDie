import { useState } from 'react';
import { Award, Heart, Home, RotateCcw, TrendingUp } from 'lucide-react';
import { MODE_MAP, DIFFICULTY_MAP, THEME_MAP } from '../games/type-or-die/config/constants';
import type { RoundResult } from '../games/type-or-die/config/types';
import { ACHIEVEMENTS } from '../services/achievementService';
import { requestRewardedExtraLife } from '../services/adService';

interface GameOverScreenProps {
  result: RoundResult;
  onRestart: () => void;
  onGoHome: () => void;
  onGrantExtraLife: () => void;
}

export function GameOverScreen({
  result,
  onRestart,
  onGoHome,
  onGrantExtraLife,
}: GameOverScreenProps) {
  const [adBusy, setAdBusy] = useState(false);
  const [adMessage, setAdMessage] = useState<string | null>(null);

  const modeCfg = MODE_MAP[result.mode];
  const diffCfg = DIFFICULTY_MAP[result.difficulty];
  const canOfferExtraLife = modeCfg.usesLives && !result.rewardedLifeUsed;

  const wpmDelta = result.previousBestWpm > 0 ? result.wpm - result.previousBestWpm : 0;
  const scoreDelta =
    result.previousBestScore > 0 ? result.score - result.previousBestScore : 0;

  const handleWatchAd = async () => {
    setAdBusy(true);
    setAdMessage(null);
    const outcome = await requestRewardedExtraLife();
    setAdBusy(false);
    if (outcome.status === 'rewarded') {
      onGrantExtraLife();
      return;
    }
    setAdMessage(outcome.message);
  };

  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center overflow-y-auto p-4"
      style={{ backgroundColor: 'rgba(9, 13, 19, 0.82)' }}
    >
      <div
        className="w-full max-w-xl rounded-lg border p-5 sm:p-6 shadow-xl"
        style={{
          backgroundColor: 'var(--tod-surface)',
          borderColor: 'var(--tod-border)',
          color: 'var(--tod-text)',
        }}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--tod-border)' }}>
          <div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight">
              Round Complete
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--tod-text-muted)' }}>
              {modeCfg.label} · {diffCfg.label}
              {result.mode === 'daily' ? ` · ${result.dateKey}` : ''}
            </p>
          </div>
          {(result.isNewBestScore || result.isNewBestWpm) && (
            <span
              className="flex items-center gap-1.5 text-xs font-semibold"
              style={{ color: 'var(--tod-warn)' }}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              New personal best
            </span>
          )}
        </div>

        {/* Performance dashboard grid */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCell
            label="Score"
            value={result.score.toLocaleString()}
            sub={
              scoreDelta > 0
                ? `+${scoreDelta.toLocaleString()} vs best`
                : `Best: ${Math.max(result.previousBestScore, result.score).toLocaleString()}`
            }
            highlight={result.isNewBestScore}
          />
          <StatCell
            label="WPM"
            value={String(result.wpm)}
            sub={
              wpmDelta > 0
                ? `+${wpmDelta} vs best`
                : `Best: ${Math.max(result.previousBestWpm, result.wpm)}`
            }
            highlight={result.isNewBestWpm}
          />
          <StatCell
            label="Accuracy"
            value={`${result.accuracy}%`}
            sub={`${result.correctChars} ok / ${result.incorrectChars} err`}
          />
          <StatCell
            label="Words"
            value={String(result.wordsCompleted)}
            sub={`Max combo: ${result.longestCombo}x`}
          />
        </div>

        <div
          className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs py-2 border-y"
          style={{ borderColor: 'var(--tod-border)', color: 'var(--tod-text-muted)' }}
        >
          <span>Correct chars: <strong className="font-mono-game" style={{ color: 'var(--tod-text)' }}>{result.correctChars}</strong></span>
          <span>Incorrect chars: <strong className="font-mono-game" style={{ color: 'var(--tod-text)' }}>{result.incorrectChars}</strong></span>
          <span>Time: <strong className="font-mono-game" style={{ color: 'var(--tod-text)' }}>{Math.round(result.elapsedSeconds)}s</strong></span>
          {modeCfg.hasBosses && (
            <span>Bosses: <strong className="font-mono-game" style={{ color: 'var(--tod-text)' }}>{result.bossesDefeated}</strong></span>
          )}
        </div>

        {/* Unlocks */}
        {(result.newlyUnlockedAchievements.length > 0 || result.newlyUnlockedThemes.length > 0) && (
          <div className="mt-3 space-y-1.5">
            {result.newlyUnlockedAchievements.map((id) => {
              const def = ACHIEVEMENTS.find((a) => a.id === id);
              if (!def) return null;
              return (
                <div
                  key={id}
                  className="flex items-center gap-2 text-xs font-medium"
                  style={{ color: 'var(--tod-good)' }}
                >
                  <Award className="h-3.5 w-3.5 shrink-0" />
                  <span>Achievement unlocked: {def.title}</span>
                </div>
              );
            })}
            {result.newlyUnlockedThemes.map((tid) => (
              <div
                key={tid}
                className="flex items-center gap-2 text-xs font-medium"
                style={{ color: 'var(--tod-warn)' }}
              >
                <Award className="h-3.5 w-3.5 shrink-0" />
                <span>Theme unlocked: {THEME_MAP[tid].name}</span>
              </div>
            ))}
          </div>
        )}

        {/* Optional Rewarded Extra Life */}
        {canOfferExtraLife && (
          <div className="mt-4">
            <button
              type="button"
              onClick={handleWatchAd}
              disabled={adBusy}
              className="flex w-full items-center justify-center gap-2 rounded-md border px-4 py-2.5 text-sm font-semibold cursor-pointer transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: 'var(--tod-surface-elevated)',
                borderColor: 'var(--tod-border)',
                color: 'var(--tod-text)',
                outlineColor: 'var(--tod-accent)',
              }}
            >
              <Heart className="h-4 w-4" style={{ color: 'var(--tod-danger)' }} />
              <span>{adBusy ? 'Checking ad availability...' : 'Watch Ad – Get 1 Extra Life'}</span>
            </button>
            {adMessage && (
              <p className="mt-1.5 text-center text-xs" style={{ color: 'var(--tod-text-muted)' }}>
                {adMessage}
              </p>
            )}
          </div>
        )}

        {/* Primary actions */}
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onRestart}
            className="flex flex-1 items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold cursor-pointer transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: 'var(--tod-accent)',
              color: 'var(--tod-accent-ink)',
              outlineColor: 'var(--tod-accent)',
            }}
          >
            <RotateCcw className="h-4 w-4" />
            <span>Play Again</span>
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center justify-center gap-2 rounded-md border px-5 py-2.5 text-sm font-semibold cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: 'var(--tod-surface-elevated)',
              borderColor: 'var(--tod-border)',
              color: 'var(--tod-text)',
              outlineColor: 'var(--tod-accent)',
            }}
          >
            <Home className="h-4 w-4" />
            <span>Home</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function StatCell({
  label,
  value,
  sub,
  highlight = false,
}: {
  label: string;
  value: string;
  sub: string;
  highlight?: boolean;
}) {
  return (
    <div
      className="rounded-md border p-3"
      style={{
        backgroundColor: 'var(--tod-bg)',
        borderColor: highlight ? 'var(--tod-warn)' : 'var(--tod-border)',
      }}
    >
      <div className="text-xs font-medium" style={{ color: 'var(--tod-text-muted)' }}>
        {label}
      </div>
      <div className="font-mono-game mt-0.5 text-xl font-bold" style={{ color: 'var(--tod-text)' }}>
        {value}
      </div>
      <div className="mt-0.5 text-[11px] truncate" style={{ color: highlight ? 'var(--tod-warn)' : 'var(--tod-text-muted)' }}>
        {sub}
      </div>
    </div>
  );
}
