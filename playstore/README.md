# FaceGuard Kids — Google Play Launch Guide

This folder contains everything prepared to take **FaceGuard Kids** from this web prototype into a signed **Android App Bundle (`.aab`)** for Google Play.

## Included Files
- `STORE_LISTING.md` — Play Store title, short & full descriptions, Data Safety answers, release notes, and prominent permission disclosure text.
- `PRIVACY_POLICY.md` — Ready-to-host Privacy Policy aligned with local-only biometric storage, COPPA, and Google Play Families Policy.
- `app.json` — Expo configuration with Android package `com.faceguardkids.app` and required permissions.
- `eas.json` — EAS Build profiles (`development`, `preview` APK, `production` AAB).
- `android-bridge/AppLockModule.kt` — Starter Kotlin bridge for `UsageStatsManager` foreground detection and `SYSTEM_ALERT_WINDOW` overlay intents.

## Build & Submit Steps
1. **Initialize the Expo app & copy config**
   ```bash
   npx create-expo-app faceguard-kids --template blank-typescript
   cd faceguard-kids
   npx expo install expo-camera expo-secure-store expo-local-authentication
   ```
   Copy `app.json`, `eas.json`, and port the UI screens/rules logic from `src/`.

2. **Generate native Android project & add the bridge**
   ```bash
   npx expo prebuild --platform android
   ```
   Place `android-bridge/AppLockModule.kt` inside `android/app/src/main/java/com/faceguardkids/applock/`, register its `ReactPackage` in `MainApplication.kt`, and run a foreground monitoring service that launches your Face-Scan Gate Activity when a locked package is detected.

3. **Build the signed `.aab` for Google Play**
   ```bash
   npm install -g eas-cli
   eas login
   eas build --platform android --profile production
   ```

4. **Upload in Google Play Console**
   - Fill in `[YOUR_NAME_OR_COMPANY]` and `[YOUR_SUPPORT_EMAIL]` in `PRIVACY_POLICY.md` and host it at a public HTTPS URL.
   - Upload the `.aab` to **Internal / Closed Testing** first (new personal Play accounts must complete 14 days of closed testing with 12 testers before Production access).
   - Paste the copy from `STORE_LISTING.md`, upload the `512×512` icon & `1024×500` feature graphic, and complete the Data Safety & Content Rating forms.
