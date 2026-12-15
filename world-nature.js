// The wild valley on the biome map: Joyce's Woodcutting V2 trees (oak, birch, pine, willow), Wild Foraging V2 plants to pick,
// and Garden Insects V2 flying about. Cleared map only (the old island keeps its own nature).
//
// Trees and plants are drawn as a few InstancedMeshes that hold only what is near her: full trees within NEAR metres,
// the light far trees out to FAR, plants within PLANT_NEAR. The lists are rebuilt when she has moved a few metres,
// so the whole 800 m valley costs about a dozen draw calls.
import * as T from './vendor/three.module.min.js';
import { loadReefModel } from './reef-model-loader.js';
import { biomeAt, growsHere, worldGround, riverAt, PONDS, PATHS } from './world-terrain.js';

const rngFrom=seed=>{let s=seed>>>0;return()=>((s=(1664525*s+1013904223)>>>0)/4294967296);};
// full trees only close by; everything further is the 420-triangle far tree (built from the same model)
const NEAR=32,FAR=330,PLANT_NEAR=34;

// ---- trees ----
// Sizes are the models' own (oak 4.5 m, birch 5.1, pine 5.2, willow 4.4), about three times her 1.6 m, like a cozy game.
const TREES={
  oak:{file:'Oak_Tree',trunk:.42},
  birch:{file:'Birch_Tree',trunk:.25},
  pine:{file:'Pine_Tree',trunk:.32},
  willow:{file:'Willow_Tree',trunk:.45}
};
// What grows where: grid spacing (m), chance a grid point gets a tree, and the species mix.
const WOODS={
  forest:{grid:7,chance:.8,mix:{oak:.45,birch:.33,pine:.22}},
  meadow:{grid:19,chance:.28,mix:{oak:.6,birch:.4}},
  hills:{grid:16,chance:.32,mix:{oak:.55,birch:.3,pine:.15}},
  snow:{grid:10,chance:.5,mix:{pine:1}},
  marsh:{grid:15,chance:.3,mix:{willow:.7,birch:.3}}
};
const pick=(mix,r)=>{let a=0;for(const [k,w] of Object.entries(mix)){a+=w;if(r<=a)return k;}return Object.keys(mix)[0];};

// ---- wild plants ----
// kind decides how it is picked: bush/herb keep their base and lose the harvest group; patch and pickup vanish until they regrow.
// ing is the ingredient she gets (reef-cook-data.js). respawn in seconds, like the old foraging.
export const WILD={
  strawberry:{kind:'bush',ripe:'Strawberry_Ripe',bare:'Strawberry_Harvested',ing:'strawberry',verb:'Pick',yield:[2,4],respawn:90,where:{meadow:7,hills:5}},
  blueberry:{kind:'bush',ripe:'Blueberry_Ripe',bare:'Blueberry_Harvested',ing:'blueberry',verb:'Pick',yield:[2,4],respawn:90,where:{forest:8,marsh:5}},
  blackberry:{kind:'bush',ripe:'Blackberry_Ripe',bare:'Blackberry_Harvested',ing:'blackberry',verb:'Pick',yield:[2,4],respawn:90,where:{forest:6,hills:2}},
  raspberry:{kind:'bush',ripe:'Raspberry_Ripe',bare:'Raspberry_Harvested',ing:'raspberry',verb:'Pick',yield:[2,4],respawn:90,where:{forest:3,hills:4,meadow:2}},
  mint:{kind:'herb',ripe:'Mint_Ready',bare:'Mint_Harvested',ing:'mint',verb:'Pick',yield:[1,3],respawn:70,where:{marsh:8,meadow:2},wet:true},
  lavender:{kind:'herb',ripe:'Lavender_Ready',bare:'Lavender_Harvested',ing:'lavender',verb:'Pick',yield:[1,3],respawn:70,where:{meadow:7,hills:6}},
  rosemary:{kind:'herb',ripe:'Rosemary_Ready',bare:'Rosemary_Harvested',ing:'rosemary',verb:'Pick',yield:[1,3],respawn:70,where:{hills:6,meadow:3}},
  chamomile:{kind:'herb',ripe:'Chamomile_Ready',bare:'Chamomile_Harvested',ing:'chamomile',verb:'Pick',yield:[1,3],respawn:70,where:{meadow:8,hills:3}},
  chanterelle:{kind:'patch',ripe:'Chanterelle_Patch',ing:'chanterelle',verb:'Gather',yield:[1,3],respawn:110,where:{forest:8}},
  oyster:{kind:'patch',ripe:'Oyster_Patch',ing:'oyster',verb:'Gather',yield:[1,3],respawn:110,where:{forest:5,marsh:2}},
  redcap:{kind:'patch',ripe:'Redcap_Patch',ing:'redcap',verb:'Gather',yield:[1,2],respawn:140,where:{forest:3}},
  mooncap:{kind:'patch',ripe:'Mooncap_Patch',ing:'mooncap',verb:'Gather',yield:[1,1],respawn:240,where:{forest:1,marsh:1},glow:true},
  acorn:{kind:'pickup',ripe:'Acorn_Pickup',ing:'acorn',verb:'Pick up',yield:[1,3],respawn:120,under:'oak'},
  pinecone:{kind:'pickup',ripe:'Pinecone_Pickup',ing:'pinecone',verb:'Pick up',yield:[1,2],respawn:120,under:'pine'},
  chestnut:{kind:'pickup',ripe:'Chestnut_Pickup',ing:'chestnut',verb:'Pick up',yield:[2,4],respawn:120,where:{forest:3}},
  clover:{kind:'pickup',ripe:'Four_Leaf_Clover_Pickup',ing:'clover',verb:'Pick up',yield:[1,1],respawn:600,where:{meadow:1}},
  leaf:{kind:'pickup',ripe:'Autumn_Leaf_Pickup',ing:'autumnleaf',verb:'Pick up',yield:[1,2],respawn:150,where:{forest:3}}
};
// how many of each per biome weight point
const PLANTS_PER_WEIGHT=6;

