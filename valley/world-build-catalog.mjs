import {canLayer,resolveLayer,validateLayer,dependentEntries} from './build-layering.mjs';
import {homeParts,makeHomePiece} from './home-parts-catalog.mjs?v=room-tools-1';
import {samePlanPiece} from './home-room-plan.mjs?v=room-tools-1';
import {homeFixtures} from './home-fixtures-catalog.mjs';
import {npcHomeAssets} from './npc-homes-catalog.mjs';
import {assets as starter,collections as starterCollections} from './starter-build-catalog.mjs';
import {boutiqueAssets} from './boutique-build-catalog.mjs';
import {shoreAssets} from './shore-build-catalog.mjs';
import {sceneryAssets,sceneryCollections} from './scenery-build-catalog.mjs';
import {currentAssets} from './current-build-catalog.mjs';
let plazaNames=new Set(['kk-table_medium.glb','gc-bistro-table.glb','gc-cafe-chair-bentwood.glb','gc-cafe-counter.glb']);
export const catalogAssets=[...starter,...boutiqueAssets.map(a=>{const f=a.url.split('/').at(-1);return {...a,url:plazaNames.has(f)?'./plaza-kit/'+f:'./build-world-assets/boutique-models/'+f,zones:['ground','interior']}}),...shoreAssets.map(a=>({...a,url:'./layout-assets/Sunpetal_Fishing_Pier.glb',zones:['water-edge']})),...sceneryAssets,...currentAssets,...homeFixtures,...homeParts,...npcHomeAssets];
export const catalogCollections=[...starterCollections,...sceneryCollections];
export const catalogById=new Map(catalogAssets.map(a=>[a.id,a]));
export const catalogCategories=[['all','All'],['construction','House parts'],['homes','Homes'],['collections','Sets'],['furniture','Furniture'],['landscaping','Landscaping'],['decorations','Decor'],['lighting','Lighting'],['structures','Structures'],['paths','Paths & fences'],['seasonal','Seasonal'],['hobbies','Hobbies'],['transportation','Transport']];
const STO='sunpetal-build-catalog-placements-v1';
export function permittedHomePrefab(asset,region,scope){return !asset?.homePrefab||(scope==='home-lot'&&/^home-lot-(joy|tay)$/.test(region));}
export function readCatalogSave(region,storage=globalThis.localStorage){try{const a=JSON.parse(storage.getItem(STO)||'{}')[region];return Array.isArray(a)?a.filter(x=>x&&typeof x.id==='string'&&catalogById.has(x.asset)&&[x.x,x.z,x.yaw,x.scale,x.offset].every(Number.isFinite)&&typeof x.scope==='string'&&permittedHomePrefab(catalogById.get(x.asset),region,x.scope)&&(!catalogById.get(x.asset).homePrefab||x.scale===1)&&!(Array.isArray(x.children)&&x.children.some(c=>catalogById.get(c?.asset)?.homePrefab))).slice(0,256):[]}catch{return []}}
export function writeCatalogSave(region,items,storage=globalThis.localStorage){try{const data=JSON.parse(storage.getItem(STO)||'{}');data[region]=items;storage.setItem(STO,JSON.stringify(data));return true}catch{return false}}
export function blockedReason(choice,scope){
 if(choice.homePrefab)return scope==='home-lot'?null:'Build on your personal home lot';
 if(choice.part)return scope==='home-lot'?null:'Use a personal construction lot';
 if(choice.items){if(['water','seabed','roadside'].includes(choice.zone))return 'Travel or water placement hooks pending';if(choice.zone==='interior'&&scope==='outdoors')return 'Choose a room to place this set';if(choice.zone==='ground'&&scope!=='outdoors'&&scope!=='home-lot')return 'Outdoor collection';if(choice.items.some(i=>!catalogById.has(i.asset)))return 'Model unavailable';return null;}
 if(choice.category==='transportation'||choice.zones?.some(z=>['water','seabed','water-edge'].includes(z)))return 'Travel or water placement hooks pending';
 if(choice.zones?.length===1&&choice.zones[0]==='interior'&&scope==='outdoors')return 'Choose a room to place this item';
 if(scope!=='outdoors'&&scope!=='home-lot'&&['structures','paths'].includes(choice.category))return 'Outdoor decoration';
 return null;
}
const p2=(x,z,yaw)=>[x*Math.cos(yaw)+z*Math.sin(yaw),-x*Math.sin(yaw)+z*Math.cos(yaw)];
export function transformedMember(p,t){const [x,z]=p2(p.x,p.z,t.yaw);return {x:t.x+x,z:t.z+z,yaw:t.yaw+(p.yaw||0)}}
export function solidAsset(a,h){return h>.34&&!/flower|shrub|fern|grass|rug|pathway|straight_6m|blanket|cushion|pillow|tulip|lavender|lily|iris|rose_red|hibiscus|dish|cookie|bread|mug|pot_small/i.test(a.id)}
function categoryLabel(a){return a.label.replace(/Meshy Ai /i,'').replace(/ 20\d{6}.*/,'').replace(/ Texture Optimized/i,'').replace(/ V2$/,'')}
export function createCatalogRuntime({T,region,registry,scene,root,loader,ground,describe,bind,validate,placementOffset=()=>0,canRemove=()=>null}){
 const cache=new Map(),saved=readCatalogSave(region),records=new Map(),restored=[];
 async function source(id){const a=catalogById.get(id);if(!a)throw Error('Catalog item missing');if(!cache.has(id))cache.set(id,(a.part?Promise.resolve({scene:makeHomePiece(T,a)}):loader.loadAsync(a.url)).then(g=>{const model=g.scene;model.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(model);const s=bb.getSize(new T.Vector3());if(!Number.isFinite(s.x)||Math.max(s.x,s.y,s.z)<.0001)throw Error('Invalid catalog model');return {model,bb,size:s,asset:a};}).catch(e=>{cache.delete(id);throw e}));return cache.get(id)}
 async function make(id,scale){const {model,bb,size,asset}=await source(id);const s=asset.homePrefab?1:scale??(asset.targetSize?asset.targetSize/Math.max(size.x,size.y,size.z):asset.defaultScale||1);const node=new T.Group(),child=model.clone(true),mid=bb.getCenter(new T.Vector3());child.traverse(o=>{if(o.isMesh){o.castShadow=!o.material?.transparent&&o.geometry?.attributes?.position?.count>12;o.receiveShadow=true}});child.scale.setScalar(s);child.position.set(asset.part?0:-mid.x*s,-bb.min.y*s,asset.part?0:-mid.z*s);node.add(child);node.name=asset.label;return {node,asset,scale:s,size:size.clone().multiplyScalar(s)}}
 function specFor(asset,size,scope){return {name:categoryLabel(asset),raw:asset.id,asset,part:asset.part,homePrefab:asset.homePrefab===true,scope,r:asset.homePrefab?Math.hypot(size.x,size.z)/2:Math.max(.12,Math.min(5,(Math.max(size.x,size.z)*(/tree|pine|far|palm/i.test(asset.id)?.20:.5)))),height:size.y,w:size.x,d:size.z,solid:solidAsset(asset,size.y)};}
 const floor=(scope,x,z)=>scope==='outdoors'||scope==='home-lot'?ground(x,z):.165;
 function makeTest(m,scope){const e=specFor(m.asset,m.size,scope);describe?.(e);return e}
 async function prepare(choice,scope,initial){
  const err=blockedReason(choice,scope);if(err)throw Error(err);
  if(!permittedHomePrefab(choice,region,scope))throw Error('Build on your personal home lot');
  const items=choice.items??[{asset:choice.id,x:0,z:0,y:0,yaw:0,scale:undefined,parentIndex:null}];
  if(items.some(p=>!permittedHomePrefab(catalogById.get(p.asset),region,scope)))throw Error('Build on your personal home lot');
  if(records.size+items.length>256)throw Error('This biome already has 256 added pieces. Move existing items instead.');
  const members=await Promise.all(items.map(p=>make(p.asset,p.scale)));
  const preview=new T.Group();preview.name='Catalog placement preview';scene.add(preview);for(const m of members)preview.add(m.node);
  const offsets=members.map(m=>placementOffset(m.asset,scope));
  const floorAt=(x,z)=>floor(scope,x,z),tests=members.map((m,i)=>({...makeTest(m,scope),id:'pending|'+choice.id,offset:offsets[i],groundOffset:offsets[i],floorAt,layerFloorAt:floorAt}));
  const single=!choice.items&&members.length===1;
  function resolve(t){return single?resolveLayer(tests[0],t,registry.entries,t.layerMode??'auto'):{...t,offset:offsets[0],supportId:null};}
  let r=.35,h=0;for(let i=0;i<items.length;i++){const p=items[i],m=members[i];r=Math.max(r,Math.hypot(p.x,p.z)+tests[i].r);h=Math.max(h,m.size.y+(p.y||0));}
  function transforms(t){t=resolve(t);return items.map((p,i)=>({...transformedMember(p,t),base:0})).map((v,i,a)=>{const p=items[i];const parent=p.parentIndex;const g=parent!=null?floorAt(a[parent].x,a[parent].z):floorAt(v.x,v.z);return {...v,base:g+(single?t.offset:offsets[i])+(p.y||0),supportId:single?t.supportId:null,offset:single?t.offset:offsets[i]}})}
  const e={...(single?tests[0]:{}),id:'pending|'+choice.id,raw:choice.id,name:categoryLabel(choice),scope,r,height:h,current:{...initial,yaw:0,offset:offsets[0]},isNew:true,part:choice.part,homePrefab:choice.homePrefab===true,groundOffset:offsets[0],layerFloorAt:floorAt,floorAt:(x,z)=>floorAt(x,z)+(offsets[0]||0),choice,members,items,tests,preview,resolve,
    apply(t){t=resolve(t);const f=transforms(t);members.forEach((m,i)=>{m.node.position.set(f[i].x,f[i].base,f[i].z);m.node.rotation.y=f[i].yaw});this.current={...t};preview.updateMatrixWorld(true)},
    validate(t){t=resolve(t);const f=transforms(t);for(let i=0;i<items.length;i++){const p=items[i];if(p.parentIndex!=null)continue;const v=single?{...f[i],...t}:f[i],test={...tests[i],offset:v.offset};const err=validateLayer(test,v,registry.entries)||validate(test,v,registry.entries);if(err)return err;}return null;},
    cancel(){preview.removeFromParent()},
    thumb:()=>preview.clone(true)};
  let initialSpot=e.current;if(e.validate(initialSpot)||(region==='village'&&scope==='outdoors'&&Math.hypot(initialSpot.x,initialSpot.z)<9+e.r)){const steps=choice.homePrefab?[2,4,6,8,10]:scope==='outdoors'?[3,6,10,16,22]:[.75,1.5,2.5,3.5];outer:for(const d of steps){for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]){const v={x:initial.x+dx*d,z:initial.z+dz*d,yaw:0};if(!e.validate(v)){initialSpot=v;break outer;}}}}e.apply(initialSpot);return e;
 }
 // Store each ground piece as its own independently editable object, with its
 // small tabletop children parented to it so a moved table never leaves food floating.
 async function instantiate(record,prepared=null,strictRestore=false){
  const m=prepared??await make(record.asset,record.scale),node=m.node;
  if(!permittedHomePrefab(m.asset,region,record.scope))throw Error('Build on your personal home lot');
  const info={...specFor(m.asset,m.size,record.scope),id:record.id,offset:record.offset,groundOffset:Number.isFinite(record.groundOffset)?record.groundOffset:record.supportId?(record.scope==='home-lot'?Math.floor(record.offset/3)*3+.2:0):record.offset,floorAt:(x,z)=>floor(record.scope,x,z)};describe?.(info);
  if(m.asset.homePrefab||strictRestore&&!record.supportId){const reason=validate(info,record,registry.entries);if(reason)throw Error(reason);}
  node.position.set(record.x,floor(record.scope,record.x,record.z)+record.offset,record.z);node.rotation.y=record.yaw;root.add(node);
  for(const child of record.children??[]){const c=await make(child.asset,child.scale);c.node.position.set(child.dx,child.dy,child.dz);c.node.rotation.y=child.dyaw;node.add(c.node)}
  const binding=bind?.(info)??{};
  const e=registry.addObject(node,info.raw,{scope:record.scope,force:true,customId:record.id,floor:record.scope==='outdoors'||record.scope==='home-lot'?null:.165,onMove:(t,entry)=>binding.move?.(t,entry)});
  Object.assign(e,info);e.name=info.name;const layer={offset:record.offset,supportId:record.supportId??null,relX:record.relX,relZ:record.relZ,relYaw:record.relYaw};Object.assign(e.original,layer);Object.assign(e.current,layer);e.customRecord=record;e.binding=binding;binding.attach?.(e);binding.move?.(e.current,e);records.set(record.id,{record,e,node});return {record,e,node};
 }
 async function restore(){
  // Existing move edits and catalog creation records are separate stores. For
  // personal lots with a complete house, restore at the final edited position
  // before footprint checks; otherwise two legitimate moves may wrongly collide
  // at their stale original positions. Leave other regions' legacy saves alone.
  const strict=/^home-lot-(joy|tay)$/.test(region)&&saved.some(r=>catalogById.get(r.asset)?.homePrefab);
  let edits={};if(strict){try{edits=JSON.parse(globalThis.localStorage?.getItem('sunpetal-connected-decor-v1')||'{}')[region]||{}}catch{}}
  for(const record of saved.slice()){
   const t=edits[record.id],effective=strict&&t&&[t.x,t.z,t.yaw].every(Number.isFinite)?{...record,...t,offset:Number.isFinite(t.offset)?t.offset:record.offset}:record;
   try{await instantiate(effective,null,strict);restored.push(record.id)}
   catch(e){if(effective!==record){try{await instantiate(record,null,strict);restored.push(record.id);continue}catch{}}
    console.warn('Catalog item could not be restored',record.asset,e)}
  }
 }
 function persist(){return writeCatalogSave(region,[...records.values()].map(x=>x.record))}
 function deactivate(group,save=true){for(const x of group){x.node.removeFromParent();x.e.binding?.detach?.(x.e);registry.removeObject(x.e);records.delete(x.record.id)}if(save)persist()}
 function reactivate(group,save=true){for(const x of group){root.add(x.node);registry.restoreObject(x.e,x.node);x.e.binding?.attach?.(x.e);x.e.binding?.move?.(x.e.current,x.e);records.set(x.record.id,x)}if(save)persist()}
 async function commit(e,t,model){const err=e.validate(t);if(err)return err;e.apply(t);
  const items=e.items,group=[],byRoot=new Map(),id=()=>('custom|'+crypto.randomUUID());function top(i){const seen=new Set();while(items[i].parentIndex!=null&&!seen.has(i)){seen.add(i);i=items[i].parentIndex;}return i}
  for(let i=0;i<items.length;i++){if(items[i].parentIndex!=null)continue;const m=e.members[i],p=m.node.position,rec={id:id(),asset:m.asset.id,scale:m.scale,scope:e.scope,x:p.x,z:p.z,yaw:m.node.rotation.y,offset:p.y-floor(e.scope,p.x,p.z),groundOffset:e.tests[i].groundOffset,children:[]};if(items.length===1&&e.current.supportId){Object.assign(rec,{supportId:e.current.supportId,relX:e.current.relX,relZ:e.current.relZ,relYaw:e.current.relYaw});}byRoot.set(i,rec)}
  for(let i=0;i<items.length;i++){if(items[i].parentIndex==null)continue;const m=e.members[i],rec=byRoot.get(top(i));if(!rec)continue;const [dx,dz]=p2(m.node.position.x-rec.x,m.node.position.z-rec.z,-rec.yaw);rec.children.push({asset:m.asset.id,scale:m.scale,dx,dz,dy:m.node.position.y-(floor(rec.scope,rec.x,rec.z)+rec.offset),dyaw:m.node.rotation.y-rec.yaw});}
  e.cancel();
  try{for(const rec of byRoot.values()){const x=await instantiate(rec);group.push(x);model.register(x.e);}persist();model.recordAddition(group.map(q=>q.e),()=>deactivate(group),()=>reactivate(group));return null;
  }catch(err){deactivate(group);return 'Could not place the entire set: '+err.message;}
 }

 // A brush stroke is a single transaction. Validate each piece against the
 // already placed pieces (including the floor created earlier in this stroke).
 // Do not persist partial rooms or overwrite pre-existing wall openings.
 async function placePlan(plan,model){
  if(!/^home-lot-(joy|tay)$/.test(region))return 'Use these tools on a home lot.';
  const fresh=plan.items.filter(item=>!registry.entries.some(e=>samePlanPiece(item,e)));
  if(!fresh.length)return 'Those cells are already built.';
  if(records.size+fresh.length>256)return 'This lot has a 256-piece limit. Draw a smaller room.';
  const group=[],roomId='room|'+crypto.randomUUID();
  try{
   for(const item of fresh){
    const a=catalogById.get(item.asset);if(!a?.part)throw Error('Missing construction piece.');
    const m=await make(item.asset,1);
    const rec={id:'custom|'+crypto.randomUUID(),asset:a.id,scale:1,scope:'home-lot',x:item.x,z:item.z,yaw:item.yaw,offset:item.offset,groundOffset:item.offset,children:[],roomId};
    const e={...specFor(a,m.size,rec.scope),id:rec.id,offset:rec.offset,groundOffset:rec.offset,current:rec};
    const reason=validate(e,rec,registry.entries);if(reason)throw Error(reason);
    const x=await instantiate(rec,m);group.push(x);model.register(x.e);
   }
   if(!persist())throw Error('Could not save this build. The lot was unchanged.');
  }catch(e){deactivate(group,false);return e.message||'Could not build this room.'}
  model.recordAddition(group.map(x=>x.e),()=>deactivate(group),()=>reactivate(group));return null;
 }
 async function replaceWall(entry,assetId,model){
  if(!/^home-lot-(joy|tay)$/.test(region))return 'Use this tool on a home lot.';
  const old=records.get(entry?.customRecord?.id),a=catalogById.get(assetId);
  if(!old||!['wall','window','door','partition','glasswall','arch'].includes(entry.part)||!a?.part)return 'Choose a placed wall first.';
  if(dependentEntries(registry,entry).length)return 'Move attached decorations before replacing this wall.';
  let replacement=null;
  try{
   const m=await make(assetId,1),t=entry.current,rec={...old.record,asset:assetId,id:'custom|'+crypto.randomUUID(),x:t.x,z:t.z,yaw:t.yaw,offset:entry.offset,groundOffset:entry.offset,children:[]};
   const test={...specFor(a,m.size,rec.scope),id:rec.id,offset:rec.offset,current:rec};
   const other=registry.entries.filter(e=>e!==entry);const reason=validate(test,rec,other);if(reason)return reason;
   deactivate([old],false);replacement=await instantiate(rec,m);model.register(replacement.e);
   if(!persist())throw Error('Could not save the opening.');
  }catch(err){if(replacement)deactivate([replacement],false);if(!records.has(old.record.id))reactivate([old],false);return err.message||'Could not replace this wall.'}
  model.recordAddition([replacement.e],()=>{deactivate([replacement],false);reactivate([old]);},()=>{deactivate([old],false);reactivate([replacement]);});return null;
 }
 return {placePlan,replaceWall,prepare,commit,restore,size:()=>records.size,thumbnail:async choice=>{const m=await make(choice.id);return {...m, name:categoryLabel(choice),thumb:()=>m.node.clone(true)}},removeAdded(e,model){const x=records.get(e.customRecord?.id);if(!x)return false;if(dependentEntries(registry,e).length)return 'Move the items resting on this surface first.';const err=canRemove(e,registry.entries);if(err)return err;deactivate([x]);model.recordRemoval(e,()=>reactivate([x]),()=>deactivate([x]));return true;}};
}
