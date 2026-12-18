interface ComboDisplayProps {
  combo: number;
  multiplier: number;
}

export function ComboDisplay({ combo, multiplier }: ComboDisplayProps) {
  const active = combo >= 2;
  const accentColor =
    multiplier >= 4
      ? 'var(--tod-warn)'
      : multiplier >= 2
        ? 'var(--tod-good)'
        : 'var(--tod-text-muted)';

  return (
    <div className="flex items-baseline gap-2 whitespace-nowrap shrink-0">
      <span className="text-xs font-medium" style={{ color: 'var(--tod-text-muted)' }}>
        Combo
      </span>
      <span
        key={combo}
        className={`font-mono-game text-base font-bold ${active ? 'animate-tod-pop' : ''}`}
        style={{ color: active ? accentColor : 'var(--tod-text)' }}
      >
        {combo}
      </span>
      {multiplier > 1 && (
        <span
          className="font-mono-game text-xs font-bold"
          style={{ color: accentColor }}
        >
          {multiplier}x
        </span>
      )}
    </div>
  );
}
