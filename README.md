# Krikbuzz Live

A real-time, mobile-first cricket match centre built for sub-second live updates, reconnect replay without missed balls, over-by-over predictions, moderated fan chat, and grounded AI commentary & Q&A.

## Live Deployments
- **Frontend (Vercel):** https://krikbuzz-live-amber.vercel.app
- **Backend API & WebSocket (Render):** https://krikbuzz-live-1-vnha.onrender.com
- **Health Check:** https://krikbuzz-live-1-vnha.onrender.com/api/health
- **Repository:** https://github.com/gunjan-yadav40/krikbuzz-live

## Architecture & Tech Stack
- **Client (`client/`):** React, TypeScript, Tailwind CSS, Vite, Vitest
- **Server (`server/`):** Node.js, Express, TypeScript, native WebSockets (`ws`)
- **Database & Pub/Sub:** PostgreSQL (users, balls, predictions, chat) and Redis (cross-instance pub/sub fan-out)
- **Simulator:** Always-live demo match (`id: demo`) emitting at least one delivery every 3 seconds
- **AI Layer:** Configurable LLM provider (`LLM_PROVIDER`) for non-blocking per-ball commentary, innings summaries, grounded "Ask the match" Q&A, and chat moderation

## Key Features
- **Auth & Roles (M1):** Email/password signup and login returning Bearer JWT tokens; `fan` and `admin` roles enforced server-side (`POST /api/matches/:id/simulate` is admin-only).
- **Live Sequenced Feed (M2):** Every delivery is persisted with a strictly increasing `seq`. Scoreboard tracks runs, wickets, overs (legal balls only), and run rate accurately to the ball.
- **Realtime Hub & Replay (M3):** WebSocket endpoint at `/ws?matchId=<id>&since=<seq>` broadcasts balls within 1 second. Reconnecting clients pass their last `seq` to receive missed balls in order before resuming live events.
- **Predictions & Leaderboard (M4):** One bucket prediction (`0-5`, `6-10`, `11+`) per fan per over, locked when the over begins, scored automatically (10 pts exact, 3 pts adjacent bucket), with a live leaderboard.
- **Fan Chat (M5):** Realtime per-match chat with rate limiting (`5 messages / 10s` -> HTTP `429`) and AI abuse moderation (HTTP `422`).
- **Grounded AI (M6 & G2):** Asynchronous one-line ball commentary (never blocks the live feed), 3-highlight AI innings summary, and "Ask the match" Q&A strictly grounded in stored match data (refuses out-of-scope questions like past tournaments).
- **Horizontal Scaling (G1):** Redis pub/sub bus fans out live events across multiple server instances (`instance-1`, `instance-2`).

## Core API Contract
- `GET /api/health` -> `{ "status": "ok" }`
- `POST /api/auth/signup` `{ email, password, name }` -> `{ "token": "...", "user": {...} }`
- `POST /api/auth/login` `{ email, password }` -> `{ "token": "...", "user": {...} }`
- `GET /api/matches`
- `GET /api/matches/:id/balls?since=<seq>` -> `{ "balls": [...] }`
- `WebSocket /ws?matchId=<id>&since=<seq>` -> JSON messages with `"type": "ball"` and increasing `"seq"`
- `POST /api/matches/:id/predictions` `{ innings, over, bucket }`
- `GET /api/matches/:id/leaderboard`
- `POST /api/matches/:id/chat` `{ text }`
- `POST /api/matches/:id/ask` `{ question }` -> `{ "answer": "..." }`
- `POST /api/matches/:id/simulate` (admin only)

## Environment Variables

### Server (`server/.env`)
| Variable | Description |
| :--- | :--- |
| `CLIENT_ORIGIN` | Allowed frontend origin (e.g. `https://krikbuzz-live-amber.vercel.app`) — no trailing slash or newline |
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string for pub/sub fan-out |
| `JWT_SECRET` | Secret key for signing Bearer JWTs |
| `LLM_PROVIDER` | Configured LLM provider for commentary, Q&A, and moderation |
| `RUN_SIMULATOR` | `true` on primary instance to emit live demo balls, `false` on replica instances |

### Client (`client/.env` / Vercel)
| Variable | Description |
| :--- | :--- |
| `VITE_API_URL` | Backend REST base URL (`https://krikbuzz-live-1-vnha.onrender.com`) |
| `VITE_WS_URL` | Backend WebSocket base URL (`wss://krikbuzz-live-1-vnha.onrender.com`) |

## Local Development

### 1. Start Infrastructure
docker compose up -d

### 2. Run Backend
cd server && npm install && npm run build && npm start

### 3. Run Frontend
cd client && npm install && npm run dev

## Testing
npx vitest run tests/redis-fanout.test.ts

## Walkthrough Highlights
- **Reconnect Replay:** Clients track the highest rendered `seq` and reconnect to `/ws?matchId=demo&since=<lastSeq>`. The server buffers live pub/sub events, queries missed balls from Postgres (`seq > lastSeq ORDER BY seq ASC`), replays them in order, and then flushes buffered live balls while deduplicating by `seq`.
- **Preventing Hallucinations:** Structured match state (scorecard, batting/bowling totals, recent balls) is computed deterministically from Postgres and injected into the LLM prompt. Questions outside the current match snapshot are refused.
- **Scaling to 100,000 Fans:** Single-node WebSocket memory/FD limits break first. Scaling requires horizontally scaled stateless WS gateway pods behind a load balancer using Redis pub/sub, caching recent balls in Redis for reconnect bursts (with jittered client backoff), read replicas / PgBouncer for Postgres, and caching/rate-limiting LLM calls.