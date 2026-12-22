# Local MVP • 22 December
Objective and acceptance checklist in CricPulse.md. Source map, deployment and settings in README and ARCHITECTURE. The participant must run the release checks before submitting.

| Requirement | Status | Evidence and gap |
|---|---|---|
| Auth | Local pass | Signup/login, admin denial, logout. Admin simulation passed locally. |
| Score | Local pass | Extras, wickets, strike and over accounting implemented. Unit test covers extras and over totals. Simplified alternating innings, no chase result. |
| Live | Local pass | 50 localhost sockets × 3 balls, worst 12 ms. More than 240 deliveries replayed identically over REST and WebSocket in a separate test. Separate 50-client localhost smoke check passed with 8 ms maximum observed delay and ordered replay. Public check on 22 December delivered 12 consecutive balls to each of 50 clients. The last three balls had 749 ms maximum observed latency. Replay passed. |
| Predictions | Local pass | Three fans, one per bucket, verified against settled over and leaderboard. Saved predictions survive re-login and show the actual runs after settlement. Unplayed picks void on all-out. Public verification pending. |
| Chat | Partial | Send, blocklist and rate limit passed. AI moderation unverified. |
| AI | Partial | Provider boundary implemented. Basic top scorer and refusal passed. Provider stub verified moderation, grounded answer handling, stored commentary and HTTP 429 cooldown. The live model classified a top scorer question correctly and refused an unknown crowd size. Commentary now uses a constrained phrase list and verified score data. |
| UI | Local pass | Chromium 360, 390, 768, 1024, 1440 and 1920 widths. Offline cached score reload passed. Chromium reported zero installability errors on localhost. Physical phone installation is unverified. No full accessibility audit. |
| Engineering | Partial | npm run build, npm test (15 tests including quota protection and cache reuse) and npm audit --omit=dev passed. Coverage not measured. CI and Docker not run. |
| Optional | Partial | Offline shell, saved score, recorded highlights and browser voice input implemented. Live model selection and physical microphone unverified. Redis and push pending. |

Next: configure the free web host, verify no-cost persistent hosting and AI quota, run live acceptance checks, review walkthrough and add genuine daily commits. Fresh install and SQLite restart with fan login passed locally. Public deployment and health verified on 22 December. No Figma file created.
