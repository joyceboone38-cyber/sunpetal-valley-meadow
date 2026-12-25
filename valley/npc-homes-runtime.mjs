import {NPC_HOMES,NPC_HOME_BY_ID,NPC_HOME_SHELLS} from './npc-homes-data.mjs';
import {mergeGeometries} from './vendor/three-addons/utils/BufferGeometryUtils.js';
export {NPC_HOMES,NPC_HOME_SHELLS};
const returnKey='sunpetal-npc-home-return-v1';
export function localHome(home,x,z){const dx=x-home.x,dz=z-home.z,c=Math.cos(home.yaw),s=Math.sin(home.yaw);return [dx*c-dz*s,dx*s+dz*c];}
export function npcHomesBlocked(region,x,z,r=.2){return NPC_HOMES.some(h=>{if(h.region!==region)return false;const [a,b]=localHome(h,x,z),[[x0,z0],[x1,z1]]=h.collision;return a>x0-r&&a<x1+r&&b>z0-r&&b<z1+r;});}
export function npcHomesDecorBlock(region,x,z,r=.2){return npcHomesBlocked(region,x,z,r+.25)||NPC_HOMES.some(h=>h.region===region&&Math.hypot(x-h.approach.x,z-h.approach.z)<r+1.4)?'Keep the resident home and its entrance clear.':''}
export function getNPCHomeReturn(region,href=globalThis.location?.href,storage=globalThis.sessionStorage){
 if(!href)return null;const id=new URL(href).searchParams.get('npcHomeReturn'),home=NPC_HOME_BY_ID[id];if(!home||home.region!==region)return null;
 let saved=null;try{saved=JSON.parse(storage?.getItem(returnKey)||'null')}catch{}
 return saved?.home===id&&saved?.region===region&&Number.isFinite(saved.x)&&Number.isFinite(saved.z)?{x:saved.x,z:saved.z,yaw:saved.yaw}:home.approach;
}
export function npcHomeReturnURL(home,base=globalThis.location?.href){const h=typeof home==='string'?NPC_HOME_BY_ID[home]:home;if(!h)throw Error('Unknown NPC home');const u=new URL(h.region==='village'?'./town-square.html':'./biome-layout.html',base);if(h.region!=='village')u.searchParams.set('biome',h.region);u.searchParams.set('npcHomeReturn',h.id);u.searchParams.set('v','friendship-wings-1');return u.href;}
export function batchHomeMeshes(T,model,{preserveCutaway=false}={}){
 model.updateMatrixWorld(true);const root=new T.Group(),groups=new Map(),inv=new T.Matrix4().copy(model.matrixWorld).invert();
 model.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||Array.isArray(o.material))return;const cut=Boolean(o.userData.npcCutaway);const mat=o.material;
  // Retain alpha glazing in separate nodes (preserve material sorting), and retain cutaway metadata.
  if(mat.transparent||mat.transmission>0){const q=o.clone();q.geometry=o.geometry;q.material=mat;q.matrix.copy(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));q.matrixAutoUpdate=false;q.userData.npcCutaway=cut;root.add(q);return;}
  let g=o.geometry.clone();g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));if(g.index){const a=g;g=a.toNonIndexed();a.dispose()}
  for(const k of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(k))g.deleteAttribute(k);
  const key=mat.uuid+'|'+Object.keys(g.attributes).sort().join(',')+'|'+(preserveCutaway&&cut);if(!groups.has(key))groups.set(key,{mat,cut,geos:[]});groups.get(key).geos.push(g);
 });
 for(const {mat,cut,geos} of groups.values()){const g=mergeGeometries(geos,false);if(g){const o=new T.Mesh(g,mat);o.userData.npcCutaway=cut;root.add(o);for(const a of geos)a.dispose()}else for(const a of geos){const o=new T.Mesh(a,mat);o.userData.npcCutaway=cut;root.add(o);}}
 return root;
}
export async function mountNPCHomes({T,scene,loader,stage,region='village',ground=()=>.03,canPlace=()=>true,isWalking=()=>true,position=()=>null,onEnter=()=>{},canInteract=()=>true}){
 const homes=NPC_HOMES.filter(h=>h.region===region),loaded=[];const root=new T.Group();root.name='Resident homes';scene.add(root);
 const button=document.createElement('button');button.className='npc-home-entry';button.hidden=true;button.type='button';button.style.cssText='position:absolute;right:max(12px,env(safe-area-inset-right));bottom:max(106px,calc(env(safe-area-inset-bottom) + 96px));z-index:19;padding:11px 16px;min-height:44px;border:1px solid #c4af85;background:#fff8e9f2;border-radius:18px;color:#526e4e;font:700 15px system-ui;box-shadow:0 4px 14px #263c3050;max-width:calc(100% - 24px);touch-action:manipulation';stage.append(button);
 let near=null;
 function update(){const p=position();if(!p||!isWalking()||!canInteract()){near=null;button.hidden=true;return}near=loaded.filter(h=>Math.hypot(p.x-h.approach.x,p.z-h.approach.z)<2.5).sort((a,b)=>Math.hypot(p.x-a.approach.x,p.z-a.approach.z)-Math.hypot(p.x-b.approach.x,p.z-b.approach.z))[0]??null;button.hidden=!near;if(near)button.textContent='🏡 Enter '+near.name}
 button.onclick=()=>{update();if(!near)return;const h=near,p=position();if(!p)return;onEnter(h);try{sessionStorage.setItem(returnKey,JSON.stringify({home:h.id,region:h.region,x:p.x,z:p.z,yaw:h.approach.yaw}))}catch{}const u=new URL('./npc-home-interior.html',location.href);u.searchParams.set('home',h.id);u.searchParams.set('v','friendship-wings-1');location.href=u.href};
 // One region at a time; two workers avoid a mobile decoding spike. Source GLBs are local.
 let index=0;async function worker(){while(index<homes.length){let h=homes[index++];try{
  const file=await loader.loadAsync(h.exterior);const model=batchHomeMeshes(T,file.scene);model.name=h.name;
  const ys=[];for(const u of [-h.width/2,0,h.width/2])for(const v of [-h.depth/2,0,h.depth/2])ys.push(ground(h.x+u*Math.cos(h.yaw)+v*Math.sin(h.yaw),h.z-u*Math.sin(h.yaw)+v*Math.cos(h.yaw)));
  const y=Math.max(...ys.filter(Number.isFinite));if(!Number.isFinite(y))throw Error('No terrain surface');
  model.position.set(h.x,y+.015,h.z);model.rotation.y=h.yaw;root.add(model);
  // Low stone infill under sloping foundations, avoiding floating corners. Raised marsh structure retains stilts.
  const min=Math.min(...ys.filter(Number.isFinite));if(y-min>.08&&h.id!=='iona'&&h.id!=='kesi'){const base=new T.Mesh(new T.BoxGeometry(h.width+.05,y-min+.035,h.depth+.05),new T.MeshStandardMaterial({color:'#a49a85',roughness:1}));base.position.set(h.x,(y+min)/2-.01,h.z);base.rotation.y=h.yaw;root.add(base);}
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  loaded.push(h);document.body.dataset.npcHomes=loaded.map(a=>a.id).join(',');
 }catch(e){console.warn('Resident home unavailable',h.id,e)}}}
 await Promise.all([worker(),worker()]);update();
 return {root,homes:loaded,update,dispose(){button.remove();root.removeFromParent()}};
}
