import { DAILY_GOALS, progression } from "./progression.js?v=20261103";
import { STARTER_GOALS, WEEKLY_GOALS, engagement, starterStatus, recordEconomy } from "./engagement.js?v=1";
import { FLEET, DEFENSE, shipCargo, fleetCapacity, flightFuel, SPEED_START_AT, WORLD_SPEED, worldSpeedAt } from "./units.js?v=20261103-cargo-fuel-1";
import { simulateBattle } from "./combat.js?v=20261103-cargo-fuel-1";
import { initLanguage, translateText, translateDOM, setProtectedTexts, locale } from "./i18n.js?v=20261124-entry";
const IS_DEMO = location.pathname === "/demo";
const DEMO_MINE_START = IS_DEMO && new URLSearchParams(location.search).get("start") === "mine";
const FROM_DEMO = new URLSearchParams(location.search).get("from") === "demo";
const DEMO_ACTIONS = new Set([
  "planetStep", "signalId", "orbitTarget", "mapAction", "sensorFocus", "systemStep",
  "planetId", "openGalaxy", "fleetFilter", "simulate", "simReset", "simReport",
  "viewJump", "build", "buildBatch", "cancelBuilding", "research", "ship",
]);
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const content = $("#content");

const RESOURCE_LABELS = { metal: "Metall", crystal: "Kristall", tritium: "Tritium" };
// Embedded icons avoid missing asset paths and reload flicker during resource updates.
const RESOURCE_ICONS = {"metal":"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%20role%3D%22img%22%20aria-label%3D%22Drei%20Metallbarren%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22steel%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23fbffff%22%2F%3E%3Cstop%20offset%3D%22.35%22%20stop-color%3D%22%239eb6bf%22%2F%3E%3Cstop%20offset%3D%22.72%22%20stop-color%3D%22%23526c78%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23c9dde1%22%2F%3E%3C%2FlinearGradient%3E%3Cfilter%20id%3D%22glow%22%3E%3CfeGaussianBlur%20stdDeviation%3D%221.4%22%20result%3D%22b%22%2F%3E%3CfeMerge%3E%3CfeMergeNode%20in%3D%22b%22%2F%3E%3CfeMergeNode%20in%3D%22SourceGraphic%22%2F%3E%3C%2FfeMerge%3E%3C%2Ffilter%3E%3C%2Fdefs%3E%0A%20%20%3Cg%20stroke%3D%22%23dceef0%22%20stroke-width%3D%221.2%22%20stroke-linejoin%3D%22round%22%20filter%3D%22url(%23glow)%22%3E%3Cpath%20fill%3D%22url(%23steel)%22%20d%3D%22m12%2037%209-9h27l7%209-8%209H20z%22%2F%3E%3Cpath%20fill%3D%22url(%23steel)%22%20d%3D%22m8%2047%209-9h27l7%209-8%209H16z%22%2F%3E%3Cpath%20fill%3D%22url(%23steel)%22%20d%3D%22m16%2027%209-9h27l7%209-8%209H24z%22%2F%3E%3C%2Fg%3E%0A%20%20%3Cpath%20d%3D%22M25%2022h22l3%204H22zM21%2041h23l3%204H18z%22%20fill%3D%22%23fff%22%20opacity%3D%22.45%22%2F%3E%0A%3C%2Fsvg%3E%0A","tritium":"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%20role%3D%22img%22%20aria-label%3D%22Tritium-Reagenzglas%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22glass%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23efffff%22%2F%3E%3Cstop%20offset%3D%22.42%22%20stop-color%3D%22%239ac0c8%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23385a63%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22acid%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23d5ff69%22%2F%3E%3Cstop%20offset%3D%22.35%22%20stop-color%3D%22%2375ef31%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%231c9a3a%22%2F%3E%3C%2FlinearGradient%3E%3Cfilter%20id%3D%22neon%22%3E%3CfeGaussianBlur%20stdDeviation%3D%222.1%22%20result%3D%22b%22%2F%3E%3CfeMerge%3E%3CfeMergeNode%20in%3D%22b%22%2F%3E%3CfeMergeNode%20in%3D%22SourceGraphic%22%2F%3E%3C%2FfeMerge%3E%3C%2Ffilter%3E%3C%2Fdefs%3E%0A%20%20%3Cg%20filter%3D%22url(%23neon)%22%3E%3Cpath%20d%3D%22M24%207h16v7l-4%205v28c0%207-5%2010-12%2010s-12-3-12-10V19l4-5V7h8z%22%20fill%3D%22url(%23glass)%22%20stroke%3D%22%23d8ffff%22%20stroke-width%3D%222%22%2F%3E%3Cpath%20d%3D%22M15%2036h18v11c0%205-3%207-9%207s-9-2-9-7z%22%20fill%3D%22url(%23acid)%22%2F%3E%3Cpath%20d%3D%22M17%2042c4-3%209%203%2016-1v6c0%205-3%207-9%207s-9-2-9-7z%22%20fill%3D%22%2353cb35%22%20opacity%3D%22.8%22%2F%3E%3Ccircle%20cx%3D%2227%22%20cy%3D%2229%22%20r%3D%222%22%20fill%3D%22%23bfff76%22%2F%3E%3Ccircle%20cx%3D%2222%22%20cy%3D%2239%22%20r%3D%221.6%22%20fill%3D%22%23e1ff9d%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M18%2010h20M20%2017h16%22%20stroke%3D%22%23e9ffff%22%20stroke-width%3D%222%22%20opacity%3D%22.75%22%2F%3E%0A%3C%2Fsvg%3E%0A","crystal":"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%20role%3D%22img%22%20aria-label%3D%22Blauer%20Bergkristall%22%3E%0A%20%20%3Cdefs%3E%3ClinearGradient%20id%3D%22blue%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20stop-color%3D%22%23e9ffff%22%2F%3E%3Cstop%20offset%3D%22.28%22%20stop-color%3D%22%238df1ff%22%2F%3E%3Cstop%20offset%3D%22.65%22%20stop-color%3D%22%23298bff%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23174782%22%2F%3E%3C%2FlinearGradient%3E%3Cfilter%20id%3D%22g%22%3E%3CfeGaussianBlur%20stdDeviation%3D%222%22%20result%3D%22b%22%2F%3E%3CfeMerge%3E%3CfeMergeNode%20in%3D%22b%22%2F%3E%3CfeMergeNode%20in%3D%22SourceGraphic%22%2F%3E%3C%2FfeMerge%3E%3C%2Ffilter%3E%3C%2Fdefs%3E%0A%20%20%3Cg%20fill%3D%22url(%23blue)%22%20stroke%3D%22%23b9fbff%22%20stroke-width%3D%221.25%22%20stroke-linejoin%3D%22round%22%20filter%3D%22url(%23g)%22%3E%3Cpath%20d%3D%22m30%207%2012%2018-7%2030H20l-7-24z%22%2F%3E%3Cpath%20d%3D%22m15%2023%2012%2011-4%2022H9L5%2036z%22%2F%3E%3Cpath%20d%3D%22m44%2020%2013%2018-5%2018H37l-4-21z%22%2F%3E%3C%2Fg%3E%0A%20%20%3Cpath%20d%3D%22m30%207-2%2045%2014-27zM15%2023l8%2033%204-22zM44%2020l-3%2031%2016-13z%22%20fill%3D%22%23fff%22%20opacity%3D%22.28%22%2F%3E%0A%3C%2Fsvg%3E%0A"};
const LEVEL_CAP = 100;

const BUILDINGS = {
  metalMine: {
    icon: "⛏", image: "/assets/metal-mine.svg", fieldCost: 1, name: "Metallmine", group: "Ökonomie", factor: 1.5, base: { metal: 60, crystal: 15 },
    description: "Fördert Baulegierungen aus der planetaren Kruste.",
    detail: (level) => `Produktion: ${formatNumber(metalOutput(level))} Metall / h`,
  },
  crystalMine: {
    icon: "◇", image: "/assets/crystal-mine.svg", fieldCost: 1, name: "Kristallmine", group: "Ökonomie", factor: 1.6, base: { metal: 48, crystal: 24 },
    description: "Gewinnt Leitkristalle für Forschung und Schiffselektronik.",
    detail: (level) => `Produktion: ${formatNumber(crystalOutput(level))} Kristall / h`,
  },
  tritiumSynthesizer: {
    icon: "◌", image: "/assets/tritium-synth.svg", fieldCost: 2, name: "Tritium-Synthesizer", group: "Ökonomie", factor: 1.5, base: { metal: 225, crystal: 75 },
    description: "Verdichtet seltene Isotope zu Treibstoff für interstellare Einsätze.",
    detail: (level) => `Produktion: ${formatNumber(tritiumOutput(level))} Tritium / h`,
  },
  solarPlant: {
    icon: "☼", image: "/assets/solar-array.svg", fieldCost: 1, name: "Solarkraftwerk", group: "Infrastruktur", factor: 1.5, base: { metal: 75, crystal: 30 },
    description: "Versorgt die Industriezonen mit sauberer Energie.",
    detail: (level) => `Leistung: ${formatNumber(energySupply(level))} Energie`,
  },
  metalStorage: {
    icon: "▣", image: "/assets/resource-vault.svg", fieldCost: 2, name: "Metallspeicher", group: "Infrastruktur", factor: 1.65, base: { metal: 200, crystal: 90 },
    description: "Erhöht die Lagergrenze für Metall deutlich.",
    detail: (level) => `Kapazität: ${formatNumber(storageCap("metal", level))}`,
  },
  crystalStorage: {
    icon: "▤", image: "/assets/resource-vault.svg", fieldCost: 2, name: "Kristallspeicher", group: "Infrastruktur", factor: 1.65, base: { metal: 180, crystal: 120 },
    description: "Sichert die empfindlichen Kristallreserven der Kolonie.",
    detail: (level) => `Kapazität: ${formatNumber(storageCap("crystal", level))}`,
  },
  tritiumStorage: {
    icon: "▥", image: "/assets/resource-vault.svg", fieldCost: 2, name: "Tritiumtanks", group: "Infrastruktur", factor: 1.65, base: { metal: 250, crystal: 100 },
    description: "Erweitert die kryogene Treibstofflagerung.",
    detail: (level) => `Kapazität: ${formatNumber(storageCap("tritium", level))}`,
  },
  roboticsFactory: {
    icon: "⚙", image: "/assets/robotics-factory.svg", fieldCost: 3, name: "Roboterfabrik", group: "Infrastruktur", factor: 1.7, base: { metal: 400, crystal: 120 },
    description: "Montageeinheiten beschleunigen jeden Bauauftrag auf dieser Welt.",
    detail: (level) => `Bautempo: +${level * 8}%`,
    requires: () => [],
  },
  researchLab: {
    icon: "⌬", image: "/assets/research-lab.svg", fieldCost: 3, name: "Forschungslabor", group: "Infrastruktur", factor: 1.6, base: { metal: 200, crystal: 400 },
    description: "Entschlüsselt neue Technologien und verkürzt Forschungszeiten.",
    detail: (level) => `Forschungstempo: +${level * 100}%`,
    requires: (s) => [requirement(s.buildings.roboticsFactory >= 2, "Roboterfabrik Stufe 2")],
  },
  shipyard: {
    icon: "➤", image: "/assets/orbital-shipyard.svg", fieldCost: 4, name: "Orbitalwerft", group: "Infrastruktur", factor: 1.7, base: { metal: 400, crystal: 200 },
    description: "Baut zivile Drohnen und die ersten Abfangjäger der Kolonie.",
    detail: (level) => `Freischaltungen: ${level >= 2 ? "Drohnenproduktion" : "Grundrahmen"}`,
    requires: (s) => [requirement(s.buildings.roboticsFactory >= 2, "Roboterfabrik Stufe 2")],
  },
  commandCenter: {
    icon: "◎", image: "/assets/command-hub.svg", fieldCost: 6, name: "Kommandozentrale", group: "Infrastruktur", factor: 1.8, base: { metal: 160, crystal: 160 },
    description: "Koordiniert die Expansion und erhöht den Imperiumswert.",
    detail: (level) => `Kommandolevel: ${level}`,
  },
};

const RESEARCH = {
  computerTech: {
    icon: "⌘", image: "/assets/research-lab.svg", name: "Computertechnik", factor: 1.8, base: { metal: 200, crystal: 450, tritium: 100 },
    description: "Vernetzte Rechenkerne beschleunigen neue Forschungsaufträge auf allen Welten um 8 % pro Stufe.",
    detail: (level) => `Forschungstempo: +${level * 8}%`,
    requires: (s) => [requirement(s.buildings.researchLab >= 2, "Forschungslabor Stufe 2"), requirement(s.research.energyTech >= 2, "Energietechnik Stufe 2")],
  },
  storageTech: {
    icon: "▣", image: "/assets/resource-vault.svg", name: "Lagertechnik", factor: 1.75, base: { metal: 400, crystal: 250, tritium: 50 },
    description: "Verdichtete Lagerzellen erhöhen die Kapazität aller Rohstoffspeicher um 10 % pro Stufe.",
    detail: (level) => `Lagerkapazität: +${level * 10}%`,
    requires: (s) => [requirement(s.buildings.researchLab >= 1, "Forschungslabor Stufe 1"), requirement(s.research.energyTech >= 1, "Energietechnik Stufe 1")],
  },
  deepSpaceSensors: {
    icon: "◎", image: "/assets/sensor-array.svg", name: "Tiefraumsensorik", factor: 1.65, base: { metal: 160, crystal: 240, tritium: 60 },
    description: "Erweitert den sichtbaren Raum und verbessert die Detailtiefe der Spionageberichte.",
    detail: (level) => `Sichtkreis: ${Math.min(340, 14 + Math.min(100, level) * 3.26).toFixed(1)} Sektoren`,
    requires: (s) => [requirement(s.buildings.researchLab >= 1, "Forschungslabor Stufe 1")],
  },
  energyTech: {
    icon: "ϟ", image: "/assets/research-lab.svg", name: "Energietechnik", factor: 1.7, base: { metal: 120, crystal: 80 },
    description: "Optimiert die Energieverteilung. Jedes Level erhöht die Solarleistung um 5 %.",
    detail: (level) => `Solarbonus: +${level * 5}%`,
    requires: (s) => [requirement(s.buildings.researchLab >= 1, "Forschungslabor Stufe 1")],
  },
  combustionDrive: {
    icon: "↗", image: "/assets/research-lab.svg", name: "Verbrennungsantrieb", factor: 1.8, base: { metal: 220, crystal: 100, tritium: 80 },
    description: "Legt die Basis für Transportdrohnen und Interzeptoren.",
    detail: (level) => `Flugtempo: +${level * 12}%`,
    requires: (s) => [
      requirement(s.buildings.researchLab >= 1, "Forschungslabor Stufe 1"),
      requirement(s.research.energyTech >= 1, "Energietechnik Stufe 1"),
    ],
  },
  avionics: {
    icon: "◈", image: "/assets/research-lab.svg", name: "Avionik", factor: 1.85, base: { metal: 350, crystal: 400, tritium: 150 },
    description: "Verbessert die Zielerfassung aller eingesetzten Schiffe.",
    detail: (level) => `Kampfstärke: +${level * 8}%`,
    requires: (s) => [requirement(s.buildings.researchLab >= 2, "Forschungslabor Stufe 2")],
  },
  plasmaTheory: {
    icon: "✧", image: "/assets/research-lab.svg", name: "Plasmatheorie", factor: 1.9, base: { metal: 500, crystal: 350, tritium: 150 },
    description: "Verstärkt die Erträge der Rohstoffveredelung.",
    detail: (level) => `Minenbonus: +${level * 3}%`,
    requires: (s) => [
      requirement(s.buildings.researchLab >= 3, "Forschungslabor Stufe 3"),
      requirement(s.research.energyTech >= 3, "Energietechnik Stufe 3"),
    ],
  },
  constructionEngineering: {
    icon: "⌁", image: "/assets/robotics-factory.svg", name: "Konstruktionslogistik", factor: 1.9, base: { metal: 400, crystal: 650, tritium: 200 },
    description: "Optimiert Montagepläne, Materialfluss und Schichtbetrieb für langfristige Bauprojekte.",
    detail: (level) => `Bauzeitverkürzung: +${level * 12}% Bautempo`,
    requires: (s) => [
      requirement(s.buildings.researchLab >= 2, "Forschungslabor Stufe 2"),
      requirement(s.buildings.roboticsFactory >= 4, "Roboterfabrik Stufe 4"),
    ],
  },
};

const SHIPS = {
  spyProbe: {
    icon: "◉", image: "/assets/sensor-array.svg", name: "Aufklärsonde", cost: { metal: 80, crystal: 180, tritium: 25 },
    description: "Tastet fremde Welten ab. Mehr Sonden verbessern den Bericht; gegnerische Sensorik kann Sonden abfangen.",
    stats: "Spionage · keine Kampfstärke", requires: (s) => [requirement(s.buildings.shipyard >= 1, "Orbitalwerft Stufe 1"), requirement(s.research.deepSpaceSensors >= 1, "Tiefraumsensorik Stufe 1")],
  },
  cargoDrone: {
    icon: "◫", image: "/assets/cargo-drone.svg", name: "Frachtdrohne", cost: { metal: 180, crystal: 80, tritium: 40 },
    description: "Ein autonomer Transporter für Bergungs- und Liefermissionen.",
    stats: "Stärke 4 · Fracht 850", requires: (s) => [
      requirement(s.buildings.shipyard >= 2, "Orbitalwerft Stufe 2"),
      requirement(s.research.combustionDrive >= 1, "Verbrennungsantrieb Stufe 1"),
    ],
  },
  interceptor: {
    icon: "⋈", image: "/assets/interceptor.svg", name: "Interzeptor", cost: { metal: 270, crystal: 160, tritium: 80 },
    description: "Leichter Abfangjäger für riskante Expeditionen und Piratenabwehr.",
    stats: "Stärke 45 · Beutefracht 120", requires: (s) => [
      requirement(s.buildings.shipyard >= 1, "Orbitalwerft Stufe 1"),
      requirement(s.research.combustionDrive >= 1, "Verbrennungsantrieb Stufe 1"),
    ],
  },
  colonyShip: {
    icon: "◉", image: "/assets/colony-ship.svg", name: "Kolonieschiff", cost: { metal: 1250, crystal: 920, tritium: 600 },
    description: "Ein einmalig einsetzbares Schiff mit Pioniermodul und Grundversorgung für eine neue Kolonie.",
    stats: "Besiedelt 1 unbekannte Welt", requires: (s) => [
      requirement(s.buildings.shipyard >= 3, "Orbitalwerft Stufe 3"),
      requirement(s.research.combustionDrive >= 2, "Verbrennungsantrieb Stufe 2"),
      requirement(s.buildings.researchLab >= 1, "Forschungslabor Stufe 1"),
    ],
  },
};
const SHIPYARD_ORDER = ["spyProbe", "colonyShip", "cargoDrone", "smallTransport", "mediumTransport", "largeTransport", "recycler", "interceptor", "frigate", "cruiser", "battleship", "destroyer"];

for (const [key,item] of Object.entries(FLEET)) if (item.name) SHIPS[key] = {
  ...item, icon:key.includes("Transport") ? "▱" : "➤", image:(key.includes("Transport") || key === "recycler") ? "/assets/cargo-drone.svg" : "/assets/interceptor.svg",
  description:key === "recycler" ? "Bergt Metall und Kristall aus echten Trümmerfeldern. Rohstoffe werden nach dem Rückflug geliefert." : key.includes("Transport") ? "Transportiert Vorräte zwischen eigenen Welten und unterstützt Raubzüge." : "Schweres Kampfschiff für Angriffe und die Heimatverteidigung.",
  stats:`Stärke ${item.power} · Fracht ${item.cargo}`,
  requires:s=>[requirement(s.buildings.shipyard>=item.level,`Orbitalwerft Stufe ${item.level}`),requirement(s.research.combustionDrive>=Math.ceil(item.level/2),`Verbrennungsantrieb Stufe ${Math.ceil(item.level/2)}`)]
};
for (const [key,item] of Object.entries(DEFENSE)) SHIPS[key] = {
  ...item, isDefense:true, icon:"⌁",image:key==="teslaCoil" ? "/assets/solar-array.svg" : "/assets/sensor-array.svg",
  stats:`Abwehr ${item.power}${item.antiSpy ? ` · Sondenabwehr +${Math.round(item.antiSpy*100)} Prozentpunkte` : ""}`,
  requires:s=>[requirement(s.buildings.shipyard>=item.level,`Orbitalwerft Stufe ${item.level}`),requirement(s.research.energyTech>=item.level,`Energietechnik Stufe ${item.level}`)]
};
const FACILITY_ATLAS = "/assets/facility-atlas-v1.png";
const FLEET_ATLAS = "/assets/fleet-atlas-v1.png";
function assignAtlas(catalog, atlas, ratio, rows, positions) {
  for (const [key, [column, row]] of Object.entries(positions)) if (catalog[key]) Object.assign(catalog[key], {
    atlas, atlasRatio:ratio, artX:`${column * -25}%`, artY:`${(row + .5) * -(100 / rows)}%`,
  });
}
assignAtlas(BUILDINGS, FACILITY_ATLAS, 1.422, 3, {
  metalMine:[0,0], crystalMine:[1,0], tritiumSynthesizer:[2,0], solarPlant:[3,0],
  metalStorage:[0,1], crystalStorage:[0,1], tritiumStorage:[0,1], roboticsFactory:[1,1],
  researchLab:[2,1], shipyard:[3,1], commandCenter:[0,2],
});
assignAtlas(RESEARCH, FACILITY_ATLAS, 1.422, 3, {
  computerTech:[2,1], storageTech:[0,1],
  deepSpaceSensors:[1,2], energyTech:[2,0], combustionDrive:[3,1],
  avionics:[2,1], plasmaTheory:[2,1], constructionEngineering:[1,1],
});
assignAtlas(SHIPS, FLEET_ATLAS, 2.001, 2, {
  spyProbe:[0,0], interceptor:[0,1], colonyShip:[3,1],
  cargoDrone:[0,0], smallTransport:[1,0], mediumTransport:[2,0], largeTransport:[3,0],
  frigate:[0,1], cruiser:[1,1], battleship:[2,1], destroyer:[3,1],
});
assignAtlas(SHIPS, FACILITY_ATLAS, 1.422, 3, {
  rocketBattery:[3,2], teslaCoil:[2,2], missileDefense:[3,2], sensorJammer:[1,2],
});
const MISSIONS = {
  derelict: {
    id: "derelict", name: "Verlassene Raffinerie", coordinates: "G 02 · Sektor 17 · Orbit 07", kind: "Bergung", minutes: 0.45,
    defense: 0, reward: { metal: 260, crystal: 150, tritium: 55 },
    description: "Ein stillgelegter Außenposten sendet ein schwaches Notsignal. Eine Frachtdrohne kann verwertbare Vorräte bergen.",
  },
  relay: {
    id: "relay", name: "Relais Kappa", coordinates: "G 02 · Sektor 18 · Orbit 03", kind: "Bergung", minutes: 0.7,
    defense: 18, reward: { metal: 410, crystal: 260, tritium: 110 },
    description: "Ein automatisches Bergbau-Relais ist außer Kontrolle. Die Sicherungssysteme sind noch aktiv.",
  },
  pirates: {
    id: "pirates", name: "Piratenversteck Rho", coordinates: "G 02 · Sektor 19 · Orbit 11", kind: "Angriff", minutes: 0.9,
    defense: 65, reward: { metal: 680, crystal: 430, tritium: 210 },
    description: "Schrottsammler haben sich in einem Asteroidenfeld verschanzt. Ein Interzeptor ist empfehlenswert.",
  },
  uncharted: {
    id: "uncharted", name: "Unkartierte Welt", coordinates: "G 02 · Sektor 21 · Orbit unbekannt", kind: "Kolonisierung", minutes: 1.1,
    defense: 0, colonization: true, reward: {},
    description: "Langstreckensensoren sehen nur die Silhouette einer bewohnbaren Welt. Ihre Planetengröße und Zahl der Baufelder bleiben bis zur Landung unbekannt.",
  },
};

let state = null;
let activeView = DEMO_MINE_START ? "buildings" : "overview";
let leaderboard = [];
let allianceLeaderboard = null;
let rankingMode = "players";
let lastAllianceRankingFetch = 0;
let allianceRankingLoading = false;
let saveTimer = null;
let lastAutoSave = Date.now();
let lastFullRender = 0;
let lastLeaderboardFetch = 0;
let isSaving = false;
let authMode = "register";
let lastAnimatedView = "";
let productionReceipt = null;
let offlineCompletions = null;
let liveCompletions = 0;
let gameIsOpen = false;
let galaxyIntel = [];
let galaxySensorOrigins = [];
let fleetStatusFilter = "all";
let galaxyOrigin = { x: 50, y: 50 };
let galaxyRadius = 14;
let galaxySpan = 220;
let galaxyEvents = null;
let lastEventsFetch = 0;
let galaxyZoom = 1;
let raidSelection = {};
let simulationDraft = null;
let simulationSource = null;
let transferSelection = {};
let selectedMailboxEntry = null;
let mailboxFilter = "all";
let mailboxSearch = "";
let mailboxSearchDraft = "";
let mailboxSelection = new Set();
let transferStep = 1;
let transferDraft = { destination:"", metal:0, crystal:0, tritium:0 };
const QUEUE_LIMIT = 5;
function boostedDuration(duration, at = Date.now()) {
  const before = Math.min(duration, Math.max(0, (state.buildBoostFrom || at) - at));
  const window = Math.max(0, (state.buildBoostUntil || 0) - (at + before));
  const accelerated = Math.min(duration - before, window * 20);
  return before + accelerated / 20 + (duration - before - accelerated);
}
let mapGesture = null;
let suppressMapClickUntil = 0;
let galaxyOffset = { x: 0, y: 0 };
let galaxyMapInitialized = false;
let selectedSignalId = null;
let selectedOrbitTargetId = null;
let galaxyError = "";
let actionBusy = false;
let galaxyLoading = false;
let lastGalaxyFetch = 0;
let playerSearchResults = [];
let messageRecipient = "";
let messageSubject = "";
let messageBody = "";
let canGrantTestResources = false;
let feedbackDraft = "";

const PLANET_TYPES = {
  temperate: { name: "Gemäßigte Welt", terrain: "Grünland, Meere und Gebirgsketten (+5 % alle Erträge)", position: "0% 0%", accent: "cyan", bonus: { metal: 1.05, crystal: 1.05, tritium: 1.05, solar: 1.05 } },
  arid: { name: "Aride Welt", terrain: "Staubmeere, Canyons und Erzadern (+15 % Kristall & Solar)", position: "50% 0%", accent: "amber", bonus: { metal: 1.0, crystal: 1.15, tritium: 0.9, solar: 1.15 } },
  ocean: { name: "Ozeanwelt", terrain: "Inselketten und tiefe Wasserbecken (+15 % Tritium, +5 % Kristall)", position: "100% 0%", accent: "blue", bonus: { metal: 0.95, crystal: 1.05, tritium: 1.15, solar: 1.0 } },
  ice: { name: "Eiswelt", terrain: "Gletscherplatten und kryogene Risse (+25 % Tritium, −15 % Solar)", position: "0% 100%", accent: "ice", bonus: { metal: 1.0, crystal: 1.0, tritium: 1.25, solar: 0.85 } },
  volcanic: { name: "Vulkanische Welt", terrain: "Lavaströme und Basaltfelder (+20 % Metall, +25 % Solar)", position: "50% 100%", accent: "red", bonus: { metal: 1.2, crystal: 0.95, tritium: 0.8, solar: 1.25 } },
  gas: { name: "Gasriese", terrain: "Sturmwirbel und Ammoniakbänder (+30 % Tritium)", position: "100% 100%", accent: "violet", bonus: { metal: 0.85, crystal: 0.95, tritium: 1.3, solar: 0.9 } },
};

