# CricPulse | Every Ball. Every Beat.

[Open the live simulator](https://cricpulse.de.deplexo.com/)

A mobile-first entry for Krikbuzz Live. Follow a simulated T20 innings, predict the next over, chat with fans and query the scoreboard. Scores are synthetic. No external cricket feed is required.

## Test logins and feature status

- **Guest** — Open the match without signing in to check the score and commentary.
- **Fan** — Choose Sign in → Create account. Enter a name, a unique test email and a disposable password of 8–128 characters. Sign out and sign back in with those credentials to test session handling. No shared account is required.
- **Admin** — For local testing only, copy [the environment template](.env.example) and set a fresh admin email and password before starting with a new database. Use those values in the same sign-in form. Public admin credentials are intentionally omitted.
- **Implemented** — Simulated T20, scorecard, ordered replay, predictions, leaderboard, chat, match questions, recaps, private feedback and installable PWA.
- **Conditional** — Generated commentary and model-assisted moderation require provider configuration and quota. Offline viewing needs a prior online visit. Email verification requires mail configuration.
- **Limitations** — Single simulator instance. Restarts interrupt delivery. Redis replication and wicket notifications are absent. See [release checks](PROJECT_STATUS.md).

## Run locally
Install Node.js 24 and npm. In PowerShell from the extracted project folder run

    npm ci
    Copy-Item .env.example .env
    npm run build
    npm start

Open http://localhost:3000 and select Sign in → Create account. Use a new test address and a throwaway password of at least eight characters. No shared credentials ship. Use the website menu or installed app avatar to open the dashboard and profile. The browser restores your session for up to 24 hours with an HttpOnly cookie. Sign out from the web menu or app dashboard. Stop with Ctrl+C. The server serves both React and the API. Rebuild after changing client.jsx.

The default database is pulse.db. Set ADMIN_EMAIL and a unique ADMIN_PASSWORD (12+ characters) before first launch to seed an admin. Existing users are never promoted. For AI set AI_URL to the full HTTPS chat completions endpoint of a trusted OpenAI-compatible provider, AI_MODEL to its model ID and AI_KEY in private server settings. Never commit .env. The sample uses Gemini 3.1 Flash Lite. A single persistent database caps attempts at 12 per rolling minute and 450 per rolling day, including failures. Commentary uses up to 5 per minute and 50 per day, questions up to 100 per day. The server reuses one generated line per event type across batters. Common questions use stored facts directly. If the provider is unavailable, uncached events show basic facts and configured chat rejects unmoderated messages with HTTP 503. Check quotas and disable billing first. Chat text and questions go to that provider when enabled. Without it the app labels basic mode, shows delivery facts, filters some abusive words locally and supports common score questions.

## HTTP and socket contract
All paths below are relative to /api except /ws. Send JSON and Authorization Bearer tokens for authenticated POSTs.

- GET /health returns {"status":"ok"}. GET /matches includes demo, current score and recent activity.
- POST /auth/signup {email,password,name} and /auth/login {email,password} return {token,user} by default. Browser requests with X-Pulse: app receive {user} and an HttpOnly session cookie. POST /auth/logout revokes the session.
- GET /matches/demo/balls?since=12 returns {balls} in ascending sequence. Connect to /ws?matchId=demo&since=12 for replay then live JSON. Dispatch by type (ball, chat, commentary, leaderboard, summary).
- POST /matches/demo/predictions {"innings":1,"over":2,"bucket":"11+"}. Use next over and current innings. Choices are 0-5, 6-10 and 11+. GET /matches/demo/leaderboard lists cumulative points.
- POST /matches/demo/chat {text} enforces five attempts per ten seconds and returns 422 for blocked messages. POST /matches/demo/ask {question} returns {answer,seq}. POST /matches/demo/simulate advances one delivery for admins only.

## Verify and deploy
Run npm test for isolated Node tests. For browser QA run pip install playwright and python -m playwright install chromium, then python browser.py against a fresh local instance in basic mode. CHROME optionally specifies a browser executable. Never run the smoke test against real data.

Build with docker build -t cricpulse . and run with docker run --rm -p 3000:3000 -v pulse-data:/data cricpulse. Alternatively run the Node commands above on a persistent host. Use one always-on process with TLS and WebSocket upgrades, a writable permanent DB path, secret settings, health monitoring and disk alerts. Back up with SQLite online backup before updates. Restore a matched backup and prior build for rollback. Verify incognito access, replay and fan-out on the public URL. A sleeping host or ephemeral disk breaks this design. See PROJECT_STATUS.md for release gaps.

## AI usage log
ChatGPT Codex translated the brief, wrote application code, tests, styling and documentation, ran local checks and corrected the bucket schema after inspecting the challenge screenshot. The optional runtime model generates commentary and classifies chat and questions. The participant must review and explain the code before submission.

See [hosting setup and verification](DEPLOYMENT.md) for the free demo deployment. Codex also implemented compact history, quota controls, replay tests and the smoke check.

## Mobile app and predictions
The installable web app uses one React client on phones and desktop. On HTTPS or localhost open the install button in the website footer. The service worker caches the app shell. Offline reload shows the most recent score with its timestamp. Live participation needs a network connection. This project does not ship a native APK.

To generate a standalone offline demonstration run `node build.mjs preview.html`. The demo uses local state, guest access, synthetic deliveries, pause and next-ball controls. The demo does not connect to the server or to Gemini. Reloading the demo resets it.

In the live app sign in, choose a range and press Lock prediction. At 16.1 overs the 17th over is in progress, so the next available over is 18. Its first delivery locks it, including a wide or no-ball. GET /api/matches/demo/predictions/me requires a bearer token and returns the latest 20 picks plus total points. The server records actual runs and points when the over ends. Picks for unplayed overs are void. Rows settled before the history upgrade have no actual run total.

The live scorecard aggregates recorded deliveries for this innings. Bowlers rotate through five simulated players. All simulated wickets count for the bowler. No-ball extras have no bat runs in this simplified engine. The redesigned interface and stadium artwork were generated with AI assistance. Inter, Barlow Condensed, flag-icons and Lucide are bundled locally. See /credits.txt for package license notices.

## Innings recap and dictation
The server saves the latest completed innings summary in SQLite and sends it via GET /api/matches and the summary socket event. The model may select three distinct highlights from five computed facts. Invalid selections fall back to the first three facts. Each recap uses at most one request, capped at 30 requests per rolling day within the shared budget.

On supported browsers the microphone in Ask AI uses browser speech recognition in Indian English. The browser may send audio to its recognition provider. Review the transcript before sending. Typing remains available if microphone access fails.

Codex added the recap, voice input, no-ball regression test and release checks. Run node build.mjs preview.html --phone for the standalone mobile demo.

Gemini chooses an event-specific opening from a restricted set. The server attaches recorded player and score details per ball, rejecting unsupported wording. This avoids invented dismissal types, shot direction and over timing. Add `?preview=1` to the authenticated chat POST to check moderation without saving or broadcasting a message. Rate limits still apply.

### Optional email verification
Set BREVO_API_KEY and EMAIL_FROM (a verified Brevo sender) in server environment variables only. Sign in and open Profile on the website or Dashboard → Edit profile in the installed PWA. Send a code and enter it there. Delivery goes to the signed-in account only. Codes expire after ten minutes, allow five guesses and can be requested once per minute. The single database caps requests at 250 per UTC day. Rotating the API key invalidates outstanding codes. Verification records email ownership and does not gate fan access. Without a sender, accounts remain unverified.

### Private feedback
Contact us accepts a nickname, optional reply email, category and message. Guest submissions are supported for sign-in help. The API accepts four attempts per observed IP per minute with a separate process-wide ceiling of 60 valid submissions per minute. Messages stay in SQLite and expire during startup and hourly cleanup after 30 days. Keep /data on persistent storage. Treat reply addresses as unverified. No emails are sent automatically.

Sign in as an admin and select Contact us → Open private inbox to review, resolve or reopen reports. Admin bootstrap uses ADMIN_EMAIL and ADMIN_PASSWORD (minimum 12 characters) in private runtime settings. Use a previously unregistered address. Existing accounts are never promoted or reset by bootstrap.
