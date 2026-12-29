// Low-poly shop exterior overlays; never block the original town or alter player saves.
export const PLAZA_UPGRADE_IDS=Object.freeze(['boutique','general','workshop','bakery','flower','cafe']);
const LAYERS={SP_FRONT:'front',SP_MAIN:'main',SP_UPPER:'upper',SP_ROOF:'roofG'};
export async function fetchShopUpgrade(loader,id,timeoutMs=8000){
 let timer;
 try {
  const {scene}=await Promise.race([loader.loadAsync('./plaza-upgrades/'+id+'.glb?v=blossom-plaza-v4'),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Optional facade timed out')),timeoutMs)})]);
  const layers=Object.fromEntries(Object.keys(LAYERS).map(k=>[k,scene.getObjectByName(k)]));
  const required=['SP_FRONT','SP_MAIN','SP_ROOF',...(['workshop','flower'].includes(id)?[]:['SP_UPPER'])];
  for(const k of required){
   let meshes=0;layers[k]?.traverse(o=>{if(o.isMesh&&o.geometry?.attributes?.position?.count>0)meshes++});
   if(meshes!==1)throw Error('Invalid lightweight layer '+k);
  }
  return layers;
 }catch(error){console.warn('Optional plaza facade skipped:',id,error);return null;}finally{clearTimeout(timer);}
}
export function attachShopUpgrade(T,layers,groups){
 if(!layers||!groups?.roofG||groups.roofG.userData.blossomV4)return false;
 // Prepare everything off scene. Old roof stays visible until a valid complete replacement exists.
 const staged=[];
 for(const [src,dest]of Object.entries(LAYERS)){
  if(!layers[src])continue;
  if(!groups[dest])return false;
  const n=layers[src].clone(true);n.traverse(o=>{
   if(o.isMesh){o.receiveShadow=true;o.castShadow=src==='SP_ROOF';o.userData.noCastShadow=src!=='SP_ROOF';}
  });staged.push([src,groups[dest],n]);
 }
 if(!staged.some(([s])=>s==='SP_ROOF'))return false;
 const oldRoof=[...groups.roofG.children];const legacy=new T.Group();legacy.name='Original procedural roof (fallback)';
 try{
  // Preserve original world's interior cutaway group and all old projections, awnings & flower boxes.
  for(const o of oldRoof)legacy.add(o);groups.roofG.add(legacy);
  for(const [,parent,node]of staged)parent.add(node);
  legacy.visible=false;groups.roofG.userData.blossomV4=true;return true;
 }catch(error){
  for(const [,parent,node]of staged)parent.remove(node);
  for(const o of [...legacy.children])groups.roofG.add(o);groups.roofG.remove(legacy);
  console.warn('Original shop exterior retained:',error);return false;
 }
}
export async function progressivelyUpgradeShops({T,loader,buildings,position,closed=()=>false,onStatus=()=>{},pause=()=>new Promise(r=>setTimeout(r,400)),timeoutMs=8000}){
 const pending=buildings.filter(b=>b.shop&&PLAZA_UPGRADE_IDS.includes(b.id)&&b.groups);let attached=0,failed=0;
 // One optional fetch at a time, after baseline is fully running; nearest currently visible shop first.
 while(pending.length&&!closed()){
  const p=position();
  pending.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));
  const next=pending.shift();let layers=await fetchShopUpgrade(loader,next.id,timeoutMs);
  if(closed())break;
  if(layers&&attachShopUpgrade(T,layers,next.groups))attached++;else failed++;
  try{onStatus({id:next.id,attached,failed,pending:pending.length});}catch(error){console.warn('Optional plaza status callback:',error)}
  if(pending.length)await pause();
 }
 return {attached,failed};
}
