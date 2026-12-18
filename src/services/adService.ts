/**
 * Honest advertisement integration layer.
 * - Never displays fake advertisements or simulates fake ad revenue.
 * - Never auto-plays or interrupts active gameplay.
 * - Connects to a real eligible rewarded-ad provider when registered on window.__TYPE_OR_DIE_AD_PROVIDER__.
 */

export interface RewardedAdOutcome {
  status: 'rewarded' | 'skipped' | 'unavailable' | 'failed';
  message: string;
}

export interface ExternalAdProvider {
  isRewardedAvailable: () => boolean;
  showRewardedAd: () => Promise<'completed' | 'skipped' | 'failed'>;
  renderBanner?: (container: HTMLElement, slotId: 'top' | 'bottom') => () => void;
}

declare global {
  interface Window {
    __TYPE_OR_DIE_AD_PROVIDER__?: ExternalAdProvider;
  }
}

export function getAdProvider(): ExternalAdProvider | null {
  if (typeof window === 'undefined') return null;
  return window.__TYPE_OR_DIE_AD_PROVIDER__ ?? null;
}

export function isRewardedAdAvailable(): boolean {
  const provider = getAdProvider();
  if (!provider) return false;
  try {
    return provider.isRewardedAvailable();
  } catch {
    return false;
  }
}

export async function requestRewardedExtraLife(): Promise<RewardedAdOutcome> {
  const provider = getAdProvider();
  if (!provider || !isRewardedAdAvailable()) {
    return {
      status: 'unavailable',
      message: 'No rewarded ad is available right now. You can restart immediately.',
    };
  }

  try {
    const result = await provider.showRewardedAd();
    if (result === 'completed') {
      return {
        status: 'rewarded',
        message: 'Extra life granted. Good luck!',
      };
    }
    if (result === 'skipped') {
      return {
        status: 'skipped',
        message: 'Ad was skipped. No extra life was granted.',
      };
    }
    return {
      status: 'failed',
      message: 'The ad failed to complete. No extra life was granted.',
    };
  } catch {
    return {
      status: 'failed',
      message: 'Unable to load a rewarded ad at the moment.',
    };
  }
}

export function mountBannerSlot(
  container: HTMLElement,
  slotId: 'top' | 'bottom',
): (() => void) | null {
  const provider = getAdProvider();
  if (!provider?.renderBanner) return null;
  try {
    return provider.renderBanner(container, slotId);
  } catch {
    return null;
  }
}
