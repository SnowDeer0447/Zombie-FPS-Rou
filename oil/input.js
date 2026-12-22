// Mouse capture, keyboard and touch share a single, explicitly reset input state.
export class Input {
  constructor(canvas,g,hud,control,touch){
    this.canvas=canvas;this.g=g;this.hud=hud;this.control=control;
    this.keys=new Set();this.down={};this.touch=touch;this.touchOwners=new Map();
    this.axis={x:0,y:0};this.locked=false;this.drag=false;this.soft=false;
    if(touch)this.touchPad();
    this.handlers();
  }
  reset(){
    this.useHold=null;this.down={};this.keys.clear();this.touchOwners.clear();this.drag=false;
    this.axis.x=this.axis.y=0;this.hud.showAll=false;
    this.g.showDevices=false;
    if(this.stick)this.stick.style.transform='';
    this.joy=this.aimTouch=null;
  }
  capture(mouse=false){
    if((this.touch&&!mouse)||this.control.id||document.pointerLockElement===this.canvas)return;
    try{
      const r=this.canvas.requestPointerLock();
      r?.catch(()=>this.fallback());
    }catch{this.fallback();}
  }
  fallback(){
    if(this.control.id||this.locked||this.soft)return;
    this.soft=true;this.g.toast('按住中键拖动视角，或用方向键转向');
  }
  release(){
    this.reset();
    if(document.pointerLockElement===this.canvas)document.exitPointerLock();
  }
  attack(){
    // Placement is a single action. Keeping this button held must never spend ammunition.
    if(this.g.placement){this.down.fire=false;this.g.place();return;}
    this.down.fire=true;this.g.fire();
  }
  updateUse(released=false){
    const hold=this.useHold;
    if(!hold)return;
    if(this.control.id||this.g.facilityTarget()!==hold.id){
      this.useHold=null;return;
    }
    const ready=performance.now()-hold.start>=3000;
    if(!ready&&!released)return;
    this.useHold=null;
    if(ready)this.g.unlockFacility(hold.id);
    else this.g.interact();
  }
  read(){
    this.updateUse();
    if(this.touch)this.touchLabels();
    const k=code=>Number(this.keys.has(code)),d=this.down;
    this.g.showDevices=!!(this.g.placement&&(this.touch||k('KeyQ')));
    return {forward:k('KeyW')-k('KeyS')-this.axis.y,
      right:k('KeyD')-k('KeyA')+this.axis.x,
      turnX:k('ArrowRight')-k('ArrowLeft'),turnY:k('ArrowDown')-k('ArrowUp'),
      run:!!(k('ShiftLeft')||k('ShiftRight')||this.axis.y<-.78),aim:!this.g.placement&&(d.aim||k('KeyQ')),
      jump:k('Space')||d.jump,fire:d.fire,reclaim:k('KeyF')||d.reclaim};
  }
  handlers(){
    const c=this.canvas,g=this.g,ui=this.control;
    document.addEventListener('pointerlockchange',()=>{
      const was=this.locked;this.locked=document.pointerLockElement===c;
      if(this.locked){
        if(ui.id){document.exitPointerLock();return;}
        this.soft=false;
      }
      if(!this.locked&&was&&!ui.id)ui.open('pause');
    });
    document.addEventListener('pointerlockerror',()=>this.fallback());
    document.addEventListener('keydown',e=>{
      const k=e.code;
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      if(ui.id){
        if(e.repeat)return;
        if(k==='Escape'||k==='KeyE'&&ui.id!=='intro'){e.preventDefault();ui.close();}
        else if(k==='Enter'&&e.target.tagName!=='BUTTON'&&ui.id==='intro'){
          if(g.s.intro)ui.resume();else ui.click('newGame');
        }
        return;
      }
      if(k==='Escape'){
        e.preventDefault();
        if(g.placement){g.placement=false;return;}
        ui.open('pause');return;
      }
      if(['Space','Tab','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(k))e.preventDefault();
      this.keys.add(k);
      if(e.repeat)return;
      if(k==='KeyE'){
        const id=g.facilityTarget?.();
        if(id)this.useHold={id,start:performance.now()};
        else g.interact();
      }
      if(k==='KeyR')g.beginReload();
      if(k==='KeyH')ui.open('help');
      if(k==='KeyP')ui.open('pause');
      if(k==='Tab')this.hud.showAll=true;
      if(/^(Digit|Numpad)[1-6]$/.test(k)){this.down.fire=false;g.shortcut(+k.at(-1)-1);}
    });
    document.addEventListener('keyup',e=>{
      this.keys.delete(e.code);
      if(e.code==='KeyE')this.updateUse(true);
      if(e.code==='Tab')this.hud.showAll=!!this.down.labels;
    });
    document.addEventListener('mousemove',e=>{
      if(!ui.id&&(this.locked||this.drag||this.soft&&(e.buttons&2)))g.turn(e.movementX,e.movementY);
    });
    c.addEventListener('mousedown',e=>{
      if(ui.id||e.sourceCapabilities?.firesTouchEvents)return;
      if(e.button===1){e.preventDefault();this.drag=true;return;}
      if(!this.locked){this.capture(true);if(!this.soft)return;}
      if(e.button===0)this.attack();
      if(e.button===2){if(g.placement)g.placement=false;else this.down.aim=true;}
    });
    document.addEventListener('mouseup',e=>{
      if(e.sourceCapabilities?.firesTouchEvents)return;
      if(e.button===0)this.down.fire=false;
      if(e.button===1)this.drag=false;
      if(e.button===2)this.down.aim=false;
    });
    c.addEventListener('contextmenu',e=>e.preventDefault());
    c.addEventListener('wheel',e=>{
      if(ui.id)return;e.preventDefault();
      if(Math.abs(e.deltaY)>0)g.cycle(Math.sign(e.deltaY));
    },{passive:false});
    const pause=()=>{this.reset();if(!ui.id)ui.open('pause');};
    window.addEventListener('blur',pause);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  }
  touchLabels(){
    const g=this.g,buttons=this.touchButtons;
    const placing=!!g.placement;
    if(this.wasPlacing!==placing){
      this.wasPlacing=placing;
      buttons.fire.textContent=placing?'放置':'攻击';
      buttons.aim.textContent=placing?'取消':'瞄准';
    }
    const reclaim=!g.active&&!placing&&!g.mounted&&(g.s.autos.length||g.s.mounts.length);
    if(this.canReclaim!==!!reclaim){
      this.canReclaim=!!reclaim;
      buttons.reclaim.hidden=!reclaim;
    }
    if(this.canLocate!==!g.active){
      this.canLocate=!g.active;
      buttons.labels.hidden=!!g.active;
    }
  }
  touchPad(){
    const root=document.getElementById('touch'),g=this.g,c=this.canvas;
    const actions={interact:'交互',fire:'攻击',jump:'跳',reload:'换弹',cycle:'切换',aim:'瞄准',reclaim:'回收',pause:'暂停',labels:'设施'};
    root.innerHTML='<div id="walkpad"><i></i></div>'+Object.entries(actions).map(
      ([id,label])=>'<button data-act="'+id+'">'+label+'</button>').join('');
    this.touchButtons=Object.fromEntries([...root.querySelectorAll('button')].map(b=>[b.dataset.act,b]));
    this.touchLabels();
    // Suppress the synthesized tap when an action immediately opens a panel under the same finger.
    root.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
    // A pointer owns its control until release, cancellation or focus loss.
    const onEnd=(el,fn)=>{el.onpointerup=el.onpointercancel=el.onlostpointercapture=fn;};
    document.getElementById('slots').addEventListener('pointerdown',e=>{
      const slot=e.target.closest('[data-slot]');
      if(!slot||this.control.id)return;
      e.preventDefault();this.down.fire=false;g.shortcut(+slot.dataset.slot);
    });
    const pad=root.querySelector('#walkpad');
    this.stick=pad.firstChild;
    const updateJoy=e=>{
      const r=pad.getBoundingClientRect();
      let x=(e.clientX-r.left-r.width/2)/(r.width*.36),y=(e.clientY-r.top-r.height/2)/(r.height*.36);
      const len=Math.max(1,Math.hypot(x,y));x/=len;y/=len;
      this.axis={x,y};this.stick.style.transform='translate('+x*r.width*.32+'px,'+y*r.height*.32+'px)';
    };
    pad.onpointerdown=e=>{
      if(this.control.id||this.joy!=null)return;
      e.preventDefault();this.joy=e.pointerId;pad.setPointerCapture(e.pointerId);updateJoy(e);
    };
    pad.onpointermove=e=>{if(this.joy===e.pointerId)updateJoy(e);};
    onEnd(pad,e=>{
      if(this.joy!==e.pointerId)return;
      this.joy=null;this.axis={x:0,y:0};this.stick.style.transform='';
    });
    c.onpointerdown=e=>{
      if(this.control.id||this.aimTouch!=null||e.pointerType==='mouse')return;
      e.preventDefault();this.aimTouch=e.pointerId;c.setPointerCapture(e.pointerId);this.oldX=e.clientX;this.oldY=e.clientY;
    };
    c.onpointermove=e=>{
      if(this.aimTouch!==e.pointerId)return;
      g.turn((e.clientX-this.oldX)*3.3,(e.clientY-this.oldY)*3.3);
      this.oldX=e.clientX;this.oldY=e.clientY;
    };
    onEnd(c,e=>{if(this.aimTouch===e.pointerId)this.aimTouch=null;});
    for(const b of Object.values(this.touchButtons)){
      const act=b.dataset.act;
      b.onpointerdown=e=>{
        e.preventDefault();
        if(this.control.id||this.touchOwners.has(act))return;
        this.touchOwners.set(act,e.pointerId);b.setPointerCapture(e.pointerId);
        if(act==='interact')g.interact();
        else if(act==='pause')this.control.open('pause');
        else if(act==='cycle')g.cycle(1);
        else if(act==='reload')g.beginReload();
        else if(act==='aim'&&g.placement)g.placement=false;
        else if(act==='fire')this.attack();
        else {this.down[act]=true;if(act==='labels')this.hud.showAll=true;}
      };
      onEnd(b,e=>{
        if(this.touchOwners.get(act)!==e.pointerId)return;
        this.touchOwners.delete(act);this.down[act]=false;
        if(act==='labels')this.hud.showAll=this.keys.has('Tab');
      });
    }
  }
}
