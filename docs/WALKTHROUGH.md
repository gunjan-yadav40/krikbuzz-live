# Walkthrough Script — the 3 questions

## Q1. How does a reconnecting fan get missed balls?

**Say:** "Every ball is stored with a monotonic `seq` per match. On reconnect the client sends its last `seq`. The hub queries `WHERE seq > since ORDER BY seq`, sends them in order, buffers any live ball that arrives during that query, then flushes the buffer deduped by `seq > lastSeq` before joining the live stream. No gaps, no duplicates, in order."

**Show:** `server/src/ws/hub.ts` → `replayAndGoLive`. Then live: kill the server, watch the pill show "Reconnecting (since seq N)", restart, watch the missed balls arrive in order.

## Q2. How do you stop the AI from inventing stats?

**Say:** "The LLM never computes. An intent router maps the question to a structured query; we compute the exact numbers from Postgres in code, build a facts string, and the LLM only rephrases it — the prompt forbids adding numbers not present. Unknown intents return a refusal without calling the LLM. If the LLM is down, we return the computed fact verbatim."

**Show:** `server/src/ai/ask.ts` → `route` + `answer`. Then live: "Who is the top scorer?" (exact number matching the DB) vs "Who won the 2011 World Cup?" (refusal: "I can only answer…").

## Q3. What breaks first at 100,000 fans?

**Say:** "First the in-process WebSocket hub — memory and file descriptors per connection, a few thousand per box before limits. Then per-ball write and broadcast amplification. The fix we demonstrate is Redis pub/sub fan-out across instances, with replay still DB-sourced so correctness never depends on Redis. Beyond that: batching per tick, read replicas for replay, a WS gateway with sticky connections, and connection caps."

**Show:** the `redis-fanout` test passing across `:4000` and `:4001`. Optionally `docs/ARCHITECTURE.md` failure-modes table.

## Rehearsal checklist

1. `docker compose up -d` → postgres, redis healthy.
2. Server instance-1 (simulator on) + instance-2 (simulator off).
3. Open client → scoreboard ticking, pill green.
4. Kill server → pill "Reconnecting (since seq N)"; restart → missed balls in order. **(Q1)**
5. Ask top scorer → number matches DB; ask 2011 World Cup → refusal. **(Q2)**
6. Run `redis-fanout.test.ts` → pass. Explain bottleneck order. **(Q3)**
7. Chat abuse → 422; 6 quick messages → 429.
8. Predict → wait for over end → leaderboard updates.
9. Innings end → summary card with 3 highlights.
10. Tab through UI — focus visible; Escape closes auth modal.