import {GameAudio} from './art.js';
const ids=['shotgun','pistol','rifle','shotgun','sniper','shotgun'];
export class Sound{
  constructor(g){
    this.g=g;this.bank=new GameAudio(false);this.a=this.bank.audio;this.music=this.bank.music;
    this.on=false;this.configure();
  }
  configure(){
    this.a.setMasterVolume(.78);
    this.a.setEffectsVolume(this.g.s.prefs.volume);this.music.setVolume(this.g.s.prefs.music);
  }
  run(yes){
    if(yes){
      this.bank.resume().catch(()=>{});
      this.configure();
    }
    this.on=yes;this.a.setGameplayActive(yes);this.mix();
  }
  mix(){
    const w=this.g.active;
    this.music.update({on:this.on,fight:!!w,level:w?1+w.r.tier*2:1,boss:!!w?.r.boss});
  }
  click(){if(this.a.audible)this.bank.sounds.play('beep',.16);}
  event(e){
    const a=this.a,m=this.bank.sounds;
    if(!a.audible)return;
    const at=e.pos||e.e||e.from;
    const pan=at?Math.max(-1,Math.min(1,((at.x-this.g.p.x)*Math.cos(this.g.p.yaw)-(at.z-this.g.p.z)*Math.sin(this.g.p.yaw))*.07)):0;
    switch(e.type){
      case 'shot':if(e.i===0)m.play('cut',.61);else a.playShoot(ids[e.i]);break;
      case 'empty':a.playEmpty(ids[e.i]);break;
      case 'equip':if(e.slot>=0)a.playEquip(ids[e.slot]);break;
      case 'reload':
        if(e.phase==='start')a.playReloadStart(ids[e.i]);
        if(e.phase==='insert')a.playReloadInsert(ids[e.i]);
        if(e.phase==='remove')a.playReloadRemove(ids[e.i]);
        if(e.phase==='end')a.playReloadEnd(ids[e.i]);
        break;
      case 'kill':
        if(a.allow('oilKill',.078)){a.playKill(e.weak);m.play(e.e.boss?'clangBig':'clang',.28,pan);a.playWorld('enemyFall',.21,pan);}
        break;
      case 'impact':if(e.direct&&a.allow('oilHit',.052))a.playHit(e.weak);break;
      case 'auto':if(a.allow('auto',.08))a.playWorld('enemyShoot',.26,pan);break;
      case 'burst':if(a.allow('oilBurst',.11))m.play('blast',.47,pan);break;
      case 'jump':case 'land':a.playWorld(e.type,.27);break;
      case 'step':a.playFootstep(e.metal?'metal':'gravel',.12);break;
      case 'hurt':if(a.allow('oilHurt',.2))a.playPlayerHurt();break;
      case 'alarm':a.playWorld('lowHealth',.31);break;
      case 'start':a.playUI('waveStart');m.play('spawn',.51);break;
      case 'end':if(e.win)this.music.sting();else{a.playPlayerDeath();this.music.fall();}break;
      case 'drop':case 'medal':this.music.sting();break;
      case 'upgrade':case 'coin':case 'pickup':case 'buy':m.play('pickup',.28);break;
      case 'deposit':m.play('hiss',.32);break;
    }
  }
}
