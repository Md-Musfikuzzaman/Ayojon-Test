# Browser camera, calendar and event map update

- Camera: browser uses getUserMedia for live webcam preview and capture; native Android/iOS continue using Expo ImagePicker camera. Gallery remains the file/photo picker. Browser requires a webcam and localhost or HTTPS and permission.
- Calendar and time: browser opens an actual calendar with month navigation, plus scrollable hour/minute columns. Mobile uses the existing native date/time picker.
- Create/Edit event: type a location such as Mirpur, tap Search or press Enter, select one of the results. Map marks returned results; tap a marker to see its name. Select a result in the list to save it to the event.
- Current location uses Expo Location with foreground permission. Native reverse geocoding uses Expo when available, and browser uses the backend reverse lookup. Coordinates are stored internally; event details and schedule show place names, not numeric latitude/longitude.
- Map runs in Expo-compatible WebView on Android/iOS and an iframe in browser. Backend serves Leaflet map and OpenStreetMap data/attribution. Public Nominatim has no autocomplete; explicit button/Enter requests only, shared 1.1-second pacing, bounded cache and queue. For heavy use configure a dedicated Nominatim-compatible endpoint with GEOCODER_URL. Search may return ambiguous names; verify your chosen event location.
- OpenStreetMap is an external service; connectivity/provider availability and place coverage affect results. Browser geolocation may be approximate. No paid key needed for small student demo use.

## Install/update
1. Back up the existing repository; copy the extracted files into that repository, retaining .git, .env, server/.env and EAS project settings.
2. Run `npm ci` at frontend root. For local backend also run `cd server; npm ci; cd ..`.
3. Commit/push. Resume Render and deploy the latest commit; the server now needs Leaflet from its updated package-lock.json. Existing Neon database is retained, no reseed.
4. Before APK build, run `npx expo start --clear`, then press w for browser. Use a localhost tab and allow camera/location. Check Search returns multiple matching names, map shows pins, select result, publish. Check attendee event details only displays location name.
5. On phone test Expo Go compatible with SDK 54, including native camera and date/time spinner, then build new APK when ready. `npx eas-cli@latest build --platform android --profile preview`.

## Testing
`npx tsc --noEmit`, `npx expo lint`, `node server/test-places-routes.js`, `node server/test-device-routes.js`
The route tests mock the external provider/database boundary. Actual place search, webcam, GPS and native picker still need live testing on your devices.
