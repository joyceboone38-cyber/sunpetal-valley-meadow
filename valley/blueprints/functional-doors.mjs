import {createHomeCollisionGrid} from './home-collision-grid.mjs?v=entry-smooth-1';
// Door leaves are original approved GLTF geometry. Keep fixed frame and wall geometry;
// transform only the leaf parts around their physical hinges. No persistence writes.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const re=/^(?:11_Arched_Door|Blossom_(?:Dutch_Split_Door|French_Garden_Door|Glass_Patio_Door))\.glb$/i;
const leafKind=n=>n.toLowerCase().includes('arched')?'arched':n.toLowerCase().includes('french')?'french':n.toLowerCase().includes('dutch')?'dutch':'patio';
function byLevel(runtime,root,position){return Math.abs(position.y-(runtime.elevations()[root.level]??root.M.elements[13]))<.65}
// H07 had a north patio door opening onto unsupported air. Reuse the exact
// approved front porch deck and stair kit to build a real north landing.
// This adds no furnishings and creates no saved records.
export function repairDoorLandings(runtime){
 if(runtime.manifest.id!=='H07'||runtime.rootMap.has('H07-north-patio-landing'))return;
 const T=runtime.T;
 const clone=(source,id,x,z)=>{
  const o=runtime.origin??{x:0,y:0,z:0};x+=o.x;z+=o.z;const M=new T.Matrix4().makeTranslation(x,o.y,z).multiply(new T.Matrix4().makeRotationY(Math.PI)).multiply(new T.Matrix4().makeScale(...new T.Vector3().setFromMatrixScale(source.M).toArray()));
  const p={...source.p,id,position:[x,o.y,z],matrixGameRowMajor:runtime.rows(M),layer:'Porch Deck',role:'floor',room:'North patio landing'};
  const root={...source,id,p,M,L:source.L.clone(),parts:[],collisionMeshes:[],box:new T.Box3(),layer:'normal',level:0,deleted:false};
  for(const sourcePart of source.parts){
   const item={root,local:sourcePart.local.clone(),geometry:sourcePart.geometry,material:sourcePart.material,wm:M.clone().multiply(sourcePart.local)};
   const obj=new T.Mesh(item.geometry,item.material);obj.matrixAutoUpdate=false;obj.matrix.copy(item.wm);obj.matrixWorld.copy(item.wm);
   root.parts.push(item);root.collisionMeshes.push({obj,item});runtime.addSingle(item);
  }runtime.updateBounds(root);runtime.rootMap.set(id,root);runtime.floorRoots.push(root);
 };
 const porch=runtime.rootMap.get('0211_24_Porch_Platform'),steps=runtime.rootMap.get('0219_21_Exterior_Steps');
 if(porch&&steps){clone(porch,'H07-north-patio-landing',3,-7);clone(steps,'H07-north-patio-steps',3,-8.58);runtime.group.updateMatrixWorld(true)}
}
export class DoorController{
 constructor(runtime){this.runtime=runtime;this.T=runtime.T;this.doors=new Map();repairDoorLandings(runtime);
  // A bevelled wooden floor is often ~3 cm below its nominal elevation; a real
  // sandstone threshold can be ~10 cm above that surface. Allow normal low step-ups
  // near the actor's feet, while retaining full wall and overhead-floor collision.
  const architecture=runtime.collisionRoots.filter(q=>q.p.role==='wall'||q.p.role==='door');
  // Collision-only mesh materials are double-sided. Raycasting from either face or
  // from inside a thick wall must report actual surfaces, even when a wall is hidden
  // in cutaway view. Never mutate the shared render materials.
  const double=new Map();
  for(const q of architecture)for(const c of q.collisionMeshes){
   const mat=c.obj.material;
   const collisionMat=m=>{if(!double.has(m)){const clone=m.clone();clone.side=runtime.T.DoubleSide;double.set(m,clone)}return double.get(m)};
   c.obj.material=Array.isArray(mat)?mat.map(collisionMat):collisionMat(mat);
  }
  this.collisionMaterials=double;
  let broadPhase=null,headFloors=null;
  const dirs=[[1,0],[-1,0],[0,1],[0,-1],[Math.SQRT1_2,Math.SQRT1_2],[-Math.SQRT1_2,Math.SQRT1_2],[Math.SQRT1_2,-Math.SQRT1_2],[-Math.SQRT1_2,-Math.SQRT1_2]];
  runtime.walkStep=(x,z,y,r=.20)=>{
   const f=runtime.supportAt(x,z,y);if(f===null)return null;
   // Vertical ray alone can sail under a tall wall's top face. Sweep a capsule cross
   // section horizontally at shin, torso and shoulder heights using real wall meshes.
   const near=(broadPhase?.candidates(architecture,x,z,r)??architecture).filter(q=>!q.deleted&&x+r>=q.box.min.x&&x-r<=q.box.max.x&&z+r>=q.box.min.z&&z-r<=q.box.max.z&&f+1.55>=q.box.min.y&&f+.15<=q.box.max.y);
   for(const q of near)for(const h of [.15,.83,1.50])for(const [dx,dz] of dirs){
    if(f+h<q.box.min.y||f+h>q.box.max.y)continue;
    runtime.raycaster.set(new runtime.T.Vector3(x,f+h,z),new runtime.T.Vector3(dx,0,dz));runtime.raycaster.near=0;runtime.raycaster.far=r;
    if(runtime.raycaster.intersectObjects(q.collisionMeshes.map(c=>c.obj),false).length)return null;
   }
   for(const [dx,dz]of [[0,0],[r,0],[-r,0],[0,r],[0,-r],[r*.707,r*.707],[-r*.707,-r*.707],[r*.707,-r*.707],[-r*.707,r*.707]]){
    const xx=x+dx,zz=z+dz;if(runtime.query(runtime.collisionRoots,xx,zz,f+1.68,1.60))return null;
    const head=runtime.supportAt(xx,zz,f+1.68,0,1.60,headFloors??runtime.floorRoots.filter(q=>!/25_Interior_Stair|21_Exterior_Steps/.test(q.p.assetName)));
    if(head!==null&&head>f+.16)return null;
   }return f;
  };
  // Legacy H05/H06 authored porch platforms have layer "Porch", role "structure".
  // Add actual platform meshes as support; don't make them invisible or disable wall collision.
  for(const root of runtime.rootMap.values())if(/24_Porch_Platform/i.test(root.p.assetName)&&!runtime.floorRoots.includes(root)){
   root.collisionMeshes=root.parts.map(item=>{const obj=new runtime.T.Mesh(item.geometry,item.material);obj.matrixAutoUpdate=false;obj.matrix.copy(item.wm);obj.matrixWorld.copy(item.wm);return {obj,item}});
   runtime.floorRoots.push(root);
  }
  for(const root of runtime.rootMap.values()){
   if(root.p.role!=='door'||!re.test(root.p.assetName)||root.deleted)continue;
   const kind=leafKind(root.p.assetName),T=this.T,templates=runtime.templates.get(root.p.assetId),leaves=new Map();
   // Arched asset comprises a five-material solid carved leaf. The separate 02 Open Door Wall is its frame.
   // Authored H01/H02 used L to model a static open leaf: reset only its own leaf transform to closed.
   for(let i=0;i<root.parts.length;i++){
    const item=root.parts[i],part=templates[i],pivot=new T.Vector3().setFromMatrixPosition(part.matrix);
    if(kind!=='arched'&&Math.abs(pivot.x)<.1)continue; // fixed frame parts
    if(kind==='arched')pivot.set(-.57,0,0);
    const k=pivot.x>0?'right':'left',base=kind==='arched'?part.matrix.clone():root.L.clone().multiply(part.matrix);
    let leaf=leaves.get(k);if(!leaf){leaf={pivot,baseBox:new T.Box3(),parts:[],hand:k==='right'?-1:1};leaves.set(k,leaf)}
    const box=item.geometry.boundingBox.clone().applyMatrix4(base);leaf.baseBox.union(box);leaf.parts.push({item,base});
   }
   if(!leaves.size)continue;
   // Real raised threshold is walkable support, not an obstacle. Its small lip is
   // higher than the collision height on bevelled porch boards.
   const threshold=root.collisionMeshes.filter(c=>/threshold/i.test(c.item.material.name??''));
   if(threshold.length){
    root.collisionMeshes=root.collisionMeshes.filter(c=>!threshold.includes(c));
    const support={...root,id:root.id+':threshold',collisionMeshes:threshold,box:new T.Box3(),p:{...root.p,role:'floor'}};
    for(const c of threshold)support.box.union(c.item.geometry.boundingBox.clone().applyMatrix4(c.item.wm));
    runtime.floorRoots.push(support);
   }
   const center=new T.Vector3().setFromMatrixPosition(root.M),door={id:root.id,root,kind,center,leaves:[...leaves.values()],fraction:0,target:0,dir:1};
   door.label=String(root.p.room||'Door');if(/^exterior$/i.test(door.label))door.label=(root.p.layer.match(/North|South|East|West/i)?.[0]??'Garden')+' door';this.doors.set(door.id,door);this.apply(door,0);
  }
  // DoorController has now added all floor/threshold/landing roots. Retain
  // actual geometry raycasts but narrow hot queries using their x/z bounds.
  headFloors=runtime.floorRoots.filter(q=>!/25_Interior_Stair|21_Exterior_Steps/.test(q.p.assetName));
  broadPhase=createHomeCollisionGrid([architecture,runtime.collisionRoots,runtime.floorRoots,headFloors]);
  const oldSupport=runtime.supportAt.bind(runtime),oldQuery=runtime.query.bind(runtime),oldBounds=runtime.updateBounds.bind(runtime);
  runtime.supportAt=(x,z,y,rise=.31,drop=.40,roots=runtime.floorRoots)=>oldSupport(x,z,y,rise,drop,broadPhase.candidates(roots,x,z));
  runtime.query=(roots,x,z,y,distance,dir=new runtime.T.Vector3(0,-1,0))=>oldQuery(dir.x===0&&dir.y===-1&&dir.z===0?broadPhase.candidates(roots,x,z):roots,x,z,y,distance,dir);
  runtime.updateBounds=r=>{const result=oldBounds(r);broadPhase.refresh(r);return result;};
  this.clearBroadPhase=()=>{runtime.supportAt=oldSupport;runtime.query=oldQuery;runtime.updateBounds=oldBounds;broadPhase.dispose();broadPhase=null;};
 }
 leafTransform(door,leaf,fraction=door.fraction,dir=door.dir){
  const T=this.T,p=leaf.pivot,ang=-Math.PI*.5*fraction*leaf.hand*dir;
  return new T.Matrix4().makeTranslation(p.x,p.y,p.z).multiply(new T.Matrix4().makeRotationY(ang)).multiply(new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z));
 }
 apply(door,fraction){const r=door.root,T=this.T,batches=new Set();
  for(const leaf of door.leaves){const rot=this.leafTransform(door,leaf,fraction);
   for(const {item,base} of leaf.parts){item.local.copy(rot).multiply(base);item.wm.copy(r.M).multiply(item.local);
    if(item.batch){item.batch.setMatrixAt(item.index,item.wm);batches.add(item.batch)}
    else if(item.mesh){item.mesh.matrix.copy(item.wm);item.mesh.matrixWorld.copy(item.wm);item.mesh.matrixWorldNeedsUpdate=true;}
   }
  }
  for(const b of batches){b.instanceMatrix.needsUpdate=true;b.computeBoundingBox();b.computeBoundingSphere()}
  for(const c of r.collisionMeshes){c.obj.matrix.copy(c.item.wm);c.obj.matrixWorld.copy(c.item.wm);c.obj.matrixWorldNeedsUpdate=true}
  this.runtime.updateBounds(r);door.fraction=fraction;
 }
 describe(id,position){const d=this.doors.get(id);if(!d||!byLevel(this.runtime,d.root,position))return null;return {id:d.id,label:d.label,open:d.target===1,target:d.target,animating:Math.abs(d.target-d.fraction)>1e-4,distance:Math.hypot(position.x-d.center.x,position.z-d.center.z)}}
 nearbyAll(position,maxDistance=1.65){return [...this.doors.keys()].map(id=>this.describe(id,position)).filter(d=>d&&d.distance<=maxDistance).sort((a,b)=>a.distance-b.distance)}
 nearby(position,maxDistance=1.65){return this.nearbyAll(position,maxDistance)[0]??null}
 intersectsActor(d,fraction,position,dir=d.dir,r=.24){if(!position||!byLevel(this.runtime,d.root,position))return false;
  const T=this.T;
  for(const leaf of d.leaves){
   const wm=d.root.M.clone().multiply(this.leafTransform(d,leaf,fraction,dir)),inv=wm.clone().invert(),p=position.clone().applyMatrix4(inv);
   // Sphere against oriented leaf envelope; actor feet must not be confused with an upper floor.
   const b=leaf.baseBox,scale=new T.Vector3().setFromMatrixScale(wm),rx=r/Math.max(scale.x,.01),rz=r/Math.max(scale.z,.01);
   if(p.y+1.65/Math.max(scale.y,.01)<b.min.y||p.y>b.max.y)continue;
   const dx=(p.x-clamp(p.x,b.min.x,b.max.x))/rx,dz=(p.z-clamp(p.z,b.min.z,b.max.z))/rz;
   if(dx*dx+dz*dz<=1)return true
  }return false
 }
 toggle(id,position){const d=this.doors.get(id);if(!d)return {ok:false,message:'No working door here.'};
  if(position&&(!byLevel(this.runtime,d.root,position)||Math.hypot(position.x-d.center.x,position.z-d.center.z)>1.8))return {ok:false,message:'Move closer to this door.'};
  if(d.target===1){for(let u=d.fraction;u>=0;u-=.05)if(this.intersectsActor(d,u,position))return {ok:false,message:'Step clear of the doorway before closing it.'};
   if(this.intersectsActor(d,0,position))return {ok:false,message:'Step clear of the doorway before closing it.'};
   d.target=0;
  }else{
   // Swing away from approaching character. The authored open direction is the default when centered.
   // Never swap direction halfway through an interrupted animation.
   if(d.fraction<.001&&position){const local=position.clone().applyMatrix4(d.root.M.clone().invert());d.dir=local.z>.05?-1:1}
   if(d.fraction<.001&&this.runtime.manifest.id==='H07'&&d.id==='0071_Blossom_French_Garden_Door'){
    // Its inward-opening leaf would overlap the nearby stair approach. Open both
    // leaves outward onto the existing broad south deck; ask actor to step aside.
    const localOut=new this.T.Vector3(d.center.x,0,d.center.z+1).applyMatrix4(d.root.M.clone().invert());
    d.dir=localOut.z>0?1:-1;
   }
   d.target=1;
  }
  return {ok:true,message:d.target?'Opening '+d.label+'…':'Closing '+d.label+'…'};
 }
 tick(dt,position){for(const d of this.doors.values()){if(Math.abs(d.fraction-d.target)<1e-6)continue;const next=clamp(d.fraction+Math.sign(d.target-d.fraction)*Math.min(Math.abs(d.target-d.fraction),dt*2.6),0,1);
   // Stop any swing before contacting the actor. Closing reverses if someone walks into the sweep.
   if(this.intersectsActor(d,next,position)){if(d.target===0)d.target=1;continue}
   this.apply(d,next);
  }}
 findSpawn(){return findWalkSpawn(this.runtime)}
 dispose(){this.clearBroadPhase?.();this.doors.clear();for(const mat of this.collisionMaterials.values())mat.dispose();this.collisionMaterials.clear()}
}
// Prefer authored foyer start. Other houses have differing manifest schemas; choose a
// valid reachable ground-floor point next to a real ground-floor door, then floor-center fallback.
export function findWalkSpawn(runtime){
 const T=runtime.T,m=runtime.manifest,F=runtime.elevations()[0],q=m.authoredQA?.entry_start??m.authoredMetadata?.stairs_and_entry?.entry_start?.[0],candidates=[];
 if(q)candidates.push([q[0],-q[1]]);
 const roots=[...runtime.rootMap.values()].filter(r=>r.p.role==='door'&&r.level===0&&re.test(r.p.assetName));
 roots.sort((a,b)=>Number(/exterior|entry|porch|terrace/i.test(b.p.layer+' '+b.p.room))-Number(/exterior|entry|porch|terrace/i.test(a.p.layer+' '+a.p.room)));
 for(const r of roots){for(const d of [.70,.90,1.10,1.35])for(const side of [1,-1])for(const off of [0,.22,-.22]){
  const w=new T.Vector3(off,0,d*side).applyMatrix4(r.M);candidates.push([w.x,w.z])
 }}
 for(const floor of runtime.floorRoots.filter(r=>r.level===0&&!r.deleted)){const b=floor.box;const p=b.getCenter(new T.Vector3());candidates.push([p.x,p.z])}
 for(const [x,z] of candidates){const y=runtime.walkStep(x,z,F);if(y!==null&&Math.abs(y-F)<.15&&[[.05,0],[-.05,0],[0,.05],[0,-.05]].some(([dx,dz])=>runtime.walkStep(x+dx,z+dz,y)!==null))return new T.Vector3(x,y,z)}
 return null;
}

