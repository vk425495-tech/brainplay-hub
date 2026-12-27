# BrainPlay Hub — Saved Release Record (For Future Updates)

## App Identity
- **App Name:** BrainPlay Hub
- **Package Name (`applicationId`):** `com.brainplayhub.games`
- **Uploaded Store Version:** `versionName "1.1"` (`versionCode 2`)
- **Uploaded Store:** PhonePe Indus Appstore (Accepted with run `#52079617144`)
- **Target / Min SDK:** `targetSdk 35` / `minSdk 23`

## Permanent Signing Keystore
- **Status:** Permanently locked in GitHub Repo **Settings → Secrets → Actions**
  - `KEYSTORE_BASE64`
  - `KEYSTORE_PASSWORD`
  - `KEY_ALIAS` (`brainplayhub`)
  - `KEY_PASSWORD`
- **Origin Run:** `#52069492644` (also back up `BrainPlayHub-Keystore-BACKUP` ZIP from GitHub Actions to Google Drive — artifacts expire after 30 days!)

## Live AdMob Configuration (LIVE Earning Mode ON)
- **Mode:** `useTestAds: false` (`src/config/ads.js`), `initializeForTesting: false` (`capacitor.config.json`)
- **Child-Directed / COPPA Safe:** `tagForChildDirectedTreatment: true`, `tagForUnderAgeOfConsent: true`, `maxAdContentRating: 'G'`
- **App ID:** `ca-app-pub-5735252066043204~2480303885`
- **Banner Ad Unit:** `ca-app-pub-5735252066043204/5186358271`
- **Interstitial Ad Unit:** `ca-app-pub-5735252066043204/5270118757`
- **Rewarded (`+1 Extra Life`) Ad Unit:** `ca-app-pub-5735252066043204/5960383897`

## Live URLs
- **Website (Primary):** https://brainplayhub.cloud.run
- **Privacy Policy:** https://brainplayhub.cloud.run/privacy
- **Terms of Service:** https://brainplayhub.cloud.run/terms
- **Support Email:** `vk425495@gmail.com`
- **GitHub Repo:** https://github.com/vk425495-tech/brainplay-hub

## Store Assets (`store-assets/`)
- `app-logo.jpg`
- `feature-banner.jpg`
- `screenshot-4-parchi.jpg`
- `screenshot-ludo-voice.jpg`
- `screenshot-saapsidi-chess.jpg`
- `brainplay-hub-promo.mp4` (21s, 1080×1920 vertical)

## How to Ship a Future Update (e.g. v1.2)
1. Make code/game changes and commit them.
2. Bump `versionCode` (e.g. `2` → `3`) and `versionName` (e.g. `"1.1"` → `"1.2"`) in `android/app/build.gradle`.
3. Push to `main` — GitHub Actions automatically builds and signs both the Release APK and AAB using the **exact same locked keystore**!
4. Download the new artifacts from **Actions** and upload to PhonePe Indus Appstore & Google Play Store.
