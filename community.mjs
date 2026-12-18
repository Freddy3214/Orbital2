import { randomUUID } from "node:crypto";
import { activity, claimEngagement, engagement } from "./public/engagement.js";
const keys = ["metal","crystal","tritium"];
const fail = message => { throw Object.assign(new Error(message), {status:400}); };
const number = n => Number.isSafeInteger(Number(n)) && Number(n)>0 && Number(n)<=1000000000 ? Number(n) : 0;
const text = (s,max) => String(s||"").trim().replace(/\s+/g," ").slice(0,max);
export const emptyCommunity = () => ({alliances:[],offers:[]});
function allianceFor(world,id) { return world.alliances.find(a=>a.members.some(m=>m.id===id)); }
function planetFor(account,id) {
  const p = account.state.planets.find(p=>p.id===(id || account.state.activePlanetId));
  if (!p?.resources) fail("Planet nicht gefunden.");
  return p;
}
function balance(p,key) { return Math.max(0,Number(p.resources[key])||0); }
function change(account,p,key,delta) {
  p.resources[key] = balance(p,key)+delta;
  if (account.state.activePlanetId===p.id) account.state.resources=p.resources;
}
function room(account,p,key,amount) {
  const level = Number(p.buildings?.[key+"Storage"])||0;
  const cap = Math.floor(25000*1.65**level*(1+(Number(account.state.research?.storageTech)||0)*.1)*(account.state.career?.path==="trader"?1.25:1));
  return balance(p,key)+amount<=cap;
}
export function communityAction(world, accounts, actorId, action, input, now=Date.now()) {
  const actor = accounts.find(a=>a.id===actorId);
  if (!actor) fail("Spieler nicht gefunden.");
  const touched = new Set();
  const alliance = allianceFor(world,actorId);
  if (action==="alliance-create") {
    const name=text(input.name,30);
    if (alliance || name.length<3 || world.alliances.some(a=>a.name.toLowerCase()===name.toLowerCase())) fail("Allianzname nicht verfügbar oder du bist bereits Mitglied.");
    world.alliances.push({id:randomUUID(),name,members:[{id:actorId,role:"owner"}],chat:[],createdAt:now});
  } else if (action==="alliance-join") {
    const target=world.alliances.find(a=>a.id===input.id);
    if (alliance || !target || target.members.length>=20) fail("Beitritt nicht möglich.");
    target.members.push({id:actorId,role:"member"});
  } else if (action==="alliance-leave") {
    if (!alliance) fail("Du bist in keiner Allianz.");
    alliance.members=alliance.members.filter(m=>m.id!==actorId);
    if (!alliance.members.length) world.alliances=world.alliances.filter(a=>a!==alliance);
    else if (!alliance.members.some(m=>m.role==="owner")) alliance.members[0].role="owner";
  } else if (action==="alliance-role") {
    if (!alliance || !alliance.members.some(m=>m.id===actorId && m.role==="owner")) fail("Nur die Allianzleitung kann Rollen ändern.");
    const member=alliance.members.find(m=>m.id===input.id && m.id!==actorId);
    if (!member) fail("Mitglied nicht gefunden.");
    member.role=member.role==="officer"?"member":"officer";
  } else if (action==="alliance-chat") {
    const body=text(input.body,400);
    if (!alliance || !body) fail("Nachricht fehlt.");
    alliance.chat=[...alliance.chat,{id:randomUUID(),sender:actor.username,body,at:now}].slice(-60);
  } else if (action==="trade-create") {
    touched.add(actor);
    const give=String(input.give), ask=String(input.ask), quantity=number(input.quantity), price=number(input.price);
    const p=planetFor(actor,input.planetId);
    if (!keys.includes(give)||!keys.includes(ask)||give===ask||!quantity||!price) fail("Bitte zwei verschiedene Rohstoffe und positive Mengen wählen.");
    if (world.offers.filter(o=>o.seller===actorId).length>=5) fail("Maximal fünf offene Angebote.");
    if (balance(p,give)<quantity) fail("Nicht genügend Rohstoffe.");
    change(actor,p,give,-quantity);
    world.offers.push({id:randomUUID(),seller:actorId,planetId:p.id,give,quantity,ask,price,at:now});
  } else if (action==="trade-cancel" || action==="trade-accept") {
    touched.add(actor);
    const offer=world.offers.find(o=>o.id===input.id);
    const seller=offer && accounts.find(a=>a.id===offer.seller);
    if (!offer || !seller) fail("Angebot nicht mehr verfügbar.");
    const source=planetFor(seller,offer.planetId);
    if (action==="trade-cancel") {
      if (seller.id!==actorId) fail("Das ist nicht dein Angebot.");
      change(seller,source,offer.give,offer.quantity);
    } else {
      if (seller.id===actorId) fail("Eigenes Angebot kann nur storniert werden.");
      const destination=planetFor(actor,input.planetId);
      if (balance(destination,offer.ask)<offer.price) fail("Nicht genügend Rohstoffe für den Kauf.");
      if (!room(seller,source,offer.ask,offer.price)||!room(actor,destination,offer.give,offer.quantity)) fail("Nicht genügend Lagerplatz.");
      change(actor,destination,offer.ask,-offer.price);
      change(seller,source,offer.ask,offer.price);
      change(actor,destination,offer.give,offer.quantity);
      activity(actor.state,"trade",1,now); activity(seller.state,"trade",1,now);
      touched.add(seller);
    }
    world.offers=world.offers.filter(o=>o!==offer);
  } else if (action==="goal-claim") {
    touched.add(actor);
    let reward;
    try { reward=claimEngagement(actor.state,String(input.id||""),now); }
    catch (error) { fail(error.message); }
    if (reward) {
      const p=planetFor(actor,actor.state.activePlanetId);
      for (const key of keys) {
        const level=Number(p.buildings?.[key+"Storage"])||0;
        const cap=Math.floor(25000*1.65**level*(1+(Number(actor.state.research?.storageTech)||0)*.1)*(actor.state.career?.path==="trader"?1.25:1));
        change(actor,p,key,Math.max(0,Math.min(reward[key],cap-balance(p,key))));
      }
    }
  } else fail("Unbekannte Aktion.");
  for (const a of touched) a.state.revision=(Number(a.state.revision)||0)+1;
  return touched;
}
export function communitySnapshot(world, accounts, actorId, score, now=Date.now()) {
  const byId=new Map(accounts.map(a=>[a.id,a]));
  const actor=byId.get(actorId);
  const own=allianceFor(world,actorId);
  const alliances=world.alliances.map(a=>({
    id:a.id,name:a.name,members:a.members.map(m=>({id:m.id,name:byId.get(m.id)?.username||"Unbekannt",role:m.role,score:byId.has(m.id)?score(byId.get(m.id).state):0})),
    score:a.members.reduce((s,m)=>s+(byId.has(m.id)?score(byId.get(m.id).state):0),0)
  })).sort((a,b)=>b.score-a.score);
  const profiles=accounts.map(a=>{
    const e=engagement(a.state,now);
    const badges=[...e.badges];
    if (a.state.planets.length>1) badges.push("Koloniegründer");
    if (Object.values(a.state.research||{}).some(n=>Number(n)>=5)) badges.push("Forschungspionier");
    if (score(a.state)>=10000) badges.push("Imperiumsaufbau");
    return {name:a.username,score:score(a.state),planets:a.state.planets.length,badges:[...new Set(badges)],history:e.scoreHistory,alliance:allianceFor(world,a.id)?.name||null};
  }).sort((a,b)=>b.score-a.score);
  return {
    alliances, ownAllianceId:own?.id||null, chat:own?.chat||[],
    offers:world.offers.map(o=>({...o,sellerName:byId.get(o.seller)?.username||"Unbekannt",own:o.seller===actorId})).sort((a,b)=>b.at-a.at),
    profiles, self:actor?.username
  };
}
