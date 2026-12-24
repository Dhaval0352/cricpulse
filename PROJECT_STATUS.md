# CricPulse release checks • 24 December 2026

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

## Release gates

Rebuild the public deployment. Confirm persistent /data storage, verify the new version, and repeat the live fan-out, reconnect and cadence checks. Inspect runtime logs for resume events and memory trends around any new outage. Exercise moderation and Ask the match with a test account and a configured provider. Confirm offline launch after an online visit. The app uses one simulator process. Redis replication and wicket push alerts are not implemented.
