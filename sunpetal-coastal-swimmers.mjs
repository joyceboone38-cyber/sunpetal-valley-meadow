import {fishWaterAt} from './world-fishing.js?v=compact-coast-1';
// Authored animals are scene-only, and never read or write the bobber, the catch list, or save state.
// Local culling allows more habitat stations without drawing an aquarium's worth of large animals at once.
export const ROUTES=[
 ['turtle',14.5,301.1,3.8,2.6,.22,.76],
 ['octopus',49.2,299.5,3.1,1.9,.18,.53],
 ['dolphin',37.0,314.0,11.5,6.1,.26,1.18],
 ['turtle',78.0,306.8,5.0,2.6,.17,.77],
 ['dolphin',114.0,325.3,10,5.9,.25,1.23],
 ['octopus',121.0,306.6,4.1,2.0,.15,.57],
 ['octopus',-40.0,311.0,4.0,2.8,.15,.55],
 ['dolphin',-73.0,321.0,11.0,6.4,.26,1.21],
 ['turtle',-97.0,303.8,4.8,2.8,.17,.79],
];
const MAX_ACTIVE=2,RANGE=35,PI2=Math.PI*2;
const DEF={
 turtle:{
   attrs:`float side=p.x<0.?-1.:1.;float ax=abs(p.x);
   float fore=smoothstep(.33,.61,ax)*smoothstep(.13,.23,p.z)*(1.-smoothstep(.62,.68,p.z))*(1.-smoothstep(-.30,-.15,p.y));
   float hind=smoothstep(.15,.36,ax)*(1.-smoothstep(-.64,-.52,p.z))*(1.-smoothstep(-.39,-.27,p.y));
   float q=uCreatureStroke+side*.26;float qh=q-1.10;
   float sweep=fore*(.41*sin(q)+.10*sin(2.*q-.7))+hind*.22*sin(qh);
   float lift=fore*(.67*cos(q)-.13*cos(2.*q))+hind*.29*cos(qh);
   vec3 pivot=vec3(side*mix(.29,.22,hind),mix(-.33,-.38,hind),mix(.32,-.67,hind));
   vec3 d=p-pivot;vec2 h=mat2(cos(sweep),sin(sweep),-sin(sweep),cos(sweep))*vec2(d.x*side,d.z);
   vec2 v=mat2(cos(lift),sin(lift),-sin(lift),cos(lift))*vec2(h.x,d.y);
   transformed=pivot+vec3(v.x*side,v.y,h.y);`,rate:3.9,color:[.14,.39,.40]},
 octopus:{
   attrs:`vec2 r=p.xz;float len=length(r);float arm=(1.-smoothstep(-.48,-.22,p.y))*smoothstep(.33,.99,len);
   float a=atan(r.y,r.x+1.e-5);float q=uCreatureStroke-len*2.4+.19*sin(4.*a);float contract=.5+.5*sin(q);
   vec2 dir=r/max(len,.01),tangent=vec2(-dir.y,dir.x);
   transformed.xz+=arm*(-.27*contract*dir+.055*sin(q+.75)*tangent);transformed.y+=arm*(.30*(contract-.40)+.11*sin(q+.90));
   float mantle=smoothstep(-.31,-.02,p.y)*(1.-smoothstep(.27,.52,p.y));
   transformed.xz*=1.+.026*mantle*sin(uCreatureStroke-.8);`,rate:3.8,color:[.21,.35,.49]},
 dolphin:{
   attrs:`float u=smoothstep(-.10,.91,-p.z);float phase=uCreatureStroke;
   float f=.050*smoothstep(.28,.55,abs(p.x))*smoothstep(.05,.30,-p.y)*(1.-smoothstep(.40,.58,p.z))*smoothstep(-.03,.06,p.z);
   transformed.y+=.20*u*u*sin(phase-1.22*u)+f*sin(phase+.70);`,rate:6.6,color:[.16,.41,.49]},
};

