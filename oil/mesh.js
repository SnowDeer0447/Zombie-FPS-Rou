// Low draw-call construction kit. Matches the packed nprVcol attribute in the base game's dressing.
import {T,patchNprMaterial,mergeGeometries} from './art.js';
export const ink=0x242533,black=0x151822,iron=0x475060,slate=0x757b82,white=0xffedc8,
  sand=0xe2a358,yellow=0xffb226,red=0xda4131,rust=0x98452d,teal=0x339e95,mint=0x8bffe1;
export const pi=Math.PI, X=[pi/2,0,0], Z=[0,0,pi/2];
const z3=new T.Vector3(0,1,0),primitives=new Map(),paintCache=new Map(),materials=new Map();
function primitive(key,create){
  if(!primitives.has(key)){
    const g=create();primitives.set(key,g.index?g.toNonIndexed():g);
  }
  return primitives.get(key);
}
const cube=primitive('box',()=>new T.BoxGeometry(1,1,1));
const m4=new T.Matrix4(),rot=new T.Quaternion(),euler=new T.Euler(),size=new T.Vector3(),position=new T.Vector3();
const tint=(col)=>{
  if(col?.isColor)return col;
  if(!paintCache.has(col))paintCache.set(col,new T.Color(col));
  return paintCache.get(col);
};
export function material(finish='print',double=false){
  const key=finish+'-'+double;
  if(materials.has(key))return materials.get(key);
  const side=double?T.DoubleSide:T.FrontSide;
  let mat=finish==='glow'?new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side}):
    new T.MeshLambertMaterial({side,vertexColors:finish!=='print',shadowSide:T.BackSide});
  if(finish==='print')patchNprMaterial(mat,{vertexColour:true,sheen:.31,surfaceVec:[0,0,7.31,0]});
  materials.set(key,mat);return mat;
}
export class Kit {
  constructor(finish='print',type=4){
    this.finish=finish;this.kind=type;this.v=[];this.n=[];this.c=[];
  }
  add(g,col,matrix,kind=this.kind){
    const attr=g.attributes, a=attr.position, n=attr.normal,arr=g.index?.array;
    const m=matrix.elements,c=tint(col),px=this.v,pn=this.n,pc=this.c;
    const nm=new T.Matrix3().getNormalMatrix(matrix).elements, count=arr?arr.length:a.count;
    for(let j=0;j<count;j++){
      const i=arr?arr[j]:j;
      let x=a.getX(i),y=a.getY(i),z=a.getZ(i);
      px.push(m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]);
      x=n.getX(i);y=n.getY(i);z=n.getZ(i);
      const u=nm[0]*x+nm[3]*y+nm[6]*z,v=nm[1]*x+nm[4]*y+nm[7]*z,w=nm[2]*x+nm[5]*y+nm[8]*z;
      const len=Math.hypot(u,v,w)||1;
      pn.push(u/len,v/len,w/len);pc.push(c.r,c.g,c.b);
      if(this.finish==='print')pc.push(kind);
    }
    return this;
  }
  solid(g,x,y,z,w,h,d,col,turn,kind){
    if(turn?.isQuaternion)rot.copy(turn);
    else if(turn)rot.setFromEuler(euler.set(turn[0]||0,turn[1]||0,turn[2]||0,'YXZ'));
    else rot.identity();
    m4.compose(position.set(x,y,z),rot,size.set(w,h,d));
    return this.add(g,col,m4,kind);
  }
  box(x,y,z,w,h,d,col,turn,kind){return this.solid(cube,x,y,z,w,h,d,col,turn,kind);}
  cyl(x,y,z,r,h,col,turn,seg=12,taper=1,kind){
    const c=primitive('c'+seg+':'+taper,()=>new T.CylinderGeometry(taper,1,1,seg));
    return this.solid(c,x,y,z,r,h,r,col,turn,kind);
  }
  ball(x,y,z,w,h,d,col,turn,detail=0){
    const g=primitive('ball'+detail,()=>new T.IcosahedronGeometry(1,detail));
    return this.solid(g,x,y,z,w,h,d,col,turn);
  }
  beam(from,to,w,col,depth=w,round=false){
    const a=new T.Vector3(...from),b=new T.Vector3(...to),dir=b.clone().sub(a);
    const h=dir.length(),q=new T.Quaternion().setFromUnitVectors(z3,dir.normalize()),p=a.lerp(b,.5);
    return round?this.cyl(p.x,p.y,p.z,w/2,h,col,q,8):this.box(p.x,p.y,p.z,w,h,depth,col,q);
  }
  pipe(points,width,color){
    let prev;
    for(const pt of points){
      if(prev)this.beam(prev,pt,width,color,width,true);
      this.ball(...pt,width*.56,width*.56,width*.56,color);prev=pt;
    }
    return this;
  }
  cable(a,b,sag=.52,w=.044,color=ink,n=10){
    const p=new T.Vector3(...a),q=new T.Vector3(...b);let prev=a;
    for(let i=1;i<=n;i++){
      const v=p.clone().lerp(q,i/n);v.y-=4*sag*i/n*(1-i/n);
      this.beam(prev,v.toArray(),w,color);prev=v.toArray();
    }
    return this;
  }
  geom(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.v,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));
    g.setAttribute(this.finish==='print'?'nprVcol':'color',new T.Float32BufferAttribute(this.c,this.finish==='print'?4:3));
    g.computeBoundingSphere();return g;
  }
  make(parent,shadow=true,name='',double=false){
    const mesh=new T.Mesh(this.geom(),material(this.finish,double));
    mesh.name=name;mesh.receiveShadow=this.finish!=='glow';mesh.castShadow=shadow&&mesh.receiveShadow;
    if(parent)parent.add(mesh);
    return mesh;
  }
}
export function label(parent,x,y,z,w,h,title,opts={}){
  const c=document.createElement('canvas');
  c.width=opts.res||512;c.height=Math.max(64,Math.round(c.width*h/w));
  const u=c.getContext('2d'),W=c.width,H=c.height;
  u.fillStyle=opts.bg||inkHex(ink);u.fillRect(0,0,W,H);
  u.strokeStyle=opts.color||inkHex(white);u.lineWidth=W*.009;
  u.strokeRect(W*.024,H*.072,W*.952,H*.856);
  const n=opts.tag?H*.52:H*.74;
  u.font='900 italic '+n+'px "Smiley","Arial Black",sans-serif';
  u.textAlign='center';u.textBaseline='middle';u.fillStyle=u.strokeStyle;
  u.fillText(title,W*.494,H*(opts.tag?.405:.524),W*.86);
  if(opts.tag){
    u.font='bold '+(H*.155)+'px Arial,sans-serif';
    u.fillText(opts.tag,W*.5,H*.784,W*.83);
  }
  if(!opts.clean){
    u.globalAlpha=.19;u.fillStyle='#281d22';u.beginPath();
    for(let j=0;j<65;j++){
      const a=Math.sin(j*153.73)*.5+.5,b=Math.sin(j*75.51)*.5+.5;
      u.rect(W*a,b*H,4+12*(j%4),1.8);
    }
    u.fill();
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
  p.position.set(x,y,z);p.rotation.set(opts.tilt||0,opts.yaw||0,opts.roll||0,'YXZ');parent.add(p);
  return p;
}
export function inkHex(col){return '#'+col.toString(16).padStart(6,'0');}
export function stripe(k,x,y,z,w,h,dir=1,bg=yellow){
  k.box(x,y,z,w,h,.052,bg);
  const n=Math.floor(w/(h*1.5));
  for(let i=0;i<n;i++)k.box(x-w*.5+(i+.5)*w/n,y,z+.036*dir,h*.59,h*1.04,.03,ink,[0,0,-.48]);
}
export function join(parent,x=0,y=0,z=0,yaw=0){
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=yaw;parent.add(g);return g;
}
