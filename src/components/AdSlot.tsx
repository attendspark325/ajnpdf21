import { useEffect, useRef } from 'react';
import { SITE_CONFIG } from '../config/site';
import { usePremium } from '../premium/PremiumContext';

export type AllowedAdPlacement = 'tool-below-content' | 'between-sections' | 'blog-in-article';

export type DisallowedAdPlacement =
  | 'upload'
  | 'processing'
  | 'result'
  | 'error'
  | '404'
  | 'contact'
  | 'legal'
  | 'about';

export type AdPlacement = AllowedAdPlacement | DisallowedAdPlacement;

type SlotKey = keyof typeof SITE_CONFIG.adSlots;

const PLACEMENT_SLOT: Record<AllowedAdPlacement, SlotKey> = {
  'between-sections': 'toolBetweenSections',
  'tool-below-content': 'toolBelowContent',
  'blog-in-article': 'blogInArticle',
};

interface AdSlotProps {
  id: string;
  placement: AdPlacement;
  /** Override which configured unit to use (e.g. the blog list page). */
  slotKey?: SlotKey;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[] & { requestNonPersonalizedAds?: number };
  }
}

/**
 * A manual AdSense unit.
 *
 * Rules:
 * - Renders nothing unless ads are enabled, a publisher ID exists, the placement
 *   is allowed, and a real ad-unit ID is configured in SITE_CONFIG.adSlots.
 *   (Auto ads need none of this; they are switched on in the AdSense dashboard.)
 * - Never on upload, processing, result, error, 404, contact, legal or about areas.
 * - Asks Google to fill the unit once mounted, and collapses if no ad is returned,
 *   so visitors never see an empty "Advertisement" box.
 */
export function AdSlot({ id, placement, slotKey }: AdSlotProps) {
  const publisherId = SITE_CONFIG.adsensePublisherId.trim();
  const allowed = placement in PLACEMENT_SLOT;
  const unit = allowed ? SITE_CONFIG.adSlots[slotKey ?? PLACEMENT_SLOT[placement as AllowedAdPlacement]]?.trim() : '';
  const requested = useRef(false);

  const { premium } = usePremium();
  const active = SITE_CONFIG.adsEnabled && Boolean(publisherId) && allowed && Boolean(unit) && !premium;

  useEffect(() => {
    if (!active || requested.current) return;
    requested.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ad blockers or a not-yet-approved site: leave the slot collapsed.
    }
  }, [active]);

  if (!active) return null;

  return (
    <aside id={id} aria-label="Advertisement" data-ad-placement={placement} className="ajn-ad my-12 pt-6">
      <span className="block text-center text-[11px] font-medium uppercase tracking-wider text-gray-400 mb-2">
        Advertisement
      </span>
      <ins
        className="adsbygoogle block w-full min-h-[100px]"
        data-ad-client={publisherId}
        data-ad-slot={unit}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