export function swimmerPoint(route,i,t,ground){
 const [kind,cx,cz,rx,rz,speed,scale]=route;
 const a=t*speed+i*2.71,x=cx+Math.cos(a)*rx,z=cz+Math.sin(a)*rz;
 const dx=-Math.sin(a)*rx,dz=Math.cos(a)*rz,w=fishWaterAt(x,z);
 if(w?.kind!=='sea')return null;
 const bottom=ground(x,z),depth=w.y-bottom;
 if(!Number.isFinite(depth)||depth<1.12)return null;
 const phase=t*DEF[kind].rate+i*1.7;
 let y=w.y-.44,pitch=0,roll=0;
 if(kind==='turtle'){y+=.085*Math.sin(phase*.43);pitch=.07*Math.sin(phase-.45);roll=.11*Math.cos(a);}
 if(kind==='octopus'){y=w.y-Math.min(.89,depth*.52)-.09*Math.cos(phase-.80);pitch=.15+.11*Math.sin(phase);roll=.07*Math.sin(a*.66);}
 if(kind==='dolphin'){
   const cycle=((t+i*2.15)%13+13)%13/13,u=Math.max(0,1-Math.abs(cycle-.31)*6.3);
   const leap=u*u*(3-2*u);
   y=w.y-.72+2.13*leap;pitch=-.57*Math.sin((cycle-.14)*Math.PI/.32)*leap+.06*Math.sin(phase);
   roll=.21*Math.cos(a);
 }
 return {x,y:Math.max(bottom+.68*scale,y),z,yaw:Math.atan2(dx,dz),pitch,roll,phase,kind,depth,scale,surface:w.y};
}

export function buildCoastalSwimmers(T,root,load,ground){
 const set=new T.Group();set.name='Coastal swimmers';root.add(set);
 const pending=new Map(),sources=new Map(),instances=new Map();let seen=[],disposed=false,last=-100,keyX=Infinity,keyZ=Infinity;
 function request(kind){
  if(pending.has(kind))return;
  pending.set(kind,load('./environment/coastal-wildlife/coastal-'+kind+'.glb').then(file=>{
   if(disposed)return;
   let body;file.scene.traverse(m=>{if(m.isMesh&&!body)body=m;});if(body)sources.set(kind,body);
  }).catch(e=>console.warn('Coastal swimmer not loaded',kind,e)));
 }
 function make(i,kind,scale){
  const source=sources.get(kind);if(!source)return null;
  const preset=DEF[kind],mat=source.material.clone();
  mat.transparent=true;mat.depthWrite=true;mat.side=T.FrontSide;mat.roughness=Math.max(.60,mat.roughness);
  const stroke={value:0},water={value:0};
  mat.onBeforeCompile=sh=>{
   sh.uniforms.uCreatureStroke=stroke;sh.uniforms.uCreatureWater=water;
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uCreatureStroke;')
     .replace('#include <begin_vertex>',`#include <begin_vertex>
      {vec3 p=position;
      ${preset.attrs}
      }`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uCreatureWater;')
     .replace('#include <color_fragment>',`#include <color_fragment>
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(${preset.color.join(',')}),uCreatureWater*.36);
       diffuseColor.a*=1.-uCreatureWater*.27;`);
  };
  mat.customProgramCacheKey=()=>'sv-coastal-swimmer-2-'+kind;
  const m=new T.Mesh(source.geometry,mat);m.name='Ambient '+kind;m.scale.setScalar(scale);m.renderOrder=2;
  m.castShadow=false;m.receiveShadow=false;m.frustumCulled=false;m.visible=false;set.add(m);
  const item={m,stroke,water};instances.set(i,item);return item;
 }
 let active=[];
 return {snapshot:()=>seen,update(t,x,z){
  if(disposed)return;
  if(t-last>.40||t<last||Math.hypot(x-keyX,z-keyZ)>4){
   last=t;keyX=x;keyZ=z;
   active=z>270?ROUTES.map((r,i)=>({r,i,d:Math.hypot(x-r[1],z-r[2])})).filter(a=>a.d<RANGE).sort((a,b)=>a.d-b.d).slice(0,MAX_ACTIVE):[];
   const wanted=new Set(active.map(o=>o.i));
   // Drop per-instance materials on moving to a different stretch of coast.
   for(const [i,o] of instances)if(!wanted.has(i)){o.m.material.dispose();o.m.removeFromParent();instances.delete(i);}
   for(const {r} of active)request(r[0]);
  }
  seen=[];
  for(const {r,i} of active){
   const o=instances.get(i)??make(i,r[0],r[6]);if(!o)continue;
   const p=swimmerPoint(r,i,t,ground);o.m.visible=Boolean(p);if(!p)continue;
   o.m.position.set(p.x,p.y,p.z);o.m.rotation.set(p.pitch,p.yaw,p.roll,'YXZ');
   o.stroke.value=p.phase;o.water.value=Math.min(1,Math.max(0,(p.surface-p.y+.3)/.85));
   seen.push(p);
  }
 },dispose(){
  disposed=true;
  for(const o of instances.values())o.m.material.dispose();
  instances.clear();set.removeFromParent();
 }};
}
