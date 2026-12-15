// Fruit trees from Joyce's Orchard V4 (Farm Mobile V1): apple, peach, pear, orange and cherry. Cleared map only.
// Three kinds of tree, like Animal Crossing and Heartopia:
//  - the village orchard east of the village (shared, two of each),
//  - wild fruit trees out in the meadow and the east hills,
//  - your own trees: four spots in the yard beside your Player Home. You buy a sapling there, it grows into a tree.
// A ripe tree is shaken for its fruit; the fruit grows back (green first, then ripe). Times are real minutes.
import * as T from './vendor/three.module.min.js';
import { loadReefModel } from './reef-model-loader.js';
import { growsHere, worldGround } from './world-terrain.js';

const BASE='./environment/farm-v2/orchard/';
export const FRUIT_TREES={
  apple:{name:'Apple',plural:'Apples',fruit:'apple',price:150,trunk:.32},
  peach:{name:'Peach',plural:'Peaches',fruit:'peach',price:180,trunk:.32},
  pear:{name:'Pear',plural:'Pears',fruit:'pear',price:180,trunk:.28},
  orange:{name:'Orange',plural:'Oranges',fruit:'orange',price:220,trunk:.3},
  cherry:{name:'Cherry',plural:'Cherries',fruit:'cherry',price:260,trunk:.32}
};
// a sapling takes GROW to become a tree; after a shake the fruit is gone for EMPTY, then green for GREEN, then ripe again
const MIN=60e3;
const GROW=45*MIN,EMPTY=60*MIN,GREEN=120*MIN;
const KEY='sunpetal-orchard-v1';

// The yard spots beside the Player Home (village coordinates; the house is at x -18..-12, z -59..-54, its walk runs south).
export const HOME_SPOTS=[{x:-25,z:-59},{x:-25,z:-51.5},{x:-6,z:-59},{x:-6,z:-51.5}];
// The village orchard: two rows north of the east path, just outside the village.
const ORCHARD=[];{const kinds=Object.keys(FRUIT_TREES);for(let r=0;r<2;r++)for(let i=0;i<5;i++)ORCHARD.push({x:92+i*7.5,z:-14-r*8,kind:kinds[(i+r*2)%5]});}

const rngFrom=seed=>{let s=seed>>>0;return()=>((s=(1664525*s+1013904223)>>>0)/4294967296);};
let orchard=null;

function load(){try{const v=JSON.parse(localStorage.getItem(KEY)||'{}');return v&&typeof v==='object'?v:{};}catch{return {};}}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}}

