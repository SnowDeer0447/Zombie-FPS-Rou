import {T,createEnemyRig,poseEnemyRig} from './art.js';
import {padHeight} from './field.js';
import {rng,clamp,ground,byId,stash,medals} from './data.js';
import {Kit,label,join,stripe,inkHex,pi,X,Z,ink,black,iron,slate,white,sand,yellow,red,rust,teal,mint} from './mesh.js';
const {sin,cos}=Math;
const gold=0xffc548,oxide=0xa9482a,pale=0xe1d3b0,blue=0x337080;
function frame(k,x,z,w,d,h=1){
  k.box(x,h-.073,z,w,.14,d,slate).box(x,h-.18,z,w-.09,.12,d-.055,ink);
  for(const a of [-1,1])for(const b of [-1,1])
    k.box(x+a*(w/2-.11),h*.44,z+b*(d/2-.11),.115,h*.88,.115,iron);
}
function monitor(root,k,x,z,text,tag,dir=1,col=mint){
  k.box(x,1.04,z,.98,.1,.68,ink).box(x,1.12,z+.09*dir,.82,.032,.39,slate);
  k.box(x,1.43,z-.2*dir,1,.74,.116,black,[-.16*dir,0,0]);
  for(let m=0;m<5;m++)k.box(x-.32+m*.16,1.142,z+.09*dir,.134,.02,.31,ink);
  label(root,x,1.437,z-.13*dir,.922,.644,text,{tag,bg:'#162938',color:inkHex(col),yaw:dir>0?0:pi,tilt:-.16,clean:true});
}
function barrel(k,x,z,c=red,y=0){
  k.cyl(x,y+.56,z,.44,1.12,c,null,14);
  for(const h of [.05,.27,.84,1.105])k.cyl(x,y+h,z,.465,.055,ink,null,14);
  k.cyl(x,y+.56,z,.447,.28,white,null,14);
  k.cyl(x+.23,y+1.13,z,.085,.045,iron,null,8);
}
function caseBox(k,x,y,z,w=1.2,h=.86,d=1,c=teal){
  k.box(x,y+h/2,z,w,h,d,c);
  for(const a of [-1,1]){
    k.box(x+w*.36*a,y+h*.5,z,.09,h+.04,d+.045,ink)
      .box(x,y+h*.5+h*.44*a,z,w+.04,.09,d+.063,iron);
    k.box(x+w*.36*a,y+h*.67,z+d*.52,.16,.21,.076,yellow);
  }
  k.box(x,y+h*.54,z+d*.525,w*.37,h*.26,.035,pale);
}
function pennant(k,x,z,y,col){
  k.cyl(x,y*.5,z,.065,y,ink,null,7);
  k.cyl(x,y,z,.12,.14,white,null,6);
  for(let i=0;i<7;i++){
    const f=i/7;
    k.box(x+.17+i*.32,y-.82+.19*sin(f*5),z+.15*sin(f*9),.36,1.19-.36*f,.06,col,[0,-.41*cos(f*9),.06]);
    k.box(x+.17+i*.32,y-.58+.19*sin(f*5),z+.15*sin(f*9)+.044,.36,.13,.05,white,[0,-.41*cos(f*9),.06]);
  }
}
function hangar(root,k,glow){
  const c=-11.8,r=7.86;
  const pt=(a,z,R=r)=>[c+cos(a)*R,2.65+sin(a)*R*.68,z];
  for(let i=0;i<18;i++){
    const a=pi*i/18,b=pi*(i+1)/18;
    const t=pt(a,11.1),u=pt(b,11.1);
    k.beam(t,u,.2,i%2?blue:0x557988,11.7);
    const aa=pt(a,16.76),bb=pt(b,16.76);
    k.beam(aa,bb,.48,iron,.37);
    k.beam(pt(a,5.28),pt(b,5.28),.48,ink,.33);
    k.beam(pt(a,5.06),pt(b,5.06),.21,yellow,.13);
    k.beam(pt(a,5.16,r-.52),pt(b,5.16,r-.52),.115,iron,.13);
    k.beam(pt(a,5.16),pt(b,5.16,r-.52),.073,ink,.12);
    for(let j=0;j<5;j++){
      const z=5.38+j*2.79;
      k.beam(pt(a,z,r+.12),pt(b,z,r+.12),.18,iron,.15);
    }
    const x=(t[0]+u[0])*.5,m=(t[1]+u[1])*.5;
    k.box(x,m/2,16.82,Math.abs(t[0]-u[0])+.01,m,.14,blue);
  }
  for(const sign of [-1,1]){
    const x=c+sign*r;
    const len=sign===1?5.2:11.63;
    k.box(x,1.35,16.915-len/2,.16,2.7,len,0x507484);
    for(let i=sign===1?17:0;i<30;i++)k.box(x,1.38,5.5+i*.382,.224,2.45,.094,0x72909b);
    for(let j=sign===1?3:0;j<6;j++)k.box(x,1.34,5.27+j*2.28,.39,2.75,.23,iron);
    k.box(x,1.3,5.17,.48,2.6,.47,ink);
    if(sign===1){
      k.box(x,2.84,8.5,.32,.52,6.46,ink);
      label(root,x+.18,2.83,8.5,6.32,.508,'R & D    /    WORKSHOP',{yaw:pi/2,bg:'#23655c'});
      k.box(x,1.33,11.87,.45,2.66,.41,ink);
      k.box(x,1.27,11.87,.49,.77,.45,yellow);
    }
    stripe(k,x,1.08,4.91,.45,.25,-1);
  }
  k.box(c,.016,11,15.5,.054,11.7,0x927c69,null,1);
  for(let i=0;i<8;i++)k.box(c-6.8+i*1.92,.047,11,.04,.009,11,iron);
  k.box(-11.72,4.34,5.12,8.2,1.17,.21,ink);
  label(root,-11.72,4.34,4.992,8.05,1.03,'WORKSHOP  /  07',{yaw:pi,bg:'#24756f'});
  label(root,-11.72,4.34,5.26,8.05,1.03,'FIELD   SERVICE',{bg:'#24756f'});
  k.beam([c-r,4.96,5.31],[c+r,4.96,5.31],.23,iron,.25);
  for(let i=0;i<3;i++){
    const x=c+(i-1)*4.5;
    k.cyl(x,4.03,8.8,.048,3.1,ink);
    k.cyl(x,2.97,8.8,.54,.42,ink,null,12,.38);
    glow.cyl(x,2.76,8.8,.4,.08,white);
  }
  frame(k,-7,6.3,3.02,1.29);
  monitor(root,k,-6.74,6.48,'R&D','UPGRADES');
  monitor(root,k,-6.74,6.05,'R&D','SKILL TREE',-1);
  stripe(k,-7,.76,6.95,2.93,.18);stripe(k,-7,.76,5.65,2.93,.18,-1);
  k.box(-7.97,1.18,6.62,.43,.32,.47,rust);
  k.cyl(-7.97,1.5,6.62,.12,.43,yellow);
  for(let i=0;i<3;i++)caseBox(k,-9.5,i*.76,14.1,2.46,.77,1.5,i%2?iron:rust);
  const mech=createEnemyRig('warden');
  poseEnemyRig(mech,'idle');mech.root.position.set(-8,0,5.15);mech.root.rotation.y=.29;
  for(const m of Object.values(mech.parts)){
    if(m.material.isMeshBasicMaterial)m.material.color.setHex(mint);
    else if(m.material.color.r>.16)m.material.color.setHex(teal);
  }
  root.add(mech.root);
  const hard=new Kit('print');hard.cyl(-8,1.89,5.15,.35,.136,yellow,null,10,.71).box(-8,1.83,5.42,.55,.064,.38,yellow);
  hard.make(root);
  const cross=(x,y,z)=>{
    k.box(x,y,z,.26,.91,.055,red).box(x,y,z,.88,.27,.066,red);
  };
  k.box(-12,1.12,6.1,1.59,2.27,.79,teal);
  for(const s of [-1,1]){
    k.box(-12,1.51,6.1+.42*s,1.34,1.25,.09,white);cross(-12,1.51,6.1+.49*s);
    k.box(-12,.55,6.1+.43*s,1.2,.42,.11,ink);
    glow.box(-12,.55,6.1+.49*s,.81,.079,.08,mint);
  }
  return mech;
}

