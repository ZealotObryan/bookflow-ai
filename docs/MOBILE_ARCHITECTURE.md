# BookFlow AI Native Mobile Architecture

**Status:** Native foundation and mobile authentication API are implemented on the feature branch; validation is in progress.
**Decision:** Keep the existing web application and add standalone Android and iOS applications.
**Branch:** `feature/mobile-native-foundation`

## 1. Product decision

BookFlow AI will have two first-class clients:

- Web: existing Next.js application, retained for desktop and browser workflows.
- Mobile: a dedicated React Native application for Android and iOS, distributed through Google Play and Apple App Store.

The mobile app must be a real native application, not a WebView wrapper or a PWA packaged as an app.

Both clients use the existing FastAPI backend and PostgreSQL database. The backend remains the authority for business rules, bookings, availability, permissions, payments and tenant isolation.

## 2. Target repository structure

Introduce the mobile app without moving or rewriting existing applications:

```text
apps/
  api/       # Existing FastAPI API
  web/       # Existing Next.js website
  mobile/    # New Expo + React Native application
docs/
  MOBILE_ARCHITECTURE.md
  DEVELOPMENT_SETUP.md
```

Do not convert the root npm workspace or change deployment roots as part of the initial mobile foundation. First inspect the existing lockfile, CI, Vercel and Render configuration. Workspace integration can be a separately reviewed change.

## 3. Mobile stack

The initial app scaffold uses Expo SDK 57 is used for the initial device-preview path. Its pinned React Native and TypeScript versions are checked in CI. Upgrade after the Expo SDK 58 Go client is available and validate with Expo Doctor.

## 4. Mobile stack

- React Native with Expo (managed/CNG workflow)
- TypeScript with strict mode
- Expo Router for file-based navigation
- TanStack Query is a planned addition for API server state and caching; the initial screens currently use focused request hooks/state
- A small typed API client using the existing HTTP API
- Expo SecureStore for rotating native refresh credentials
- Expo Notifications for push notification registration and handling
- Expo Image Picker / Camera only where required by approved product workflows
- Expo Local Authentication for optional biometric re-entry, never as a replacement for server authentication
- EAS Build and EAS Submit for signed Android/iOS builds and store submission workflows

Choose compatible, currently supported package versions at implementation time. Do not blindly copy dependency versions from old examples.

## 5. System architecture

```text
Android app (React Native)       iOS app (React Native)
              \                  /
               \                /
                BookFlow Mobile Client
                         |
                 HTTPS / JSON API
                         |
                  Existing FastAPI
                         |
              Authentication + tenant
                  authorization
                         |
                 Existing PostgreSQL

Existing Next.js web app ----/ same API
```

The mobile client must not connect directly to PostgreSQL, contain database credentials, or duplicate authoritative business logic.

## 6. Authentication and tenant safety

The existing browser auth uses a refresh token in an HTTP-only cookie and requires same-origin refresh. Native clients use dedicated endpoints added on this branch: `POST /auth/mobile/login`, `POST /auth/mobile/refresh`, and `POST /auth/mobile/logout`. Mobile login/refresh return rotating refresh tokens in the HTTPS JSON body; the client stores these only in platform secure storage. Access tokens remain in memory.

The API routes have been added on this feature branch. They require code review and CI validation before deployment.

Requirements:

1. Never store passwords or long-lived credentials in AsyncStorage, plain files, source code or logs.
2. Store the rotating native refresh token in SecureStore/Keychain; keep access tokens in memory.
3. Keep the existing browser cookie/session flow unchanged; native clients use the dedicated mobile endpoints.
4. Rotate refresh tokens, revoke expired/replayed tokens, apply rate limits and test these behaviors. Do not weaken existing web authentication.
5. Enforce business membership and role permissions on every API request, server-side.
6. Never trust a client-supplied business ID as proof of membership.
7. Handle logout, token expiry, account switching and revoked sessions.
8. Never include real user data or secrets in fixtures, screenshots, telemetry or logs.
9. Keep PR #33 tenant-access security work separate; do not bypass or assume it is complete.

## 7. Initial mobile information architecture

Primary bottom navigation:

- Home
- Bookings
- Customers
- Reports (subject to existing API capability)
- More

Secondary screens:

- Sign in / registration
- Business selection and onboarding
- Booking list, live-availability-based booking creation, details, confirm/cancel and reschedule (where supported by the API)
- Customer list, quick customer creation during booking and call/WhatsApp shortcuts
- Services and employees
- Notifications
- Business settings and profile
- Help and support

The exact screens and available actions must follow verified backend capabilities. Do not ship non-functional controls or fabricated metrics.

## 8. Native capabilities

Plan and implement incrementally:

- Push notifications for booking lifecycle events
- Native share sheet for public booking links
- Deep links into the relevant booking/customer screen, after authentication and authorization
- Camera and image picker for supported business/customer media workflows
- Calendar integration only after reviewing the existing calendar model and sync behavior
- Biometric re-entry as an optional convenience
- Platform-native navigation, safe areas, keyboard behavior and accessibility

Push notifications must not expose sensitive customer details on lock screens by default. Notification taps must fetch current authorized data from the API.

## 9. Offline and low-connectivity strategy

Optimize for Malawi's variable mobile connectivity:

- Small payloads, pagination and conservative image sizes
- Clear offline/online and retry states
- Cache appropriate read-only server data with TanStack Query
- Avoid presenting stale data as current
- Do not queue booking create/update/cancel mutations blindly
- Booking availability and confirmation must always be revalidated by the server
- If offline drafts are introduced, label them as drafts and require online confirmation
- Never claim a booking is confirmed until the API confirms it

Offline-first transactional booking is out of scope for the first release.

## 10. Environments and configuration

Use distinct development, staging and production API base URLs. Keep configuration public/non-secret only. Never put backend secrets, database URLs, provider credentials or signing secrets in EXPO_PUBLIC variables.

Do not point early mobile development at production write endpoints by default. Use a development/staging environment and test accounts. Confirm whether the existing Render API has a safe staging deployment before integration tests.

## 11. Quality and release gates

Before beta:

- Login, logout, expiry and session revocation tested
- Business switching and tenant boundary tests passed
- Booking create/update/cancel tested against real API behavior
- No fake production data or dead controls
- Android and iOS device testing
- Network loss, timeout, retry and stale-cache tests
- Accessibility, dynamic text, keyboard, safe-area and small-screen checks
- Push permission opt-in and notification privacy reviewed
- Crash/error monitoring configured without sensitive payloads
- Privacy policy, support contact, store metadata and app screenshots prepared

Store release requires developer accounts, signing credentials, privacy disclosures and review compliance. Never commit signing keys or credentials.

## 12. Delivery phases

1. Repository and API audit (read-only)
2. Authentication/API compatibility decision
3. Expo app skeleton and navigation
4. Secure authentication and business selection
5. Read-only dashboard and bookings
6. Booking mutations and customer workflows
7. Services, staff, settings and reports
8. Push notifications and native integrations
9. Offline resilience, accessibility and performance
10. Device QA, EAS builds, TestFlight and Google Play testing
11. Store release

Each phase should be a small feature branch/PR with tests and review. No automatic merge or deployment.

## 13. Explicit non-goals for the first milestone

- Replacing the website
- Rewriting the FastAPI backend
- Moving the database
- WebView packaging
- Blindly sharing React web components with React Native
- Adding a new payment provider
- Assuming WhatsApp Business API is fully operational
- Offline booking confirmation
- Production store submission before security and QA gates pass
