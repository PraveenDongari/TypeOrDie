import { useEffect, useRef } from 'react';
import { mountBannerSlot } from '../services/adService';

interface AdSlotProps {
  position: 'top' | 'bottom';
}

/**
 * Fixed reserved advertisement container.
 * - Retains exact height even when no ad provider is active to prevent layout shift (CLS).
 * - Never renders fake ads, mock revenue banners, or interactive popups.
 */
export function AdSlot({ position }: AdSlotProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const cleanup = mountBannerSlot(el, position);
    return () => {
      if (cleanup) cleanup();
    };
  }, [position]);

  return (
    <aside
      id={`ad-slot-${position}`}
      aria-label={position === 'top' ? 'Advertisement above game' : 'Advertisement below game'}
      className="w-full shrink-0"
      style={{
        backgroundColor: 'var(--tod-bg)',
      }}
    >
      <div className="mx-auto max-w-[1240px] px-4 py-1.5 sm:px-6">
        <div
          ref={containerRef}
          data-ad-position={position}
          className="flex h-[50px] sm:h-[60px] lg:h-[68px] w-full items-center justify-center overflow-hidden rounded-md border"
          style={{
            backgroundColor: 'var(--tod-surface)',
            borderColor: 'var(--tod-border)',
          }}
        >
          {/* Intentionally empty reserved space when no eligible ad provider fills this slot */}
        </div>
      </div>
    </aside>
  );
}
