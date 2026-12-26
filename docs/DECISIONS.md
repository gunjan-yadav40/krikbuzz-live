# Walkthrough Script — Krikbuzz Live

## Q1. How does a reconnecting fan get missed balls?

**Say:** "Every ball is stored in Postgres with a monotonic `seq` per match, guarded by an advisory lock so writes never race. On reconnect, the client sends its last received `seq`. The hub runs `WHERE seq > since ORDER BY seq`, sends those missed balls in order, buffers any live ball that arrives during that query, and then flushes the buffer deduped by `seq > lastSeq` before joining the live stream. No gaps, no duplicates, strictly in order."

**Show:** `server/src/ws/hub.ts` → `replayAndGoLive`.

**Live:** Kill instance-1 (`:4000`, simulator on), watch the UI pill show "Reconnecting (since seq N)", restart with `RUN_SIMULATOR=true`, and watch the missed balls catch up in order.

---

## Q2. How do you stop the AI from inventing stats?

**Say:** "The LLM never computes. An intent router maps the question to a structured query; we compute the exact numbers from Postgres in code scoped to the current innings so they always match the live scoreboard. We build a locked facts string and ask the LLM only to rephrase it—the prompt explicitly forbids adding numbers not present. Unknown intents return a refusal without calling the LLM, and if the provider is unavailable, we return the computed fact verbatim."

**Show:** `server/src/ai/ask.ts` → `route` + `answer`.

**Live:**
- Ask "Who is the top scorer?" → returns the exact current-innings total matching the DB and scoreboard.
- Ask "Who won the 2011 World Cup?" → returns the refusal: "I can only answer...".

---

## Q3. What breaks first at 100,000 fans?

**Say:** "First the in-process WebSocket hub—memory and file descriptors per connection, hitting limits at a few thousand concurrent sockets per box. Next is per-ball write and broadcast amplification. The fix we demonstrate is Redis pub/sub fan-out across stateless instances (`:4000` and `:4001`), while reconnect replay stays DB-sourced so correctness never depends on Redis. Beyond that: batching per tick, read replicas for replay queries, a dedicated WS gateway with sticky connections, and connection caps."

**Show:** Run `npx vitest run tests/redis-fanout.test.ts` (connects to both `:4000` and `:4001`, waits for the next live ball after `latestSeq`, and asserts identical `seq` delivery across instances). Optionally point to `docs/ARCHITECTURE.md` failure-modes table.

---

## Final Rehearsal Checklist

1. **Infra:** `docker compose up -d` → `krikbuzz-postgres` and `krikbuzz-redis` healthy (`redis-cli ping` → `PONG`).
2. **Backend:** Start instance-1 on `:4000` (`RUN_SIMULATOR=true`) and instance-2 on `:4001` (`RUN_SIMULATOR=false`). Verify `/api/health` returns `ok` on both.
3. **Frontend:** Open client → scoreboard ticking, live pill green, reading/chatting doesn't hijack scroll position.
4. **Q1 Demo:** Kill `:4000` → pill shows "Reconnecting (since seq N)"; restart with `RUN_SIMULATOR=true` → missed balls arrive in order.
5. **Q2 Demo:** Ask top scorer / score → matches current innings on scoreboard & DB; ask 2011 World Cup → refusal.
6. **Q3 Demo:** Run `npx vitest run tests/redis-fanout.test.ts` → passes in ~1.6s. Walk through the bottleneck order.
7. **Safety & Rate Limits:** Chat abuse → 422; 6 rapid messages → 429.
8. **Predictions & Summary:** Submit a prediction → wait for over end → leaderboard updates. Innings end → summary card renders cleanly.
9. **Accessibility:** Tab through the UI (focus ring visible); Escape closes the auth modal.