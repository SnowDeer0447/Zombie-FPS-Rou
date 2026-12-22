import {skills,skillMap,skillInfo,regions,regionMap,colors,branches,roads,enemies,priceOf,currentPrize,regionOpen,
  recommend,clamp,sirenCosts,fmt,money} from './data.js';
import {claimPrize,pendingValue} from './rewards.js';
import {icon} from './icons.js';
const stepX=118,stepY=99;
function discover(g,map,n){
  if(!n.parent||(map&&g.s.allRegions))return true;
  const parent=(map?regionMap:skillMap)[n.parent];
  if(!parent.parent)return true;
  return map?g.s.cleared.includes(parent.parent):!!g.s.level[parent.parent];
}
function point(o,isMap){
  return {x:Math.round(o.x*(isMap?119:stepX)),y:Math.round(o.y*(isMap?119:stepY))};
}
const cost=(n,v)=>!v?'免费':money(v)+(n.cores?' + '+n.cores+' 核心':'');
function nodeHtml(g,n,isMap,id){
  const s=g.s,x=point(n,isMap),cleared=isMap?s.cleared.includes(n.id):s.level[n.id]===n.max;
  const open=isMap?regionOpen(s,n):!n.parent||s.level[n.parent];
  const c=isMap?(cleared?'#ffc34a':open?'#63dec2':'#b6aca0'):colors[n.group];
  const chosen=n.id===id,waiting=isMap&&s.pendingPrizes.includes(n.id);
  const valuable=isMap?!!n.core:s.level[n.id]>0;
  const title=isMap?n.name+' · '+n.n+' 台':n.name;
  return `<button class="node ${waiting?'waiting':''} ${open?'open':'locked'} ${cleared?'done':''} ${isMap?'region':''} ${n.side?'side-node':''} ${chosen?'selected':''}"
    style="--x:${x.x}px;--y:${x.y}px;--tint:${c}" data-node="${n.id}" aria-label="${title}" title="${title}">
    <span>${isMap?'<b>'+fmt(n.n)+'</b>':icon(n.icon)}${waiting?'<i>!</i>':cleared?'<i>'+icon('check')+'</i>':open?'':'<i>'+icon('lock')+'</i>'}</span>
    <small>${isMap?(n.side?'精英':n.boss?enemies[n.boss][0]:n.tier?'T'+n.tier:'起点'):n.name}</small>
    ${valuable?'<strong>'+(isMap?icon('core'):s.level[n.id])+'</strong>':''}
  </button>`;
}
function connections(g,isMap,list){
  const r=isMap?regionMap:skillMap;
  return list.filter(n=>n.parent).map(n=>{
    const a=point(r[n.parent],isMap),b=point(n,isMap);
    const earned=isMap?g.s.cleared.includes(n.id):g.s.level[n.id];
    const open=isMap?regionOpen(g.s,n):g.s.level[n.parent];
    const col=earned?'#f5b541':open?'#74d1b9':'#726755';
    return `<path d="M${a.x} ${a.y} L${b.x} ${b.y}" stroke="#17191f" stroke-width="9"/>
      <path d="M${a.x} ${a.y} L${b.x} ${b.y}" stroke="${col}" stroke-width="${open?4:3}" ${open?'':'stroke-dasharray="6 6"'}/>`;
  }).join('');
}
export class Graph{
  constructor(root,g,isMap,control,id){
    this.g=g;this.root=root;this.map=isMap;this.control=control;
    this.id=id||(isMap?(g.s.pendingPrizes[0]||recommend(g.s).id):!g.s.level.pistol?'pistol':!g.s.level.blade?'blade':'damage');
    this.list=isMap?regions:skills;this.data=isMap?regionMap:skillMap;
    this.showAll=false;
    const saved=control.graphs[+isMap];
    if(!discover(g,isMap,this.data[this.id]))this.id=isMap?recommend(g.s).id:'pistol';
    this.zoom=saved?.zoom>=.52?saved.zoom:clamp(Math.min(innerWidth/1420,innerHeight/838),.56,1.13);
    this.x=saved?.x||0;this.y=saved?.y||0;
    this.render();
  }
  render(){
    const {g,root,map}=this;
    const list=this.list.filter(n=>this.showAll||discover(g,map,n));
    this.visible=list;
    root.innerHTML=`<div class="blueprint"><div class="pan" tabindex="0" aria-label="${map?'警报区域':'研发路线'}">
      <div class="atlas"><svg class="links" viewBox="-1470 -1470 2940 2940">${map?Array.from({length:10},(_,i)=>'<circle cx="0" cy="0" r="'+119*(i+1)+'" fill="none" stroke="#dfc89f" opacity=".2" stroke-width="2" stroke-dasharray="6 10"/>').join(''):''}
      ${connections(g,map,list)}</svg>${list.map(n=>nodeHtml(g,n,map,this.id)).join('')}</div></div>
      ${!map?'<button class="research-alarm" data-do="amplifier">'+icon('siren')+' 警报扩音器　Lv.'+g.s.siren+
        (g.s.siren<sirenCosts.length?'　↑ '+money(sirenCosts[g.s.siren]):'　已满级')+'</button>':''}
      <button class="explore" data-zoom="all">${icon('map')} ${this.showAll?'已探索':'查看全图'}</button><div class="zoomset">
        <button data-zoom="out" title="缩小">${icon('minus')}</button>
        <button data-zoom="in" title="放大">${icon('plus')}</button>
        <button data-zoom="center" title="定位所选节点">${icon('aim')}</button>
        <button data-zoom="home" title="回到起点">${icon('reset')}</button></div>
      <div class="pan-tip">拖动平移　滚轮缩放</div></div><aside class="facts"></aside>`;
    this.area=root.querySelector('.pan');this.world=root.querySelector('.atlas');this.sidebar=root.querySelector('.facts');
    this.events();this.detail();this.center(this.id);
  }
  facts(){
    const g=this.g,s=g.s,n=skillMap[this.id],level=s.level[n.id],p=priceOf(n,level);
    const locked=n.parent&&!s.level[n.parent],full=level>=n.max;
    const funds=level<n.max&&s.cash>=p&&s.cores>=n.cores;
    return `<div class="fact-sup">${branches[n.group]} / R&D　${level} · ${n.max}</div>
      <div class="seal" style="--tint:${colors[n.group]}">${icon(n.icon)}</div>
      <h2>${n.name}</h2>
      <div class="tiers">${Array.from({length:n.max},(_,i)=>'<i class="'+(i<level?'on':'')+'"></i>').join('')}</div>
      <p>${skillInfo(s,n)}</p>
      ${locked?'<p class="warn">需先解锁「'+skillMap[n.parent].name+'」</p>':''}
      <div class="fact-bottom">${locked?'<button class="action" data-target="'+n.parent+'">定位前置节点</button>':
       full?'<button disabled class="action">已全部研发</button>':
       '<button class="action '+(funds?'':'poor')+'" data-do="learn">'+(level?'升级':'解锁')+'　'+cost(n,p)+'</button>'}
       ${n.id==='pistol'&&level&&!s.level.blade?'<button class="secondary" data-target="blade">再领一把免费拆机刀</button>':''}
       <small>已研发　${skills.filter(t=>s.level[t.id]>0).length} / ${skills.length}</small></div>`;
  }
  zone(){
    const g=this.g,s=g.s,r=regionMap[this.id],done=s.cleared.includes(r.id),open=regionOpen(s,r);
    const waiting=s.pendingPrizes.includes(r.id),prize=waiting?pendingValue(s,r):currentPrize(s,r);
    const gate=r.parent&&!s.cleared.includes(r.parent);
    return `<div class="fact-sup">${r.road<0?'起始区域':roads[r.road]} / ${r.side?'精英':done?'已完成':'防守'}</div>
      ${r.boss?'<img class="portrait" src="./ui/bosses/'+r.boss+'.webp" alt="'+enemies[r.boss][0]+'">':''}
      <h2>${r.name}</h2>
      <div class="big-count">${icon('kill')} ${r.n.toLocaleString('en-US')} <small>台</small></div>
      <div class="roster">${r.roster.map(([id,n])=>'<div><span>'+enemies[id][0]+'</span><b>× '+fmt(n)+'</b></div>').join('')}</div>
      <p class="prize">${done&&!waiting?'首通奖励已领取　·　重玩可回收原油':(waiting?'待领取':'首通奖励')+'　'+(prize?money(prize):'')+(r.core?icon('core')+' '+r.core:'')+(r.oilPrize?icon('oil')+' '+r.oilPrize+' 桶':'')}</p>
      <div class="fact-bottom">
      ${waiting?'<button class="action" data-do="claim">'+icon('tray')+' 领取奖励</button>':open?'<button class="action red" data-do="wave">'+icon('siren')+' 拉响警报</button>':
        gate?'<button class="action" data-target="'+r.parent+'">定位前置区域</button>':
          '<p class="warn">需要 '+r.req+' 级警报器</p>'}
      ${s.siren<sirenCosts.length?'<button class="secondary" data-do="boost">警报器 Lv.'+s.siren+'　升级 '+money(sirenCosts[s.siren])+'</button>':'<small>警报器已满级</small>'}
      <small>已完成　${s.cleared.length} / ${regions.length} 区域</small></div>`;
  }
  detail(){this.sidebar.innerHTML=this.map?this.zone():this.facts();}
  refresh(){
    const vis=this.list.filter(n=>this.showAll||discover(this.g,this.map,n));
    this.world.querySelectorAll('.node').forEach(el=>el.remove());
    this.world.insertAdjacentHTML('beforeend',vis.map(n=>nodeHtml(this.g,n,this.map,this.id)).join(''));
    this.visible=vis;
    const svg=this.world.querySelector('svg.links');
    svg.querySelectorAll('path').forEach(p=>p.remove());
    svg.insertAdjacentHTML('beforeend',connections(this.g,this.map,vis));
    this.detail();
  }
  choose(id,align=false){
    if(!this.data[id])return;
    this.id=id;
    this.world.querySelectorAll('.node').forEach(el=>el.classList.toggle('selected',el.dataset.node===id));
    this.detail();this.sidebar.scrollTop=0;
    if(align)this.center(id);
  }
  apply(){
    const reach=this.map?1280:675;
    this.x=clamp(this.x,-reach*this.zoom,reach*this.zoom);
    this.y=clamp(this.y,-reach*this.zoom,reach*this.zoom);
    this.world.style.transform='translate('+this.x+'px,'+this.y+'px) scale('+this.zoom+')';
    this.control.graphs[+this.map]={x:this.x,y:this.y,zoom:this.zoom,id:this.id};
  }
  center(id){
    const pt=point(this.data[id],this.map);this.x=-pt.x*this.zoom;this.y=-pt.y*this.zoom;this.apply();
  }
  scale(f,x=0,y=0){
    const old=this.zoom;this.zoom=clamp(this.zoom*f,.22,1.75);
    this.x=x+(this.x-x)*this.zoom/old;this.y=y+(this.y-y)*this.zoom/old;this.apply();
  }
  events(){
    const a=this.area;
    let drag=null,moved=false;
    const amplifier=this.root.querySelector('[data-do=amplifier]');
    if(amplifier){
      amplifier.disabled=this.g.s.siren>=sirenCosts.length;
      amplifier.onclick=()=>{
        if(this.g.upgradeSiren()){
          const n=this.g.s.siren;
          amplifier.disabled=n>=sirenCosts.length;
          amplifier.innerHTML=icon('siren')+' 警报扩音器　Lv.'+n+(n<sirenCosts.length?'　↑ '+money(sirenCosts[n]):'　已满级');
          this.detail();
        }
      };
    }
    a.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      moved=false;drag={x:e.clientX,y:e.clientY,sx:this.x,sy:this.y,id:e.pointerId};
    });
    a.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const x=e.clientX-drag.x,y=e.clientY-drag.y;
      if(Math.hypot(x,y)>5||moved){
        if(!moved)a.setPointerCapture(e.pointerId);
        moved=true;this.x=drag.sx+x;this.y=drag.sy+y;this.apply();
      }
    });
    a.onpointerup=a.onpointercancel=a.onlostpointercapture=()=>drag=null;
    a.addEventListener('click',e=>{const n=e.target.closest('[data-node]');if(!moved&&n)this.choose(n.dataset.node);});
    a.addEventListener('wheel',e=>{
      e.preventDefault();const r=a.getBoundingClientRect();
      this.scale(Math.exp(clamp(-e.deltaY*.0016,-.55,.55)),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
    },{passive:false});
    this.root.querySelector('.explore').onclick=()=>{
      this.showAll=!this.showAll;
      if(!this.showAll&&!discover(this.g,this.map,this.data[this.id]))this.id=this.map?recommend(this.g.s).id:'pistol';
      this.zoom=this.showAll?clamp(Math.min(this.area.clientWidth/(this.map?2660:1360),this.area.clientHeight/(this.map?2660:1110)),.2,.94):
        clamp(Math.min(innerWidth/1420,innerHeight/838),.56,1.13);
      this.render();
      if(this.showAll){this.x=0;this.y=this.map?0:-.5*stepY*this.zoom;this.apply();}
    };
    this.root.querySelector('.zoomset').onclick=e=>{
      const z=e.target.closest('button')?.dataset.zoom;
      if(z==='center')this.center(this.id);
      else if(z==='home')this.choose(this.map?'start':'pistol',true);
      else if(z)this.scale(z==='out'?.8:1.25);
    };
    this.sidebar.onclick=e=>{
      const btn=e.target.closest('button');if(!btn)return;
      if(btn.dataset.target)this.choose(btn.dataset.target,true);
      if(btn.dataset.do==='learn'&&this.g.acquire(this.id))this.refresh();
      if(btn.dataset.do==='boost'&&this.g.upgradeSiren())this.refresh();
      if(btn.dataset.do==='claim'&&claimPrize(this.g,this.id)){
        const target=this.g.s.pendingPrizes[0]||recommend(this.g.s).id;
        this.id=target;this.refresh();this.center(target);
        this.sidebar.scrollTop=0;
      }
      if(btn.dataset.do==='wave'&&this.g.start(this.id))this.control.resume();
    };
  }
}
