import {Economy,validPad} from './economy.js';
import {clamp,MAX_ACTIVE,byId,spawn,ground,BOUNDS,PAD_AREA,stash,stations,blocks,regionMap,regionOpen,
  currentPrize,enemies,bosses,dist,rng,skills,limits,medals,sirenCosts} from './data.js';

const facilities=new Set(['tech','siren','market','pump','relay','medals','defense','padL','padR','supply0','supply1','supply2']);
const {sin,cos,hypot,abs,max,min,sqrt}=Math;
const wrap=n=>Math.atan2(sin(n),cos(n));
const EYE=1.66;
export function sight(p,yaw=p.yaw,pitch=p.pitch){
  const c=cos(pitch);
  return {x:-sin(yaw)*c,y:sin(pitch),z:-cos(yaw)*c};
}
export function eye(p){return {x:p.x,y:p.y+EYE,z:p.z};}
const advance=(o,v,t)=>({x:o.x+t*v.x,y:o.y+t*v.y,z:o.z+t*v.z});
// Caps of a vertical hit volume. A little expansion for the small silhouettes at long range.
function intersect(o,d,e,assist=0){
  const x=e.x-o.x,z=e.z-o.z,t=(x*d.x+z*d.z)/max(.0001,d.x*d.x+d.z*d.z);
  if(t<=0||t>135)return null;
  const gap=(t*d.x-x)**2+(t*d.z-z)**2;
  const r=e.radius+assist*min(.25,t*.005);
  if(gap>r*r)return null;
  const rel=(o.y+t*d.y-e.y)/e.h;
  if(rel<-.04||rel>1.06)return null;
  return {e,t:max(.06,t-sqrt(max(0,e.radius*e.radius-gap))*.66),weak:rel>.735};
}
function rayGround(o,d,limit){
  if(d.y>.05)return limit;
  for(let k=.5;k<=limit;k+=.9){
    if(o.y+d.y*k<ground(o.x+d.x*k,o.z+d.z*k)+.06)return k;
  }
  return limit;
}
function blockDist(o,d,limit=116) {
  for(const [x,z,w,l,h] of blocks){
    const dx=d.x||1e-9,dz=d.z||1e-9,dy=d.y||1e-9;
    const a=(x-w-o.x)/dx,b=(x+w-o.x)/dx,c=(z-l-o.z)/dz,f=(z+l-o.z)/dz,
      g=-o.y/dy,k=(h-o.y)/dy;
    const near=max(min(a,b),min(c,f),min(g,k));
    if(near>.02&&near<limit&&near<min(max(a,b),max(c,f),max(g,k)))limit=near;
  }
  return limit;
}
function aimAt(a,b){
  const x=b.x-a.x,z=b.z-a.z;
  return {yaw:Math.atan2(-x,-z),pitch:Math.atan2(b.y-a.y,hypot(x,z))};
}
export class Game extends Economy {
  constructor(raw,seed=Date.now()){
    super(raw,seed);
    this.rand=rng(seed^0x7227867);
    this.p={...spawn,y:0,vy:0,walk:0,strafe:0,forward:0,sprint:false,onGround:true,aim:0,moving:0};
    this.active=null;
    this.mobs=[]; this.drops=[]; this.missiles=[];this.mines=[];
    this.devices=[];this.serial=1;
    this.shotTimer=0;this.reload=0;this.reloadFull=0;this.swing=0;this.impact=0;
    this.mounted='';this.placement=false;this.reclaim=0;this.focus=null;
    this.victory=null;this.shake=0;this.kick=0;this.hurt=0;this.flash=0;this.hit=0;
    this.walkPhase=0;this.sweep=0;this.baseAlert=0;this.pickupTimer=0;this.fxQuota=0;
    this.crit=false;this.scanTime=0;this.dropAge=raw?.dropped?7:0;
    this.syncDevices();
  }
  get slot(){return this.mounted?5:this.s.slot;}
  get tool(){return this.b.wep[this.slot];}
  // Use a vacant equipment slot while carrying a sentry. Keep owned tools in their original slots.
  get turretSlot(){
    if(this.active||this.mounted||this.s.level.turret<=this.s.autos.length)return -1;
    return !this.b.wep[3].enabled?3:!this.b.wep[4].enabled?4:5;
  }
  shortcut(i){
    if(i===this.turretSlot&&i>=0){
      if(this.placement){this.placement=false;return true;}
      return this.startPlace();
    }
    if(i===this.slot&&this.placement){this.placement=false;return true;}
    return this.select(i);
  }
  get objective(){
    if(this.placement)return ['defense','瞄准青色防线内的空地，确认放置'];
    if(this.active)return ['','守住前哨，清除全部来袭机体'];
    if(!this.s.level.pistol)return super.objective;
    if(this.drops.length&&!this.s.oil&&!this.s.sold)return ['loot','走近黑色油滴，回收原油'];
    return super.objective;
  }
  syncDevices(){
    const mk=(id,x,z,fixed=false)=>this.devices.find(t=>t.id===id&&t.x===x&&t.z===z)||
      {x,z,id,fixed,icon:fixed?'mount':'turret',y:ground(x,z)+(fixed?1.66:1.34),yaw:0,pitch:0,cool:0,flash:0};
    this.devices=[...this.s.autos.map((q,i)=>mk('auto'+i,q.x,q.z)),
      ...this.s.mounts.map(k=>mk(k,byId[k].x,byId[k].z,true))];
  }
  start(id){
    const r=regionMap[id];
    if(this.active||!r||!regionOpen(this.s,r))return this.fail('区域尚未开放');
    if(!this.s.level.pistol)return this.fail('先到研发工作台领取免费装备');
    this.victory=null;this.placement=false;
    // Opening the alarm puts the player on the clear side of its housing, facing the wave.
    if(!this.mounted&&dist(this.p,byId.siren)<4.3){
      Object.assign(this.p,{x:0,y:0,z:-5.55,yaw:0,pitch:-.15,onGround:true,vy:0,strafe:0,forward:0,aim:0});
      this.focus=null;
    }
    this.health=this.b.hp;this.integrity=this.b.base;
    this.crowdTime=0;
    this.active={r,time:0,remaining:r.n,pending:r.n,next:1.25,roster:r.roster.map(([k,n])=>[k,n]),
      kills:0,earned:0,hitBase:0};
    this.mines=[];
    if(this.s.level.mines){
      const count=this.s.level.mines*3+3;
      for(let i=0;i<count;i++){
        this.mines.push({x:(i/(count-1)-.5)*38,z:-12-(i%2)*3,cool:0});
      }
    }
    this.s.last=id;
    this.send('start',{r});this.changed();
    return true;
  }
  spawnOne(firstKind){
    const wave=this.active, r=wave.r;
    if(!wave.pending)return;
    let t=this.rand()*wave.pending;
    const sel=(firstKind&&wave.roster.find(([k,n])=>k===firstKind&&n>0))||
      wave.roster.find(a=>(t-=a[1])<0)||wave.roster.find(a=>a[1]>0);
    const kind=sel[0],boss=bosses.includes(kind);
    wave.pending--;sel[1]--;
    const [,hp,v,dmg,oil,radius,h]=enemies[kind];
    const i=this.serial++;
    const width=r.n===5?14:r.tier<2?30:44;
    const x=r.n===5?[.32,-4.85,4.5,-8.11,8.7][4-wave.pending]+(this.rand()-.5)*.87:
      width*((wave.kills+wave.remaining-wave.pending)*.61803398875%1-.5)+(this.rand()-.5)*2.6;
    const z=r.n===5?-24-this.rand()*7:r.n>=2000?-30-this.rand()*28:-32-this.rand()*min(45,9+r.tier*5);
    const lane=r.n===5?x*.77:x*.48+(this.rand()-.5)*8;
    const tough=1+max(0,r.tier-2)*.102+(r.side?.17:0);
    const life=Math.round(hp*tough), e={id:i,kind,boss,x,z,lane,h,
      y:ground(x,z),radius,life,hp:life,v:v*(.91+.17*this.rand())*(1+.037*r.tier),
      yaw:0,dmg:dmg*(1+.05*r.tier),oil,cd:.3,flash:0,stun:0,attack:0,age:0,step:this.rand()*8,
      dead:false,fly:kind==='drone',striker:kind==='spotter',target:'',grid:0};
    e.y+=e.fly?2.25:0;
    this.mobs.push(e);
    if(boss||r.n<40)this.send('spawn',{e});
    if(boss)this.toast('重型信号  ·  '+enemies[kind][0]);
  }
  end(win,reason=''){
    const wave=this.active;
    if(!wave)return;
    const s=this.s,r=wave.r;
    let prize=0,core=0,first=!s.cleared.includes(r.id);
    if(win){
      prize=currentPrize(s,r);
      core=first?r.core:0;
      if(first){s.cleared.push(r.id);s.pendingPrizes.push(r.id);}
      s.wins++;
      if(s.level.salvage)this.gatherAll();
    }else{
      if(this.mounted)this.exitMount();
      Object.assign(this.p,spawn,{y:0,vy:0,aim:0,onGround:true});
      this.reload=0;this.shotTimer=0;
    }
    this.health=this.b.hp;this.integrity=this.b.base;
    this.victory={r,win,reason,prize,core,oilPrize:first&&win?r.oilPrize||0:0,first,kills:wave.kills,oil:wave.earned,time:wave.time};
    this.send('end',this.victory);this.changed();
    this.active=null;this.mobs.length=0;this.missiles.length=0;this.mines.length=0;
    this.baseAlert=0;this.hurt=0;
  }
  turn(dx,dy){
    const p=this.p,scale=.0021*this.s.prefs.sens*(1-p.aim*.45);
    p.yaw=wrap(p.yaw-dx*scale);
    p.pitch=clamp(p.pitch-dy*scale,-1.42,1.44);
    if(this.mounted){p.yaw=clamp(p.yaw,-1.52,1.52);p.pitch=clamp(p.pitch,-.88,.98);}
  }
  select(i){
    if(this.mounted||i===this.slot||!Number.isInteger(i)||i<0||i>=5||!this.b.wep[i].enabled)return false;
    this.s.slot=i;this.reload=0;this.autoReload=false;this.swing=0;this.shotTimer=.17;this.p.aim=0;this.placement=false;
    this.send('equip',{slot:i});this.changed();return true;
  }
  cycle(dir){
    for(let i=1;i<5;i++)if(this.select((this.slot+5+dir*i)%5))return true;
    return false;
  }
  beginReload(){
    const w=this.tool,i=this.slot;
    if(!w||!w.mag||this.reload>0||this.s.mag[i]>=w.mag||this.placement)return false;
    if(!this.mounted&&!this.s.ammo[w.type])return this.fail(this.s.level.blade?'备弹不足，去生产线领弹或切换拆机刀':'备弹不足，去生产线领取');
    this.reload=this.reloadFull=w.reload;this.send('reload',{i,phase:'start'});return true;
  }
  tickReload(dt){
    if(!this.reload)return;
    const i=this.slot,w=this.tool;
    const old=this.reload/this.reloadFull;
    this.reload=max(0,this.reload-dt);
    const u=this.reload/this.reloadFull;
    if(old>.7&&u<=.7)this.send('reload',{i,phase:'remove'});
    if(old>.33&&u<=.33)this.send('reload',{i,phase:'insert'});
    if(!this.reload){
      const s=this.s,n=min(w.mag-s.mag[i],this.mounted?w.mag:s.ammo[w.type]);
      s.mag[i]+=n;
      if(!this.mounted)s.ammo[w.type]-=n;
      this.send('reload',{i,phase:'end'});this.changed();
    }
  }
  move(dt,input){
    const p=this.p;
    if(this.mounted){
      const t=this.devices.find(t=>t.id===this.mounted);
      if(t){t.yaw=p.yaw;t.pitch=p.pitch;}
      p.forward=p.strafe=p.moving=0;p.sprint=false;return;
    }
    const u=clamp(input.forward||0,-1,1),v=clamp(input.right||0,-1,1);
    p.sprint=!!input.run&&u>.1&&!input.aim;
    const speed=this.b.speed*(p.sprint?1.62:1)*(p.aim>.5?.64:1)/max(1,hypot(u,v));
    const blend=min(1,dt*(p.onGround?20:7));
    p.forward+=(u*speed-p.forward)*blend;p.strafe+=(v*speed-p.strafe)*blend;
    p.moving=hypot(p.forward,p.strafe);
    const dx=(cos(p.yaw)*p.strafe-sin(p.yaw)*p.forward)*dt,
      dz=(-cos(p.yaw)*p.forward-sin(p.yaw)*p.strafe)*dt;
    if(p.onGround&&input.jump){p.vy=this.b.jump;p.onGround=false;this.send('jump');}
    if(!p.onGround){p.vy-=19*dt;p.y+=p.vy*dt;}
    const collides=(x,z)=>z>-5&&blocks.some(([a,b,w,l,h])=>p.y<h-.02&&abs(x-a)<w+.31&&abs(z-b)<l+.31);
    const nx=clamp(p.x+dx,BOUNDS.left,BOUNDS.right),nz=clamp(p.z+dz,BOUNDS.front,BOUNDS.back);
    if(!collides(nx,p.z))p.x=nx;
    if(!collides(p.x,nz))p.z=nz;
    let floor=ground(p.x,p.z);
    if(p.z>-5)for(const [a,b,w,l,h] of blocks){
      if(abs(p.x-a)<w+.31&&abs(p.z-b)<l+.31)floor=max(floor,h);
    }
    if(p.onGround&&p.y>floor+.27)p.onGround=false;
    if(p.onGround||p.y<=floor){
      if(!p.onGround&&p.vy<-4){this.send('land');this.shake=max(this.shake,.045);}
      p.y=floor;p.vy=0;p.onGround=true;
    }
    if(p.onGround&&p.moving>.45){
      const d=p.moving*dt;
      this.walkPhase+=d*1.86;
      p.walk+=d;
      if(p.walk>1.7){p.walk%=1.7;this.send('step',{metal:p.z>=-4&&p.z<.4});}
    }
  }
  near(){
    const p=this.p,s=this.s,o=eye(p),d=sight(p);
    if(this.mounted)return {id:'exit',name:'离开固定重炮',icon:'mount'};
    if(this.placement)return null;
    let best=null,score=6;
    function tryOne(q,range=3.5){
      const x=q.x-o.x,y=q.y-o.y,z=q.z-o.z;
      const len=hypot(x,y,z);
      if(len>range)return;
      const dot=(x*d.x+y*d.y+z*d.z)/max(.01,len);
      if(dot<.4&&len>1.85)return;
      const rank=len-2.9*dot;
      if(rank<score){score=rank;best=q;}
    }
    for(const q of stations){
      if(q.id==='drop'&&!s.dropped)continue;
      if(q.id.startsWith('tray')&&!s.plants[+q.id.at(-1)].built)continue;
      if(this.active&&!(q.id==='med'||q.id.startsWith('pad')||q.id.startsWith('tray')||q.id==='drop'||q.id==='pump'))continue;
      tryOne(q,q.id==='tech'||q.id==='siren'?3.9:3.25);
    }
    for(const q of stash)if(!s.taken.includes(q.id))tryOne(q,2.9);
    if(!this.active)for(const t of this.devices)if(!t.fixed)tryOne(t,2.6);
    return best;
  }
  facilityTarget(){
    if(this.active||this.testRun||this.mounted||this.placement)return null;
    const id=this.near()?.id;
    return facilities.has(id)?id:null;
  }
  unlockFacility(id){
    if(!id||this.facilityTarget()!==id)return false;
    const s=this.s;
    let research=[];
    switch(id){
      case 'siren':
        s.siren=sirenCosts.length;s.allRegions=true;
        research=['pistol']; // Required by start() even on an empty save.
        break;
      case 'relay':case 'medals':
        s.medals=medals.map((_,i)=>i);
        s.dropped=s.crateOpen=false;
        break;
      case 'padL':case 'padR':
        research=['mount','mountDmg','mountLoad','autoMount'];
        if(!s.mounts.includes(id))s.mounts.push(id);
        break;
      case 'defense':
        research=skills.filter(n=>n.group===5).map(n=>n.id);
        s.mounts=['padL','padR'];
        break;
      case 'tech':
        research=skills.map(n=>n.id);
        s.siren=sirenCosts.length;
        break;
      case 'market':research=['price','spread','pump','tank','autoCash'];break;
      case 'pump':research=['extract','funnel'];break;
      case 'supply0':case 'supply1':case 'supply2':
        Object.assign(s.plants[+id.at(-1)],limits,{built:true});
        break;
      default:return false;
    }
    this.grantResearch(research);
    this.syncDevices();
    this.send('facilityUnlock');
    return true;
  }
  interact(){
    if(this.placement)return this.place();
    if(this.mounted)return this.exitMount();
    const q=this.near();
    if(!q)return this.fail(this.active?'靠近炮座、弹药托盘或维修站':'靠近并看向交互设备');
    const id=q.id;
    if(id.startsWith('stash'))return this.take(q);
    if(id.startsWith('tray'))return this.refill(+id.at(-1));
    if(id.startsWith('pad'))return this.useMount(id);
    if(id.startsWith('auto'))return this.toast('长按回收，重新部署哨戒炮台');
    if(id==='med')return this.treat();
    if(id==='pump')return this.collectCrude();
    if(id==='drop')return this.dropAge<3?this.fail('空投正在降落'):this.s.crateOpen?this.unpack():this.openCrate();
    if(this.active)return false;
    this.send('panel',{id});return true;
  }
  useMount(id){
    const s=this.s;
    if(!s.mounts.includes(id)){
      if(s.mounts.length>=s.level.mount||this.active)return this.fail('在研发工作台解锁固定重炮，再来架设');
      s.mounts.push(id);this.syncDevices();this.changed();this.send('upgrade');
      return this.toast('重炮已架设  ·  再次互动进入');
    }
    const q=byId[id];
    this.beforeMount={...this.p};
    this.mounted=id;this.reload=0;this.shotTimer=.35;this.placement=false;
    Object.assign(this.p,{x:q.x,y:.57,z:q.z+.52,vy:0,yaw:0,pitch:-.125,aim:0,onGround:true});
    if(!s.mag[5])this.beginReload();
    this.send('equip',{slot:5});return true;
  }
  exitMount(){
    this.mounted='';Object.assign(this.p,this.beforeMount);
    this.shotTimer=.22;this.reload=0;this.send('equip',{slot:this.slot});return true;
  }
  startPlace(){
    if(this.mounted||this.s.autos.length>=this.s.level.turret||this.active)return this.fail('没有可部署的哨戒炮台');
    this.placement=true;this.reload=0;this.autoReload=false;this.shotTimer=.22;
    this.p.pitch=Math.min(this.p.pitch,-.34);return true;
  }
  preview(){
    const p=this.p,dx=-sin(p.yaw),dz=-cos(p.yaw),slope=max(.09,Math.tan(-p.pitch));
    // Intersect the reticle with the same canyon height function used by the player and enemy feet.
    let lo=1.5,hi=8;
    for(let i=0;i<12;i++){
      const m=(lo+hi)*.5;
      if(p.y+EYE-m*slope>ground(p.x+dx*m,p.z+dz*m))lo=m;
      else hi=m;
    }
    const x=p.x+dx*hi,z=p.z+dz*hi;
    return {x,z,y:ground(x,z),ok:validPad(this.s,x,z)};
  }
  place(){
    const q=this.preview();
    if(!this.placement||this.s.autos.length>=this.s.level.turret)return false;
    if(!q.ok)return this.fail('请在青色防线内的空地放置');
    this.s.autos.push({x:q.x,z:q.z});this.placement=false;
    this.syncDevices();this.changed();this.send('upgrade');return this.toast('哨戒炮台已就位');
  }
  recycle(dt,held){
    const id=this.focus?.id||'',s=this.s;
    if(!held||this.active||this.mounted||this.placement||!(id.startsWith('auto')||s.mounts.includes(id))){
      this.reclaim=0;this.recycleId='';return;
    }
    if(id!==this.recycleId){this.recycleId=id;this.reclaim=0;}
    this.reclaim+=dt;
    if(this.reclaim>=1){
      const mobile=id.startsWith('auto');
      if(mobile)s.autos.splice(+id.slice(4),1);else s.mounts.splice(s.mounts.indexOf(id),1);
      this.reclaim=0;this.syncDevices();this.changed();this.toast('已收回，可重新部署');this.send('pickup');
      if(mobile)this.startPlace();
    }
  }
  routeDamage(n,base,from){
    if(!this.active)return;
    if(base){
      this.integrity=max(0,this.integrity-n);
      if(this.baseAlert<=0)this.send('alarm');
      this.baseAlert=1.2;this.active.hitBase+=n;
    }else{
      this.health=max(0,this.health-n*this.b.shield);
      this.hurt=.38;this.shake=max(this.shake,.18);
      if(this.fxQuota++<14)this.send('hurt',{from});
    }
  }
  strike(e,dmg,weak=false,how='shot',pos=null){
    if(e.dead||!this.active||!(dmg>0))return false;
    const direct=!['turret','turretSplash','mine','grid'].includes(how);
    const hit=this.testRun&&e.boss?this.testRun.bossDamage(this,e,dmg,weak,how):dmg*(weak?this.b.weak:1);
    const amount=max(1,Math.round(hit));
    e.hp-=amount;
    const lost=e.hp<=0;
    if(how!=='grid'){
      e.flash=.094;
      if(direct){this.hit=.135;this.crit=weak;}
      if(this.fxQuota++<16)this.send('impact',{e,amount,weak,how,direct,dead:!!lost,
        pos:pos||{x:e.x,y:e.y+e.h*(weak?.84:.62),z:e.z}});
    }
    if(lost){
      e.dead=true;
      this.s.totalKills++;this.active.kills++;this.active.remaining--;
      const n=e.oil*this.b.oil,qty=Math.floor(n)+(this.rand()<n%1?1:0);
      this.active.earned+=qty;
      if(how==='blade')this.health=min(this.b.hp,this.health+this.s.level.vamp);
      this.dropLoot(e,qty);
      if(this.fxQuota<30||e.boss)this.send('kill',{e,weak,how,lost});
      this.checkDrop();this.changed();
    }else if(how==='blade'&&!e.boss)e.stun=.14;
    return true;
  }
  dropLoot(e,qty){
    const k=this.drops.length;
    if(k>180){
      // Nearby slicks coalesce, retaining all the oil in the field.
      let pick=this.drops[0],range=Infinity;
      for(const q of this.drops){
        if(q.flying)continue;
        const d=(e.x-q.x)**2+(e.z-q.z)**2;
        if(d<range){pick=q;range=d;if(d<.36)break;}
      }
      pick.n+=qty;return;
    }
    const x=e.x+this.rand()-.5,z=e.z+this.rand()-.5;
    this.drops.push({x,y:e.y+e.h*.52,z,vy:1.5+this.rand()*2,n:qty,age:0,seed:this.rand()*6});
  }
  gatherAll(){
    const n=this.drops.reduce((a,q)=>a+q.n,0);
    if(n)this.recoverOil(n);
    this.drops.length=0;return n;
  }
  collectDrops(dt){
    const p=this.p,D=this.drops;
    let qty=0,k=0;
    for(const q of D){
      const d=dist(p,q);
      q.age+=dt;
      if(d<this.b.magnet&&q.age>.12)q.flying=true;
      if(q.flying){
        const t=min(1,dt*max(12,24/max(.01,d)));
        q.x+=(p.x-q.x)*t;q.y+=(p.y+1.3-q.y)*t;q.z+=(p.z-q.z)*t;
        if(d<.45||t===1){qty+=q.n;continue;}
      }else{
        q.vy-=12*dt;q.y+=q.vy*dt;
        const h=ground(q.x,q.z)+.3;
        if(q.y<h){q.y=h;q.vy=q.vy<-.8?-q.vy*.25:0;}
      }
      D[k++]=q;
    }
    D.length=k;
    if(qty){
      this.recoverOil(qty);this.send('oil',{qty});
      if(this.pickupTimer<=0){this.send('pickup');this.pickupTimer=.12;}
    }
  }
  blast(pos,radius,dmg,how='blast'){
    let hits=0;
    for(const e of this.mobs){
      if(e.dead)continue;
      const d=hypot(e.x-pos.x,e.z-pos.z,(e.y+e.h*.5-pos.y)*.65);
      if(d>radius+e.radius)continue;
      hits++;this.strike(e,dmg*(1-.45*min(1,d/radius)),false,how);
    }
    if(this.fxQuota<52||how==='blast')this.send('burst',{pos,radius,how});
    this.shake=max(this.shake,.26/(1+.18*dist(this.p,pos)));
    return hits;
  }
  ray(o,d,maxD,all=false){
    const list=[];
    const wall=blockDist(o,d,maxD);
    for(const e of this.mobs)if(!e.dead){
      const h=intersect(o,d,e,this.s.prefs.assist);
      if(h&&h.t<wall)list.push(h);
    }
    list.sort((a,b)=>a.t-b.t);
    const stop=rayGround(o,d,all?wall:min(wall,(list[0]?.t||maxD)+.2));
    return {list:list.filter(h=>h.t<=stop),stop};
  }
  launch(o,d,speed,dmg,radius){
    this.missiles.push({x:o.x,y:o.y,z:o.z,d,speed,dmg,radius,life:3.7,id:this.serial++});
  }
  moveMissiles(dt){
    let k=0;
    for(const m of this.missiles){
      const len=m.speed*dt;
      let limit=blockDist(m,m.d,len+.02);
      for(const e of this.mobs){
        if(e.dead)continue;
        const ex=e.x-m.x,ey=e.y+e.h*.5-m.y,ez=e.z-m.z;
        const t=clamp(ex*m.d.x+ey*m.d.y+ez*m.d.z,0,len);
        if((ex-t*m.d.x)**2+(ez-t*m.d.z)**2<(e.radius+.2)**2&&abs(ey-t*m.d.y)<e.h*.58)limit=min(limit,t);
      }
      const pos=advance(m,m.d,min(len,limit));
      m.life-=dt;
      if(limit<=len||m.life<=0||pos.y<=ground(pos.x,pos.z)+.18){
        this.blast(pos,m.radius,m.dmg);continue;
      }
      Object.assign(m,pos);this.missiles[k++]=m;
    }
    this.missiles.length=k;
  }
  fire(){
    const i=this.slot,w=this.tool,s=this.s,a=s.level,p=this.p;
    if(this.placement){if(this.shotTimer<=0){this.place();this.shotTimer=.4;}return;}
    if(!w||this.reload>0||this.shotTimer>0)return;
    if(w.mag&&s.mag[i]<1){
      if(!this.mounted&&!s.ammo[w.type]){
        this.send('empty',{i});this.shotTimer=.57;
        this.fail(a.blade?'弹药耗尽  ·  切换拆机刀':'弹药耗尽  ·  去生产线领取');
      }else this.beginReload();
      return;
    }
    if(w.mag&&(this.mounted||this.rand()>=a.eff*.08)){s.mag[i]--;this.changed();}
    this.shotTimer+=w.gap;
    const o=eye(p),d=sight(p);
    this.send('shot',{i,o,d});
    this.flash=i===0?0:.074;
    this.kick=[0,.12,.055,.24,.34,.25][i];
    this.shake=max(this.shake,[.07,.035,.029,.1,.16,.14][i]);
    if(i===0){
      this.swing=.37/(1+a.haste*.12);
      for(const e of this.mobs)if(!e.dead){
        const x=e.x-p.x,z=e.z-p.z,len=hypot(x,z);
        if(abs(e.y+e.h*.5-o.y)>e.h*.5+2)continue;
        const cosA=(-sin(p.yaw)*x-cos(p.yaw)*z)/max(.0001,len);
        if(len<this.b.reach+e.radius&&(cosA>=cos(this.b.arc/2)-.015||len<.8))this.strike(e,w.dmg,false,'blade');
        else if(a.shock&&len<this.b.reach+1.5*a.shock&&cosA>.7)this.strike(e,w.dmg*a.shock*.12,false,'wave');
      }
      if(a.shock)this.send('shock',{o,d,reach:this.b.reach+1.5*a.shock});
    }else if(i>=4){
      this.launch(o,d,i===5?75:43,w.dmg,(i===5?4.5:5.5)+a.radius);
    }else{
      const pellets=i===3?8+a.pellets*2:1;
      const spread=(i===3?.144:i===2?.029:.011)*(1-.63*p.aim);
      const through=i===3?1:1+a.pierce;
      for(let j=0;j<pellets;j++){
        const f=j===0&&i!==2?d:sight(p,p.yaw+spread*(this.rand()-.5),p.pitch+spread*(this.rand()-.5));
        const {list,stop}=this.ray(o,f,110,through>1);
        let end=stop;
        for(let b=0;b<min(through,list.length);b++){
          const h=list[b];
          if(b===through-1)end=h.t;
          this.strike(h.e,w.dmg*(1-.06*b),h.weak,'shot',advance(o,f,h.t));
          if(a.chain&&b===0&&!j){
            let left=a.chain*2;
            for(const q of this.mobs)if(!q.dead&&q!==h.e&&dist(q,h.e)<7){
              this.strike(q,w.dmg*.64,false,'arc');
              this.send('line',{from:advance(o,f,h.t),to:{x:q.x,y:q.y+q.h*.53,z:q.z},arc:true});
              if(--left<=0)break;
            }
          }
        }
        if(j<7)this.send('line',{from:null,to:advance(o,f,end),ground:!list.length&&end<100});
      }
    }
    if(w.mag&&!s.mag[i]&&(this.mounted||s.ammo[w.type]))this.autoReload=true;
  }
  devicesStep(dt){
    const a=this.s.level;
    for(const t of this.devices){
      t.cool=max(0,t.cool-dt);t.flash=max(0,t.flash-dt);
      if(!this.active||t.fixed&&(!a.autoMount||this.mounted===t.id)||t.cool>.16)continue;
      let best=null,score=Infinity;
      for(const e of this.mobs)if(!e.dead){
        const d=(e.x-t.x)**2+(e.z-t.z)**2;
        if(d<score&&d<(t.fixed?6400:2000)){best=e;score=d;}
      }
      if(!best)continue;
      const from={x:t.x,y:t.y+.15,z:t.z},to={x:best.x,y:best.y+best.h*.58,z:best.z};
      Object.assign(t,aimAt(from,to));
      if(t.cool<=0){
        t.flash=.08;
        this.send('auto',{from,to,fixed:t.fixed});
        if(t.fixed){
          this.blast(to,4.5+a.radius,this.b.wep[5].dmg*.75,'turretSplash');
          t.cool=.73;
        }else{
          if(a.autoBurst)this.blast(to,1.5+a.autoBurst,this.b.autoDmg,'turretSplash');
          else this.strike(best,this.b.autoDmg,false,'turret');
          t.cool=this.b.autoGap;
        }
      }
    }
    for(const m of this.mines){
      if(m.cool>0){m.cool-=dt;continue;}
      if(this.mobs.some(e=>!e.dead&&!e.fly&&abs(e.z-m.z)<1.3&&abs(e.x-m.x)<1.6)){
        const p={x:m.x,y:ground(m.x,m.z),z:m.z};
        this.blast(p,4.8,130*a.mines,'mine');m.cool=7.5;
      }
    }
  }
  spawnStep(dt){
    const w=this.active;
    if(!w)return;
    w.time+=dt;
    const total=w.r.n;
    const interval=total<=10?.33:max(1/1150,min(.35,21/total));
    w.next-=dt;
    while(w.next<=0&&w.pending&&this.mobs.length<MAX_ACTIVE){
      this.spawnOne();w.next+=interval;
    }
    w.next=max(-.07,w.next);
  }
  mobsStep(dt){
    const a=this.s.level,p=this.p;
    // A small spatial hash discourages overlapping silhouettes without a quadratic crowd pass.
    const buckets=this.cells||(this.cells=new Array(4672));
    buckets.fill(undefined);
    for(const e of this.mobs)if(!e.dead){
      const k=(Math.floor(e.z*.5)+64)*64+Math.floor(e.x*.5)+32;
      e.cell=k;e.neighbor=buckets[k];buckets[k]=e;
    }
    for(const e of this.mobs)if(!e.dead){
      e.age+=dt;e.attack=max(0,e.attack-dt);e.cd-=dt;e.flash=max(0,e.flash-dt);e.stun=max(0,e.stun-dt);
      const dp=hypot(e.x-p.x,e.z-p.z);
      const chase=p.z<=BOUNDS.line+.24&&!this.mounted&&dp<(e.target==='player'?14:8.5)&&e.age<55;
      const tx=chase?p.x:e.lane,tz=chase?min(p.z,-4.6):BOUNDS.line-.46;
      e.target=chase?'player':'base';
      const dx=tx-e.x,dz=tz-e.z,d=hypot(dx,dz)||.001;
      const canHit=chase?dp<(e.striker?10.5:1.15+e.radius):e.z>=tz-(e.striker?9:.34);
      const trap=e.z>=-16.2&&e.z<=-5.1&&abs(e.x)<19;
      if(trap&&a.spikes){
        e.grid+=dt;
        if(e.grid>=.2){e.grid-=.2;this.strike(e,a.spikes*3,false,'grid');if(e.dead)continue;}
      }
      if(canHit&&e.cd<=0&&!e.stun){
        e.cd=e.boss?1.76:e.striker?1.98:1.28;e.attack=.28;
        const n=e.dmg;
        this.routeDamage(n,!chase,e);
        if(e.striker||e.boss){
          this.send('enemyLine',{from:{x:e.x,y:e.y+e.h*.63,z:e.z},
            to:chase?eye(p):{x:e.x,y:1,z:-3.6}});
        }
        if(e.kind.endsWith('opper')){
          this.send('burst',{pos:{x:e.x,y:e.y+.5,z:e.z},radius:3.4,how:'pop'});
          this.strike(e,1e7,false,'grid');continue;
        }
      }
      const sp=e.stun||canHit?0:e.v*(trap?1-.1*a.barrier:1);
      let ax=0,az=0;
      if(!canHit&&e.age<60){
        for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
          let lim=4;
          for(let q=buckets[e.cell+a*64+b];q&&lim--;q=q.neighbor){
            if(q===e||q.fly!==e.fly||q.dead)continue;
            const x=e.x-q.x,z=e.z-q.z,r=(q.radius+e.radius)*.94,dd=x*x+z*z;
            if(dd<r*r&&dd>1e-6){
              const m=(r/sqrt(dd)-1)*1.95;ax+=x*m;az+=z*m;
            }
          }
        }
      }
      if(!canHit&&sp>0){
        const vx=dx/d*sp+clamp(ax,-1.6,1.6);
        let vz=dz/d*sp+clamp(az,-1.2,1.2);
        if(!chase)vz=max(vz,sp*.38);
        e.x=clamp(e.x+vx*dt,-24.5,24.5);
        e.z=clamp(e.z+vz*dt,-91,-4.28);
        // Sidestep deployed sentries without blocking forward progress, including a continuous row.
        if(!e.fly&&e.z>PAD_AREA.far-2.3){
          for(const tower of this.s.autos){
            const dz=e.z-tower.z,dx=e.x-tower.x,clear=.59+min(e.radius,.82);
            if(dx*dx+dz*dz>=clear*clear)continue;
            const side=dx===0?(e.id%2?1:-1):Math.sign(dx);
            e.x=tower.x+side*sqrt(max(0,clear*clear-dz*dz));
          }
        }
        e.step+=dt*sp*.47;
      }
      e.y=ground(e.x,e.z)+(e.fly?2.18+.23*sin(e.age*3+e.id):0);
      e.yaw=canHit&&!chase?0:Math.atan2(dx,dz);
      // Units on the apron always advance toward a valid base target, even if the player retreats.
      if(!Number.isFinite(e.x+e.y+e.z)||e.age>105&&e.z<-5){
        e.x=e.lane;e.z=-5;e.y=ground(e.x,e.z);e.age=83;
      }
    }
  }
  tick(dt,input={}){
    if(!(dt>0))return;
    this.fxQuota=0;
    this.economyStep(dt);
    const p=this.p;
    this.shotTimer=max(0,this.shotTimer-dt);
    for(const k of ['swing','shake','hurt','flash','hit','baseAlert','pickupTimer'])this[k]=max(0,this[k]-dt);
    this.kick*=Math.exp(-18*dt);
    if(this.s.dropped){
      const prev=this.dropAge;this.dropAge+=dt;
      if(this.dropAge>=3&&prev<3){this.toast('空投已着陆　·　前往西侧天线领取');this.send('pickup');}
    }else this.dropAge=0;
    this.move(dt,input);
    this.focus=this.near();this.recycle(dt,input.reclaim);
    this.tickReload(dt);
    const zoom=!!input.aim&&this.slot>0&&!this.reload&&!this.placement;
    p.aim+=((zoom?1:0)-p.aim)*min(1,dt*14);
    if(this.autoReload&&this.shotTimer<=0){
      this.autoReload=false;
      if(!this.s.mag[this.slot])this.beginReload();
    }
    this.spawnStep(dt);
    if(input.fire)this.fire();
    this.moveMissiles(dt);
    this.devicesStep(dt);
    if(this.active){
      this.crowdTime+=dt;
      // Crowds use a separate AI tick. Aim, ray tests, effects and movement stay at the full simulation rate.
      if(this.mobs.length<420||this.crowdTime>=1/30-1e-8){
        this.mobsStep(this.crowdTime);this.crowdTime=0;
      }
      this.health=min(this.b.hp,this.health+this.b.regen*dt*(this.health>0));
      this.integrity=min(this.b.base,this.integrity+this.b.fix*dt*(this.integrity>0));
      let k=0;
      for(const e of this.mobs)if(!e.dead)this.mobs[k++]=e;
      this.mobs.length=k;
      if(this.health<=0||this.integrity<=0)this.end(false,this.health<=0?'外骨骼损坏':'前哨已失守');
      else if(this.active.remaining<=0)this.end(true);
    }
    this.collectDrops(dt);
  }
}
