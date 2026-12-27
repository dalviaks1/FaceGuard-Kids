# FaceGuard Kids — Google Play Store Listing

## App Identity
- **App Title** (29 / 30 chars): `FaceGuard Kids: App Lock`
- **Short Description** (78 / 80 chars): `Parental app lock with on-device face scan, blink check & screen-time limits.`
- **Category**: Parenting
- **Content Rating**: Everyone (parental control utility managed by adults)
- **Pricing**: Free download (7-day free trial, then optional one-time permanent unlock — **no subscription**)
- **In-App Product ID**: `faceguard_lifetime_unlock`
- **One-Time Price**: **₹99 INR** *(India only — supports UPI, Cards & NetBanking via Google Play Billing)*
- **Country Availability**: **India only** *(In Play Console: Testing / Production → **Countries / regions** → Add **India** only)*
- **Free Tier After Trial**: Up to **2 locked apps** free forever
- **Contains Ads**: No

## Full Description
Keep your child's phone safe and simple with **FaceGuard Kids**—an easy-to-use app lock made for everyday parents.

Try everything **free for 7 days**. After your trial, keep up to 2 apps locked free forever, or pay **once** to unlock unlimited apps permanently—no monthly subscriptions or surprise charges.

Instead of relying on easy-to-guess passcodes alone, FaceGuard Kids protects restricted apps with an instant **on-device face-scan gate** and blink liveness check. When a child taps a locked app, FaceGuard Kids immediately prompts for parent verification before any content opens.

### Key Features
- **Instant Face-Scan Gate**: Intercept locked apps (video, social, games, or browser) with a full-screen front-camera check before they open.
- **Blink Liveness Check**: Helps block spoofing attempts from printed photos or second screens.
- **6-Digit Fallback Master PIN**: Backup PIN hashed locally on the device using salted SHA-256.
- **Flexible App Lock Controls**: Toggle protection on individual apps with one tap.
- **Schedules & Daily Time Caps**: Set allowed hours (such as 4:00 PM – 6:00 PM), overnight bedtime locks, and per-app daily limits.
- **Configurable Grace Period**: Keep an app unlocked for 5, 15, 30, or 60 minutes after parent verification, or until manually re-locked.
- **Activity & Attempt Log**: Review a clear timeline of opened apps, parent unlocks (Face vs. PIN), and alerts when an unrecognized face tries to access a locked app.
- **Private by Design**: All facial templates, PIN hashes, rules, and activity logs stay strictly on your device. No biometric photos are ever uploaded to external servers.

### Required Permissions
- **Camera**: Used strictly on-device for parent face enrollment and live verification.
- **Usage Access**: Detects when a restricted app is opened and measures daily screen time.
- **Display Over Other Apps**: Presents the Face-Scan Gate before a locked app becomes interactive.
- **Notifications** *(optional)*: Sends alerts for blocked attempts and daily limit completions.

## Release Notes (v1.0.0)
Initial release of FaceGuard Kids featuring on-device parent face enrollment, blink liveness verification, 6-digit fallback Master PIN, per-app lock toggles, daily time caps, allowed-hours schedules, bedtime lock, and local activity logging with CSV export.

## Data Safety Form Summary (Google Play Console)
- **Does your app collect or share any of the required user data types?** No *(when running purely locally on-device with no remote analytics/backend).*
- **Camera / Photos & Videos**: Processed ephemerally on-device only; never transmitted off the device.
- **Data encrypted in transit**: Yes (if you later add optional cloud sync).
- **Users can request data deletion**: Users can reset and delete all stored data directly inside **Setup & Security → Reset Demo / Clear Data**.

## Prominent Disclosure Copy (Show before requesting Usage Access & Overlay)
> "FaceGuard Kids uses **Usage Access** and **Display Over Other Apps** to detect when a parent-locked app is opened on this device and immediately display the parent face-scan lock screen. App usage records stay locally on this device and are never sold or shared."

## Play Store Graphics Checklist
- App Icon: `512 × 512` PNG/JPG (32-bit, no transparency for Play Store icon)
- Feature Graphic: `1024 × 500` PNG/JPG (banner provided in Launch Kit)
- Phone Screenshots: Minimum 2 screenshots (`1080 × 1920` or `1080 × 2400`) — recommended:
  1. Parent Dashboard (App Lock Controls & Daily Caps)
  2. Full-Screen Face-Scan Gate (Live Verification & Blink Check)
  3. Schedules & Time Limits (24-Hour Allowed Window Timeline)
  4. Activity & Attempt Log (Blocked Face Alerts)
