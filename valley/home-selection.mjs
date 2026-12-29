import {HOMES,HOME_KEY} from './player-home-exteriors.mjs?v=unified-homes-1';
import {NPC_HOMES,NPC_HOME_BY_ID} from './npc-homes-data.mjs';
import {homeLotPlayer,readLotSource,setLotSource} from './home-navigation.mjs?v=unified-homes-1';
export const HOME_OPTIONS=Object.freeze([
 ...HOMES.map(h=>({id:h.id,name:h.name,description:h.note,floors:h.levels,width:h.w,depth:h.d,kind:'classic',body:h.body,roof:h.roof,trim:h.trim})),
 ...NPC_HOMES.map(h=>({id:'npchome_'+h.id,name:h.name,description:'Furnished cottage · '+h.region.replace(/^./,s=>s.toUpperCase()),floors:h.floors,width:h.width,depth:h.depth,kind:'cottage',thumb:'./npc-homes-thumbs/'+h.id+'.webp'}))
]);
export const optionById=new Map(HOME_OPTIONS.map(h=>[h.id,h]));
export function currentHome(owner,storage=globalThis.localStorage){
 const who=homeLotPlayer(owner),source=readLotSource(who,storage);
 if(source==='workshop')return {kind:'workshop',name:'Custom workshop layout'};
 if(source===null){try{const saved=JSON.parse(storage.getItem('sunpetal-build-catalog-placements-v1')||'{}')['home-lot-'+who];if(Array.isArray(saved)&&saved.some(r=>r.scope==='home-lot'&&typeof r.asset==='string'))return {kind:'workshop',name:'Custom workshop layout'}}catch{}}
 try{const id=JSON.parse(storage.getItem(HOME_KEY)||'{}')[who];return optionById.get(id)||null}catch{return null}
}
export function selectReadyHome(owner,id,storage=globalThis.localStorage){
 if(!optionById.has(id))return false;
 const who=homeLotPlayer(owner);
 try{
  const original=storage.getItem(HOME_KEY),choices=JSON.parse(original||'{}');
  choices[who]=id;storage.setItem(HOME_KEY,JSON.stringify(choices));
  if(setLotSource(who,'ready',storage))return true;
  if(original===null)storage.removeItem(HOME_KEY);else storage.setItem(HOME_KEY,original);
 }catch{}
 return false;
}
export function readyPrefabRecord(id){
 if(typeof id!=='string'||!id.startsWith('npchome_')||!Object.hasOwn(NPC_HOME_BY_ID,id.slice(8)))return null;
 return {id:'ready-prefab:'+id,asset:id,scope:'home-lot',x:0,z:-1.6,yaw:0,scale:1,offset:0,groundOffset:0,children:[]};
}
