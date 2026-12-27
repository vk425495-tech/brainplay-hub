/**
 * Kids-safe Ads Configuration for BrainPlay Hub:
 * - Web: Google AdSense (requires custom .in/.com domain)
 * - Android APK / Play Store: Google AdMob via Capacitor
 *
 * IMPORTANT:
 * While testing, keep useTestAds: true so Google official test ads load safely
 * (never click your own live ads!). Once your AdMob account & Play Store listing
 * are approved, set useTestAds: false and paste your real IDs below AND in
 * android/app/src/main/AndroidManifest.xml.
 *
 * Also keep child-directed treatment enabled (COPPA / Google Play Families Policy).
 */
export const ADS_CONFIG = {
  // Web AdSense (enable after .in/.com approval)
  enabled: false,
  showPlaceholderSlots: true,

  // Android AdMob (enabled inside native APK automatically!)
  admobEnabled: true,
  useTestAds: true, // Switch to false ONLY when pasting your real approved AdMob IDs

  webAdSense: {
    clientId: 'ca-pub-XXXXXXXXXXXXXXXX',
    homeBannerSlotId: '0000000001',
    gameFooterSlotId: '0000000002',
    rewardedSlotId: '0000000003',
  },

  apkAdMob: {
    // Real Google AdMob Android App ID (also updated in AndroidManifest.xml):
    appId: 'ca-app-pub-5735252066043204~2480303885',

    // Real Banner, Interstitial & Rewarded Ad Unit IDs (all set!):
    bannerUnitId: 'ca-app-pub-5735252066043204/5186358271',
    interstitialUnitId: 'ca-app-pub-5735252066043204/5270118757',
    rewardedUnitId: 'ca-app-pub-5735252066043204/5960383897',
  },
};
