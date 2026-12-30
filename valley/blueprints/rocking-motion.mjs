// Shared procedural rocker. All inputs are current game-world matrices and
// real mesh geometry; no authored layout, animation clip or saved record changes.
export const isRockingChair=name=>/rocking[_ -]?chair/i.test(String(name??''));
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
export class RockingMotion {
 constructor({T,rootMatrix,parts,actor,apply,clear=()=>true,amplitude=.085,period=3.6}){
  Object.assign(this,{T,actor,apply,clear,amplitude,period});
  this.base=rootMatrix.clone();this.pos=actor.position.clone();this.rot=actor.quaternion.clone();
  this.axis=new T.Vector3(1,0,0).transformDirection(this.base);this.axis.y=0;this.axis.normalize();
  this.front=new T.Vector3(0,0,1).transformDirection(this.base);this.front.y=0;this.front.normalize();
  const origin=new T.Vector3().setFromMatrixPosition(this.base);this.origin=origin;this.points=[];
  let ymin=Infinity,zmin=Infinity,zmax=-Infinity;
  const p=new T.Vector3();
  for(const part of parts){const attr=part.geometry.getAttribute('position'),wm=part.wm??part.matrixWorld;if(!attr||!wm)continue;for(let i=0;i<attr.count;i++){p.fromBufferAttribute(attr,i).applyMatrix4(wm).sub(origin);const y=p.y,z=p.dot(this.front);this.points.push([y,z]);ymin=Math.min(ymin,y);zmin=Math.min(zmin,z);zmax=Math.max(zmax,z)}}
  if(!this.points.length||!Number.isFinite(ymin))throw Error('Rocking chair has no loaded geometry');
  const foot=this.points.filter(([y])=>y<ymin+.018);this.contactZ=foot.reduce((s,p)=>s+p[1],0)/foot.length;this.floor=ymin;this.radius=clamp((zmax-zmin)*.78,.35,.90);
  this.pivot=origin.clone().addScaledVector(this.front,this.contactZ);this.pivot.y+=ymin+this.radius;
  // Only low rail vertices can become the ground-contact point under a 5-degree rock.
  this.points=this.points.filter(([y])=>y<=ymin+.18);
  this.time=0;this.angle=0;this.settling=null;this.stopped=false;
 }
 delta(angle){
  const T=this.T,c=Math.cos(angle),s=Math.sin(angle),R=this.radius;
  let lower=Infinity;for(const [y,z]of this.points)lower=Math.min(lower,(y-this.floor-R)*c-(z-this.contactZ)*s+R);
  const roll=this.front.clone().multiplyScalar(R*angle);roll.y=-lower;
  return new T.Matrix4().makeTranslation(this.pivot.x+roll.x,this.pivot.y+roll.y,this.pivot.z+roll.z)
    .multiply(new T.Matrix4().makeRotationAxis(this.axis,angle)).multiply(new T.Matrix4().makeTranslation(-this.pivot.x,-this.pivot.y,-this.pivot.z));
 }
 pose(angle){
  const d=this.delta(angle),q=new this.T.Quaternion().setFromRotationMatrix(d);
  this.actor.position.copy(this.pos).applyMatrix4(d);this.actor.quaternion.copy(q).multiply(this.rot);this.actor.updateMatrixWorld(true);
  if(!this.clear()){this.actor.position.copy(this.pos);this.actor.quaternion.copy(this.rot);this.actor.updateMatrixWorld(true);this.apply(this.base);this.angle=0;return false}
  this.apply(d.clone().multiply(this.base));this.angle=angle;return true;
 }
 update(dt){
  if(this.stopped)return;dt=clamp(dt||0,0,.15);
  if(this.settling){const s=this.settling;s.time+=dt;const x=clamp(s.time/.40,0,1);this.pose(s.start*(1-x*x*(3-2*x)));if(x>=1){this.stop();s.done?.()}return}
  this.time+=dt;const ramp=clamp(this.time/.9,0,1);
  this.pose(this.amplitude*Math.sin(this.time*2*Math.PI/this.period)*ramp*ramp*(3-2*ramp));
 }
 settle(done){if(this.stopped){done?.();return}if(!this.settling)this.settling={time:0,start:this.angle,done}}
 stop(){if(this.stopped)return;this.stopped=true;this.actor.position.copy(this.pos);this.actor.quaternion.copy(this.rot);this.actor.updateMatrixWorld(true);this.apply(this.base);this.angle=0}
}
export function applyBlueprintRockingMatrix(runtime,root,M){
 // Ephemeral visual/collision pose only; never writes editor/store and never
 // mutates the authoritative root matrix. All renders and raycasts follow.
 root.box.makeEmpty();
 for(const it of root.parts){it.wm.copy(M).multiply(it.local);if(it.batch){it.batch.setMatrixAt(it.index,it.wm);it.batch.instanceMatrix.needsUpdate=true;
   // Bounds are conservative and expanded at most once per extremum. Don't
   // recompute all unrelated instances on every animation frame.
   if(it.batch.boundingBox){const b=it.geometry.boundingBox.clone().applyMatrix4(it.wm);it.batch.boundingBox.union(b);if(it.batch.boundingSphere)it.batch.boundingBox.getBoundingSphere(it.batch.boundingSphere)}
  }else if(it.mesh){it.mesh.matrix.copy(it.wm);it.mesh.matrixWorld.copy(it.wm);it.mesh.matrixWorldNeedsUpdate=true}root.box.union(it.geometry.boundingBox.clone().applyMatrix4(it.wm))}
 for(const c of root.collisionMeshes){c.obj.matrix.copy(c.item.wm);c.obj.matrixWorld.copy(c.item.wm);c.obj.matrixWorldNeedsUpdate=true}
}
