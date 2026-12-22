import {clamp,round2,skills,skillMap,ammoNames,byId,stash,gear,regionMap,rng,medals,
  milestones,priceOf,benchPrice,limits,factoryCost,sirenCosts,attributes,ground,money,PAD_AREA,pumpTiers,tankTiers} from './data.js';

export function fresh() {
  return {
    version:1,exchangeRev:1,cash:0,oil:0,cores:0,tank:0,crudeStock:0,crudeClaimed:false,ledger:0,sold:0,totalKills:0,wins:0,siren:1,last:'start',
    cleared:[],pendingPrizes:[],medals:[],taken:[],level:Object.fromEntries(skills.map(s=>[s.id,0])),
    plants:[0,1,2].map(i=>({built:!i,stock:0,rate:0,size:0,power:0})),
    ammo:[15,0,0],mag:[0,0,0,0,0,0],slot:-1,autos:[],mounts:[],dropped:false,crateOpen:false,tutorialOil:false,
    prefs:{volume:.6,music:.32,sens:1,fov:77,quality:1,shake:.65,assist:1,labels:true},
    intro:false,
  };
}
const num=(v,b=0,m=1e14)=>Number.isFinite(v)?clamp(v,0,m):b;
const int=(v,b=0,m=1e12)=>Math.floor(num(v,b,m));
const arr=a=>Array.isArray(a)?a:[];
export function validPad(s,x,z,skip=-1){
  const a=PAD_AREA,d=Math.abs(x);
  if(!Number.isFinite(x)||!Number.isFinite(z)||z<a.far||z>a.near||x<a.left||x>a.right)return false;
  // Keep the entry lane clear around the alarm and the player's arrival point.
  if(d<1.85&&z> -7.25||Math.abs(d-11)<1.7&&z<-.45&&z> -4.4)return false;
  if(Math.hypot(x+6,z+.3)<2.1||Math.hypot(x-12.9,z-1.5)<2.5)return false;
  if(z< -2.2&&z> -4.95&&d>2.55)return false;
  return !s.autos.some((t,i)=>i!==skip&&Math.hypot(x-t.x,z-t.z)<1.75);
}
export function restore(raw) {
  const s=fresh();
  if(!raw||raw.version!==1)return s;
  for(const k of ['oil','cash','cores','tank','ledger','sold','totalKills','wins'])s[k]=num(raw[k]);
  for(const n of skills){
    if(!n.parent||s.level[n.parent])s.level[n.id]=int(raw.level?.[n.id],0,n.max);
  }
  // Saves from the doubling schedule keep at least the same throughput and tank capacity.
  if(raw.exchangeRev===undefined){
    s.level.pump=pumpTiers.findIndex(n=>n>=2**Math.min(10,s.level.pump));
    s.level.tank=tankTiers.findIndex(n=>n>=30*2**Math.min(11,s.level.tank));
  }
  s.siren=clamp(int(raw.siren),1,sirenCosts.length);
  if(raw.allRegions===true)s.allRegions=true;
  s.cleared=[...new Set(arr(raw.cleared).filter(id=>typeof id==='string'&&Object.hasOwn(regionMap,id)))];
  s.pendingPrizes=[...new Set(arr(raw.pendingPrizes).filter(id=>s.cleared.includes(id)))];
  if(s.cleared.includes(raw.last))s.last=raw.last;
  s.medals=[...new Set(arr(raw.medals).filter(i=>Number.isInteger(i)&&i>=0&&i<medals.length))];
  s.taken=stash.filter(f=>arr(raw.taken).includes(f.id)).map(f=>f.id);
  s.dropped=!!raw.dropped&&s.totalKills>=milestones[s.medals.length];
  s.crateOpen=s.dropped&&raw.crateOpen===true;
  s.tutorialOil=raw.tutorialOil===true||s.sold>0;
  for(const [i,a] of s.plants.entries()){
    const r=raw.plants?.[i];
    if(!r)continue;
    a.built=!!r.built||!i;
    for(const k in limits)a[k]=int(r[k],0,limits[k]);
  }
  const b=attributes(s);
  s.tank=int(s.tank,0,b.tank);
  s.crudeStock=int(raw.crudeStock,0,b.crudeCap);
  s.crudeClaimed=raw.crudeClaimed===true;
  s.plants.forEach((a,i)=>{
    a.stock=num(raw.plants?.[i]?.stock,0,b.plants[i].cap);
    s.ammo[i]=int(raw.ammo?.[i],s.ammo[i],b.cap[i]);
  });
  b.wep.forEach((g,i)=>{s.mag[i]=g.enabled?int(raw.mag?.[i],0,g.mag):0;});
  s.slot=Number.isInteger(raw.slot)&&raw.slot>=0&&raw.slot<5&&b.wep[raw.slot].enabled?raw.slot:
    b.wep.findIndex((w,i)=>i<5&&w.enabled);
  s.mounts=['padL','padR'].filter(id=>arr(raw.mounts).includes(id)).slice(0,s.level.mount);
  for(const q of arr(raw.autos).slice(0,s.level.turret)){
    if(q&&validPad(s,q.x,q.z))s.autos.push({x:q.x,z:q.z});
    // Move old tank-overlap placements outside the refinery. Unplaceable units remain in inventory.
    else if(q&&Number.isFinite(q.z)&&q.z>=-1&&q.z<=2.1&&Math.hypot(q.x-12.9,q.z-1.5)<2.5
      &&validPad(s,q.x,-1.2))s.autos.push({x:q.x,z:-1.2});
  }
  s.intro=!!raw.intro;
  for(const k of ['volume','music','shake','assist'])s.prefs[k]=num(raw.prefs?.[k],s.prefs[k],1);
  s.prefs.sens=clamp(num(raw.prefs?.sens,1),.25,3);
  s.prefs.quality=int(raw.prefs?.quality,1,2);
  s.prefs.fov=clamp(num(raw.prefs?.fov,77),58,96);
  s.prefs.labels=raw.prefs?.labels!==false;
  return s;
}

