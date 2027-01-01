import {ensureReadyBlueprint,readyInteriorURL,isWorkshopLot} from './ready-blueprints.mjs?v=interior-buy-1';
import {homeLotPlayer,customWorkshopURL,readyHomesURL,homeLotName} from './home-navigation.mjs?v=interior-buy-1';
// Resolve the active residence without resetting the lot, inventory or world.
export function actualHomeEditURL(owner,storage=globalThis.localStorage){
 const who=homeLotPlayer(owner),active=ensureReadyBlueprint(who,storage);
 if(active)return readyInteriorURL(who,active,'edit',true);
 if(isWorkshopLot(who,storage))return customWorkshopURL(who);
 return null;
}
export function openActiveInterior({owner,locationObject=globalThis.location,storage=globalThis.localStorage}={}){const target=actualHomeEditURL(owner,storage);if(!target)return false;locationObject.assign(target);return true}
if(typeof document!=='undefined'&&document.body?.dataset.actualHomeEdit==='true'){
 const owner=homeLotPlayer(new URLSearchParams(location.search).get('player')??undefined),target=actualHomeEditURL(owner);
 document.getElementById('catalog').href=readyHomesURL(owner);
 if(target){document.getElementById('message').textContent='Opening '+homeLotName(owner)+'’s current home interior…';location.replace(target)}
 else document.getElementById('message').textContent='Could not open the active house. Please open Premade Homes to choose a house.';
}
