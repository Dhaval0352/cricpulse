# CricPulse release checks • 24 December 2026

## Live release 00b17debacfb382c

All 12 shell assets matched the build. Three rounds of health, match and worker requests returned 200. History persisted across the rebuild. The gap from 62299 to 62300 was 16.070 seconds. Deliveries 62300–62414 were contiguous with commentary and at most 2503 ms apart. A single instance cannot keep the three-second cadence while it is stopped.

A live probe saw 200/200 ordered messages across 50 clients, maximum observed delay 710 ms. A repeat connected 49/50 before timeout. A staggered run reached 50/50 and 200/200 with 135 ms maximum. Replay on that run needed one connection retry. Timing includes network and clock differences. This is a short sample, with intermittent connection setup failures.

The local build passed 23 tests. The revised smoke check validates replay order while measuring four common deliveries after all clients connect. It passed with 50 local clients. It requires synchronized clocks.

## Follow-up checks on d5658fa621d74df4

The deployed JS matched the local build. Five clients received 20 ordered updates and replay passed. A 19.311 s gap followed delivery 62121. Deplexo subsequently returned intermittent 503 pages for health and match history. On recovery, 62122–62211 were contiguous with maximum interval 2504 ms. The host logged resume at 62121 after 16809 ms and the previous scheduler waited another 2500 ms. The later 503 cause remains unconfirmed.

Candidate 00b17debacfb382c passed 23 local tests and a 50-client local smoke test. After rebuilding, compare resume and slow_tick events with 503 timestamps. The installed shell can recover cached assets only after a successful online install.

## Recovery build 029fa19bfa37fb88

All 50 live clients received deliveries 62004–62007 in order (200/200). Maximum observed timestamp difference was 89 ms, subject to clock skew. Reconnect replay passed. The snapshot included an 18.597-second gap before 61955. The short test cannot establish continuous uptime.

Ask the match returned correct top scorer and run rate but declined a six count. Local replay through 62014 now returns 7 sixes. Verify the new answers after the next rebuild.

## Public deployment before the recovery update

The live site served build 6fb8ca1452b3c046. In a short read-only test, 50 connected clients each received four ordered balls (61712–61715). All 200 observations were within 300 ms of their server timestamps. The timestamps depend on client and server clocks. This sample is not a sustained throughput guarantee.

Two reconnect attempts closed unexpectedly. A later connection replayed 22 balls from the same cursor before the next live ball. One match snapshot returned HTTP 503. Among deliveries 59701–61719 there were no missing sequences or score transition errors, but gaps of 20.876 and 18.663 seconds exceeded the 3-second target. The host cause is unknown.

## Local verification

- Run npm run build and npm test on Node 24. Tests cover roles, private feedback, session revocation, score calculation, replay, prediction settlement, fan-out, AI contracts and budgets.
- Run python recovery.py with Playwright against a disposable local server on PORT (default 3000). CHROME can select a Chromium executable. It checks a cached shell during HTTP 503, uncached API failures, initial snapshot retry and an open socket that stops delivering balls.
- Run node smoke.mjs http://127.0.0.1:3000 50 against an isolated instance to check replay and REST agreement.
- A live commentary line can reuse a previously approved event phrase. The AI configuration flag and cached commentary do not prove the provider is currently available.

## Operational limits

Keep the persistent volume mounted, monitor host errors and avoid rebuilds during a demo. Check an installed device offline after an online launch. The app uses one simulator process. Redis replication and wicket push alerts are optional and absent. Continuous availability through January requires ongoing hosting.
