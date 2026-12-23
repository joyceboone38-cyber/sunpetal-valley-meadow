// Forest-only layout refinement. Canonical coordinates, original terrain and approved GLBs.
// No geometry edits, no new gameplay/colliders, no Meshy generation.
import baseline,{isArrivalArea} from './forest-entry-baseline.mjs';
import {worldGround,worldWaterBlocks,growsHere,biomeAt,PATHS} from './world-terrain.js';
export const forestGlades=[
  {name:'Cookout grove',x:-194,z:132,rx:7.8,rz:6.3},
  {name:'Woodcutting camp',x:-247,z:175,rx:8,rz:6.9},
  {name:'Mushroom hollow',x:-243,z:201,rx:7.3,rz:7.1},
  {name:'Ancient grove',x:-232,z:224,rx:8.6,rz:8},
  {name:'Fern & herb glade',x:-222,z:188,rx:6.7,rz:6.5},
  {name:'Hilltop picnic',x:-197,z:218,rx:9.1,rz:7.4},
  {name:'Wildflower clearing',x:-155,z:218,rx:10,rz:8.2},
  {name:'Rain shelter',x:-157,z:174,rx:7.5,rz:6.7},
  {name:'Quiet stone garden',x:-193,z:194,rx:7,rz:6},
  {name:'Arrival overlook',x:-166,z:150,rx:5.4,rz:5.2}
];
export const forestPaths=[
 {name:'Cooking clearing approach',width:1.05,pts:[[-183.5,139.2],[-187.5,138.3],[-191.5,138.5],[-194,138.5]]},
 {name:'Western trail',width:1.24,pts:[[-190,150],[-211,148],[-227,155],[-244,166],[-255,180],[-252,200],[-245,218],[-228,232],[-208,231]]},
 {name:'Southern trail',width:1.24,pts:[[-208,231],[-186,224],[-166,231],[-146,218],[-140,197],[-147,180]]},
 {name:'Eastern return',width:1.15,pts:[[-147,180],[-147,161],[-151,144],[-166,141],[-182,149],[-190,150]]},
 {name:'Heartwood shortcut',width:1.02,pts:[[-244,166],[-226,177],[-211,190],[-195,199],[-176,187],[-147,180]]},
 {name:'Picnic shortcut',width:.93,pts:[[-211,190],[-211,207],[-208,231]]},
 {name:'Woodcutting entrance',width:.88,pts:[[-249,173],[-247,175],[-244,176]]},
 {name:'Mushroom hollow approach',width:.83,pts:[[-253,199],[-248,200],[-246,201]]},
 {name:'Ancient grove approach',width:.87,pts:[[-237,226],[-235,224],[-233,224]]},
 {name:'Herb glade approach',width:.82,pts:[[-219,183],[-222,186],[-222,188]]},
 {name:'Picnic approach',width:.88,pts:[[-210,216],[-204,217],[-200,218]]},
 {name:'Wildflower approach',width:.83,pts:[[-151,221],[-155,220],[-157,219]]},
 {name:'Shelter approach',width:.84,pts:[[-147,177],[-151,175],[-154,174]]},
 {name:'Stone garden approach',width:.82,pts:[[-195,199],[-193,196],[-193,194]]}
];
// Reused existing Sunpetal props: coordinates, rotation, model scale, clearance.
export const forestLandmarks=[
 ['10_Forest_Log_Rack',-244.8,172.9,.25,1.25,1.5],
 ['11_Forest_Rain_Shelter',-158.8,173.8,Math.PI*.5,1.15,2.4],
 ['tp-bench',-198,215.8,.2,1.0,1.4],['tp-bench',-194.5,219.5,-1.3,1,1.4],
 ['09_Picnic_Basket',-197,217,.3,1.8,.55],
 ['tp-bench',-156.7,215.2,.3,1,1.4],
 ['tp-bench',-164,150.8,-.8,1,1.4],
 ['tp-bench',-190.4,192.3,-1.1,1,1.4],
 ['direction_signpost',-192.8,153.8,.1,.8,.9],
 ['direction_signpost',-243.3,169.7,.4,.8,.9],
 ['direction_signpost',-214.2,189.8,.3,.8,.9],
 ['direction_signpost',-206,227.5,.1,.8,.9],
 ['direction_signpost',-149.5,183.6,-.5,.8,.9],
 ['tp-street_lantern',-199.6,215.6,0,.56,.7],
 ['tp-street_lantern',-158.3,171.2,0,.56,.7],
 ['Rock_Medium_1',-197,191,.5,.95,1.7],
 ['Rock_Medium_2',-194.2,189.0,1.6,.83,1.5],
 ['Rock_Medium_1',-191,189.1,2.2,.58,1.2],
 ['Rock_Medium_2',-241,202,1.3,.7,1.3],
 ['Rock_Medium_1',-244,204,.3,.58,1.15],
 ['Oak_Tree',-235.1,219.5,1.2,2.75,3.4],
 ['Oak_Tree',-228.3,223.4,.7,1.7,3.0],
 ['Oak_Tree',-235,231.7,2.0,1.65,2.9]
];
export function smoothPath(pts){let p=pts.map(a=>[...a]);for(let j=0;j<3;j++){let q=[p[0]];for(let i=0;i<p.length-1;i++){let a=p[i],b=p[i+1];q.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}q.push(p.at(-1));p=q}return p}
export const paintedPaths=[...PATHS.filter(p=>p.id==='forest'||p.id==='picnic-forest').map(p=>({name:p.id,width:1.38,pts:p.pts})),...forestPaths.map(p=>({...p,pts:smoothPath(p.pts)}))];
function lineDistance(x,z,a,b){let dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)}
export function pathClearance(x,z){let best=Infinity;for(const r of paintedPaths)for(let i=1;i<r.pts.length;i++)best=Math.min(best,lineDistance(x,z,r.pts[i-1],r.pts[i])-r.width);return best}
function ring(x,z,g){return Math.hypot((x-g.x)/g.rx,(z-g.z)/g.rz)}
const protectedAnchors=[[-176.5,127.5,5.8],[-194,132,7.5],[-197,143,5.5],[-197,217.4,1.8],...forestLandmarks.map(([,x,z,,,r])=>[x,z,r])];
const reserved=(x,z,r)=>protectedAnchors.some(([a,b,c])=>Math.hypot(x-a,z-b)<c+r);
function generateForestScatter(bounds){
 let seed=964710;const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);const records={},trees=[],groundItems=[];
 const inBounds=(x,z)=>x>bounds[0]+1&&x<bounds[1]-1&&z>bounds[2]+1&&z<bounds[3]-1;
 const viable=(x,z,r)=>inBounds(x,z)&&biomeAt(x,z)==='forest'&&growsHere(x,z,r)&&!reserved(x,z,r)&&pathClearance(x,z)>r+.24&&!worldWaterBlocks(x,z,worldGround(x,z));
 const add=(n,x,z,s,r)=>{const a=[x,z,s,r];(records[n]??=[]).push(a);return a};
 const hubs=[...forestGlades.map(g=>[g.x,g.z]),[-254,184],[-252,211],[-241,230],[-213,238],[-181,234],[-136,210],[-136,181],[-155,190],[-174,212],[-230,201],[-180,116],[-192,126],[-162,137],[-171,157],[-185,171],[-205,183],[-226,181],[-237,162],[-233,141],[-215,132],[-200,139],[-185,125],[-166,131],[-179,166],[-214,159],[-236,151],[-218,179],[-223,191],[-214,201],[-191,201],[-176,190],[-173,180],[-202,181],[-187,177]];
 const groveDist=(x,z)=>Math.min(...hubs.map(([a,b])=>Math.hypot(x-a,z-b)));
 const variants=['Oak','Oak','Birch','Pine','Pine'];
 const tryTree=(x,z,detail)=>{let s=.91+rnd()*.72,r=1.18*s;if(!viable(x,z,r)||forestGlades.some(g=>ring(x,z,g)<1.02+s*.1)||trees.some(([a,b,k])=>Math.hypot(x-a,z-b)<1.58+(s+k)*.92))return;
  let kind=variants[Math.floor(rnd()*variants.length)]; if(x<-216&&rnd()<.55)kind='Pine'; if(z<138&&rnd()<.45)kind='Birch'; const yaw=rnd()*Math.PI*2;
  const near=detail&&pathClearance(x,z)<13;trees.push(add(kind+(near?'_Tree':'_Far'),x,z,s,yaw));
 };
 // Irregular grove groups with gaps between them; a dense distant edge frames the paths.
 for(let k=0;k<1250;k++){
  let x=bounds[0]+rnd()*(bounds[1]-bounds[0]),z=bounds[2]+rnd()*(bounds[3]-bounds[2]);
  const near=pathClearance(x,z)<24;if(near){if(groveDist(x,z)>12&&rnd()<.87)continue;}else if(rnd()<.30)continue;
  tryTree(x,z,near);
 }
 for(const [x,z] of hubs)for(let j=0;j<14;j++){const a=rnd()*6.28,r=3+rnd()*10;tryTree(x+Math.cos(a)*r,z+Math.sin(a)*r,true)}
 // Ground cover is collected in natural drifts rather than evenly sprinkled.
 const flowers=['Flower_3_Group','Flower_4_Group','Bush_Common_Flowers'];
 const plant=(n,x,z,s,yaw)=>{
 // Authored foliage was built at mixed scales; fit instance size, never decimate.
 let r=.4*s;if(n==='Fern_1'){s*=.33;r=6.4*s;}else if(n.includes('Rock')){s*=.66;r=2.6*s;}else if(n.includes('Bush')){s*=.78;r=1.44*s;}else if(n.includes('Grass')){s*=.61;r=.67*s;}else if(n.includes('Flower')){s*=.60;r=1.26*s;}else if(n.includes('Log'))r=.57*s;else if(n.includes('Stump'))r=.57*s;else if(n==='Mushroom_Common')r=.56*s;
 if(!viable(x,z,r)||trees.some(([a,b,k])=>Math.hypot(x-a,z-b)<.4+k*.54)||groundItems.some(([a,b,rad])=>Math.hypot(x-a,z-b)<rad+r*.65))return false;
 groundItems.push([x,z,r]);add(n,x,z,s,yaw);return true};
 const clusters=[...hubs,[-172,135],[-190,134],[-180,146],[-193,160],[-204,164],[-218,159],[-224,154],[-230,164],[-212,172],[-207,149],[-183,157],[-177,149],[-207,189],[-202,197],[-184,189],[-191,185],[-214,184]];
 for(let k=0;k<clusters.length;k++){
   const [x,z]=clusters[k],palette=k%3===0?['Fern_1','Fern_1','Grass_Common_Tall','Grass_Common_Short','Bush_Common']:k%3===1?['Grass_Common_Short','Grass_Common_Tall','Fern_1','Flower_3_Group','Bush_Common_Flowers']:['Grass_Common_Short','Fern_1','Grass_Common_Tall','Mushroom_Common','Grass_Common_Short'];
   for(let j=0;j<(Math.hypot(x+198,z-151)>30?27:36);j++){const a=rnd()*6.28,r=Math.sqrt(rnd())*(3.4+rnd()*2),n=palette[Math.floor(rnd()*palette.length)];plant(n,x+Math.cos(a)*r,z+Math.sin(a)*r,.56+rnd()*.53,rnd()*6.28)}
   if(k%2===0)for(let j=0;j<5;j++){const a=rnd()*6.28,r=1.5+rnd()*3.4;plant(j%2?'Rock_Medium_1':'Rock_Medium_2',x+Math.cos(a)*r,z+Math.sin(a)*r,.48+rnd()*.62,rnd()*6.28)}
 }
 // Plant a broken ribbon of short grass, flowering clumps and ferns outside
 // the actual walking width, using existing instance meshes rather than new assets.
 for(const p of paintedPaths.filter(p=>!['forest','picnic-forest'].includes(p.name))){let acc=0;for(let i=1;i<p.pts.length;i++){const [x,z]=p.pts[i-1],[a,b]=p.pts[i],dx=a-x,dz=b-z,L=Math.hypot(dx,dz);if(!L)continue;acc+=L;if(acc<1.8)continue;acc=0;for(const side of [-1,1]){if(rnd()<.23)continue;for(let j=0;j<3;j++){let off=(p.width+.8+rnd()*1.7)*side,t=rnd(),X=x+dx*t-dz/L*off,Z=z+dz*t+dx/L*off,n=j===0?'Grass_Common_Short':j===1?'Grass_Common_Tall':rnd()<.4?'Flower_3_Group':'Fern_1';plant(n,X,Z,.65+rnd()*.45,rnd()*6.28)}}}}
 // Themed gathering pockets: distinctive resources and scenery, not random duplicates.
 function themed(x,z,rx,rz,palette,n,lo=.65,hi=1.2){
   for(let j=0;j<n;j++){let a=rnd()*6.28,r=Math.sqrt(rnd()),f=palette[Math.floor(rnd()*palette.length)];plant(f,x+Math.cos(a)*r*rx,z+Math.sin(a)*r*rz,lo+(hi-lo)*rnd(),a)}
 }
 themed(-247,175,7,6,['Oak_Stump','Oak_Log','Twig_Bundle','Oak_Log','Oak_Stump'],55,.85,1.3);
 themed(-243,201,7,6,['Mushroom_Common','Chanterelle_Patch','Mushroom_Common','Fern_1','Bush_Common'],105,.75,1.4);
 themed(-232,224,8,7,['Fern_1','Mushroom_Common','Oak_Log','Rock_Medium_1','Bush_Common'],70,.8,1.35);
 themed(-222,188,6,6,['Fern_1','Mint_Ready','Fern_1','Chamomile_Ready','Grass_Common_Short'],80,.6,1.1);
 themed(-197,218,8,6,['Flower_3_Group','Grass_Common_Short','Bush_Common_Flowers','Flower_4_Group'],70,.65,1.05);
 themed(-155,218,9,8,['Flower_3_Group','Flower_4_Group','Lavender_Ready','Chamomile_Ready','Bush_Common_Flowers'],185,.7,1.2);
 for(const [x,z] of [[-159,214],[-160,219],[-154,211],[-150,215],[-161,222]])themed(x,z,2.5,2.2,['Flower_3_Group','Flower_4_Group','Lavender_Ready','Chamomile_Ready'],40,.62,.9);
 themed(-157,174,6,5,['Fern_1','Bush_Common','Flower_3_Group','Grass_Common_Short'],60,.75,1.2);
 themed(-193,194,6,5,['Rock_Medium_1','Rock_Medium_2','Fern_1','Bush_Common_Flowers'],60,.8,1.2);
 themed(-166,150,5,4,['Flower_4_Group','Bush_Common','Grass_Common_Short'],35,.7,1.1);
 // Deliberate broken drifts every few metres around trail edges, plus colorful small openings
 // in otherwise empty stretches. Short flowers keep the view from feeling planted in clumps.
 for(const p of paintedPaths.slice(2,7)){let walked=0,at=4;for(let i=1;i<p.pts.length;i++){
 const a=p.pts[i-1],b=p.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);walked+=l;if(!l||walked<at)continue;at=walked+5+rnd()*5;
 const side=rnd()<.5?-1:1,off=(p.width+2+rnd()*3)*side,x=(a[0]+b[0])/2-dz/l*off,z=(a[1]+b[1])/2+dx/l*off;
 themed(x,z,2.7,2.3,['Flower_3_Group','Flower_4_Group','Grass_Common_Short','Bush_Common_Flowers','Flower_4_Group'],17,.55,.9);
 }}
 // Fill the outer perimeter with a few more floral drifts; the wildflower clearing remains
 // richer in herbs and is never the only place to see blooms.
 for(const [x,z] of [[-260,163],[-256,216],[-239,238],[-218,241],[-177,237],[-151,233],[-132,204],[-135,174],[-167,165],[-213,160]])themed(x,z,3.2,3.1,['Flower_3_Group','Flower_4_Group','Bush_Common_Flowers','Grass_Common_Short'],22,.6,.95);
 return {records,trees:[...trees,...forestLandmarks.filter(a=>a[0]==='Oak_Tree').map(([,x,z,,s])=>[x,z,s])],groundItems};
}
// Keep all distant placement records bit-for-bit from the accepted forest pass.
export function forestScatter(bounds){
 const next=generateForestScatter(bounds),records={};
 for(const key of new Set([...Object.keys(baseline.records),...Object.keys(next.records)])){
  records[key]=[...(baseline.records[key]??[]).filter(([x,z])=>!isArrivalArea(x,z)).map(r=>[...r]),...(next.records[key]??[]).filter(([x,z])=>isArrivalArea(x,z))];
 }
 return {records,trees:[...baseline.trees.filter(([x,z])=>!isArrivalArea(x,z)),...next.trees.filter(([x,z])=>isArrivalArea(x,z))],groundItems:[...baseline.groundItems.filter(([x,z])=>!isArrivalArea(x,z)),...next.groundItems.filter(([x,z])=>isArrivalArea(x,z))]};
}
// Texture composition reuses the original hand-painted grass tiles. Soft, textured dirt
// paths and ground shade are painted onto the terrain UVs instead of hovering strips.
export async function forestGroundTexture(T,bounds,trees){
 const W=2048,H=1754,[x0,x1,z0,z1]=bounds,sx=W/(x1-x0),sz=H/(z1-z0);
 const c=document.createElement('canvas');c.width=W;c.height=H;const ctx=c.getContext('2d');
 const load=n=>new Promise((resolve,reject)=>{const a=new Image();a.onload=()=>resolve(a);a.onerror=reject;a.src='./layout-assets/'+n+'.webp'});
 const [shade,worn,meadow]=await Promise.all(['shaded_grass','worn_grass','meadow_grass'].map(load));
 const tile=(image,size)=>{const b=document.createElement('canvas');b.width=b.height=size;b.getContext('2d').drawImage(image,0,0,size,size);return ctx.createPattern(b,'repeat')};
 const act=(x,z)=>[(x-x0)*sx,(z-z0)*sz];
 ctx.filter='hue-rotate(17deg) saturate(1.14) brightness(1.12)';ctx.fillStyle=tile(shade,Math.round(4.2*sx));ctx.fillRect(0,0,W,H);ctx.filter='none';ctx.fillStyle='#78a45c29';ctx.fillRect(0,0,W,H);
 // Broad warm pools of meadow texture where sunlight reaches the floor.
 for(const g of forestGlades){const [x,z]=act(g.x,g.z);ctx.save();ctx.translate(x,z);ctx.scale(g.rx*sx,g.rz*sz);const grad=ctx.createRadialGradient(0,0,.18,0,0,1.5);grad.addColorStop(0,'#b3c67a88');grad.addColorStop(.65,'#a9c27555');grad.addColorStop(1,'#a9c27500');ctx.fillStyle=grad;ctx.fillRect(-1.5,-1.5,3,3);ctx.restore()}
 // The gathering clearings also have tinted patches of plant cover on the ground.
 for(const [cx,cz,rx,rz,col] of [[-159,214,3.1,2.2,'#9e9c567a'],[-160,219,3,2.5,'#b29f635e'],[-154,211,3.4,2.6,'#918c9150'],[-150,215,2.7,2.4,'#a4a05e66'],[-161,222,2.6,2.4,'#a49b7c55'],[-243,201,6.2,5.4,'#85734f66'],[-222,188,4.8,4.1,'#719e6c80'],[-193,194,4.3,3.5,'#9f97716b'],[-247,175,5,4,'#aa865a50'],[-235.1,219.5,5.8,4.8,'#8c704b99'],[-228.3,223.4,4.6,3.9,'#82794d77'],[-235,231.7,4.1,3.6,'#8b745077']]){
  const [x,z]=act(cx,cz);ctx.save();ctx.translate(x,z);ctx.scale(rx*sx,rz*sz);const grad=ctx.createRadialGradient(0,0,.05,0,0,1);grad.addColorStop(0,col);grad.addColorStop(1,col.slice(0,7)+'00');ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 // Dappled foliage shadows, soft enough for stylised painted ground.
 for(const [x,z,s] of trees){const [a,b]=act(x+.65*s,z-.42*s),r=2.45*s*sx;const g=ctx.createRadialGradient(a,b,r*.12,a,b,r);g.addColorStop(0,'#2539268c');g.addColorStop(.45,'#213c2454');g.addColorStop(1,'#243e2200');ctx.fillStyle=g;ctx.fillRect(a-r,b-r,2*r,2*r)}
 const stroke=(p,w,color)=>{ctx.beginPath();p.pts.forEach(([x,z],i)=>{const [a,b]=act(x,z);i?ctx.lineTo(a,b):ctx.moveTo(a,b)});ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=w*sx;ctx.strokeStyle=color;ctx.stroke()};
 // First capture irregular worn-grass transition, then the softer walkable center.
 const pathPattern=tile(worn,Math.round(3.1*sx));
 const dirt=document.createElement('canvas');dirt.width=dirt.height=Math.round(3.3*sx);const dc=dirt.getContext('2d');dc.filter='grayscale(1) contrast(.72) brightness(1.3)';dc.drawImage(worn,0,0,dirt.width,dirt.height);dc.filter='none';dc.globalCompositeOperation='color';dc.fillStyle='#caa271';dc.fillRect(0,0,dirt.width,dirt.height);dc.globalCompositeOperation='source-over';const dirtPattern=ctx.createPattern(dirt,'repeat');
 // Feather edges into the leaf litter; keep one continuous textured track.
 for(const p of paintedPaths){ctx.filter='blur(5px)';stroke(p,p.width*2+.65,pathPattern);ctx.filter='blur(2px)';stroke(p,p.width*2-.15,dirtPattern);ctx.filter='none'}
 // Tiny irregular dirt and foliage flecks along trail borders.
 let seed=3241;const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 for(const p of paintedPaths)for(let i=1;i<p.pts.length;i++){const a=p.pts[i-1],b=p.pts[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(!l)continue;for(let j=0;j<Math.ceil(l*8);j++){let t=rnd(),off=(rnd()<.5?-1:1)*p.width*(.66+.65*rnd()),[X,Z]=act(a[0]+dx*t-dz/l*off,a[1]+dz*t+dx/l*off);ctx.fillStyle=rnd()<.55?'#e9c78a38':'#72794753';ctx.beginPath();ctx.ellipse(X,Z,1.3+rnd()*2.7,1+rnd()*1.6,rnd()*6.28,0,6.28);ctx.fill()}}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}

// Grass only: match the actual triangulated landscape, then embed the stems.
// Bounds and vertex spacing match the forest groundMesh() calculation.
export function forestGrassSeatY(x,z,scale,asset,bounds){
 const [x0,x1,z0,z1]=bounds,nx=Math.ceil((x1-x0)/1.05),nz=Math.ceil((z1-z0)/1.05);
 const gx=Math.max(0,Math.min(nx-1e-8,(x-x0)*nx/(x1-x0))),gz=Math.max(0,Math.min(nz-1e-8,(z-z0)*nz/(z1-z0)));
 const i=Math.floor(gx),j=Math.floor(gz),u=gx-i,v=gz-j;
 const X=k=>x0+(x1-x0)*k/nx,Z=k=>z0+(z1-z0)*k/nz;
 const a=worldGround(X(i),Z(j)),b=worldGround(X(i+1),Z(j)),c=worldGround(X(i),Z(j+1)),d=worldGround(X(i+1),Z(j+1));
 // The terrain mesh shares the diagonal between its top-right and bottom-left vertices.
 const surface=u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
 const stemDepth=(asset==='Grass_Common_Tall'?.43:.33)*scale;
 return surface-stemDepth;
}
