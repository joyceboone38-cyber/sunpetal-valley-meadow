import {worldWaterBlocks,bridgeTop,areaName,FESTIVAL_POND} from './world-terrain.js';
import {iceAcceleration,onRink,rinkFixtures,rinkEntry,rinkArrival} from './winter-rink.mjs';
export const mountainGate=Object.freeze({x:FESTIVAL_POND.x+5.25,z:FESTIVAL_POND.z+24.5});
export const mountainArrival=Object.freeze({x:mountainGate.x-1.25,z:mountainGate.z+3.5});
export const makeExplorer=(point=mountainArrival)=>({x:point.x,z:point.z,vx:0,vz:0,yaw:Math.PI});
export const surfaceAt=(zone,x,z)=>onRink(x,z)?FESTIVAL_POND.ice:(bridgeTop(x,z)??zone.groundAt(x,z));
export const onFestivalGate=(x,z)=>Math.hypot(x-mountainGate.x,z-mountainGate.z)<=5.3;
export const locationLabel=(x,z)=>onRink(x,z)?'Lantern Ice Rink':areaName(x,z)==='Winter Festival'?'Winter Festival':'Snowy Mountain';
export const rinkLaunch=()=>makeExplorer(rinkArrival);
export const nearSkate=(x,z)=>Math.hypot(x-rinkEntry.x,z-rinkEntry.z)<3.4&&!onRink(x,z);
function valid(zone,x,z,lowest){
 if(!zone.walkable(x,z)||worldWaterBlocks(x,z,zone.groundAt(x,z))||Math.abs(surfaceAt(zone,x,z)-lowest)>.72)return false;
 if(rinkFixtures.some(([a,b,r])=>(x-a)**2+(z-b)**2<(r+.29)**2))return false;
 return ![-1.36,1.36].some(a=>(x-mountainGate.x-a)**2+(z-mountainGate.z-.22)**2<.55**2);
}
export function updateExplorer(p,zone,x,z,action,dt){
 const skating=onRink(p.x,p.z),braking=skating&&action;if(braking)x=z=0;
 const strength=Math.hypot(x,z)||1,pace=Math.min(1,strength),response=1-Math.exp(-dt*(skating?iceAcceleration(x||z,braking):x||z?9:6));
 const max=pace*(skating?5.1:action?8.6:4.2)/strength;
 p.vx+=(x*max-p.vx)*response;p.vz+=(z*max-p.vz)*response;
 const floor=surfaceAt(zone,p.x,p.z),nx=p.x+p.vx*dt,nz=p.z+p.vz*dt;
 if(valid(zone,nx,nz,floor)){p.x=nx;p.z=nz}
 else {
  if(valid(zone,nx,p.z,floor))p.x=nx;else p.vx=0;
  if(valid(zone,p.x,nz,floor))p.z=nz;else p.vz=0;
 }
 if(Math.hypot(p.vx,p.vz)>.09)p.yaw=Math.atan2(p.vx,p.vz);
 return p;
}
