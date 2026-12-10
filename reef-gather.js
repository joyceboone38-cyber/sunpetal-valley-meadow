// Foraging in the wild: berry bushes, herb patches, mushrooms and fallen nuts scattered through the meadows and woods.
// Each node is a few instanced pieces; picking one hides its fruit and it grows back after a while.
// Also owns the fishing bobber that floats on the water while you fish.
import * as T from './vendor/three.module.min.js';
import {FORAGE,ING} from './reef-cook-data.js';
import {onPathOrPlaza} from './reef-paths.js';
import {nearWater,blockedByWater,waterY,seaStart} from './reef-world-water.js';
import {inFarmField} from './reef-farm-plan.js';
import {worldPlan} from './reef-world-plan.js';
import {FORESTS,trailNear} from './reef-forests.js';
import {forageExtra} from './story/hobbies.js';

const rngFrom=seed=>{let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};};
const hex=c=>new T.Color(c);
let zone=null;

export function buildGather(group,groundHeight){
  const rand=rngFrom(777);
  const root=new T.Group();root.name='Foraging';group.add(root);
  const ev=worldPlan.events;
  const COUNT={berry:26,herb:50,mushroom:6,nut:5};   // a few wild ones in the meadows; the real harvests live in the forest parks
  const nodes=[];
  const valid=(x,z)=>{
    const r=Math.hypot(x,z);if(r<22||r>148)return false;
    if(nearWater(x,z,2.4)||onPathOrPlaza(x,z,2.6)||inFarmField(x,z,3))return false;
    if(Math.hypot(x-ev.plaza.x,z-ev.plaza.z)<14)return false;
    if(groundHeight(x,z)<waterY+.12)return false;
    if(trailNear(x,z,.8))return false;
    for(const n of nodes)if(Math.hypot(n.x-x,n.z-z)<2.2)return false;
    return true;
  };
  for(const [type,count] of Object.entries(COUNT)){
    const spec=FORAGE[type];
    for(let k=0,tries=0;k<count&&tries<count*40;tries++){
      const a=rand()*Math.PI*2,r=24+Math.sqrt(rand())*122,x=Math.cos(a)*r,z=Math.sin(a)*r;
      if(!valid(x,z))continue;
      // herbs hug the water, mushrooms and nuts like the outer woods
      if(type==='herb'&&!nearWater(x,z,18)&&rand()<.55)continue;
      if((type==='mushroom'||type==='nut')&&r<60&&rand()<.7)continue;
      let vi=Math.floor(rand()*spec.variants.length);
      if(type==='mushroom'&&vi===2&&rand()<.7)vi=Math.floor(rand()*2); // truffles are rare
      if(type==='berry'&&vi===4&&ev&&Math.hypot(x-ev.center.x,z-ev.center.z)>70&&rand()<.7)vi=Math.floor(rand()*4); // cranberries live in the snowy west
      nodes.push({type,variant:spec.variants[vi],x,z,y:groundHeight(x,z),ready:true,readyAt:0,rot:rand()*6.28,parts:[]});k++;
    }
  }
  // Forest parks: the harvest for each kind grows in its own park, around the clearing and under the trees.
  const PER={mushroom:28,nut:24,berry:22,herb:18};
  const perOf=f=>f.open?Math.round(PER[f.kind]*.9):f.kind==='nut'?20:PER[f.kind];
  for(const f of FORESTS){
    const spec={...FORAGE[f.kind],variants:FORAGE[f.kind].variants.filter(v=>f.variants.includes(v.id))};let made=0;
    for(let tries=0;made<perOf(f)&&tries<900;tries++){
      const a=rand()*Math.PI*2,d=4.4+Math.sqrt(rand())*(f.radius-5),x=f.center[0]+Math.cos(a)*d,z=f.center[1]+Math.sin(a)*d;
      if(nearWater(x,z,1.5)||blockedByWater(x,z)||trailNear(x,z,.8)||groundHeight(x,z)<waterY+.12)continue;
      if(nodes.some(n=>Math.hypot(n.x-x,n.z-z)<2.0))continue;
      let vi=Math.floor(rand()*spec.variants.length);
      if(f.kind==='mushroom'&&spec.variants[vi].id==='truffle'&&rand()<.7)vi=Math.floor(rand()*2);   // truffles stay rare
      nodes.push({type:f.kind,variant:spec.variants[vi],x,z,y:groundHeight(x,z),ready:true,readyAt:0,rot:rand()*6.28,parts:[],forest:f.id});made++;
    }
  }
  // ---- instanced meshes ----
  const dummy=new T.Object3D(),col=new T.Color();
  const mk=(geo,count,name,roughness=.8)=>{const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color:0xffffff,roughness}),Math.max(1,count));m.name=name;m.frustumCulled=false;m.count=0;m.userData.n=0;root.add(m);return m;};
  const cnt=(t,per)=>nodes.filter(n=>n.type===t).length*per;
  const meshes={
    bush:mk(new T.SphereGeometry(1,10,8),cnt('berry',1),'berry bushes',.95),
    berry:mk(new T.SphereGeometry(1,7,6),cnt('berry',9),'berries',.45),
    leaf:mk(new T.ConeGeometry(1,1,5),cnt('herb',7),'herb leaves',.9),
    bloom:mk(new T.SphereGeometry(1,6,5),cnt('herb',4),'herb blooms',.6),
    stalk:mk(new T.CylinderGeometry(.7,1,1,7),cnt('mushroom',3),'mushroom stalks',.9),
    cap:mk(new T.SphereGeometry(1,9,6,0,Math.PI*2,0,Math.PI/2),cnt('mushroom',3),'mushroom caps',.6),
    nut:mk(new T.SphereGeometry(1,7,6),cnt('nut',5),'nuts',.7),
    litter:mk(new T.CylinderGeometry(1,1,.02,10),cnt('nut',1),'leaf litter',1)
  };
  const ZERO=new T.Matrix4().makeScale(0,0,0);
  const put=(node,key,x,y,z,sx,sy,sz,color,{ry=0,rx=0,rz=0,fade=true}={})=>{
    const m=meshes[key];const i=m.userData.n++;m.count=m.userData.n;
    dummy.position.set(node.x+x,node.y+y,node.z+z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();
    m.setMatrixAt(i,dummy.matrix);col.set(color);m.setColorAt(i,col);
    node.parts.push({m,i,mat:dummy.matrix.clone(),fade});
  };
  const greens=['#3f8a3e','#4b9a45','#5aa84e','#367a39'];
  for(const n of nodes){
    const v=n.variant.color;
    if(n.type==='berry'){
      put(n,'bush',0,.22,0,.42,.3,.42,greens[Math.floor(rand()*4)],{fade:false});
      for(let k=0;k<9;k++){const a=rand()*6.28,rr=.3+rand()*.18,h=.12+rand()*.3;put(n,'berry',Math.cos(a)*rr,.1+h,Math.sin(a)*rr,.05,.05,.05,v);}
    }else if(n.type==='herb'){
      for(let k=0;k<7;k++){const a=k/7*6.28+n.rot,tilt=.25+rand()*.25,hh=.28+rand()*.14;put(n,'leaf',Math.cos(a)*.1,hh/2,Math.sin(a)*.1,.045,hh,.045,['#6bbf6a','#58a85a','#7ccf75'][k%3],{rx:Math.sin(a)*tilt,rz:-Math.cos(a)*tilt});}
      for(let k=0;k<4;k++){const a=k/4*6.28+n.rot+.5;put(n,'bloom',Math.cos(a)*.16,.33+rand()*.08,Math.sin(a)*.16,.045,.045,.045,v);}
    }else if(n.type==='mushroom'){
      for(let k=0;k<3;k++){const a=k/3*6.28+n.rot,rr=k?.13:0,s=k?.7+rand()*.2:1;
        put(n,'stalk',Math.cos(a)*rr,.06*s,Math.sin(a)*rr,.035*s,.12*s,.035*s,'#f1e6d0',{fade:true});
        put(n,'cap',Math.cos(a)*rr,.115*s,Math.sin(a)*rr,.1*s,.075*s,.1*s,v,{fade:true});}
    }else{
      put(n,'litter',0,.01,0,.35,1,.35,'#a07a3a',{fade:true});
      for(let k=0;k<5;k++){const a=rand()*6.28,rr=rand()*.25;put(n,'nut',Math.cos(a)*rr,.04,Math.sin(a)*rr,.045,.04,.045,v,{fade:true});}
    }
  }
  for(const m of Object.values(meshes)){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
  const dirty=new Set();
  const setReady=(n,ready)=>{
    n.ready=ready;
    for(const p of n.parts){if(!p.fade)continue;p.m.setMatrixAt(p.i,ready?p.mat:ZERO);dirty.add(p.m);}
  };
  // ---- fishing bobber ----
  const bob=new T.Group();bob.visible=false;root.add(bob);
  const bobBall=new T.Mesh(new T.SphereGeometry(.09,10,8,0,Math.PI*2,0,Math.PI/2),new T.MeshStandardMaterial({color:hex('#ff5a6e'),roughness:.5}));bob.add(bobBall);
  const bobBot=new T.Mesh(new T.SphereGeometry(.09,10,8,0,Math.PI*2,Math.PI/2,Math.PI/2),new T.MeshStandardMaterial({color:hex('#ffffff'),roughness:.5}));bob.add(bobBot);
  const ripple=new T.Mesh(new T.RingGeometry(.16,.2,24),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6,side:T.DoubleSide}));ripple.rotation.x=-Math.PI/2;ripple.position.y=.01;bob.add(ripple);
  const lineGeo=new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]);
  const line=new T.Line(lineGeo,new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.8}));line.frustumCulled=false;line.visible=false;root.add(line);
  const bobber={on:false,x:0,z:0,fromX:0,fromZ:0,bite:false};
  zone={
    nodes,
    nearest(lx,lz,range=1.9){let best=null,bd=range;for(const n of nodes){if(!n.ready)continue;const d=Math.hypot(n.x-lx,n.z-lz);if(d<bd){bd=d;best=n;}}return best;},
    harvest(n){
      n.readyAt=performance.now()/1000+FORAGE[n.type].respawn*(.8+Math.random()*.5);setReady(n,false);
      const [lo,hi]=FORAGE[n.type].yield;let count=lo+Math.floor(Math.random()*(hi-lo+1))+forageExtra();
      return {id:n.variant.id,count};
    },
    showBobber(x,z,fromX,fromZ){bobber.on=true;bobber.x=x;bobber.z=z;bobber.fromX=fromX;bobber.fromZ=fromZ;bob.position.set(x,waterY,z);bob.visible=true;line.visible=true;},
    hideBobber(){bobber.on=false;bob.visible=false;line.visible=false;},
    setBite(on){bobber.bite=on;},
    update(time,lx,lz){
      const now=performance.now()/1000;
      // regrow
      for(const n of nodes)if(!n.ready&&now>=n.readyAt)setReady(n,true);
      for(const m of dirty){m.instanceMatrix.needsUpdate=true;}dirty.clear();
      if(bobber.on){
        const dip=bobber.bite?Math.sin(time*30)*.07-.05:Math.sin(time*2.2)*.02;
        bob.position.y=waterY+.02+dip;
        const s=1+((time*.8)%1)*1.6;ripple.scale.setScalar(s);ripple.material.opacity=.6*(1-((time*.8)%1));
        const pos=lineGeo.attributes.position;pos.setXYZ(0,bobber.fromX,groundHeight(bobber.fromX,bobber.fromZ)+1.0,bobber.fromZ);pos.setXYZ(1,bobber.x,waterY+.1+dip,bobber.z);pos.needsUpdate=true;
      }
    }
  };
  return zone;
}
export const nearestForage=(lx,lz,range)=>zone?.nearest(lx,lz,range)||null;
export function harvestForage(n){return zone.harvest(n);}
export const forageLabel=n=>FORAGE[n.type].verb+' '+ING[n.variant.id].name.toLowerCase();
export const bobberApi={show:(...a)=>zone?.showBobber(...a),hide:()=>zone?.hideBobber(),bite:on=>zone?.setBite(on)};
// Find water in front of a bank walker: returns {x,z,kind} or null. Works from bridges too (looks sideways).
export function fishingTarget(px,pz,heading){
  if(blockedByWater(px,pz))return null;
  for(const da of [0,.6,-.6,1.2,-1.2,1.75,-1.75]){
    const a=heading+da;
    for(let d=1.6;d<=5.6;d+=.5){
      const x=px+Math.sin(a)*d,z=pz+Math.cos(a)*d;
      if(blockedByWater(x,z))return {x,z,kind:z>seaStart?'sea':'fresh'};
    }
  }
  return null;
}
