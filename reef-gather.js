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
import {makeCatch,makeShadow,animateSpecies} from './reef-fish-species.js';
import {OLD_LAYOUT} from './layout-switch.js';
import {biomeFishingTarget,fishWaterAt} from './world-fishing.js?v=compact-coast-1';
import {FISH_MODEL} from './reef-cook-data.js';
import {loadReefModel} from './reef-model-loader.js';

// Fish Pack V2: one shadow model that swims to the bobber, and the 40 animated fish revealed only when the catch is
// lifted clear of the water (her pack's integration notes). Loaded on demand and kept once loaded.
const PACK='./environment/fish-v2/';
let packInfo=null;const packModels={};
function packMeta(){return packInfo||(packInfo=fetch(PACK+'fish_manifest.json').then(r=>r.json()).then(m=>Object.fromEntries(m.assets.map(a=>[a.id,a]))).catch(()=>({})));}
function packFish(id){
  const file=FISH_MODEL[id];if(!file)return null;
  if(!packModels[file])packModels[file]={ready:false,p:Promise.all([loadReefModel(PACK+file+'.glb'),packMeta()]).then(([g,meta])=>{const e=packModels[file];e.gltf=g;e.meta=meta[file]||null;e.ready=true;return e;}).catch(()=>null)};
  return packModels[file];
}

const rngFrom=seed=>{let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};};
const hex=c=>new T.Color(c);
let zone=null;

