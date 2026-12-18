import test from "node:test";
import assert from "node:assert/strict";
import { isNpcRaidFavorable } from "../npc-policy.mjs";

test("NPC raids require a recent detailed scan and a clear lead", () => {
  const now = 1000000000;
  const report = { createdAt: now, intelligence: 4, ships: {}, defenses: { rocketBattery: 1 }, buildings: {} };
  const options = { fleet: { interceptor: 20 }, report, now, defenderFleet: {}, defenses: { rocketBattery: 1 }, buildings: {} };
  assert.equal(isNpcRaidFavorable(options), true);
  assert.equal(isNpcRaidFavorable({ ...options, defenses: { rocketBattery: 10 } }), false);
  assert.equal(isNpcRaidFavorable({ ...options, report: { ...report, defenses: { rocketBattery: 10 } } }), false);
  assert.equal(isNpcRaidFavorable({ ...options, report: { ...report, intelligence: 3 } }), false);
  assert.equal(isNpcRaidFavorable({ ...options, report: { ...report, createdAt: now - 7 * 3600000 } }), false);
});
