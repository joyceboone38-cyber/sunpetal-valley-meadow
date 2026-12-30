import {installStorybookTheme,storyArt,ingredientArt} from './storybook-ui.mjs?v=storybook-1';
import {ING,RECIPES,RECIPE_BY_ID,GROUPS,isGroup,groupMembers,CATEGORIES} from '../reef-cook-data.js';
import {COOKOUTS,standFor} from './biome-cookout-data.mjs';
import {readTravelState,saveTravelState} from './world-travel.mjs?v=friendship-wings-1';
import {CATALOG} from './town-shop-catalog.mjs';

export const COMMERCE_KEY='sunpetal-plaza-commerce-preview-v1';
// Recipe mastery is independent of the original overall adventure or cooking levels.
export const RECIPE_MASTERY_KEY='sunpetal-connected-recipe-mastery-v1';
export const RECIPE_XP_PER_COOK=10;
export const RECIPE_STAR_THRESHOLDS=Object.freeze([10,30,70,120]);
const MAX_RECIPE_XP=RECIPE_STAR_THRESHOLDS.at(-1);
const profileId=id=>id==='taylor'?'taylor':'joy';
const cleanXP=x=>Number.isSafeInteger(x)&&x>=0?Math.min(MAX_RECIPE_XP,x):0;
const validObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
export function recipeMastery(xp=0){
 xp=cleanXP(xp);
 const stars=RECIPE_STAR_THRESHOLDS.filter(t=>xp>=t).length;
 const mastered=stars===RECIPE_STAR_THRESHOLDS.length;
 const nextXP=mastered?MAX_RECIPE_XP:RECIPE_STAR_THRESHOLDS[stars];
 const lowerXP=stars?RECIPE_STAR_THRESHOLDS[stars-1]:0;
 return {xp,stars,mastered,nextXP,remainingXP:mastered?0:nextXP-xp,progress:mastered?1:(xp-lowerXP)/(nextXP-lowerXP)};
}
function parseMastery(raw){
 let v;try{v=JSON.parse(raw??'null')}catch{}
 const state={version:1,profiles:{joy:{},taylor:{}}};
 if(v?.version!==1||!validObject(v.profiles))return state;
 for(const who of ['joy','taylor']){
  const records=v.profiles[who];if(!validObject(records))continue;
  for(const [id,xp] of Object.entries(records)){
   if(Object.hasOwn(RECIPE_BY_ID,id)&&cleanXP(xp)>0)state.profiles[who][id]=cleanXP(xp);
  }
 }
 return state;
}
export function readRecipeMastery(who=readTravelState().player,storage=globalThis.localStorage){
 let raw;try{raw=storage?.getItem(RECIPE_MASTERY_KEY)}catch{}
 return parseMastery(raw).profiles[profileId(who)];
}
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
export function completeRecipe(recipeId,{storage=globalThis.localStorage,read=readTravelState,save=saveTravelState,profile=null}={}){
 const recipe=Object.hasOwn(RECIPE_BY_ID,recipeId)?RECIPE_BY_ID[recipeId]:null;if(!recipe)return {ok:false,reason:'Unknown recipe'};
 const who=profileId(read().player);
 if(profile!==null&&profileId(profile)!==who)return {ok:false,reason:'The active player changed. Your ingredients are safe.'};
 const inventory=readCookingInventory(storage,read),plan=planRecipe(recipe,inventory);
 if(!plan.ok)return {ok:false,reason:'You no longer have all the ingredients.'};
 const commerce={...inventory.commerce,larder:plan.larder,dishes:{...inventory.commerce.dishes}};
 const inDishes=soldDishes.has(recipeId),output=inDishes?commerce.dishes:plan.bag,key=inDishes?recipeId+':1':recipeId;
 if(count(output,key)>=9999)return {ok:false,reason:'There is no room in your bag for another serving.'};
 output[key]=count(output,key)+1;
 let oldCommerce,oldMastery,changed=false,mastery;
 try{
  oldCommerce=storage.getItem(COMMERCE_KEY);
  oldMastery=storage.getItem(RECIPE_MASTERY_KEY);
  const state=parseMastery(oldMastery),records=state.profiles[who],before=recipeMastery(records[recipeId]);
  const after=recipeMastery(Math.min(MAX_RECIPE_XP,before.xp+RECIPE_XP_PER_COOK));
  records[recipeId]=after.xp;
  mastery={...after,gainedXP:after.xp-before.xp,previousStars:before.stars,starUp:after.stars>before.stars};
  // Save the meal and recipe mastery as a single reversible operation.
  // Never count stock purchased or dishes already in the pantry as recipes cooked.
  changed=true;
  storage.setItem(COMMERCE_KEY,JSON.stringify(commerce));
  save({bag:plan.bag});
  const saved=read().bag;
  if(Object.keys({...saved,...plan.bag}).some(k=>count(saved,k)!==count(plan.bag,k)))throw Error('Could not save');
  if(mastery.gainedXP>0){
   storage.setItem(RECIPE_MASTERY_KEY,JSON.stringify(state));
   if(readRecipeMastery(who,storage)[recipeId]!==after.xp)throw Error('Could not save recipe mastery');
  }
 }catch{
  if(changed){
   // Roll back each independent store even if another rollback operation fails.
   try{if(oldCommerce==null)storage.removeItem(COMMERCE_KEY);else storage.setItem(COMMERCE_KEY,oldCommerce)}catch{}
   try{if(oldMastery==null)storage.removeItem(RECIPE_MASTERY_KEY);else storage.setItem(RECIPE_MASTERY_KEY,oldMastery)}catch{}
   try{save({bag:inventory.bag})}catch{}
  }
  return {ok:false,reason:'Could not save your meal and recipe progress. Nothing was cooked.'};
 }
 return {ok:true,recipe,bag:plan.bag,commerce,mastery};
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
export function mountCooking({stage,region,position,isWalking,canInteract=()=>true,space=()=> 'outdoor',stations=[],onBagChanged,onCooking,onPilot,browseEvents=true}){
 const doc=stage.ownerDocument??document,win=doc.defaultView??window;installStorybookTheme(doc);
 const link=doc.createElement('link');link.rel='stylesheet';link.href='./cooking-gameplay.css?v=friendship-wings-1';doc.head.append(link);
 const button=doc.createElement('button');button.className='cooking-near';button.textContent='Cook';button.hidden=true;stage.append(button);
 const modal=doc.createElement('div');modal.className='cooking-modal';modal.hidden=true;
 modal.innerHTML='<section class="cooking-card" role="dialog" aria-modal="true" aria-label="Cookbook"><header><div><small>From Sunpetal’s kitchen</small><h2>The Cottage Cookbook</h2></div><button class="cooking-close" aria-label="Close cookbook">Close</button></header><p class="cooking-message" role="status" aria-live="polite">Choose a recipe.</p><label class="cooking-ready"><input type="checkbox"> Only recipes I can make</label><div class="storybook-cook-tabs" aria-label="Recipe categories"></div><p class="cooking-mastery-intro">Practice each recipe to earn up to four stars.</p><div class="cooking-list"></div><div class="cooking-progress" hidden><progress max="1" value="0"></progress><button class="cooking-cancel">Cancel cooking</button></div></section>';
 stage.append(modal);
 const find=s=>modal.querySelector(s),list=find('.cooking-list'),message=find('.cooking-message'),ready=find('input'),progress=find('.cooking-progress');
 let station=null,job=null,buttonStation=null,previousFocus=null,browse=false,category='All recipes';
 const tabs=find('.storybook-cook-tabs'); for(const cat of ['All recipes',...CATEGORIES]){const tab=doc.createElement('button');tab.type='button';tab.textContent=cat;tab.setAttribute('aria-pressed',String(cat===category));tab.onclick=()=>{if(job)return;category=cat;for(const b of tabs.children)b.setAttribute('aria-pressed',String(b===tab));render()};tabs.append(tab)}
 const eligible=()=>{const p=position();if(!p||!isWalking()||!canInteract()||doc.body.dataset.hudMenu==='true'||doc.body.dataset.hudMap==='true')return null;return stations.filter(s=>s.enabled!==false&&(!s.space||s.space===space())&&Math.abs((p.y??s.y??0)-(s.y??0))<1.15&&Math.hypot(p.x-s.x,p.z-s.z)<1.60).sort((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(p.x-b.x,p.z-b.z))[0]??null;};
 function line(tag,value,cls){const e=doc.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e}
 function render(){
  if(job)return;list.replaceChildren();
  const inventory=readCookingInventory(),mastery=readRecipeMastery();
  let shown=0;
  for(const recipe of RECIPES){
   const plan=planRecipe(recipe,inventory);if(category!=='All recipes'&&recipe.cat!==category)continue;if(ready.checked&&!plan.ok)continue;shown++;
   const row=line('article','','cooking-recipe');row.dataset.recipeId=recipe.id;
   const m=recipeMastery(mastery[recipe.id]),rating=line('div','','cooking-mastery');
   const stars=line('span','★'.repeat(m.stars)+'☆'.repeat(4-m.stars),'cooking-stars');
   stars.setAttribute('role','img');stars.setAttribute('aria-label',m.stars+' of 4 recipe stars');
   const text=line('span',m.mastered?'Mastered · '+m.xp+' XP':m.xp+' XP · '+m.remainingXP+' to next','cooking-mastery-caption');
   const meter=line('div','','cooking-mastery-meter');meter.setAttribute('role','progressbar');
   meter.setAttribute('aria-label',recipe.name+' recipe mastery');
   meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax','100');meter.setAttribute('aria-valuenow',String(Math.round(m.progress*100)));
   meter.setAttribute('aria-valuetext',m.mastered?'Mastered, four stars':m.remainingXP+' XP to the next star');
   const fill=line('span','','cooking-mastery-fill');fill.style.width=(m.progress*100)+'%';meter.append(fill);rating.append(stars,text,meter);
   const art=storyArt(doc,'dish-'+recipe.id,'storybook-dish-art');art.dataset.recipe=recipe.id;row.append(art,line('small',recipe.cat+' · '+recipe.secs+' sec','storybook-dish-category'),line('h3',recipe.name),rating,line('p',recipe.desc));
   const ingredients=line('div','','cooking-requirements');for(const r of plan.requirements){const part=line('span','','storybook-ingredient');part.dataset.missing=String(!!r.missing);part.append(storyArt(doc,'item-'+ingredientArt(r.id)),line('span',r.label),line('strong',Math.min(r.available,r.needed)+'/'+r.needed));ingredients.append(part)}row.append(ingredients);
   const pilot=onPilot&&['tomatoSoup','berryPancakes','coralTart'].includes(recipe.id);const cook=line('button',!plan.ok?'Missing ingredients':browse?'Visit a cooking station':pilot?'Cook at kitchen stations':'Cook · '+recipe.secs+' sec');cook.disabled=!plan.ok||browse;cook.onclick=()=>start(recipe);row.append(cook);list.append(row);
  }
  if(!shown)list.append(line('p','Collect ingredients or visit the village shops to unlock more recipes.'));
 }
 function open(){browse=false;station=eligible();if(!station)return false;previousFocus=doc.activeElement;modal.hidden=false;button.hidden=true;doc.body.dataset.cookingOpen='true';find('h2').textContent='The Cottage Cookbook';message.textContent='Use ingredients from your satchel and pantry.';render();find('.cooking-close').focus();return true;}
 function openBrowse(){if(!modal.hidden)return;browse=true;station=null;previousFocus=doc.activeElement;modal.hidden=false;button.hidden=true;doc.body.dataset.cookingOpen='true';find('h2').textContent='The Cottage Cookbook';message.textContent='Browse your recipes anywhere. Visit a cooking station to prepare them.';render();find('.cooking-close').focus()}
 if(browseEvents)doc.addEventListener('sunpetal-cookbook-browse',openBrowse);
 function stop(){if(!job)return;station?.animation?.stop();onCooking?.(false,job.recipe,station);job=null;progress.hidden=true;ready.disabled=false;list.hidden=false;}
 function close(){const wasOpen=!modal.hidden;stop();modal.hidden=true;station=null;browse=false;if(wasOpen){doc.body.dataset.cookingOpen='false';previousFocus?.focus?.();}}
 function start(recipe){if(browse||job||eligible()?.id!==station?.id)return;if(!planRecipe(recipe,readCookingInventory()).ok){message.textContent='You are missing ingredients.';render();return;}if(onPilot&&['tomatoSoup','berryPancakes','coralTart'].includes(recipe.id)){close();onPilot(recipe);return;}job={recipe,elapsed:0,profile:profileId(readTravelState().player)};list.hidden=true;progress.hidden=false;ready.disabled=true;find('progress').value=0;message.textContent='Preparing '+recipe.name+'…';station.animation?.start(recipe.method);onCooking?.(true,recipe,station);}
 button.onclick=open;find('.cooking-close').onclick=close;find('.cooking-cancel').onclick=()=>{stop();message.textContent='Cooking cancelled. Your ingredients are safe.';render()};ready.onchange=render;
 modal.onclick=e=>{if(e.target===modal)close()};
 const key=e=>{if(e.key==='Escape'&&!modal.hidden){e.preventDefault();close()}};win.addEventListener('keydown',key);
 function update(dt=0){
  for(const s of stations)s.animation?.update(Math.max(0,dt));
  const near=eligible();if(!modal.hidden&&!browse&&(!near||near.id!==station?.id)){close();}
  if(modal.hidden){button.hidden=!near;if(near&&buttonStation!==near){buttonStation=near;button.textContent='Cook at '+near.label}return;}
  if(job){job.elapsed+=Math.max(0,Math.min(dt,.25));find('progress').value=Math.min(1,job.elapsed/job.recipe.secs);if(job.elapsed>=job.recipe.secs){
    const {recipe,profile}=job;stop();const result=completeRecipe(recipe.id,{profile});if(result.ok){try{onBagChanged?.(result.bag)}catch(e){console.warn('Cooking bag refresh unavailable',e)}win.dispatchEvent(new win.CustomEvent('sunpetal-economy-changed',{detail:{bag:result.bag}}));doc.dispatchEvent(new win.CustomEvent('sunpetal-gameplay',{detail:{action:'cook',item:recipe.id,count:1,region}}));
     const m=result.mastery,earned=m.gainedXP?' +'+m.gainedXP+' recipe XP.':'';
     const level=m.starUp?(m.mastered?' Four-star mastery achieved!':' '+m.stars+'-star recipe unlocked!'):(m.mastered?' Four-star mastery.':'');
     message.textContent='Ready! '+recipe.name+' added to your bag.'+earned+level;
    }else message.textContent=result.reason;render();
  }}
 }
 return {update,open,close,get visible(){return !modal.hidden},registerStation(s){const old=stations.findIndex(a=>a.id===s.id);if(old<0)stations.push(s);else Object.assign(stations[old],s)},dispose(){close();button.remove();modal.remove();link.remove();win.removeEventListener('keydown',key);doc.removeEventListener('sunpetal-cookbook-browse',openBrowse)}};
}
