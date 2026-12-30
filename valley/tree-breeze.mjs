// Subtle grounded tree sway. No Object3D/instance-matrix or collision updates per frame.
// One animated time uniform per scene; one cached weight attribute per unique model part.
export function isTreeAsset(name=''){
 const n=String(name).split('/').at(-1).replace(/\.glb(?:\?.*)?$/i,'');
 return /^(?:oak|birch|pine|willow)_(?:tree|far)$/i.test(n)||
  /^(?:petal-pink-v2|cream-blossom-v2|everlasting_bloom_(?:pink|dormant)_v1|blossomPink|blossomCream|rear-oak|rear-cream-blossom|blossom|oak)$/i.test(n)||
  /^(?:apple|peach|pear|orange|cherry)_tree_(?:ripe|empty)$/i.test(n)||
  /^(?:beach-palm-[abc]|stylized_tree_lod|willow_sapling)$/i.test(n)||
  /^(?:Original (?:Festival firs|Mountain pine LOD)|Frostwood pine|Lantern garden fir|Snowy fir tree|Mountain pine tree)(?:\b|$)/i.test(n)||
  /^(?:oak|birch|pine|willow|apple|peach|pear|orange|cherry|palm|blossom)\s+(?:tree|far)$/i.test(n);
}
const smooth=(a,b,t)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)};
export function treeBendWeight(y,min,max){
 const h=max-min;if(!Number.isFinite(h)||h<.05)return 0;
 // First quarter (roots, soil and lower trunk) exactly static, then gradual upper branch bend.
 return h*Math.pow(smooth(.25,.98,(y-min)/h),1.5);
}
export function treeBreezeOffset(seconds,phase,weight,strength=1){
 if(weight===0)return [0,0];
 const a=Math.sin(seconds*.79+phase)*.69+Math.sin(seconds*1.37+phase*.73)*.24+Math.sin(seconds*2.06+phase+weight*.47)*.07;
 const b=Math.sin(seconds*.61+phase+1.65)*.61+Math.sin(seconds*1.19+phase*.91)*.27;
 return [weight*.024*strength*a,weight*.017*strength*b];
}
const HEADER=`
attribute float spTreeWeight;
uniform float spTreeTime;
uniform float spTreeStrength;
uniform vec3 spTreeOrigin;
uniform vec3 spTreeX;
uniform vec3 spTreeZ;
`;
const VERTEX=`
#include <begin_vertex>
vec4 spTreeBase = vec4(spTreeOrigin, 1.0);
#ifdef USE_INSTANCING
  spTreeBase = instanceMatrix * spTreeBase;
#endif
spTreeBase = modelMatrix * spTreeBase;
float spTreePhase = dot(spTreeBase.xz, vec2(0.173, 0.127));
float spTreeA = sin(spTreeTime*0.79 + spTreePhase)*0.69 + sin(spTreeTime*1.37 + spTreePhase*0.73)*0.24 + sin(spTreeTime*2.06 + spTreePhase + spTreeWeight*0.47)*0.07;
float spTreeB = sin(spTreeTime*0.61 + spTreePhase+1.65)*0.61 + sin(spTreeTime*1.19 + spTreePhase*0.91)*0.27;
transformed += spTreeWeight * spTreeStrength * (spTreeX * (0.024*spTreeA) + spTreeZ * (0.017*spTreeB));
`;
const baseKey=m=>m.customProgramCacheKey?.()??'';
const supported=m=>!!m&&(m.isMeshStandardMaterial||m.isMeshPhysicalMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial||m.isMeshBasicMaterial||m.isMeshDepthMaterial);
export function createTreeBreeze(T,{reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false}={}){
 const time={value:0};const cache=new WeakMap();let registrations=0;
 function patchMaterial(material,uniforms){
  if(!supported(material))return material;
  const m=material.clone();const prior=material.onBeforeCompile,key=baseKey(material);
  m.onBeforeCompile=function(shader,renderer){
   prior?.call(this,shader,renderer);
   if(!shader.vertexShader.includes('#include <begin_vertex>'))return;
   Object.assign(shader.uniforms,uniforms);
   shader.vertexShader=HEADER+'\n'+shader.vertexShader.replace('#include <begin_vertex>',VERTEX);
  };
  m.customProgramCacheKey=()=>key+'|sunpetal-tree-breeze-1';m.userData={...m.userData,treeBreeze:true};return m;
 }
 // Source tree bounds in tree-root coordinates, not the bounds of each separate foliage/trunk mesh.
 function describe(root){
  root.updateWorldMatrix(true,true);const inv=root.matrixWorld.clone().invert(),bounds=new T.Box3().makeEmpty();
  root.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes?.position)return;const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const rel=inv.clone().multiply(o.matrixWorld);bounds.union(g.boundingBox.clone().applyMatrix4(rel));});
  return {bounds,relative:o=>inv.clone().multiply(o.matrixWorld)};
 }
 function preparePart(geometry,material,bounds,relative=new T.Matrix4(),{strength=1,owned=false,shadows=false}={}){
  const materials=Array.isArray(material)?material:[material];
  if(reducedMotion||!geometry?.attributes?.position||bounds.isEmpty()||!materials.every(supported))return {geometry,material,depth:null,active:false};
  const h=bounds.max.y-bounds.min.y;if(!Number.isFinite(h)||h<.10)return {geometry,material,depth:null,active:false};
  const q=v=>Math.round(v*1e5)/1e5;const key=[...relative.elements.map(q),q(bounds.min.y),q(bounds.max.y),q(bounds.min.x),q(bounds.max.x),q(bounds.min.z),q(bounds.max.z),strength,shadows,materials.map(m=>m.uuid).join('/')].join('|');
  let variants=cache.get(geometry);if(!variants){variants=new Map();cache.set(geometry,variants)}
  if(variants.has(key))return variants.get(key);
  const g=owned?geometry:geometry.clone(),a=g.attributes.position,w=new Float32Array(a.count),v=new T.Vector3();
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(relative);w[i]=treeBendWeight(v.y,bounds.min.y,bounds.max.y)}
  g.setAttribute('spTreeWeight',new T.BufferAttribute(w,1));
  const inv=relative.clone().invert(),linear=new T.Matrix3().setFromMatrix4(inv),x=new T.Vector3(1,0,0).applyMatrix3(linear),z=new T.Vector3(0,0,1).applyMatrix3(linear);
  const origin=bounds.getCenter(new T.Vector3());origin.y=bounds.min.y;origin.applyMatrix4(inv);
  // Keep boundingBox (collision, selection, fitting) exact; only grow visual culling sphere.
  if(!g.boundingSphere)g.computeBoundingSphere();if(g.boundingSphere)g.boundingSphere.radius+=h*.032*strength*Math.max(x.length(),z.length());
  const uniforms={spTreeTime:time,spTreeStrength:{value:strength},spTreeOrigin:{value:origin},spTreeX:{value:x},spTreeZ:{value:z}};
  const result={geometry:g,material:Array.isArray(material)?materials.map(m=>patchMaterial(m,uniforms)):patchMaterial(material,uniforms),depth:null,active:true};
  if(shadows&&!Array.isArray(material)&&!material.transparent){
   const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:material.map??null,alphaMap:material.alphaMap??null,alphaTest:material.alphaTest??0,side:material.shadowSide??material.side});result.depth=patchMaterial(d,uniforms);d.dispose();
  }
  variants.set(key,result);registrations++;return result;
 }
 function applyPart(mesh,prepared){
  if(!prepared.active)return false;mesh.geometry=prepared.geometry;mesh.material=prepared.material;
  if(prepared.depth&&!mesh.customDepthMaterial)mesh.customDepthMaterial=prepared.depth;mesh.userData.treeBreeze=true;return true;
 }
 function attachTree(root,assetName,{shadows=false,strength=/dormant/i.test(assetName)?.65:1}={}){
  if(reducedMotion||!root||!isTreeAsset(assetName)||root.userData.treeBreeze)return false;
  // Existing visual sources may be shared with props. Change only this tree's rendering clone.
  const d=describe(root);let active=false;root.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||o.userData.treeBreeze)return;active=applyPart(o,preparePart(o.geometry,o.material,d.bounds,d.relative(o),{shadows,strength}))||active;});
  if(active)root.userData.treeBreeze=true;return active;
 }
 return {describe,preparePart,applyPart,attachTree,update(now=globalThis.performance?.now?.()??Date.now()){time.value=now/1000},get active(){return !reducedMotion&&registrations>0},get registrations(){return registrations},time};
}
