import * as T from './vendor/three.module.min.js';
import {COMPACT,compactX,compactZ} from './sunpetal-compact-map.mjs';
import {createTideWaterClock,styleTidePool} from './sunpetal-tide-water.mjs';
import {addTideCrabs} from './sunpetal-tide-crabs.mjs';
import {worldUVs,usePathMaterial} from './reef-path-materials.js';

const V='./environment/biome-v2/';
// Local meters, arranged as a single compact walk (not an object sprinkle along the whole beach).
// The longer working pier is at the cookout. The little cove pier is a separate casting point.
export const BEACH_PIERS=Object.freeze([
 {id:'cookout-pier',name:'Cookout Fishing Pier',x:23,z:285.5,yaw:Math.PI,sx:1.34,sy:1.22,sz:2.06},
 {id:'cove-pier',name:'Tide Cove Fishing Pier',x:52,z:284,yaw:Math.PI+.13,sx:1.1,sy:1.03,sz:1.58},
]);
const POOLS=[[58.3,276.25,.32,1.60,'Round'],[62.9,278.05,1.25,1.68,'Long']];
const COVE_LEDGES=[
  [65.20,277.1,1.04,.52,.78,.32],[66.64,278.10,1.19,.61,1.04,1.9],[65.6,279.62,1.18,.46,.51,.1],
  [64.74,281,1.03,.32,.58,.24],[61.13,280.65,.63,.23,.40,.44],[57.76,278.98,.57,.21,.43,.12],
 ];
