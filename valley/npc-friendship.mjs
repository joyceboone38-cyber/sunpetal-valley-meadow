// NPC relationships use the actual active player profile, not the outfit.
// Existing profile and legacy outfit greeting records remain readable.
import {SHARED_LOOKS} from './player-look-data.mjs';
import {ING,RECIPE_BY_ID} from '../reef-cook-data.js';
import {readTravelState,saveTravelState} from './world-travel.mjs?v=friendship-wings-1';
export const FRIENDSHIP_REWARDS=Object.freeze([{points:5,item:'tomato',name:'Tomato seed',count:1},{points:10,item:'carrot',name:'Carrot seeds',count:2},{points:20,item:'pumpkin',name:'Pumpkin seeds',count:3}]);
const COMMERCE='sunpetal-plaza-commerce-preview-v1';
const validProfile=p=>p==='joy'||p==='taylor';
export const FRIENDSHIP_NPCS=Object.freeze(['kesi','anwen','eira','sorrel','isolde','iona','willa','thorn','farah','nyx','ava','daisy','clara','harbor','penny','sunny','workshop']);
const validNpc=id=>FRIENDSHIP_NPCS.includes(id);
const key=(p,id)=>'sunpetal-npc:'+p+':'+id;
const num=n=>Number.isSafeInteger(n)&&n>0?n:0;
const today=()=>new Date().toLocaleDateString('en-CA');
function parse(storage,k,fallback={}){try{const a=JSON.parse(storage?.getItem(k)||'null');return a&&typeof a==='object'&&!Array.isArray(a)?a:fallback}catch{return fallback}}
const blank=()=>({points:0,day:'',giftDay:'',claimed:[]});
export function readNPCFriendship(storage,profile,id){
 const state=blank();if(!validProfile(profile)||!validNpc(id))return state;
 const keys=[key(profile,id),...Object.entries(SHARED_LOOKS).filter(([,v])=>v.person===profile).map(([look])=>key(look,id))];
 for(const k of keys){const v=parse(storage,k);state.points=Math.max(state.points,num(v.points));if(typeof v.day==='string'&&v.day>state.day)state.day=v.day;if(typeof v.giftDay==='string'&&v.giftDay>state.giftDay)state.giftDay=v.giftDay;for(const n of Array.isArray(v.claimed)?v.claimed:[])if(FRIENDSHIP_REWARDS.some(r=>r.points===n)&&!state.claimed.includes(n))state.claimed.push(n)}
 return state;
}
function write(storage,profile,id,state){const k=key(profile,id);try{storage.setItem(k,JSON.stringify({...parse(storage,k),...state}));return true}catch{return false}}
export function greetNPC(storage,profile,id,day=today()){
 const state=readNPCFriendship(storage,profile,id);
 if(!validProfile(profile)||!validNpc(id))return {ok:false,state,gained:0};
 if(state.day===day)return {ok:true,state,gained:0};
 const next={...state,day,points:state.points+1};return write(storage,profile,id,next)?{ok:true,state:next,gained:1}:{ok:false,state,gained:0};
}
export function addNPCFriendship(storage,profile,id,amount){
 const state=readNPCFriendship(storage,profile,id);if(!validProfile(profile)||!validNpc(id)||!Number.isSafeInteger(amount)||amount<=0)return false;
 return write(storage,profile,id,{...state,points:state.points+amount});
}
const freshCommerce=()=>({version:1,shells:500,larder:{},dishes:{},seeds:{},stash:{},owned:{outfits:['plaza_joy_hibiscus']},kesiPurchases:{}});
function commerce(storage){const x=parse(storage,COMMERCE,freshCommerce());return x.version===1?x:freshCommerce()}
const common=id=>['berry','fruit','herb','mushroom','nut','veg','dairy','pantry','sweet','spice'].includes(ING[id]?.kind)&&!['truffle','mooncap','redcap'].includes(id);
export function giftChoices(storage=globalThis.localStorage,read=readTravelState){
 const bag=read().bag??{},wallet=commerce(storage),result=[];
 for(const [source,items] of [['bag',bag],['larder',wallet.larder??{}],['dishes',wallet.dishes??{}]])for(const [id,n] of Object.entries(items)){
  const recipe=RECIPE_BY_ID[id.split(':')[0]],ingredient=ING[id];
  if(!num(n)||!(source==='dishes'?recipe:common(id)||source==='bag'&&recipe))continue;
  result.push({source,id,name:recipe?.name??ingredient?.name??id,icon:recipe?.icon??ingredient?.icon??'🎁',count:n});
 }
 return result.sort((a,b)=>a.name.localeCompare(b.name));
}
function restore(storage,k,raw){try{if(raw===null)storage.removeItem(k);else storage.setItem(k,raw)}catch{}}
export function giveNPCGift(profile,id,source,item,{storage=globalThis.localStorage,read=readTravelState,save=saveTravelState,day=today()}={}){
 const state=readNPCFriendship(storage,profile,id);
 if(read().player!==profile)return {ok:false,reason:'Switch back to the player who opened this conversation.',state};
 if(!validProfile(profile)||!validNpc(id)||state.giftDay===day)return {ok:false,reason:'You can give this villager one gift each day.',state};
 const choice=giftChoices(storage,read).find(c=>c.source===source&&c.id===item);if(!choice)return {ok:false,reason:'That gift is no longer in your bag.',state};
 let raw;try{raw=storage.getItem(COMMERCE)}catch{return {ok:false,reason:'Could not access your bag.',state}}
 const bag={...read().bag},wallet=commerce(storage),next={...state,giftDay:day,points:state.points+2};
 const sourceMap=source==='bag'?{...bag}:{...wallet[source]};if(--sourceMap[item]===0)delete sourceMap[item];
 try{
  if(source==='bag'){save({bag:sourceMap});if(num(read().bag?.[item])!==num(sourceMap[item]))throw Error('Could not save bag')}
  else {wallet[source]=sourceMap;storage.setItem(COMMERCE,JSON.stringify(wallet));}
  if(!write(storage,profile,id,next))throw Error('Could not save friendship');
  return {ok:true,state:next,gained:2,choice};
 }catch{if(source==='bag')try{save({bag})}catch{}else restore(storage,COMMERCE,raw);return {ok:false,reason:'The gift was not saved. Your item was kept.',state}}
}
export function availableFriendshipRewards(state){return FRIENDSHIP_REWARDS.filter(r=>state.points>=r.points&&!state.claimed.includes(r.points))}
export function claimFriendshipGift(profile,id,threshold,{storage=globalThis.localStorage,read=readTravelState}={}){
 const state=readNPCFriendship(storage,profile,id),r=availableFriendshipRewards(state).find(r=>r.points===threshold);
 if(read().player!==profile)return {ok:false,reason:'Switch back to the player who opened this conversation.',state};
 if(!validProfile(profile)||!validNpc(id)||!r)return {ok:false,reason:'No friendship gift is ready.',state};
 const wallet=commerce(storage),seeds={...wallet.seeds};if(num(seeds[r.item])+r.count>9999)return {ok:false,reason:'Your seed bag is full.',state};
 let raw,gotRaw=false;try{raw=storage.getItem(COMMERCE);gotRaw=true;seeds[r.item]=num(seeds[r.item])+r.count;wallet.seeds=seeds;storage.setItem(COMMERCE,JSON.stringify(wallet));if(!write(storage,profile,id,{...state,claimed:[...state.claimed,threshold]}))throw Error('Save failed');return {ok:true,state:readNPCFriendship(storage,profile,id),reward:r}}
 catch{if(gotRaw)restore(storage,COMMERCE,raw);return {ok:false,reason:'Could not save your gift.',state}}
}
export function mountFriendshipGifts(panel,profile,id,notify=()=>{},isCurrent=()=>true){
 const doc=panel.ownerDocument,section=doc.createElement('section'),status=doc.createElement('p');section.className='npc-friendship-gifts';section.style.cssText='padding:10px 0;border-top:1px solid #e1cfad;margin-top:8px';status.setAttribute('role','status');
 const make=(tag,txt)=>{const e=doc.createElement(tag);e.textContent=txt;return e};
 function refresh(msg=''){
  const state=readNPCFriendship(localStorage,profile,id);section.replaceChildren(make('strong','♡ Friendship gifts'));
  const choices=giftChoices(),next=FRIENDSHIP_REWARDS.find(r=>r.points>state.points);
  if(state.giftDay===today())section.append(make('small','You have already given a gift today.'));
  else if(choices.length){const select=make('select','');select.setAttribute('aria-label','Choose an item to give');select.style.cssText='max-width:100%;min-height:44px;padding:8px;display:block;margin:7px 0';for(const [i,c] of choices.entries()){const o=make('option',c.icon+' '+c.name+' ×'+c.count);o.value=String(i);select.append(o)}select.value='0';const gift=make('button','Give gift (+2 friendship)');gift.type='button';gift.style.minHeight='44px';gift.onclick=()=>{if(!isCurrent())return;const c=choices[Number(select.value)];if(!c)return;const result=giveNPCGift(profile,id,c.source,c.id);if(result.ok){notify(result.state,'Gift received!');doc.defaultView?.dispatchEvent(new Event('sunpetal-economy-changed'));doc.dispatchEvent(new CustomEvent('sunpetal-gameplay',{detail:{action:'gift',item:id,count:1}}));refresh('Thank you for '+c.name.toLowerCase()+'!')}else refresh(result.reason)};section.append(select,gift)}
  else section.append(make('small','Gather a common ingredient or prepare a meal to offer as a gift.'));
  for(const r of availableFriendshipRewards(state)){const claim=make('button','Receive '+r.name+' ×'+r.count+' · '+r.points+' friendship');claim.type='button';claim.style.cssText='min-height:44px;display:block;margin:7px 0';claim.onclick=()=>{if(!isCurrent())return;const got=claimFriendshipGift(profile,id,r.points);if(got.ok){doc.defaultView?.dispatchEvent(new Event('sunpetal-economy-changed'));refresh('A gift from your friend: '+r.name+' ×'+r.count+'.')}else refresh(got.reason)};section.append(claim)}
  if(next)section.append(make('small','Next friendship gift at '+next.points+' points.'));
  status.textContent=msg;section.append(status);
 }
 refresh();panel.append(section);return {refresh,section};
}
