import {ammoNames,milestones,fmt,money,byId,stash,stations,dist,gear,enemies,clamp,ground} from './data.js';
import {icon} from './icons.js';
import {eye} from './combat.js';

const $=s=>document.getElementById(s);
const val=(id,s)=>{const e=$(id);if(e.textContent!==String(s))e.textContent=s;};
const style=(id,v)=>{const e=$(id);if(e.innerHTML!==v)e.innerHTML=v;};
export function notify(text,ok=true,duration=2200){
  const e=document.createElement('div');e.className='pop'+(ok?'':' bad');e.textContent=text;
  const area=$('notices');while(area.children.length>=3)area.firstChild.remove();
  area.append(e);setTimeout(()=>e.remove(),duration);
}
function bar(id,label,ic){
  return '<div class="bar '+id+'"><span>'+label+'</span><div class="track"><i id="'+id+'bar"></i><b id="'+id+'num"></b></div>'+icon(ic)+'</div>';
}
function move(el,x,y){el.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translate(-50%,-50%)';}
function waypoint(q,g,v,edge=false){
  const a=v.project(q.x,q.y,q.z),w=innerWidth,h=innerHeight;
  const marginX=Math.min(w*.11,117),marginY=h*.172;
  let ang=null;
  if(a.behind||a.x<marginX||a.x>w-marginX||a.y<marginY||a.y>h-marginY){
    if(!edge)return null;
    const vx=q.x-g.p.x,vz=q.z-g.p.z;
    const dx=vx*Math.cos(g.p.yaw)-vz*Math.sin(g.p.yaw),
      dz=-vx*Math.sin(g.p.yaw)-vz*Math.cos(g.p.yaw);
    let ax=a.x-w/2,ay=a.y-h/2;
    if(a.behind){ax=dx;ay=-dz*.41;}
    const scale=Math.max(Math.abs(ax)/(w/2-marginX),Math.abs(ay)/(h/2-marginY),.0001);
    a.x=w/2+ax/scale;a.y=h/2+ay/scale;
    ang=Math.atan2(ay,ax);
  }
  return {...a,ang};
}
export class Hud {
  constructor(g,v){
    this.g=g;this.v=v;this.root=$('hud');
    this.root.innerHTML=`
      <div class="bag">
        <div class="wallet"><span id="cash"></span><b id="cores"></b></div>
        <div class="stock">${icon("oil")}<b id="oil"></b></div>
        ${ammoNames.map((n,i)=>'<div class="stock" id="stock'+i+'">'+icon(['ammo','heavy','rocket'][i])+'<b id="ammo'+i+'"></b></div>').join('')}
      </div>
      <div class="status">${bar('base','基地','base')}${bar('hp','玩家','health')}</div>
      <div id="wave"></div><div id="alarm">防线告急</div>
      <div id="labels"></div><div id="floats"></div>
      <div id="reticle"><i></i><i></i><i></i><i></i><b></b></div>
      <div id="hitmark"><i></i><i></i><i></i><i></i></div>
      <div id="hint"></div>
      <div id="job"></div><div id="recall"></div><div id="result"></div>
      <div id="equip"><div id="slots"></div><div id="loaded"></div></div>
      <div id="loadtime"><b></b><i></i></div>
      <div id="keylist"></div><div id="autolog"></div><div id="flashFx"></div><div id="slash"></div>
      <div id="oilgain"></div><div id="injury"></div>
    `;
    this.markers=[];this.floats=[];this.banner=0;this.oil=0;this.oilTimer=0;
    this.lastSlots='';this.aimTarget=null;this.flash=0;this.remind=0;this.ping='';
  }
  setVisible(show){this.root.hidden=!show;}
  shape(type,iconKey,bold,name,angle=null){
    const k=this.n++;
    let el=this.markers[k];
    if(!el){el=document.createElement('div');$('labels').append(el);this.markers.push(el);}
    el.hidden=false;
    const key=[type,iconKey,bold,name,angle!==null].join('|');
    if(el.dataset.key!==key){
      el.dataset.key=key;el.className='marker '+type;
      el.innerHTML=(angle!==null?'<em>➤</em>':'')+
        '<div class="pin">'+icon(iconKey)+'</div>'+(bold?'<strong>'+bold+'</strong>':'')+(name?'<small>'+name+'</small>':'');
    }
    if(angle!==null)el.firstChild.style.transform='rotate('+angle+'rad)';
    return el;
  }
  labels(){
    const g=this.g,s=g.s,v=this.v,p=g.p,w=innerWidth,h=innerHeight;
    this.n=0;
    const placed=[];
    const [task]=g.objective;
    if(!g.active&&!g.mounted&&!g.placement){
      const list=[...stations];
      if(task==='loot'&&g.drops.length){
        const t=g.drops.reduce((a,b)=>dist(a,p)<dist(b,p)?a:b);
        list.unshift({...t,id:'loot',name:'原油',icon:'oil'});
      }
      list.sort((a,b)=>(b.id===task)-(a.id===task)||dist(a,p)-dist(b,p));
      for(let q of list){
        const primary=task===q.id;
        if(q.id==='drop'&&!s.dropped||q.id.startsWith('tray')&&!s.plants[+q.id.at(-1)].built)continue;
        if(!primary&&(!s.prefs.labels&&!this.showAll||dist(q,p)>(this.showAll?60:15.5)))continue;
        if(q.id.startsWith('pad')&&!s.level.mount&&!this.showAll)continue;
        const d=dist(p,q);
        if(!primary&&d<1.1||d<.3)continue;
        if(!primary&&!this.showAll&&!s.level.pistol&&!['siren','market','supply0'].includes(q.id))continue;
        const z=v.project(q.x,q.y,q.z);
        if(!primary&&!this.showAll&&(z.behind||z.x<.05*w||z.x>.95*w||z.y<.1*h||z.y>.86*h))continue;
        const at=waypoint({...q,y:q.y+Math.min(.86+Math.max(1,d-3)*.045,d*.41)},g,v,primary);
        if(!at)continue;
        const prize=q.id==='siren'&&s.pendingPrizes.length;
        const big=primary||prize||this.showAll||g.focus?.id===q.id||d<8||Math.hypot(at.x-w*.5,at.y-h*.5)<w*.17;
        if(!primary&&placed.some(b=>Math.abs(b.x-at.x)<(big?w*.106:w*.069)&&Math.abs(b.y-at.y)<h*.118))continue;
        if(!primary&&this.n>=(this.showAll?12:5))continue;
        const m=this.shape(primary||prize?'quest':big?'normal':'minor',q.icon,prize?'首通奖励待领':big?q.name:'',primary||this.showAll?Math.ceil(d)+' m':'',at.ang);
        move(m,at.x,at.y);placed.push(at);
      }
      for(const q of stash){
        if(s.taken.includes(q.id)||dist(q,p)>8.5)continue;
        const at=waypoint({...q,y:q.y+.46},g,v);
        if(!at||placed.some(b=>Math.hypot(b.x-at.x,b.y-at.y)<w*.056))continue;
        const m=this.shape('loot',q.icon,'','');move(m,at.x,at.y);
      }
    }
    if(g.placement&&g.showDevices){
      g.devices.forEach((q,i)=>{
        const at=waypoint({...q,y:q.y+1.42},g,v,true);if(!at)return;
        if(placed.some(b=>Math.abs(b.x-at.x)<w*.073&&Math.abs(b.y-at.y)<h*.108))return;
        const m=this.shape('normal',q.fixed?'mount':'turret',q.fixed?'固定重炮':'哨戒 '+(i+1),Math.ceil(dist(q,p))+' m',at.ang);
        move(m,at.x,at.y);placed.push(at);
      });
    }
    if(g.active){
      let hudCount=0;
      for(const e of g.mobs){
        if(!e.boss&&(g.active.remaining>5||g.active.pending>0||g.active.time<3.4))continue;
        if(hudCount++>=8)break;
        const at=waypoint({x:e.x,y:e.y+e.h+.38,z:e.z},g,v,true);if(!at)continue;
        const du=Math.max(8,Math.min(w/100,h/56.25));
        if(at.ang===null)at.y-=du*2.1;
        for(let j=0;j<4;j++){
          if(!placed.some(b=>Math.abs(b.x-at.x)<du*2.78&&Math.abs(b.y-at.y)<du*3.15))break;
          at.y+=at.y>h*.7?-du*3.22:at.y<h*.21?du*3.22:-du*3.22;
        }
        placed.push(at);
        const m=this.shape(e.boss?'boss-mark':'danger',e.boss?'kill':'target',e.boss?enemies[e.kind][0]:'',
          Math.ceil(dist(e,p))+' m',at.ang);move(m,at.x,at.y);
      }
    }
    for(let j=this.n;j<this.markers.length;j++)this.markers[j].hidden=true;
  }
  event(e){
    const g=this.g;
    if(e.type==='toast')notify(e.text,e.ok);
    if(e.type==='impact'){
      const pos=e.pos,a=this.v.project(pos.x,pos.y,pos.z);
      if(a.behind)return;
      const unit=Math.max(8,Math.min(innerWidth/100,innerHeight/56.25));
      // Bundle simultaneous splash hits near the same screen position. Show the total for that cluster.
      if(!e.weak){
        const q=this.floats.find(q=>q.t<.105&&!q.weak&&q.direct===e.direct&&
          Math.abs(a.x-q.x)<5.5*unit&&Math.abs(a.y-q.y)<3.2*unit);
        if(q){
          q.amount+=e.amount;q.el.textContent=fmt(q.amount);
          return;
        }
      }
      if(!e.direct&&this.floats.length>=6)return;
      if(this.floats.length>=14){
        const old=this.floats.findIndex(q=>!q.direct);
        this.floats.splice(Math.max(0,old),1)[0].el.remove();
      }
      const el=document.createElement('b');
      el.className='damage'+(e.weak?' weak':'')+(e.direct?'':' auto');
      el.textContent=fmt(e.amount)+(e.weak?'!':'');$('floats').append(el);
      this.floats.push({el,pos,x:a.x,y:a.y,t:0,dir:Math.random()-.5,weak:e.weak,direct:e.direct,amount:e.amount});
    }
    if(e.type==='end'){
      this.banner=e.win?4.15:3.35;
      if(g.testRun){this.banner=0;return;}
      const title=e.win?e.first?'首战告捷':'守住了！':e.reason;
      $('result').innerHTML='<h2>'+title+'</h2><div>'+e.r.name+'　拆解 '+fmt(e.kills)+' 台'+
        (e.win?(e.first?'　回警报器领取首通奖励':'　战利品已保留'):'　已保留战利品')+'</div>';
      $('result').className=e.win?'won':'lost';
    }
    if(e.type==='start'){
      this.banner=2.4;
      $('result').className='start';
      $('result').innerHTML='<h2>机潮来袭</h2><div>'+e.r.name+'　× '+fmt(e.r.n)+'</div>';
    }
    if(e.type==='oil'){
      this.oil+=e.qty;this.oilTimer=1.2;
      if(!g.s.tutorialOil&&!g.active){
        g.s.tutorialOil=true;g.changed();
        notify('原油已入包　→　到交易所注入　→　卖出后领取现金',true,5600);
      }
    }
    if(e.type==='shot'){
      if(e.i===0){$('slash').getAnimations().forEach(a=>a.cancel());$('slash').animate([
        {opacity:0,transform:'rotate(-32deg) translateX(31%)'},{opacity:.85,offset:.42},
        {opacity:0,transform:'rotate(26deg) translateX(-58%)'}],{duration:180});}
      else this.flash=.058;
    }
    if(e.type==='hurt'&&e.from){
      const p=g.p;
      const a=Math.atan2(e.from.x-p.x,p.z-e.from.z)+p.yaw;
      $('injury').style.transform='translate(-50%,-50%) rotate('+a+'rad)';
    }
  }
  inventory(){
    const g=this.g,s=g.s,w=g.tool;
    val('cash',money(s.cash));
    if(this.nCore!==s.cores){
      $('cores').innerHTML=s.cores?icon('core')+fmt(s.cores):'';this.nCore=s.cores;
    }
    val('oil',fmt(s.oil));
    for(let j=0;j<3;j++){
      $('stock'+j).hidden=j>0&&!s.plants[j].built&&!s.level[j===1?'shotgun':'rocket']&&!s.ammo[j];
      val('ammo'+j,fmt(s.ammo[j])+' / '+fmt(g.b.cap[j]));
    }
    for(const [k,a,b] of [['hp',g.health,g.b.hp],['base',g.integrity,g.b.base]]){
      $(k+'bar').style.width=100*a/b+'%';
      $(k+'bar').parentElement.classList.toggle('low',a<b*.32);
      val(k+'num',Math.ceil(a)+' / '+b);
    }
    const turret=g.turretSlot,show=g.placement?turret:g.slot;
    const key=show+'-'+turret+'-'+(s.level.turret-s.autos.length)+'-'+g.b.wep.map(x=>+x.enabled).join('');
    if(key!==this.lastSlots){
      this.lastSlots=key;
      $('slots').innerHTML=g.mounted?'<div class="slot active">'+icon('mount')+'</div>':
        g.b.wep.slice(0,turret===5?6:5).map((t,i)=>{
          const sentry=i===turret;
          const body=sentry?icon('turret')+'<b class="portable">'+(s.level.turret-s.autos.length)+'</b>':t.enabled?icon(t.icon):'';
          return '<div class="slot'+(show===i?' active':'')+(body?'':' empty')+
            '" data-slot="'+i+'"><small>'+(i+1)+'</small>'+body+'</div>';
        }).join('');
    }
    const m=w?s.mag[g.slot]:0;
    const text=g.placement?'哨戒炮台　× '+(s.level.turret-s.autos.length):!w?'尚未配备':w.name+(w.mag?'　'+m+' / '+(g.mounted?w.mag:fmt(s.ammo[w.type])):'');
    val('loaded',text);$('loaded').classList.toggle('low',!!w&&!!w.mag&&m<=w.mag*.24);
    $('loadtime').hidden=!g.reload&&!g.reclaim;
    if(g.reload||g.reclaim){
      $('loadtime').querySelector('b').textContent=g.reclaim?'正在回收':'装填中';
      $('loadtime').querySelector('i').style.width=(g.reclaim||1-g.reload/g.reloadFull)*100+'%';
    }
  }
  prompts(){
    const g=this.g,s=g.s,f=g.focus,id=f?.id||'';
    const touch=document.body.classList.contains('is-touch'),use=touch?'交互':'E',hold=touch?'长按回收':'长按 F';
    const w=g.active;
    const ui=$('wave');ui.hidden=!w;
    $('alarm').hidden=g.baseAlert<=0;
    if(w){
      const b=g.mobs.find(e=>e.boss);
      const key=w.r.id+'-'+w.remaining+'-'+(b?Math.ceil(b.hp):0);
      if(this.waveKey!==key){
        this.waveKey=key;
        ui.innerHTML='<div class="wavetag">'+icon('siren')+(g.testRun?'测试 · ':'')+w.r.name+' <b>剩余 '+w.remaining.toLocaleString('en-US')+
          '</b></div><div class="wavebar"><i style="width:'+100*(1-w.remaining/w.r.n)+'%"></i></div>'+
          (b?'<div class="bossbar">'+enemies[b.kind][0]+'<span><b style="width:'+100*b.hp/b.life+'%"></b></span>'+Math.ceil(b.hp)+'</div>':'');
      }
    }
    let prompt='';
    if(f){
      let label=f.name;
      const mounted=s.mounts.includes(id);
      if(id.startsWith('auto'))label='回收哨戒炮台';
      if(id.startsWith('pad'))label=mounted?'操作固定重炮':'架设固定重炮';
      if(id.startsWith('tray')){
        const i=+id.at(-1);
        label+='　'+fmt(Math.floor(s.plants[i].stock))+' / '+fmt(g.b.plants[i].cap);
      }
      if(id==='relay')label+=s.dropped?(g.dropAge<3?'　空投降落中':'　空投已送达'):milestones[s.medals.length]?
        '　'+s.totalKills.toLocaleString()+' / '+milestones[s.medals.length].toLocaleString():'　已集齐';
      if(id==='siren'&&s.pendingPrizes.length)label+='　有奖励待领取';
      if(id.startsWith('supply')&&!s.plants[+id.at(-1)].built)label='建造'+label;
      if(id==='drop')label=g.dropAge<3?'空投降落中　'+Math.ceil(3-g.dropAge)+' s':s.crateOpen?'拾取勋章和原油':'开启空投箱';
      if(id==='pump')label=g.b.crudeCap?'收取原油　'+fmt(s.crudeStock)+' / '+fmt(g.b.crudeCap):'采集箱　·　尚未研发抽油机';
      if(id==='market')label+='  $'+g.price.toFixed(2);
      if(id==='med'&&g.medWait>0)label+='  '+Math.ceil(g.medWait)+' s';
      prompt='<kbd>'+(id.startsWith('auto')?hold:use)+'</kbd> '+label+(mounted&&!g.active?'　<kbd>'+hold+'</kbd>'+(touch?'':' 回收'):'');
    }
    if(g.placement){
      prompt=g.preview().ok?(touch?'点「放置」部署炮台':'左键放置　右键取消'):'瞄准青色区域内的空地';
      if(!touch)prompt+='　按住 Q 查看炮台';
    }
    if(!prompt&&g.tool?.mag>0&&!s.mag[g.slot]&&!g.reload)prompt=g.mounted||s.ammo[g.tool.type]?
      (touch?'<kbd>换弹</kbd> 补充弹药':'<kbd>R</kbd> 装填'):s.level.blade?(touch?'点选拆机刀':'<kbd>1</kbd> 切换拆机刀'):'前往生产线补充弹药';
    if(this.lastPrompt!==prompt){this.lastPrompt=prompt;$('hint').innerHTML=prompt;$('hint').hidden=!prompt;}
    const obj=g.objective[1];
    $('job').hidden=!!w||g.placement||!!g.mounted;
    if(this.lastObj!==obj){this.lastObj=obj;$('job').innerHTML=icon('flag')+obj;}
    const help=w?'1–5  切换　 R  装填　 ESC  暂停':'E  互动　 TAB  设施　 H  手册　 ESC  暂停';
    val('keylist',help);
  }
  render(dt){
    if(this.root.hidden)return;
    const g=this.g,p=g.p;
    this.inventory();this.labels();this.prompts();
    const k=$('reticle');k.style.setProperty('--gap',(.48-.24*p.aim+g.kick*1.68+.021*p.moving)+'em');
    k.classList.toggle('focus',!!g.focus);
    $('hitmark').style.opacity=clamp(g.hit*12,0,1);
    $('hitmark').className=g.crit?'weak':'';
    this.banner-=dt;$('result').hidden=this.banner<=0;
    $('result').style.opacity=clamp(this.banner*3,0,1);
    this.oilTimer-=dt;
    if(this.oilTimer<=0)this.oil=0;
    $('oilgain').hidden=!this.oil;
    if(this.oil)val('oilgain','+'+fmt(this.oil));
    this.flash-=dt;
    const flash=$('flashFx');
    flash.style.opacity=clamp(this.flash*19,0,1);
    if(this.flash>0){
      if(g.slot>=1&&g.slot<=3){
        const q=this.v.arsenal.getMuzzleEffectPosition();
        const a=this.v.project(q.x,q.y,q.z);move(flash,a.x,a.y);
      }else move(flash,innerWidth*(g.mounted?.5:.58),innerHeight*.62);
    }
    $('injury').style.opacity=clamp(g.hurt*3,0,1);
    let n=0;
    const occupied=[],unit=Math.max(8,Math.min(innerWidth/100,innerHeight/56.25));
    this.floats.sort((a,b)=>Number(b.direct)-Number(a.direct)||Number(b.weak)-Number(a.weak)||a.t-b.t);
    for(const q of this.floats){
      q.t+=dt;
      if(q.t>.72){q.el.remove();continue;}
      const a=this.v.project(q.pos.x,q.pos.y,q.pos.z);
      const f=q.t/.72;
      const x=a.x+q.dir*(1+f*5.2)*unit;
      let y=a.y-unit*(1.3+5*Math.sqrt(f));
      const w=(q.weak?2.1:q.direct?1.5:1.18)*unit*(1+q.el.textContent.length*.44);
      const collides=()=>occupied.some(r=>Math.abs(x-r.x)<(w+r.w)*.68&&Math.abs(y-r.y)<2.65*unit);
      if(q.direct&&collides())y-=2.85*unit;
      const hidden=a.behind||collides()||y<unit*6;
      if(!hidden){move(q.el,x,y);occupied.push({x,y,w});}
      q.el.style.opacity=hidden?0:Math.min(1,(1-f)*3);
      this.floats[n++]=q;
    }
    this.floats.length=n;
  }
}
