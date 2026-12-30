// Original net and insect flight controller. Existing GLB wing clips and
// renewable resource IDs remain canonical; scene and bag authority stay separate.
export const bugKind=t=>['morpho','bumblebee','dragonfly','firefly'].includes(t);
const cfg={morpho:{radius:.70,height:.81,amp:.19,rate:.76,clip:'Flutter_Loop'},bumblebee:{radius:.48,height:.75,amp:.15,rate:1.35,clip:'Flight_Loop',hover:'Hover_Loop'},dragonfly:{radius:.91,height:.88,amp:.12,rate:1.65,clip:'Flight_Loop',hover:'Hover_Loop'},firefly:{radius:.60,height:.92,amp:.21,rate:.56,clip:'Flight_Loop'}};
const hash=s=>[...String(s)].reduce((a,c)=>((a^c.charCodeAt(0))*16777619)>>>0,2166136261);
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function installBugFlight(T,node,clips,ground){
 const c=cfg[node.type];if(!c||!node.ripe)return null;
 const o=node.ripe,seed=hash(node.id),phase=(seed%6283)/1000,speed=.84+(seed%39)*.01,radius=c.radius*(.78+(seed%43)*.01);
 const mix=new T.AnimationMixer(o),flight=clips?.find(a=>a.name===c.clip),hover=clips?.find(a=>a.name===c.hover),act=flight?mix.clipAction(flight).play():null,rest=hover?mix.clipAction(hover).play():null;
 if(act)act.time=(seed%1000)/1000*flight.duration;if(rest){rest.time=(seed%1000)/1000*hover.duration;rest.setEffectiveWeight(0)}
 // All selected insects are small, node-animated (not skinned) approved models.
 // Offscreen clips pause; local path time is independent from render frequency.
 const out={node,o,mix,act,rest,phase,speed,radius,c,ground,last:null};
 node.bug=out;return out;
}
export function updateBugFlight(T,b,dt,time){
 if(!b?.o.visible)return;
 const {o,node:n,c,phase,speed,radius,ground}=b,t=time*c.rate*speed+phase;
 const nearHover=.64+.36*Math.sin(t*.42+phase),A=radius*(c===cfg.dragonfly?.65+.35*nearHover:1);
 const x=n.x+Math.sin(t)*A+Math.sin(t*1.73+phase)*radius*.22,z=n.z+Math.cos(t*.82+phase)*A*.72;
 const y=Math.max(ground(x,z)+.55,ground(n.x,n.z)+c.height+c.amp*Math.sin(t*1.63+phase)+.07*Math.sin(t*2.9));
 if(b.last){const dx=x-b.last.x,dz=z-b.last.z;if(Math.hypot(dx,dz)>.0005){const target=Math.atan2(dx,dz)+(n.type==='morpho'?0:Math.PI);let diff=Math.atan2(Math.sin(target-o.rotation.y),Math.cos(target-o.rotation.y));o.rotation.y+=diff*Math.min(1,dt*6)}}
 o.rotation.z=.12*Math.sin(t*1.1);o.position.set(x,y,z);b.last={x,z};
 if(b.act&&b.rest){const w=smooth((nearHover-.61)/.30);b.act.setEffectiveWeight(w);b.rest.setEffectiveWeight(1-w)}
 b.mix.update(Math.max(0,Math.min(.12,dt)));
}
export function visibleBugNode(node){if(!bugKind(node?.type))return node;if(!node.ripe?.visible)return null;const p=node.ripe.position;return {...node,x:p.x,y:p.y,z:p.z}}
export function bugReach(node,actor){const n=visibleBugNode(node);return !!(n&&actor&&Math.hypot(n.x-actor.x,n.z-actor.z)<=1.20&&n.y-actor.y>=.36&&n.y-actor.y<=1.58)}
// Net geometry: polished wood, little brass collar, rounded cream rim, clear
// open mouth and a tapered woven bag. Model axes Y=shaft, Z=mouth normal.
export function makeBugNet(T){
 const group=new T.Group();group.name='Sunpetal cottage butterfly net';
 const wood=new T.MeshStandardMaterial({color:'#a16b42',roughness:.76}),brass=new T.MeshStandardMaterial({color:'#bd9857',metalness:.36,roughness:.38}),cream=new T.MeshStandardMaterial({color:'#eee1ba',roughness:.65});
 const mesh=(geo,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);group.add(m);return m};
 mesh(new T.CylinderGeometry(.025,.030,.61,12),wood,0,.19,0);mesh(new T.CylinderGeometry(.031,.031,.09,12),brass,0,.465,0);mesh(new T.CylinderGeometry(.026,.033,.045,12),brass,0,-.125,0);
 const R=.245,cy=.72;mesh(new T.TorusGeometry(R,.014,8,32),brass,0,cy,0);mesh(new T.TorusGeometry(R-.012,.008,6,32),cream,0,cy,0);
 const pos=[],segments=24,rings=8;
 const v=(r,i)=>{const t=r/rings,a=i/segments*Math.PI*2+(r%2)*Math.PI/segments,rad=R*(1-t)**.68;return [rad*Math.cos(a),cy+rad*Math.sin(a)-.05*t,-.48*t]};
 for(let r=0;r<rings;r++)for(let i=0;i<segments;i++){const a=v(r,i),b=v(r+1,i),c=v(r+1,i+1),d=v(r,i+1);pos.push(...a,...b,...a,...c,...a,...d)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));group.add(new T.LineSegments(g,new T.LineBasicMaterial({color:'#e9ddbd',transparent:true,opacity:.84})));
 const cloth=new T.BufferGeometry(),pp=[],ix=[];for(let r=0;r<=rings;r++)for(let i=0;i<=segments;i++){pp.push(...v(r,i));if(r&&i){const q=r*(segments+1)+i;ix.push(q-1,q,q-segments-1,q-1,q-segments-1,q-segments-2)}}cloth.setAttribute('position',new T.Float32BufferAttribute(pp,3));cloth.setIndex(ix);cloth.computeVertexNormals();
 mesh(cloth,new T.MeshStandardMaterial({color:'#eee6d1',side:T.DoubleSide,transparent:true,opacity:.10,depthWrite:false}));
 group.userData.mouth=new T.Vector3(0,cy,0);group.visible=false;return group;
}
function setWorld(T,b,q){b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q));b.updateMatrixWorld(true)}
function aim(T,b,child,to){const start=b.getWorldPosition(new T.Vector3()),from=child.getWorldPosition(new T.Vector3()).sub(start).normalize(),d=to.clone().sub(start).normalize();setWorld(T,b,new T.Quaternion().setFromUnitVectors(from,d).multiply(b.getWorldQuaternion(new T.Quaternion())))}
function solve(T,upper,fore,hand,dest,pole){
 const s=upper.getWorldPosition(new T.Vector3()),e=fore.getWorldPosition(new T.Vector3()),h=hand.getWorldPosition(new T.Vector3()),a=s.distanceTo(e),b=e.distanceTo(h),d=dest.clone().sub(s),len=clamp(d.length(),Math.abs(a-b)+.003,a+b-.003),axis=d.normalize(),P=pole.clone().addScaledVector(axis,-pole.dot(axis)).normalize(),along=(a*a-b*b+len*len)/(2*len);
 aim(T,upper,fore,s.clone().addScaledVector(axis,along).addScaledVector(P,Math.sqrt(Math.max(0,a*a-along*along))));aim(T,fore,hand,s.addScaledVector(axis,len));
}
function rightRig(actor){const find=(...names)=>names.map(n=>actor.getObjectByName(n)).find(Boolean);return {upper:find('RightArm','UpperArmR'),fore:find('RightForeArm','ForearmR'),hand:find('RightHand','HandR'),middle:find('RightHandMiddle1'),index:find('RightHandIndex1'),pinky:find('RightHandPinky1'),thumb:find('RightHandThumb1')}}
export class BugSweep {
 constructor({T,actor,avatar,scene,onContact,onEnd}){Object.assign(this,{T,actor,avatar,scene,onContact,onEnd});this.rig=rightRig(actor);this.net=makeBugNet(T);scene.add(this.net);this.active=false}
 start(node){
  if(this.active||!bugReach(node,this.actor.position)||!this.rig.upper||!this.rig.fore||!this.rig.hand)return false;
  this.active=true;this.node=node;this.elapsed=0;this.hit=false;this.contacted=false;this.net.visible=true;this.fingers=[];return true
 }
 update(dt){
  if(!this.active)return;const {T,actor,net,rig}=this,{upper,fore,hand,middle,index,pinky}=rig;
  this.elapsed+=Math.min(.18,Math.max(0,dt));const t=this.elapsed;if(t>=1.25){this.stop();return}
  actor.updateMatrixWorld(true);const forward=new T.Vector3(0,0,1).transformDirection(actor.matrixWorld),side=new T.Vector3(1,0,0).transformDirection(actor.matrixWorld),up=new T.Vector3(0,1,0);
  const shoulder=upper.getWorldPosition(new T.Vector3()),n=visibleBugNode(this.node),target=n?new T.Vector3(n.x,n.y,n.z):this.lastTarget?.clone()??shoulder.clone().addScaledVector(forward,.9);this.lastTarget=target.clone();
  const direct=target.clone().sub(shoulder); // keep shaft slightly upward for open net mouth
  const shaft=direct.clone().normalize();if(shaft.dot(forward)<.20)shaft.addScaledVector(forward,.45).normalize();
  const rightSign=Math.sign(shoulder.clone().sub(actor.position).dot(side))||-1;const wind=new T.Vector3().addScaledVector(side,.58*rightSign).addScaledVector(up,.80).addScaledVector(forward,-.36).normalize();
  const end=new T.Vector3().addScaledVector(forward,.4).addScaledVector(up,.95).normalize();
  const windHand=shoulder.clone().addScaledVector(side,.17*rightSign).addScaledVector(up,.15).addScaledVector(forward,-.19);
  const strikeHand=target.clone().addScaledVector(shaft,-.72);
  const show=shoulder.clone().addScaledVector(forward,.42).addScaledVector(up,-.06);
  let h,axis;if(t<.37){const k=smooth(t/.37);h=hand.getWorldPosition(new T.Vector3()).lerp(windHand,k);axis=end.clone().lerp(wind,k).normalize()}else if(t<.77){const k=smooth((t-.37)/.40);h=windHand.clone().lerp(strikeHand,k);axis=wind.clone().lerp(shaft,k).normalize()}else{const k=smooth((t-.77)/.48);h=strikeHand.clone().lerp(show,k);axis=shaft.clone().lerp(end,k).normalize()}
  // Solve actual upper/forearm bones; wrist rotates so the shaft crosses the
  // palm between index/pinky, rather than hovering above a wrist socket.
  const p=side.clone().multiplyScalar(Math.sign(shoulder.clone().sub(actor.position).dot(side))||-1).addScaledVector(up,-.9);
  solve(T,upper,fore,hand,h,p);
  hand.updateMatrixWorld(true);
  if(index&&pinky){const across=pinky.getWorldPosition(new T.Vector3()).sub(index.getWorldPosition(new T.Vector3())).normalize();if(across.dot(axis)<0)across.negate();setWorld(T,hand,new T.Quaternion().setFromUnitVectors(across,axis).multiply(hand.getWorldQuaternion(new T.Quaternion())))}
  for(const name of ['Index','Middle','Ring','Pinky'])for(let i=1;i<=3;i++){const b=actor.getObjectByName('RightHand'+name+i);if(!b)continue;const next=actor.getObjectByName('RightHand'+name+(i+1))||b.children.find(x=>x.isBone);if(!next)continue;const at=b.getWorldPosition(new T.Vector3()),toward=hand.getWorldPosition(new T.Vector3()).sub(at);if(toward.lengthSq()>1e-7){const dir=next.getWorldPosition(new T.Vector3()).sub(at).normalize(),wanted=dir.lerp(toward.normalize(),i===1?.35:.58).normalize();aim(T,b,next,at.add(wanted))}}
  const grip=hand.getWorldPosition(new T.Vector3());if(middle)grip.lerp(middle.getWorldPosition(new T.Vector3()),.65);
  let z=forward.clone().addScaledVector(axis,-forward.dot(axis));if(z.lengthSq()<.01)z=up.clone().addScaledVector(axis,-up.dot(axis));z.normalize();const x=new T.Vector3().crossVectors(axis,z).normalize();z.crossVectors(x,axis).normalize();
  net.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,axis,z));net.position.copy(grip);net.updateMatrixWorld(true);
  const mouth=net.userData.mouth.clone().applyMatrix4(net.matrixWorld);this.mouth=mouth;
  if(this.captured){this.captured.position.z=-.14-.025*Math.sin(t*16);this.captureMixer?.update(dt)}
  if(!this.contacted&&n&&t>=.46&&t<=.90&&mouth.distanceTo(target)<.30){this.contacted=true;this.hit=this.onContact?.(this.node)===true;if(this.hit){this.captured=this.node.ripe.clone(true);this.captured.visible=true;this.captured.position.set(0,.68,-.14);this.captured.rotation.set(.15,Math.PI*.5,0);net.add(this.captured);const clip=this.node.bug?.act?.getClip();if(clip){this.captureMixer=new T.AnimationMixer(this.captured);this.captureMixer.clipAction(clip).play()}}}
 }
 stop({cancel=false}={}){if(!this.active)return;this.active=false;this.net.visible=false;if(this.captured){this.captureMixer?.stopAllAction();this.captureMixer?.uncacheRoot(this.captured);this.captured.removeFromParent();this.captured=null;this.captureMixer=null}this.onEnd?.(this.hit,cancel);this.node=null}
 dispose(){this.stop({cancel:true});this.net.removeFromParent();this.net.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()})}
}
