// Import the workshop's already-saved design into the village without modifying the
// workshop data or creating another copy in the regular world decoration store.
import {catalogById,readCatalogSave,solidAsset} from './world-build-catalog.mjs?v=build-v4';
import {makeHomePiece} from './home-parts-catalog.mjs?v=room-tools-1';
import {NPC_HOME_BY_ID} from './npc-homes-data.mjs';
import {NPC_HOME_PLACEMENT_SHAPES} from './npc-home-placement-shapes.mjs';
import {readLotSource} from './home-navigation.mjs?v=build-v4';
import {terrainHeight} from './terrain-model.mjs?v=terrain-1';
export function workshopRecords(owner,storage=globalThis.localStorage){
 if(readLotSource(owner,storage)==='ready')return null;
 const region='home-lot-'+owner,records=readCatalogSave(region,storage);
 if(!records.length&&readLotSource(owner,storage)!=='workshop')return null;
 let edits={};try{edits=JSON.parse(storage.getItem('sunpetal-connected-decor-v1')||'{}')[region]||{}}catch{}
 return records.map(r=>{const e=edits[r.id];return e&&[e.x,e.z,e.yaw].every(Number.isFinite)?{...r,...e}:r});
}
const transform=(x,z,yaw)=>[x*Math.cos(yaw)+z*Math.sin(yaw),-x*Math.sin(yaw)+z*Math.cos(yaw)];
export function localRect(x,z,yaw,x0,z0,x1,z1){
 const [dx,dz]=transform((x0+x1)/2,(z0+z1)/2,yaw);
 return {x:x+dx,z:z+dz,yaw,hx:(x1-x0)/2,hz:(z1-z0)/2};
}
export function insideLotRect(b,x,z,r=.2){const [dx,dz]=transform(x-b.x,z-b.z,-(b.yaw||0));return Math.abs(dx)<b.hx+r&&Math.abs(dz)<b.hz+r}
export function prefabLayout(home,x,z,yaw){
 const mid=home.bounds.min.map((n,i)=>(n+home.bounds.max[i])/2),[[x0,z0],[x1,z1]]=home.collision;
 const shapes=NPC_HOME_PLACEMENT_SHAPES[home.id]||[['body',x0-mid[0],z0-mid[2],x1-mid[0],z1-mid[2]]];
 const rects=shapes.filter(([kind])=>kind!=='approach').map(([,a,b,c,d])=>localRect(x,z,yaw,a,b,c,d)),decorRects=shapes.map(([,a,b,c,d])=>localRect(x,z,yaw,a,b,c,d));
 // Front faces native +Z, beyond steps. Centered GLB transform matches workshop.
 const approach=shapes.find(([kind])=>kind==='approach');
 const [dx,dz]=transform(approach?(approach[1]+approach[3])/2:-mid[0],approach?approach[4]+.38:Math.max(z1,home.bounds.max[2])+0.75-mid[2],yaw);
 return {rects,decorRects,entry:{x:x+dx,z:z+dz},home,yaw};
}
export async function mountWorkshopLayout({T,loader,root,lot,records,batch=null,terrainState=null}){
 const group=new T.Group();group.name=lot.name+' · workshop design';root.add(group);
 const rects=[],houses=[],cache=new Map(),failures=[];
 async function make(asset,scale){
  if(!cache.has(asset.id))cache.set(asset.id,(asset.part?Promise.resolve({scene:makeHomePiece(T,asset)}):loader.loadAsync(asset.url)).then(g=>{g.scene.updateMatrixWorld(true);return {src:g.scene,bb:new T.Box3().setFromObject(g.scene)}}));
  const {src,bb}=await cache.get(asset.id),size=bb.getSize(new T.Vector3()).multiplyScalar(scale),mid=bb.getCenter(new T.Vector3()),node=new T.Group(),child=src.clone(true);
  child.scale.setScalar(scale);child.position.set(asset.part?0:-mid.x*scale,-bb.min.y*scale,asset.part?0:-mid.z*scale);
  child.traverse(o=>{if(o.isMesh){o.castShadow=!o.material?.transparent;o.receiveShadow=true}});node.add(child);return {node,size};
 }
 // Limit concurrent decoding on phones; source models are cached.
 let cursor=0;async function worker(){while(cursor<records.length){const r=records[cursor++];const asset=catalogById.get(r.asset);if(!asset||r.scope!=='home-lot'||!Number.isFinite(r.scale)||r.scale<=0)continue;
  try{const {node,size}=await make(asset,r.scale),x=lot.x+r.x,z=lot.z+r.z;
   if(Math.abs(r.x)>12.01||Math.abs(r.z)>12.01)continue;
   node.position.set(x,.025+(terrainState?terrainHeight(terrainState,r.x,r.z):0)+r.offset,z);node.rotation.y=r.yaw;node.name=asset.label;
   for(const c of r.children||[]){const a=catalogById.get(c.asset);if(!a)continue;const child=await make(a,c.scale);child.node.position.set(c.dx,c.dy,c.dz);child.node.rotation.y=c.dyaw;node.add(child.node)}
   group.add(node);if(batch&&asset.homePrefab)batch(node);
   if(asset.homePrefab){const home=NPC_HOME_BY_ID[asset.npcHomeId];if(home){const h=prefabLayout(home,x,z,r.yaw);houses.push({...h,lot,node,id:r.id,q:{id:home.id,name:home.name},prefab:true});rects.push(...h.rects)}}
   else if(r.offset<1.3&&r.offset+size.y>.34&&solidAsset(asset,size.y)&&!['floor','stonefloor','porch','roof','glassroof','stairs','step','arch'].includes(asset.part)){
    if(asset.part==='door'){rects.push(localRect(x,z,r.yaw,-1,-.16,-.65,.16),localRect(x,z,r.yaw,.65,-.16,1,.16))}
    else rects.push(localRect(x,z,r.yaw,-size.x/2,-size.z/2,size.x/2,size.z/2));
   }
  }catch(error){failures.push(r.id);console.warn('Workshop piece could not load',r.asset,error)}
 }}
 await Promise.all([worker(),worker()]);
 return {group,rects,decorRects:[...rects,...houses.flatMap(h=>h.decorRects)],houses,failures};
}

