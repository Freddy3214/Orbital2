import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { atomicJsonWriter } from "./storage.mjs";

export function createFeedbackService({ pool, filePath, env = process.env }) {
  const writeFile = atomicJsonWriter(filePath);
  let rows = [];
  let chain = Promise.resolve();
  let flushing = false;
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
    } else {
      try { rows = JSON.parse(await readFile(filePath, "utf8")); }
      catch (error) { if (error.code !== "ENOENT") throw error; }
      if (!Array.isArray(rows)) throw new Error("Ungültiger Feedback-Speicher");
    }
  })();
  async function submit(commander, body) {
    await ready;
    const row = { id: randomUUID(), commander, body, createdAt: Date.now(), deliveredAt: null, nextAttemptAt: 0 };
    if (pool) await pool.query("INSERT INTO game_feedback (id, commander, body, created_at, next_attempt_at) VALUES ($1,$2,$3,$4,0)", [row.id, commander, body, row.createdAt]);
    else await serial(async () => { const next = [row, ...rows]; await writeFile(next); rows = next; });
    void flush().catch(() => {});
    return row.id;
  }
  async function list() {
    await ready;
    if (!pool) return rows.slice(0, 100);
    const result = await pool.query('SELECT id, commander, body, created_at AS "createdAt", delivered_at AS "deliveredAt", next_attempt_at AS "nextAttemptAt" FROM game_feedback ORDER BY created_at DESC LIMIT 100');
    return result.rows;
  }
  async function pending() {
    if (!pool) return rows.filter(r => !r.deliveredAt && Number(r.nextAttemptAt) <= Date.now()).slice().reverse().slice(0, 10);
    return (await pool.query('SELECT id, commander, body FROM game_feedback WHERE delivered_at IS NULL AND next_attempt_at <= $1 ORDER BY created_at LIMIT 10', [Date.now()])).rows;
  }
  async function mark(id, delivered) {
    const now = Date.now();
    const next = delivered ? 0 : now + 300000;
    if (pool) await pool.query("UPDATE game_feedback SET delivered_at=$2, next_attempt_at=$3 WHERE id=$1", [id, delivered ? now : null, next]);
    else await serial(async () => {
      const updated = rows.map(r => r.id === id ? { ...r, deliveredAt: delivered ? now : null, nextAttemptAt: next } : r);
      await writeFile(updated); rows = updated;
    });
  }
  async function flush() {
    if (flushing || !env.BREVO_API_KEY || !env.FEEDBACK_FROM || !env.FEEDBACK_TO) return;
    flushing = true;
    try {
      await ready;
      for (const row of await pending()) {
        let delivered = false;
        try {
          const response = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json" },
            body: JSON.stringify({
              sender: { email: env.FEEDBACK_FROM, name: "Orbital Foundry" },
              to: [{ email: env.FEEDBACK_TO }],
              subject: "Orbital Foundry · Spielerfeedback",
              textContent: "Kommandant: " + row.commander + "\n\n" + row.body
            }),
            signal: AbortSignal.timeout(10000)
          });
          delivered = response.ok;
        } catch { /* Retry later. */ }
        await mark(row.id, delivered);
      }
    } finally { flushing = false; }
  }
  return { ready, submit, list, flush };
}
