// Coastal swim loop (use ?sea=off to disable). Existing deep-water, pier and scooter rules
// stay untouched until the player deliberately starts a coastal swim.
export const SEA_LOOP = typeof location!=='undefined'&&new URLSearchParams(location.search).get('sea')!=='off';
export const SEA_ENTRY = Object.freeze({x:38,z:278,heading:0});
const WEST=-108,EAST=148,FAR=339,LANE=313;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const coastalSwimBand=(x,z)=>x>WEST-12&&x<EAST+12&&z>=274&&z<=FAR+13;
export const nearSeaEntry=(x,z)=>Math.hypot(x-SEA_ENTRY.x,z-SEA_ENTRY.z)<1.55;
// Start/end stay in unmistakable open ocean; never test a dock deck or an inland pond.
export function offshoreCrossing(before,after,vx,vz){
 if(before.z<308||after.z<308)return null;
 if(vx>.35&&before.x<EAST&&after.x>=EAST)
  return {edge:'east',x:WEST+9,z:clamp(after.z,LANE-2,FAR-6),vx,vz};
 if(vx<-.35&&before.x>WEST&&after.x<=WEST)
  return {edge:'west',x:EAST-9,z:clamp(after.z,LANE-2,FAR-6),vx,vz};
 if(vz>.35&&before.z<FAR&&after.z>=FAR){
  const east=after.x<20;
  return {edge:'offshore',x:east?112:-72,z:LANE,vx:east?-1.15:1.15,vz:-2.3};
 }
 return null;
}
export function makeSeaMist(){
 const plate=document.createElement('div');plate.className='sv-sea-mist';plate.hidden=true;plate.setAttribute('aria-hidden','true');
 document.body.append(plate);
 return opacity=>{plate.hidden=opacity<=0;plate.style.opacity=String(opacity);};
}
