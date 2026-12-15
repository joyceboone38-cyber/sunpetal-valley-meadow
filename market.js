// Sunpetal Market: three holiday stalls (Cocoa Chalet, Gingerbread Stall, Gift Stall) where the old event area was.
// It replaces the event area. It opens on December 1 and stays until Lunar New Year (the day before it is the last day),
// on the phone's own date. Each stall sells its own holiday pieces; what she buys is hers to keep all year.
// Positions are the market builder's proposed spots, in seabed-local metres (x east, z south), front of each stall = its +Z.
import * as T from './vendor/three.module.min.js';

export const MARKET_STALLS=[
  {id:'cocoa',name:'Cocoa Chalet',file:'Cocoa_Chalet.glb',x:-116,z:59,yaw:90,half:2.78},
  {id:'gingerbread',name:'Gingerbread Stall',file:'Gingerbread_Stall.glb',x:-111,z:70,yaw:140,half:1.98},
  {id:'gift',name:'Gift Stall',file:'Gift_Stall.glb',x:-99,z:74,yaw:180,half:1.98}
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
export function stallFront(s,frame){const [dx,dz]=rot(s.yaw,0,1.9);return {x:frame.x+s.x+dx,z:frame.z+s.z+dz};}
export function nearStall(id,player,frame){const s=MARKET_STALLS.find(s=>s.id===id);if(!s)return false;const f=stallFront(s,frame);return Math.hypot(player.x-f.x,player.z-f.z)<2.4;}
export function stallAt(player,frame){if(!marketOpen())return null;return MARKET_STALLS.find(s=>nearStall(s.id,player,frame))||null;}
// Solid boxes for the walker (stall body behind the counter, plus the Cocoa Chalet's bench), same shape as the hub's.
export function marketSolids(frame){
  if(!marketOpen())return [];
  const out=[];
  for(const s of MARKET_STALLS){
    const a=s.yaw*Math.PI/180,c=Math.cos(a),sn=Math.sin(a);
    out.push({x:frame.x+s.x,z:frame.z+s.z,c,s:sn,x0:-s.half,x1:s.half,z0:-1.6,z1:1.35,id:'market-'+s.id});
    if(s.id==='cocoa')out.push({x:frame.x+s.x,z:frame.z+s.z,c,s:sn,x0:-1,x1:1,z0:2.1,z1:2.6,id:'market-bench'});
  }
  return out;
}
export function loadMarket(group,frame,load,floorAt){
  if(!marketOpen())return null;
  const root=new T.Group();root.name='Sunpetal Market';group.add(root);
  for(const s of MARKET_STALLS)load('./environment/market/'+s.file).then(({scene})=>{
    const m=scene.clone(true);m.name=s.name;
    m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    const wx=frame.x+s.x,wz=frame.z+s.z;
    m.position.set(wx,floorAt(wx,wz)-.05,wz);m.rotation.y=s.yaw*Math.PI/180;root.add(m);
  }).catch(e=>console.warn('market stall',s.file,e));
  return root;
}
