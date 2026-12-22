import {T,WorldComicRenderer,FinalPostPass,ProceduralArsenal,ViewmodelPass,setNprWearEnabled,
  applySurfaceMaps,loadSurfaceMaps,syncNprUniforms,PALETTE_STATE,WORLD_INK_PARAMS,EXPOSURE_GLOBALS,
  POST_PARAMS,WORLD_SUN_DIR,WORLD_SUN_T,WORLD_SUN_B} from './art.js';
import {clamp,rng,ground} from './data.js';
import {Kit,join,pi,X,Z,ink,black,iron,slate,white,yellow,red,teal,mint} from './mesh.js';
import {landscape,salvage} from './canyon.js';
import {outpost} from './outpost.js';
import {Crowd} from './crowd.js';
import {FieldOverlay} from './field.js';
import {Particles} from './effects.js';
const {sin,cos}=Math;
const weapon=['','pistol','rifle','shotgun','',''];
function gauntlet(k){
  k.box(0,-.018,.012,.179,.214,.184,ink,[.01,.13,.04]);
  for(let i=0;i<4;i++){
    const y=.06-i*.044;
    k.box(-.022,y,-.09,.132,.042,.065,0x363947,[-.05,0,.04]);
    k.box(.053,y,-.07,.078,.044,.09,0x8b7d61,[0,-.55,.08]);
    k.box(-.062,y,-.123,.058,.034,.038,iron,[0,.58,.05]);
  }
  k.box(-.08,.082,-.043,.066,.084,.131,iron,[.48,.13,.29]);
  k.box(.086,-.01,.021,.042,.128,.133,red,[0,-.16,0]);
}
// Keep the gauntlet anchored to the lower right while the wrist turns through the slash.
function sleeve(){
  const k=new Kit('flat');
  k.cyl(0,.08,0,.089,.16,ink,null,8);
  k.cyl(0,.228,0,.111,.155,yellow,null,8,1.05);
  k.cyl(0,.315,0,.112,.049,ink,null,8);
  k.cyl(0,.68,0,.12,.69,iron,null,8,1.15);
  k.cyl(0,.46,0,.133,.196,slate,null,8,1.03);
  k.cyl(0,.498,0,.136,.037,red,null,8,1.03);
  return k.make(null,false,'Gauntlet',true);
}
function blade(){
  const k=new Kit('flat');gauntlet(k);
  k.cyl(0,-.01,0,.052,.424,black,null,8).cyl(0,-.186,0,.075,.066,yellow,null,8)
    .box(0,.173,0,.291,.052,.115,ink).box(0,.186,0,.258,.049,.099,yellow);
  const profile=[[-.071,.2],[.072,.2],[.07,.53],[.155,.8],[.133,.898],[.065,.987],[-.071,.725]];
  function shape(points,z,d,col){
    const g=new T.ExtrudeGeometry(new T.Shape(points.map(p=>new T.Vector2(...p))),{depth:d,bevelEnabled:false});
    k.add(g,col,new T.Matrix4().makeTranslation(0,0,z));
  }
  shape(profile,-.019,.038,ink);
  shape([[-.061,.21],[.06,.21],[.058,.529],[.143,.805],[.122,.89],[.066,.961],[-.061,.722]],.0194,.004,0xbfc6c9);
  shape([[-.055,.23],[.025,.23],[.028,.55],[.088,.766],[.055,.788],[-.055,.688]],.024,.004,0x505762);
  shape([[-.059,.712],[.077,.841],[.077,.933],[.062,.962]],.024,.004,white);
  k.box(-.031,.435,.031,.035,.394,.012,yellow);
  for(let j=0;j<4;j++)k.box(-.031,.298+j*.069,.041,.05,.029,.01,ink,[0,0,-.48]);
  for(const y of [.24,.6])k.cyl(.006,y,.039,.017,.047,black,X,7);
  for(let j=0;j<4;j++)k.box(.021+j*.009,.49+j*.056,.029,.037,.013,.009,white,[0,0,.54]);
  return k.make(null,false,'Scrap cleaver',true);
}
function cannon(fixed){
  const k=new Kit('flat');
  const c=fixed?0xdd5130:0xe29422;
  k.cyl(0,0,-.46,.158,1.03,iron,X,10);
  for(const z of [-.28,-.55,-.93]){
    k.cyl(0,0,z,.182,.148,ink,X,10).cyl(0,0,z-.015,.192,.072,c,X,10);
  }
  k.box(0,0,-.12,.36,.311,.367,c).box(0,.14,-.216,.227,.062,.42,ink);
  k.box(0,.075,.068,.295,.072,.028,iron);
  for(let i=0;i<4;i++)k.box(-.093+i*.064,.076,.087,.043,.029,.015,mint);
  k.cyl(0,-.041,.089,.087,.045,ink,X,10);
  k.cyl(0,-.041,.12,.063,.022,slate,X,10);
  for(const s of [-1,1]){
    k.box(.2*s,-.023,-.16,.072,.189,.31,ink);
    k.box(.168*s,.109,-.325,.028,.09,.29,white);
    k.box(.061*s,.21,-.39,.016,.114,.055,black);
    k.box(.062*s,.269,-.39,.027,.021,.052,mint);
    if(fixed)k.box(s*.287,-.115,-.4,.18,.322,.44,iron);
  }
  return k.make(null,false,fixed?'Seated cannon':'Heavy launcher');
}
export class View {
  constructor(canvas,g){
    this.g=g;this.canvas=canvas;this.intro=0;this.pose=-2;this.freeCam=null;
    const r=this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=EXPOSURE_GLOBALS.exposure;
    r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.shadowMap.autoUpdate=false;
    this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(77,1,.052,290);
    this.scene.add(this.camera);this.camera.rotation.order='YXZ';
    this.scene.background=new T.Color(0xffbc68);this.scene.fog=new T.Fog(0xffc181,36,121);
    const world=this.world=join(this.scene),ambient=new T.HemisphereLight(0xffeddf,0xffb688,1.68);
    const key=new T.DirectionalLight(0xffe2ba,3.13);
    key.position.set(-38,52,-54);key.target.position.set(0,0,-4);
    key.castShadow=true;key.shadow.mapSize.set(2048,2048);
    Object.assign(key.shadow.camera,{left:-48,right:48,bottom:-45,top:45,near:1,far:160});
    key.shadow.normalBias=.08;key.shadow.bias=-.00038;
    this.scene.add(ambient,key,key.target);
    this.key=key;
    const back=new T.DirectionalLight(0xfff7e8,.61);back.position.set(0,6,24);this.scene.add(back);
    Object.assign(PALETTE_STATE.skyDome,{zenith:'#763c66',mid:'#e86649',horizon:'#ffd16b',
      cloud:'#ff9164',sun:'#fff9c4',ink:'#772e43'});
    PALETTE_STATE.haze='#f1a168';
    Object.assign(WORLD_INK_PARAMS.sky,{enabled:true,sun:.136,rays:.49,bands:9,outline:.6,clouds:.54});
    WORLD_SUN_DIR.set(.055,.207,-1).normalize();
    WORLD_SUN_T.crossVectors(new T.Vector3(0,1,0),WORLD_SUN_DIR).normalize();
    WORLD_SUN_B.crossVectors(WORLD_SUN_DIR,WORLD_SUN_T).normalize();
    setNprWearEnabled(false,false);syncNprUniforms();
    this.comic=new WorldComicRenderer(r,world);this.comic.setEnabled(true);
    // The arena's early-depth shader biases only patched materials. The unpatched instanced
    // machines must write their own depth, otherwise plates occlude their colour pass.
    WORLD_INK_PARAMS.prepass=false;
    this.comic.inkFar=0;
    Object.assign(WORLD_INK_PARAMS.enemy,{ink:.82,halo:.18,haloPx:1.12,haloColor:'#ffbd5f'});
    const bodies=join(this.scene);this.comic.worldRoots.add(bodies);this.comic.machineRoots.add(bodies);
    this.crowd=new Crowd(bodies,world,join(this.scene));this.fx=new Particles(this.scene);
    this.field=new FieldOverlay(this.scene);
    this.arsenal=new ProceduralArsenal({camera:this.camera,normalFov:92,detail:'high'});
    this.post=new FinalPostPass(r);
    this.handScene=new T.Scene();
    this.handCam=new T.PerspectiveCamera(60,1,.009,5);
    const handLight=new T.DirectionalLight(0xffefce,2.34);
    handLight.position.set(-2,4,1);
    this.handScene.add(handLight,new T.AmbientLight(0xffeddf,1.39));
    this.blade=blade();this.launcher=cannon(false);this.seat=cannon(true);
    this.sleeve=sleeve();this.elbow=new T.Vector3();this.armUp=new T.Vector3(0,1,0);
    this.handScene.add(this.blade,this.sleeve,this.launcher,this.seat);
    this.resize();
  }
  async load(progress=()=>{}){
    const art=this.arsenal.loadRefinedGlbs('./',12000);
    const wear=loadSurfaceMaps('original','./').then(v=>applySurfaceMaps(v.wear,v.ground,'high'));
    const items=salvage(this.world).catch(err=>console.warn('Optional dressing',err));
    progress(.29,'绘制赤沙峡谷');
    landscape(this.world);
    await document.fonts.load('20px Smiley').catch(()=>{});
    progress(.51,'连接井架与输油管');
    this.stationStep=outpost(this.world);
    const [assets]=await Promise.all([art,wear,items]);
    this.gltf=assets;
    progress(.78,'校准漫画描边');
    this.arsenal.selectWeapon('pistol');this.arsenal.setHolster(true);this.arsenal.updatePose(0,true);
    this.vm=new ViewmodelPass(this.renderer,this.arsenal,(s,c)=>this.comic.render(s,c));
    this.renderer.shadowMap.needsUpdate=true;
  }
  resize(){
    const g=this.g,p=g.s.prefs;
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
    const maxHeight=[650,1000,1536][p.quality];
    const pr=Math.max(.46,Math.min(devicePixelRatio||1,maxHeight/h,[.78,1.16,1.8][p.quality]));
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w,h,false);this.camera.aspect=w/h;
    this.handCam.aspect=w/h;this.handCam.updateProjectionMatrix();
    WORLD_INK_PARAMS.ink.enabled=true;this.comic.colourScale=p.quality===0?.82:1;
    this.renderer.shadowMap.enabled=p.quality!==0;
    this.renderer.shadowMap.needsUpdate=true;
  }
  event(e){
    if(e.type==='shot'&&weapon[e.i])this.arsenal.kick(e.i===2?.72:1);
    this.fx.event(e,this);
  }
  cameraPose(dt){
    const g=this.g,p=g.p,c=this.camera,t=g.clock;
    if(this.freeCam){
      c.position.fromArray(this.freeCam.eye);c.lookAt(...this.freeCam.at);c.fov=this.freeCam.fov||65;
    }else if(this.intro>0){
      const v=this.intro;
      c.position.set(16*v,1.66+9.8*v,10+10.4*v);
      c.lookAt(0,1.05+1.2*v,-3.5-4*v);
      c.fov=72;
    }else{
      const amp=(Math.min(1,p.moving/6)*.035*(p.onGround?1:.16)*(1-p.aim*.78))*g.s.prefs.shake;
      const shake=g.shake*g.s.prefs.shake;
      c.position.set(p.x,p.y+1.66+sin(g.walkPhase*2)*amp,p.z);
      c.rotation.set(p.pitch+shake*.09*sin(t*137)+g.kick*.039,p.yaw+shake*.11*sin(t*89),
        -p.strafe*.0017+sin(g.walkPhase)*amp*.29+shake*.069*cos(t*97),'YXZ');
      c.fov=(g.s.prefs.fov+(p.sprint?4:0))*(1-p.aim*(g.mounted?.44:.28));
    }
    c.updateProjectionMatrix();c.updateMatrixWorld(true);
  }
  poseWeapon(dt){
    const g=this.g,p=g.p,i=this.freeCam||this.intro||g.placement?-1:g.slot;
    const a=this.arsenal,enabled=!!weapon[i];
    if(this.pose!==i){
      this.pose=i;
      if(enabled){a.selectWeapon(weapon[i]);a.setAim(0,true);a.resetMotion();}
      a.setHolster(!enabled);
    }
    const reload=g.reload?1-g.reload/g.reloadFull:0;
    if(enabled){
      a.setAim(p.aim,true);
      a.setReloadProgress(reload,g.s.mag[i]===0);
      a.updatePose(dt,false,{horizontalSpeed:p.moving,sprintSpeed:g.b.speed*1.6,
        forwardSpeed:p.forward,rightSpeed:p.strafe,isGrounded:p.onGround,isSprinting:p.sprint,
        landingSpeed:0,lookYawDelta:0,lookPitchDelta:0,obstruction:0,empty:g.s.mag[i]===0});
    }
    const b=this.blade,j=this.launcher,f=this.seat;
    this.sleeve.visible=b.visible=i===0;j.visible=i===4;f.visible=i===5;
    const bob=p.onGround?sin(g.walkPhase*2)*.011*Math.min(1,p.moving/5):0;
    const r=Math.sin(reload*pi),aim=p.aim;
    if(b.visible){
      const u=clamp(1-g.swing/(.37/(1+g.s.level.haste*.12)),0,1);
      const sweep=Math.sin(u*pi)**2;
      b.position.set(.302-.535*sweep,-.289+bob+.15*sweep,-.653-.18*sweep);
      b.rotation.set(-.713-.82*sweep,-.132+.48*sweep,-.248+1.69*sweep,'YXZ');
      b.scale.setScalar(.864);
      const arm=this.sleeve;
      arm.position.copy(b.position);
      const dir=this.elbow.set(.49,-.535,-.115).sub(arm.position);
      arm.scale.set(1,dir.length(),1);
      arm.quaternion.setFromUnitVectors(this.armUp,dir.normalize());
    }else if(j.visible){
      j.position.set(.352*(1-aim)+.07*r,-.321+.068*aim-.1*r+bob,-.686+g.kick*.51);
      j.rotation.set(.055+g.kick*.32+.44*r,.135*(1-aim),-.38*r,'YXZ');
    }else if(f.visible){
      f.position.set(0,-.385-.12*aim-.1*r,-.778+g.kick*.45);
      f.rotation.set(.087+g.kick*.2-.14*r,0,0);f.scale.setScalar(1.37);
    }
  }
  draw(dt){
    const g=this.g,r=this.renderer,s=this.scene,c=this.camera;
    this.cameraPose(dt);
    this.poseWeapon(dt);
    this.stationStep(g,g.clock);this.field.update(g,g.clock);
    this.crowd.update(g);this.fx.update(dt);
    s.updateMatrixWorld(true);this.post.prepare(dt,true);
    if(this.arsenal.holstered)this.comic.render(s,c);else this.vm.render(s,c);
    if(this.blade.visible||this.launcher.visible||this.seat.visible){
      const clear=r.autoClear;
      const tone=r.toneMapping;
      r.autoClear=false;r.clearDepth();r.toneMapping=T.NoToneMapping;
      this.vm.ink.render(this.handScene,this.handCam,{aim:g.p.aim});
      r.toneMapping=tone;r.autoClear=clear;
    }
    Object.assign(this.post.state,{hurt:g.hurt*1.8,low:Math.max(0,1-g.health/g.b.hp*3),
      beat:.5+.5*sin(g.clock*7),ink:g.hurt*.42,lines:g.p.sprint?.22:g.shake*.56,
      impact:g.shake*.67,misprint:g.hurt*.28});
    this.post.render();
  }
  project(x,y,z){
    const p=new T.Vector3(x,y,z).project(this.camera);
    return {x:(1+p.x)*innerWidth*.5,y:(1-p.y)*innerHeight*.5,behind:p.z>1||p.z< -1};
  }
}
