# Local MVP • 21 December
Objective and acceptance checklist in CricPulse.md. Source map, deployment and settings in README and ARCHITECTURE. The participant must run the release checks before submitting.

| Requirement | Status | Evidence and gap |
|---|---|---|
| Auth | Local pass | Signup/login, admin denial, logout. Admin success untested. |
| Score | Local pass | Extras, wickets, strike and over accounting implemented. Unit test covers extras and over totals. Simplified alternating innings, no chase result. |
| Live | Local pass | 50 localhost sockets × 3 balls, worst 12 ms. Three replayed in order. No public load test. |
| Predictions | Partial verification | UI, duplicate and late rejection, points calculation passed. Full leaderboard settlement needs live verification. An early all-out can leave next-over picks unscored. |
| Chat | Partial | Send, blocklist and rate limit passed. AI moderation unverified. |
| AI | Partial | Provider boundary implemented. Basic top scorer and refusal passed. No real model tested. |
| UI | Local pass | Chromium 360, 390, 768, 1024, 1440 and 1920 widths. Offline cached score reload passed. No full accessibility audit. |
| Engineering | Partial | npm run build, npm test (6 tests including quota protection and cache reuse) and npm audit --omit=dev passed. Coverage not measured. CI and Docker not run. |
| Optional | Partial | Offline shell and saved scoreboard only. Redis, highlights, push and voice pending. |

Next: connect the public repository, verify no-cost persistent hosting and AI quota, run live acceptance checks, review walkthrough and add genuine daily commits. No public release yet. No Figma file created.
