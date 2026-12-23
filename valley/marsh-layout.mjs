import {paintNaturalPaths} from './natural-paths.mjs';
// Willowfen Marsh: original terrain and five ponds; local layout only.
import {worldGround,worldWaterBlocks,biomeAt,growsHere,PONDS,PATHS} from './world-terrain.js';
import {smoothPath} from './forest-layout-v2.mjs';
export const marshRoutes=[
 {name:'West pond walk',width:1.25,pts:[[-20,172],[-33,173],[-47,174],[-61,179],[-70,191],[-83,200],[-98,208],[-99,223],[-88,231],[-72,231],[-63,221],[-50,215],[-32,205],[-10,198],[16,203]]},
 {name:'East willow trail',width:1.25,pts:[[-20,172],[-7,177],[8,174],[22,174],[40,174],[62,169],[78,164],[88,163],[105,166],[117,178],[108,193],[96,207],[79,218],[73,237],[51,239],[45,226],[38,207],[20,205],[16,203]]},
 {name:'Herb trail shortcut',width:1.08,pts:[[8,174],[6,183],[9,190],[16,203]]},
 {name:'Northern pond shortcut',width:1.02,pts:[[22,174],[32,157],[49,145],[68,141],[75,142]]},
 
 {name:'Arrival bus spur',width:1.1,pts:[[-12,145],[-6,148],[2,148]]},
 {name:'Koi trail bus spur',width:1.1,pts:[[73,237],[78,243],[87,243]]},
 {name:'Lily pond dock approach',width:.94,pts:[[-40,173.4],[-40,172.4],[-40,172.15]]},
 {name:'West goldfish dock approach',width:.94,pts:[[-83,200],[-80,202],[-80,203.6]]},
 {name:'Central carp dock approach',width:.94,pts:[[30,205],[30,203],[30,201.4]]},
 {name:'Dragonfly pond dock approach',width:.94,pts:[[90,163.2],[90,162.8]]},
 {name:'Evening koi dock approach',width:.94,pts:[[60,238.7],[60,236],[60,234.9]]}
];
export const marshPaintPaths=[...PATHS.filter(p=>['marsh','picnic-marsh','picnic-lakeside'].includes(p.id)).map(p=>({name:p.id,width:1.35,pts:p.pts})),...marshRoutes.map(p=>({...p,pts:smoothPath(p.pts)}))];
function seg(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)}
export function marshPathClearance(x,z){let d=Infinity;for(const p of marshPaintPaths)for(let i=1;i<p.pts.length;i++)d=Math.min(d,seg(x,z,p.pts[i-1],p.pts[i])-p.width);return d}
export const marshDocks=PONDS.map(([x,z,rx,rz],i)=>({name:['Lily pond','Carp pool','Dragonfly pond','Goldfish pond','Evening koi pond'][i],x,z,rx,rz,sign:i===3?-1:1,start:z+(i===3?-1:1)*rz*(i===0?1.35:1.42),end:z+(i===3?-1:1)*rz*.67}));
export const marshLandmarks=[
 ['12_Willowfen_Fishing_Shelter',-53,172,.15,1,2.4],
 ['tp-bench',-85,204.2,.15,1,1.3],
 ['tp-bench',35,202,.25,1,1.3],
 ['tp-bench',97,161.5,.25,1,1.3],
 ['tp-bench',63,235,.2,1,1.3],
 ['09_Picnic_Basket',-74,240,.3,1.5,.5],
 ['direction_signpost',-25,175.9,.2,.78,.8],
 ['direction_signpost',10,177.2,.4,.78,.8],
 ['direction_signpost',48,169.5,.1,.78,.8],
 ['direction_signpost',-68.5,223.5,.1,.78,.8],
 ['direction_signpost',75.5,234,.3,.78,.8],
 ['tp-street_lantern',102,186,0,.54,.7],
 ['tp-street_lantern',65,234.3,0,.54,.7]
];
const glades=[[-53,173,6],[105,181,8],[-67,240,8],[-80,204,6],[30,201,6],[90,163,6],[60,235,7],[1,185,9],[51,149,8],[-54,213,8],[104,188,8],[18,224,8]];
const reserved=[[-9,130,5.4],[105,181,8.0],[-67,240,8.0],[2,144,6],[87,239,6],...marshLandmarks.map(([,x,z,,,r])=>[x,z,r]),...marshDocks.map(d=>[d.x,d.start,2.4])];
const margin=(x,z,r)=>!reserved.some(([a,b,c])=>Math.hypot(x-a,z-b)<r+c)&&!marshDocks.some(d=>Math.abs(x-d.x)<1.45+r&&z>Math.min(d.start,d.end)-r-1&&z<Math.max(d.start,d.end)+r+1);
const dry=(x,z)=>biomeAt(x,z)==='marsh'&&worldGround(x,z)>-.21&&!worldWaterBlocks(x,z,worldGround(x,z));
export function marshScatter(bounds){
 let seed=11228921;const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296),records={},trees=[],occupied=[],resources=[],waterRecords=[];
 const within=(x,z)=>x>bounds[0]+1&&x<bounds[1]-1&&z>bounds[2]+1&&z<bounds[3]-1;
 const add=(name,x,z,s,yaw)=>{(records[name]??=[]).push([x,z,s,yaw]);};
 function tree(x,z,name,s){if(!within(x,z)||!dry(x,z)||!growsHere(x,z,1.5*s)||!margin(x,z,1.6*s)||marshPathClearance(x,z)<1.4*s||trees.some(([a,b,S])=>Math.hypot(x-a,z-b)<2.1+s+S))return false;trees.push([x,z,s]);add(name,x,z,s,rnd()*6.28);return true;}
 // Willow curtains frame each pond, but never close over the approach.
 for(const [cx,cz,rx,rz] of PONDS)for(let i=0;i<22;i++){let a=i*Math.PI*2/22+.16,off=3+rnd()*4;tree(cx+Math.cos(a)*(rx+off),cz+Math.sin(a)*(rz+off),'Willow_Tree',1.0+rnd()*.56)}
 for(let i=0;i<1550;i++){let x=bounds[0]+rnd()*(bounds[1]-bounds[0]),z=bounds[2]+rnd()*(bounds[3]-bounds[2]);if(glades.some(([a,b,r])=>Math.hypot(x-a,z-b)<r)||rnd()<.38)continue;if(trees.length>225)break;let f=rnd();tree(x,z,f<.56?'Willow_Far':f<.85?'Birch_Far':'Oak_Far',.8+rnd()*.62)}
 function plant(name,x,z,s,shore=false){
 let r=name.includes('Shrub')?.8*s:name.includes('Rock')?1.2*s:name.includes('Fern')?1.7*s:name.includes('Flower')?.53*s:.33*s;
 if(!within(x,z)||!dry(x,z)||!margin(x,z,r)||marshPathClearance(x,z)<r+.25||trees.some(([a,b,S])=>Math.hypot(x-a,z-b)<.65*S+r)||occupied.some(([a,b,R])=>Math.hypot(x-a,z-b)<r+R*.65))return false;
 if(!shore&&!growsHere(x,z,.3))return false;
 occupied.push([x,z,r]);add(name,x,z,s,rnd()*6.28);return true;}
 // Reeds at water's edge, low flowers and stones on the dry banks; groups leave fishing access open.
 for(const [cx,cz,rx,rz] of PONDS){
   const d=marshDocks.find(v=>v.x===cx&&v.z===cz);for(let i=0;i<60;i++){let a=rnd()*6.28,k=.99+rnd()*.31,x=cx+Math.cos(a)*rx*k,z=cz+Math.sin(a)*rz*k;if(Math.abs(x-d.x)<2.7&&Math.abs(z-d.start)<8)continue;let h=worldGround(x,z);if(h>-.75&&h<.3&&marshPathClearance(x,z)>.6&&margin(x,z,.4)&&!occupied.some(([a,b])=>Math.hypot(x-a,z-b)<.7)){occupied.push([x,z,.45]);add(rnd()<.5?'CatTail_1':'CatTail_2',x,z,.52+rnd()*.38,a)}}
   for(let k=0;k<10;k++){let a=k*.628+.14+(rnd()-.5)*.2;
     for(let j=0;j<4;j++){let aa=a+(rnd()-.5)*.12,rr=1.05+rnd()*.1,x=cx+Math.cos(aa)*rx*rr,z=cz+Math.sin(aa)*rz*rr,h=worldGround(x,z);
       if(Math.abs(x-d.x)<2.5&&Math.abs(z-d.start)<7||h<-.24||!margin(x,z,.32)||marshPathClearance(x,z)<.45||occupied.some(([X,Z])=>Math.hypot(x-X,z-Z)<.38))continue;
       occupied.push([x,z,.35]);add(j%2?'CatTail_1':'CatTail_2',x,z,.72+rnd()*.29,aa)
     }
   }
   for(let i=0;i<155;i++){let a=rnd()*6.28,k=1.12+rnd()*.45,x=cx+Math.cos(a)*rx*k,z=cz+Math.sin(a)*rz*k;let n=['Flower_3_Group','Flower_4_Group','Forest_Blooming_Shrub','Forest_Soft_Shrub','Grass_Common_Short','Fern_1','Rock_Medium_2'][Math.floor(rnd()*7)];plant(n,x,z,n==='Fern_1'?.26+rnd()*.13:n.includes('Rock')?.34+rnd()*.35:.52+rnd()*.38,true)}
   // Floating lily clusters follow shallow perimeter, not the center or deck lane.
   for(let c=0;c<7;c++){let a=rnd()*6.28,rr=.62+rnd()*.19;for(let j=0;j<5;j++){let x=cx+Math.cos(a)*rx*rr+(rnd()-.5)*1.6,z=cz+Math.sin(a)*rz*rr+(rnd()-.5)*1.6;if(Math.abs(x-cx)<1.8&&Math.abs(z-d.end)<5||worldGround(x,z)>-.34)continue;waterRecords.push([j%4===0?'Water_Lily_Blossom_1':'Water_Lily_Leaf_1',x,z,2.0+rnd()*1.9,rnd()*6.28]);}}
 }
 // Flower drifts and short tufts through the entire path network.
 for(const p of marshPaintPaths){let walk=0,next=2;for(let i=1;i<p.pts.length;i++){let a=p.pts[i-1],b=p.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);walk+=l;if(walk<next||!l)continue;next=walk+3.6+rnd()*4;for(let j=0;j<7;j++){let off=(p.width+1.1+rnd()*3)*(rnd()<.5?-1:1),x=(a[0]+b[0])/2-dz/l*off+(rnd()-.5)*1.8,z=(a[1]+b[1])/2+dx/l*off+(rnd()-.5)*1.8;let n=['Flower_3_Group','Flower_4_Group','Grass_Common_Short','Grass_Common_Short','Forest_Blooming_Shrub'][Math.floor(rnd()*5)];plant(n,x,z,.55+rnd()*.4,true)}}}
 const gladePatches=[[-55,204],[-34,211],[1,186],[23,223],[48,148],[72,137],[103,189],[111,213],[-65,147],[-88,180],[-15,226],[107,132],[12,141],[-51,234]];
 for(const [cx,cz] of gladePatches)for(let j=0;j<60;j++){let a=rnd()*6.28,rr=Math.sqrt(rnd())*7,n=['Flower_3_Group','Flower_4_Group','Forest_Blooming_Shrub','Grass_Common_Short','Forest_Soft_Shrub'][Math.floor(rnd()*5)];plant(n,cx+Math.cos(a)*rr,cz+Math.sin(a)*rr,.6+rnd()*.4,true)}
 const resourceClusters=[
 ['Marsh arrival',-8,139,'blueberry',4],['Cooking deck',97,183,'mint',5],['Cooking deck',110,190,'blueberry',3],
 ['Lily pond',-51,170,'mint',5],['Lily pond',-48,157,'oyster',4],
 ['Goldfish pond',-72,206,'blueberry',5],['Goldfish pond',-88,224,'mint',4],
 ['Carp pool',38,187,'mint',5],['Carp pool',35,202,'blueberry',4],
 ['Dragonfly pond',104,151,'chamomile',5],['Dragonfly pond',79,151,'blueberry',5],
 ['Evening koi pond',69,223,'oyster',5],['Evening koi pond',53,234,'mooncap',1],
 ['Herb meadow',4,186,'mint',7],['Herb meadow',14,185,'chamomile',6],
 ['Berry bank',-54,209,'blueberry',7],['Berry bank',-48,214,'blackberry',4],
 ['Flower island',50,147,'lavender',7],['Flower island',57,151,'chamomile',7]
 ];
 const models={blueberry:'Blueberry_Ripe',blackberry:'Blackberry_Ripe',mint:'Mint_Ready',chamomile:'Chamomile_Ready',lavender:'Lavender_Ready',oyster:'Oyster_Patch',mooncap:'Mooncap_Patch'};
 function find(area,type,x,z){let r=type.includes('berry')?.75:.48;if(!within(x,z)||!dry(x,z)||!margin(x,z,r)||marshPathClearance(x,z)<r+.25||trees.some(([a,b,s])=>Math.hypot(x-a,z-b)<.72*s+r)||resources.some(n=>Math.hypot(n.x-x,n.z-z)<1.7))return false;resources.push({id:'marsh-'+resources.length,type,area,x,z,y:worldGround(x,z),yaw:rnd()*6.28,scale:type.includes('berry')?1.3:type==='mooncap'?1.45:type==='oyster'?1.3:.75,ready:true});return true;}
 for(const [area,cx,cz,type,count] of resourceClusters){for(let i=0,m=0;i<300&&m<count;i++){let a=rnd()*6.28,r=Math.sqrt(rnd())*6.9;if(find(area,type,cx+Math.cos(a)*r,cz+Math.sin(a)*r))m++}}
 // Findable plants on the connecting trails, in addition to the named banks.
 for(const p of marshPaintPaths.slice(3,7)){let walk=0,at=6;for(let i=1;i<p.pts.length;i++){let a=p.pts[i-1],b=p.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);walk+=l;if(walk<at||!l)continue;at=walk+12+rnd()*6;for(let j=0;j<8;j++){let off=(p.width+2+rnd()*3)*(rnd()<.5?-1:1),x=(a[0]+b[0])/2-dz/l*off,z=(a[1]+b[1])/2+dx/l*off;if(find('Trail finds',['mint','blueberry','chamomile'][Math.floor(rnd()*3)],x,z))break;}}}
 // Strip conflicting decorative plants, keep real gathered models.
 for(const [name,rs] of Object.entries(records))if(!/_(Tree|Far)$/.test(name))records[name]=rs.filter(([x,z])=>!resources.some(n=>Math.hypot(n.x-x,n.z-z)<(name.includes('Shrub')?1.3:.68)));
 return {records,trees,waterRecords,resources};
}
export async function marshTexture(T,bounds,trees){
 const W=2048,H=1100,[x0,x1,z0,z1]=bounds,sx=W/(x1-x0),sz=H/(z1-z0),c=document.createElement('canvas');c.width=W;c.height=H;let ctx=c.getContext('2d');const pos=(x,z)=>[(x-x0)*sx,(z-z0)*sz],load=n=>new Promise((r,j)=>{let a=new Image();a.onload=()=>r(a);a.onerror=j;a.src='./layout-assets/'+n+'.webp'});
 // Layer actual approved marsh materials (rather than tinting meadow grass brown).
 const [grass,shade,moss,dryMud,wetMud,worn]=await Promise.all(['meadow_grass','shaded_grass','marsh_moss','marsh_dry_mud','marsh_wet_mud','worn_grass'].map(load));
 function tile(img,m){let a=document.createElement('canvas');a.width=a.height=Math.round(sx*m);a.getContext('2d').drawImage(img,0,0,a.width,a.height);return ctx.createPattern(a,'repeat')}
 ctx.filter='saturate(.93) brightness(.95)';ctx.fillStyle=tile(shade,4.8);ctx.fillRect(0,0,W,H);ctx.filter='saturate(.92) brightness(1.02)';ctx.globalAlpha=.50;ctx.fillStyle=tile(moss,5.8);ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;ctx.filter='none';
 // Smooth, asymmetric patches follow each pond basin and spread through wet lowlands.
 const mw=512,mh=275,mask=document.createElement('canvas');mask.width=mw;mask.height=mh;const mc=mask.getContext('2d');
 const layer=document.createElement('canvas');layer.width=W;layer.height=H;const lc=layer.getContext('2d');
 const clamp=v=>Math.max(0,Math.min(1,v)),smooth=(a,b,v)=>{let f=clamp((v-a)/(b-a));return f*f*(3-2*f)};
 function field(x,z){return .5+.20*Math.sin(x*.089+Math.sin(z*.17)*1.4)+.17*Math.sin(z*.135+x*.035)+.12*Math.cos(x*.21-z*.16)+.06*Math.sin(x*.49+z*.38)}
 function paintSoil(img,wet){const m=mc.createImageData(mw,mh);for(let j=0;j<mh;j++)for(let i=0;i<mw;i++){
   let x=x0+i/(mw-1)*(x1-x0),z=z0+j/(mh-1)*(z1-z0),v=field(x,z),r=9;
   for(const [px,pz,rx,rz] of PONDS){const theta=Math.atan2((z-pz)/rz,(x-px)/rx),irregular=.10*Math.sin(theta*3+px*.08)+.065*Math.sin(theta*7+pz*.09);r=Math.min(r,Math.hypot((x-px)/rx,(z-pz)/rz)+irregular)}
   let shoreline=1-smooth(wet?1.13:1.28,wet?1.45:1.86,r+(v-.48)*.28);
   let patches=smooth(wet?.67:.39,wet?.88:.73,v)*(wet?.50:.91);
   let strength=Math.max(shoreline*(wet?.96:.92),patches);
   m.data[(j*mw+i)*4+3]=Math.round(strength*255);
 }mc.putImageData(m,0,0);
 lc.clearRect(0,0,W,H);lc.globalCompositeOperation='source-over';lc.filter=wet?'saturate(.68) brightness(.91) hue-rotate(5deg)':'saturate(.72) brightness(.96) hue-rotate(7deg)';
 lc.fillStyle=tile(img,wet?4.0:5.3);lc.fillRect(0,0,W,H);lc.filter='none';lc.globalCompositeOperation='destination-in';lc.drawImage(mask,0,0,W,H);lc.globalCompositeOperation='source-over';ctx.drawImage(layer,0,0);
 }
 paintSoil(dryMud,false);paintSoil(wetMud,true);
 for(const [x,z,s] of trees){let [X,Z]=pos(x+.4*s,z-.4*s),r=sx*2.8*s,g=ctx.createRadialGradient(X,Z,0,X,Z,r);g.addColorStop(0,'#24432980');g.addColorStop(1,'#24432900');ctx.fillStyle=g;ctx.fillRect(X-r,Z-r,r*2,r*2)}
 paintNaturalPaths(ctx,bounds,marshPaintPaths,worn,'marsh');
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}

