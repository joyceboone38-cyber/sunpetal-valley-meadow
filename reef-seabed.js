import {buildAmbientWildlife} from './sunpetal-ambient-wildlife.mjs?v=water-routes-3';
import {relief} from './reef-relief.js';
import {carveTo,waterEdge,nearWater,buildWorldWater} from './reef-world-water.js';
import {buildEventsArea,snowAt} from './reef-events-area.js';
import {buildBusStops,loadBusStopModels} from './reef-bus.js?v=bakery-planters-1';
import {natureLod} from './reef-world-nature.js';
import {buildFarmZone} from './reef-farm-zone.js';
import {buildAnimals} from './reef-animals.js';
import {buildPondLife} from './reef-pond-life.js';
import {buildSeaCreatures} from './reef-sea-creatures.js';
import {buildGather} from './reef-gather.js?v=compact-coast-1';
import {buildStoveFx} from './reef-stove-fx.js';
import {buildPaths,onPathOrPlaza,nearHouse} from './reef-paths.js';
import {buildHouse,HOUSE_STYLES,NPC_HOME_STYLES} from './reef-house-kit.js';
import {buildWorldNature,replaceOldTrees} from './reef-world-nature.js';
import {buildBoardwalks} from './reef-boardwalk.js';
import {buildForests} from './reef-forests.js';
import {villageRise,ledgeRise} from './reef-village-terrain.js';
import {worldPlan,townRoadPoints} from './reef-world-plan.js';
import {buildVillageStream} from './reef-village-stream.js';
import {grassTile} from './reef-grass-tile.js';
import {setTerrainHeight} from './reef-plaza-floor.js?v=compact-coast-1';
import * as T from './vendor/three.module.min.js';
import { paintProp } from './reef-paint.js';
import { editableVillageHome, townBuildings, villageBuildings, playerLotIds, seabedFrame, seabedPads, homeLots, seabedSamples, deckHeight, seabedSolidsWorld } from './reef-seabed-layout.js';
import { townSolids } from './reef-town-solids.js';
import { loadReefModel, createStaticReefAssets } from './reef-model-loader.js';
import { animateProps } from './prop-motion.js';
import { createBerryBush } from './reef-berry-bush.js';
import { buildForestSettlement } from './reef-forest-settlement.js';
import { OLD_LAYOUT } from './layout-switch.js';
import { loadHub, hubWalkHeight, hubGroundUnder, hubTerrain, inHub } from './hub-world.js?v=bakery-planters-1';
import { addNeighborHomes } from './neighbor-homes.mjs';
import { addBlossomTrees } from './blossom-trees.mjs?v=orchard-gardens-1';
import { addPlazaLandscaping } from './plaza-landscaping.mjs?v=orchard-gardens-1';
import { loadFestival } from './festival.js?v=bakery-planters-1';
import { floorAt as worldFloorAt, setWaterBlock } from './reef-plaza-floor.js?v=compact-coast-1';
import { buildWorldNature as buildWildValley } from './world-nature.js';
import { buildOrchard } from './orchard.js';
// fireflies and moths come out in the real evening, like the game's lanterns
const nightNow=()=>{const h=new Date().getHours();return h>=19||h<6;};
import { ING } from './reef-cook-data.js';
import { loadSurfaces, makeGroundMaterial, dressHubMeadow, tickWater, heightTexture, makeWaterMaterial } from './world-surfaces.js?v=compact-coast-1';
import { loadWorldGround, dressWithMeadow, buildWorldMesh, buildWorldWater as buildBiomeWater, buildBridges, buildDirtPaths } from './world-ground.js?v=compact-coast-1';
import { createSettlementStream } from './reef-settlement-stream.js';
import {addBeachCluster} from './sunpetal-beach-cluster.mjs';

// The Sunpetal seabed town. No floating islands: the town sits on the sea floor, joined by warm
// wooden boardwalks and round wooden decks (one per building), with a shell fountain at the
// centre and a shell arch at the town entrance. Everything is plain instanced geometry with flat
// colours, so it stays crisp and light. It builds the first time Joyce leaves her Homebase.
const rngFrom=seed=>{let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};};
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const noise=(x,z)=>{
  const n=Math.sin(x*.131+1.7)*Math.cos(z*.117-.4)+.6*Math.sin(x*.29-z*.23+2.1)+.35*Math.sin(x*.61+z*.57);
  return n/1.95; // about -1..1
};
const hex=c=>new T.Color(c);

