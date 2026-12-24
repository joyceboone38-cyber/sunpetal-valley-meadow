// Kesi sells existing modeled rare collectible IDs directly into the same
// foraging satchel used by the connected biomes, using the plaza shell wallet.
import {kesiSchedule} from './npc-roam-paths.mjs?v=1';
import {readTravelState} from './world-travel.mjs?v=roaming-kesi-1';
import {TRAVEL_SESSION_KEY,TRAVEL_DURABLE_KEY} from './save-system.mjs?v=coop-1';
export const COMMERCE_KEY='sunpetal-plaza-commerce-preview-v1';
export const KESI_ITEMS=Object.freeze({
 mooncap:{id:'mooncap',label:'Mooncap',price:46,icon:'🍄',source:'Ancient forest grove'},
 clover:{id:'clover',label:'Four-leaf clover',price:32,icon:'🍀',source:'Meadow and East Hills'},
 goldkoi:{id:'goldkoi',label:'Golden koi',price:65,icon:'🐟',source:'Evening koi pond'},
 sunstone:{id:'sunstone',label:'Amber sunstone',price:52,icon:'☀',source:'Sunstone Desert'},
 frostcrystal:{id:'frostcrystal',label:'Frost crystal',price:48,icon:'❄',source:'Snowy Mountain'},
});
const rotations=[['mooncap','clover','sunstone'],['clover','mooncap','goldkoi'],['mooncap','goldkoi','frostcrystal'],['goldkoi','clover','sunstone'],['clover','sunstone','frostcrystal'],['sunstone','mooncap','goldkoi'],['frostcrystal','clover','sunstone'],['frostcrystal','goldkoi','mooncap'],['goldkoi','sunstone','clover']];
export const stockForSlot=slot=>rotations[((slot%rotations.length)+rotations.length)%rotations.length].map(id=>KESI_ITEMS[id]);
const defaultWallet=()=>({version:1,shells:500,larder:{},dishes:{},seeds:{},stash:{},owned:{outfits:['plaza_joy_hibiscus']},kesiPurchases:{}});
const validProfile=p=>p==='joy'||p==='taylor';
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
export function readKesiWallet(storage=globalThis.localStorage){
 try{const raw=storage?.getItem(COMMERCE_KEY);if(raw===null)return defaultWallet();
  const value=JSON.parse(raw);if(!object(value)||value.version!==1||!Number.isSafeInteger(value.shells)||value.shells<0||value.shells>999999999)return null;
  if(!object(value.kesiPurchases))value.kesiPurchases={};return value
 }catch{return null}
}
const ledgerKey=(profile,slot,id)=>profile+':'+slot+':'+id;
export function ownedThisSlot(wallet,profile,slot,item){return wallet?.kesiPurchases?.[ledgerKey(profile,slot,item)]===true}
function rollback(storage,key,old){try{if(old===null)storage.removeItem(key);else storage.setItem(key,old)}catch{}}
export function buyKesiRare({id,slot,profile,bag,local=globalThis.localStorage,session=globalThis.sessionStorage,now=Date.now(),heldConversation=false}={}){
 if(!validProfile(profile)||!Number.isInteger(slot)||!stockForSlot(slot).some(item=>item.id===id)||(!heldConversation&&slot!==kesiSchedule(now).slot))return {ok:false,reason:'This stock has changed. Talk to Kesi again.'};
 const wallet=readKesiWallet(local),item=KESI_ITEMS[id];if(!wallet)return {ok:false,reason:'Your saved shell balance could not be read.'};
 if(ownedThisSlot(wallet,profile,slot,id))return {ok:false,reason:'Sold out for this visit.'};
 if(wallet.shells<item.price)return {ok:false,reason:'Not enough shells.'};
 const travel=readTravelState(session,local),liveBag=object(bag)?bag:travel.bag,oldCount=liveBag?.[id]??0;
 if(!Number.isSafeInteger(oldCount)||oldCount<0||oldCount>=9999)return {ok:false,reason:'Your satchel is full for this item.'};
 const nextBag={...liveBag,[id]:oldCount+1};
 wallet.shells-=item.price;wallet.kesiPurchases[ledgerKey(profile,slot,id)]=true;
 // Only recent slots need stock records; preserve the held slot until trade closes.
 for(const key of Object.keys(wallet.kesiPurchases)){const n=Number(key.split(':')[1]);if(Number.isFinite(n)&&n<slot-18)delete wallet.kesiPurchases[key]}
 const raw=JSON.stringify({...travel,bag:nextBag}),walletRaw=JSON.stringify(wallet);
 const keys=[[local,COMMERCE_KEY,walletRaw],[session,TRAVEL_SESSION_KEY,raw],[local,TRAVEL_DURABLE_KEY,raw]],before=[];
 try{for(const [store,key] of keys){if(!store)throw Error('missing storage');before.push(store.getItem(key))}for(const [store,key,value]of keys)store.setItem(key,value)}
 catch{for(let i=before.length-1;i>=0;i--)rollback(keys[i][0],keys[i][1],before[i]);return {ok:false,reason:'Could not save the purchase; nothing was charged.'}}
 // The region's in-memory satchel must stay identical to the saved satchel.
 if(object(bag))bag[id]=nextBag[id];
 return {ok:true,item,shells:wallet.shells,bag:nextBag}
}
