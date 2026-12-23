// Private test of actual Sunpetal forage item IDs. Placement coordinates can be
// handed to the main world's world-nature runtime; preview bag is intentionally separate.
import {previousFinds,isArrivalArea} from './forest-entry-baseline.mjs';
import {worldGround,worldWaterBlocks,biomeAt,growsHere} from './world-terrain.js';
import {forestLandmarks,pathClearance,paintedPaths} from './forest-layout-v2.mjs';
export const FORAGE={
 blueberry:{label:'Blueberries',model:'Blueberry_Ripe',bare:'Blueberry_Harvested',count:3,scale:1.3,r:.9},
 blackberry:{label:'Blackberries',model:'Blackberry_Ripe',bare:'Blackberry_Harvested',count:3,scale:1.3,r:.9},
 raspberry:{label:'Raspberries',model:'Raspberry_Ripe',bare:'Raspberry_Harvested',count:3,scale:1.3,r:.9},
 chanterelle:{label:'Chanterelles',model:'Chanterelle_Patch',count:2,scale:1.25,r:.55},
 oyster:{label:'Oyster mushrooms',model:'Oyster_Patch',count:2,scale:1.25,r:.6},
 mooncap:{label:'Mooncap',model:'Mooncap_Patch',count:1,scale:1.5,r:.7,night:true},
 acorn:{label:'Acorns',model:'Acorn_Pickup',count:2,scale:1.4,r:.35},
 chestnut:{label:'Chestnuts',model:'Chestnut_Pickup',count:2,scale:1.35,r:.35},
 pinecone:{label:'Pinecones',model:'Pinecone_Pickup',count:2,scale:1.35,r:.35},
 mint:{label:'Mint',model:'Mint_Ready',bare:'Mint_Harvested',count:2,scale:.75,r:.55},
 rosemary:{label:'Rosemary',model:'Rosemary_Ready',bare:'Rosemary_Harvested',count:2,scale:.8,r:.55},
 lavender:{label:'Lavender',model:'Lavender_Ready',bare:'Lavender_Harvested',count:2,scale:.75,r:.55},
 chamomile:{label:'Chamomile',model:'Chamomile_Ready',bare:'Chamomile_Harvested',count:2,scale:.75,r:.55},
 clover:{label:'Four-leaf clover',model:'Four_Leaf_Clover_Pickup',count:1,scale:2,r:.35},
 fallenwood:{label:'Fallen branches',model:'Twig_Bundle',count:1,scale:1.1,r:.7,previewOnly:true}
};
export const DESTINATIONS={
 'Forest arrival':{info:'Follow the forest circuit; look to either side for berries and pinecones.',types:['blueberry','pinecone']},
 'Cooking clearing':{info:'Use the original forest cooking station. Gather mushrooms and herbs on the trails for mushroom soup or tea.',types:['chanterelle','mint','raspberry']},
 'Bus stop':{info:'Travel point connecting the forest and the rest of Sunpetal.',types:[]},
 'Woodcutting camp':{info:'Collect fallen branches and pinecones around the log stacks. A woodcutting interaction is a future integration, not enabled here.',types:['fallenwood','pinecone']},
 'Mushroom hollow':{info:'Look around the fallen wood and rocks for chanterelles and oyster mushrooms for cooking.',types:['chanterelle','oyster']},
 'Ancient grove':{info:'Search beside the roots for acorns and chestnuts. Return at night to find the rare Mooncap.',types:['acorn','chestnut','mooncap']},
 'Herb glade':{info:'Gather mint, rosemary and chamomile for meals and tea.',types:['mint','rosemary','chamomile']},
 'Hilltop picnic':{info:'A social rest stop with a blanket, baskets, benches and snacks. Pick nearby raspberries to bring to the picnic.',types:['raspberry'],rest:true},
 'Wildflower clearing':{info:'Pick lavender and chamomile. Flower patches also continue along both sides of the circuit; the clearing is a future insect habitat.',types:['lavender','chamomile']},
 'Rain shelter':{info:'A shaded meeting and rest spot, with blackberries along the path behind it.',types:['blackberry'],rest:true},
 'Moss & clover glade':{info:'Search the mossy stones for a rare four-leaf clover and nearby chestnuts.',types:['clover','chestnut']},
 'Berry thicket':{info:'Pick ripe blueberries, raspberries and blackberries growing around the edge of the arrival trail.',types:['blueberry','raspberry','blackberry']}
};
const centers=[
 ['Woodcutting camp',-247,175,7.4,6.5,[['fallenwood',6],['pinecone',4]]],
 ['Mushroom hollow',-243,201,8,7.3,[['chanterelle',6],['oyster',5]]],
 ['Ancient grove',-232,224,8.8,8.5,[['acorn',5],['chestnut',3],['mooncap',1]]],
 ['Herb glade',-222,188,6.8,6.5,[['mint',5],['rosemary',5],['chamomile',4]]],
 ['Hilltop picnic',-197,218,9,7.3,[['raspberry',4]]],
 ['Wildflower clearing',-155,218,10.5,8.2,[['lavender',6],['chamomile',6]]],
 ['Rain shelter',-157,174,8,7,[['blackberry',4]]],
 ['Moss & clover glade',-193,194,7,6.8,[['clover',1],['chestnut',3]]],
 ['Berry thicket',-166,150,7,6.5,[['blueberry',4],['raspberry',4],['blackberry',4]]],
 ['Forest arrival',-171,134,7,6,[['blueberry',2],['pinecone',2]]],
 ['Cooking clearing',-202,137,7,6,[['chanterelle',2],['mint',2],['raspberry',2]]],
];
export function createForestActivities(f,bounds){
 const nodes=[],taken=[],seeded={seed:742311}; const rnd=()=>((seeded.seed=(1664525*seeded.seed+1013904223)>>>0)/4294967296);
 const anchors=[[-176.5,127.5,5.8],[-194,132,7.5],[-197,143,5.5],[-197,217.4,2],...forestLandmarks.map(([,x,z,,,r])=>[x,z,r])];
 const occupied=[];for(const [name,rs] of Object.entries(f.records))if(!/_(Tree|Far)$/.test(name))for(const r of rs)occupied.push({name,r,x:r[0],z:r[1],radius:/Bush|Rock|Fern/.test(name)?1.0:/Grass/.test(name)?.18:.45});
 const can=(x,z,r)=>x>bounds[0]+1&&x<bounds[1]-1&&z>bounds[2]+1&&z<bounds[3]-1&&biomeAt(x,z)==='forest'&&growsHere(x,z,.25)&&!worldWaterBlocks(x,z,worldGround(x,z))&&pathClearance(x,z)>r+.28&&!anchors.some(([a,b,c])=>Math.hypot(x-a,z-b)<c+r+.12)&&!f.trees.some(([a,b,s])=>Math.hypot(x-a,z-b)<.72*s+r)&&!nodes.some(n=>Math.hypot(n.x-x,n.z-z)<FORAGE[n.type].r+r+.65);
 function add(type,area,x,z,s=1){const spec=FORAGE[type],r=spec.r;if(!can(x,z,r))return false;
   // Remove only conflicting ground decorations; reuse the actual harvestable asset instead.
   for(const o of occupied)if(Math.hypot(o.x-x,o.z-z)<r+o.radius+.15)taken.push(o.r);
   nodes.push({id:area.toLowerCase().replace(/[^a-z]+/g,'-')+'-'+type+'-'+nodes.length,type,area,x,z,y:worldGround(x,z),yaw:rnd()*6.28,scale:s*spec.scale,ready:true});return true;
 }
 for(const [area,cx,cz,rx,rz,types] of centers)for(const [type,want] of types){
    for(let made=0,j=0;j<450&&made<want;j++){const a=rnd()*6.28,r=Math.sqrt(rnd()),x=cx+Math.cos(a)*r*rx,z=cz+Math.sin(a)*r*rz;if(add(type,area,x,z,.9+rnd()*.15))made++}
 }
 // Foraging along trails, not only marked destinations. Thin, uneven pockets.
 for(const route of paintedPaths.slice(2,7)){let run=0,next=5;for(let i=1;i<route.pts.length;i++){const a=route.pts[i-1],b=route.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);run+=l;if(run<next||!l)continue;next=run+8+rnd()*6;const palette=['chamomile','lavender','blueberry','pinecone','chanterelle'];for(let tries=0;tries<6;tries++){let side=rnd()<.5?-1:1,off=(route.width+2+rnd()*3)*side;let x=(a[0]+b[0])/2-dz/l*off,z=(a[1]+b[1])/2+dx/l*off;if(add(palette[Math.floor(rnd()*palette.length)],'Trail finds',x,z,.85+rnd()*.12))break;}}}
 const result=[...previousFinds.filter(n=>!isArrivalArea(n.x,n.z)).map(n=>({...n,ready:true})),...nodes.filter(n=>isArrivalArea(n.x,n.z)).map(n=>({...n,id:'entry-'+n.id}))];
 const removed=new Set();
 for(const n of result)for(const o of occupied)if(Math.hypot(o.x-n.x,o.z-n.z)<FORAGE[n.type].r+o.radius+.15)removed.add(o.r);
 for(const key of Object.keys(f.records))f.records[key]=f.records[key].filter(r=>!removed.has(r));
 return result;
}
export function collectNode(n,bag,night){const s=FORAGE[n.type];if(!n.ready||(s.night&&!night))return false;n.ready=false;bag[n.type]=(bag[n.type]??0)+s.count;return true;}
