// Optional, exterior-only Blossom building detail assets, aligned to original shop footprints.
export const PLAZA_UPGRADE_IDS=Object.freeze(['boutique','general','workshop','bakery','flower','cafe']);
const GROUPS={SP_FRONT:'front',SP_MAIN:'main',SP_UPPER:'upper',SP_ROOF:'roofG'};
export async function loadPlazaUpgrades(loader){
 const entries=await Promise.all(PLAZA_UPGRADE_IDS.map(async id=>{
  let timeout;
  try {
   const {scene}=await Promise.race([loader.loadAsync('./plaza-upgrades/'+id+'.glb?v=blossom-plaza-pack2-1'),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('Optional upgrade timed out')),30000)})]);
   const groups=Object.fromEntries(Object.keys(GROUPS).map(name=>[name,scene.getObjectByName(name)]));
   for(const name of ['SP_FRONT','SP_MAIN','SP_ROOF',...(['workshop','flower'].includes(id)?[]:['SP_UPPER'])]){
    if(!groups[name]||!groups[name].children.length)throw new Error('Missing '+name+' in '+id);
   }
   return [id,groups];
  }catch(error){console.warn('Plaza upgrade unavailable, preserving original architecture:',id,error);return null;}finally{clearTimeout(timeout);}
 }));
 return new Map(entries.filter(Boolean));
}
// Shared roof module geometry remains intact but repeated placements become one draw call per material.
function instanceRepeats(node,T){
 if(!T?.InstancedMesh)return;
 node.updateMatrixWorld(true);const inverse=new T.Matrix4().copy(node.matrixWorld).invert(),byGeometry=new Map();
 node.traverse(o=>{
  if(!o.isMesh||o.isSkinnedMesh||o.children.length||Array.isArray(o.material)||o.material.transparent)return;
  const key=o.geometry.uuid+'|'+o.material.uuid;const entries=byGeometry.get(key)??[];entries.push(o);byGeometry.set(key,entries);
 });
 for(const entries of byGeometry.values()){
  if(entries.length<2)continue;const first=entries[0],instanced=new T.InstancedMesh(first.geometry,first.material,entries.length);
  instanced.name=first.name+' modules';entries.forEach((o,i)=>instanced.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld)));
  instanced.instanceMatrix.needsUpdate=true;instanced.computeBoundingBox();instanced.computeBoundingSphere();
  for(const o of entries)o.removeFromParent();node.add(instanced);
 }
}
export function attachPlazaUpgrade(groups,targets,T){
 for(const [source,target] of Object.entries(GROUPS)){
  if(!groups[source]||!targets[target])continue;
  const node=groups[source].clone(true);instanceRepeats(node,T);
  if(source!=='SP_ROOF')node.traverse(o=>{if(o.isMesh)o.userData.noCastShadow=true});
  targets[target].add(node);
 }
}
