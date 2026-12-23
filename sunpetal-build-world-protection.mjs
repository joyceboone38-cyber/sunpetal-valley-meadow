// Build Mode uses canonical (seabed-local) metres, not compressed render coordinates.
// Reserve authored circulation and meaningful gameplay sites; ordinary ground is eligible.
import {inWorld,biomeAt,worldGround,worldWaterBlocks,PATHS,PATH_HALF,BRIDGES,BUS_ROUTE,FESTIVAL_POND,FESTIVAL_TREE_AT,riverAt,PONDS} from './world-terrain.js';
import {HUB,HUB_PADS,HUB_BRIDGES,HUB_SOLIDS} from './hub-layout.js';
import {hubTerrain,inHub} from './hub-world.js';
import {HUB_SHOPS} from './hub-shops.js';
import {cookoutReserved} from './biome-cookout-data.mjs';
import {NEIGHBOR_HOMES,neighborPoint} from './neighbor-homes.mjs';
import {TOWNIE_ROLES} from './sunpetal-townies.mjs';
import {COAST_WALK} from './sunpetal-compact-map.mjs';
import {BEACH_PIERS} from './sunpetal-beach-cluster.mjs';
import {SEA_ENTRY} from './sunpetal-sea-loop.mjs';
import {festivalCircles} from './festival.js';
import {BLOSSOMS} from './blossom-trees.mjs';
import {natureBlock,nearestWild} from './world-nature.js';
import {orchardBlock} from './orchard.js';

const labels={village:'plaza',plateau:'winter-festival',beach:'beach',snow:'snowy-mountain',desert:'sunstone-desert',forest:'forest',marsh:'willowfen-marsh',hills:'east-hills',meadow:'meadow'};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const baseGround=(x,z)=>inHub(x,z)?hubTerrain(x,z):worldGround(x,z);
export function worldBuildBiomeAt(x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z))return null;
 if(z>253&&baseGround(x,z)<-.62)return 'sea';
 return labels[biomeAt(x,z)]??'meadow';
}
function dist2(x,z,a,b){return (x-a)**2+(z-b)**2;}
function pathGap(pts,x,z,r){
 for(let i=1;i<pts.length;i++){
  const [ax,az]=pts[i-1],[bx,bz]=pts[i],dx=bx-ax,dz=bz-az;
  const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
  if(dist2(x,z,ax+t*dx,az+t*dz)<r*r)return true;
 }
 return false;
}
function boxGap(x,z,r,bx,bz,x0,x1,z0,z1,angle){
 const c=Math.cos(angle),s=Math.sin(angle),X=(x-bx)*c-(z-bz)*s,Z=(x-bx)*s+(z-bz)*c;
 return dist2(X,Z,clamp(X,x0,x1),clamp(Z,z0,z1))<r*r;
}
const routeKeep=Object.entries(HUB_SHOPS).map(([id,s])=>{
 const role=TOWNIE_ROLES[id],day=(role?.day??s.work).slice(0,2),porch=s.homeSpot.slice(0,2);
 return {anchors:[s.door,s.homeDoor,day,porch],corridors:[[porch,s.homeDoor],[s.door,s.work.slice(0,2)],...(role?.via?.length?[[day,...role.via,porch]]:[])]};
});
const neighborKeep=NEIGHBOR_HOMES.map(h=>({h,walk:h.path.map(([x,z])=>neighborPoint(h,x,z))}));
const roadGroups=[...PATHS.map(p=>({pts:p.pts,w:PATH_HALF+.45})),{pts:COAST_WALK,w:1.57}];
const dockApproach=[
 // Pier width varies across the head, rails and transition; its approach needs room to turn.
 ...BEACH_PIERS.map(p=>({x:p.x,z:p.z,yaw:p.yaw,x0:-p.sx*1.64,x1:p.sx*1.64,z0:-p.sz*6.0,z1:p.sz*3.2})),
 {x:38,z:276,yaw:0,x0:-2.9,x1:2.9,z0:-4.9,z1:4.9},
];
// Winter District authoring anchors offset exactly as festival.js loads it.
const festivalUse=[[-261,36,3.5],[-258.71,38.09,2.1],[-244,51,3.2],[-256,47,3.3],[-249,20,1.5],[-231.5,29,1.5]];
const festivalAisles=[[[-250,39],[-257,43],[-254,48],[-246,49]],[[-238,31],[-242,34],[-247,31],[-249,21]]];
const landmarkReserve=[
 [0,0,5.5,'Keep the Everlasting Bloom and its approach clear.'],
 [4.4,6.4,2.3,'Keep the caretaker’s meeting point clear.'],
 [0,49,3.35,'Keep the village gate and arrival clear.'],
 [-58,6.4,2.5,'Keep the home-area arrival point clear.'],
 [-61,6.4,2.4,'Keep the forest arrival point clear.'],
 [0,9,1.8,'Keep the plaza arrival point clear.'],
 [-6.5,10.3,2.5,'Keep the sunflower hearth and its approach clear.'],
 [-35,-60.4,5.2,'Keep the kitchen garden and its crop beds clear.'],
 [58.3,276.25,2.3,'Keep the tide-pool habitat clear.'],
 [62.9,278.05,2.7,'Keep the tide-pool habitat clear.'],
 [FESTIVAL_TREE_AT.x,FESTIVAL_TREE_AT.z,5.25,'Keep the Solstice Tree and festival gathering space clear.'],
];
/* Hub path occupancy from the real V17 paving + V18 walk meshes, 0.5 m cells.
   Reproducible with qa/placement-protection-mask.py. */
