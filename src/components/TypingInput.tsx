import { useEffect, useState } from 'react';
import { Keyboard, RotateCcw } from 'lucide-react';
import type { RefObject } from 'react';

interface TypingInputProps {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  activeWordText: string | null;
  hasError: boolean;
  shakeKey: number;
  disabled: boolean;
  onChange: (value: string) => void;
  onQuickRestart: () => void;
}

export function TypingInput({
  inputRef,
  value,
  activeWordText,
  hasError,
  shakeKey,
  disabled,
  onChange,
  onQuickRestart,
}: TypingInputProps) {
  const [isShaking, setIsShaking] = useState(false);

  // Trigger shake CSS class WITHOUT ever changing `key` on the input wrapper,
  // so the <input> element never unmounts or drops keyboard focus on a typo.
  useEffect(() => {
    if (shakeKey === 0) return;
    setIsShaking(true);
    const timer = window.setTimeout(() => setIsShaking(false), 200);
    return () => window.clearTimeout(timer);
  }, [shakeKey]);

  const progress =
    activeWordText && value.length > 0
      ? Math.min(100, Math.round((value.length / activeWordText.length) * 100))
      : 0;

  return (
    <div
      className="border-t px-4 py-3 sm:px-5"
      style={{
        backgroundColor: 'var(--tod-surface)',
        borderColor: 'var(--tod-border)',
      }}
    >
      <div className="mx-auto flex max-w-4xl items-center gap-3">
        <div
          className={`relative flex-1 ${isShaking ? 'animate-tod-shake' : ''}`}
        >
          <Keyboard
            className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2"
            style={{ color: hasError ? 'var(--tod-danger)' : 'var(--tod-text-muted)' }}
          />
          <input
            ref={inputRef}
            type="text"
            inputMode="text"
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(e.currentTarget.value)}
            placeholder={
              activeWordText
                ? activeWordText
                : 'Click a word or start typing...'
            }
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="go"
            aria-label="Typing input field"
            className="font-mono-game h-14 w-full rounded-md border pl-12 pr-4 text-lg sm:text-xl font-semibold outline-none transition-colors"
            style={{
              backgroundColor: 'var(--tod-bg)',
              borderColor: hasError
                ? 'var(--tod-danger)'
                : activeWordText
                  ? 'var(--tod-good)'
                  : 'var(--tod-border)',
              color: 'var(--tod-text)',
            }}
          />
          {activeWordText && (
            <div
              className="pointer-events-none absolute bottom-0 left-0 h-[3px] transition-all duration-100"
              style={{
                width: `${progress}%`,
                backgroundColor: hasError ? 'var(--tod-danger)' : 'var(--tod-good)',
              }}
            />
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onQuickRestart();
          }}
          title="Quick restart"
          aria-label="Quick restart round"
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{
            backgroundColor: 'var(--tod-surface-elevated)',
            borderColor: 'var(--tod-border)',
            color: 'var(--tod-text)',
            outlineColor: 'var(--tod-accent)',
          }}
        >
          <RotateCcw className="h-5 w-5" />
        </button>
      </div>

      {activeWordText && (
        <div className="mx-auto mt-1.5 flex max-w-4xl items-center justify-between text-xs">
          <span style={{ color: 'var(--tod-text-muted)' }}>
            Selected:{' '}
            <span className="font-mono-game font-semibold" style={{ color: 'var(--tod-text)' }}>
              {activeWordText}
            </span>
          </span>
          <span className="font-mono-game" style={{ color: 'var(--tod-text-muted)' }}>
            {value.length}/{activeWordText.length}
          </span>
        </div>
      )}
    </div>
  );
}