export function buildGather(group,groundHeight,opts={}){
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
  // the biome map has its own wild foraging (world-nature.js): here only the fishing bobber, line, shadow and catch are used
  if(opts.fishingOnly){root.visible=false;nodes.length=0;}
  const dirty=new Set();
  const setReady=(n,ready)=>{
    n.ready=ready;
    for(const p of n.parts){if(!p.fade)continue;p.m.setMatrixAt(p.i,ready?p.mat:ZERO);dirty.add(p.m);}
  };
  // The Foraging group is hidden when the old town is retired, so the fishing effects live in their own group.
  const fxRoot=new T.Group();fxRoot.name='Fishing effects';group.add(fxRoot);
  // ---- fishing bobber, line, fish shadow, splashes and the caught fish ----
  const bob=new T.Group();bob.visible=false;fxRoot.add(bob);
  const bobBall=new T.Mesh(new T.SphereGeometry(.09,10,8,0,Math.PI*2,0,Math.PI/2),new T.MeshStandardMaterial({color:hex('#ff5a6e'),roughness:.5}));bob.add(bobBall);
  const bobBot=new T.Mesh(new T.SphereGeometry(.09,10,8,0,Math.PI*2,Math.PI/2,Math.PI/2),new T.MeshStandardMaterial({color:hex('#ffffff'),roughness:.5}));bob.add(bobBot);
  const ripple=new T.Mesh(new T.RingGeometry(.16,.2,24),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6,side:T.DoubleSide}));ripple.rotation.x=-Math.PI/2;ripple.position.y=.01;bob.add(ripple);
  const LN=18,linePts=Array.from({length:LN},()=>new T.Vector3());
  const line=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:0xfff8ee}));line.frustumCulled=false;line.visible=false;fxRoot.add(line);
  let wy=waterY;   // the surface of the water she is fishing in (rivers, ponds and the sea sit at different heights)
  const bobber={on:false,x:0,z:0,fromX:0,fromZ:0,bite:false,bang:false,mode:'hidden',t:0,dur:.5,nibT:-1,dive:0,reel:0,lat:0,onLand:null,tipFn:null,last:0,ringT:0};
  const startV=new T.Vector3(),endV=new T.Vector3(),tipV=new T.Vector3(),tmpV=new T.Vector3(),bobV=new T.Vector3();
  // soft splash rings and a few droplets, pooled
  const RINGS=Array.from({length:5},()=>{const m=new T.Mesh(new T.RingGeometry(.1,.14,24),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.visible=false;m.renderOrder=6;fxRoot.add(m);return {m,t:9,dur:.9,max:1.4};});
  const DROPS=Array.from({length:14},()=>{const m=new T.Mesh(new T.SphereGeometry(.028,6,5),new T.MeshBasicMaterial({color:0xeaf8ff,transparent:true,opacity:.9}));m.visible=false;m.renderOrder=6;fxRoot.add(m);return {m,t:9,vx:0,vy:0,vz:0};});
  let ringI=0,dropI=0;
  function ring(x,z,max=1.4,dur=.9){const r=RINGS[ringI++%RINGS.length];r.t=0;r.max=max;r.dur=dur;r.m.position.set(x,wy+.02,z);r.m.visible=true;}
  function splash(x,z,power=1){
    ring(x,z,1.2*power+.3,.9);if(power>.6)ring(x,z,.8*power+.2,.7);
    const n=Math.round(5+power*5);
    for(let i=0;i<n;i++){const d=DROPS[dropI++%DROPS.length],a=Math.random()*Math.PI*2,v=.5+Math.random()*.9*power;d.t=0;d.vx=Math.cos(a)*v*.6;d.vz=Math.sin(a)*v*.6;d.vy=1.6+Math.random()*1.6*power;d.m.position.set(x,wy+.05,z);d.m.visible=true;}
  }
  // the fish shadow under the water
  const shadow=new T.Group();shadow.visible=false;fxRoot.add(shadow);
  const shadowCache={};let shadowCur=null;
  function setShadowSpecies(id){
    id=id||'carp';if(shadowCur&&shadowCur.userData.species===id)return;
    if(shadowCur)shadowCur.visible=false;
    const sg=shadowCache[id]||(shadowCache[id]=makeShadow(id));sg.visible=true;sg.scale.setScalar((sg.userData.size||1)*.9);
    if(sg.parent!==shadow)shadow.add(sg);shadowCur=sg;
  }
  // her pack's shadow: an anonymous dark shape (its size hints at the catch), gliding, nibbling and biting
  const pack={shadow:null,loading:false,mixers:new Set()};
  function packShadow(){
    if(pack.shadow||pack.loading)return pack.shadow;
    pack.loading=true;
    loadReefModel(PACK+'fish_shadow.glb').then(g=>{
      const outer=new T.Group();outer.name='Fish shadow (pack)';outer.visible=false;outer.add(g.scene);shadow.add(outer);
      const mats=[];g.scene.traverse(o=>{if(o.isMesh){o.renderOrder=5;o.frustumCulled=false;const m=o.material;m.transparent=true;m.depthWrite=false;m.color.set('#5f8a96');m.userData.base=m.opacity;mats.push(m);/* tinted by the water above it */}});
      const mixer=new T.AnimationMixer(g.scene),clip=n=>{const a=mixer.clipAction(T.AnimationClip.findByName(g.animations,n));return a;};
      const glide=clip('Shadow_Glide');glide.play();
      const once=n=>{const a=clip(n);a.setLoop(T.LoopOnce,1);a.clampWhenFinished=false;a.reset().setEffectiveWeight(1).fadeIn(.06).play();glide.fadeOut(.06);
        const back=e=>{if(e.action!==a)return;mixer.removeEventListener('finished',back);glide.reset().fadeIn(.12).play();};mixer.addEventListener('finished',back);};
      pack.shadow={outer,mats,mixer,once};
    }).catch(()=>{});
    return null;
  }
  packMeta();
  // the caught fish that arcs out of the water and hangs from the rod tip
  const catchState={on:false,t:0,onArrive:null,arrived:false,start:new T.Vector3(),fish:null,size:.4};
  function makeFish(color){
    const g=new T.Group(),m=new T.MeshStandardMaterial({color:hex(color),roughness:.45});
    const body=new T.Mesh(new T.SphereGeometry(.5,14,10),m);body.scale.set(1,.5,.38);g.add(body);
    const belly=new T.Mesh(new T.SphereGeometry(.5,12,8),new T.MeshStandardMaterial({color:0xfff2e6,roughness:.5}));belly.scale.set(.92,.28,.3);belly.position.y=-.1;g.add(belly);
    const tail=new T.Mesh(new T.ConeGeometry(.22,.4,4),m);tail.rotation.z=Math.PI/2;tail.position.x=-.62;tail.scale.z=.5;g.add(tail);
    const fin=new T.Mesh(new T.ConeGeometry(.12,.26,4),m);fin.position.set(0,.3,0);fin.scale.z=.4;g.add(fin);
    for(const z of [-.17,.17]){const e=new T.Mesh(new T.SphereGeometry(.05,8,6),new T.MeshBasicMaterial({color:0x2a1a22}));e.position.set(.34,.08,z);g.add(e);}
    return g;
  }
  const sparkles=Array.from({length:10},()=>{const m=new T.Mesh(new T.SphereGeometry(.03,6,5),new T.MeshBasicMaterial({color:0xfff3a8,transparent:true,opacity:1}));m.visible=false;fxRoot.add(m);return {m,t:9,vx:0,vy:0,vz:0};});
  function sparkle(at){for(const sp of sparkles){const a=Math.random()*Math.PI*2;sp.t=0;sp.vx=Math.cos(a)*.7;sp.vz=Math.sin(a)*.7;sp.vy=.6+Math.random()*1.1;sp.m.position.copy(at);sp.m.visible=true;}}
  // the arrow in flight, and stuck in the ground afterwards
  const arrowFx=new T.Group();arrowFx.visible=false;fxRoot.add(arrowFx);
  {
    const shaft=new T.Mesh(new T.CylinderGeometry(.0065,.0065,.6,6),new T.MeshStandardMaterial({color:'#d9b98a',roughness:.6}));shaft.position.y=.3;arrowFx.add(shaft);
    const head=new T.Mesh(new T.ConeGeometry(.018,.07,6),new T.MeshStandardMaterial({color:'#cfd6dd',roughness:.4}));head.position.y=.635;arrowFx.add(head);
    for(let i=0;i<3;i++){const f=new T.Mesh(new T.BoxGeometry(.003,.09,.034),new T.MeshStandardMaterial({color:'#ff9db8',roughness:.7}));f.position.y=.06;f.rotation.y=i*Math.PI/3;arrowFx.add(f);}
  }
  const flight={on:false,t:0,dur:.5,a:new T.Vector3(),b:new T.Vector3(),hit:false,onLand:null,stick:0,pPrev:new T.Vector3()};
  function arrowStep(dt){
    if(flight.on){
      flight.t+=dt;const k=Math.min(1,flight.t/flight.dur);
      const p=tmpV.lerpVectors(flight.a,flight.b,k);p.y+=Math.sin(Math.PI*k)*.55;
      const dir=p.clone().sub(flight.pPrev);if(dir.lengthSq()>1e-8)arrowFx.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
      arrowFx.position.copy(p);flight.pPrev.copy(p);
      if(k>=1){
        flight.on=false;flight.stick=flight.hit?.25:1.4;
        if(flight.hit){sparkle(flight.b);}else{ring(flight.b.x,flight.b.z,.2,.4);}
        const f=flight.onLand;flight.onLand=null;f?.(flight.hit);
      }
    }else if(flight.stick>0){flight.stick-=dt;if(flight.stick<=0)arrowFx.visible=false;}
  }
  const bang=(()=>{const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.fillStyle='#ff6f9e';x.beginPath();x.arc(48,48,40,0,Math.PI*2);x.fill();x.strokeStyle='#fff';x.lineWidth=5;x.stroke();x.fillStyle='#fff';x.font='bold 64px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('!',48,52);
    const sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false,transparent:true,toneMapped:false}));sp.scale.setScalar(.5);sp.visible=false;sp.renderOrder=20;fxRoot.add(sp);return sp;})();
  function tipLocal(out){
    if(bobber.tipFn&&bobber.tipFn(tmpV)){fxRoot.worldToLocal(out.copy(tmpV));return true;}
    out.set(bobber.fromX,groundHeight(bobber.fromX,bobber.fromZ)+1.0,bobber.fromZ);return false;
  }
  // per frame: bobber flight, dip, line sag, rings, drops, shadow, caught fish
  function fxUpdate(time){
    const dt=Math.min(.1,Math.max(0,time-bobber.last));bobber.last=time;
    arrowStep(dt);
    for(const r of RINGS){if(r.t>=r.dur){r.m.visible=false;continue;}r.t+=dt;const k=Math.min(1,r.t/r.dur);r.m.scale.setScalar(.4+k*r.max*3);r.m.material.opacity=.55*(1-k);}
    for(const d of DROPS){if(d.t>=2){d.m.visible=false;continue;}d.t+=dt;d.vy-=9*dt;d.m.position.x+=d.vx*dt;d.m.position.y+=d.vy*dt;d.m.position.z+=d.vz*dt;if(d.m.position.y<wy){d.t=9;d.m.visible=false;}}
    bang.visible=bobber.on&&bobber.bang&&bobber.mode==='sit';if(bang.visible){bang.position.set(bob.position.x,bob.position.y+.8+Math.sin(time*14)*.04,bob.position.z);bang.scale.setScalar(.5+Math.sin(time*14)*.04);}
    for(const sp of sparkles){if(sp.t>=1){sp.m.visible=false;continue;}sp.t+=dt;sp.vy-=2*dt;sp.m.position.x+=sp.vx*dt;sp.m.position.y+=sp.vy*dt;sp.m.position.z+=sp.vz*dt;sp.m.material.opacity=1-sp.t;}
    if(shadow.visible&&pack.shadow?.outer.visible){pack.shadow.mixer.update(dt);const o=Math.min(1,(shadow.userData.alpha??.42)*2);for(const m of pack.shadow.mats)m.opacity=(m.userData.base??1)*o;}
    else if(shadow.visible&&shadowCur){const o=(shadow.userData.alpha??.42)*1.15;for(const m of shadowCur.userData.mats)m.opacity=o;animateSpecies(shadowCur,time,.4);}
    if(catchState.mixer)catchState.mixer.update(dt);
    if(bobber.on&&bobber.mode!=='hidden'){
      const hasTip=tipLocal(tipV);
      if(bobber.mode==='flight'){
        bobber.t+=dt;const k=Math.min(1,bobber.t/bobber.dur);
        bobV.lerpVectors(startV,endV,k);bobV.y+=Math.sin(Math.PI*k)*1.1;bob.position.copy(bobV);
        if(k>=1){bobber.mode='sit';splash(bobber.x,bobber.z,.8);const f=bobber.onLand;bobber.onLand=null;f?.();}
      }else{
        // sit on the water: idle bob, soft nibbles dip it a little, a bite pulls it under
        let dip=Math.sin(time*2.2)*.02;
        if(bobber.nibT>=0){bobber.nibT+=dt;const k=bobber.nibT/.38;if(k>=1)bobber.nibT=-1;else dip=-.065*Math.sin(Math.PI*k);}
        const diveGoal=bobber.bite?-.11:0;bobber.dive+=(diveGoal-bobber.dive)*Math.min(1,dt*14);
        dip+=bobber.dive+(bobber.bite?Math.sin(time*30)*.015:0);
        let x=bobber.x,z=bobber.z;
        if(bobber.reel>0||bobber.lat){
          const dx=bobber.fromX-bobber.x,dz=bobber.fromZ-bobber.z,len=Math.hypot(dx,dz)||1;
          x+=dx*bobber.reel*.5+(-dz/len)*bobber.lat*.7;z+=dz*bobber.reel*.5+(dx/len)*bobber.lat*.7;
        }
        bob.position.set(x,wy+.02+dip,z);
        if(bobber.bite){bobber.ringT-=dt;if(bobber.ringT<=0){bobber.ringT=.5;ring(x,z,.7,.6);}}
        const s=1+((time*.8)%1)*1.6;ripple.scale.setScalar(s);ripple.material.opacity=.5*(1-((time*.8)%1));
      }
      // the line: tip to bobber with a little sag; pulled tight while a fish is on
      {
        const end=catchState.on?catchState.fish.position:bob.position;
        const dist=tipV.distanceTo(end),sag=(bobber.bite||bobber.reel>0||catchState.on)?.03:.12+.03*dist;
        for(let i=0;i<LN;i++){const k=i/(LN-1),p=linePts[i];p.lerpVectors(tipV,end,k);p.y-=sag*4*k*(1-k);}
        line.geometry.dispose();line.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(linePts.map(p=>p.clone())),14,.0075,4,false);
        line.visible=hasTip||bobber.mode==='sit';
      }
    }
    if(catchState.on&&catchState.pack){
      // her pack fish: the mouth rides the line, the body hangs head up below it. Shown only once all of it is above the water.
      catchState.t+=dt;const f=catchState.fish,L=catchState.len;
      tipLocal(tipV);
      const hang=tmpV.copy(tipV);hang.y-=.12;
      if(catchState.t<.7){
        const k=catchState.t/.7;f.position.lerpVectors(catchState.start,hang,k);f.position.y+=Math.sin(Math.PI*k)*1.1;
        if(!catchState.shown&&f.position.y-L>wy+.05){catchState.shown=true;catchState.model.visible=true;splash(catchState.start.x,catchState.start.z,1.2);catchState.wriggle();}
      }else{
        if(!catchState.shown){catchState.shown=true;catchState.model.visible=true;catchState.wriggle();}
        if(!catchState.arrived){catchState.arrived=true;catchState.onArrive?.();}
        f.position.copy(hang);f.position.x+=Math.sin(time*2.4)*.02;
      }
      f.rotation.y=Math.atan2(bobber.fromX-f.position.x,bobber.fromZ-f.position.z)+Math.sin(time*1.7)*.25;
    }else if(catchState.on){
      catchState.t+=dt;const f=catchState.fish;
      tipLocal(tipV);
      const hang=tmpV.copy(tipV);hang.y-=.5;
      if(catchState.t<.65){
        const k=catchState.t/.65;f.position.lerpVectors(catchState.start,hang,k);f.position.y+=Math.sin(Math.PI*k)*1.0;f.rotation.z=(1-k)*-.6+.8*k;f.rotation.y+=dt*8;
      }else{
        if(!catchState.arrived){catchState.arrived=true;splash(catchState.start.x,catchState.start.z,1.1);catchState.onArrive?.();}
        animateSpecies(f,time*1.6,.8);f.position.copy(hang);f.position.x+=Math.sin(time*3)*.04;f.rotation.z=.8+Math.sin(time*5)*.12;f.rotation.y=Math.sin(time*2)*.5;
      }
    }
  }
  zone={
    nodes,
    nearest(lx,lz,range=1.9){let best=null,bd=range;for(const n of nodes){if(!n.ready)continue;const d=Math.hypot(n.x-lx,n.z-lz);if(d<bd){bd=d;best=n;}}return best;},
    harvest(n){
      n.readyAt=performance.now()/1000+FORAGE[n.type].respawn*(.8+Math.random()*.5);setReady(n,false);
      const [lo,hi]=FORAGE[n.type].yield;let count=lo+Math.floor(Math.random()*(hi-lo+1))+forageExtra();
      return {id:n.variant.id,count};
    },
    // immediate bobber (no cast animation): kept for callers without a rod
    showBobber(x,z,fromX,fromZ){bobber.on=true;bobber.x=x;bobber.z=z;bobber.fromX=fromX;bobber.fromZ=fromZ;bobber.mode='sit';bobber.dive=0;bobber.reel=0;bobber.lat=0;bob.position.set(x,wy,z);bob.visible=true;line.visible=true;},
    // choose where the line will land, but keep everything hidden until the cast is released
    prepare(x,z,fromX,fromZ,y){wy=y??waterY;bobber.on=true;bobber.x=x;bobber.z=z;bobber.fromX=fromX;bobber.fromZ=fromZ;bobber.mode='hidden';bobber.bite=false;bobber.dive=0;bobber.reel=0;bobber.lat=0;bobber.nibT=-1;bob.visible=false;line.visible=false;},
    setTip(fn){bobber.tipFn=fn;},
    cast(onLand){
      if(!bobber.on)return;
      if(!tipLocal(startV)){bobber.mode='sit';bob.position.set(bobber.x,wy,bobber.z);bob.visible=true;line.visible=true;onLand?.();return;}
      endV.set(bobber.x,wy,bobber.z);bobber.t=0;bobber.dur=.55;bobber.mode='flight';bobber.onLand=onLand;bob.position.copy(startV);bob.visible=true;line.visible=true;
    },
    // an arrow from her bow to the animal: start/dir are world space, tx/tz are the animal in plan space
    arrowFly(start,dir,tx,tz,hit,onLand){
      fxRoot.worldToLocal(flight.a.copy(start));
      const gy=groundHeight(tx,tz);
      if(hit)flight.b.set(tx,gy+.3,tz);
      else{const a=Math.random()*Math.PI*2,r=1.1+Math.random()*.7;flight.b.set(tx+Math.cos(a)*r,groundHeight(tx+Math.cos(a)*r,tz+Math.sin(a)*r)+.04,tz+Math.sin(a)*r);}
      flight.t=0;flight.dur=Math.max(.3,Math.min(.8,flight.a.distanceTo(flight.b)*.09));flight.on=true;flight.hit=hit;flight.onLand=onLand;flight.pPrev.copy(flight.a);
      arrowFx.position.copy(flight.a);arrowFx.visible=true;
    },
    hideBobber(){bobber.on=false;bobber.mode='hidden';bob.visible=false;line.visible=false;shadow.visible=false;if(catchState.fish){catchState.fish.removeFromParent();catchState.fish=null;}catchState.on=false;catchState.pack=false;catchState.mixer=null;},
    setBite(on){if(on&&!bobber.bite){splash(bobber.x,bobber.z,.9);bobber.ringT=.5;if(shadow.visible)pack.shadow?.once('Shadow_Bite');}bobber.bite=on;bobber.bang=on;},
    bang(on){bobber.bang=on;},
    nibble(){bobber.nibT=0;ring(bobber.x,bobber.z,.45,.55);if(shadow.visible)pack.shadow?.once('Shadow_Nibble');},
    reel(prog,lat){bobber.reel=prog;bobber.lat=lat;},
    splash(x,z,p){splash(x,z,p);},
    bobPos(){return {x:bobber.x,z:bobber.z};},
    debug(){const w=new T.Vector3();bob.getWorldPosition(w);return {catchOn:catchState.on,catchPack:catchState.pack,catchT:catchState.t,shown:catchState.shown,arrived:catchState.arrived,wy,packShadow:Boolean(pack.shadow),packFish:Object.keys(packModels).map(k=>k+':'+packModels[k].ready),on:bobber.on,mode:bobber.mode,x:bobber.x,z:bobber.z,vis:bob.visible,local:bob.position.toArray(),world:w.toArray(),line:line.visible,rootVis:fxRoot.visible,par:root.parent?.name||root.parent?.type,shadow:shadow.visible};},
    shadow(x,z,yaw,size,alpha,id){
      const ps=packShadow(),entry=packFish(id);   // start loading the fish now so it is ready for the reveal
      shadow.visible=true;shadow.position.set(x,wy-.09,z);/* just under the surface, drawn after the water so it stays visible through it */shadow.rotation.y=yaw;shadow.userData.alpha=alpha;
      if(ps){
        if(shadowCur)shadowCur.visible=false;
        // the pack shadow's head is +X here (it noses the bobber, checked in game); its length comes from her manifest (a hint at the size, never the species)
        const len=entry?.meta?.shadow_length_m||(.25+size*.35);ps.outer.visible=true;ps.outer.rotation.y=0;shadow.scale.setScalar(1);ps.outer.scale.setScalar(len*1.6);
      }else{setShadowSpecies(id);if(shadowCur)shadowCur.visible=true;shadow.scale.setScalar(size);}
    },
    hideShadow(){shadow.visible=false;},
    catchFish(color,size,onArrive,id){
      if(catchState.fish){catchState.fish.removeFromParent();}
      catchState.mixer=null;catchState.pack=false;
      const e=packFish(id);
      if(e&&e.ready){
        // outer: the mouth, where the line ends. inner turns the fish head up (it faces -X) and hangs it below the mouth.
        const g=e.gltf,model=g.scene,meta=e.meta||{size_m:[.4,.2,.1]},sc=.85+Math.max(0,size-.3)*.6,L=meta.size_m[0]*sc;   // her pack's own sizes, a little bigger for a heavier fish
        const outer=new T.Group(),inner=new T.Group();inner.rotation.z=-Math.PI/2;inner.scale.setScalar(sc);inner.position.y=-L/2;
        model.position.set(0,0,0);model.rotation.set(0,0,0);model.scale.setScalar(1);model.visible=false;
        model.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=true;}});
        inner.add(model);outer.add(inner);outer.position.set(bobber.x,wy,bobber.z);fxRoot.add(outer);
        const mixer=new T.AnimationMixer(model);mixer.stopAllAction();
        const wr=mixer.clipAction(T.AnimationClip.findByName(g.animations,'Catch_Wriggle')),idle=mixer.clipAction(T.AnimationClip.findByName(g.animations,'Catch_Display_Idle'));
        wr.setLoop(T.LoopOnce,1);wr.clampWhenFinished=true;
        mixer.addEventListener('finished',ev=>{if(ev.action===wr){idle.reset().play();wr.crossFadeTo(idle,.2,false);}});
        Object.assign(catchState,{fish:outer,model,len:L,pack:true,shown:false,mixer,wriggle:()=>{wr.reset().play();}});
        catchState.on=true;catchState.t=0;catchState.arrived=false;catchState.onArrive=onArrive;catchState.start.set(bobber.x,wy,bobber.z);
        bob.visible=false;shadow.visible=false;return;
      }
      const f=id?makeCatch(id):makeFish(color);f.scale.setScalar(size*(f.userData.size||1)*1.25);f.position.set(bobber.x,wy,bobber.z);fxRoot.add(f);
      catchState.fish=f;catchState.on=true;catchState.t=0;catchState.arrived=false;catchState.onArrive=onArrive;catchState.start.set(bobber.x,wy,bobber.z);
      bob.visible=false;
    },
    releaseCatch(){
      if(!catchState.fish)return;sparkle(catchState.fish.position);catchState.fish.removeFromParent();catchState.fish=null;catchState.on=false;catchState.pack=false;catchState.mixer=null;
    },
    update(time,lx,lz){
      const now=performance.now()/1000;
      // regrow
      for(const n of nodes)if(!n.ready&&now>=n.readyAt)setReady(n,true);
      for(const m of dirty){m.instanceMatrix.needsUpdate=true;}dirty.clear();
      fxUpdate(time);
    }
  };
  return zone;
}
export const nearestForage=(lx,lz,range)=>zone?.nearest(lx,lz,range)||null;
export function harvestForage(n){return zone.harvest(n);}
export const forageLabel=n=>FORAGE[n.type].verb+' '+ING[n.variant.id].name.toLowerCase();
export const bobberApi={
  show:(...a)=>zone?.showBobber(...a),prepare:(...a)=>zone?.prepare(...a),setTip:fn=>zone?.setTip(fn),cast:f=>zone?.cast(f),
  arrowFly:(...a)=>zone?.arrowFly(...a),hide:()=>zone?.hideBobber(),bite:on=>zone?.setBite(on),bang:on=>zone?.bang(on),nibble:()=>zone?.nibble(),reel:(p,l)=>zone?.reel(p,l),splash:(...a)=>zone?.splash(...a),
  pos:()=>zone?.bobPos()||{x:0,z:0},debug:()=>zone?.debug(),shadow:(...a)=>zone?.shadow(...a),hideShadow:()=>zone?.hideShadow(),
  catchFish:(...a)=>zone?.catchFish(...a),releaseCatch:()=>zone?.releaseCatch(),water:(x,z)=>OLD_LAYOUT?realWater(x,z):Boolean(fishWaterAt(x,z))
};
// Find water in front of a bank walker: returns {x,z,kind} or null. Works from bridges too (looks sideways).
// The sea bed slopes up to the beach, so the first metres south of the sand line are still dry ground. Only count it as water where it is deep.
const realWater=(x,z)=>blockedByWater(x,z)&&(z<=seaStart||z>=seaStart+7);
export function fishingTarget(px,pz,heading){
  if(!OLD_LAYOUT)return biomeFishingTarget(px,pz,heading);
  if(realWater(px,pz))return null;
  for(const da of [0,.6,-.6,1.2,-1.2,1.75,-1.75]){
    const a=heading+da;
    for(let d=1.6;d<=5.6;d+=.5){
      const x=px+Math.sin(a)*d,z=pz+Math.cos(a)*d;
      if(realWater(x,z)){
        // land the bobber a little way out in open water, not right at the edge where a pier or the bank would hide it
        let ex=x,ez=z;
        for(const extra of [1.8,1.4,1,.6]){const xx=px+Math.sin(a)*(d+extra),zz=pz+Math.cos(a)*(d+extra);if(realWater(xx,zz)&&realWater(xx+.9,zz)&&realWater(xx-.9,zz)&&realWater(xx,zz+.9)&&realWater(xx,zz-.9)){ex=xx;ez=zz;break;}}
        return {x:ex,z:ez,kind:ez>seaStart?'sea':'fresh'};
      }
    }
  }
  return null;
}
