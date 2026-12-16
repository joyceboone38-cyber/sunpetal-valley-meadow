import * as T from './vendor/three.module.min.js';
import {HUB_PADS,HUB_SOLIDS} from './hub-layout.js';
import {hubTerrain,inHub} from './hub-world.js';
import {stoneAt} from './sound-cues.mjs?v=1';
import {BLOSSOMS} from './blossom-trees.mjs?v=orchard-gardens-1';
import {NEIGHBOR_HOMES,neighborPoint} from './neighbor-homes.mjs';
import {worldUVs,usePathMaterial} from './reef-path-materials.js';

const prefs={
  daisy:['environment/orchard/meadow-daisies.glb',.50,.45],
  pink:['environment/orchard/cottage-pinks.glb',.71,.46],
  iris:['environment/orchard/riverbank-irises.glb',.78,.39],
  green:['environment/farm-v2/orchard/lod1/apple_tree_empty.glb',3.9,1.36,.54],
  peach:['environment/farm-v2/orchard/lod1/peach_tree_empty.glb',3.6,1.22,.54],
  bush:['environment/nature/Bush_Common_Flowers.glb',.79,.61],
  rock:['environment/nature/Rock_Medium_2.glb',.62,.49,.43],
  reeds:['environment/pond/CatTail_2.glb',.72,.34],
  bench:['environment/props/tp-bench.glb',.91,.95,.62],
  fence:['environment/fence/Fence_Straight_4m.glb',.91,1.63,.42],
  bed:['environment/props/soil-plot.glb',.26,.89,.41],
  planter:['town/pr/flower_planter.glb',.66,.54,.42],
  cart:['town/pr/apple_market_cart.glb',2.02,1.3,.82],
  cafe:['environment/props/gc-cafe-sidewalk-table-set.glb',1.65,1.19,.72],
};
const family=['daisy','pink','bush'];
const routeW=[[-36,-46],[-46,-37],[-50,-29],[-49,-21],[-41,-15],[-42,-8],[-50,2],[-48,9],[-44,15],[-50,21]];
const routeE=[[44,-38],[49,-30],[52,-23],[49,-19],[42,-14],[39,-9],[44,-1],[50,5],[48,12],[45,19]];
const riverWalkW=[[-58,34],[-51,34],[-44,33],[-37,34],[-31,32.8],[-24,33],[-17,34]];
const riverWalkE=[[35,36],[42,35],[50,35.6],[57,36],[66,35]];
const pathSpecs=[
  [routeW,.61],[routeE,.63],[riverWalkW,.49],[riverWalkE,.48],
];
const curves=pathSpecs.map(([points,half])=>({curve:new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z))),half}));
const pathSamples=curves.flatMap(({curve})=>curve.getPoints(Math.ceil(curve.getLength()*2)));
function pathGap(x,z){return Math.min(...pathSamples.map(p=>Math.hypot(x-p.x,z-p.z)));}
const reserve=[];
for(const h of NEIGHBOR_HOMES){
  for(const [x0,x1,z0,z1] of h.walls){
    const [x,z]=neighborPoint(h,(x0+x1)/2,(z0+z1)/2);
    reserve.push([x,z,(x1-x0)*h.scale/2,(z1-z0)*h.scale/2,h.yaw]);
  }
  for(let n=1;n<h.path.length;n++){
    const a=neighborPoint(h,...h.path[n-1]),b=neighborPoint(h,...h.path[n]);
    for(let i=0;i<=12;i++)reserve.push([T.MathUtils.lerp(a[0],b[0],i/12),T.MathUtils.lerp(a[1],b[1],i/12),.88,.88,0]);
  }
}
const blocked=(x,z,r)=>[...HUB_SOLIDS,...reserve].some(([cx,cz,hx,hz,yaw])=>{
  const dx=x-cx,dz=z-cz,c=Math.cos(yaw),s=Math.sin(yaw);
  return Math.abs(dx*c-dz*s)<hx+r&&Math.abs(dx*s+dz*c)<hz+r;
});
const homeClear=(x,z,r)=>!Object.values(HUB_PADS).some(p=>Math.abs(p.c[0]-x)<p.half[0]+1+r&&Math.abs(p.c[1]-z)<p.half[1]+1+r);
const bridgeClear=(x,z,r)=>![0,30].some(bx=>Math.abs(x-bx)<3.35+r&&z>20-r&&z<39+r);
const terrainClear=(x,z,r)=>inHub(x,z)&&hubTerrain(x,z)>-.17&&[0,1,2,3].every(i=>hubTerrain(x+Math.cos(i*Math.PI/2)*Math.min(r,.55),z+Math.sin(i*Math.PI/2)*Math.min(r,.55))>-.22);
const treeGap=(x,z)=>Math.min(...BLOSSOMS.map(t=>Math.hypot(t.x-x,t.z-z)));
const offStone=(x,z,r)=>!stoneAt(x,z)&&[0,1,2,3].every(i=>!stoneAt(x+Math.cos(i*Math.PI/2)*r,z+Math.sin(i*Math.PI/2)*r));
const filled=[];
const rng=(seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296))(739253);
function put(k,x,z,yaw=0,s=1,{paving=false,skipPath=false}={}){
  const [,h,r,col]=prefs[k],rad=r*s;
  if(!terrainClear(x,z,rad)||!bridgeClear(x,z,rad)||!homeClear(x,z,rad)||Math.hypot(x,z)<7.5+rad)return false;
  if(blocked(x,z,rad+.22)||(!paving&&!offStone(x,z,rad+.15)))return false;
  if(!skipPath&&pathGap(x,z)<rad+.87)return false;
  if(treeGap(x,z)<rad+(k==='green'||k==='peach'?2.65:.77))return false;
  if(filled.some(p=>Math.hypot(p.x-x,p.z-z)<(p.rad+rad)*.75))return false;
  filled.push({k,x,z,yaw,s,h:h*s,rad,col:col?col*s:0});return true;
}
function plantRing(x,z,kinds,count,spread){
  for(let j=0;j<count;j++)for(let attempt=0;attempt<5;attempt++){
    const a=j*2.39996+rng()*.53,d=(.17+.83*Math.sqrt(rng()))*spread;
    const kind=kinds[j%kinds.length];
    if(put(kind,x+d*Math.cos(a),z+d*Math.sin(a),rng()*Math.PI*2,.76+rng()*.42))break;
  }
}

