// Joyce's Sunpetal Hub V18: the village built in her Blender review scene (Hub_V17_Review + V18 landscaping),
// placed on the cleared map with its centre on the Everlasting Bloom. Hub coordinates are local metres,
// x east and z south, the same axes as the game, so the hub only needs moving to the Bloom, never turning.
import * as T from './vendor/three.module.min.js';
import { HUB, HUB_HEIGHTS, HUB_BRIDGES, HUB_SOLIDS } from './hub-layout.js';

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
  return HUB_SOLIDS.map(([x,z,hx,hz,yaw,top,id])=>({x:frame.x+x,z:frame.z+z,c:Math.cos(yaw),s:Math.sin(yaw),x0:-hx,x1:hx,z0:-hz,z1:hz,top,id}));
}

// Loads her three exported pieces: ground (terrain, river, banks, bridges, paving, tree garden), buildings, and decor.
export function loadHub(group,frame,load){
  const root=new T.Group();root.name='Sunpetal Hub V18';root.position.set(frame.x,0,frame.z);group.add(root);
  let mixer=null;
  const decorParts=[];
  const ready=Promise.all(['ground','buildings','decor'].map(part=>load('./environment/hub/hub_'+part+'.glb').then(gltf=>{
    const scene=gltf.scene;scene.name='Hub '+part;
    scene.traverse(o=>{
      if(!o.isMesh)return;
      o.receiveShadow=true;o.castShadow=part!=='ground';
      if(part==='decor')decorParts.push(o);
    });
    root.add(scene);
    // Her V4 fountain plays its Fountain_Flow_Loop on repeat.
    if(gltf.animations?.length){mixer=new T.AnimationMixer(scene);for(const clip of gltf.animations)mixer.clipAction(clip).play();}
  })));
  const centre=new T.Vector3(),box=new T.Box3();
  ready.then(()=>{for(const o of decorParts){box.setFromObject(o);box.getCenter(centre);o.userData.hubCentre=centre.clone();o.userData.hubSize=box.getSize(new T.Vector3()).length();}});
  let cull=0;
  return {root,ready,update(dt,player){
    mixer?.update(dt);
    // Small garden pieces far from her are hidden so the phone draws less; the buildings always stay.
    if(player&&(cull+=dt)>.5){cull=0;for(const o of decorParts){const c=o.userData.hubCentre;if(!c||o.isInstancedMesh)continue;o.visible=Math.hypot(c.x-player.x,c.z-player.z)<45+o.userData.hubSize*3;}}
  }};
}
