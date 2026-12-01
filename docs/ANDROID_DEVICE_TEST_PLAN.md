# BookFlow AI — Android Device Test Plan

## Goal

Validate the standalone Expo Android application on a physical Android phone before any public release.

## Build and environment gates

- [ ] EAS account access and project ownership confirmed.
- [ ] Preview APK built from the reviewed feature branch.
- [ ] APK points to a dedicated staging API and staging database, not the live production database.
- [ ] Staging data contains test businesses, users, services, customers and bookings only.
- [ ] HTTPS is enabled for the staging API.
- [ ] Android package identifier and app signing configuration verified.
- [ ] APK checksum and build commit recorded with the test results.

Do not distribute an APK configured against production while testing booking creation, confirmation, cancellation, customer creation or business settings. These actions mutate server data.

## Device details

Record:
- Phone manufacturer/model:
- Android version:
- Available storage:
- Network used (Wi-Fi / mobile data):
- APK version and commit:
- API environment:

## Test cases

### Installation and launch
- [ ] Install the APK using Android's package installer.
- [ ] Launch and confirm the BookFlow AI icon and splash screen.
- [ ] Close and relaunch the app.
- [ ] Verify app content stays within screen bounds and respects system navigation areas.

### Authentication and tenant access
- [ ] Sign in with a staging account.
- [ ] Force-close and relaunch; verify expected session persistence.
- [ ] Sign out and verify protected screens cannot be reopened with the old session.
- [ ] Switch between two staging businesses where the account has membership.
- [ ] Verify a user cannot access another tenant by changing an identifier or replaying a request.

### Bookings
- [ ] Load the live staging booking list.
- [ ] Create a booking for an existing customer using an available slot.
- [ ] Create a booking for a new customer.
- [ ] Verify server-side availability revalidation rejects a slot that is no longer available.
- [ ] Confirm a booking hold before it expires.
- [ ] Cancel a test booking and verify the updated server state.
- [ ] Tap submit repeatedly and verify duplicate bookings are not created.

### Customers and communications
- [ ] Search and open customer records.
- [ ] Open the native phone dialler from a customer record.
- [ ] Open WhatsApp using the customer's international-format phone number.
- [ ] Verify missing phone numbers do not show broken communication actions.

### Connectivity and resilience
- [ ] Repeat read-only navigation on Wi-Fi.
- [ ] Repeat read-only navigation on mobile data.
- [ ] Briefly disconnect the network and confirm the app reports failure clearly.
- [ ] Confirm the app never reports a booking as successful when the server did not confirm it.
- [ ] Reconnect and verify data refreshes from the server.

### Usability and accessibility
- [ ] Test portrait layout at the phone's default font size.
- [ ] Increase Android font/display size and inspect clipping/overlap.
- [ ] Open the keyboard in each form and verify fields/actions remain reachable.
- [ ] Check back navigation, touch target sizes and loading/error/empty states.
- [ ] Check long names, long service labels and narrow screen widths.

## Defect log

For every issue record:
- Screen and steps to reproduce
- Expected result
- Actual result
- Screenshot or screen recording (redact customer and account data)
- Android version and network
- Severity: blocker / major / minor

## Release gate

No production rollout until all blocker and major defects are resolved, tenant isolation is verified, API security checks pass, signed builds are reproducible, and privacy/store disclosures are complete.
