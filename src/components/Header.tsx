import { Volume2, VolumeX } from 'lucide-react';

interface HeaderProps {
  muted: boolean;
  onToggleMute: () => void;
  onOpenStats: () => void;
  onOpenHelp: () => void;
  onGoHome: () => void;
  inGame: boolean;
}

export function Header({
  muted,
  onToggleMute,
  onOpenStats,
  onOpenHelp,
  onGoHome,
  inGame,
}: HeaderProps) {
  return (
    <header
      className="w-full border-b"
      style={{
        backgroundColor: 'var(--tod-bg)',
        borderColor: 'var(--tod-border)',
      }}
    >
      <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-6">
        <button
          type="button"
          onClick={onGoHome}
          className="font-display text-2xl font-extrabold tracking-tight whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4"
          style={{
            color: 'var(--tod-text)',
            outlineColor: 'var(--tod-accent)',
          }}
        >
          TYPE <span style={{ color: 'var(--tod-accent)' }}>OR</span> DIE
        </button>

        <nav className="flex items-center gap-4 sm:gap-6 text-sm font-medium">
          {inGame && (
            <button
              type="button"
              onClick={onGoHome}
              className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:opacity-100 opacity-75"
              style={{ color: 'var(--tod-text)' }}
            >
              Home
            </button>
          )}
          <button
            type="button"
            onClick={onOpenStats}
            className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:opacity-100 opacity-75"
            style={{ color: 'var(--tod-text)' }}
          >
            Records
          </button>
          <button
            type="button"
            onClick={onOpenHelp}
            className="hidden sm:inline-block whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:opacity-100 opacity-75"
            style={{ color: 'var(--tod-text)' }}
          >
            Rules
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="flex h-10 w-10 items-center justify-center rounded-md border cursor-pointer transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: 'var(--tod-surface)',
              borderColor: 'var(--tod-border)',
              color: muted ? 'var(--tod-text-muted)' : 'var(--tod-text)',
              outlineColor: 'var(--tod-accent)',
            }}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
