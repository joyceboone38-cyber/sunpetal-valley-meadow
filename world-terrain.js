// Sunpetal biome map (Joyce approved the draft, Dec 14): about 800 m across, the Hub V18 village in the middle.
// West: snowy mountain (peaks near 60 m) with the Winter Festival on a level plateau 16 m up its lower slope.
// North: a low ridge, then the Sunstone desert. South: Willowfen marsh, the forest to the south-west, beach and sea.
// East: open hills for a future biome. A river comes off the mountain into the village river, which runs east to the sea;
// a stream comes off the ridge. Dirt paths link the village to each biome, with wooden bridges where they cross water.
// Ground shape and colours only for now; each biome's own models come later. Seabed-local metres, x east, z south.
import { HUB } from './hub-layout.js';
import {cookoutTerrainPad,cookoutReserved,COOKOUT_BUS_STOPS,COOKOUT_TRANSIT} from './biome-cookout-data.mjs';

export const WORLD_HALF=400;
export const PLATEAU={x:-257,z:22,hx:42,hz:55,y:16,fall:40};   // the Winter Festival plateau
export const FESTIVAL_OFFSET={x:-145,z:-23,y:PLATEAU.y};          // moves the V4 district (built around -100,58) onto it
// The skating pond (V4 district pond at -122,22 moved by the offset): ground sits just under the ice, she skates on the ice.
export const FESTIVAL_POND={x:-122+FESTIVAL_OFFSET.x,z:22+FESTIVAL_OFFSET.z,rx:11,rz:22,ice:PLATEAU.y-.17};
export const FESTIVAL_TREE_AT={x:-100+FESTIVAL_OFFSET.x,z:58+FESTIVAL_OFFSET.z};
export const onFestivalPond=(x,z)=>Math.hypot((x-FESTIVAL_POND.x)/FESTIVAL_POND.rx,(z-FESTIVAL_POND.z)/FESTIVAL_POND.rz)<.97;

// ---- small helpers ----
const smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s);};
function vnoise(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
  return lerp(lerp(hash(xi,zi),hash(xi+1,zi),u),lerp(hash(xi,zi+1),hash(xi+1,zi+1),u),v)*2-1;}
const fbm=(x,z,o=4)=>{let a=0,f=1,w=.5;for(let i=0;i<o;i++){a+=vnoise(x*f,z*f)*w;f*=2.03;w*=.5;}return a;};
function segDist(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1;const t=Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/l));return [Math.hypot(px-ax-dx*t,pz-az-dz*t),t];}
// distance to a polyline, plus how far along it (0..1 by length)
function polyDist(px,pz,pts){let best=1e9,at=0,acc=0,total=0;const lens=[];
  for(let i=0;i<pts.length-1;i++){const l=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);lens.push(l);total+=l;}
  for(let i=0;i<pts.length-1;i++){const [d,t]=segDist(px,pz,pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1]);if(d<best){best=d;at=(acc+t*lens[i])/total;}acc+=lens[i];}
  return [best,at,total];}
// nearest point as segment index + fraction (river levels are given per point)
function polySeg(px,pz,pts){let best=1e9,bi=0,bt=0;for(let i=0;i<pts.length-1;i++){const [d,t]=segDist(px,pz,pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1]);if(d<best){best=d;bi=i;bt=t;}}return [best,bi,bt];}
function inPoly(x,z,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,zi]=poly[i],[xj,zj]=poly[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c;}return c;}
function polyEdge(x,z,poly){let d=1e9;for(let i=0,j=poly.length-1;i<poly.length;j=i++)d=Math.min(d,segDist(x,z,poly[j][0],poly[j][1],poly[i][0],poly[i][1])[0]);return d;}
// 0 outside, 1 well inside, soft over `feather` metres
const region=(x,z,poly,feather)=>{const d=polyEdge(x,z,poly);return inPoly(x,z,poly)?smooth(0,feather,d)*.5+.5:.5-smooth(0,feather,d)*.5;};

