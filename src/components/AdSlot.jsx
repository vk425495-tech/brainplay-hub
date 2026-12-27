import React from 'react';
import { ADS_CONFIG } from '../config/ads';
import { isNativeApp } from '../config/app';

/**
 * Policy-safe Kids Ad Slot placeholder.
 * Inside the Android APK, real Google AdMob native adaptive banner renders at the bottom.
 */
export default function AdSlot({ placement = 'home' }) {
  if (isNativeApp()) return null;
  if (!ADS_CONFIG.enabled && !ADS_CONFIG.showPlaceholderSlots) return null;

  return (
    <div className="ad-slot" data-ad-placement={placement}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span className="ad-badge">AD SPACE</span>
        <span>
          Future Ads Ready (AdSense / AdMob) — Kids-safe banner slot
        </span>
      </div>
      <span style={{ fontSize: '0.72rem', opacity: 0.7 }}>
        {placement === 'footer' ? '320×50' : 'Responsive'}
      </span>
    </div>
  );
}
