// Approved complete V5 shop shells. Never change original interior, save, or the V4 bakery.
import {PLAZA_UPGRADE_IDS,fetchShopUpgrade,attachShopUpgrade} from './plaza-building-upgrades.mjs?v=blossom-plaza-v4';
export const V5_SHOPS=Object.freeze(['boutique','general','workshop','flower','cafe']);
// Only new outdoor solids that project beyond the original building footprints. Existing turret/bay
// collisions remain in the original plan. Existing editable café sidewalk table at world (19,13)
// stays in place with its existing collider; the new shell deliberately does not duplicate furniture.
// General column clearance includes the existing blossom tree at (18,-20). All new solids away from portal.
export const V5_SOLIDS=Object.freeze({
 general:[[-3.60,4.38,.17],[-1.40,4.38,.17],[1.40,4.38,.17],[3.60,4.38,.17]],
 cafe:[[1.50,4.35,.14],[4.18,4.35,.14],[1.50,4.30,.20],[4.18,4.30,.20]]
});
export function shopV5Obstacles(b){
 const c=Math.cos(b.yaw),s=Math.sin(b.yaw);
 return (V5_SOLIDS[b.id]??[]).map(([x,z,r])=>({x:b.x+x*c+z*s,z:b.z-x*s+z*c,r,shopV5:b.id}));
}
export async function fetchV5Shell(loader,id,timeoutMs=8000){
 let timer;
 try{
  const {scene}=await Promise.race([loader.loadAsync('./plaza-upgrades/'+id+'-v5.glb?v=blossom-plaza-v5'),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Optional shop shell timed out')),timeoutMs)})]);
  const opaque=scene.getObjectByName('SP_OPAQUE'),glass=scene.getObjectByName('SP_GLASS');
  for(const node of [opaque,glass])if(!node?.isMesh||!node.geometry?.attributes?.position?.count||!node.geometry?.attributes?.color||Array.isArray(node.material))throw Error('Incomplete shell '+id);
  if(opaque===glass||!scene.children.length)throw Error('Invalid shell '+id);
  return scene;
 }catch(error){console.warn('V5 shop shell unavailable:',id,error);return null;}finally{clearTimeout(timer);}
}
export function setV5ShopInside(b,inside){
 const shell=b?.groups?.shopV5;if(!shell)return false;
 const g=b.groups;shell.visible=!inside;g.main.visible=inside;g.front.visible=false;g.upper.visible=false;g.roofG.visible=false;
 // Keep the original insideG unchanged at all times. Entry, interior and commerce use original b.
 return true;
}
function collisionClear(obstacles,position,fixtures,decorClear){
 return obstacles.every(o=>{
  if(Math.hypot(o.x-position.x,o.z-position.z)<o.r+.28)return false;
  if(fixtures.some(f=>Math.hypot(o.x-f.x,o.z-f.z)<o.r+f.r+.035))return false;
  return decorClear?.(o)!==false;
 });
}
export function attachV5Shell({T,b,scene,inside,position,fixtures,decorClear,onGlass}){
 const g=b?.groups;if(!scene||!g?.g||!g.main||!g.front||!g.upper||!g.roofG||g.shopV5)return false;
 let shell=scene.clone(true);shell.name='Approved V5 exterior shell';const old=[g.main.visible,g.front.visible,g.upper.visible,g.roofG.visible];
 const obstacles=shopV5Obstacles(b);
 // A player's saved/active position or user-placed outdoor furniture takes precedence over optional art.
 // If a new porch/terrace conflicts, keep the existing V4 appearance instead.
 const added=[];
 try{
  if(!collisionClear(obstacles,position,fixtures,decorClear))return false;
  shell.traverse(o=>{if(!o.isMesh)return;o.receiveShadow=true;o.castShadow=o.name!=='SP_GLASS';if(o.name==='SP_GLASS'){o.material=o.material.clone();o.userData.noCastShadow=true;}});
  g.g.add(shell);g.shopV5=shell;setV5ShopInside(b,inside);
  for(const obstacle of obstacles){fixtures.push(obstacle);added.push(obstacle);}
  const glass=shell.getObjectByName('SP_GLASS');if(glass)onGlass?.(glass.material);
  return true;
 }catch(error){
  for(const obstacle of added){const idx=fixtures.indexOf(obstacle);if(idx>=0)fixtures.splice(idx,1)}
  shell.removeFromParent();delete g.shopV5;[g.main.visible,g.front.visible,g.upper.visible,g.roofG.visible]=old;
  console.warn('V5 shell transaction rolled back:',b.id,error);return false;
 }
}
export async function progressivelyUpgradeV5Shops({T,loader,buildings,position,inside=()=>null,fixtures=[],decorClear,closed=()=>false,onGlass,onStatus=()=>{},pause=()=>new Promise(r=>setTimeout(r,400)),timeoutMs=8000}){
 const pending=buildings.filter(b=>b.shop&&PLAZA_UPGRADE_IDS.includes(b.id)&&b.groups);
 let attached=0,v5=0,fallback=0,failed=0;
 // Preserve existing serial nearest-first loading; no optional upgrade gates main game startup.
 while(pending.length&&!closed()){
  const p=position();pending.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));
  const next=pending.shift();let result='classic';
  if(V5_SHOPS.includes(next.id)){
   const shell=await fetchV5Shell(loader,next.id,timeoutMs);
   if(closed())break;
   if(shell&&attachV5Shell({T,b:next,scene:shell,inside:inside()===next,position:position(),fixtures,decorClear,onGlass})){v5++;attached++;result='v5';}
  }
  if(result!=='v5'){
   // Bakery always loads its unchanged approved V4 file. Five new shops fall back to original V4 on error.
   const layers=await fetchShopUpgrade(loader,next.id,timeoutMs);
   if(closed())break;
   if(layers&&attachShopUpgrade(T,layers,next.groups)){attached++;result='v4';if(next.id!=='bakery')fallback++;}
   else failed++;
  }
  try{onStatus({id:next.id,result,attached,v5,fallback,failed,pending:pending.length});}catch(error){console.warn('Optional shop status:',error);}
  if(pending.length)await pause();
 }
 return {attached,v5,fallback,failed};
}