// ---- the map ----
const PEAKS=[[-345,-150,58,85],[-330,-40,46,70],[-372,55,38,60],[-290,-215,34,65],[-385,-260,40,70],[-300,110,22,55]];
const WINTER=[[-400,-270],[-245,-255],[-170,-150],[-160,-40],[-185,90],[-255,125],[-400,145]];
const DESERT=[[-330,-400],[170,-400],[170,-210],[60,-170],[-150,-185],[-330,-210]];
const FOREST=[[-262,132],[-150,100],[-120,150],[-110,240],[-200,262],[-400,268],[-400,152]];
const MARSH=[[-110,120],[120,115],[170,170],[140,245],[-100,255],[-120,190]];
const RIDGE={z0:-150,z1:-112,x0:-150,x1:150,h:7,gapX:-68,gapW:12};
export const PONDS=[[-40,160,15,9],[30,190,13,8],[90,150,12,9],[-80,215,14,8],[60,225,12,7]];   // x,z,rx,rz in the marsh
// rivers: points, half width, water level at each point
export const RIVERS=[
  {id:'mountain',pts:[[-322,-142],[-262,-96],[-206,-52],[-174,-6],[-150,22],[-112,30],[-76,28]],hw:4.2,lv:[24,13,6.5,2.2,.4,-.3,-.42],depth:1.1},
  {id:'east',pts:[[76,28],[120,40],[160,90],[185,170],[200,255],[205,320]],hw:4.4,lv:[-.42,-.45,-.5,-.55,-.58,-.6],depth:1.1},
  {id:'ridge',pts:[[-120,-112],[-112,-60],[-106,-15],[-104,10],[-108,29]],hw:2,lv:[5.5,3,1.2,.2,-.3],depth:.8}
];
export const PATHS=[
  {id:'festival',pts:[[-48,8],[-70,7],[-90,6],[-112,3],[-135,2],[-150,2],[-168,4],[-185,9],[-198,30],[-186,52],[-200,70],[-220,58]]},
  {id:'forest',pts:[[-135,2],[-138,28],[-145,60],[-160,100],[-190,150]]},
  {id:'desert',pts:[[-34,-38],[-48,-55],[-62,-82],[-68,-112],[-72,-150],[-82,-180],[-90,-205]]},
  {id:'marsh',pts:[[0,58],[0,76],[0,95],[-6,118],[-12,145],[-20,172]]},
  {id:'east',pts:[[48,7],[76,8],[110,12],[145,15],[185,20]]},
  ...COOKOUT_TRANSIT.map(a=>({id:'picnic-'+a.site,pts:a.pts}))
];
export const PATH_HALF=1.35;

// Bus stops: one in the village by the south gate, and one at the end of each dirt path, set just north of it with the
// shelter's open front facing south, toward the path and toward the game camera (which always looks north), so you
// arrive in view in front of it. Each sits on a small level pad so the shelter floor is flush with the ground.
export const BUS_ROUTE=[
  {id:'village',name:'Sunpetal Village',x:8,z:54,yaw:-Math.PI/2,inHub:true},
  {id:'festival',name:'Winter Festival',x:-224,z:52,yaw:0},
  {id:'desert',name:'Sunstone Desert',x:-90,z:-212,yaw:0},
  {id:'forest',name:'Forest Path',x:-197,z:143,yaw:0},
  {id:'marsh',name:'Willowfen Marsh',x:-27,z:167,yaw:0},
  {id:'east',name:'East Hills',x:185,z:13,yaw:0},
  ...COOKOUT_BUS_STOPS
];
const STOP_PAD=3.6,STOP_BLEND=8;
function stopPad(x,z,h){
  for(const st of BUS_ROUTE){if(st.inHub)continue;const d=Math.hypot(x-st.x,z-st.z);if(d>STOP_PAD+STOP_BLEND)continue;
    st.padY??=groundNoPad(st.x,st.z);h=lerp(st.padY,h,smooth(STOP_PAD,STOP_PAD+STOP_BLEND,d));}
  return h;
}

