// Pure meal/peer validation. A table never creates servings or alters another player's save.
export const DINING_KEY='sunpetal-plaza-commerce-preview-v1';
export const MENU_IDS=Object.freeze(['moonlaceTea','hotCocoa','lavenderLemonade','mintBerryTea','eggnog','pepperminCocoa','jamToast','herbOmelette','berryPancakes','coralTart','tomatoSoup']);
export const DRINK_IDS=new Set(MENU_IDS.slice(0,6));
export const MODEL_IDS=new Set(['bassPapillote','berryCrumble','berryPancakes','chestnutSoup','christmasDuck','coralTart','crabCakes','eggnog','gardenSalad','garlicShrimp','gingerCookies','harePie','hazelnutBrownies','herbOmelette','honeyDuck','hotCocoa','jamToast','kelpChowder','koiHotpot','lavenderLemonade','lobsterBisque','melonSorbet','mintBerryTea','moonlaceTea','mushroomSoup','paella','pastaPomodoro','pearlCurry','pepperminCocoa','potatoGratin','risotto','roastRabbit','scrambledEggs','sunCake','tomatoSoup','troutPan','truffleBigoli','venisonStew','yuleLog']);
const safeId=id=>typeof id==='string'&&/^[a-zA-Z][a-zA-Z0-9]{0,39}$/.test(id);
const count=n=>Number.isSafeInteger(n)&&n>0&&n<=9999?n:0;
export function diningOwned(read,storage,recipeById){
 const out=[];let c={};try{c=JSON.parse(storage.getItem(DINING_KEY)||'{}')}catch{}
 const bag=read().bag??{};
 for(const [id,r] of Object.entries(recipeById)){
  for(const [source,key] of [['bag',id],['bag',id+':1'],['bag',id+':2'],['bag',id+':3'],['dishes',id+':1']]){
   const qty=count((source==='bag'?bag:c.dishes)?.[key]);if(qty)out.push({id,key,source,qty,name:r.name});
  }
 }return out
}
export function purchaseDiningServing(storage,item){
 if(!item||!MENU_IDS.includes(item.id)||item.type!=='dishes'||!Number.isSafeInteger(item.price)||item.price<0)return {ok:false,reason:'This meal is not on the café menu.'};
 let previous,state;try{previous=storage.getItem(DINING_KEY);state=previous===null?{version:1,shells:500,larder:{},dishes:{},seeds:{},stash:{},owned:{outfits:['plaza_joy_hibiscus']},kesiPurchases:{}}:JSON.parse(previous);
 if(state?.version!==1||!Number.isSafeInteger(state.shells)||state.shells<0||state.shells>999999999)return {ok:false,reason:'Your wallet could not be read.'};
 if(state.shells<item.price)return {ok:false,reason:'Not enough shells. You can serve food you already cooked.'};
 const key=item.id+':1',old=count(state.dishes?.[key]);if(old>=9999)return {ok:false,reason:'Your bag is full.'};
 const next={...state,shells:state.shells-item.price,dishes:{...state.dishes,[key]:old+1}};
 storage.setItem(DINING_KEY,JSON.stringify(next));const check=JSON.parse(storage.getItem(DINING_KEY));if(check.shells!==next.shells||check.dishes[key]!==old+1)throw Error('Save failed');
 return {ok:true,entry:{id:item.id,key,source:'dishes'}};
 }catch(e){try{if(previous===null)storage.removeItem(DINING_KEY);else if(typeof previous==='string')storage.setItem(DINING_KEY,previous)}catch{}return {ok:false,reason:'The order could not be saved. Try again.'}}
}
export function validDiningPose(d){if(!d||!/^cafe-[01]$/.test(d.table)||!Number.isInteger(d.seat)||d.seat<0||d.seat>1)return null;
 return {table:d.table,seat:d.seat,dish:safeId(d.dish)?d.dish:null,offered:safeId(d.offered)?d.offered:null,eating:d.eating===true,token:typeof d.token==='string'&&/^[a-z0-9-]{8,48}$/.test(d.token)?d.token:null}
}
export function validateDiningMessage(m){if(!m||!['taste','result'].includes(m.type)||!/^cafe-[01]$/.test(m.table)||!Number.isInteger(m.seat)||m.seat<0||m.seat>1||!safeId(m.dish)||typeof m.token!=='string'||!/^[a-z0-9-]{8,48}$/.test(m.token))return null;
 return {type:m.type,table:m.table,seat:m.seat,dish:m.dish,token:m.token,ok:m.ok===true};}
