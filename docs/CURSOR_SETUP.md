# Cursor Setup — BookFlow AI

## Goal

Use Cursor as the local AI development environment for the existing BookFlow AI repository and the new standalone Expo mobile app.

Repository: https://github.com/ZealotObryan/bookflow-ai
Mobile development branch: `feature/mobile-native-foundation`

## 1. Install on Windows

Install:

1. Cursor: https://cursor.com/download
2. Git for Windows: https://git-scm.com/downloads
3. Node.js LTS: https://nodejs.org/
4. Expo Go on an Android phone from Google Play (for early device previews)

Optional later:

- Android Studio: https://developer.android.com/studio (emulator, SDK and native debugging)
- Expo account: https://expo.dev/ (cloud builds and distribution)
- Apple Developer account: only needed for Apple signing, TestFlight/App Store distribution

Use the Node.js LTS release supported by the current Expo SDK. Verify the required version against Expo's current documentation rather than installing an arbitrary version.

## 2. Clone the repository

Open PowerShell or Cursor's terminal:

```powershell
git clone https://github.com/ZealotObryan/bookflow-ai.git
cd bookflow-ai
git fetch origin
git checkout feature/mobile-native-foundation
git pull
```

If the branch has not yet been fetched locally:

```powershell
git fetch origin feature/mobile-native-foundation:feature/mobile-native-foundation
git checkout feature/mobile-native-foundation
```

Open the repository folder in Cursor: **File → Open Folder**.

## 3. Verify the environment

Run:

```powershell
git --version
node --version
npm --version
```

Do not run mobile scaffolding commands until the repository audit and architecture review are complete.

## 4. Configure Cursor

- Open the repository root, not only apps/web.
- Allow Cursor to index the repository.
- Use Ask/Plan mode for the initial audit.
- Review every proposed plan before Agent mode changes files.
- Keep terminal commands visible and inspect diffs.
- Use a feature branch for each logical change.
- Never paste production credentials into Cursor chat.
- Never approve destructive commands, migrations or deployment commands without reviewing their exact effects.

Cursor reads the repository's `AGENTS.md`. Follow the project-wide rules there and the mobile architecture in `docs/MOBILE_ARCHITECTURE.md`.

## 5. First Cursor prompt — read-only audit

Paste this into Cursor Ask or Plan mode:

---

You are working in the existing BookFlow AI repository. Read `AGENTS.md`, `README.md` and `docs/MOBILE_ARCHITECTURE.md` first.

We have decided to keep the existing Next.js website and add a fully standalone React Native + Expo application for Android and iOS under `apps/mobile`.

This task is READ-ONLY. Do not create, modify, delete, install or format any files. Do not run migrations, deployments or production writes.

Inspect the repository and report:

1. Current web, API and database architecture.
2. Existing authentication/session flow, including token/cookie behavior, expiry and refresh.
3. All API routes relevant to identity, business selection, dashboard, bookings, customers, services, employees, reports and notifications.
4. Request/response schemas and pagination/error conventions for those routes.
5. How business membership and tenant authorization are enforced.
6. Which endpoints are safe and ready for a native client, and which need backend changes.
7. Existing tests and CI checks relevant to the mobile client.
8. Existing deployment environments and whether a staging API is available.
9. Required mobile configuration, deep-link domains and notification prerequisites.
10. Risks, unknowns and recommended implementation sequence.

For each finding, cite exact repository file paths and relevant symbols. Distinguish verified facts from assumptions. Do not invent API endpoints or claim an integration is complete based on placeholder code.

End with a proposed first implementation PR scope. Wait for approval before making changes.

---

## 6. Local device preview — only after mobile scaffold is approved

Once the Expo app exists and dependencies are installed, the normal development command will be:

```powershell
npx expo start
```

Install Expo Go on Android, connect the phone and computer to the same network, then scan the development QR code. If LAN discovery is blocked, use Expo's documented tunnel option.

Do not expect the iOS Simulator to run natively on Windows. iOS development can be performed on Windows, but iOS simulator testing requires macOS; cloud builds and physical-device distribution have separate Apple signing requirements.

## 7. Official resources

- Cursor download: https://cursor.com/download
- Cursor docs: https://cursor.com/docs
- Cursor rules: https://cursor.com/docs/context/rules
- Expo docs: https://docs.expo.dev/
- Expo create project: https://docs.expo.dev/get-started/create-a-project/
- Expo Router: https://docs.expo.dev/router/introduction/
- Expo development builds: https://docs.expo.dev/develop/development-builds/introduction/
- Expo EAS Build: https://docs.expo.dev/build/introduction/
- React Native: https://reactnative.dev/docs/getting-started
- Android Studio: https://developer.android.com/studio
- Apple Developer: https://developer.apple.com/programs/

## 8. Security reminders

- Never commit `.env`, API keys, database URLs, private signing keys or service credentials.
- Never place secrets in `EXPO_PUBLIC_*` variables; those values are bundled into the client.
- Use SecureStore/keychain for supported sensitive client credentials.
- Client-side checks are UX only; authorization belongs on the API.
- Test with non-production accounts and a safe development/staging backend.
- Do not merge or deploy without explicit approval.
