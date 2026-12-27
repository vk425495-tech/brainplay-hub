import { ADS_CONFIG } from '../config/ads';
import { isNativeApp } from '../config/app';

let admobModule = null;
let initialized = false;
let bannerVisible = false;
let gamesCompletedSinceAd = 0;

async function getAdMob() {
  if (!isNativeApp() || !ADS_CONFIG.admobEnabled) return null;
  if (admobModule) return admobModule;
  try {
    const mod = await import('@capacitor-community/admob');
    admobModule = mod;
    return mod;
  } catch (err) {
    console.warn('AdMob plugin unavailable:', err);
    return null;
  }
}

/**
 * Initialize Google AdMob inside Capacitor Android/iOS with strict
 * Google Play Families / COPPA kids-safe settings.
 */
export async function initAdMob() {
  if (initialized) return;
  const mod = await getAdMob();
  if (!mod) return;
  try {
    const { AdMob, MaxAdContentRating } = mod;
    await AdMob.initialize({
      initializeForTesting: Boolean(ADS_CONFIG.useTestAds),
      tagForChildDirectedTreatment: true,
      tagForUnderAgeOfConsent: true,
      maxAdContentRating: MaxAdContentRating?.General ?? 'G',
    });
    initialized = true;
    await showBannerAd();
  } catch (err) {
    console.warn('AdMob init error:', err);
  }
}

export async function showBannerAd() {
  if (bannerVisible) return;
  const mod = await getAdMob();
  if (!mod) return;
  try {
    const { AdMob, BannerAdPosition, BannerAdSize } = mod;
    await AdMob.showBanner({
      adId: ADS_CONFIG.apkAdMob.bannerUnitId,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: Boolean(ADS_CONFIG.useTestAds),
    });
    bannerVisible = true;
  } catch (err) {
    console.warn('AdMob banner error:', err);
  }
}

export async function hideBannerAd() {
  if (!bannerVisible) return;
  const mod = await getAdMob();
  if (!mod) return;
  try {
    await mod.AdMob.hideBanner();
    bannerVisible = false;
  } catch {
    // Ignore
  }
}

/**
 * Shows an interstitial ad only BETWEEN matches (never mid-game),
 * and at most every 2 completed matches for a great kids-friendly experience.
 */
export async function showInterstitialAfterGame() {
  gamesCompletedSinceAd += 1;
  if (gamesCompletedSinceAd < 2) return;
  const mod = await getAdMob();
  if (!mod) return;
  try {
    const { AdMob } = mod;
    await AdMob.prepareInterstitial({
      adId: ADS_CONFIG.apkAdMob.interstitialUnitId,
      isTesting: Boolean(ADS_CONFIG.useTestAds),
    });
    await AdMob.showInterstitial();
    gamesCompletedSinceAd = 0;
  } catch (err) {
    console.warn('AdMob interstitial error:', err);
  }
}

/**
 * Shows an AdMob Rewarded video so a player can earn +1 Extra Life.
 * Resolves { rewarded: true } only after the user finishes watching the video.
 * On web browsers (non-native), returns { rewarded: false, reason: 'web' }.
 */
export async function showRewardedExtraLife() {
  if (!isNativeApp() || !ADS_CONFIG.admobEnabled) {
    return { rewarded: false, reason: 'web' };
  }
  const mod = await getAdMob();
  if (!mod) return { rewarded: false, reason: 'unavailable' };

  const { AdMob, RewardAdPluginEvents } = mod;
  let earned = false;
  const listeners = [];

  const cleanup = () => {
    listeners.forEach((l) => {
      try { l.remove(); } catch {}
    });
  };

  try {
    if (RewardAdPluginEvents?.Rewarded) {
      listeners.push(
        await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
          earned = true;
        })
      );
    }

    await AdMob.prepareRewardVideoAd({
      adId: ADS_CONFIG.apkAdMob.rewardedUnitId,
      isTesting: Boolean(ADS_CONFIG.useTestAds),
    });
    const rewardItem = await AdMob.showRewardVideoAd();
    if (rewardItem && (rewardItem.amount > 0 || rewardItem.type)) {
      earned = true;
    }
    cleanup();
    return { rewarded: earned, reason: earned ? 'ok' : 'dismissed' };
  } catch (err) {
    cleanup();
    console.warn('AdMob rewarded video error:', err);
    return { rewarded: false, reason: 'error' };
  }
}