// Green trees offer contrast to the two blossom palettes, with gaps between clumps.
for(const [x,z,k] of [
 [-55,-43,'green'],[-42,-52,'peach'],[-60,-31,'peach'],[-55,-8,'green'],[-60,7,'peach'],[-49,18,'green'],
 [48,-51,'green'],[59,-43,'peach'],[58,-31,'green'],[55,-8,'peach'],[55,4,'green'],[51,20,'peach']
])for(const [dx,dz] of [[0,0],[2,0],[-3,1],[2,3]])if(put(k,x+dx,z+dz,rng()*6.28,.90+rng()*.19))break;
for(const [x,z] of [[-51,-39],[-43,-31],[-54,-24],[-44,-19],[-58,-11],[-47,1],[-51,13],[-43,20],[46,-40],[55,-32],[48,-25],[56,-16],[45,-10],[50,2],[57,10],[46,18]]){
  put('rock',x,z,rng()*6.28,.93+rng()*.61);
  plantRing(x,z,family,4,2.5);
}

// Cottage borders sit around the neighboring houses, not the player home, its trees or Build Mode lot.
for(const h of NEIGHBOR_HOMES){
  for(const side of [-1,1]){
    const [x,z]=neighborPoint(h,side*4.25,2.55);
    plantRing(x,z,['pink','daisy','bush'],5,1.75);
    const [fx,fz]=neighborPoint(h,side*4.55,-.65);
    put('fence',fx,fz,h.yaw+Math.PI/2,.86);
  }
  if(h.id!=='Rose_Mushroom'){
    for(const [dx,dz] of [[-4.15,3.55],[4.40,3.55],[4.50,-3.35],[-4.10,-3.80],[-2.3,-4.35]]){const [x,z]=neighborPoint(h,dx,dz);if(put('bed',x,z,h.yaw,1.14))break;}
  }
}
for(const [x,z,rot] of [[-51,-22,.8],[-46,10,-.34],[53,-23,-.47],[46,11,.62],[-39,19,.25],[37,20,-.24]])for(const [dx,dz] of [[0,0],[-1.5,1.2],[1.6,-1.5],[-2.6,0],[2.6,0]])if(put('bench',x+dx,z+dz,rot))break;

// Furniture stays against shop edges, out of central routes and doorways.
for(const [k,x,z,yaw] of [
 ['cart',-6.2,-11.0,.03],['cafe',18.8,-12.6,.10],['bench',-24.6,-16.3,-.13],['bench',24.5,-15.7,.21],
 ['planter',-13.6,-12.4,.08],['planter',9.4,-12.9,-.22],['planter',-15.8,7.8,.38],['planter',15.0,6.9,-.34],
 ['planter',-24.5,13.2,.20],['planter',24.9,12.8,.35],['planter',6.0,-24.8,.10]
])put(k,x,z,yaw,1,{paving:true});

// Riverbank shelves, spread in pockets so the water edge and footbridge mouths stay readable.
for(const x of [-58,-51,-44,-36,-29,-21,-13,-6,8,14,21,38,46,53,61]){
 for(const side of [-1,1]){
  let bank;
  for(let step=0;step<17;step++){
    const z=28+side*(2.9+step*.45);
    if(terrainClear(x,z,.42)&&offStone(x,z,.74)&&bridgeClear(x,z,.6)){bank=z;break;}
  }
  if(bank===undefined)continue;
  put('reeds',x,bank,.8+rng()*5,.83+rng()*.39);
  put('rock',x-1.32,bank+side*.70,rng()*6.28,.69+rng()*.40);
  plantRing(x+.95,bank+side*1.36,['iris','iris','daisy'],3,1.54);
 }
}

