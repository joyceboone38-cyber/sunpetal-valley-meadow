// One scene, renderer, character and movement controller. Selected house interiors
// are warmed ahead of approach; no navigation, iframe, spawn or teleport at a doorway.
import {BlueprintScene} from './blueprints/blueprint-runtime.mjs?v=interior-buy-1';
import {ActiveHomeStore} from './blueprints/production-state.mjs?v=interior-buy-1';
import {DoorController} from './blueprints/functional-doors.mjs?v=entry-smooth-1';
const Y=.025,FRAME=.075;
const point=(v,o)=>[v[0]+o.x,v[1]+o.y,v[2]+o.z];
const shiftBounds=(b,o)=>b&&b.length===4?[b[0]+o.x,b[1]-o.z,b[2]+o.x,b[3]-o.z]:b;
const translateRows=(m,o)=>m.map((row,i)=>row.map((v,j)=>j===3&&i<3?v+[o.x,o.y,o.z][i]:v));
export const insideHomeFootprint=(h,x,z,r=0)=>h.rects.some(q=>Math.abs(x-q.x)<=q.hx+r+.003&&Math.abs(z-q.z)<=q.hz+r+.003);
export const distanceToHome=(h,p)=>Math.hypot(Math.max(h.bounds.min[0]-p.x,0,p.x-h.bounds.max[0]),Math.max(Math.min(h.bounds.min[2],h.q.id==='H07'?h.z-9.379:h.bounds.min[2])-p.z,0,p.z-h.bounds.max[2]));
export function worldHomeManifest(h){
 const m=h.manifest,o={x:h.x,y:Y,z:h.z};
 const rooms=Array.isArray(m.rooms)?m.rooms.map(q=>({...q,bounds:shiftBounds(q.bounds,o)})):Object.fromEntries(Object.entries(m.rooms??{}).map(([n,q])=>[n,Array.isArray(q)?shiftBounds(q,o):{...q,bounds_blender_m:shiftBounds(q.bounds_blender_m,o)}]));
 return {...m,rooms,boundsGame:m.boundsGame.map(p=>point(p,o)),floorElevations:(Array.isArray(m.floorElevations)?m.floorElevations:[m.floorElevations]).map(y=>y+o.y),placements:m.placements.map(p=>({...p,position:point(p.position,o),actualBoundsGame:p.actualBoundsGame?.map(v=>point(v,o)),authoredBoundsGame:p.authoredBoundsGame?.map(v=>point(v,o))}))};
}
// The existing exterior uses local asset templates. Reuse exact geometry and texture
// objects, not another network/decode copy or mutable cached editor object. Ownership
// stays with the exterior; releasing a warmed interior never disposes shared resources.
function sharedLoader(T,h,catalog,loader){
 const urls=new Map(),shared=new Set(),source=h.runtime?.templates??new Map();
 for(const [id,parts] of source){const asset=catalog.assets[id];if(asset)urls.set(catalog.base+asset.stagedUrl,{id,parts})}
 return {shared,loader:{async loadAsync(url){const value=urls.get(url);if(!value)return loader.loadAsync(url);const scene=new T.Group();for(const p of value.parts){const m=new T.Mesh(p.geometry,p.material);m.name=p.name;m.matrixAutoUpdate=false;m.matrix.copy(p.matrix);scene.add(m)}shared.add(value.id);return {scene}}}};
}
export async function prepareSeamlessRuntime({T,root,loader,catalog,h,storage=globalThis.localStorage,ground,allowGround}){
 const active=new ActiveHomeStore(h.lot.player,storage);active.assertActive(h.lot.player,h.manifest);const local={...h.manifest,placements:active.placements(h.lot.player,h.manifest)},manifest=worldHomeManifest({...h,manifest:local}),origin={x:h.x,y:Y,z:h.z};
 // Keep writes entirely in the original local-space owner/home/version store.
 // Only the read view is translated into the village's coordinates.
 const store={get:(who,m,p)=>translateRows(active.get(who,m,p),origin),isDeleted:(who,m,p)=>active.isDeleted(who,m,p)};
 const shared=sharedLoader(T,h,catalog,loader);
 const runtime=new BlueprintScene({T,loader:shared.loader,scene:root,catalog,manifest,owner:h.lot.player,store,maxWorkers:2,mode:'full'});
 runtime.origin=origin;runtime.group.visible=false;runtime.group.name='Walkable '+h.lot.name;
 let doors=null,disposed=false;
 function dispose(){if(disposed)return;disposed=true;doors?.dispose();for(const id of shared.shared)runtime.templates.delete(id);runtime.dispose()}
 try{await runtime.start();doors=new DoorController(runtime);
   // Actual terrain outside is a legal transition surface. It must not turn holes
   // in roofs, balconies or upstairs floors into a route down to the ground.
   const meshSupport=runtime.supportAt.bind(runtime);
   runtime.supportAt=(x,z,y,rise=.31,drop=.40,roots=runtime.floorRoots)=>{
    const f=meshSupport(x,z,y,rise,drop,roots);if(f!==null&&y-f<=.10)return f;
    // Authored porch boards and steps have tiny bevel/seam gaps. Bridge only
    // a genuine ≤16cm seam supported on *both* sides at matching heights.
    // A missing floor, balcony edge, or unsupported landing still blocks.
    if(roots===runtime.floorRoots)for(const [dx,dz] of [[.04,0],[0,.04],[.06,0],[0,.06],[.08,0],[0,.08]]){const a=meshSupport(x-dx,z-dz,y,rise,drop,roots),b=meshSupport(x+dx,z+dz,y,rise,drop,roots);if(a!==null&&b!==null&&Math.abs(a-b)<=.12&&Math.max(a,b)>=(f??-Infinity))return Math.max(a,b)}
    if(f!==null)return f;
    if(roots!==runtime.floorRoots||insideHomeFootprint(h,x,z)||!allowGround?.(x,z))return null;
    const g=ground(x,z);return Number.isFinite(g)&&g>=y-drop-.002&&g<=y+rise+.002?g:null;
   };
   return {h,runtime,doors,meshSupport,dispose,sharedDecoded:shared.shared.size,get closed(){return disposed}};
 }catch(error){dispose();throw error}
}
// Exact entry point for village walking (and headless geometry QA). A short substep
// prevents the faster outdoor walk from skipping through a thin door/wall at low FPS.
export function advanceWorldActor(actor,dx,dz,step){
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/FRAME)),a=dx/n,b=dz/n,ox=actor.position.x,oz=actor.position.z;
 for(let i=0;i<n;i++){for(const [x,z] of [[a,b],[a,0],[0,b]]){if(Math.hypot(x,z)<1e-7)continue;const y=step(actor.position.x+x,actor.position.z+z,actor.position.y);if(y!==null&&Number.isFinite(y)){actor.position.set(actor.position.x+x,y,actor.position.z+z);break}}}
 return Math.hypot(actor.position.x-ox,actor.position.z-oz);
}
export function homeStep(state,x,z,y,{ordinaryWalk,otherWalk,ground}){
 if(!state)return ordinaryWalk(x,z)?ground(x,z):null;
 const {h,runtime,meshSupport}=state,near=distanceToHome(h,{x,z})<=1.2;
 if(!near)return y>ground(x,z)+.42?null:ordinaryWalk(x,z)?ground(x,z):null;
 if(!otherWalk(h,x,z))return null;
 const f=runtime.walkStep(x,z,y);
 if(f!==null)return f;
 // Collision or an unsupported drop: don't fall back through an occupied wall,
 // leaf or porch merely because the outdoor footprint has a gap.
 return null;
}
