import {paintOnTerrain} from './natural-paths.mjs';
// Sunpetal winter finish. Existing mountain, festival, rink, mine entrance and
// shops are unchanged. New details are independent instances of existing models.
import {FESTIVAL_POND,PATHS,worldWaterBlocks} from './world-terrain.js';
import {FORAGE} from './forest-activities.mjs';

const foothillTrail=[[-284,-25],[-282,-32],[-282,-36],[-280,-38],[-280,-60],[-286,-66],[-286,-70],[-292,-76],[-292,-82],[-300,-90],[-300,-92],[-304,-96],[-304,-108],[-308,-108],[-310,-110],[-312,-110],[-314,-112]];
// Two short local walks, away from the rink, Solstice tree, and storefront entries.
const festivalWalks=[
 [[-263,42],[-268,42],[-272,43],[-275,43]],
 [[-231,53],[-228,55],[-229,60],[-232,65],[-237,66],[-246,67]],
];
const mountainWalks=[foothillTrail,[[-280,-53],[-278,-53],[-275,-54]]];

export const mountainPatch={
 focus:[-272,-48,190],
 desc:'Christmas finish · Follow the packed-snow foothill trail to Frostwood, the crystal ridge and the river overlook. Collect branches, cones and surface frost crystals, warm up at the existing Snow Hearth, or enter Frostvein Mine for the three underground deposit chambers. The existing summit remains an open mountain exploration area.',
 points:[
 ['Frosted arrival',-261.75,26.65],['Snow Hearth Pavilion',-221,-20],['Snowy picnic bus',-221,-7],
 ['Mountain mine',-291,-39],['Frostwood trail',-275,-54],['Crystal ridge',-291,-68],
 ['River overlook',-314,-112],['North summit',-345,-162.5]],
 routes:[]
};
export const festivalPatch={
 focus:[-252,30,76],
 desc:'Christmas finish · Skate on the existing Lantern Ice Rink, visit the cocoa and gingerbread stalls, meet under the Solstice tree, and explore the two new quiet lantern walks. Rest at the west garden or collect natural craft finds among the southern firs. Existing winter shops, ice and entrances are retained.',
 points:[
 ['Festival entrance',-249,19],['Ice rink',-267,-1],['Solstice tree',-245,35],['Cocoa chalet',-261,36],
 ['Gingerbread stall',-256,47],['Gift stall',-244,51],['Ice sculpture',-237,29],
 ['Festival bus',-224,52],['Lantern rest garden',-275,43],['Southern fir walk',-243,66],['Twilight seats',-229,43]],
 // preserve the original festival gate connections
 routes:[[[ -249,22],[-249,27],[-250,31]], [[-241,29],[-237,29]]]
};
export const findTypes={
 frostcrystal:{label:'Frost crystals',model:'crystals',count:1,scale:.95,fit:.53,r:.38,previewOnly:true}
};
export const destinationsByRegion={
 mountain:{
 'Frosted arrival':{info:'The existing frosted gate is the arrival route for the mountain and festival.'},
 'Snow Hearth Pavilion':{info:'Warm up together at the existing Snow Hearth cooking station. Formula and seat anchors remain in the main game; this layout does not replace them.',rest:true},
 'Snowy picnic bus':{info:'Existing transit stop on the approach to the Snow Hearth.'},
 'Mountain mine':{info:'Use Enter Frostvein Mine to inspect and gather from the three underground chambers. No ore sorting or tools are added here.'},
 'Frostwood trail':{info:'Follow the trail to a little snowy pine grove. Collect fallen pinecones, branches and chestnuts for craft materials.',types:['pinecone','fallenwood','chestnut']},
 'Crystal ridge':{info:'Find frost crystals and fallen branches beside the small rock clusters, away from the trail itself.',types:['frostcrystal','fallenwood']},
 'River overlook':{info:'A dry shelf overlooking the valley, safely back from the channel. Inspect the exposed crystals; never enter the river.',types:['frostcrystal']},
 'North summit':{info:'A scenic summit for exploration and the mountain view. Surface crystals are on the gentle ground around the summit, not its steep edge.',types:['frostcrystal']}
 },
 festival:{
 'Festival entrance':{info:'Existing festival entrance and open walk toward the Solstice tree.'},
 'Ice rink':{info:'The original ice rink area. Skating is tested in the separate rink walk test; this layout is not a playable skating release.'},
 'Solstice tree':{info:'Meet together beneath the original decorated festival tree.'},
 'Cocoa chalet':{info:'The existing warm cocoa chalet and hearth.'},
 'Gingerbread stall':{info:'The existing seasonal gingerbread stall.'},
 'Gift stall':{info:'The existing festival gift shop.'},
 'Ice sculpture':{info:'The previously approved ice sculpture beside the festival path.'},
 'Festival bus':{info:'Existing winter route bus shelter.'},
 'Lantern rest garden':{info:'A quiet snowy nook with a fitted bench and lantern, set aside from the plaza crowd.',rest:true,types:['pinecone']},
 'Southern fir walk':{info:'Find fallen pinecones, chestnuts and branches among the snowy fir trees for seasonal crafts.',types:['pinecone','chestnut','fallenwood']},
 'Twilight seats':{info:'A second resting point near the bus and festival stalls, with the path left open.',rest:true}
 }
};
const propsByRegion={
 mountain:[
 ['direction_signpost',-277,-39,.25,.7,.72],
 ['direction_signpost',-288,-66,-.7,.65,.72],
 ['direction_signpost',-313,-116,Math.PI*.4,.65,.72],
 ['Rock_Medium_2',-292,-64,.45,.46,.88],
 ['Rock_Medium_2',-294,-66,.7,.43,.85],
 ['Rock_Medium_1',-303,-99,1.6,.40,.65],
 ['Rock_Medium_1',-311,-116,.6,.40,.65],
 ['Rock_Medium_2',-340,-161,.4,.45,.82],
 ['Rock_Medium_1',-346,-166,1.5,.36,.6]],
 festival:[
 ['Sunpetal_Picnic_Bench_SeatFit',-275,45.5,0,1,.85],
 ['Sunpetal_Picnic_Bench_SeatFit',-275,39.8,Math.PI,1,.85],
 ['tp-street_lantern',-278,42,0,.65,.42],
 ['Sunpetal_Picnic_Bench_SeatFit',-229,44,-Math.PI/2,1,.85],
 ['tp-street_lantern',-231,45,.2,.65,.42],
 ['tp-street_lantern',-235,68,.3,.60,.42],
 ['tp-street_lantern',-247,65,.3,.60,.42],
 ['direction_signpost',-272,40,1.2,.6,.65]]
};
const pineGrove=[[-274,-51,.82,.4],[-272,-53,.68,1.7],[-275,-56,.88,2.1],[-273,-58,.72,4.2]];
const festivalGrove=[[-280,46,.65,.4],[-280,50,.58,1.7],[-271,50,.62,2.1],[-281,38,.53,4.2]];
const authoredExclusion=[
 [-261.75,26.65,4],[-249,19,4],[-237,29,3.3],[-245,35,5.2],
 [-261,36,4.3],[-244,51,3.5],[-256,47,3.5],[-258.71,38.09,2.6],
 [-224,52,4.6],[-221,-7,4.8],[-221,-20,7.5],[-291,-39,7.4],
 [-239,22,2],[-235,44,2],[-249,54,2]
];
const seg=(x,z,a,b)=>{let dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)};
const distanceTo=(x,z,routes)=>Math.min(...routes.flatMap(pts=>pts.slice(1).map((b,i)=>seg(x,z,pts[i],b))));
const rinkClear=(x,z,r)=>Math.hypot((x-FESTIVAL_POND.x)/(FESTIVAL_POND.rx+r+2),(z-FESTIVAL_POND.z)/(FESTIVAL_POND.rz+r+2))>1 &&
 // Preserve the authored pond's separate mesh-origin footprint too.
 !(Math.hypot(x+249,z-20)<5+r);
