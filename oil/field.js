import {T} from './art.js';
import {ground,PAD_AREA} from './data.js';
import {validPad} from './economy.js';
import {Kit,join,mint,teal,ink,yellow,iron,pi} from './mesh.js';

export const padHeight=(x,z)=>ground(x,z)+(z<.17&&z> -4.3?.13:0);

// Drape a translucent overlay over the same ramp that the collision and movement code samples.
function terrainPatch(bounds,fragment,uniforms={},step=.75) {
  const {left,right,near,far}=bounds, w=right-left, h=near-far;
  const geo=new T.PlaneGeometry(w,h,Math.ceil(w/step),Math.ceil(h/step)).rotateX(-pi/2);
  geo.translate((right+left)/2,0,(near+far)/2);
  const a=geo.attributes.position;
  for(let i=0;i<a.count;i++)a.setY(i,padHeight(a.getX(i),a.getZ(i))+.066);
  const mat=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`
      attribute float allowed;
      varying vec2 vField;
      varying float vValid;
      void main(){
        vField=position.xz;
        vValid=allowed;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 vField;
      varying float vValid;
      float grid(vec2 uv){
        vec2 dist=abs(fract(uv+.5)-.5)/max(fwidth(uv),vec2(.00001));
        return 1.-clamp(min(dist.x,dist.y),0.,1.);
      }
    `+fragment
  });
  const mesh=new T.Mesh(geo,mat);
  mesh.renderOrder=2;
  mesh.visible=false;
  return mesh;
}
const projection=`
  uniform vec2 emitter;
  uniform float reach,good;
  void main(){
    vec2 p=vField-emitter;
    float r=length(p);
    if(r>reach+.24)discard;
    float edge=1.-smoothstep(.02,.14+fwidth(r),abs(r-reach));
    float circle=1.-smoothstep(.026,.062+fwidth(r),abs(r-.98));
    float side=abs(p.x)+.86*p.y;
    float outline=1.-smoothstep(.013,.05+fwidth(side),abs(side));
    float cone=(1.-smoothstep(-.03,.03,side))*(1.-r/reach);
    vec3 tint=mix(vec3(1.,.12,.045),vec3(.08,1.,.86),good);
    gl_FragColor=vec4(tint,.83*max(edge,circle)+.47*outline+.12*cone+.032);
  }`;
const field=`
  uniform float time,charge;
  void main(){
    float k=grid(vField*vec2(.52,.73));
    float beam=1.-smoothstep(.05,.78,abs(vField.y+5.2+mod(time*3.,11.)));
    gl_FragColor=vec4(.06,.95,.89,.045+k*.24+beam*charge*.085);
  }`;
const placement=`
  void main(){
    float stepLine=grid(vField*1.14);
    if(vValid<.5)discard;
    float diagonals=step(.87,fract(dot(vField,vec2(.54,-.54))));
    gl_FragColor=vec4(.03,.92,.82,.14+stepLine*.27+diagonals*.078);
  }`;

export class FieldOverlay {
  constructor(scene){
    const root=this.root=join(scene);
    const active={value:0},time={value:0};
    this.trap=terrainPatch({left:-19,right:19,near:-5.1,far:-16.2},field,{time,charge:active});
    this.area=terrainPatch(PAD_AREA,placement,{},.32);
    this.range=terrainPatch({left:-25,right:25,near:3,far:-91},projection,
      {emitter:{value:new T.Vector2()},reach:{value:1},good:{value:1}});
    this.range.renderOrder=3;
    const geo=this.area.geometry;
    geo.setAttribute('allowed',new T.BufferAttribute(new Float32Array(geo.attributes.position.count),1));
    const pylons=new Kit('flat'),lights=new Kit('glow');
    for(const x of [-19,19])for(const z of [-16.2,-10.7,-5.1]){
      const y=ground(x,z);
      pylons.cyl(x,y+.29,z,.19,.66,ink,null,7).cyl(x,y+.51,z,.165,.21,yellow,null,7)
        .cyl(x,y+.88,z,.078,.76,iron,null,7);
      lights.cyl(x,y+1.1,z,.086,.56,mint,null,7);
    }
    this.posts=join(root);
    pylons.make(this.posts,false);
    lights.make(this.posts,false);
    this.highlight=join(root);
    const beacon=new Kit('glow');
    for(let j=0;j<6;j++){
      const angle=j*pi/3;
      beacon.cyl(.92*Math.sin(angle),1.03,.92*Math.cos(angle),.015,2.06,mint,null,5);
    }
    const halo=beacon.make(this.highlight,false);
    halo.material=new T.MeshBasicMaterial({transparent:true,color:mint,opacity:.69,depthWrite:false,toneMapped:false});
    this.lights=halo.material;
    root.add(this.trap,this.area,this.range);
    this.rings=[];
    this.lastKey=null;
  }
  update(g,t){
    const a=g.s.level;
    this.trap.visible=this.posts.visible=!!a.barrier;
    this.trap.material.uniforms.time.value=t;
    this.trap.material.uniforms.charge.value=a.spikes?1:0;
    this.area.visible=g.placement;
    if(g.placement){
      const key=JSON.stringify(g.s.autos);
      if(key!==this.lastKey){
        const {position:v,allowed:valid}=this.area.geometry.attributes;
        for(let i=0;i<v.count;i++)valid.setX(i,validPad(g.s,v.getX(i),v.getZ(i))?1:0);
        valid.needsUpdate=true;this.lastKey=key;
      }
    }
    const id=g.focus?.id;
    const d=g.placement?g.preview():!g.active&&!g.mounted&&id?g.devices.find(q=>q.id===id):null;
    this.highlight.visible=this.range.visible=!!d;
    if(d){
      const u=this.range.material.uniforms;
      this.highlight.position.set(d.x,padHeight(d.x,d.z),d.z);
      u.emitter.value.set(d.x,d.z);
      u.reach.value=d.fixed?80:Math.sqrt(2000);
      u.good.value=d.ok===false?0:1;
      this.lights.color.setHex(u.good.value?mint:0xff402b);
    }
    for(const ring of this.rings)ring.visible=false;
    if(g.placement&&g.showDevices)g.devices.forEach((q,i)=>{
      let ring=this.rings[i];
      if(!ring){
        ring=this.rings[i]=new T.Mesh(new T.CylinderGeometry(1,1,2.5,18,1,true),new T.MeshBasicMaterial({
          transparent:true,opacity:.23,color:0x28fff2,depthWrite:false,toneMapped:false,side:T.DoubleSide}));
        this.root.add(ring);
      }
      ring.visible=true;ring.position.set(q.x,padHeight(q.x,q.z)+1.22,q.z);
      ring.scale.setScalar(q.fixed?1.32:1);
    });
  }
}

