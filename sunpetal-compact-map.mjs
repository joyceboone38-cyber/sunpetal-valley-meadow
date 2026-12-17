// Compact layout (use ?map=full for the uncompressed layout). World simulation/save coordinates stay canonical.
// Terrain ribbons are compressed, while models keep their original size. Small activity
// pockets and the entire built village are kept at a 1:1 scale.
import * as T from './vendor/three.module.min.js';

export const COMPACT = typeof location!=='undefined'&&new URLSearchParams(location.search).get('map')!=='full';
const RATE=.535;
const xZones=[[-266,-248],[-229,-214],[-199,-177],[-76,76],[176,198]];
const zZones=[[-221,-201],[-68,76],[87,107],[135,154],[162,193],[247,299]];
const overlap=(x,a,b)=>Math.max(0,Math.min(x,b)-a);
function axis(zones){
 const zero=zones.reduce((v,[a,b])=>v+overlap(0,a,b),0);
 const map=x=>x*RATE+(1-RATE)*(zones.reduce((v,[a,b])=>v+overlap(x,a,b),0)-zero);
 const invZones=zones.map(([a,b])=>[map(a),map(b)]);
 const invZero=invZones.reduce((v,[a,b])=>v+overlap(0,a,b),0);
 const unmap=x=>x/RATE+(1-1/RATE)*(invZones.reduce((v,[a,b])=>v+overlap(x,a,b),0)-invZero);
 return {map,unmap,rate:x=>zones.some(([a,b])=>x>=a&&x<=b)?1:RATE,invZones,invZero};
}
export const compactX=axis(xZones),compactZ=axis(zZones);
export function distanceInLayout(points){
 let sum=0;
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i],n=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)));
  for(let k=1;k<=n;k++){
   const a=(k-1)/n,b=k/n;
   sum+=Math.hypot(compactX.map(x+(u-x)*b)-compactX.map(x+(u-x)*a),compactZ.map(z+(v-z)*b)-compactZ.map(z+(v-z)*a));
  }
 }
 return sum;
}
const f=n=>Number(n).toFixed(7);
export const layoutSampleGLSL = COMPACT ? [
 'float svUnpackX(float x){return x/'+f(RATE)+'+('+f(1-1/RATE)+')*('+compactX.invZones.map(([a,b])=>'clamp(x-('+f(a)+'),0.,'+f(b-a)+')').join('+')+'-'+f(compactX.invZero)+');}',
 'float svUnpackZ(float z){return z/'+f(RATE)+'+('+f(1-1/RATE)+')*('+compactZ.invZones.map(([a,b])=>'clamp(z-('+f(a)+'),0.,'+f(b-a)+')').join('+')+'-'+f(compactZ.invZero)+');}',
 'vec2 svLayoutSample(vec2 v){return vec2(svUnpackX(v.x),svUnpackZ(v.y));}'
].join('\n') : 'vec2 svLayoutSample(vec2 v){return v;}';

