import {activeBlueprint,setActiveBlueprint,BP_KEY} from './blueprints/production-state.mjs?v=actual-edit-1';
import {homeLotPlayer,readLotSource,setLotSource} from './home-navigation.mjs?v=interior-buy-1';
import {currentHome} from './home-selection.mjs?v=unified-homes-1';
// Exact approved manifest choices; retained legacy home selections and draft keys are not overwritten.
export const READY_BLUEPRINTS=Object.freeze([{"home":"H01","version":"7c67f210bbcdf334","name":"Rustic Green-Gable Two-Bed Cottage"},{"home":"H02","version":"fc6226bb1fb17302","name":"Gabled Courtyard Two-Bed Home"},{"home":"H03","version":"e2c1b99825ad4a2e","name":"03 — Rose Gable Cottage"},{"home":"H04","version":"4a19a1b547136975","name":"04 — Timber Wraparound Lodge"},{"home":"H05","version":"0cfb6efb443d46bc","name":"Pinecrest Two-Storey"},{"home":"H06","version":"e11d8c7604af1c68","name":"Twin-Gable Family Cabin"},{"home":"H07","version":"dbf988ea6e45e0c5","name":"07 Lilac Lacework Cottage"},{"home":"H08","version":"8c5f85f39d281c6e","name":"08 Teal Gable Manor"}].map(Object.freeze));
const indexed=new Map(READY_BLUEPRINTS.map(h=>[h.home,h]));
const LOT_KEY='sunpetal-player-lot-source-v1';
const valid=(choice)=>choice&&indexed.has(choice.home)&&indexed.get(choice.home).version===choice.version;
const read=(s,k)=>{try{return s?.getItem(k)??null}catch{return null}};
const restore=(s,k,v)=>{if(v===null)s.removeItem(k);else s.setItem(k,v)};
export function activateReadyBlueprint(owner,choice,storage=globalThis.localStorage){
 const whose=homeLotPlayer(owner),found=indexed.get(choice?.home??choice?.id);
 if(!found||found.version!==choice?.version)return null;
 const beforeBP=read(storage,BP_KEY),beforeSource=read(storage,LOT_KEY);
 try{
  if(!setActiveBlueprint(whose,{...found},storage)||!setLotSource(whose,'ready',storage))throw Error('Cannot save selected home');
  const result=activeBlueprint(whose,storage);
  if(!valid(result)||readLotSource(whose,storage)!=='ready')throw Error('Cannot verify selected home');
  return result;
 }catch{try{restore(storage,BP_KEY,beforeBP)}catch{}try{restore(storage,LOT_KEY,beforeSource)}catch{}return null}
}
// Default migration is intentionally limited to ready/empty residential lots.
// The user's former classic/NPC ready selection, world decor, workshop records,
// character, bag and story are kept. A saved custom build always wins.
export function isWorkshopLot(owner,storage=globalThis.localStorage){const whose=homeLotPlayer(owner),source=readLotSource(whose,storage);return source==='workshop'||(source==null&&currentHome(whose,storage)?.kind==='workshop')}
export function ensureReadyBlueprint(owner,storage=globalThis.localStorage){
 const whose=homeLotPlayer(owner);
 if(isWorkshopLot(whose,storage))return null;
 const old=activeBlueprint(whose,storage);if(valid(old))return old;
 if(old&&indexed.has(old.home)){return activateReadyBlueprint(whose,indexed.get(old.home),storage)}
 return activateReadyBlueprint(whose,indexed.get(whose==='tay'?'H02':'H01'),storage);
}
export function readyInteriorURL(owner,choice,mode='edit',live=true){
 const whose=homeLotPlayer(owner);if(!choice||!indexed.has(choice.home??choice.id))return null;
 return './blueprint-home.html?player='+whose+'&home='+encodeURIComponent(choice.home??choice.id)+'&mode='+encodeURIComponent(mode)+(live?'&scope=live':'')+'&v=interior-buy-1';
}