export const MARSH_DESTINATIONS={
 'Marsh arrival':{info:'Follow the willow path; blueberries grow near the entrance.'},
 'Cooking deck':{info:'The east-side boardwalk kitchen has its own space off Dragonfly Trail. Gather mint and berries for recipes.'},
 'Lakeside picnic':{info:'Meet for a picnic or cook beyond the Goldfish Pond on the quieter western loop.',rest:true},
 'Lily pond':{info:'Find mint and oyster mushrooms on the banks. The fishing shelter and short dock give access to the deep pond.'},
 'Goldfish pond':{info:'West pond: fish from the boardwalk, pick mint and blueberries nearby.'},
 'Carp pool':{info:'Central pond: a dock and quiet bench for carp fishing, with mint and blueberries along the bank.'},
 'Dragonfly pond':{info:'Eastern pond: a fishing dock and dragonfly habitat among lilies. Gather chamomile and blueberries.'},
 'Evening koi pond':{info:'Southern pond: a lantern-lit fishing stop, oyster mushrooms and one night-only Mooncap. Golden koi is an existing evening catch.'},
 'Herb meadow':{info:'Mint and chamomile grow throughout the meadow for teas and cooking.'},
 'Berry bank':{info:'Search for ripe blueberries and blackberries beside the western trail.'},
 'Flower island':{info:'Lavender and chamomile along a quiet northern trail, with flower drifts and trees.'},
 'Bus stop':{info:'Bus access at the marsh entrance, away from the fishing ponds.'},
 'Koi trail bus':{info:'Return bus at the far end of the eastern loop.'}
};
