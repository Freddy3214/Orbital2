import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { atomicJsonWriter } from "./storage.mjs";

export function createFeedbackService({ pool, filePath, deliver }) {
  const writeFile = atomicJsonWriter(filePath);
  let rows = [];
  let chain = Promise.resolve();
  let running = null;
  const serial = action => {
    const result = chain.then(action);
    chain = result.catch(() => {});
    return result;
  };
  const ready = (async () => {
    if (pool) {
      await pool.query(`CREATE TABLE IF NOT EXISTS game_feedback (
        id TEXT PRIMARY KEY, commander TEXT NOT NULL, body TEXT NOT NULL,
        created_at BIGINT NOT NULL, delivered_at BIGINT, next_attempt_at BIGINT NOT NULL
      )`);
      await pool.query("ALTER TABLE game_feedback ADD COLUMN IF NOT EXISTS inbox_at BIGINT");
      await pool.query("ALTER TABLE game_feedback ADD COLUMN IF NOT EXISTS inbox_retry_at BIGINT NOT NULL DEFAULT 0");
    } else {
      try { rows = JSON.parse(await readFile(filePath, "utf8")); }
      catch (error) { if (error.code !== "ENOENT") throw error; }
      if (!Array.isArray(rows)) throw new Error("Ungültiger Feedback-Speicher");
    }
  })();
  async function submit(commander, body) {
    await ready;
    const row = { id: randomUUID(), commander, body, createdAt: Date.now(), inboxAt: null, inboxRetryAt: 0 };
    if (pool) await pool.query("INSERT INTO game_feedback (id, commander, body, created_at, next_attempt_at) VALUES ($1,$2,$3,$4,0)", [row.id, commander, body, row.createdAt]);
    else await serial(async () => { const next = [row, ...rows]; await writeFile(next); rows = next; });
    await flush().catch(() => {});
    return row.id;
  }
  async function list() {
    await ready;
    if (!pool) return rows.slice(0, 100);
    return (await pool.query('SELECT id, commander, body, created_at AS "createdAt", inbox_at AS "inboxAt" FROM game_feedback ORDER BY created_at DESC LIMIT 100')).rows;
  }
  async function pending() {
    if (!pool) return rows.filter(r => !r.inboxAt && Number(r.inboxRetryAt || 0) <= Date.now()).slice().reverse().slice(0, 20);
    return (await pool.query('SELECT id, commander, body, created_at AS "createdAt" FROM game_feedback WHERE inbox_at IS NULL AND inbox_retry_at <= $1 ORDER BY created_at LIMIT 20', [Date.now()])).rows;
  }
  async function mark(id, delivered) {
    const now = Date.now();
    const next = delivered ? 0 : now + 60000;
    if (pool) await pool.query("UPDATE game_feedback SET inbox_at=$2, inbox_retry_at=$3 WHERE id=$1", [id, delivered ? now : null, next]);
    else await serial(async () => {
      const updated = rows.map(r => r.id === id ? { ...r, inboxAt: delivered ? now : null, inboxRetryAt: next } : r);
      await writeFile(updated); rows = updated;
    });
  }
  async function flush() {
    if (running) { await running; return flush(); }
    const work = (async () => {
      await ready;
      for (const row of await pending()) {
        let delivered = false;
        try { await deliver(row); delivered = true; } catch { /* Retry when the inbox is available. */ }
        await mark(row.id, delivered);
      }
    })();
    running = work;
    try { await work; } finally { running = null; }
  }
  return { ready, submit, list, flush };
}
