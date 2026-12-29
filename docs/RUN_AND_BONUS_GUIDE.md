# Ayojon Final Project — Run & Bonus Guide (Windows)

## 1. Install prerequisites
- Node.js 22 LTS recommended (Expo SDK 54 needs a supported modern Node). Check `node -v` and `npm -v`.
- VS Code; Git; Expo account. For local DB only: PostgreSQL with pgAdmin. For the bonus, use Neon instead (you can skip installing PostgreSQL on your laptop).
- Unzip Ayojon final code. Open the folder containing package.json, app and server in VS Code.

## 2. Fastest route: cloud PostgreSQL first (Neon)
1. Open https://console.neon.tech/ and sign in, choose Free plan if offered.
2. Create a project called ayojon. Keep the default database or create a database called ayojon.
3. Press Connect, select your database and user. Copy the direct connection string (disable connection pooling for the schema/seed). Keep the TLS query parameters supplied by Neon.
4. First terminal from the root (PowerShell):
   ```powershell
   cd server
   npm ci
   Copy-Item .env.example .env
   notepad .env
   ```
5. Replace the example DATABASE_URL with the copied string; do not include shell quotes or angle brackets. Keep PORT=3000. Never send the password to GitHub or add it to the frontend.
   ```powershell
   npm run seed
   npm start
   ```
6. Open http://localhost:3000/health in the browser. Expected: {"status":"ok","database":"connected"}.

### Alternative: Local PostgreSQL
Open pgAdmin, connect to your server, right-click Databases → Create → Database → ayojon. Set DATABASE_URL in server/.env to
`postgresql://postgres:YOUR_PASSWORD@localhost:5432/ayojon`.
If your password contains special URL characters, use URL encoding or create a dedicated test user. Run the same seed and start commands. Local database is fine for development, but cannot qualify for the hosting bonus by itself.

