
  function count(n) { return Number.isFinite(Number(n)) ? Math.max(0,Number(n)) : 0; }
  function scoreBreakdown(player={}) {
    const planetBuildings=(player.planets||[]).flatMap(p=>Object.values(p.buildings||{}));
    const levels=planetBuildings.length?planetBuildings:Object.values(player.buildings||{});
    const buildings=Math.floor(levels.reduce((sum,n)=>sum+12*count(n)**2,0));
    const research=Math.floor(Object.values(player.research||{}).reduce((sum,n)=>sum+12*count(n)**2,0));
    const fleet=Math.floor(Object.values(player.ships||{}).reduce((sum,n)=>sum+4*count(n),0));
    return {fleet,buildings,research,total:fleet+buildings+research};
  }
  function allianceRanking(world,accounts) {
    const byId=new Map(accounts.map(a=>[a.id,a]));
    return (world.alliances||[]).map(a=>{
      const members=(a.members||[]).map(m=>byId.get(m.id)).filter(Boolean);
      const points=members.map(m=>scoreBreakdown(m.state));
      return {id:a.id,name:a.name,members:members.length,score:points.reduce((s,p)=>s+p.total,0)};
    }).sort((a,b)=>b.score-a.score || a.name.localeCompare(b.name,"de"));
  }

export { scoreBreakdown, allianceRanking };
