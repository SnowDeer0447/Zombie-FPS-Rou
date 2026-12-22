// 赤沙油田 · All numbers are game units. The rules are shared by the panels, simulation and tests.
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const round2 = v => Math.round((v + 1e-8) * 100) / 100;
export const fmt = n => (Math.abs(n) >= 1e9 ? +(n / 1e9).toFixed(2) + 'B' :
  Math.abs(n) >= 1e6 ? +(n / 1e6).toFixed(2) + 'M' :
  Math.abs(n) >= 1e4 ? +(n / 1e3).toFixed(1) + 'K' : '' + round2(n));
export const money = n => '$' + fmt(n);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const ease = n => { const x = clamp(n, 0, 1); return x * x * (3 - 2 * x); };
export function rng(seed) {
  let s = seed | 0;
  return () => ((s = Math.imul(1664525, s) + 1013904223 | 0) >>> 0) / 4294967296;
}
export function ground(x,z) {
  const ramp = ease((-z - 6) / 26);
  return ramp * (-4.2 + Math.cos(x * .21 + z * .08) * .38 + Math.sin(z * .34) * .13)
    + ease((Math.abs(x) - 27) / 22) * (2.5 + Math.cos(z*.23)) + 3 * ease((-z-89)/28);
}
// The rest of a wave is a spawn queue. Every active chassis has its own health and hit volume.
export const MAX_ACTIVE=2400;
export const BOUNDS = {left:-24, right:24, front:-88, back:22.5, line:-4};
export const PAD_AREA = Object.freeze({left:-14.8,right:14.8,near:2.1,far:-14.8});
export const spawn = {x:0,z:10,yaw:0,pitch:-.045};
export const stations = [
  // The prompt and the visible console share these coordinates.
  ['tech','研发工作台','tree',-7,6.3,1.48], ['siren','警报器','siren',0,-1.2,1.58],
  ['market','原油交易所','oil',7,5.3,1.47], ['pump','原油采集箱','tank',10.7,3.1,1.55],
  ['med','维修站','health',-12,6.1,1.34], ['relay','空投天线','dish',-18,4.2,1.45],
  ['medals','勋章柜','medal',-16,6.2,1.54], ['drop','空投箱','crate',-17.8,1,1],
  ['supply0','轻型弹药机','ammo',4,13.8,1.4], ['tray0','领取轻型弹药','tray',2.2,13.8,.98],
  ['supply1','重型弹药机','heavy',9,13.8,1.4], ['tray1','领取重型弹药','tray',7.2,13.8,.98],
  ['supply2','火箭装配机','rocket',14,13.8,1.4], ['tray2','领取火箭弹','tray',12.2,13.8,.98],
  ['defense','防线工坊','turret',-6,-.3,1.4], ['padL','西侧炮座','mount',-11,-2.3,1.22],
  ['padR','东侧炮座','mount',11,-2.3,1.22],
].map(([id,name,icon,x,z,y])=>({id,name,icon,x,z,y}));
export const byId = Object.fromEntries(stations.map(s=>[s.id,s]));
export const stash = [
  ['cash',2,1.4,7.8],['ammo',4,-1.6,5],['cash',3,-9.5,11.7],['ammo',7,12.3,8.8],
  ['oil',6,15.3,3.5],['cash',5,-3,17.5],['ammo',12,-14,1.4],['cash',4,20.2,10.7],
].map(([type,n,x,z],i)=>({id:'stash'+i,type,n,x,z,y:.52,name:({cash:'现金',oil:'原油',ammo:'轻型弹药'})[type]+' +'+n,icon:type}));
// Static footprints: boxes are [center x, center z, half width, half depth, top].
export const blocks = [
  [-19.55,11,.24,6,4],[-3.95,14.37,.24,2.64,4],[-3.95,5.25,.24,.24,3],[-11.8,16.7,7.6,.25,4],
  [-7,6.3,1.52,.64,1.1],[-8,5.1,.56,.56,1.93],[-12,6.1,.75,.48,2.3],
  [-16,6.2,1.36,.48,2.4],[-18,4.2,.8,.68,2],[-9.5,14.2,1.52,1.15,2.3],
  [7,5.3,1.3,.63,1.1],[10.7,3.1,.64,.48,1.34],[12.9,1.5,1.65,1.65,5],
  [18,4.6,2.15,1.5,2.2],[20,17.2,2.45,2.65,3],
  [0,-1.2,.47,.45,1.25],[-6,-.3,1,.64,1.54],[-11,-2.3,1.1,.95,.54],[11,-2.3,1.1,.95,.54],
  [4,13.8,1,.85,2.2],[2.2,13.8,.83,.63,.8],[9,13.8,1,.85,2.2],[7.2,13.8,.83,.63,.8],
  [14,13.8,1,.85,2.2],[12.2,13.8,.83,.63,.8],[8,17,9,.2,3],
  ...[-1,1].flatMap(s=>[[s*18.5,-3.68,5.5,.33,1.15],[s*6,-3.68,2.8,.33,.92]]),
];
export const ammoNames=['轻型弹药','重型弹药','火箭弹'];
export const gear = [
  {id:'blade',name:'拆机刀',icon:'blade',type:-1,base:35,mag:0,gap:.6,reload:0},
  {id:'pistol',name:'手枪',icon:'pistol',type:0,base:20,mag:12,gap:.26,reload:1.38},
  {id:'rifle',name:'冲锋枪',icon:'rifle',type:0,base:25,mag:35,gap:.087,reload:1.82},
  {id:'shotgun',name:'破片炮',icon:'shotgun',type:1,base:32,mag:6,gap:.72,reload:2.08},
  {id:'rocket',name:'火箭炮',icon:'rocket',type:2,base:420,mag:1,gap:.88,reload:3.5},
  {id:'mount',name:'固定重炮',icon:'mount',type:-1,base:150,mag:8,gap:.28,reload:3.3},
];
export const enemies = {
  husk:       ['废壳',40,2.45,6,1,.43,1.83],
  warden:     ['警戒者',65,2.2,8,2,.48,2.15],
  ripper:     ['撕裂者',36,4.6,6,2,.45,1.7],
  popper:     ['爆罐',55,3.7,18,3,.51,1.67],
  drone:      ['飞哨',42,3.4,6,3,.57,1.12],
  spotter:    ['侦察机',80,2.7,7,4,.55,1.71],
  bulwark:    ['铁壁',190,1.86,14,6,.69,2.49],
  hauler:     ['搬运者',245,1.72,18,7,.74,2.75],
  eliteRipper:['赤刃',120,5.05,11,5,.48,1.88],
  eliteWarden:['红卫',225,2.6,15,9,.55,2.41],
  elitePopper:['裂爆者',195,3.87,30,9,.57,1.95],
  eliteBulwark:['堡垒',460,2.13,25,16,.77,2.87],
  titan:      ['泰坦',1800,1.9,38,100,1.72,5.8],
  butcher:    ['屠夫',2800,2.35,42,150,1.63,5.4],
  siege:      ['攻城者',4500,1.82,48,240,2,6.4],
  carrier:    ['母舰',7400,1.76,54,350,2.3,6.6],
  commander:  ['指挥官',9500,2.18,60,580,2.05,6.2],
  maw:        ['巨口',15600,1.65,75,800,2.48,7.3],
};
export const bosses=['titan','butcher','siege','carrier','commander','maw'];
export const medals = [
  ['黑金猎手','油价永久提高 3%','oil'], ['逆流阀','每次拆解多获得 10% 原油','tank'],
  ['破阵先锋','所有手持装备伤害提高 10%','power'],['守夜人','基地耐久提高 15%','base'],
  ['赤沙疾行','移动速度提高 8%','speed'],['军需官','三间弹药厂产速提高 15%','ammo'],
  ['拆解大师','弱点伤害倍率提高 30%','aim'],['黄金齿轮','关卡奖金提高 20%','cash'],
  ['回收专家','拾取半径增加 2 米','magnet'],['过载','自动炮台伤害提高 25%','turret'],
  ['大动脉','每秒卖油速度提高 25%','pump'],['不熄之火','战斗中每秒回复 2 点耐久','health'],
];
export const milestones=[1000,2000,4000,8000,16000,32000,50000,75000,100000,150000,200000,300000];
export const branches=['手枪','经济','近战','补给','火力','防守','机动'];
export const colors=['#ffc33c','#64e1c4','#ff8251','#a2d8ed','#ffb135','#afa4ec','#c5e574'];
// Early upgrades are deliberately small. Later steps increase the volume exchanged in one visit.
export const tankTiers=[30,45,60,75,90,140,240,340,440,640,840,1440,2440,3440,5440,8440,14440,24440,44440,64440];
export const pumpTiers=[1,2,4,6,8,10,15,25,40,55,70,100,130,180,230,330,530,730,1030];
const pumpRate=(s,level)=>pumpTiers[level]*(s.medals.includes(10)?1.25:1);
const extractRate=level=>level?.25*2**(level-1):0;
const crudeCapacity=level=>level?120*2**(level-1):0;
// id, parent, two-dimensional print layout, family, title, emblem, price, ranks, growth, effect, core cost
const nodes = [
  ['pistol','',0,0,0,'配发手枪','pistol',0,1,1,'启用 2 号槽。基础伤害 20，装填 12 发。'],
  ['price','pistol',0,-1,1,'原油底价','oil',10,20,1.62,'每级增加 $0.10 基础油价。'],
  ['spread','price',1,-2,1,'高位行情','chart',25,10,1.8,'每级增加 $0.05 最高成交价。'],
  ['pump','price',0,-2,1,'增压泵','pump',18,pumpTiers.length-1,1.39616,'提高交易所每秒卖出的原油数量。'],
  ['tank','price',-1,-2,1,'扩容储罐','tank',5,tankTiers.length-1,1.51359,'扩大交易罐容量，单次可注入更多原油。'],
  ['magnet','tank',-2,-2,1,'磁力回收','magnet',20,8,2,'每级将自动拾取半径扩大 1.5 米。'],
  ['harvest','tank',-1,-3,1,'精炼回收','oil',90,6,2.8,'每级增加 25% 击破出油量。'],
  ['extract','pump',0,-3,1,'抽油机','pump',85,8,2.7,'每秒采油 0.25 桶。采集箱储量 120 桶，靠近互动领取。每级产速与容量翻倍。'],
  ['funnel','extract',0,-4,1,'直连管道','tank',900,1,1,'采集箱和战利品自动注入交易罐。罐满后多余的产油留在采集箱。',1],
  ['autoCash','spread',1,-3,1,'自动结算','cash',650,1,1,'交易所得自动存入钱包。'],
  ['bounty','spread',2,-2,1,'悬赏合约','cash',55,10,2.15,'每级增加 15% 波次现金奖励。'],
  ['salvage','magnet',-2,-3,1,'扫场无人机','drone',420,1,1,'守住一波后立刻回收场上全部战利品。'],
  ['blade','pistol',-1,0,2,'拆机刀','blade',0,1,1,'启用 1 号槽。扇形挥砍能同时击破多个目标。'],
  ['edge','blade',-2,0,2,'锋利','blade',5,20,1.53,'每级增加 15 点挥砍伤害。'],
  ['reach','edge',-3,0,2,'长刃','reach',15,7,2.18,'每级延长 0.45 米近战范围。'],
  ['arc','reach',-4,0,2,'回旋','arc',32,7,2.1,'每级增加 25° 的挥砍角度。'],
  ['spin','arc',-5,0,2,'风暴之眼','arc',2400,1,1,'挥砍覆盖四周，额外提升 50% 伤害。',2],
  ['haste','edge',-2,-1,2,'快刀','speed',12,10,1.92,'每级增加 20% 挥砍速度。'],
  ['vamp','haste',-3,-1,2,'能量汲取','health',100,5,3,'近战击破目标时每级修复 1 点耐久。'],
  ['shock','vamp',-4,-1,2,'裂地斩','blast',520,5,3,'每次挥砍额外产生向前扩散的冲击波。',1],
  ['hp','blade',-1,1,6,'强化外骨骼','health',8,15,1.64,'每级增加 20 玩家耐久上限。'],
  ['move','hp',-2,1,6,'动力靴','speed',12,8,1.95,'每级提高 10% 常规与冲刺速度。'],
  ['repair','hp',-1,2,6,'战地修复','health',68,8,2.3,'每级在战斗期间每秒恢复 1.5 耐久。'],
  ['shell','move',-3,1,6,'防护涂层','armor',48,8,2,'每级减免 7% 玩家所受伤害。'],
  ['leap','move',-2,2,6,'推进器','up',65,4,2.6,'每级提高 15% 跳跃初速。'],
  ['reserve','pistol',1,0,3,'轻型弹药袋','ammo',10,16,1.59,'轻型备弹上限从 30 起，每 3 级提升增量。'],
  ['mags','reserve',2,0,3,'扩展弹匣','tray',15,8,2,'手枪每级 +3，冲锋枪 +10，破片炮 +1。'],
  ['load','mags',3,0,3,'快速装填','speed',20,10,1.9,'每级增加 15% 装填速度。'],
  ['feed','load',4,0,3,'自动补给','tray',600,1,1,'自动从已建成的生产线补充背包。'],
  ['eff','feed',5,0,3,'弹药回收','ammo',1000,8,2,'每级有 8% 的几率返还本次消耗的弹药。',1],
  ['heavy','mags',2,-1,3,'重型仓','heavy',65,10,1.85,'每级增加 12 发重型备弹上限。'],
  ['rack','heavy',3,-1,3,'火箭储架','rocket',190,8,2.21,'每级增加 5 枚火箭弹备弹上限。'],
  ['industry','rack',4,-1,3,'高效电网','pump',900,6,2.68,'所有弹药机产速每级增加 50%。'],
  ['damage','pistol',0,1,4,'手枪强化','power',5,16,1.55,'每级增加 5 点手枪伤害。'],
  ['critical','damage',0,2,4,'弱点锁定','aim',15,8,2.1,'每级提高弱点倍率 0.25，起始为 1.5 倍。'],
  ['rate','damage',1,1,4,'快速连发','speed',14,9,2,'每级增加 12% 远程攻击速度。'],
  ['rifle','rate',2,1,4,'冲锋枪','rifle',65,1,1,'启用 3 号槽。35 发弹匣，和手枪共用轻型弹药。'],
  ['smgDmg','rifle',3,1,4,'冲锋枪强化','power',25,18,1.57,'每级增加 7 点冲锋枪伤害。'],
  ['pierce','smgDmg',4,1,4,'穿透','aim',150,6,2.8,'每级令手枪和冲锋枪多穿过一个目标。'],
  ['chain','pierce',5,1,4,'电弧传导','bolt',850,7,2.48,'远程命中后向周围传导，最多波及每级 2 个目标。',1],
  ['shotgun','rifle',2,2,4,'破片炮','shotgun',160,1,1,'启用 4 号槽。每次发射 8 枚破片，使用重型弹药。'],
  ['shotDmg','shotgun',3,2,4,'破片强化','power',60,14,1.65,'每级提高每枚破片 12 点伤害。'],
  ['pellets','shotDmg',4,2,4,'碎裂','blast',195,9,2,'每级多产生 2 枚破片。'],
  ['rocket','shotgun',2,3,4,'火箭炮','rocket',420,1,1,'启用 5 号槽。范围爆炸，装填较慢。'],
  ['boom','rocket',3,3,4,'高能弹头','blast',150,12,1.82,'每级提高 220 点爆炸伤害。'],
  ['radius','boom',4,3,4,'爆炸范围','arc',250,9,1.95,'每级扩大火箭炮和固定重炮 1 米爆炸半径。'],
  ['salvo','radius',5,3,4,'多重弹仓','rocket',1600,5,2.5,'每级增加 1 发火箭炮容量。',1],
  ['power','critical',0,3,4,'超频核心','bolt',200,10,2.6,'每级令所有手持装备伤害提高 35%。',1],
  ['base','repair',-1,3,5,'前哨护甲','base',45,16,1.64,'每级增加 60 点基地耐久。'],
  ['barrier','base',-2,3,5,'减速带','snow',80,8,2.1,'点亮防线，每级使带内敌人减速 10%。'],
  ['spikes','barrier',-3,3,5,'电磁地网','bolt',140,10,2.17,'对减速带内的所有机体每秒造成每级 15 点伤害。'],
  ['mines','spikes',-4,3,5,'地雷阵列','blast',330,7,2.6,'在前方部署可再生的感应雷，升级提高伤害和密度。'],
  ['healBase','base',-1,4,5,'抢修无人机','health',165,10,2.15,'战斗中每秒修复 3 点基地耐久。每级叠加。'],
  ['turret','base',-2,4,5,'哨戒炮台','turret',110,6,2.62,'每级提供 1 台可架设的自动炮台，去防线工坊部署。'],
  ['autoDmg','turret',-3,4,5,'哨戒强化','power',55,12,1.87,'自动炮台每级增加 20 点伤害。'],
  ['autoRate','autoDmg',-4,4,5,'过载运转','speed',160,9,2.08,'每级增加 30% 自动炮台攻击速度。'],
  ['autoBurst','autoRate',-5,4,5,'高爆哨戒','blast',1200,6,2.76,'令哨戒弹爆炸，每级扩大 1 米作用半径。',1],
  ['mount','turret',-2,5,5,'固定重炮','mount',200,2,4,'每级可在前哨左右炮座建造一台手动重炮。'],
  ['mountDmg','mount',-3,5,5,'重炮强化','power',120,14,1.9,'每级增加 125 点重炮伤害。'],
  ['mountLoad','mountDmg',-4,5,5,'弹链供给','tray',330,8,2.04,'每级增加重炮 4 发容量并提升装填速度。'],
  ['autoMount','mountLoad',-5,5,5,'无人值守','aim',2400,1,1,'离开固定重炮时自动追踪并开火。',2],
];
export const skills=nodes.map(([id,parent,x,y,group,name,icon,price,max,factor,info,cores=0])=>
  ({id,parent,x,y,group,name,icon,price,max,factor,info,cores}));
