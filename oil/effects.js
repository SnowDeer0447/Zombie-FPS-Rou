import {T} from './art.js';
import {ground,rng} from './data.js';
import {ink,slate,red,yellow,white,mint,pi} from './mesh.js';
const axis=new T.Vector3(0,1,0),vec=new T.Vector3(),o=new T.Object3D(),color=new T.Color();
function batch(root,g,cap,solid=false){
  const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({toneMapped:solid,transparent:!solid,
    opacity:solid?1:.91,depthWrite:solid}),cap);
  m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(m);return m;
}
function push(m,c){
  if(m.count>=m.instanceMatrix.count)return;
  o.updateMatrix();m.setColorAt(m.count,color.setHex(c));m.setMatrixAt(m.count++,o.matrix);
}
export class Particles {
  constructor(scene){
    this.r=rng(88417);this.parts=[];this.streak=[];this.craters=[];
    const root=new T.Group();root.name='Print debris';scene.add(root);
    this.sparks=batch(root,new T.BoxGeometry(),840);
    this.smoke=batch(root,new T.IcosahedronGeometry(.5),160);
    this.smoke.material.opacity=.49;
    this.slick=batch(root,new T.CircleGeometry(1,9).rotateX(-pi/2),260,true);
    this.beams=batch(root,new T.BoxGeometry(),145);
  }
  spray(p,n,mode=0,r=1){
    const R=this.r;
    for(let i=0;i<n&&this.parts.length<890;i++){
      const chip=mode===1&&i%2,cloud=mode===2&&i%3===0;
      const c=chip?[0x30303d,slate,0xaa4a21,0x472c29][i%4]:cloud?0xa7674e:[white,yellow,0xff6431][i%3];
      const len=cloud?1.02:r*(chip?.35:.215)*(.5+R()),a=R()*2*pi;
      const v=(.55+R())*(mode===2?5:3.5),life=(cloud?.63:chip?.84:.27)*(.46+R());
      this.parts.push({...p,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:R()*6+(mode?.92:0),c,cloud,chip,
        life,max:life,len,a,wide:chip?.08:.021});
    }
  }
  line(from,to,colour,width=.02,life=.065){
    if(this.streak.length>134)return;
    this.streak.push({from,to,colour,width,life,max:life});
  }
  event(e,view){
    if(e.type==='openCrate')this.spray(e.pos,48,0,1.14);
    if(e.type==='impact')this.spray(e.pos,e.dead?4:7);
    if(e.type==='kill'){
      const {x,y,z,h,boss}=e.e;
      this.spray({x,y:y+h*.57,z},boss?40:16,1,boss?2.4:1);
      const r=(boss?2.1:.52);
      for(let i=0;i<4;i++){
        const xx=x+(this.r()-.5)*r*2,zz=z+(this.r()-.5)*r*2;
        this.craters.push({x:xx,y:ground(xx,zz)+.027,z:zz,s:r*(i===0?1:this.r()*.36),a:this.r()*6});
      }
      if(this.craters.length>250)this.craters.splice(0,4);
    }
    if(e.type==='burst')this.spray(e.pos,e.how==='turretSplash'?8:30,2,e.how==='turretSplash'?1.14:2.1);
    if(e.type==='line'){
      const p=e.from||view.arsenal.getMuzzleEffectPosition();
      this.line(p,e.to,e.arc?mint:0xffe892,e.arc?.043:.017,e.arc?.116:.051);
      if(e.ground)this.spray(e.to,3);
    }
    if(e.type==='enemyLine')this.line(e.from,e.to,red,.047,.17);
    if(e.type==='auto')this.line(e.from,e.to,e.fixed?white:mint,.037,.119);
    if(e.type==='shock'){
      for(let i=-5;i<=5;i++){
        const a=view.g.p.yaw+i*.106,r=e.reach;
        const x=e.o.x-Math.sin(a)*r,z=e.o.z-Math.cos(a)*r;
        this.spray({x,y:ground(x,z)+.15,z},3);
      }
    }
  }
  update(dt){
    const {sparks,smoke,slick,beams}=this;
    for(const a of [sparks,smoke,slick,beams])a.count=0;
    let n=0;
    for(const p of this.parts){
      p.life-=dt;if(p.life<=0)continue;
      p.x+=p.vx*dt;p.z+=p.vz*dt;
      p.y+=p.vy*dt;p.vy-=dt*(p.cloud?3:15);
      const floor=ground(p.x,p.z)+.04;
      if(p.y<floor){p.y=floor;p.vy*=-.43;p.vx*=.5;p.vz*=.5;}
      o.position.set(p.x,p.y,p.z);
      const f=p.life/p.max;
      if(p.cloud){
        o.scale.setScalar(Math.sin(f*pi)*1.24);
        o.rotation.set(f,p.a,0);push(smoke,p.c);
      }else{
        o.scale.set(p.wide*f,p.len*f,p.wide*f);
        o.rotation.set(p.a+f*7,p.a,f*9);push(sparks,p.c);
      }
      this.parts[n++]=p;
    }
    this.parts.length=n;n=0;
    for(const a of this.streak){
      const {from:f,to:t}=a;
      o.position.set((f.x+t.x)/2,(f.y+t.y)/2,(f.z+t.z)/2);
      vec.set(t.x-f.x,t.y-f.y,t.z-f.z);
      const w=a.width*a.life/a.max;
      o.scale.set(w,vec.length(),w);o.quaternion.setFromUnitVectors(axis,vec.normalize());
      push(beams,a.colour);a.life-=dt;if(a.life>0)this.streak[n++]=a;
    }
    this.streak.length=n;
    for(const q of this.craters){
      o.position.set(q.x,q.y,q.z);o.scale.set(q.s,1,q.s*.69);
      const sx=ground(q.x-.5,q.z)-ground(q.x+.5,q.z),sz=ground(q.x,q.z-.5)-ground(q.x,q.z+.5);
      o.quaternion.setFromUnitVectors(axis,vec.set(sx,1,sz).normalize());o.rotateY(q.a);
      push(slick,ink);
    }
    for(const a of [sparks,smoke,slick,beams]){
      a.visible=!!a.count;a.instanceMatrix.needsUpdate=true;
      if(a.instanceColor)a.instanceColor.needsUpdate=true;
    }
  }
}
