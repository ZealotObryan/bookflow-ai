# BookFlow AI — Development Setup

Cursor is not part of the BookFlow AI development workflow. Changes are implemented and reviewed directly in the repository's feature branches, with GitHub Actions used for automated checks.

## Mobile application

The native application lives in `apps/mobile` and uses React Native, Expo SDK 57, TypeScript and Expo Router. Android and iOS share this mobile codebase; the existing Next.js website remains a separate client.

## Local requirements

- Node.js 22 LTS or newer compatible Node 22 release
- npm 10+
- Expo Go compatible with SDK 57 for initial Android device previews
- Android Studio is optional for an emulator and native Android debugging
- macOS with Xcode is required for a local iOS Simulator/build; Windows developers can use EAS cloud builds and iOS TestFlight distribution with Apple signing credentials

## Clone and run

```powershell
git clone https://github.com/ZealotObryan/bookflow-ai.git
cd bookflow-ai
git checkout feature/mobile-native-foundation
cd apps/mobile
npm install
copy .env.example .env
```

Set `EXPO_PUBLIC_API_BASE_URL` in `.env`. For a physical phone on the same Wi-Fi network, use the computer's LAN IP, for example:

```env
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.20:8000/api/v1
```

Do not use `localhost` from a physical Android phone; it refers to the phone itself. Do not place secrets in `EXPO_PUBLIC_*` variables because they are bundled into the client.

Start the development server:

```powershell
npx expo start
```

Scan the QR code with Expo Go. SDK 57 is selected for the initial Expo Go device-preview path while SDK 58 is transitioning to its matching Expo Go release. Production development should move to a custom development build before native features are finalized.

## API prerequisites

The mobile app uses the native session endpoints:

- `POST /api/v1/auth/mobile/login`
- `POST /api/v1/auth/mobile/refresh`
- `POST /api/v1/auth/mobile/logout`
- `GET /api/v1/auth/me`

The native login/refresh endpoints return rotating refresh tokens in the HTTPS JSON response body. The app stores the refresh token using Expo SecureStore (Android Keystore / iOS Keychain). Access tokens remain in application memory. Never store passwords or access tokens in AsyncStorage.

The API deployment must include the mobile auth changes before a device can authenticate. Do not point a test build at production until the API branch is reviewed, merged and deployed. Prefer a dedicated staging API and test accounts.

## Commands

```powershell
npm run typecheck
npx expo install --check
npx expo-doctor
```

## Builds

EAS build profiles are defined in `eas.json`:

- development: internal development client
- preview: internal distribution
- production: signed store builds

EAS requires an Expo account. Google Play publishing requires a Google Play developer account. iOS distribution and App Store submission require Apple Developer Program membership and signing credentials.

## Security

- Never commit `.env`, credentials, signing files or provider secrets.
- Never place API keys, database URLs or backend secrets in `EXPO_PUBLIC_*`.
- Server-side authentication and tenant authorization remain authoritative.
- Use a staging backend and non-production test accounts.
- Never claim an appointment is confirmed until the API confirms it.
- Review changes and CI before merging; do not deploy automatically.
