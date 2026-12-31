import {canLayer,resolveLayer,validateLayer,dependentEntries,canAdjustHeight,manualHeightBase,manualHeightLimit} from './build-layering.mjs?v=build-v4';
import {homeParts,makeHomePiece} from './home-parts-catalog.mjs?v=room-tools-1';
import {samePlanPiece,planConstruction} from './home-room-plan.mjs?v=build-v3';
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
export function createCatalogRuntime({T,treeBreeze=null,region,registry,scene,root,loader,ground,describe,bind,validate,placementOffset=()=>0,canRemove=()=>null}){
 const cache=new Map(),saved=readCatalogSave(region),records=new Map(),restored=[];
 async function source(id){const a=catalogById.get(id);if(!a)throw Error('Catalog item missing');if(!cache.has(id))cache.set(id,(a.part?Promise.resolve({scene:makeHomePiece(T,a)}):loader.loadAsync(a.url)).then(g=>{const model=g.scene;model.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(model);const s=bb.getSize(new T.Vector3());if(!Number.isFinite(s.x)||Math.max(s.x,s.y,s.z)<.0001)throw Error('Invalid catalog model');return {model,bb,size:s,asset:a};}).catch(e=>{cache.delete(id);throw e}));return cache.get(id)}
 async function make(id,scale){const {model,bb,size,asset}=await source(id);const s=asset.homePrefab?1:scale??(asset.targetSize?asset.targetSize/Math.max(size.x,size.y,size.z):asset.defaultScale||1);const node=new T.Group(),child=model.clone(true),mid=bb.getCenter(new T.Vector3());child.traverse(o=>{if(o.isMesh){o.castShadow=!o.material?.transparent&&o.geometry?.attributes?.position?.count>12;o.receiveShadow=true}});child.scale.setScalar(s);child.position.set(asset.part?0:-mid.x*s,-bb.min.y*s,asset.part?0:-mid.z*s);node.add(child);node.name=asset.label;treeBreeze?.attachTree(child,asset.url??asset.label,{shadows:true});return {node,asset,scale:s,size:size.clone().multiplyScalar(s)}}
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
  function resolve(t){
   if(single)return resolveLayer(tests[0],t,registry.entries,t.layerMode??'auto');
   if(t.layerMode==='manual')return {...t,offset:manualHeightBase(e,t,registry.entries)+(Number.isFinite(t.manualHeight)?t.manualHeight:NaN),supportId:null};
   return {...t,offset:offsets[0],manualHeight:undefined,layerMode:t.layerMode??'auto',supportId:null};
  }
  let r=.35,h=0;for(let i=0;i<items.length;i++){const p=items[i],m=members[i];r=Math.max(r,Math.hypot(p.x,p.z)+tests[i].r);h=Math.max(h,m.size.y+(p.y||0));}
  function transforms(t){t=resolve(t);return items.map((p,i)=>({...transformedMember(p,t),base:0})).map((v,i,a)=>{
   const p=items[i],parent=p.parentIndex,manual=t.layerMode==='manual',rootIndex=parent!=null?parent:i,rv=a[rootIndex]||v;
   const g=parent!=null?floorAt(rv.x,rv.z):floorAt(v.x,v.z);
   const baseOffset=single?t.offset:manual?manualHeightBase(tests[rootIndex],rv,registry.entries)+t.manualHeight:offsets[i];
   const offset=baseOffset+(p.y||0);
   return {...v,base:g+offset,supportId:single?t.supportId:null,offset:single?t.offset:manual?offset:offsets[i],layerMode:manual?'manual':t.layerMode??'auto',manualHeight:manual?(single?t.manualHeight:offset-manualHeightBase(tests[i],v,registry.entries)):undefined}
  })}
  const e={...(single?tests[0]:{}),id:'pending|'+choice.id,raw:choice.id,name:categoryLabel(choice),scope,r,height:h,current:{...initial,yaw:0,offset:offsets[0]},isNew:true,part:choice.part,homePrefab:choice.homePrefab===true,groundOffset:offsets[0],layerFloorAt:floorAt,floorAt:(x,z)=>floorAt(x,z)+(offsets[0]||0),choice,members,items,tests,preview,resolve,
    apply(t){t=resolve(t);const f=transforms(t);members.forEach((m,i)=>{m.node.position.set(f[i].x,f[i].base,f[i].z);m.node.rotation.y=f[i].yaw});this.current={...t};preview.updateMatrixWorld(true)},
    validate(t){t=resolve(t);if(t.layerMode==='manual'&&(!canAdjustHeight(e)||!Number.isFinite(t.manualHeight)||t.manualHeight<0||t.manualHeight>manualHeightLimit(e,t,registry.entries)+.001))return 'Keep manual height within the current floor and eligible items.';const f=transforms(t);for(let i=0;i<items.length;i++){const p=items[i];if(p.parentIndex!=null)continue;const v=single?{...f[i],...t}:f[i],test={...tests[i],offset:v.offset};const err=validateLayer(test,v,registry.entries)||validate(test,v,registry.entries);if(err)return err;}return null;},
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
  if(m.asset.homePrefab||record.layerMode==='manual'||strictRestore&&!record.supportId){const reason=validateLayer(info,record,registry.entries)||validate(info,record,registry.entries);if(reason)throw Error(reason);}
  node.position.set(record.x,floor(record.scope,record.x,record.z)+record.offset,record.z);node.rotation.y=record.yaw;root.add(node);
  for(const child of record.children??[]){const c=await make(child.asset,child.scale);c.node.position.set(child.dx,child.dy,child.dz);c.node.rotation.y=child.dyaw;node.add(c.node)}
  const binding=bind?.(info)??{};
  const e=registry.addObject(node,info.raw,{scope:record.scope,force:true,customId:record.id,floor:record.scope==='outdoors'||record.scope==='home-lot'?null:.165,onMove:(t,entry)=>binding.move?.(t,entry)});
  Object.assign(e,info);e.name=info.name;const layer={offset:record.offset,supportId:record.supportId??null,relX:record.relX,relZ:record.relZ,relYaw:record.relYaw,layerMode:record.layerMode??'auto',manualHeight:record.manualHeight};Object.assign(e.original,layer);Object.assign(e.current,layer);e.customRecord=record;e.binding=binding;binding.attach?.(e);binding.move?.(e.current,e);records.set(record.id,{record,e,node});return {record,e,node};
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
  for(let i=0;i<items.length;i++){if(items[i].parentIndex!=null)continue;const m=e.members[i],p=m.node.position,rec={id:id(),asset:m.asset.id,scale:m.scale,scope:e.scope,x:p.x,z:p.z,yaw:m.node.rotation.y,offset:p.y-floor(e.scope,p.x,p.z),groundOffset:e.tests[i].groundOffset,children:[]};if(items.length===1&&e.current.supportId){Object.assign(rec,{supportId:e.current.supportId,relX:e.current.relX,relZ:e.current.relZ,relYaw:e.current.relYaw});}
   if(e.current.layerMode==='manual'){rec.layerMode='manual';rec.manualHeight=rec.offset-manualHeightBase(e.tests[i],rec,registry.entries);}
   byRoot.set(i,rec)}
  for(let i=0;i<items.length;i++){if(items[i].parentIndex==null)continue;const m=e.members[i],rec=byRoot.get(top(i));if(!rec)continue;const [dx,dz]=p2(m.node.position.x-rec.x,m.node.position.z-rec.z,-rec.yaw);rec.children.push({asset:m.asset.id,scale:m.scale,dx,dz,dy:m.node.position.y-(floor(rec.scope,rec.x,rec.z)+rec.offset),dyaw:m.node.rotation.y-rec.yaw});}
  e.cancel();
  try{for(const rec of byRoot.values()){const x=await instantiate(rec);group.push(x);model.register(x.e);}if(!persist())throw Error('Could not save the placement. Nothing was added.');model.recordAddition(group.map(q=>q.e),()=>deactivate(group),()=>reactivate(group));return null;
  }catch(err){deactivate(group,false);return 'Could not place the entire set: '+err.message;}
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
    const rec={id:'custom|'+crypto.randomUUID(),asset:a.id,scale:1,scope:'home-lot',x:item.x,z:item.z,yaw:item.yaw,offset:item.offset,groundOffset:item.offset,children:[],roomId,roomKind:plan.kind||'brush'};
    const e={...specFor(a,m.size,rec.scope),id:rec.id,offset:rec.offset,groundOffset:rec.offset,current:rec};
    const reason=validate(e,rec,registry.entries);if(reason)throw Error(reason);
    const x=await instantiate(rec,m);group.push(x);model.register(x.e);
   }
   if(!persist())throw Error('Could not save this build. The lot was unchanged.');
  }catch(e){deactivate(group,false);return e.message||'Could not build this room.'}
  model.recordAddition(group.map(x=>x.e),()=>deactivate(group),()=>reactivate(group),plan.width+' × '+plan.depth+' m build');return null;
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

 const wallTypes=new Set(['wall','window','door','partition','glasswall','arch']);
 const floorTypes=new Set(['floor','stonefloor','porch']);
 function roomAt(point,level){
  const off=level*3,hit=registry.entries.find(e=>e.customRecord?.roomId&&floorTypes.has(e.part)&&Math.abs(e.offset-off)<.05&&Math.abs(e.current.x-point.x)<1.02&&Math.abs(e.current.z-point.z)<1.02);
  if(!hit)return {error:'Tap the floor of a room created with the Room tool.'};
  const id=hit.customRecord.roomId,group=registry.entries.filter(e=>e.customRecord?.roomId===id),floors=group.filter(e=>floorTypes.has(e.part)),walls=group.filter(e=>wallTypes.has(e.part));
  if(!floors.length||!walls.length)return {error:'This is a floor stroke, not a complete room.'};
  const bounds={x0:Math.min(...floors.map(e=>e.current.x))-1,x1:Math.max(...floors.map(e=>e.current.x))+1,z0:Math.min(...floors.map(e=>e.current.z))-1,z1:Math.max(...floors.map(e=>e.current.z))+1};
  const theme=walls.find(e=>e.asset?.theme)?.asset.theme||'blossom',plan=planConstruction('room',{x:bounds.x0,z:bounds.z0},{x:bounds.x1,z:bounds.z1},{theme,level});
  if(plan.items.filter(i=>i.kind==='floor').length!==floors.length||!plan.items.every(i=>group.some(e=>samePlanPiece(i,e))))return {error:'That room shares or has missing pieces. Finish its walls and floor before moving or resizing it.'};
  const near=registry.entries.some(e=>!group.includes(e)&&floorTypes.has(e.part)&&Math.abs(e.offset-off)<.05&&(
    (Math.abs(e.current.x-bounds.x0+1)<.04||Math.abs(e.current.x-bounds.x1-1)<.04)&&e.current.z>bounds.z0&&e.current.z<bounds.z1||
    (Math.abs(e.current.z-bounds.z0+1)<.04||Math.abs(e.current.z-bounds.z1-1)<.04)&&e.current.x>bounds.x0&&e.current.x<bounds.x1));
  if(near)return {error:'This room shares a wall with another room. Shared-wall room editing is not ready yet.'};
  return {id,level,theme,bounds,width:bounds.x1-bounds.x0,depth:bounds.z1-bounds.z0,members:group};
 }
 function roomContents(room){
  const b=room.bounds,level=room.level;
  return registry.entries.filter(e=>e.customRecord&&e.current.x>b.x0+.02&&e.current.x<b.x1-.02&&e.current.z>b.z0+.02&&e.current.z<b.z1-.02&&(
   (!e.part||['stairs','post','windowbox','beam','rail'].includes(e.part))&&e.offset>=level*3-.04&&e.offset<(level+1)*3-.02||
   ['roof','glassroof','chimney'].includes(e.part)&&e.offset>=(level+1)*3-.05&&e.offset<(level+2)*3));
 }
 function currentRecord(e){const r=records.get(e.customRecord.id)?.record,t=e.current;return {...r,x:t.x,z:t.z,yaw:t.yaw,offset:t.offset??e.offset,groundOffset:e.groundOffset??r.offset,supportId:t.supportId??null,relX:t.relX,relZ:t.relZ,relYaw:t.relYaw,layerMode:t.layerMode,manualHeight:t.manualHeight};}
 async function replaceRoomGroup(oldEntries,newRecords,model,label){
  const original=[...new Set(oldEntries)].map(e=>records.get(e.customRecord?.id));if(original.some(x=>!x))return 'Some room pieces are not editable.';
  if(records.size-original.length+newRecords.length>256)return 'The new room would exceed the lot piece limit.';
  const oldSet=new Set(oldEntries),prior=registry.entries.filter(e=>!oldSet.has(e)&&!validate(e,e.current,registry.entries));
  const newIds=new Map(newRecords.map(r=>[r.id,'custom|'+crypto.randomUUID()]));
  const next=newRecords.map(r=>({...r,id:newIds.get(r.id),supportId:newIds.get(r.supportId)??r.supportId??null}));
  const priority=r=>{const p=catalogById.get(r.asset)?.part;return floorTypes.has(p)?0:wallTypes.has(p)?1:r.supportId?4:['roof','glassroof','chimney'].includes(p)?3:2};
  next.sort((a,b)=>priority(a)-priority(b));const placed=[];
  try{
   deactivate(original,false);
   for(const rec of next){const a=catalogById.get(rec.asset);if(!a)throw Error('Room piece no longer exists.');const m=await make(rec.asset,rec.scale),test={...specFor(a,m.size,rec.scope),id:rec.id,offset:rec.offset,groundOffset:rec.groundOffset,current:rec};
    const reason=validate(test,rec,registry.entries);if(reason)throw Error(reason);
    const x=await instantiate(rec,m);placed.push(x);model.register(x.e);
   }
   for(const q of prior){const reason=validate(q,q.current,registry.entries);if(reason)throw Error('This edit would leave an existing piece unsupported. '+reason);}
   if(!persist())throw Error('Could not save the edit.');
  }catch(e){deactivate(placed,false);reactivate(original,false);return e.message||'Room edit could not be completed.'}
  model.recordAddition(placed.map(x=>x.e),()=>{deactivate(placed,false);reactivate(original);},()=>{deactivate(original,false);reactivate(placed);},label);return null;
 }
 async function editRoom(room,action,value,model){
  const b=room.bounds,check=roomAt({x:(b.x0+b.x1)/2,z:(b.z0+b.z1)/2},room.level);
  if(check.error||check.id!==room.id)return check.error||'Room changed. Please select it again.';
  room=check;const contents=roomContents(room),old=[...new Set([...room.members,...contents])],source=old.map(currentRecord);
  if(action==='move'){const dx=value.dx,dz=value.dz;if(!dx&&!dz)return 'Drag to a new position.';if(!Number.isFinite(dx)||!Number.isFinite(dz)||dx%2||dz%2)return 'Move the room on the 2m grid.';
   return replaceRoomGroup(old,source.map(r=>({...r,x:r.x+dx,z:r.z+dz})),model,'room move');
  }
  if(action==='rotate'){
   return replaceRoomGroup(old,source.map(r=>({...r,x:b.x0+room.depth-(r.z-b.z0),z:b.z0+(r.x-b.x0),yaw:r.yaw-Math.PI/2})),model,'room rotation');
  }
  if(action!=='resize')return 'Unknown room action.';
  const x1=value.x1,z1=value.z1;if(x1===b.x1&&z1===b.z1)return 'Drag to a new room size.';
  if(!Number.isFinite(x1)||!Number.isFinite(z1)||x1%2||z1%2||x1<b.x0+2||z1<b.z0+2||x1>10||z1>10)return 'Keep the resized room inside the build grid.';
  if(contents.some(e=>['roof','glassroof','chimney','stairs'].includes(e.part)))return 'Remove the roof or stairs before resizing this room.';
  for(const e of contents){const t=e.current,hx=Math.min((e.w||0)/2,5),hz=Math.min((e.d||0)/2,5);if(t.x-hx<b.x0-.04||t.x+hx>x1+.04||t.z-hz<b.z0-.04||t.z+hz>z1+.04)return 'Move furniture out of the area being removed first.';}
  const plan=planConstruction('room',{x:b.x0,z:b.z0},{x:x1,z:z1},{level:room.level,theme:room.theme});
  const openings=room.members.filter(e=>['door','window'].includes(e.part));
  const movedOpenings=openings.map(e=>{const t=e.current;return {e,x:Math.abs(t.x-b.x1)<.06?x1:t.x,z:Math.abs(t.z-b.z1)<.06?z1:t.z,yaw:t.yaw}});
  if(movedOpenings.some(o=>!plan.items.some(i=>wallTypes.has(i.kind)&&Math.hypot(i.x-o.x,i.z-o.z)<.06&&Math.abs(Math.sin(i.yaw-o.yaw))<.05)))return 'Resizing would remove a window or door. Move the opening first.';
  const built=plan.items.map(i=>{const prior=room.members.find(e=>samePlanPiece(i,e)),opening=movedOpenings.find(o=>Math.hypot(i.x-o.x,i.z-o.z)<.06&&Math.abs(Math.sin(i.yaw-o.yaw))<.05&&wallTypes.has(i.kind));
   const asset=opening?opening.e.customRecord.asset:i.kind==='door'&&openings.length?'homepart_'+room.theme+'_wall':prior&&!['door','window'].includes(prior.part)?prior.customRecord.asset:i.asset;
   return {id:prior?.customRecord.id||'new|'+crypto.randomUUID(),asset,scale:1,scope:'home-lot',x:i.x,z:i.z,yaw:i.yaw,offset:i.offset,groundOffset:i.offset,children:[],roomId:room.id,roomKind:'room'};
  });
  return replaceRoomGroup(old,[...built,...contents.filter(e=>!room.members.includes(e)).map(currentRecord)],model,'room resize');
 }
 // Multi-selection deletion is atomic; original scenery never enters this path.
 function prepareRemoval(selection,whole=selection){
  const chosen=[...new Set(selection)],group=chosen.map(e=>records.get(e?.customRecord?.id));
  if(!group.length)return 'Select at least one placed item.';
  if(group.some((x,i)=>!x||x.e!==chosen[i]||chosen[i].isNew))return 'Only player-placed catalog pieces can be deleted.';
  const selected=new Set(whole);
  if(chosen.length===1&&selected.size===1){const reason=canRemove(chosen[0],registry.entries);if(reason)return reason;}
  for(const e of chosen)if(dependentEntries(registry,e).some(c=>!selected.has(c)))return 'Select the objects on top of that surface as well, or move them first.';
  if(/^home-lot-(joy|tay)$/.test(region)&&chosen.some(e=>['floor','stonefloor','porch','wall','window','door','glasswall','partition','arch','post'].includes(e.part))){
   const remaining=registry.entries.filter(e=>!selected.has(e));
   for(const q of remaining){if(validate(q,q.current,registry.entries))continue;const reason=validate(q,q.current,remaining);if(reason)return 'Select the supported pieces too. '+reason;}
  }
  function remove(){deactivate(group,false);if(!persist()){reactivate(group,false);return false}return true}
  function restore(){reactivate(group,false);if(!persist()){deactivate(group,false);return false}return true}
  return {remove,restore};
 }
 function removeAddedGroup(selection,model){
  const op=prepareRemoval(selection);if(typeof op==='string')return op;
  if(!op.remove())return 'Could not save the deletion. Nothing was removed.';
  model.recordRemoval({...selection[0],name:selection.length===1?selection[0].name:selection.length+' selected items'},op.restore,op.remove);return true;
 }
 return {roomAt,editRoom,prepareRemoval,removeAddedGroup,placePlan,replaceWall,prepare,commit,restore,size:()=>records.size,thumbnail:async choice=>{const m=await make(choice.id);return {...m, name:categoryLabel(choice),thumb:()=>m.node.clone(true)}},removeAdded(e,model){return removeAddedGroup([e],model);}};
}
