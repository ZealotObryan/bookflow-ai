# BookFlow AI Mobile

Standalone React Native applications for Android and iOS, built with Expo.

## Current scope

- Native application foundation and navigation
- Secure native sign-in, refresh-token rotation and logout
- Business selection and first-business setup
- Live business dashboard, bookings, customers, services, team, resources and reports
- Account and business switching
- Booking creation from live service availability, confirmation/cancellation and customer call/WhatsApp shortcuts

The mobile app consumes the existing FastAPI API. It does not connect directly to PostgreSQL and does not ship mock production records.

## Development

See [../../docs/DEVELOPMENT_SETUP.md](../../docs/DEVELOPMENT_SETUP.md).

```bash
npm install
cp .env.example .env
npx expo start
```

Set `EXPO_PUBLIC_API_BASE_URL` to a reachable API base URL ending in `/api/v1`. For a physical device, use the development computer's LAN IP instead of localhost.

## API requirements

The API must have the native session routes:

- `POST /auth/mobile/login`
- `POST /auth/mobile/refresh`
- `POST /auth/mobile/logout`

The mobile client stores only the rotating refresh token in Expo SecureStore. Access tokens remain in memory.

## Validation

```bash
npm run typecheck
npx expo install --check
npx expo-doctor
```

The Android preview EAS profile is configured to produce an installable APK (rather than an Android App Bundle). A build still requires an authenticated EAS account, an API environment URL and a successful cloud build.

The project is not yet ready for store submission. Complete security review, physical-device testing, EAS signing setup, privacy disclosures and store metadata before release.
