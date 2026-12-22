# CricPulse walkthrough practice

1. Start with the simulated score, choose a bucket and show a locked pick. The server awards 10 for the exact bucket, 3 for an adjacent one and 0 otherwise. A unique key prevents duplicates. Even a wide locks its over.
2. Explain reconnect. The browser keeps the last sequence number and requests every missing ball after it. The server catches up from SQLite before enabling live broadcasts. The client ignores duplicates and reconnects on gaps.
3. Show Ask AI and an unrelated question. The model can select a fact category. The server computes the answer from the innings and refuses unsupported categories. Recaps use only three validated facts. Commentary has a separate generation path with cached event lines and basic fallback.
4. Discuss scaling. At 100,000 fans socket memory and outgoing traffic are risks. Keep one authoritative simulator, publish ordered events to multiple socket servers and keep a durable event log for reconnects. A distributed deployment would also need shared limits and shared transactional storage.
5. Explain limits honestly. Local checks cannot establish public latency. Test the hosted app in two browsers, confirm persistence across a restart and check the real provider before claiming completion.

## Suggested three-line project description

CricPulse is a mobile-first T20 simulator with a live scorecard, ball-by-ball updates and fan chat.
React, Node.js, WebSockets and SQLite power ordered replay, locked predictions and a live leaderboard.
The match assistant uses recorded statistics. Next I would scale fan-out across multiple servers.
