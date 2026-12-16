import * as T from './vendor/three.module.min.js';
import {loadReefModel} from './reef-model-loader.js';
const AX=new T.Vector3(1,0,0),AY=new T.Vector3(0,1,0),AZ=new T.Vector3(0,0,1);
const asset='./environment/scooter/Sunpetal_Scooter_V2.glb';
export function createScooter(scene,floorAt){
 const root=new T.Group(),grade=new T.Group();root.name='Sunpetal travel scooter';scene.add(root);root.add(grade);root.visible=false;
 const q=new T.Quaternion(),seatP=new T.Vector3(),gl=new T.Vector3(),gr=new T.Vector3(),fl=new T.Vector3(),fr=new T.Vector3();
 let load,n,model,lastHeading=0,lean=0,steer=0,spin=0,previous,disposed=false;
 return {
  prepare(){return load??=(loadReefModel(asset).then(g=>{
   if(disposed)return false;
   model=g.scene.clone(true);grade.add(model);
   const pick=k=>{const o=model.getObjectByName(k);if(!o)throw Error('Missing scooter part '+k);return o;};
   n=Object.fromEntries(['Chassis_Lean','Steering','Wheel_Front','Wheel_Rear','Rider_Seat','Grip_L','Grip_R','Foot_L','Foot_R'].map(k=>[k,pick(k)]));
   for(const o of Object.values(n))o.userData.base=o.quaternion.clone();
   model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
   const b=new T.Box3().setFromObject(model);model.scale.setScalar(.76);model.position.y=-b.min.y*.76;
   return true;
  }).catch(e=>{console.warn('Scooter could not load',e);load=null;return false;}));},
  update(rec,mounted,dt,reduced){
   root.visible=Boolean(rec&&n);if(!root.visible){previous=null;return null;}
   const {x,z,heading}=rec;root.position.set(x,floorAt(x,z),z);root.rotation.y=heading;
   const u=Math.sin(heading),v=Math.cos(heading),front=floorAt(x+.61*u,z+.61*v),rear=floorAt(x-.54*u,z-.54*v);
   grade.rotation.x=-Math.atan2(front-rear,1.15);
   const distance=mounted&&previous?Math.hypot(x-previous.x,z-previous.z):0;
   const turn=mounted&&distance>.005?T.MathUtils.clamp(Math.atan2(Math.sin(heading-lastHeading),Math.cos(heading-lastHeading))/Math.max(dt,.010),-4,4):0;
   if(distance<1)spin=(spin+distance/(.302*.76))%(Math.PI*2);
   lean=T.MathUtils.lerp(lean,reduced||!mounted?0:-turn*.046,1-Math.exp(-dt*10));
   steer=T.MathUtils.lerp(steer,mounted?turn*.084:0,1-Math.exp(-dt*12));
   for(const k of ['Wheel_Front','Wheel_Rear'])n[k].quaternion.copy(n[k].userData.base).premultiply(q.setFromAxisAngle(AX,spin));
   n.Steering.quaternion.copy(n.Steering.userData.base).premultiply(q.setFromAxisAngle(AY,steer));
   n.Chassis_Lean.quaternion.copy(n.Chassis_Lean.userData.base).premultiply(q.setFromAxisAngle(AZ,lean));
   previous=mounted?{x,z}:null;lastHeading=heading;root.updateMatrixWorld(true);
   if(!mounted)return null;
   return {seat:n.Rider_Seat.getWorldPosition(seatP),left:n.Grip_L.getWorldPosition(gl),right:n.Grip_R.getWorldPosition(gr),footL:n.Foot_L.getWorldPosition(fl),footR:n.Foot_R.getWorldPosition(fr),lean};
  },
  status:()=>({ready:!!n,visible:root.visible,spin,lean,steer}),
  dispose(){disposed=true;root.removeFromParent();}
 };
}
