# Ayojon — Final Term Project (Group 2, Nexus Devs)

Ayojon connects students with campus events and lets organizers manage bookings, attendance, and event updates.

This is the final-term implementation built on the uploaded midterm frontend. React Native / Expo SDK 54 and the visual design remain. Mock application state has been replaced by a shared axios API client, Express routes and PostgreSQL. Read [RUN_AND_BONUS_GUIDE.md](docs/RUN_AND_BONUS_GUIDE.md) before running.

## Quick start on Windows
Prerequisites: Node.js 20.19.4 or later (22 LTS recommended), npm, PostgreSQL or Neon, VS Code, Expo Go compatible with SDK 54 (or EAS APK).

1. Open pgAdmin and create a database called `ayojon`; alternatively create a Neon project.
2. From this project root:
   ```powershell
   cd server
   npm ci
   Copy-Item .env.example .env
   notepad .env
   ```
   Put your real PostgreSQL connection string into DATABASE_URL. Keep it in server/.env, never frontend.
   ```powershell
   npm run seed
   npm start
   ```
3. Open a second terminal at the project root:
   ```powershell
   npm ci
   Copy-Item .env.example .env
   notepad .env
   npx expo start --clear
   ```
   Set EXPO_PUBLIC_API_URL to the laptop IP (from ipconfig) or public HTTPS URL, without /api.
4. Visit `http://localhost:3000/health`; expect JSON with database "connected". On a real phone, test the same path using the laptop IPv4 or your Render URL.

## Demo accounts (demo data only)
- Attendee: student@university.edu / password123
- Organizer: organizer@university.edu / password123
- Sports organizer: sports@university.edu / password123

Do not use these credentials or fictional seed data for real users. Seed once on a fresh database. Do not run the API test script against a shared production database.

## Final feature assignments and files
| Member | Existing module | N1 | N2 |
|---|---|---|---|
| Abdul Quayum Mahi | Auth, profile, check-in | Change password | Check-in correction + audit history |
| Md. Musfikuzzaman | Discovery, saved, booking, tickets | Waitlist join/leave/position | Event review / edit / delete |
| Md Shohag Shahjahan | Organizer events and attendees | Announcements | Private attendee notes |

### Source structure
- `services/api.ts`: shared axios instance and API error messages.
- `context/app-reducer.ts`: pure LOAD/LOGOUT reducer, no mock data.
- `context/app-context.tsx`: API then dispatch, restore session via AsyncStorage.
- `server/index.js`: Express entry, health, JSON errors.
- `server/schema.sql`: PostgreSQL tables and constraints.
- `server/seed.js`: initial fictional data in real PostgreSQL.
- `server/routes/auth.js`, `checkin.js`: M1.
- `server/routes/bookings.js`, `attendee-features.js`: M2.
- `server/routes/events.js`, `organizer-features.js`: M3.
- `server/routes/state.js`: shared snapshots and saved events.
- `components/final/`: six feature sections, named after the feature.
- `app/(organizer)/events/scan/[id].tsx`: actual CameraView, permission handling, manual fallback.
- `docs/`: run, deployment, API docs and test details.

## Verification
```powershell
npx tsc --noEmit
npx expo lint
npx expo export --platform android
# With server running against a disposable seeded database:
cd server
npm test
```
The included API checks create and modify test records; use a disposable database. A JS bundle export is not an APK. Build, install and verify the EAS preview APK on a real phone before submitting.

## Contribution evidence
Use the existing public repo https://github.com/Md-Musfikuzzaman/MAD-Project-. Each member must independently understand, review and verify their assigned work, then use genuine feature branches, commits, PRs and reviews. Do not invent contribution counts or attribute generated work to someone who did not do it. Complete screenshots and actual deployment links in the report after testing; the template requires genuine evidence.

## Demo deployment
See docs/RUN_AND_BONUS_GUIDE.md. The bonus target is a Render free web service and Neon PostgreSQL. The APK must be configured with the actual public HTTPS API URL, and the server must respond with the laptop off.

## Device API update
- Profile (both account roles): Camera and phone Gallery, with existing preset avatars and initials retained.
- Event create/edit: Camera and Gallery for custom banners; existing presets and URLs retained. Photos are converted to small JPEGs and uploaded to `POST /api/media`. Neon stores the bytes in the new media table; the app stores generated image URLs. Photos are accessible by their random image URLs to display across devices.
- Event schedule: native calendar and spinner time picker on Android; iOS calendar/wheel; web falls back to text inputs. Saved formats remain YYYY-MM-DD and HH:MM.
- Event location: choose existing presets, type any address, or use GPS / Find address. Uses Lecture 07's foreground permission, high-accuracy GPS, reverse geocoding and optional forward geocoding. Latitude and longitude are optional and displayed before saving and in attendee event details. No background tracking.

**Existing deployment:** Push the updated server code to the GitHub repo used by Render and resume/redeploy it first. On startup `schema.sql` creates the media table and adds nullable GPS columns without deleting existing rows. Do not reseed or replace the Neon database. Check /health after deploy. Install updated frontend dependencies with `npm ci`, keep the existing EAS project and preview EXPO_PUBLIC_API_URL, then run `npx eas-cli@latest build --platform android --profile preview` and install the new APK. Old APK will not contain these native features. Uploaded photos consume database storage and can remain if a form is canceled; there is no automatic photo cleanup yet.

**Physical device tests:** Select camera/gallery in both profile roles, save/reopen; create and edit event with custom image, calendar/time wheel, custom address and GPS; verify the image and coordinates appear on a second phone. Try denying permission or disabling GPS, and cancel each picker. Test using mobile data with the PC off. Do not publish your private home coordinates.

## Latest: browser camera and event location map
See [WEB_MAP_UPDATE.md](docs/WEB_MAP_UPDATE.md). This update replaces the web date/time text fallback with an interactive calendar and scrolling hour/minute selectors, uses a real webcam preview in browser, and adds named location search with an OpenStreetMap preview via Expo-compatible WebView / browser iframe. Latitude/longitude are no longer presented in the UI. Select a result from the list, or use Current location. Server dependencies changed; deploy the latest backend before testing. No database reset is needed.
