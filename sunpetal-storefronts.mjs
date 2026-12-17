import {HUB_SHOPS,shopOpen,shopHours} from './hub-shops.js';
const shopTypes={
 bakery:{label:'Bakery',tab:'Kitchen',stock:['bread','flour','butter','sugar']},
 cafe:{label:'Café',tab:'Kitchen',stock:['milk','tea','cocoa','sugar']},
 flower_shop:{label:'Flower Shop',tab:'Market'},
 general_store:{label:'General Store',tab:'Ingredients'},
 boutique:{label:'Boutique',tab:'Boutique'},
 craft_workshop:{label:'Craft Workshop',tab:'Workshop'},
};
export function plazaShopAt(x,z,frame,limit=1.45){
 let found=null,d=limit;
 for(const [id,s] of Object.entries(HUB_SHOPS)){
  if(!shopTypes[id])continue;
  const distance=Math.hypot(x-frame.x-s.door[0],z-frame.z-s.door[1]);
  if(distance<d){d=distance;found={id,...shopTypes[id]};}
 }
 return found;
}
export function plazaShopAction(shop,{openLife,openMarket,openCounter,dialog,now}){
 const isOpen=shopOpen(shop.id,now());
 return {label:isOpen?'Browse the '+shop.label:shop.label+' hours',run(){
  if(!shopOpen(shop.id,now())){
   dialog({heading:shop.label+' is closed',text:'Come by '+shopHours(shop.id)+'.',buttons:[{label:'Okay',primary:true}]});return;
  }
  if(shop.stock){openCounter(shop);return;}
  if(shop.tab==='Ingredients'){openMarket();return;}
  openLife(shop.tab);
 }};
}
