import {paintNaturalPaths} from './natural-paths.mjs';
// Sunpetal Meadow Christmas pass: familiar crops, flowers and seating, on the
// canonical terrain. No duplicate cookout or bus stop; original structures unchanged.
import {worldGround,worldWaterBlocks,growsHere,biomeAt,PATHS,BUS_ROUTE} from './world-terrain.js';
import {COOKOUTS,cookoutReserved} from './biome-cookout-data.mjs';
import {FORAGE} from './forest-activities.mjs';
import {smoothPath} from './forest-layout-v2.mjs';

const western = [[0,83],[-15,85],[-35,86],[-53,84],[-74,86],[-84,92],[-70,101],[-51,106],[-30,110],[-14,105],[0,95]];
const eastern = [[19,94],[29,90],[40,85],[52,85],[66,88],[73,96],[64,107],[49,111],[33,110],[21,104]];
const outerRoutes=[western,eastern,[[0,92],[5,86],[13,85]],[[13,76],[13,85]],[[13,99],[13,102.2]], [[-51,106],[-58,101],[-59,97]],[[0,95],[4,98],[7,99],[10,99],[13,99]],[[13,99],[17,99],[20,97],[19,94]],[[21,104],[19,102],[16,100],[13,99]],[[29,90],[30,98]]].map(smoothPath);
export const planPatch = {
  gate:[2,13,81,Math.PI], // face arriving players; retain original opening and location
  focus:[-9,99,158],
  desc:'A sunny meadow to explore together: flowering grove, berry path, herb banks, two picnic areas and a butterfly field, with a roomy central lawn reserved for decorating. The original cooking station, gate and bus stop remain in place.',
  points:[['Meadow arrival',13,81],['Meadow cookout',13,92],['Bus stop',13,105],['Berry verge',-84,99],['Blossom grove',-67,92],['Tea picnic',-58,95],['Herb bank',-32,104],['Wildflower walk',-17,92],['Butterfly meadow',67,98],['Clover corner',53,107],['Open build meadow',42,98]],
  routes:outerRoutes,
};
export const destinations = {
 'Meadow arrival':{info:'Follow the existing gate approach to the cookout or branch out along the meadow loop.'},
 'Meadow cookout':{info:'The original working-layout cookout and seated approaches are preserved. Gather local herbs and berries to bring back.'},
 'Bus stop':{info:'Original bus stop and arrival pad; the eastern walk connects nearby.'},
 'Berry verge':{info:'Pick blueberries, raspberries and blackberries in small, uneven pockets beside the birches.'},
 'Blossom grove':{info:'Take a shady walk between flowering trees and find berries and a rare clover.',rest:true},
 'Tea picnic':{info:'A second quieter picnic with a blanket, basket, snacks and seated furniture, away from the cooking station.',rest:true},
 'Herb bank':{info:'Gather fragrant mint, rosemary and chamomile beside the longer western trail.'},
 'Wildflower walk':{info:'Pick lavender and chamomile across the sunny slope on the way toward the grove.'},
 'Butterfly meadow':{info:'Find day-active bees and blue butterflies in flower drifts; the path circles around the habitat.'},
 'Clover corner':{info:'Search for a rare four-leaf clover beside chamomile and grasses.'},
 'Open build meadow':{info:'Leave the interior lawn uncluttered for future furniture sets and player decorating. The loop approaches from the edges.',rest:true}
};
export const findTypes={
 bumblebee:{label:'Bumblebees',model:'Bumblebee',count:1,scale:1,r:.35,fit:.27,verb:'Catch',day:true,previewOnly:true},
 morpho:{label:'Blue butterflies',model:'Blue_Morpho',count:1,scale:1,r:.35,fit:.38,verb:'Catch',day:true,previewOnly:true},
};
const types={...FORAGE,...findTypes};
const bounds=[-100,80,76,121];
const allRoutes=[...PATHS.filter(p=>p.id==='marsh'||p.id==='picnic-meadow').map(p=>({pts:p.pts,width:1.35})),...outerRoutes.map(pts=>({pts,width:1.14}))];
const seg=(x,z,a,b)=>{let dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)};
const pathClear=(x,z)=>Math.min(...allRoutes.flatMap(p=>p.pts.slice(1).map((b,i)=>seg(x,z,p.pts[i],b)-p.width)));
const buildLawn=(x,z,r=0)=>Math.hypot((x-42)/(11+r),(z-98)/(7+r))<1;
const fixed=[
 // The western tea picnic uses the fitted seat already tested in East Hills.
 // Basket and small snacks are laid on the rug; they do not block any canonical seat.
 {file:'Sunpetal_Picnic_Bench_SeatFit',x:-60.2,z:94.5,yaw:Math.PI/2,s:1,r:1},
 {file:'Sunpetal_Picnic_Bench_SeatFit',x:-55.8,z:94.5,yaw:-Math.PI/2,s:1,r:1},
 {file:'09_Picnic_Basket',x:-57.2,z:95.4,yaw:.38,s:.95,r:.65},
 {file:'tp-street_lantern',x:-61,z:96.8,yaw:0,s:.65,r:.4},
 {file:'tg-bread_roll',x:-58.5,z:94.8,yaw:.4,s:.72,r:.22,elev:.06},
 {file:'tg-cookie',x:-58.1,z:94.8,yaw:.2,s:.68,r:.21,elev:.06},
 {file:'kr-bowl',x:-57.7,z:94.25,yaw:.1,s:.42,r:.25,elev:.06},
 // Trail signs behind the path edges; not placed across a route or approach.
 {file:'direction_signpost',x:-27,z:89,yaw:-.3,s:.72,r:.68},
 {file:'direction_signpost',x:57,z:89.5,yaw:.35,s:.72,r:.68},
 {file:'tp-street_lantern',x:-75,z:94.4,yaw:0,s:.65,r:.35},
 {file:'Sunpetal_Picnic_Bench_SeatFit',x:72.7,z:100.4,yaw:-1.4,s:.93,r:1},
];
const anchors=[[13,81,6],[5,92,1.6],[-58,95,3.9],...fixed.map(({x,z,r})=>[x,z,r])];
const can=(x,z,r=0)=>x>bounds[0]+2+r&&x<bounds[1]-2-r&&z>bounds[2]+1+r&&z<bounds[3]-2-r&&biomeAt(x,z)==='meadow'&&growsHere(x,z,r)&&!worldWaterBlocks(x,z,worldGround(x,z))&&pathClear(x,z)>r+.25&&!buildLawn(x,z,r)&&!anchors.some(([a,b,c])=>Math.hypot(x-a,z-b)<r+c+.18);
const clusters=[
 ['Berry verge',-83,99,7.4,5.2,[['blueberry',6],['raspberry',5],['blackberry',5]]],
 ['Blossom grove',-68,92,9,5.6,[['blackberry',3],['chamomile',4],['clover',1]]],
 ['Tea picnic',-56,99,7,4.8,[['raspberry',3],['mint',3]]],
 ['Herb bank',-32,103,9,6,[['mint',5],['rosemary',5],['chamomile',5]]],
 ['Wildflower walk',-17,92,8,4.8,[['lavender',5],['chamomile',6]]],
 ['Butterfly meadow',67,98,7.5,6.2,[['morpho',5],['bumblebee',5],['lavender',5]]],
 ['Clover corner',53,105,7.3,5.5,[['clover',1],['chamomile',4]]],
 ['Meadow arrival',22,84,6,3.9,[['chamomile',2]]]
];
const rng=seed=>()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
function generate() {
 const rnd=rng(1202326),nodes=[],occupied=[],trees=[],records={};
 const clear=(x,z,r)=>can(x,z,r)&&!occupied.some(([a,b,c])=>Math.hypot(x-a,z-b)<r+c+.35);
 const record=(f,x,z,s,r,yaw=rnd()*6.28)=>{(records[f]??=[]).push([x,z,s,yaw]);occupied.push([x,z,r]);};
 function tree(f,x,z,s){let r=1.85*s;if(!clear(x,z,r))return false;record(f,x,z,s,r);trees.push([x,z,s]);return true;}
 // Deliberate shady flowering grove: a mixed, sparse ring, with a clear picnic and
 // enough canopy variation to retain Meadow's open, airy feel rather than another forest.
 for(const [cx,cz,rx,rz,n,kind] of [[-69,92,13,9,12,'blossom'],[-85,101,9,7,5,'birch'],[-33,101,12,8,4,'birch'],[9,113,9,4,3,'oak'],[57,92,14,6,4,'blossom']]){
  let m=0;for(let j=0;j<260&&m<n;j++){let a=rnd()*6.28,r=Math.sqrt(rnd()),x=cx+Math.cos(a)*r*rx,z=cz+Math.sin(a)*r*rz;const f=kind==='blossom'?(j%3===0?'cream-blossom-v2':'petal-pink-v2'):kind==='birch'?'Birch_Far':'Oak_Far';if(tree(f,x,z,.58+rnd()*.34))m++}
 }
 function add(type,area,x,z){let spec=types[type],r=spec.r??.5;if(!clear(x,z,r))return false;occupied.push([x,z,r]);nodes.push({id:'meadow-'+nodes.length,type,area,x,z,y:worldGround(x,z)+(['bumblebee','morpho'].includes(type)?.65:0),scale:spec.scale*(.87+rnd()*.13),yaw:rnd()*6.28,ready:true});return true}
 for(const [area,cx,cz,rx,rz,items] of clusters)for(const [type,n] of items){let made=0;for(let j=0;j<400&&made<n;j++){const a=rnd()*6.28,r=Math.sqrt(rnd()),x=cx+Math.cos(a)*rx*r,z=cz+Math.sin(a)*rz*r;if(add(type,area,x,z))made++}}
 // Additional edible wild herbs alongside both circuits instead of only in the labelled pockets.
 for(const route of [western,eastern])for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  for(let k=0;k<3;k++)for(let j=0;j<10;j++){let t=rnd(),off=(3.5+rnd()*2.5)*(rnd()<.5?-1:1),x=a[0]+dx*t-dz/l*off,z=a[1]+dz*t+dx/l*off;if(add(['chamomile','lavender','mint','raspberry'][Math.floor(rnd()*4)],'Trail finds',x,z))break;}
 }
 // Broken ribbons of low flowers and shrubs along paths; the central build lawn is never touched.
 const palette=['Flower_3_Group','Flower_4_Group','Grass_Common_Short','Forest_Blooming_Shrub','Grass_Common_Short'];
 function plant(f,x,z,s){let r=/Shrub/.test(f)?.75:.45;if(clear(x,z,r))record(f,x,z,s,r);}
 for(const route of [western,eastern])for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  for(let j=0;j<Math.ceil(l*3);j++){let t=rnd(),off=(2+rnd()*3.8)*(rnd()<.5?-1:1),x=a[0]+dx*t-dz/l*off,z=a[1]+dz*t+dx/l*off;plant(palette[Math.floor(rnd()*palette.length)],x,z,.44+rnd()*.38)}
 }
 for(const [cx,cz,rx,rz,n] of [[-91,109,7,4,22],[-72,93,12,8,50],[-33,96,10,6,25],[-15,97,7,6,30],[65,99,10,6,80],[28,113,6,4,25],[18,83,7,4,15]]){
  for(let j=0;j<n;j++){let a=rnd()*6.28,r=Math.sqrt(rnd()),x=cx+Math.cos(a)*r*rx,z=cz+Math.sin(a)*r*rz;plant(palette[Math.floor(rnd()*palette.length)],x,z,.43+rnd()*.35)}
 }
 return {nodes,records,trees,occupied};
}
const layout=generate();
export function createFinds(){return layout.nodes.map(n=>({...n,ready:true}));}
export function meadowGeometry(){return {nodes:createFinds(),records:layout.records,trees:layout.trees,landmarks:fixed,routes:outerRoutes,pathClear,buildLawn,can};}

