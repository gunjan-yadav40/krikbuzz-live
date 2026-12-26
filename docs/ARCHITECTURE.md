# Architecture — Krikbuzz Live

## Overview

Krikbuzz Live is a dual-instance real-time cricket telemetry, chat, prediction, and grounded Q&A platform built for **India AI Open Round 2**. It separates **durable state** (PostgreSQL), **ephemeral cross-instance fan-out** (Redis Pub/Sub), and **deterministic AI grounding** (SQL/scoring facts before optional LLM phrasing).

## System Topology

- **Client (`:5173`, React + TypeScript + Vite):** Parses `matchId` from `window.location.pathname` (defaulting to `demo`), mirrors pure scoring math in `client/src/services/scoring.ts`, manages WebSocket reconnect/backoff, and avoids viewport `scrollIntoView` hijacking on live feed/chat updates.
- **API & WebSocket Instances (`:4000` `instance-1`, `:4001` `instance-2`, Node/Express + `ws`):**
  - `instance-1` runs the ball simulator (`RUN_SIMULATOR=true`) and serves API/WS traffic.
  - `instance-2` runs with `RUN_SIMULATOR=false` to verify stateless horizontal fan-out.
- **PostgreSQL:** Source of truth for matches, balls, predictions, leaderboards, chat messages, and innings summaries.
- **Redis:** Pub/Sub bus (`redisBus.ts`) for broadcasting live balls and summaries across instances.

## Realtime & Replay Contract

1. **Monotonic Sequencing:** Each ball insert acquires `pg_advisory_xact_lock(hashtext(match_id))` and assigns `seq = COALESCE(MAX(seq), 0) + 1`.
2. **Replay-Then-Live Handoff (`hub.ts` -> `replayAndGoLive`):**
   - Client connects with `?matchId=<id>&since=<lastSeq>`.
   - Hub queries `WHERE match_id = $1 AND seq > $2 ORDER BY seq ASC` and sends missed balls in order.
   - Live balls arriving during replay are buffered, flushed only when `seq > lastSeq`, and then the socket joins the live broadcast set.
3. **Redis Fan-Out (`redisBus.ts`):** Publishes live events across `:4000` and `:4001`. Reconnect replay always reads PostgreSQL so correctness does not depend on Redis availability.

## AI Grounding Pipeline (`server/src/ai/ask.ts`)

- **Async Commentary:** Ball delivery and WebSocket broadcast happen before fire-and-forget commentary generation.
- **Intent Routing (`route`):** Maps questions to `score`, `wickets`, `run_rate`, `top_scorer`, `last_ball`, or `unknown`. Unknown intents return a refusal immediately without calling the LLM.
- **Current-Innings Fact Computation:** Queries balls for the match, determines `currentInnings` (`MAX(innings)`), and computes totals, wickets, legal overs, run rate, and striker totals in code.
- **Optional Phrasing (`provider.ts`):** Defaults to `LLM_PROVIDER=none`. When enabled (Groq/Gemini), the LLM may only rephrase the computed fact string without introducing new numbers; failures fall back to the raw fact.

## Failure Modes & Scaling to 100,000 Fans

| Rank | Bottleneck / Failure Mode | Impact at Scale | Mitigation in Krikbuzz Live | Next Step at 100k Fans |
| :--- | :--- | :--- | :--- | :--- |
| 1 | **In-process WebSocket hub** | Memory & FD exhaustion per node | Stateless multi-instance design with `ws` | Dedicated WS gateway, sticky routing, connection caps |
| 2 | **Per-ball write & broadcast amplification** | DB lock contention & fan-out lag | Advisory lock per match + Redis Pub/Sub | Per-match counter table, tick batching, read replicas for replay |
| 3 | **LLM / provider latency or outage** | Slow Q&A or dropped live feed | Async commentary, `none` default, deterministic fallback | Queue-backed workers, strict timeouts, circuit breakers |
| 4 | **Stale / cross-innings AI answers** | Score mismatch vs. live board | Scoped `ask.ts` aggregations to `currentInnings` | Versioned match-state snapshots per query |
| 5 | **Route / UI regressions** | 500s or scroll hijacking | `try/catch` forwarding in `summaries.ts`; scroll guards | Contract + E2E smoke tests in CI |

