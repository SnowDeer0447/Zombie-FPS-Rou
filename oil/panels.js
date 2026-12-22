import {icon} from './icons.js';
import {bossPicker,selectBoss} from './boss-menu.js';
import {Graph} from './graph.js';
import {byId,fmt,clamp,round2,money,factoryCost,ammoNames,benchPrice,getFactory,limits,medals,milestones,regions} from './data.js';
const head={
  restart:['新游戏','NEW GAME','reset'],
  boss:['Boss 选关','TEST RANGE','kill'],summary:['测试结算','TEST REPORT','flag'],
  tech:['研发工作台','UPGRADES','tree'],siren:['选择防守区域','ALARM GRID','siren'],
  market:['原油交易所','OIL EXCHANGE','oil'],pump:['原油储罐','TANK 07','tank'],
  defense:['防线工坊','DEFENCE','turret'],medals:['勋章柜','HONOURS','medal'],
  relay:['空投天线','SUPPLIES','dish'],medal:['获得勋章','AIR DROP','medal'],
  pause:['暂停','PAUSED','pause'],help:['前哨手册','FIELD MANUAL','map'],
  prefs:['玩法设置','PREFERENCES','aim'],retry:['撤回前哨','RETREAT','flag'],
};
for(const n of [0,1,2])head['supply'+n]=[byId['supply'+n].name,'LINE 0'+(n+1),byId['supply'+n].icon];
const btn=(label,id,cc='action',disabled=false)=>`<button class="${cc}" data-op="${id}" ${disabled?'disabled':''}>${label}</button>`;
const bar=(width,id)=>`<div class="fill"><i id="${id}" style="width:${100*width}%"></i></div>`;
const row=(title,n,code)=>`<div class="readout"><span>${title}</span><b id="${code||''}">${n}</b></div>`;
const $=id=>document.getElementById(id);
const set=(id,val)=>{const o=$(id);if(o&&o.textContent!==String(val))o.textContent=val;};
const width=(id,v)=>{if($(id))$(id).style.width=clamp(v*100,0,100)+'%';};
const amt=(n)=>fmt(Math.floor(n+.000001));
export class Panels{
  constructor(game,actions){
    this.g=game;this.actions=actions;this.root=$('panel');this.id='';this.graphs=[];this.back='';this.graph=null;
    this.choice={id:regions.find(r=>r.boss).id,boost:true,solo:false};
    this.root.onchange=e=>{
      if(this.id==='boss'&&e.target.id==='bossRoute'){
        this.choice.id=e.target.value;this.fill();
      }
    };
    this.root.onclick=e=>{const el=e.target.closest('button');if(el&&!el.disabled){
      actions.sound();if(el.dataset.op)this.click(el.dataset.op);
    }};
    this.root.oninput=e=>{
      const k=e.target.dataset.pref;
      if(!k)return;
      const s=this.g.s;
      s.prefs[k]=e.target.type==='checkbox'?e.target.checked:+e.target.value;
      set('show-'+k,this.value(k));
      this.actions.settings(k);this.g.changed();
    };
  }
  resume(){
    this.root.hidden=true;this.root.innerHTML='';this.id='';this.graph=null;
    this.actions.resume();
  }
  close(){
    if(this.id==='summary'){this.click('chooseBoss');return;}
    if(this.id==='intro'){if(this.g.s.intro)this.resume();return;}
    if(this.back)this.open(this.back);else this.resume();
  }
  open(id,back=''){
    this.id=id;this.back=back;this.graph=null;
    this.actions.panel(id);
    const g=this.g,s=g.s,root=this.root;
    root.hidden=false;root.dataset.mode=id;
    if(id==='intro'){
      root.innerHTML=`<div class="hero">
        <div class="chapter">CLANG!　/　OUTPOST 07</div>
        <h1>增量模式</h1><div class="sub">INCREMENTAL</div>
        <p>${s.intro?'已守住 '+s.wins+' 波　·　拆解 '+fmt(s.totalKills)+' 台':'机潮正穿越峡谷。守住最后一座油井。'}</p>
        ${s.intro?btn(icon('play')+' 继续游戏','resume'):''}
        ${btn(icon(s.intro?'reset':'play')+' 新游戏','newGame',s.intro?'secondary challenge':'action')}
        ${btn(icon('kill')+' Boss 选关 <small>测试</small>','chooseBoss','secondary challenge')}
        ${btn('返回主菜单','home','bare')}
      </div>`;
      return;
    }
    const [title,sub,ic]=head[id],wide=id==='tech'||id==='siren';
    root.innerHTML=`<section class="paper ${wide?'wide':''}" role="dialog" aria-label="${title}">
      <header><h1>${icon(ic)}${title} <small>${sub}</small></h1>
        <div class="resources">${icon('cash')}<b id="pcash"></b>${icon('oil')}<b id="poil"></b>${icon('core')}<b id="pcore"></b></div>
        <button class="exit" aria-label="关闭" data-op="close">${icon(back?'back':'close')}</button>
      </header><div class="sheet" id="sheet"></div>
      <footer>${icon('bolt')} 前哨 07 <span>${wide?'选择节点查看详情　·　':''} ESC ${back?'返回':'关闭'}</span></footer></section>`;
    if(wide)this.graph=new Graph($('sheet'),g,id==='siren',this, id==='tech'&&s.level.blade?this.graphs[0]?.id:undefined);
    else this.fill();
    this.update();
    if(id==='restart')root.querySelector('[data-op="cancelNew"]').focus({preventScroll:true});
  }
  fill(){
    const id=this.id,g=this.g,s=g.s,b=g.b,el=$('sheet');
    if(!el)return;
    let html='';
    if(id==='restart'){
      html=`<h2>要覆盖增量模式的旧存档吗？</h2>
        <p>已守住 <b>${s.wins}</b> 波，已完成 <b>${s.cleared.length}</b> 个区域，累计拆解 <b>${s.totalKills.toLocaleString()}</b> 台。</p>
        <p>开始新游戏会永久清除本模式的关卡进度、研发、装备、设施、资源和勋章。<strong>清除后无法恢复。</strong></p>
        <p class="caption">音量、画质和操作设置会保留。肉鸽模式存档不受影响。</p>
        <div class="choices">${btn('取消，保留旧存档','cancelNew','secondary')}
          ${btn('清除旧存档并开始新游戏','confirmNew','action red')}</div>`;
    }
    else if(id==='boss')html=bossPicker(this.actions.testSource(),this.choice);
    else if(id==='summary'){
      const v=g.victory;
      html=`<h2>${v.win?'测试通过':v.reason}</h2>
        <div class="pausestats">${row('测试关卡',v.r.name)}${row('拆解机体',fmt(v.kills)+' / '+fmt(v.r.n))}
        ${row('耗时',v.time.toFixed(1)+' 秒')}</div>
        <div class="choices">${btn('重新挑战','testAgain')}${btn('返回选关','chooseBoss','secondary')}
        ${btn('返回主菜单','home','secondary')}</div><p class="caption">本次测试未写入正式存档。</p>`;
    }
    else if(id==='market'||id==='pump')html=this.market();
    else if(id.startsWith('supply'))html=this.supply(+id.at(-1));
    else if(id==='relay'||id==='medals'||id==='medal')html=this.honours();
    else if(id==='defense')html=this.defense();
    else if(id==='prefs')html=this.settings();
    else if(id==='help')html=this.help();
    else if(id==='pause'){
      html=`<div class="pausestats">${row('累计拆解',fmt(s.totalKills)+' 台')}${row('区域完成',s.cleared.length+' / '+regions.length)}
         ${row('守住防线',s.wins+' 次')}</div>
         <div class="choices">${btn(icon('play')+' 继续游戏','resume')}
         ${btn('前哨手册','help','secondary')}${btn('玩法设置','prefs','secondary')}
         ${g.testRun?btn('重新挑战','testAgain','secondary')+btn('返回选关','chooseBoss','secondary'):
           btn('Boss 选关　·　测试','chooseBoss','secondary')+(g.active?btn('撤回前哨','retry','secondary'):'')}
         ${btn(g.testRun?'返回主菜单':'保存并返回主菜单','home','secondary')}</div>
         <p class="caption">${g.testRun?'测试模式　·　不会写入正式存档':this.actions.saveInfo()}</p>`;
    }else if(id==='retry'){
      html=`<h2>结束本轮防守？</h2><p>已拾取的收入、装备和研发进度会保留，本轮没有通关奖励。</p>
        <div class="choices">${btn('继续防守','resume')}${btn('撤回前哨','quitWave','secondary')}</div>`;
    }
    el.innerHTML=html;
  }
  market(){
    const g=this.g,b=g.b,s=g.s;
    return `<div class="trade">
      <div class="quote"><span>每桶现价</span><strong id="price"></strong><span>区间 $${b.low.toFixed(2)} – $${b.high.toFixed(2)}</span></div>
      <div class="chart"><svg viewBox="0 0 440 92" preserveAspectRatio="none"><polygon id="shade" fill="#48ceae29"/><polyline id="curve" fill="none" stroke="#75fbd7" stroke-width="3" stroke-linejoin="round"/></svg></div>
      <div class="trade-pair">
        <div>${row('随身原油',s.oil,'held')}${row('储罐',s.tank+' / '+b.tank,'tank')}${bar(s.tank/b.tank,'tankbar')}
        ${row('卖出速度',fmt(b.pump)+' 桶 / 秒')}${row('抽油机',b.extract?fmt(b.extract)+' 桶 / 秒':'未研发')}
        ${btn(icon('tray')+' 全部注入','deposit')}</div>
        <div>${row('待领收入',money(s.ledger),'ledger')}${row('累计售出',fmt(s.sold),'sold')}
          <p>储罐中的油按实时价格自动卖出。${s.level.autoCash?'已开启自动收款。':'记得领取现金。'}</p>
          ${btn(icon('cash')+' 领取现金','collect','action green',!!s.level.autoCash)}</div>
      </div>
      <div class="purchase"><b>按现价购油</b>${[1,10,100].map(n=>btn('× '+n,'buy'+n,'secondary')).join('')}${btn('最大','buyMax','secondary')}</div>
      <div class="caption">${b.extract?(s.level.funnel?'直连管道优先填充交易罐，余油留在采集箱。':'抽油机产出存放在独立采集箱，前往井架旁收取。'):'在研发工作台提升油价、卖出速度和储罐容量。'}</div></div>`;
  }
  supply(i){
    const g=this.g,s=g.s,a=s.plants[i],p=g.b.plants[i],prices=benchPrice(i,a);
    if(!a.built)return `<div class="seal">${icon(byId[this.id].icon)}</div><h2>建造生产线</h2>
      <p>生产${ammoNames[i]}，供${i===1?'破片炮':'火箭炮'}使用。完工后每秒生产 ${fmt(p.rate)} 发，最多存放 ${p.cap} 发。</p>
      ${btn('建造　'+money(factoryCost[i]),'build')}`;
    return `<div class="production"><div class="bench">
      <div class="seal">${icon(byId[this.id].icon)}</div>
      <div>${row('托盘库存',amt(a.stock)+' / '+p.cap,'stored')}${bar(a.stock/p.cap,'stockbar')}
        ${row('生产速度',fmt(p.rate)+' / 秒')}${row('随身备弹',s.ammo[i]+' / '+g.b.cap[i],'carried')}</div></div>
      ${btn(icon('tray')+' 领取弹药','refill')}
      <div class="parts">${['rate','size','power'].map((k,j)=>`<div class="improve"><span>${['生产速率','存储容量','产量翻倍'][j]}
        <small>${this.preview(i,k)}　·　Lv.${a[k]}</small></span>
        ${btn(a[k]>=limits[k]?'满级':money(prices[j])+' ↑','improve'+k,'secondary',a[k]>=limits[k])}</div>`).join('')}</div>
      <p class="caption">靠近托盘互动也可直接收取。库存满时暂停生产。</p></div>`;
  }
  preview(i,k){
    const s=this.g.s,a=s.plants[i],p=this.g.b.plants[i];
    if(a[k]>=limits[k])return '已满级';
    const plants=s.plants.slice();
    plants[i]={...a,[k]:a[k]+1};
    const b=getFactory({...s,plants},i);
    if(k==='rate')return fmt(p.rate)+' → '+fmt(b.rate)+' / 秒';
    if(k==='size')return p.cap+' → '+b.cap;
    return '×'+(2**a.power)+' → ×'+(2**(a.power+1));
  }
  honours(){
    const g=this.g,s=g.s,n=s.medals.length,next=milestones[n],got=s.medals.at(-1);
    if(this.id==='medal'&&got!==undefined)return `<div class="seal">${icon(medals[got][2])}</div>
      <h2>${medals[got][0]}</h2><p>${medals[got][1]}。已挂上展示柜，效果永久生效。随箱原油 +${fmt(g.lastCrateOil||0)} 桶。</p>${btn('收下勋章','resume')}`;
    return `<h2>${s.dropped?(g.dropAge<3?'空投降落中':'空投已抵达'):next?'下一次空投':'所有勋章已集齐'}</h2>
      ${next?row('累计拆解',s.totalKills.toLocaleString()+' / '+next.toLocaleString())+bar(Math.min(1,s.totalKills/next),'medalbar'):''}
      <p>${next?'达到目标后，到天线下方开启红色空投箱，再次互动拾取勋章。':'前哨已收到全部补给。'}</p>
      <div class="medals">${medals.map(([name,text,ic],j)=>`<div class="badge ${s.medals.includes(j)?'earned':''}">
        ${icon(s.medals.includes(j)?ic:'lock')}<span>${name}<small>${s.medals.includes(j)?text:fmt(milestones[j])+' 台'}</small></span></div>`).join('')}</div>`;
  }
  defense(){
    const s=this.g.s,b=this.g.b;
    const touch=document.body.classList.contains('is-touch');
    const build=touch?'对准青色区域的空地，点「放置」部署，点「取消」退出。非战斗时靠近炮台长按「回收」。':
      '瞄准青色区域内的空地，左键放置，右键取消。按住 Q 查看已部署的炮台。非战斗时靠近炮台长按 F 回收。';
    return `<div class="twins"><div class="seal">${icon('turret')}</div><div>
      ${row('可部署',s.level.turret-s.autos.length+' / '+s.level.turret)}${row('单次伤害',b.autoDmg)}
      ${row('每秒攻击',fmt(1/b.autoGap))}</div></div>
      ${btn('放置哨戒炮台','place','action',s.level.turret<=s.autos.length)}
      <p>${s.level.turret?build:'先在研发工作台沿外骨骼、战地修复、前哨护甲分支解锁炮台。'}</p>
      ${row('固定重炮',s.mounts.length+' / '+s.level.mount)}${row('减速带',s.level.barrier*10+'%')}
      ${row('地网伤害',s.level.spikes*15+' / 秒')}${row('地雷阵列',s.level.mines?'Lv.'+s.level.mines:'未解锁')}
      <p class="caption">解锁固定重炮后，走到警报器两侧的圆台，${touch?'点「交互」':'按 E'}架设，再次交互即可操作或离开。</p>`;
  }
  value(k){
    const v=this.g.s.prefs[k];
    if(k==='quality')return ['流畅','标准','精细'][v];
    if(k==='fov')return v+'°';
    if(k==='sens')return v.toFixed(2)+'×';
    return Math.round(v*100)+'%';
  }
  settings(){
    const s=this.g.s;
    const opts=[['volume','音效',0,1,.05],['music','音乐',0,1,.05],['sens','鼠标灵敏度',.25,3,.05],
      ['fov','视野',58,96,1],['quality','画面精度',0,2,1],['shake','画面震动',0,1,.05],['assist','远距判定宽容度',0,1,.05]];
    return `<div class="prefs">${opts.map(([k,title,min,max,step])=>`<label>${title}
      <input data-pref="${k}" type="range" min="${min}" max="${max}" step="${step}" value="${s.prefs[k]}">
      <b id="show-${k}">${this.value(k)}</b></label>`).join('')}
      <label>显示设施标记<input type="checkbox" data-pref="labels" ${s.prefs.labels?'checked':''}></label></div>
      <p class="caption">这些设置只影响赤沙油田。进度会自动保存在本机当前浏览器。</p>
      ${btn('完成','close')}`;
  }
  help(){
    const touch=document.body.classList.contains('is-touch');
    const controls=touch?'左侧摇杆移动，向前推到底冲刺。滑动画面转向。点装备栏切换装备，按住「设施」查看标记。<br>点「交互」拾取或操作设备。非战斗时靠近炮台，长按「回收」。':
      'WASD 移动　Shift 冲刺　空格跳跃　E 互动　长按 F 回收<br>左键攻击　右键 / Q 瞄准　R 装填　滚轮 / 1–5 切换　按住 Tab 查找设施';
    return `<div class="guide">
      <div>${icon('tree')}<span><b>01　免费领取装备</b>前往左侧蓝色机库的研发工作台。先领手枪，再点左侧拆机刀。地上的钱和物资可${touch?'点「交互」':'按 E'}拾取。</span></div>
      <div>${icon('siren')}<span><b>02　守住防线</b>到前方红色警报器选波，击破向前哨行进的机体。基地或玩家耐久归零，本轮结束。首次守住后回警报器，点带感叹号的区域领首通奖励。</span></div>
      <div>${icon('oil')}<span><b>03　回收与交易</b>靠近黑色油滴自动拾取。抽油机产油需在采集箱收取。到右侧交易所注入原油，按实时价格卖出后领取现金。</span></div>
      <div>${icon('turret')}<span><b>04　扩建前哨</b>花钱研发防御和新装备，从工坊或装备栏部署炮台，去左右圆台架设重炮。累计拆解可在天线领取空投勋章。</span></div>
      </div>
      <div class="keys">${controls}</div>
      ${btn('知道了','close')}`;
  }
  update(){
    if(!this.id)return;
    const g=this.g,s=g.s,id=this.id;
    set('pcash',money(s.cash));set('poil',amt(s.oil));set('pcore',s.cores);
    if(id==='market'||id==='pump'){
      set('price','$'+g.price.toFixed(2));
      set('tank',amt(s.tank)+' / '+fmt(g.b.tank));set('held',amt(s.oil));
      set('sold',amt(s.sold)+' 桶');set('ledger','$'+s.ledger.toFixed(2));
      width('tankbar',s.tank/g.b.tank);
      if(this.chartTime!==g.history.at(-1)||!$('curve').getAttribute('points')){
        this.chartTime=g.history.at(-1);
        const points=g.history.map((a,i)=>(i*440/(g.history.length-1)).toFixed(1)+','+(84-76*a).toFixed(1)).join(' ');
        $('curve').setAttribute('points',points);$('shade').setAttribute('points','0,92 '+points+' 440,92');
      }
    }else if(id.startsWith('supply')){
      const i=+id.at(-1),q=s.plants[i],f=g.b.plants[i];
      set('stored',amt(q.stock)+' / '+f.cap);
      set('carried',s.ammo[i]+' / '+g.b.cap[i]);width('stockbar',q.stock/f.cap);
    }
  }
  click(op){
    const g=this.g,id=this.id,i=+id.at(-1);
    if(op==='newGame'&&id==='intro'){
      if(g.s.intro||this.actions.hasSave())return this.open('restart','intro');
      return this.resume();
    }
    if(op==='cancelNew'&&id==='restart')return this.close();
    if(op==='confirmNew'&&id==='restart'){
      if(this.actions.newCampaign())this.resume();
      return;
    }
    if(op==='chooseBoss'){
      if(!g.testRun)this.testBack=this.id==='pause'?'pause':'intro';
      this.actions.leaveTest(this.testBack);
      return this.open('boss',this.testBack);
    }
    if(op.startsWith('face-')){selectBoss(this.choice,op.slice(5));return this.fill();}
    if(op==='boost'||op==='asIs'){this.choice.boost=op==='boost';return this.fill();}
    if(op==='duel'||op==='testWave'||op==='testAgain'){
      if(op!=='testAgain')this.choice.solo=op==='duel';
      this.actions.startTest(this.choice);
      return this.resume();
    }
    if(op==='resume')return this.resume();
    if(op==='home')return this.actions.home();
    if(op==='close')return this.close();
    if(['help','prefs','retry'].includes(op))return this.open(op,id);
    if(op==='quitWave'){g.end(false,'已撤回前哨');return this.resume();}
    if(op==='deposit')g.deposit();
    if(op==='collect')g.collect();
    if(op.startsWith('buy'))g.buyOil(op==='buyMax'?Infinity:+op.slice(3));
    if(op==='refill')g.refill(i);
    if(op==='build'&&g.build(i))this.fill();
    if(op.startsWith('improve')&&g.improve(i,op.slice(7)))this.fill();
    if(op==='place'&&g.startPlace())return this.resume();
    this.update();
  }
}