function baseHeight(x,z){
  // meadow: gentle rolls
  let h=Math.max(.25,.9+fbm(x*.012+3,z*.012-7)*1.6+fbm(x*.05,z*.05,2)*.3);   // dry meadow: never dips to water level
  // mountain
  let m=0;for(const [px,pz,ph,pr] of PEAKS){const d=Math.hypot(x-px,z-pz)/pr;m+=ph*Math.exp(-d*d*1.6);}
  const rough=1+fbm(x*.03-11,z*.03+5)*.35;m*=rough;
  h+=m;
  // low ridge between the village and the desert, with a pass for the path
  {const inZ=smooth(RIDGE.z0-25,RIDGE.z0,z)*(1-smooth(RIDGE.z1,RIDGE.z1+25,z)),inX=smooth(RIDGE.x0-30,RIDGE.x0,x)*(1-smooth(RIDGE.x1,RIDGE.x1+30,x));
   const gap=1-.85*(1-smooth(RIDGE.gapW*.4,RIDGE.gapW,Math.abs(x-RIDGE.gapX)));
   h+=RIDGE.h*inZ*inX*gap*(1+fbm(x*.04,z*.04)*.4);}
  // desert dunes
  {const d=region(x,z,DESERT,30);if(d>0)h=lerp(h,2.5+Math.sin(x*.09+z*.03)*1.4+fbm(x*.02,z*.02)*2.5,d);}
  // marsh: low and flat, with ponds
  {const mk=region(x,z,MARSH,25);if(mk>0)h=lerp(h,.15+fbm(x*.04,z*.04)*.35,mk);
   for(const [px,pz,rx,rz] of PONDS){const r=Math.hypot((x-px)/rx,(z-pz)/rz);if(r<1.4)h=Math.min(h,lerp(-1.1,h,smooth(.55,1.4,r)));}}
  // forest floor: soft hummocks
  {const f=region(x,z,FOREST,30);if(f>0)h+=f*fbm(x*.03+40,z*.03)*1.6;}
  // beach then sea along the south
  {const shore=258+fbm(x*.01,3)*10;if(z>shore-30)h=lerp(h,lerp(.7,-.3,smooth(shore-10,shore+18,z)),smooth(shore-30,shore-8,z));
   if(z>shore+18)h=lerp(-.3,-5,smooth(shore+18,shore+70,z));}
  // the festival plateau
  {const dx=Math.max(0,Math.abs(x-PLATEAU.x)-PLATEAU.hx),dz=Math.max(0,Math.abs(z-PLATEAU.z)-PLATEAU.hz),d=Math.hypot(dx,dz);
   h=lerp(PLATEAU.y,h,smooth(0,PLATEAU.fall,d));}
  {const r=Math.hypot((x-FESTIVAL_POND.x)/FESTIVAL_POND.rx,(z-FESTIVAL_POND.z)/FESTIVAL_POND.rz);if(r<1.12)h=lerp(PLATEAU.y-.32,h,smooth(.96,1.12,r));}
  // keep the whole valley floor near the village level close to the hub's edge heights
  return h;
}

