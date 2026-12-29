# Testing status
Actual execution in a temporary PostgreSQL instance: 43 API status/behavior checks passed, including session expiry/revocation, user privacy, password change, waitlist, duplicate/over-capacity booking, owner restrictions, check-in/undo/history, review, announcement and note operations. See API_TEST_RESULTS.txt and server/test-api.js.

TypeScript compilation and Android JavaScript bundle export completed. Expo lint completed with no errors; rerun after local changes. Physical device camera, APK installation, cloud Render/Neon deployment, screenshots and GitHub PR evidence have not been executed or fabricated. Complete them before the defense.

## Device acceptance scenarios
| ID | Steps | Expected |
|---|---|---|
| M1 N1 | wrong old password, then correct; log out, login with new password | error; success; new password works |
| M1 N2 | check in then undo; scan same ID again | history records both; seat remains booked; new scan succeeds |
| M2 N1 | open full event; join; reload; leave | position persists; leave removes |
| M2 N2 | check in attendee; submit review; edit; delete | review persists; unchecked attendee cannot post |
| M3 N1 | organizer publishes update; student views; organizer deletes | only owner may edit; student reads published text |
| M3 N2 | save note from attendee management; reopen; delete | private note persists; attendee denied |
| Device | camera grant, scan another phone's ticket; deny permission | valid QR scanned; manual input works |
| Network | turn off network, retry after reconnect | error state; UI recovers |
| Persistence | quit app; reopen; fetch data | token restored, data read from PostgreSQL |
| Capacity | one-seat event, two attendees attempt booking | exactly one succeeds |