let nature=null;

// Trunks block her like any solid: a grid of circles, looked up around her position.
export function natureBlock(x,z,r=.28){
  if(!nature)return null;
  const gx=Math.floor(x/8),gz=Math.floor(z/8);let out=null;
  for(let i=gx-1;i<=gx+1;i++)for(let j=gz-1;j<=gz+1;j++){
    const cell=nature.grid.get(i*4096+j);if(!cell)continue;
    for(const t of cell){const dx=x-t.x,dz=z-t.z,d=Math.hypot(dx,dz),m=t.trunk+r;if(d<m){const k=m/(d||.001);x=t.x+dx*k;z=t.z+dz*k;out={x,z};}}
  }
  return out;
}
export const nearestWild=(x,z,range=1.9)=>nature?.nearestWild(x,z,range)||null;
export const harvestWild=n=>nature.harvest(n);
export const wildLabel=n=>{const s=WILD[n.type];return s.verb+' '+n.label;};
export const wildTrees=()=>nature?.trees||[];
// the old foraging kinds, for quests that count berries, herbs, mushrooms and nuts
export const wildKind=n=>({bush:'berry',herb:'herb',patch:'mushroom',pickup:'nut'})[WILD[n.type].kind];

function meshesOf(scene){
  // every mesh in the file with its own transform baked in, so instancing can use one matrix per plant
  scene.updateMatrixWorld(true);
  const out=[];
  scene.traverse(o=>{
    if(!o.isMesh)return;
    // meshopt files store positions as small integers with the real size in the node's scale: unpack to floats first,
    // or baking the transform in would clamp every tree to a 2 m box
    const g=o.geometry.clone();g.morphAttributes={};
    for(const key of ['position','normal']){const at=g.attributes[key];if(!at)continue;
      if(at.normalized||!(at.array instanceof Float32Array)||at.isInterleavedBufferAttribute){const f=new Float32Array(at.count*3);for(let i=0;i<at.count;i++){f[i*3]=at.getX(i);f[i*3+1]=at.getY(i);f[i*3+2]=at.getZ(i);}g.setAttribute(key,new T.BufferAttribute(f,3));}}
    g.applyMatrix4(o.matrixWorld);g.computeBoundingSphere();
    out.push({name:o.name,geometry:g,material:o.material});
  });
  return out;
}

