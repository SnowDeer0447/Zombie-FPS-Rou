import {SAVE_KEY,ground,clamp,ease} from './data.js';
import {trial} from './boss-test.js';
import {Game} from './combat.js';
import {View} from './view.js';
import {Panels} from './panels.js';
import {Sound} from './sound.js';
import {Input} from './input.js';
import {Hud,notify} from './hud.js';
const $=id=>document.getElementById(id);
const canvas=$('field');
let campaignStarted=false,saveOK=true,ready=false,hasWarned=false;
let lastWritten=null;
function readSave(){
  try{
    lastWritten=localStorage.getItem(SAVE_KEY);
    return JSON.parse(lastWritten||'null');
  }catch{saveOK=false;return null;}
}
// Replace the one campaign key atomically, without deleting anything first.
// An older tab must not autosave its old run over a newly created campaign.
function writeCampaign(state,fieldOil){
  if(localStorage.getItem(SAVE_KEY)!==lastWritten)return false;
  const text=JSON.stringify({...state,fieldOil});
  localStorage.setItem(SAVE_KEY,text);
  lastWritten=text;
  return true;
}
const saved=readSave();
const game=new Game(saved);
if(Array.isArray(saved?.fieldOil)){
  for(const p of saved.fieldOil.slice(0,181)){
    if(!p||!Number.isFinite(p.x+p.z+p.n)||p.n<1||p.n>1e10||Math.abs(p.x)>27||p.z< -95||p.z>1)continue;
    game.drops.push({x:p.x,z:p.z,y:ground(p.x,p.z)+.34,n:Math.floor(p.n),vy:0,age:1,seed:1});
  }
}
function save(force=false){
  if(!campaignStarted||game.testRun||!ready||!game.s.intro||!game.dirty&&!force)return;
  try{
    const fieldOil=game.drops.map(({x,z,n})=>({x,z,n}));
    if(!writeCampaign(game.s,fieldOil)){
      saveOK=false;
      if(!hasWarned){notify('其他页面已更新存档。请刷新页面继续，当前进度不会覆盖新存档。',false,6000);hasWarned=true;}
      return;
    }
    game.dirty=false;saveOK=true;
  }catch{
    saveOK=false;
    if(!hasWarned){notify('当前浏览器无法保存，请保持游戏窗口打开',false);hasWarned=true;}
  }
}
function progress(n,text){
  $('loading').textContent=text;
  $('loadBar').style.width=n*100+'%';
}
const next=()=>new Promise(r=>requestAnimationFrame(r));
function fatal(error){
  console.error(error);
  $('load').hidden=false;
  $('loading').innerHTML='场景加载失败，请确认浏览器支持 WebGL 2 并已开启硬件加速。<br><a href="./oil.html">重试</a>　<a href="./">返回主菜单</a>';
}
async function start(){
  const touch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0&&!matchMedia('(hover: hover)').matches;
  document.body.classList.toggle('is-touch',touch);
  progress(.12,'读取本地美术资源');await next();
  const view=new View(canvas,game);
  await view.load(progress);
  const hud=new Hud(game,view),sound=new Sound(game);
  let frameTime=performance.now(),input,acc=0,lastSave=0,renderUI=0,frame=0,running=true;
  let opening=game.s.intro?0:1.65;
  // Input and renderer retain this Game instance. Keep the real save and field arrays
  // separate and restore their exact references on leaving the test.
  let normal=null;
  function swap(next){
    for(const k of Object.keys(game))delete game[k];
    Object.assign(game,next);
    hud.banner=hud.flash=hud.oil=hud.oilTimer=0;hud.waveKey='';
    for(const f of hud.floats)f.el.remove();
    hud.floats.length=0;
    view.fx.parts.length=view.fx.streak.length=view.fx.craters.length=0;
    view.resize();sound.configure();input.reset();renderUI=0;
  }
  const panels=new Panels(game,{
    hasSave:()=>lastWritten!==null,
    newCampaign(){
      if(game.testRun||campaignStarted||!ready)return false;
      const next=new Game();
      next.s.prefs={...game.s.prefs};
      next.s.intro=true;
      try{
        if(!writeCampaign(next.s,[])){
          notify('存档已在其他页面更改，请刷新后再试。',false,5000);return false;
        }
      }catch{
        notify('新存档写入失败，原存档未清除。请检查浏览器存储空间。',false,5000);
        return false;
      }
      saveOK=true;hasWarned=false;
      swap(next);panels.graphs=[];
      return true;
    },
    testSource:()=>normal?.s||game.s,
    startTest(options){
      const next=trial(normal?.s||game.s,options);
      if(!normal)normal={...game};
      swap(next);
    },
    leaveTest(back){
      if(normal){swap(normal);normal=null;}
      opening=0;view.intro=back==='pause'?0:.76;
    },
    panel(id){
      input?.release();$('notices').replaceChildren();
      hud.setVisible(false);$('touch').hidden=true;
      sound.run(!['intro','pause','help','prefs','retry','restart','boss','summary'].includes(id));
      renderUI=0;save(true);
    },
    resume(){
      if(!game.testRun)campaignStarted=true;
      game.s.intro=true;game.changed();opening=0;view.intro=0;
      hud.setVisible(true);$('touch').hidden=!touch;
      canvas.focus({preventScroll:true});input.reset();input.capture();
      sound.run(true);frameTime=performance.now();acc=0;save(true);
    },
    home(){
      save(true);running=false;sound.run(false);
      location.assign(new URL('./',document.baseURI).href);
    },
    sound:()=>sound.click(),
    settings(k){sound.configure();if(k==='quality')view.resize();renderUI=0;},
    saveInfo:()=>saveOK?'自动存档　·　战斗中离开会从前哨继续':'当前浏览器无法保存进度',
  });
  input=new Input(canvas,game,hud,panels,touch);
  function flush(){
    for(const event of game.events){
      if(event.type==='facilityUnlock'){save(true);continue;}
      if(event.type==='panel')panels.open(event.id);
      if(event.type==='medal')panels.open('medal');
      if(event.type==='end'&&game.testRun)panels.open('summary');
      hud.event(event);view.event(event);sound.event(event);
      if(['start','end','upgrade','medal','claim','openCrate'].includes(event.type))save(true);
    }
    game.events.length=0;
  }
  function loop(now){
    if(!running)return;
    const dt=clamp((now-frameTime)/1000,0,.085);
    frameTime=now;
    const id=panels.id;
    if(!id){
      acc+=dt;
      const state=input.read();
      const step=1/90;
      while(acc>=step){
        if(state.turnX||state.turnY)game.turn(state.turnX*step*880,state.turnY*step*620);
        game.tick(step,state);acc-=step;
      }
      flush();
    }else{
      acc=0;
      if(id==='intro'){
        game.clock+=dt;
        opening=Math.max(0,opening-dt);
        view.intro=.76+.24*ease(opening/1.65);
      }else if(!['pause','help','prefs','retry','restart','boss','summary'].includes(id)){
        game.economyStep(dt);panels.update();
      }
      flush();
    }
    renderUI-=dt;
    if(!panels.id||renderUI<=0){
      view.draw(dt);
      hud.render(dt);
      renderUI=panels.id==='intro'?1/45:1/12;
      frame++;
    }
    sound.mix();
    if(now-lastSave>1500){lastSave=now;save();}
    requestAnimationFrame(loop);
  }
  window.addEventListener('resize',()=>{view.resize();renderUI=0;});
  window.addEventListener('pagehide',()=>save(true));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save(true);});
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();save(true);running=false;input.release();
    $('load').hidden=false;$('loading').innerHTML='图形设备已断开。<a href="./oil.html">重新进入前哨</a>';
  });
  progress(.94,'准备前哨');
  panels.open('intro');view.intro=1;view.draw(.016);await next();
  $('load').hidden=true;ready=true;
  if(!saveOK)notify('存档无法读取，当前为临时进度',false);
  frameTime=performance.now();requestAnimationFrame(loop);
}
start().catch(fatal);