// Path profiles: terrain sampled along each path then smoothed, so climbs stay gentle; cut and fill the ground under them.
const profiles=PATHS.map(p=>{
  const pts=p.pts,samples=[];let total=0;const lens=[];
  for(let i=0;i<pts.length-1;i++){const l=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);lens.push(l);total+=l;}
  const n=Math.max(2,Math.round(total));
  for(let k=0;k<=n;k++){let s=k/n*total,i=0;while(i<lens.length-1&&s>lens[i]){s-=lens[i];i++;}const t=Math.min(1,s/lens[i]);
    const x=lerp(pts[i][0],pts[i+1][0],t),z=lerp(pts[i][1],pts[i+1][1],t);samples.push(Math.max(baseHeight(x,z),-.2));}
  for(let pass=0;pass<4;pass++){const c=samples.slice();for(let k=0;k<samples.length;k++){let a=0,w=0;for(let j=-9;j<=9;j++){const q=c[Math.min(c.length-1,Math.max(0,k+j))];a+=q;w++;}samples[k]=a/w;}}
  return {...p,samples,total};
});
function pathHeight(x,z){
  let best=null;
  for(const p of profiles){const [d,at]=polyDist(x,z,p.pts);if(d<PATH_HALF+3.5&&(!best||d<best.d))best={d,y:p.samples[Math.round(at*(p.samples.length-1))]};}
  return best;
}
// Water: rivers (level and depth), marsh ponds, the sea.
// Water level along each river, every 2 m: the planned level, but never above the land beside it,
// only ever falling downstream, and smoothed, so the water always sits inside its banks.
const LEVEL_STEP=2;
function riverTable(r){
  if(r.table)return r.table;
  const lens=[];let total=0;for(let i=0;i<r.pts.length-1;i++){const l=Math.hypot(r.pts[i+1][0]-r.pts[i][0],r.pts[i+1][1]-r.pts[i][1]);lens.push(l);total+=l;}
  const n=Math.ceil(total/LEVEL_STEP)+1,raw=new Float32Array(n);
  for(let k=0;k<n;k++){let s=Math.min(total,k*LEVEL_STEP),i=0;while(i<lens.length-1&&s>lens[i]){s-=lens[i];i++;}
    const t=Math.min(1,s/lens[i]),[ax,az]=r.pts[i],[bx,bz]=r.pts[i+1],x=ax+(bx-ax)*t,z=az+(bz-az)*t;
    let dx=bx-ax,dz=bz-az;const l=Math.hypot(dx,dz);dx/=l;dz/=l;
    let low=baseHeight(x,z);for(const sd of [-1,1])for(const w of [r.hw+1,r.hw+2.5])low=Math.min(low,baseHeight(x-dz*sd*w,z+dx*sd*w));
    raw[k]=Math.min(lerp(r.lv[i],r.lv[i+1],t),low-.35);}
  for(let k=1;k<n;k++)raw[k]=Math.min(raw[k],raw[k-1]);           // never runs uphill
  const out=new Float32Array(n);
  for(let k=0;k<n;k++){let a=0,c=0;for(let j=Math.max(0,k-6);j<=Math.min(n-1,k+6);j++){a+=raw[j];c++;}out[k]=Math.min(raw[k],a/c);}
  for(let k=1;k<n;k++)out[k]=Math.min(out[k],out[k-1]);
  return r.table={out,total};
}
export function riverLevel(r,s){const {out,total}=riverTable(r),f=Math.max(0,Math.min(total,s))/LEVEL_STEP,i=Math.min(out.length-2,Math.floor(f));return lerp(out[i],out[i+1],Math.min(1,f-i));}
export function riverAt(x,z){
  let best=null;
  for(const r of RIVERS){const [d,at,total]=polyDist(x,z,r.pts);if(d>r.hw+5)continue;
    const lv=riverLevel(r,at*total);
    if(!best||d<best.d)best={d,lv,r};}
  return best;
}
// Bridges: wherever a path crosses a river, a deck from bank to bank.
export const BRIDGES=[];
for(const p of PATHS)for(const r of RIVERS)for(let i=0;i<p.pts.length-1;i++)for(let j=0;j<r.pts.length-1;j++){
  const [ax,az]=p.pts[i],[bx,bz]=p.pts[i+1],[cx,cz]=r.pts[j],[dx,dz]=r.pts[j+1];
  const den=(bx-ax)*(dz-cz)-(bz-az)*(dx-cx);if(Math.abs(den)<1e-6)continue;
  const t=((cx-ax)*(dz-cz)-(cz-az)*(dx-cx))/den,u=((cx-ax)*(bz-az)-(cz-az)*(bx-ax))/den;
  if(t<0||t>1||u<0||u>1)continue;
  const x=ax+(bx-ax)*t,z=az+(bz-az)*t;
  if(Math.abs(x)<HUB_HALF_X()&&z>HUB.z0&&z<HUB.z0+HUB.nz-1)continue;   // the hub has its own bridges
  const yaw=Math.atan2(bx-ax,bz-az),lv=riverAt(cx+(dx-cx)*u,cz+(dz-cz)*u).lv;
  BRIDGES.push({x,z,yaw,half:r.hw+2.6,width:1.5,top:lv+.75,path:p.id,river:r.id});
}
function HUB_HALF_X(){return -HUB.x0;}
// The deck meets the bank level at each end and rises in a gentle arch over the water: no step on or off.
function bridgeEnds(b){
  if(b.endA===undefined){const s=Math.sin(b.yaw),c=Math.cos(b.yaw);
    b.endA=worldGround(b.x-s*b.half,b.z-c*b.half);b.endB=worldGround(b.x+s*b.half,b.z+c*b.half);
    b.rise=Math.max(.25,b.top-(b.endA+b.endB)/2);}
  return b;
}
export function deckHeight(b,along){bridgeEnds(b);const t=Math.max(-1,Math.min(1,along/b.half));
  return lerp(b.endA,b.endB,(t+1)/2)+b.rise*Math.cos(t*Math.PI/2);}