export const skillMap=Object.fromEntries(skills.map(r=>[r.id,r]));
export function skillInfo(s,n){
  const level=s.level[n.id];
  const step=value=>level<n.max?value(level)+' → '+value(level+1):value(level);
  if(n.id==='pump')return '交易所卖油速度 '+step(i=>pumpRate(s,i))+' 桶 / 秒。';
  if(n.id==='tank')return '交易罐容量 '+step(i=>tankTiers[i].toLocaleString('en-US'))+' 桶。';
  if(n.id==='extract')return '采油 '+step(extractRate)+' 桶 / 秒，采集箱 '+step(crudeCapacity)+' 桶。靠近互动领取。';
  return n.info;
}

// Four routes share a start. A detour is optional and pays a core on its first clear.
// Enemy counts are totals, not spawn multipliers.
export const roads = ['浅滩公路','锈蚀峡谷','破碎输油线','赤沙风眼'];
const counts = [
  [10,15,50,80],[30,55,100,150],[75,150,250,350],[200,350,500,750],
  [400,700,1000,1500],[1200,1800,2500,3500],[3000,4500,6000,8500],
  [7000,10000,15000,20000],[18000,25000,35000,50000],[40000,60000,80000,100000],
];
export const sirenCosts=[0,110,1000,8000,60000];
export const regions=[{id:'start',name:'零号井口',road:-1,tier:0,x:0,y:0,n:5,prize:10,
  parent:'',req:1,core:0,roster:[['husk',5]],boss:'',side:false}];
