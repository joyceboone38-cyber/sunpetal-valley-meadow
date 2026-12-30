// Connected world farming: tiny dug holes on actual soil (never fixed plots).
import {crops,cropById,describeTime} from '../reef-crops.js';
import {readTravelState,saveTravelState} from './world-travel.mjs';
import {meadowGeometry} from './meadow-christmas.mjs';
import {worldGround,worldWaterBlocks,growsHere} from './world-terrain.js';
import {PLAYER_HOME_LOTS} from './player-home-lots.mjs';
import {NPC_HOMES} from './npc-homes-data.mjs';
import {REGIONS,BUS_STOPS} from './world-travel.mjs';
import {cookoutReserved} from './biome-cookout-data.mjs';
export const FARM_KEY='sunpetal-connected-farming-v1';
export const SEED_WALLET_KEY='sunpetal-plaza-commerce-preview-v1';
export const STARTER_SEEDS=Object.freeze({tomato:3,potato:2,carrot:2,wheat:1,corn:1,pumpkin:1});
export const FARM_GROWTH_SECONDS=Object.freeze({tomato:30,potato:40,carrot:45,wheat:60,corn:75,pumpkin:90});
export const FARM_SPACING=.92, FARM_REACH=1.38, MAX_HOLES=48;
const validProfile=p=>p==='joy'||p==='taylor';
const validRegion=r=>r==='meadow'||r==='village';
const count=n=>Number.isSafeInteger(n)&&n>0&&n<=9999?n:0;
const clone=x=>JSON.parse(JSON.stringify(x));
function object(raw){try{const a=JSON.parse(raw??'null');return a&&typeof a==='object'&&!Array.isArray(a)?a:null}catch{return null}}
function get(storage,k){try{return storage?.getItem(k)??null}catch{return null}}
function put(storage,k,v){try{storage.setItem(k,JSON.stringify(v));return true}catch{return false}}
function restoreRaw(storage,k,raw){try{raw===null?storage.removeItem(k):storage.setItem(k,raw)}catch{}}
function defaultProfile(){return {starter:{...STARTER_SEEDS},starterGranted:true,selected:'tomato',regions:{}}}
export function readFarmState(storage=globalThis.localStorage){
 const raw=object(get(storage,FARM_KEY)),s={version:1,profiles:{}};
 for(const profile of ['joy','taylor']){const p=raw?.profiles?.[profile];if(!p||typeof p!=='object')continue;
  const row={starter:{},starterGranted:p.starterGranted===true,selected:cropById[p.selected]?p.selected:'tomato',regions:{}};
  for(const c of crops)row.starter[c.id]=count(p.starter?.[c.id]);
  if(!row.starterGranted){Object.assign(row.starter,STARTER_SEEDS);row.starterGranted=true}
  for(const region of ['meadow','village']){const arr=p.regions?.[region];if(!Array.isArray(arr))continue;
   const used=new Set();row.regions[region]=arr.slice(0,MAX_HOLES).filter(h=>h&&typeof h.id==='string'&&!used.has(h.id)&&Number.isFinite(h.x)&&Number.isFinite(h.z)&&Math.abs(h.x)<=500&&Math.abs(h.z)<=500&&(!h.crop||cropById[h.crop])&&(used.add(h.id),true)).map(h=>({id:h.id,x:h.x,z:h.z,crop:h.crop||null,watered:h.crop?Math.min(cropById[h.crop].waters,Math.max(0,Number.isInteger(h.watered)?h.watered:0)):0,until:Number.isFinite(h.until)?Math.max(0,h.until):0,leg:Number.isFinite(h.leg)?Math.max(1,h.leg):0}));
  }
  s.profiles[profile]=row;
 }
 return s;
}
export function farmStage(h,now=Date.now()){
 if(!h?.crop)return 'dug';const c=cropById[h.crop];if(!c)return 'dug';
 if(h.until>now)return 'growing';return h.watered>=c.waters?'ripe':'thirsty';
}
export function farmProgress(h,now=Date.now()){
 const c=cropById[h?.crop];if(!c||!h.watered)return 0;const leg=h.leg||c.seconds*1000/c.waters;
 const done=Math.max(0,h.watered-1)*leg+Math.max(0,Math.min(leg,leg-(h.until-now)));
 return Math.min(1,done/(leg*c.waters));
}
export function plantedModel(h,now=Date.now()){
 if(!h.crop)return null;if(farmStage(h,now)==='ripe')return h.crop+'_ripe';
 const p=farmProgress(h,now);return h.crop+'_'+(p<.34?'seedling':p<.70?'growing':'unripe')
}
export function createFarmStore({storage=globalThis.localStorage,profile='joy',region='meadow',now=()=>Date.now(),readBag=()=>({}),writeBag=()=>false,legDuration=c=>FARM_GROWTH_SECONDS[c.id]*1000/c.waters,id=()=>globalThis.crypto?.randomUUID?.()??('hole-'+Date.now()+'-'+Math.random().toString(36).slice(2))}={}){
 if(!validProfile(profile)||!validRegion(region))throw Error('Unknown farming profile or region');
 function state(){const s=readFarmState(storage);if(!s.profiles[profile])s.profiles[profile]=defaultProfile();const p=s.profiles[profile];p.regions[region]??=[];return {s,p,holes:p.regions[region]}}
 const commit=s=>put(storage,FARM_KEY,s);
 const initial=state();if(!object(get(storage,FARM_KEY))?.profiles?.[profile]?.starterGranted&&!commit(initial.s))throw Error('Farming storage unavailable');
 const wallet=()=>object(get(storage,SEED_WALLET_KEY));
 function seeds(){const {p}=state(),w=wallet();return Object.fromEntries(crops.map(c=>[c.id,count(w?.seeds?.[c.id])+count(p.starter[c.id])]))}
 function find(holes,hid){return holes.find(h=>h.id===hid)}
 const result=(ok,reason,extra={})=>({ok,reason,...extra});
 function mutate(action,hid,crop){
  const {s,p,holes}=state(),h=find(holes,hid);if(!h)return result(false,'That planting hole is no longer here.');
  const time=now(),stage=farmStage(h,time);
  if(action==='plant'){
   if(stage!=='dug'||!cropById[crop])return result(false,'Choose an empty hole and a seed.');
   const raw=get(storage,SEED_WALLET_KEY),w=object(raw),paid=count(w?.seeds?.[crop]);if(!paid&&!count(p.starter[crop]))return result(false,'No '+cropById[crop].label.toLowerCase()+' seeds left. Visit the flower shop.');
   if(paid){w.seeds[crop]--;if(!w.seeds[crop])delete w.seeds[crop];if(!put(storage,SEED_WALLET_KEY,w))return result(false,'Could not save seed purchase inventory.')}
   else p.starter[crop]--;
   h.crop=crop;h.watered=0;h.until=0;h.leg=0;p.selected=crop;
   if(!commit(s)){if(paid)restoreRaw(storage,SEED_WALLET_KEY,raw);return result(false,'Could not save the planted seed. Nothing was used.')}
   return result(true,'Planted '+cropById[crop].label.toLowerCase()+'. Water it to begin growing.',{hole:{...h},item:crop,walletChanged:!!paid});
  }
  if(action==='water'){
   if(stage!=='thirsty')return result(false,'This plant does not need water right now.');
   h.watered++;h.leg=Math.max(1,legDuration(cropById[h.crop]));h.until=time+h.leg;
   if(!commit(s))return result(false,'Could not save watering.');
   return result(true,'Watered '+cropById[h.crop].label.toLowerCase()+'. Growing now.',{hole:{...h},item:h.crop});
  }
  if(action==='harvest'){
   if(stage!=='ripe')return result(false,'This crop is not ready yet.');
   const item=h.crop,oldBag={...(readBag()??{})};if(count(oldBag[item])>=9999)return result(false,'Your bag is full.');
   const nextBag={...oldBag,[item]:count(oldBag[item])+1},oldFarm=get(storage,FARM_KEY);
   holes.splice(holes.indexOf(h),1);
   if(!commit(s))return result(false,'Could not save harvest. Your crop was kept.');
   let success=false;try{success=writeBag(nextBag)!==false}catch{}
   if(!success){restoreRaw(storage,FARM_KEY,oldFarm);return result(false,'Could not save your bag. Your crop was kept.')}
   return result(true,'Harvested '+cropById[item].label.toLowerCase()+'! Added to your bag.',{hole:{...h},item,bag:nextBag});
  }
  return result(false,'Unknown garden action.');
 }
 return {list:()=>state().holes.map(h=>({...h})),seeds,starter:()=>({...state().p.starter}),selected:()=>state().p.selected,
  select(c){if(!cropById[c])return false;const {s,p}=state();p.selected=c;return commit(s)},
  dig(x,z){if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>500||Math.abs(z)>500)return result(false,'Choose clear ground.');const {s,holes}=state();if(holes.length>=MAX_HOLES)return result(false,'Harvest some plants before making more holes.');if(holes.some(h=>Math.hypot(x-h.x,z-h.z)<FARM_SPACING))return result(false,'Leave room between plants.');const h={id:id(),x,z,crop:null,watered:0,until:0,leg:0};holes.push(h);if(!commit(s))return result(false,'Could not save planting hole.');return result(true,'Dug a small planting hole.',{hole:{...h}})},
  plant:(hid,crop)=>mutate('plant',hid,crop),water:hid=>mutate('water',hid),harvest:hid=>mutate('harvest',hid),
  fill(hid){const {s,holes}=state(),h=find(holes,hid);if(h?.crop||!h)return result(false,'Only an empty hole can be filled.');holes.splice(holes.indexOf(h),1);return commit(s)?result(true,'Filled the empty hole.') :result(false,'Could not save that change.')},
 };
}
const meadow=meadowGeometry();
function residenceReserved(region,x,z,r){return NPC_HOMES.some(h=>{if(h.region!==region)return false;const dx=x-h.x,dz=z-h.z,c=Math.cos(h.yaw),s=Math.sin(h.yaw),a=dx*c-dz*s,b=dx*s+dz*c,[[x0,z0],[x1,z1]]=h.collision;return (a>x0-r-.25&&a<x1+r+.25&&b>z0-r-.25&&b<z1+r+.25)||Math.hypot(x-h.approach.x,z-h.approach.z)<r+1.4})}
export function farmSoilAllowed(region,profile,x,z,r=.46){
 if(!Number.isFinite(x)||!Number.isFinite(z))return false;
 if(region==='village'){
  const lot=PLAYER_HOME_LOTS.find(l=>l.player===(profile==='taylor'?'tay':'joy'));if(!lot)return false;
  // Only own lot's exposed grass, never the village square or central/home gate.
  return Math.abs(x-lot.x)<lot.w/2-r-.35&&Math.abs(z-lot.z)<lot.d/2-r-.35&&z<-50&&Math.abs(x)>5;
 }
 if(region!=='meadow')return false;
 const g=REGIONS.meadow;if(Math.hypot(x-g.x,z-g.z)<5+r||BUS_STOPS.meadow.some(b=>Math.hypot(x-b.x,z-b.z)<4.6+r))return false;
 if(!meadow.can(x,z,r)||meadow.pathClear(x,z)<r+.35||cookoutReserved(x,z,r)||residenceReserved(region,x,z,r))return false;
 if(meadow.nodes.some(n=>Math.hypot(x-n.x,z-n.z)<r+.85)||meadow.trees.some(([a,b,s])=>Math.hypot(x-a,z-b)<r+1.4*(s??1)))return false;
 // Avoid even low authored props and shrubs; no crop clips through existing scenery.
 if(Object.entries(meadow.records).some(([key,rs])=>rs.some(([a,b,s])=>Math.hypot(x-a,z-b)<r+(/Grass/.test(key)?.22:/Shrub/.test(key)?.65:.48)*(s??1))))return false;
 const y=worldGround(x,z);return !worldWaterBlocks(x,z,y)&&growsHere(x,z,r)&&[-r,r].every(dx=>[-r,r].every(dz=>Math.abs(worldGround(x+dx,z+dz)-y)<.19));
}
export function farmObstructs(holes,x,z,r=.2){return holes.some(h=>h.crop&&Math.hypot(x-h.x,z-h.z)<r+.29)}
export function farmDecorBlock(holes,x,z,r=.2){return holes.some(h=>Math.hypot(x-h.x,z-h.z)<r+.44)?'Keep your planted crops and garden holes clear.':''}
export function findDigTarget(p,yaw,holes,allowed){
 const a=Number.isFinite(yaw)?yaw:0;
 for(const d of [.92,1.12,1.30])for(const off of [0,.55,-.55,1.10,-1.10,1.65,-1.65,Math.PI]){
  const x=Math.round((p.x+Math.sin(a+off)*d)*20)/20,z=Math.round((p.z+Math.cos(a+off)*d)*20)/20;
  if(Math.hypot(x-p.x,z-p.z)<=FARM_REACH&&allowed(x,z,.46)&&!holes.some(h=>Math.hypot(x-h.x,z-h.z)<FARM_SPACING))return {x,z}
 }
 return null;
}
const css=`
.farm-toggle,.farm-panel{position:absolute;z-index:11;right:max(10px,env(safe-area-inset-right,0px));bottom:max(10px,env(safe-area-inset-bottom,0px));border:1px solid #cfb887;background:#fff8e9f3;border-radius:17px;color:#48684c;box-shadow:0 4px 18px #2b493648}
.farm-toggle{font:700 13px system-ui;padding:10px 14px;min-height:44px;touch-action:manipulation}
.farm-panel{width:min(258px,calc(100% - 145px));padding:10px 11px;display:grid;gap:7px;font:13px system-ui}
.farm-panel[hidden],.farm-toggle[hidden]{display:none!important}.farm-panel header{position:static!important;inset:auto!important;padding:0!important;background:none!important;border:0!important;box-shadow:none!important;display:flex;align-items:center;justify-content:space-between;gap:5px}.farm-panel strong{font:700 17px Georgia;color:#426c4d}
.farm-panel button,.farm-panel select{font:700 12px system-ui;min-height:37px;border-radius:10px;background:#f9efd7;border:1px solid #d2bc8c;padding:6px 8px;color:#42664b;touch-action:manipulation}
.farm-panel select{width:100%;font-weight:600;background:#fffdf6}.farm-panel button:disabled{opacity:.48;cursor:default}.farm-panel [data-action]{background:#547f5b;color:#fff9e8;border-color:#547f5b}.farm-panel [data-note]{font-size:12px;line-height:1.35;min-height:30px;margin:0}.farm-panel [data-buttons]{display:flex;flex-wrap:wrap;gap:5px}.farm-panel [data-buttons]>button{flex:auto}.farm-panel small{font-size:10px;color:#756f57}.farm-panel [data-fill][hidden]{display:none}.farm-panel [data-seed-row][hidden]{display:none}
@media(max-width:600px){.farm-panel{width:min(240px,calc(100% - 142px));padding:8px;gap:5px}.farm-panel strong{font-size:15px}.farm-panel button,.farm-panel select{min-height:39px}.farm-toggle{bottom:max(12px,env(safe-area-inset-bottom,0px))}}
`;
export function mountFarming({T,root,loader,stage,region,position,heading=()=>0,ground=()=>0,isWalking=()=>true,canInteract=()=>true,canPlant=()=>true,getBag=()=>readTravelState().bag,onBagChange=()=>{},redraw=()=>{},playAction=null,profile=()=>readTravelState().player,storage=globalThis.localStorage}){
 if(!validRegion(region))return {update(){},get busy(){return false},blocked:()=>false,decorateBlock:()=>'',dispose(){}};
 const owner=profile();let store;const farmRoot=new T.Group();farmRoot.name='Planting holes and crops';root.add(farmRoot);const visuals=new Map(),cache=new Map();let busy=false,opened=false,closed=false,status='',statusUntil=0,lastUI=0,known='';
 function writeBag(bag){saveTravelState({bag});const saved=readTravelState().bag;if(JSON.stringify(saved)!==JSON.stringify(bag))return false;try{const prev=getBag();if(prev&&typeof prev==='object')Object.assign(prev,bag);onBagChange(bag)}catch(e){console.warn('Garden bag refresh unavailable',e)}return true}
 try{store=createFarmStore({storage,profile:owner,region,readBag:getBag,writeBag})}catch(e){farmRoot.removeFromParent();console.warn('Farming unavailable',e);return {update(){},get busy(){return false},blocked:()=>false,decorateBlock:()=>'',dispose(){}}}
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 const toggle=document.createElement('button');toggle.type='button';toggle.className='farm-toggle';toggle.textContent='🌱 Garden';toggle.hidden=true;
 const panel=document.createElement('section');panel.className='farm-panel';panel.hidden=true;panel.setAttribute('aria-label','Garden');panel.innerHTML='<header><strong>🌱 Garden</strong><button data-close type="button" aria-label="Close garden">×</button></header><div data-seed-row><select aria-label="Choose seed"></select><small>Seeds from shop + starter gift</small></div><p data-note aria-live="polite"></p><div data-buttons><button data-action type="button"></button><button data-new type="button">New hole</button><button data-fill type="button" hidden>Fill hole</button></div>';
 stage.append(toggle,panel);const select=panel.querySelector('select'),primary=panel.querySelector('[data-action]'),newBtn=panel.querySelector('[data-new]'),fill=panel.querySelector('[data-fill]'),note=panel.querySelector('[data-note]');
 for(const c of crops){const o=document.createElement('option');o.value=c.id;o.textContent=c.label;select.append(o)}
 for(const e of [toggle,panel]){e.addEventListener('pointerdown',ev=>ev.stopPropagation());e.addEventListener('click',ev=>ev.stopPropagation())}
 const soilGeometry=new T.CircleGeometry(.22,28),soilMaterial=new T.MeshStandardMaterial({color:'#805239',roughness:1});
 const marker=new T.Mesh(new T.RingGeometry(.29,.34,36),new T.MeshBasicMaterial({color:'#e8ce85',transparent:true,opacity:.8,side:T.DoubleSide,depthWrite:false}));marker.rotation.x=-Math.PI/2;marker.visible=false;farmRoot.add(marker);
 function model(key){if(!cache.has(key))cache.set(key,loader.loadAsync('../environment/farm-v2/crops/'+key+'.glb').then(g=>g.scene).catch(e=>{cache.delete(key);throw e}));return cache.get(key)}
 function disposeNode(n){n?.removeFromParent()}
 async function syncVisual(h){
  let v=visuals.get(h.id);if(!v){const g=new T.Group();g.position.set(h.x,ground(h.x,h.z)+.008,h.z);g.name='Garden '+h.id;farmRoot.add(g);const exposedSoil=new T.Mesh(soilGeometry,soilMaterial);exposedSoil.rotation.x=-Math.PI/2;exposedSoil.position.y=.018;exposedSoil.receiveShadow=true;g.add(exposedSoil);v={g,key:null,plant:null,soil:null,request:0};visuals.set(h.id,v);
   model('dug_planting_hole').then(m=>{if(closed||!visuals.has(h.id))return;const soil=m.clone(true);v.g.add(soil);v.soil=soil;redraw()}).catch(e=>console.warn('Planting hole unavailable',e))}
  const key=plantedModel(h);if(key===v.key)return;v.key=key;const token=++v.request;disposeNode(v.plant);v.plant=null;if(!key)return;
  try{const src=await model(key);if(closed||!visuals.has(h.id)||token!==v.request)return;
   const p=src.clone(true);p.position.y=.018;v.g.add(p);v.plant=p;p.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true}});redraw();
  }catch(e){console.warn('Crop unavailable',key,e)}
 }
 function syncWorld(){const holes=store.list(),ids=new Set(holes.map(h=>h.id));for(const [id,v] of visuals)if(!ids.has(id)){disposeNode(v.g);visuals.delete(id)}for(const h of holes)void syncVisual(h);return holes}
 function permitted(x,z,r){const v=canPlant(x,z,r);return farmSoilAllowed(region,owner,x,z,r)&&v!==false&&typeof v!=='string'}
 const alive=()=>!closed&&profile()===owner&&isWalking()&&canInteract()&&!['hudMenu','hudMap','buildMode'].some(k=>document.body.dataset[k]==='true');
 function context(){const p=position();if(!p||!alive())return {p:null,holes:store.list(),near:null,target:null};const holes=store.list(),near=holes.filter(h=>Math.hypot(h.x-p.x,h.z-p.z)<=FARM_REACH).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0]??null;return {p,holes,near,target:findDigTarget(p,heading(),holes,permitted)}}
 function announce(msg){status=msg;statusUntil=Date.now()+4200;note.textContent=msg}
 function emit(action,item){document.dispatchEvent(new CustomEvent('sunpetal-gameplay',{detail:{action,item,count:1,region}}))}
 function splash(h){const g=new T.Group(),mat=new T.MeshBasicMaterial({color:'#89dce9',transparent:true,opacity:.85}),geo=new T.SphereGeometry(.035,6,4);g.position.set(h.x,ground(h.x,h.z)+.21,h.z);for(let i=0;i<10;i++){const o=new T.Mesh(geo,mat);const a=i*2.4;o.position.set(Math.cos(a)*.22,.06+(i%3)*.06,Math.sin(a)*.22);g.add(o)}farmRoot.add(g);redraw();setTimeout(()=>{g.removeFromParent();geo.dispose();mat.dispose();redraw()},650)}
 function showHarvest(h){model(h.crop+'_harvest').then(m=>{if(closed)return;const g=m.clone(true);g.position.set(h.x,ground(h.x,h.z)+.60,h.z);farmRoot.add(g);redraw();setTimeout(()=>{g.removeFromParent();redraw()},1000)}).catch(()=>{})}
 async function act(kind){
  if(busy||!alive())return;let c=context(),h=c.near,target=kind==='dig'?c.target:h;if(!target)return;
  // Verify target remains within reach, and allow integration to play the existing dig/plant/water/harvest animations.
  busy=true;update(true);try{
   if(playAction){try{const a=await playAction(kind,{...target});if(a===false)return}catch(e){console.warn('Garden gesture unavailable',e)}}
   const current=position();if(!current||!isWalking()||profile()!==owner||Math.hypot(current.x-target.x,current.z-target.z)>FARM_REACH+.05)return announce('Walk closer to the planting spot.');
   let r;if(kind==='dig'){if(!permitted(target.x,target.z,.46))return announce('Choose another clear spot.');r=store.dig(target.x,target.z)}
   else if(kind==='plant')r=store.plant(target.id,select.value);
   else if(kind==='water')r=store.water(target.id);
   else if(kind==='harvest')r=store.harvest(target.id);
   else if(kind==='fill')r=store.fill(target.id);
   if(!r)return;announce(r.reason);if(r.ok){if(r.walletChanged)globalThis.dispatchEvent?.(new Event('sunpetal-economy-changed'));if(['plant','water','harvest'].includes(kind))emit(kind,r.item);if(kind==='water')splash(r.hole);if(kind==='harvest')showHarvest(r.hole);syncWorld();redraw()}
  }finally{busy=false;update(true)}
 }
 toggle.onclick=()=>{opened=true;update(true)};panel.querySelector('[data-close]').onclick=()=>{opened=false;marker.visible=false;update(true)};
 select.onchange=()=>{store.select(select.value);update(true)};primary.onclick=()=>void act(primary.dataset.kind);newBtn.onclick=()=>void act('dig');fill.onclick=()=>void act('fill');
 function update(force=false){if(closed)return;const now=Date.now();if(!force&&now-lastUI<180)return;lastUI=now;const holes=syncWorld(),c=context(),visible=!!(c.p&&(c.target||c.near));
  if(!visible){toggle.hidden=true;panel.hidden=true;marker.visible=false;return}
  const homeNear=stage.querySelector('.player-home-near:not([hidden]),.npc-home-entry:not([hidden]),.waygate-near:not([hidden])');
  if(homeNear&&!c.near){toggle.hidden=true;panel.hidden=true;marker.visible=false;return}
  toggle.hidden=opened;panel.hidden=!opened;if(!opened){marker.visible=false;return}
  const seeds=store.seeds(),selected=store.selected();for(const o of select.options){const n=seeds[o.value];const txt=cropById[o.value].label+' · '+n;o.textContent!==txt&&(o.textContent=txt);o.disabled=!n}if(!seeds[select.value])select.value=seeds[selected]?selected:Object.keys(seeds).find(k=>seeds[k])??selected;select.disabled=busy;
  const h=c.near,g=h&&farmStage(h,now),kind=!h?'dig':g==='dug'?'plant':g==='thirsty'?'water':g==='ripe'?'harvest':'wait';
  primary.dataset.kind=kind;const label=kind==='dig'?'Dig hole':kind==='plant'?'Plant '+(cropById[select.value]?.label??'seed'):kind==='water'?'Water '+cropById[h.crop].label:kind==='harvest'?'Harvest '+cropById[h.crop].label:'Growing · '+describeTime(h.until-now);primary.textContent=busy?'Working…':label;
  primary.disabled=busy||kind==='wait'||kind==='dig'&&!c.target||kind==='plant'&&!seeds[select.value];newBtn.hidden=!h;newBtn.disabled=busy||!c.target;fill.hidden=!(h&&g==='dug');fill.disabled=busy;
  panel.querySelector('[data-seed-row]').hidden=!!h&&g!=='dug';
  const tip=!h?'Dig a small hole in clear soil.':g==='dug'?'Choose a seed and plant it.':g==='thirsty'?'Water this plant to continue growing.':g==='growing'?'Growing in real time, even while you travel.': 'Ready to harvest!';
  note.textContent=now<statusUntil?status:tip;const m=h??c.target;marker.visible=!!m&&!busy;if(m)marker.position.set(m.x,ground(m.x,m.z)+.028,m.z);
  document.body.dataset.farmHoles=String(holes.length);document.body.dataset.farmStage=g??'ground';
 }
 function useTool(kind){if(busy)return {reason:'Finish the current garden action first.'};if(!alive())return {reason:'Walk to your garden or a clear planting spot.'};
  const c=context(),h=c.near,g=h&&farmStage(h,Date.now());
  if(kind==='dig'&&!c.target)return {reason:'Find clear soil for a planting hole.'};
  if(kind==='water'&&g!=='thirsty')return {reason:'Walk close to a thirsty planted crop.'};
  if(kind==='harvest'&&g!=='ripe')return {reason:'Walk close to a ripe garden crop.'};
  if(!['garden','dig','water','harvest'].includes(kind))return {reason:'This garden tool is unavailable.'};
  if(kind==='garden'&&!c.target&&!h)return {reason:'Walk to an available planting area.'};
  opened=true;update(true);if(panel.hidden)return {reason:'Move to a clear gardening spot.'};
  if(kind!=='garden')void act(kind);return true;
 }
 syncWorld();update(true);
 return {update,useTool,get busy(){return busy},get visible(){return opened&&!panel.hidden},blocked:()=>false,decorateBlock:(x,z,r=.2)=>farmDecorBlock(store.list(),x,z,r),dispose(){closed=true;toggle.remove();panel.remove();style.remove();farmRoot.removeFromParent();marker.geometry.dispose();marker.material.dispose();soilGeometry.dispose();soilMaterial.dispose()}};
}