const active=new Map();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const local=(p,x,z)=>{
 const u=x-p.x,v=z-p.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
 return [(u*c-v*s)/p.sx,(u*s+v*c)/p.sz];
};
const world=(p,x,z)=>{
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
 return [p.x+x*p.sx*c+z*p.sz*s,p.z-x*p.sx*s+z*p.sz*c];
};
const deck=(u,v,pad=0)=>{
 const w=v< -2.59?1.05:.78;
 if(v<-4.22-pad||v>1.43+pad||Math.abs(u)>w+pad)return null;
 return v<=.06?.65:clamp(.65-(v-.06)*.443,.04,.65);
};
export function beachPierFloor(x,z){
 for(const p of active.values()){
  if(Math.hypot(x-p.x,z-p.z)>13)continue;
  const h=deck(...local(p,x,z));if(h!=null)return p.y+h*p.sy;
 }
 return null;
}
export function beachFixtureBlock(x,z,oldX,oldZ){
 for(const p of active.values()){
  if(Math.hypot(x-p.x,z-p.z)>13)continue;
  const [u,v]=local(p,x,z),[a,b]=local(p,oldX,oldZ),newDeck=deck(u,v),oldDeck=deck(a,b);
  // The genuine shore ramp is the entry; the side rails and end lip aren't extensions of the sand.
  if((oldDeck!=null&&newDeck==null&&v<1.39)||(oldDeck==null&&newDeck!=null&&v<1.04))return true;
 }
 for(const [a,b,yaw,,kind] of POOLS){
  const c=Math.cos(yaw),s=Math.sin(yaw),rx=kind==='Round'?1.35:1.72,rz=kind==='Round'?1.17:1.13;
  const radius=(v,w)=>Math.hypot(((v-a)*c-(w-b)*s)/rx,((v-a)*s+(w-b)*c)/rz);
  const d=radius(x,z);if(d<1&&d<=radius(oldX,oldZ))return true;
 }
 for(const [a,b,rx,h,rz] of COVE_LEDGES){
  if(h<.40)continue;
  const d=Math.hypot((x-a)/(rx*.83),(z-b)/(rz*.83));
  if(d<1&&d<=Math.hypot((oldX-a)/(rx*.83),(oldZ-b)/(rz*.83)))return true;
 }
 return false;
}
function rocks(root,items,height,name){
 const geometry=new T.SphereGeometry(1,8,6);
 const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({color:'#b0a291',roughness:.95}),items.length);
 const pivot=new T.Object3D();const palette=['#817a64','#a2977c','#a7957c','#b4a387','#8f9274'];
 for(const [i,[x,z,rx,ry,rz,face]] of items.entries()){
  const y=height(x,z)+ry*.32;
  pivot.position.set(x,y,z);pivot.rotation.y=face;pivot.scale.set(rx,ry,rz);pivot.updateMatrix();
  mesh.setMatrixAt(i,pivot.matrix);mesh.setColorAt(i,new T.Color(palette[i%palette.length]));
 }
 mesh.name=name;mesh.receiveShadow=true;mesh.computeBoundingSphere();root.add(mesh);
}
function supportPosts(root,height){
 // Match ocean footings to real sea-floor depth, not to the height of the shore ramp.
 const posts=[],stones=[];
 for(const p of active.values())for(const [u,v] of [[-.87,-3.96],[.87,-3.96],[-.73,-2.55],[.73,-2.55]]){
  const [x,z]=world(p,u,v),ground=height(x,z)-.12,top=p.y-.15*p.sy;
  if(top>ground+.05)posts.push([x,z,top,ground,.105*p.sx]);
  stones.push([x-.26,z+.12,.53,.29,.43,u],[x+.26,z-.08,.42,.25,.39,v]);
 }
 if(posts.length){
  const mesh=new T.InstancedMesh(new T.CylinderGeometry(1,1.13,1,8),new T.MeshStandardMaterial({color:'#765239',roughness:.94}),posts.length),o=new T.Object3D();
  posts.forEach(([x,z,top,ground,r],i)=>{o.position.set(x,(top+ground)/2,z);o.scale.set(r,top-ground,r);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});
  mesh.name='Timber below the tide line';mesh.receiveShadow=true;mesh.computeBoundingSphere();root.add(mesh);
 }
 if(stones.length)rocks(root,stones,height,'River-worn pier footing stones');
}
function poolShadows(root,height){
 const pos=[],col=[],idx=[],N=32;
 const ink=new T.Color('#493b2b'),rings=[.66,.87,1.0,1.19,1.36],alpha=[0,.02,.23,.09,0];
 for(const [x,z,yaw,,kind] of POOLS){
  const first=pos.length/3,c=Math.cos(yaw),s=Math.sin(yaw),rx=kind==='Round'?1.80:2.10,rz=kind==='Round'?1.55:1.43;
  for(const [j,r] of rings.entries())for(let k=0;k<N;k++){
   const a=k*2*Math.PI/N,d=r*(1+.034*Math.sin(a*3+.6)),u=rx*d*Math.cos(a),v=rz*d*Math.sin(a),X=x+c*u+s*v,Z=z-s*u+c*v;
   pos.push(X,height(X,Z)+.017,Z);col.push(ink.r,ink.g,ink.b,alpha[j]);
   if(j){const q=first+(j-1)*N+k,p=first+(j-1)*N+(k+1)%N;idx.push(q,p,q+N,p,p+N,q+N);}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,4));g.setIndex(idx);
 const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1}));
 m.name='Tide pools • soft sand contact';m.renderOrder=2;root.add(m);
}
// Trace only dry back-sand; the wet strip and foam remain the real uninterrupted shoreline.
function addCoastalWalk(root,height){
 const routes=[
  [[24,261.5],[23.7,265.4],[23.15,269.9],[23,274.4],[23,278.1]],
  [[24.6,266.95],[28.2,269.25],[35,271.33],[42.2,272.7],[47.5,274.65],[51.4,277.2]],
  [[46.5,274.3],[52.4,274.15],[57.2,273.7],[60.9,274.9]]
 ];
 const v=[],c=[],idx=[],cross=[-1,-.64,0,.64,1];
 for(const [r,pts] of routes.entries()){
  const cv=new T.CatmullRomCurve3(pts.map(([x,z])=>new T.Vector3(x,0,z)));
  const n=Math.ceil(cv.getLength()/.32),start=v.length/3;
  for(let i=0;i<=n;i++){
   const p=cv.getPointAt(i/n),t=cv.getTangentAt(i/n),w=(r===2?.74:1.05)*(.95+.09*Math.sin(i*.11+r));
   for(const u of cross){
    const x=p.x+t.z*u*w,z=p.z-t.x*u*w;
    v.push(x,height(x,z)+.037,z);
    c.push(1,1,1,Math.abs(u)===1?0:.46*Math.min(1,i*.20,(n-i)*.23));
   }
   if(i)for(let j=0;j<4;j++){const a=start+(i-1)*5+j;idx.push(a,a+5,a+1,a+1,a+5,a+6);}
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,4));
 geo.setIndex(idx);geo.computeVertexNormals();worldUVs(geo);
 const m=new T.MeshStandardMaterial({color:'#c7a677',roughness:.99,vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 usePathMaterial(m,'sand');const path=new T.Mesh(geo,m);path.receiveShadow=true;path.name='Packed dry-sand shore path';root.add(path);
}
function addDunePockets(root,proto,height){
 proto.updateMatrixWorld(true);
 const bb=new T.Box3().setFromObject(proto),ctr=bb.getCenter(new T.Vector3()),d=bb.getSize(new T.Vector3()),mats=[];
 const groups=[[16.9,266.6,2.5,1.9,13],[29.9,263.8,2.6,1.9,14],[37.3,266.4,2.65,1.65,9],[48.0,267.6,2.75,1.4,13],[57.5,270.65,2.4,1.15,10],[66.3,272.1,2.25,1.28,10]];
 const o=new T.Object3D(),shift=new T.Matrix4().makeTranslation(-ctr.x,-bb.min.y,-ctr.z);
 const hash=x=>0.5+0.5*Math.sin(1.87*x+.89*Math.cos(x*3.17));
 for(const [k,[X,Z,w,l,n]] of groups.entries())for(let i=0;i<n;i++){
  const a=i*2.39996+k*Math.PI*.352,disk=Math.sqrt((i+.4)/n),x=X+Math.cos(a)*w*disk,z=Z+Math.sin(a)*l*disk;
  o.position.set(x,height(x,z)-.057,z);o.rotation.y=a;o.scale.setScalar((.57+.56*hash(i+17*k))/Math.max(.02,d.y));o.updateMatrix();mats.push(o.matrix.clone().multiply(shift));
 }
 proto.traverse(src=>{
  if(!src.isMesh)return;
  const mesh=new T.InstancedMesh(src.geometry,src.material,mats.length);
  mats.forEach((m,i)=>mesh.setMatrixAt(i,m.clone().multiply(src.matrixWorld)));
  mesh.name='Sea thrift • back-dune pockets';mesh.receiveShadow=true;mesh.computeBoundingSphere();root.add(mesh);
 });
}
export async function addBeachCluster(parent,frame,load,height){
 active.clear();
 const root=new T.Group();root.name='Beach • cookout and tide cove';parent.add(root);root.visible=false;
 const clocks=createTideWaterClock(),opts={ripples:0};
 const [{scene:pier},...pools]=await Promise.all([load(V+'Sunpetal_Fishing_Pier.glb'),...POOLS.map(p=>load(V+'Tide_Pool_'+p[4]+'.glb'))]);
 for(const p0 of BEACH_PIERS){
  const p={...p0};const [x,z]=world(p,0,1.42);
  p.y=height(x,z)-.045*p.sy;
  const holder=new T.Group();holder.name=p.name;holder.position.set(p.x,p.y,p.z);holder.rotation.y=p.yaw;holder.scale.set(p.sx,p.sy,p.sz);
  const wood=pier.clone(true);wood.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=false;}});
  holder.add(wood);root.add(holder);active.set(p.id,p);
 }
 supportPosts(root,height);poolShadows(root,height);addCoastalWalk(root,height);
 // Rock shelves on the outside of the cove. Leave a clean channel from the trail to both ramps.
 rocks(root,COVE_LEDGES,height,'Tide cove low weathered shelves');
 POOLS.forEach(([x,z,yaw,s,kind],i)=>{
  const holder=new T.Group(),pool=pools[i].scene.clone(true);
  holder.name='Tide pool '+kind.toLowerCase();holder.position.set(x,height(x,z)-.035,z);holder.rotation.y=yaw;holder.scale.set(s,1.08,s);
  opts.ripples+=styleTidePool(pool,{x:(COMPACT?compactX.map(x):x)+frame.x,z:(COMPACT?compactZ.map(z):z)+frame.z,yaw,round:kind==='Round',clock:clocks});
  holder.add(pool);root.add(holder);
 });
 let crabs=null;
 try{crabs=await addTideCrabs(root,height,load);}catch(e){console.warn('Tide cove crabs',e);}
 // A few backdune tufts, not litter across the wet sand or on the ramps.
 try{
  const {scene:proto}=await load(V+'Sea_Thrift_Dune_Grass.glb');addDunePockets(root,proto,height);
 }catch(e){console.warn('Tide cove plants',e);}
 root.userData.update=(time,x,z)=>{
  const near=Math.hypot(x-42,z-273)<100;root.visible=near;
  if(near){clocks.value=time%5600;crabs?.tick(time,x,z);}
 };
 root.userData.layout={piers:BEACH_PIERS.map(p=>({id:p.id,name:p.name,ramp:world(p,0,1.43),cast:world(p,0,-3.8)})),pools:POOLS.length,crabs:crabs?.count??0,...opts};
 return root;
}

