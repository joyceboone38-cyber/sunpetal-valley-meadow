import {paintNaturalPaths,loadWorn} from './natural-paths.mjs';
// Sunstone Desert completion pass · existing game-grade terrain + already-owned CC0 meshes.
// The test inventory is independent of the live game and does not grant items.
import {worldGround,worldWaterBlocks,biomeAt,growsHere,PATHS} from './world-terrain.js';

const routes=[
 [[-85,-195],[-91,-205],[-98,-210],[-108,-211],[-113,-214]],
 [[-108,-211],[-120,-221],[-134,-228],[-141,-237],[-145,-251],[-141,-265],[-133,-276],[-118,-281],[-102,-280],[-87,-274],[-73,-265],[-66,-251],[-70,-236],[-82,-228],[-91,-219],[-96,-215],[-98,-210]],
 [[-70,-236],[-50,-238],[-35,-246],[-23,-256],[-6,-262],[12,-261],[27,-255],[42,-251],[57,-249],[70,-255],[82,-267],[92,-280],[100,-291]],
 [[82,-267],[75,-281],[59,-289],[40,-296],[22,-294],[7,-285],[-6,-276],[-23,-272],[-40,-270],[-55,-260],[-66,-251]],
 [[-145,-251],[-154,-254],[-164,-252]],
 [[-23,-256],[-27,-241],[-33,-225],[-46,-218],[-62,-218],[-68,-217],[-79,-217],[-82,-228]],
 [[27,-255],[28,-240],[22,-226],[10,-218],[-10,-215],[-29,-219],[-33,-225]],
];
export const planPatch={
 desc:'A warm red-rock trail network with shaded resting places, sandstone lookouts, agave meadows, rare amber sunstones, blooming cactus and a quiet picnic. Follow either walking loop and collect natural finds; no mine or farming plots.',
 focus:[-29,-251,211],
 points:[
 ['Desert arrival',-85,-195],['Bus stop',-90,-212],['Shade pavilion',-117,-214],
 ['Sandstone ridge trail',-140,-237],['West sunset overlook',-164,-252],['Sunstone ravine',-117,-281],
 ['Agave garden',-75,-224],['Golden herb hollow',-34,-225],['Cactus walk',-6,-262],
 ['Ember picnic',28,-238],['Dryflower meadow',48,-291],['East dune lookout',100,-291],
 ],
 routes,
};
const rand=(seed=752013)=>()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
const segD=(x,z,a,b)=>{let dx=b[0]-a[0],dz=b[1]-a[1],f=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-f*dx,z-a[1]-f*dz)};
export function desertPathClearance(x,z){let d=Infinity;for(const route of [...routes,...PATHS.map(p=>p.pts)])for(let i=1;i<route.length;i++)d=Math.min(d,segD(x,z,route[i-1],route[i]));return d;}
const anchors=[[-85,-195,6.0],[-90,-212,7.8],[-117,-214,5.8],[-114,-229,4.6],[-75,-224,3.2],[-164,-252,3.3],[-117,-281,3.0],[-34,-225,3.0],[-6,-262,1.2],[30,-239.5,3.4],[100,-291,3.3]];
const fixed=[
 // Important landmarks stay out of the walking route.
 ['desert-rock_big_1',-147,-237,.8,.95,2.9],['desert-rock_big_2',-134,-239,2.2,.9,2.7],['desert-rock_medium_2',-150,-242,.1,.8,1.4],
 ['15_Desert_Sandstone_Cluster',-129,-285,.65,1.25,3.9],['15_Desert_Sandstone_Cluster',-109,-288,2.1,1.35,4.5],
 ['desert-rock_big_1',-124,-291,.2,1.25,3.4],['desert-rock_big_2',-113,-293,.8,1.1,3.3],
 ['desert-rock_big_1',-172,-255,1.1,.85,2.7],['desert-rock_big_2',-168,-259,1.4,.65,2.1],
 ['desert-rock_big_1',104,-300,2.1,1.5,4.4],['desert-rock_big_2',110,-289,.4,1.1,3.0],['desert-rock_medium_2',104,-282,1.1,1.3,2.0],
 ['direction_signpost',-107,-207,0,.8,1.0],['direction_signpost',-62,-247,1.7,.75,1.0],['direction_signpost',74,-255,2.1,.75,1.0],
 ['tp-street_lantern',-113,-208,0,.85,.65],['tp-street_lantern',30.9,-236.1,0,.82,.65],
 ['Sunpetal_Picnic_Bench_SeatFit',-163.7,-248.2,.05,1,1.2],['Sunpetal_Picnic_Bench_SeatFit',30.7,-242.4,0,1,1.2],
 ['Sunpetal_Picnic_Bench_SeatFit',101,-294.8,2.5,1,1.2],
 ['Sunpetal_Picnic_Bench_SeatFit',-121,-213,1.65,.95,1.1],
 ['09_Picnic_Basket',31.5,-239.8,.3,.72,.55]
];
const picnic={x:30.8,z:-239.4};
export const findTypes={
 sunstone:{label:'Amber sunstones',model:'desert-sunstone',count:1,scale:1,r:.55,fit:.85},
 sandstone:{label:'Sandstone pieces',model:'desert-rock_small_1',count:2,scale:.24,r:.4,fit:.72},
 agaveleaf:{label:'Agave leaves',model:'16_Desert_Agave',count:2,scale:.62,r:.72,fit:1.25},
 desertbloom:{label:'Cactus blossoms',model:'desert-cactus1',bare:'desert-cactus3',count:2,scale:.55,r:.58},
};
const inherited={rosemary:{scale:.8,r:.55},chamomile:{scale:.75,r:.55}};
const centers=[
 ['Sandstone ridge trail',-140,-237,6,10,[['sandstone',5]]],
 ['West sunset overlook',-163,-252,8,9,[['sandstone',4],['sunstone',2]]],
 ['Sunstone ravine',-117,-281,14,9,[['sunstone',9],['sandstone',6]]],
 ['Agave garden',-75,-224,11,8,[['agaveleaf',9],['desertbloom',4]]],
 ['Golden herb hollow',-34,-225,10,7,[['rosemary',6],['chamomile',6],['desertbloom',4]]],
 ['Cactus walk',-6,-262,16,10,[['agaveleaf',5],['sandstone',6]]],
 ['Ember picnic',28,-238,8,8,[['rosemary',3],['chamomile',3]]],
 ['Dryflower meadow',48,-291,14,9,[['desertbloom',10],['agaveleaf',5]]],
 ['East dune lookout',100,-291,11,9,[['sunstone',3],['sandstone',5]]],
 ['Shade pavilion',-117,-214,8,6,[['chamomile',3],['rosemary',3]]]
];
export const destinations={
 'Desert arrival':{info:'Take the western sandstone circuit or continue east along the cactus trail. The bus and gate approaches remain open.'},
 'Bus stop':{info:'The existing Sunstone transit stop; follow the path west or east to start exploring.'},
 'Shade pavilion':{info:'A shaded rest area with benches just outside the arrival path. Pick nearby herbs for tea.',types:['chamomile','rosemary'],rest:true},
 'Sandstone ridge trail':{info:'Walk around tall rock formations and gather loose sandstone pieces. No mining tool is needed.',types:['sandstone']},
 'West sunset overlook':{info:'A quiet western viewpoint with a fitted bench, sandstone and small surface gemstones.',types:['sandstone','sunstone'],rest:true},
 'Sunstone ravine':{info:'Find amber surface crystals beside the stratified stones. This is a gathering area, not a mine.',types:['sunstone','sandstone']},
 'Agave garden':{info:'Gather agave leaves and cactus blossoms growing in small natural pockets off the path.',types:['agaveleaf','desertbloom']},
 'Golden herb hollow':{info:'Low rock shelter protects scattered rosemary and chamomile, useful for cooking and tea.',types:['rosemary','chamomile','desertbloom']},
 'Cactus walk':{info:'Follow the dry trail between different cactus silhouettes and loose stones. Collect agave leaves on the way.',types:['agaveleaf','sandstone']},
 'Ember picnic':{info:'A small blanket-and-bench rest area beside the loop. Take a break and gather herbs nearby.',types:['rosemary','chamomile'],rest:true},
 'Dryflower meadow':{info:'Find loose pockets of flowering cacti and agave in the open dunes, rather than one crowded patch.',types:['desertbloom','agaveleaf']},
 'East dune lookout':{info:'The far eastern lookout offers sandstone, a few rarer amber crystals and a bench away from the path.',types:['sandstone','sunstone'],rest:true},
 'Trail finds':{info:'Spot occasional sandstone, agave and cactus blossoms between all the named areas.',types:['sandstone','agaveleaf','desertbloom']},
};
const allowed=(x,z,r)=>x>-182+r&&x<124-r&&z>-308+r&&z<-177-r&&biomeAt(x,z)==='desert'&&growsHere(x,z,r)&&!worldWaterBlocks(x,z,worldGround(x,z))&&desertPathClearance(x,z)>r+1.8&&!anchors.some(([a,b,s])=>Math.hypot(x-a,z-b)<r+s)&&!fixed.some(([,a,b,,,s])=>Math.hypot(x-a,z-b)<r+s);
export function createFinds(){
 const nodes=[],rnd=rand(211686);
 function place(type,area,x,z){const s=findTypes[type]??inherited[type];if(!allowed(x,z,s.r)||nodes.some(n=>Math.hypot(n.x-x,n.z-z)<(findTypes[n.type]??inherited[n.type]).r+s.r+1.4))return false;
 nodes.push({id:'desert-'+type+'-'+nodes.length,area,type,x,z,y:worldGround(x,z),yaw:rnd()*Math.PI*2,scale:s.scale*(.88+rnd()*.22),ready:true});return true;}
 for(const [area,x,z,rx,rz,spec] of centers)for(const [type,count] of spec)for(let k=0,j=0;k<count&&j<350;j++){
  const a=rnd()*Math.PI*2,d=Math.sqrt(rnd());if(place(type,area,x+Math.cos(a)*d*rx,z+Math.sin(a)*d*rz))k++;
 }
 for(const route of routes.slice(1,5))for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<4)continue;
  for(let k=0;k<12;k++){let f=.15+rnd()*.7,off=(3.2+rnd()*3.6)*(rnd()<.5?-1:1),x=a[0]+dx*f-dz/l*off,z=a[1]+dz*f+dx/l*off;
  if(place(['sandstone','desertbloom','agaveleaf'][Math.floor(rnd()*3)],'Trail finds',x,z))break;}
 }
 return nodes;
}
export function decorationRecords(){
 const rnd=rand(90322),records={},occupied=[],nodes=createFinds();
 const radii={ 'desert-cactus3':.99,'desert-cactus4':.99,'desert-grass_yellow_group2':.8,'desert-rock_block_2':.6,'desert-rock_medium_2':1.5,'desert-rock_big_1':2.7,'desert-rock_big_2':2.35};
 function add(file,x,z,s,yaw){const r=radii[file]*s;if(!allowed(x,z,r)||nodes.some(n=>Math.hypot(n.x-x,n.z-z)<(findTypes[n.type]??inherited[n.type]).r+r+.3)||occupied.some(([a,b,c])=>Math.hypot(a-x,b-z)<c+r+.35))return false;
 (records[file]??=[]).push([x,z,s,yaw]);occupied.push([x,z,r]);return true;}
 // Irregular silhouette pockets distributed along the circuit and off-trail dunes.
 const patches=[[-137,-222,10],[-152,-266,14],[-91,-291,14],[-52,-280,17],[-18,-287,15],[24,-273,14],[59,-260,12],[84,-284,17],[-4,-230,16],[43,-220,16],[71,-230,14],[104,-247,14]];
 for(const [cx,cz,rad] of patches){
  for(let j=0;j<11;j++){const a=rnd()*6.28,d=(.25+.7*rnd())*rad,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;
  const f=j<4?(rnd()<.5?'desert-cactus3':'desert-cactus4'):j<8?'desert-grass_yellow_group2':rnd()<.5?'desert-rock_medium_2':'desert-rock_block_2';const s=f.includes('grass')?.4+rnd()*.4:f.includes('cactus')?.7+rnd()*.38:.45+rnd()*.7;add(f,x,z,s,rnd()*6.28);}
 }
 // Rock groups give the washed dunes a recognisable silhouette but never wall off the path.
 for(const [cx,cz,rad] of [[-153,-297,9],[-49,-301,9],[74,-303,8],[118,-272,5],[4,-202,8]])for(let j=0;j<6;j++){const a=j*2.399,d=rad*Math.sqrt((j+.5)/6);add(j<2?'desert-rock_big_2':'desert-rock_big_1',cx+Math.cos(a)*d,cz+Math.sin(a)*d,j<2?1.2+rnd()*.5:.5+rnd()*.7,rnd()*6.28);}
 return records;
}
async function makeSand(T,terrain,p){
 const [x0,x1,z0,z1]=p.bounds,canvas=document.createElement('canvas');canvas.width=2048;canvas.height=910;
 const ctx=canvas.getContext('2d'),im=ctx.createImageData(canvas.width,canvas.height),rnd=rand(95403);
 // Subtle fine warm grain and long wind-swept ripples, leaving the original land colours visible.
 for(let j=0;j<canvas.height;j++)for(let i=0;i<canvas.width;i++){const x=x0+(x1-x0)*i/canvas.width,z=z0+(z1-z0)*j/canvas.height;
 const rip=Math.sin((z+.9*Math.sin(x*.09))*.84+Math.sin(x*.04)*2.1),broad=Math.sin(x*.064+z*.045)*.5+Math.sin(x*.11-z*.023)*.5,n=(rnd()-.5)*9;
 let v=239+(rip*3+broad*7)+n,o=(j*canvas.width+i)*4;im.data[o]=Math.min(255,v+9);im.data[o+1]=Math.min(255,v+3);im.data[o+2]=Math.min(255,v-5);im.data[o+3]=255;}
 ctx.putImageData(im,0,0);let sx=canvas.width/(x1-x0),sz=canvas.height/(z1-z0);
 paintNaturalPaths(ctx,p.bounds,routes.map(pts=>({pts,width:1.225})),await loadWorn(),'desert');
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
 const position=terrain.geometry.attributes.position,uv=[];for(let i=0;i<position.count;i++)uv.push((position.getX(i)-x0)/(x1-x0),1-(position.getZ(i)-z0)/(z1-z0));
 terrain.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 terrain.material=new T.MeshLambertMaterial({map:tex,vertexColors:true});return tex;
}
export async function buildRegion(ctx){
 const {T,terrain,p,asset,scatter,ground,schedule,picnicCloth}=ctx;
 if(terrain)await makeSand(T,terrain,p);
 for(const [file,x,z,yaw,s] of fixed)schedule(asset(file,x,z,yaw,s),file);
 for(const [name,rs] of Object.entries(decorationRecords()))schedule(scatter(name,rs),name);
 picnicCloth(picnic.x,picnic.z,'#bc8551','#b07259',2.9,2.1);
 for(const [file,dx,dz,scale] of [['tg-bread_roll',-.6,-.12,.72],['tg-cookie',.1,.34,.65],['kr-bowl',.55,-.3,.44]]){
  const x=picnic.x+dx,z=picnic.z+dz;schedule(asset(file,x,z,.27,scale,ground(x,z)+.07),file);
 }
 document.body.dataset.desertFinds=createFinds().length;
 document.body.dataset.desertDestinations=planPatch.points.length;
}