export function buildSeabed(scene) {
  const group=new T.Group();
  group.name='Sunpetal Seabed Town';
  group.position.set(seabedFrame.x,0,seabedFrame.z);
  group.visible=true;
  scene.add(group);
  const settlementAssets=createStaticReefAssets();
  const stream=createSettlementStream(group,settlementAssets);
  const buildLotVisibility=new WeakMap();
  const state={loaded:false,time:0,water:null,kelp:null,glow:null,sparkle:null,props:[],drifters:[]};
  const woodTones=['#e0aa70','#cf9660','#ecbc82','#c48c5c','#d9a26a'].map(hex);
  const woodDark=hex('#6a4426');

  // Distance from a local point to the nearest wooden floor, used to flatten the sand and to keep props off the boards.
  const walkPoints=[];
  for(const path of seabedSamples)for(let i=0;i<path.samples.length;i+=2)walkPoints.push([path.samples[i].x,path.samples[i].z,path.w/2]);
  // the town's flagstone roads hold the ground flat too, so the dunes and hills never bury them
  for(const r of worldPlan.townRoads){const pts=townRoadPoints(r);for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx,bz]=pts[i+1],n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)));for(let k=0;k<n;k++)walkPoints.push([ax+(bx-ax)*k/n,az+(bz-az)*k/n,r.half+.3]);}}
  const walkDistance=(x,z)=>{
    let best=1e9;
    for(const pad of [...seabedPads,...homeLots])best=Math.min(best,Math.hypot(x-pad.x,z-pad.z)-pad.r);
    for(const [px,pz,half] of walkPoints){const d=Math.hypot(x-px,z-pz)-half;if(d<best)best=d;}
    return best;
  };

  // Like walkDistance, but the player's own lot only counts where something has actually been built on it.
  let grassBlocker=null;
  const grassWalkDistance=(x,z)=>{
    let best=1e9;
    const mine=ownId?homeLots.find(pad=>'house-'+pad.id===ownId):null;
    for(const pad of [...seabedPads,...homeLots]){
      if(mine&&pad===mine)continue;
      best=Math.min(best,Math.hypot(x-pad.x,z-pad.z)-pad.r);
    }
    for(const [px,pz,half] of walkPoints){const d=Math.hypot(x-px,z-pz)-half;if(d<best)best=d;}
    if(mine&&grassBlocker&&grassBlocker(x+seabedFrame.x,z+seabedFrame.z))best=Math.min(best,-1);
    return best;
  };
  let ownId=null;

  function groundHeight(x,z){
    const near=walkDistance(x,z);
    const dune=(noise(x*.7,z*.7)*.34+noise(x*.23+9,z*.23)*.55);
    const hold=smooth(1.2,6,near);
    const shore=lagoonRadius(x,z);
    const meadow=(dune-.1)*hold*smooth(2,28,Math.hypot(x,z-6)*.7+near*.3)
      *smooth(13,19,Math.hypot(x+75,z-2.2))*smooth(.95,1.4,shore)-.02;
    // gentle rolling ground and hills: held flat near roads, pads and water, which carve in right after
    const roll=villageRise(x,z)*smooth(2,15,near)*smooth(.95,1.5,shore)*(1-waterEdge(x,z));
    return carveTo(meadow+roll-lagoon.depth*(1-smooth(.72,1.45,shore))+relief(x,z)+ledgeRise(x,z),x,z);
  }

  // Cleared map: Joyce's Hub V18 terrain is the ground she walks on; the game's grass tucks just under it.
  // Beyond the hub: the baked 800 m biome map (world-terrain.js), loaded once; meadow height until it arrives.
  let world=null;
  const worldGroundAt=(x,z)=>world?world.ground(x,z):.6,worldStandAt=(x,z)=>world?world.height(x,z):.6;
  const meshHeight=OLD_LAYOUT?groundHeight:(x,z)=>hubGroundUnder(x,z,worldGroundAt);
  const walkHeight=(x,z)=>hubWalkHeight(x,z,worldStandAt);
  setTerrainHeight(OLD_LAYOUT?groundHeight:walkHeight);
  const worldReady=OLD_LAYOUT?null:Promise.all([loadWorldGround(),loadSurfaces().catch(e=>{console.error('textures',e);return null;})]).then(([w,S])=>{
    world=w;setWaterBlock(w.blocks);
    const mesh=buildWorldMesh(w,meshHeight);
    // Sunpetal Texture Starter V1: painted ground and four animated waters (world-surfaces.js)
    if(S)mesh.material=makeGroundMaterial(S,seabedFrame);
    group.add(mesh,buildBridges(),buildDirtPaths(walkHeight));
    if(S)group.add(buildBiomeWater(w,S,seabedFrame));
    loadBusStopModels(group,settlementAssets.load,walkHeight,root=>state.hub?.glow.subtree(root,'bus'));
    addBeachCluster(group,seabedFrame,settlementAssets.load,walkHeight).then(root=>{state.beachCluster=root;}).catch(e=>console.warn('beach cluster unavailable',e));
    // Woodcutting V2 trees, Wild Foraging V2 plants and Garden Insects V2 across the valley
    // Orchard V4 fruit trees first, so the wild trees and plants keep clear of them
    state.orchard=buildOrchard(group,{groundHeight:walkHeight});
    const fruitTrees=state.orchard.trees;
    state.nature=buildWildValley(group,seabedFrame,id=>ING[id]?.name.toLowerCase()??id,(x,z,r)=>fruitTrees.some(t=>Math.abs(t.x-x)<r+2&&Math.abs(t.z-z)<r+2));
    if(!state.disposed)state.ambientWildlife=buildAmbientWildlife(T,group,settlementAssets.load,meshHeight,(x,z)=>inHub(x,z)?hubTerrain(x,z):worldGroundAt(x,z));
    state.hub?.ready.then(()=>{
      if(!S){dressWithMeadow(mesh,state.hub.root,seabedFrame);return;}
      dressHubMeadow(state.hub.root,S,seabedFrame);
      // her village river: the river water, with depth from her hub terrain, flowing east toward the sea
      const hubRiver=makeWaterMaterial('river',S,heightTexture('hub'),seabedFrame);
      state.hub.root.traverse(o=>{if(o.isMesh&&/Stream turquoise/i.test(o.material?.name||'')){
        const n=o.geometry.attributes.position.count,f=new Float32Array(n*2);for(let k=0;k<n;k++)f[k*2]=1;
        o.geometry.setAttribute('flow',new T.BufferAttribute(f,2));o.material=hubRiver;o.receiveShadow=false;o.renderOrder=0;}});
    });
    return w;
  }).catch(e=>console.error('biome map',e));
  function buildGround(){
    const size=340,seg=420;
    const geo=new T.PlaneGeometry(size,size,seg,seg);
    geo.rotateX(-Math.PI/2);
    geo.translate(0,0,0);
    const pos=geo.attributes.position;
    const colors=new Float32Array(pos.count*3);
    const grass=hex('#6cb25e'),grassLight=hex('#8cca74'),grassDeep=hex('#4c9d58'),sunGreen=hex('#85c45f'),coolGreen=hex('#58a971'),townGreen=hex('#4d9f45'),townLight=hex('#88c95c'),meadowGold=hex('#b5cf63');
    const wet=hex('#8f8d68'),bank=hex('#ad9d76'),hillGreen=hex('#6e9f62'),hillGold=hex('#c9bd7a'),rock=hex('#a99a82');
    const c=new T.Color(),snowWhite=hex('#f4f8fc'),sandBed=hex('#d8cfa8'),deepBed=hex('#2d6f86');
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i);
      pos.setY(i,meshHeight(x,z));
      const shade=noise(x*.55+3,z*.55-5);
      const patch=noise(x*.11-9,z*.11+4);
      c.copy(grass).lerp(grassLight,smooth(0,.7,shade)*.9).lerp(grassDeep,smooth(0,.7,-shade)*1);
      c.lerp(sunGreen,smooth(.0,.5,patch)*.75).lerp(coolGreen,smooth(.0,.5,-patch)*.7);
      c.lerp(meadowGold,smooth(.25,.8,noise(x*.23+17,z*.23-3))*.3);
      // the town green: richer lawn colour across the plaza and ring of homes, painted into the ground itself so it follows the terrain
      {const tr=Math.hypot(x,z),lawn=1-smooth(36,64,tr);if(lawn>0)c.lerp(townGreen,lawn*(.5+.2*shade)).lerp(townLight,lawn*smooth(.2,.9,patch)*.25);}
      const shore=lagoonRadius(x,z);
      c.lerp(bank,.85*(1-smooth(1.13,1.42,shore)));
      c.lerp(wet,.55*waterEdge(x,z)*(.55+.45*smooth(-.4,.6,noise(x*.9+5,z*.9))));
      c.lerp(snowWhite,snowAt(x,z)*.92);
      { // the bed under water: pale sand in the shallows sinking to deep teal
        const dep=-.24-pos.getY(i);
        // only where there really is water: dry hollows around the homes stay grass instead of turning pale like a lake bed
        if(dep>0&&(shore<1.6||waterEdge(x,z)>.02||nearWater(x,z,1)))c.copy(sandBed).lerp(deepBed,smooth(.1,1.1,dep));
      }
      {const rv=villageRise(x,z);c.lerp(grassLight,smooth(.3,2.6,rv)*.35).lerp(grassDeep,smooth(.3,2.2,-rv)*.4);}
      const rl=relief(x,z);
      if(rl>.05){
        const slope=Math.hypot(relief(x+1,z)-relief(x-1,z),relief(x,z+1)-relief(x,z-1))*.5;
        c.lerp(hillGreen,smooth(.2,4,rl)*.7).lerp(hillGold,smooth(3,9,rl)*.35*(.5+shade*.5));
        c.lerp(rock,smooth(.55,1.1,slope)*.75);
      }
      c.toArray(colors,i*3);
    }
    geo.setAttribute('color',new T.BufferAttribute(colors,3));
    geo.computeVertexNormals();
    const tile=new T.TextureLoader().load(grassTile);
    tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.repeat.set(60,60);tile.colorSpace=T.SRGBColorSpace;tile.anisotropy=4;
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,map:tile,color:new T.Color(1.14,1.04,.98)}));
    // Painted washes: soft warm and cool patches at two sizes, lighter and darker brush marks, tiny dark flecks. World space, so they
    // do not depend on how dense the mesh is. Only grassy ground takes them (sand, snow and dirt keep their own colours).
    mesh.material.onBeforeCompile=sh=>{
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vGW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGW=(modelMatrix*vec4(position,1.)).xz;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec2 vGW;
float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}`).replace('#include <color_fragment>',`#include <color_fragment>
{
  float green=smoothstep(.0,.1,vColor.g-vColor.r)*smoothstep(.0,.12,vColor.g-vColor.b);
  float big=gn(vGW*.16+3.), mid=gn(vGW*.55-7.), brush=gn(vec2(vGW.x*1.5+vGW.y*.4,vGW.y*2.6-vGW.x*.3)), fleck=gn(vGW*3.4+11.);
  vec3 warm=vec3(1.12,1.07,.78), cool=vec3(.8,.97,.93);
  vec3 wash=mix(cool,warm,smoothstep(.3,.7,big));
  float light=.78+.32*mid+.1*(brush-.5);
  float dark=1.-.16*smoothstep(.78,.9,fleck);
  diffuseColor.rgb*=mix(vec3(1.),wash*light*dark,green);
}`);
    };
    mesh.receiveShadow=true;mesh.name='Seabed';
    group.add(mesh);
  }

  function buildSteppingStones(){
    const rng=rngFrom(31);
    const colors=['#b6b2a5','#c7bca7','#b5a9a5'];
    const entries=[
      [-19,7,1,-.28],[-9,4,1,-.10]
    ];
    for(const pad of seabedPads.filter(p=>p.kind==='plaza'||p.kind==='gate')){
      entries.push([pad.x,pad.z+pad.r*.52,.12,1]);
    }
    const stones=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),
      new T.MeshStandardMaterial({roughness:.95,flatShading:true}),entries.length*5);
    const stone=new T.Object3D();
    let index=0;
    for(const [x,z,dx,dz] of entries){
      for(let i=0;i<5;i++){
        const offset=(rng()-.5)*1.3;
        const step=i*1.02+rng()*.21;
        const px=x+dx*step-dz*offset,pz=z+dz*step+dx*offset;
        stone.position.set(px,groundHeight(px,pz)+.032,pz);
        stone.rotation.y=rng()*Math.PI;
        stone.scale.set(.45+rng()*.28,.07+rng()*.04,.32+rng()*.18);
        stone.updateMatrix();
        stones.setMatrixAt(index,stone.matrix);
        stones.setColorAt(index++,hex(colors[Math.floor(rng()*colors.length)]));
      }
    }
    stones.name='Meadow stepping stones';
    stones.receiveShadow=true;
    group.add(stones);
  }

  function buildDecks(){
    const plankGeo=new T.BoxGeometry(1,1,1);
    const mat=new T.MeshStandardMaterial({roughness:.78,metalness:0});
    const items=[];
    const rng=rngFrom(7);
    // Round decks: parallel boards clipped to the circle.
    for(const pad of seabedPads){
      const top=pad.kind==='plaza'?deckHeight-.02:deckHeight-.012;
      for(let z=-pad.r+.25;z<=pad.r-.2;z+=.5){
        const half=Math.sqrt(Math.max(0,pad.r*pad.r-z*z))-.12;
        if(half<.6)continue;
        // Break long boards into two pieces with a seam, the way a real deck is laid.
        const pieces=half>3.2?2:1;
        for(let k=0;k<pieces;k++){
          const len=pieces===1?half*2:(half*2-.06)/2;
          const cx=pieces===1?0:(k===0?-half+len/2:half-len/2);
          items.push({x:pad.x+cx,y:top-.05,z:pad.z+z,sx:len,sy:.1,sz:.44,ry:0,tone:rng()});
        }
      }
    }
    // Boardwalks: one board across the path every half metre, following the curve.
    seabedSamples.forEach((path,index)=>{
      for(const s of path.samples){
        if(seabedPads.some(pad=>Math.hypot(s.x-pad.x,s.z-pad.z)<pad.r+.2))continue; // no boards laid over a deck
        items.push({x:s.x,y:deckHeight-.04,z:s.z,sx:path.w,sy:.1,sz:.44,ry:s.heading,tone:rng()});
      }
    });
    const planks=new T.InstancedMesh(plankGeo,mat,items.length);
    const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),col=new T.Color();
    items.forEach((it,i)=>{
      e.set(0,it.ry,0);q.setFromEuler(e);p.set(it.x,it.y,it.z);s.set(it.sx,it.sy,it.sz);
      m.compose(p,q,s);planks.setMatrixAt(i,m);
      col.copy(woodTones[Math.floor(it.tone*woodTones.length)%woodTones.length]);
      col.multiplyScalar((.94+((it.tone*17)%1)*.1)*.3);
      planks.setColorAt(i,col);
    });
    planks.instanceMatrix.needsUpdate=true;planks.instanceColor.needsUpdate=true;
    planks.receiveShadow=true;planks.name='Boardwalk planks';
    group.add(planks);

    // Dark understructure so the boards read as a raised deck, not a painted floor.
    const base=new T.MeshStandardMaterial({color:woodDark,roughness:.9});
    for(const pad of seabedPads){
      const skirt=new T.Mesh(new T.CylinderGeometry(pad.r-.05,pad.r+.12,.1,56),base);
      skirt.position.set(pad.x,-.02,pad.z);group.add(skirt);
      const rim=new T.Mesh(new T.TorusGeometry(pad.r-.02,.13,8,72),new T.MeshStandardMaterial({color:hex('#8c5c34'),roughness:.7}));
      rim.rotation.x=Math.PI/2;rim.position.set(pad.x,deckHeight-.015,pad.z);group.add(rim);
    }
    const beamGeo=new T.BoxGeometry(1,1,1);
    const beams=[];
    seabedSamples.forEach(path=>{for(let i=0;i<path.samples.length;i+=3){const q=path.samples[i];if(seabedPads.some(pad=>Math.hypot(q.x-pad.x,q.z-pad.z)<pad.r+.6))continue;beams.push({s:q,w:path.w});}});
    const beam=new T.InstancedMesh(beamGeo,base,beams.length);
    beams.forEach((b,i)=>{
      e.set(0,b.s.heading,0);q.setFromEuler(e);p.set(b.s.x,.045,b.s.z);s.set(b.w-.1,.09,.9);
      m.compose(p,q,s);beam.setMatrixAt(i,m);
    });
    beam.instanceMatrix.needsUpdate=true;group.add(beam);

    // Pearl and lilac inlay ring on the plaza deck.
    const inlay=new T.Mesh(new T.TorusGeometry(7.2,.12,6,96),new T.MeshStandardMaterial({color:hex('#fbe7f2'),roughness:.4,emissive:hex('#f6b6d4'),emissiveIntensity:.18}));
    inlay.rotation.x=Math.PI/2;inlay.position.set(0,deckHeight-.0,0);group.add(inlay);
    const inlay2=new T.Mesh(new T.TorusGeometry(9.6,.09,6,96),new T.MeshStandardMaterial({color:hex('#bda2ee'),roughness:.4}));
    inlay2.rotation.x=Math.PI/2;inlay2.position.set(0,deckHeight-.0,0);group.add(inlay2);
  }

  // A tide pool with a ring of stones, like the pond in the middle of Seaside Haven.
  const pond={x:-17,z:-17,r:5};
  // Joyce's Origami Water Kit: the tide pool is one of its pieces (water_50, a pond with rocks and grass).
  async function placeKitPiece(name,{x,z,size,y=.02,yaw=0}){
    try{
      const {scene:kit}=await loadReefModel('./environment/props/water-kit.glb');
      let piece=null;kit.traverse(o=>{if(o.name===name&&!piece)piece=o;});
      if(!piece)return false;
      const part=piece.clone(true);part.position.set(0,0,0);part.rotation.set(0,0,0);part.scale.set(1,1,1);part.updateMatrixWorld(true);
      const box=new T.Box3().setFromObject(part),sz=box.getSize(new T.Vector3());
      const k=size/Math.max(sz.x,sz.z,1e-6);
      const holder=new T.Group(),inner=new T.Group();
      part.position.set(-(box.min.x+box.max.x)/2,-box.min.y,-(box.min.z+box.max.z)/2);
      inner.add(part);inner.scale.setScalar(k);holder.add(inner);holder.position.set(x,y,z);holder.rotation.y=yaw;
      part.traverse(o=>{if(o.isMesh&&o.material){o.material=o.material.clone();o.material.color?.multiplyScalar(.4);o.material.envMapIntensity=.25;if(o.material.emissive)o.material.emissiveIntensity=0;}});
      state.props.push(animateProps(part,{glow:.4}));
      group.add(holder);return true;
    }catch(e){return false;}
  }
  // Joyce's Pond Tile: a stream-and-stones grass tile with moving water, set flush with the 3D grass tiles.
  async function placePondTile(){
    try{
      const {scene:tile}=await loadReefModel('./environment/props/pond-tile.glb');
      const box=new T.Box3().setFromObject(tile),size=box.getSize(new T.Vector3()),k=7/size.x;
      const part=tile.clone(true);
      part.traverse(o=>{if(o.isMesh&&o.material){o.material=o.material.clone();o.material.color?.multiplyScalar(.62);}});
      state.props.push(animateProps(part,{glow:.4}));
      part.position.set(-(box.min.x+box.max.x)/2,0,-(box.min.z+box.max.z)/2);
      const holder=new T.Group(),inner=new T.Group();inner.add(part);inner.scale.setScalar(k);holder.add(inner);
      holder.position.set(pond.x,-.12-.3*k,pond.z);group.add(holder);return true;
    }catch(e){return false;}
  }
  function buildPond(){
    placePondTile().then(ok=>{if(ok)fallbackPond.visible=false;});
    const fallbackPond=new T.Group();group.add(fallbackPond);
    buildPondFallback(fallbackPond);
  }
  function buildPondFallback(parent){
    const water=new T.Mesh(new T.CircleGeometry(pond.r,48),new T.MeshStandardMaterial({color:hex('#2a8fc4'),emissive:hex('#3fc4e8'),emissiveIntensity:.5,roughness:.2}));
    water.rotation.x=-Math.PI/2;water.position.set(pond.x,.03,pond.z);water.scale.set(1,1,.8);parent.add(water);
    state.pond=water;
    const rng=rngFrom(5),count=26;
    const stones=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.85,flatShading:true}),count);
    const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),sc=new T.Vector3(),col=new T.Color();
    for(let i=0;i<count;i++){
      const a=i/count*Math.PI*2,k=.45+rng()*.45;
      e.set(0,rng()*6,0);q.setFromEuler(e);
      p.set(pond.x+Math.cos(a)*(pond.r+.2),k*.35,pond.z+Math.sin(a)*(pond.r+.2)*.8);sc.set(k*1.3,k*.8,k*1.1);
      m.compose(p,q,sc);stones.setMatrixAt(i,m);
      stones.setColorAt(i,col.set(rng()<.5?'#9aa0a8':'#b3a9a0').multiplyScalar(.5+rng()*.1));
    }
    parent.add(stones);
  }

  // The Homebase bridge: a calm lagoon channel crossed by a flat wooden bridge with railings (no steps).
  const lagoon={x:-44,z:5.5,rx:3.8,rz:7,y:-1.15,depth:0};
  const lagoonRadius=(x,z)=>Math.hypot((x-lagoon.x)/lagoon.rx,(z-lagoon.z)/lagoon.rz);
  function buildBridge(){
    // The lagoon: a rippling surface. The mesh moves in gentle waves and a ripple pattern drifts across it.
    const rings=26,seg=72,wp=[],wuv=[],wi=[];
    wp.push(lagoon.x,lagoon.y,lagoon.z);wuv.push(.5,.5);
    for(let r=1;r<=rings;r++)for(let k=0;k<=seg;k++){const a=k/seg*Math.PI*2,rr=r/rings;wp.push(lagoon.x+Math.cos(a)*lagoon.rx*rr*1.16,lagoon.y,lagoon.z+Math.sin(a)*lagoon.rz*rr*1.16);wuv.push(.5+Math.cos(a)*rr*.5,.5+Math.sin(a)*rr*.5);}
    for(let k=0;k<seg;k++)wi.push(0,k+2,k+1);
    for(let r=1;r<rings;r++)for(let k=0;k<seg;k++){const a=1+(r-1)*(seg+1)+k,b=a+seg+1;wi.push(a,a+1,b,a+1,b+1,b);}
    const wg=new T.BufferGeometry();
    wg.setAttribute('position',new T.BufferAttribute(new Float32Array(wp),3));
    wg.setAttribute('uv',new T.BufferAttribute(new Float32Array(wuv),2));
    wg.setIndex(wi);wg.computeVertexNormals();
    const colors=[];
    const deep=hex('#297fa2'),shallow=hex('#86d8c7'),color=new T.Color();
    for(let i=0;i<wuv.length;i+=2){
      const radius=2*Math.hypot(wuv[i]-.5,wuv[i+1]-.5);
      color.copy(deep).lerp(shallow,smooth(.28,1,radius)).toArray(colors,colors.length);
    }
    wg.setAttribute('color',new T.Float32BufferAttribute(colors,3));

    const size=128;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');
    const pixels=ctx.createImageData(size,size);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=x/size*Math.PI*2,v=y/size*Math.PI*2;
      const crest=Math.cos(3*v+1.05*Math.sin(u)+.42*Math.sin(2*u+v));
      const shimmer=smooth(.62,.99,crest)*(.45+.55*Math.sin(u+v)**2);
      const light=Math.round(216+39*shimmer);
      const offset=(y*size+x)*4;
      pixels.data.set([light,light,255,255],offset);
    }
    ctx.putImageData(pixels,0,0);
    const ripples=new T.CanvasTexture(canvas);
    ripples.colorSpace=T.SRGBColorSpace;
    ripples.wrapS=ripples.wrapT=T.RepeatWrapping;
    ripples.repeat.set(2,3);
    const water=new T.Mesh(wg,new T.MeshStandardMaterial({
      vertexColors:true,map:ripples,roughness:.32,side:T.DoubleSide
    }));
    water.name='Bridge lagoon water';
    group.add(water);
    state.lagoonWave={geo:wg,base:wp.slice(),ripples};
    return placeFootbridge();
  }
  async function placeFootbridge(){
    try{
      const {scene:fb}=await loadReefModel('./environment/props/footbridge.glb');
      const part=fb.clone(true),box=new T.Box3().setFromObject(part);
      part.traverse(o=>{if(o.isMesh&&o.material){o.material=o.material.clone();o.material.color?.multiplyScalar(.8);}});
      part.position.set(-(box.min.x+box.max.x)/2,-box.min.y,-(box.min.z+box.max.z)/2);
      const holder=new T.Group();holder.add(part);
      holder.scale.set(10/1.9,2.0,2.7/1.18);holder.position.set(-44,.02-.296*2.0,5.5);holder.visible=false;group.add(holder);
    }catch(e){/* the lagoon is still crossable */}
  }

  // Round green bushes and little flowers over the meadow.
  function buildMeadow(place){
    const rng=rngFrom(23);
    const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),sc=new T.Vector3(),col=new T.Color();
    const bushPts=place(150,5.5,60);
    const bush=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({roughness:.9,flatShading:true}),bushPts.length);
    const greens=['#3fa84a','#56bd4c','#2f9a5a','#6fcd55'].map(hex);
    bushPts.forEach(([x,z],i)=>{
      const k=.3+rng()*.5;e.set(0,rng()*6,0);q.setFromEuler(e);
      p.set(x,k*.3,z);sc.set(k*.7,k*.5,k*.65);m.compose(p,q,sc);bush.setMatrixAt(i,m);
      bush.setColorAt(i,col.copy(greens[Math.floor(rng()*greens.length)]).multiplyScalar(.3));
    });
    group.add(bush);
    const flowerPts=place(520,5,62);
    const fl=new T.InstancedMesh(new T.SphereGeometry(.08,8,6),new T.MeshStandardMaterial({roughness:.5,emissive:hex('#ffffff'),emissiveIntensity:.08}),flowerPts.length);
    const tones=['#ff7aa8','#ffd84a','#ffffff','#ff9b55','#c29bff','#7fd6ff'].map(hex);
    flowerPts.forEach(([x,z],i)=>{p.set(x,.14,z);sc.set(1,1,1);q.identity();m.compose(p,q,sc);fl.setMatrixAt(i,m);fl.setColorAt(i,tones[Math.floor(rng()*tones.length)]);});
    group.add(fl);
  }

  // Posts with warm glass lanterns along both edges of every boardwalk, and round the plaza.
  function buildLanterns(){
    const posts=[];
    seabedSamples.forEach(path=>{
      let travelled=0,last=path.samples[0],side=1;
      for(const s of path.samples){
        travelled+=Math.hypot(s.x-last.x,s.z-last.z);last=s;
        if(travelled<3.4)continue;
        travelled=0;
        for(const sd of [-1,1]){
          const x=s.x+Math.cos(s.heading)*(path.w/2-.12)*sd,z=s.z-Math.sin(s.heading)*(path.w/2-.12)*sd;
          if(seabedPads.some(pad=>Math.hypot(x-pad.x,z-pad.z)<pad.r+.4))continue;
          posts.push({x,z});
        }
        side*=-1;
      }
    });
    for(const pad of seabedPads){
      const count=Math.round(pad.r*1.6);
      for(let k=0;k<count;k++){
        const a=k/count*Math.PI*2+.2;
        const x=pad.x+Math.cos(a)*(pad.r-.25),z=pad.z+Math.sin(a)*(pad.r-.25);
        // Leave the openings where a boardwalk arrives.
        if(seabedSamples.some(path=>path.samples.some(s=>Math.hypot(s.x-x,s.z-z)<path.w/2+.7)))continue;
        if(k%2===0)posts.push({x,z});
      }
    }
    const postMat=new T.MeshStandardMaterial({color:hex('#80522f'),roughness:.8});
    const postGeo=new T.CylinderGeometry(.07,.09,.95,8);postGeo.translate(0,.475,0);
    const capGeo=new T.SphereGeometry(.12,10,8);
    const orbGeo=new T.SphereGeometry(.11,12,10);
    const orbMat=new T.MeshBasicMaterial({color:hex('#ffe2a6')});
    const P=new T.InstancedMesh(postGeo,postMat,posts.length);
    const C=new T.InstancedMesh(capGeo,new T.MeshStandardMaterial({color:hex('#f6d8ec'),roughness:.4}),posts.length);
    const O=new T.InstancedMesh(orbGeo,orbMat,posts.length);
    const m=new T.Matrix4();
    const glow=new Float32Array(posts.length*3);
    posts.forEach((p,i)=>{
      m.makeTranslation(p.x,deckHeight-.02,p.z);P.setMatrixAt(i,m);
      m.makeTranslation(p.x,deckHeight+.93,p.z);C.setMatrixAt(i,m);
      m.makeTranslation(p.x,deckHeight+1.18,p.z);O.setMatrixAt(i,m);
      glow[i*3]=p.x;glow[i*3+1]=deckHeight+1.18;glow[i*3+2]=p.z;
    });
    group.add(P,C,O);
    // A soft warm halo for every lantern, drawn as one batch of points.
    const cv=document.createElement('canvas');cv.width=cv.height=64;
    const g=cv.getContext('2d'),grad=g.createRadialGradient(32,32,2,32,32,32);
    grad.addColorStop(0,'rgba(255,226,166,.95)');grad.addColorStop(.35,'rgba(255,210,140,.35)');grad.addColorStop(1,'rgba(255,200,130,0)');
    g.fillStyle=grad;g.fillRect(0,0,64,64);
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(glow,3));
    const pts=new T.Points(geo,new T.PointsMaterial({map:new T.CanvasTexture(cv),size:1.3,transparent:true,depthWrite:false,blending:T.AdditiveBlending,sizeAttenuation:true}));
    pts.frustumCulled=false;group.add(pts);
    state.glow=pts;
  }

  function petalFan(count,spread,radius,petalSize,color,tip){
    const g=new T.Group();
    const mat=new T.MeshStandardMaterial({color:hex(color),roughness:.35,emissive:hex(tip),emissiveIntensity:.12});
    for(let k=0;k<count;k++){
      const f=count===1?.5:k/(count-1);
      const a=(f-.5)*spread;
      const petal=new T.Mesh(new T.SphereGeometry(1,16,12),mat);
      petal.scale.set(petalSize*.62,petalSize,petalSize*.22);
      petal.position.set(Math.sin(a)*radius,petalSize*.88,Math.cos(a)*radius*.28);
      petal.rotation.z=-a*.9;petal.rotation.y=a*.35;
      g.add(petal);
    }
    return g;
  }

  function buildFountain(){
    const f=new T.Group();f.name='Shell Fountain';f.position.set(0,groundHeight(0,0),0);f.scale.setScalar(.62);
    const pearl=new T.MeshStandardMaterial({color:hex('#fdeaf3'),roughness:.35});
    const lilac=new T.MeshStandardMaterial({color:hex('#c9b0f0'),roughness:.45});
    const wall=new T.Mesh(new T.LatheGeometry([[4.1,0],[4.7,0],[4.85,.45],[4.7,.95],[4.25,1.0],[4.1,.7],[4.1,0]].map(([r,y])=>new T.Vector2(r,y)),64),pearl);
    f.add(wall);
    const trim=new T.Mesh(new T.TorusGeometry(4.78,.16,8,72),new T.MeshStandardMaterial({color:hex('#f4cf7a'),roughness:.3,metalness:.25}));
    trim.rotation.x=Math.PI/2;trim.position.y=.98;f.add(trim);
    const step=new T.Mesh(new T.CylinderGeometry(5.5,5.7,.22,64),lilac);step.position.y=.11;f.add(step);
    const water=new T.Mesh(new T.CircleGeometry(4.15,56),new T.MeshStandardMaterial({color:hex('#5fd6d0'),emissive:hex('#27b8c8'),emissiveIntensity:.5,roughness:.15,transparent:true,opacity:.92}));
    water.rotation.x=-Math.PI/2;water.position.y=.72;f.add(water);state.water=water;
    const stem=new T.Mesh(new T.CylinderGeometry(.55,.95,1.5,24),lilac);stem.position.y=1.1;f.add(stem);
    const bowl=new T.Mesh(new T.SphereGeometry(1.35,28,16,0,Math.PI*2,0,Math.PI*.5),pearl);bowl.position.y=1.7;bowl.scale.y=.55;f.add(bowl);
    const shell=petalFan(11,Math.PI*1.45,1.5,1.9,'#f8b8da','#ff8fc6');shell.position.y=1.9;f.add(shell);
    const back=petalFan(9,Math.PI*1.2,1.1,1.5,'#d7b4f4','#b48cf2');back.position.set(0,2.05,-.35);back.scale.setScalar(.9);f.add(back);
    const pearlOrb=new T.Mesh(new T.SphereGeometry(.52,24,18),new T.MeshStandardMaterial({color:hex('#fff6fb'),emissive:hex('#ffd9ee'),emissiveIntensity:.9,roughness:.2}));
    pearlOrb.position.set(0,2.2,.25);f.add(pearlOrb);
    // Four small spouts spilling into the basin.
    for(let k=0;k<4;k++){
      const a=k/4*Math.PI*2+Math.PI/4;
      const spout=new T.Mesh(new T.SphereGeometry(.34,14,10),pearl);
      spout.position.set(Math.cos(a)*4.7,.95,Math.sin(a)*4.7);f.add(spout);
    }
    f.scale.setScalar(.55);
    group.add(f);
  }

  function buildGate(){
    const pad=seabedPads.find(p=>p.id==='entrance');
    const g=new T.Group();g.position.set(pad.x,deckHeight-.02,pad.z-1.2);g.name='Town entrance arch';
    const lilac=new T.MeshStandardMaterial({color:hex('#c3a4ee'),roughness:.4});
    const pearl=new T.MeshStandardMaterial({color:hex('#fbe3f0'),roughness:.35});
    for(const sx of [-1,1]){
      const pillar=new T.Mesh(new T.CylinderGeometry(.55,.72,4.2,16),lilac);pillar.position.set(sx*2.8,2.1,0);g.add(pillar);
      const cap=new T.Mesh(new T.SphereGeometry(.72,16,12),pearl);cap.position.set(sx*2.8,4.3,0);g.add(cap);
      const orb=new T.Mesh(new T.SphereGeometry(.4,16,12),new T.MeshStandardMaterial({color:hex('#fff4fa'),emissive:hex('#ffd0ea'),emissiveIntensity:.9}));orb.position.set(sx*2.8,5.2,0);g.add(orb);
    }
    const arch=new T.Mesh(new T.TorusGeometry(2.8,.5,12,40,Math.PI),pearl);arch.position.y=4.3;g.add(arch);
    const crest=petalFan(9,Math.PI*1.3,1.5,1.5,'#f6b4d8','#ff8fc6');crest.position.set(0,7.1,0);g.add(crest);
    group.add(g);
  }

  function buildScatter(){
    const rng=rngFrom(11);
    const place=(count,minDist,maxR)=>{
      const out=[];let tries=0;
      while(out.length<count&&tries<count*40){
        tries++;
        const x=(rng()*2-1)*maxR,z=(rng()*2-1)*(maxR*1.05)+6;
        if(onPathOrPlaza(x,z,.4)||walkDistance(x,z)<minDist||Math.hypot(x-pond.x,(z-pond.z)/.8)<pond.r+3||Math.hypot(x+75,(z-2.2)*1.15)<24||nearWater(x,z,2)||Math.hypot((x-lagoon.x)/(lagoon.rx+3),(z-lagoon.z)/(lagoon.rz+3))<1)continue;
        out.push([x,z]);
      }
      return out;
    };
    const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),col=new T.Color();
    // Faceted rocks.
    const rocks=place(60,6,62);
    const rockMesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.8,flatShading:true}),rocks.length);
    const rockTones=['#a9adb4','#9a9ea6','#b8b0a8','#8d9aa6','#a79fb0'].map(hex);
    rocks.forEach(([x,z],i)=>{
      const k=.4+rng()*.9;e.set((rng()-.5)*.4,rng()*6.28,(rng()-.5)*.4);q.setFromEuler(e);
      p.set(x,k*.3,z);s.set(k*(1+rng()*.8),k*(.55+rng()*.5),k*(1+rng()*.8));m.compose(p,q,s);rockMesh.setMatrixAt(i,m);
      rockMesh.setColorAt(i,col.copy(rockTones[Math.floor(rng()*rockTones.length)]).multiplyScalar((.9+rng()*.2)*.45));
    });
    // Branching coral: rounded stems with round tips.
    const coralTones=['#ff8fb4','#ff6fb8','#5fd9cb','#ffaa78','#b790ff'].map(hex);
    const clusters=place(16,6.5,60);
    const stems=[];
    clusters.forEach(([x,z])=>{
      const tone=coralTones[Math.floor(rng()*coralTones.length)],base=.7+rng()*1.3;
      const n=3+Math.floor(rng()*4);
      for(let k=0;k<n;k++){
        const a=rng()*6.28,lean=.18+rng()*.5,h=base*(.7+rng()*.8);
        stems.push({x:x+Math.cos(a)*.25,z:z+Math.sin(a)*.25,a,lean,h,tone});
        // A side branch on taller stems.
        if(h>1.1)stems.push({x:x+Math.cos(a)*.25+Math.sin(a)*lean*h*.45,z:z+Math.sin(a)*.25-Math.cos(a)*lean*h*.0,a:a+.9,lean:lean+.4,h:h*.5,tone,y:h*.6});
      }
    });
    const stemMesh=new T.InstancedMesh(new T.CylinderGeometry(.09,.17,1,7),new T.MeshStandardMaterial({roughness:.55}),stems.length);
    const tipMesh=new T.InstancedMesh(new T.SphereGeometry(.17,10,8),new T.MeshStandardMaterial({roughness:.4,emissive:hex('#ff7ab8'),emissiveIntensity:.12}),stems.length);
    stems.forEach((st,i)=>{
      e.set(Math.cos(st.a)*st.lean,0,-Math.sin(st.a)*st.lean);q.setFromEuler(e);
      const y0=st.y||0;
      p.set(st.x,y0+st.h/2*Math.cos(st.lean),st.z);s.set(1,st.h,1);m.compose(p,q,s);stemMesh.setMatrixAt(i,m);
      stemMesh.setColorAt(i,st.tone);
      const tip=new T.Vector3(0,st.h/2,0).applyQuaternion(q).add(p);
      m.compose(tip,new T.Quaternion(),new T.Vector3(1.15,1.15,1.15));tipMesh.setMatrixAt(i,m);tipMesh.setColorAt(i,col.copy(st.tone).lerp(hex('#fff0f6'),.35));
    });
    group.add(stemMesh,tipMesh);
    // Kelp: tall, thin and swaying.
    const kelpPts=place(0,6,64);
    const kelp=new T.InstancedMesh(new T.CylinderGeometry(.05,.16,1,6,6),new T.MeshStandardMaterial({color:hex('#4aa87a'),roughness:.7}),kelpPts.length);
    kelp.userData.items=kelpPts.map(([x,z])=>({x,z,h:2+rng()*3.2,ph:rng()*6.28}));
    state.kelp=kelp;group.add(kelp);
    // Crystals near the plaza and the homes, like the glowing ones in the art.
    const crystals=place(40,6,36);
    const cMesh=new T.InstancedMesh(new T.ConeGeometry(.28,1,6),new T.MeshStandardMaterial({color:hex('#9fe7ff'),emissive:hex('#5fd0ff'),emissiveIntensity:.55,roughness:.2,flatShading:true}),crystals.length);
    crystals.forEach(([x,z],i)=>{
      const h=.6+rng()*1.5;e.set((rng()-.5)*.5,rng()*6,(rng()-.5)*.5);q.setFromEuler(e);p.set(x,h/2,z);s.set(1,h,1);m.compose(p,q,s);cMesh.setMatrixAt(i,m);
      cMesh.setColorAt(i,col.copy(rng()<.5?hex('#9fe7ff'):hex('#e0b0ff')));
    });
    // (the loose cone crystals read as random spikes in the meadow, so they are not added; the crystal-cluster props remain)
    // Retired decorative meadow plants.
    // Drifting sparkle motes over the whole town.
    const motes=new Float32Array(240*3);
    for(let i=0;i<240;i++){motes[i*3]=(rng()*2-1)*55;motes[i*3+1]=.6+rng()*7;motes[i*3+2]=(rng()*2-1)*58+6;}
    const mg=new T.BufferGeometry();mg.setAttribute('position',new T.BufferAttribute(motes,3));
    const sparkle=new T.Points(mg,new T.PointsMaterial({map:(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.5,'rgba(255,255,255,.6)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c);})(),color:hex('#e8fbff'),size:.34,transparent:true,opacity:.8,depthWrite:false}));
    sparkle.frustumCulled=false;group.add(sparkle);state.sparkle=sparkle;
  }


  // Joyce's animated props: blossom trees, crystal clusters, cloud jellyfish and drifting pastel clouds.
  // prop-motion.js moves them from the model's own _MOTION data. Each is scaled to a height in metres.
  async function placeProp(file,{x,z,height,y=0,yaw=0,drift,dim=1}){
    try{
      const {scene:source}=await settlementAssets.load('./environment/props/'+file);
      const model=source.clone(true);
      const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());
      const fit=/tree/.test(name)?.7:name==='apple_bush'||name==='bush'?.55:name==='small_rocks'?.7:1;
        const k=height*fit/Math.max(size.y,1e-6);
      const holder=new T.Group();
      model.scale.setScalar(k);
      model.position.set(-(box.min.x+box.max.x)/2*k,-box.min.y*k,-(box.min.z+box.max.z)/2*k);
      holder.name=file;holder.add(model);holder.position.set(x,y,z);holder.rotation.y=yaw;
      state.props.push(animateProps(model));
      if(dim!==1)model.traverse(o=>{if(o.isMesh&&o.material?.color)o.material.color.multiplyScalar(dim);});
      if(drift)state.drifters.push({holder,...drift,x,z,y});
      group.add(holder);
    }catch(e){/* a missing prop is skipped */}
  }
  // Joyce's hand-modelled neighbour homes, one per lot (front is +Z in each model).
  const NEIGHBOUR_MODELS={'house-lot1':'Lot1_RoseMushroom.glb','house-lot4':'Lot4_Lakeside.glb','house-lot5':'Lot5_MossHollow.glb','house-lot6':'Lot6_Tower.glb','house-lot7':'Lot7_Bakehouse.glb','house-lot8':'Lot8_LongFarmhouse.glb'};
  // A modelled home is solid along its real outline (an oriented box from its walls), not the small round stand-in.
  function solidFromModel(home,building){
    const b=new T.Box3();home.updateMatrixWorld(true);
    const inv=new T.Matrix4().copy(home.matrixWorld).invert(),v=new T.Vector3();
    // walls only: ignore roof eaves (above 2.2 m) and garden bits below the floor
    home.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.attributes.position;const m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);
      for(let i=0;i<pos.count;i+=3){v.fromBufferAttribute(pos,i).applyMatrix4(m);if(v.y>.6&&v.y<2.2)b.expandByPoint(v);}});
    if(b.isEmpty())return;
    const c=Math.cos(building.yaw),sn=Math.sin(building.yaw);
    townSolids.boxes.push({x:seabedFrame.x+building.x,z:seabedFrame.z+building.z,c,s:sn,x0:b.min.x+.1,x1:b.max.x-.1,z0:b.min.z+.1,z1:b.max.z-.1,id:building.id});
    const round=seabedSolidsWorld.find(o=>o.id==='cottage-'+building.id.replace('house-',''));if(round)round.r=0;
  }
  function buildSettlement(){
    // The neighbours' homes are built from pieces by the house kit, one style card per lot.
    let npc=0;
    villageBuildings.forEach((building,i)=>{
      if(playerLotIds.includes(building.id))return;
      const house=buildHouse(NPC_HOME_STYLES[npc++%NPC_HOME_STYLES.length]);
      house.position.set(building.x,groundHeight(building.x,building.z)-.05,building.z);house.rotation.y=building.yaw;
      house.userData.propertyId=building.id;group.add(house);
      // Lot 4 and Lot 6 have hand-modelled homes. The kit house stands in until the model arrives, and stays if it cannot load.
      const model=NEIGHBOUR_MODELS[building.id];
      if(model)settlementAssets.load('./environment/props/'+model).then(({scene})=>{
        const home=scene.clone(true);
        home.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});home.position.copy(house.position);home.rotation.y=building.yaw;home.userData.propertyId=building.id;
        group.add(home);house.removeFromParent();solidFromModel(home,building);
      }).catch(()=>{});
    });
    // Joyce's Grand Entrance: the flowering stone arch over the south road where the dirt road becomes the town's paved path.
    // The arch is open to walk through; its two pillars and side walls are solid.
    {const gx=0,gz=56.5;
      settlementAssets.load('./environment/props/Grand_Entrance.glb').then(({scene})=>{
        const gate=scene.clone(true);gate.name='Grand Entrance';
        gate.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
        // scaled down to a cozy village gate: about three times the player's height, the opening just wider than the road
        const k=.6;gate.scale.setScalar(k);
        gate.position.set(gx,groundHeight(gx,gz)-.03,gz);group.add(gate);
        // Joyce's Stone Fence V2 runs out from both sides of the arch at the same 60% scale: wall, pillar, wall, pillar, wall, blossom pillar at the end.
        const half=11.74*k/2,seg=4*k;
        const pieces=[];for(const side of [-1,1]){let x=half;
          const add=(file,len)=>{pieces.push([file,side*(x+len/2),len]);x+=len;};
          add('Fence_Blossom_4m',seg);add('Fence_Pillar',.92*k);add('Fence_Straight_4m',seg);add('Fence_Pillar',.92*k);add('Fence_Blossom_4m',seg);add('Fence_Pillar_Blossom',1.16*k);}
        const fenceParts={};
        for(const [file,x,len] of pieces){
          (fenceParts[file]||=settlementAssets.load('./environment/fence/'+file+'.glb')).then(({scene:src})=>{
            const p=src.clone(true);p.scale.setScalar(k);p.position.set(gx+x,groundHeight(gx+x,gz)-.02,gz);
            p.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});group.add(p);
          }).catch(()=>{});
          const hw=/Pillar/.test(file)?.46*k:len/2,hd=(/Pillar/.test(file)?.46:.345)*k;
          townSolids.boxes.push({x:seabedFrame.x+gx+x,z:seabedFrame.z+gz,c:1,s:0,x0:-hw,x1:hw,z0:-hd,z1:hd,id:'gate-fence'});
        }
        for(const [x0,x1] of [[-5.9*k,-2.15*k],[2.15*k,5.9*k]])townSolids.boxes.push({x:seabedFrame.x+gx,z:seabedFrame.z+gz,c:1,s:0,x0,x1,z0:-.9*k,z1:.9*k,id:'grand-entrance'});
      }).catch(()=>{});}
    // The old town buildings (boutique, tavern, market stalls) were retired by the town kit: not loaded at all, so they never
    // download or pop up in the plaza before the kit hides them.
    for(const building of []){
      const {x,z}=building;
      const holder=stream.add(building.file,{
        ...building,y:groundHeight(x,z),
        yaw:building.yaw??Math.atan2(-x,-z)
      });
      holder.userData.propertyId=building.id;
    }
    const gardens=new T.Group();
    gardens.name='Cottage kitchen gardens and plaza planters';
    const soil=new T.MeshStandardMaterial({color:'#77523d',roughness:1});
    const wood=new T.MeshStandardMaterial({color:'#bd8b60',roughness:.93});
    const foliage=new T.MeshStandardMaterial({color:'#699866',roughness:.92});
    const blossom=new T.MeshStandardMaterial({color:'#f6b3bd',roughness:.88});
    const box=new T.BoxGeometry(1,1,1);
    const pebble=new T.IcosahedronGeometry(1,0);
    for(const {x,z} of [...villageBuildings.map(b=>({x:b.x-2.2,z:b.z+Math.sign(Math.cos(b.yaw))*3.8})),{x:-8,z:5},{x:8,z:5}]){
      const y=groundHeight(x,z);
      const bed=new T.Mesh(box,wood);
      bed.scale.set(2.5,.24,1.25);bed.position.set(x,y+.12,z);gardens.add(bed);
      const earth=new T.Mesh(box,soil);
      earth.scale.set(2.32,.06,1.07);earth.position.set(x,y+.25,z);gardens.add(earth);
      for(let i=0;i<8;i++){
        const plant=new T.Mesh(pebble,i%3===0?blossom:foliage);
        plant.position.set(x+(i%4-1.5)*.51,y+.43,z+(i<4?-.26:.26));
        plant.scale.set(.14,.16,.14);gardens.add(plant);
      }
    }
    group.add(gardens);
    decorateSettlement();
  }

  function decorateSettlement(){
    const decor=new T.Group();
    decor.name='Small settlement decorations';
    const clay=new T.MeshStandardMaterial({color:'#bd806e',roughness:.9});
    const leaves=new T.MeshStandardMaterial({color:'#7aa575',roughness:.95});
    const flowers=new T.MeshStandardMaterial({color:'#f6c6dc',roughness:.85});
    const timber=new T.MeshStandardMaterial({color:'#8f6149',roughness:.94});
    const trim=new T.MeshStandardMaterial({color:'#c6a07b',roughness:.85});
    const glow=new T.MeshStandardMaterial({color:'#ffde9a',emissive:'#ffba64',emissiveIntensity:.65});
    const pot=new T.CylinderGeometry(.26,.18,.33,8);
    const sprig=new T.IcosahedronGeometry(1,0);
    const box=new T.BoxGeometry(1,1,1);
    const barrel=new T.CylinderGeometry(.25,.22,.58,10);
    const band=new T.CylinderGeometry(.253,.253,.05,10);
    function piece(geometry,material,x,y,z,sx=1,sy=1,sz=1){
      const mesh=new T.Mesh(geometry,material);
      mesh.position.set(x,y,z);
      mesh.scale.set(sx,sy,sz);
      decor.add(mesh);
    }

    const pots=villageBuildings.map(({x,z,yaw})=>[x+1.5,z+Math.sign(Math.cos(yaw))*3.65]);
    pots.push([-6,5.8],[6,5.8],[-10,-6.4],[9,-7.4]);
    for(const [x,z] of pots){
      const y=groundHeight(x,z);
      piece(pot,clay,x,y+.17,z);
      piece(sprig,leaves,x,y+.35,z,.23,.18,.22);
      piece(sprig,flowers,x-.09,y+.49,z,.09,.10,.09);
      piece(sprig,flowers,x+.09,y+.54,z,.11,.11,.10);
    }
    for(const [x,z] of [[-50.1,3.55],[-38.1,7.65],[-10,2],[10,2]]){
      const y=groundHeight(x,z);
      piece(box,timber,x,y+.49,z,.09,.98,.09);
      piece(box,trim,x,y+.94,z,.28,.07,.28);
      piece(box,glow,x,y+1.12,z,.20,.30,.20);
      piece(box,timber,x,y+1.30,z,.29,.08,.29);
    }
    for(const [x,z] of [[-9,-6.7],[8.1,-7.3]]){
      const y=groundHeight(x,z);
      piece(barrel,timber,x,y+.29,z);
      piece(band,trim,x,y+.18,z);
      piece(band,trim,x,y+.45,z);
    }
    group.add(decor);
  }

  // The forest kit: pines, round trees, apple bushes, benches and signposts, each cloned from one download.
  async function buildKit(){
    try{
      const {scene:kit}=await loadReefModel('./environment/props/forest-kit.glb');
      const byName={};kit.traverse(o=>{if(o.name&&!byName[o.name])byName[o.name]=o;});
      const berryBush=createBerryBush();
      const put=(name,x,z,height,yaw=0)=>{
        if(/tree|bush/i.test(name))return;
        if(/tree|bush|rocks/.test(name)&&nearHouse(x,z,.6))return;
        const src=name==='apple_bush'?berryBush:byName[name];if(!src)return;
        const m=src.clone(true);m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.set(1,1,1);m.updateMatrixWorld(true);
        const box=new T.Box3().setFromObject(m),size=box.getSize(new T.Vector3());
        const k=height/Math.max(size.y,1e-6);
        m.scale.setScalar(k);
        m.position.set(-(box.min.x+box.max.x)/2*k,-box.min.y*k,-(box.min.z+box.max.z)/2*k);
        if(name!=='apple_bush')paintProp(m);
        const holder=new T.Group();holder.name=name;holder.add(m);holder.position.set(x,groundHeight(x,z),z);holder.rotation.y=yaw;group.add(holder);
      };
      const props=[
        ['round_tree',-72,-15,4.1],['round_tree',-59,-25,3.6],['pine_tree',-81,-41,4.8],
        ['round_tree',-58,-44,4.5],['apple_bush',-72,-28,1.2],['apple_bush',-60,-38,1.1],
        ['round_tree',-51,18,4.3],['round_tree',-38,-2,3.8],['bush',-48,-1,1.25],
        ['small_rocks',-47,11,1],['small_rocks',-41,0,1],
        ['round_tree',-11,-12,4.5],['round_tree',12,-7,4.1],['round_tree',12,11,4.8],
        ['apple_bush',-12,9,1.3],['apple_bush',9,-11,1.25]
      ];
      for(const prop of props)put(...prop);
    }catch(e){/* the kit is optional */}
  }

  function buildGrassTufts(){
    const rng=rngFrom(163);
    // One clump: a fan of curved blades, dark at the root and bright at the tip.
    const pos=[],col=[],nor=[];
    const root=hex('#2c7444'),mid=hex('#4fa857'),tip=hex('#a6d868');
    const blades=8,SEG=4;
    const push=(x,y,z,color)=>{pos.push(x,y,z);col.push(color.r,color.g,color.b);nor.push(0,1,0);};
    const shadeAt=t=>t<.5?root.clone().lerp(mid,t*2):mid.clone().lerp(tip,(t-.5)*2);
    for(let b=0;b<blades;b++){
      const a=b/blades*Math.PI*2+rng()*.7,reach=.01+rng()*.05;
      const h=.075+rng()*.09,w=.05+rng()*.022,lean=.03+rng()*.05;   // wide blades: soft rounded grass, not thin spikes
      const cx=Math.cos(a)*reach,cz=Math.sin(a)*reach,dx=Math.cos(a),dz=Math.sin(a);
      const px=-dz,pz=dx;
      // one blade is a curved ribbon whose width follows a half circle, so the tip is round
      const ring=[];
      for(let k=0;k<=SEG;k++){
        const t=k/SEG,half=w*Math.sqrt(Math.max(0,1-Math.pow(t,2.6)))*(.55+.45*(1-t)),bend=lean*t*t*2;
        ring.push([cx+dx*bend,h*t,cz+dz*bend,px*half,pz*half,shadeAt(t)]);
      }
      for(let k=0;k<SEG;k++){
        const A=ring[k],B=ring[k+1];
        push(A[0]-A[3],A[1],A[2]-A[4],A[5]);push(A[0]+A[3],A[1],A[2]+A[4],A[5]);push(B[0]-B[3],B[1],B[2]-B[4],B[5]);
        push(A[0]+A[3],A[1],A[2]+A[4],A[5]);push(B[0]+B[3],B[1],B[2]+B[4],B[5]);push(B[0]-B[3],B[1],B[2]-B[4],B[5]);
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));
    geometry.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
    const uniforms={time:{value:0}};
    const material=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.92,vertexColors:true});
    material.onBeforeCompile=shader=>{
      shader.uniforms.time=uniforms.time;
      // light every blade as if it faced up, so the back of a blade is never dark
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n  normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);');
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nuniform float time;')
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          vec4 gw=instanceMatrix*vec4(transformed,1.);
          float sway=sin(time*1.6+gw.x*.55+gw.z*.43)*.5+sin(time*2.3+gw.z*.9)*.25;
          float lift=transformed.y*transformed.y*4.;
          transformed.x+=sway*.05*lift;transformed.z+=sway*.03*lift;`);
    };
    // The grass follows you: a disc of clumps around the player, re-seeded from fixed per-cell hashes as you walk,
    // so each clump always grows in the same spot and nothing seems to swim.
    const limit=12000,RADIUS=19,CELL=.8;
    const grass=new T.InstancedMesh(geometry,material,limit);
    grass.frustumCulled=false;
    grass.name='Meadow grass follow';
    grass.onBeforeRender=()=>{uniforms.time.value=performance.now()/1000;};
    const tuft=new T.Object3D();
    const shades=['#9ad47a','#6fb85c','#b9d97a','#5aa855','#c4de86','#82c768','#4f9a55'].map(hex);
    const hash=(a,b,k)=>{let h=(a*374761393+b*668265263+k*2147483647)|0;h=(h^(h>>>13))*1274126177|0;return ((h^(h>>>16))>>>0)/4294967296;};
    // Wild flowers and clover from the Stylized Nature kit, sized against the player (about 1.3 tall):
    // flowers reach roughly knee height, clover sits a hand above the ground.
    const extras=[];
    const addExtra=(file,height,limit,pick)=>loadReefModel('./environment/nature/'+file+'.glb').then(({scene:src})=>{
      src.updateMatrixWorld(true);
      let mesh=null;src.traverse(o=>{if(o.isMesh&&!mesh)mesh=o;});
      if(!mesh)return;
      const geo=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
      geo.computeBoundingBox();
      const bb=geo.boundingBox,k=height/Math.max(bb.max.y-bb.min.y,1e-6);
      geo.translate(-(bb.min.x+bb.max.x)/2,-bb.min.y,-(bb.min.z+bb.max.z)/2);
      geo.scale(k,k,k);
      const im=new T.InstancedMesh(geo,mesh.material,limit);
      im.frustumCulled=false;im.count=0;im.name='Meadow '+file;
      group.add(im);
      extras.push({im,limit,pick});
      cx=1e9;
    }).catch(()=>{});
    let cx=1e9,cz=1e9;
    const reseed=(px,pz)=>{
      cx=px;cz=pz;
      const ci=Math.round(px/CELL),cj=Math.round(pz/CELL),span=Math.ceil(RADIUS/CELL);
      let count=0;
      for(let di=-span;di<=span&&count<limit;di++)for(let dj=-span;dj<=span&&count<limit;dj++){
        const ix=ci+di,iz=cj+dj;
        const mx=(ix+.5)*CELL,mz=(iz+.5)*CELL;
        const dist=Math.hypot(mx-px,mz-pz);
        if(dist>RADIUS)continue;
        if(onPathOrPlaza(mx,mz,.5)||grassWalkDistance(mx,mz)<-.2||nearWater(mx,mz,.2)||Math.hypot(mx-pond.x,mz-pond.z)<pond.r+.8||
          Math.hypot((mx-lagoon.x)/(lagoon.rx+1.5),(mz-lagoon.z)/(lagoon.rz+1.5))<1)continue;
        if(snowAt(mx,mz)>.2)continue;
        const fade=1-T.MathUtils.smoothstep(dist,RADIUS-8,RADIUS);
        // fewer tufts, gathered in loose patches with open lawn between them
        const keep=.14+.4*hash(Math.floor(ix/6),Math.floor(iz/6),77)+.16*hash(Math.floor(ix/2),Math.floor(iz/2),78);
        for(let k=0;k<4&&count<limit;k++){
          if(hash(ix,iz,k+9)>keep)continue;
          const x=mx+(hash(ix,iz,k*3+1)-.5)*CELL,z=mz+(hash(ix,iz,k*3+2)-.5)*CELL;
          tuft.position.set(x,groundHeight(x,z)-.01,z);
          tuft.rotation.y=hash(ix,iz,k*3+3)*Math.PI*2;
          tuft.scale.setScalar((.7+hash(ix,iz,k+20)*.55)*Math.max(fade,.001));
          tuft.updateMatrix();
          grass.setMatrixAt(count,tuft.matrix);
          grass.setColorAt(count++,shades[Math.floor(hash(ix,iz,k+30)*shades.length)]);
        }
      }
      // scatter flowers and clover on a coarser, separate hash so they bloom in drifts
      const counts=extras.map(()=>0);
      if(extras.length){
        for(let di=-span;di<=span;di++)for(let dj=-span;dj<=span;dj++){
          const ix=ci+di,iz=cj+dj;
          const mx=(ix+.5)*CELL,mz=(iz+.5)*CELL,dist=Math.hypot(mx-px,mz-pz);
          if(dist>RADIUS)continue;
          if(hash(ix,iz,50)<.4)continue;
          if(onPathOrPlaza(mx,mz,.5)||grassWalkDistance(mx,mz)<-.2||nearWater(mx,mz,.2)||Math.hypot(mx-pond.x,mz-pond.z)<pond.r+.8||
            Math.hypot((mx-lagoon.x)/(lagoon.rx+1.5),(mz-lagoon.z)/(lagoon.rz+1.5))<1||snowAt(mx,mz)>.2)continue;
          const cluster=hash(Math.floor(ix/6),Math.floor(iz/6),60)>.4;
          const r=hash(ix,iz,51);
          const fade=1-T.MathUtils.smoothstep(dist,RADIUS-8,RADIUS);
          extras.forEach((e,n)=>{
            if(counts[n]>=e.limit||!e.pick(cluster,r))return;
            const x=mx+(hash(ix,iz,52)-.5)*CELL,z=mz+(hash(ix,iz,53)-.5)*CELL;
            tuft.position.set(x,groundHeight(x,z)-.005,z);
            tuft.rotation.y=hash(ix,iz,54)*Math.PI*2;
            tuft.scale.setScalar((.75+hash(ix,iz,55)*.55)*Math.max(fade,.001));
            tuft.updateMatrix();
            e.im.setMatrixAt(counts[n]++,tuft.matrix);
          });
        }
        extras.forEach((e,n)=>{e.im.count=counts[n];e.im.instanceMatrix.needsUpdate=true;});
      }
      grass.count=count;
      grass.instanceMatrix.needsUpdate=true;
      if(grass.instanceColor)grass.instanceColor.needsUpdate=true;
    };
    grass.userData.update=(px,pz)=>{if(Math.hypot(px-cx,pz-cz)>3.5)reseed(px,pz);};
    grass.userData.refresh=()=>{cx=1e9;};
    group.add(grass);
    state.grassFollow=grass;
  }

  function buildSky(){
    // Retired underwater sky jellyfish: meadow uses pastel clouds only.
    placeClouds(28);
  }

  // The meadow itself is cheap and also lies round the Homebase, so it is built at once; the rest waits until she leaves.
  const loadGround=()=>{if(state.ground)return;state.ground=true;if(!OLD_LAYOUT)return;buildGround(); // cleared map: the biome map replaces the old ground
  buildGrassTufts();state.water=buildWorldWater(T,group,hex,groundHeight);state.stream=buildVillageStream(T,group,groundHeight);state.paths=buildPaths(T,group,groundHeight);state.boardwalk=buildBoardwalks(T,group,groundHeight);state.forests=buildForests(group,groundHeight);state.events=buildEventsArea(T,group,groundHeight);buildBusStops(T,group,groundHeight);state.farmZone=buildFarmZone(T,group,groundHeight);buildSeaCreatures(T,group).then(a=>{state.sea=a;}).catch(()=>{});buildAnimals(T,group,groundHeight).then(a=>{state.animals=a;}).catch(()=>{});buildPondLife(T,group,groundHeight).then(a=>{state.pondLife=a;}).catch(e=>console.warn('pond life',e));buildWorldNature(T,group,groundHeight).catch(()=>{});};
  // A whole sky of pastel clouds. The model is read once and cloned, so the clouds share a single download.
  async function placeClouds(count){
    try{
      const {scene:src}=await loadReefModel('./environment/props/pastel-clouds.glb');
      const box=new T.Box3().setFromObject(src),size=box.getSize(new T.Vector3());
      const materials=new Map();
      src.traverse(object=>{
        if(!object.isMesh)return;
        const original=object.material;
        if(!materials.has(original)){
          materials.set(original,new T.MeshLambertMaterial({
            map:original.map,color:original.color,side:T.FrontSide
          }));
        }
        object.material=materials.get(original);
        object.castShadow=false;
        object.receiveShadow=false;
      });
      const rng=rngFrom(91);
      for(let i=0;i<count;i++){
        const model=src.clone(true);
        const a=rng()*Math.PI*2,d=20+Math.sqrt(rng())*83;
        const x=i===0?-9:i===1?-62:Math.cos(a)*d-26;
        const z=i<2?-30:Math.sin(a)*d*.85;
        const y=11+rng()*12,w=9+rng()*11;
        const k=w/Math.max(size.x,size.z,1e-6);
        const holder=new T.Group();
        model.scale.setScalar(k);
        model.position.set(-(box.min.x+box.max.x)/2*k,-box.min.y*k,-(box.min.z+box.max.z)/2*k);
        holder.name='Pastel cloud';holder.visible=false;holder.add(model);holder.position.set(x,y,z);holder.rotation.y=rng()*6.28;
        state.drifters.push({holder,r:5+rng()*9,speed:.008+rng()*.014,phase:rng()*6.28,bob:.5+rng()*.8,x,z,y});
        group.add(holder);
      }
    }catch(e){/* clouds are optional */}
  }

  const load=()=>{
    if(state.ready)return state.ready;
    state.loaded=true;
    loadGround();
    if(!OLD_LAYOUT){buildSky();state.gather=buildGather(group,walkHeight,{fishingOnly:true});state.hub=loadHub(scene,seabedFrame,settlementAssets.load,(x,z)=>walkHeight(x-seabedFrame.x,z-seabedFrame.z));
      addNeighborHomes(scene,state.hub.root,settlementAssets.load,walkHeight).catch(e=>console.warn('North Loop cottages unavailable',e));
      state.hub.ready.then(()=>addBlossomTrees(scene,state.hub.root,settlementAssets.load,walkHeight))
        .catch(e=>console.warn('Orchard blossoms unavailable',e));
      state.hub.ready.then(()=>addPlazaLandscaping(scene,state.hub.root,settlementAssets.load,walkHeight)).then(root=>{state.plazaLandscaping=root;})
        .catch(e=>console.warn('Plaza landscaping unavailable',e));
      state.festival=loadFestival(scene,seabedFrame,settlementAssets.load,worldFloorAt,worldReady,root=>state.hub.glow.subtree(root,'festival'));state.ready=state.hub.ready.catch(e=>console.error('hub',e));return state.ready;} // cleared map: Joyce's Hub V18 instead of the old town, settlement and forest
    buildFountain();
    // the old park and market kitchen are retired (the town kit replaced them), so they are not built or animated
    state.gather=buildGather(group,groundHeight);
    state.stoveFx=buildStoveFx(group,seabedFrame);
    buildSettlement();
    state.ready=Promise.all([buildBridge(),buildKit()])
      .then(()=>buildForestSettlement(group,stream,groundHeight))
      .then(forest=>{state.forest=forest;buildSky();for(const ms of [0,4000,12000])setTimeout(()=>replaceOldTrees(T,group,groundHeight).catch(()=>{}),ms);return forest;})
      .catch(error=>{console.error('Unable to finish forest settlement',error);});
    return state.ready;
  };

  const tmpM=new T.Matrix4(),tmpQ=new T.Quaternion(),tmpE=new T.Euler(),tmpP=new T.Vector3(),tmpS=new T.Vector3();
  return {
    setNightGlow(q){state.ambientNight=q>.56;state.hub?.glow.setNight(q);},
    disposeAmbientWildlife(){state.disposed=true;state.ambientWildlife?.dispose();},
    ensureLoaded:load,
    ensureGround:loadGround,
    // The player's own lot id and a test for 'something is built here'; grass stays off built ground only.
    setGrassLot(id,blocker){ownId=id;grassBlocker=blocker;this.refreshGrass();},
    refreshGrass(){const g=state.grassFollow;if(g)g.userData.refresh();},
    group,
    tick(time,px,pz){
      if(state.hub){const dt=Math.min(.1,time-(state.hubTime??time));state.hubTime=time;state.hub.update(dt,{x:px,z:pz});if(time-(state.landscapeUpdate??-1)>.40){state.landscapeUpdate=time;state.plazaLandscaping?.userData.update(px,pz);}state.festival?.update(dt);state.nature?.update(time,px-seabedFrame.x,pz-seabedFrame.z,nightNow());state.orchard?.update(time,px-seabedFrame.x,pz-seabedFrame.z);}
      state.water?.userData.update?.(time);state.stream?.userData.update?.(time);tickWater(time);
      state.events?.update(time,px-seabedFrame.x,pz-seabedFrame.z);
      natureLod.update(px-seabedFrame.x,pz-seabedFrame.z,time);
      state.animals?.update(time,px-seabedFrame.x,pz-seabedFrame.z);
      state.pondLife?.update(time,px-seabedFrame.x,pz-seabedFrame.z);
      state.sea?.update(time,px-seabedFrame.x,pz-seabedFrame.z);
      state.ambientWildlife?.update(time,px-seabedFrame.x,pz-seabedFrame.z,nightNow()||Boolean(state.ambientNight));
      state.beachCluster?.userData.update(time,px-seabedFrame.x,pz-seabedFrame.z);
      state.farmZone?.update(time,px-seabedFrame.x,pz-seabedFrame.z);
      state.park?.update(time);
      state.kitchen?.update(time);
      state.stoveFx?.update(time,px-seabedFrame.x,pz-seabedFrame.z);
      state.gather?.update(time,px-seabedFrame.x,pz-seabedFrame.z);
      state.grassFollow?.userData.update(px-seabedFrame.x,pz-seabedFrame.z);
      if(!state.loaded)return;
      for(const p of state.props)p.update(time);
      for(const d of state.drifters){const a=d.phase+time*d.speed*6.28;d.holder.position.set(d.x+Math.cos(a)*d.r,d.y+Math.sin(time*.4+d.phase)*d.bob,d.z+Math.sin(a)*d.r*.7);}
      if(state.forest){stream.update(px,pz);state.forest.waterTimeUpdate(time);}
      const lw=state.forest?null:state.lagoonWave;
      if(lw){
        const arr=lw.geo.attributes.position.array,base=lw.base;
        for(let i=0;i<arr.length;i+=3){const x=base[i],z=base[i+2];arr[i+1]=lagoon.y+Math.sin(x*1.4+time*1.5)*.035+Math.sin(z*1.9-time*1.2+x*.5)*.03+Math.sin((x+z)*.8+time*.8)*.02;}
        lw.geo.attributes.position.needsUpdate=true;lw.geo.computeVertexNormals();
        lw.ripples.offset.set(time*.017,time*.026);
      }
      if(state.pond)state.pond.material.emissiveIntensity=.4+Math.sin(time*1.3)*.12;
      if(state.water)state.water.material.emissiveIntensity=.45+Math.sin(time*1.6)*.12;
      if(state.sparkle)state.sparkle.position.y=Math.sin(time*.35)*.25;
      const kelp=state.kelp;
      if(kelp){
        const items=kelp.userData.items;
        for(let i=0;i<items.length;i++){
          const it=items[i],sway=Math.sin(time*.9+it.ph)*.16;
          tmpE.set(sway,0,Math.cos(time*.7+it.ph)*.14);tmpQ.setFromEuler(tmpE);
          tmpP.set(it.x,it.h/2*Math.cos(sway),it.z);tmpS.set(1,it.h,1);
          tmpM.compose(tmpP,tmpQ,tmpS);kelp.setMatrixAt(i,tmpM);
        }
        kelp.instanceMatrix.needsUpdate=true;
      }
    },
    hideBuildLotCottage(propertyId,x,z,half,hidden=true){
      for(const prop of group.children){
        if(!hidden){
          if(buildLotVisibility.has(prop)){
            prop.visible=buildLotVisibility.get(prop);
            buildLotVisibility.delete(prop);
          }
          continue;
        }
        const vegetation=['pine_tree','round_tree','apple_bush','bush','small_rocks'].includes(prop.name)&&
          Math.abs(group.position.x+prop.position.x-x)<half+.2&&
          Math.abs(group.position.z+prop.position.z-z)<half+.2;
        if(prop.userData.propertyId!==propertyId&&!vegetation)continue;
        if(!buildLotVisibility.has(prop))buildLotVisibility.set(prop,prop.visible);
        prop.visible=false;
      }
    },
    setViewHeight(){},
    get loaded(){return state.loaded;}
  };
}
