import {T,createEnemyRig,poseEnemyRig,createBossRig} from './art.js';
import {dist,enemies,bosses,ground,clamp,MAX_ACTIVE} from './data.js';
import {Kit,material,ink,slate,red,iron,yellow,teal,white,X,mint,pi} from './mesh.js';
const {sin,cos,abs}=Math;
const tmp=new T.Object3D(),shade=new T.Color();
function rigPose(kind,low=false){
  const boss=bosses.includes(kind),rig=boss?createBossRig(kind):createEnemyRig(kind);
  const h=enemies[kind][6];
  rig.root.visible=true;
  const bounds=new T.Box3().setFromObject(rig.root,true);
  rig.root.scale.setScalar(h/(bounds.max.y-bounds.min.y));
  function geometry(phase){
    if(!boss)poseEnemyRig(rig,'walk',phase,0,'',1,1);
    rig.root.updateMatrixWorld(true);
    const k=new Kit('flat');
    for(const part of Object.values(rig.parts)){
      const col=part.material.color.clone();
      if(part.material.isMeshBasicMaterial)col.multiplyScalar(3.75);
      if(low){
        // Reuse the original part pivots and paint. Replace details below a few pixels with
        // one tight box per part, preserving silhouettes, walking motion, shields and wheels.
        if(!part.geometry.boundingBox)part.geometry.computeBoundingBox();
        const bb=part.geometry.boundingBox,sz=bb.getSize(new T.Vector3()),center=bb.getCenter(new T.Vector3());
        const glow=part.material.isMeshBasicMaterial;
        if(!glow&&sz.length()<.26)continue;
        const mat=part.matrixWorld.clone();
        const m=new T.Matrix4().makeTranslation(center.x,center.y,center.z);
        const scale=glow?1.1:.947;
        mat.multiply(m).scale(sz.multiplyScalar(scale));
        k.add(proxy,col,mat);
      }else k.add(part.geometry,col,part.matrixWorld);
    }
    const result=k.geom();result.computeBoundingBox();
    result.translate(0,-result.boundingBox.min.y,0);
    return result;
  }
  const g=geometry(.15708);
  if(!boss){
    const b=geometry(.47124);
    g.morphAttributes.position=[b.attributes.position];
    g.morphAttributes.normal=[b.attributes.normal];
    b.dispose();
  }
  rig.dispose();return g;
}
const proxy=new T.BoxGeometry();
function pool(parent,geom,mat,max,order=0){
  const m=new T.InstancedMesh(geom,mat,max);
  m.frustumCulled=false;m.count=0;m.renderOrder=order;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(m);return m;
}
function instance(m,x,y,z,s,yaw=0,sy=s,sz=s,col=null,tilt=0,roll=0){
  if(m.count>=m.instanceMatrix.count)return;
  tmp.position.set(x,y,z);tmp.rotation.set(tilt,yaw,roll,'YXZ');tmp.scale.set(s,sy,sz);tmp.updateMatrix();
  if(col!==null)m.setColorAt(m.count,col);
  m.setMatrixAt(m.count++,tmp.matrix);
}
function finish(m){
  m.visible=!!m.count;
  if(m.count){
    m.instanceMatrix.needsUpdate=true;
    if(m.instanceColor)m.instanceColor.needsUpdate=true;
    if(m.morphTexture)m.morphTexture.needsUpdate=true;
  }
}
function dropGeom(){
  const g=new T.LatheGeometry([[0,0],[.12,.04],[.156,.13],[.139,.215],[.07,.3],[0,.46]].map(q=>new T.Vector2(...q)),9);
  return g.translate(0,-.18,0);
}
export class Crowd {
  constructor(body,root,afterInk){
    this.afterInk=afterInk;
    this.body=body;
    this.rigs=new Map();
    this.mat=material('flat',true);
    this.shadow=pool(afterInk,new T.CircleGeometry(1,12).rotateX(-pi/2),
      new T.MeshBasicMaterial({color:0x6e3d36,transparent:true,opacity:.39,depthWrite:false}),MAX_ACTIVE+202);
    this.oil=pool(root,dropGeom(),new T.MeshPhongMaterial({color:0x0e0d1b,specular:0xcfe6eb,shininess:28}),196);
    this.glint=pool(root,new T.OctahedronGeometry(.06),new T.MeshBasicMaterial({color:0xffdb74,toneMapped:false}),196);
    this.mine=pool(root,new Kit('flat').cyl(0,.09,0,.37,.17,ink,null,8).cyl(0,.186,0,.23,.065,red,null,8).geom(),material('flat'),32);
    this.rocket=pool(root,new Kit('flat').cyl(0,0,0,.124,.71,red,X).cyl(0,0,.48,.11,.42,yellow,X).geom(),material('flat'),32);
    this.rig('husk',false);
  }
  rig(kind,low){
    const key=kind+(low?'-far':'');
    if(this.rigs.has(key))return this.rigs.get(key);
    const g=rigPose(kind,low);
    const mesh=pool(low?this.afterInk:this.body,g,low?material('flat'):this.mat,bosses.includes(kind)?32:low?MAX_ACTIVE:400);
    mesh.name=key;mesh.receiveShadow=true;
    if(g.morphAttributes.position){
      mesh.userData.pose=new T.Mesh(g,this.mat);
      // Three allocates on first use from the current draw count, not the matrix capacity.
      mesh.count=mesh.instanceMatrix.count;mesh.setMorphAt(0,mesh.userData.pose);mesh.count=0;
    }
    this.rigs.set(key,mesh);return mesh;
  }
  update(game){
    const {shadow,oil,glint,mine,rocket}=this;
    const t=game.clock;
    for(const a of this.rigs.values())a.count=0;
    for(const a of [shadow,oil,glint,mine,rocket])a.count=0;
    let near=0;
    this.body.userData.idMark=false;
    const budget=[45,130,225][game.s.prefs.quality];
    for(const e of game.mobs){
      if(e.boss&&dist(e,game.p)<16)this.body.userData.idMark=true;
      const d=dist(e,game.p),far=!e.boss&&(d>45||near>=budget&&d>10||near>=376);
      if(!far)near++;
      const m=this.rig(e.kind,far);
      const scale=1+(e.attack>0?.064*sin(e.attack*11):0),phase=e.step*10;
      const h=e.fly?0:abs(cos(phase))*.038;
      shade.setScalar(e.flash>0?4.2:1);
      if(e.flash>0)shade.b=1.26;
      instance(m,e.x,e.y+h,e.z,1,e.yaw,scale,1,shade,e.attack*.49,.028*sin(phase));
      const pose=m.userData.pose;
      if(pose){pose.morphTargetInfluences[0]=.5+.5*sin(phase);m.setMorphAt(m.count-1,pose);}
      instance(shadow,e.x,ground(e.x,e.z)+.043,e.z,e.radius*1.17,0,1,e.radius*1.22,undefined,Math.atan(ground(e.x,e.z-.5)-ground(e.x,e.z+.5)),Math.atan(ground(e.x+.5,e.z)-ground(e.x-.5,e.z)));

    }
    for(const a of this.rigs.values())finish(a);
    for(const q of game.drops){
      const h=q.y+.063*sin(t*3.7+q.seed),s=1+Math.min(.82,Math.log2(q.n)*.13);
      instance(oil,q.x,h,q.z,s,t+q.seed);
      instance(glint,q.x+.09*s,h+.08*s,q.z+.088*s,.56*s,t,1.24*s,.72*s);
      instance(shadow,q.x,ground(q.x,q.z)+.034,q.z,.156*s,0,1,.142*s);
    }
    for(const m of game.mines)if(m.cool<=0)instance(mine,m.x,ground(m.x,m.z)+.04,m.z,1);
    for(const m of game.missiles)instance(rocket,m.x,m.y,m.z,1,Math.atan2(-m.d.x,-m.d.z),1,1,undefined,Math.asin(m.d.y));
    for(const a of [shadow,oil,glint,mine,rocket])finish(a);
  }
}