function makeRegion(road,tier,side) {
  const c=counts[tier-1][road],n=side?Math.ceil(c*1.3/5)*5:c;
  const key='r'+road+'-', id=key+tier+(side?'x':'');
  const name=side?'失陷的矿场 '+tier:roads[road]+' '+String(tier).padStart(2,'0');
  const angle=(-.5+.5*road+(side?.09:0))*Math.PI;
  const r=tier+(side?.35:0);
  const roster=[];
  let left=n;
  const boss=side?bosses[Math.min(5,Math.floor((tier-2)*.6)+road%2)]:
    tier>=4&&tier%2===0?bosses[Math.min(5,Math.floor((tier-4)/2)+road)]:'';
  function add(kind, amount) {
    const m=Math.min(left,Math.floor(amount));
    if(m>0){
      const previous=roster.find(t=>t[0]===kind);
      if(previous)previous[1]+=m;
      else roster.push([kind,m]);
    }
    left-=m;
  }
  if(boss)add(boss,1+Math.floor(n/12000));
  if(tier>=6)add(['eliteWarden','eliteRipper','eliteBulwark','elitePopper'][road],n*.06);
  if(tier>=4)add(road%2?'hauler':'bulwark',n*.085);
  if(tier>=3)add(road===2?'drone':'spotter',n*.09);
  if(tier>=2)add(['ripper','popper','warden','ripper'][road],n*.18);
  if(road===1&&tier===1)add('ripper',5);
  else if(tier>1)add('warden',n*.32);
  add('husk',left);
  return {id,name,road,tier,x:Math.cos(angle)*r,y:Math.sin(angle)*r,n,
    prize: id==='r2-1'||id==='r3-1'?0:id==='r1-1'?20:Math.round(n*(road>=2?1.5:2)*(side?1.2:1)),
    ...(id==='r3-1'?{oilPrize:120}:{}),
    parent:side?key+tier:tier===1?'start':key+(tier-1),
    req:Math.ceil(tier/2),core:id==='r2-1'?1:id==='r3-1'?0:side?Math.ceil(tier*.8):tier>=3||road===3?Math.ceil(tier*.35):0,
    roster,boss,side};
}
for(let i=1;i<=counts.length;i++)for(let d=0;d<4;d++){
  regions.push(makeRegion(d,i,false));
  if(i%2===0)regions.push(makeRegion(d,i,true));
}
export const regionMap=Object.fromEntries(regions.map(r=>[r.id,r]));
export const regionOpen=(s,r)=>!!r && r.req<=s.siren && (s.allRegions||!r.parent||s.cleared.includes(r.parent));
// Compare the pressure of different routes before recommending a boss detour over an easier main wave.
const pressure=r=>r.roster.reduce((sum,[kind,n])=>{
  const [,hp,speed,damage]=enemies[kind];
  return sum+n*(.3+.7*hp/40)*Math.sqrt(speed*damage/(2.45*6));
},0);
const byPressure=regions.slice().sort((a,b)=>pressure(a)-pressure(b));
export function recommend(s){
  const next=byPressure.find(r=>regionOpen(s,r)&&!s.cleared.includes(r.id));
  if(next)return next;
  // When all accessible waves are complete, focus the next alarm upgrade if the player can buy it.
  if(s.cash>=sirenCosts[s.siren]){
    const locked=byPressure.find(r=>r.req===s.siren+1&&s.cleared.includes(r.parent)&&!s.cleared.includes(r.id));
    if(locked)return locked;
  }
  return regionMap[s.last]||regions[0];
}
export const currentPrize=(s,r)=>s.cleared.includes(r.id)?0:Math.round(r.prize*
  (1+.15*s.level.bounty+(s.medals.includes(7)?.2:0)));