export class Economy {
  constructor(raw={},seed=202612) {
    this.s=restore(raw);
    this.random=rng(seed);
    this.events=[];
    this.dirty=false;
    this.b=attributes(this.s);
    this.health=this.b.hp;
    this.integrity=this.b.base;
    this.history=Array.from({length:36},(_,i)=>.5+.3*Math.sin(i*.71)+.12*Math.sin(i*2.6));
    this.priceTime=0;
    this.feedTime=0;
    this.selling=0;
    this.producing=0;
    this.medWait=0;
    this.clock=0;
    this.checkDrop();
  }
  get price(){return this.quote(this.history.at(-1));}
  quote(v){return round2(this.b.low+v*(this.b.high-this.b.low));}
  send(type,detail={}){if(this.events.length<1200)this.events.push({type,...detail});}
  toast(text,ok=true){this.send('toast',{text,ok});return ok;}
  fail(text){return this.toast(text,false);}
  changed(){this.dirty=true;}
  recalc(){
    const a=this.b,b=this.b=attributes(this.s);
    this.health+=b.hp-a.hp;
    this.integrity+=b.base-a.base;
    this.changed();
  }
  // Grant the requested branch and only the prerequisites needed to survive restore().
  grantResearch(ids){
    const s=this.s,previous=this.b.wep;
    function grant(id,full){
      const node=skillMap[id];
      if(node.parent&&!s.level[node.parent])grant(node.parent,false);
      s.level[id]=full?node.max:1;
    }
    for(const id of ids)grant(id,true);
    this.recalc();
    this.b.wep.forEach((w,i)=>{
      if(w.enabled&&(!previous[i].enabled||previous[i].mag<w.mag))s.mag[i]=w.mag;
    });
    if(s.slot<0&&s.level.pistol)s.slot=1;
  }
  acquire(id){
    const s=this.s,n=skillMap[id],l=s.level[id];
    if(!n||l>=n.max)return this.fail('已达到上限');
    if(n.parent&&!s.level[n.parent])return this.fail('先研发「'+skillMap[n.parent].name+'」');
    const cost=priceOf(n,l);
    if(s.cash<cost)return this.fail('还差 '+money(cost-s.cash));
    if(s.cores<n.cores)return this.fail('需要 '+n.cores+' 枚核心，首通高危区可得');
    s.cash=round2(s.cash-cost);s.cores-=n.cores;s.level[id]++;
    this.recalc();
    const i=gear.findIndex(v=>v.id===id);
    if(i!==-1&&!l){
      s.mag[i]=this.b.wep[i].mag;
      if(i<5&&(i!==0||s.slot<0))s.slot=i;
      if(i===3)s.ammo[1]=Math.max(s.ammo[1],6);
      if(i===4)s.ammo[2]=Math.max(s.ammo[2],2);
      this.send('equip',{slot:s.slot});
    }
    this.send('upgrade');
    return this.toast(n.name+'  ·  '+(n.max===1?'已解锁':'等级 '+s.level[id]));
  }
  deposit(n=Infinity){
    const s=this.s;
    const amount=Math.min(s.oil,this.b.tank-s.tank,n);
    if(amount<=0||!Number.isFinite(amount))return this.fail(s.oil?'储罐已满':'背包中没有原油');
    s.tank+=amount;s.oil-=amount;this.changed();this.send('deposit');
    return this.toast('注入 '+amount+' 桶原油');
  }
  buyOil(n=1){
    const s=this.s,p=this.price;
    const count=Math.min(Math.floor((s.cash+.000001)/p),Math.floor(n));
    if(!(count>0))return this.fail('现金不足');
    s.oil+=count;s.cash=round2(s.cash-count*p);
    this.changed();this.send('buy');return this.toast('购入原油 × '+count);
  }
  collect(){
    const s=this.s;
    if(s.ledger<=0)return this.fail('暂无待领收入');
    this.toast('已收款  +'+money(s.ledger));
    s.cash=round2(s.cash+s.ledger);s.ledger=0;this.changed();this.send('coin');return true;
  }
  collectCrude(){
    const s=this.s,n=s.crudeStock;
    if(!s.level.extract)return this.fail('先在研发工作台解锁抽油机');
    if(!n)return this.fail(s.level.funnel?'原油已直送交易罐':'正在抽油，稍后再来');
    s.oil+=n;s.crudeStock=0;s.crudeClaimed=true;this.changed();
    this.send('oil',{qty:n});this.send('pickup');
    return this.toast('收取原油  +'+n+' 桶');
  }
  build(i){
    const s=this.s,a=s.plants[i],p=factoryCost[i];
    if(!a||a.built)return false;
    if(s.cash<p)return this.fail('现金不足，建造需要 '+money(p));
    s.cash=round2(s.cash-p);a.built=true;
    this.recalc();this.send('upgrade');return this.toast(ammoNames[i]+' 生产线启动');
  }
  improve(i,k){
    const s=this.s,a=s.plants[i];
    if(!a||!a.built||!Object.hasOwn(limits,k)||a[k]>=limits[k])return false;
    const p=benchPrice(i,a)[['rate','size','power'].indexOf(k)];
    if(s.cash<p)return this.fail('现金不足，升级需要 '+money(p));
    s.cash=round2(s.cash-p);a[k]++;this.recalc();this.send('upgrade');return this.toast('生产线升级完成');
  }
  refill(i,quiet=false){
    const s=this.s,a=s.plants[i];
    if(!a?.built)return false;
    const n=Math.min(Math.floor(a.stock+1e-8),this.b.cap[i]-s.ammo[i]);
    if(n<=0)return quiet?false:this.fail(s.ammo[i]>=this.b.cap[i]?'背包已满':'还在生产中');
    a.stock=Math.max(0,a.stock-n);s.ammo[i]+=n;this.changed();
    if(!quiet){this.toast(ammoNames[i]+'  +'+n);this.send('pickup');}
    return true;
  }
  upgradeSiren(){
    const s=this.s,price=sirenCosts[s.siren];
    if(!price)return false;
    if(s.cash<price)return this.fail('警报范围扩展需要 '+money(price));
    s.cash=round2(s.cash-price);s.siren++;this.changed();this.send('upgrade');
    return this.toast('警报器升级至 '+s.siren+' 级');
  }
  checkDrop(){
    const s=this.s;
    if(!s.dropped&&s.totalKills>=milestones[s.medals.length]){
      s.dropped=true;s.crateOpen=false;this.dropAge=0;this.changed();this.send('drop');this.toast('物资空投正在降落');
    }
  }
  openCrate(){
    const s=this.s;
    if(!s.dropped||s.crateOpen||this.dropAge<3)return false;
    s.crateOpen=true;this.changed();
    this.send('openCrate',{pos:byId.drop});this.send('pickup');
    return this.toast('发现勋章　·　再次互动拾取');
  }
  unpack(){
    const s=this.s;
    if(!s.dropped||!s.crateOpen||this.dropAge<3)return false;
    const id=medals.findIndex((_,i)=>!s.medals.includes(i));
    if(id<0)return false;
    const oil=Math.round(50*1.7**id);
    s.oil+=oil;this.lastCrateOil=oil;
    s.dropped=false;s.crateOpen=false;s.medals.push(id);this.recalc();this.send('medal',{id,oil});this.checkDrop();
    return true;
  }
  take(item){
    const s=this.s;
    if(!stash.includes(item)||s.taken.includes(item.id))return false;
    if(item.type==='ammo'){
      if(s.ammo[0]>=this.b.cap[0])return this.fail('轻型弹药已满');
      const n=Math.min(item.n,this.b.cap[0]-s.ammo[0]);s.ammo[0]+=n;
      this.toast('轻型弹药 +'+n);
    }else {s[item.type]=round2(s[item.type]+item.n);this.toast(item.name);}
    this.send(item.type==='cash'?'coin':'pickup');
    s.taken.push(item.id);this.changed();return true;
  }
  treat(){
    if(this.medWait>0)return this.fail('维修站冷却中');
    if(this.health>=this.b.hp)return this.fail('耐久已满');
    this.health=this.b.hp;this.medWait=22;this.send('upgrade');return this.toast('维修完成');
  }
  routeOil(n){
    const s=this.s;
    const toTank=s.level.funnel?Math.min(n,this.b.tank-s.tank):0;
    s.tank+=toTank;return n-toTank;
  }
  recoverOil(n){
    this.s.oil+=this.routeOil(n);
    this.changed();
  }
  // Accumulate fractional work, but only sell whole barrels. Empty tanks never bank future sales.
  economyStep(dt){
    if(!(dt>0)||!Number.isFinite(dt))return;
    this.clock+=dt;
    const s=this.s, b=this.b;
    this.medWait=Math.max(0,this.medWait-dt);
    this.priceTime+=dt;
    while(this.priceTime>=2.5){
      this.priceTime-=2.5;
      this.history.shift();
      this.history.push(clamp(this.history.at(-1)*.68+.16+(this.random()-.5)*.92,0,1));
    }
    this.producing+=dt*b.extract;
    const n=Math.floor(this.producing+1e-8);
    this.producing=Math.max(0,this.producing-n);
    // The collector has its own inventory. Only the pipeline allows production to feed the exchange.
    const reserve=this.routeOil(s.crudeStock+n);
    if(s.tank>0){
      this.selling+=dt*b.pump;
      const amt=Math.min(s.tank,Math.floor(this.selling+1e-8));
      if(amt>0){
        this.selling=Math.max(0,this.selling-amt);s.tank-=amt;s.sold+=amt;
        s.ledger=round2(s.ledger+this.price*amt);this.changed();
      }
    }
    if(s.tank<=0)this.selling=0;
    const stock=Math.min(b.crudeCap,this.routeOil(reserve));
    if(stock!==s.crudeStock||n>0&&s.crudeStock<b.crudeCap)this.changed();
    s.crudeStock=stock;
    if(s.level.autoCash&&s.ledger>0){s.cash=round2(s.cash+s.ledger);s.ledger=0;this.changed();}
    for(let i=0;i<3;i++){
      const q=s.plants[i],f=b.plants[i];
      if(q.built&&q.stock<f.cap){q.stock=Math.min(q.stock+dt*f.rate,f.cap);this.changed();}
    }
    this.feedTime+=dt;
    if(this.feedTime>=.3){
      this.feedTime=0;
      if(s.level.feed)for(let i=0;i<3;i++)this.refill(i,true);
    }
  }
  get objective(){
    const s=this.s;
    if(!s.level.pistol)return ['tech','前往左侧机库，免费解锁手枪'];
    if(!s.level.blade&&!s.wins)return ['tech','免费领取拆机刀，再去拉响警报'];
    if(s.dropped)return ['drop',this.dropAge<3?'空投正在降落':s.crateOpen?'靠近开启的箱子，拾取勋章':'天线旁的空投已就绪'];
    if(!s.wins)return ['siren','前往警报器，选择「零号井口」'];
    if(s.crudeStock&&(s.crudeStock===this.b.crudeCap||!s.level.funnel&&!s.crudeClaimed)){
      return ['pump','靠近采集箱，互动收取原油'];
    }
    if(!s.sold&&s.oil>0)return ['market','在交易所把原油注入储罐'];
    if(!s.level.autoCash&&s.ledger>=1&&s.sold<=30)return ['market','领取卖油收入'];
    if(s.pendingPrizes.length)return ['siren','返回警报器，领取首通奖励'];
    if(s.level.turret>s.autos.length)return ['defense','前往工坊部署哨戒炮台'];
    if(s.ammo[0]===0&&s.plants[0].stock>=1&&!s.level.feed)return ['tray0','去生产线的托盘补充轻型弹药'];
    if(!s.level.damage&&s.cash>=5)return ['tech','用现金强化装备'];
    if(s.oil&&s.tank<this.b.tank&&!s.level.funnel)return ['market','交易所可以出售背包中的原油'];
    return ['siren','选择下一个防守区域'];
  }
}