function requirement(ok, text) { return { ok, text }; }
function escapeHtml(value) { return String(value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[char]); }
function formatNumber(value) { return new Intl.NumberFormat(locale(), { maximumFractionDigits: 0 }).format(Math.max(0, Math.floor(Number(value) || 0))); }
function formatDuration(milliseconds) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ${minutes % 60}m`;
  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h`;
}
function formatClock(timestamp) {
  return new Intl.DateTimeFormat(locale(), { hour: "2-digit", minute: "2-digit" }).format(new Date(timestamp));
}
function formatDateTime(timestamp) {
  return new Intl.DateTimeFormat(locale(), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(timestamp));
}
function getCost(config, targetLevel) {
  const cost = {};
  for (const resource of Object.keys(RESOURCE_LABELS)) {
    cost[resource] = Math.ceil((config.base?.[resource] || 0) * config.factor ** (targetLevel - 1));
  }
  return cost;
}
function hasResources(cost) { return Object.keys(RESOURCE_LABELS).every((key) => (state.resources[key] || 0) + .001 >= (cost[key] || 0)); }
function resourceIconMarkup(key, variant = "") {
  const src = RESOURCE_ICONS[key];
  return src ? `<img class="resource-icon ${variant}" width="17" height="17" src="${src}" alt="${RESOURCE_LABELS[key] || "Ressource"}" title="${RESOURCE_LABELS[key] || "Ressource"}">` : "";
}
function costMarkup(cost) {
  return Object.entries(cost).filter(([, value]) => value > 0).map(([key, value]) => `<span class="cost-token cost-token--${key}">${resourceIconMarkup(key, "resource-icon--cost")}<b>${formatNumber(value)}</b></span>`).join("");
}
function addLog(type, text) {
  state.log.unshift({ at: Date.now(), type, text });
  state.log = state.log.slice(0, 80);
}
function activePlanet() {
  return state.planets.find((planet) => planet.id === state.activePlanetId) || state.planets[0];
}
function planetResources(planet = activePlanet()) { return planet?.resources || state.resources; }
function bindPlanetResources() { state.resources = planetResources(); }
function planetBuildings(planet = activePlanet()) { return planet?.buildings || state.buildings || {}; }
function planetState(planet = activePlanet()) { return { ...state, buildings: planetBuildings(planet) }; }
function calculatedPlanetFields(planet = activePlanet()) {
  return Object.values(planetBuildings(planet)).reduce((sum, level) => sum + Math.max(0, Math.floor(Number(level) || 0)), 0);
}
function fieldUsage(planet = activePlanet()) {
  return calculatedPlanetFields(planet);
}
function availableFields(planet = activePlanet()) {
  return Math.max(0, planet.fields - fieldUsage(planet));
}
function hasFreeFields(config, key = "") {
  const reserved = buildingQueue().length;
  return availableFields() - reserved >= 1;
}
function planetSizeLabel(fields) {
  if (fields < 160) return "Kleiner Planet";
  if (fields < 240) return "Kompakter Planet";
  if (fields < 320) return "Großer Planet";
  return "Riesiger Planet";
}
function createColony() {
  const fields = 96 + Math.floor(Math.random() * 295);
  const typeKey = Object.keys(PLANET_TYPES)[Math.floor(Math.random() * Object.keys(PLANET_TYPES).length)];
  const type = PLANET_TYPES[typeKey];
  const count = state.planets.length + 1;
  const names = ["Aurelia", "Nerys", "Kallisto", "Ithara", "Myris", "Solis"];
  return {
    id: `colony-${Date.now()}`,
    name: `${names[(count - 2) % names.length]} ${count - 1}`,
    type: typeKey,
    classification: type.name,
    fields,
    usedFields: 1,
    coordinates: `G 02 · Sektor ${20 + count} · Orbit ${1 + Math.floor(Math.random() * 13)}`,
    colonizedAt: Date.now(),
    homeworld: false,
    buildings: Object.fromEntries(Object.keys(BUILDINGS).map((key) => [key, key === "commandCenter" ? 1 : 0])),
    buildingQueue: [],
    shipQueue: null,
    defenses: {},
    productionLoad: { metal: 100, crystal: 100, tritium: 100 },
    resources: { metal: 0, crystal: 0, tritium: 0, lastUpdate: Date.now() },
  };
}
function ensureStateShape() {
  for (const key of Object.keys(SHIPS)) if (!SHIPS[key].isDefense) state.ships[key] ??= 0;
  for (const key of Object.keys(RESEARCH)) state.research[key] ??= 0;
  state.ships.spyProbe ??= 0;
  state.spyReports ??= [];
  state.combatReports ??= [];
  state.pvpFlights = Array.isArray(state.pvpFlights) ? state.pvpFlights : [];
  state.eventFlights = Array.isArray(state.eventFlights) ? state.eventFlights : [];
  state.eventReports = Array.isArray(state.eventReports) ? state.eventReports : [];
  state.incomingFlights = Array.isArray(state.incomingFlights) ? state.incomingFlights : [];
  state.messages ??= [];
  state.notifications ??= [];
  state.career ??= { path: null, warXp: 0, tradeXp: 0 };
  state.readReports ??= [];
  state.archivedReports = Array.isArray(state.archivedReports) ? state.archivedReports : [];
  for (const key of Object.keys(state.research || {})) state.research[key] = Math.max(0, Math.min(LEVEL_CAP, Math.floor(Number(state.research[key]) || 0)));
  state.ships.colonyShip ??= 0;
  const legacyBuildings = { ...(state.buildings || {}) };
  const emptyBuildings = () => Object.fromEntries(Object.keys(BUILDINGS).map((key) => [key, key === "commandCenter" ? 1 : 0]));
  if (!Array.isArray(state.planets) || !state.planets.length) {
    state.planets = [{ id: "vesta-prime", name: "Vesta Prime", type: "temperate", classification: "Gemäßigte Welt", fields: 228, usedFields: 3, coordinates: "G 02 · Sektor 17 · Orbit 04", colonizedAt: state.createdAt || Date.now(), homeworld: true }];
  }
  state.queues ??= {};
  const legacyBuildingQueue = Array.isArray(state.queues.building) ? state.queues.building : state.queues.building ? [state.queues.building] : [];
  const legacyShipQueue = state.queues.ship || null;
  state.queues.research ??= null;
  state.queues.researchWaiting ??= [];
  state.planets = state.planets.map((planet, index) => ({
    id: planet.id || `planet-${index}`,
    name: planet.name || `Kolonie ${index}`,
    type: PLANET_TYPES[planet.type] ? planet.type : "temperate",
    classification: planet.classification || PLANET_TYPES[planet.type]?.name || "Gemäßigte Welt",
    fields: Math.max(96, Math.min(390, Number(planet.fields) || 228)),
    usedFields: Math.max(0, Number(planet.usedFields) || 0),
    coordinates: planet.coordinates || "Unbekannte Koordinaten",
    colonizedAt: planet.colonizedAt || Date.now(),
    homeworld: Boolean(planet.homeworld || index === 0),
    position: planet.position,
    buildings: { ...(planet.buildings || (planet.homeworld || index === 0 ? legacyBuildings : emptyBuildings())) },
    buildingQueue: Array.isArray(planet.buildingQueue) ? planet.buildingQueue : (planet.homeworld || index === 0 ? legacyBuildingQueue : []),
    shipQueue: planet.shipQueue || (legacyShipQueue?.planetId === planet.id || (!legacyShipQueue?.planetId && (planet.homeworld || index === 0)) ? legacyShipQueue : null),
    shipWaiting: Array.isArray(planet.shipWaiting) ? planet.shipWaiting : [],
    defenses: planet.defenses || {},
    productionLoad: Object.fromEntries(Object.keys(RESOURCE_LABELS).map(key => [key, productionLoad(planet, key)])),
    resources: { metal: 0, crystal: 0, tritium: 0, lastUpdate: Date.now(), ...(planet.resources || (planet.homeworld || index === 0 ? state.resources : {})) },
  }));
  for (const planet of state.planets) {
    // Existing overlong queues are reduced without losing paid resources.
    const removed = planet.buildingQueue.splice(5);
    for (const item of removed) for (const key of Object.keys(RESOURCE_LABELS)) planet.resources[key] += Number(item.cost?.[key] || 0);
    if (removed.length) addLog("system", `${planet.name}: ${removed.length} überzählige Bauaufträge erstattet (neues Limit: 5).`);
    const defaults = emptyBuildings();
    for (const key of Object.keys(defaults)) planet.buildings[key] = Math.max(0, Math.min(LEVEL_CAP, Math.floor(Number(planet.buildings[key] ?? defaults[key]) || 0)));
    planet.usedFields = calculatedPlanetFields(planet);
  }
  state.activePlanetId = state.planets.some((planet) => planet.id === state.activePlanetId) ? state.activePlanetId : state.planets[0].id;
  bindPlanetResources();
  const homeworld = state.planets.find((planet) => planet.homeworld);
  state.buildings = { ...(homeworld?.buildings || legacyBuildings) };
  state.queues.building = [];
  state.queues.ship = null;
}
function buildingQueue(planet = activePlanet()) { return Array.isArray(planet?.buildingQueue) ? planet.buildingQueue : []; }
function shipQueue(planet = activePlanet()) { return planet?.shipQueue || null; }
function researchOrders() { return [state.queues.research, ...(state.queues.researchWaiting || [])].filter(Boolean); }
function shipOrders(planet = activePlanet()) { return [shipQueue(planet), ...(planet.shipWaiting || [])].filter(Boolean); }
function projectedResearchLevel(key) { return (state.research[key] || 0) + researchOrders().filter(item => item.key === key).length; }
function activateNextOrders(at) {
  if (!state.queues.research && state.queues.researchWaiting.length) {
    const item = state.queues.researchWaiting.shift();
    const planet = state.planets.find(p => p.id === item.planetId) || activePlanet();
    item.startedAt = at;
    item.completesAt = at + researchTime(item.cost, planet, at);
    state.queues.research = item;
  }
  for (const planet of state.planets) if (!planet.shipQueue && planet.shipWaiting?.length) {
    const item = planet.shipWaiting.shift();
    item.startedAt = at;
    item.completesAt = at + shipTime(SHIPS[item.key], planet, at);
    planet.shipQueue = item;
  }
}
function constructionSpeedFactor(planet = activePlanet()) {
  return 1 + Math.min(100, planetBuildings(planet).roboticsFactory || 0) * .08 + Math.min(100, state.research.constructionEngineering || 0) * .12;
}
function buildingQueueSchedule(now = Date.now()) {
  let cursor = now;
  return buildingQueue().map((queue, index) => {
    const start = index === 0 && queue.startedAt ? queue.startedAt : cursor;
    const duration = buildTime(queue.cost || getCost(BUILDINGS[queue.key], queue.targetLevel), queue.targetLevel, activePlanet(), start);
    const end = index === 0 && queue.completesAt ? queue.completesAt : Math.max(cursor, start) + duration;
    cursor = Math.max(now, end);
    return { queue, index, start, end, duration };
  });
}
function projectedBuildingLevel(key) { return (planetBuildings()[key] || 0) + buildingQueue().filter((item) => item.key === key).length; }
function projectedBuildingState() {
  const projected = { ...state, buildings: { ...planetBuildings() } };
  for (const item of buildingQueue()) projected.buildings[item.key] = item.targetLevel;
  return projected;
}
function planetArtMarkup(planet, className = "") {
  const type = PLANET_TYPES[planet.type] || PLANET_TYPES.temperate;
  return `<span class="planet-art ${className}" style="--planet-position:${type.position}" role="img" aria-label="${escapeHtml(type.name)}: ${escapeHtml(type.terrain)}"></span>`;
}

async function openSpyTarget(targetId) {
  activeView = "galaxy";
  await fetchGalaxy({ force: true });
  const system = galaxyIntel.find(entry => entry.slots?.some(slot => slot.targetId === targetId));
  if (!system) {
    render();
    toast("Ziel derzeit außerhalb deiner Sensorreichweite. Erforsche Tiefraumsensorik oder wähle eine näher gelegene Kolonie.", true);
    return;
  }
  selectedSignalId = system.id;
  selectedOrbitTargetId = targetId;
  galaxyOffset = { x: system.position.x - galaxyOrigin.x, y: system.position.y - galaxyOrigin.y };
  raidSelection = {};
  render();
  content.querySelector(".fleet-selector")?.scrollIntoView({ block: "center", behavior: "smooth" });
}
function entityArtMarkup(config) {
  if (config.atlas) return `<span class="entity-art atlas-art" style="--art-image:url('${config.atlas}');--art-ratio:${config.atlasRatio};--art-x:${config.artX};--art-y:${config.artY}" role="img" aria-label="Illustration ${escapeHtml(config.name)}"></span>`;
  return `<img class="entity-art" src="${config.image}" alt="Illustration ${escapeHtml(config.name)}" loading="lazy" decoding="async">`;
}

function metalOutput(level) { return Math.floor(30 * level * 1.1 ** level) + 30; }
function crystalOutput(level) { return Math.floor(20 * level * 1.1 ** level) + 15; }
function tritiumOutput(level) { return Math.floor(10 * level * 1.1 ** level); }
function energySupply(level) { return Math.floor(20 * level * 1.1 ** level); }
function storageCap(resource, level = planetBuildings()[`${resource}Storage`]) {
  const careerBoost = state.career?.path === "trader" ? 1.25 : 1;
  return Math.floor(25000 * 1.65 ** level * (1 + (state.research.storageTech || 0) * .1) * careerBoost);
}
function productionLoad(planet = activePlanet(), resource) {
  const value = Number(planet?.productionLoad?.[resource]);
  return Number.isFinite(value) ? Math.max(0, Math.min(100, Math.floor(value / 10) * 10)) : 100;
}
function energyStats(planet = activePlanet()) {
  const b = planetBuildings(planet);
  const biomeSolar = (PLANET_TYPES[planet?.type] || PLANET_TYPES.temperate).bonus?.solar || 1;
  const supply = Math.floor(energySupply(b.solarPlant) * (1 + state.research.energyTech * .05) * biomeSolar);
  const demand = Math.floor(10 * b.metalMine * 1.1 ** b.metalMine * productionLoad(planet, "metal") / 100)
    + Math.floor(10 * b.crystalMine * 1.1 ** b.crystalMine * productionLoad(planet, "crystal") / 100)
    + Math.floor(20 * b.tritiumSynthesizer * 1.1 ** b.tritiumSynthesizer * productionLoad(planet, "tritium") / 100);
  const efficiency = demand === 0 ? 1 : Math.min(1, supply / demand);
  return { supply, demand, efficiency, net: supply - demand };
}
function production(planet = activePlanet(), at = Date.now()) {
  const b = planetBuildings(planet);
  const efficiency = energyStats(planet).efficiency;
  const biome = (PLANET_TYPES[planet?.type] || PLANET_TYPES.temperate).bonus || { metal: 1, crystal: 1, tritium: 1 };
  const traderBoost = state.career?.path === "trader" ? 1.15 : 1;
  const plasma = (1 + state.research.plasmaTheory * .03) * traderBoost;
  return {
    metal: metalOutput(b.metalMine) * biome.metal * productionLoad(planet, "metal") / 100 * efficiency * plasma * worldSpeedAt(at),
    crystal: crystalOutput(b.crystalMine) * biome.crystal * productionLoad(planet, "crystal") / 100 * efficiency * plasma * worldSpeedAt(at),
    tritium: tritiumOutput(b.tritiumSynthesizer) * biome.tritium * productionLoad(planet, "tritium") / 100 * efficiency * plasma * worldSpeedAt(at),
  };
}
function playerScore() {
  const levels = [...state.planets.flatMap((planet) => Object.values(planetBuildings(planet))), ...Object.values(state.research)];
  return Math.floor(levels.reduce((sum, level) => sum + level ** 2 * 12, 0) + Object.values(state.ships).reduce((sum, count) => sum + count * 4, 0));
}
function buildTime(cost, targetLevel = 1, planet = activePlanet(), at = Date.now()) {
  const level = Math.max(1, Number(targetLevel) || 1);
  const resourceSeconds = (cost.metal + cost.crystal + cost.tritium) / 40;
  const progressionSeconds = 45 * 1.45 ** (level - 1);
  const rawSeconds = Math.min(90 * 24 * 60 * 60, Math.max(resourceSeconds, progressionSeconds));
  const robotics = Math.min(100, planetBuildings(planet).roboticsFactory || 0);
  const logistics = Math.min(100, state.research.constructionEngineering || 0);
  const speed = 1 + robotics * .08 + logistics * .12;
  return Math.max(1000, boostedDuration(Math.max(15000, (rawSeconds / speed) * 1000) / worldSpeedAt(at), at));
}
function researchTime(cost, planet = activePlanet(), at = Date.now()) { return Math.max(1000, boostedDuration(Math.max(5000, ((cost.metal + cost.crystal + cost.tritium) / (80 * (1 + planetBuildings(planet).researchLab) * (1 + (state.research.computerTech || 0) * .08))) * 1000) / worldSpeedAt(at), at)); }
function shipTime(ship, planet = activePlanet(), at = Date.now()) {
  const cost = ship.cost;
  const baseTime = ((cost.metal + cost.crystal + cost.tritium) / (105 * (1 + planetBuildings(planet).shipyard))) * 1000;
  return Math.max(1000, boostedDuration(Math.max(Number(ship.minimumBuildTimeMs) || 5000, baseTime) / worldSpeedAt(at), at));
}

function addProduction(hours, planet = activePlanet(), at = Date.now()) {
  if (hours <= 0) return;
  const rate = production(planet, at), resources = planetResources(planet), produced = {};
  for (const resource of Object.keys(RESOURCE_LABELS)) {
    const current = resources[resource];
    resources[resource] = Math.max(current, Math.min(storageCap(resource, planetBuildings(planet)[`${resource}Storage`]), current + rate[resource] * hours));
    produced[resource] = resources[resource] - current;
    if (productionReceipt) productionReceipt[resource] += produced[resource];
  }
  recordEconomy(state,"produced",produced,at+hours*3600000,hours*3600000);
}
function grantResources(reward) {
  for (const resource of Object.keys(RESOURCE_LABELS)) {
    const current = state.resources[resource];
    state.resources[resource] = Math.max(current, Math.min(storageCap(resource), current + (reward[resource] || 0)));
  }
}
function nextEventAfter(cursor, now) {
  const times = [now];
  const planetaryQueues = state.planets.flatMap((planet) => [buildingQueue(planet)[0], shipQueue(planet)]);
  for (const queue of [...planetaryQueues, state.queues.research]) {
    if (queue?.completesAt > cursor && queue.completesAt <= now) times.push(queue.completesAt);
  }
  for (const mission of state.missions) {
    if (mission.phase === "outgoing" && mission.arrivesAt > cursor && mission.arrivesAt <= now) times.push(mission.arrivesAt);
    if (mission.phase === "returning" && mission.returnAt > cursor && mission.returnAt <= now) times.push(mission.returnAt);
  }
  return Math.min(...times);
}
function activateNextBuilding(at = Date.now(), planet = activePlanet()) {
  const next = buildingQueue(planet)[0];
  if (!next || next.startedAt) return;
  next.startedAt = at;
  next.completesAt = at + buildTime(next.cost || getCost(BUILDINGS[next.key], next.targetLevel), next.targetLevel, planet, at);
}
function resolveQueues(at) {
  for (const planet of state.planets) {
    const activeBuilding = buildingQueue(planet)[0];
    if (activeBuilding?.completesAt <= at) {
      planetBuildings(planet)[activeBuilding.key] = activeBuilding.targetLevel;
      buildingQueue(planet).shift();
      if (gameIsOpen) liveCompletions++;
      if (offlineCompletions) offlineCompletions.count++;
      planet.usedFields = calculatedPlanetFields(planet);
      addLog("system", `${BUILDINGS[activeBuilding.key].name} auf ${planet.name} Stufe ${activeBuilding.targetLevel} abgeschlossen.`);
      activateNextBuilding(at, planet);
    }
    const queue = shipQueue(planet);
    if (queue?.completesAt <= at) {
      if (SHIPS[queue.key].isDefense) {
        planet.defenses ??= {};
        planet.defenses[queue.key] = (planet.defenses[queue.key] || 0) + queue.amount;
      } else state.ships[queue.key] += queue.amount;
      addLog("system", `${queue.amount}× ${SHIPS[queue.key].name} aus der Orbitalwerft auf ${planet.name} übernommen.`);
      planet.shipQueue = null;
      if (gameIsOpen) liveCompletions++;
      if (offlineCompletions) offlineCompletions.count++;
    }
  }
  const research = state.queues.research;
  if (research?.completesAt <= at) {
    state.research[research.key] = research.targetLevel;
    addLog("system", `${RESEARCH[research.key].name} auf Stufe ${research.targetLevel} erforscht.`);
    state.queues.research = null;
    if (gameIsOpen) liveCompletions++;
      if (offlineCompletions) offlineCompletions.count++;
  }
  activateNextOrders(at);
}
function resolveMissions(at) {
  const remaining = [];
  for (const mission of state.missions) {
    if (mission.kind === "transport") {
      const destination = state.planets.find((planet) => planet.id === mission.destinationPlanetId);
      if (mission.phase === "outgoing" && mission.arrivesAt <= at) {
        if (destination && !mission.unloaded) {
          const stock = planetResources(destination);
          mission.returnCargo = {};
          for (const key of Object.keys(RESOURCE_LABELS)) {
            const amount = mission.cargo?.[key] || 0;
            const room = Math.max(0, storageCap(key, planetBuildings(destination)[`${key}Storage`]) - (stock[key] || 0));
            const delivered = Math.min(amount, room);
            stock[key] = (stock[key] || 0) + delivered;
            mission.returnCargo[key] = amount - delivered;
          }
          mission.unloaded = true;
          addLog("mission", `Konvoi hat ${destination.name} beliefert und tritt den Rückflug an.`);
        }
        mission.phase = "returning";
        mission.returnAt = mission.arrivesAt + mission.duration;
        remaining.push(mission);
      } else if (mission.phase === "returning" && mission.returnAt <= at) {
        for (const [ship, count] of Object.entries(mission.fleet || {})) state.ships[ship] = (state.ships[ship] || 0) + count;
        const source = state.planets.find(p=>p.id===mission.sourcePlanetId) || activePlanet();
        for (const key of Object.keys(RESOURCE_LABELS)) planetResources(source)[key] += mission.returnCargo?.[key] || (!mission.unloaded ? mission.cargo?.[key] || 0 : 0);
        addLog("mission", "Transportverband zurückgekehrt. Nicht entladbare Fracht wurde erstattet.");
      } else remaining.push(mission);
      continue;
    }
    const target = MISSIONS[mission.targetId];
    if (mission.phase === "outgoing" && mission.arrivesAt <= at) {
      if (target.colonization) {
        const colony = createColony();
        state.planets.push(colony);
        addLog("mission", `${colony.name} besiedelt: ${planetSizeLabel(colony.fields)} mit ${colony.fields} Baufeldern entdeckt.`);
        continue;
      }
      const fighterPower = mission.fleet.interceptor * 45 + mission.fleet.cargoDrone * 4;
      const avionicsBoost = 1 + state.research.avionics * .08;
      const won = fighterPower * avionicsBoost >= target.defense;
      const rewardFactor = won ? 1 : target.defense === 0 ? 1 : .28;
      const reward = Object.fromEntries(Object.entries(target.reward).map(([resource, amount]) => [resource, Math.floor(amount * rewardFactor)]));
      grantResources(reward);
      mission.won = won;
      mission.reward = reward;
      mission.returningFleet = won ? mission.fleet : { cargoDrone: 0, interceptor: 0, colonyShip: 0 };
      mission.phase = "returning";
      mission.returnAt = at + mission.duration / 2;
      const rewardText = Object.entries(reward).map(([key, value]) => `${formatNumber(value)} ${RESOURCE_LABELS[key]}`).join(", ");
      addLog(won ? "mission" : "combat", won
        ? `${target.name} gesichert. Bergung: ${rewardText}. Flotte kehrt zurück.`
        : `${target.name}: Sicherungssysteme zu stark. Teilbergung ${rewardText}; Einsatzflotte ging verloren.`);
      remaining.push(mission);
    } else if (mission.phase === "returning" && mission.returnAt <= at) {
      for (const [ship, count] of Object.entries(mission.returningFleet)) state.ships[ship] += count;
      addLog("mission", `Einsatzflotte von ${target.name} ist wieder in Vesta Prime eingetroffen.`);
    } else {
      remaining.push(mission);
    }
  }
  state.missions = remaining;
}
function synchronize() {
  if (!state) return false;
  const now = Date.now();
  let cursor = Math.min(...state.planets.map(p => Math.min(Number(planetResources(p).lastUpdate) || now, now)));
  for (const planet of state.planets) activateNextBuilding(cursor, planet);
  activateNextOrders(cursor);
  // Resolve overdue events at their original timestamp, then advance production.
  for (let guard = 0; guard < 200; guard++) {
    const due = [
      ...state.planets.flatMap(p => [buildingQueue(p)[0]?.completesAt, shipQueue(p)?.completesAt]),
      state.queues.research?.completesAt,
      ...state.missions.map(m => m.phase === "returning" ? m.returnAt : m.arrivesAt)
    ].filter(t => Number.isFinite(t) && t <= now);
    const next = due.length ? Math.min(...due) : now;
    for (const planet of state.planets) {
      const stock = planetResources(planet), last = Number(stock.lastUpdate) || cursor;
      if (next > last) {
        if (last < SPEED_START_AT && next > SPEED_START_AT) {
          addProduction((SPEED_START_AT-last)/3_600_000, planet, last);
          addProduction((next-SPEED_START_AT)/3_600_000, planet, SPEED_START_AT);
        } else addProduction((next-last)/3_600_000, planet, last);
        stock.lastUpdate = next;
      }
    }
    resolveQueues(next);
    resolveMissions(next);
    if (!due.length) break;
  }
  bindPlanetResources();
  return true;
}

async function save({ quiet = false } = {}) {
  if (IS_DEMO) return true;
  if (!state || isSaving) return false;
  isSaving = true;
  const status = $("#save-state");
  if (status) status.textContent = "speichert …";
  try {
    synchronize();
    const homeworld = state.planets.find((planet) => planet.homeworld) || state.planets[0];
    state.buildings = { ...(homeworld?.buildings || {}) };
    const response = await fetch("/api/state", {
      method: "PUT", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ state }),
    });
    if (response.status === 401) throw new Error("Sitzung abgelaufen");
    if (response.status === 409) {
      const latest = await fetch("/api/state");
      if (!latest.ok) throw new Error("Synchronisierung fehlgeschlagen");
      const knownNotificationIds = new Set((state.notifications || []).map((notice) => notice.id));
      const readIds = new Set([...(state.messages || []), ...(state.notifications || [])].filter(item => item.read).map(item => item.id));
      state = (await latest.json()).state;
      ensureStateShape();
      for (const item of [...state.messages, ...state.notifications]) if (readIds.has(item.id)) item.read = true;
      const newest = state.notifications.find((notice) => !knownNotificationIds.has(notice.id));
      toast(newest ? `${newest.title}: ${newest.text}` : "Neue Ereignisse eingetroffen. Spielstand synchronisiert.", newest?.priority === "high");
      render();
      return false;
    }
    if (!response.ok) throw new Error("Speichern fehlgeschlagen");
    const saved = await response.json();
    state.revision = saved.revision;
    if (canGrantTestResources && Array.isArray(saved.messages)) {
      const known = new Set((state.messages || []).map(item => item.id));
      const read = new Set((state.messages || []).filter(item => item.read).map(item => item.id));
      const incoming = saved.messages.find(item => !known.has(item.id) && item.direction === "inbound");
      state.messages = saved.messages.map(item => ({ ...item, read: item.read || read.has(item.id) }));
      if (Array.isArray(saved.notifications)) {
        const readNotices = new Set((state.notifications || []).filter(item => item.read).map(item => item.id));
        state.notifications = saved.notifications.map(item => ({ ...item, read: item.read || readNotices.has(item.id) }));
      }
      if (incoming) { toast("Neues Feedback von " + incoming.sender); render({ live: true }); }
    }
    if (status) status.textContent = "gespeichert";
    if (!quiet) toast("Spielstand übertragen.");
    return true;
  } catch (error) {
    if (status) status.textContent = "nicht gespeichert";
    if (!quiet) toast("Server nicht erreichbar. Bitte später erneut speichern.", true);
    return false;
  } finally {
    isSaving = false;
  }
}

async function fetchAllianceRanking(force=false) {
  if (allianceRankingLoading || (!force && Date.now()-lastAllianceRankingFetch<12000)) return;
  allianceRankingLoading = true;
  lastAllianceRankingFetch = Date.now();
  try {
    const response = await fetch("/api/alliance-ranking");
    if (!response.ok) return;
    allianceLeaderboard = await response.json();
    if (activeView === "ranking" && rankingMode === "alliances") render({live:true});
  } catch { /* Retry on the next refresh. */ }
  finally { allianceRankingLoading = false; }
}

async function fetchLeaderboard() {
  if (!state || Date.now() - lastLeaderboardFetch < 12_000) return;
  lastLeaderboardFetch = Date.now();
  try {
    const response = await fetch("/api/leaderboard");
    if (!response.ok) return;
    leaderboard = await response.json();
    if (["overview", "ranking"].includes(activeView)) render({ live: true });
  } catch { /* The game remains usable when the leaderboard endpoint is unavailable. */ }
}

async function fetchGalaxy({ force = false } = {}) {
  if (!state || mapGesture || galaxyLoading || (!force && Date.now() - lastGalaxyFetch < 10_000)) return;
  galaxyLoading = true;
  lastGalaxyFetch = Date.now();
  try {
    const response = await fetch(IS_DEMO ? `/api/demo/galaxy?planet=${encodeURIComponent(state.activePlanetId)}` : "/api/galaxy", { credentials: "same-origin" });
    if (!response.ok) throw new Error("Sensorverbindung nicht verfügbar.");
    const payload = await response.json();
    galaxyIntel = Array.isArray(payload.systems) ? payload.systems : [];
    galaxySensorOrigins = Array.isArray(payload.sensorOrigins) ? payload.sensorOrigins : [];
    galaxyOrigin = payload.origin;
    galaxyRadius = payload.radius;
    galaxySpan = Number(payload.span) || 220;
    if (!galaxyMapInitialized) {
      fitGalaxyEmpire();
      galaxyMapInitialized = true;
    }
    galaxyError = "";
  } catch { galaxyError = "Sensorverbindung unterbrochen. Erneut scannen.";
  } finally {
    galaxyLoading = false;
    if (state && activeView === "galaxy" && !mapGesture) render({ live: true });
  }
}
async function fetchEvents({ force = false } = {}) {
  if (IS_DEMO || !state || (!force && Date.now() - lastEventsFetch < 20_000)) return;
  lastEventsFetch = Date.now();
  try {
    const response = await fetch("/api/events/status", { credentials: "same-origin", cache: "no-store" });
    if (!response.ok) throw new Error("Ereignisfunk nicht verfügbar.");
    const payload = await response.json();
    galaxyEvents = payload;
    let stateUpdated = false;
    if (payload.state && Number(payload.state.revision) > Number(state.revision) && !isSaving && !actionBusy) {
      state = payload.state;
      ensureStateShape();
      stateUpdated = true;
    }
    const editingEventFleet = document.activeElement?.matches?.("[data-event-recyclers], [data-event-ship]");
    if (!editingEventFleet && (activeView === "events" || (stateUpdated && ["overview", "fleets"].includes(activeView)))) render({ live: true });
  } catch {
    if (activeView === "events") toast("Ereignisfunk nicht verfügbar.", true);
  }
}
async function launchGalaxyEvent(kind, eventId) {
  if (IS_DEMO || actionBusy || isSaving) return;
  const endpoint = kind === "harvest" ? "/api/events/harvest" : "/api/events/boss";
  let body;
  if (kind === "harvest") {
    const input = [...content.querySelectorAll("[data-event-recyclers]")].find(node => node.dataset.eventRecyclers === eventId);
    const count = Number(input?.value);
    if (!Number.isSafeInteger(count) || count < 1 || count > (state.ships.recycler || 0)) return toast("Wähle verfügbare Recycler.", true);
    body = { eventId, recyclerCount: count };
  } else {
    const fleet = Object.fromEntries([...content.querySelectorAll("[data-event-ship]")].map(node => [node.dataset.eventShip, Number(node.value)]));
    if (Object.entries(fleet).every(([key, count]) => !count || FLEET[key].power < 45)) return toast("Wähle mindestens ein Kampfschiff.", true);
    body = { eventId, fleet };
  }
  actionBusy = true;
  try {
    if (!await save({ quiet: true })) throw new Error("Spielstand konnte nicht synchronisiert werden.");
    const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(body) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Einsatz konnte nicht gestartet werden.");
    state = result.state;
    ensureStateShape();
    galaxyEvents = result.events;
    toast(`Flotte gestartet · Ankunft in ${formatDuration(result.flight.arrivesAt - Date.now())}.`);
  } catch (error) { toast(error.message, true); }
  finally { actionBusy = false; render(); }
}

