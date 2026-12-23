// Where she can fish on the biome map: the village river, the mountain, ridge and east rivers, the Willowfen marsh ponds
// and the sea off the south beach. Each spot says what kind of water it is (river, pond or sea) and where its surface is,
// so the bobber, ripples and fish shadow sit on that water and the catch comes from that water's own list.
// Seabed-local metres, the same as world-terrain.js.
import { HUB } from './hub-layout.js';
import { hubTerrain, inHub } from './hub-world.js';
import { riverAt, worldGround, bridgeTop, PONDS } from './world-terrain.js';
import {beachPierFloor} from './sunpetal-beach-cluster.mjs';

const SEA_Y=-.6, POND_Y=-.3;
let placedDeckAt=null;
export function setWorldBuildFishingDeck(fn){placedDeckAt=fn;}
const DEEP=.3;   // the bobber needs at least this much water under it

// The water at a point, or null. Bridges count as dry: she can fish off one, but never into the planks.
export function fishWaterAt(x,z,ignoreBuildDeck=false){
  if(inHub(x,z)){
    // her hub river (water level HUB.waterY); the hub's two footbridges are over it
    const g=hubTerrain(x,z);
    return HUB.waterY-g>DEEP?{kind:'river',y:HUB.waterY}:null;
  }
  if(bridgeTop(x,z)!==null||beachPierFloor(x,z)!==null||(!ignoreBuildDeck&&placedDeckAt?.(x,z)!=null))return null;
  const rv=riverAt(x,z);
  if(rv&&rv.d<rv.r.hw-.2&&rv.lv-worldGround(x,z)>DEEP)return {kind:'river',y:rv.lv};
  for(const [px,pz,rx,rz] of PONDS)if(Math.hypot((x-px)/rx,(z-pz)/rz)<.9)return POND_Y-worldGround(x,z)>DEEP?{kind:'pond',y:POND_Y}:null;
  if(z>230&&SEA_Y-worldGround(x,z)>DEEP)return {kind:'sea',y:SEA_Y};
  return null;
}
// Standing in deep water already (swimming), she cannot cast.
function standingInWater(x,z){
  if(placedDeckAt?.(x,z)!=null)return false;
  if(inHub(x,z))return false;
  const w=fishWaterAt(x,z);return Boolean(w)&&w.y-worldGround(x,z)>.55;
}

// The spot her line lands when she faces the water: the first open water ahead (or a little to either side),
// then a little further out so the bank or a bridge does not hide the bobber. Same reach as before (about 2 to 7 m).
export function biomeFishingTarget(px,pz,heading){
  if(standingInWater(px,pz))return null;
  const open=(x,z,k)=>{const w=fishWaterAt(x,z);return w&&w.kind===k?w:null;};
  for(const da of [0,.6,-.6,1.2,-1.2,1.75,-1.75]){
    const a=heading+da;
    for(let d=1.6;d<=5.6;d+=.5){
      const x=px+Math.sin(a)*d,z=pz+Math.cos(a)*d,w=fishWaterAt(x,z);
      if(!w)continue;
      let ex=x,ez=z,ey=w.y;
      for(const extra of [1.8,1.4,1,.6]){
        const xx=px+Math.sin(a)*(d+extra),zz=pz+Math.cos(a)*(d+extra),ww=open(xx,zz,w.kind);
        if(ww&&open(xx+.7,zz,w.kind)&&open(xx-.7,zz,w.kind)&&open(xx,zz+.7,w.kind)&&open(xx,zz-.7,w.kind)){ex=xx;ez=zz;ey=ww.y;break;}
      }
      return {x:ex,z:ez,y:ey,kind:w.kind};
    }
  }
  return null;
}