const roadMask=[[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[122,126],[122,126],[122,126],[122,126],[122,126],[122,126],[122,126,193,198],[122,126,193,198],[122,126,193,198],[122,126,193,198],[122,126,193,198],[122,126,193,198],[122,135,193,198],[104,141,193,198],[96,147,176,190,193,198],[94,159,161,198],[94,202],[93,208],[92,213],[91,215],[90,124,136,216],[89,108,141,218],[89,99,148,219],[89,97,150,220],[87,97,122,122,150,193,201,222],[87,96,121,128,151,193,208,222],[85,96,121,132,151,193,211,224],[85,95,121,136,151,193,212,226],[84,94,121,136,151,194,215,227],[84,93,115,116,120,136,151,194,216,228],[84,92,111,136,151,194,217,229],[84,91,107,136,151,194,218,229],[84,91,101,136,151,194,219,229],[84,92,99,135,151,195,199,201,221,229],[84,92,99,135,150,204,222,229],[85,92,99,135,150,209,221,229],[85,92,99,135,150,214,221,229],[85,92,99,135,145,216,221,229],[85,92,99,134,144,216,221,229],[85,92,99,134,143,216,221,228],[85,92,100,134,143,216,221,228],[85,92,100,134,142,215,221,228],[85,92,100,136,141,215,221,228],[85,93,101,215,221,228],[85,93,101,215,221,228],[86,93,101,215,221,228],[86,93,101,214,220,228],[86,94,101,214,220,228],[86,94,101,214,220,228],[86,94,102,214,220,227],[86,95,102,214,219,227],[87,96,103,213,219,227],[88,96,104,214,217,227],[89,97,103,227],[90,97,103,226],[90,98,101,225],[90,224],[91,223],[91,223],[92,222],[93,220],[93,220],[93,218],[94,218],[94,217],[94,217],[94,217],[94,217],[95,216],[94,216],[78,84,94,216],[78,216],[78,216],[78,217,229,233],[78,233],[78,233],[78,233],[78,233],[78,233],[78,233],[78,234],[77,234],[77,234],[77,234],[77,234],[77,234],[77,234],[77,234],[77,234],[79,234],[88,234],[90,234],[90,234],[89,234],[84,153,158,234],[76,150,162,235],[76,148,163,235],[76,147,164,235],[76,146,165,235],[76,145,166,234],[77,145,166,234],[77,144,167,234],[77,144,167,234],[77,144,167,234],[77,143,168,234],[77,143,168,234],[77,143,168,234],[77,143,168,234],[77,144,167,234],[77,144,167,234],[77,144,167,234],[78,145,166,234],[78,145,166,234],[78,146,165,233],[78,147,164,234],[77,148,163,234],[70,150,162,253],[63,153,158,254],[58,255],[57,255],[56,255],[56,255],[56,254],[56,253],[57,234],[58,64,76,229],[76,82,87,224],[77,82,93,220],[77,82,97,219],[77,83,103,219],[77,84,103,204,211,219],[76,86,105,203,212,219],[76,87,105,203,212,219],[75,91,105,203,212,219],[75,92,106,202,212,219],[75,79,84,96,106,202,212,219],[74,79,85,97,107,202,212,219],[73,78,88,97,108,201,212,219],[73,78,90,97,108,201,212,219],[73,78,92,97,108,201,212,219],[73,78,93,97,109,200,212,219],[73,78,93,97,110,200,212,219],[73,78,93,97,110,200,212,219],[73,78,93,97,111,199,212,219],[73,78,93,97,111,199,212,219],[73,78,93,97,111,199,212,219],[73,78,93,97,112,198,212,219],[73,79,92,97,113,198,212,219],[74,80,90,97,113,198,212,219],[74,82,89,97,113,198,212,219],[75,84,87,96,114,197,212,219],[78,93,129,183,212,219],[79,92,149,162,173,173,212,219],[81,91,150,161,212,219],[83,89,151,160,212,219],[152,160,212,219],[152,160,212,219],[157,159,212,219],[212,219],[212,219],[],[],[],[],[],[],[152,155],[151,159],[128,138,150,159],[115,144,150,159,212,219],[108,161,212,219],[103,188,191,199,212,219],[99,205,212,219],[95,208,211,219],[92,219],[91,219],[90,219],[90,219],[90,219],[89,219],[89,219],[89,220],[88,220],[88,220],[88,222],[87,222],[87,222],[87,223],[86,212,215,223],[86,211,216,224],[86,211,216,225],[86,212,217,226],[85,212,218,226],[85,93,97,212,219,227],[85,92,99,212,220,228],[85,92,102,213,220,228],[84,92,103,213,220,229],[84,91,105,213,221,229],[84,91,108,210,222,229],[84,91,111,208,223,229],[85,90,112,113,117,204,223,228],[86,89,118,202,224,227],[118,200],[118,197],[118,193],[119,193],[119,192],[119,192],[119,192],[119,192],[120,191],[131,181],[149,162],[150,161],[150,161],[151,160],[151,160],[151,160],[151,160],[151,160],[151,160],[151,160],[151,160],[151,160],[151,160],[152,159],[153,158],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[],[]];
export function isHubBuildRoad(x,z,r=.25){
 const x0=-78,z0=-70,k=.5,rb=r+.10;
 for(let row=Math.max(0,Math.floor((z-rb-z0)/k));row<=Math.min(roadMask.length-1,Math.floor((z+rb-z0)/k));row++){
  const spans=roadMask[row],zlo=z0+row*k;
  for(let i=0;i<spans.length;i+=2){
   const xmin=x0+spans[i]*k,xmax=x0+(spans[i+1]+1)*k;
   if(dist2(x,z,clamp(x,xmin,xmax),clamp(z,zlo,zlo+k))<=rb*rb)return true;
  }
 }
 return false;
}
function lakeEdge(x,z,r,xc,zc,rx,rz,pad){
 // Reserved ellipse, inflated conservatively by radius for the whole footprint.
 return ((x-xc)/(rx+pad+r))**2+((z-zc)/(rz+pad+r))**2<1;
}
const npcHints=(x,z,r)=>{
 if(Math.abs(Math.hypot(x,z)-8.2)<r+1.25)return true; // Elena's built-in loop
 return routeKeep.some(s=>s.anchors.some(([a,b])=>dist2(x,z,a,b)<(r+2)**2)||
  s.corridors.some(path=>pathGap(path,x,z,r+1.05)));
};
/**
 * Returns null for a valid static world location, or a short reason.
 * opts.terrainHeight samples canonical metres; opts.blocked/__runtimeBlocking can supply current
 * tree/resource/scene collision; opts.allowWater is for explicitly aquatic catalog objects.
 * Player-placed item overlap and stacking are separate checks in the editor.
 */
export function worldBuildPlacementReason(x,z,radius=.5,opts={}){
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(radius)||radius<0||radius>64)return 'This footprint cannot be placed.';
 const r=Math.max(.075,radius);
 if(!inWorld(x,z)||!inWorld(x+r,z+r)||!inWorld(x-r,z-r))return 'Stay inside the playable valley.';
 if(cookoutReserved(x,z,r))return 'Keep the existing cookout and seating clear.';
 for(const [a,b,v,reason] of landmarkReserve)if(dist2(x,z,a,b)<(v+r)**2)return reason;
 for(const {x:a,z:b,yaw} of BUS_ROUTE){
  if(dist2(x,z,a,b)<(r+3.3)**2||pathGap([[a,b],[a+Math.sin(yaw)*4.5,b+Math.cos(yaw)*4.5]],x,z,r+1.65))return 'Keep bus stops and their arrivals clear.';
 }
 if(pathGap([[SEA_ENTRY.x,SEA_ENTRY.z-5],[SEA_ENTRY.x,SEA_ENTRY.z+10]],x,z,r+2.0)||
    (z>307-r&&z<317+r&&x> -109-r&&x<149+r))return 'Keep the open-water travel lane clear.';
 for(const a of dockApproach)if(boxGap(x,z,r+.22,a.x,a.z,a.x0,a.x1,a.z0,a.z1,a.yaw))return 'Keep fishing piers and their approaches clear.';
 for(const b of BRIDGES)if(boxGap(x,z,r+.65,b.x,b.z,-b.width,b.width,-b.half-1.9,b.half+1.9,b.yaw))return 'Keep bridges and their approaches clear.';
 for(const [a,b,half,wide,yaw] of HUB_BRIDGES)if(boxGap(x,z,r+.65,a,b,-wide,wide,-half-1.9,half+1.9,yaw))return 'Keep bridges and their approaches clear.';
 if(roadGroups.some(a=>pathGap(a.pts,x,z,r+a.w))||isHubBuildRoad(x,z,r+.38))return 'Keep established roads and walkways clear.';
 if(npcHints(x,z,r))return 'Keep a townie’s doorway or walking route clear.';
 const home=HUB_PADS.home;
 if(boxGap(x,z,r+.55,home.c[0],home.c[1],-home.half[0],home.half[0],-home.half[1],home.half[1]+2.9,0))return 'Keep the player home and its entrance clear.';
 for(const {h,walk} of neighborKeep){
  if(pathGap(walk,x,z,r+1.15)||h.walls.some(([x0,x1,z0,z1])=>boxGap(x,z,r+.45,h.x,h.z,x0*h.scale,x1*h.scale,z0*h.scale,z1*h.scale,h.yaw)))return 'Keep neighbor homes and entry paths clear.';
 }
 for(const [a,b,w,l,yaw] of HUB_SOLIDS){
  if(Math.abs(x-a)>r+w+l+1||Math.abs(z-b)>r+w+l+1)continue;
  if(boxGap(x,z,r+.22,a,b,-w,w,-l,l,yaw))return 'This overlaps an existing structure.';
 }
 if(festivalUse.some(([a,b,w])=>dist2(x,z,a,b)<(r+w)**2)||festivalCircles().some(([a,b,w])=>dist2(x,z,a,b)<(r+w+.34)**2)||festivalAisles.some(p=>pathGap(p,x,z,r+1.25)))return 'Keep festival stalls, paths, and gathering spots clear.';
 if(BLOSSOMS.some(a=>dist2(x,z,a.x,a.z)<(r+1.30)**2))return 'Keep the existing blossom tree clear.';
 if(lakeEdge(x,z,r,FESTIVAL_POND.x,FESTIVAL_POND.z,FESTIVAL_POND.rx,FESTIVAL_POND.rz,1.4))return 'Keep the skating pond clear.';
 for(const [a,b,rx,rz] of PONDS)if(lakeEdge(x,z,r,a,b,rx,rz,1.05))return 'Keep pond habitat and casting space clear.';
 const rv=riverAt(x,z);
 if(rv&&rv.d<rv.r.hw+r+1.08)return 'Keep the riverbank and casting space clear.';
 if(inHub(x,z)&&hubTerrain(x,z)<HUB.waterY+.08)return 'Keep the village stream clear.';
 const ground=opts.terrainHeight??baseGround;
 const mid=ground(x,z), ring=Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return [x+Math.cos(a)*r,z+Math.sin(a)*r];});
 const samples=[mid,...ring.map(([xx,zz])=>ground(xx,zz))];
 if(samples.some(n=>!Number.isFinite(n)))return 'Wait for the terrain to load.';
 const wet=(xx,zz,h)=>inHub(xx,zz)?h<HUB.waterY+.04:worldWaterBlocks(xx,zz,h)||(zz>250&&h<-.62);
 const flags=[wet(x,z,mid),...ring.map(([xx,zz],i)=>wet(xx,zz,samples[i+1]))];
 if(opts.waterEdge){
  // An anchored coastal pier spans real land and fishable seawater, not merely
  // a wet-looking tile. Reserve existing piers and travel before this exception.
  if(z<253||!flags.some(v=>!v)||!flags.some(Boolean)||!samples.some((h,i)=>flags[i]&&h<-.9))return 'A fishing pier must reach from the shore into fishable seawater.';
  const land=samples.filter((h,i)=>!flags[i]);
  if(Math.max(...land)-Math.min(...land)>.57||Math.max(...samples)-Math.min(...samples)>Math.max(1.18,Math.min(2.2,r*.54)))return 'Choose a gentler stretch of shoreline for the pier.';
 }else{
  if(flags.some(Boolean)&&(!opts.allowWater||z<253||flags.some(v=>!v)))return 'Choose dry ground or use an aquatic item in open sea.';
  if(opts.waterOnly&&!flags.every(Boolean))return 'This item needs open seawater.';
  if(!flags[0]&&!opts.onSurface&&Math.max(...samples)-Math.min(...samples)>Math.min(1.25,Math.max(.27,r*.52)))return 'The ground here is too steep.';
 }
 if(natureBlock(x,z,r+.35)||orchardBlock(x,z,r+.8)||nearestWild(x,z,r+1))return 'Keep existing trees and gathering spots clear.';
 const blocked=opts.blocked??opts.__runtimeBlocking;
 if(typeof blocked==='function'){
  const why=blocked(x,z,r);
  if(why)return typeof why==='string'?why:'Keep the existing world object or resource clear.';
 }
 return null;
}