// A walking beam, pitman and counterbalanced crank share their evaluated joints.
function pumpjack(root,x,y,z,yaw,size){
  const rig=join(root,x,y,z,yaw);rig.scale.setScalar(size);
  const k=new Kit(),arm=new Kit(),wheel=new Kit(),rod=new Kit(),cable=new Kit();
  k.box(0,.23,0,6.4,.46,2.38,ink);
  for(const s of [-1,1]){
    k.beam([-1.66,.46,.78*s],[0,5.24,.54*s],.27,iron);
    k.beam([1.39,.46,.78*s],[0,5.24,.54*s],.27,rust);
    k.box(-.02,2.2,.7*s,2.07,.23,.24,slate);
    k.box(-.05,.61,.8*s,5.93,.31,.29,rust);
    k.box(-2.33,.98,.69*s,1.36,1.04,.42,red);
    k.cyl(-2.33,1.68,.7*s,.72,.38,iron,X);
    wheel.box(0,-.46,.8*s,.35,1.67,.28,red)
      .cyl(0,-.9,.8*s,.53,.33,yellow,X,10).cyl(0,0,.9*s,.29,.33,ink,X);
    rod.box(0,.5,.82*s,.13,1,.15,pale);
  }
  k.cyl(-2.33,1.68,0,.19,2.21,ink,X,10).cyl(0,5.21,0,.37,1.66,yellow,X,10);
  k.cyl(3,.82,0,.32,1.58,iron).cyl(3,1.47,0,.48,.22,red);
  k.make(rig);
  arm.box(.18,0,0,6.16,.4,1.15,rust).box(.12,.22,0,6.44,.13,1.22,ink);
  arm.box(2.9,-.38,0,1.13,2.21,1.29,red,[0,0,.08]);
  arm.box(3.37,-.3,0,.25,1.85,1.38,yellow,[0,0,.1]);
  arm.box(-2.32,0,0,.65,.57,1.72,iron);
  for(const s of [-1,1])stripe(arm,.06,0,.59*s,3.24,.28,s);
  const a=arm.make(rig,false),b=wheel.make(rig,false),c=rod.make(rig,false);
  cable.cyl(0,-.5,0,.05,1,pale,null,6);const d=cable.make(rig,false);
  a.position.y=5.21;b.position.set(-2.33,1.68,0);
  return time=>{
    const theta=time*1.4+x*.08;
    a.rotation.z=sin(theta)*.265;b.rotation.z=theta;
    const ax=-2.32*cos(a.rotation.z),ay=5.21-2.32*sin(a.rotation.z);
    const bx=-2.33-.75*sin(theta),by=1.68+.75*cos(theta);
    c.position.set(bx,by,0);c.rotation.z=-Math.atan2(ax-bx,ay-by);
    c.scale.y=Math.hypot(ax-bx,ay-by);
    d.position.set(3,5.21+3*sin(a.rotation.z),0);d.scale.y=d.position.y-1.46;
  };
}
function refinery(root,k,lamp){
  const x=12.9,z=1.5;
  k.cyl(x,.32,z,1.94,.66,ink,null,28);
  k.cyl(x,2.7,z,1.64,4.35,0x8b6044,null,28,1,12);
  for(const [y,r,c] of [[.62,1.78,yellow],[.91,1.77,ink],[4.48,1.78,ink],[4.86,1.8,yellow],[5.07,1.79,iron]])
    k.cyl(x,y,z,r,.24,c,null,28);
  for(let j=0;j<12;j++){
    const t=j*pi/6,dx=cos(t)*1.67,dz=sin(t)*1.67;
    k.box(x+dx,2.74,z+dz,.105,3.7,.16,ink,[0,-t,0]);
  }
  const oil=new Kit('flat').cyl(0,.5,0,1.681,1,black,null,28).cyl(0,1,0,1.686,.026,0x52b091,null,28).make(root,false);
  oil.position.set(x,.99,z);
  k.pipe([[x,5.16,z],[x,5.9,z],[15.61,5.9,1.5],[15.61,1.35,1.5],[15.61,.46,4.83],[17,.46,4.83]],.22,iron);
  k.pipe([[11.32,1.1,z],[10.72,1.1,z],[10.72,1.1,3.1]],.21,iron);
  for(let i=0;i<13;i++)k.box(x-.01,1.19+i*.238,z+1.692,.42,.043,.056,white);
  label(root,x,2.83,z+1.78,1.94,1.36,'OIL',{tag:'BLACK GOLD',color:'#121924',bg:'#ffb62b'});
  k.box(10.7,.65,3.1,1.23,1.28,.83,iron);
  k.cyl(10.7,1.4,3.36,.42,.19,ink,X,14);
  k.cyl(10.7,1.4,3.48,.351,.14,white,X,14);
  k.box(10.71,1.48,3.575,.044,.347,.035,red,[0,0,-.68]);
  frame(k,7,5.3,2.59,1.23);
  monitor(root,k,7.32,5.46,'$ / BBL','OIL MARKET',1);
  monitor(root,k,7.32,5.05,'$ / BBL','OIL MARKET',-1);
  for(let i=0;i<3;i++)k.cyl(6.13+.27*i,1.23,5.5,.103,.47,red,null,8);
  stripe(k,7,.72,5.95,2.57,.22);
  for(const sign of [-1,1]){
    k.cyl(7+sign*1.66,1.63,5.13,.076,3.23,ink,null,8);
    k.beam([7+sign*1.66,2.19,5.13],[7+sign*1.66,3.03,6.16],.078,iron);
  }
  for(let j=0;j<9;j++)k.box(7+(j-4)*.448,3.18,5.1,.448,.1,2.62,j%2===0?rust:sand,[.102,0,0]);
  k.box(7,2.84,6.39,3.95,.43,.11,ink);
  label(root,7,2.84,6.457,3.93,.421,'BLACK GOLD  /  EXCHANGE',{bg:'#af3126'});
  for(let i=0;i<4;i++)barrel(k,21.9,2+1.1*i,i%2?yellow:red);
  const pumps=[pumpjack(root,18,0,4.6,pi*.19,1.18),pumpjack(root,-28,ground(-28,-18),-18,-.48,1.73),
    pumpjack(root,29,ground(29,-29),-29,.44,2.15)];
  return (game,t)=>{
    oil.scale.y=Math.max(.022,3.381*game.s.crudeStock/Math.max(1,game.b.crudeCap));
    for(const f of pumps)f(t);
  };
}
function production(root,k,lamp){
  const plants=[];
  for(let i=0;i<3;i++){
    const x=4+5*i,z=13.8,c=[yellow,teal,red][i],q=join(root,x,0,z),p=new Kit();
    k.box(x-.64,.05,z,4.31,.14,2.6,iron);
    stripe(k,x-.64,.14,z-1.29,4.23,.13,-1);
    k.box(x,.66,z,1.85,1.2,1.55,ink);
    k.box(x,.72,z-.2,1.75,.83,1.35,c);
    k.box(x,.95,z-.862,1.29,.48,.13,black);
    for(let j=0;j<3;j++)lamp.box(x-.42+j*.37,1.02,z-.942,.246,.108,.08,mint);
    label(root,x,.56,z-.944,1.25,.31,['01 / LIGHT','02 / HEAVY','03 / ROCKET'][i],{yaw:pi});
    for(let j=0;j<8;j++)k.cyl(x-1.06-j*.2,.72,z,.077,1.21,slate,X,7);
    for(const sign of [-1,1])k.box(x-1.79,.74,z+.605*sign,1.51,.26,.093,ink);
    k.box(x-1.84,.42,z,1.32,.55,1.19,iron);
    for(const a of [-.7,.7])for(const b of [-.52,.52])p.cyl(a,1.88,b,.073,1.41,pale,null,9);
    p.box(0,2.59,0,1.89,.37,1.7,c).box(0,2.78,0,1.77,.11,1.68,black);
    stripe(p,0,2.59,-.89,1.85,.25,-1);
    p.cyl(0,2.88,0,.52,.3,iron,null,10);
    p.box(.5,1.45,0,.72,.42,1.2,slate);
    p.make(q);
    const press=new Kit().box(0,0,0,1.21,.27,1.09,iron).cyl(0,.32,0,.22,.64,ink).make(q,false);
    const stack=new Kit();
    for(let j=0;j<7;j++){
      const off=(j-3)*.154;
      stack.cyl(-1.8+off,.91,0,.084,.77,c,X,6)
        .cyl(-1.8+off,.91,-.37,.083,.24,white,X,6)
        .cyl(-1.8+off,1.065,0,.077,.82,c,X,6);
    }
    const mags=stack.make(q,false);
    plants.push({q,press,mags});
  }
  k.box(8,1.76,17.1,18.2,3.5,.23,blue);
  for(let i=0;i<51;i++)k.box(-1+i*.36,1.74,16.94,.07,3.44,.17,iron);
  for(const x of [-.94,4,9,14,16.94]){
    k.box(x,1.9,17,.19,3.82,.27,ink);
    k.beam([x,2.82,16.95],[x,3.58,14.8],.13,iron);
  }
  k.box(8,3.64,15.06,18.64,.17,4.34,rust,[.074,0,0]);
  stripe(k,8,3.48,12.91,18.54,.258,-1);
  k.box(8,4.14,13.42,8.38,1.15,.17,ink);
  label(root,8,4.14,13.31,8.28,1.1,'AMMO WORKS',{yaw:pi,bg:'#295c70'});
  return (game,t)=>{
    for(const [i,a] of plants.entries()){
      const u=game.s.plants[i];
      a.q.visible=u.built;a.press.position.y=1.86+.33*sin(t*(2+.18*u.rate)+i);
      a.mags.visible=u.stock>=1;
      a.mags.scale.y=.88+Math.min(1,u.stock/game.b.plants[i].cap)*.46;
    }
  };
}
function relay(root,k,lamp){
  frame(k,-18,4.2,1.66,1.1,1);
  monitor(root,k,-18,4.24,'AIR','SUPPLY',-1,gold);
  k.cyl(-18.45,2.62,4.36,.135,5.26,iron);
  const dish=join(root,-18.45,5.16,4.36),a=new Kit();
  a.cyl(0,.014,0,1.74,.57,white,null,18,.28).cyl(0,-.255,0,1.77,.12,iron,null,18);
  for(const angle of [0,2*pi/3,4*pi/3])
    a.beam([1.57*cos(angle),-.27,1.57*sin(angle)],[0,-1.59,0],.077,iron);
  a.cyl(0,-1.6,0,.214,.53,red);a.make(dish);
  k.box(-16,1.15,6.2,2.82,2.37,.72,ink);
  k.box(-16,1.27,6.2,2.58,1.94,.86,0x7e4733);
  for(const s of [-1,1])label(root,-16,2.079,6.2+s*.46,2.42,.286,'HONOURS',{yaw:s===1?0:pi});
  let badges=[];
  for(let j=0;j<medals.length;j++){
    const x=-16+((j%4)-1.5)*.579,y=1.65-Math.floor(j/4)*.49;
    k.cyl(x,y,6.2,.178,.89,ink,X,10);
    badges.push(new Kit().cyl(x,y,6.2,.15,.931,j%2?mint:gold,X,7).make(root,false));
  }
  const crate=join(root,-17.8,0,1),c=new Kit();
  caseBox(c,0,0,0,1.84,.97,1.61,red);c.make(crate,false);
  const lid=join(crate,0,.986,-.806),top=new Kit();
  top.box(0,.14,.808,1.89,.29,1.66,red).box(0,.016,.808,1.91,.088,1.68,ink);
  for(const s of [-1,1])top.box(s*.67,.113,.808,.101,.341,1.693,iron);
  top.box(0,.295,.806,.29,.022,.98,white).box(0,.297,.805,.94,.024,.29,white);
  top.make(lid,false);
  const reward=join(crate),medallion=new Kit('glow');
  medallion.cyl(0,0,0,.351,.123,ink,X,10)
    .cyl(0,0,0,.32,.128,gold,X,10).cyl(0,0,0,.253,.143,oxide,X,10)
    .cyl(0,0,0,.18,.163,0xffef8f,X,6);
  for(const sign of [-1,1])medallion.box(sign*.095,-.308,0,.155,.347,.072,red,[0,0,sign*.29]);
  medallion.make(reward,false);
  const chute=new Kit();
  chute.cyl(0,4.93,0,2.44,1.26,red,null,12,.27);
  for(let j=0;j<10;j++){
    const f=j*.2*pi;
    chute.beam([2.36*cos(f),4.36,2.36*sin(f)],[.54*cos(f),1,.54*sin(f)],.04,white);
  }
  const silk=chute.make(crate,false);
  const beacon=join(crate);
  const halo=new Kit('glow');
  for(let j=0;j<6;j++){
    const a=pi*j/3;
    halo.box(1.18*cos(a),1.42,1.18*sin(a),.038,2.82,.038,gold);
    halo.cyl(.62*cos(a),1.38,.62*sin(a),.094,.063,white,null,6);
  }
  halo.make(beacon,false);
  return (g,t)=>{
    dish.rotation.set(2.24,t*.59,0,'YXZ');crate.visible=g.s.dropped;
    lid.rotation.x+=((g.s.crateOpen?-1.84:0)-lid.rotation.x)*.22;
    reward.visible=g.s.crateOpen;
    reward.position.y=1.65+.06*sin(t*4.2);
    reward.rotation.y=t*2;
    beacon.visible=g.dropAge>=3;
    beacon.rotation.y=t*.48;beacon.scale.y=.96+.08*sin(t*4);
    crate.position.y=Math.max(0,(3-g.dropAge)*5);silk.visible=g.dropAge<3;
    for(let j=0;j<badges.length;j++)badges[j].visible=g.s.medals.includes(j);
  };
}
function gate(root,k,lamp){
  k.box(0,.042,-2.09,47,.1,4.44,iron,null,6);
  for(let i=0;i<33;i++){
    k.box(-23.2+i*1.45,.096,-2.09,1.419,.034,4.29,i%2?slate:0x716d69,null,6);
    for(const a of [-.47,.47])k.cyl(-23.2+i*1.45+a,.121,-.21,.068,.025,ink,null,6);
  }
  for(const sign of [-1,1]){
    for(const [a,len] of [[6,5.53],[18.5,10.78]]){
      const x=a*sign;
      k.box(x,.52,-3.68,len,1,.64,iron,null,1);
      stripe(k,x,.95,-3.33,len,.24);
      for(let j=0;j<len;j+=1.7)k.box(x-len/2+.26+j,.54,-3.68,.14,.87,.82,slate);
    }
    k.cyl(11*sign,.28,-2.3,1.49,.34,ink,null,12).cyl(11*sign,.46,-2.3,1.33,.11,yellow,null,12);
    k.cyl(11*sign,.53,-2.3,1.055,.079,iron,null,12);
    pennant(k,sign*13.62,-3.68,5.42,red);
    const x=sign*3.24;
    k.box(x,1.15,-3.68,.38,2.31,.51,yellow);
    for(let j=0;j<4;j++)k.box(x,.4+j*.48,-3.68,.402,.22,.54,ink);
    lamp.cyl(x,2.4,-3.68,.2,.28,gold,null,8);
  }
  frame(k,-6,-.3,2.26,1.34);
  caseBox(k,-6.6,1,-.3,.76,.64,.88,teal);
  monitor(root,k,-5.64,-.27,'AUTO','DEFENCE',1,gold);
  stripe(k,-6,.76,.42,2.21,.21);
  k.box(0,.61,-1.2,.96,1.23,.82,red);
  k.box(0,1.33,-1.2,1.25,.33,1,ink);
  stripe(k,0,1.34,-.69,1.24,.24);
  k.cyl(0,1.64,-1.2,.23,.37,iron).cyl(0,1.89,-1.2,.51,.14,ink);
  k.cyl(0,2.56,-1.2,.44,.1,ink);
  k.cyl(0,2.22,-1.2,.369,.62,red,null,12);
  k.cyl(0,1.08,-.77,.209,.152,ink,X,12);
  lamp.cyl(0,1.08,-.651,.141,.131,red,X,12);
  label(root,0,.569,-.759,.85,.4,'ALARM',{bg:'#232128',color:'#ffdb76'});
  const beacon=new Kit('glow').box(0,0,0,.35,.51,.79,0xffae30).make(root,false);
  beacon.position.set(0,2.22,-1.2);
  return (g,t)=>{beacon.rotation.y=t*(g.active?8:2);};
}
function perimeter(root,k,lamp){
  for(const side of [-1,1]){
    for(let i=0;i<10;i++){
      const z=-4+i*3;
      k.box(24.42*side,1.32,z,.144,2.64,.144,iron);
      k.box(24.42*side,2.86,z,.085,.65,.09,ink,[0,0,-side*.76]);
      for(let n=0;n<7;n++)k.box(24.42*side,.36+.33*n,z+1.5,.04,.035,3,iron);
    }
  }
  for(let i=0;i<16;i++){
    const x=-24+i*3;k.box(x,1.41,23.27,.23,2.82,.24,ink);
    k.box(x+1.5,1.05,23.24,2.82,2.1,.11,i%3?rust:0x927048,null,5);
    for(let n=0;n<8;n++)k.box(x+.29+.35*n,1.05,23.12,.078,2.06,.11,0x62453b);
    k.box(x+1.5,2.51,23.22,3,.036,.052,ink);
  }
  for(let i=0;i<5;i++){
    const x=20.4+(i%2)*1.03,z=16+Math.floor(i/2)*1.04;
    barrel(k,x,z,[red,iron,teal][i%3]);
  }
  for(const [x,z] of [[-19.8,-3.1],[19.8,-3.1],[-22,21],[22,21]]){
    k.cyl(x,4.45,z,.176,8.9,iron,null,8,.72);
    k.box(x,8.8,z,2.5,1.27,.49,ink,[.26,0,0]);
    for(let j=-1;j<2;j++)lamp.cyl(x+j*.75,8.68,z+.26,.31,.12,white,[pi*.5+.26,0,0],8);
    k.cable([x,7.5,z],[x*.95,6,z>0?-3:21],2.8);
  }
  for(const side of [-1,1]){
    const x=side*28,z=14;
    for(let i=0;i<7;i++){
      const a=2.4-.21*i,b=a-.21;
      for(const s of [-1,1]){
        k.beam([x+a*s,i*2.3,z],[x+b*s,i*2.3+2.3,z],.22,iron);
        k.beam([x+a*s,i*2.3,z],[x-b*s,i*2.3+2.3,z],.115,i%2?rust:ink);
      }
      k.box(x,i*2.3,z,a*2,.13,.18,red);
    }
    k.cyl(x,17,z,1.5,2.63,red);k.cyl(x,17,z,1.52,.73,white);
    k.cyl(x,19,z,.14,3.2,ink);lamp.cyl(x,20.7,z,.23,.33,red);
  }
  label(root,0,2.6,23.08,7.7,1.08,'CLANG!   /   07',{yaw:pi,bg:'#aa392c'});
  k.box(0,2.57,23.21,7.89,1.32,.22,ink);
  k.cable([-4,5.32,5.25],[5.38,3.18,5.12],.54,.048);
  k.cable([-4,5.23,5.25],[5.38,3.11,5.12],.36,.042);
  k.cable([8.66,3.31,5.12],[12.9,5.4,1.45],.57,.04);
}
export function makeTurret(fixed=false,ghost=false){
  const model=new T.Group(),base=new Kit(),head=new Kit();
  const c=fixed?red:yellow;
  for(let j=0;j<3;j++){
    const a=j*2*pi/3;
    base.beam([.2*cos(a),.92,.2*sin(a)],[.7*cos(a),.16,.7*sin(a)],.18,ink);
    base.box(.7*cos(a),.15,.7*sin(a),.27,.13,.32,iron);
  }
  base.cyl(0,.78,0,.22,.79,slate).cyl(0,1.05,0,.45,.23,c,null,10);
  if(fixed)base.cyl(0,.6,0,.68,1,iron,null,12,.76);
  base.make(model,false);
  head.box(0,0,.08,.81,.62,1.22,c).box(0,.33,.21,.76,.1,.89,ink);
  head.cyl(0,0,-.91,.196,1.44,ink,X,9).cyl(0,0,-1.52,.245,.42,slate,X,9);
  head.cyl(0,0,-1.741,.17,.04,black,X,10);
  for(const sign of [-1,1]){
    head.box(sign*.48,-.04,.2,.21,.73,.76,iron);
    head.cyl(sign*.446,.12,-.28,.11,.22,mint,X,8);
  }
  const top=head.make(model,false);
  top.position.y=fixed?1.71:1.46;
  if(fixed)top.scale.setScalar(1.46);
  if(ghost){
    const mat=new T.MeshBasicMaterial({color:mint,transparent:true,opacity:.57,depthWrite:false});
    model.children.forEach(a=>a.material=mat);
  }
  return {model,top};
}
export function outpost(root){
  const k=new Kit(),lamp=new Kit('glow');
  const engineer=hangar(root,k,lamp);
  const parts=[refinery(root,k,lamp),production(root,k,lamp),relay(root,k,lamp),gate(root,k,lamp)];
  perimeter(root,k,lamp);
  k.make(root,true,'The oil works');lamp.make(root,false,'Running lights');
  const items=stash.map(q=>{
    const a=new Kit();
    if(q.type==='cash'){
      a.box(0,0,0,.52,.15,.28,teal).box(0,0,0,.15,.164,.31,white);
      for(const d of [-1,1])a.box(0,.076*d,0,.5,.009,.22,mint);
    }else if(q.type==='ammo'){
      caseBox(a,0,-.17,0,.57,.38,.39,0x4a6552);
      a.box(0,.024,0,.1,.054,.405,yellow);
    }else a.cyl(0,0,0,.22,.52,ink).cyl(0,0,0,.225,.16,yellow);
    return a.make(root,false);
  });
  const bands=new Kit('glow');
  for(const z of [-16,-5.1])for(let j=-19;j<=19;j+=.96)
    bands.box(j,ground(j,z)+.12,z,.72,.073,.085,0x5fded3);
  for(const x of [-19,19])for(let z=-16;z< -5.1;z+=.65)bands.box(x,ground(x,z)+.16,z,.088,.103,.67,mint,[.158,0,0]);
  const grid=bands.make(root,false);
  const turrets=[],ghost=makeTurret(false,true);
  root.add(ghost.model);
  return (g,t)=>{
    for(const fn of parts)fn(g,t);
    engineer.root.rotation.y=.33+.28*sin(t);
    for(let j=0;j<items.length;j++){
      const q=stash[j],m=items[j];m.visible=!g.s.taken.includes(q.id);
      m.position.set(q.x,q.y+.064*sin(t*3+j),q.z);m.rotation.y=t*1.25+j;
    }
    grid.visible=!!g.s.level.barrier;ghost.model.visible=g.placement;
    if(g.placement){
      const q=g.preview();ghost.model.position.set(q.x,padHeight(q.x,q.z)+.035,q.z);
      ghost.top.material.color.setHex(q.ok?mint:0xfd4633);
    }
    for(const a of turrets)a.model.visible=false;
    g.devices.forEach((d,j)=>{
      let a=turrets.find(a=>!a.model.visible&&a.fixed===d.fixed&&!a.used);
      if(!a){a=makeTurret(d.fixed);a.fixed=d.fixed;turrets.push(a);root.add(a.model);}
      a.used=true;a.model.visible=g.mounted!==d.id;a.model.position.set(d.x,d.fixed?0:padHeight(d.x,d.z)-.046,d.z);
      a.top.rotation.set(d.pitch,d.yaw,0,'YXZ');a.top.position.z=d.flash*.64;
    });
    for(const a of turrets)a.used=false;
  };
}