export function bridgeTop(x,z){
  for(const b of BRIDGES){const dx=x-b.x,dz=z-b.z,s=Math.sin(b.yaw),c=Math.cos(b.yaw);const along=dx*s+dz*c,across=dx*c-dz*s;
    if(Math.abs(along)<=b.half&&Math.abs(across)<=b.width)return deckHeight(b,along);}
  return null;
}

// Ground height (no bridges): base terrain, paths cut in, rivers carved.
function groundNoPad(x,z){let h=baseHeight(x,z);const p=pathHeight(x,z);if(p)h=lerp(p.y,h,smooth(PATH_HALF,PATH_HALF+3.5,p.d));return h;}
export function worldGround(x,z){
  let h=stopPad(x,z,groundNoPad(x,z));
  const rv=riverAt(x,z);
  if(rv){const {d,lv,r}=rv,bed=lv-r.depth*(1-Math.min(1,d/r.hw)**2);
    if(d<r.hw)h=Math.min(h,bed);
    else h=Math.min(h,lerp(lv+.25,h,smooth(r.hw,r.hw+5,d)));}
  return cookoutTerrainPad(x,z,h);
}
// Deep water she cannot walk into (rivers off the hub, marsh ponds); the sea is caught by the game's own depth check.
export function worldWaterBlocks(x,z,g){
  if(bridgeTop(x,z)!==null)return false;
  const rv=riverAt(x,z);if(rv&&rv.lv-g>.55)return true;
  for(const [px,pz,rx,rz] of PONDS)if(Math.hypot((x-px)/rx,(z-pz)/rz)<.95&&-.3-g>.5)return true;
  return false;
}
export const inWorld=(x,z)=>Math.abs(x)<WORLD_HALF-8&&Math.abs(z)<WORLD_HALF-8;

// ---- colours ----
const C=(h)=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const GRASS=C('#6cb25e'),GRASS2=C('#8cca74'),GRASS3=C('#4c9d58'),SNOW=C('#f3f7fb'),SNOW2=C('#dfe8f0'),ROCK=C('#8d8f93'),ROCK2=C('#6f6a66'),
  SAND=C('#e8cd8b'),SAND2=C('#d9b46e'),MARSH1=C('#7f9e62'),MUD=C('#6d6448'),FOREST1=C('#3f7f45'),LITTER=C('#6b5a3a'),BEACH=C('#efdcaa'),
  SEABED=C('#c9c08f'),DEEP=C('#2d6f86'),BANK=C('#a89874'),DIRT=C('#9b7a52');
export function worldColor(x,z,h,slope){
  const n=fbm(x*.08,z*.08,2),n2=fbm(x*.02+9,z*.02-4,3);
  let c=mix(GRASS,GRASS2,smooth(-.2,.6,n));c=mix(c,GRASS3,smooth(0,.7,-n2)*.6);
  const forest=region(x,z,FOREST,20);c=mix(c,mix(FOREST1,LITTER,smooth(.1,.6,n)*.45),forest);
  const marsh=region(x,z,MARSH,20);c=mix(c,mix(MARSH1,MUD,smooth(.15,.6,n2)*.6),marsh);
  const desert=region(x,z,DESERT,18);c=mix(c,mix(SAND,SAND2,smooth(-.3,.5,n)),desert);
  // snow over the winter lands and the mountain, rock on steep high ground
  const winter=Math.max(region(x+fbm(x*.03,z*.03)*14,z,WINTER,14),smooth(14,22,h));
  c=mix(c,mix(SNOW,SNOW2,smooth(-.2,.6,n)),winter);
  c=mix(c,mix(ROCK,ROCK2,smooth(0,.6,n)),smooth(.55,.95,slope)*smooth(6,14,h));
  // beach, banks and beds
  const shore=258+fbm(x*.01,3)*10;c=mix(c,BEACH,smooth(shore-22,shore-6,z)*(1-winter));
  const rv=riverAt(x,z);if(rv){c=mix(c,BANK,(1-smooth(rv.r.hw,rv.r.hw+3.5,rv.d))*.8);}
  let inPond=false;for(const [px,pz,rx,rz] of PONDS)if(Math.hypot((x-px)/rx,(z-pz)/rz)<1.1)inPond=true;
  const wet=rv&&rv.d<rv.r.hw+.5?rv.lv-h:inPond?-.3-h:-1;if(wet>0)c=mix(SEABED,DEEP,smooth(.1,1.1,wet));
  if(z>shore+12&&h<-.3)c=mix(SEABED,DEEP,smooth(-.3,-3,h));
  const p=pathHeight(x,z);if(p)c=mix(c,winter>.5?C('#e9e4dc'):DIRT,(1-smooth(PATH_HALF*.6,PATH_HALF+.6,p.d))*.9);
  return c;
}

