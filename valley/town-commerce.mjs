import {storyArt} from './storybook-ui.mjs?v=storybook-1';
import {ING,RECIPE_BY_ID} from '../reef-cook-data.js';
import {readGateState,WAYGATE_QUESTS} from './waygate-quests.mjs?v=friendship-wings-1';
import {starterSeedRows} from './connected-bag.mjs?v=storybook-1';
import {readJourney} from './adventure-journey.mjs?v=friendship-wings-1';
import {tutorialAction} from './tutorial.mjs?v=friendship-wings-1';
import {CATALOG} from './town-shop-catalog.mjs';
import {readTravelState} from './world-travel.mjs?v=friendship-wings-1';
import {KESI_ITEMS} from './kesi-merchant.mjs?v=1';
export const HOURS={bakery:[7,19],cafe:[8,22],flower:[9,20],general:[8,22],boutique:[9,21],workshop:[10,20]};
const KEY='sunpetal-plaza-commerce-preview-v1';
const newState=()=>({version:1,shells:500,larder:{},dishes:{},seeds:{},stash:{},owned:{outfits:['plaza_joy_hibiscus']},kesiPurchases:{}});
const kinds=['larder','dishes','seeds','stash','outfits'];
const groupNames={larder:'Ingredients',dishes:'Ready-made food',seeds:'Seeds',stash:'Home & decorations',outfits:'Wardrobe'};
function restore(storage){
 const state=newState();try{const saved=JSON.parse(storage?.getItem(KEY)||'null');if(saved?.version!==1)return state;
 if(Number.isSafeInteger(saved.shells)&&saved.shells>=0&&saved.shells<=999999999)state.shells=saved.shells;
 for(const k of kinds.filter(k=>k!=='outfits'))for(const [id,n]of Object.entries(saved[k]??{}))if(Number.isSafeInteger(n)&&n>0&&n<=9999)state[k][id]=n;
 if(Array.isArray(saved.owned?.outfits))state.owned.outfits=[...new Set(saved.owned.outfits.filter(i=>typeof i==='string'))];
 for(const [k,v]of Object.entries(saved.kesiPurchases??{}))if(v===true&&/^(joy|taylor):\d+:(mooncap|clover|goldkoi|sunstone|frostcrystal)$/.test(k))state.kesiPurchases[k]=true;
 }catch{}return state;
}
export const itemCount=(state,item)=>item.type==='outfits'?(state.owned.outfits.includes(item.id)?1:0):(state[item.type]?.[item.type==='dishes'?item.id+':1':item.id]||0);
export function purchase(state,shop,id,type,permitted=true) {
 const item=CATALOG[shop]?.find(i=>i.id===id&&i.type===type);if(!item||!permitted)return {ok:false,reason:'Walk to this shop’s counter first.'};
 if(item.type==='outfits'&&itemCount(state,item))return {ok:false,reason:'This outfit is already yours.'};
 if(!Number.isSafeInteger(item.price)||item.price<0||state.shells<item.price)return {ok:false,reason:'Not enough shells.'};
 if(itemCount(state,item)>=9999)return {ok:false,reason:'Bag is full for this item.'};
 state.shells-=item.price;
 if(item.type==='outfits')state.owned.outfits.push(item.id);else{const key=item.type==='dishes'?item.id+':1':item.id;state[item.type][key]=(state[item.type][key]||0)+1;}
 return {ok:true,item};
}
export function createCommerce({canBrowse,shopName,storage=globalThis.localStorage,onClose}){
 const state=restore(storage),wallet=document.querySelector('#wallet'),modal=document.querySelector('#commerce'),content=document.querySelector('#commerceContent'),title=document.querySelector('#commerceTitle'),note=document.querySelector('#commerceNote'),filter=document.querySelector('#commerceFilter'),bag=document.querySelector('#bag'),browse=document.querySelector('#browseCounter');
 let active=null,showBag=false,tab='all',previousFocus=null;
 const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
 const illustrated=id=>storyArt(document,RECIPE_BY_ID[id]?'dish-'+id:ING[id]?'item-'+id:'icon-bag','storybook-stock-art');
 const updateWallet=()=>{wallet.textContent='🐚 '+state.shells.toLocaleString()+' shells';document.querySelector('#shopBalance').textContent=state.shells.toLocaleString()+' shells available';document.body.dataset.shopShells=state.shells;document.body.dataset.shopBag=JSON.stringify(state);};
 const save=()=>{try{storage?.setItem(KEY,JSON.stringify(state));return true}catch{return false}};
 const refreshState=()=>{Object.assign(state,restore(storage));updateWallet()};
 const hoursText=id=>{const fmt=h=>(h%12||12)+(h<12?' AM':' PM');return HOURS[id]?fmt(HOURS[id][0])+' – '+fmt(HOURS[id][1]):'';};
 function announce(s){note.textContent=s;note.classList.toggle('error',/not enough|failed|first|full/i.test(s));}
 function reveal(){if(modal.hidden)previousFocus=document.activeElement;modal.hidden=false;updateWallet();}
 function close(){if(modal.hidden)return;modal.hidden=true;active=null;showBag=false;content.replaceChildren();filter.replaceChildren();if(previousFocus?.isConnected)previousFocus.focus();onClose?.();}
 function open(id){if(!canBrowse(id))return;refreshState();active=id;showBag=false;tab='all';reveal();render();document.querySelector('#commerceClose').focus();}
 function openBag(){refreshState();active=null;showBag=true;tab='all';reveal();render();document.querySelector('#commerceClose').focus();}
 function render(){
  content.replaceChildren();filter.replaceChildren();updateWallet();
  if(showBag){
   title.textContent='Your bag';announce('Your purchases and treasures.');
   const byKey=new Map();for(const list of Object.values(CATALOG))for(const item of list)byKey.set(item.type+'|'+item.id,item);
   const grouped={};for(const item of byKey.values()){const count=itemCount(state,item);if(count) (grouped[item.type]??=[]).push({item,count});}
   for(const k of kinds){if(!grouped[k]?.length)continue;content.append(el('h3',groupNames[k]));for(const {item,count}of grouped[k]){const row=el('div',undefined,'stockRow');row.append(illustrated(item.id),el('span',item.name),el('strong','×'+count));content.append(row);}}
   const finds=Object.entries(readTravelState().bag??{}).filter(([,count])=>Number.isSafeInteger(count)&&count>0);
   if(finds.length){content.append(el('h3','Foraged & rare finds'));for(const [id,count]of finds){const item=KESI_ITEMS[id],row=el('div',undefined,'stockRow');row.append(illustrated(id),el('span',(item?.label??ING[id]?.name??RECIPE_BY_ID[id]?.name??id.replace(/_/g,' ').replace(/^./,s=>s.toUpperCase()))),el('strong','×'+count));content.append(row)}}
   const starter=starterSeedRows(storage,readTravelState().player);if(starter.length){content.append(el('h3','Starter seeds'));for(const {name,n}of starter){const row=el('div',undefined,'stockRow');row.append(el('span',name),el('strong','×'+n));content.append(row)}}const seed=readJourney().story,gate=readGateState(readTravelState().player,storage); if((seed.seed&&!seed.bloom)||gate.keepsakes.length){content.append(el('h3','Story keepsakes'));if(seed.seed&&!seed.bloom){const r=el('div',undefined,'stockRow');r.append(el('span','✦ Golden Seed'),el('strong','×1'));content.append(r)}for(const q of WAYGATE_QUESTS)if(gate.keepsakes.includes(q.relicId)){const row=el('div',undefined,'stockRow');row.append(el('span','✦ '+q.relic),el('strong',gate.unlocked.includes(q.id)?'Awakened':'Found'));content.append(row)}}
   if(!Object.keys(grouped).length&&!finds.length&&!starter.length&&!(seed.seed&&!seed.bloom))content.append(el('p','Your bag is empty. Visit a shop to buy something.'));
   return;
  }
  if(!active)return;
  title.textContent=shopName(active);announce('Welcome! · Shop hours '+hoursText(active));
  const items=CATALOG[active]??[];const available=['all',...new Set(items.map(i=>i.type))];
  for(const k of available){const b=el('button',k==='all'?'All':groupNames[k]);b.type='button';b.setAttribute('aria-pressed',String(tab===k));b.onclick=()=>{tab=k;render()};filter.append(b);}
  for(const item of items.filter(i=>tab==='all'||i.type===tab)){
   const row=el('div',undefined,'stockRow'),ico=el('span',ING[item.id]||RECIPE_BY_ID[item.id]?'':item.icon,'stockIcon'),info=el('div',undefined,'stockInfo');if(ING[item.id]||RECIPE_BY_ID[item.id])ico.append(illustrated(item.id));info.append(el('strong',item.name),el('small',groupNames[item.type]+' · Owned: '+itemCount(state,item)));
   const buying=el('button',item.type==='outfits'?'Free outfit':item.price+' shells','purchase');buying.type='button';buying.dataset.itemId=item.id;buying.dataset.itemType=item.type;buying.setAttribute('aria-label',(item.type==='outfits'?'Claim ':'Buy ')+item.name+(item.price?' for '+item.price+' shells':' for free'));buying.disabled=state.shells<item.price||(item.type==='outfits'&&itemCount(state,item)>0);
   buying.onclick=()=>{
    refreshState();const result=purchase(state,active,item.id,item.type,canBrowse(active));
    if(result.ok){tutorialAction('buy');const persisted=save();if(persisted)document.dispatchEvent(new CustomEvent('sunpetal-gameplay',{detail:{action:'buy',item:result.item.id,region:'village',count:1}}));render();announce('Added '+item.name+' to '+(item.type==='outfits'?'your wardrobe':'your bag')+(persisted?'.':' (saved for this session only).'));}
    else announce(result.reason);
   };row.append(ico,info,buying);content.append(row);
  }
 }
 browse.onclick=()=>{const id=browse.dataset.shop;if(id)open(id)};
 bag.onclick=openBag;document.querySelector('#commerceClose').onclick=close;
 modal.addEventListener('click',e=>{if(e.target===modal)close()});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden){e.preventDefault();close();}});
 addEventListener('sunpetal-economy-changed',()=>{refreshState();if(!modal.hidden)render()});addEventListener('storage',e=>{if(e.key===KEY){refreshState();if(!modal.hidden)render()}});
 updateWallet();return {open,close,openBag,state,refreshState,get visible(){return !modal.hidden;},updateContext(id,near){
  browse.hidden=!id||!near; if(id&&near){browse.dataset.shop=id;const desired='Browse '+shopName(id);if(browse.textContent!==desired)browse.textContent=desired;}
  if(active&&(!near||active!==id))close();
 }};
}
