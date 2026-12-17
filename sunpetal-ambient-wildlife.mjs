import {makeWaterTraffic} from './sunpetal-fish-routes.mjs?v=water-routes-3';
// Scenery only. No bobber/shadow, encounter, save, inventory or network dependency.
import {buildCoastalSwimmers} from './sunpetal-coastal-swimmers.mjs?v=swim-wildlife-2';
import {fishWaterAt} from './world-fishing.js?v=compact-coast-1';
const PI2=2*Math.PI;
const FLIGHTS=[
  ['Rosepetal',-7.6,7.6,2.6,1.7,3,1.1,false],['Blue_Morpho',20,19,2.8,1.8,3,1.2,false],
  ['Rosepetal',-34,25,2.9,1.6,3,1.05,false],['Dragonfly',-12,25.5,3.8,1.9,3,1.08,false],
  ['Dragonfly',57,26,4.4,2.0,3,.93,false],['Blue_Morpho',-147,94,4.7,3.4,4,1.0,false],
  ['Rosepetal',12,275.2,3.5,1.8,2,1.0,false],['Dragonfly',21,288.4,4.1,2,3,.95,false],
  ['Dragonfly',-40,156,4.8,2.6,4,.97,false],['Dragonfly',30,184,4.3,2.4,4,1.0,false],
  ['Firefly',-18,19,4.1,2.8,4,1.1,true],['Firefly',23,22,4.0,2.7,4,1.22,true],
  ['Firefly',-39,156,5,3,5,1.04,true],['Firefly',33,186,5,3,5,1.12,true],
  ['Blue_Morpho',-181,140,4.1,3.3,3,1.22,false],['Rosepetal',-23,101,3.4,2.4,3,1.14,false],
  ['Dragonfly',-146,24,4.1,2.7,3,.91,false],['Dragonfly',152,81,4.0,2.2,3,.98,false],
  ['Blue_Morpho',105,32,3.6,2.5,3,1.10,false],['Dragonfly',61,220,3.3,2.8,3,1.1,false],
  ['Dragonfly',52.3,282.5,3.3,2.1,3,1.0,false],['Rosepetal',67,276,3.4,2.4,2,1.10,false],
  ['Firefly',-21,104,4.2,2.6,4,1.06,true],['Firefly',60,221,4.2,2.4,4,1.12,true],
  ['Luna_Moth',-183,142,4.4,3.1,3,1.20,true],['Firefly',58,280,4.1,2.1,3,1.04,true],
  ['Luna_Moth',-147,94,4.0,3.3,3,1.25,true],['Firefly',14,276,4.4,2.1,3,.97,true],
];
const BUG_RADIUS=25,MAX_FLIGHTS=3,MAX_FISH=18,MAX_BUGS=10;
const keyFor=(i,j)=>((i*11+j*39)%97)/97;
const butterfly=n=>n==='Rosepetal'||n==='Blue_Morpho';
const close=(list,x,z,max,limit)=>list.map((v,i)=>({v,i,d:Math.hypot(x-v[2],z-v[3])})).filter(a=>a.d<max).sort((a,b)=>a.d-b.d).slice(0,limit);
export function buildAmbientWildlife(T,group,load,ground,fishGround=ground){
 const root=new T.Group();root.name='Ambient wildlife';group.add(root);
 const schoolsRoot=new T.Group(),bugsRoot=new T.Group();schoolsRoot.name='Passing fish schools';bugsRoot.name='Butterflies and bank insects';root.add(schoolsRoot,bugsRoot);
 let disposed=false,fishState=[],bugState=[];
 const swimmers=buildCoastalSwimmers(T,root,load,ground), traffic=makeWaterTraffic(fishGround);
 const pendingFish=new Map(),pendingBug=new Map(),fish=new Map(),bugs=new Map();
 const time={value:0},obj=new T.Object3D();
 function getFish(name){
  if(pendingFish.has(name))return;
  pendingFish.set(name,load('./environment/fish-v2/'+name+'.glb').then(g=>{
   if(disposed)return;
   g.scene.updateMatrixWorld(true);
   let source;g.scene.traverse(m=>{if(m.isMesh&&!source)source=m;});if(!source)return;
   const geo=source.geometry.clone();geo.morphAttributes={};geo.applyMatrix4(source.matrixWorld);geo.center();geo.computeBoundingBox();
   const size=geo.boundingBox.getSize(new T.Vector3());if(!(size.x>.03)){geo.dispose();return;}
   geo.scale(1/size.x,1/size.x,1/size.x);
   // Paint these genuinely submerged meshes after the existing transparent water.
   // Per-instance attenuation reproduces a soft water veil, without touching water or bobbers.
   const clarity=new T.InstancedBufferAttribute(new Float32Array(MAX_FISH),1);
   clarity.setUsage(T.DynamicDrawUsage);geo.setAttribute('wildClarity',clarity);
   const mat=source.material.clone();mat.roughness=.85;mat.metalness=0;mat.transparent=true;mat.depthWrite=false;
   mat.onBeforeCompile=sh=>{
     sh.uniforms.uWildTime=time;
     sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uWildTime;attribute float wildClarity;varying float vWildClarity;')
       .replace('#include <begin_vertex>',`#include <begin_vertex>
         #ifdef USE_INSTANCING
           vWildClarity=wildClarity;
           float tail=smoothstep(-.13,.50,position.x);
           transformed.z+=.095*tail*sin(uWildTime*6.8-position.x*8.0+instanceMatrix[3].z*.75);
         #endif`);
     sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vWildClarity;')
       .replace('#include <color_fragment>',`#include <color_fragment>
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.38,.46),.17);
         diffuseColor.a*=vWildClarity;`);
   };
   mat.customProgramCacheKey=()=>'sunpetal-ambient-school-v1';
   const m=new T.InstancedMesh(geo,mat,MAX_FISH);m.count=0;m.visible=false;m.name='Ambient '+name;
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.renderOrder=2;m.frustumCulled=false; schoolsRoot.add(m);fish.set(name,m);
  }).catch(e=>console.warn('Ambient fish not loaded',name,e)));
 }
 function getBug(i,spot){
  if(pendingBug.has(i))return;
  // Separate scene clones share the actual Drive or game materials and geometry.
  pendingBug.set(i,load('./environment/nature-v2/insects/'+spot[0]+'.glb').then(g=>{
   if(disposed)return;
   const [name,,,,,amount]=spot;
   const pool=[];
   for(let j=0;j<amount;j++){
    const animal=g.scene.clone(true),holder=new T.Group();holder.name='Ambient '+name;
    holder.add(animal);holder.visible=false;bugsRoot.add(holder);
    const animator=new T.AnimationMixer(animal),clip=g.animations.find(c=>/Flutter_Loop|Flight_Loop/.test(c.name))??g.animations[0];
    if(clip){const a=animator.clipAction(clip);a.setEffectiveTimeScale(.86+keyFor(i,j)*.36);a.play();a.time=keyFor(i,j)*clip.duration;}
    const native=new T.Box3().setFromObject(animal,true).getSize(new T.Vector3());
    const width=Math.max(native.x,native.z,native.y);
    const target=butterfly(name)?.35:(name==='Dragonfly'?.25:(name==='Luna_Moth'?.31:.12));
    animal.scale.multiplyScalar(width>.009?target/width:1);
    animal.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=false;}});
    if(name==='Firefly'){
     // Local glow mesh only; no point lights. Reuses one sphere and color for the entire group.
     const glow=new T.Mesh(fireGeo,fireMat);glow.name='Firefly glow';holder.add(glow);
    }
    pool.push({holder,animator});
   }
   bugs.set(i,pool);
  }).catch(e=>console.warn('Ambient insect not loaded',spot[0],e)));
 }
 const fireGeo=new T.SphereGeometry(.044,6,4),fireMat=new T.MeshBasicMaterial({color:'#ffe6ac',toneMapped:false});
 // Terrain and nearby-school culling are refreshed at a fixed cadence, not every frame.
 let dtBase,timeSamples=-1,selectedBugs=[],keyX=Infinity,keyZ=Infinity,keyNight=null;
 root.userData.snapshot=()=>({fish:fishState,routes:traffic.describe(),bugs:bugState,swimmers:swimmers.snapshot(),fishInstances:[...fish.values()].reduce((sum,m)=>sum+m.count,0)});
 return {root,update(t,px,pz,night){
  if(disposed)return;
  swimmers.update(t,px,pz);
  const dt=Math.min(.10,Math.max(0,t-(dtBase??t)));dtBase=t;time.value=t;
  const changed=Math.hypot(px-keyX,pz-keyZ)>2.5||keyNight!==night||t<timeSamples;
  if(changed||t-timeSamples>.45){
   keyX=px;keyZ=pz;keyNight=night;timeSamples=t;
   selectedBugs=close(FLIGHTS.map(v=>[v[0],v[1],v[1],v[2],...v.slice(3)]),px,pz,BUG_RADIUS,FLIGHTS.length)
     .filter(({i})=>FLIGHTS[i][7]===night).slice(0,MAX_FLIGHTS); // same authored indices in either light
   for(const {i} of selectedBugs)getBug(i,FLIGHTS[i]);
  }
  fishState=[];bugState=[];
  for(const m of fish.values())m.count=0;
  for(const p of traffic.near(t,px,pz,MAX_FISH)){
   getFish(p.species);
   const m=fish.get(p.species);if(!m)continue;
   obj.position.set(p.x,p.y,p.z);obj.rotation.set(0,p.yaw,Math.sin(t*.93+p.seed)*.052);obj.scale.setScalar(p.length);obj.updateMatrix();
   m.geometry.getAttribute('wildClarity').setX(m.count,Math.max(p.kind==='sea'?.34:.27,.70-p.depth*.14));
   m.setMatrixAt(m.count++,obj.matrix);fishState.push(p);
  }
  for(const m of fish.values()){m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;m.geometry.getAttribute('wildClarity').needsUpdate=true;}}
  for(const pool of bugs.values())for(const o of pool)o.holder.visible=false;
  for(const {i} of selectedBugs){
   const pool=bugs.get(i);if(!pool)continue;
   const [name,cx,cz,rx,rz,,height]=FLIGHTS[i];
   for(let j=0;j<pool.length&&bugState.length<MAX_BUGS;j++){
    const o=pool[j],seed=keyFor(i,j),a=t*(name==='Dragonfly'?.57:.38)+seed*PI2+i;
    const x=cx+Math.cos(a)*rx*(.60+seed*.5)+.4*Math.cos(a*2+j),z=cz+Math.sin(a)*rz*(.65+seed*.45);
    const w=fishWaterAt(x,z);const g=ground(x,z),surface=(w?.y??g);
    if(!Number.isFinite(surface))continue;
    const y=surface+height+.24*Math.sin(a*1.8+j)+(seed-.5)*.38;
    o.holder.visible=true;o.holder.position.set(x,y,z);
    o.holder.rotation.y=Math.atan2(Math.sin(a)*rx,-Math.cos(a)*rz);o.animator.update(dt);
    if(name==='Firefly')o.holder.children[1].scale.setScalar(.78+.23*Math.sin(t*2+seed*PI2));
    bugState.push({species:name,x,y,z});
   }
  }
 },dispose(){
  disposed=true;swimmers.dispose();
  for(const m of fish.values()){m.geometry.dispose();m.material.dispose();m.dispose();}
  for(const pool of bugs.values())for(const o of pool){o.animator.stopAllAction();o.animator.uncacheRoot(o.animator.getRoot());}
  fireGeo.dispose();fireMat.dispose();root.removeFromParent();
 }};
}
