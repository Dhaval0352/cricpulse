# CricPulse • Every Ball. Every Beat.
Build a mobile-first live cricket match centre for the solo Krikbuzz Live full-stack hiring challenge. Serve fans watching a simulated match on unreliable networks. An admin can advance play. Use a new public Dhaval0352/cricpulse repo (pending creation), genuine commits across five days, no secrets or paid resources. Submit by 27 Dec 2026 23:59 IST. Keep live through 31 Jan 2027. Never submit the personal declaration on behalf of the participant.

## Acceptance criteria
1. Signup and login return bearer tokens and users. Enforce fan/admin roles on server (10).
2. Persist every delivery for demo forever in order. At most 3 seconds between deliveries. Compute runs, wickets, legal overs and rate (12).
3. Fan out to 50 WebSocket clients within one second. Replay every seq after since before live events (20).
4. One next-over prediction per fan. Lock at start, award 10 exact or 3 adjacent and publish leaderboard (15).
5. Live chat per match, five messages per ten seconds, AI abuse rejection HTTP 422 (10).
6. Nonblocking AI line per ball. Ask the match only from stored facts, refuse unknowns (18).
7. Responsive, accessible UI, loading, empty, error and reconnect states. Contract tests, docs, Git history and UX (15).
Use exact paths documented in README. Optional after core: two replicas with Redis, innings recap with three highlights, offline PWA, wicket push and voice questions.
## Design and implementation
Dark navy field, lime accents, tabular score, over strip, two-column live feed and fan tools collapsing below 768px. Test 360/390/768/1024/1440/1920 widths. React, Node 24, Express, ws, SQLite on persistent disk for one process. No email flows, native app or JWT required. Use an OpenAI-compatible free endpoint only with explicit configuration. Prioritize real running code over mockups.
## Delivery
Build, run, debug, verify local and public behavior separately. Include README, ARCHITECTURE, env sample, AI usage log, tests, status and ZIP. Document external blockers honestly. Explain reconnect, grounding and 100k scaling in walkthrough practice. Project and personal walkthrough each weigh 50%.