export function makeCompactRender(frame,scene,sky){
 const X=x=>frame.x+compactX.map(x-frame.x),Z=z=>frame.z+compactZ.map(z-frame.z);
 const UX=x=>frame.x+compactX.unmap(x-frame.x),UZ=z=>frame.z+compactZ.unmap(z-frame.z);
 const transform=new T.Matrix4(),inverse=new T.Matrix4(),one=new T.Matrix4(),vec=new T.Vector3();
 const shCam=new T.PerspectiveCamera(),vProj=new T.Matrix4();
 const changed=[], geoCache=new WeakMap(), instanceCache=new WeakMap(), offsets=new Map();
 let drawingCompact=false;
 function terrainGeometry(obj){
  const g=obj.geometry,m=obj.matrixWorld;
  let cached=geoCache.get(obj);if(cached?.source===g)return cached.geo;
  const src=g.attributes.position;if(!src)return g;
  const cloned=g.clone(),a=cloned.attributes.position;
  inverse.copy(m).invert();
  for(let k=0;k<a.count;k++){
   vec.fromBufferAttribute(src,k).applyMatrix4(m);
   vec.x=X(vec.x);vec.z=Z(vec.z);vec.applyMatrix4(inverse);
   a.setXYZ(k,vec.x,vec.y,vec.z);
  }
  a.needsUpdate=true;cloned.computeVertexNormals();cloned.computeBoundingBox();cloned.computeBoundingSphere();
  if(cached)cached.geo.dispose();
  geoCache.set(obj,{source:g,geo:cloned});return cloned;
 }
 function instanceBuffer(o){
  const src=o.instanceMatrix,m=o.matrixWorld;
  const old=instanceCache.get(o);
  if(old?.source===src&&old.version===src.version&&old.count===o.count&&m.equals(old.matrix))return old.buffer;
  const b=old?.buffer.count===src.count?old.buffer:src.clone();
  inverse.copy(m).invert();
  for(let k=0;k<o.count;k++){
   one.fromArray(src.array,k*16);
   transform.multiplyMatrices(m,one);
   transform.elements[12]=X(transform.elements[12]);transform.elements[14]=Z(transform.elements[14]);
   one.multiplyMatrices(inverse,transform).toArray(b.array,k*16);
  }
  b.needsUpdate=true;
  instanceCache.set(o,{source:src,version:src.version,count:o.count,matrix:m.clone(),buffer:b});return b;
 }
 function anchor(o){
  const e=o.matrixWorld.elements;
  // Multipart stations and characters stay the size and shape of their source models.
  for(let p=o.parent;p&&p!==scene;p=p.parent){
   if(p.userData?.compactAnchor||/Sunpetal_.*Cookout|[Pp]ier [Pp]avilion|[Tt]ownie|[Bb]us stop |[Ff]estival chalet/.test(p.name)){
     const a=p.matrixWorld.elements;if(Math.hypot(a[12]-e[12],a[14]-e[14])<13)return a;
   }
  }
  return e;
 }
 const isRibbon=(o)=>{
  if(!o.geometry?.attributes.position||o.isSkinnedMesh)return false;
  if(/^(Biome ground|Sea|River |Marsh pond|Packed dry-sand shore path|Tide pools • soft sand contact|Dirt path |Coastal route |Beach shore )/.test(o.name))return true;
  return false;
 };
 function render(cam,aim,enabled,draw){
  drawingCompact=COMPACT&&enabled;
  if(!drawingCompact){draw(scene,cam);return;}
  scene.updateMatrixWorld(true);changed.length=0;offsets.clear();
  scene.traverseVisible(o=>{
   if(o.isSkinnedMesh){
    const a=anchor(o),dx=X(a[12])-a[12],dz=Z(a[14])-a[14];offsets.set(o,[dx,dz]);
    for(const b of o.skeleton.bones)offsets.set(b,[dx,dz]);
   }
  });
  scene.traverseVisible(o=>{
   if(o===scene||o===sky||o.isScene||o.isCamera)return;
   if(o.isInstancedMesh){const src=o.instanceMatrix,fc=o.frustumCulled;
    o.instanceMatrix=instanceBuffer(o);o.frustumCulled=false;changed.push(()=>{o.instanceMatrix=src;o.frustumCulled=fc;});return;}
   if(isRibbon(o)){const g=o.geometry;o.geometry=terrainGeometry(o);changed.push(()=>{o.geometry=g;});return;}
   if(!o.isMesh&&!o.isLight&&!o.isBone&&!o.isSprite&&!o.isPoints&&!o.isLine)return;
   const e=o.matrixWorld.elements,x=e[12],z=e[14],a=anchor(o),d=offsets.get(o);
   const dx=d?.[0]??X(a[12])-a[12],dz=d?.[1]??Z(a[14])-a[14];
   if(!dx&&!dz)return;
   e[12]=x+dx;e[14]=z+dz;
   if(o.isSkinnedMesh&&o.bindMode==='attached')o.bindMatrixInverse.copy(o.matrixWorld).invert();
   changed.push(()=>{e[12]=x;e[14]=z;if(o.isSkinnedMesh&&o.bindMode==='attached')o.bindMatrixInverse.copy(o.matrixWorld).invert();});
  });
  shCam.copy(cam,false);
  const dx=X(aim.x)-aim.x,dz=Z(aim.z)-aim.z;
  shCam.position.x+=dx;shCam.position.z+=dz;
  shCam.updateMatrixWorld(true);
  vProj.multiplyMatrices(shCam.projectionMatrix,shCam.matrixWorldInverse);
  const skyM=sky?.matrixWorld.elements,sx=skyM?.[12],sz=skyM?.[14];
  if(skyM){skyM[12]=shCam.position.x;skyM[14]=shCam.position.z;}
  const auto=scene.matrixWorldAutoUpdate;scene.matrixWorldAutoUpdate=false;
  try{draw(scene,shCam);}
  finally{
   scene.matrixWorldAutoUpdate=auto;
   for(let k=changed.length-1;k>=0;k--)changed[k]();
   if(skyM){skyM[12]=sx;skyM[14]=sz;}
  }
 }
 return {render,get enabled(){return drawingCompact;},camera:()=>drawingCompact?shCam:null,
  project(out,x,y,z){if(!drawingCompact)return false;out.set(X(x),y,Z(z)).applyMatrix4(vProj);return true;},
  unpack(v){if(v&&drawingCompact){v.x=UX(v.x);v.z=UZ(v.z);}return v;},
  rayToLogical(ray){if(!drawingCompact)return ray;
   // Pick geometry owned by an activity pocket with the same local basis as the canonical world.
   const logicalX=UX(ray.origin.x),logicalZ=UZ(ray.origin.z);
   ray.origin.x=logicalX;ray.origin.z=logicalZ;
   ray.direction.x/=compactX.rate(logicalX-frame.x);ray.direction.z/=compactZ.rate(logicalZ-frame.z);ray.direction.normalize();
   return ray;
  }
 };
}

// A clearly readable dry-land route from the south gate to the coast.
// Offset from the meadow cookout and marsh ponds, ending short of the grill pad.
export const COAST_WALK=[[5.2,54],[6.6,62],[8,76],[8,92],[10,106],[10,122],[5,148],[4,181],[8,210],[17,238],[20,249]];
export function coastWalkSamples(height=.7){
 const curve=new T.CatmullRomCurve3(COAST_WALK.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal');
 return curve.getPoints(Math.ceil(curve.getLength()/height)).map(v=>[v.x,v.z]);
}
