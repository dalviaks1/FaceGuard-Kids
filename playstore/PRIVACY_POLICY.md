# Privacy Policy — FaceGuard Kids

**Effective Date:** December 20, 2026  
**Developer:** [YOUR_NAME_OR_COMPANY]  
**Contact:** [YOUR_SUPPORT_EMAIL]

FaceGuard Kids ("we," "our," or "us") is committed to protecting the privacy of parents, guardians, and children. This Privacy Policy explains how our app handles information on your device.

## 1. Local-Only Biometric Processing
FaceGuard Kids uses the device's front camera solely to enroll a parent's facial profile and verify identity when unlocking restricted apps.
- **No Cloud Uploads:** Camera frames, facial images, and local facial descriptors are processed **exclusively on the device** and are never uploaded to our servers or any third party.
- **No Facial Recognition Database:** We do not build, sell, or share biometric profiles across devices or services.
- **Blink Liveness Check:** Live camera frames used to check for natural blinking are analyzed in real-time memory and immediately discarded.

## 2. Credentials & Local Storage
- Your parent email label, salted SHA-256 password hash, salted SHA-256 6-digit Master PIN hash, app lock rules, schedules, and activity logs are stored **locally on the device** (using secure device storage such as Android Keystore / EncryptedSharedPreferences or `expo-secure-store`).
- We do not transmit your Master PIN or app usage logs to external servers.

## 3. Android Permissions We Use
To function as a parental control app lock, FaceGuard Kids may request:
- **Camera (`CAMERA`)**: Used locally to enroll and verify the parent's face and perform blink liveness checks.
- **Usage Access (`PACKAGE_USAGE_STATS`)**: Used locally to detect when a restricted app is launched and track daily screen-time caps configured by the parent.
- **Display Over Other Apps (`SYSTEM_ALERT_WINDOW`)**: Used to show the full-screen parent verification gate immediately before a locked app can be used.
- **Notifications (`POST_NOTIFICATIONS`)** *(optional)*: Used to notify the parent locally about blocked access attempts or daily time-limit completions.

We never use these permissions to read private message contents, browsing history URLs, or personal files inside other apps.

## 4. Children's Privacy (COPPA & Google Play Families Policy)
FaceGuard Kids is a parental management tool intended to be set up and controlled by a parent or legal guardian. Because all data remains locally on the device, we do not knowingly collect, store, or share personal information from children on remote servers, and the app contains **no third-party advertising** or behavioral tracking SDKs.

## 5. Data Control & Deletion
Parents can at any time:
- Re-enroll or remove the local parent face profile in **Setup & Security**.
- Clear the activity and attempt log in **Activity Log**.
- Permanently remove all locally stored settings and credentials by resetting data inside the app or uninstalling FaceGuard Kids.

## 6. Changes to This Policy
If we introduce optional cloud features in a future update, we will update this Privacy Policy and ask for explicit parent consent before any data leaves the device.

## 7. Contact Us
If you have questions about this Privacy Policy or FaceGuard Kids, contact us at **[YOUR_SUPPORT_EMAIL]**.