function clearSpot(id,ctx,x,z,r,limit=.6){
 const {mount,ground}=ctx;if(!mount||!ground)return false;
 const h=ground(x,z),b=id==='mountain'?[-392,-160,-270,145]:[-300,-212,-36,77];
 if(x<b[0]+r||x>b[1]-r||z<b[2]+r||z>b[3]-r||!rinkClear(x,z,r)||authoredExclusion.some(([a,b,c])=>Math.hypot(x-a,z-b)<c+r))return false;
 const routes=[...PATHS.map(p=>p.pts),...(id==='mountain'?mountainWalks:festivalWalks)];
 if(distanceTo(x,z,routes)<r+1.1)return false;
 for(const [dx,dz] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]){
  const X=x+dx,Z=z+dz,y=ground(X,Z);
  if(!mount.walkable(X,Z)||worldWaterBlocks(X,Z,y)||Math.abs(y-h)>limit)return false;
 }
 return true;
}
export function createFinds(id,ctx){
 const nodes=[],specs={...FORAGE,...findTypes};
 const areas=id==='mountain'?[
  ['Frostwood trail',-275,-54,8,7,[['pinecone',6],['fallenwood',4],['chestnut',3]]],
  ['Crystal ridge',-291,-68,9,8,[['frostcrystal',6],['fallenwood',3]]],
  ['River overlook',-314,-112,7,6,[['frostcrystal',5]]],
  ['North summit',-343,-162,7,6,[['frostcrystal',4]]]
 ]:[
  ['Lantern rest garden',-275,43,6,6,[['pinecone',4]]],
  ['Southern fir walk',-243,65,12,7,[['pinecone',7],['chestnut',4],['fallenwood',4]]]
 ];
 let seed=id==='mountain'?518743:927412;const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const p=propsByRegion[id]??[],trees=id==='mountain'?pineGrove:festivalGrove;
 for(const [area,cx,cz,rx,rz,finds] of areas)for(const [type,count] of finds){
  const spec=specs[type],r=spec.r;
  for(let attempts=0,made=0;attempts<240&&made<count;attempts++){
   const a=random()*Math.PI*2,d=Math.sqrt(random()),x=cx+Math.cos(a)*d*rx,z=cz+Math.sin(a)*d*rz;
   if(!clearSpot(id,ctx,x,z,r,.52)||nodes.some(n=>Math.hypot(n.x-x,n.z-z)<r+specs[n.type].r+.6)||p.some(([,X,Z,,,R])=>Math.hypot(X-x,Z-z)<r+R+.6)||trees.some(([X,Z,s])=>Math.hypot(X-x,Z-z)<r+s*.5+.55))continue;
   nodes.push({id:'winter-'+id+'-'+type+'-'+nodes.length,type,area,x,z,y:ctx.ground(x,z),yaw:random()*Math.PI*2,scale:spec.scale*(.85+random()*.24),ready:true});made++;
  }
 }
 return nodes;
}
export function winterLightingRoutes(id){const mineRoad=[[-267,-12],[-276,-19],[-284,-25],[-290,-34],[-291,-36.4]];return [...PATHS.map(p=>({pts:p.pts,width:1.31})),...(id==='mountain'?mountainWalks:festivalWalks).map(pts=>({pts,width:1.0})),...(id==='mountain'?[{pts:mineRoad,width:1.28}]:festivalPatch.routes.map(pts=>({pts,width:.83})))];}
export async function buildRegion(ctx){
 const {T,root,mount,ground,asset,schedule,strip,id}=ctx;
 if(!mount||!propsByRegion[id])return;
 // The same blended terrain treatment instead of a visibly raised polygon strip.
 const terrainMesh=mount.root.children.find(o=>o.name==='Original baked snowy terrain');
 const authored=mount.root.children.find(o=>o.name==='Original authored festival and picnic routes');
 if(authored)authored.visible=false;
 const mineRoad=[[-267,-12],[-276,-19],[-284,-25],[-290,-34],[-291,-36.4]];
 const routes=[...PATHS.map(p=>({pts:p.pts,width:1.31})),...(id==='mountain'?mountainWalks:festivalWalks).map(pts=>({pts,width:1.0})),...(id==='mountain'?[{pts:mineRoad,width:1.28}]:festivalPatch.routes.map(pts=>({pts,width:.83})))];
 if(terrainMesh)await paintOnTerrain(T,terrainMesh,routes,'snow');
 let added=0;
 for(const [file,x,z,yaw,scale,r] of propsByRegion[id]){
  if(!clearSpot(id,ctx,x,z,r,file.includes('Bench')?.12:.75))continue;
  schedule(asset(file,x,z,yaw,scale,ground(x,z)-(file.startsWith('Rock')?.075:0)),file);added++;
 }
 if(id==='mountain'||id==='festival'){
  const original=mount.root.children.find(o=>o.isInstancedMesh&&o.name===(id==='mountain'?'Original Mountain pine LOD':'Original Festival firs'));
  if(original){for(const [x,z,s,yaw] of (id==='mountain'?pineGrove:festivalGrove)){
   if(!clearSpot(id,ctx,x,z,s*.5,.7))continue;
   const mesh=new T.Mesh(original.geometry,original.material);mesh.name=id==='mountain'?'Frostwood pine · original mountain model':'Lantern garden fir · original festival model';mesh.position.set(x,ground(x,z)-.045,z);mesh.rotation.y=yaw;mesh.scale.setScalar(s);root.add(mesh);added++;
  }}
 }
 if(typeof document!=='undefined')document.body.dataset.winterAdded=added;
}
