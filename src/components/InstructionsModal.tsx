import { X } from 'lucide-react';

interface InstructionsModalProps {
  onClose: () => void;
}

export function InstructionsModal({ onClose }: InstructionsModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(9, 13, 19, 0.78)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-lg border p-5 sm:p-6 shadow-xl"
        style={{
          backgroundColor: 'var(--tod-surface)',
          borderColor: 'var(--tod-border)',
          color: 'var(--tod-text)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--tod-border)' }}>
          <h2 className="font-display text-2xl font-bold tracking-tight">How to Play</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules dialog"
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

        <ul className="mt-4 space-y-2.5 text-sm leading-relaxed" style={{ color: 'var(--tod-text-muted)' }}>
          <li>
            <strong style={{ color: 'var(--tod-text)' }}>1. Type before impact.</strong> Words drop toward the danger zone. Start typing any visible word to lock onto it; finishing the word destroys it immediately.
          </li>
          <li>
            <strong style={{ color: 'var(--tod-text)' }}>2. Build combos for multipliers.</strong> Consecutive clears raise your multiplier up to 5x. Clearing a word in the top half of the arena grants a fast-typing speed bonus.
          </li>
          <li>
            <strong style={{ color: 'var(--tod-text)' }}>3. Watch for special words.</strong> Gold bonus words award 2.5x points. Heart words restore one life when you are below maximum.
          </li>
          <li>
            <strong style={{ color: 'var(--tod-text)' }}>4. Defeat Boss Rounds.</strong> In Boss Mode and Daily Challenge, multi-phase bosses descend carrying full phrases. Type each phrase cleanly to shatter their shield.
          </li>
          <li>
            <strong style={{ color: 'var(--tod-text)' }}>5. Standard WPM scoring.</strong> Speed is measured using five characters per word. All records, streaks, themes, and achievements are saved automatically in your browser.
          </li>
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-md px-4 py-2.5 text-sm font-semibold cursor-pointer"
          style={{
            backgroundColor: 'var(--tod-accent)',
            color: 'var(--tod-accent-ink)',
          }}
        >
          Got It
        </button>
      </div>
    </div>
  );
}
