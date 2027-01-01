// Runtime interaction adapter; the village keeps its one scene and actor.
import {HomeInteractions,createHomeFoodInventory} from './blueprints/home-interactions.mjs?v=tuck-walk-1';
import {HomeFridge} from './blueprints/home-fridge.mjs?v=bed-motion-2';
import {HomeKitchen,HOME_KITCHEN_RECIPES} from './blueprints/home-kitchen.mjs?v=kitchen-1';
import {prepareBedClips} from './blueprints/bed-motion.mjs?v=tuck-walk-1';
import {mountCooking} from './cooking-gameplay.mjs?v=life-1';
import {mountKitchenSession} from './kitchen-session.mjs?v=kitchen-1';
import {RECIPE_BY_ID} from '../reef-cook-data.js';
import {readTravelState,saveTravelState} from './world-travel.mjs?v=friendship-wings-1';

import {prepareSeamlessRuntime,distanceToHome,insideHomeFootprint,homeStep} from './seamless-home-runtime.mjs?v=tuck-walk-1';
export {advanceWorldActor} from './seamless-home-runtime.mjs?v=tuck-walk-1';
const storageSpace=(h,level)=>'home:'+h.lot.player+':'+h.q.id+':'+level;
export function mountSeamlessHomes({T,root,scene,loader,catalog,homes,stage,actor,getAvatar,ground,ordinaryWalk,otherWalk,enabled=()=>true,notify=()=>{},redraw=()=>{},stopMotion=()=>{},playPose=()=>{},stopPose=()=>{},onInside=()=>{},onEdit=()=>{},storage=globalThis.localStorage,prepare=prepareSeamlessRuntime}){
 const selected=homes.filter(h=>h.blueprint);let current=null,pending=null,disposed=false,suspended=false,errorHome=null,lastWarm=0,inside=null,level=0,sig='',lastActions=0,inter=null,fridge=null,homeKitchen=null,kitchen=null,cooking=null,kitchenStations=[],kitchenKey='',cookingActive=false,lastExterior=actor.position.clone();
 const panel=document.createElement('div');panel.className='seamless-home-actions';panel.hidden=true;
 panel.style.cssText='position:absolute;z-index:10;left:50%;transform:translateX(-50%);bottom:calc(max(15px,env(safe-area-inset-bottom)) + 72px);max-width:calc(100% - 25px);width:max-content;padding:7px;background:#fff8e9ec;border:1px solid #cdbb8b;border-radius:15px;box-shadow:0 4px 12px #263e2d55;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;pointer-events:auto';
 const css=document.createElement('style');css.textContent='.seamless-home-actions[hidden]{display:none!important}.seamless-home-actions button{min-height:44px;padding:8px 12px;border-radius:12px;border:1px solid #cdbb8b;background:#fff8ed;color:#355747;font:700 13px system-ui;touch-action:manipulation}.seamless-home-actions button:first-child{background:#527c5b;color:#fff}';document.head.append(css);stage.append(panel);
 let warmFood=null;
 const getLevel=()=>level;
 const isLocked=()=>!!(inter?.locked||cooking?.visible||kitchen?.visible||kitchen?.working);
 const insideAt=p=>current&&insideHomeFootprint(current.h,p.x,p.z)&&current.meshSupport(p.x,p.z,p.y,.08,.15)!==null;
 function updateInside(force=false){
  if(!force&&inside&&isLocked())return;
  const next=insideAt(actor.position)?current.h:null;
  let f=0;if(current)f=current.runtime.elevations().reduce((k,y,i)=>actor.position.y>=y-.09?i:k,0);
  if(force||next!==inside||f!==level){inside=next;level=f;current?.runtime.setView({roof:!inside,cutaway:!!inside,level:inside?level:null});onInside(inside,level);redraw()}
  if(!inside&&actor.position.y<ground(actor.position.x,actor.position.z)+.41&&ordinaryWalk(actor.position.x,actor.position.z))lastExterior.copy(actor.position);
 }
 function releaseInteraction(){kitchen?.dispose();homeKitchen?.dispose();cooking?.dispose();fridge?.dispose();inter?.dispose();kitchen=homeKitchen=cooking=fridge=inter=null;warmFood=null;kitchenStations=[];kitchenKey='';cookingActive=false;sig='';panel.hidden=true}
 function releaseHome(){releaseInteraction();if(current){current.h.node.visible=true;current.dispose();current=null;}inside=null;level=0;onInside(null,0);redraw()}
 function kitchenPath(s){const p=actor.position,d=Math.hypot(s.x-p.x,s.z-p.z);if(d>1.6||Math.abs(s.y-p.y)>.3||s.space!==String(level))return false;let y=p.y;for(let i=1,n=Math.max(1,Math.ceil(d/.08));i<=n;i++){const x=T.MathUtils.lerp(p.x,s.x,i/n),z=T.MathUtils.lerp(p.z,s.z,i/n),f=current.runtime.walkStep(x,z,y);if(f===null||Math.abs(f-y)>.18)return false;y=f}return true}
 function updateKitchenStations(force=false){const p=actor.position,k=[p.x.toFixed(1),p.y.toFixed(1),p.z.toFixed(1),level].join(',')+'|'+[...current.doors.doors.values()].map(d=>Math.round(d.fraction*8)).join(',');if(!force&&k===kitchenKey)return;kitchenKey=k;for(const s of kitchenStations)s.enabled=kitchenPath(s)}
 function launchInteractions(){
  if(!current||cooking||!getAvatar())return;
  // Warm the expensive stages over successive frames before we reach the door.
  // Partial readiness is supported by the optional interaction references.
  const avatar=getAvatar(),runtime=current.runtime;
  if(!avatar.__seamlessBedPrepared){prepareBedClips(T,avatar);avatar.__seamlessBedPrepared=true;return;}
  if(!inter){const food=warmFood=createHomeFoodInventory({read:readTravelState,save:saveTravelState,recipeById:RECIPE_BY_ID,storage});
   inter=new HomeInteractions({T,runtime,actor,avatar,scene,notify,food,storage});return;}
  if(!fridge){fridge=new HomeFridge({T,runtime,actor,scene,notify,food:warmFood,storage});return;}
  if(!homeKitchen){kitchenStations=inter.cookingStations?.()??[];updateKitchenStations(true);
   homeKitchen=new HomeKitchen({T,runtime,actor,avatar,scene,furnishings:inter,fridges:fridge,doors:current.doors,legacyStations:kitchenStations,notify});return;}
  kitchen=mountKitchenSession({stage,mode:'home',region:'village',recipes:HOME_KITCHEN_RECIPES,stations:()=>homeKitchen?.stations()??[],position:()=>actor.position,space:()=>String(level),isWalking:()=>enabled()&&!!current&&!!inside,canInteract:()=>!inter?.locked&&!cooking?.visible,canStart:()=>!inter?.locked&&!cooking?.visible&&!cookingActive,onAction:(active,step,station,recipe)=>{if(!homeKitchen)return;if(active){if(!homeKitchen.moveTo(station))throw Error('Kitchen approach became blocked');stopMotion();playPose(step.kind==='pantry'?['Collect_Object','Cooking','Idle']:['Cooking','Collect_Object','Idle']);homeKitchen.action(true,step,station,recipe)}else{homeKitchen.action(false,step,station,recipe);stopPose()}},onFinish:r=>{inter.preferredMeal=r.id;notify(r.name+' is in your bag. Walk to a table to place it.')}});
  cooking=mountCooking({stage,browseEvents:false,region:'village',position:()=>actor.position,isWalking:()=>enabled()&&!!inside,canInteract:()=>!inter?.locked&&!kitchen?.visible&&!kitchen?.active,space:()=>String(level),stations:kitchenStations,onPilot:recipe=>{if(kitchen?.open(recipe.id))return;const near=homeKitchen?.stations().filter(s=>s.kind==='stove'&&s.reachable?.()).sort((a,b)=>Math.hypot(actor.position.x-a.x,actor.position.z-a.z)-Math.hypot(actor.position.x-b.x,actor.position.z-b.z))[0];if(near&&homeKitchen.moveTo(near)&&kitchen?.open(recipe.id))return;notify('Walk closer to a kitchen station, then tap Cook a meal.');},onCooking:(active,recipe,station)=>{cookingActive=active;if(active){stopMotion();if(station&&kitchenPath(station))actor.position.set(station.x,station.y,station.z);if(Number.isFinite(station?.heading))actor.rotation.y=station.heading;playPose(['Cooking','Idle'])}else stopPose()}});
 }
 async function prepareFor(h){
  if(disposed||suspended||!h)return false;
  if(current?.h===h)return true;
  if(pending?.h===h)return pending.promise;
  if(pending)return false;
  if(current&&inside)return false;
  if(current)releaseHome();
  errorHome=null;const job={h,promise:null};pending=job;
  job.promise=(async()=>{try{
    const state=await prepare({T,root,loader,catalog,h,storage,ground,allowGround:(x,z)=>ordinaryWalk(x,z)});
    if(disposed||suspended||distanceToHome(h,actor.position)>32){state.dispose();return false}
    current=state;h.node.visible=false;state.runtime.group.visible=true;updateInside(true);redraw();return true;
   }catch(e){errorHome=h;console.warn('Home could not be prepared; exterior kept',e);return false}finally{if(pending===job)pending=null}})();
  return job.promise;
 }
 function warm(now){if(now-lastWarm<400||disposed||suspended||pending||inside||isLocked())return;lastWarm=now;const p=actor.position,near=selected.map(h=>({h,d:distanceToHome(h,p)})).sort((a,b)=>a.d-b.d)[0];if(!near)return;
  if(current&&distanceToHome(current.h,p)>28){releaseHome()}
  if(near.d<=25&&current?.h!==near.h&&near.h!==errorHome&&(!current||distanceToHome(current.h,p)>near.d+5))void prepareFor(near.h);
  if(errorHome&&distanceToHome(errorHome,p)>30)errorHome=null;
 }
 function actions(){if(!current||!enabled()||cooking?.visible||kitchen?.visible||kitchen?.working)return [];
  if(inter?.locked){const phase=inter.active?.transition;if(phase==='entering'||phase==='exiting')return [{id:'leave',kind:'leave',label:phase==='entering'?'Getting into bed…':'Getting out of bed…',distance:0}];return [...(inter.seatedMeals?.()??[]),{id:'leave',kind:'leave',label:inter.active?.kind==='bed'?'Get up':'Stand up / stop',distance:0}]}
  const ds=current.doors.nearbyAll(actor.position).map(d=>({...d,kind:'door',label:(d.open?'Close':'Open')+' · '+d.label}));
  if(kitchen?.active)return ds;
  const list=[...ds,...(inter?.nearby()??[]).map(a=>({...a,kind:'furniture'})),...(fridge?.nearby()??[]).map(a=>({...a,kind:'fridge',rootId:a.id.split(':').slice(2).join(':')}))].sort((a,b)=>(a.distance??0)-(b.distance??0));
  if(inside&&inside.lot.player===(readTravelState().player==='taylor'?'tay':'joy'))list.push({id:'edit-home',kind:'edit',label:'Edit interior',distance:99});return list
 }
 function act(a=actions()[0]){if(!a||!current||!enabled()||cooking?.visible||kitchen?.visible||kitchen?.working||kitchen?.active&&a.kind!=='door')return false;stopMotion();
  if(a.kind==='door'){const result=current.doors.toggle(a.id,actor.position);if(result?.message)notify(result.message)}
  else if(a.kind==='edit'){if(inside&&inside.lot.player===(readTravelState().player==='taylor'?'tay':'joy'))onEdit(inside);return true;}
  else if(a.kind==='leave')inter?.leave();
  else if(a.kind==='fridge')fridge?.activate(a.id);
  else inter?.activate(a.id);
  renderActions(true);redraw();return true;
 }
 function renderActions(force=false){const list=actions(),s=JSON.stringify(list.map(a=>[a.id,a.kind,a.label]));if(!force&&s===sig&&panel.hidden===!list.length)return;sig=s;panel.replaceChildren();panel.hidden=!list.length;for(const a of list){const b=document.createElement('button');b.type='button';b.textContent=a.label;b.onclick=()=>act(a);panel.append(b)}}
 function update(now,dt){if(disposed||suspended)return;warm(now);if(!current){panel.hidden=true;return}
  current.doors.tick(dt,actor.position);updateInside();
  const near=distanceToHome(current.h,actor.position)<=8;
  if(near&&enabled()&&!cooking)launchInteractions();
  if(inter){inter.tick(dt);fridge?.tick(dt);updateKitchenStations();kitchen?.update(dt);homeKitchen?.update(dt,!!kitchen?.active);cooking?.update(dt)}
  if(now-lastActions>150){lastActions=now;renderActions()}
 }
 function requestEntry(h){if(!h?.blueprint)return false;
  if(current?.h===h){const d=current.doors.nearby(actor.position);if(d&&!d.open)act({id:d.id,kind:'door'});else notify('Walk through the doorway to enter your home.')}
  else{notify('Your home is preparing nearby. Stay on the path.');void prepareFor(h).then(ok=>{if(ok)notify('Home is ready. Walk up to the door.');else notify('Home could not prepare yet. Try again near the doorway.')})}
  return true;
 }
 function tap(raycaster){const uid=current?.runtime.pick(raycaster);if(!uid)return false;const a=actions().find(a=>a.id===uid||a.rootId===uid);return a?act(a):false}
 function suspend(on){if(on===suspended)return;suspended=!!on;if(on){if(!inside&&!isLocked())releaseHome();panel.hidden=true}else{lastWarm=0}}
 function step(x,z,y){return homeStep(suspended?null:current,x,z,y,{ordinaryWalk,otherWalk,ground})}
 async function restorePosition(q){const h=selected.find(v=>insideHomeFootprint(v,q.x,q.z)||distanceToHome(v,q)<=.6);if(!h)return false;const prior=actor.position.clone();actor.position.set(q.x,Number.isFinite(q.y)?q.y:ground(q.x,q.z),q.z);const ok=await prepareFor(h);if(ok){const f=current.runtime.walkStep(q.x,q.z,actor.position.y);if(f!==null){actor.position.y=f;updateInside(true);return true}}actor.position.copy(prior);updateInside(true);return false}
 return {update,step,requestEntry,prepareFor,tap,suspend,restorePosition,actNearest:()=>{const a=actions().find(a=>a.kind!=='edit');return a?act(a):false},reconcile:()=>updateInside(),get inside(){return inside},get level(){return level},get current(){return current},get preparing(){return pending?.h??null},get locked(){return isLocked()},get active(){return !!current},get hasActions(){return !panel.hidden},get safePosition(){return isLocked()?(inter?.active?.returnPos??actor.position):actor.position},get coopSpace(){return inside?storageSpace(inside,level):'outdoor'},get pose(){if(inter?.active?.kind==='seat'||inter?.active?.kind==='toilet')return getAvatar()?.outfitSit==='dress'?'Sit_Cross_Legged':'Chair_Sit_Idle_F';return cookingActive||kitchen?.working?'Cooking':null},get speed(){if(!current)return 3.2;const d=distanceToHome(current.h,actor.position),k=Math.max(0,Math.min(1,(d-1.2)/2));return 1.65+(3.2-1.65)*k*k*(3-2*k)},dispose(){disposed=true;releaseHome();panel.remove();css.remove()}};
}