export function buildWorldNature(group,frame,labelOf,avoid=()=>false){
  const rand=rngFrom(20261215);
  const root=new T.Group();root.name='Wild valley';group.add(root);

  // ---- choose where every tree stands ----
  const trees=[];
  const fromPaths=[];
  for(const p of PATHS)for(const q of p.pts)fromPaths.push(q);
  for(const [biome,w] of Object.entries(WOODS)){
    for(let gx=-400;gx<400;gx+=w.grid)for(let gz=-400;gz<400;gz+=w.grid){
      const x=gx+(rand()-.5)*w.grid*.9,z=gz+(rand()-.5)*w.grid*.9,r1=rand(),r2=rand(),r3=rand(),r4=rand();
      if(r1>w.chance)continue;
      if(biomeAt(x,z)!==biome)continue;
      if(biome==='snow'&&worldGround(x,z)>30)continue;          // only the lower slopes carry pines
      if(!growsHere(x,z,1.6)||avoid(x,z,4))continue;
      const species=pick(w.mix,r2);
      trees.push({x,z,y:worldGround(x,z),species,s:.85+r3*.3,rot:r4*Math.PI*2,trunk:0});
    }
  }
  // willows like the water: a ring of them round the marsh ponds
  for(const [px,pz,rx,rz] of PONDS)for(let a=0;a<6.28;a+=.9+rand()*.6){
    const x=px+Math.cos(a)*(rx+4.5+rand()*2),z=pz+Math.sin(a)*(rz+4.5+rand()*2);
    if(growsHere(x,z,1.2)&&!avoid(x,z,4))trees.push({x,z,y:worldGround(x,z),species:'willow',s:.85+rand()*.3,rot:rand()*6.28,trunk:0});
  }
  for(const t of trees)t.trunk=TREES[t.species].trunk*t.s;
  const grid=new Map();
  for(const t of trees){const k=Math.floor(t.x/8)*4096+Math.floor(t.z/8);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(t);}
  const tooClose=(x,z,r)=>{const gx=Math.floor(x/8),gz=Math.floor(z/8);for(let i=gx-1;i<=gx+1;i++)for(let j=gz-1;j<=gz+1;j++){const c=grid.get(i*4096+j);if(c)for(const t of c)if(Math.hypot(t.x-x,t.z-z)<t.trunk+r)return true;}return false;};

  // ---- choose where every wild plant grows ----
  const plants=[];
  const plantFree=(x,z)=>{if(avoid(x,z,2))return false;for(const p of plants)if(Math.abs(p.x-x)<1.6&&Math.abs(p.z-z)<1.6&&Math.hypot(p.x-x,p.z-z)<1.6)return false;return !tooClose(x,z,.9);};
  for(const [type,spec] of Object.entries(WILD)){
    if(spec.under){
      // acorns under oaks, pinecones under pines
      const hosts=trees.filter(t=>t.species===spec.under);
      for(let k=0,n=Math.min(40,Math.round(hosts.length*.12));k<n;k++){
        const t=hosts[Math.floor(rand()*hosts.length)],a=rand()*6.28,d=t.trunk+.8+rand()*1.4,x=t.x+Math.cos(a)*d,z=t.z+Math.sin(a)*d;
        if(growsHere(x,z,.3)&&plantFree(x,z))plants.push({type,x,z,rot:rand()*6.28,s:1});
      }
      continue;
    }
    for(const [biome,weight] of Object.entries(spec.where)){
      const want=weight*PLANTS_PER_WEIGHT;
      for(let made=0,tries=0;made<want&&tries<want*120;tries++){
        const x=(rand()-.5)*780,z=(rand()-.5)*780;
        if(biomeAt(x,z)!==biome||!growsHere(x,z,.5))continue;
        if(spec.wet){const rv=riverAt(x,z);let wet=rv&&rv.d<rv.r.hw+9;for(const [px,pz,rx,rz] of PONDS)if(Math.hypot((x-px)/(rx+10),(z-pz)/(rz+10))<1)wet=true;if(!wet&&rand()<.7)continue;}
        if(!plantFree(x,z))continue;
        plants.push({type,x,z,rot:rand()*6.28,s:.9+rand()*.2});made++;
      }
    }
  }
  for(const p of plants){p.y=worldGround(p.x,p.z);p.ready=true;p.readyAt=0;p.label=labelOf(WILD[p.type].ing);}

  // ---- the drawing ----
  const species=Object.keys(TREES);
  const treeMeshes={};      // species -> {near:[InstancedMesh], far:[InstancedMesh]}
  const plantMeshes={};     // type -> {ripe:[InstancedMesh], bare:[InstancedMesh]}
  const MAX_NEAR=260,MAX_FAR=1400,MAX_PLANT=90;
  const instanced=(parts,count,shadow)=>parts.map(({geometry,material,name})=>{
    const m=new T.InstancedMesh(geometry,material,count);m.count=0;m.frustumCulled=false;m.castShadow=shadow;m.receiveShadow=true;m.name=name;root.add(m);return m;});
  const ready=Promise.all([
    ...species.map(async id=>{
      const [near,far]=await Promise.all([loadReefModel('./environment/nature-v2/trees/'+TREES[id].file+'.glb'),loadReefModel('./environment/nature-v2/trees/far/'+TREES[id].file.replace('_Tree','_Far')+'.glb')]);
      treeMeshes[id]={near:instanced(meshesOf(near.scene),MAX_NEAR,true),far:instanced(meshesOf(far.scene),MAX_FAR,false)};
    }),
    ...Object.entries(WILD).map(async ([type,spec])=>{
      const files=[spec.ripe,spec.bare].filter(Boolean).map(f=>loadReefModel('./environment/nature-v2/forage/'+f+'.glb'));
      const [ripe,bare]=await Promise.all(files);
      let rp=meshesOf(ripe.scene);
      // a bush or herb keeps its base when picked: the base is drawn from the bare file for every plant, the fruit only on ripe ones
      if(bare)rp=rp.filter(p=>!/PLANT_BODY/.test(p.name));
      if(spec.glow)for(const p of rp){p.material=p.material.clone();p.material.emissive=new T.Color('#7a6cff');p.material.emissiveIntensity=.35;}
      plantMeshes[type]={ripe:instanced(rp,MAX_PLANT,false),bare:bare?instanced(meshesOf(bare.scene),MAX_PLANT,false):[]};
    })
  ]).catch(e=>console.error('wild valley',e));

  const m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),sc=new T.Vector3();
  const matrixOf=(o,lift=0)=>{e.set(0,o.rot,0);q.setFromEuler(e);v.set(o.x,o.y+lift,o.z);sc.setScalar(o.s);return m4.compose(v,q,sc);};
  let lastX=1e9,lastZ=1e9,dirty=true;
  function rebuild(px,pz){
    const counts={};
    for(const id of species){
      const tm=treeMeshes[id];if(!tm)continue;let n=0,f=0;
      for(const t of trees){
        if(t.species!==id)continue;
        const d=Math.hypot(t.x-px,t.z-pz);if(d>FAR)continue;
        // the full model sinks 0.04 m so its roots meet the ground
        if(d<NEAR&&n<MAX_NEAR){matrixOf(t,-.04);for(const m of tm.near)m.setMatrixAt(n,m4);n++;}
        else if(f<MAX_FAR){matrixOf(t,-.04);for(const m of tm.far)m.setMatrixAt(f,m4);f++;}
      }
      for(const m of tm.near){m.count=n;m.instanceMatrix.needsUpdate=true;}
      for(const m of tm.far){m.count=f;m.instanceMatrix.needsUpdate=true;}
      counts[id]=[n,f];
    }
    for(const [type,pm] of Object.entries(plantMeshes)){
      let r=0,b=0;
      for(const p of plants){
        if(p.type!==type||Math.abs(p.x-px)>PLANT_NEAR||Math.abs(p.z-pz)>PLANT_NEAR)continue;
        matrixOf(p);
        if(p.ready&&r<MAX_PLANT){for(const m of pm.ripe)m.setMatrixAt(r,m4);r++;}
        if(pm.bare.length&&b<MAX_PLANT){for(const m of pm.bare)m.setMatrixAt(b,m4);b++;}
      }
      for(const m of pm.ripe){m.count=r;m.instanceMatrix.needsUpdate=true;}
      for(const m of pm.bare){m.count=b;m.instanceMatrix.needsUpdate=true;}
    }
    return counts;
  }

  // ---- insects ----
  const insects=buildInsects(root,plants,trees);

  nature={
    root,trees,plants,grid,ready,
    nearestWild(x,z,range){let best=null,bd=range;for(const p of plants){if(!p.ready||Math.abs(p.x-x)>range||Math.abs(p.z-z)>range)continue;const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;best=p;}}return best;},
    harvest(p){
      const s=WILD[p.type];p.ready=false;p.readyAt=performance.now()/1000+s.respawn*(.8+Math.random()*.5);dirty=true;
      const [lo,hi]=s.yield;return {id:s.ing,count:lo+Math.floor(Math.random()*(hi-lo+1))};
    },
    update(time,px,pz,night){
      // regrow
      const now=performance.now()/1000;
      for(const p of plants)if(!p.ready&&now>p.readyAt){p.ready=true;dirty=true;}
      if(dirty||Math.hypot(px-lastX,pz-lastZ)>4){dirty=false;lastX=px;lastZ=pz;rebuild(px,pz);}
      insects.update(time,px,pz,night);
    },
    debug:()=>({trees:trees.length,plants:plants.length,bySpecies:Object.fromEntries(species.map(s=>[s,trees.filter(t=>t.species===s).length])),byPlant:Object.fromEntries(Object.keys(WILD).map(k=>[k,plants.filter(p=>p.type===k).length])),near:rebuild(lastX,lastZ),insects:insects.debug()})
  };
  return nature;
}