// The area name shown at the top of the screen on the cleared map.
export function areaName(x,z){
  if(x>HUB.x0&&x<HUB.x0+HUB.nx-1&&z>HUB.z0&&z<HUB.z0+HUB.nz-1)return 'Sunpetal Village';
  if(Math.abs(x-PLATEAU.x)<PLATEAU.hx+4&&Math.abs(z-PLATEAU.z)<PLATEAU.hz+4)return 'Winter Festival';
  if(z>262)return 'Sunpetal Beach';
  if(inPoly(x,z,WINTER))return 'Snowy Mountain';
  if(inPoly(x,z,DESERT))return 'Sunstone Desert';
  if(inPoly(x,z,FOREST))return 'Forest';
  if(inPoly(x,z,MARSH))return 'Willowfen Marsh';
  if(x>80)return 'East Hills';
  return 'Sunpetal Meadow';
}

// ---- where things grow (trees, wild plants, fruit trees) ----
// biomeAt: which kind of land this is, by the same shapes that colour the ground.
export function biomeAt(x,z){
  if(x>HUB.x0-2&&x<HUB.x0+HUB.nx+1&&z>HUB.z0-2&&z<HUB.z0+HUB.nz+1)return 'village';
  if(Math.abs(x-PLATEAU.x)<PLATEAU.hx&&Math.abs(z-PLATEAU.z)<PLATEAU.hz)return 'plateau';
  const shore=258+fbm(x*.01,3)*10;if(z>shore-14)return 'beach';
  const h=worldGround(x,z);
  if(region(x+fbm(x*.03,z*.03)*14,z,WINTER,14)>.5||h>14)return 'snow';
  if(inPoly(x,z,DESERT))return 'desert';
  if(inPoly(x,z,FOREST))return 'forest';
  if(inPoly(x,z,MARSH))return 'marsh';
  if(x>80)return 'hills';
  return 'meadow';
}
// Is this a free spot for a plant of this radius? Keeps off the village, paths, rivers, ponds, bridges,
// bus stops, the festival, the beach and steep ground.
export function growsHere(x,z,r=1){
  if(cookoutReserved(x,z,r))return false;
  if(!inWorld(x,z))return false;
  if(x>HUB.x0-6-r&&x<HUB.x0+HUB.nx+5+r&&z>HUB.z0-6-r&&z<HUB.z0+HUB.nz+5+r)return false;
  const p=pathHeight(x,z);if(p&&p.d<PATH_HALF+1.2+r)return false;
  const rv=riverAt(x,z);if(rv&&rv.d<rv.r.hw+1.8+r)return false;
  for(const [px,pz,rx,rz] of PONDS)if(Math.hypot((x-px)/(rx+1.5+r),(z-pz)/(rz+1.5+r))<1.15)return false;
  for(const b of BRIDGES)if(Math.hypot(x-b.x,z-b.z)<b.half+3+r)return false;
  for(const st of BUS_ROUTE)if(Math.hypot(x-st.x,z-st.z)<6+r)return false;
  if(Math.abs(x-PLATEAU.x)<PLATEAU.hx+r&&Math.abs(z-PLATEAU.z)<PLATEAU.hz+r)return false;
  const h=worldGround(x,z);if(h<-.25)return false;
  const s=Math.max(Math.abs(worldGround(x+1.5,z)-worldGround(x-1.5,z)),Math.abs(worldGround(x,z+1.5)-worldGround(x,z-1.5)))/3;
  return s<.55;
}

