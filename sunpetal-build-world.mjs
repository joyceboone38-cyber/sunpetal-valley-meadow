import * as T from './vendor/three.module.min.js';
import {createStaticReefAssets} from './reef-model-loader.js';
import {furnitureCatalog,furnitureCategory,furnitureRadius,buildFurniturePiece} from './reef-furniture.js';
import {assets as starter,collections as starterCollections,biomes,categories} from './sunpetal-build-world-catalog.mjs';
import {extraAssets,extraCollections} from './sunpetal-build-extras.mjs';
const collections=[...starterCollections,...extraCollections];
import {shoreAssets} from './sunpetal-build-world-shore-assets.mjs';
import {boutiqueAssets} from './sunpetal-build-world-boutique.mjs';
import {createWorldBuildStore,createWorldBuildSync} from './sunpetal-build-world-store.mjs';
import {worldBuildPlacementReason,worldBuildBiomeAt} from './sunpetal-build-world-protection.mjs';
import {createWorldBuildUI} from './sunpetal-build-world-ui.mjs';
const pi=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),round=(v,n=.01)=>Math.round(v/n)*n, modulus=v=>Math.atan2(Math.sin(v),Math.cos(v));
const WET=-.58,STEP=pi/12,landCat='furniture';
const poolLimit=100,renderDistance=95;
const escape=(n)=>String(n).slice(0,60);
const rotate=(x,z,yaw)=>[x*Math.cos(yaw)+z*Math.sin(yaw),z*Math.cos(yaw)-x*Math.sin(yaw)];
const sizeRadius=(d)=>Math.max(.14,Math.hypot(d[0],d[2])*.5);
const modelBox=new T.Box3();
const pos=(o)=>({x:o.x,z:o.z});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const hitMaterial=(good)=>new T.MeshStandardMaterial({color:good?0x82cf8f:0xed7383,roughness:.65,emissive:good?0x225f2c:0x7a1622,emissiveIntensity:.50,transparent:true,opacity:.46,depthWrite:false});
function hue(o,m){o.traverse(x=>{if(x.isMesh)x.material=m;});}
const ghostGood=hitMaterial(true),ghostNo=hitMaterial(false);
const floorDummy=new T.CircleGeometry(1,40).rotateX(-pi/2);
const worldNames={'beach':'beach-and-sea','sea':'beach-and-sea'};
export function createWorldBuild(config){
 const {frame,ground,walkable,waterAt,player:playerOf,view:viewOf,canvas,canOpen,opened,closed,notice,canUseBoutique=()=>false,knownBlock=()=>false}=config;
 const data=[...starter,...shoreAssets,...extraAssets].map(a=>({...a,zone:a.zone??(a.zones?.includes('water')?'water':a.zones?.includes('seabed')?'seabed':null)}));
 const by=new Map(data.map(a=>[a.id,a])),sets=new Map(collections.map(c=>[c.id,c]));
 const boutique=[];
 const firstPart=(i)=>i.parts[0]??{};const baddies=new Map(boutiqueAssets.map(a=>[a.inventoryId,a]));
 for(const i of furnitureCatalog){
  if(furnitureCategory(i)==='Build')continue;
  const p=firstPart(i),r=furnitureRadius(i),name=i.name,raw=(i.id+' '+name).toLowerCase();
  const thumb=Object.values(starter).find(a=>a.url===p.file)?.thumb;
  const a={...baddies.get(i.id),id:'boutique:'+i.id,label:name,category:baddies.get(i.id)?.category??landCat,biomes:baddies.get(i.id)?.biomes??[],boutique:i.id,entry:i,radius:r,
    dimensions:[r*1.6,p.height||.8,r*1.2],thumb:baddies.get(i.id)?.thumb??thumb??null,
    function:/chair|bench|stool|loveseat/.test(raw)?'sit':(/singlebed|doublebed|\bbed\b/.test(raw)?'rest':null),
    support:/table|shelf|counter/.test(raw)?p.height||.65:null,surface:/vase|teapot|mug|cup|candle|book|dish/.test(raw)};
  by.set(a.id,a);boutique.push(a);
 }
 const browserPeer=(()=>{try{const key='sv-device-build-actor';let v=localStorage.getItem(key);
  if(!v){v='wb-'+crypto.randomUUID();localStorage.setItem(key,v);}return v;}catch{return undefined;}})();
 const store=createWorldBuildStore({assetExists:id=>by.has(id),peerId:browserPeer});
 const sc=new T.Group(),ghost=new T.Group(),worldItems=new T.Group(),indicator=new T.Group();
 sc.name='Sunpetal World Build Mode';worldItems.name='Persistent world furnishings';ghost.name='World placement preview';
 sc.add(worldItems,ghost,indicator);ghost.visible=false;indicator.visible=false;
 const ghostMaterials=[ghostGood,ghostNo];
 const highlightMesh=new T.Mesh(floorDummy,new T.MeshBasicMaterial({color:0xf6d283,transparent:true,opacity:.35,depthWrite:false}));
 highlightMesh.renderOrder=3;indicator.add(highlightMesh);
 const modelCache=createStaticReefAssets(), templates=new Map(), fitted=new Map(), shown=new Map(), loading=new Map(), rootLights=new Map();
 let ui,view,sync,active=false,snap=true,selection=null,tool=null,rotation=0,point=null,preview=[],pvKey='',pvToken=0,mode='idle',lastGroup=null,dirty=true,clock=0,night=-1,focus=null,aimAngle=0,camDist=18,camTilt=.91,area=null,message='', messageUntil=0;
 let assembling=false;const pickedSet=new Set();
 let touchMoved=0,pointers=new Map(),tapAt=0,didClick=0;
 const entry=e=>by.get(e?.asset);
 const dim=(a)=>fitted.get(a?.id)??a?.dimensions??[1,.8,1];
 const radius=(e)=>{let a=entry(e);return Math.max(.12,Math.min(Number(a?.radius)||sizeRadius(dim(a)),sizeRadius(dim(a))*1.15))*(e.scale??1);};
 const floating=(a)=>a?.zone==='water'||a?.zone==='seabed'||a?.water===true||['boat','dock','pier','water'].includes(a?.function);
 const floor=(x,z)=>ground(x+frame.x,z+frame.z);
 const wet=(x,z)=>waterAt?.(x,z)??null;
 const baseAt=(e,map)=>{
  const a=entry(e);
  if(a?.shoreline){const q=a.shoreline.land,[x,z]=rotate(q[0]*(e.scale??1),q[2]*(e.scale??1),e.yaw??0);return (config.terrain?.(e.x+x,e.z+z)??floor(e.x+x,e.z+z))-q[1]*(e.scale??1);}
  if(e.parent){const p=map.get(e.parent);if(!p||p.parent||!entry(p))return null;
   const support=supportY(p),py=p._y??baseAt(p,map);if(support==null||py==null)return null;
   return py+support+(e.supportOffset??0);
  }
  if(floating(a)&&wet(e.x,e.z)){if(a.zone==='seabed')return config.terrain?.(e.x,e.z)??WET-1.3;return wet(e.x,e.z).y;}
  return floor(e.x,e.z);
 };
 const supportY=(e)=>{let a=entry(e),h=Number(a?.support);return h>0?Math.min(dim(a)[1]+.06,h)*(e.scale??1):null;};
 const solid=(e)=>!e.parent&&!entry(e)?.shoreline&&!floating(entry(e))&&!/rug|path|mat|petal scatter/i.test(entry(e)?.label??'');
 let cached,grid,decks,catalogKey='';
 const bucket=(x,z)=>Math.floor(x/8)+','+Math.floor(z/8);
 const memo=()=>{
  if(cached)return cached;
  cached=new Map(store.entities().map(e=>[e.id,e]));grid=new Map();decks=[];
  for(const e of cached.values()){
   if(entry(e)?.shoreline)decks.push(e);
   const b=Math.min(66,radius(e)+3.0);
   for(let i=Math.floor((e.x-b)/8);i<=Math.floor((e.x+b)/8);i++)for(let j=Math.floor((e.z-b)/8);j<=Math.floor((e.z+b)/8);j++){
     const k=i+','+j;const cell=grid.get(k)??[];if(!grid.has(k))grid.set(k,cell);cell.push(e);
   }
  }
  return cached;
 };
 const collides=(e,o)=>{
  const he=dim(entry(e)),ho=dim(entry(o)),es=e.scale??1,os=o.scale??1;
  const mx=e.x-o.x,mz=e.z-o.z;
  if(Math.hypot(mx,mz)>radius(e)+radius(o)+.06)return false;
  const axes=[e.yaw??0,(e.yaw??0)+pi/2,o.yaw??0,(o.yaw??0)+pi/2];
  const r=(theta,ay,w,h)=>Math.abs(Math.cos(theta-ay))*w+Math.abs(Math.sin(theta-ay))*h;
  return axes.every(th=>Math.abs(mx*Math.cos(th)-mz*Math.sin(th))<
   r(th,e.yaw??0,he[0]*es*.43,he[2]*es*.43)+r(th,o.yaw??0,ho[0]*os*.43,ho[2]*os*.43)-.025);
 };

 function fetchTemplate(a){
  if(!a)return Promise.reject(new TypeError('Unknown placement.'));
  if(!templates.has(a.id)){
   if(a.boutique){
    const obj=buildFurniturePiece(a.entry);templates.set(a.id,Promise.resolve({scene:obj,boutique:true}));
   }else{
    templates.set(a.id,modelCache.load(a.url).then(({scene})=>{
     scene.updateMatrixWorld(true);
     const b=new T.Box3().setFromObject(scene);
     if(!Number.isFinite(b.min.y))throw new Error('Model has no surface');
     const d=b.getSize(new T.Vector3());fitted.set(a.id,[d.x,d.y,d.z]);
     cached=null;return {scene,offset:[(b.min.x+b.max.x)/2,b.min.y,(b.min.z+b.max.z)/2]};
    }).catch(err=>{templates.delete(a.id);throw err;}));
   }
  }
  return templates.get(a.id);
 }
 function instance(t,a,previewMode=false){
  const root=new T.Group();root.name=a.label;root.userData.compactAnchor=true;
  const obj=t.boutique?buildFurniturePiece(a.entry):t.scene.clone(true);
  if(t.offset)obj.position.sub(new T.Vector3(...t.offset));
  root.add(obj);
  if(previewMode)hue(root,ghostGood);
  let lamps=[];
  if(!previewMode&&a.function==='light'){
   const originals=new Map();
   obj.traverse(o=>{if(!o.isMesh)return;
    const old=Array.isArray(o.material)?o.material:[o.material];
    const custom=old.map(m=>{
     const name=(o.name+' '+m.name).toLowerCase();
     if(!m.emissive||(!/glass|flame|bulb|glow|light|lantern|emission| candle| wick/.test(name)&&m.emissive.getHex()===0))return m;
     if(!originals.has(m)){
      const c=m.clone();c.emissive.set('#ffca7b');c.emissiveIntensity=.0;originals.set(m,c);lamps.push(c);
     }
     return originals.get(m);
    });
    o.material=Array.isArray(o.material)?custom:custom[0];
   });
   if(!lamps.length){const m=new T.MeshBasicMaterial({color:'#ffcb73',transparent:true,opacity:0,depthWrite:false});const circle=new T.Sprite(new T.SpriteMaterial({color:'#ffd797',transparent:true,opacity:0,depthWrite:false}));circle.position.y=dim(a)[1]*.66;circle.scale.set(.16,.16,.16);root.add(circle);m.dispose();lamps.push(circle.material);}
  }
  return {root,lamps};
 }
 function putPose(o,e,y){
  o.position.set(frame.x+e.x,y,frame.z+e.z);
  o.rotation.y=e.yaw??0;o.scale.setScalar(e.scale??1);o.visible=y!=null;
 }
 function disposeEntry(id){
  const v=shown.get(id);if(!v)return;
  v.root.removeFromParent();shown.delete(id);
  for(const m of rootLights.get(id)??[])m.dispose();
  rootLights.delete(id);
 }
 function worldTick(dt){
  const v=viewOf();const p=playerOf();
  if(!v?.scene)return;
  if(sc.parent!==v.scene)v.scene.add(sc);
  view=v;sc.visible=p.space==='outdoor';
  clock+=dt;if(!sc.visible||(!dirty&&clock<.13))return;
  clock=0;dirty=false;
  const base=active&&focus?focus:{x:p.x-frame.x,z:p.z-frame.z};
  const map=memo(),list=[...map.values()].filter(e=>entry(e)&&dist(e,base)<renderDistance).sort((a,b)=>dist(a,base)-dist(b,base)).slice(0,poolLimit);
  const live=new Set(list.map(e=>e.id));
  for(const id of shown.keys())if(!live.has(id))disposeEntry(id);
  for(const e of list){
   const a=entry(e), loaded=shown.get(e.id);
   if(loaded&&loaded.asset===e.asset){putPose(loaded.root,e,baseAt(e,map));continue;}
   if(loaded)disposeEntry(e.id);
   if(loading.has(e.id))continue;
   const token={asset:e.asset};loading.set(e.id,token);
   fetchTemplate(a).then(t=>{
    if(loading.get(e.id)!==token)return;
    const now=memo(),cur=now.get(e.id);
    if(!cur||cur.asset!==e.asset||dist(cur,base)>=renderDistance)return;
    const o=instance(t,a);o.root.userData.worldBuildId=e.id;o.root.userData.worldBuildSupport=!!a.support;
    putPose(o.root,cur,baseAt(cur,now));worldItems.add(o.root);shown.set(e.id,{root:o.root,asset:e.asset});
    if(o.lamps.length)rootLights.set(e.id,o.lamps);
    night=-1;dirty=true;
   }).catch(err=>console.warn('World build asset:',a.id,err)).finally(()=>{if(loading.get(e.id)===token)loading.delete(e.id);});
  }
  const n=v.nightGlowLevel?.()??v.duskLevel?.()??0;
  if(Math.abs(n-night)>.025){
   night=n;for(const li of rootLights.values())for(const m of li){if('emissiveIntensity' in m)m.emissiveIntensity=n*.9;else m.opacity=n*.28;}
  }
 }
 function say(t){
  message=String(t||'');messageUntil=Date.now()+4500;if(active)updateUI();else if(t)notice?.(t);
 }
 function allowed(e,all,ignore=new Set()){
  const a=entry(e);if(!a)return 'This item is unavailable.';
  if(a.boutique&&!store.get(e.id)&&canUseBoutique(a.boutique)<=worldUsesBoutique(a.boutique))return 'Buy this piece from Pearl Boutique first.';
  const r=radius(e),map=new Map(all.map(x=>[x.id,x]));
  if(a.surface&&!e.parent&&!(tool?.stock&&a.id==='moonfox_cushion'))return 'Place this on a table, shelf or counter.';
  if(e.parent){
   const parent=map.get(e.parent),p=entry(parent);
   const support=parent?supportY(parent):null;
   if(support==null||parent.id===e.id||parent.parent)return 'Choose a supported table, shelf or counter.';
   const dimensions=dim(p),scale=parent.scale??1,[u,v]=rotate(e.x-parent.x,e.z-parent.z,-parent.yaw);
   if(Math.abs(u)+r*.82>dimensions[0]*scale*.50||Math.abs(v)+r*.82>dimensions[2]*scale*.50)return 'This piece does not fit on that surface.';
   if(all.some(o=>o.id!==e.id&&!ignore.has(o.id)&&o.parent===e.parent&&collides(e,o)))return 'This would overlap another item.';
   return '';
  }
  const edge=a.zone==='water-edge',isWater=floating(a),water=wet(e.x,e.z);
  if(a.shoreline){
   const w=a.shoreline.water,l=a.shoreline.land,k=e.scale??1;
   const [lx,lz]=rotate(l[0]*k,(l[2]+.22)*k,e.yaw),[wx,wz]=rotate(w[0]*k,(w[2]-.67)*k,e.yaw);
   if(!walkable(frame.x+e.x+lx,frame.z+e.z+lz)||!wet(e.x+wx,e.z+wz))return 'Rotate the ramp onto dry sand and the deck out over the water.';
  }
  if(isWater&&!water)return 'This piece needs water.';
  if(!isWater&&!edge&&!walkable(e.x+frame.x,e.z+frame.z))return 'Choose dry, walkable ground.';
  let rr=worldBuildPlacementReason(e.x,e.z,r,{terrainHeight:config.terrain,allowWater:isWater||edge,waterOnly:isWater,waterEdge:edge,blocked:knownBlock});
  if(rr)return rr;
  const g=floor(e.x,e.z);
  if(!isWater&&!edge){
   const sample=[[-.7,0],[.7,0],[0,-.7],[0,.7]].map(([u,v])=>floor(e.x+u*r,e.z+v*r));
   if(sample.some(h=>Math.abs(h-g)>clamp(r*.37,.22,.65)))return 'The ground is too steep here.';
  }
  const actor=playerOf();
  if(Math.hypot(e.x+frame.x-actor.x,e.z+frame.z-actor.z)<r+.33)return 'Leave room for your character.';
  if(all.some(o=>o.id!==e.id&&!ignore.has(o.id)&&!o.parent&&!(tool?.stock&&o.group===e.group&&o.group&&!store.get(o.id))&&collides(o,e)))return 'This would overlap another object.';
  return '';
 }
 function setSource(items,label,{move=false,group=null,stock=false}={}){
  messageUntil=0;tool={items,label,move,group,stock};mode=move?'move':'placing';rotation=0;refreshPreview();
 }
 function updateUI(){
  if(!ui)return;
  const sel=selection&&memo().get(selection),a=entry(sel);
  const cursor=point??focus;
  const reason=tool&&point?validation(preview):tool?'Tap the ground or a surface to position this.':'';
  ui.update({mode,selected:tool?{label:tool.label}:a?{id:selection,label:a.label}:null,valid:!!tool&&!!point&&!reason,reason,snap,
   canUndo:store.canUndo?.()??true,canRedo:store.canRedo?.()??true,saved:store.lists(),area:cursor?(worldNames[worldBuildBiomeAt(cursor.x,cursor.z)]??worldBuildBiomeAt(cursor.x,cursor.z)):area,
   gridSize:.5,rotation:Math.round(rotation*180/pi),notice:Date.now()<messageUntil?message:'',canSaveSet:!!(pickedSet.size||selection||lastGroup),assembling,setCount:pickedSet.size});
 }
 function nextId(){return store.newId();}
 function previewFor(){
  if(!tool||!point)return [];
  const ox=snap&&!point.parent?round(point.x,.5):round(point.x),oz=snap&&!point.parent?round(point.z,.5):round(point.z);
  return tool.items.map((q,i)=>{
   const [dx,dz]=rotate(q.x??0,q.z??0,rotation);
   const internal=q.parentIndex!=null?tool.items[q.parentIndex]?._id:null;
   const single=tool.items.length===1;
   return {id:q._id,asset:q.asset,x:ox+dx,z:oz+dz,yaw:modulus((q.yaw??0)+rotation),scale:q.scale??1,
    ...(internal||single&&point.parent?{parent:internal??point.parent,supportOffset:round(q.supportOffset??.012)}:{}),
    ...(tool.group?{group:tool.group}:{})};
  });
 }
 function validation(list){
  const old=memo();
  const ignore=new Set(list.map(e=>e.id));const prior=[...old.values()].filter(e=>!ignore.has(e.id));
  for(const e of list){
   const v=allowed(e,[...prior,...list.filter(x=>x!==e)],new Set());
   if(v)return v;
  }
  return '';
 }
 function clearGhost(){
  pvKey='';pvToken++;ghost.clear();ghost.visible=false;
 }
 function refreshPreview(){
  preview=previewFor();ghost.visible=!!preview.length;
  if(!preview.length){clearGhost();updateUI();return;}
  const key=preview.map(p=>p.id+'/'+p.asset).join(';');
  const why=validation(preview),m=ghostMaterials[why?1:0],map=memo();
  for(const e of preview)map.set(e.id,e);
  if(key!==pvKey){
   pvKey=key;const token=++pvToken;ghost.clear();
   for(const [i,e] of preview.entries()){
    const a=entry(e),d=dim(a);
    const slot=new T.Group();slot.userData.compactAnchor=true;
    const hint=new T.Mesh(new T.BoxGeometry(...d.map(v=>Math.max(.1,v))),m);hint.position.y=d[1]*.5;slot.add(hint);
    slot.userData.index=i;putPose(slot,e,baseAt(e,map)??floor(e.x,e.z));ghost.add(slot);
    fetchTemplate(a).then(t=>{
     if(token!==pvToken)return;
     const q=preview[i];if(!q)return;
     const gm=ghostMaterials[validation(preview)?1:0];
     slot.clear();const o=instance(t,a,true);hue(o.root,gm);slot.add(o.root);
     updateUI();
    }).catch(()=>{if(token===pvToken)say('Could not load '+a.label+'.');});
   }
  }
  for(const o of ghost.children){const e=preview[o.userData.index];if(e){putPose(o,e,baseAt(e,map)??floor(e.x,e.z));hue(o,m);}}
  updateUI();
 }
 function open(){
  if(active||!canOpen?.())return false;
  const p=playerOf();view=viewOf();if(!view)return false;
  active=true;assembling=false;pickedSet.clear();dirty=true;focus={x:p.x-frame.x,z:p.z-frame.z};selection=null;tool=null;point=null;mode='idle';camDist=18;aimAngle=0;camTilt=.93;
  document.body.classList.add('sv-world-building');
  const owned=boutique.filter(a=>baddies.has(a.boutique)),key=owned.map(a=>a.id+':'+canUseBoutique(a.boutique)).join(';');
  if(!ui||catalogKey!==key){ui?.destroy();ui=createWorldBuildUI({assets:[...data,...owned],collections,biomes,categories,onAction});catalogKey=key;}
  ui.open();view.setCinematic(buildCamera);opened?.();updateUI();return true;
 }
 function close(){
  if(!active)return;active=false;assembling=false;pickedSet.clear();tool=null;selection=null;point=null;focus=null;preview=[];
  clearGhost();indicator.visible=false;ui?.close();document.body.classList.remove('sv-world-building');
  pointers.clear();viewOf()?.setCinematic(null);viewOf()?.resetCamera?.();closed?.();dirty=true;
 }
 function buildCamera(){
  if(!active||!focus)return null;
  const y=floor(focus.x,focus.z),x=focus.x+frame.x,z=focus.z+frame.z;
  const h=camDist*Math.cos(camTilt);
  return {pos:[x+Math.sin(aimAngle)*h,y+Math.sin(camTilt)*camDist,z+Math.cos(aimAngle)*h],look:[x,y+.4,z]};
 }
 function pan(dx,dz){
  let [x,z]=rotate(dx,dz,aimAngle);
  focus.x=clamp(focus.x+x,-390,390);focus.z=clamp(focus.z+z,-390,390);dirty=true;
 }
 function selectItem(id){
  const e=memo().get(id);if(!e)return;selection=id;tool=null;point=null;mode='selected';clearGhost();
  indicator.position.set(frame.x+e.x,floor(e.x,e.z)+.023,frame.z+e.z);highlightMesh.scale.set(radius(e)+.23,1,radius(e)+.23);indicator.visible=true;updateUI();
 }
 function prepared(items){
  return items.map(q=>({...q,_id:nextId()}));
 }
 function selectCollection(c){
  if(!c)return;if(c.zone==='interior'){say('Indoor set: use the home decorator in the original game.');return;}
  selection=null;indicator.visible=false;
  setSource(prepared(c.items),c.label,{group:nextId(),stock:sets.has(c.id)});
 }
 function descendants(e,m){
  const children=[...m.values()].filter(q=>q.parent===e.id);return [e,...children];
 }
 function beginMove(){
  const m=memo(),e=m.get(selection);
  if(!e)return;
  const items=descendants(e,m).map((q,i)=>({...q,_id:q.id,_expected:store.stamp(q.id),x:q.x-e.x,z:q.z-e.z,...(i?{parentIndex:0}:{})}));
  point={x:e.x,z:e.z,parent:e.parent??null};setSource(items,entry(e).label,{move:true,group:e.group});
 }
 let committing=false;
 async function commit(){
  if(committing||!tool||!preview.length)return;
  const draft=tool,sample=preview.map(e=>({...e}));
  committing=true;
  try{
   await Promise.all([...new Set(sample.map(e=>e.asset))].map(id=>fetchTemplate(by.get(id))));
   if(!active||tool!==draft)return;
   const reason=validation(sample);if(reason){say(reason);return;}
   const result=store.transact(sample.map((entity,i)=>({type:'put',entity,expected:draft.items[i]._expected})));
   if(!result?.ok){say(result?.reason||'Could not place this item.');return;}
   const selected=sample[0].id;
   if(draft.group)lastGroup=draft.group;
   say(draft.move?'Moved '+draft.label:sample.length>1?'Placed '+draft.label:'Placed '+entry(sample[0]).label);
   selectItem(selected);
  }catch{say('A model did not load. Nothing was placed.');}finally{committing=false;updateUI();}
 }
 function remove(){
  const m=memo(),e=m.get(selection);if(!e)return;
  const result=store.transact(descendants(e,m).map(q=>({type:'delete',id:q.id,expected:store.stamp(q.id)})));
  if(!result?.ok){say(result?.reason||'Could not remove this item.');return;}
  cancel();say('Removed '+entry(e)?.label);
 }
 function worldUsesBoutique(id){return [...memo().values()].filter(e=>e.asset==='boutique:'+id&&e.id.startsWith('b:'+store.actor.slice(0,48)+':')).length;}
 function cancel(){
  tool=null;point=null;clearGhost();mode='idle';selection=null;indicator.visible=false;updateUI();
 }
 function saveSet(label){
  const m=memo();let e=m.get(selection);if(e?.parent)e=m.get(e.parent)??e;let g=e?.group??lastGroup;
  const custom=new Set(pickedSet);
  for(const id of custom){const q=m.get(id);if(q?.parent)custom.add(q.parent);if(q)for(const p of descendants(q,m))custom.add(p.id);}
  const pool=custom.size?[...custom].map(id=>m.get(id)).filter(Boolean):g?[...m.values()].filter(o=>o.group===g):e?descendants(e,m):[];
  if(!pool.length){say('Select a placed item or collection first.');return;}
  const origin=pool.find(p=>!p.parent)??pool[0];
  const ordered=[...pool.filter(x=>!x.parent),...pool.filter(x=>x.parent)];
  const ids=new Map(ordered.map((x,i)=>[x.id,i]));
  const items=ordered.map(q=>({asset:q.asset,x:round(q.x-origin.x),z:round(q.z-origin.z),yaw:q.yaw,scale:q.scale,parentIndex:ids.get(q.parent)??null,supportOffset:q.supportOffset??0}));
  const res=store.saveCollection(String(label??'').trim(),items);
  if(res?.ok){assembling=false;pickedSet.clear();}
  say(res?.ok===false?({capacity:'Your saved collections are full.',invalid:'Choose pieces and give this set a name.'}[res.reason]??res.reason):'Saved in My saved collections.');
 }
 function onAction(e){
  if(!active)return;
  const {type,id,delta=1,label}=e;
  if(type==='close'){close();return;}
  if(type==='selectAsset'){
   const a=by.get(id);if(!a)return;if(a.boutique&&canUseBoutique(a.boutique)<=worldUsesBoutique(a.boutique)){say('Buy this piece from Pearl Boutique first.');return;}selection=null;indicator.visible=false;
   setSource(prepared([{asset:id,x:0,z:0,yaw:0,scale:a.defaultScale??1}]),a.label);
  }else if(type==='selectCollection')selectCollection(sets.get(id));
  else if(type==='selectSaved')selectCollection(store.lists().find(c=>c.id===id));
  else if(type==='place')commit();
  else if(type==='move')beginMove();
  else if(type==='rotate'){
   if(!tool&&selection)beginMove();
   if(tool){rotation+=STEP*delta;refreshPreview();}
  }else if(type==='remove')remove();
  else if(type==='undo'||type==='redo'){
   const r=store[type]();if(!r.ok)say(({empty:'No more changes.',conflict:'Your friend changed one of those pieces. No changes were overwritten.',support:'Move the tabletop pieces first.'})[r.reason]??r.reason??'No more changes.');else cancel();
  }else if(type==='snap'){snap=!snap;refreshPreview();}
  else if(type==='cancel')cancel();
  else if(type==='assemble'){assembling=!assembling;tool=null;mode=selection?'selected':'idle';clearGhost();if(assembling){pickedSet.clear();say('Tap the pieces you want in this set.');}else updateUI();}
  else if(type==='saveSet')saveSet(label);
  else if(type==='deleteSaved'){store.deleteCollection(id);updateUI();}
  else if(type==='zoom')camDist=clamp(camDist-delta*2.6,5,70);
  else if(type==='orbit')aimAngle+=delta*pi/8;
  else if(type==='pan')pan(e.x??0,e.z??0);
  else if(type==='tilt')camTilt=clamp(camTilt+delta*.08,.47,1.46);
 }
 function pickAt(e,select=false){
  const v=viewOf(),hit=v?.worldBuildPick?.(e.clientX,e.clientY,worldItems);
  if(!hit)return;
  if(!tool&&select){
   if((assembling||e.shiftKey)&&hit.id){
    assembling=true;
    if(pickedSet.has(hit.id))pickedSet.delete(hit.id);else pickedSet.add(hit.id);
    selectItem(hit.id);say(pickedSet.size+' selected for your set.');return;
   }
   if(hit.id)selectItem(hit.id);else if(!assembling)cancel();return;
  }
  if(!tool)return;
  const support=hit.id?memo().get(hit.id):null;
  const a=entry(preview[0]??{asset:tool.items[0]?.asset});
  const eligible=tool.items.length===1&&support&&support.id!==tool.items[0]?._id&&supportY(support)!=null;
  const base=eligible&&(a?.surface||hit.y>=floor(hit.x-frame.x,hit.z-frame.z)+.24)?hit:hit.ground??hit;
  point={x:base.x-frame.x,z:base.z-frame.z,...(base===hit&&eligible?{parent:support.id}:{})};
  refreshPreview();
 }
 function stop(e){e.preventDefault();e.stopImmediatePropagation();}
 function onDown(e){
  if(!active||e.target!==canvas)return;
  stop(e);try{canvas.setPointerCapture(e.pointerId);}catch{}
  if(!pointers.size)touchMoved=0;
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,button:e.button});
 }
 function onMove(e){
  if(!active||e.target!==canvas&&!pointers.has(e.pointerId))return;
  stop(e);
  const pt=pointers.get(e.pointerId);
  if(!pt){if(e.pointerType==='mouse')pickAt(e);return;}
  const dx=e.clientX-pt.x,dz=e.clientY-pt.y;
  const n=pointers.size;
  if(n>=2){
   const oth=[...pointers.entries()].find(([k])=>k!==e.pointerId)?.[1];
   const before=Math.hypot(pt.x-oth.x,pt.y-oth.y),after=Math.hypot(e.clientX-oth.x,e.clientY-oth.y);
   if(before>8&&after>8)camDist=clamp(camDist*(before/after),5,70);
   pan(-dx*camDist*.00065,-dz*camDist*.00085);touchMoved+=Math.abs(dx)+Math.abs(dz)+6;
  }else if(pt.button===2||e.altKey){
   aimAngle-=dx*.009;camTilt=clamp(camTilt+dz*.006,.47,1.46);touchMoved+=Math.abs(dx)+Math.abs(dz);
  }else if(Math.abs(dx)+Math.abs(dz)>2||touchMoved){
   pan(-dx*camDist*.00145,-dz*camDist*.0021);touchMoved+=Math.abs(dx)+Math.abs(dz);
  }
  pt.x=e.clientX;pt.y=e.clientY;
 }
 function onUp(e){
  if(!active||!pointers.has(e.pointerId))return;
  stop(e);const pt=pointers.get(e.pointerId);pointers.delete(e.pointerId);
  if(e.type!=='pointerup'||touchMoved>7||pt.button!==0)return;
  didClick=performance.now();pickAt(e,true);
  if(e.pointerType==='mouse'&&tool&&performance.now()-tapAt<260)commit();
  tapAt=performance.now();
 }
 function onKey(e){
  if(!active||e.target?.closest?.('input, textarea, select,[contenteditable]'))return;
  const k=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&(k==='z'||k==='y')){stop(e);onAction({type:k==='y'||e.shiftKey?'redo':'undo'});return;}
  if(k==='escape'){stop(e);tool?cancel():close();}
  else if(k==='enter'){stop(e);commit();}
  else if(k==='r'){stop(e);onAction({type:'rotate',delta:e.shiftKey?-1:1});}
  else if(k==='delete'||k==='backspace'){stop(e);remove();}
  else if(k==='g'){stop(e);onAction({type:'snap'});}
  else if('wasd'.includes(k)&&k.length===1||k.startsWith('arrow')){
   stop(e);pan(k==='a'||k==='arrowleft'?-1.2:k==='d'||k==='arrowright'?1.2:0,k==='w'||k==='arrowup'?-1.2:k==='s'||k==='arrowdown'?1.2:0);
  }
 }
 canvas.addEventListener('pointerdown',onDown,true);
 canvas.addEventListener('pointermove',onMove,true);
 canvas.addEventListener('pointerup',onUp,true);
 canvas.addEventListener('pointercancel',onUp,true);
 canvas.addEventListener('click',e=>{if(active||performance.now()-didClick<95)stop(e);},true);
 canvas.addEventListener('contextmenu',e=>{if(active)stop(e);},true);
 canvas.addEventListener('wheel',e=>{if(active){stop(e);camDist=clamp(camDist+e.deltaY*.016,5,70);}}, {capture:true,passive:false});
 window.addEventListener('keydown',onKey,true);
 store.subscribe(()=>{cached=null;dirty=true;if(active){if(selection&&!memo().has(selection)&&!tool)cancel();else refreshPreview();}});
 function blocked(x,z,margin=.25){if(!sc.visible)return false;
  memo();
  for(const e of grid.get(bucket(x-frame.x,z-frame.z))??[])if(solid(e)&&Math.hypot(e.x+frame.x-x,e.z+frame.z-z)<radius(e)*.78+margin)return true;
  return false;
 }
 function deckAt(gx,gz){
  memo();
  for(const e of decks){
   const a=entry(e),s=a?.shoreline;if(!s||e.parent)continue;
   const k=e.scale??1,[x,z]=rotate(gx-frame.x-e.x,gz-frame.z-e.z,-e.yaw);
   const dx=x/k,dz=z/k;
   if(dx>=s.deck.x[0]&&dx<=s.deck.x[1]&&dz>=s.deck.z[0]&&dz<=s.deck.z[1]){
    const y0=baseAt(e,memo()), t=clamp((s.land[2]-dz)/1.15,0,1);
    return y0+(s.land[1]+(s.deck.y-s.land[1])*t)*k;
   }
  }
  return null;
 }
 function nearby(p){
  if(active||p.space!=='outdoor')return null;
  let best=null,d0=2.30;
  memo();
  for(const e of grid.get(bucket(p.x-frame.x,p.z-frame.z))??[]){
   const a=entry(e);
   if(!a?.function||!['sit','rest','cook','fish'].includes(a.function))continue;
   const x=e.x+frame.x,z=e.z+frame.z,d=Math.hypot(x-p.x,z-p.z)-radius(e)*.38;
   if(d<d0){d0=d;best={...e,x,z,y:baseAt(e,memo()),type:a.function,label:a.label,range:radius(e),dimensions:dim(a),assetInfo:a};}
  }
  return best;
 }
 function connect(send){sync??=createWorldBuildSync(store,send);sync.connected();}
 function disconnect(){sync?.disconnected?.();}
 return {get active(){return active;},store,worldUsesBoutique,open,close,update:worldTick,blocked,nearby,deckAt,
  connect,disconnect,receive:m=>sync?.receive(m)};
}
