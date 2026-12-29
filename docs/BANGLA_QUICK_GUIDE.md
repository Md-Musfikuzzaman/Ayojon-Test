# Ayojon – Final Term: বাংলা Step-by-Step Guide

## প্রথমে কী করবে?
1. ZIP Extract করে যে folder-এ app, server ও package.json আছে, সেটি VS Code-এ open করো।
2. Node.js 22 LTS এবং Git install করো। PC-তে PostgreSQL install করা বাধ্যতামূলক না; Neon ব্যবহার করলে database ক্লাউডে থাকবে।
3. প্রথম টার্মিনালে backend, দ্বিতীয় টার্মিনালে frontend চালাবে। নিচের commands PowerShell-এর জন্য।

## ১. Neon PostgreSQL বানাও (Bonus-এর জন্য recommended)
- https://console.neon.tech/ → sign up → Free project → Name: ayojon।
- Connect → database/user select → connection pooling off করে direct connection string copy করো। URL-এর SSL অংশসহ সবটুকু রাখবে।
- VS Code-এর terminal-এ root folder থেকে:

```powershell
cd server
npm ci
Copy-Item .env.example .env
notepad .env
```
- server/.env-এ DATABASE_URL-এর পর পুরো Neon URL বসাও। PORT=3000 রাখো।
- **DATABASE_URL কাউকে দেবে না, GitHub-এ push করবে না।**
```powershell
npm run seed
npm start
```
- Browser: http://localhost:3000/health → {"status":"ok","database":"connected"} দেখলে backend ঠিক।
- pgAdmin local DB ব্যবহার করতে চাইলে আগে ayojon নামে database করে server/.env-এ postgresql://postgres:YOUR_PASSWORD@localhost:5432/ayojon দাও। বোনাসে cloud DB লাগবে।

## ২. Existing frontend চালাও
দ্বিতীয় terminal, root folder:
```powershell
npm ci
Copy-Item .env.example .env
notepad .env
ipconfig
```
- PC-এর Wi-Fi IPv4 নিয়ে root .env-এ EXPO_PUBLIC_API_URL=http://192.168.x.x:3000 (নিজের IP) বসাও।
- Phone ও laptop একই Wi-Fi-তে থাকবে। Browser-এ phone থেকে URL-এর শেষে /health দিয়ে দেখো।
```powershell
npx expo start --clear
```
Expo Go (SDK 54 compatible) দিয়ে QR scan; Android emulator হলে 10.0.2.2:3000, PC web হলে localhost:3000 ব্যবহার করো। Public HTTPS URL পেলে সেটিই ব্যবহার করা সহজ।

## ৩. Demo accounts
- Student: student@university.edu
- Organizer: organizer@university.edu
- Sports organizer: sports@university.edu
- Seeded password: password123 (শুধু classroom demo)।

## ৪. Bonus +5: Render backend deploy
1. তিনজন নিজেদের assigned code review/understand/test করে genuine feature branch, commit, PR তৈরি করে merge করবে। Repository: https://github.com/Md-Musfikuzzaman/MAD-Project-
2. GitHub-এ server/.env, .env, node_modules, keystore যেন না যায়।
3. https://dashboard.render.com/ → New → Web Service → GitHub repo connect → main (final merged branch)।
4. Settings:
   - Runtime Node
   - Root Directory: server
   - Build Command: npm ci && npm run seed
   - Start Command: npm start
   - Instance type: Free
   - Environment variable: DATABASE_URL = Neon-এর direct URL
   - Health Check Path: /health
5. Deploy শেষ হলে যেই onrender.com URL দিবে সেটার শেষে /health লিখে check করো। Local server বন্ধ করলেও URL কাজ করলে backend online। Root .env-এ URL বসাও (শেষে /api/health নয়)।
6. **Free Render idle 15 মিনিট পর sleep করে।** URL পাবলিক থাকে, request দিলে আবার জেগে ওঠে। স্যার-এর template cold start warm-up অনুমতি দিয়েছে। Viva-এর 2–3 মিনিট আগে /health খুলে JSON আসা পর্যন্ত অপেক্ষা করবে। 24/7 একদম sleep-free দরকার হলে paid plan লাগবে, কিন্তু template অনুযায়ী bonus-এর জন্য বাধ্যতামূলক নয়।