async function groundTexture(T,terrain){
 const [x0,x1,z0,z1]=bounds,W=2048,H=512,px=W/(x1-x0),pz=H/(z1-z0);
 const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');
 const load=n=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src='./layout-assets/'+n+'.webp'});
 const [meadow,worn]=await Promise.all(['meadow_grass','worn_grass'].map(load));
 const tile=(image,size,filter)=>{const b=document.createElement('canvas');b.width=b.height=size;let bc=b.getContext('2d');bc.filter=filter;bc.drawImage(image,0,0,size,size);return ctx.createPattern(b,'repeat')};
 ctx.fillStyle=tile(meadow,Math.round(3.7*px),'hue-rotate(21deg) saturate(.95) brightness(1.15)');ctx.fillRect(0,0,W,H);
 const act=(x,z)=>[(x-x0)*px,(z-z0)*pz];
 for(const [x,z,s] of layout.trees){const [a,b]=act(x+.55*s,z-.35*s),r=(2.4*s)*px,g=ctx.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,'#26392680');g.addColorStop(.58,'#2b4d2942');g.addColorStop(1,'#243e2200');ctx.fillStyle=g;ctx.fillRect(a-r,b-r,r*2,r*2)}
 paintNaturalPaths(ctx,bounds,allRoutes,worn,'meadow');
 // Take care of UVs even if the original field ground route did not assign them.
 if(!terrain.geometry.attributes.uv){const pos=terrain.geometry.attributes.position,uv=[];for(let i=0;i<pos.count;i++)uv.push((pos.getX(i)-x0)/(x1-x0),1-(pos.getZ(i)-z0)/(z1-z0));terrain.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 terrain.material=new T.MeshLambertMaterial({map:tex,color:'#fff7df'});terrain.geometry.deleteAttribute('color');
}

export async function buildRegion(ctx){
 const {T,terrain,asset,scatter,picnicCloth,ground}=ctx;
 // Retained prop at 5,92 and cookout seating are created by the original general path.
 picnicCloth(-58,94.8,'#a7bdd1','#d18d8b',3,2.25);
 await Promise.all([
  groundTexture(T,terrain),
  ...Object.entries(layout.records).map(([f,rs])=>scatter(f,rs)),
  ...fixed.map(q=>asset(q.file,q.x,q.z,q.yaw,q.s,q.elev===undefined?null:ground(q.x,q.z)+q.elev))
 ]);
 document.body.dataset.meadowTrees=String(layout.trees.length);
 document.body.dataset.meadowFinds=String(layout.nodes.length);
 document.body.dataset.meadowScenery=String(Object.values(layout.records).reduce((n,a)=>n+a.length,0)+fixed.length);
}
