import {paintNaturalPaths} from './natural-paths.mjs';
// East Hills: retain canonical orchard rows, bus stop, road and eastern river.
// A local preview-only version of the approved feature lake and gently rising hills.
import {worldGround,worldWaterBlocks,growsHere,biomeAt,PATHS} from './world-terrain.js';
import {smoothPath} from './forest-layout-v2.mjs';
export const lake={name:'Blossom lake',x:210,z:54,rx:18,rz:22,sign:-1,start:26.2,end:39.2};
const BASE_ROUTES=[
 {name:'Orchard loop',width:1.15,pts:[[111,12],[111,-4],[112,-7],[131,-7],[140,-17],[136,-32],[109,-34],[87,-28],[84,-8],[94,9]]},
 {name:'Upper ridge walk',width:1.2,pts:[[145,15],[156,-1],[166,-23],[187,-33],[209,-32],[224,-23],[239,-18],[242,-3],[230,10],[211,20],[185,20]]},
 {name:'Mine approach',width:1.25,pts:[[239,-18],[246,-21],[251,-20],[254,-18]]},
 {name:'Quartz trail',width:1.0,pts:[[187,-33],[193,-47],[215,-48],[236,-43],[246,-29],[246,-21]]},
 {name:'Lake loop',width:1.25,pts:[[185,20],[194,24],[210,26.2],[224,26],[238,37],[239,57],[232,79],[215,84],[191,82],[181,64],[182,43],[185,20]]},
 {name:'Eastern meadow path',width:1.1,pts:[[238,37],[257,35],[267,48],[265,71],[253,92],[231,98],[215,84]]},
 {name:'Picnic spur',width:1.0,pts:[[181,64],[173,69],[172,73]]},
 {name:'Orchard picnic spur',width:.95,pts:[[136,-32],[131,-30],[128,-28]]},
 {name:'Lakeview picnic spur',width:.95,pts:[[235,67],[241,69],[243,70]]}
];
export const HILLS_ROUTES=BASE_ROUTES.map(p=>p.name==='Orchard loop'?{...p,pts:[[111,12],[111,-4],[112,-7],[131,-7],[140,-17],[140,-33],[137,-48],[126,-53],[105,-54],[87,-52],[83,-40],[84,-8],[94,9]]}:p.name==='Orchard picnic spur'?{...p,pts:[[140,-32],[134,-30],[128,-28]]}:p);
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=(a,b,v)=>{let t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const paths=[...PATHS.filter(p=>p.id==='east').map(p=>({name:p.id,width:1.35,pts:p.pts})),...HILLS_ROUTES.map(p=>({...p,pts:smoothPath(p.pts)}))];
const legacyPaths=[...PATHS.filter(p=>p.id==='east').map(p=>({name:p.id,width:1.35,pts:p.pts})),...BASE_ROUTES.map(p=>({...p,pts:smoothPath(p.pts)}))];
function seg(x,z,a,b){let dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)}
function clearance(x,z,routeSet){let d=Infinity;for(const p of routeSet)for(let i=1;i<p.pts.length;i++)d=Math.min(d,seg(x,z,p.pts[i-1],p.pts[i])-p.width);return d}
export function pathClear(x,z){return clearance(x,z,legacyPaths)}
export function expandedPathClear(x,z){return clearance(x,z,paths)}
export function lakeR(x,z){let a=Math.atan2((z-lake.z)/lake.rz,(x-lake.x)/lake.rx);return Math.hypot((x-lake.x)/lake.rx,(z-lake.z)/lake.rz)/(1+.045*Math.sin(a*3+.7)+.035*Math.cos(a*5))}
export function hillsGround(x,z){
 let h=worldGround(x,z),r=lakeR(x,z);
 // Rolling shoulders, kept off the original east road and river.
 if(x>150&&h>-.2){let rise=3.1*Math.exp(-((x-252)**2/900+(z+29)**2/840))+2.2*Math.exp(-((x-267)**2/570+(z-86)**2/800))+1.5*Math.exp(-((x-179)**2/1000+(z+40)**2/780));h+=rise*smooth(0,10,pathClear(x,z));}
 if(r<1.34)h=Math.min(h,-3.535+(h+3.535)*smooth(.55,1.27,r));
 return h;
}
export const HILLS_DESTINATIONS={
 'East Hills arrival':{info:'The wind-chime gate opens onto the old east road. Pick herbs along the path.'},
 'Bus stop':{info:'Original bus stop and central crossroads. The orchard is west, wildflower trails are north-east, and the lake is south-east.'},
 'Orchard':{info:'Five rows of apple, peach, pear, orange and cherry trees, with five of each variety. Tap each ripe tree to test harvesting its fruit.'},
 'Orchard picnic':{info:'A harvest lunch under the orchard trees: plum and cream blanket, basket and fresh fruit.',rest:true},
 'Lakeview picnic':{info:'A blue-and-cream blanket facing the water, with a bench, pastries and a roomy open view.',rest:true},
 'Herb terrace':{info:'Rosemary, lavender and chamomile grow on the open hillside.'},
 'Rosemary ridge':{info:'Follow the rocky ridge in search of fragrant rosemary and lavender.'},
 'Berry ridge':{info:'Raspberries and blackberries grow between weathered stones along this high trail.'},
 'Wildflower knoll':{info:'A sunny open knoll for picking chamomile and lavender.'},
 'Blossom lake':{info:'The larger East Hills lake with a dock, flowering trees, lilies and a quiet fishing spot.'},
 'Riverside picnic':{info:'A sage-and-cream blanket near the river, with two benches, a basket and snacks.',rest:true},
 'Butterfly meadow':{info:'Wildflowers, bees and butterflies in sunny open grass. Leave space for decorating.'},
 'Hilltop lookout':{info:'Climb the eastern shoulder for an overlook, flowers and a rare clover.',rest:true}
};
export const HILLS_TYPES={
 ...Object.fromEntries(['apple','peach','pear','orange','cherry'].map(k=>[k,{label:k[0].toUpperCase()+k.slice(1)+(k==='peach'?'es':k==='cherry'?'ies':'s'),model:k+'_tree_ripe',bare:k+'_tree_empty',count:4,scale:1,r:1.4,verb:'Harvest'}])),
 stone:{label:'Stone',model:'Rock_Medium_1',count:2,scale:.6,r:.65,verb:'Gather',previewOnly:true},
 crystal:{label:'Crystal clusters',model:'crystals',count:1,scale:.55,r:.6,verb:'Gather',previewOnly:true},
 bumblebee:{label:'Bumblebees',model:'Bumblebee',count:1,scale:1,r:.35,fit:.27,verb:'Catch',day:true,previewOnly:true},
 morpho:{label:'Blue butterflies',model:'Blue_Morpho',count:1,scale:1,r:.35,fit:.38,verb:'Catch',day:true,previewOnly:true}
};
HILLS_TYPES.cherry.label='Cherries';
export const HILLS_PICNICS=[{x:172,z:76,color:'#91ae86',edge:'#d3ab88',yaw:.12},{x:128,z:-25,color:'#b78d9b',edge:'#a56277',yaw:-.18},{x:243,z:73,color:'#85b6c0',edge:'#7e9bb4',yaw:.28}];
export const hillsLandmarks=[
 ['direction_signpost',185,24.5,.2,.9,1.1],['direction_signpost',114,-6,.2,.9,.9],['direction_signpost',237,-15,.3,.9,1.1],
 ['direction_signpost',230,28,.15,.85,1],['tp-bench',215,25,Math.PI,.95,1.6],['tp-bench',175,76,-Math.PI/2,1,1.6],['tp-bench',169,76,Math.PI/2,1,1.6],['09_Picnic_Basket',173.1,75.6,.15,1.2,.6],['tp-bench',130.6,-25,-Math.PI/2,.9,1.4],['09_Picnic_Basket',129.1,-25.4,.4,1.1,.6],['tp-bench',245.6,73,-Math.PI/2,1,1.4],['09_Picnic_Basket',244.0,72.5,.18,1.12,.6],['tp-bench',251,92,.3,1,1.6],
 ['tp-street_lantern',213,26,0,.65,.55],['tp-street_lantern',240,-15,0,.6,.55],['tp-street_lantern',192,-26,0,.6,.55]
];
const anchors=[[155,16,6],[185,13,5.8],[172,76,4],[128,-25,3.8],[243,73,4],[210,26.2,3.5],...hillsLandmarks.map(([,x,z,,,r])=>[x,z,r])];
const dry=(x,z)=>biomeAt(x,z)==='hills'&&hillsGround(x,z)>.03&&!worldWaterBlocks(x,z,worldGround(x,z));
export function hillsScatter(bounds){
 let seed=1868562;const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const records={},trees=[],resources=[],occupied=[],waterRecords=[];
 const inside=(x,z)=>x>bounds[0]+2&&x<bounds[1]-2&&z>bounds[2]+2&&z<bounds[3]-2;
 const clear=(x,z,r)=>inside(x,z)&&dry(x,z)&&pathClear(x,z)>r+.28&&!anchors.some(([a,b,c])=>Math.hypot(x-a,z-b)<c+r)&&!trees.some(([a,b,s])=>Math.hypot(x-a,z-b)<s*.95+r)&&!resources.some(n=>Math.hypot(x-n.x,z-n.z)<1.4+r)&&!occupied.some(([a,b,c])=>Math.hypot(x-a,z-b)<c+r*.7);
 const record=(f,x,z,s,yaw=rnd()*6.28)=>{(records[f]??=[]).push([x,z,s,yaw])};
 const add=(type,area,x,z,s,alt=0,yaw=rnd()*6.28)=>{resources.push({id:'hills-'+resources.length,type,area,x,z,y:hillsGround(x,z)+alt,scale:s,yaw,ready:true})};
 // Preserve exact canonical ten orchard coordinates and kind order.
 const kinds=['apple','peach','pear','orange','cherry'];
 for(let r=0;r<2;r++)for(let i=0;i<5;i++){let x=92+i*7.5,z=-14-r*8,type=kinds[(i+r*2)%5];add(type,'Orchard',x,z,1,0,0);trees.push([x,z,1.65]);}
 function tree(f,x,z,s){if(!clear(x,z,1.8*s)||!growsHere(x,z,1.2))return;trees.push([x,z,s]);record(f,x,z,s)}
 for(let j=0;j<25;j++){let a=j*2.399,r=1.22+rnd()*.19,x=lake.x+Math.cos(a)*lake.rx*r,z=lake.z+Math.sin(a)*lake.rz*r;if(Math.abs(x-lake.x)<4&&z<lake.z)continue;tree(j%3===0?'cream-blossom-v2':j%3===1?'petal-pink-v2':'Willow_Far',x,z,.75+rnd()*.45)}
 for(let j=0;j<1100&&trees.length<103;j++){let x=bounds[0]+rnd()*(bounds[1]-bounds[0]),z=bounds[2]+rnd()*(bounds[3]-bounds[2]);if(x<137&&z>-35&&z<-5||x>245&&z>35&&z<89||z<-11&&x>225)continue;let k=rnd();tree(k<.44?'Birch_Far':k<.88?'Oak_Far':k<.94?'cream-blossom-v2':'petal-pink-v2',x,z,.78+rnd()*.46)}
 // Rocky ridge and open mineral pockets, set alongside (not in) the path.
 for(const [cx,cz,rx,rz] of [[261,-26,12,13],[223,-49,12,5],[253,-3,6,6]])for(let j=0;j<18;j++){let a=rnd()*6.28,r=Math.sqrt(rnd()),x=cx+Math.cos(a)*rx*r,z=cz+Math.sin(a)*rz*r,s=.48+rnd()*.58;if(clear(x,z,s*.9)){occupied.push([x,z,s*.95]);record(j%2?'Rock_Medium_1':'Rock_Medium_2',x,z,s)}}
 const clusters=[['East Hills arrival',151,8,'chamomile',4,5],['Herb terrace',172,-17,'rosemary',7,8],['Herb terrace',173,-15,'lavender',6,8],['Herb terrace',182,-20,'chamomile',5,7],['Rosemary ridge',210,-43,'rosemary',5,9],['Rosemary ridge',222,-41,'lavender',5,8],['Berry ridge',258,-6,'raspberry',7,7],['Berry ridge',258,-25,'blackberry',5,9],['Wildflower knoll',241,1,'chamomile',3,4],['Riverside picnic',170,77,'raspberry',5,7],['Blossom lake',228,76,'mint',6,7],['Blossom lake',190,34,'chamomile',4,6],['Butterfly meadow',259,53,'lavender',7,9],['Butterfly meadow',260,58,'bumblebee',5,9],['Butterfly meadow',264,66,'morpho',5,9],['Hilltop lookout',252,93,'clover',1,7],['Hilltop lookout',257,85,'chamomile',5,7]];
 for(const [area,cx,cz,type,count,rad] of clusters){for(let j=0,m=0;j<350&&m<count;j++){let a=rnd()*6.28,r=Math.sqrt(rnd())*rad,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;if(!clear(x,z,.6))continue;add(type,area,x,z,HILLS_TYPES[type]?.scale??(type==='clover'?1.8:.87),['bumblebee','morpho'].includes(type)?.65:0);m++}}
 const plants=['Flower_3_Group','Flower_4_Group','Forest_Blooming_Shrub','Grass_Common_Short','Grass_Common_Short','Forest_Soft_Shrub'];
 function plant(x,z,f,s){if(!clear(x,z,f.includes('Shrub')?.75:.35))return;occupied.push([x,z,f.includes('Shrub')?.66:.32]);record(f,x,z,s)}
 // Flowers in irregular meadow drifts all along trails, not fenced into one circle.
 for(const p of legacyPaths){let run=0,next=3;for(let i=1;i<p.pts.length;i++){let a=p.pts[i-1],b=p.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);run+=l;if(run<next||!l)continue;next=run+4+rnd()*4;for(let j=0;j<7;j++){let off=(p.width+1.1+rnd()*3)*(rnd()<.5?-1:1),x=(a[0]+b[0])/2-dz/l*off+(rnd()-.5)*2,z=(a[1]+b[1])/2+dx/l*off+(rnd()-.5)*2;plant(x,z,plants[Math.floor(rnd()*plants.length)],.50+rnd()*.42)}}}
 for(const [cx,cz] of [[89,-18],[107,-26],[122,-27],[126,-13],[101,-9],[145,-31],[179,-5],[196,-17],[238,37],[251,57],[267,78],[219,92],[178,81],[190,50],[115,-5],[89,-34],[249,-31],[222,-13],[158,-45],[253,99],[282,45]])for(let j=0;j<65;j++){let a=rnd()*6.28,r=Math.sqrt(rnd())*8;plant(cx+Math.cos(a)*r,cz+Math.sin(a)*r,plants[Math.floor(rnd()*plants.length)],.5+rnd()*.45)}
 // Sparse floating lilies near quiet shore, leaving the dock and center clear.
 for(let j=0;j<43;j++){let a=j*2.399,r=.74+rnd()*.14,x=lake.x+Math.cos(a)*lake.rx*r,z=lake.z+Math.sin(a)*lake.rz*r;if(Math.abs(x-lake.x)<3&&z<lake.z)continue;if(hillsGround(x,z)<-.35)waterRecords.push([j%5===0?'Water_Lily_Blossom_1':'Water_Lily_Leaf_1',x,z,2+rnd()*1.2,rnd()*6.28])}
 // Add three gently offset rows only after the accepted surroundings are generated.
 // Keep every original orchard tree and all scenery outside the expanded orchard unchanged.
 let extra=[];
 for(let r=2;r<5;r++)for(let i=0;i<5;i++){
   const x=92+i*7.5+(r%2?1.15:-.25),z=-14-r*8+(i%2?.22:-.14),type=kinds[(i+r*2)%5];
   if(!dry(x,z)||expandedPathClear(x,z)<2.15||Math.hypot(x-128,z+25)<4.4)throw new Error('Orchard tree would obstruct a path or picnic');
   extra.push({x,z,type});
 }
 const orchardZone=(x,z)=>x>=82&&x<=143&&z>=-56&&z<=-8;
 const isNewTreeNear=(x,z,r)=>extra.some(q=>Math.hypot(x-q.x,z-q.z)<r);
 const removeTrees=new Set();
 for(const [file,rs] of Object.entries(records)){
   const treeFile=/^(Oak|Birch|Willow)|blossom-v2|petal-pink-v2/.test(file);
   records[file]=rs.filter(([x,z,s])=>{if(!orchardZone(x,z))return true;let bad=expandedPathClear(x,z)<(treeFile?1.9:.4)||isNewTreeNear(x,z,treeFile?3.4:1.4)||(treeFile&&x>=88&&x<=126&&z<=-26&&z>=-50);if(bad&&treeFile)removeTrees.add(x+','+z);return !bad});
 }
 for(let i=trees.length-1;i>=0;i--)if(removeTrees.has(trees[i][0]+','+trees[i][1]))trees.splice(i,1);
 for(const q of extra){add(q.type,'Orchard',q.x,q.z,.96+rnd()*.1,0,(rnd()-.5)*.6);trees.push([q.x,q.z,1.65]);}
 // Border the new north orchard loop with small irregular drifts of existing flowers.
 for(const [cx,cz] of [[87,-43],[91,-50],[99,-50],[108,-51],[117,-50],[126,-49],[133,-43],[132,-37]]){
  for(let i=0;i<11;i++){const x=cx+(rnd()-.5)*3,z=cz+(rnd()-.5)*3;
   if(!dry(x,z)||expandedPathClear(x,z)<.65||trees.some(([a,b])=>Math.hypot(x-a,z-b)<1.75)||Object.values(records).some(rs=>rs.some(([a,b])=>Math.hypot(x-a,z-b)<.6)))continue;
   record(i%3===0?'Forest_Blooming_Shrub':i%2?'Flower_3_Group':'Flower_4_Group',x,z,.48+rnd()*.34);
  }
 }
 return {records,trees,resources,waterRecords};
}
export async function hillsTexture(T,bounds,trees){
 const W=2048,H=1715,[x0,x1,z0,z1]=bounds,sx=W/(x1-x0),sz=H/(z1-z0),c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d'),pos=(x,z)=>[(x-x0)*sx,(z-z0)*sz];
 const load=n=>new Promise((r,j)=>{let im=new Image();im.onload=()=>r(im);im.onerror=j;im.src='./layout-assets/'+n+'.webp'});
 const [grass,shade,worn,mud]=await Promise.all(['meadow_grass','shaded_grass','worn_grass','marsh_wet_mud'].map(load));
 const tile=(im,m)=>{let a=document.createElement('canvas');a.width=a.height=Math.round(sx*m);a.getContext('2d').drawImage(im,0,0,a.width,a.height);return ctx.createPattern(a,'repeat')};
 ctx.filter='hue-rotate(17deg) saturate(1.11) brightness(1.13)';ctx.fillStyle=tile(shade,4.8);ctx.fillRect(0,0,W,H);ctx.filter='none';ctx.fillStyle='#93bd5739';ctx.fillRect(0,0,W,H);
 // Warm meadow colour, shadowed blossom groves, and an irregular muddy lake fringe.
 for(const [x,z,rx,rz,color] of [[108,-18,24,14,'#baa16b60'],[260,-22,17,20,'#a2977c99'],[216,-44,24,12,'#9f98747c'],[257,71,27,30,'#cbd78455'],[172,-18,15,17,'#aed18455']]){let [X,Z]=pos(x,z);ctx.save();ctx.translate(X,Z);ctx.scale(rx*sx,rz*sz);let g=ctx.createRadialGradient(0,0,.1,0,0,1.2);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');ctx.fillStyle=g;ctx.fillRect(-1.3,-1.3,2.6,2.6);ctx.restore()}
 const mask=document.createElement('canvas');mask.width=512;mask.height=429;const mc=mask.getContext('2d'),m=mc.createImageData(512,429);for(let j=0;j<429;j++)for(let i=0;i<512;i++){let x=x0+(x1-x0)*i/511,z=z0+(z1-z0)*j/428,r=lakeR(x,z),a=smooth(.61,.83,r)*(1-smooth(1.08,1.30,r));m.data[(j*512+i)*4+3]=Math.round(a*158)}mc.putImageData(m,0,0);
 const layer=document.createElement('canvas');layer.width=W;layer.height=H;const lc=layer.getContext('2d');lc.filter='saturate(.62) brightness(1.02)';lc.fillStyle=tile(mud,4);lc.fillRect(0,0,W,H);lc.filter='none';lc.globalCompositeOperation='destination-in';lc.drawImage(mask,0,0,W,H);ctx.drawImage(layer,0,0);
 for(const z of [-14,-22,-30,-38,-46]){let [X,Z]=pos(107,z);ctx.save();ctx.translate(X,Z);ctx.scale(20*sx,2.9*sz);let g=ctx.createRadialGradient(0,0,.15,0,0,1);g.addColorStop(0,'#ab966362');g.addColorStop(1,'#ab966300');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()}
 for(const [x,z,s] of trees){let [X,Z]=pos(x+.45*s,z-.35*s),r=sx*2.65*s,g=ctx.createRadialGradient(X,Z,0,X,Z,r);g.addColorStop(0,'#33442a80');g.addColorStop(1,'#33442a00');ctx.fillStyle=g;ctx.fillRect(X-r,Z-r,r*2,r*2)}
 paintNaturalPaths(ctx,bounds,paths,worn,'hills');
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
