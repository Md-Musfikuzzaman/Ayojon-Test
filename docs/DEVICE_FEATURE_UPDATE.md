# Device features update (Expo SDK 54)

## What changed
- Attendee and organizer profile: camera and device gallery, still supports existing preset avatars and initials.
- Create/Edit event: camera or gallery photo uploads, native calendar and scrolling time picker, custom address, GPS, latitude/longitude, and reverse geocoding (Lecture 07, slide 7). Existing preset banners and URL option remain.
- Explore: search arbitrary location names, and filter by existing/custom event locations.
- REST API: authenticated `POST /api/media`, read-only `GET /api/media/:id`. JPEGs stored in Neon, not ephemeral Render disk. Event create/edit accept latitude and longitude. Existing events without coordinates remain valid.

## Update existing deployment (no reset)
1. Copy updated files into your existing Git repository (retain .git, personal .env and existing EAS project configuration). Commit and push the updated code to the branch Render deploys from.
2. Resume Render if it is suspended. Deploy the updated commit. Keep existing DATABASE_URL. Startup applies additive migrations in server/schema.sql. No reseed.
3. Verify the existing Render /health endpoint responds.
4. In the frontend folder run `npm ci`. Retain your EAS preview environment EXPO_PUBLIC_API_URL (your Render HTTPS base, no /api).
5. Run `npx eas-cli@latest build --platform android --profile preview`.
6. Install the newly generated APK. Old APK does not gain native modules automatically.

## Verify on two phones
1. Profile > Edit > Camera / Gallery > Save changes. Close and reopen.
2. Organizer > Create event > Camera / Gallery. Preview, Next.
3. Tap Date for calendar; Start time for scrolling picker.
4. On Schedule & seats, type any location or click Use GPS. Grant the foreground permission. The address and coordinates display; inspect them before publishing. Find address resolves typed addresses; verify the returned coordinates because place names can be ambiguous. No background location tracking.
5. Publish, refresh the other phone, and confirm banner, schedule, location/coordinates.
6. Edit the event, keep or modify coordinates and banner, then verify on the other phone.
7. Deny camera/location permission or cancel picker; app should permit existing alternatives. GPS can be slow, and address resolution can fail if internet or device geocoding is unavailable.

## Verification scope
`npx tsc --noEmit`, `npx expo lint` and `node server/test-device-routes.js` (isolated route tests using mocked database boundary). Use the existing real API checks only with a disposable seeded database. Actual camera/gallery/GPS and native pickers must be tested on device; deployed Render/Neon was not modified by this code delivery.

## Storage
Photos are resized to up to 480px (avatar) / 1200px (banner) and compressed JPEG. Stored photo URLs are readable by anyone holding the random URL. Don't upload sensitive photos. Uploads are created when choosing the photo; canceled/replaced photos may remain in storage, and no automatic cleanup is included.
