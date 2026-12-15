// Sunpetal Market: three holiday stalls (Cocoa Chalet, Gingerbread Stall, Gift Stall) where the old event area was.
// It replaces the event area. It opens on December 1 and stays until Lunar New Year (the day before it is the last day),
// on the phone's own date. Each stall sells its own holiday pieces; what she buys is hers to keep all year.
// Positions are the market builder's proposed spots, in seabed-local metres (x east, z south), front of each stall = its +Z.
import * as T from './vendor/three.module.min.js';
import { FESTIVAL_OFFSET as OFF } from './world-terrain.js';

// Counter spots and blockers from the Winter Festival V4 README, in each stall's unrotated local x,z.
export const MARKET_STALLS=[
  {id:'cocoa',name:'Cocoa Chalet',x:-116+OFF.x,z:59+OFF.z,yaw:90,counter:[1.55,2.1],half:2.5,extra:[[-1,1,2.1,2.6],[-2.49,-1.69,1.64,2.22]]}, // bench, fireplace
  {id:'gingerbread',name:'Gingerbread Stall',x:-111+OFF.x,z:70+OFF.z,yaw:140,counter:[0,2.1],half:1.7,extra:[]},
  {id:'gift',name:'Gift Stall',x:-99+OFF.x,z:74+OFF.z,yaw:180,counter:[0,2.1],half:1.7,extra:[]}
];
// Lunar New Year (month, day) by year, from published calendars.
const LUNAR_NEW_YEAR={2026:[2,17],2027:[2,6],2028:[1,26],2029:[2,13],2030:[2,3],2031:[1,23],2032:[2,11],2033:[1,31],2034:[2,19],2035:[2,8],2036:[1,28]};
export function marketOpen(now=new Date()){
  const m=now.getMonth()+1,d=now.getDate(),y=now.getFullYear();
  if(m===12)return true;                                   // from December 1
  const ny=LUNAR_NEW_YEAR[y]||[2,1];
  return m<ny[0]||(m===ny[0]&&d<ny[1]);                     // until the day before Lunar New Year
}

const rot=(yaw,x,z)=>{const a=yaw*Math.PI/180;return [x*Math.cos(a)+z*Math.sin(a),-x*Math.sin(a)+z*Math.cos(a)];};
// Where she stands to shop: 1.9 m in front of the counter. World coordinates.
export function stallFront(s,frame){const [dx,dz]=rot(s.yaw,s.counter[0],s.counter[1]+.35);return {x:frame.x+s.x+dx,z:frame.z+s.z+dz};}
export function nearStall(id,player,frame){const s=MARKET_STALLS.find(s=>s.id===id);if(!s)return false;const f=stallFront(s,frame);return Math.hypot(player.x-f.x,player.z-f.z)<1.25;}
export function stallAt(player,frame){if(!marketOpen())return null;return MARKET_STALLS.find(s=>nearStall(s.id,player,frame))||null;}
// Solid boxes for the walker (stall body behind the counter, plus the Cocoa Chalet's bench), same shape as the hub's.
export function marketSolids(frame){
  if(!marketOpen())return [];
  const out=[];
  for(const s of MARKET_STALLS){
    const a=s.yaw*Math.PI/180,c=Math.cos(a),sn=Math.sin(a);
    out.push({x:frame.x+s.x,z:frame.z+s.z,c,s:sn,x0:-s.half,x1:s.half,z0:-1.5,z1:1.5,id:'market-'+s.id});
    for(const [x0,x1,z0,z1] of s.extra)out.push({x:frame.x+s.x,z:frame.z+s.z,c,s:sn,x0,x1,z0,z1,id:'market-'+s.id+'-extra'});
  }
  return out;
}
// The stalls themselves are drawn by the Winter Festival district model (festival.js).
