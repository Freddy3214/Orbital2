import { simulateBattle } from "./public/combat.js";

// A raid needs a recent, detailed scan and a substantial lead in both the
// recorded estimate and the current game-state estimate.
export function isNpcRaidFavorable({ fleet, report, now, attackerAvionics = 0, defenderAvionics = 0, defenderFleet, defenses, buildings, career = null }) {
  if (!report || report.intelligence < 4 || !report.ships || !report.defenses || !report.buildings ||
      now - Number(report.createdAt) > 6 * 3600000 || now < Number(report.createdAt)) return false;
  const estimate = (ships, defense, structure, avionics) => simulateBattle({
    attackerFleet: fleet, defenderFleet: ships, defenses: defense,
    attackerAvionics, defenderAvionics: avionics,
    commandCenter: structure?.commandCenter || 0, shipyard: structure?.shipyard || 0, attackerCareer: career
  });
  const scanned = estimate(report.ships, report.defenses, report.buildings, Math.max(defenderAvionics, report.research?.avionics || 0));
  const current = estimate(defenderFleet, defenses, buildings, defenderAvionics);
  return [scanned, current].every(result => result.won && result.attackPower >= 2.2 * result.defensePower);
}