## 3. Run frontend
Leave first terminal running. New terminal from project root:
```powershell
npm ci
Copy-Item .env.example .env
notepad .env
ipconfig
```
In root .env set EXPO_PUBLIC_API_URL to:
- Physical phone on same Wi-Fi: `http://YOUR_PC_IPV4:3000` (example http://192.168.0.105:3000).
- Android emulator: `http://10.0.2.2:3000`.
- Expo Web on same PC: `http://localhost:3000`.
- After Render deployment: `https://YOUR_SERVICE.onrender.com`.

Do not append /api or /health; services/api.ts adds /api automatically.
```powershell
npx expo start --clear
```
Open Expo Go supported by SDK 54 / development client, scan Expo QR. If connection is blocked, allow Node on Private networks in Windows Firewall and test health from mobile browser. Expo --tunnel only tunnels the JS bundle, not the Express API. An Android APK with a public HTTPS URL avoids LAN issues.

## 4. Bonus +5 per member: deploy Express on Render
Template section 8.2: deployed backend works without laptop; real APK uses public URL. Free Render can sleep after 15 min idle and takes about a minute to wake. The template explicitly allows warm-up. It is not guaranteed 24/7 compute. A paid always-on plan is required if no cold start whatsoever is mandatory, but not required for the template bonus.

1. Confirm the source is in the team's GitHub repo; public repository is already https://github.com/Md-Musfikuzzaman/MAD-Project- . Do not replace main with a single unreviewed contribution. Each member reviews assigned code, creates genuine feature branches and PRs, then merges after review.
2. Check GitHub does NOT include server/.env, root .env, node_modules, signing credentials. It SHOULD include both package-lock.json, server/.env.example, root .env.example, schema.sql, seed.js, README and the source.
3. Visit https://dashboard.render.com/ → New → Web Service → connect GitHub → choose repository and merged branch. Use:
   - Name: ayojon-api (or available unique name)
   - Runtime: Node
   - Root Directory: server
   - Build Command: npm ci && npm run seed
   - Start Command: npm start
   - Instance Type: Free (if available)
   - Environment variable: DATABASE_URL = Neon direct connection string. Do not set a hard-coded PORT on Render; the code reads Render's provided PORT.
   - Health Check Path: /health
4. Create Web Service. Watch build/runtime logs until live. Visit your actual https://<service>.onrender.com/health. Expect status ok, database connected. Save public URL in report.
5. Close your local server, turn off Wi-Fi on the phone (use mobile data). Open the public /health URL from mobile. The API should respond without laptop.
6. Set the root .env to YOUR public URL and restart Expo. Log in, book an event, close and reopen, and confirm persisted data. Do not use PostgreSQL credentials on the app.
7. If using Render free: 2–3 minutes before the viva open /health in a browser and wait for JSON; then log in APK. Do not begin the demo before the service warms up. Neon may also need a moment to resume.
8. If Render is down, fallback: local server + same hotspot or HTTPS tunnel with its public URL (requires rebuilding APK if URL changes). Bonus requires independently deployed backend, so fallback alone won't earn it.

## 5. Build the actual Android APK
From project root after public API works:
```powershell
npx eas-cli@latest login
npx eas-cli@latest project:info
```
The original app.json retains your midterm EAS project ID. If accessible, keep it. If not, ask group owner to give you access or, with group permission, remove extra.eas.projectId and run `npx eas-cli@latest init` to link/create your own project.
In Expo dashboard → project → Environment variables → Preview → Add name EXPO_PUBLIC_API_URL, value your Render HTTPS URL, visibility Plain text. This URL is public, not secret. eas.json preview is configured with environment "preview" and Android apk.
```powershell
npx eas-cli@latest build --platform android --profile preview
```
Allow Expo to manage Android signing credentials if your group owner agrees. Wait for build success. Download APK from EAS link, send it to phone, allow installation of that APK from the trusted source, install. Save the link in report. APK is not included in this ZIP: EAS build depends on your account, URL and credentials.
Open on mobile data with laptop off. Test actual camera scan with a second phone or printed QR ticket. Screenshot all six features and update report results to Pass only after successful device testing.

## 6. Demo order and feature walkthrough
- M1 Mahi: Login student -> Profile -> Change password, wrong old password rejected, success with valid pass; log out and log in with changed password; restore demo password afterward. Organizer -> Events -> Design Thinking Workshop -> Scan ticket -> AYO-1024 -> Valid -> repeat gives Already used -> Undo check-in -> re-scan and history updates. For CameraView, authorize camera or deny and use manual fallback.
- M2 Musfikuzzaman: Student login -> Explore -> Inter-University Football Friendly (fully booked) -> Join waitlist, see position, leave, join again; close/open app to show persistence. For review use Design Thinking Workshop: organizer checks in student ticket AYO-1024 first, then student opens detail -> 1–5 rating + comment -> Post, edit or delete, reload. Other accounts without check-in cannot submit a review.
- M3 Shohag: Organizer -> Manage Design Thinking Workshop -> Announcements -> publish a room-change update -> student sees update in event details -> delete. Organizer -> Attendees -> tap a ticket -> private attendee note -> save, reopen, edit/delete. Student must not see private notes.
- Midterm carry-over demo: register and role navigation, edit profile, explore/search/filter, save/unsave, book/cancel, QR ticket, create/publish/edit event, close/reopen, attendee list/search.
- Capture real screenshots for N1 and N2 per person, GitHub contributor evidence and EAS/Render links. Fill report date, GitHub usernames and actual PR counts; faculty approval required for scope/DB changes if applicable.
- Waitlist is informational: position does not reserve or automatically book a seat; users book manually when seats become available. Cancelling a booking releases capacity. Reviews require a checked-in ticket.

## 7. Troubleshooting
| Problem | Fix |
|---|---|
| ECONNREFUSED / cannot reach | Check health first; correct EXPO_PUBLIC_API_URL; phone and laptop same network for local run. Restart Expo after .env change. |
| PostgreSQL password failed | Copy correct Neon connection string; local user/password and db name; never put URI in root .env. |
| Render health fails | Logs → confirm root directory, build/start commands, DATABASE_URL, db SSL and deployed branch. |
| APK points to localhost | Update Expo Preview environment variable and rebuild. |
| Wrong password | Demo account may have been changed in demo. Reset using previous valid credentials or use new account. |
| Camera denied | Manual ID entry still works; enable camera in Settings. |
| App receives old data | Open correct screen again, pull to refresh Explore, or press Retry. |
| Full event | Use Waitlist; booking API intentionally blocks overbooking. |
| Server tests fail | Do not use main cloud DB; use disposable seeded DB. Set TEST_API_URL to correct test server. |

Official documentation checked 29 Dec 2026:
- https://render.com/docs/deploy-node-express-app
- https://render.com/docs/free
- https://neon.com/docs/connect/connect-from-any-app
- https://docs.expo.dev/eas/environment-variables/manage/
- https://docs.expo.dev/build-reference/apk/

Important: This is a classroom demo, not a production ticketing service. Public demo credentials are intentionally easy. Do not use real user data; deactivate demo hosting or rotate credentials when defense is finished.

## 8. GitHub workflow (do not overwrite existing midterm history)
The repository was verified public and already has the uploaded midterm commit. Do not push directly to main without group review.

```powershell
git clone https://github.com/Md-Musfikuzzaman/MAD-Project-.git
cd MAD-Project-
git checkout -b final/shared-backend
```

Use the extracted ZIP as a reference; copy only the reviewed shared setup files (server schema, package manifests, shared state/API, foundational config, etc.) and add deliberate changes. Do not copy a .git folder, secrets or node_modules. Account for deleted mock files. Check `git status`, run tests, then:
```powershell
git add .
git diff --cached --stat
git commit -m "Integrate PostgreSQL and shared REST foundation"
git push -u origin final/shared-backend
```
Open a GitHub pull request; group reviewer verifies and merges. Each member pulls the merged main, creates their own feature branches (for example final/mahi-security-checkin, final/musfikuzzaman-waitlist-reviews, final/shohag-announcements-notes), independently reviews/modifies/tests their own screens and server routes, commits meaningful changes, pushes and opens PRs. Keep assignment evidence truthful and do not fabricate prior work or claim authorship of code you did not build. After all real changes are merged, deploy the final branch via Render and complete report evidence.
