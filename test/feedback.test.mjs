import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createFeedbackService } from "../feedback.mjs";

test("Feedback is persisted and delivered to the internal inbox", async () => {
  const dir = await mkdtemp(join(tmpdir(), "orbital-feedback-"));
  const filePath = join(dir, "feedback.json");
  try {
    const received = [];
    const service = createFeedbackService({ pool: null, filePath, deliver: async row => received.push(row) });
    await service.submit("Pilot", "Bitte mehr Planeten anzeigen.");
    assert.equal(received.length, 1);
    assert.equal(received[0].commander, "Pilot");
    assert.ok((await service.list())[0].inboxAt);
    const restored = createFeedbackService({ pool: null, filePath, deliver: async row => received.push(row) });
    await restored.flush();
    assert.equal(received.length, 1);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test("Feedback waits for the recipient if delivery is unavailable", async () => {
  const dir = await mkdtemp(join(tmpdir(), "orbital-feedback-"));
  try {
    const service = createFeedbackService({ pool: null, filePath: join(dir, "feedback.json"), deliver: async () => { throw new Error("unavailable"); } });
    await service.submit("Pilot", "Bitte mehr Planeten anzeigen.");
    const row = (await service.list())[0];
    assert.equal(row.inboxAt, null);
    assert.ok(row.inboxRetryAt > Date.now());
  } finally { await rm(dir, { recursive: true, force: true }); }
});
