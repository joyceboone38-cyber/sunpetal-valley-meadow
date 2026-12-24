import {ING,RECIPES,RECIPE_BY_ID,GROUPS,isGroup,groupMembers} from '../reef-cook-data.js';
import {COOKOUTS,standFor} from './biome-cookout-data.mjs';
import {readTravelState,saveTravelState} from './world-travel.mjs?v=roaming-kesi-1';
import {CATALOG} from './town-shop-catalog.mjs';

export const COMMERCE_KEY='sunpetal-plaza-commerce-preview-v1';
const soldDishes=new Set(Object.values(CATALOG).flat().filter(item=>item.type==='dishes').map(item=>item.id));
const count=(obj,id)=>Number.isSafeInteger(obj?.[id])&&obj[id]>0?obj[id]:0;
export function readCookingInventory(storage=globalThis.localStorage,read=readTravelState){
 let commerce;
 try{commerce=JSON.parse(storage?.getItem(COMMERCE_KEY)??'null')}catch{}
 if(!commerce||commerce.version!==1)commerce={version:1,shells:500,larder:{},dishes:{},seeds:{},stash:{},owned:{outfits:['plaza_joy_hibiscus']},kesiPurchases:{}};
 return {commerce,bag:{...read().bag}};
}
export function planRecipe(recipe,inventory){
 const bag={...inventory.bag},larder={...inventory.commerce.larder},requirements=[];
 // Exact requirements first; never consume an ingredient required explicitly through a flexible slot.
 const needs=Object.entries(recipe.needs).sort(([a],[b])=>Number(isGroup(a))-Number(isGroup(b)));
 for(const [id,needed] of needs){
  const members=isGroup(id)?groupMembers(id).map(x=>x.id):[id];
  const available=members.reduce((n,k)=>n+count(bag,k)+count(larder,k),0);
  let remaining=needed;
  for(const k of members)for(const store of [bag,larder]){
   const n=Math.min(remaining,count(store,k));if(!n)continue;
   remaining-=n;store[k]-=n;if(!store[k])delete store[k];
  }
  requirements.push({id,needed,available,missing:remaining,label:GROUPS[id]?.label??ING[id]?.name??id});
 }
 return {ok:requirements.every(r=>!r.missing),requirements,bag,larder};
}
// Read again immediately at completion; a cancelled/failed cooking timer consumes nothing.
export function completeRecipe(recipeId,{storage=globalThis.localStorage,read=readTravelState,save=saveTravelState}={}){
 const recipe=RECIPE_BY_ID[recipeId];if(!recipe)return {ok:false,reason:'Unknown recipe'};
 const inventory=readCookingInventory(storage,read),plan=planRecipe(recipe,inventory);
 if(!plan.ok)return {ok:false,reason:'You no longer have all the ingredients.'};
 const commerce={...inventory.commerce,larder:plan.larder,dishes:{...inventory.commerce.dishes}};
 const inDishes=soldDishes.has(recipeId),output=inDishes?commerce.dishes:plan.bag,key=inDishes?recipeId+':1':recipeId;
 if(count(output,key)>=9999)return {ok:false,reason:'There is no room in your bag for another serving.'};
 output[key]=count(output,key)+1;
 let old;
 try{
  old=storage.getItem(COMMERCE_KEY);
  storage.setItem(COMMERCE_KEY,JSON.stringify(commerce));
  save({bag:plan.bag});
  const saved=read().bag;
  if(Object.keys({...saved,...plan.bag}).some(k=>count(saved,k)!==count(plan.bag,k)))throw Error('Could not save');
 }catch{
  try {if(old==null)storage.removeItem(COMMERCE_KEY);else storage.setItem(COMMERCE_KEY,old);save({bag:inventory.bag})}catch{}
  return {ok:false,reason:'Could not save your ingredients. Nothing was cooked.'};
 }
 return {ok:true,recipe,bag:plan.bag,commerce};
}
export const regionalCookingStations=ids=>COOKOUTS.filter(c=>ids?.includes(c.id)).map(c=>({...standFor({...c,x:c.local[0],z:c.local[1]}),id:c.id,label:c.label,source:c,space:'outdoor'}));
// Optional existing GLB clips. The scene loader can supply gltf.animations without loading the model twice.
export function stationAnimation(T,object,clips,station){
 if(!T||!object||!clips?.length||!station?.source)return null;
 const s=station.source,mixer=new T.AnimationMixer(object),action=name=>{const clip=clips.find(c=>c.name===name);return clip?mixer.clipAction(clip):null};
 const burner=action(s.burnerClip),hearth=action(s.hearthClip),oven=action(s.ovenClip);
 const flame=object.getObjectByName(s.burner),embers=object.getObjectByName(s.hearth);
 if(flame)flame.visible=false;if(embers)embers.visible=false;
 return {start(method){if(method==='oven'&&oven){oven.setLoop(T.LoopOnce,1);oven.clampWhenFinished=true;oven.reset().play()}else if(method!=='board'){if(flame)flame.visible=true;burner?.reset().play()}if(embers){embers.visible=true;hearth?.reset().play()}},stop(){mixer.stopAllAction();if(flame)flame.visible=false;if(embers)embers.visible=false},update(dt){mixer.update(dt)}};
}
export function mountCooking({stage,region,position,isWalking,canInteract=()=>true,space=()=> 'outdoor',stations=[],onBagChanged,onCooking}){
 const doc=stage.ownerDocument??document,win=doc.defaultView??window;
 const link=doc.createElement('link');link.rel='stylesheet';link.href='./cooking-gameplay.css?v=gameplay-2';doc.head.append(link);
 const button=doc.createElement('button');button.className='cooking-near';button.textContent='Cook';button.hidden=true;stage.append(button);
 const modal=doc.createElement('div');modal.className='cooking-modal';modal.hidden=true;
 modal.innerHTML='<section class="cooking-card" role="dialog" aria-modal="true" aria-label="Cookbook"><header><div><small>Sunpetal Kitchen</small><h2>Cookbook</h2></div><button class="cooking-close" aria-label="Close cookbook">Close</button></header><p class="cooking-message" role="status" aria-live="polite">Choose a recipe.</p><label class="cooking-ready"><input type="checkbox"> Only recipes I can make</label><div class="cooking-list"></div><div class="cooking-progress" hidden><progress max="1" value="0"></progress><button class="cooking-cancel">Cancel cooking</button></div></section>';
 stage.append(modal);
 const find=s=>modal.querySelector(s),list=find('.cooking-list'),message=find('.cooking-message'),ready=find('input'),progress=find('.cooking-progress');
 let station=null,job=null,buttonStation=null,previousFocus=null;
 const eligible=()=>{const p=position();if(!p||!isWalking()||!canInteract()||doc.body.dataset.hudMenu==='true'||doc.body.dataset.hudMap==='true')return null;return stations.filter(s=>s.enabled!==false&&(!s.space||s.space===space())&&Math.abs((p.y??s.y??0)-(s.y??0))<1.15&&Math.hypot(p.x-s.x,p.z-s.z)<1.60).sort((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z))[0]??null;};
 function line(tag,value,cls){const e=doc.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e}
 function render(){
  if(job)return;list.replaceChildren();
  const inventory=readCookingInventory();
  let shown=0;
  for(const recipe of RECIPES){
   const plan=planRecipe(recipe,inventory);if(ready.checked&&!plan.ok)continue;shown++;
   const row=line('article','','cooking-recipe');row.append(line('h3',recipe.icon+' '+recipe.name),line('p',recipe.desc),line('p',plan.requirements.map(r=>r.label+' '+Math.min(r.available,r.needed)+'/'+r.needed).join(' · '),'cooking-requirements'));
   const cook=line('button',plan.ok?'Cook · '+recipe.secs+' sec':'Missing ingredients');cook.disabled=!plan.ok;cook.onclick=()=>start(recipe);row.append(cook);list.append(row);
  }
  if(!shown)list.append(line('p','Collect ingredients or visit the village shops to unlock more recipes.'));
 }
 function open(){station=eligible();if(!station)return false;previousFocus=doc.activeElement;modal.hidden=false;button.hidden=true;doc.body.dataset.cookingOpen='true';find('h2').textContent=station.label+' cookbook';message.textContent='Use ingredients from your satchel and pantry.';render();find('.cooking-close').focus();return true;}
 function stop(){if(!job)return;station?.animation?.stop();onCooking?.(false,job.recipe,station);job=null;progress.hidden=true;ready.disabled=false;list.hidden=false;}
 function close(){stop();modal.hidden=true;station=null;doc.body.dataset.cookingOpen='false';previousFocus?.focus?.();}
 function start(recipe){if(job||eligible()?.id!==station?.id)return;if(!planRecipe(recipe,readCookingInventory()).ok){message.textContent='You are missing ingredients.';render();return;}job={recipe,elapsed:0};list.hidden=true;progress.hidden=false;ready.disabled=true;find('progress').value=0;message.textContent='Preparing '+recipe.name+'…';station.animation?.start(recipe.method);onCooking?.(true,recipe,station);}
 button.onclick=open;find('.cooking-close').onclick=close;find('.cooking-cancel').onclick=()=>{stop();message.textContent='Cooking cancelled. Your ingredients are safe.';render()};ready.onchange=render;
 modal.onclick=e=>{if(e.target===modal)close()};
 const key=e=>{if(e.key==='Escape'&&!modal.hidden){e.preventDefault();close()}};win.addEventListener('keydown',key);
 function update(dt=0){
  for(const s of stations)s.animation?.update(Math.max(0,dt));
  const near=eligible();if(!modal.hidden&&(!near||near.id!==station?.id)){close();}
  if(modal.hidden){button.hidden=!near;if(near&&buttonStation!==near){buttonStation=near;button.textContent='Cook at '+near.label}return;}
  if(job){job.elapsed+=Math.max(0,Math.min(dt,.25));find('progress').value=Math.min(1,job.elapsed/job.recipe.secs);if(job.elapsed>=job.recipe.secs){
    const recipe=job.recipe;stop();const result=completeRecipe(recipe.id);if(result.ok){onBagChanged?.(result.bag);win.dispatchEvent(new win.CustomEvent('sunpetal-economy-changed',{detail:{bag:result.bag}}));doc.dispatchEvent(new win.CustomEvent('sunpetal-gameplay',{detail:{action:'cook',item:recipe.id,count:1,region}}));message.textContent='Ready! '+recipe.name+' added to your bag.';}else message.textContent=result.reason;render();
  }}
 }
 return {update,open,close,get visible(){return !modal.hidden},registerStation(s){const old=stations.findIndex(a=>a.id===s.id);if(old<0)stations.push(s);else Object.assign(stations[old],s)},dispose(){close();button.remove();modal.remove();link.remove();win.removeEventListener('keydown',key)}};
}
