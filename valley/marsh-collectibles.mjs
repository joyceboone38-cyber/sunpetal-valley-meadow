// Reuse live Sunpetal species IDs and approved animal/plant assets. This module
// adds review-only catch nodes to the marsh, not to production inventory.
import {worldGround,worldWaterBlocks} from './world-terrain.js';
import {marshDocks,marshPathClearance} from './marsh-layout.mjs';
export const MARSH_FIND_TYPES={
 cattail:{label:'Cattail stalks',model:'CatTail_1',count:2,scale:1,r:.4,fit:.64,verb:'Gather',previewOnly:true},
 waterlily:{label:'Water lilies',model:'Water_Lily_Blossom_1',count:1,scale:3.1,r:.5,verb:'Gather',previewOnly:true},
 frog:{label:'Frogs',model:'Frog_1',count:1,scale:1.45,r:.4,verb:'Catch',previewOnly:true},
 dragonfly:{label:'Dragonflies',model:'Dragonfly',count:1,scale:1,r:.45,fit:.42,verb:'Catch',day:true,previewOnly:true},
 firefly:{label:'Fireflies',model:'Firefly',count:1,scale:1,r:.35,fit:.22,verb:'Catch',night:true,previewOnly:true},
 carp:{label:'Carp',model:'common_carp',count:1,fish:true},catfish:{label:'Catfish',model:'catfish',count:1,fish:true},
 goldfish:{label:'Fancy goldfish',model:'fancy_goldfish',count:1,fish:true},bluegill:{label:'Bluegill',model:'bluegill',count:1,fish:true},goldkoi:{label:'Golden koi',model:'koi',count:1,fish:true,night:true}
};
export function available(spec,night){return (!spec.night||night)&&(!spec.day||!night)}
export function appendMarshFinds(f){
  const result=f.resources,claimed=new Set(),reeds=Object.entries(f.records).filter(([k])=>k.startsWith('CatTail')).flatMap(([k,rows])=>rows.map(r=>({k,r})));
  const clear=(x,z,r=.65)=>!result.some(n=>Math.hypot(x-n.x,z-n.z)<r+1.0)&&!marshDocks.some(d=>Math.abs(x-d.x)<2+r&&z>Math.min(d.start,d.end)-1&&z<Math.max(d.start,d.end)+1);
  function add(type,d,x,z,y,scale,model){result.push({id:'marsh-'+type+'-'+result.length,type,area:d.name,x,z,y,scale,yaw:(result.length*2.399)%6.28,ready:true,model});}
  for(const [i,d] of marshDocks.entries()){
    const rs=reeds.filter(({r:[x,z]})=>Math.hypot((x-d.x)/d.rx,(z-d.z)/d.rz)<1.48&&worldGround(x,z)>-.25&&!worldWaterBlocks(x,z,worldGround(x,z))&&marshPathClearance(x,z)>.6).sort((a,b)=>Math.hypot(a.r[0]-d.x,a.r[1]-d.start)-Math.hypot(b.r[0]-d.x,b.r[1]-d.start));
    const put=(type,qty,alt=0)=>{let made=0;for(const {k,r} of rs){if(made>=qty)break;let [x,z]=r;if(claimed.has(r)||!clear(x,z))continue;
      add(type,d,x,z,worldGround(x,z)+alt,MARSH_FIND_TYPES[type].scale,type==='cattail'?k:type==='frog'?'Frog_'+(1+(i+made)%3):undefined);claimed.add(r);made++;
    }};
    put('cattail',4);put('frog',2);put('dragonfly',3,.72);put('firefly',3,1.02);
    // Reachable floating flowers in the shallow fringe; no lily in a dock lane.
    for(let k=0,made=0;k<120&&made<3;k++){
      let a=k*2.399+i*.31,rr=1.03+(k%6)*.027,x=d.x+Math.cos(a)*d.rx*rr,z=d.z+Math.sin(a)*d.rz*rr,h=worldGround(x,z);
      if(h>-.30||h<-.72||!clear(x,z,1)||!Array.from({length:8},(_,j)=>j*.785).some(b=>worldGround(x+Math.cos(b)*2.0,z+Math.sin(b)*2.0)>-.23))continue;
      add('waterlily',d,x,z,-.255,3.1);made++;
    }
  }
  for(const k of ['CatTail_1','CatTail_2'])f.records[k]=f.records[k].filter(r=>!claimed.has(r));
  return result;
}
const fishQueues={'Lily pond':['carp','bluegill','catfish'],'Carp pool':['carp','carp','catfish'],'Dragonfly pond':['bluegill','carp','catfish'],'Goldfish pond':['goldfish','goldfish','bluegill'],'Evening koi pond':['carp','catfish','goldfish']};
export function createFishingState(){return Object.fromEntries(Object.entries(fishQueues).map(([area,queue])=>[area,{queue:[...queue],caught:[],rareCaught:false}]))}
export function nextFish(state,area,night){let s=state[area];if(!s)return null;if(area==='Evening koi pond'&&night&&!s.rareCaught)return 'goldkoi';return s.queue[s.caught.length]??null}
export function reelFish(state,area,night,bag){const type=nextFish(state,area,night);if(!type)return null;if(type==='goldkoi')state[area].rareCaught=true;else state[area].caught.push(type);bag[type]=(bag[type]??0)+1;return type}