## ৫. APK Build (EAS)
```powershell
npx eas-cli@latest login
npx eas-cli@latest project:info
```
আগের EAS project ID তোমাদের code-এ রাখা আছে। Access না থাকলে group-এর owner-এর অনুমতি নিয়ে link/re-init করো (details English guide-এ আছে)।
Expo dashboard → তোমাদের project → Environment variables → Preview → Add:
- Name: EXPO_PUBLIC_API_URL
- Value: আসল Render URL
- Visibility: Plain text

```powershell
npx eas-cli@latest build --platform android --profile preview
```
Build link থেকে APK download করে install করো। Laptop বন্ধ করে mobile data দিয়ে APK চালিয়ে login/booking/QR camera test করো। আসল APK ও deployed API URL report-এ বসাও।

## ৬. তিনজনের viva demo
| Member | N1 | N2 |
|---|---|---|
| Mahi | Profile → Change password | Organizer → Scan / attendee → Undo check-in + History |
| Musfikuzzaman | Full event e5 → Join Waitlist → Position → Leave | Design Thinking Workshop → check-in করা attendee → Rating/Review → Edit/Delete |
| Shohag | Manage Event → Announcements → Publish, student দেখে | Attendees → এক attendee-কে tap → Private Note → Save/Edit/Delete |

M2 waitlist নিজে auto seat reserve করে না। সিট খালি হলে manually booking করতে হবে। Review দেওয়ার আগে organizer থেকে check-in করা লাগবে। Demo ticket AYO-1024 দিয়ে Design Thinking Workshop-এ check-in দেখাও। Camera permission deny করলেও manual ticket ID check-in আছে।

## ৭. Final report submission-এর আগে
- Teacher template-এর ১২টা section আছে। Report draft-এ existing details, পরিকল্পনা, DB schema, API route table, run instructions বসানো আছে।
- প্রত্যেকে ব্যক্তিগতভাবে নিজের code বুঝে modify/defend করবে। Fake commits/PR evidence তৈরি করবে না।
- Actual APK থেকে ৬টি feature-এর screenshot (প্রতি member N1/N2) বসাও।
- GitHub Insights থেকে বাস্তব commit/PR counts, দুইজনের username; EAS APK, Render public URL, date, signatures পূরণ করো।
- বাস্তব device verification শেষে results Pass করো। এখন API checks pass করেছে, physical phone / camera / APK / cloud deployment এখনো তোমাদের করতে হবে।
- Full English guide: docs/RUN_AND_BONUS_GUIDE.md, API routes docs/API_ROUTES.tsv, tests server/test-api.js, schema server/schema.sql।

## ৮. GitHub-এ কীভাবে কাজ করবে?
Midterm repo public আছে, পুরোনো commit history নষ্ট করবে না। GitHub-এর code আগে clone:
```powershell
git clone https://github.com/Md-Musfikuzzaman/MAD-Project-.git
cd MAD-Project-
git checkout -b final/shared-backend
```
ZIP-এর code reference করে shared backend setup files review করে copy করো। `.git`, `.env`, `node_modules` copy করবে না। `git status` ও test চালাও, then:
```powershell
git add .
git diff --cached --stat
git commit -m "Integrate shared REST and PostgreSQL foundation"
git push -u origin final/shared-backend
```
GitHub থেকে PR open, review ও merge। তারপর প্রত্যেক member main থেকে নিজের branch নিয়ে assigned feature সত্যিই বুঝে, প্রয়োজনীয় code modify/test করে commit/push/PR করবে। বিস্তারিত English guide section 8-এ আছে। Final main merged হওয়ার পর Render deploy করবে।