// ---- insects: a small pool that lives around her ----
// By day bees and bumblebees visit the flowers and herbs, ladybugs walk on the berry bushes, dragonflies skim the rivers and ponds.
// At night fireflies drift over the meadow and marsh, and luna moths flutter in the woods.
const BUGS={
  honeybee:{file:'Honeybee',fly:'Flight_Loop',rest:'Pollinate_Loop',day:true,near:'flower',alt:[.5,1.4],speed:1.6,scale:1.8},
  bumblebee:{file:'Bumblebee',fly:'Flight_Loop',rest:'Hover_Loop',day:true,near:'flower',alt:[.5,1.6],speed:1.3,scale:1.8},
  ladybug:{file:'Ladybug',fly:'Flight_Loop',rest:'Walk_Loop',day:true,near:'bush',alt:[.4,1.0],speed:.9,scale:1.8},
  dragonfly:{file:'Dragonfly',fly:'Flight_Loop',rest:'Hover_Loop',day:true,near:'water',alt:[.5,1.3],speed:3,scale:1.8},
  firefly:{file:'Firefly',fly:'Flight_Loop',rest:'Rest_Glow_Loop',day:false,near:'any',alt:[.6,2.2],speed:.7,scale:1.8,glow:true},
  luna:{file:'Luna_Moth',fly:'Flutter_Loop',rest:'Rest_Loop',day:false,near:'tree',alt:[1.2,3],speed:1.1,scale:1.8}
};
function buildInsects(root,plants,trees){
  const protos={};
  const ok=Promise.all(Object.entries(BUGS).map(async ([id,b])=>{
    const g=await loadReefModel('./environment/nature-v2/insects/'+b.file+'.glb');protos[id]={scene:g.scene,clips:g.animations};
  })).catch(e=>console.error('insects',e));
  const pool=[];
  const halo=new T.TextureLoader().load('./environment/nature-v2/insects/firefly_halo.png');halo.colorSpace=T.SRGBColorSpace;
  const haloMat=new T.SpriteMaterial({map:halo,color:'#ffe07a',transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  function spawn(id,home,px,pz){
    const p=protos[id];if(!p)return null;
    const b=BUGS[id];
    const o=p.scene.clone(true);o.scale.multiplyScalar(b.scale);
    const holder=new T.Group();holder.add(o);root.add(holder);
    const mixer=new T.AnimationMixer(o);
    const clip=n=>p.clips.find(c=>c.name===n)||p.clips[0];
    const fly=mixer.clipAction(clip(b.fly)),rest=mixer.clipAction(clip(b.rest));fly.play();
    let glow=null;
    if(b.glow){const core=o.getObjectByName('Glow_Pulse')||o;glow=new T.Sprite(haloMat.clone());glow.scale.setScalar(.35);core.add(glow);glow.position.set(0,0,0);}
    const bug={id,b,holder,mixer,fly,rest,home,x:home.x,z:home.z,y:home.y+b.alt[0],tx:home.x,tz:home.z,ty:home.y+1,wait:0,resting:false,glow,t:Math.random()*9};
    return bug;
  }
  const homeFor=(id,px,pz,night)=>{
    const b=BUGS[id];
    const cand=[];
    if(b.near==='flower')for(const p of plants)if(/lavender|chamomile|rosemary|mint|strawberry/.test(p.type)&&Math.hypot(p.x-px,p.z-pz)<30)cand.push(p);
    if(b.near==='bush')for(const p of plants)if(/berry/.test(p.type)&&Math.hypot(p.x-px,p.z-pz)<30)cand.push(p);
    if(b.near==='tree')for(const t of trees)if(Math.hypot(t.x-px,t.z-pz)<30)cand.push(t);
    if(b.near==='water'){for(let k=0;k<30;k++){const a=Math.random()*6.28,d=6+Math.random()*24,x=px+Math.cos(a)*d,z=pz+Math.sin(a)*d,rv=riverAt(x,z);if(rv&&rv.d<rv.r.hw+1.5)cand.push({x,z,y:rv.lv});}
      for(const [x,z,rx,rz] of PONDS)if(Math.hypot(x-px,z-pz)<40)cand.push({x:x+(Math.random()-.5)*rx,z:z+(Math.random()-.5)*rz,y:-.3});}
    if(b.near==='any')for(let k=0;k<6;k++){const a=Math.random()*6.28,d=4+Math.random()*22,x=px+Math.cos(a)*d,z=pz+Math.sin(a)*d;const bi=biomeAt(x,z);if(bi==='meadow'||bi==='marsh'||bi==='forest'||bi==='hills')cand.push({x,z,y:worldGround(x,z)});}
    if(!cand.length)return null;
    const h=cand[Math.floor(Math.random()*cand.length)];return {x:h.x,z:h.z,y:h.y??worldGround(h.x,h.z)};
  };
  let lastSpawn=0;
  return {
    debug:()=>pool.map(b=>b.id),
    update(time,px,pz,night){
      const dt=Math.min(.1,Math.max(0,time-(this.last??time)));this.last=time;
      // keep up to 6 of the right kinds nearby (each insect is about 20 small parts)
      const want=Object.keys(BUGS).filter(id=>BUGS[id].day!==night);
      for(let i=pool.length-1;i>=0;i--){const bug=pool[i];if(BUGS[bug.id].day===night||Math.hypot(bug.x-px,bug.z-pz)>45){root.remove(bug.holder);bug.mixer.stopAllAction();pool.splice(i,1);}}
      if(pool.length<6&&time-lastSpawn>.6){
        lastSpawn=time;const id=want[Math.floor(Math.random()*want.length)];
        const home=homeFor(id,px,pz,night);if(home){const bug=spawn(id,home,px,pz);if(bug)pool.push(bug);}
      }
      for(const bug of pool){
        const b=bug.b;bug.t+=dt;
        if(bug.resting){bug.wait-=dt;if(bug.wait<=0){bug.resting=false;bug.rest.stop();bug.fly.play();}}
        else{
          const dx=bug.tx-bug.x,dy=bug.ty-bug.y,dz=bug.tz-bug.z,d=Math.hypot(dx,dy,dz);
          if(d<.2){
            // pick the next spot near home; now and then settle for a moment
            const r=b.near==='water'?5:2.2;
            bug.tx=bug.home.x+(Math.random()-.5)*r*2;bug.tz=bug.home.z+(Math.random()-.5)*r*2;
            bug.ty=bug.home.y+b.alt[0]+Math.random()*(b.alt[1]-b.alt[0]);
            if(Math.random()<.25){bug.resting=true;bug.wait=1.5+Math.random()*2.5;bug.fly.stop();bug.rest.play();}
          }else{
            const sp=Math.min(d,b.speed*dt);bug.x+=dx/d*sp;bug.y+=dy/d*sp;bug.z+=dz/d*sp;
            bug.holder.rotation.y=Math.atan2(-dx,-dz);   // body forward is -Z
          }
        }
        const wob=Math.sin(bug.t*3.1)*.05;
        bug.holder.position.set(bug.x,bug.y+wob,bug.z);
        bug.mixer.update(dt);
        if(bug.glow)bug.glow.material.opacity=.55+.45*Math.sin(bug.t*2.2);
      }
    }
  };
}
