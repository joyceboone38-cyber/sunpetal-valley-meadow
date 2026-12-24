// Player profiles and existing home-lot storage use different Taylor keys.
// Resolve explicitly so wardrobe outfit choice never redirects Joy's build to Taylor's lot.
import {readTravelState} from './world-travel.mjs?v=compact-hud-1';
export function homeLotPlayer(value=readTravelState().player){
 if(value==='tay'||value==='taylor')return 'tay';
 if(value==='joy')return 'joy';
 const active=readTravelState().player;return active==='taylor'?'tay':'joy';
}
export const homeLotName=value=>homeLotPlayer(value)==='tay'?'Taylor':'Joy';
export const homeBuildURL=value=>'./home-build.html?player='+homeLotPlayer(value)+'&v=placed-homes-1';
export const readyHomesURL=value=>'./player-homes.html?player='+homeLotPlayer(value)+'&v=placed-homes-1';
