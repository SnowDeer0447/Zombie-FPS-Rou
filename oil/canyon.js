import {T,buildDressingProps,patchNprMaterial} from './art.js';
import {rng,ground,ease} from './data.js';
import {Kit,material,pi,iron,ink,yellow,white,rust,teal,slate,red,X,Z} from './mesh.js';
const {sin,cos,pow,abs,max,min}=Math;

function basin(root){
  const w=202,h=222,g=new T.PlaneGeometry(w,h,164,180).rotateX(-pi*.5).translate(0,-.023,-33);
  const p=g.attributes.position,c=[],col=new T.Color(),a=new T.Color(0xd78c4d),b=new T.Color(0xfcc370);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),q=ease((abs(x)-29)/39)+ease((-z-96)/41)+ease((z-23)/24);
    const dune=.55+.23*sin(.14*z+.3*cos(x*.2)+x*.28)+.14*sin(x*.44-z*.076)+.035*cos(z*1.73);
    const stone=ground(x,z)+q*(2+11*dune)+max(0,q-.5)*8;
    p.setY(i,stone-.025);
    col.copy(a).lerp(b,Math.round(dune*6)/6);
    if(z>-4&&abs(x)<24)col.lerp(new T.Color(0xd39c68),.66);
    if(abs(x)<4.8&&z<-6)col.multiplyScalar(.92);
    c.push(col.r,col.g,col.b,2);
  }
  g.setAttribute('nprVcol',new T.Float32BufferAttribute(c,4));g.computeVertexNormals();
  const floor=new T.Mesh(g,material());floor.receiveShadow=true;floor.name='Salt road';root.add(floor);
}
function bluff(k,x,z,r,h,R,far=false){
  const base=ground(x,z)-2;
  const colors=far?[0x9e5053,0x934751,0xb75c4e,0xb87659,0xcc7354]:
    [0x984833,0xb65532,0xd56b34,0xba5231,0xe99049];
  const off=(R()-.5)*r*.75,ang=R()*6,seg=6+Math.floor(R()*3);
  const rings=[[0,1.22],[.31,1.01],[.42,.88],[.49,.74],[.91,.62],[1,.58]];
  for(let j=1;j<rings.length;j++){
    const [v,f]=rings[j-1],[u,d]=rings[j],q=(u+v)/2;
    k.cyl(x+off*q,base+h*q,z,r*f,(u-v)*h+.19,colors[j-1],[0,ang,-off/h*.7],seg,d/f,1);
  }
  if(!far){
    for(let i=0;i<8;i++){
      const t=R()*pi*2,m=r*(.3+R()*.75),y=h*(.11+R()*.75);
      k.cyl(x+Math.sin(t)*m+off*.5,base+y*.5,z+Math.cos(t)*m,r*(R()*.24+.13),y,
        colors[i%4],[0,R()*4,(R()-.5)*.24],6,.68,1);
    }
  }
}
function cactus(k,x,z,h,rand){
  const y=ground(x,z)-.15,r=h*.059,clr=rand()>.5?0x577454:0x416753;
  const lean=(rand()-.5)*.15;
  k.cyl(x,y+h*.5,z,r,h,clr,[0,0,lean],8,.92);
  k.ball(x-lean*h*.5,y+h,z,r*.94,r,r*.94,clr);
  for(const sign of [-1,1]){
    const j=h*(.32+rand()*.23),dx=h*(.13+.078*rand()),ex=x+dx*sign;
    const end=y+j+h*(.17+.24*rand());
    k.beam([x,y+j,z],[ex,y+j+h*.06,z],r*1.34,clr,r*1.34,true);
    k.cyl(ex,(end+y+j)/2+h*.03,z,r*.73,end-y-j-h*.06,clr,null,7,.89);
    k.ball(ex,end,z,r*.68,r*.66,r*.68,clr);
  }
  k.cyl(x-r*.5,y+h*.5,z+.65*r,.068*r,h*.8,0xb4ab59,[0,0,lean],5);
  if(rand()>.56)k.ball(x-lean*h*.5,y+h+r*.93,z,r*.57,r*.58,r*.57,0xea4b36);
}
export function landscape(root){
  const R=rng(12012),k=new Kit('print',3),fine=new Kit('print',3),hills=new Kit('flat');
  basin(root);
  for(let i=0;i<72;i++){
    const ang=2*pi*i/72,r=118+34*R(),x=sin(ang)*r,z=-cos(ang)*r-28;
    const h=9+45*R()*(1-.96*ease(1-abs(x-19)/76));
    bluff(hills,x,z,10+R()*19,h,R,true);
  }
  for(const side of [-1,1]){
    for(let j=0;j<19;j++){
      const z=43-j*8.8+4*R(),x=side*(46+16*R()),size=7+R()*10;
      bluff(k,x,z,size,11+R()*21,R);
    }
    for(let i=0;i<50;i++){
      const x=side*(27+10*R()),z=-108+R()*140,r=1+R()*3;
      k.ball(x,ground(x,z)+r*.3,z,r*1.55,r*.84,r,[0xcb6638,0xb55e36,0xcd7539][i%3],[.2,R()*5,.32]);
    }
    for(let i=0;i<25;i++){
      const x=side*(25.8+R()*5),z=22-125*R();
      cactus(fine,x,z,1.9+4*R(),R);
    }
    for(const [x,z,h] of [[25.6,-14,4.7],[25.4,-31,6.9],[26.3,-42,4.4],[26,-59,7.5],[26.5,3,5]])
      cactus(fine,x*side,z+side*2,h,R);
    for(let i=0;i<7;i++){
      const z=-12-i*13,x=side*(27.5+R()*2);
      k.cyl(x,ground(x,z)+2.88,z,.134,6.8,0x413538,null,8,.8);
      k.box(x,ground(x,z)+5.7,z,3,.14,.15,ink);
      if(i)for(const d of [-1.22,1.22])k.cable([x+d,ground(x,z)+5.7,z],
        [side*28.3+d,ground(x,z+13)+5.7,z+13],.91,.048);
    }
  }
  for(let i=0;i<1200;i++){
    const x=(R()-.5)*65,z=24-R()*118;
    const r=(.06+R()*.28)*(abs(x)>24?2.7:1);
    const c=[0x914d38,0xb66c3c,0xa66346,0xffcb78,0xad693e][i%5];
    if(i<640)fine.ball(x,ground(x,z)+.007,z,r,(abs(x)>22?.57:.22)*r,r*.68,c,[0,R()*6,.07]);
    else fine.box(x,ground(x,z)+.008,z,r*2.4,.022,r*.42,c,[0,R()*.3,.006]);
  }
  for(let i=0;i<150;i++){
    const x=(R()-.5)*62,z=23-R()*112;
    if(abs(x)<8&&z>-32)continue;
    const y=ground(x,z),h=.14+R()*.49;
    for(let n=-2;n<=2;n++)
      fine.beam([x,y-.09,z],[x+h*.51*n,y+h*R(),z+(R()-.5)*h],h*.088,n%2?0x77572d:0xd59532,.044);
  }
  for(const s of [-1,1])for(let j=0;j<23;j++){
    const z=21.6-j*1.63;
    for(let a=0;a<2;a++){
      const x=s*(1.12+a*.31)+sin(z*.21)*.58;
      fine.box(x,ground(x,z)+.009,z,.16,.018,1.18,0xaf7247,[0,.09*cos(z*.21),0]);
    }
  }
  k.make(root,true,'Canyon walls');hills.make(root,false,'The far rim');fine.make(root,true,'Saguaro and brush');
}
export async function salvage(root){
  const res=await fetch('./maps/dressing.json');if(!res.ok)return;
  const data=await res.json(),R=rng(912);
  const props=[];
  const choices=data.props.filter(o=>['barrel','tire_stack','crate','pallet','tire','coil','planks'].includes(o.t));
  const wrecks=data.props.filter(o=>o.t==='wreck');
  for(const side of [-1,1]){
    for(let i=0;i<52;i++){
      const x=side*(24.6+R()*3),z=-44+R()*72;
      const a=z<-6?wrecks:choices;
      props.push({...a[i%a.length],p:[x,ground(x,z),z],yaw:R()*6.28});
    }
  }
  for(const [x,z] of [[-9,14],[-11,14.3],[-18,14.2],[-15.5,14],[-13.7,14.3],[18.9,16],[20.5,15],
    [19.8,17.4],[9,20],[14,20.5],[20.3,10.4],[-21.6,16.2],[23.5,1.2],[14.8,2.1],[23,21]])
    props.push({...choices[Math.floor(R()*choices.length)],p:[x,0,z],yaw:R()*.6});
  const deco=buildDressingProps({props,wreckParts:data.wreckParts},patchNprMaterial);
  root.add(deco.group);
}
