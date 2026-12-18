import { Heart } from 'lucide-react';

interface LivesDisplayProps {
  lives: number;
  maxLives: number;
  usesLives: boolean;
}

export function LivesDisplay({ lives, maxLives, usesLives }: LivesDisplayProps) {
  if (!usesLives) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium" style={{ color: 'var(--tod-text-muted)' }}>
          Lives
        </span>
        <span className="font-mono-game text-sm font-semibold" style={{ color: 'var(--tod-text)' }}>
          Unlimited
        </span>
      </div>
    );
  }

  const displayCap = Math.min(maxLives, 5);
  return (
    <div
      className="flex items-center gap-2"
      aria-label={`${lives} of ${displayCap} lives remaining`}
    >
      <div className="flex items-center gap-1">
        {Array.from({ length: displayCap }).map((_, idx) => {
          const filled = idx < lives;
          return (
            <Heart
              key={idx}
              className="h-4 w-4 transition-transform duration-150"
              style={{
                color: filled ? 'var(--tod-danger)' : 'var(--tod-border)',
                fill: filled ? 'var(--tod-danger)' : 'transparent',
                transform: filled ? 'scale(1)' : 'scale(0.9)',
              }}
            />
          );
        })}
      </div>
      <span
        className="font-mono-game text-sm font-semibold"
        style={{ color: lives <= 1 ? 'var(--tod-danger)' : 'var(--tod-text)' }}
      >
        {lives}/{displayCap}
      </span>
    </div>
  );
}
