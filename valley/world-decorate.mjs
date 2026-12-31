import {homeBuildURL,homeLotName,homeLotPlayer,readyHomesURL} from './home-navigation.mjs?v=life-1';
import {snapHomePosition} from './home-parts-catalog.mjs?v=room-tools-1';
import {tutorialAction} from './tutorial.mjs?v=gameplay-2';
import {catalogAssets,catalogCollections,catalogCategories,blockedReason} from './world-build-catalog.mjs?v=delete-1';
import {layerProfile,canLayer,resolveLayer,validateLayer,attachedTransform,dependentEntries,layerRayPoint,canAdjustHeight,manualHeightBase,manualHeightLimit,manualHeightValue,heightTarget,heightStep} from './build-layering.mjs?v=actual-edit-1';
// Edit only registered existing individual props; no cloning or new items.
// Independent per-region saves. Scene keys are tied to authored asset + original position.
export const STORE='sunpetal-connected-decor-v1';
export const editableName=(n)=>n==="tp-street_lantern"||!/gate|bus|cookout|shelter|pavilion|pier|mine|signpost|lantern|mooring|water_lily|tide_pool|_ripe|_empty|harvest|pickup|crystal|mushroom|berry|grass|cattail|stall|ice_sculpture/i.test(n)&&/bench|basket|bowl|bread|cookie|crate|barrel|chair|table|plant|pot_|flower|shrub|bush|tree|_far|rock|sandstone|agave|cactus|palm|blossom|log|stump|fern|oars|rowboat|rug|picnic|shelf|armchair|desk/i.test(n);
export const labelFor=n=>n.replace(/^\d+_|^interior-|^Sunpetal_|^tp-|^gc-|^kk-|^kr-|^Prop_|^Forest_|^desert-|^beach-/gi,'').replace(/_SeatFit|_Far|_Tree|_Ready|_Group|_Common|_\d+$/gi,'').replace(/[_-]/g,' ').replace(/\b\w/g,m=>m.toUpperCase()).replace(/Parkbench/i,'Park bench');
export function loadEdits(region,storage=globalThis.localStorage){try{const v=JSON.parse(storage?.getItem(STORE)||'{}')[region];if(!v||typeof v!=='object')return {};return Object.fromEntries(Object.entries(v).filter(([,t])=>t&&[t.x,t.z,t.yaw].every(Number.isFinite)));}catch{return {}}}
export function saveEdits(region,edits,storage=globalThis.localStorage){try{const all=JSON.parse(storage.getItem(STORE)||'{}');all[region]=edits;storage.setItem(STORE,JSON.stringify(all));return true}catch{return false}}
function diff(a,b){return Math.hypot(a.x-b.x,a.z-b.z)>.001||Math.abs(a.yaw-b.yaw)>.001||Math.abs((a.offset??0)-(b.offset??0))>.001||(a.supportId??null)!==(b.supportId??null)||(a.layerMode??'auto')!==(b.layerMode??'auto')||Math.abs((a.manualHeight??0)-(b.manualHeight??0))>.001}
export function createRegistry(T,region,ground){
 const entries=[],roots=[],rootMap=new WeakMap(),instMap=new WeakMap(),keys=new Map();
 const registry={entries,roots,rootMap,instMap};
 const downRay=new T.Raycaster(),down=new T.Vector3(0,-1,0),carryGuard=new Set();
 function carry(parent){if(carryGuard.has(parent.id))return;carryGuard.add(parent.id);try{for(const child of dependentEntries(registry,parent)){const t=child.current;if([t.relX,t.relZ,t.relYaw].every(Number.isFinite))child.apply(attachedTransform(child,parent,t));}}finally{carryGuard.delete(parent.id)}}
 function idFor(name,x,z,scope){const k=[scope,name,x.toFixed(3),z.toFixed(3)].join('|'),num=keys.get(k)||0;keys.set(k,num+1);return k+'|'+num}
 function width(name,size){const r=Math.max(size.x,size.z)*.5;return /tree|pine|_far|palm|blossom/i.test(name)?Math.min(1.4,Math.max(.30,r*.28)):Math.max(.10,Math.min(3.4,r*.78));}
 function addObject(o,name,{scope='outdoors',floor=null,onMove=null,force=false,block=null,customId=null}={}){
  if(!force&&!editableName(name))return null;o.updateWorldMatrix(true,true);
  const p=o.getWorldPosition(new T.Vector3()),q=o.getWorldQuaternion(new T.Quaternion()),rot=new T.Euler().setFromQuaternion(q,'YXZ'),yaw=rot.y;
  const box=new T.Box3().setFromObject(o),size=box.getSize(new T.Vector3()),base=floor??ground(p.x,p.z),bottomDelta=box.min.y-p.y,offset=box.min.y-base;
  // Existing objects may already be rotated; measure their actual footprint in
  // their local yaw frame so a rotated table has the same usable top.
  const unrot=new T.Matrix4().makeRotationY(-yaw),localBox=new T.Box3(),bb=new T.Box3(),m=new T.Matrix4();o.traverse(n=>{if(!n.isMesh||!n.geometry)return;if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();bb.copy(n.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(unrot,n.matrixWorld));localBox.union(bb)});const extent=localBox.isEmpty()?size:localBox.getSize(new T.Vector3());
  const initial={x:p.x,z:p.z,yaw,offset,supportId:null};
  const entry={id:customId??idFor(name,p.x,p.z,scope),name:labelFor(name),raw:name,scope,r:width(name,size),height:size.y,w:extent.x,d:extent.z,offset,groundOffset:offset,block,original:{...initial},current:{...initial},
    thumb:()=>{const c=o.clone(true);c.position.set(0,0,0);c.rotation.set(0,0,0);return c;},floorAt:(x,z)=>floor??ground(x,z),
    surfaceMeasure(x,z,y){downRay.set(new T.Vector3(x,y+.1,z),down);downRay.near=0;downRay.far=.22;const hits=downRay.intersectObject(o,true);return hits.length&&Math.abs(hits[0].point.y-y)<.065?hits[0].point.y:null},
    apply(t){const off=Number.isFinite(t.offset)?t.offset:this.offset;const v=new T.Vector3(t.x,this.floorAt(t.x,t.z)+off-bottomDelta,t.z);o.parent.worldToLocal(v);o.position.copy(v);const parentQ=o.parent.getWorldQuaternion(new T.Quaternion());o.quaternion.copy(parentQ.invert().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),t.yaw)));o.updateMatrixWorld(true);this.offset=off;this.current={...t,offset:off,supportId:t.supportId??null};onMove?.(this.current,this,o);carry(this);}};
  if(canLayer(entry)&&offset>.30&&scope!=='home-lot')entry.groundOffset=0;
  entries.push(entry);roots.push(o);rootMap.set(o,entry);return entry;
 }
 // All submeshes of one instanced model share the same placement and id.
 function addInstance(name,x,z,yaw,scale,{scope='outdoors',offset=0,size,parts,onMove=null,force=false}){
  if(!force&&!editableName(name))return null;
  const initial={x,z,yaw,offset,supportId:null},entry={id:idFor(name,x,z,scope),name:labelFor(name),raw:name,scope,r:width(name,size),height:size.y,w:size.x,d:size.z,offset,groundOffset:offset,original:{...initial},current:{...initial},
   thumb:()=>{const g=new T.Group();for(const [mesh] of parts)g.add(new T.Mesh(mesh.geometry,mesh.material));g.scale.setScalar(scale);return g;},floorAt:(x,z)=>ground(x,z),apply(t){const off=Number.isFinite(t.offset)?t.offset:this.offset;const m=new T.Matrix4(),q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),t.yaw),p=new T.Vector3(t.x,ground(t.x,t.z)+off,t.z),s=new T.Vector3(scale,scale,scale);m.compose(p,q,s);for(const [mesh,i] of parts){mesh.setMatrixAt(i,m);mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()}this.offset=off;this.current={...t,offset:off,supportId:t.supportId??null};onMove?.(this.current,this);carry(this);}};
  for(const [mesh,i] of parts){if(!instMap.has(mesh)){instMap.set(mesh,new Map());roots.push(mesh)}instMap.get(mesh).set(i,entry)}entries.push(entry);return entry;
 }
 function removeObject(e){const i=entries.indexOf(e);if(i>=0)entries.splice(i,1);for(let j=roots.length-1;j>=0;j--)if(rootMap.get(roots[j])===e){rootMap.delete(roots[j]);roots.splice(j,1)}}
 function restoreObject(e,o){if(!entries.includes(e)){entries.push(e);roots.push(o);rootMap.set(o,e)}}
 return Object.assign(registry,{addObject,addInstance,removeObject,restoreObject,carry});
}
// Validate the whole supported family at its proposed transform before committing.
export function validatePlacementFamily(registry,changes,validate){
 const targets=new Map(changes.map(({entry,target})=>[entry.id,target]));
 const moved=new Set(targets.keys());
 function visit(parent,seen=new Set()){
  if(seen.has(parent.id))return;seen.add(parent.id);
  const next=targets.get(parent.id);if(!next)return;
  for(const child of dependentEntries(registry,parent)){
   if(!targets.has(child.id)){
    const rel=child.current;if(![rel.relX,rel.relZ,rel.relYaw].every(Number.isFinite))continue;
    targets.set(child.id,attachedTransform(child,{...parent,current:next,offset:next.offset,surfaceMeasure:null},rel));
   }
   moved.add(child.id);visit(child,seen);
  }
 }
 for(const change of changes)visit(change.entry);
 const virtual=registry.entries.map(e=>targets.has(e.id)?{...e,current:targets.get(e.id),offset:targets.get(e.id).offset,surfaceMeasure:null}:e);
 for(const item of virtual){
  if(!moved.has(item.id))continue;const t=targets.get(item.id);
  const err=validateLayer(item,t,virtual)||validate(item,t,virtual);
  if(err)return item.name+': '+err;
 }
 return null;
}
export function makeEditModel(registry,region,validate,storage=globalThis.localStorage){
 const byId=new Map(registry.entries.map(e=>[e.id,e])),edits=loadEdits(region,storage),undo=[],redo=[];
 function record(e,seen=new Set()){if(seen.has(e.id))return;seen.add(e.id);if(diff(e.current,e.original))edits[e.id]={...e.current};else delete edits[e.id];for(const child of dependentEntries(registry,e))record(child,seen);}
 function authoredVisibility(e,deleted){const o=e.authoredRoot;if(!o)return;o.visible=!deleted;e.onDeleteVisibility?.(deleted);if(deleted)registry.removeObject(e);else registry.restoreObject(e,o);}
 for(const e of [...registry.entries])if((e.authoredLot||e.deletableOriginal)&&edits[e.id]?.deleted===true)authoredVisibility(e,true);
 function checked(e,t){return validateLayer(e,t,registry.entries)||validate(e,t,registry.entries)||((t.layerMode==='manual'||e.current?.layerMode==='manual')&&dependentEntries(registry,e).length?validatePlacementFamily(registry,[{entry:e,target:t}],validate):null)}
 function apply(e,t){e.apply(t);record(e);}
 // First restore unlayered moves; then attach layered items in dependency order.
 // A tabletop prop follows the already-restored table rather than floating at
 // a stale world coordinate. Legacy x/z/yaw-only edits retain their original Y.
 for(const e of registry.entries){const saved=edits[e.id];if(!saved||saved.supportId)continue;const t={...e.current,...saved};if(!checked(e,t))e.apply(t);else delete edits[e.id];}
 for(let pass=0;pass<3;pass++)for(const e of registry.entries){const saved=edits[e.id],t=saved?.supportId?saved:!saved&&e.current.supportId?e.current:null;if(!t||![t.relX,t.relZ,t.relYaw].every(Number.isFinite))continue;const parent=byId.get(t.supportId);if(!parent)continue;const resolved=attachedTransform(e,parent,t);if(!checked(e,resolved))e.apply(resolved);}
 function commit(e,t,from=e.current){const err=checked(e,t);if(err)return err;if(!diff(from,t))return null;apply(e,t);if(!saveEdits(region,edits,storage)){apply(e,from);return 'Could not save placement. Original position restored.';}undo.push({id:e.id,from:{...from},to:{...t}});redo.length=0;return null}
 // Multiple player-placed props are one atomic height transaction/undo.
 function commitGroup(changes,label='Height adjustment'){
  const unique=[...new Map(changes.map(c=>[c.entry.id,c])).values()];
  const actual=unique.filter(c=>diff(c.entry.current,c.target));
  if(!actual.length)return null;
  const err=validatePlacementFamily(registry,actual,validate);if(err)return err;
  const snapshots=actual.map(c=>({entry:c.entry,from:{...c.entry.current},to:{...c.target}}));
  function applyGroup(which){for(const h of snapshots)apply(h.entry,h[which]);return saveEdits(region,edits,storage);}
  if(!applyGroup('to')){applyGroup('from');return 'Could not save group. Original positions restored.';}
  undo.push({kind:'heightGroup',entry:{...actual[0].entry,name:label},undo:()=>applyGroup('from'),redo:()=>applyGroup('to')});redo.length=0;return null;
 }
 function prepareAuthoredRemoval(group,whole=group){
  const chosen=[...new Set(group)],all=new Set(whole);
  if(!chosen.length||chosen.some(e=>!(e.authoredLot||e.deletableOriginal)||!registry.entries.includes(e)))return 'Select removable existing decorations only.';
  if(chosen.some(e=>dependentEntries(registry,e).some(c=>!all.has(c))))return 'Select the items on top of this decoration as well, or move them first.';
  const before=chosen.map(e=>({e,record:edits[e.id]?{...edits[e.id]}:null}));
  function set(deleted){
   const old=before.map(({e})=>[e.id,edits[e.id]]);
   for(const {e,record} of before){if(deleted)edits[e.id]={...e.current,deleted:true};else if(record)edits[e.id]={...record};else delete edits[e.id]}
   if(!saveEdits(region,edits,storage)){for(const [id,v] of old){if(v)edits[id]=v;else delete edits[id]}return false}
   for(const {e} of before)authoredVisibility(e,deleted);return true;
  }
  return {remove:()=>set(true),restore:()=>set(false)};
 }
 function removeGroup(group,catalogRuntime){
  const chosen=[...new Set(group)],authored=chosen.filter(e=>e.authoredLot||e.deletableOriginal),custom=chosen.filter(e=>e.customRecord);
  if(!chosen.length||authored.length+custom.length!==chosen.length)return 'Select removable items first.';
  const a=authored.length?prepareAuthoredRemoval(authored,chosen):null,c=custom.length?catalogRuntime?.prepareRemoval(custom,chosen):null;
  if(typeof a==='string')return a;if(typeof c==='string')return c;if(custom.length&&!c)return 'Catalog deletion is unavailable.';
  function remove(){if(a&&!a.remove())return false;if(c&&!c.remove()){a?.restore();return false}return true}
  function restore(){if(c&&!c.restore())return false;if(a&&!a.restore()){c?.remove();return false}return true}
  if(!remove())return 'Could not save deletion. Nothing changed.';
  undo.push({kind:'remove',entry:{...chosen[0],name:chosen.length===1?chosen[0].name:chosen.length+' selected items'},undo:restore,redo:remove});redo.length=0;return true;
 }
 function removeAuthoredGroup(group){return removeGroup(group,null)}
 function moveHistory(src,dst,back){if(!src.length)return null;const h=src.pop();if(h.kind){const result=(back?h.undo:h.redo)();if(result===false){src.push(h);return null}dst.push(h);return h.entry;}const e=byId.get(h.id);if(!e)return null;apply(e,back?h.from:h.to);dst.push(h);saveEdits(region,edits,storage);return e}
 return {commit,commitGroup,removeAuthoredGroup,removeGroup,register:e=>byId.set(e.id,e),recordAddition:(entries,undoFn,redoFn,label)=>{undo.push({kind:'add',entry:label?{...entries[0],name:label}:entries[0],undo:undoFn,redo:redoFn});redo.length=0;},recordRemoval:(entry,undoFn,redoFn)=>{undo.push({kind:'remove',entry,undo:undoFn,redo:redoFn});redo.length=0;},undo:()=>moveHistory(undo,redo,true),redo:()=>moveHistory(redo,undo,false),canUndo:()=>!!undo.length,canRedo:()=>!!redo.length,changed:()=>Object.keys(edits).length};
}
// Dreamy decorating mode: an unobstructed 3D world, actual asset previews,
// direct manipulation, contextual footprint grid, and a separate camera hand.
const CATS=[['all','All items'],['homes','Homes'],['construction','House parts'],['furniture','Furniture'],['plants','Flowers & plants'],['trees','Trees'],['rocks','Rocks'],['lights','Lighting'],['extras','Extras']];
export function itemCategory(n){if(n.startsWith('homeprefab_')||n.startsWith('npchome_'))return 'homes';if(n.startsWith('homepart_'))return 'construction';n=n.toLowerCase();if(/lantern|lamp|light/.test(n))return 'lights';if(/tree|pine|fir|palm|_far|blossom-v2/.test(n))return 'trees';if(/rock|sandstone|stone_cluster/.test(n))return 'rocks';if(/flower|shrub|bush|fern|agave|cactus|plant|pothos|monstera|blossom/.test(n))return 'plants';if(/bench|chair|table|shelf|armchair|desk|rug/.test(n))return 'furniture';return 'extras'}
export function snapPosition(n,enabled=true){return enabled?Math.round(n*4)/4:n}
const ICON={all:'✿',homes:'⌂',furniture:'▤',plants:'❀',trees:'♧',rocks:'◇',lights:'☼',extras:'□'};
function thumbnailer(T,renderer){
 const cache=new Map();let rt=null;
 return entry=>{
  if(cache.has(entry.name))return cache.get(entry.name);
  if(!renderer||!entry.thumb)return null;let result=null;
  try{rt??=new T.WebGLRenderTarget(100,100,{depthBuffer:true});rt.texture.colorSpace=T.SRGBColorSpace;
   const scene=new T.Scene();scene.background=new T.Color('#f3eddf');const o=entry.thumb();scene.add(o);o.updateMatrixWorld(true);
   const b=new T.Box3().setFromObject(o),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3()),r=Math.max(.02,size.x,size.y,size.z)*.68;
   o.position.sub(center);scene.add(new T.HemisphereLight('#fff7e6','#80907d',2.0));const light=new T.DirectionalLight('#fff3d6',2.0);light.position.set(-6,8,7);scene.add(light);
   const camera=new T.OrthographicCamera(-r,r,r,-r,.01,Math.max(50,r*15));camera.position.set(r*2.0,r*1.35,r*2.25);camera.lookAt(0,0,0);
   const prev=renderer.getRenderTarget(),shadow=renderer.shadowMap.enabled;try{renderer.shadowMap.enabled=false;renderer.setRenderTarget(rt);renderer.render(scene,camera);const raw=new Uint8Array(100*100*4);renderer.readRenderTargetPixels(rt,0,0,100,100,raw);const c=document.createElement('canvas');c.width=c.height=100;const ctx=c.getContext('2d'),img=ctx.createImageData(100,100);for(let y=0;y<100;y++)img.data.set(raw.subarray((99-y)*400,(100-y)*400),y*400);ctx.putImageData(img,0,0);result=c.toDataURL('image/png');}finally{renderer.setRenderTarget(prev);renderer.shadowMap.enabled=shadow;}
  }catch(e){console.warn('Thumbnail unavailable',entry.name,e);}
  cache.set(entry.name,result);return result;
 };
}
// The canvas covers the layout viewport while the controls stay inside the
// visible viewport. Safari's keyboard may pan/shrink only the visible region.
// iPhone's safe-area CSS can be zero in embedded/PWA contexts, so reserve a
// conservative notch/home-indicator margin when native insets are absent.
export function decorViewportMetrics({innerWidth,innerHeight,visual=null,iphone=false,searchFocused=false,layoutHeight=null}){
 const iw=Math.max(1,Number(innerWidth)||1),ih=Math.max(1,Number(innerHeight)||1);
 const width=Math.max(1,Number(visual?.width)||iw),height=Math.max(1,Number(visual?.height)||ih);
 const left=Math.max(0,Number(visual?.offsetLeft)||0),top=Math.max(0,Number(visual?.offsetTop)||0);
 const fullHeight=Math.max(ih,Number(layoutHeight)||0),keyboard=!!searchFocused&&height+105<fullHeight,landscape=iw>(keyboard?fullHeight:ih);
 return {width,height,left,top,stageWidth:Math.max(iw,left+width),stageHeight:Math.max(ih,top+height,keyboard?fullHeight:0),keyboard,
  safeTop:iphone?(landscape?20:59):0,safeBottom:iphone?(landscape?22:34):0,safeLeft:iphone&&landscape?59:0,safeRight:iphone&&landscape?59:0};
}
export function mountDecorator({T,region,registry,scene,camera,canvas,stage,renderer,validate,redraw,focusItem,onMode,canEdit=()=>true,scope=()=> 'outdoors',cameraOps,catalogRuntime=null,groundPick=null}){
 const model=makeEditModel(registry,region,validate),entries=registry.entries,ray=new T.Raycaster(),ndc=new T.Vector2(),thumb=thumbnailer(T,renderer);
 const grid=new T.Group();grid.name='Only while item held · placement guide';grid.visible=false;scene.add(grid);
 const gridMat=new T.LineBasicMaterial({color:'#477f65',transparent:true,opacity:.69,depthTest:true});const edgeMat=new T.LineBasicMaterial({color:'#32b68b',transparent:true,opacity:.95,depthTest:false});
 const gridLines=new T.LineSegments(new T.BufferGeometry(),gridMat),edge=new T.LineSegments(new T.BufferGeometry(),edgeMat);gridLines.renderOrder=95;edge.renderOrder=98;const heightLine=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:'#f1bf61',depthTest:false,transparent:true,opacity:1}));heightLine.renderOrder=100;heightLine.visible=false;grid.add(gridLines,edge,heightLine);
 const css=document.createElement('link');css.rel='stylesheet';css.href='./world-decorate.css?v=build-v4';document.head.append(css);
 const btn=document.createElement('button');btn.id='buildMode';btn.textContent='Decorate';btn.setAttribute('aria-label','Build Mode');btn.setAttribute('aria-pressed','false');(stage.querySelector('.overlay,.controls')||stage).append(btn);
 const ui=document.createElement('section');ui.className='decor-ui';ui.hidden=true;
 ui.innerHTML=`
 <div class="decor-top">
   <div class="decor-brand"><span class="decor-seal" aria-hidden="true">✿</span><div><strong>Build &amp; Buy</strong><small class="decor-location"></small></div></div>
   <div class="decor-top-actions"><button data-act="catalog" aria-pressed="false" aria-expanded="false" aria-controls="decor-catalog" title="Open furniture and scenery catalog">▤ Catalog</button><button class="decor-exit" aria-label="Exit Build Mode">Done ✓</button></div>
 </div>
 <div class="decor-catalog" id="decor-catalog" aria-label="Build catalog">
   <div class="decor-catalog-head"><div><strong class="catalog-title">Build catalog</strong><small class="decor-count"></small></div><button data-act="catalog" aria-label="Close catalog">×</button></div>
   <div class="decor-source" role="group" aria-label="Catalog source"><button data-source="catalog">✿ Place new</button><button data-source="existing">↔ Move existing</button></div><div class="decor-categories" role="group" aria-label="Decoration categories"></div>
   <div class="decor-filter"><select class="decor-category-picker" aria-label="Decoration category"></select><input type="search" class="decor-search" autocomplete="off" enterkeyhint="search" placeholder="Search furniture…" aria-label="Search decorations"></div>
   <div class="decor-cards" role="region" aria-label="Catalog results" tabindex="0"></div>
   <a class="decor-home-link" href="./home-build.html">⌂ Build a custom home</a><a class="decor-home-link decor-interior-link" href="./actual-home-edit.html">✿ Edit my interior</a><p class="decor-catalog-foot">Select a new decoration or collection. Existing buildings remain locked.</p>
 </div>
 <div class="decor-camera" aria-label="Camera controls">
   <div class="decor-camera-dock" role="group" aria-label="Quick camera controls">
    <button data-act="cameraTools" aria-expanded="false" aria-controls="decor-camera-panel" aria-label="More camera tools" title="Camera tools">⌖ <span>View</span></button>
    <button data-act="hand" aria-pressed="false" aria-label="Pan camera" title="Switch between pan and item placement">✋ <span>Pan</span></button>
    <button data-act="zoomOut" aria-label="Zoom camera out">−</button><button data-act="zoomIn" aria-label="Zoom camera in">+</button>
   </div>
   <div class="decor-camera-panel" id="decor-camera-panel" hidden>
    <div class="decor-camera-title">Camera tools</div>
    <div class="decor-camera-row"><button data-act="orbitLeft" aria-label="Rotate camera left">↶</button><button data-act="orbitRight" aria-label="Rotate camera right">↷</button></div>
    <button data-act="orbitDrag" aria-pressed="false" title="Drag world to orbit">Orbit drag</button><button data-act="frame" title="Frame build area">Frame area</button><button data-act="top" aria-pressed="false" title="Toggle overhead view">Overhead view</button>
    <div class="decor-camera-row" data-cross="true"><button data-act="camNorth" aria-label="Pan camera north">↑</button></div>
    <div class="decor-camera-row"><button data-act="camWest" aria-label="Pan camera west">←</button><button data-act="camSouth" aria-label="Pan camera south">↓</button><button data-act="camEast" aria-label="Pan camera east">→</button></div>
   </div>
 </div>
 <div class="decor-bottom">
   <div class="decor-tooltip" role="status"><b class="decor-held">Make it yours</b><span class="decor-status">Tap an item to move it, or open the catalog.</span></div>
   <div class="decor-height-panel" role="group" aria-label="Object height" hidden>
    <div class="decor-height-title"><strong>⇅ Object height</strong><span class="decor-height-mode">Above floor</span></div>
    <div class="decor-height-controls"><button data-act="heightDown" aria-label="Lower selected object" title="Lower object (Page Down)">↓</button><input class="decor-height-range" type="range" min="0" max="3" step="0.25" value="0" aria-label="Object height above floor"><label class="decor-height-exact"><input class="decor-height-number" type="number" min="0" max="3" step="0.25" inputmode="decimal" aria-label="Exact object height above floor in metres"><span>m</span></label><button data-act="heightUp" aria-label="Raise selected object" title="Raise object (Page Up)">↑</button><button data-act="heightReset" aria-label="Reset to surface or ground">Reset to surface</button></div>
    <small class="decor-height-help">Height is deliberate; reset to rest naturally on a surface.</small>
   </div>
   <div class="decor-strip">
    <div class="decor-item-nav" aria-label="Matching items" hidden><button data-act="previous" aria-label="Previous matching item">‹</button><span class="decor-index">—</span><button data-act="next" aria-label="Next matching item">›</button></div>
    <button data-act="rotate" aria-label="Rotate item">↻ <span>Rotate</span></button><button data-act="layer" class="decor-layer" aria-label="Automatic surface layering" aria-pressed="true" title="Switch between automatic tabletop and ground placement" hidden>▱ <span>Auto layer</span></button><button data-act="heightToggle" aria-expanded="false" aria-label="Object height tools" title="Raise or lower selected objects" hidden>⇅ <span>Height</span></button><button data-act="snap" aria-pressed="true" title="Toggle grid snapping">▦ <span>Snap</span></button>
    <button data-act="multi" aria-pressed="false" aria-label="Select multiple items" title="Tap several items or drag a selection box">▣ <span>Multi-select</span></button><button data-act="undo" aria-label="Undo move">↶ <span>Undo</span></button><button data-act="redo" aria-label="Redo move">↷ <span>Redo</span></button>
    <button data-act="remove" aria-label="Delete placed item" title="Select a placed catalog item to delete" disabled><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg> <span>Delete</span></button><button data-act="cancel" aria-label="Cancel placement">× <span>Cancel</span></button><button class="decor-place" data-act="place" aria-label="Place item">✓ <span>Place</span></button>
   </div>
 </div>
 <div class="decor-selection-box" hidden></div><div class="decor-hint">Drag a prop to move · scroll to zoom · right-drag to orbit · WASD to pan</div>`;
 stage.append(ui);
 const interiorLink=ui.querySelector('.decor-interior-link');interiorLink.hidden=region!=='village'||scope()!=='outdoors';interiorLink.href='./actual-home-edit.html?player='+homeLotPlayer()+'&v=actual-edit-1';const homeLink=ui.querySelector('.decor-home-link');if(scope()==='home-lot')homeLink.hidden=true;else {homeLink.href=homeBuildURL();homeLink.textContent='⌂ Build on '+homeLotName()+'’s home lot'}
 const catalog=ui.querySelector('.decor-catalog'),cards=ui.querySelector('.decor-cards'),search=ui.querySelector('.decor-search'),catPicker=ui.querySelector('.decor-category-picker'),cameraPanel=ui.querySelector('.decor-camera-panel'),itemNav=ui.querySelector('.decor-item-nav'),status=ui.querySelector('.decor-status'),held=ui.querySelector('.decor-held'),count=ui.querySelector('.decor-count'),indexText=ui.querySelector('.decor-index');
 let active=false,selected=null,original=null,target=null,error=null,snap=true,layerMode='auto',hand=false,orbitDrag=false,sourceTab=catalogRuntime?'catalog':'existing',busy=false,choiceToken=0,category='all',showCatalog=true,matchGroup=[],groupIndex=0,overhead=false,cameraOpen=false,resultCount=null,observer=null,queued=[],thumbTask=false;
 const $a=a=>ui.querySelector('[data-act="'+a+'"]');
 const heightPanel=ui.querySelector('.decor-height-panel'),heightRange=ui.querySelector('.decor-height-range'),heightNumber=ui.querySelector('.decor-height-number');
 let heightOpen=false;
 let multiMode=false;const multiItems=new Set(),multiHelpers=new Map(),selectionBox=ui.querySelector('.decor-selection-box');
 $a('multi').hidden=!catalogRuntime?.removeAddedGroup;$a('frame').hidden=!cameraOps?.frame;
 function ownerEditable(e){return !e?.authoredLot||e.authoredLot.owner===homeLotPlayer()}
 function eligible(e){return !!((e?.customRecord||e?.authoredLot||e?.deletableOriginal)&&ownerEditable(e)&&!e.isNew&&e.scope===scope()&&entries.includes(e))}
 function highlight(e){const root=registry.roots.find(o=>registry.rootMap.get(o)===e);if(!root)return;const box=new T.Box3().setFromObject(root);if(box.isEmpty())return;const h=new T.Box3Helper(box,0x3ada8a);h.material.depthTest=false;h.renderOrder=160;scene.add(h);multiHelpers.set(e,h)}
 function unhighlight(e){const h=multiHelpers.get(e);if(h){h.removeFromParent();h.geometry?.dispose();h.material?.dispose();multiHelpers.delete(e)}}
 function addMulti(e){if(!eligible(e)||multiItems.has(e))return false;multiItems.add(e);highlight(e);return true}
 function removeMulti(e){multiItems.delete(e);unhighlight(e)}
 function toggleMultiItem(e){if(!eligible(e)){status.textContent='This fixture is protected from deletion.';refresh();return}multiItems.has(e)?removeMulti(e):addMulti(e);status.textContent=multiItems.size?'Tap another item, or Delete selected.':'Tap placed items, or drag a box to select multiple.';refresh();redraw()}
 function clearMulti(){for(const e of [...multiItems])removeMulti(e);selectionBox.hidden=true}
 function setMulti(on){if(!catalogRuntime?.removeAddedGroup)return;const old=selected;if(selected)release();clearMulti();multiMode=on;hand=false;orbitDrag=false;if(on&&eligible(old))addMulti(old);status.textContent=on?'Tap items or drag a box. Select removable decorations and player-placed objects.':'Multi-select off. Tap an item to move it.';refresh();redraw()}
 function multiBox(a,b){const r=stage.getBoundingClientRect(),x=Math.min(a.x,b.x),y=Math.min(a.y,b.y);Object.assign(selectionBox.style,{left:(x-r.left)+'px',top:(y-r.top)+'px',width:Math.abs(a.x-b.x)+'px',height:Math.abs(a.y-b.y)+'px'});selectionBox.hidden=false}
 function selectRect(a,b){const r=canvas.getBoundingClientRect(),left=Math.min(a.x,b.x),right=Math.max(a.x,b.x),top=Math.min(a.y,b.y),bottom=Math.max(a.y,b.y);for(const e of entries){if(!eligible(e))continue;const root=registry.roots.find(o=>registry.rootMap.get(o)===e);if(!root||!visible(root))continue;const box=new T.Box3().setFromObject(root);if(box.isEmpty())continue;const p=box.getCenter(new T.Vector3()).project(camera);if(p.z<-1||p.z>1)continue;const x=r.left+(p.x+1)*r.width/2,y=r.top+(1-p.y)*r.height/2;if(x>=left&&x<=right&&y>=top&&y<=bottom)addMulti(e)}selectionBox.hidden=true;status.textContent=multiItems.size?'Delete selected items, or tap to deselect.':'No editable objects selected.';refresh();redraw()}
 function groupHeightRoots(){
  const chosen=new Set(multiItems);
  if(!chosen.size||[...chosen].some(e=>!canAdjustHeight(e)))return [];
  return [...chosen].filter(e=>{let p=e.current?.supportId,guard=0;while(p&&guard++<12){const parent=entries.find(o=>o.id===p);if(!parent)break;if(chosen.has(parent))return false;p=parent.current?.supportId}return true;});
 }
 function heightAvailable(){return multiMode?groupHeightRoots().length>0:!!(selected&&target&&canAdjustHeight(selected))}
 function refreshHeight(){
  const available=heightAvailable(),button=$a('heightToggle');button.hidden=!available;button.disabled=busy||!available;
  if(!available)heightOpen=false;
  heightPanel.hidden=!heightOpen||!available;button.setAttribute('aria-expanded',String(!heightPanel.hidden));
  ui.classList.toggle('height-open',!heightPanel.hidden);ui.classList.toggle('height-group',multiMode);
  if(!available){document.body.dataset.decorHeight='';document.body.dataset.decorHeightMode='';return;}
  const roots=multiMode?groupHeightRoots():[selected],delta=heightStep(snap);
  const values=roots.map(e=>manualHeightValue(e,multiMode?e.current:target,entries));
  const limits=roots.map(e=>manualHeightLimit(e,multiMode?e.current:target,entries));
  const down=$a('heightDown'),up=$a('heightUp');down.disabled=busy||values.some(v=>v<=.001);up.disabled=busy||values.some((v,i)=>v>=limits[i]-.001);
  $a('heightReset').disabled=busy;$a('heightReset').textContent=multiMode?'Reset group':'Reset to surface';
  down.title='Lower by '+delta+' m';up.title='Raise by '+delta+' m';
  heightRange.disabled=heightNumber.disabled=busy||multiMode;
  heightRange.max=heightNumber.max=String(Math.floor(limits[0]*1000)/1000);heightRange.step=String(snap?.25:.01);heightNumber.step=String(snap?.25:.01);
  heightRange.value=String(values[0]);if(document.activeElement!==heightNumber)heightNumber.value=values[0].toFixed(2);
  heightPanel.querySelector('.decor-height-mode').textContent=multiMode?roots.length+' movable roots':target.layerMode==='manual'?'Manual · above floor':target.supportId?'On a surface':'Above floor';
  heightPanel.querySelector('.decor-height-help').textContent=multiMode?'Move selected roots together. Objects resting on them follow.':snap?'Snap: 0.25 m steps. Turn Snap off for exact height.':'Free: 0.05 m arrows; enter exact metres. Reset rests on a surface.';
  document.body.dataset.decorHeight=String(values[0]);document.body.dataset.decorHeightMode=multiMode?'group':target.layerMode??'auto';
 }
 function changeHeight(requested,relative=false,reset=false){
  if(busy||!heightAvailable())return;
  if(multiMode){
   const roots=groupHeightRoots(),changes=[];
   for(const e of roots){
    const t=e.current,v=manualHeightValue(e,t,entries),max=manualHeightLimit(e,t,entries),h=relative?v+requested:requested;
    if(!reset&&(h<-.001||h>max+.001)){status.textContent='One selected object reached the permitted height. Nothing moved.';refresh();return}
    const next=reset?resolveLayer(e,t,entries,'auto'):heightTarget(e,t,entries,h,{snap:false});
    if(!next)return;changes.push({entry:e,target:next});
   }
   const result=model.commitGroup(changes,roots.length+' objects · height');if(result)status.textContent=result;else{for(const e of multiItems){unhighlight(e);highlight(e)}status.textContent='Selected objects adjusted. Deselect to Undo.';}refresh();redraw();return;
  }
  if(reset){layerMode='auto';preview({...target,manualHeight:undefined,layerMode:'auto'});return}
  const v=manualHeightValue(selected,target,entries),h=relative?v+requested:requested;
  const next=heightTarget(selected,target,entries,h,{snap:!relative&&snap});if(!next)return;layerMode='manual';preview(next);
 }
 heightRange.addEventListener('input',()=>{if(!multiMode)changeHeight(Number(heightRange.value))});
 heightNumber.addEventListener('change',()=>{if(heightNumber.value!==''&&Number.isFinite(heightNumber.valueAsNumber))changeHeight(heightNumber.valueAsNumber);refreshHeight()});
 let layoutHeight=0,layoutWidth=0;
 const bottomTools=ui.querySelector('.decor-bottom'),toolbarObserver=typeof ResizeObserver==='function'?new ResizeObserver(()=>{if(active){const h=Math.ceil(bottomTools.getBoundingClientRect().height);if(h>0)ui.style.setProperty('--decor-toolbar-height',h+'px')}}):null;toolbarObserver?.observe(bottomTools);
 function viewport(){
  if(!active)return;
  const vv=window.visualViewport,iphone=/iPhone|iPod/i.test(navigator.userAgent||''),searchFocused=document.activeElement===search;
  if(!searchFocused||!layoutHeight||Math.abs(window.innerWidth-layoutWidth)>70){layoutHeight=window.innerHeight;layoutWidth=window.innerWidth}
  const m=decorViewportMetrics({innerWidth:window.innerWidth,innerHeight:window.innerHeight,visual:vv,iphone,searchFocused,layoutHeight});
  for(const [k,v] of Object.entries({width:m.width,height:m.height,left:m.left,top:m.top}))ui.style.setProperty('--decor-vv-'+k,v+'px');
  for(const [k,v] of Object.entries({top:m.safeTop,bottom:m.safeBottom,left:m.safeLeft,right:m.safeRight}))ui.style.setProperty('--decor-fallback-'+k,v+'px');
  document.body.style.setProperty('--decor-stage-width',m.stageWidth+'px');document.body.style.setProperty('--decor-stage-height',m.stageHeight+'px');ui.dataset.keyboard=String(m.keyboard);
 }
 function clearViewport(){layoutWidth=layoutHeight=0;ui.style.removeProperty('--decor-toolbar-height');document.body.style.removeProperty('--decor-stage-width');document.body.style.removeProperty('--decor-stage-height');ui.dataset.keyboard='false'}
 window.addEventListener('resize',viewport);window.addEventListener('orientationchange',viewport);window.visualViewport?.addEventListener('resize',viewport);window.visualViewport?.addEventListener('scroll',viewport);
 search.addEventListener('focus',viewport);search.addEventListener('blur',viewport);
 window.addEventListener('pagehide',()=>{toolbarObserver?.disconnect();window.removeEventListener('resize',viewport);window.removeEventListener('orientationchange',viewport);window.visualViewport?.removeEventListener('resize',viewport);window.visualViewport?.removeEventListener('scroll',viewport);clearViewport()},{once:true});

 const places={village:'Sunpetal Village',meadow:'Sunpetal Meadow',forest:'Forest Path',marsh:'Willowfen Marsh',hills:'East Hills',desert:'Sunstone Desert',mountain:'Snowy Mountain',festival:'Winter Festival',beach:'Beach & Sea'};
 function groupEntries(){let f=search.value.trim().toLowerCase(),m=new Map();for(const e of entries){if(!ownerEditable(e)||e.scope!==scope()||(category!=='all'&&itemCategory(e.raw)!==category)||!e.name.toLowerCase().includes(f))continue;const k=e.name;if(!m.has(k))m.set(k,[]);m.get(k).push(e);}return [...m].sort((a,b)=>a[0].localeCompare(b[0]));}
 function refreshCount(){const area=entries.filter(e=>e.scope===scope()&&ownerEditable(e)).length,total=catalogAssets.length+catalogCollections.length;count.textContent=resultCount!==null?(sourceTab==='catalog'?resultCount+' of '+total+' items':resultCount+' types · '+area.toLocaleString()+' here'):(sourceTab==='catalog'?catalogAssets.length+' models · '+catalogCollections.length+' sets':area.toLocaleString()+' here · '+model.changed()+' moved')}
 function refresh(){overhead=cameraOps?.isTop?.()??overhead;refreshCount();ui.querySelector('.catalog-title').textContent=sourceTab==='catalog'?'Build catalog':'Existing items';ui.querySelector('.decor-catalog-foot').textContent=scope()==='home-lot'?'Layer rugs beneath furniture and small props on tables. Floors are needed for walls; gardens can sit on grass.':sourceTab==='catalog'?'Choose a new item or set. Some objects are decorative only.':'Pick a matching object already in this area. No duplicates are created.';for(const b of ui.querySelectorAll('[data-source]'))b.setAttribute('aria-pressed',b.dataset.source===sourceTab);ui.querySelector('.decor-location').textContent=scope()==='home-lot'?(region.endsWith('-tay')?'Taylor':'Joy')+'’s home lot':scope()!=='outdoors'?scope().replace(/^./,c=>c.toUpperCase())+' interior':places[region]||region;held.textContent=multiMode?multiItems.size+' selected':selected?selected.name:'Make it yours';indexText.textContent=selected?(`${groupIndex+1}/${matchGroup.length||1}`):'—';itemNav.hidden=!selected||matchGroup.length<2;for(const a of ['rotate','cancel'])$a(a).disabled=!selected;for(const a of ['previous','next'])$a(a).disabled=!selected||matchGroup.length<2;$a('place').disabled=!selected||!!error||busy;const del=$a('remove'),deletable=multiMode?multiItems.size>0:!!(selected&&eligible(selected));del.disabled=busy;$a('multi').setAttribute('aria-pressed',String(multiMode));del.querySelector('span').textContent=multiMode&&multiItems.size?'Delete '+multiItems.size:'Delete';del.setAttribute('aria-label',multiMode?'Delete '+multiItems.size+' selected items':'Delete placed item');del.title=deletable?'Delete selected items (Undo restores them)':'Select items to delete';$a('undo').disabled=!model.canUndo()||!!selected||multiItems.size>0;$a('redo').disabled=!model.canRedo()||!!selected||multiItems.size>0;$a('snap').setAttribute('aria-pressed',snap);const layer=$a('layer');layer.hidden=!selected||!canLayer(selected);layer.setAttribute('aria-pressed',String(layerMode==='auto'));layer.setAttribute('aria-label',layerMode==='manual'?'Reset to automatic layering':layerMode==='auto'?'Automatic surface layering':'Ground placement');if(layer.dataset.mode!==layerMode){layer.dataset.mode=layerMode;layer.innerHTML=layerMode==='manual'?'⇅ <span>Manual</span>':layerMode==='auto'?'▱ <span>Auto layer</span>':'▾ <span>Ground</span>';}$a('hand').setAttribute('aria-pressed',hand);$a('orbitDrag').setAttribute('aria-pressed',String(orbitDrag));$a('catalog').setAttribute('aria-pressed',showCatalog);$a('catalog').setAttribute('aria-expanded',showCatalog);catalog.hidden=!showCatalog;$a('cameraTools').setAttribute('aria-expanded',cameraOpen);cameraPanel.hidden=!cameraOpen;$a('top').setAttribute('aria-pressed',overhead);ui.classList.toggle('catalog-open',showCatalog);document.body.dataset.decorCount=String(entries.length);document.body.dataset.decorChanged=String(model.changed());document.body.dataset.decorSelected=selected?.id??'';document.body.dataset.decorValid=String(!!selected&&!error&&!busy);document.body.dataset.buildMode=String(active);document.body.dataset.catalogModels=String(catalogAssets.length);document.body.dataset.catalogSets=String(catalogCollections.length);document.body.dataset.catalogAdded=String(catalogRuntime?.size()??0);ui.classList.toggle('has-selection',!!selected);ui.classList.toggle('invalid-placement',!!error);document.body.dataset.multiSelected=String(multiItems.size);ui.classList.toggle('multi-select',multiMode);canvas.style.cursor=!active?'':hand?'grab':multiMode?'crosshair':selected?'grabbing':'default';for(const el of cards.querySelectorAll('button'))el.setAttribute('aria-pressed',String(multiMode?[...multiItems].some(e=>e.name===el.dataset.name):el.dataset.name===selected?.name));refreshHeight();}
 function scheduleThumb(){if(thumbTask||!queued.length||!active)return;thumbTask=true;requestAnimationFrame(async()=>{const q=queued.shift();if(q?.img?.isConnected){try{const entry=q.catalog?await catalogRuntime.thumbnail(q.entry):q.entry;if(q.img.isConnected){const src=thumb(entry);if(src)q.img.src=src;}}catch(e){console.warn('Catalog preview unavailable',e.message)}}thumbTask=false;if(queued.length)scheduleThumb();})}
 function pickCategory(cat){if(cat==='homes'&&sourceTab==='catalog'){location.assign(readyHomesURL(scope()==='home-lot'?region.slice('home-lot-'.length):undefined));return;}category=cat;for(const x of ui.querySelectorAll('.decor-categories [data-cat]'))x.setAttribute('aria-pressed',x.dataset.cat===cat);catPicker.value=cat;fill();refresh()}
 function categories(){const box=ui.querySelector('.decor-categories');box.replaceChildren();catPicker.replaceChildren();for(const [cat,name] of sourceTab==='catalog'?catalogCategories:CATS){
  const b=document.createElement('button');b.type='button';b.textContent=name;b.dataset.cat=cat;b.setAttribute('aria-pressed',cat===category);b.onclick=()=>pickCategory(cat);box.append(b);
  const opt=document.createElement('option');opt.value=cat;opt.textContent=name;catPicker.append(opt)
 }catPicker.value=category;box.scrollLeft=0;catPicker.onchange=()=>pickCategory(catPicker.value)}
 async function newSelection(choice){if(busy||!active)return;if((choice.part||choice.homePrefab)&&scope()!=='home-lot'){location.assign(choice.homePrefab?readyHomesURL():homeBuildURL()+'&category=construction');return;}const reason=blockedReason(choice,scope());if(reason){status.textContent=reason;return;}if(selected)release();busy=true;const token=++choiceToken;status.textContent='Loading '+choice.label+'…';refresh();try{const c=cameraOps?.center?.()||{x:0,z:0},initial={x:snapPosition(c.x,snap),z:snapPosition(c.z,snap),yaw:0};const e=await catalogRuntime.prepare(choice,scope(),initial);if(!active||token!==choiceToken){e.cancel();return;}selected=e;heightOpen=false;layerMode=e.current.layerMode??'auto';original={...e.current};target={...original};matchGroup=[e];groupIndex=0;focusItem(e);busy=false;if(window.innerWidth<=600||window.innerHeight<=500){showCatalog=false;search.blur()}preview(target);if(!target?.supportId)status.textContent=error||'Drag the new '+(choice.items?'collection':'item')+' into position.';refresh();}catch(e){busy=false;status.textContent=e.message||'Model unavailable';refresh();}}
 function fill(){observer?.disconnect();queued=[];cards.replaceChildren();const f=search.value.trim().toLowerCase();const isCatalog=sourceTab==='catalog';
  const grouped=isCatalog?[...catalogCollections.map(a=>({...a,category:'collections'})),...catalogAssets].filter(a=>!a.homePrefab&&(category==='all'||a.category===category)&&a.label.toLowerCase().includes(f)).map(a=>[a.label,[a]]):groupEntries();
  resultCount=grouped.length;refreshCount();cards.scrollTop=0;if(!grouped.length){const p=document.createElement('p');p.className='decor-empty';p.textContent='No matching items.';cards.append(p);return;}
  observer=new IntersectionObserver(list=>{for(const r of list)if(r.isIntersecting){const img=r.target.querySelector('img'),entry=grouped[Number(r.target.dataset.idx)]?.[1]?.[0];if(img&&entry&&!img.getAttribute('src')){queued.push({img,entry,catalog:isCatalog});observer.unobserve(r.target);}}scheduleThumb()},{root:cards,rootMargin:'120px'});
  for(const [idx,[name,items]] of grouped.entries()){const choice=items[0],b=document.createElement('button');b.className='decor-card';b.dataset.name=name;b.dataset.idx=idx;const reason=isCatalog&&!((choice.part||choice.homePrefab)&&scope()!=='home-lot')?blockedReason(choice,scope()):null;const subLabel=isCatalog?(reason?'Preview only':choice.items?choice.items.length+' pieces':(choice.part||choice.homePrefab)&&scope()!=='home-lot'?'Build on home lot':choice.homePrefab?'Place home':'Place item'):items.length+' existing';b.setAttribute('aria-label',name+', '+subLabel);b.setAttribute('aria-pressed',String(selected?.name===name));if(reason){b.classList.add('catalog-locked');b.title=reason;}const image=document.createElement('div');image.className='decor-card-image';const img=document.createElement('img');img.alt='';const fallback=document.createElement('span');fallback.textContent=ICON[isCatalog?(choice.category==='landscaping'?'plants':choice.category):itemCategory(choice.raw)]||'✿';image.append(fallback,img);img.onload=()=>fallback.hidden=true;if(isCatalog&&choice.thumb){img.loading='lazy';img.src=choice.thumb;}const title=document.createElement('strong');title.textContent=name;const sub=document.createElement('small');sub.textContent=subLabel;b.append(image,title,sub);b.onclick=()=>{if(isCatalog){if(multiMode)setMulti(false);newSelection(choice);return;}if(multiMode){const editable=items.filter(eligible);if(!editable.length){status.textContent='Original scenery is protected.';return}const remove=editable.every(e=>multiItems.has(e));for(const e of editable)remove?removeMulti(e):addMulti(e);status.textContent=multiItems.size+' selected. Tap Delete when ready.';refresh();redraw();return;}const c=cameraOps?.center?.()||{x:0,z:0},arr=items.slice().sort((a,b)=>Math.hypot(a.current.x-c.x,a.current.z-c.z)-Math.hypot(b.current.x-c.x,b.current.z-c.z));select(arr[0],true,arr);};cards.append(b);if(!(isCatalog&&choice.thumb))observer.observe(b);}
 }
 for(const b of ui.querySelectorAll('[data-source]'))b.onclick=()=>{if(busy)return;sourceTab=b.dataset.source;category='all';resultCount=null;search.value='';categories();fill();refresh()};
 categories();

 search.oninput=fill;
 function updateGrid(){if(!selected||!target){grid.visible=false;return;}const half=Math.max(2.0,Math.ceil((selected.r+.45)*4)/4),step=half>3?.5:.25,lowX=target.x-half,highX=target.x+half,lowZ=target.z-half,highZ=target.z+half;const points=[],rim=[];function line(arr,x,z,X,Z){const n=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)/.5));for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,u=x+(X-x)*a,v=z+(Z-z)*a,U=x+(X-x)*b,V=z+(Z-z)*b;const floor=selected.layerFloorAt??selected.floorAt,off=Number.isFinite(target.offset)?target.offset:0;arr.push(u,floor(u,v)+off+.035,v,U,floor(U,V)+off+.035,V)}}
 for(let t=0;t<=2*half+.001;t+=step){line(points,lowX+t,lowZ,lowX+t,highZ);line(points,lowX,lowZ+t,highX,lowZ+t)}
 const r=Math.max(.18,selected.r),x=target.x,z=target.z;line(rim,x-r,z-r,x+r,z-r);line(rim,x+r,z-r,x+r,z+r);line(rim,x+r,z+r,x-r,z+r);line(rim,x-r,z+r,x-r,z-r);
 for(const [mesh,arr] of [[gridLines,points],[edge,rim]]){mesh.geometry.dispose();mesh.geometry=new T.BufferGeometry();mesh.geometry.setAttribute('position',new T.Float32BufferAttribute(arr,3));mesh.geometry.computeBoundingSphere()}edgeMat.color.set(error?'#e45b59':'#46cd9c');gridMat.color.set(error?'#c95352':'#548d71');heightLine.visible=target.layerMode==='manual'&&Number.isFinite(target.offset)&&target.manualHeight>.001;if(heightLine.visible){const floor=selected.layerFloorAt??selected.floorAt,base=floor(target.x,target.z)+manualHeightBase(selected,target,entries);heightLine.geometry.dispose();heightLine.geometry=new T.BufferGeometry();heightLine.geometry.setAttribute('position',new T.Float32BufferAttribute([target.x,base+.02,target.z,target.x,floor(target.x,target.z)+target.offset+.035,target.z],3));heightLine.geometry.computeBoundingSphere()}grid.visible=true;
 }
 function release(message){if(selected){if(selected.isNew)selected.cancel();else selected.apply(original);}selected=original=target=null;heightOpen=false;error=null;matchGroup=[];grid.visible=false;status.textContent=message??'Tap or drag a movable object. Drag empty ground to pan.';refresh();redraw()}
 function preview(t){if(!selected)return;const candidate=scope()==='home-lot'&&selected.part&&snap?snapHomePosition(selected.choice||selected.asset,t):{...t};target=selected.isNew?selected.resolve?.({...candidate,layerMode})??candidate:resolveLayer(selected,candidate,entries,layerMode);error=selected.isNew?selected.validate(target):validateLayer(selected,target,entries)||validate(selected,target,entries)||((layerMode==='manual'||original?.layerMode==='manual')&&dependentEntries(registry,selected).length?validatePlacementFamily(registry,[{entry:selected,target}],validate):null);if(!error||selected.isNew&&Number.isFinite(target.offset))selected.apply(target);else selected.apply(original);const support=entries.find(e=>e.id===target.supportId);status.textContent=error||(layerMode==='manual'?'Height '+manualHeightValue(selected,target,entries).toFixed(2)+' m above floor · Place to save.':support?'On '+support.name+' · Place to keep this layer.':'Position looks good. Place to keep it.');updateGrid();refresh();redraw()}
 function select(e,focus=false,group=null){if(!e||e.scope!==scope()||!ownerEditable(e)){status.textContent='This prop is fixed or belongs to another room.';return;}if(selected)release();selected=e;heightOpen=false;layerMode=e.current.layerMode??'auto';original={...e.current};target={...original};matchGroup=group||entries.filter(o=>o.scope===e.scope&&o.name===e.name&&ownerEditable(o));groupIndex=Math.max(0,matchGroup.indexOf(e));if(focus)focusItem(e);preview(target);if(!target?.supportId&&layerMode!=='manual')status.textContent=error||((e.customRecord||e.authoredLot||e.deletableOriginal)?'Drag to move, or tap Delete.':'Drag to move this original scenery item.');refresh()}
 async function place(){if(!selected||error||busy)return;const item=selected;let result;if(item.isNew){busy=true;refresh();status.textContent='Placing '+item.name+'…';try{result=await catalogRuntime.commit(item,target,model);}catch(e){result=e.message;}busy=false;}else result=model.commit(item,target,original);if(result){status.textContent=result;refresh();return;}selected=original=target=null;heightOpen=false;error=null;matchGroup=[];grid.visible=false;status.textContent=item.name+' placed and saved.';tutorialAction('decorate');refresh();redraw()}

 const rememberedSelections=new Map();
 function toggle(on){if(on===active||busy)return;if(on&&!canEdit())return;const selectionKey=scope()+'|'+homeLotPlayer();if(!on){const ids=multiMode?[...multiItems].map(e=>e.id):selected&&!selected.isNew?[selected.id]:[];if(ids.length)rememberedSelections.set(selectionKey,{ids,multi:multiMode});else rememberedSelections.delete(selectionKey)}if(!on&&selected)release('Selection cancelled.');if(multiMode){clearMulti();multiMode=false}active=on;ui.hidden=!on;document.body.dataset.buildMode=String(on);btn.setAttribute('aria-pressed',on);hand=false;orbitDrag=false;cameraOpen=false;overhead=cameraOps?.isTop?.()??false;resultCount=null;category=scope()==='home-lot'?'construction':'all';search.value='';categories();showCatalog=on&&(window.innerWidth>=1050&&window.innerHeight>=550||scope()==='home-lot');if(on)viewport();else clearViewport();onMode?.(on);if(on){fill();status.textContent=scope()==='home-lot'?'Choose House parts to build your own layout, or Homes for the premade home catalog.':'Tap an item to move or delete it, or open the catalog.';const remembered=rememberedSelections.get(selectionKey);if(remembered){const restored=remembered.ids.map(id=>entries.find(e=>e.id===id&&e.scope===scope()&&ownerEditable(e))).filter(Boolean);if(remembered.multi&&restored.length){setMulti(true);for(const e of restored)addMulti(e)}else if(restored[0])select(restored[0],false);}}else{observer?.disconnect();queued=[];pointers.clear();down=null;pinch=null;if(moveFrame)cancelAnimationFrame(moveFrame);moveFrame=0;pending=null;}refresh();redraw()}
 btn.onclick=()=>toggle(!active);ui.querySelector('.decor-exit').onclick=()=>toggle(false);
 function visible(o){for(let n=o;n;n=n.parent)if(!n.visible)return false;return true}
 function setRay(e){const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(ndc,camera)}
 function pick(e){setRay(e);const hits=ray.intersectObjects(registry.roots.filter(visible),true);for(const hit of hits){if(!visible(hit.object))continue;let entry=hit.instanceId===undefined?null:registry.instMap.get(hit.object)?.get(hit.instanceId);for(let o=hit.object;!entry&&o;o=o.parent)entry=registry.rootMap.get(o);if(entry&&entry.scope===scope()&&ownerEditable(entry))return entry;}return null}
 function groundTarget(e){setRay(e);const r=ray.ray;if(Math.abs(r.direction.y)<.0001)return null;if(layerMode==='auto'){const surface=layerRayPoint(selected,r,entries);if(surface)return new T.Vector3(surface.x,surface.y,surface.z);}if(layerMode!=='manual'&&groundPick){const hit=groundPick(ray,selected,target);if(hit)return hit;}const floor=layerMode==='manual'?(selected.layerFloorAt??selected.floorAt):selected.floorAt;const planeY=(x,z)=>floor(x,z)+(layerMode==='manual'?manualHeightBase(selected,{...target,x,z},entries)+(target.manualHeight||0):0);let y=planeY(target.x,target.z),p;for(let i=0;i<9;i++){const d=(y-r.origin.y)/r.direction.y;if(d<0)return null;p=r.at(d,new T.Vector3());y=planeY(p.x,p.z);}return p}
 const pointers=new Map();let down=null,pinch=null,pending=null,moveFrame=0;
 function cancelQueued(){if(moveFrame)cancelAnimationFrame(moveFrame);moveFrame=0;pending=null}
 function restoreGesture(d){if(d?.startedTarget&&selected)preview(d.startedTarget)}
 function moveTo(e,offset={x:0,z:0}){if(!selected)return;const p=groundTarget(e);if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z))return;const quant=v=>snap&&layerMode==='auto'&&canLayer(selected)?Math.round(v*20)/20:snapPosition(v,snap);preview({...target,x:quant(p.x+offset.x),z:quant(p.z+offset.z)})}
 canvas.addEventListener('pointerdown',e=>{if(!active)return;e.stopImmediatePropagation();e.preventDefault();if(busy)return;if(cameraOpen){cameraOpen=false;refresh()}try{canvas.setPointerCapture(e.pointerId)}catch{}pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size>=2){cancelQueued();restoreGesture(down);const [a,b]=[...pointers.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2};down=null;return;}
  if(e.button===2||e.shiftKey||orbitDrag){down={kind:'orbit',x:e.clientX,y:e.clientY};return;}
  if(hand||e.button===1){down={kind:'pan',x:e.clientX,y:e.clientY};return;}
  if(multiMode){down={kind:'multi',x:e.clientX,y:e.clientY,item:pick(e),moved:false};return;}
  if(!selected){const item=pick(e);if(!item){down={kind:'pan',x:e.clientX,y:e.clientY,empty:true};return;}select(item);const p=groundTarget(e);down={kind:'prop',x:e.clientX,y:e.clientY,offset:p?{x:item.current.x-p.x,z:item.current.z-p.z}:{x:0,z:0},fresh:true,moved:false,startedTarget:{...target}};}
  else{let offset={x:0,z:0};const hit=pick(e);if(hit===selected){const p=groundTarget(e);if(p)offset={x:target.x-p.x,z:target.z-p.z};}down={kind:hit===selected||selected.isNew?'prop':'emptySelected',hit,x:e.clientX,y:e.clientY,offset,fresh:false,moved:false,startedTarget:{...target}};}
 },true);
 canvas.addEventListener('pointermove',e=>{if(!active)return;e.stopImmediatePropagation();if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch&&pointers.size>=2){const [a,b]=[...pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y),x=(a.x+b.x)/2,y=(a.y+b.y)/2;cameraOps?.pan?.(x-pinch.x,y-pinch.y);if(d>4&&pinch.d>4)cameraOps?.zoom?.(pinch.d/d);pinch={d,x,y};return;}
  if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;if(down.kind==='multi'){if(Math.hypot(dx,dy)>7||down.moved){down.moved=true;multiBox(down,{x:e.clientX,y:e.clientY})}return;}if(down.kind==='emptySelected'){if(Math.hypot(dx,dy)<5)return;down.kind='pan';down.moved=true;}if(down.kind==='pan'||down.kind==='orbit'){cameraOps?.[down.kind]?.(dx,dy);down.x=e.clientX;down.y=e.clientY;return;}
  if(!down.moved&&Math.hypot(dx,dy)<3)return;down.moved=true;pending={clientX:e.clientX,clientY:e.clientY,offset:down.offset};if(!moveFrame)moveFrame=requestAnimationFrame(()=>{moveFrame=0;const p=pending;pending=null;if(active&&p)moveTo(p,p.offset)});
 },true);
 function endPointer(e){if(!active)return;e.stopImmediatePropagation();e.preventDefault();pointers.delete(e.pointerId);if(pinch){if(pointers.size<2)pinch=null;down=null;selectionBox.hidden=true;return;}if(!down)return;const d=down;down=null;if(moveFrame){cancelAnimationFrame(moveFrame);moveFrame=0;pending=null;}if(d.kind==='multi'){selectionBox.hidden=true;if(e.type==='pointerup'){if(d.moved)selectRect(d,{x:e.clientX,y:e.clientY});else if(d.item)toggleMultiItem(d.item);}return;}if(e.type!=='pointerup'){restoreGesture(d);return;}if(d.kind==='emptySelected'&&!d.moved){if(d.hit)select(d.hit);else release();return;}if(d.kind==='prop'&&(d.moved||selected?.isNew))moveTo(e,d.offset)}
 canvas.addEventListener('pointerup',endPointer,true);canvas.addEventListener('pointercancel',endPointer,true);canvas.addEventListener('lostpointercapture',e=>{if(pointers.has(e.pointerId))endPointer(e)},true);window.addEventListener('blur',()=>{if(!active)return;cancelQueued();restoreGesture(down);down=null;pinch=null;pointers.clear();selectionBox.hidden=true});
 canvas.addEventListener('contextmenu',e=>{if(active)e.preventDefault()},true);
 canvas.addEventListener('wheel',e=>{if(!active)return;e.preventDefault();e.stopImmediatePropagation();cameraOps?.zoom?.(Math.exp(Math.max(-.5,Math.min(.5,e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?300:1)*.0014))))},{capture:true,passive:false});
 function act(a){if(busy)return;if(a==='heightToggle'){heightOpen=heightAvailable()&&!heightOpen;if(heightOpen&&(window.innerWidth<1050||window.innerHeight<550)){showCatalog=false;search.blur()}refresh();return;}if(a==='heightUp'||a==='heightDown'){changeHeight((a==='heightUp'?1:-1)*heightStep(snap),true);return;}if(a==='heightReset'){changeHeight(0,false,true);return;}if(a==='multi'){setMulti(!multiMode);return;}if(a==='remove'){
  if(!multiMode&&!selected){setMulti(true);status.textContent='Tap items to select them, then press Delete. Undo restores removed items.';refresh();return;}
  if(multiMode&&!multiItems.size){status.textContent='Tap items or drag a selection box, then press Delete.';refresh();return;}
  if(!multiMode&&!eligible(selected)){status.textContent=selected?.isNew?'Use Cancel to discard the unplaced item.':'This fixture is protected. Choose a movable decoration or placed item.';refresh();return;}
  const chosen=multiMode?[...multiItems]:[selected];if(selected)release();
  const result=model.removeGroup(chosen,catalogRuntime);
  if(typeof result==='string')status.textContent=result;
  else if(result){clearMulti();status.textContent=(chosen.length===1?chosen[0].name:chosen.length+' items')+' deleted. Undo restores '+(chosen.length===1?'it.':'them.');if(sourceTab==='existing')fill();}
  else status.textContent='No items were deleted.';
  refresh();redraw();return;
 }if(a==='catalog'){showCatalog=!showCatalog;if(showCatalog)cameraOpen=false;else search.blur();refresh();if(showCatalog)fill();return;}if(a==='cameraTools'){cameraOpen=!cameraOpen;refresh();return;}if(a==='orbitDrag'){orbitDrag=!orbitDrag;hand=false;cameraOpen=false;status.textContent=orbitDrag?'Drag to orbit camera; pinch to zoom.':'Tap or drag an item to move it.';$a('orbitDrag').setAttribute('aria-pressed',String(orbitDrag));refresh();return;}if(a==='frame'){cameraOps?.frame?.();overhead=cameraOps?.isTop?.()??false;refresh();return;}if(a==='hand'){hand=!hand;orbitDrag=false;status.textContent=hand?'Drag the world to pan. Tap Pan again to move items.':'Drag items or drag empty ground to pan.';refresh();return;}if(a==='zoomIn'||a==='zoomOut'){cameraOps?.zoom?.(a==='zoomIn'?.8:1.25);return;}if(a==='orbitLeft'||a==='orbitRight'){cameraOps?.orbit?.(a==='orbitLeft'?-45:45,0);return;}if(a==='top'){overhead=!(cameraOps?.isTop?.()??overhead);cameraOps?.top?.(overhead);refresh();return;}if(a.startsWith('cam')){cameraOps?.pan?.(a==='camEast'?-70:a==='camWest'?70:0,a==='camNorth'?70:a==='camSouth'?-70:0);return;}
  if(a==='layer'&&selected&&canLayer(selected)){layerMode=layerMode==='auto'?'ground':'auto';preview({...target,manualHeight:undefined,layerMode});return;}if(a==='snap'){snap=!snap;refresh();return;}if(a==='place'){place();return;}if(a==='cancel'){release();return;}if(a==='undo'||a==='redo'){const item=model[a]();if(item){focusItem(item);status.textContent=(a==='undo'?'Undid ':'Redid ')+item.name;if(sourceTab==='existing')fill();}refresh();redraw();return;}
  if(selected&&a==='rotate')preview({...target,yaw:target.yaw+(selected.part?Math.PI/2:Math.PI/4)});if(selected&&(a==='previous'||a==='next')){const arr=matchGroup,i=(groupIndex+(a==='next'?1:-1)+arr.length)%arr.length;select(arr[i],true,arr)}
 }
 ui.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&!b.disabled)act(b.dataset.act)});
 addEventListener('keydown',e=>{if(!active||busy||document.activeElement?.matches('input,textarea,select,[contenteditable=true]'))return;const k=e.key.toLowerCase();if(['delete','backspace','escape','enter','r','q','e','w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','z','y','pageup','pagedown'].includes(k)){e.preventDefault();e.stopImmediatePropagation();}else return;
 if(k==='delete'||k==='backspace'){act('remove');return;}if(k==='escape'){if(multiMode){setMulti(false);return;}if(cameraOpen){cameraOpen=false;refresh()}else selected?release():toggle(false)}else if(k==='pageup'||k==='pagedown'){if(heightAvailable())changeHeight((k==='pageup'?1:-1)*heightStep(snap),true);}else if(k==='enter')place();else if(k==='r')act('rotate');else if(k==='q'||k==='e')act(k==='q'?'orbitLeft':'orbitRight');else if(k==='z'||k==='y')act(k==='z'?'undo':'redo');else if(selected&&k.startsWith('arrow'))preview({...target,x:target.x+(k==='arrowright'?1:k==='arrowleft'?-1:0)*(selected.part&&snap?2:canLayer(selected)&&layerMode==='auto'?.05:.25),z:target.z+(k==='arrowdown'?1:k==='arrowup'?-1:0)*(selected.part&&snap?2:canLayer(selected)&&layerMode==='auto'?.05:.25)});else act(({w:'camNorth',a:'camWest',s:'camSouth',d:'camEast',arrowup:'camNorth',arrowleft:'camWest',arrowdown:'camSouth',arrowright:'camEast'})[k]);},true);
 refresh();return {get active(){return active},
  activateBrush(){if(!active||busy)return false;if(multiMode)setMulti(false);if(selected)release();showCatalog=false;cameraOpen=false;overhead=true;cameraOps?.top?.(true);refresh();redraw();return true;},
  roomAt(point,level){return catalogRuntime?.roomAt?.(point,level)||{error:'Room editing is not available here.'};},
  async editRoom(room,action,value){if(!active||busy||!catalogRuntime?.editRoom)return 'Build tools are busy.';busy=true;refresh();let result;try{result=await catalogRuntime.editRoom(room,action,value,model)}catch(e){result=e.message}busy=false;status.textContent=result||'Room updated. Undo reverses the whole edit.';if(sourceTab==='existing')fill();refresh();redraw();return result;},
  async commitPlan(plan){if(!active||busy||!catalogRuntime?.placePlan)return 'Build tools are busy.';busy=true;refresh();let result;try{result=await catalogRuntime.placePlan(plan,model)}catch(e){result=e.message}busy=false;status.textContent=result||'Construction saved. Undo reverses the whole stroke.';if(sourceTab==='existing')fill();refresh();redraw();return result;},
  async replaceWall(entry,assetId){if(!active||busy||!catalogRuntime?.replaceWall)return 'Build tools are busy.';busy=true;refresh();let result;try{result=await catalogRuntime.replaceWall(entry,assetId,model)}catch(e){result=e.message}busy=false;status.textContent=result||'Wall opening saved. Undo restores the old wall.';if(sourceTab==='existing')fill();refresh();redraw();return result;},
  refreshScope(){if(active){if(multiMode)setMulti(false);if(selected)release();fill();refresh()}},close:()=>toggle(false)};
}

