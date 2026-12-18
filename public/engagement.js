export const STARTER_GOALS = [
  { id: "mine", label: "Metallmine auf Stufe 2", view: "buildings" },
  { id: "lab", label: "Forschungslabor errichten", view: "buildings" },
  { id: "research", label: "Eine Forschung abschließen", view: "research" },
  { id: "fleet", label: "Ein Schiff bauen", view: "shipyard" },
  { id: "colony", label: "Eine Kolonie gründen", view: "galaxy" }
];
export const WEEKLY_GOALS = [
  { id: "building", label: "3 Gebäudestufen abschließen", target: 3 },
  { id: "research", label: "2 Forschungsstufen abschließen", target: 2 },
  { id: "scout", label: "2 Ziele ausspionieren", target: 2 },
  { id: "trade", label: "Einen Handel abschließen", target: 1 }
];
const whole = n => Number.isFinite(Number(n)) ? Math.max(0, Math.floor(Number(n))) : 0;
export function weekKey(at = Date.now()) {
  const d = new Date(at);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - ((d.getUTCDay()+6)%7)*86400000).toISOString().slice(0,10);
}
export function engagement(state, at = Date.now()) {
  const old = state.engagement || {}, week = weekKey(at);
  state.engagement = {
    week, counts: old.week === week ? { ...(old.counts || {}) } : {},
    claimed: old.week === week && Array.isArray(old.claimed) ? old.claimed : [],
    starterClaimed: Array.isArray(old.starterClaimed) ? old.starterClaimed : [],
    badges: Array.isArray(old.badges) ? old.badges : [],
    scoreHistory: Array.isArray(old.scoreHistory) ? old.scoreHistory.slice(-30) : []
  };
  return state.engagement;
}
export function activity(state, kind, amount = 1, at = Date.now()) {
  const e = engagement(state, at);
  e.counts[kind] = whole(e.counts[kind]) + whole(amount);
}
export function starterStatus(state) {
  const planets = state.planets || [];
  const buildings = planets.map(p=>p.buildings || {});
  return {
    mine: buildings.some(b=>whole(b.metalMine)>=2),
    lab: buildings.some(b=>whole(b.researchLab)>=1),
    research: Object.values(state.research || {}).some(n=>whole(n)>0),
    fleet: Object.values(state.ships || {}).some(n=>whole(n)>0) || Boolean(state.engagement?.counts?.ship),
    colony: planets.length>1
  };
}
export function claimEngagement(state, id, at = Date.now()) {
  const e = engagement(state, at);
  if (id.startsWith("starter:")) {
    const key = id.slice(8);
    if (!starterStatus(state)[key] || !STARTER_GOALS.some(g=>g.id===key) || e.starterClaimed.includes(key)) throw new Error("Startziel nicht verfügbar.");
    e.starterClaimed.push(key);
    return { metal:1000, crystal:500, tritium:250 };
  }
  const goal = WEEKLY_GOALS.find(g=>g.id===id);
  if (!goal || whole(e.counts[id])<goal.target || e.claimed.includes(id)) throw new Error("Wochenziel nicht verfügbar.");
  e.claimed.push(id);
  if (e.claimed.length === WEEKLY_GOALS.length && !e.badges.includes("wochenpilot")) e.badges.push("wochenpilot");
  return null;
}
export function updateEngagement(previous, next, score, at = Date.now()) {
  next.engagement = structuredClone(previous.engagement || {});
  const before = new Map((previous.planets || []).map(p=>[p.id,p]));
  let buildings = 0;
  for (const p of next.planets || []) for (const [k,v] of Object.entries(p.buildings || {}))
    buildings += Math.max(0, whole(v)-whole(before.get(p.id)?.buildings?.[k]));
  let research = 0;
  for (const [k,v] of Object.entries(next.research || {})) research += Math.max(0,whole(v)-whole(previous.research?.[k]));
  engagement(next,at);
  if (buildings) activity(next,"building",buildings,at);
  if (research) activity(next,"research",research,at);
  const shipsBefore = Object.values(previous.ships || {}).reduce((s,n)=>s+whole(n),0);
  const shipsAfter = Object.values(next.ships || {}).reduce((s,n)=>s+whole(n),0);
  if (shipsAfter>shipsBefore) activity(next,"ship",shipsAfter-shipsBefore,at);
  const e = engagement(next,at);
  const day = new Date(at).toISOString().slice(0,10);
  if (e.scoreHistory.at(-1)?.day === day) e.scoreHistory[e.scoreHistory.length-1] = { ...e.scoreHistory.at(-1), day, score:whole(score) };
  else e.scoreHistory.push({day,score:whole(score)});
  e.scoreHistory = e.scoreHistory.slice(-30);
}
export function recordEconomy(state, kind, values, at = Date.now(), duration = 0) {
  if (!["produced","spent"].includes(kind)) return;
  const hour = 3600000, end = Math.floor(at/hour)*hour;
  const history = Array.isArray(state.economyHistory) ? state.economyHistory : [];
  const buckets = new Map(history.filter(x=>Number(x.at)>=end-167*hour && Number(x.at)<=end).map(x=>[Number(x.at),x]));
  const span = Math.max(0,Number(duration)||0);
  const first = Math.max(end-167*hour,Math.floor((at-span)/hour)*hour);
  for (let t=first;t<=end;t+=hour) {
    const fraction = span ? Math.max(0,Math.min(at,t+hour)-Math.max(at-span,t))/span : 1;
    if (!fraction) continue;
    const b = buckets.get(t) || {at:t,produced:{metal:0,crystal:0,tritium:0},spent:{metal:0,crystal:0,tritium:0}};
    b[kind] ||= {};
    for (const key of ["metal","crystal","tritium"]) b[kind][key] = (Number(b[kind][key])||0) + Math.max(0,Number(values?.[key])||0)*fraction;
    buckets.set(t,b);
  }
  state.economyHistory = [...buckets.values()].sort((a,b)=>a.at-b.at).slice(-168);
}
export function cleanEconomyHistory(history, at=Date.now()) {
  if (!Array.isArray(history)) return [];
  const min = Math.floor(at/3600000)*3600000 - 167*3600000;
  return history.filter(b=>Number(b?.at)>=min && Number(b.at)<=at).slice(-168).map(b=>({
    at:Number(b.at), ...Object.fromEntries(["produced","spent"].map(kind=>[kind,Object.fromEntries(["metal","crystal","tritium"].map(k=>[k,Math.min(1e18,Math.max(0,Number(b[kind]?.[k])||0))]))]))
  }));
}