async function confirmFlight(targetId,fleet,kind,probes) {
 const response=await fetch("/api/flights/quote",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({targetId,fleet,kind,probes})});
 const quote=await response.json();
 if(!response.ok)throw new Error(quote.error||"Flugkosten konnten nicht ermittelt werden.");
 if(kind === "colonize") return window.confirm(`Kolonie gründen?\nTreibstoff: ${formatNumber(quote.fuel)} Tritium für den einfachen Flug.\nDas Kolonieschiff wird verbraucht.`);
 return window.confirm(`Flotte starten?\nTreibstoff: ${formatNumber(quote.fuel)} Tritium für Hin- und Rückflug.\nHinflug: ${formatDuration(quote.duration)}.\nTreibstoff wird beim Start abgezogen und bei Rückruf nicht erstattet.`);
}
async function raidTarget(targetId) {
  if (actionBusy || isSaving) return;
  actionBusy = true;
  if (!await save({ quiet: true })) { actionBusy = false; return; }
  synchronize();
  const fleet = Object.fromEntries(Object.keys(FLEET).map(key=>[key,Math.min(state.ships[key]||0,Math.max(0,Math.floor(Number(raidSelection[key])||0)))]));
  if (!Object.values(fleet).some(Boolean)) {
    actionBusy = false;
    toast("Wähle zuerst mindestens ein Schiff für den Angriff.", true);
    return;
  }
  try {
    if (!await confirmFlight(targetId,fleet,"raid")) return;
    const response = await fetch("/api/raids", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ targetId, fleet }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Raubzug konnte nicht ausgeführt werden.");
    state = payload.state;
    ensureStateShape();
    raidSelection = {};
    toast(`Angriffsflotte gestartet · Ankunft in ${formatDuration(payload.flight.arrivesAt - Date.now())}.`);
    fetchGalaxy({ force: true });
    fetchLeaderboard();
  } catch (error) {
    toast(error.message || "Der Raubzug konnte nicht ausgeführt werden.", true);
  } finally { actionBusy = false; render(); }
}

async function spyTarget(targetId, probes) {
  if (actionBusy || isSaving) return;
  actionBusy = true;
  try {
    if (!await save({ quiet: true })) return;
    if (!await confirmFlight(targetId,null,"spy",probes)) return;
    const response = await fetch("/api/spy", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ targetId, probes }) });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Aufklärung fehlgeschlagen.");
    state = payload.state;
    ensureStateShape();
    toast(`Sonden gestartet · Bericht nach Ankunft in ${formatDuration(payload.flight.arrivesAt - Date.now())}.`);
  } catch (error) { toast(error.message, true);
  } finally {
    actionBusy = false;
    render();
  }
}