// ---- painted ground (Sunpetal Texture Starter V1) ----
// How much of each of her seven ground tiles shows at a point, and how much of the ground is painted at all
// (snow, rock, sand, the beach, dirt paths and water beds keep the baked map colours).
// Tiles: 0 meadow grass, 1 shaded grass, 2 worn grass, 3 flower meadow, 4 dry mud, 5 wet mud, 6 moss.
export const SURFACE_TILES=['meadow_grass','shaded_grass','worn_grass','flower_meadow','marsh_dry_mud','marsh_wet_mud','marsh_moss'];
export function surfaceWeights(x,z,h,slope=0,inVillage=false){
  const w=[1,0,0,0,0,0,0];
  const n=fbm(x*.08,z*.08,2),n2=fbm(x*.02+9,z*.02-4,3),n3=fbm(x*.045-31,z*.045+17,2);
  // two greens across open ground so the meadow never reads as one repeated tile
  w[1]=smooth(.05,.55,-n2)*.55;
  // sparse flower patches, never in the woods or the marsh
  const forest=inVillage?0:region(x,z,FOREST,20),marsh=inVillage?0:region(x,z,MARSH,20);
  w[3]=smooth(.32,.6,fbm(x*.03+50,z*.03-12,2))*(1-forest)*(1-marsh)*.9;
  if(inVillage)return {paint:1,w};
  // the woods: shaded grass with a little worn floor
  w[0]*=1-forest*.85;w[1]=Math.max(w[1],forest*1.2);w[2]+=forest*smooth(.1,.6,n)*.5;
  // worn grass beside the dirt paths and round the bus stop pads
  const p=pathHeight(x,z);if(p)w[2]+=(1-smooth(PATH_HALF+.4,PATH_HALF+3.2,p.d))*1.4;
  for(const st of BUS_ROUTE){if(st.inHub)continue;const d=Math.hypot(x-st.x,z-st.z);if(d<STOP_PAD+5)w[2]+=(1-smooth(STOP_PAD,STOP_PAD+5,d))*1.2;}
  // river banks: worn grass, and wet mud right at the water
  const rv=riverAt(x,z);
  let bank=0;if(rv)bank=1-smooth(rv.r.hw,rv.r.hw+3.5,rv.d);
  // Willowfen: wet mud round the ponds and the river, moss and dry mud in patches, shaded grass between
  let pond=0;for(const [px,pz,rx,rz] of PONDS){const r=Math.hypot((x-px)/rx,(z-pz)/rz);pond=Math.max(pond,1-smooth(1.02,1.45,r));}
  if(marsh>0){
    const wetMud=Math.max(pond,bank),moss=smooth(.0,.35,n3)*(1-wetMud),dry=smooth(.15,.5,-n3)*(1-wetMud);
    for(let i=0;i<4;i++)w[i]*=1-marsh*.75;
    w[1]+=marsh*.5;w[4]+=marsh*dry*1.6;w[5]+=marsh*wetMud*2.2;w[6]+=marsh*moss*1.7;
  }
  w[2]+=bank*(1-marsh)*1.1;w[5]+=bank*(1-marsh)*smooth(.5,1,bank)*1.2;
  // where the baked map paints snow, rock, sand, the beach, paths and water beds, those colours stay
  const winter=Math.max(region(x+fbm(x*.03,z*.03)*14,z,WINTER,14),smooth(14,22,h));
  const desert=region(x,z,DESERT,18),shore=258+fbm(x*.01,3)*10,beach=smooth(shore-22,shore-6,z);
  const rock=smooth(.55,.95,slope)*smooth(6,14,h),path=p?1-smooth(PATH_HALF*.6,PATH_HALF+.6,p.d):0;
  // river and pond beds: muddy, so the bed under clear water matches the wet banks instead of pale sand
  const bedR=rv?1-smooth(rv.r.hw-1.5,rv.r.hw+.8,rv.d):0,bedP=smooth(.6,1,pond);
  const bed=Math.max(bedR,bedP);for(let i=0;i<4;i++)w[i]*=1-bed;w[2]*=1-bed;w[4]+=bed*1.4;w[5]+=bed*.6;
  const paint=(1-winter)*(1-desert)*(1-beach)*(1-rock)*(1-path*.9);
  const s=w.reduce((a,b)=>a+b,0)||1;
  return {paint:Math.max(0,Math.min(1,paint)),w:w.map(v=>v/s)};
}

