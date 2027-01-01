// Player profiles and existing home-lot storage use different Taylor keys.
// Resolve explicitly so wardrobe outfit choice never redirects Joy's build to Taylor's lot.
import {readTravelState} from './world-travel.mjs?v=friendship-wings-1';
export function homeLotPlayer(value=readTravelState().player){
 if(value==='tay'||value==='taylor')return 'tay';
 if(value==='joy')return 'joy';
 const active=readTravelState().player;return active==='taylor'?'tay':'joy';
}
export const homeLotName=value=>homeLotPlayer(value)==='tay'?'Taylor':'Joy';
// Generic edit buttons always resolve the installed home. An empty/custom
// workspace is opened only with an explicit intent.
export const homeBuildURL=value=>'./actual-home-edit.html?player='+homeLotPlayer(value)+'&v=interior-buy-1';
export const customWorkshopURL=(value,clear=false)=>'./home-build.html?player='+homeLotPlayer(value)+'&intent='+(clear?'clear':'custom')+'&v=interior-buy-1';
export const readyHomesURL=value=>'./home-catalog.html?player='+homeLotPlayer(value)+'&v=interior-buy-1';

// Keep each workshop draft independently saved; only the selected source is shown in the village.
const LOT_SOURCE_KEY='sunpetal-player-lot-source-v1';
export function readLotSource(owner,storage=globalThis.localStorage){try{return JSON.parse(storage.getItem(LOT_SOURCE_KEY)||'{}')[homeLotPlayer(owner)]||null}catch{return null}}
export function setLotSource(owner,source,storage=globalThis.localStorage){try{const all=JSON.parse(storage.getItem(LOT_SOURCE_KEY)||'{}');all[homeLotPlayer(owner)]=source;storage.setItem(LOT_SOURCE_KEY,JSON.stringify(all));return true}catch{return false}}
export const villageHomeURL=owner=>'./town-square.html?homeReturn='+homeLotPlayer(owner)+'&v=life-1';