export function priceOf(item,n) {
  if (!item||n>=item.max)return Infinity;
  return Math.round(item.price*item.factor**n);
}
export const benchPrice = (id,level) => {
  const k=[1,5,10][id];
  return [Math.round(k*10*1.52**level.rate),Math.round(k*40*1.82**level.size),
    Math.round([500,4600,9600][id]*3**level.power)];
};
export const factoryCost=[0,100,400];
export const rates=[.25,.5,.1];
export const caps=[60,100,20];
export const limits={rate:20,size:12,power:7};
export const getFactory=(s,i)=>{
  const a=s.plants[i];
  return {rate:rates[i]*(1+.2*a.rate)*2**a.power*(1+.5*s.level.industry+(s.medals.includes(5)?.15:0)),
    cap:Math.round(caps[i]*(1+(i===0?.5:1)*a.size)*1.25**Math.max(a.size-3,0))};
};
export const SAVE_KEY='clang.oil.v1';
export const maxAmmo=(s,i)=> {
  if(i===1)return 18+12*s.level.heavy;
  if(i===2)return 6+5*s.level.rack;
  let n=30;
  for(let a=0;a<s.level.reserve;a++)n+=15*2**Math.floor(a/3);
  return n;
};
export function attributes(s) {
  const a=s.level, m=n=>+s.medals.includes(n);
  const hand=(1+a.power*.35)*(1+m(2)*.1);
  const rapid=1+a.rate*.12;
  const wep=gear.map((g,i)=>({
    ...g, enabled:a[g.id]>0, dmg:Math.round((g.base+
      [a.edge*15,a.damage*5,a.smgDmg*7,a.shotDmg*12,a.boom*220,a.mountDmg*125][i])*
      (i===5?1:hand)*(i===0&&a.spin?1.5:1)),
    mag:g.mag+[0,a.mags*3,a.mags*10,a.mags,a.salvo,a.mountLoad*4][i],
    gap:g.gap/(i===0?1+a.haste*.2:i===5?1:rapid),
    reload:g.reload/(1+a.load*.15+(i===5?a.mountLoad*.12:0)),
  }));
  return {wep, hp:100+a.hp*20, base:Math.round((100+a.base*60)*(1+.15*m(3))),
    speed:5.8*(1+a.move*.1+m(4)*.08),jump:6.55*(1+a.leap*.15),shield:1-.07*a.shell,
    regen:1.5*a.repair+2*m(11),fix:3*a.healBase, reach:3.3+.45*a.reach,
    arc:(a.spin?360:100+25*a.arc)*Math.PI/180,weak:(1.5+.25*a.critical)*(1+m(6)*.3),
    autoDmg:Math.round((38+20*a.autoDmg)*(1+.25*m(9))),autoGap:.4/(1+.3*a.autoRate),
    oil:1+.25*a.harvest+.1*m(1), magnet:3.4+a.magnet*1.5+2*m(8),
    pump:pumpRate(s,a.pump),tank:tankTiers[a.tank],extract:extractRate(a.extract),
    crudeCap:crudeCapacity(a.extract),
    low:round2((1+a.price*.1)*(1+m(0)*.03)),high:round2((1.05+a.price*.1+a.spread*.05)*(1+m(0)*.03)),
    cap:ammoNames.map((_,i)=>maxAmmo(s,i)), plants:s.plants.map((_,i)=>getFactory(s,i)),
  };
}

