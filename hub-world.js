import {createPlazaGlow} from './sunpetal-plaza-glow.mjs';
// Joyce's Sunpetal Hub V18: the village built in her Blender review scene (Hub_V17_Review + V18 landscaping),
// placed on the cleared map with its centre on the Everlasting Bloom. Hub coordinates are local metres,
// x east and z south, the same axes as the game, so the hub only needs moving to the Bloom, never turning.
import * as T from './vendor/three.module.min.js';
import { HUB, HUB_HEIGHTS, HUB_BRIDGES, HUB_SOLIDS, HUB_PADS } from './hub-layout.js';

// Her Player Home V6 stands on the west pad past the street arch, front door facing south to the north loop road.
// Its door (her ENTRY_TRIGGER, local -0.8, 2.75) is the way into the player's room. The east pad is the Build Mode lot.
export const HUB_HOME={x:HUB_PADS.home.c[0],z:HUB_PADS.home.c[1],y:HUB_PADS.home.y,yaw:0,door:{x:HUB_PADS.home.c[0]-.8,z:HUB_PADS.home.c[1]+2.75}};
export const HUB_LOT={x:HUB_PADS.lot.c[0],z:HUB_PADS.lot.c[1],y:HUB_PADS.lot.y};
// Walls either side of the door from her collision.json, plus a blocker behind the doorway so the shell cannot be walked into.
const HOME_WALLS=[[-2.56,-1.30,-2.22,1.40],[-.30,2.56,-2.22,1.40],[-1.30,-.30,-2.22,1.15]];

const {x0,z0,nx,nz}=HUB;
const x1=x0+nx-1,z1=z0+nz-1;
const smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
const at=(i,j)=>HUB_HEIGHTS[Math.min(nz-1,Math.max(0,j))*nx+Math.min(nx-1,Math.max(0,i))];

// Height of her terrain, triangulated the way Blender built it (diagonal from (x,z) to (x+1,z+1)).
export function hubTerrain(lx,lz){
  const gx=Math.min(x1-1e-6,Math.max(x0,lx))-x0,gz=Math.min(z1-1e-6,Math.max(z0,lz))-z0;
  const i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j;
  const h00=at(i,j),h10=at(i+1,j),h01=at(i,j+1),h11=at(i+1,j+1);
  return fx>=fz?h00+(h10-h00)*fx+(h11-h10)*fz:h00+(h11-h01)*fx+(h01-h00)*fz;
}
export const inHub=(lx,lz)=>lx>=x0&&lx<=x1&&lz>=z0&&lz<=z1;
const outside=(lx,lz)=>Math.hypot(Math.max(0,x0-lx,lx-x1),Math.max(0,z0-lz,lz-z1));

// The two footbridges over her river: walkers stand on the deck, never in the water under it.
function bridgeTop(lx,lz){
  for(const [bx,bz,hl,hw,yaw,top] of HUB_BRIDGES){
    const dx=lx-bx,dz=lz-bz,c=Math.cos(yaw),s=Math.sin(yaw);
    if(Math.abs(dx*c-dz*s)<=hl&&Math.abs(dx*s+dz*c)<=hw)return top;
  }
  return null;
}

// Where she walks: her terrain inside the hub, then easing back to the meadow over 14 m outside it.
export function hubWalkHeight(lx,lz,base){
  const d=outside(lx,lz);
  if(d===0){const b=bridgeTop(lx,lz);return b!==null?b:hubTerrain(lx,lz);}
  return T.MathUtils.lerp(hubTerrain(lx,lz),base(lx,lz),smooth(0,14,d));
}
// The game's own grass sits a little under her terrain inside the hub so only her ground shows.
export function hubGroundUnder(lx,lz,base){
  return hubWalkHeight(lx,lz,base)-.25*(1-smooth(0,1.5,outside(lx,lz)));
}

// Collision boxes from her draft proxies, in world space for the walker (c=cos yaw, s=sin yaw, margin added there).
export function hubSolids(frame){
  return [...HUB_SOLIDS.map(([x,z,hx,hz,yaw,top,id])=>({x:frame.x+x,z:frame.z+z,c:Math.cos(yaw),s:Math.sin(yaw),x0:-hx,x1:hx,z0:-hz,z1:hz,top,id})),
    ...HOME_WALLS.map(([x0,x1,z0,z1])=>({x:frame.x+HUB_HOME.x,z:frame.z+HUB_HOME.z,c:Math.cos(HUB_HOME.yaw),s:Math.sin(HUB_HOME.yaw),x0,x1,z0,z1,top:2.3,id:'player-home'}))];
}