// The stage of one tree at time now: sapling, empty, green or ripe, and when it next changes.
export function treeStage(t,now){
  if(t.plantedAt&&now<t.plantedAt+GROW)return {stage:'sapling',next:t.plantedAt+GROW};
  if(!t.shakenAt){
    // a new home tree grows its first fruit green, then ripe; orchard and wild trees start ripe
    if(t.plantedAt&&now<t.plantedAt+GROW+GREEN)return {stage:'green',next:t.plantedAt+GROW+GREEN};
    return {stage:'ripe',next:0};
  }
  if(now<t.shakenAt+EMPTY)return {stage:'empty',next:t.shakenAt+EMPTY};
  if(now<t.shakenAt+EMPTY+GREEN)return {stage:'green',next:t.shakenAt+EMPTY+GREEN};
  return {stage:'ripe',next:0};
}
const wait=ms=>{const m=Math.max(1,Math.ceil(ms/MIN));return m<90?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min';};

export function buildOrchard(group,{groundHeight}){
  const saved=load();saved.trees??={};saved.home??={};
  const rand=rngFrom(5150);
  const trees=[];
  for(const [i,o] of ORCHARD.entries())trees.push({id:'orchard-'+i,kind:o.kind,x:o.x,z:o.z,where:'orchard'});
  // wild fruit trees: one of each kind in the meadow, one in the east hills, well away from the woods' own trees
  for(let k=0,tries=0;k<10&&tries<4000;tries++){
    const x=k<5?-140+rand()*170:90+rand()*200,z=k<5?20+rand()*80:-90+rand()*190;
    if(!growsHere(x,z,2.5))continue;
    if(trees.some(t=>Math.hypot(t.x-x,t.z-z)<25))continue;
    trees.push({id:'wild-'+k,kind:Object.keys(FRUIT_TREES)[k%5],x,z,where:'wild'});k++;
  }
  for(const [i,s] of HOME_SPOTS.entries()){const h=saved.home[i];trees.push({id:'home-'+i,kind:h?.kind||null,x:s.x,z:s.z,where:'home',spot:i,plantedAt:h?.plantedAt||0});}
  for(const t of trees){t.shakenAt=saved.trees[t.id]||0;t.y=groundHeight(t.x,t.z);t.rot=(Math.sin(t.x*3.1+t.z)*.5+.5)*Math.PI*2;}

  const root=new T.Group();root.name='Fruit trees';group.add(root);
  // models: one body and the two fruit sets per kind, plus the shared sapling; every tree is a cheap clone sharing geometry
  const protos={};
  const ready=Promise.all([
    loadReefModel(BASE+'orchard_sapling.glb').then(g=>{protos.sapling=g.scene;}),
    ...Object.keys(FRUIT_TREES).map(async k=>{
      const [empty,ripe,green,lod]=await Promise.all(['_tree_empty','_tree_ripe','_tree_unripe'].map(s=>loadReefModel(BASE+k+s+'.glb')).concat(loadReefModel(BASE+'lod1/'+k+'_tree_empty.glb')));
      const fruits=sc=>{sc.updateMatrixWorld(true);const out=[];sc.traverse(o=>{if(o.isMesh&&/^FRUIT/.test(o.name))out.push(o);});return out;};
      protos[k]={body:empty.scene,ripe:fruits(ripe.scene),green:fruits(green.scene),far:lod.scene};
    })
  ]).then(()=>{for(const t of trees)dress(t);}).catch(e=>console.error('orchard',e));

  function dress(t){
    if(t.obj){root.remove(t.obj);t.obj=null;}
    const g=new T.Group();g.position.set(t.x,t.y-.03,t.z);g.rotation.y=t.rot;
    if(!t.kind){t.obj=null;return;}   // an empty home spot
    const p=protos[t.kind];if(!p)return;
    const near=new T.Group();near.add(p.body.clone(true));
    const ripe=new T.Group(),green=new T.Group();
    for(const f of p.ripe){const c=f.clone();c.matrix.copy(f.matrixWorld);c.matrixAutoUpdate=false;ripe.add(c);}
    for(const f of p.green){const c=f.clone();c.matrix.copy(f.matrixWorld);c.matrixAutoUpdate=false;green.add(c);}
    near.add(ripe,green);
    const far=p.far.clone(true);
    const sap=protos.sapling.clone(true);
    g.add(near,far,sap);
    g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    t.parts={near,far,sap,ripe,green};t.obj=g;root.add(g);t.shown='';
  }
  function show(t,now,px,pz){
    if(!t.obj||!t.parts)return;
    const {stage}=treeStage(t,now),d=Math.hypot(t.x-px,t.z-pz),lod=d<18?'near':d<260?'far':'none';
    const key=stage+lod;if(t.shown===key)return;t.shown=key;
    const p=t.parts;
    p.sap.visible=stage==='sapling'&&lod!=='none';
    p.near.visible=stage!=='sapling'&&lod==='near';
    p.far.visible=stage!=='sapling'&&lod==='far';
    p.ripe.visible=stage==='ripe';p.green.visible=stage==='green';
  }

  let shake=null;   // {t,start,drops:[]}
  const dropGeo=new T.SphereGeometry(.1,10,8);
  orchard={
    trees,root,ready,
    blocks(x,z,r=.28){
      let out=null;
      for(const t of trees){if(!t.kind)continue;const tr=treeStage(t,Date.now()).stage==='sapling'?.12:FRUIT_TREES[t.kind].trunk;const dx=x-t.x,dz=z-t.z,d=Math.hypot(dx,dz),m=tr+r;if(d<m){const k=m/(d||.001);x=t.x+dx*k;z=t.z+dz*k;out={x,z};}}
      return out;
    },
    // what to offer when she stands by a tree or a home spot
    nearby(x,z){
      let best=null,bd=2.6;
      for(const t of trees){const d=Math.hypot(t.x-x,t.z-z);if(d<bd){bd=d;best=t;}}
      if(!best)return null;
      const t=best,now=Date.now();
      if(!t.kind)return {kind:'plant',tree:t};
      const s=treeStage(t,now),name=FRUIT_TREES[t.kind].name,plural=FRUIT_TREES[t.kind].plural;
      if(s.stage==='ripe')return {kind:'shake',tree:t,label:'Shake the '+name.toLowerCase()+' tree'};
      if(s.stage==='sapling')return {kind:'wait',tree:t,label:name+' sapling · a tree in '+wait(s.next-now)};
      return {kind:'wait',tree:t,label:plural+(s.stage==='green'?' ripen in ':' grow back in ')+wait(s.next-now)};
    },
    plant(t,kind){
      t.kind=kind;t.plantedAt=Date.now();t.shakenAt=0;
      saved.home[t.spot]={kind,plantedAt:t.plantedAt};delete saved.trees[t.id];save(saved);dress(t);
    },
    // shake: the tree wobbles, its fruit falls and rolls a little, then she gathers it. Returns {id,count}.
    shake(t){
      const p=t.parts,now=Date.now();
      const count=p?p.ripe.children.length:4;
      t.shakenAt=now;saved.trees[t.id]=now;save(saved);
      if(p){
        const drops=p.ripe.children.map(f=>{
          const m=f.clone();m.matrixAutoUpdate=true;
          const w=new T.Vector3().setFromMatrixPosition(f.matrix);
          m.position.copy(w);m.quaternion.setFromRotationMatrix(f.matrix);m.scale.setFromMatrixScale(f.matrix);
          p.near.add(m);return {m,vy:0,vx:(w.x)*.6,vz:(w.z)*.6,land:.08,life:0};
        });
        shake={t,start:performance.now()/1000,drops};
      }
      t.shown='';
      return {id:FRUIT_TREES[t.kind].fruit,count};
    },
    update(time,px,pz){
      const now=Date.now();
      for(const t of trees)show(t,now,px,pz);
      if(shake){
        const k=performance.now()/1000-shake.start,dt=1/60;
        const w=Math.max(0,1-k/.9);shake.t.parts.near.rotation.z=Math.sin(k*28)*.05*w;shake.t.parts.near.rotation.x=Math.cos(k*23)*.035*w;
        for(const d of shake.drops){if(d.m.position.y>d.land){d.vy-=9.8*dt;d.m.position.y=Math.max(d.land,d.m.position.y+d.vy*dt);d.m.position.x+=d.vx*dt;d.m.position.z+=d.vz*dt;}d.life+=dt;}
        if(k>1.6){for(const d of shake.drops)shake.t.parts.near.remove(d.m);shake.t.parts.near.rotation.set(0,0,0);shake=null;}
      }
    }
  };
  return orchard;
}
export const orchardNearby=(x,z)=>orchard?.nearby(x,z)||null;
export const orchardBlock=(x,z,r)=>orchard?.blocks(x,z,r)||null;
export const shakeTree=t=>orchard.shake(t);
export const plantTree=(t,kind)=>orchard.plant(t,kind);