function trails(height){
 const positions=[],colors=[],indices=[];
 for(const {curve,half} of curves){
  const n=Math.ceil(curve.getLength()/.30),edge=positions.length/3,row=5;
  for(let i=0;i<=n;i++){
   const t=i/n,p=curve.getPointAt(t),normal=curve.getTangentAt(t),width=half*(.92+.18*Math.sin(t*23)+.075*Math.cos(t*44));
   for(let k=0;k<row;k++){
    const s=(k-2)*.5,x=p.x+normal.z*width*s,z=p.z-normal.x*width*s;
    const on=homeClear(x,z,0)&&bridgeClear(x,z,0)&&terrainClear(x,z,0)&&offStone(x,z,.15)&&!blocked(x,z,.35)&&treeGap(x,z)>.82;
    positions.push(x,height(x,z)+.025,z);
    colors.push(1,1,1,on?Math.min(1,i*.30,(n-i)*.30)*(k===0||k===row-1?0:.92):0);
   }
   if(i)for(let k=0;k<row-1;k++){
    const a=edge+(i-1)*row+k;
    indices.push(a,a+row,a+1,a+1,a+row,a+row+1);
   }
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,4));g.setIndex(indices);g.computeVertexNormals();worldUVs(g);
 const m=new T.MeshStandardMaterial({color:'#c9a674',roughness:.94,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
 usePathMaterial(m,'sand');
 const trail=new T.Mesh(g,m);trail.name='Two orchard walks and riverside trails';trail.receiveShadow=true;return trail;
}
const active=new WeakMap();
export const LANDSCAPE=Object.freeze(filled);
export function landscapeBlock(scene,x,z){
 const objects=scene&&active.get(scene);
 if(!objects)return null;
 for(const b of objects){
  const dx=x-b.x,dz=z-b.z,d=Math.hypot(dx,dz),r=b.r;
  if(d<r)return d>1e-6?{x:b.x+dx*r/d,z:b.z+dz*r/d}:{x:b.x+r,z:b.z};
 }
 return null;
}
export async function addPlazaLandscaping(scene,hub,load,height){
 const root=new T.Group();root.name='Sunpetal Plaza Landscaping';root.add(trails(height));hub.add(root);
 const blockers=[],chunks=[];
 await Promise.all(Object.keys(prefs).map(async k=>{
  const points=LANDSCAPE.filter(p=>p.k===k);if(!points.length)return;
  const [path]=prefs[k];
  try{
   const {scene:proto}=await load('./'+path);
   proto.updateMatrixWorld(true);const box=new T.Box3().setFromObject(proto),dims=box.getSize(new T.Vector3()),mid=box.getCenter(new T.Vector3());
   if(!Number.isFinite(dims.y)||dims.y<.004)return;
   const gap=new T.Matrix4().makeTranslation(-mid.x,-box.min.y,-mid.z),placements=[];
   for(const p of points){
    const o=new T.Object3D();
    o.position.set(p.x,height(p.x,p.z)-.024,p.z);
    o.rotation.y=p.yaw;
    const s=p.h/dims.y,foot=Math.max(dims.x,dims.z),groundS=Math.min(s,(p.rad*2+.46)/Math.max(.01,foot));
    o.scale.set(groundS,s,groundS);o.updateMatrix();
    placements.push(new T.Matrix4().multiplyMatrices(o.matrix,gap));
   }
   let n=0;
   proto.traverse(src=>{
    if(!src.isMesh)return;n++;
    const buckets=new Map();
    points.forEach((p,i)=>{
     const key=[Math.floor((p.x+12)/26),Math.floor((p.z+12)/26)].join(':');
     if(!buckets.has(key))buckets.set(key,[]);
     buckets.get(key).push(i);
    });
    for(const ids of buckets.values()){
     const o=new T.InstancedMesh(src.geometry,src.material,ids.length);o.name='Landscaping '+k+' '+n;o.receiveShadow=true;
     ids.forEach((idx,i)=>o.setMatrixAt(i,new T.Matrix4().multiplyMatrices(placements[idx],src.matrixWorld)));
     o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();root.add(o);
     const c=o.boundingSphere.center, radius=o.boundingSphere.radius;
     chunks.push({o,x:hub.position.x+c.x,z:hub.position.z+c.z,max:(['green','peach','cart','cafe','rock'].includes(k)?124:43)+radius});
    }
   });
   if(n)for(const p of points)if(p.col)blockers.push({x:hub.position.x+p.x,z:hub.position.z+p.z,r:p.col+.28,k});
  }catch(e){console.warn('Landscaping prop unavailable: '+k,e);}
 }));
 root.userData.ready=true;active.set(scene,blockers);
 root.userData.update=(px,pz)=>{for(const g of chunks){g.o.visible=Math.hypot(px-g.x,pz-g.z)<g.max;}};
 return root;
}
