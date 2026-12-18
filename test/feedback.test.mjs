import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createFeedbackService } from "../feedback.mjs";

test("Feedback persists and is delivered after mail is configured", async () => {
  const dir = await mkdtemp(join(tmpdir(), "orbital-feedback-"));
  const filePath = join(dir, "feedback.json");
  const env = {};
  const originalFetch = globalThis.fetch;
  try {
    const service = createFeedbackService({ pool: null, filePath, env });
    await service.submit("Pilot", "Bitte mehr Planeten anzeigen.");
    const restored = createFeedbackService({ pool: null, filePath, env });
    assert.equal((await restored.list())[0].body, "Bitte mehr Planeten anzeigen.");
    let sent;
    globalThis.fetch = async (url, options) => {
      sent = { url, body: JSON.parse(options.body) };
      return { ok: true };
    };
    Object.assign(env, { BREVO_API_KEY: "test", FEEDBACK_FROM: "sender@example.com", FEEDBACK_TO: "admin@example.com" });
    await restored.flush();
    assert.equal(sent.body.to[0].email, "admin@example.com");
    assert.ok((await restored.list())[0].deliveredAt);
  } finally {
    globalThis.fetch = originalFetch;
    await rm(dir, { recursive: true, force: true });
  }
});
