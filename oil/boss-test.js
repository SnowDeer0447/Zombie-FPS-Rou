import {regions,regionMap,bosses,enemies,skills,attributes,roads,ground,byId} from './data.js';
import {restore,validPad} from './economy.js';
import {Game} from './combat.js';

export const stages=regions.filter(r=>r.boss).sort((a,b)=>a.n-b.n);
export const stageName=r=>roads[r.road]+' '+String(r.tier).padStart(2,'0')+(r.side?' · 精英':'');
export const forBoss=kind=>stages.filter(r=>r.boss===kind);

// Test a detached, validated copy. The permanent game and all global roster records stay untouched.
export function preview(source,id,boost=true) {
  const r=regionMap[id];
  if(!r||!bosses.includes(r.boss))throw new Error('无效 Boss 关卡');
  const s=restore(source),l=s.level;
  s.siren=Math.max(s.siren,r.req);
  for(let p=r.parent;p;p=regionMap[p].parent)if(!s.cleared.includes(p))s.cleared.push(p);
  l.pistol=1;l.blade=1;
  if(boost){
    const rank=r.tier/2;
    const ratio=[0,.09,.17,.27,.39,.53][rank]+r.road*.014+(r.side?.012:0);
    const unlock={rifle:1,shotgun:2,rocket:3,feed:2,autoMount:4,spin:2,salvage:3,autoCash:4,funnel:4};
    for(const n of skills){
      if(n.parent&&!l[n.parent])continue;
      // The largest mixed waves still need enough coverage to clear normal enemies.
      const defense=['turret','autoRate','autoBurst','autoDmg','barrier','spikes','mines','mount','mountDmg','mountLoad'].includes(n.id);
      const scale=defense?Math.min(1,ratio*1.8):ratio;
      const minimum=n.max===1?Number(rank>=(unlock[n.id]??1)):Math.ceil(n.max*scale);
      l[n.id]=Math.max(l[n.id],minimum);
    }
    l.reserve=Math.max(l.reserve,5);
    if(l.shotgun)s.plants[1].built=true;
    if(l.rocket)s.plants[2].built=true;
    for(const k of ['padL','padR'])if(s.mounts.length<l.mount&&!s.mounts.includes(k))s.mounts.push(k);
    for(const x of [-3.5,3.5,-8.3,7,-13,13,-6,6,-10,10]){
      const z=x===13?-1.2:Math.abs(x)===6||Math.abs(x)===10?-7:.2;
      if(s.autos.length<l.turret&&validPad(s,x,z))s.autos.push({x,z});
    }
  }
  const stats=attributes(s);
  s.ammo=stats.cap.slice();
  s.mag=stats.wep.map(w=>w.enabled?w.mag:0);
  s.slot=boost||s.slot<0?[4,3,2,1].find(i=>stats.wep[i].enabled):s.slot;
  return {s,stats,r};
}

// The sandbox is the only place using these damage curves. Scale a volley by
// its cadence and pellet count so late-game gear cannot erase a low-tier boss.
function bossDamage(game,e,damage,weak,how){
  const w=game.tool;
  const auto=how==='turretSplash'||how==='turret';
  const trap=how==='grid'||how==='mine';
  const pellets=how==='shot'&&w.id==='shotgun'?8+game.s.level.pellets*2:1;
  const attack=how==='blast'&&!game.mounted?game.b.wep[4]:w;
  const cadence=attack.gap+(attack.mag?attack.reload/attack.mag:0);
  const limit=auto?game.b.autoGap/(28*Math.max(1,game.devices.length)):
    trap?(how==='mine'?.022:.002):how==='arc'?.0015:
    Math.min(.12,cadence/(weak?9:11.5))/pellets;
  const scaled=damage*(weak?Math.min(1.65,game.b.weak):1)*(auto?.19:trap?.25:.52);
  return Math.min(scaled,e.life*limit);
}

export function trial(source,options) {
  const {id,solo,boost}=options;
  const {s,r}=preview(source,id,boost);
  const g=new Game(s);
  g.testRun={id,solo,boost,bossDamage};
  g.events.length=0;
  Object.assign(g.p,{x:byId.siren.x,z:byId.siren.z});
  if(!g.start(id))throw new Error('测试关卡未能启动');
  const w=g.active;
  // A duel leaves stage health scaling intact, but disables automated damage sources.
  if(solo){
    w.roster=[[r.boss,1]];w.pending=w.remaining=1;
    g.devices=[];g.mines=[];g.s.autos=[];g.s.mounts=[];
    g.s.level.spikes=0;
  }
  w.r={...r,n:w.remaining,name:solo?enemies[r.boss][0]:stageName(r),roster:w.roster.map(a=>a.slice())};
  g.events.find(e=>e.type==='start').r=w.r;
  g.spawnOne(r.boss);
  const e=g.mobs[0];
  e.x=e.lane=0;e.z=-30;e.y=ground(0,e.z);
  g.p.pitch=-.105;
  return g;
}