// Loads her three exported pieces: ground (terrain, river, banks, bridges, paving, tree garden), buildings, and decor.
export function loadHub(group,frame,load,floorAt){
  const root=new T.Group();root.name='Sunpetal Hub V18';root.position.set(frame.x,0,frame.z);group.add(root);
  const glow=createPlazaGlow(root,floorAt);let mixer=null;
  const decorParts=[];
  const ready=Promise.all(['ground','buildings','decor'].map(part=>load('./environment/hub/hub_'+part+'.glb').then(gltf=>{
    const scene=gltf.scene;scene.name='Hub '+part;
    if(part==='decor'){
      // Reuse the baked bakery trough and its atlas; replace only its mismatched neighbor.
      const trough=scene.children.find(o=>o.name.startsWith('v15_056'));
      const stone=scene.children.find(o=>o.name.startsWith('v16_029'));
      if(trough&&stone){
        const pair=trough.clone(true),src=trough.children[0];
        if(src){
          const bed=new T.Box3().setFromObject(trough);
          const low=bed.min.y-trough.position.y;
          [[trough,-13.92,12.48],[pair,-9.04,13.18]].forEach(([pot,x,z])=>{
            pot.scale.set(.97,.72,.83);
            pot.rotation.y=-.1745;
            pot.position.set(x,hubTerrain(x,z)+.035-low*.72,z);
          });
          pair.name='Bakery matching flower trough';
          pair.children[0].name='Bakery matching flower trough mesh';
          stone.removeFromParent();
          scene.add(pair);
        }
      }
    }
    scene.traverse(o=>{
      if(!o.isMesh)return;
      o.receiveShadow=true;o.castShadow=part!=='ground';
      if(part!=='ground')glow.attach(o,part);
      if(part==='decor')decorParts.push(o);
    });
    root.add(scene);
    // Her V4 fountain plays its Fountain_Flow_Loop on repeat.
    if(gltf.animations?.length){mixer=new T.AnimationMixer(scene);for(const clip of gltf.animations)mixer.clipAction(clip).play();}
  })));
  // Player Home V6 with her colour palette; choices are saved and the Phone's Home app repaints it.
  Promise.all([load('./environment/player-home/Player_Home_V6.glb'),fetch('./environment/player-home/palette.json').then(r=>r.json()),import('./environment/player-home/home-palette.mjs')]).then(([{scene},palette,{createHomePalette}])=>{
    const home=scene.clone(true);home.name='Player Home V6';
    home.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    home.position.set(HUB_HOME.x,HUB_HOME.y,HUB_HOME.z);home.rotation.y=HUB_HOME.yaw;root.add(home);
    const colours=createHomePalette(T,home,palette,new URL('./environment/player-home/',location.href).href);
    let saved={};try{saved=JSON.parse(localStorage.getItem('sunpetal-home-colours-v1')||'{}');}catch{}
    const valid=Object.fromEntries(Object.entries(saved).filter(([k,v])=>palette.categories[k]?.some(o=>o.id===v)));
    if(Object.keys(valid).length)colours.apply(valid).catch(()=>{});
    globalThis.sunpetalHomeColours={palette,get selection(){return colours.selection;},
      async choose(cat,id){const ok=await colours.apply({[cat]:id});if(ok){try{localStorage.setItem('sunpetal-home-colours-v1',JSON.stringify(colours.selection));}catch{}}return ok;}};
  }).catch(e=>console.warn('player home unavailable',e));
  const centre=new T.Vector3(),box=new T.Box3();
  ready.then(()=>{glow.prepare();for(const o of decorParts){box.setFromObject(o);box.getCenter(centre);o.userData.hubCentre=centre.clone();o.userData.hubSize=box.getSize(new T.Vector3()).length();}});
  let cull=0;
  // Her ivory paving material, for walks that join the hub (the Winter Festival walk).
  const paving=ready.then(()=>{let m=null;root.traverse(o=>{if(!m&&o.isMesh&&/Paving/.test(o.name))m=o.material;});return m;});
  return {root,ready,paving,glow,update(dt,player){
    mixer?.update(dt);
    // Small garden pieces far from her are hidden so the phone draws less; the buildings always stay.
    if(player&&(cull+=dt)>.5){cull=0;for(const o of decorParts){const c=o.userData.hubCentre;if(!c||o.isInstancedMesh)continue;o.visible=Math.hypot(c.x-player.x,c.z-player.z)<45+o.userData.hubSize*3;}}
  }};
}
