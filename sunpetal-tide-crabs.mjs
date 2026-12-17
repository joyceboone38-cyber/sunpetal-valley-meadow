import * as T from './vendor/three.module.min.js';
import {clone} from './vendor/three-addons/utils/SkeletonUtils.js';

// These are the original cp-crab model and embedded clips from reef-animals, not replacement creatures.
export const TIDE_CRAB_MODEL='./environment/animals/cp-crab.glb';
const shores=[
 {x:56.5,z:278.0,span:.55,drift:.22,period:6.2,phase:0.30,size:.24,face:.18},
 {x:60.6,z:275.9,span:.40,drift:.19,period:7.4,phase:2.48,size:.22,face:-.37},
 {x:61.8,z:281.2,span:.48,drift:.24,period:6.85,phase:4.3,size:.23,face:.38}
];
const smooth=x=>x*x*(3-2*x);
function schedule(p,time){
 const f=((time+p.phase)%p.period)/p.period;
 const u=f<.15?-1:f<.43?-1+2*smooth((f-.15)/.28):f<.66?1:1-2*smooth((f-.66)/.34);
 const w=(f>=.15&&f<.43)||(f>=.66);
 return [p.x+u*p.span,p.z+p.drift*Math.cos(2*Math.PI*f),w?1:0];
}
export async function addTideCrabs(parent,height,load){
 const data=await load(TIDE_CRAB_MODEL);
 const idle=data.animations.find(a=>a.name==='idle'),walk=data.animations.find(a=>a.name==='walk');
 if(!idle||!walk)throw new Error('Existing beach-crab clips not found.');
 const root=new T.Group();root.name='Tide pool • original beach crabs';parent.add(root);
 const normalized=new T.Box3().setFromObject(data.scene),base=-normalized.min.y;
 const actors=shores.map((p,i)=>{
  const g=new T.Group(),mesh=clone(data.scene),mix=new T.AnimationMixer(mesh);
  g.name='Tide pool beach crab '+(i+1);g.scale.setScalar(p.size);
  mesh.position.y+=base;g.add(mesh);root.add(g);
  const a=mix.clipAction(idle).play(),b=mix.clipAction(walk).play();
  a.time=(i*.29)%idle.duration;b.time=(i*.17)%walk.duration;
  return {g,mesh,mix,a,b,p,blend:0,leg:mesh.getObjectByName('leg-front-left')};
 });
 let prior=null;
 function tick(time,x,z){
  if(Math.hypot(x-60.0,z-278.0)>47){root.visible=false;prior=null;return;}
  root.visible=true;
  const dt=prior==null?.016:Math.min(.09,Math.max(0,time-prior));prior=time;
  for(const v of actors){
   const {p,g,a,b,mix}=v,[X,Z,moving]=schedule(p,time);
   v.blend+=(moving-v.blend)*Math.min(1,dt*10);
   g.rotation.y=p.face+Math.sin(time*.8+p.phase)*.09;
   g.position.set(X,height(X,Z)+.008,Z);
   a.setEffectiveWeight(1-v.blend);b.setEffectiveWeight(v.blend);b.setEffectiveTimeScale(.90);
   mix.update(dt);
  }
 }
 tick(0,60,277);
 root.userData.tideCrabs={tick,count:3,model:TIDE_CRAB_MODEL,clips:[idle.name,walk.name],snapshot:()=>actors.map(o=>({position:o.g.position.toArray(),leg:o.leg?.quaternion.toArray(),blend:o.blend}))};
 return root.userData.tideCrabs;
}