function setGateMode(mode) {
  authMode = mode;
  const login = mode === "login";
  $$('[data-auth-mode]').forEach((button) => button.classList.toggle("active", button.dataset.authMode === mode));
  $("#gate-eyebrow").textContent = login ? "RÜCKKEHR ZUM KOMMANDOKANAL" : "NEUER KOMMANDOKANAL";
  $("#gate-title").textContent = login ? "Willkommen zurück." : "Deine erste Welt wartet.";
  $("#gate-copy").textContent = login ? "Melde dich an und führe deinen gespeicherten Spielstand fort." : "Lege einen Kommandantenaccount an. Dein Fortschritt bleibt auf dem Spielserver gespeichert.";
  $("#gate-start-bonus").hidden = login;
  $("#demo-entry-note").hidden = login || !FROM_DEMO;
  $("#auth-error").hidden = true;
  $("#start-button").innerHTML = login ? "Anmelden <span>→</span>" : "Account erstellen <span>→</span>";
  $("#password-input").autocomplete = login ? "current-password" : "new-password";
}
function themePreferenceKey() { return `orbital-foundry-theme:${String(state?.commander || "").toLowerCase()}`; }
function applyTheme(value) {
  const theme = ["sand", "nebula", "void"].includes(value) ? value : "sand";
  document.documentElement.dataset.theme = theme;
  $("#theme-switch").value = theme;
  return theme;
}
function restoreTheme() {
  let theme = "sand";
  try { theme = localStorage.getItem(themePreferenceKey()) || "sand"; } catch {}
  applyTheme(theme);
}
function queueFeedbackInvite() {
  const show = () => {
    const english = locale().startsWith("en");
    const dialog = document.createElement("dialog");
    dialog.className = "offline-receipt feedback-invite";
    dialog.setAttribute("aria-labelledby","feedback-invite-title");
    dialog.innerHTML = `<span class="eyebrow">ORBITAL FOUNDRY</span>
      <h2 id="feedback-invite-title">${english?"We welcome your feedback!":"Wir freuen uns auf dein Feedback!"}</h2>
      <p>${english?"Have an idea or suggestion? Use the Feedback tab in the side menu to send it directly to the game team.":"Hast du eine Idee oder einen Verbesserungsvorschlag? Über den Feedback-Reiter im Seitenmenü kannst du ihn direkt an das Spielteam schicken."}</p>
      <div class="feedback-invite-actions"><button type="button" class="primary-button" data-open-feedback>${english?"Open feedback":"Feedback öffnen"}</button>
      <form method="dialog"><button class="secondary-button">${english?"Close":"Schließen"}</button></form></div>`;
    dialog.querySelector("[data-open-feedback]").addEventListener("click",()=>{
      dialog.close();
      $("#nav button[data-view='feedback']")?.click();
    });
    dialog.addEventListener("close",()=>dialog.remove(),{once:true});
    document.body.append(dialog);
    dialog.showModal();
  };
  const existing = document.querySelector("dialog[open]");
  if (existing) existing.addEventListener("close",show,{once:true});
  else show();
}
function openGame(payload) {
  state = payload.state;
  canGrantTestResources = Boolean(payload.capabilities?.testGrant);
  ensureStateShape();
  const awaySince = Math.min(...state.planets.map(p => Number(planetResources(p).lastUpdate) || Date.now()));
  productionReceipt = { metal: 0, crystal: 0, tritium: 0 };
  offlineCompletions = {count:0};
  synchronize();
  const receipt = productionReceipt, completedOffline = offlineCompletions.count; productionReceipt = null; offlineCompletions = null;
  gameIsOpen = true;
  $("#commander-name").textContent = state.commander;
  restoreTheme();
  $("#commander-gate").classList.add("hidden");
  $("#app").classList.remove("is-hidden");
  render();
  if (IS_DEMO) window.orbitalTrack?.("demo_open");
  if (DEMO_MINE_START) {
    content.querySelector(".entity-card--metalMine")?.scrollIntoView({ block: "center", behavior: "instant" });
  }
  fetchLeaderboard();
  save({ quiet: true });
  if (!IS_DEMO && Date.now() - awaySince >= 300000) {
    const dialog = document.createElement("dialog");
    dialog.className = "offline-receipt";
    dialog.innerHTML = `<h2>Willkommen zurück, ${escapeHtml(state.commander)}.</h2><p>Deine Kolonien haben während deiner Abwesenheit produziert:</p><div class="receipt-resources">${Object.keys(RESOURCE_LABELS).map(key => `<div>${resourceIconMarkup(key,"resource-icon--inline")}<strong>+${formatNumber(receipt[key])}</strong><span>${RESOURCE_LABELS[key]}</span></div>`).join("")}</div><p>Über alle Planeten, nach Lagergrenzen. Transporte und Beute sind hier nicht enthalten.</p><p>${completedOffline} Bau-, Forschungs- oder Werftaufträge während deiner Abwesenheit abgeschlossen.</p><form method="dialog"><button class="primary-button" autofocus>Zur Kommandobrücke →</button></form>`;
    document.body.append(dialog); dialog.addEventListener("close",()=>dialog.remove(),{once:true}); dialog.showModal();
  }
  if (!IS_DEMO && payload.showFeedbackInvite) queueFeedbackInvite();
}
async function enterGame(name, password) {
  const button = $("#start-button");
  if (button.disabled) return;
  const feedback = $("#auth-error");
  feedback.hidden = true;
  if (authMode === "register") window.orbitalTrack?.("register_submit");
  button.disabled = true;
  button.textContent = authMode === "login" ? "Anmeldung läuft …" : "Account wird erstellt …";
  try {
    const response = await fetch(`/api/auth/${authMode}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ username: name, password, sessionId: window.orbitalVisitSessionId || null }),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload?.state) {
      feedback.textContent = translateText(payload?.error || "Der Spielserver antwortet gerade nicht. Versuch es gleich noch einmal.");
      feedback.hidden = false;
      return;
    }
    openGame(payload);
  } catch {
    feedback.textContent = translateText("Der Spielserver antwortet gerade nicht. Versuch es gleich noch einmal.");
    feedback.hidden = false;
  } finally {
    button.disabled = false;
    button.innerHTML = authMode === "login" ? "Anmelden <span>→</span>" : "Account erstellen <span>→</span>";
  }
}
async function restoreSession() {
  let demoStatus;
  let updateDemoStatus;
  if (IS_DEMO) {
    const english = locale().startsWith("en");
    const fallback = new URL("https://orbital-foundry-preview.onrender.com/");
    const campaign = new URLSearchParams(location.search);
    for (const key of ["utm_source", "utm_medium", "utm_campaign"]) {
      if (campaign.has(key)) fallback.searchParams.set(key, campaign.get(key));
    }
    fallback.searchParams.set("lang", english ? "en" : "de");
    demoStatus = document.createElement("section");
    demoStatus.className = "gate-start-bonus";
    const message = document.createElement("strong");
    message.setAttribute("role", "status");
    message.textContent = english ? "Loading the playable demo…" : "Spielbare Demo wird geladen …";
    const link = document.createElement("a");
    link.className = "gate-demo-link";
    link.href = fallback.href;
    link.textContent = english ? "Play the instant short mission instead →" : "Zur sofort spielbaren Kurzmission →";
    demoStatus.append(message, link);
    $("#commander-gate .gate-card").prepend(demoStatus);
    updateDemoStatus = () => {
      message.textContent = english ? "The game demo could not load." : "Die Spieldemo konnte nicht geladen werden.";
    };
  }
  try {
    const response = await fetch(IS_DEMO ? "/api/demo" : "/api/session", { credentials: "same-origin" });
    if (!response.ok) { updateDemoStatus?.(); return; }
    openGame(await response.json());
    demoStatus?.remove();
  } catch { updateDemoStatus?.(); }
  finally { document.dispatchEvent(new Event("orbital-session-restored")); }
}
async function logout() {
  if (IS_DEMO) { location.href = "/"; return; }
  await save({ quiet: true });
  try { await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" }); } catch { /* Local UI can still close the session. */ }
  state = null;
  gameIsOpen = false;
  messageRecipient = "";
  messageSubject = "";
  messageBody = "";
  $("#app").classList.add("is-hidden");
  $("#commander-gate").classList.remove("hidden");
  $("#password-input").value = "";
  setGateMode("login");
}

// Update countdowns without replacing images, buttons, scroll containers or listeners.
function patchLiveContent(root, html) {
  const template = document.createElement("template");
  template.innerHTML = html;
  const sameKind = (a, b) => a.nodeType === b.nodeType &&
    (a.nodeType !== 1 || (a.localName === b.localName && a.namespaceURI === b.namespaceURI &&
      a.getAttribute("id") === b.getAttribute("id")));
  const sync = (parent, desired, top = false) => {
    const current = [...parent.childNodes].filter(node => !top || node.nodeType !== 1 ||
      !node.matches(".mobile-planet-nav,.demo-banner"));
    desired.forEach((next, index) => {
      const old = current[index];
      if (!old) { parent.appendChild(next); return; }
      if (!sameKind(old, next)) { parent.replaceChild(next, old); return; }
      if (old.nodeType !== 1) {
        if (old.nodeValue !== next.nodeValue) old.nodeValue = next.nodeValue;
        return;
      }
      for (const attribute of [...old.attributes]) {
        if (old.localName === "details" && attribute.name === "open") continue;
        if (!next.hasAttribute(attribute.name)) old.removeAttribute(attribute.name);
      }
      for (const attribute of [...next.attributes]) {
        if (old.getAttribute(attribute.name) !== attribute.value)
          old.setAttribute(attribute.name, attribute.value);
      }
      sync(old, [...next.childNodes]);
    });
    for (const old of current.slice(desired.length)) old.remove();
  };
  sync(root, [...template.content.childNodes], true);
}

function resourceTicker() {
  const rate = production();
  const energy = energyStats();
  const blocks = Object.entries(RESOURCE_LABELS).map(([key, label]) => {
    const cap = storageCap(key);
    return `<div class="resource"><div class="resource-top"><span class="resource-label">${resourceIconMarkup(key, "resource-icon--ticker")}<span>${label}</span></span><span class="positive">+${formatNumber(rate[key])}/h</span></div><strong>${formatNumber(state.resources[key])} <small>/ ${formatNumber(cap)}</small></strong></div>`;
  });
  blocks.push(`<div class="resource"><div class="resource-top"><span>Energie</span><span class="${energy.net >= 0 ? "positive" : "warning"}">${energy.net >= 0 ? "stabil" : "Defizit"}</span></div><strong>${formatNumber(energy.supply)} <small>/ ${formatNumber(energy.demand)}</small></strong></div>`);
  patchLiveContent($("#resource-ticker"), blocks.join(""));
}

function orderSchedule(orders, kind, now=Date.now()) {
  let cursor=now;
  return orders.map((queue,index)=>{
    const planet=state.planets.find(p=>p.id===queue.planetId) || activePlanet();
    const start=queue.startedAt || cursor;
    const duration=kind==="research" ? researchTime(queue.cost || getCost(RESEARCH[queue.key],queue.targetLevel),planet,start) : shipTime(SHIPS[queue.key],planet,start);
    const end=queue.completesAt || start+duration;
    cursor=end;
    return {kind,queue,index,start,end,duration};
  });
}
const QUEUE_SECTIONS = {
  building: { title: "Gebäude", view: "buildings", action: "Zur Infrastruktur", scope: "Aktiver Planet", empty: "Kein Gebäude in Auftrag." },
  research: { title: "Forschung", view: "research", action: "Zum Forschungslabor", scope: "Imperiumsweit", empty: "Keine Forschung in Auftrag." },
  ship: { title: "Schiffe", view: "shipyard", action: "Zur Werft", scope: "Aktiver Planet", empty: "Kein Schiff in Auftrag." },
};
function queuePanel(kind, now = Date.now(), shortcut = false) {
  const section = QUEUE_SECTIONS[kind];
  const orders = kind === "building"
    ? buildingQueueSchedule(now)
    : orderSchedule(kind === "research" ? researchOrders() : shipOrders(), kind, now);
  return `<section class="panel order-panel order-panel--${kind}"><div class="panel-inner">
    <div class="panel-title"><h2>${section.title}</h2><span>${orders.length}/${QUEUE_LIMIT} belegt</span></div>
    <p class="order-scope">${section.scope}</p>
    ${orders.length ? queueRows(kind, orders, now) : `<div class="empty-state">${section.empty}</div>`}
    ${shortcut ? `<button type="button" class="secondary-button order-shortcut" data-view-jump="${section.view}">${section.action} →</button>` : ""}
  </div></section>`;
}
function queueRows(kind, queued, now) {
  return `<div class="queue-stack">${queued.map(({ queue, index, start, end, duration }) => {
    const config = kind === "building" ? BUILDINGS[queue.key] : kind === "research" ? RESEARCH[queue.key] : SHIPS[queue.key];
    const waiting = index > 0;
    const total = Math.max(1, end - start || duration);
    const percent = waiting ? 0 : Math.max(0, Math.min(100, ((now - start) / total) * 100));
    const label = kind === "ship" ? `${queue.amount} ${queue.amount === 1 ? "Einheit" : "Einheiten"}` : `Stufe ${queue.targetLevel}`;
    const effectiveEnd = end || queue.completesAt;
    const timing = waiting ? `Start ${formatDateTime(start)} · Ende ${formatDateTime(end)}` : `Läuft · ${formatDuration(effectiveEnd - now)} verbleibend · Ende ${formatDateTime(effectiveEnd)}`;
    const cancel = kind === "building" ? `<button class="queue-cancel" data-cancel-building="${index}">${waiting ? "Auftrag entfernen" : "Bau abbrechen"} · 100 % zurück</button>` : "";
    return `<div class="queue-row ${waiting ? "waiting" : ""}"><div class="queue-top"><strong>${escapeHtml(config.name)} <span>· ${label}${waiting ? ` · Position ${index + 1}` : ""}</span></strong><span>${timing}</span></div><div class="progress"><i style="width:${percent}%"></i></div>${cancel}</div>`;
  }).join("")}</div>`;
}

function notificationMarkup() {
  const incoming = (state.incomingFlights || []).sort((a,b)=>a.arrivesAt-b.arrivesAt);
  if (!incoming.length) return `<div class="empty-state"><strong>Kein Anflug gemeldet</strong>Angreifende Flotten und Sonden erscheinen hier bis zur Ankunft.</div>`;
  return `<p class="warning">${incoming.length} fremde ${incoming.length === 1 ? "Flotte" : "Flotten"} im Anflug · Rohstoffe können vor Ankunft transportiert werden.</p><div class="log-list notification-list">${incoming.map(flight=>`<article class="log-row combat notification-high ${flight.kind !== "spy" && flight.arrivesAt - Date.now() <= 300000 ? "attack-imminent" : ""}"><time>${formatClock(flight.arrivesAt)}</time><span><b>⚠ ${flight.kind === "spy" ? "Spionagesonden" : "Angriff"} auf ${escapeHtml(flight.targetName)}</b><small>${escapeHtml(flight.attackerName)} · Ankunft in <strong class="hostile-countdown" data-arrival-at="${flight.arrivesAt}">${formatDuration(flight.arrivesAt-Date.now())}</strong></small></span></article>`).join("")}</div>`;
}

function dailyProgressMarkup(){
 const p=progression(state),d=p.daily;
 return `<details class="panel panel-inner daily-progress"><summary>Tagesmissionen & Saison <small>${formatNumber(p.points)} Punkte · 00:00 UTC</small></summary><p>Optionale Ziele · keine verlorenen Serien und kein Vorteil im Kampf.</p>${DAILY_GOALS.map(goal=>{
 const value=goal.id==="scout"?(d.scanned||[]).length:d[goal.id]||0,done=d.claimed.includes(goal.id);
 return `<div class="daily-goal"><div><strong>${goal.label}</strong><small>${Math.min(goal.target,value)} / ${goal.target}</small><progress max="${goal.target}" value="${value}"></progress></div><button class="secondary-button" data-daily-claim="${goal.id}" ${done||value<goal.target||actionBusy?"disabled":""}>${done?"✓ Abgeholt":"+100 Saisonpunkte"}</button></div>`;
 }).join("")}<div class="season-cosmetic"><strong>Saison ${p.season} · ${formatNumber(p.points)} Punkte</strong><p>300 Punkte schalten den Aurora-Planetenrahmen dauerhaft frei. Zum Monatswechsel beginnen die Saisonpunkte neu.</p><button class="secondary-button" data-planet-skin="${p.skin==="aurora"?"classic":"aurora"}" ${!p.unlocked.includes("aurora")||actionBusy?"disabled":""}>${p.skin==="aurora"?"Klassisches Design verwenden":p.unlocked.includes("aurora")?"Aurora-Rahmen aktivieren":"Aurora-Rahmen · ab 300 Punkten"}</button></div></details>`;
}
async function progressionAction(path,body){
 if(actionBusy||isSaving)return;
 actionBusy=true;
 try{
  if(!await save({quiet:true}))throw new Error("Bitte zuerst synchronisieren.");
  const response=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  const payload=await response.json();if(!response.ok)throw new Error(payload.error||"Aktion fehlgeschlagen.");
  state=payload.state;ensureStateShape();toast("Fortschritt gespeichert.");
 }catch(error){toast(error.message,true);}
 finally{actionBusy=false;render();}
}
function overviewView() {
  const energy = energyStats();
  const rate = production();
  const planet = activePlanet();
  const queueTime = Date.now();
  const unreadCount = mailboxEntries().filter(entry => entry.unread).length;
  return `
    <section class="view-heading"><div><span class="eyebrow">KOMMANDOÜBERSICHT</span><h1>Guten Flug, ${escapeHtml(state.commander)}.</h1>${unreadCount ? `<button class="dashboard-unread" data-open-messages>✉ ${unreadCount} ungelesene ${unreadCount === 1 ? "Nachricht" : "Nachrichten"} · Postfach öffnen →</button>` : ""}<p>${escapeHtml(planet.name)} produziert weiter, auch wenn du nicht im Kontrollraum bist. Flotten, Baureihen und Meldungen bleiben hier im Blick.</p></div><span class="sector-label">${escapeHtml(planet.coordinates)} · LIVE</span></section>
    ${state.planets.length === 1 && (state.buildBoostUntil > Date.now() || upgradeSteps().some(step => !step.done)) ? starterFlightpathMarkup() : ""}
    ${dailyProgressMarkup()}
    <div class="community-line"><strong>Start- und Wochenziele</strong><button class="secondary-button" data-view-jump="goals">Missionen öffnen →</button></div>
    <section class="event-teaser"><div><span class="eyebrow">NEU · GALAXIE-EREIGNISSE</span><strong>Kometen bergen. Singularitäten riskieren. Den Xeno-Leviathan gemeinsam besiegen.</strong><small>Orbit 16 · echte Flottenflüge · Beute nach Schaden</small></div><button class="secondary-button" data-view-jump="events">Ereignisse ansehen →</button></section>
    <div class="tip" style="margin-bottom:15px"><b>${worldSpeedAt() === WORLD_SPEED ? "Schnelle Galaxie · ×10" : "Schnelle Galaxie startet bald"}</b><span>${worldSpeedAt() === WORLD_SPEED ? "Neue Bau-, Forschungs- und Werftaufträge sowie die Rohstoffförderung laufen zehnmal schneller. PvP-Angriffe brauchen mindestens drei Minuten Anflugzeit." : `Die zehnfache Geschwindigkeit für neue Aufträge und Rohstoffförderung startet um ${new Date(SPEED_START_AT).toLocaleTimeString(locale(), {hour:"2-digit",minute:"2-digit",timeZone:"Europe/Berlin"})} Uhr. Laufende Aufträge behalten ihre Zeiten.`}</span></div>
    <div class="grid overview-grid command-overview">
      <section class="panel hero-panel compact-planet">${planetArtMarkup(planet, "hero-planet-art")}<span class="eyebrow">${planet.homeworld ? "HEIMATWELT" : "KOLONIE"} · ${escapeHtml(planet.classification)}</span><h2>${escapeHtml(planet.name)} · ${escapeHtml(planetSizeLabel(planet.fields))}</h2><p>${escapeHtml((PLANET_TYPES[planet.type] || PLANET_TYPES.temperate).terrain)} · <strong>${formatNumber(planet.fields)} Baufelder</strong>, davon ${formatNumber(fieldUsage(planet))} belegt.</p><div class="field-meter"><span><b>${formatNumber(fieldUsage(planet))}</b> / ${formatNumber(planet.fields)} Baufelder · ${buildingQueue().length} reserviert</span><i style="width:${(fieldUsage(planet) / planet.fields) * 100}%"></i></div><div class="metric-row"><div class="metric"><span>Imperiumswert</span><strong>${formatNumber(playerScore())}</strong></div><div class="metric"><span>Gebäude</span><strong>${Object.values(planetBuildings()).reduce((sum, level) => sum + level, 0)}</strong></div><div class="metric"><span>Planeten</span><strong>${state.planets.length} / 8</strong></div></div></section>
      <section class="command-orders" aria-label="Warteschlangen"><h2>Warteschlangen</h2><div class="command-order-grid">${Object.keys(QUEUE_SECTIONS).map(kind => queuePanel(kind, queueTime, true)).join("")}</div></section>
      <section class="panel fleet-dashboard-panel"><div class="panel-inner"><div class="panel-title"><h2>Aktive Flotten</h2><span>${state.missions.length + state.pvpFlights.length + state.eventFlights.length} UNTERWEGS</span></div>${missionStatusMarkup()}</div></section>
      <section class="panel command-alerts"><div class="panel-inner"><div class="panel-title"><h2>Alarmzentrale</h2><span>${state.incomingFlights.length} ANFLÜGE</span></div>${notificationMarkup()}</div></section>
      <section class="panel"><div class="panel-inner"><div class="panel-title"><h2>Industrieprotokoll</h2><span>PRO STUNDE</span></div><div class="stat-list"><div class="stat-line"><span>Metallförderung</span><strong>+${formatNumber(rate.metal)}</strong></div><div class="stat-line"><span>Kristallförderung</span><strong>+${formatNumber(rate.crystal)}</strong></div><div class="stat-line"><span>Tritiumproduktion</span><strong>+${formatNumber(rate.tritium)}</strong></div><div class="stat-line"><span>Mineneffizienz</span><strong class="${energy.efficiency === 1 ? "energy-good" : "energy-warning"}">${formatNumber(energy.efficiency * 100)}%</strong></div></div></div></section>
      <section class="panel"><div class="panel-inner"><div class="panel-title"><h2>Nächste Upgrades</h2><span>ROUTE</span></div>${upgradePathMarkup()}</div></section>
    </div>
    <section class="panel" style="margin-top:15px"><div class="panel-inner"><div class="panel-title"><h2>Planetare Registrierung</h2><span>${state.planets.length} WELT${state.planets.length === 1 ? "" : "EN"}</span></div>${planetRegistryMarkup()}</div></section>
    <div class="tip" style="margin-top:15px"><b>Strategiehinweis</b><span>${strategyTip()}</span></div>`;
}
function upgradeSteps() {
  return [
    { label: "Metallmine", target: "Stufe 2", view: "buildings", key: "metalMine", done: planetBuildings().metalMine >= 2 },
    { label: "Roboterfabrik", target: "Stufe 2", view: "buildings", key: "roboticsFactory", done: planetBuildings().roboticsFactory >= 2 },
    { label: "Forschungslabor", target: "Stufe 1", view: "buildings", key: "researchLab", done: planetBuildings().researchLab >= 1 },
    { label: "Energietechnik", target: "Stufe 1", view: "research", key: "energyTech", done: state.research.energyTech >= 1 },
    { label: "Verbrennungsantrieb", target: "Stufe 1", view: "research", key: "combustionDrive", done: state.research.combustionDrive >= 1 },
    { label: "Orbitalwerft", target: "Stufe 2", view: "buildings", key: "shipyard", done: planetBuildings().shipyard >= 2 },
    { label: "Frachtdrohne", target: "1 Einheit", view: "shipyard", key: "cargoDrone", done: state.ships.cargoDrone >= 1 },
  ];
}
function starterFlightpathMarkup() {
  const steps = upgradeSteps();
  const completed = steps.filter(step => step.done).length;
  const next = steps.find(step => !step.done);
  return `<section class="starter-flightpath" aria-label="Startplan"><div><span class="eyebrow">DEIN STARTPLAN · ${completed}/${steps.length} ERLEDIGT</span><strong>${next ? `Als Nächstes: ${next.label} ${next.target}` : "Grundausbau geschafft – bereit für die Galaxie"}</strong><small>${state.buildBoostUntil > Date.now() ? `Bauboost noch ${formatDuration(state.buildBoostUntil - Date.now())} · ` : ""}Bauwarteschlange ${buildingQueue().length}/5</small></div><button class="primary-button" data-view-jump="${next?.view || "galaxy"}" ${next ? `data-focus-entity="${next.key}"` : ""}>${next ? "Nächsten Schritt planen" : "Sternenkarte öffnen"} →</button></section>`;
}
function upgradePathMarkup() {
  const steps = upgradeSteps();
  const next = steps.find(step => !step.done);
  const current = next && (buildingQueue().length || researchOrders().length || shipOrders().length);
  return `${next ? `<div class="next-step"><span class="eyebrow">${current ? "WÄHREND DER BAU LÄUFT" : "JETZT WEITERMACHEN"}</span><strong>${next.label} · ${next.target}</strong><p>${current ? "Du kannst weitere Aufträge in die Warteschlange setzen." : "Dein nächster Schritt ist bereit. Öffne den passenden Bereich, um den Auftrag zu planen."}</p><button class="primary-button" data-view-jump="${next.view}" data-focus-entity="${next.key}">${current ? "Weitere Aufträge planen" : "Jetzt ausbauen"} →</button></div>` : `<div class="next-step"><strong>Grundausbau geschafft!</strong><p>Erkunde die Galaxie und plane deine nächste Kolonie.</p><button class="primary-button" data-view-jump="galaxy">Zur Sternenkarte →</button></div>`}<ol class="upgrade-path">${steps.map((step) => `<li class="${step.done ? "done" : step === next ? "current" : ""}"><span>${step.done ? "✓" : "○"}</span><strong>${step.label}</strong><small>${step.target}</small></li>`).join("")}</ol>`;
}
function planetRegistryMarkup() {
  return `<div class="planet-registry">${state.planets.map((planet) => { const usage = fieldUsage(planet); const active = planet.id === activePlanet().id; return `<article class="planet-mini-card ${active ? "active" : ""}">${planetArtMarkup(planet, "planet-mini-art")}<div><span class="badge">${escapeHtml(planet.classification)}</span><h3>${escapeHtml(planet.name)}</h3><p>${escapeHtml(planet.coordinates)}</p><strong>${formatNumber(usage)} / ${formatNumber(planet.fields)} Baufelder</strong><div class="planet-card-actions"><button type="button" class="secondary-button" data-planet-id="${escapeHtml(planet.id)}">${active ? "Aktive Welt" : "Auswählen"}</button><button type="button" class="secondary-button" data-rename-planet="${escapeHtml(planet.id)}">Umbenennen</button></div></div></article>`; }).join("")}</div>`;
}
function onlineMark(entry) { return entry.online === true ? ' <span class="online-indicator" title="Online">(o)</span>' : ""; }
function rankingMarkup() {
  if (!leaderboard.length) return `<div class="empty-state">Noch keine weiteren Signaturen im Sektor.</div>`;
  return `<div class="ranking">${leaderboard.map((entry, index) => `<div class="ranking-row"><span>${index + 1}</span><strong>${escapeHtml(entry.commander)}${onlineMark(entry)}</strong><em>${formatNumber(entry.score)} Pkt.</em></div>`).join("")}</div>`;
}
function strategyTip() {
  const e = energyStats();
  if (e.net < 0) return "Deine Minen arbeiten wegen des Energieengpasses gedrosselt. Ein Solarkraftwerk bringt die Produktion wieder auf 100 %.";
  if (planetBuildings().roboticsFactory < 2) return "Eine Roboterfabrik auf Stufe 2 öffnet den Weg zu Forschungslabor und Orbitalwerft.";
  if (planetBuildings().researchLab < 1) return "Eröffne ein Forschungslabor und entwickle Energietechnik für effizientere Solarkraftwerke.";
  if (state.research.combustionDrive < 1) return "Erforsche den Verbrennungsantrieb. Damit schaltest du die erste Frachtdrohne frei.";
  if (state.ships.cargoDrone < 1) return "Baue eine Frachtdrohne und schicke sie zur verlassenen Raffinerie im Nachbarorbit.";
  return "Deine Kernsysteme sind einsatzbereit. Bergungseinsätze finanzieren die nächste Ausbaustufe.";
}

function entityCard(kind, key, config, level, cost, requirements, queueKind) {
  const isBuilding = queueKind === "building";
  const queue = isBuilding ? buildingQueue() : queueKind === "ship" ? shipQueue() : state.queues[queueKind];
  const isCurrent = isBuilding ? queue.some((item) => item.key === key) : queue?.key === key;
  const target = isBuilding ? projectedBuildingLevel(key) + 1 : projectedResearchLevel(key) + 1;
  const atCap = target > LEVEL_CAP;
  const locked = requirements.some((item) => !item.ok);
  const affordable = hasResources(cost);
  const noFields = isBuilding && !hasFreeFields(config, key);
  const blockedByQueue = (isBuilding ? buildingQueue().length : researchOrders().length) >= QUEUE_LIMIT;
  const disabled = atCap || locked || !affordable || blockedByQueue || noFields;
  const action = atCap ? "Maximalstufe erreicht" : blockedByQueue ? "Warteschlange voll (5/5)" : locked ? "Voraussetzung fehlt" : noFields ? "Keine Baufelder frei" : affordable ? (isBuilding ? "+1 einreihen" : "In Auftrag geben") : "Rohstoffe fehlen";
  const queueNote = isBuilding && isCurrent ? `<span class="queue-badge">${queue.filter((item) => item.key === key).length} geplant</span>` : "";
  const actions = isBuilding
    ? `<div class="build-actions"><button class="${locked || noFields || atCap ? "secondary-button" : "primary-button"}" data-build="${key}" ${disabled ? "disabled" : ""}>${action}</button><button class="secondary-button" data-build-batch="${key}" data-amount="3" ${disabled ? "disabled" : ""}>+3 planen</button></div>`
    : `<button class="${locked || noFields || atCap ? "secondary-button" : "primary-button"}" data-${kind}="${key}" ${disabled ? "disabled" : ""}>${action}</button>`;
  const levelDisplay = atCap ? `<strong>${LEVEL_CAP}</strong> · MAX` : `<strong>${level}</strong> → <strong>${target}</strong>`;
  const costDisplay = atCap ? `<span>Diese Technologie hat die feste Maximalstufe erreicht.</span>` : `${costMarkup(cost)}<br><span>Arbeitsdauer: ${formatDuration(isBuilding ? buildTime(cost, target) : researchTime(cost))} · zzgl. vorheriger Aufträge</span>`;
  return `<article class="entity-card entity-card--${kind} entity-card--${key} ${locked || noFields ? "locked" : ""}" style="--level-progress:${Math.min(100, level)}%">${entityArtMarkup(config)}<div class="entity-icon">${config.icon}</div><div class="entity-info"><h2>${escapeHtml(config.name)} ${queueNote}</h2><div class="level-meter" aria-label="Stufe ${level} von 100"><i></i></div><p>${escapeHtml(config.description)}</p><div class="meta"><span>${config.detail(level)}</span>${isBuilding ? `<span>1 Baufeld je Stufe</span>` : ""}${isBuilding && ["metalMine", "crystalMine", "tritiumSynthesizer"].includes(key) ? `<span class="negative">Energie: ${formatNumber(energyUseFor(key, Math.min(target, LEVEL_CAP)))}</span>` : ""}</div>${locked ? `<div class="unlock-note">${requirements.filter((item) => !item.ok).map((item) => item.text).join(" · ")}</div>` : noFields ? `<div class="unlock-note">Nicht genügend freie Baufelder auf ${escapeHtml(activePlanet().name)}.</div>` : ""}</div><div class="entity-action"><div class="level">Aktuell ${levelDisplay}</div><p class="cost">${costDisplay}</p>${actions}</div></article>`;
}
function energyUseFor(key, level) {
  if (key === "metalMine" || key === "crystalMine") return Math.floor(10 * level * 1.1 ** level);
  if (key === "tritiumSynthesizer") return Math.floor(20 * level * 1.1 ** level);
  return 0;
}
function buildingsView() {
  const economy = Object.entries(BUILDINGS).filter(([, item]) => item.group === "Ökonomie");
  const infrastructureOrder = ["metalStorage", "crystalStorage", "tritiumStorage", "roboticsFactory", "researchLab", "shipyard", "commandCenter", "solarPlant"];
  const infrastructure = infrastructureOrder.map((key) => [key, BUILDINGS[key]]).filter(([, item]) => item?.group === "Infrastruktur");
  const projected = projectedBuildingState();
  const makeGroup = (title, entries) => `<section class="entity-list"><div class="panel-title"><h2>${title}</h2><span>${title === "Ökonomie" ? "PRODUKTION" : "KOLONIALE SYSTEME"}</span></div>${entries.map(([key, config]) => { const level = planetBuildings()[key]; const cost = getCost(config, projected.buildings[key] + 1); const requirements = config.requires ? config.requires(projected) : []; return entityCard("build", key, config, level, cost, requirements, "building"); }).join("")}</section>`;
  const schedule = buildingQueueSchedule();
  const queueEnd = schedule.at(-1)?.end;
  return `<section class="view-heading"><div><span class="eyebrow">PLANETARE INFRASTRUKTUR</span><h1>Ausbauplan für ${escapeHtml(activePlanet().name)}</h1><p>Mit jeder Stufe steigt die Bauzeit deutlich: von Sekunden über Minuten und Stunden bis zu mehreren Tagen. Roboterfabrik und Konstruktionslogistik beschleunigen die Baureihe.</p></div><span class="sector-label">${formatNumber(fieldUsage())} / ${formatNumber(activePlanet().fields)} FELDER · BAUTEMPO ${constructionSpeedFactor().toFixed(2)}×${queueEnd ? ` · FERTIG ${formatDateTime(queueEnd)}` : ""}</span></section>${queuePanel("building")}<div class="grid two-column">${makeGroup("Ökonomie", economy)}${makeGroup("Infrastruktur", infrastructure)}</div>`;
}
function researchView() {
  return `<section class="view-heading"><div><span class="eyebrow">FORSCHUNGSNETZWERK</span><h1>Technologien, die eine Kolonie tragen.</h1><p>Forschung läuft parallel zum Gebäudebau. Das Labor der aktiven Welt bestimmt Voraussetzungen und Tempo.</p></div><span class="sector-label">LABOR STUFE ${planetBuildings().researchLab}</span></section>${queuePanel("research")}<section class="entity-list">${Object.entries(RESEARCH).map(([key, config]) => { const level = state.research[key]; const cost = getCost(config, projectedResearchLevel(key) + 1); return entityCard("research", key, config, level, cost, config.requires(planetState()), "research"); }).join("")}</section>`;
}
function shipCard(key, ship) {
  const queue = shipQueue();
  const locked = ship.requires(planetState()).some((item) => !item.ok);
  const affordable = hasResources(ship.cost);
  const disabled = locked || !affordable || shipOrders().length >= QUEUE_LIMIT;
  const action = shipOrders().length >= QUEUE_LIMIT ? "Warteschlange voll (5/5)" : locked ? "Voraussetzung fehlt" : affordable ? "+1 einreihen" : "Rohstoffe fehlen";
  const needs = ship.requires(planetState()).filter((item) => !item.ok).map((item) => item.text);
  return `<article class="entity-card entity-card--ship entity-card--${key} ${locked ? "locked" : ""}">${entityArtMarkup(ship)}<div class="entity-icon">${ship.icon}</div><div class="entity-info"><h2>${ship.name} <span class="badge">verfügbar: ${ship.isDefense ? (activePlanet().defenses?.[key] || 0) : state.ships[key]}</span></h2><p>${ship.description}</p><div class="meta"><span>${ship.stats}</span><span>Werftzeit: ${formatDuration(shipTime(ship))}</span></div>${needs.length ? `<div class="unlock-note">${needs.join(" · ")}</div>` : ""}</div><div class="entity-action"><p class="cost">${costMarkup(ship.cost)}</p><button class="${locked ? "secondary-button" : "primary-button"}" data-ship="${key}" ${disabled ? "disabled" : ""}>${action}</button></div></article>`;
}
function defenseView() {
  return `<section class="view-heading"><h1>Planetare Verteidigung · ${escapeHtml(activePlanet().name)}</h1><p>Stationäre Anlagen bleiben auf dieser Welt. Sie verstärken die Abwehr bei Angriffen; Störsender und Raketenabwehr erhöhen das Sonden-Abfangrisiko.</p></section><section class="entity-list">${Object.entries(SHIPS).filter(([,s])=>s.isDefense).map(([key,s])=>shipCard(key,s)).join("")}</section>`;
}
function shipyardView() {
  const deployed = state.missions.reduce((total, mission) => total + Object.values(mission.fleet).reduce((sum, count) => sum + count, 0), 0);
  const ships = SHIPYARD_ORDER.map((key) => [key, SHIPS[key]]).filter(([, ship]) => ship && !ship.isDefense);
  return `<section class="view-heading"><div><span class="eyebrow">ORBITALWERFT</span><h1>Flotten für den Grenzraum.</h1><p>Spezialschiffe, Frachter und Kampfschiffe sind nach Baugruppe geordnet. Jede planetare Werft arbeitet mit eigener Warteschlange.</p></div><span class="sector-label">IM EINSATZ ${deployed}</span></section>${queuePanel("ship")}<section class="entity-list">${ships.map(([key, ship]) => shipCard(key, ship)).join("")}</section><div class="tip" style="margin-top:15px"><b>Kampfsystem</b><span>Die Werte jeder Schiffsklasse gelten für planetare Angriffe. Avionik erhöht die Stärke um 8 % pro Stufe. Deine Flotte stellst du nach Auswahl einer fremden Welt zusammen.</span></div>`;
}
function missionStatusMarkup(onlyEvents = false) {
  const allMissions = onlyEvents ? state.eventFlights : [...state.missions, ...state.pvpFlights, ...state.eventFlights];
  if (!allMissions.length) return `<div class="empty-state"><strong>Keine Flotten unterwegs</strong>Starte eine Expedition, einen Transport oder einen PvP-Einsatz.</div>`;
  const now = Date.now();
  const returning = allMissions.filter(mission => mission.phase === "returning").length;
  const missions = allMissions.filter(mission => fleetStatusFilter === "all" || (mission.phase === "returning" ? "returning" : "outgoing") === fleetStatusFilter)
    .sort((a,b) => (a.phase === "returning" ? a.returnAt || a.arrivesAt + a.duration / (a.kind === "transport" ? 1 : 2) : a.arrivesAt) - (b.phase === "returning" ? b.returnAt || b.arrivesAt + b.duration / (b.kind === "transport" ? 1 : 2) : b.arrivesAt));
  const filters = `<div class="fleet-filter" aria-label="Flottenbewegungen filtern">${[["all","Alle",allMissions.length],["outgoing","Hinflug",allMissions.length-returning],["returning","Rückflug",returning]].map(([key,label,count])=>`<button class="secondary-button ${fleetStatusFilter===key?"active":""}" data-fleet-filter="${key}" aria-pressed="${fleetStatusFilter===key}">${label} <b>${count}</b></button>`).join("")}<span>Nächstes Ereignis zuerst</span></div>`;
  return filters + `<div class="fleet-operations">${missions.map((mission) => {
    const destination = mission.kind === "transport" ? state.planets.find(planet => planet.id === mission.destinationPlanetId) : null;
    const target = (destination ? {...destination,name:`Transport · ${state.planets.find(p=>p.id===mission.sourcePlanetId)?.name || "Startwelt"} → ${destination.name}`} : null) || MISSIONS[mission.targetId] || { name: `${mission.kind === "spy" ? "Spionage" : mission.kind === "raid" || mission.kind === "boss" ? "Angriff" : mission.kind === "recycle" || mission.kind === "harvest" ? "Bergung" : "Einsatz"} · ${mission.eventName || mission.targetName || mission.targetId || ""}`, coordinates: mission.defenderName || "" };
    const returnAt = mission.returnAt || mission.arrivesAt + mission.duration / (mission.kind === "transport" ? 1 : 2);
    const outboundDone = mission.phase === "returning";
    const outboundProgress = outboundDone ? 100 : Math.min(100, Math.max(0, (now - mission.departedAt) / (mission.arrivesAt - mission.departedAt) * 100));
    const returnProgress = outboundDone ? Math.min(100, Math.max(0, (now - mission.arrivesAt) / (returnAt - mission.arrivesAt) * 100)) : 0;
    const fleet = Object.entries(mission.fleet || {}).filter(([,count]) => count > 0).map(([key,count]) => `${count}× ${SHIPS[key]?.name || key}`).join(" · ");
    const sourceName = state.planets.find(planet => planet.id === mission.sourcePlanetId)?.name || activePlanet().name;
    const destinationName = destination?.name || MISSIONS[mission.targetId]?.name || mission.eventName || mission.targetName || mission.targetId;
    const routeProgress = outboundDone ? 100 - returnProgress : outboundProgress;
    const route = `<div class="flight-route ${outboundDone ? "returning" : ""}"><span>${escapeHtml(sourceName)}</span><div class="flight-route-track"><i style="left:${routeProgress}%">${outboundDone ? "◀" : "▶"}</i></div><span>${escapeHtml(destinationName)}</span></div><div class="flight-manifest"><span class="flight-phase">${outboundDone ? "RÜCKKEHR" : mission.kind === "transport" ? "TRANSPORT" : mission.kind === "spy" ? "SPIONAGE" : mission.kind === "raid" ? "ANGRIFF" : "EXPEDITION"}</span>${mission.fuel ? `<span>Treibstoff: ${formatNumber(mission.fuel)} Tritium</span>` : ""}${Object.entries(mission.cargo || mission.loot || {}).filter(([key,count])=>RESOURCE_LABELS[key] && count>0).map(([key,count])=>`<span>${RESOURCE_LABELS[key]}: ${formatNumber(count)}</span>`).join("")}</div>`;
    const canRecall = !outboundDone && !mission.eventId && (mission.attackerId || mission.id);
    const recallBtn = canRecall ? `<button class="secondary-button" data-recall-flight="${escapeHtml(mission.id)}" data-recall-pvp="${Boolean(mission.attackerId)}">⟲ Flotte zurückrufen</button>` : "";
    return `<section class="fleet-operation"><div class="fleet-operation-head"><div><strong>${escapeHtml(target.name)}</strong><span>${escapeHtml(target.coordinates || "")}</span></div><small>${escapeHtml(fleet || "Flottenverband")}</small></div>${route}<div class="queue-row ${outboundDone ? "completed-leg" : ""}"><div class="queue-top"><strong>Hinflug <span>· ${outboundDone ? "angekommen" : "unterwegs"}</span></strong><span>${outboundDone ? `Ankunft ${formatClock(mission.arrivesAt)}` : `${formatDuration(mission.arrivesAt - now)} · ${formatClock(mission.arrivesAt)}`}</span></div><div class="progress"><i style="width:${outboundProgress}%"></i></div>${recallBtn}</div><div class="queue-row return-leg ${outboundDone ? "active-return" : "waiting"}"><div class="queue-top"><strong>Rückflug <span>· ${outboundDone ? "unterwegs" : "geplant"}</span></strong><span>${outboundDone ? `${formatDuration(returnAt - now)} · ${formatClock(returnAt)}` : `Rückkehr ca. ${formatClock(returnAt)}`}</span></div><div class="progress"><i style="width:${returnProgress}%"></i></div></div></section>`;
  }).join("")}</div>`;
}
function currentReport(id) {
  return state.spyReports.find((report) => report.side !== "defender" && report.targetId === id);
}
function galaxyCoordinates(position) { return `${position.x.toFixed(0)} : ${position.y.toFixed(0)}`; }
function reportSection(title, values, catalog) {
  if (!values) return `<div class="intel-locked"><span>◌</span> ${title} · höhere Aufklärung erforderlich</div>`;
  return `<section class="intel-section"><h3>${title}</h3><div class="intel-values">${Object.entries(values).map(([key, value]) => `<div><span>${escapeHtml(catalog[key]?.name || catalog[key] || key)}</span><strong>${formatNumber(value)}</strong></div>`).join("")}</div></section>`;
}
async function colonizeTarget(targetId) {
  if (state.planets.length >= 8) { toast("Du hast das Maximum von 8 Planeten erreicht.", true); return; }
  if (actionBusy || isSaving) { toast("Speicherung läuft – bitte gleich erneut versuchen."); return; }
  actionBusy = true;
  try {
    if (!await save({ quiet: true })) return;
    if (!await confirmFlight(targetId,{colonyShip:1},"colonize")) return;
    const response = await fetch("/api/colonize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ targetId }) });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Besiedlung fehlgeschlagen.");
    state = payload.state;
    ensureStateShape();
    selectedSignalId = null;
    selectedOrbitTargetId = null;
    galaxyOffset = { x: 0, y: 0 };
    toast(`${payload.planet.name} besiedelt · ${payload.planet.fields} Baufelder`);
  } catch (error) { toast(error.message, true); }
  finally { actionBusy = false; await fetchGalaxy({ force: true }); render(); }
}
function tablePanel(title, headings, rows) {
  return `<section class="view-heading"><h1>${title}</h1></section><section class="contact-console"><table><thead><tr>${headings.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></section>`;
}

  let communityData = null, communityFetched = 0, communityLoading = false;
  let communityDraft = {}, selectedProfile = "", chartRange = 24, chartResource = "metal";
  const communityViews = ["alliance","market","profile","goals"];
  const mobileSection = $("#mobile-section");
  if (mobileSection) {
    mobileSection.innerHTML = $$("#nav button[data-view]").map(b=>`<option value="${escapeHtml(b.dataset.view)}">${escapeHtml(b.textContent.trim())}</option>`).join("");
    mobileSection.addEventListener("change",()=>$("#nav button[data-view='" + mobileSection.value + "']")?.click());
  }
  const labelsRole = {owner:"Leitung",officer:"Offizier",member:"Mitglied"};
  const resourceOptions = selected => Object.entries(RESOURCE_LABELS).map(([k,v])=>`<option value="${k}" ${selected===k?"selected":""}>${v}</option>`).join("");
  const planetOptions = selected => state.planets.map(p=>`<option value="${escapeHtml(p.id)}" ${selected===p.id?"selected":""}>${escapeHtml(p.name)}</option>`).join("");
  async function fetchCommunity(force=false) {
    if (IS_DEMO || communityLoading || (!force && Date.now()-communityFetched<15000)) return;
    communityLoading=true;
    try {
      const r=await fetch("/api/community");
      if (!r.ok) return;
      communityData=await r.json(); communityFetched=Date.now();
      if (communityViews.includes(activeView)) render({live:true});
    } catch { /* Retry on the next visit. */ }
    finally { communityLoading=false; }
  }
  async function doCommunity(action, values={}) {
    if (IS_DEMO || actionBusy || isSaving) return;
    actionBusy=true;
    try {
      if (!await save({quiet:true})) throw new Error("Bitte zuerst synchronisieren.");
      const r=await fetch("/api/community",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,...values})});
      const data=await r.json();
      if (!r.ok) throw new Error(data.error||"Aktion fehlgeschlagen.");
      state=data.state; ensureStateShape(); communityData=data.community; communityFetched=Date.now();
      if (action==="alliance-chat") communityDraft.chat="";
      if (action==="alliance-create") communityDraft.name="";
      toast(action==="goal-claim"?"Ziel abgeholt.":"Gespeichert.");
    } catch (e) { toast(e.message,true); }
    finally { actionBusy=false; render(); }
  }
  const communityHeading = (title,desc) => `<section class="view-heading"><div><span class="eyebrow">KOMMANDO-NETZ</span><h1>${title}</h1><p>${desc}</p></div></section>`;
  const unavailable = () => `<div class="empty-state">${IS_DEMO?"Für diesen Bereich bitte anmelden.":"Daten werden geladen …"}</div>`;
  function allianceView() {
    const heading=communityHeading("Allianzen","Gemeinsam organisieren, chatten und in der Allianzrangliste aufsteigen.");
    if (!communityData) return heading+unavailable();
    const own=communityData.alliances.find(a=>a.id===communityData.ownAllianceId);
    const me=own?.members.find(m=>m.name===state.commander);
    return heading + (own ? `<section class="panel panel-inner community-panel"><h2>${escapeHtml(own.name)}</h2>
      <p>${own.members.length}/20 Mitglieder · ${formatNumber(own.score)} Punkte</p>
      ${own.members.map(m=>`<div class="community-line"><strong>${escapeHtml(m.name)}</strong><span>${labelsRole[m.role]||""}</span>${me?.role==="owner"&&m.name!==state.commander?`<button class="secondary-button" data-community-action="alliance-role" data-id="${escapeHtml(m.id)}">${m.role==="officer"?"Herabstufen":"Zum Offizier"}</button>`:""}</div>`).join("")}
      <button class="secondary-button" data-community-action="alliance-leave">Allianz verlassen</button></section>
      <section class="panel panel-inner community-panel"><h2>Allianzchat</h2><div class="community-chat">${communityData.chat.length?communityData.chat.map(m=>`<p><strong>${escapeHtml(m.sender)}</strong> <small>${formatDateTime(m.at)}</small><br>${escapeHtml(m.body)}</p>`).join(""):"Noch keine Nachrichten."}</div>
      <form data-community-form="alliance-chat"><input name="chat" maxlength="400" required value="${escapeHtml(communityDraft.chat||"")}" placeholder="Nachricht an die Allianz"><button class="primary-button">Senden</button></form></section>`
      : `<section class="panel panel-inner community-panel"><h2>Allianz gründen</h2><form data-community-form="alliance-create"><input name="name" minlength="3" maxlength="30" required value="${escapeHtml(communityDraft.name||"")}" placeholder="Allianzname"><button class="primary-button">Gründen</button></form></section>`)
      + `<section class="panel panel-inner community-panel"><h2>Allianzrangliste</h2>${communityData.alliances.length?communityData.alliances.map((a,i)=>`<div class="community-line"><strong>${i+1}. ${escapeHtml(a.name)}</strong><span>${a.members.length} Mitglieder · ${formatNumber(a.score)} Pkt.</span>${!own&&a.members.length<20?`<button class="secondary-button" data-community-action="alliance-join" data-id="${escapeHtml(a.id)}">Beitreten</button>`:""}</div>`).join(""):"Noch keine Allianzen."}</section>`;
  }
  function marketView() {
    const heading=communityHeading("Handelsplatz","Tausche Ressourcen direkt mit anderen Kommandanten. Angebotsware wird bis zum Abschluss reserviert.");
    if (!communityData) return heading+unavailable();
    const d=communityDraft.market||{};
    return heading+`<section class="panel panel-inner community-panel"><h2>Angebot erstellen</h2>
      <form data-community-form="trade-create" class="community-form-grid">
      <label>Planet<select name="planetId">${planetOptions(d.planetId||state.activePlanetId)}</select></label>
      <label>Du gibst<select name="give">${resourceOptions(d.give||"metal")}</select></label>
      <label>Menge<input name="quantity" type="number" min="1" max="1000000000" required value="${escapeHtml(d.quantity||"")}"></label>
      <label>Du erhältst<select name="ask">${resourceOptions(d.ask||"crystal")}</select></label>
      <label>Preis<input name="price" type="number" min="1" max="1000000000" required value="${escapeHtml(d.price||"")}"></label>
      <button class="primary-button">Angebot einstellen</button></form></section>
      <section class="panel panel-inner community-panel"><h2>Offene Angebote</h2>
      <label>Empfangsplanet <select id="market-planet">${planetOptions(communityDraft.receivePlanet||state.activePlanetId)}</select></label>
      ${communityData.offers.length?communityData.offers.map(o=>`<div class="community-line"><strong>${formatNumber(o.quantity)} ${RESOURCE_LABELS[o.give]} ↔ ${formatNumber(o.price)} ${RESOURCE_LABELS[o.ask]}</strong><span>${escapeHtml(o.sellerName)}</span><button class="secondary-button" data-community-action="${o.own?"trade-cancel":"trade-accept"}" data-id="${escapeHtml(o.id)}">${o.own?"Stornieren":"Annehmen"}</button></div>`).join(""):"Keine offenen Angebote."}</section>`;
  }
  function goalsView() {
    const e=engagement(state), status=starterStatus(state);
    return communityHeading("Missionen","Geführte Startziele und freiwillige Wochenziele.")+
      `<section class="panel panel-inner community-panel"><h2>Erste Schritte</h2>${STARTER_GOALS.map(g=>`<div class="community-line"><strong>${status[g.id]?"✓ ":""}${g.label}</strong><button class="secondary-button" data-view-jump="${g.view}">Öffnen</button><button class="primary-button" data-community-action="goal-claim" data-id="starter:${g.id}" ${!status[g.id]||e.starterClaimed.includes(g.id)?"disabled":""}>${e.starterClaimed.includes(g.id)?"Abgeholt":"Belohnung abholen"}</button></div>`).join("")}<small>Je Ziel 1.000 Metall, 500 Kristall und 250 Tritium bis zum Lagerlimit.</small></section>
      <section class="panel panel-inner community-panel"><h2>Wochenziele · ${e.week}</h2><p>Neue Ziele jeden Montag um 00:00 UTC. Alle Ziele schalten das Profilabzeichen Wochenpilot frei.</p>
      ${WEEKLY_GOALS.map(g=>`<div class="community-line"><strong>${g.label}</strong><span>${Math.min(g.target,e.counts[g.id]||0)} / ${g.target}</span><button class="secondary-button" data-community-action="goal-claim" data-id="${g.id}" ${e.claimed.includes(g.id)||(e.counts[g.id]||0)<g.target?"disabled":""}>${e.claimed.includes(g.id)?"Abgeholt":"Ziel abschließen"}</button></div>`).join("")}</section>`;
  }
  function imperiumView() {
    return communityHeading("Imperiumsübersicht","Alle Kolonien, Produktionsraten und Warteschlangen auf einen Blick.")+
      tablePanel("Planeten",["Welt","Metall / h","Kristall / h","Tritium / h","Gebäudestufen","Bau / Werft"],state.planets.map(p=>{
        const rate=production(p), b=planetBuildings(p);
        return `<tr><td><button class="secondary-button" data-planet-id="${escapeHtml(p.id)}">${escapeHtml(p.name)}</button></td>${["metal","crystal","tritium"].map(k=>`<td>${formatNumber(rate[k])}</td>`).join("")}<td>${formatNumber(Object.values(b).reduce((s,n)=>s+Number(n||0),0))}</td><td>${p.buildingQueue?.length||0} / ${Number(Boolean(p.shipQueue))+(p.shipWaiting?.length||0)}</td></tr>`;
      }))+`<p class="view-note">Gesamtflotte im Einsatzbestand · ${formatNumber(Object.values(state.ships).reduce((s,n)=>s+Number(n||0),0))} Schiffe. Forschung · ${(state.queues.research?1:0)+(state.queues.researchWaiting?.length||0)} Aufträge.</p>`;
  }
  function profileView() {
    const heading=communityHeading("Kommandantenprofile","Punktentwicklung, Rang und freigeschaltete Erfolge.");
    if (!communityData) return heading+unavailable();
    const p=communityData.profiles.find(p=>p.name===selectedProfile)||communityData.profiles.find(p=>p.name===state.commander);
    if (!p) return heading+unavailable();
    const rank=communityData.profiles.indexOf(p)+1, max=Math.max(1,...p.history.map(h=>h.score));
    return heading+`<section class="panel panel-inner community-panel"><label>Kommandant <select id="profile-select">${communityData.profiles.map(x=>`<option ${x.name===p.name?"selected":""} value="${escapeHtml(x.name)}">${escapeHtml(x.name)}</option>`).join("")}</select></label>
      <h2>${escapeHtml(p.name)}</h2><p>Rang ${rank} · ${formatNumber(p.score)} Punkte · ${p.planets} Welten · ${escapeHtml(p.alliance||"Ohne Allianz")}</p>
      <h3>Erfolge</h3><div class="community-badges">${p.badges.length?p.badges.map(b=>`<span>${escapeHtml(b)}</span>`).join(""):"Noch keine Erfolge."}</div>
      <h3>Punkteverlauf</h3><div class="community-bars">${p.history.map(h=>`<div title="${escapeHtml(h.day)} · ${formatNumber(h.score)} Punkte" style="height:${Math.max(3,100*h.score/max)}%"></div>`).join("")}</div><small>Bis zu 30 tägliche Messpunkte.</small><h3>Rangverlauf</h3>${p.history.filter(h=>h.rank).slice(-7).map(h=>`<div class="community-line"><span>${escapeHtml(h.day)}</span><strong>Rang ${formatNumber(h.rank)}</strong></div>`).join("") || "<p>Noch keine Rangmessung vorhanden.</p>"}</section>`;
  }
  function economyHistoryMarkup() {
    const now=Date.now(), hour=3600000, end=Math.floor(now/hour)*hour;
    const history=new Map((state.economyHistory||[]).map(b=>[b.at,b]));
    const points=Array.from({length:chartRange},(_,i)=>history.get(end-(chartRange-1-i)*hour)||{});
    const produced=points.map(b=>Number(b.produced?.[chartResource])||0), spent=points.map(b=>Number(b.spent?.[chartResource])||0);
    const max=Math.max(1,...produced,...spent);
    const line=values=>values.map((v,i)=>`${i*100/(values.length-1)},${95-90*v/max}`).join(" ");
    return `<section class="panel panel-inner community-panel"><h2>Wirtschaftsverlauf</h2><div class="community-line">
      <label>Zeitraum <select id="chart-range"><option value="24" ${chartRange===24?"selected":""}>24 Stunden</option><option value="168" ${chartRange===168?"selected":""}>7 Tage</option></select></label>
      <label>Rohstoff <select id="chart-resource">${resourceOptions(chartResource)}</select></label></div>
      <svg class="economy-chart" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Produktion und Auftragskosten pro Stunde"><polyline points="${line(produced)}" stroke="#63d5b1"/><polyline points="${line(spent)}" stroke="#e8aa68"/></svg>
      <p>🟢 Produktion ${formatNumber(produced.reduce((a,b)=>a+b,0))} · 🟠 Auftragskosten ${formatNumber(spent.reduce((a,b)=>a+b,0))}</p><small>Stündliche Werte ab Aktivierung der Aufzeichnung. Transporte und Handelsumsätze sind ausgenommen.</small></section>`;
  }
  function economyWithHistoryView() { return economyView()+economyHistoryMarkup(); }
  function handleCommunityClick(event) {
    const b=event.target.closest("[data-community-action]");
    if (!b) return false;
    const values={id:b.dataset.id};
    if (b.dataset.communityAction==="trade-accept") values.planetId=$("#market-planet")?.value;
    doCommunity(b.dataset.communityAction,values);
    return true;
  }
  function handleCommunitySubmit(event) {
    const form=event.target.closest("[data-community-form]");
    if (!form) return false;
    event.preventDefault();
    const action=form.dataset.communityForm, data=Object.fromEntries(new FormData(form));
    if (action==="alliance-chat") data.body=data.chat;
    doCommunity(action,data);
    return true;
  }
  function handleCommunityInput(event) {
    const form=event.target.closest("[data-community-form]");
    if (form) {
      const data=Object.fromEntries(new FormData(form));
      if (form.dataset.communityForm==="trade-create") communityDraft.market=data;
      else Object.assign(communityDraft,data);
    }
    if (event.target.id==="market-planet") communityDraft.receivePlanet=event.target.value;
  }
  function handleCommunityChange(event) {
    handleCommunityInput(event);
    if (event.target.id==="profile-select") { selectedProfile=event.target.value; render(); }
    if (event.target.id==="chart-range") { chartRange=Number(event.target.value); render(); }
    if (event.target.id==="chart-resource") { chartResource=event.target.value; render(); }
  }

function feedbackView() {
  return `<section class="view-heading"><h1>Feedback</h1><p>Was können wir an Orbital Foundry verbessern?</p></section>
    ${IS_DEMO ? '<p class="view-note">Zum Einreichen bitte anmelden.</p>' : `<form id="feedback-form" class="feedback-form">
      <label for="feedback-body">Dein Verbesserungsvorschlag</label>
      <textarea id="feedback-body" name="body" minlength="10" maxlength="1200" required placeholder="Beschreibe deine Idee …">${escapeHtml(feedbackDraft)}</textarea>
      <small>Dein Vorschlag wird an Lord Fredos internes Postfach weitergeleitet.</small>
      <button type="submit" class="primary-button">Feedback senden</button>
    </form>`}`;
}
async function submitFeedback(form) {
  const body = String(new FormData(form).get("body") || "").trim();
  if (body.length < 10 || body.length > 1200) { toast("Bitte 10 bis 1200 Zeichen eingeben.", true); return; }
  const button = form.querySelector("button");
  button.disabled = true;
  try {
    const response = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body }) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Feedback konnte nicht gesendet werden.");
    feedbackDraft = "";
    form.reset();
    toast("Danke! Dein Feedback wurde eingereicht.");
  } catch (error) { toast(error.message || "Feedback konnte nicht gesendet werden.", true); }
  finally { button.disabled = false; }
}
function rankingView() {
  const tabs = `<div class="ranking-tabs" aria-label="Ranglisten">
    <button class="secondary-button ${rankingMode==="players"?"active":""}" data-ranking-mode="players" aria-pressed="${rankingMode==="players"}">Spieler</button>
    <button class="secondary-button ${rankingMode==="alliances"?"active":""}" data-ranking-mode="alliances" aria-pressed="${rankingMode==="alliances"}">Allianzen</button>
  </div>`;
  if (rankingMode === "alliances") {
    const rows = allianceLeaderboard || [];
    return tabs + tablePanel("Allianzrangliste",["Rang","Allianz","Mitglieder","Gesamtpunkte"],rows.map((p,i)=>
      `<tr><td>${i+1}</td><td>${escapeHtml(p.name)}</td><td>${formatNumber(p.members)}</td><td><strong>${formatNumber(p.score)}</strong></td></tr>`)) +
      `<p class="view-note">${allianceLeaderboard===null?"Allianzen werden geladen …":rows.length?"Die Punkte sind die Summe aller Mitgliedspunkte.":"Noch keine Allianzen vorhanden."}</p>`;
  }
  return tabs + tablePanel("Spielerrangliste", ["Rang","Kommandant","Gesamt","Flotte","Gebäude","Forschung","Planeten"], leaderboard.map((p,i)=>
    `<tr class="${p.commander===state.commander?"selected":""}"><td>${i+1}</td><td>${escapeHtml(p.commander)}${onlineMark(p)}</td>
    <td><strong>${formatNumber(p.score)}</strong></td><td>${formatNumber(p.breakdown?.fleet)}</td><td>${formatNumber(p.breakdown?.buildings)}</td>
    <td>${formatNumber(p.breakdown?.research)}</td><td>${p.planets}</td></tr>`)) +
    `<p class="view-note">Gebäude und Forschung ergeben je 12 × Stufe² Punkte, jedes Schiff zählt 4 Punkte. Gesamt ist die Summe der drei Kategorien.</p>`;
}
function storageForecast(amount, capacity, hourlyRate) {
  if (amount >= capacity) return { label: "Voll · Produktion pausiert", warning: true };
  if (!(hourlyRate > 0)) return { label: "Keine Produktion", warning: false };
  const ms = (capacity - amount) / hourlyRate * 3_600_000;
  return { label: `Voll in ${formatDuration(ms)}`, warning: ms <= 24 * 3_600_000 };
}
function economyView() {
  const rates = production();
  const energy = energyStats();
  const controls = `<section class="panel panel-inner production-control"><h2>Produktionssteuerung · ${escapeHtml(activePlanet().name)}</h2><p>Regle jede Mine in 10-%-Schritten. Weniger Auslastung spart Energie; bei Energiemangel werden die verbleibenden Anlagen proportional gedrosselt.</p><div class="production-control-stats"><span>Energie erzeugt <strong>${formatNumber(energy.supply)}</strong></span><span>Verbrauch <strong>${formatNumber(energy.demand)}</strong></span><span class="${energy.net < 0 ? "warning" : "positive"}">Bilanz <strong>${formatNumber(energy.net)}</strong></span><span>Effizienz <strong>${Math.round(energy.efficiency * 100)} %</strong></span></div></section>`;
  const detail = tablePanel(`Wirtschaft · ${escapeHtml(activePlanet().name)}`, ["Rohstoff", "Auslastung", "Vorrat / Kapazität", "Produktion / Stunde", "Produktion / Tag", "Lagerprognose"], Object.keys(RESOURCE_LABELS).map(key => {
    const cap = storageCap(key), amount = state.resources[key] || 0;
    const forecast = storageForecast(amount, cap, rates[key]);
    const load = productionLoad(activePlanet(), key);
    return `<tr><td>${resourceIconMarkup(key)} ${RESOURCE_LABELS[key]}</td><td><select data-production-load="${key}" aria-label="${RESOURCE_LABELS[key]}-Auslastung" ${IS_DEMO ? "disabled" : ""}>${Array.from({length:11},(_,i)=>`<option value="${i*10}" ${load===i*10?"selected":""}>${i*10} %</option>`).join("")}</select></td><td>${formatNumber(amount)} / ${formatNumber(cap)}</td><td>+${formatNumber(rates[key])}</td><td>+${formatNumber(rates[key] * 24)}</td><td class="${forecast.warning ? "warning" : ""}">${forecast.label}</td></tr>`;
  }));
  const totals = { metal: 0, crystal: 0, tritium: 0 };
  const worlds = state.planets.map(planet => {
    const energy = energyStats(planet), output = production(planet), reserves = planetResources(planet);
    for (const key of Object.keys(RESOURCE_LABELS)) totals[key] += output[key];
    const full = Object.keys(RESOURCE_LABELS).filter(key => reserves[key] >= storageCap(key, planetBuildings(planet)[`${key}Storage`]));
    return `<tr class="${planet.id === state.activePlanetId ? "selected" : ""}"><td>${escapeHtml(planet.name)}${planet.id === state.activePlanetId ? " · aktiv" : ""}</td><td class="${energy.efficiency < 1 ? "warning" : "positive"}">${Math.round(energy.efficiency * 100)} %</td><td>${formatNumber(energy.supply)} / ${formatNumber(energy.demand)}</td>${Object.keys(RESOURCE_LABELS).map(key => `<td>${formatNumber(output[key])} / ${formatNumber(output[key] * 24)}</td>`).join("")}<td class="${full.length ? "warning" : ""}">${full.length ? `Volle Lager: ${full.map(key => RESOURCE_LABELS[key]).join(", ")}` : "Lager frei"}</td></tr>`;
  });
  worlds.push(`<tr><th>Gesamtes Imperium</th><td>—</td><td>—</td>${Object.keys(RESOURCE_LABELS).map(key => `<th>${formatNumber(totals[key])} / ${formatNumber(totals[key] * 24)}</th>`).join("")}<td>Stunde / Tag</td></tr>`);
  return controls + detail + `<p class="view-note">Prognose bei unveränderter Energieversorgung, ohne neue Aufträge oder Konvois. Volle Lager stoppen die weitere Einlagerung; vorhandene Vorräte bleiben erhalten.</p>` + tablePanel("Planetenvergleich", ["Welt", "Effizienz", "Energie + / −", "Metall h / Tag", "Kristall h / Tag", "Tritium h / Tag", "Lagerstatus"], worlds) + `<p class="view-note">Angezeigt wird die mögliche Produktion; bei vollen Lagern wird nichts mehr eingelagert. Konvois transportieren Vorräte zwischen eigenen Welten.</p>`;
}
function careerView() {
  const currentPath = state.career?.path || null;
  const tradeXp = (state.career?.tradeXp || 0) + state.planets.flatMap(p => Object.values(planetBuildings(p))).reduce((s, lvl) => s + lvl * 25, 0);
  const warXp = (state.career?.warXp || 0) + (state.combatReports || []).filter(r => r.side === "attacker" && r.won).length * 100;
  const tradeRank = Math.min(10, Math.floor(Math.sqrt(tradeXp / 50)));
  const warRank = Math.min(10, Math.floor(Math.sqrt(warXp / 50)));
  return `<section class="view-heading"><div><span class="eyebrow">IMPERIALE LAUFBAHN</span><h1>Karriere & Spezialisierung</h1><p>Wähle die Ausrichtung deines Imperiums. Deine Laufbahn bestimmt, ob deine Kolonien durch Hochleistungs-Logistik oder durch Flottenüberlegenheit und Trümmerfeld-Bergung dominieren.</p></div><span class="sector-label">${currentPath === "trader" ? "HÄNDLERGILDE" : currentPath === "warrior" ? "KRIEGERKASTE" : "UNENTSCHIEDEN"}</span></section>
  <div class="career-status" role="status"><strong>${currentPath ? "Aktive Klasse: " + (currentPath === "trader" ? "Händler" : "Krieger") : "Noch keine Klasse gewählt"}</strong><span>Die Boni gelten ab der gespeicherten Auswahl. Ränge zeigen deinen Fortschritt und gewähren keine zusätzlichen Boni. Bei serverseitigen Flügen wird die Klasse beim Start festgelegt.</span></div>
  <div class="grid two-column career-grid">
    <section class="panel career-card career-card--trader ${currentPath === "trader" ? "is-selected" : ""}"><div class="career-art"><img src="/assets/cargo-drone.svg" alt="Futuristischer Handelsfrachter" /><span>HANDEL · INDUSTRIE · LOGISTIK</span></div><div class="panel-inner"><div class="panel-title"><h2>◈ Pfad der Händlergilde</h2><span>RANG ${tradeRank} · ${formatNumber(tradeXp)} EP</span></div>
      <p>Fokus auf friedliche Expansion, planetare Spezialisierung und Konvoi-Logistik zwischen deinen Welten.</p>
      <div class="stat-list" style="margin:14px 0">
        <div class="stat-line"><span>Minen- & Synthese-Ertrag</span><strong class="positive">+15 % auf allen Welten</strong></div>
        <div class="stat-line"><span>Transporter-Frachtraum</span><strong class="positive">+25 % Ladekapazität</strong></div>
        <div class="stat-line"><span>Lagerkapazität</span><strong class="positive">+25 % Speichervolumen</strong></div>
        <div class="stat-line"><span>Konvoi-Antrieb</span><strong class="positive">+20 % schnellere Transporter</strong></div>
      </div>
      <button class="${currentPath === "trader" ? "secondary-button" : "primary-button"}" data-select-career="trader" ${currentPath === "trader" ? "disabled" : ""}>${currentPath === "trader" ? "✓ Aktive Spezialisierung" : "Händlergilde wählen"}</button>
    </div></section>
    <section class="panel career-card career-card--warrior ${currentPath === "warrior" ? "is-selected" : ""}"><div class="career-art"><img src="/assets/interceptor.svg" alt="Futuristisches Kampfschiff" /><span>FLOTTE · TAKTIK · BERGUNG</span></div><div class="panel-inner"><div class="panel-title"><h2>⚔ Pfad der Kriegerkaste</h2><span>RANG ${warRank} · ${formatNumber(warXp)} EP</span></div>
      <p>Fokus auf taktische Raubzüge, Orbitalschlachten und die Jagd auf Feindflotten und die Sicherung ihrer Trümmerfelder.</p>
      <div class="stat-list" style="margin:14px 0">
        <div class="stat-line"><span>Waffen- & Zielsysteme</span><strong class="positive">+2 effektive Avionik-Stufen</strong></div>
        <div class="stat-line"><span>Beutefrachtraum bei Raids</span><strong class="positive">+20 % Plünderungskapazität</strong></div>
        <div class="stat-line"><span>Reine Kampfflotten</span><strong class="positive">+20 % Tempo · mindestens 3 Min.</strong></div><div class="stat-line"><span>Angriffstreibstoff</span><strong class="positive">−25 % Tritiumverbrauch</strong></div><div class="stat-line"><span>Recycler</span><strong class="positive">+25 % Bergungskapazität</strong></div>
      </div>
      <button class="${currentPath === "warrior" ? "secondary-button" : "primary-button"}" data-select-career="warrior" ${currentPath === "warrior" ? "disabled" : ""}>${currentPath === "warrior" ? "✓ Aktive Spezialisierung" : "Kriegerkaste wählen"}</button>
    </div></section>
  </div>
  <section class="panel" style="margin-top:15px"><div class="panel-inner"><div class="panel-title"><h2>Planetare Biom-Modifikatoren</h2><span>AKTIVE WELT: ${escapeHtml(activePlanet().classification)}</span></div>
    <p>Jede Weltklasse besitzt eigene geologische Vor- und Nachteile bei der Rohstoffförderung:</p>
    <div class="stat-list">
      <div class="stat-line"><span>Vulkanische Welt</span><strong>+20 % Metall · +25 % Solar · −20 % Tritium</strong></div>
      <div class="stat-line"><span>Eiswelt</span><strong>+25 % Tritium · −15 % Solar</strong></div>
      <div class="stat-line"><span>Aride Welt / Wüstenwelt</span><strong>+15 % Kristall · +15 % Solar · −10 % Tritium</strong></div>
      <div class="stat-line"><span>Ozeanwelt</span><strong>+15 % Tritium · +5 % Kristall · −5 % Metall</strong></div>
      <div class="stat-line"><span>Gemäßigte Welt</span><strong>+5 % auf Metall, Kristall, Tritium und Solar</strong></div>
    </div>
  </div></section>`;
}
function statisticsView() {
  const categories = [["Gebäude", state.planets.flatMap((planet) => Object.values(planetBuildings(planet))).reduce((s,n)=>s+n*n*12,0)], ["Forschung", Object.values(state.research).reduce((s,n)=>s+n*n*12,0)], ["Flotte", Object.values(state.ships).reduce((s,n)=>s+n*4,0)], ["Gesamt", playerScore()]];
  return tablePanel("Spielerstatistik", ["Bereich", "Punkte"], categories.map(([name,value]) => `<tr><td>${name}</td><td>${formatNumber(value)}</td></tr>`));
}
function transferPlan() {
  const destination = state.planets.find(p => p.id === transferDraft.destination);
  const fleet = Object.fromEntries(Object.entries(transferSelection).filter(([key,count]) => ["cargoDrone","smallTransport","mediumTransport","largeTransport"].includes(key) && Number.isSafeInteger(count) && count > 0));
  const capacity = fleetCapacity(fleet,state.career?.path);
  const cargo = Object.fromEntries(Object.keys(RESOURCE_LABELS).map(key=>[key,Math.max(0,Math.floor(Number(transferDraft[key]) || 0))]));
  const total = Object.values(cargo).reduce((sum,n)=>sum+n,0);
  const sourcePos = activePlanet().position, targetPos = destination?.position;
  const distance = sourcePos && targetPos ? Math.hypot(sourcePos.x-targetPos.x,sourcePos.y-targetPos.y) : 5;
  const duration = transferDuration(distance);
  return {destination,fleet,capacity,cargo,total,duration,fuel:flightFuel(fleet,distance,state.career?.path,"transport")};
}
function transferDuration(distance) {
  const speed = worldSpeedAt();
  const traderSpeed = state.career?.path === "trader" ? 1.2 : 1;
  return Math.max(speed === 1 ? 45_000 : 30_000, Math.round((50_000 + distance * 18_000) / ((1 + (state.research.combustionDrive || 0) * .12) * speed * traderSpeed)));
}
function transferProblem(step = 3) {
  const plan = transferPlan();
  if (!plan.capacity || Object.entries(plan.fleet).some(([key,count])=>count>(state.ships[key] || 0))) return "Wähle mindestens einen verfügbaren Transporter.";
  if (step >= 2 && (!plan.destination || plan.destination.id === activePlanet().id)) return "Wähle eine andere eigene Zielwelt.";
  if (step >= 3 && (!Number.isSafeInteger(plan.total) || !plan.total || plan.total>plan.capacity)) return "Fracht muss größer als null sein und in die Transporter passen.";
  if (step >= 3 && Object.keys(plan.cargo).some(key=>plan.cargo[key]>(state.resources[key] || 0))) return "Nicht genügend Rohstoffe auf der Startwelt.";
  if (step >= 3 && plan.cargo.tritium + plan.fuel > state.resources.tritium) return "Tritium muss für Fracht und Treibstoff reichen.";
  return "";
}
function eventStarterGuideMarkup() {
  const hasRecycler = (state.ships.recycler || 0) > 0;
  const hasCombatFleet = Object.entries(FLEET).some(([key, ship]) => ship.power >= 45 && (state.ships[key] || 0) > 0);
  if (hasRecycler && hasCombatFleet) return "";
  const next = !hasRecycler ? "Recycler" : "Kampfschiff";
  const detail = !hasRecycler
    ? "Für Kometen und Singularitäten brauchst du mindestens einen Recycler. Die Werft zeigt dir die nötigen Voraussetzungen und Rohstoffe."
    : "Für den Weltboss brauchst du mindestens ein Kampfschiff. Wähle in der Werft einen passenden Schiffstyp und stelle danach deine Angriffsflotte zusammen.";
  return `<section class="event-starter-guide"><div><span class="eyebrow">DEIN NÄCHSTER SCHRITT</span><strong>${next} bereitstellen</strong><p>${detail}</p></div><button class="secondary-button" data-view-jump="shipyard" data-focus-entity="${hasRecycler ? "interceptor" : "recycler"}">Zur Werft →</button></section>`;
}
function eventsView() {
  if (IS_DEMO) return '<section class="view-heading"><h1>Galaxie-Ereignisse</h1></section><section class="panel panel-inner">Melde dich an, um Ereignisflotten zu entsenden.</section>';
  if (!galaxyEvents) return '<section class="view-heading"><h1>Galaxie-Ereignisse</h1></section><section class="panel panel-inner">Tiefraumsensoren laden …</section>';
  const now = Date.now();
  const boss = galaxyEvents.worldBoss;
  const loot = values => Object.entries(values || {}).map(([key, value]) => `${RESOURCE_LABELS[key] || key}: ${formatNumber(value)}`).join(" · ");
  const bossCard = boss ? `<section class="event-card event-boss"><div class="event-art event-art-boss" aria-hidden="true"><i></i></div><div class="event-body"><span class="eyebrow">GALAKTISCHER WELTBOSS · ORBIT 16</span><h2>${escapeHtml(boss.name)}</h2><p>Galaxie ${boss.galaxy} · Sektor ${boss.sector} · Orbit 16 · Rückzug in ${formatDuration(boss.expiresAt - now)}</p><div class="event-health"><span>Hüllenintegrität</span><strong>${formatNumber(boss.currentHp)} / ${formatNumber(boss.maxHp)}</strong><div class="progress"><i style="width:${Math.max(0,Math.min(100,boss.currentHp / boss.maxHp * 100))}%"></i></div></div><p>Beute bei Sieg: ${loot(boss.lootPool)}. Anteil nach verursachtem Schaden.</p>${boss.status === "ACTIVE" ? `<details class="event-fleet-picker"><summary>Angriffsflotte zusammenstellen</summary><div class="event-fleet-grid">${Object.entries(FLEET).filter(([key]) => (state.ships[key] || 0) > 0).map(([key,item]) => `<label><span>${escapeHtml(SHIPS[key]?.name || item.name || key)} · ${formatNumber(state.ships[key])} verfügbar</span><input type="number" min="0" max="${state.ships[key]}" step="1" value="0" data-event-ship="${key}"></label>`).join("") || "<p>Keine Schiffe verfügbar.</p>"}</div></details><button class="primary-button" data-event-boss="${escapeHtml(boss.id)}" ${actionBusy || isSaving ? "disabled" : ""}>Flotte zum Angriff entsenden →</button>` : '<strong class="event-defeated">Mutterschiff besiegt · Beute wird verteilt</strong>'}<h3>Schadensrangliste</h3><div class="event-ranks">${boss.leaderboard.length ? boss.leaderboard.map(row => `<div><b>#${row.rank} ${escapeHtml(row.playerName)}</b><span>${formatNumber(row.damage)} Schaden · ${row.sharePercent}%</span></div>`).join("") : "<p>Noch keine Treffer.</p>"}</div></div></section>` : '<section class="panel panel-inner">Derzeit kein aktiver Weltboss.</section>';
  const anomalies = galaxyEvents.anomalies || [];
  return `<section class="view-heading"><div><span class="eyebrow">TIEFRAUMSENSORIK</span><h1>Galaxie-Ereignisse</h1><p>Wandernde Kometen, gefährliche Singularitäten und ein gemeinsamer Weltboss. Für jeden Einsatz werden echte Schiffe und Tritium benötigt; die Flotte fliegt hin und zurück.</p></div><span class="sector-label">ORBIT 16</span></section>${eventStarterGuideMarkup()}<div class="event-layout">${bossCard}<section class="event-anomalies"><div class="panel-title"><h2>Anomalien</h2><span>${anomalies.length} SIGNAL${anomalies.length === 1 ? "" : "E"}</span></div><div class="event-anomaly-grid">${anomalies.map(item => `<article class="event-card event-anomaly ${item.type === "BLACK_HOLE" ? "event-hole" : "event-comet"}"><div class="event-art" aria-hidden="true"><i></i></div><div class="event-body"><span class="eyebrow">${item.type === "BLACK_HOLE" ? "SINGULARITÄT · 15 % VERLUSTRISIKO" : "ROHSTOFF-KOMET"}</span><h3>${escapeHtml(item.name)}</h3><p>G ${item.galaxy} · Sektor ${item.sector} · Orbit 16 · noch ${formatDuration(item.expiresAt - now)}</p><p class="event-loot">${loot(item.resources)}</p><label>Recycler senden <input type="number" min="1" max="${state.ships.recycler || 0}" step="1" value="${Math.min(1,state.ships.recycler || 0)}" data-event-recyclers="${escapeHtml(item.id)}"></label><button class="secondary-button" data-event-harvest="${escapeHtml(item.id)}" ${!state.ships.recycler || actionBusy || isSaving ? "disabled" : ""}>Bergungsflotte entsenden →</button></div></article>`).join("") || '<div class="panel panel-inner">Aktuell keine Anomalien. Die Sensoren prüfen weiter.</div>'}</div></section></div><section class="panel panel-inner event-active"><h2>Ereignisflotten · ${state.eventFlights.length}</h2>${state.eventFlights.length ? missionStatusMarkup(true) : "<p>Keine Ereignisflotten unterwegs.</p>"}</section><section class="panel panel-inner event-reports"><h2>Letzte Ereignisse</h2>${state.eventReports.length ? state.eventReports.slice(0,8).map(report => `<div><strong>${escapeHtml(report.name)}</strong><span>${formatDateTime(report.at)}</span><p>${report.kind === "boss" ? `Schaden: ${formatNumber(report.damage || 0)} · Verluste: ${Object.entries(report.losses || {}).map(([key,count]) => `${count}× ${escapeHtml(SHIPS[key]?.name || key)}`).join(", ") || "keine"}` : `Beute: ${loot(report.loot)}${report.lostRecyclers ? ` · ${report.lostRecyclers} Recycler verloren` : ""}`}</p></div>`).join("") : "<p>Noch keine Ereignisberichte.</p>"}</section>`;
}
function fleetsView() {
  const transports = Object.entries(FLEET).filter(([key]) => ["cargoDrone","smallTransport","mediumTransport","largeTransport"].includes(key));
  const destinations = state.planets.filter(p=>p.id!==activePlanet().id);
  const plan = transferPlan();
  const steps = ["Schiffe","Zielwelt","Auftrag & Fracht","Prüfen"];
  let stage = "";
  if (transferStep === 1) stage = `<h3>Transporter zusammenstellen</h3><div class="transfer-ships">${transports.map(([key,item])=>`<label><span>${escapeHtml(SHIPS[key].name)}<small>${formatNumber(state.ships[key] || 0)} verfügbar · ${formatNumber(shipCargo(key,state.career?.path))} Fracht pro Schiff</small></span><input aria-label="${escapeHtml(SHIPS[key].name)} auswählen" data-transfer-fleet="${key}" type="number" min="0" max="${state.ships[key] || 0}" value="${transferSelection[key] || 0}"></label>`).join("")}</div><button class="secondary-button" data-transfer-all>Alle verfügbaren Transporter</button>`;
  if (transferStep === 2) stage = `<h3>Flugroute wählen</h3><div class="transfer-grid"><label>Startwelt<input value="${escapeHtml(activePlanet().name)} · ${escapeHtml(activePlanet().coordinates)}" disabled></label><label>Zielwelt<select id="transfer-destination"><option value="">Bitte auswählen</option>${destinations.map(p=>`<option value="${escapeHtml(p.id)}" ${transferDraft.destination===p.id?"selected":""}>${escapeHtml(p.name)} · ${escapeHtml(p.coordinates)}</option>`).join("")}</select></label></div><p>Nur eigene Kolonien stehen für diesen Transport zur Auswahl.</p>`;
  if (transferStep === 3) stage = `<h3>Auftrag: Rohstofftransport</h3><p>Fracht wird am Ziel entladen. Die Transporter kehren automatisch zurück; überschüssige Fracht bei vollen Lagern kommt wieder mit.</p><div class="transfer-grid cargo-inputs">${Object.keys(RESOURCE_LABELS).map(key=>`<label>${resourceIconMarkup(key,"resource-icon--inline")} ${RESOURCE_LABELS[key]}<input id="transfer-${key}" aria-label="${RESOURCE_LABELS[key]} transportieren" type="number" min="0" max="${Math.floor(state.resources[key] || 0)}" value="${transferDraft[key] || 0}" data-transfer-resource="${key}"><small>${formatNumber(state.resources[key])} verfügbar</small></label>`).join("")}</div><p>Treibstoff für Hin- und Rückflug: <strong>${formatNumber(plan.fuel)} Tritium</strong></p><p>Beladen: <b id="transfer-loaded">${formatNumber(plan.total)}</b> / ${formatNumber(plan.capacity)}</p>`;
  if (transferStep === 4) stage = `<h3>Startfreigabe prüfen</h3><div class="transfer-review"><div><span>Route</span><strong>${escapeHtml(activePlanet().name)} → ${escapeHtml(plan.destination?.name || "Ziel fehlt")}</strong></div><div><span>Flotte</span><strong>${Object.entries(plan.fleet).map(([key,count])=>`${count} × ${escapeHtml(SHIPS[key].name)}`).join(" · ")}</strong></div><div><span>Fracht</span><strong>${costMarkup(plan.cargo)}</strong></div><div><span>Treibstoff (Hin- und Rückflug)</span><strong>${formatNumber(plan.fuel)} Tritium</strong></div><div><span>Hinflug / Gesamtflug</span><strong>${formatDuration(plan.duration)} / ${formatDuration(plan.duration*2)}</strong></div><div><span>Ankunft bei Start jetzt</span><strong>${formatDateTime(Date.now()+plan.duration)}</strong></div></div><p>Erst „Konvoi entsenden“ zieht Rohstoffe ab und startet die Flotte.</p>`;
  const convoy = destinations.length ? `<section class="panel transfer-console"><div class="panel-inner"><div class="panel-title"><h2>Konvoiassistent</h2><span>SCHRITT ${transferStep} / 4</span></div><ol class="wizard-steps">${steps.map((label,i)=>`<li class="${i+1===transferStep?"current":i+1<transferStep?"done":""}" ${i+1===transferStep?'aria-current="step"':""}>${i+1}. ${label}</li>`).join("")}</ol><div class="wizard-stage">${stage}</div><div class="transfer-footer"><span>Frachtraum: <b id="transfer-capacity">${formatNumber(plan.capacity)}</b></span><div>${transferStep>1?'<button class="secondary-button" data-transfer-back>Zurück</button>':""} ${transferStep<4?'<button class="primary-button" data-transfer-next>Weiter →</button>':'<button class="primary-button" data-start-transfer>Konvoi entsenden</button>'}</div></div></div></section>` : '<section class="panel panel-inner"><div class="empty-state"><strong>Noch keine Zielwelt</strong>Besiedle eine zweite Welt, um Rohstoffe zwischen eigenen Planeten zu transportieren.</div></section>';
  return `<section class="view-heading"><div><span class="eyebrow">FLOTTENKOMMANDO</span><h1>Flottenbefehle</h1><p>Transporte Schritt für Schritt planen. Für Spionage und Angriffe wählst du einen Planeten auf der Sternenkarte.</p></div><button class="secondary-button" data-open-galaxy>Sternenkarte öffnen</button></section>` + convoy + `<section class="panel panel-inner"><h2>Laufende Einsätze</h2>${missionStatusMarkup()}</section><details class="panel fleet-inventory"><summary>Gesamte Flotte anzeigen</summary>${tablePanel("Flottenbestand",["Schiff","Verfügbar"],Object.entries(SHIPS).filter(([,item])=>!item.isDefense).map(([key,item])=>`<tr><td>${escapeHtml(item.name)}</td><td>${formatNumber(state.ships[key])}</td></tr>`))}</details><section class="mission-list">${Object.values(MISSIONS).map(missionCard).join("")}</section>`;
}
function techtreeView() {
  const groups = [["Gebäude & Infrastruktur", Object.values(BUILDINGS)], ["Forschungsprogramme", Object.values(RESEARCH)], ["Flotteneinheiten", Object.values(SHIPS).filter(item => !item.isDefense)], ["Planetare Verteidigung", Object.values(SHIPS).filter(item => item.isDefense)]];
  return `<section class="view-heading"><div><span class="eyebrow">ENTWICKLUNGSPLAN</span><h1>Technologiebaum</h1><p>Vier Bereiche statt einer langen Liste. Häkchen zeigen erfüllte Voraussetzungen; offene Punkte zeigen den nächsten Ausbauschritt auf der aktiven Welt.</p></div></section>` + groups.map(([name, items]) => {
    const ready = items.filter(item => (item.requires ? item.requires(state) : []).every(r => r.ok)).length;
    return tablePanel(`${name} · ${ready}/${items.length} freigeschaltet`, ["Technologie / Einheit", "Voraussetzungen", "Status"], items.map(item => {
      const requirements = item.requires ? item.requires(state) : [];
      const available = requirements.every(r => r.ok);
      return `<tr><td>${escapeHtml(item.name)}</td><td>${requirements.map(r => `<span class="${r.ok ? "positive" : "warning"}">${r.ok ? "✓" : "○"} ${escapeHtml(r.text)}</span>`).join("<br>") || "Keine"}</td><td class="${available ? "positive" : "warning"}">${available ? "Freigeschaltet" : "Voraussetzungen offen"}</td></tr>`;
    }));
  }).join("");
}
function helpView() {
  return `<section class="view-heading"><h1>Hilfe & Bildnachweise</h1></section><section class="panel panel-inner"><h2>Sternenkarte</h2><p>Jeder weiße Stern ist ein auswählbares Ziel. Freie Welten lassen sich mit einem Kolonieschiff besiedeln. Besetzte Welten können direkt angegriffen oder zuvor ausgespäht werden. Ein Angriff ohne Aufklärung ist möglich, birgt aber das Risiko unbekannter Rohstoffe, Flotten und Verteidigung. Jeder Bericht ist eine Momentaufnahme und kann auch später noch als Angriffsziel dienen. Die Größe freier Welten (96–390 Felder) bleibt bis zur Besiedlung verborgen.</p><h2>NPC-Stützpunkte</h2><p>Sechs Computerfraktionen bieten leichte, mittlere und starke Raidziele. Ihre Lager regenerieren 10 % des Höchstbestands pro Stunde; verlorene Einheiten werden frühestens nach sechs Stunden ersetzt. Die beiden leichten Stützpunkte bleiben friedlich. Aktive Piraten erkunden vor einem Angriff. Neue Accounts haben 24 Stunden NPC-Schutz; danach ist höchstens ein NPC-Angriff pro 24 Stunden möglich. NPC-Sonden brauchen mindestens fünf Minuten, Angriffe mindestens 15 Minuten. Anflüge und Berichte erscheinen wie bei Spielereinsätzen.</p><h2>Spieltempo</h2><p>Die bestehende Welt läuft ab der Umstellung mit zehnfacher Geschwindigkeit für neue Bau-, Forschungs- und Werftaufträge, Rohstoffförderung und Flüge. Angriffe benötigen weiterhin mindestens drei Minuten bis zur Ankunft; Spionage mindestens eine Minute. Bereits laufende Aufträge und Flüge behalten ihre bisherigen Zeiten.</p><h2>Grafikstil</h2><p>Die Anlagen-, Forschungs-, Verteidigungs- und Flottengrafiken wurden als eigenständige Sci-Fi-Illustrationen für Orbital Foundry erstellt. Sie greifen die Atmosphäre klassischer Weltraum-Aufbauspiele auf, ohne Originalgrafiken anderer Spiele zu verwenden.</p><p>Die Bildatlanten werden direkt vom Spielserver geladen; externe Stockfoto-Anbieter werden dafür nicht mehr benötigt.</p></section>`;
}
function simulatorView() {
  const draft = simulationDraft || {
    attackerFleet: Object.fromEntries(Object.keys(FLEET).map(key => [key, state.ships[key] || 0])),
    defenderFleet: {}, defenses: {}, attackerAvionics: state.research.avionics || 0,
    defenderAvionics: 0, commandCenter: 1, shipyard: 0,
  };
  const inputRows = (catalog, values, side) => Object.entries(catalog).map(([key,item]) => `<label><span>${escapeHtml(SHIPS[key]?.name || item.name || key)}</span><input type="number" min="0" max="1000000" step="1" value="${Math.max(0,Number(values[key])||0)}" data-sim-side="${side}" data-sim-key="${key}"></label>`).join("");
  const attackerCareer = draft.attackerCareer ?? state.career?.path ?? null;
  const result = simulationDraft ? simulateBattle({...draft,attackerCareer,attackerAvionics:(draft.attackerAvionics||0)+(attackerCareer==="warrior"?2:0)}) : null;
  const unknown = simulationSource?.unknown || [];
  const lossText = values => Object.entries(values).filter(([,amount])=>amount).map(([key,amount])=>`${formatNumber(amount)} × ${SHIPS[key]?.name || key}`).join(" · ") || "keine";
  return `<section class="view-heading"><div><span class="eyebrow">TAKTIKZENTRUM</span><h1>Kampfsimulator</h1><p>Trage hypothetische Flotten und planetare Abwehr ein. Der Simulator nutzt dieselbe Formel wie echte Angriffe; der tatsächliche Gegnerbestand kann sich bis zur Ankunft ändern.</p></div></section>
  ${simulationSource ? `<section class="panel panel-inner sim-intel-source"><span class="eyebrow">AUS SPIONAGEBERICHT</span><h2>${escapeHtml(simulationSource.signature)}</h2><p>Erfasst am ${formatDateTime(simulationSource.createdAt)}. Bekannte Verteidigerdaten sind bereits eingetragen; ändere die Angriffsflotte nach Bedarf.</p>${unknown.length ? `<p class="warning">Nicht aufgedeckt: ${escapeHtml(unknown.join(", "))}. Fehlende Werte stehen vorläufig auf 0 – ein scheinbarer Sieg kann deshalb täuschen.</p>` : ""}<button class="secondary-button" data-view-jump="messages">Zurück zum Bericht →</button></section>` : ""}
  <div class="sim-grid"><section class="panel panel-inner"><h2>Angreifende Flotte</h2><label>Klasse des Angreifers<select id="sim-attacker-career">${[["","Keine Klasse"],["trader","Händler"],["warrior","Krieger"]].map(([key,label])=>`<option value="${key}" ${key===(attackerCareer||"")?"selected":""}>${label}</option>`).join("")}</select></label><div class="sim-inputs">${inputRows(FLEET,draft.attackerFleet,"attackerFleet")}</div><label>Avionik des Angreifers<input type="number" min="0" max="100" value="${draft.attackerAvionics}" data-sim-key="attackerAvionics"></label></section>
  <section class="panel panel-inner"><h2>Verteidigung</h2><h3>Schiffe im Orbit</h3><div class="sim-inputs">${inputRows(FLEET,draft.defenderFleet,"defenderFleet")}</div><h3>Planetare Abwehr</h3><div class="sim-inputs">${inputRows(DEFENSE,draft.defenses,"defenses")}</div><div class="sim-inputs">${[["defenderAvionics","Avionik"],["commandCenter","Kommandozentrale"],["shipyard","Orbitalwerft"]].map(([key,label])=>`<label><span>${label}</span><input type="number" min="0" max="100" value="${draft[key]}" data-sim-key="${key}"></label>`).join("")}</div></section></div>
  <div class="sim-actions"><button class="primary-button" data-simulate>Schlacht berechnen</button><button class="secondary-button" data-sim-reset>Zurücksetzen</button></div>
  ${result ? `<section class="panel panel-inner sim-result ${result.won ? "sim-win" : "sim-loss"}"><span class="eyebrow">SIMULATION · KEIN ECHTER KAMPF</span><h2>${result.won ? "Angreifer gewinnt im Modell" : "Verteidiger hält stand"}</h2><p>Angriff <strong>${formatNumber(result.attackPower)}</strong> · Abwehr <strong>${formatNumber(result.defensePower)}</strong> · Frachtraum <strong>${formatNumber(result.capacity)}</strong></p><p>Angreifer-Verluste: ${escapeHtml(lossText(result.losses))}</p><p>Verlorene Abwehr: ${escapeHtml(lossText(result.defenseLosses))}</p>${unknown.length ? `<p class="warning">Unbekannte Verteidigerwerte sind mit 0 berechnet. Das Ergebnis ist keine sichere Prognose.</p>` : ""}<small>Beute hängt vom Rohstoffbestand bei Ankunft ab und wird hier nicht vorhergesagt.</small></section>` : ""}`;
}
function simulateSpyReport(reportId) {
  const report = state.spyReports.find(item => String(item.id || item.createdAt) === reportId && item.side !== "defender");
  if (!report) return toast("Spionagebericht nicht gefunden.", true);
  const unknown = [];
  if (!report.ships) unknown.push("Verteidigerflotte");
  if (!report.defenses) unknown.push("planetare Abwehr");
  if (!report.research || report.research.avionics === undefined) unknown.push("Verteidiger-Avionik");
  if (!report.buildings || report.buildings.commandCenter === undefined) unknown.push("Kommandozentrale");
  if (!report.buildings || report.buildings.shipyard === undefined) unknown.push("Orbitalwerft");
  simulationSource = { signature:report.signature, createdAt:report.createdAt, unknown };
  simulationDraft = {
    attackerFleet:Object.fromEntries(Object.keys(FLEET).map(key=>[key,state.ships[key] || 0])),
    defenderFleet:Object.fromEntries(Object.keys(FLEET).map(key=>[key,report.ships?.[key] || 0])),
    defenses:Object.fromEntries(Object.keys(DEFENSE).map(key=>[key,report.defenses?.[key] || 0])),
    attackerAvionics:state.research.avionics || 0,
    defenderAvionics:report.research?.avionics || 0,
    commandCenter:report.buildings?.commandCenter || 0,
    shipyard:report.buildings?.shipyard || 0,
  };
  activeView = "simulator";
  render();
  window.scrollTo({ top:0, behavior:"smooth" });
}
content.addEventListener("error", (event) => {
  if (event.target.tagName === "IMG" && event.target.src.startsWith("https://")) event.target.src = "/assets/research-lab.svg";
}, true);
function fleetSelector(availableOnly = false) {
  const ships = Object.entries(FLEET).filter(([key]) => !availableOnly || (state.ships[key] || 0) > 0);
  return `<details class="fleet-selector" open><summary>Einsatzflotte zusammenstellen</summary>${ships.map(([key,item])=>`<label><span>${SHIPS[key].name} <small>(${state.ships[key]||0} verfügbar)</small></span><input type="number" inputmode="numeric" min="0" max="${state.ships[key]||0}" step="1" value="${raidSelection[key]||0}" data-fleet-key="${key}" aria-label="${SHIPS[key].name} einsetzen"></label>`).join("")}<p>Nur die gewählten Schiffe starten. Angriffe und Spionage brauchen Flugzeit. Der Gegner wird vor der Ankunft gewarnt.</p></details>`;
}
function fitGalaxyEmpire() {
  const origins = galaxySensorOrigins.length ? galaxySensorOrigins : [{ position: galaxyOrigin, radius: galaxyRadius }];
  const minX = Math.min(...origins.map(o => o.position.x - o.radius));
  const maxX = Math.max(...origins.map(o => o.position.x + o.radius));
  const minY = Math.min(...origins.map(o => o.position.y - o.radius));
  const maxY = Math.max(...origins.map(o => o.position.y + o.radius));
  const size = Math.max(44, maxX - minX, maxY - minY) * 1.25;
  galaxyZoom = Math.max(.5, Math.min(5, galaxySpan / size));
  galaxyOffset = { x: (minX + maxX) / 2 - galaxyOrigin.x, y: (minY + maxY) / 2 - galaxyOrigin.y };
}
function debrisMarkup(target) {
  const field = target.debris;
  if (!field || !(field.metal > 0 || field.crystal > 0)) return "";
  const available = state.ships.recycler || 0;
  return `<section class="panel panel-inner" style="margin:14px 0"><h3>✦ Trümmerfeld im Orbit</h3><p>${formatNumber(field.metal)} Metall · ${formatNumber(field.crystal)} Kristall</p><p>30 % der Metall- und Kristallkosten zerstörter Schiffe bleiben zurück. Wer zuerst ankommt, birgt zuerst. Lagerzugang erst nach Rückkehr.</p>${available ? `<label>Recycler (${formatNumber(shipCargo("recycler",state.career?.path))} Fracht je Schiff)<input data-recycler-count="${escapeHtml(target.targetId)}" type="number" min="1" max="${available}" step="1" value="${Math.min(available,Math.max(1,Math.ceil((field.metal+field.crystal)/shipCargo("recycler",state.career?.path))))}"></label><button class="secondary-button" data-recycle-target="${escapeHtml(target.targetId)}" ${actionBusy || isSaving ? "disabled" : ""}>Bergungsflotte entsenden →</button>` : '<p>Baue Recycler in der Orbitalwerft, um dieses Feld abzubauen.</p><button class="secondary-button" data-view-jump="shipyard">Recycler bauen →</button>'}</section>`;
}
async function recycleTarget(targetId) {
  if (actionBusy || isSaving) return;
  const input = [...content.querySelectorAll("[data-recycler-count]")].find(el => el.dataset.recyclerCount === targetId);
  const count = Number(input?.value);
  if (!Number.isSafeInteger(count) || count < 1 || count > (state.ships.recycler || 0)) return toast("Bitte eine verfügbare Anzahl Recycler wählen.", true);
  actionBusy = true;
  try {
    if (!await save({ quiet: true })) throw new Error("Bitte zuerst den Spielstand synchronisieren.");
    if (!await confirmFlight(targetId,{recycler:count},"recycle")) return;
    const response = await fetch("/api/recycle", {method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({targetId,fleet:{recycler:count}})});
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Bergungsflug fehlgeschlagen.");
    state = payload.state; ensureStateShape();
    toast(`Recycler gestartet · Ankunft in ${formatDuration(payload.flight.arrivesAt-Date.now())}.`);
    await fetchGalaxy({force:true});
  } catch(error) { toast(error.message,true); }
  finally { actionBusy = false; render(); }
}
function galaxyInspector() {
  const system = galaxyIntel.find((contact) => contact.id === selectedSignalId);
  if (!system) return `<aside class="galaxy-inspector"><span class="eyebrow">SYSTEMSCAN</span><div class="scanner-symbol">◎</div><h2>Wähle einen Stern</h2><p>Jeder große Lichtpunkt ist ein Sternsystem. Seine Helligkeit zeigt an, wie viele freie oder bewohnte Welten die Sensoren dort erfassen.</p><p>Ein Klick öffnet die 13 Orbitalpositionen. Spielernamen erscheinen nur im Systemfenster, nicht auf der Sternkarte.</p><div class="sensor-stat"><span>Aufklärsonden</span><strong>${state.ships.spyProbe}</strong></div></aside>`;
  const target = system.slots.find((slot) => slot.targetId === selectedOrbitTargetId);
  const slotList = `<div class="orbit-list" aria-label="Orbitalpositionen 1 bis 13">${system.slots.map((slot) => slot.empty
    ? `<div class="orbit-slot empty"><strong>${slot.position}</strong><span>${slot.unexplored ? "Unbekannter Orbit" : "Leerer Orbit"}</span><small>—</small></div>`
    : `<button class="orbit-slot ${slot.own ? "own" : slot.free ? "free" : "occupied"} ${slot.targetId === selectedOrbitTargetId ? "selected" : ""}" data-orbit-target="${escapeHtml(slot.targetId)}"><strong>${slot.position}</strong><span>${escapeHtml(slot.name)}</span><small>${slot.own ? "Eigene Kolonie" : slot.free ? "Frei · unbekannte Größe" : `${slot.npc ? "NPC" : "Spieler"} · ${escapeHtml(slot.owner || "Unbekannt")}`}</small></button>`).join("")}</div>`;
  const summary = `<div class="system-nav"><button class="secondary-button" data-system-step="-1" aria-label="Vorheriges Sternsystem">←</button><span class="eyebrow">${galaxyCoordinates(system.position)} · ${system.distance} SEKTOREN</span><button class="secondary-button" data-system-step="1" aria-label="Nächstes Sternsystem">→</button></div><h2>${escapeHtml(system.signature)}</h2><p>${system.planetCount} sichtbare Welten · ${system.occupiedCount} bewohnt · ${system.freeCount} frei</p>${slotList}`;
  if (!target) return `<aside class="galaxy-inspector">${summary}<div class="intel-locked">Wähle eine belegte Position für Spionage oder Angriff – oder eine freie Welt zur Kolonisierung.</div></aside>`;
  const debrisPanel = debrisMarkup(target);
  if (target.own) return `<aside class="galaxy-inspector">${summary}${debrisPanel}<section class="orbit-action"><span class="eyebrow">EIGENE KOLONIE · POSITION ${target.position}</span><h3>${escapeHtml(target.name)}</h3><p>Diese Welt erweitert dein gemeinsames Sensornetz. Alle Kolonien bleiben gleichzeitig sichtbar.</p><button class="primary-button" data-planet-id="${escapeHtml(target.planetId)}">Als aktive Welt auswählen</button></section></aside>`;
  if (target.free) { const atLimit = state.planets.length >= 8; return `<aside class="galaxy-inspector">${summary}${debrisPanel}<section class="orbit-action"><span class="eyebrow">POSITION ${target.position} · FREIE WELT</span><h3>${escapeHtml(target.name)}</h3><p>Größe und Beschaffenheit werden erst bei der Besiedlung bekannt. Ein Kolonieschiff wird verbraucht.</p><button class="primary-button" data-colonize="${escapeHtml(target.targetId)}" ${!state.ships.colonyShip || actionBusy || atLimit ? "disabled" : ""}>${atLimit ? "Planetenlimit 8 erreicht" : state.ships.colonyShip ? "Kolonisieren · 1 Kolonieschiff" : "Kolonieschiff erforderlich"}</button></section></aside>`; }
  const report = currentReport(target.targetId);
  const cooldown = Math.max(0, Math.ceil((15000 - (Date.now() - (state.lastSpyAt || 0))) / 1000));
  return `<aside class="galaxy-inspector">${summary}${debrisPanel}<section class="orbit-action"><span class="eyebrow">POSITION ${target.position} · BESIEDELT</span><h3>${escapeHtml(target.name)}</h3><p>Kolonie von <strong>${escapeHtml(target.owner || "Unbekannt")}</strong>. Du kannst ohne Aufklärung angreifen; Rohstoffe und Verteidigung bleiben dann unbekannt.</p>${target.npc ? `<div class="npc-intel"><strong>NPC · ${escapeHtml(target.npcRole || ["","Leicht","Mittel","Stark"][target.npcTier] || "Unbekannt")}</strong><p>${target.npcPassive ? "Passiver Stützpunkt mit eigener Wirtschaftsroutine. Startet keine Angriffe." : "Aktive Piraten: schicken Aufklärsonden und kleine Angriffsflotten. Ihre Angriffe werden mindestens 15 Minuten vorher sichtbar."}</p><small>Rohstofflager füllen sich langsam wieder auf. Neue Accounts sind 24 Stunden vor NPC-Einsätzen geschützt.</small></div>` : ""}
  <div class="intel-actions"><button class="primary-button" data-spy-target="${escapeHtml(target.targetId)}" data-probes="1" ${!state.ships.spyProbe || cooldown || actionBusy ? "disabled" : ""}>${cooldown ? `Sondenkanal · ${cooldown}s` : "Mit 1 Sonde ausspähen"}</button><button class="secondary-button" data-spy-target="${escapeHtml(target.targetId)}" data-probes="5" ${state.ships.spyProbe < 5 || cooldown || actionBusy ? "disabled" : ""}>Tiefenscan · 5 Sonden</button><button class="secondary-button raid-action" data-raid-target="${escapeHtml(target.targetId)}" ${actionBusy || !Object.keys(FLEET).some(key=>state.ships[key]>0) ? "disabled" : ""}>${report ? "Ausgewählte Flotte angreifen lassen" : "Blindangriff starten"}</button></div>${fleetSelector()}
  ${report ? `<div class="report-heading"><span>AUFKLÄRUNGSBERICHT</span><strong>${report.intelligence}/5</strong></div><p>Momentaufnahme vom ${formatDateTime(report.createdAt)}</p><p>Besitzer: ${escapeHtml(report.owner || "noch unbekannt")}<br>Sondenverluste: ${report.lost} / ${report.probes} · Abfangrisiko: ${report.risk}%</p>${report.world ? `<p>${escapeHtml(report.world.classification)} · ${report.world.fields} Baufelder · ${report.world.usedFields || 0} bebaut</p>` : ""}${reportSection("Rohstoffe", report.resources, RESOURCE_LABELS)}${reportSection("Flotte", report.ships, SHIPS)}${reportSection("Infrastruktur", report.buildings, BUILDINGS)}${reportSection("Forschung", report.research, RESEARCH)}${reportSection("Planetare Abwehr", report.defenses, DEFENSE)}${report.activeMissions !== null && report.activeMissions !== undefined ? `<section class="intel-section"><h3>Flottenlage</h3><div class="intel-values"><div><span>Aktive Verbände</span><strong>${formatNumber(report.activeMissions)}</strong></div></div></section>` : ""}` : `<div class="intel-locked">Keine Aufklärung vorhanden. Ein Blindangriff ist möglich, sobald du eine Flotte ausgewählt hast.</div>`}
  </section></aside>`;
}
function systemPlanetPreview(system) {
  if (!system) return "";
  return `<section class="solar-preview" aria-label="Sonnensystem ${escapeHtml(system.signature)}"><div class="solar-preview-heading"><div><span class="eyebrow">SONNENSYSTEM</span><h2>${escapeHtml(system.signature)}</h2></div><span>${system.planetCount} erfasste Welten · ${system.distance} Sektoren</span></div><div class="solar-orbits"><div class="solar-sun" aria-hidden="true"></div>${system.slots.map(slot => slot.empty ? `<div class="solar-orbit vacant"><i></i><span>${slot.position}</span><small>${slot.unexplored ? "Unbekannt" : "Leer"}</small></div>` : `<button class="solar-orbit ${slot.own ? "own" : slot.free ? "free" : "occupied"} ${selectedOrbitTargetId === slot.targetId ? "selected" : ""}" data-orbit-target="${escapeHtml(slot.targetId)}" aria-label="Position ${slot.position}: ${escapeHtml(slot.name)}"><i class="orbit-planet planet-tone-${slot.position % 4}"></i><span>${slot.position}</span><strong>${escapeHtml(slot.name)}</strong><small>${slot.own ? "Eigene Kolonie" : slot.free ? "Besiedelbar" : escapeHtml(slot.owner || "Unbekannt")}</small></button>`).join("")}</div><p>Wähle eine Welt für Details und Flottenbefehle. Größe und Beschaffenheit fremder Welten bleiben ohne Aufklärung verborgen.</p></section>`;
}
function galaxyView() {
  const size = galaxySpan / galaxyZoom;
  const center = { x: galaxyOrigin.x + galaxyOffset.x, y: galaxyOrigin.y + galaxyOffset.y };
  const left = center.x - size / 2, top = center.y - size / 2;
  const point = (p) => ({ x: (p.x - left) / size * 100, y: (p.y - top) / size * 100 });
  const origin = point(galaxyOrigin);
  const selected = galaxyIntel.find(signal => signal.id === selectedSignalId);
  const target = selected ? point(selected.position) : null;
  const gridStep = 10 ** Math.floor(Math.log10(size / 6));
  const spacing = size / gridStep > 14 ? gridStep * 5 : gridStep;
  let stars = "";
  for (let x = Math.ceil(left / spacing) * spacing; x < left + size; x += spacing) {
    const px = (x-left)/size*100;
    stars += `<path d="M ${px} 0 V 100"/><text x="${px+.6}" y="2.5">${Math.round(x)}</text>`;
  }
  for (let y = Math.ceil(top / spacing) * spacing; y < top + size; y += spacing) {
    const py = (y-top)/size*100;
    stars += `<path d="M 0 ${py} H 100"/><text x=".6" y="${py+2}">${Math.round(y)}</text>`;
  }
  stars = `<g class="coordinate-grid">${stars}</g>`;
  const origins = galaxySensorOrigins.length ? galaxySensorOrigins : [{ planetId: activePlanet().id, name: activePlanet().name, position: galaxyOrigin, radius: galaxyRadius, active: true }];
  const circles = origins.map(o => { const p = point(o.position); return { ...o, x: p.x, y: p.y, r: o.radius / size * 100 }; });
  const circlePaths = circles.map(o => `<circle cx="${o.x}" cy="${o.y}" r="${o.r}"/>`).join("");
  let dust = "";
  // Deterministic world-space stars: they do not jump when the map is dragged or refreshed.
  for (let i = 0; i < 750; i++) {
    const p = point({ x: (i * 73.317 % galaxySpan), y: (i * i * 19.137 % galaxySpan) });
    if (p.x < 0 || p.x > 100 || p.y < 0 || p.y > 100) continue;
    dust += `<circle cx="${p.x}" cy="${p.y}" r="${i % 7 === 0 ? .12 : .065}" fill="#dce4ef" opacity="${.2 + i % 5 * .1}"/>`;
  }
  const space = `<svg class="survey-field" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="survey-window">${circlePaths}</clipPath></defs><g clip-path="url(#survey-window)"><rect width="100" height="100" fill="#020309"/>${dust}</g>${stars}${circles.map(o => `<circle class="sensor-disc ${o.active ? "active" : ""}" data-sensor-planet="${escapeHtml(o.planetId)}" cx="${o.x}" cy="${o.y}" r="${o.r}" fill="none" stroke="${o.active ? "#87b798" : "#ab9570"}" stroke-opacity=".65" stroke-width=".14"/>`).join("")}${target ? `<circle cx="${target.x}" cy="${target.y}" r="2.1" fill="none" stroke="#efcd86" stroke-width=".16"/>` : ""}</svg>`;
  const colonyMarkers = circles.filter(o => o.x >= 0 && o.x <= 100 && o.y >= 0 && o.y <= 100).map(o => `<button class="colony-marker ${o.active ? "active" : ""}" style="left:${o.x}%;top:${o.y}%" data-sensor-focus="${escapeHtml(o.planetId)}" aria-label="${escapeHtml(o.name)} zentrieren"><i></i><span>${escapeHtml(o.name)}</span></button>`).join("");
  const markers = galaxyIntel.map((system) => {
    const p = point(system.position);
    if (p.x < 2 || p.x > 97 || p.y < 3 || p.y > 95) return "";
    return `<button class="signal-point system-signal ${system.id === selectedSignalId ? "selected" : ""}" style="left:${p.x}%;top:${p.y}%;--star-size:${system.starSize}px;--star-light:${system.luminosity}" data-signal-id="${escapeHtml(system.id)}" aria-label="${escapeHtml(system.signature)} mit ${system.planetCount} sichtbaren Welten bei ${galaxyCoordinates(system.position)}"><i></i><span>${escapeHtml(system.signature)} · ${system.planetCount} Welten</span></button>`;
  }).join("");
  return `<section class="view-heading"><div><span class="eyebrow">STERNENKARTOGRAFIE</span><h1>Sternenkarte</h1><p>Dein Imperium im Überblick. Jede eigene Welt erschließt einen eigenen Sichtkreis.</p></div><span class="sector-label">SENSORIK ${state.research.deepSpaceSensors} · ${galaxyRadius.toFixed(1)} SEKTOREN</span></section>
  <div class="map-legend"><span><i class="legend-home"></i> Eigene Welten</span><span><i class="legend-star"></i> Sternsystem · anklicken</span><span><i class="legend-range"></i> Sensorreichweite ${galaxyRadius.toFixed(1)}</span><span>Schwarz: erforscht · Grau: unbekannt · Sichtkreise überlappen sich</span></div>
  <div class="galaxy-toolbar"><div><button class="secondary-button" data-map-action="left" aria-label="Karte nach links">←</button><button class="secondary-button" data-map-action="up" aria-label="Karte nach oben">↑</button><button class="secondary-button" data-map-action="down" aria-label="Karte nach unten">↓</button><button class="secondary-button" data-map-action="right" aria-label="Karte nach rechts">→</button></div><div><button class="secondary-button" data-map-action="out" aria-label="Verkleinern">−</button><span>${galaxyZoom.toFixed(1)}×</span><button class="secondary-button" data-map-action="in" aria-label="Vergrößern">+</button><button class="secondary-button" data-map-action="empire">Ganzes Imperium</button><button class="secondary-button" data-map-action="home">Aktive Welt</button><button class="secondary-button" data-map-action="refresh">Sensoren aktualisieren</button><button class="secondary-button" data-view-jump="events">☄ Ereignisse</button></div></div>
  <div class="colony-nav" aria-label="Eigene Sichtkreise">${origins.map(o => `<button class="secondary-button ${o.active ? "active" : ""}" data-sensor-focus="${escapeHtml(o.planetId)}"><i></i>${escapeHtml(o.name)}<small>${galaxyCoordinates(o.position)}</small></button>`).join("")}</div>
  ${galaxyError ? `<div class="tip">${escapeHtml(galaxyError)}</div>` : ""}
  <div class="galaxy-layout"><section class="universe-map" aria-label="Galaxiekarte">${space}${markers}${colonyMarkers}<div class="map-caption">X ${center.x.toFixed(0)} · Y ${center.y.toFixed(0)} · ${galaxyIntel.length} SYSTEME · KARTENRAUM ${galaxySpan} × ${galaxySpan}<small>Ziehen zum Verschieben · Mausrad zum Zoomen · Stern anklicken, dann eine Position 1–13 wählen.</small></div></section>${galaxyInspector()}</div>
  ${systemPlanetPreview(selected)}
  <section class="contact-console"><div class="panel-title"><h2>Erfasste Sternsysteme</h2><span>${galaxyIntel.length} SYSTEME</span></div><table><thead><tr><th>System</th><th>X : Y</th><th>Entfernung</th><th>Welten</th></tr></thead><tbody>${galaxyIntel.map(system => `<tr class="${system.id === selectedSignalId ? "selected" : ""}"><td><button data-signal-id="${escapeHtml(system.id)}">${escapeHtml(system.signature)}</button></td><td>${galaxyCoordinates(system.position)}</td><td>${system.distance} Sektoren</td><td>${system.planetCount} sichtbar · ${system.occupiedCount} bewohnt</td></tr>`).join("") || `<tr><td colspan="4">Keine Systeme im Sichtkreis. Tiefraumsensorik erweitert die Reichweite.</td></tr>`}</tbody></table></section>
  <section class="panel galaxy-flight-panel"><div class="panel-inner"><div class="panel-title"><h2>Flottenbewegungen</h2><span>${state.missions.length} AKTIV</span></div>${missionStatusMarkup()}</div></section>
  <section class="mission-list" style="margin-top:16px"><div class="panel-title"><h2>Expeditionen & Kolonisierung</h2><span>NEUTRALE ZIELE</span></div>${Object.values(MISSIONS).map(missionCard).join("")}</section>`;
}
function expeditionFuel(mission) {
 const ship=mission.colonization?"colonyShip":mission.defense>=45?"interceptor":state.ships.cargoDrone>0?"cargoDrone":"interceptor";
 return Math.ceil(flightFuel({[ship]:1},mission.minutes,state.career?.path,"expedition")*(mission.colonization?.5:1));
}
function missionCard(mission) {
  const hasCargo = state.ships.cargoDrone > 0;
  const hasInterceptor = state.ships.interceptor > 0;
  const hasColonyShip = state.ships.colonyShip > 0;
  const colonization = Boolean(mission.colonization);
  const needsInterceptor = mission.defense >= 45;
  const viable = colonization ? hasColonyShip : needsInterceptor ? hasInterceptor : hasCargo || hasInterceptor;
  const busy = state.missions.length >= 2;
  const shipNote = colonization ? "Erfordert 1 Kolonieschiff" : needsInterceptor ? "Erfordert 1 Interzeptor" : "Erfordert 1 Frachtdrohne oder Interzeptor";
  const reward = Object.entries(mission.reward).map(([key, value]) => `${resourceIconMarkup(key, "resource-icon--inline")} ${formatNumber(value)}`).join(" · ");
  const outcome = colonization ? "UNBEKANNT: 96 bis 390 Baufelder" : `BEUTE: ${reward}`;
  return `<article class="mission-card ${colonization ? "colonization" : ""}"><div><span class="badge">${mission.kind}</span><h2 style="margin-top:8px">${mission.name}</h2><p>${mission.description}</p><span class="risk">${colonization ? "Planetengröße vor Landung verborgen" : `Abwehrstärke ${mission.defense}`} · ${shipNote}</span><br><span class="reward">${outcome}</span><p>Treibstoff: ${formatNumber(expeditionFuel(mission))} Tritium · ${colonization ? "einfacher Flug" : "Hin- und Rückflug"}</p></div><button class="primary-button" data-mission="${mission.id}" ${!viable || busy ? "disabled" : ""}>${busy ? "Max. Einsätze aktiv" : viable ? (colonization ? "Kolonie gründen" : "Flotte entsenden") : "Flotte erforderlich"}</button></article>`;
}
function mailboxMessageMarkup(message) {
  const inbound = message.direction === "inbound";
  return `<article class="mail-card ${inbound && !message.read ? "unread" : ""}"><div class="mail-card-head"><span class="badge">${message.admin ? "ADMIN" : inbound ? "EINGANG" : "GESENDET"}</span><time>${formatDateTime(message.at)}</time></div><h3>${escapeHtml(message.subject)}</h3><p><b>${inbound ? "Von" : "An"}:</b> ${escapeHtml(inbound ? message.sender : message.recipient)}</p><p>${escapeHtml(message.body)}</p>${inbound ? `<button class="secondary-button" data-reply-to="${escapeHtml(message.sender)}" data-reply-subject="${escapeHtml(message.subject)}">Antworten</button>` : ""}</article>`;
}
function spyArchiveMarkup(report) {
  if (report.side === "defender") return `<article class="mail-card intel-archive"><div class="mail-card-head"><span class="badge">SPIONAGEALARM</span><time>${formatDateTime(report.createdAt)}</time></div><h3>${escapeHtml(report.signature)} wurde ausgespäht</h3><p>${escapeHtml(report.attackerName || "Angreifer unbekannt")} · ${formatNumber(report.probes)} Sonde${report.probes === 1 ? "" : "n"} erkannt · ${formatNumber(report.intercepted)} abgefangen.</p><p>Prüfe deine Lager und laufenden Anflüge im Dashboard.</p></article>`;
  const hasFleet = Object.keys(FLEET).some(key => (state.ships[key] || 0) > 0);
  const probes = Math.max(0, Number(state.ships.spyProbe) || 0);
  const cooldown = Math.max(0, Math.ceil((15000 - (Date.now() - (state.lastSpyAt || 0))) / 1000));
  const actions = report.targetId ? `<section class="report-attack" aria-label="Einsatz auf ${escapeHtml(report.signature)} planen"><h4>Vom Bericht zum Einsatz</h4>${hasFleet ? fleetSelector(true) : '<p>Keine einsatzfähige Angriffsflotte vorhanden. Baue zuerst Transport- oder Kampfschiffe.</p>'}<div class="report-actions">${hasFleet ? `<button class="primary-button" data-raid-target="${escapeHtml(report.targetId)}" ${actionBusy ? "disabled" : ""}>Angriff starten →</button>` : '<button class="secondary-button" data-view-jump="shipyard">Zur Orbitalwerft →</button>'}<button class="secondary-button" data-sim-report="${escapeHtml(String(report.id || report.createdAt))}">Kampf simulieren →</button><button class="secondary-button" data-open-spy-target="${escapeHtml(report.targetId)}">Ziel in Sternenkarte zeigen</button></div><small>Wähle für den Angriff eine Flotte. Im Simulator kannst du die benötigte Stärke vorab berechnen.</small><div class="report-rescan">${probes ? `<label for="report-rescan-probes">Aufklärsonden<input id="report-rescan-probes" type="number" inputmode="numeric" min="1" max="${Math.min(12,probes)}" value="${Math.min(5,probes)}"></label><button class="secondary-button" data-rescan-target="${escapeHtml(report.targetId)}" ${cooldown || actionBusy ? "disabled" : ""}>${cooldown ? `Sondenkanal · ${cooldown}s` : "Erneut erkunden →"}</button>` : '<p>Keine Aufklärsonden verfügbar.</p><button class="secondary-button" data-view-jump="shipyard">Sonden bauen →</button>'}<small>Ein neuer Bericht erscheint nach Ankunft der Sonden im Postfach.</small></div></section>` : "";
  return `<article class="mail-card intel-archive"><div class="mail-card-head"><span class="badge">SPIONAGE · ${report.intelligence}/5</span><time>${formatDateTime(report.createdAt)}</time></div><h3>${escapeHtml(report.signature)}</h3><p>${escapeHtml(report.owner || "Besitzer unbekannt")} · ${report.world ? `${report.world.fields} Baufelder` : "Weltparameter verschlüsselt"}</p><p>${report.resources ? Object.entries(report.resources).map(([key, value]) => `${resourceIconMarkup(key, "resource-icon--inline")} ${formatNumber(value)}`).join(" · ") : "Rohstoffscan fehlgeschlagen"}</p>${actions}</article>`;
}
function combatRosterMarkup(title, units, catalog, losses = null) {
  const rows = Object.entries(catalog).filter(([key]) => Number(units?.[key]) > 0);
  return `<section class="combat-roster"><h4>${escapeHtml(title)}</h4>${rows.length ? rows.map(([key, unit]) => {
    const lost = Math.max(0, Number(losses?.[key]) || 0);
    return `<div class="combat-roster-row"><span>${escapeHtml(SHIPS[key]?.name || unit.name || key)}</span><strong>${formatNumber(units[key])}×</strong>${lost ? `<small>−${formatNumber(lost)} verloren</small>` : ""}</div>`;
  }).join("") : '<p>Keine Einheiten eingesetzt.</p>'}</section>`;
}
function battleVisualMarkup(report) {
  if (!report.attackerFleet || !report.defenderFleet || !report.defenses) return "";
  const sum = values => Object.values(values || {}).reduce((n,v)=>n+Math.max(0,Number(v)||0),0);
  const attackers = sum(report.attackerFleet), defenders = sum(report.defenderFleet)+sum(report.defenses);
  const attackerLost = sum(report.losses), defenderLost = sum(report.defenderShipLosses)+sum(report.defenseLosses);
  const bar = (name,total,lost,icon) => {
    const remaining = Math.max(0,total-lost), percent = total ? remaining/total*100 : 0;
    return `<div class="battle-side"><span class="battle-ship" aria-hidden="true">${icon}</span><strong>${name}</strong><span>${formatNumber(remaining)} / ${formatNumber(total)} Einheiten verblieben</span><div class="battle-health" role="meter" aria-label="${name}: verbliebene Einheiten" aria-valuemin="0" aria-valuemax="${Math.max(1,total)}" aria-valuenow="${remaining}"><i style="--remaining:${percent}%"></i></div><small>${formatNumber(lost)} verloren</small></div>`;
  };
  return `<section class="battle-visual" aria-label="Visuelle Kampfzusammenfassung">${bar("Angreifer",attackers,attackerLost,"➤") }<span class="battle-impact" aria-hidden="true">✦</span>${bar("Verteidiger inklusive Abwehr",defenders,defenderLost,"◀")}<p>Visualisierung des Ergebnisses · Einheitenzahlen, keine simulierten Kampfrunden.</p></section>`;
}
function combatArchiveMarkup(report) {
  const loot = Object.entries(report.loot || {}).filter(([, value]) => value).map(([key, value]) => `${resourceIconMarkup(key, "resource-icon--inline")} ${formatNumber(value)}`).join(" · ") || "keine";
  const complete = report.attackerFleet && report.defenderFleet && report.defenses;
  const bonuses = report.combatBonuses;
  return `<article class="mail-card combat-archive"><div class="mail-card-head"><span class="badge">KAMPF · ${report.won ? "SIEG" : "VERLUST"}</span><time>${formatDateTime(report.at)}</time></div><h3>${escapeHtml(report.side === "attacker" ? "Raubzug gegen" : "Angriff von")} ${escapeHtml(report.opponent)}</h3>${battleVisualMarkup(report)}<div class="combat-power"><span>Angriff <strong>${formatNumber(report.attackPower)}</strong></span><span>Abwehr <strong>${formatNumber(report.defensePower)}</strong></span>${report.capacity !== undefined ? `<span>Frachtraum der Überlebenden <strong>${formatNumber(report.capacity)}</strong></span>` : ""}</div>${complete ? `<div class="combat-rosters">${combatRosterMarkup("Angreifende Flotte", report.attackerFleet, FLEET, report.losses)}${combatRosterMarkup("Verteidigende Flotte", report.defenderFleet, FLEET, report.defenderShipLosses)}${combatRosterMarkup("Planetare Abwehr", report.defenses, DEFENSE, report.defenseLosses)}</div>${bonuses ? `<div class="combat-bonuses"><h4>Technik & Anlagen</h4><span>Angreifer-Avionik ${formatNumber(bonuses.attackerAvionics || 0)}</span><span>Verteidiger-Avionik ${formatNumber(bonuses.defenderAvionics || 0)}</span><span>Kommandozentrale ${formatNumber(bonuses.commandCenter || 0)}</span><span>Orbitalwerft ${formatNumber(bonuses.shipyard || 0)}</span></div>` : ""}` : '<p class="combat-legacy">Bei diesem älteren Kampf wurde die genaue Aufstellung noch nicht gespeichert.</p>'}<p>${report.side === "defender" ? "Entwendete Rohstoffe" : "Beute"}: ${loot}</p>${report.debrisCreated ? `<p>Neues Trümmerfeld: ${formatNumber(report.debrisCreated.metal)} Metall · ${formatNumber(report.debrisCreated.crystal)} Kristall. Mit Recyclern im Sonnensystem bergen.</p>` : ""}<p>Angreiferverluste: ${escapeHtml(report.attackerLosses || "keine")}</p><p>Verteidiger-Flottenverluste: ${escapeHtml(report.defenderFleetLossText || (report.defenderShipLosses ? "keine" : "für ältere Berichte nicht erfasst"))}</p><p>Verlorene Abwehr: ${escapeHtml(report.defenseLossSummary || "keine")}</p>${report.capacity !== undefined ? '<small>Bei Sieg werden bis zu 90 % der zum Einschlag vorhandenen Rohstoffe erbeutet – begrenzt durch den Frachtraum der überlebenden Angriffsflotte.</small>' : ""}</article>`;
}
function mailboxEntries() {
  return [
    ...state.messages.map(item => ({kind:item.direction === "inbound" ? (item.admin ? "admin" : "mail") : "sent", id:item.id, at:item.at, title:item.subject, from:item.direction === "inbound" ? item.sender : item.recipient, preview:item.body, item})),
    ...state.spyReports.map(item => ({kind:"spy", id:item.id || item.createdAt, at:item.createdAt, title:(item.side === "defender" ? "Spionagealarm · " : "Spionagebericht · ") + item.signature, from:item.side === "defender" ? (item.attackerName || "Unbekannte Signatur") : (item.owner || "Aufklärung"), preview:item.side === "defender" ? `${item.probes} Sonden erkannt · ${item.intercepted} abgefangen` : "Detailstufe " + item.intelligence + "/5 · " + (item.world ? item.world.fields + " Baufelder" : "Weltparameter verborgen"), item})),
    ...state.combatReports.map(item => ({kind:"combat", id:item.id || item.at, at:item.at, title:"Kampfbericht · " + (item.won ? "Sieg" : "Verlust"), from:item.opponent, preview:"Angriff " + formatNumber(item.attackPower) + " · Abwehr " + formatNumber(item.defensePower), item}))
  ].map(entry => ({...entry, key:entry.kind + ":" + entry.id, unread:entry.kind !== "sent" && !entry.item.read && !state.readReports.includes(entry.kind + ":" + entry.id)})).sort((a,b)=>b.at-a.at);
}
function filteredMailboxEntries() {
  const query = mailboxSearch.toLocaleLowerCase(locale());
  return mailboxEntries().filter(entry => {
    const archived = state.archivedReports.includes(entry.key);
    const folder = mailboxFilter === "archive" ? archived : !archived && (mailboxFilter === "all" || (mailboxFilter === "unread" ? entry.unread : entry.kind === mailboxFilter));
    return folder && (!query || [entry.title,entry.from,entry.preview].join(" ").toLocaleLowerCase(locale()).includes(query));
  });
}
function applyMailboxAction(action) {
  const visible = filteredMailboxEntries();
  if (action === "select") {
    const allSelected = visible.length && visible.every(entry=>mailboxSelection.has(entry.key));
    mailboxSelection = new Set(allSelected ? [] : visible.map(entry=>entry.key));
    render(); return;
  }
  if (isSaving || actionBusy) return toast("Speicherung läuft – bitte gleich erneut versuchen.");
  const selected = visible.filter(entry=>mailboxSelection.has(entry.key));
  if (!selected.length) return toast("Bitte zuerst Nachrichten auswählen.");
  const archived = new Set(state.archivedReports);
  const read = new Set(state.readReports);
  for (const entry of selected) {
    if (action === "read") { entry.item.read = true; read.add(entry.key); }
    if (action === "archive") archived.add(entry.key);
    if (action === "restore") archived.delete(entry.key);
  }
  const existing = new Set(mailboxEntries().map(entry=>entry.key));
  state.archivedReports = [...archived].filter(key=>existing.has(key));
  state.readReports = [...read].slice(-240);
  mailboxSelection.clear();
  if (action !== "read") selectedMailboxEntry = null;
  render(); save({quiet:true});
}
function messagesView() {
  const all = mailboxEntries();
  const entries = filteredMailboxEntries();
  const selected = entries.find(entry => entry.key === selectedMailboxEntry);
  const labels = {all:"Alle", unread:"Ungelesen", mail:"Posteingang", sent:"Gesendet", spy:"Spionage", combat:"Kampf", admin:"Admin", archive:"Archiv"};
  let detail = '<div class="empty-state"><strong>Nachricht auswählen</strong>Klicke links auf eine Mail, um den vollständigen Bericht zu lesen.</div>';
  if (selected) {
    const item = selected.item;
    detail = ["mail","sent","admin"].includes(selected.kind) ? mailboxMessageMarkup(item) : selected.kind === "spy" ? spyArchiveMarkup(item) + (item.side === "defender" ? "" : reportSection("Flotte",item.ships,SHIPS) + reportSection("Infrastruktur",item.buildings,BUILDINGS) + reportSection("Forschung",item.research,RESEARCH) + reportSection("Planetare Abwehr",item.defenses,DEFENSE)) : combatArchiveMarkup(item);
  }
  return `<section class="view-heading"><div><span class="eyebrow">KOMMANDOKANAL</span><h1>Postfach</h1><p>Nur Direktnachrichten, Spionage- und Kampfberichte sowie Nachrichten vom Admin.</p></div><span class="sector-label">${all.filter(e=>e.unread).length} UNGELESEN</span></section>
  <div class="mailbox-filters">${Object.entries(labels).map(([key,label])=>`<button class="secondary-button ${mailboxFilter===key?"active":""}" data-mail-filter="${key}">${label}</button>`).join("")}</div>
  <form id="mailbox-search-form" class="mailbox-search"><input id="mailbox-search" type="search" aria-label="Nachrichten durchsuchen" placeholder="Betreff, Absender oder Text …" value="${escapeHtml(mailboxSearchDraft)}"><button class="primary-button" type="submit">Suchen</button><button class="secondary-button" type="button" data-mail-clear>Zurücksetzen</button></form>
  <div class="mailbox-tools"><button class="secondary-button" data-mail-bulk="select">Alle / keine auswählen</button><button class="secondary-button" data-mail-bulk="read">Als gelesen markieren</button><button class="secondary-button" data-mail-bulk="${mailboxFilter === "archive" ? "restore" : "archive"}">${mailboxFilter === "archive" ? "Zurück ins Postfach" : "Archivieren"}</button><span><b id="mailbox-selected">${mailboxSelection.size}</b> ausgewählt · ${entries.length} Treffer</span></div>
  <section class="mailbox-shell"><aside class="mailbox-list">${entries.map(entry=>`<div class="mail-list-item"><input type="checkbox" aria-label="${escapeHtml(entry.title)} auswählen" data-mail-select="${escapeHtml(entry.key)}" ${mailboxSelection.has(entry.key)?"checked":""}><button class="mail-row ${entry.unread?"unread":""} ${entry.key===selectedMailboxEntry?"selected":""}" data-mail-entry="${escapeHtml(entry.key)}"><span class="badge">${labels[entry.kind]}</span><time>${formatDateTime(entry.at)}</time><strong>${escapeHtml(entry.title)}</strong><small>${escapeHtml(entry.from || "System")} · ${escapeHtml(String(entry.preview || "").slice(0,110))}</small></button></div>`).join("") || '<div class="empty-state">Keine Nachrichten in diesem Ordner.</div>'}</aside><section class="panel mailbox-reading"><div class="panel-inner">${detail}</div></section></section>
  <details class="panel compose-panel" ${messageRecipient?"open":""}><summary>✉ Neue Nachricht schreiben</summary><div class="panel-inner"><form id="message-compose" class="message-compose"><label>Empfänger<input name="recipient" required maxlength="20" value="${escapeHtml(messageRecipient)}" placeholder="Kommandantenname"></label><label>Betreff<input name="subject" required maxlength="72" value="${escapeHtml(messageSubject)}" placeholder="Betreff"></label><label>Nachricht<textarea name="body" required maxlength="1200" rows="5"></textarea></label><button class="primary-button" type="submit">Nachricht senden</button></form></div></details>`;
}
function playersView() {
  return `<section class="view-heading"><div><span class="eyebrow">KOMMANDANTENNETZ</span><h1>Spielersuche</h1><p>Finde einen Kommandanten und eröffne einen privaten Direktkanal. Der Empfänger erhält eine Meldung im eigenen Postfach.</p></div><span class="sector-label">${playerSearchResults.length} TREFFER</span></section><section class="panel"><div class="panel-inner"><form id="player-search-form" class="player-search" novalidate><input name="query" maxlength="20" placeholder="Kommandantenname suchen"><button class="primary-button" type="button" data-player-search>Spieler suchen</button></form></div></section><section class="archive-section"><div class="panel-title"><h2>Gefundene Kommandanten</h2><span>ONLINE-DATENBANK</span></div><div class="mail-grid">${playerSearchResults.map((player) => `<article class="mail-card"><span class="badge">${player.self ? "DEIN ACCOUNT" : "KOMMANDANT"}</span><h3>${escapeHtml(player.username)}</h3><p>${formatNumber(player.score)} Punkte · ${player.planets} Planet${player.planets === 1 ? "" : "en"}</p><div class="player-actions"><button class="primary-button" data-message-player="${escapeHtml(player.username)}">Nachricht schreiben</button>${canGrantTestResources ? `<button class="secondary-button" data-test-grant="${escapeHtml(player.username)}">50.000 je Ressource senden</button><button class="secondary-button" data-test-boost="${escapeHtml(player.username)}">1 Std. Bauboost · −95 %</button>` : ""}</div></article>`).join("") || `<div class="empty-state"><strong>Suche starten</strong>Gib mindestens drei Zeichen des Kommandantennamens ein.</div>`}</div></section>`;
}
async function grantBuildBoost(username) {
  if (!canGrantTestResources || actionBusy) return;
  actionBusy = true;
  try {
    const response = await fetch("/api/test/grant-boost", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username})});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Boost fehlgeschlagen.");
    if(result.state){state=result.state;ensureStateShape();render();}
    toast("Bauboost für " + result.username + " aktiviert: 60 Minuten, 20-faches Bautempo.");
  } catch(error) { toast(error.message,true); }
  finally { actionBusy = false; }
}
async function grantTestResources(username) {
  if (!canGrantTestResources || actionBusy) return;
  actionBusy = true;
  try {
    const response = await fetch("/api/test/grant-resources", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ username }) });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Testlieferung fehlgeschlagen.");
    if(payload.state){state=payload.state;ensureStateShape();}
    toast(`50.000 Metall, Kristall und Tritium an ${payload.username} gesendet.`);
  } catch (error) { toast(error.message || "Testlieferung fehlgeschlagen.", true);
  } finally { actionBusy = false; render(); }
}
async function renamePlanet(planetId) {
  const planet = state.planets.find((entry) => entry.id === planetId);
  if (!planet || actionBusy || isSaving) return;
  const name = window.prompt("Neuer Planetenname (3–28 Zeichen)", planet.name)?.trim();
  if (!name || name === planet.name) return;
  actionBusy = true;
  try {
    if (!await save({ quiet: true })) return;
    const response = await fetch("/api/planets/rename", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ planetId, name }) });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Umbenennen fehlgeschlagen.");
    state = payload.state;
    ensureStateShape();
    toast(`Planet heißt jetzt ${state.planets.find((entry) => entry.id === planetId)?.name || name}.`);
  } catch (error) { toast(error.message || "Umbenennen fehlgeschlagen.", true);
  } finally { actionBusy = false; render(); }
}
function logView() {
  return `<section class="view-heading"><div><span class="eyebrow">EREIGNISSPEICHER</span><h1>Flugdaten und Industrieprotokoll.</h1><p>Die jüngsten achtzig Ereignisse bleiben im serverseitigen Spielstand erhalten.</p></div><span class="sector-label">${state.log.length} EINTRÄGE</span></section><section class="log-list">${state.log.map((entry) => `<article class="log-row ${escapeHtml(entry.type)}"><time>${new Date(entry.at).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</time><span>${escapeHtml(entry.text)}</span></article>`).join("")}</section>`;
}
async function searchPlayers(query) {
  try {
    const response = await fetch(`/api/players?q=${encodeURIComponent(query)}`, { credentials: "same-origin" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Spielersuche nicht verfügbar.");
    playerSearchResults = payload.players || [];
    render();
  } catch (error) { toast(error.message || "Spielersuche nicht verfügbar.", true); }
}
async function sendPlayerMessage(form) {
  if (actionBusy) return;
  const formData = new FormData(form);
  const recipient = String(formData.get("recipient") || "").trim();
  const subject = String(formData.get("subject") || "").trim();
  const body = String(formData.get("body") || "").trim();
  if (!recipient || !subject || !body) return;
  actionBusy = true;
  try {
    if (!await save({ quiet: true })) return;
    const response = await fetch("/api/messages", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ recipient, subject, body }) });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Nachricht konnte nicht gesendet werden.");
    state = payload.state;
    ensureStateShape();
    messageRecipient = "";
    messageSubject = "";
    messageBody = "";
    toast(`Nachricht an ${recipient} gesendet.`);
    render();
  } catch (error) { toast(error.message || "Nachricht konnte nicht gesendet werden.", true);
  } finally { actionBusy = false; }
}
function render({ live = false } = {}) {
  if (!state) return;
  if (live && (document.activeElement?.matches("input, textarea, select, [contenteditable='true']") || window.getSelection?.().toString())) {
    resourceTicker();
    return;
  }
  setProtectedTexts([state.commander,...state.planets.map(p=>p.name),...galaxyIntel.flatMap(system=>system.slots.flatMap(slot=>[slot.name,slot.owner])),...playerSearchResults.map(player=>player.username)]);
  document.documentElement.dataset.planetSkin = progression(state).skin;
  lastFullRender = Date.now();
  resourceTicker();
  $("#commander-name").textContent = state.commander;
  const planetSwitch = $("#planet-switch");
  if (document.activeElement !== planetSwitch) planetSwitch.innerHTML = state.planets.map(planet => `<option value="${escapeHtml(planet.id)}" ${planet.id === activePlanet().id ? "selected" : ""}>${escapeHtml(planet.name)}</option>`).join("");
  $(".planet-card strong").textContent = activePlanet().name;
  $(".planet-card .eyebrow").textContent = activePlanet().homeworld ? "HEIMATWELT" : "KOLONIE";
  $(".planet-card span:not(.eyebrow)").textContent = activePlanet().coordinates;
  $$("#nav button").forEach((button) => button.classList.toggle("active", button.dataset.view === activeView));
  if ($("#mobile-section")) $("#mobile-section").value = activeView;
  const views = { overview: overviewView, buildings: buildingsView, research: researchView, career: careerView, shipyard: shipyardView, defense: defenseView, galaxy: galaxyView, events: eventsView, messages: messagesView, feedback: feedbackView, players: playersView, log: logView, economy: economyWithHistoryView, imperium: imperiumView, alliance: allianceView, market: marketView, profile: profileView, goals: goalsView, fleets: fleetsView, simulator: simulatorView, ranking: rankingView, statistics: statisticsView, techtree: techtreeView, help: helpView };
  const dailyExpanded = Boolean(content.querySelector(".daily-progress")?.open);
  const nextContent = (state.buildBoostUntil > Date.now() ? `<div class="boost-banner">⚡ Bauboost aktiv · ${formatDuration(state.buildBoostUntil - Date.now())} · 20× Tempo für Gebäude, Forschung und Schiffe</div>` : "") + views[activeView]();
  if (live) patchLiveContent(content, nextContent);
  else content.innerHTML = nextContent;
  const dailyPanel = content.querySelector(".daily-progress");
  if (dailyPanel) dailyPanel.open = dailyExpanded;
  if (lastAnimatedView !== activeView) {
    content.classList.remove("view-enter");
    void content.offsetWidth;
    content.classList.add("view-enter");
    lastAnimatedView = activeView;
  }
  if (liveCompletions) {
    const count = liveCompletions; liveCompletions = 0;
    $("#app").classList.remove("order-finished");
    void $("#app").offsetWidth;
    $("#app").classList.add("order-finished");
    toast(`${count} Auftrag${count === 1 ? "" : "e"} abgeschlossen.`);
  }
  if (state.planets.length > 1 && !content.querySelector(".mobile-planet-nav")) content.insertAdjacentHTML("afterbegin",`<nav class="mobile-planet-nav" aria-label="Planeten durchblättern"><button class="secondary-button" data-planet-step="-1" aria-label="Vorheriger Planet">←</button><span><strong>${escapeHtml(activePlanet().name)}</strong><small>Wischen zum Planetenwechsel</small></span><button class="secondary-button" data-planet-step="1" aria-label="Nächster Planet">→</button></nav>`);
  const messageField = content.querySelector('#message-compose textarea[name="body"]');
  if (messageField) messageField.value = messageBody;
  const unreadCount = mailboxEntries().filter(entry => entry.unread).length;
  const messageNav = document.querySelector('#nav [data-view="messages"]');
  if (messageNav) messageNav.innerHTML = `<span>✉</span> Nachrichten${unreadCount ? ` (${unreadCount})` : ""}`;
  if (IS_DEMO) {
    renderDemoBanner();
    content.querySelectorAll("[data-mission],[data-colonize],[data-spy-target],[data-raid-target],[data-start-transfer]").forEach(button => button.disabled = true);
  }
  translateDOM();
}

let demoOrderTracked = false;

function renderDemoBanner() {
  let banner = content.querySelector(".demo-banner");
  if (!banner) {
    banner = document.createElement("section");
    banner.className = "demo-banner";
    content.prepend(banner);
  }
  const stage = demoOrderTracked ? "ordered" : "start";
  if (banner.dataset.stage === stage) return;
  banner.dataset.stage = stage;
  banner.innerHTML = demoOrderTracked
    ? '<strong>Erster Demo-Auftrag erteilt</strong><span>Teste weiter oder starte mit einem kostenlosen Account deine eigene Kolonie. Dein Demo-Fortschritt wird nicht übertragen.</span><a class="primary-button" href="/?from=demo#gate-title">Eigene Kolonie gründen →</a><a href="https://github.com/Freddy3214/Orbital2/issues/7">Feedback zur Demo →</a>'
    : '<strong>DEMO · Beispielimperium</strong><span>Baue, forsche und teste die Werft. Das Beispiel wird beim Neuladen zurückgesetzt.</span><button type="button" class="secondary-button" data-view-jump="buildings" data-focus-entity="metalMine">Erste Mine ausbauen →</button><a href="/?from=demo#gate-title">Eigenes Imperium starten →</a>';
}

function recordDemoOrder() {
  if (!IS_DEMO || demoOrderTracked) return;
  demoOrderTracked = true;
  window.orbitalTrack?.("demo_order");
}

function startBuilding(key, amount = 1) {
  synchronize();
  const config = BUILDINGS[key];
  let added = 0;
  for (let index = 0; index < amount && buildingQueue().length < QUEUE_LIMIT; index += 1) {
    const projected = projectedBuildingState();
    const targetLevel = projected.buildings[key] + 1;
    if (targetLevel > LEVEL_CAP) break;
    const requirements = config.requires ? config.requires(projected) : [];
    const cost = getCost(config, targetLevel);
    if (requirements.some((item) => !item.ok) || !hasResources(cost) || !hasFreeFields(config, key)) break;
    pay(cost);
    buildingQueue().push({ key, targetLevel, cost, fieldCost: 1, queuedAt: Date.now() });
    added += 1;
  }
  if (!added) return;
  recordDemoOrder();
  activateNextBuilding(Date.now());
  const plural = added > 1 ? ` (${added} Ausbauten)` : "";
  addLog("system", `${config.name} in die Baureihe aufgenommen${plural}.`);
  toast(`${config.name}: ${added} Auftrag${added > 1 ? "e" : ""} in der Baureihe.`);
  render();
  save({ quiet: true });
}
function cancelBuilding(index) {
  synchronize();
  const queue = buildingQueue();
  const item = queue[index];
  if (!item) return;
  const config = BUILDINGS[item.key];
  for (const resource of Object.keys(RESOURCE_LABELS)) state.resources[resource] = Math.max(0, state.resources[resource] + Number(item.cost?.[resource] || 0));
  queue.splice(index, 1);
  let nextLevel = planetBuildings()[item.key] || 0;
  for (const pending of queue.filter(order => order.key === item.key)) {
    pending.targetLevel = ++nextLevel;
    const correctedCost = getCost(config,pending.targetLevel);
    for (const resource of Object.keys(RESOURCE_LABELS)) state.resources[resource] += Math.max(0,(pending.cost?.[resource] || 0) - (correctedCost[resource] || 0));
    pending.cost = correctedCost;
  }
  if (index === 0) activateNextBuilding(Date.now());
  addLog("system", `${config.name} auf Stufe ${item.targetLevel} abgebrochen. Volle Kosten erstattet.`);
  toast(`${config.name} abgebrochen · volle Kosten zurückerstattet.`);
  render();
  save({ quiet: true });
}
function startResearch(key) {
  synchronize();
  const config = RESEARCH[key];
  const level = projectedResearchLevel(key);
  if (level >= LEVEL_CAP) return;
  const requirements = config.requires(planetState());
  const cost = getCost(config, level + 1);
  if (researchOrders().length >= QUEUE_LIMIT || requirements.some((item) => !item.ok) || !hasResources(cost)) return;
  pay(cost);
  const startedAt = Date.now();
  state.queues.researchWaiting.push({ key, targetLevel: level + 1, cost, planetId: activePlanet().id });
  activateNextOrders(startedAt);
  recordDemoOrder();
  addLog("system", `${config.name} auf Stufe ${level + 1} angestoßen.`);
  toast(`${config.name} wird erforscht.`);
  render();
  save({ quiet: true });
}
function startShip(key) {
  synchronize();
  const ship = SHIPS[key];
  if (shipOrders().length >= QUEUE_LIMIT || ship.requires(planetState()).some((item) => !item.ok) || !hasResources(ship.cost)) return;
  pay(ship.cost);
  const startedAt = Date.now();
  activePlanet().shipWaiting ??= [];
  activePlanet().shipWaiting.push({ key, amount: 1, cost: ship.cost, planetId: activePlanet().id });
  activateNextOrders(startedAt);
  recordDemoOrder();
  addLog("system", `${ship.name} in der Orbitalwerft in Auftrag gegeben.`);
  toast(`${ship.name} wird montiert.`);
  render();
  save({ quiet: true });
}
function startMission(targetId) {
  synchronize();
  const target = MISSIONS[targetId];
  const useInterceptor = target.defense >= 45;
  const selectedShip = target.colonization ? "colonyShip" : useInterceptor ? "interceptor" : state.ships.cargoDrone > 0 ? "cargoDrone" : "interceptor";
  if (!state.ships[selectedShip] || state.missions.length >= 2) return;
  const fuel = expeditionFuel(target);
  if (state.resources.tritium < fuel) return toast("Nicht genügend Tritium für diesen Einsatz.",true);
  state.resources.tritium -= fuel;
  state.ships[selectedShip] -= 1;
  const drive = 1 + state.research.combustionDrive * .12;
  const speed = worldSpeedAt();
  const duration = Math.max(speed === 1 ? 0 : 30_000, Math.round((target.minutes * 60_000) / (drive * speed)));
  const departedAt = Date.now();
  state.missions.push({ id: `${targetId}-${departedAt}`, targetId, departedAt, arrivesAt: departedAt + duration, duration, fuel, phase: "outgoing", fleet: { cargoDrone: selectedShip === "cargoDrone" ? 1 : 0, interceptor: selectedShip === "interceptor" ? 1 : 0, colonyShip: selectedShip === "colonyShip" ? 1 : 0 } });
  addLog("mission", `${SHIPS[selectedShip].name} nach ${target.name} entsandt.`);
  toast(`Flotte auf Kurs: ${target.name}.`);
  render();
  save({ quiet: true });
}
function startTransfer() {
  if (actionBusy || isSaving) return toast("Speicherung läuft – bitte gleich erneut versuchen.");
  synchronize();
  const destinationId = transferDraft.destination;
  const destination = state.planets.find(planet => planet.id === destinationId);
  const fleet = Object.fromEntries(Object.entries(transferSelection).filter(([key, count]) => ["cargoDrone","smallTransport","mediumTransport","largeTransport"].includes(key) && Number.isSafeInteger(count) && count > 0));
  const capacity = fleetCapacity(fleet,state.career?.path);
  const cargo = Object.fromEntries(Object.keys(RESOURCE_LABELS).map(key => [key, Math.max(0, Math.floor(Number(transferDraft[key]) || 0))]));
  const total = Object.values(cargo).reduce((sum, value) => sum + value, 0);
  if (!destination || destination.id === activePlanet().id || !Number.isSafeInteger(total) || !capacity || !total) return toast("Wähle Transporter, Zielwelt und Fracht.", true);
  if (total > capacity) return toast(`Fracht überschreitet die Kapazität von ${formatNumber(capacity)}.`, true);
  if (Object.keys(cargo).some(key => cargo[key] > (state.resources[key] || 0))) return toast("Nicht genügend Rohstoffe auf der Startwelt.", true);
  for (const [key, count] of Object.entries(fleet)) if (count > (state.ships[key] || 0)) return toast("Ein gewählter Transporter ist nicht verfügbar.", true);
  const fuel = transferPlan().fuel;
  if (cargo.tritium + fuel > state.resources.tritium) return toast("Nicht genügend Tritium für Fracht und Treibstoff.",true);
  state.resources.tritium -= fuel;
  for (const key of Object.keys(cargo)) state.resources[key] -= cargo[key];
  for (const [key, count] of Object.entries(fleet)) state.ships[key] -= count;
  const sourcePos = activePlanet().position, targetPos = destination.position;
  const distance = sourcePos && targetPos ? Math.hypot(sourcePos.x-targetPos.x,sourcePos.y-targetPos.y) : 5;
  const duration = transferDuration(distance);
  const departedAt = Date.now();
  state.missions.push({ id:`transport-${departedAt}`, kind:"transport", sourcePlanetId:activePlanet().id, destinationPlanetId:destination.id, departedAt, arrivesAt:departedAt + duration, duration, phase:"outgoing", fleet, cargo, fuel });
  addLog("mission", `Konvoi nach ${destination.name} gestartet.`);
  toast(`Konvoi nach ${destination.name} unterwegs.`);
  transferSelection = {};
  transferStep = 1;
  transferDraft = {destination:"",metal:0,crystal:0,tritium:0};
  render(); save({ quiet:true });
}
function pay(cost) { for (const resource of Object.keys(RESOURCE_LABELS)) state.resources[resource] = Math.max(0, state.resources[resource] - (cost[resource] || 0)); recordEconomy(state,"spent",cost); }
function toast(message, error = false) {
  const element = document.createElement("div");
  element.className = `toast${error ? " error" : ""}`;
  element.textContent = translateText(message);
  $("#toast-region").append(element);
  setTimeout(() => element.remove(), 3600);
}

$("#nav").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-view]");
  if (!button) return;
  activeView = button.dataset.view;
  render();
  content.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (["overview", "ranking"].includes(activeView)) fetchLeaderboard();
  if (activeView==="ranking" && rankingMode==="alliances") fetchAllianceRanking();
  if (activeView === "galaxy") fetchGalaxy({ force: true });
  if (activeView === "events") fetchEvents({ force: true });
  if (communityViews.includes(activeView)) fetchCommunity(true);
});
content.addEventListener("input", event => {
  handleCommunityInput(event);
  if (event.target.id === "feedback-body") feedbackDraft = event.target.value;
  if (event.target.closest("#message-compose")) {
    if (event.target.name === "recipient") messageRecipient = event.target.value;
    if (event.target.name === "subject") messageSubject = event.target.value;
    if (event.target.name === "body") messageBody = event.target.value;
  }
  if (event.target.dataset.fleetKey) raidSelection[event.target.dataset.fleetKey] = Math.max(0,Math.min(Number(event.target.max),Math.floor(Number(event.target.value)||0)));
  if (event.target.dataset.transferFleet) {
    transferSelection[event.target.dataset.transferFleet] = Math.max(0, Math.min(Number(event.target.max), Math.floor(Number(event.target.value) || 0)));
    const capacity = fleetCapacity(transferSelection,state.career?.path);
    $("#transfer-capacity").textContent = formatNumber(capacity);
    const start = $("[data-start-transfer]");
    if (start) start.disabled = !capacity;
  }
  if (event.target.dataset.transferResource) {
    transferDraft[event.target.dataset.transferResource] = Math.max(0,Math.floor(Number(event.target.value)||0));
    const loaded = $("#transfer-loaded");
    if (loaded) loaded.textContent = formatNumber(transferPlan().total);
  }
  if (event.target.id === "mailbox-search") mailboxSearchDraft = event.target.value;
  if (event.target.id === "report-rescan-probes") {
    const probes = Number(event.target.value);
    const cooldown = Date.now() - (state.lastSpyAt || 0) < 15000;
    const button = $("[data-rescan-target]", content);
    if (button) button.disabled = !Number.isInteger(probes) || probes < 1 || probes > 12 || probes > (state.ships.spyProbe || 0) || cooldown || actionBusy;
  }
  if (event.target.dataset.mailSelect) {
    if (event.target.checked) mailboxSelection.add(event.target.dataset.mailSelect);
    else mailboxSelection.delete(event.target.dataset.mailSelect);
    const count = $("#mailbox-selected");
    if (count) count.textContent = mailboxSelection.size;
  }
  if (event.target.id === "transfer-destination") transferDraft.destination = event.target.value;
});
content.addEventListener("change", event => {
  handleCommunityChange(event);
  const key = event.target.dataset.productionLoad;
  if (!key || !Object.hasOwn(RESOURCE_LABELS, key)) return;
  if (IS_DEMO || isSaving || actionBusy) { render(); return; }
  synchronize();
  activePlanet().productionLoad[key] = Math.max(0, Math.min(100, Math.floor(Number(event.target.value) / 10) * 10));
  render();
  save({ quiet: true });
});
content.addEventListener("submit", event => {
  if (IS_DEMO) { event.preventDefault(); toast("Für diese Aktion brauchst du einen Account."); return; }
  if (handleCommunitySubmit(event)) return;
  if (event.target.id === "feedback-form") { event.preventDefault(); submitFeedback(event.target); return; }
  if (event.target.id === "mailbox-search-form") { event.preventDefault(); mailboxSearch = mailboxSearchDraft.trim(); mailboxSelection.clear(); render(); }
  if (event.target.id === "message-compose") { event.preventDefault(); sendPlayerMessage(event.target); }
  if (event.target.id === "player-search-form") { event.preventDefault(); const query = String(new FormData(event.target).get("query") || "").trim(); if (query.length < 3) { toast("Bitte mindestens drei Zeichen eingeben.", true); return; } searchPlayers(query); }
});
content.addEventListener("pointerdown", event => {
  const map = event.target.closest(".universe-map");
  if (!map || event.button !== 0) return;
  mapGesture = { x:event.clientX,y:event.clientY,offset:{...galaxyOffset},size:map.getBoundingClientRect().width,moved:false };
});
content.addEventListener("pointermove", event => {
  if (!mapGesture) return;
  const dx=event.clientX-mapGesture.x, dy=event.clientY-mapGesture.y;
  if (Math.hypot(dx,dy)<5 && !mapGesture.moved) return;
  mapGesture.moved = true;
  content.setPointerCapture(event.pointerId);
  galaxyOffset = {x:Math.max(-galaxySpan,Math.min(galaxySpan,mapGesture.offset.x-dx/mapGesture.size*galaxySpan/galaxyZoom)),y:Math.max(-galaxySpan,Math.min(galaxySpan,mapGesture.offset.y-dy/mapGesture.size*galaxySpan/galaxyZoom))};
  render();
});
const finishMapGesture = event => {
  if (!mapGesture) return;
  if (mapGesture.moved) suppressMapClickUntil=Date.now()+300;
  mapGesture=null;
  if (content.hasPointerCapture(event.pointerId)) content.releasePointerCapture(event.pointerId);
};
content.addEventListener("pointerup",finishMapGesture);
content.addEventListener("pointercancel",finishMapGesture);
content.addEventListener("pointerleave",event=>{ if(mapGesture && !mapGesture.moved) mapGesture=null; });
content.addEventListener("wheel", event => {
  const map=event.target.closest(".universe-map");
  if (!map) return;
  event.preventDefault();
  const rect=map.getBoundingClientRect(), oldSize=galaxySpan/galaxyZoom;
  galaxyZoom=Math.max(.5,Math.min(5,galaxyZoom*(event.deltaY>0?.85:1.18)));
  const diff=oldSize-galaxySpan/galaxyZoom;
  galaxyOffset.x+=((event.clientX-rect.left)/rect.width-.5)*diff;
  galaxyOffset.y+=((event.clientY-rect.top)/rect.height-.5)*diff;
  render();
},{passive:false});
content.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  if (button.dataset.rankingMode) {
    rankingMode=button.dataset.rankingMode;
    render();
    if (rankingMode==="alliances") fetchAllianceRanking(true);
    else fetchLeaderboard();
    return;
  }
  if (handleCommunityClick(event)) return;
  if (IS_DEMO && !Object.keys(button.dataset).some(key => DEMO_ACTIONS.has(key))) {
    toast("Für diese Aktion brauchst du einen Account.");
    return;
  }
  if (button.dataset.eventHarvest) { launchGalaxyEvent("harvest", button.dataset.eventHarvest); return; }
  if (button.dataset.eventBoss) { launchGalaxyEvent("boss", button.dataset.eventBoss); return; }
  if (button.dataset.playerSearch !== undefined) {
    const query = String(new FormData(button.closest("form")).get("query") || "").trim();
    if (query.length < 3) { toast("Bitte mindestens drei Zeichen eingeben.", true); return; }
    searchPlayers(query);
    return;
  }
  if (button.dataset.simReset !== undefined) { simulationDraft = null; simulationSource = null; render(); return; }
  if (button.dataset.simReport !== undefined) { simulateSpyReport(button.dataset.simReport); return; }
  if (button.dataset.simulate !== undefined) {
    const draft = { attackerFleet:{}, defenderFleet:{}, defenses:{} };
    content.querySelectorAll("[data-sim-key]").forEach(input => {
      const amount = Math.max(0, Math.min(1000000, Math.floor(Number(input.value) || 0)));
      if (input.dataset.simSide) draft[input.dataset.simSide][input.dataset.simKey] = amount;
      else draft[input.dataset.simKey] = amount;
    });
    draft.attackerCareer = $("#sim-attacker-career",content)?.value || null;
    simulationDraft = draft; render(); return;
  }
  if (button.dataset.messagePlayer) {
    messageRecipient = button.dataset.messagePlayer;
    messageSubject = "";
    activeView = "messages";
    render();
    return;
  }
  if (button.dataset.mailFilter) { mailboxFilter = button.dataset.mailFilter; mailboxSelection.clear(); render(); return; }
  if (button.dataset.mailBulk) { applyMailboxAction(button.dataset.mailBulk); return; }
  if (button.dataset.mailClear !== undefined) { mailboxSearch = ""; mailboxSearchDraft = ""; mailboxSelection.clear(); render(); return; }
  if (button.dataset.openMessages !== undefined) { activeView = "messages"; mailboxFilter = "unread"; selectedMailboxEntry = null; render(); return; }
  if (button.dataset.viewJump) {
    activeView = button.dataset.viewJump;
    render();
    if (button.dataset.focusEntity) content.querySelector(`.entity-card--${button.dataset.focusEntity}`)?.scrollIntoView({ block: "center", behavior: "instant" });
    if (activeView === "galaxy") fetchGalaxy({force:true});
    if (activeView === "events") fetchEvents({force:true});
    if (communityViews.includes(activeView)) fetchCommunity(true);
    return;
  }
  if (button.dataset.openSpyTarget) { openSpyTarget(button.dataset.openSpyTarget); return; }
  if (button.dataset.rescanTarget) {
    const probes = Number($("#report-rescan-probes")?.value);
    if (!Number.isInteger(probes) || probes < 1 || probes > 12) return toast("Wähle 1 bis 12 Aufklärsonden.", true);
    if (probes > (state.ships.spyProbe || 0)) return toast("Nicht genügend Aufklärsonden verfügbar.", true);
    spyTarget(button.dataset.rescanTarget, probes);
    return;
  }
  if (button.dataset.openGalaxy !== undefined) { activeView = "galaxy"; render(); fetchGalaxy({force:true}); return; }
  if (button.dataset.transferAll !== undefined) { transferSelection = Object.fromEntries(["cargoDrone","smallTransport","mediumTransport","largeTransport"].map(key=>[key,state.ships[key] || 0])); render(); return; }
  if (button.dataset.transferBack !== undefined) { transferStep = Math.max(1,transferStep-1); render(); return; }
  if (button.dataset.transferNext !== undefined) { const problem=transferProblem(transferStep); if(problem) return toast(problem,true); transferStep=Math.min(4,transferStep+1); render(); return; }
  if (button.dataset.mailEntry) {
    if (selectedMailboxEntry !== button.dataset.mailEntry) raidSelection = {};
    selectedMailboxEntry = button.dataset.mailEntry;
    const entry = mailboxEntries().find(item => item.key === selectedMailboxEntry);
    if (entry) { entry.item.read = true; state.readReports = [...new Set([...state.readReports, entry.key])].slice(-240); }
    if (mailboxFilter === "unread") mailboxFilter = "all";
    render(); save({ quiet:true }); return;
  }
  if (button.dataset.testBoost) { grantBuildBoost(button.dataset.testBoost); return; }
  if (button.dataset.testGrant) { grantTestResources(button.dataset.testGrant); return; }
  if (button.dataset.startTransfer !== undefined) { startTransfer(); return; }
  if (button.dataset.renamePlanet) { renamePlanet(button.dataset.renamePlanet); return; }
  if (button.dataset.replyTo) {
    messageRecipient = button.dataset.replyTo;
    messageSubject = `Re: ${button.dataset.replySubject || "Nachricht"}`.slice(0, 72);
    render();
    return;
  }
  if (button.dataset.cancelBuilding !== undefined) {
    cancelBuilding(Number(button.dataset.cancelBuilding));
    return;
  }
  if (button.dataset.planetStep) {
    if (actionBusy || isSaving) return;
    const index=state.planets.findIndex(p=>p.id===activePlanet().id);
    const next=state.planets[(index+Number(button.dataset.planetStep)+state.planets.length)%state.planets.length];
    const select=$("#planet-switch"); select.value=next.id; select.dispatchEvent(new Event("change"));
    return;
  }
  if (button.dataset.dailyClaim) { progressionAction("/api/progression/claim",{id:button.dataset.dailyClaim}); return; }
  if (button.dataset.planetSkin) { progressionAction("/api/progression/skin",{skin:button.dataset.planetSkin}); return; }
  if (button.dataset.recycleTarget) { recycleTarget(button.dataset.recycleTarget); return; }
  if (button.dataset.selectCareer) {
    const path = button.dataset.selectCareer;
    if (!["trader", "warrior"].includes(path) || state.career?.path === path) return;
    if (isSaving || actionBusy) { toast("Bitte warte, bis die Speicherung abgeschlossen ist."); return; }
    synchronize();
    const previousPath = state.career?.path || null;
    state.career ??= { path: null, warXp: 0, tradeXp: 0 };
    state.career.path = path;
    actionBusy = true;
    save({ quiet: true }).then(saved => {
      if (saved) toast(`Klasse gespeichert: ${path === "trader" ? "Händler" : "Krieger"}.`);
      else {
        if (state.career?.path === path) state.career.path = previousPath;
        toast("Klassenwahl wurde nicht gespeichert. Bitte erneut versuchen.", true);
      }
    }).finally(() => { actionBusy = false; render(); });
    return;
  }
  if (button.dataset.recallFlight) {
    const flightId = button.dataset.recallFlight;
    if (button.dataset.recallPvp === "true") {
      actionBusy = true;
      fetch("/api/flights/recall", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ flightId }) })
        .then(r => r.json().then(data => ({ ok: r.ok, data })))
        .then(({ ok, data }) => {
          if (!ok) throw new Error(data.error || "Rückruf fehlgeschlagen.");
          state = data.state; ensureStateShape();
          toast("Flotte wurde erfolgreich zurückgerufen.");
          render();
        })
        .catch(err => toast(err.message, true))
        .finally(() => { actionBusy = false; });
    } else {
      const mission = state.missions.find(m => m.id === flightId);
      if (mission && mission.phase === "outgoing") {
        const now = Date.now(), elapsed = Math.max(3000, now - mission.departedAt);
        mission.phase = "returning";
        mission.arrivesAt = now;
        mission.returnAt = now + elapsed;
        mission.returningFleet = mission.fleet;
        addLog("mission", "Flotte wurde vorzeitig zurückgerufen.");
        toast("Flotte dreht um und kehrt zur Startwelt zurück.");
        render(); save({ quiet: true });
      }
    }
    return;
  }
  if (button.dataset.fleetFilter) { fleetStatusFilter = button.dataset.fleetFilter; render(); return; }
  if (button.dataset.sensorFocus) {
    if (Date.now() < suppressMapClickUntil) return;
    const origin = galaxySensorOrigins.find(o => o.planetId === button.dataset.sensorFocus);
    if (origin) {
      galaxyOffset = { x: origin.position.x - galaxyOrigin.x, y: origin.position.y - galaxyOrigin.y };
      galaxyZoom = Math.max(.5, Math.min(5, galaxySpan / Math.max(44, origin.radius * 2.6)));
    }
    render(); return;
  }
  if (button.dataset.systemStep) {
    const index = galaxyIntel.findIndex(entry => entry.id === selectedSignalId);
    if (index < 0 || !galaxyIntel.length) return;
    const next = galaxyIntel[(index + Number(button.dataset.systemStep) + galaxyIntel.length) % galaxyIntel.length];
    selectedSignalId = next.id;
    selectedOrbitTargetId = null;
    raidSelection = {};
    galaxyOffset = { x: next.position.x - galaxyOrigin.x, y: next.position.y - galaxyOrigin.y };
    render(); return;
  }
  if (button.dataset.signalId) {
    if (Date.now() < suppressMapClickUntil) return;
    selectedSignalId = button.dataset.signalId;
    const system = galaxyIntel.find(entry => entry.id === selectedSignalId);
    if (system) {
      const half = galaxySpan / galaxyZoom * .4;
      if (Math.abs(system.position.x - galaxyOrigin.x - galaxyOffset.x) > half || Math.abs(system.position.y - galaxyOrigin.y - galaxyOffset.y) > half)
        galaxyOffset = { x: system.position.x - galaxyOrigin.x, y: system.position.y - galaxyOrigin.y };
    }
    selectedOrbitTargetId = null;
    raidSelection = {};
    render(); return;
  }
  if (button.dataset.orbitTarget) {
    selectedOrbitTargetId = button.dataset.orbitTarget;
    raidSelection = {};
    render(); return;
  }
  if (button.dataset.colonize) { colonizeTarget(button.dataset.colonize); return; }
  if (actionBusy || isSaving) { toast("Speicherung läuft – bitte gleich erneut versuchen."); return; }
  if (button.dataset.spyTarget) { spyTarget(button.dataset.spyTarget, Number(button.dataset.probes)); return; }
  if (button.dataset.mapAction) {
    const action = button.dataset.mapAction;
    const step = galaxySpan * .15 / galaxyZoom;
    if (action === "left") galaxyOffset.x -= step;
    if (action === "right") galaxyOffset.x += step;
    if (action === "up") galaxyOffset.y -= step;
    if (action === "down") galaxyOffset.y += step;
    if (action === "in") galaxyZoom = Math.min(5, galaxyZoom + .5);
    if (action === "out") galaxyZoom = Math.max(.5, galaxyZoom - .5);
    if (action === "empire") fitGalaxyEmpire();
    if (action === "home") galaxyOffset = { x: 0, y: 0 };
    if (action === "refresh") fetchGalaxy({ force: true });
    render();
    return;
  }
  if (button.dataset.planetId) {
    const planet = state.planets.find((entry) => entry.id === button.dataset.planetId);
    if (!planet) return;
    state.activePlanetId = planet.id;
    bindPlanetResources();
    transferSelection = {}; transferStep = 1; transferDraft = {destination:"",metal:0,crystal:0,tritium:0};
    addLog("system", `Aktive Welt auf ${planet.name} gewechselt.`);
    toast(`${planet.name} ist jetzt die aktive Welt.`);
    render();
    save({ quiet: true }).then(() => fetchGalaxy({ force: true }));
    return;
  }
  if (button.dataset.raidTarget) {
    raidTarget(button.dataset.raidTarget);
    return;
  }
  if (button.dataset.build) startBuilding(button.dataset.build);
  if (button.dataset.buildBatch) startBuilding(button.dataset.buildBatch, Number(button.dataset.amount) || 3);
  if (button.dataset.research) startResearch(button.dataset.research);
  if (button.dataset.ship) startShip(button.dataset.ship);
  if (button.dataset.mission) startMission(button.dataset.mission);
});
$$('[data-auth-mode]').forEach((button) => button.addEventListener("click", () => setGateMode(button.dataset.authMode)));
$("#start-button").addEventListener("click", () => enterGame($("#commander-input").value, $("#password-input").value));
$("#password-input").addEventListener("keydown", (event) => { if (event.key === "Enter") enterGame($("#commander-input").value, event.currentTarget.value); });
$("#save-button").addEventListener("click", () => { if (!actionBusy) save(); });
$("#planet-switch").addEventListener("change", async (event) => {
  if (isSaving || actionBusy) { event.target.value = activePlanet().id; return; }
  state.activePlanetId = event.target.value;
  bindPlanetResources();
  transferSelection = {}; transferStep = 1; transferDraft = {destination:"",metal:0,crystal:0,tritium:0};
  galaxyOffset = { x: 0, y: 0 };
  selectedSignalId = null;
  selectedOrbitTargetId = null;
  await save({ quiet: true });
  await fetchGalaxy({ force: true });
  render();
});
$("#logout-button").addEventListener("click", () => { if (!actionBusy && !isSaving) logout(); });
$("#theme-switch").addEventListener("change", event => {
  const theme = applyTheme(event.target.value);
  try { localStorage.setItem(themePreferenceKey(), theme); } catch {}
  toast(`Layout: ${{sand:"Sand",nebula:"Blau-Lila",void:"Schwarz"}[theme]}`);
});

setGateMode("register");
document.addEventListener("orbital-language-change", () => { if (state) render(); });
initLanguage();
restoreSession();
setInterval(() => {
  if (!state || actionBusy || isSaving || document.visibilityState === "hidden") return;
  synchronize();
  const activeElement = document.activeElement;
  const editingText = activeElement?.matches("input, textarea, select, [contenteditable='true']");
  const selectingText = Boolean(window.getSelection?.().toString());
  if (activeView === "galaxy") {
    resourceTicker();
    const cooldown = Math.max(0, Math.ceil((15000 - (Date.now() - (state.lastSpyAt || 0))) / 1000));
    $$("[data-spy-target]", content).forEach((button) => {
      button.disabled = cooldown > 0 || state.ships.spyProbe < Number(button.dataset.probes);
      if (button.dataset.probes === "1") button.textContent = cooldown ? `Sondenkanal · ${cooldown}s` : "Mit 1 Sonde ausspähen";
    });
  } else {
    resourceTicker();
    if (activeView === "messages") {
      const rescan = $("[data-rescan-target]", content);
      if (rescan) {
        const probes = Number($("#report-rescan-probes", content)?.value);
        const cooldown = Math.max(0, Math.ceil((15000 - (Date.now() - (state.lastSpyAt || 0))) / 1000));
        rescan.disabled = !Number.isInteger(probes) || probes < 1 || probes > 12 || probes > (state.ships.spyProbe || 0) || cooldown > 0 || actionBusy;
        rescan.textContent = cooldown ? `Sondenkanal · ${cooldown}s` : "Erneut erkunden →";
      }
    }
    const liveCountdownView = ["overview", "buildings", "research", "shipyard", "defense", "fleets"].includes(activeView);
    if (!editingText && !selectingText && activeView !== "messages" && (liveCountdownView || Date.now() - lastFullRender >= 5_000)) render({ live: true });
  }
  if (Date.now() - lastAutoSave >= 15_000) {
    lastAutoSave = Date.now();
    save({ quiet: true });
  }
  if (["overview", "ranking"].includes(activeView)) fetchLeaderboard();
  if (activeView==="ranking" && rankingMode==="alliances") fetchAllianceRanking();
  if (activeView === "galaxy") fetchGalaxy();
  if (activeView === "events" || state.eventFlights?.length) fetchEvents();
  if (communityViews.includes(activeView)) fetchCommunity();
}, 1000);
document.addEventListener("visibilitychange", () => {
  if (!state) return;
  if (document.visibilityState === "hidden") save({ quiet: true });
  else if (!actionBusy && !isSaving) { synchronize(); render({ live: true }); }
});
window.addEventListener("pagehide", () => { if (state) save({ quiet: true }); });

let planetSwipe = null;
content.addEventListener("touchstart", event => {
  if (!state || state.planets.length < 2 || event.touches.length !== 1 || event.target.closest("input,textarea,select,button,a,dialog,.universe-map,.solar-orbits,.fleet-selector,table")) return;
  const touch=event.touches[0];
  planetSwipe={x:touch.clientX,y:touch.clientY,at:Date.now(),planetId:activePlanet().id};
},{passive:true});
content.addEventListener("touchcancel",()=>{planetSwipe=null;},{passive:true});
content.addEventListener("touchend",event=>{
  const start=planetSwipe; planetSwipe=null;
  if (!start || !state || isSaving || actionBusy || !event.changedTouches.length || activePlanet().id!==start.planetId) return;
  const touch=event.changedTouches[0],dx=touch.clientX-start.x,dy=touch.clientY-start.y;
  if (Date.now()-start.at>700 || Math.abs(dx)<85 || Math.abs(dx)<Math.abs(dy)*2) return;
  const index=state.planets.findIndex(p=>p.id===start.planetId);
  const next=state.planets[(index+(dx<0?1:-1)+state.planets.length)%state.planets.length];
  const select=$("#planet-switch"); select.value=next.id; select.dispatchEvent(new Event("change"));
},{passive:true});

