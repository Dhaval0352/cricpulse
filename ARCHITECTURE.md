# Design and walkthrough

```mermaid
flowchart LR
  UI[React website and installed PWA] <-->|HTTP| API[Express API]
  UI <-->|Replay and live events| WS[WebSocket server]
  Engine[Cricket engine] --> Tick[Simulation and settlement]
  Tick -->|Commit first| DB[(SQLite WAL)]
  Tick -->|After commit| WS
  DB -->|Ordered replay| WS
  API <--> DB
  API <-->|Questions and moderation| AI[Optional AI provider]
  Tick -->|Async commentary| AI
```

The simulator runs every 2.5 seconds. engine.mjs computes batting state, extras, strike changes and legal balls. server.mjs commits a delivery and any settlement together before fan-out. One process owns writes. There is no coordination across replicas.

## Storage and guarantees
users has unique email and salted scrypt hashes. sessions stores hashes of opaque bearer tokens, expires after 24 hours and supports logout. balls.seq is the durable cursor across alternating innings. picks uses (uid, inning, overNo) as its primary key to prevent double submissions. chat is ordered by id. Bound parameters, limited request sizes, same-origin hosting, Helmet and server-side roles protect the API. history.mjs stores a full checkpoint at sequence 1, 101, 201 and so on, plus the event and timestamp for each intervening row. Replay reconstructs at most 99 preceding events before the requested range. Commentary uses a shared phrases table. Historical scoring rules must remain deterministic across upgrades. REST streams bounded pages up to the sequence at request time. Monitor disk usage including chat and prediction records.

## How does reconnect work?
The client remembers the last contiguous sequence. The server reads later rows in chunks of 100 and excludes the catching-up socket from broadcasts between chunks. The final synchronous read and subscription happen in one event loop turn. The client ignores duplicates and reconnects on gaps. Reload starts with a recent snapshot. Chat and commentary are secondary events.

## How do answers stay grounded?
The model selects one of five intents. The server computes the answer from the committed snapshot, including ties. Unknown labels return a refusal. A classification mistake can still select the wrong fact. Commentary runs after broadcast with a timeout. Its prose requires provider evaluation.

## What breaks at 100k fans?
Socket memory, outbound bandwidth, repeated serialization and slow consumers pressure one event loop. Partition gateways, elect a single simulator writer, move durable events to shared storage, broadcast through Redis and recover missed messages from storage. Bound queues and disconnect slow consumers. Measure p99 delivery before claiming capacity.

## Recovery and diagnostics

The server keeps the last 100 deliveries in memory for reconnects and snapshots. Older cursors replay from SQLite. A broadcast is encoded once for all subscribed sockets. The client restarts a silent stream after 8.5 seconds without a new ball, limits connection setup to 12 seconds and retries with exponential backoff and jitter. A failed match snapshot does not advance its cursor. A new session or a lower server sequence starts from a fresh snapshot.

The service worker may serve previously cached static files after network failure or HTTP 5xx. API calls are excluded. Never retry a user submission automatically. Runtime logs include uptime, RSS in MiB, socket count and sequence once per minute. An existing database produces a resume event with the time since the previous ball. These diagnostics cannot keep a stopped host running.
