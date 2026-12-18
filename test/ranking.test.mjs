import test from "node:test";
import assert from "node:assert/strict";
import { scoreBreakdown, allianceRanking } from "../ranking.mjs";

test("Player categories add up to the total across all planets",()=>{
 const p={planets:[{buildings:{mine:2}},{buildings:{mine:3}}],research:{energy:2},ships:{interceptor:5}};
 assert.deepEqual(scoreBreakdown(p),{fleet:20,buildings:156,research:48,total:224});
});
test("Alliance ranking sums current member scores and sorts ties by name",()=>{
 const accounts=[{id:"a",state:{ships:{x:10}}},{id:"b",state:{research:{x:2}}}];
 const rows=allianceRanking({alliances:[{id:"1",name:"Alpha",members:[{id:"a"}]},{id:"2",name:"Beta",members:[{id:"b"}]}]},accounts);
 assert.deepEqual(rows.map(r=>[r.name,r.score,r.members]),[["Beta",48,1],["Alpha",40,1]]);
});
