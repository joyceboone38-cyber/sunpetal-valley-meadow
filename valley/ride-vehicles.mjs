// Reconnect the approved travel models to the current valley player.
// All movement is expressed in world metres; logical actor position remains independent of seating.
export const RIDE_SPECS={scooter:{speed:8.6,halfLength:.69,halfWidth:.32,label:'Scooter'},buggy:{speed:10.2,halfLength:1.19,halfWidth:.66,label:'Blossom buggy'},boat:{speed:5.2,halfLength:1.52,halfWidth:.85,label:'Lily boat'}};
export const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function footprintClear(test,x,z,heading,spec,px=x,pz=z){
 const s=Math.sin(heading),c=Math.cos(heading);
 for(const d of [-spec.halfLength,0,spec.halfLength])for(const side of [-spec.halfWidth,0,spec.halfWidth]){
  const xx=x+d*s+side*c,zz=z+d*c-side*s;
  if(!test(xx,zz,px+d*s+side*c,pz+d*c-side*s))return false;
 }
 return true;
}
export function nearestRidePoint(x,z,heading,maxRadius,test,step=.45){
 if(test(x,z,heading))return {x,z,heading};
 for(let r=step;r<=maxRadius+1e-6;r+=step){
  const n=Math.max(8,Math.ceil(r*8));
  for(let k=0;k<n;k++){const a=heading+k*Math.PI*2/n,X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r;if(test(X,Z,heading))return {x:X,z:Z,heading};}
 }
 return null;
}
export function moveRide({x,z,heading},vx,vz,dt,spec,test){
 const length=Math.hypot(vx,vz);
 if(length<.001||dt<=0)return {x,z,heading,moved:0};
 const target=Math.atan2(vx,vz),next=heading+Math.max(-dt*8,Math.min(dt*8,wrapAngle(target-heading)));
 // Only rotate if the new vehicle footprint remains clear, and sweep in small increments.
 const yaw=footprintClear(test,x,z,next,spec)?next:heading;
 // Do not lurch forward in the wrong direction when the player reverses.
 const alignment=Math.max(0,Math.cos(wrapAngle(target-yaw)));
 const amount=Math.min(dt,.22)*spec.speed*Math.min(1,length)*alignment,n=Math.max(1,Math.ceil(amount/.14)),dx=Math.sin(yaw)*amount/n,dz=Math.cos(yaw)*amount/n;
 let X=x,Z=z;
 for(let i=0;i<n;i++){
  if(footprintClear(test,X+dx,Z+dz,yaw,spec,X,Z)){X+=dx;Z+=dz;continue;}
  if(footprintClear(test,X+dx,Z,yaw,spec,X,Z))X+=dx;
  if(footprintClear(test,X,Z+dz,yaw,spec,X,Z))Z+=dz;
 }
 return {x:X,z:Z,heading:yaw,moved:Math.hypot(X-x,Z-z)};
}
export function boatWaterLevel({region,x,z,ground,inside,bridge,dock,ponds=[],lake=null}){
 if(!inside(x,z)||bridge(x,z)||dock(x,z))return null;
 let y=null;
 if(region==='beach'&&z>=260)y=-.6;
 if(region==='marsh'&&ponds.some(([cx,cz,rx,rz])=>Math.hypot((x-cx)/rx,(z-cz)/rz)<.94))y=-.285;
 if(region==='hills'&&lake&&Math.hypot((x-lake.x)/lake.rx,(z-lake.z)/lake.rz)<1.25)y=-.285;
 return y!==null&&y-ground(x,z)>.20?y:null;
}
const css=`
.sunpetal-rides{position:fixed;z-index:10;right:var(--hud-right,12px);bottom:calc(var(--hud-bottom,12px) + 116px);display:flex;flex-direction:column;gap:6px;align-items:flex-end;pointer-events:none}
.sunpetal-rides[hidden],.sunpetal-rides button[hidden]{display:none!important}
.sunpetal-rides button{pointer-events:auto;touch-action:manipulation;display:flex;align-items:center;justify-content:center;gap:5px;min-height:44px;padding:8px 12px;border:1px solid #cbb989;border-radius:15px;background:#fff8e9f5;color:#355747;font:800 12px system-ui;box-shadow:0 4px 13px #233e2930}
.sunpetal-rides button[data-active=true]{background:#507c61;color:#fffdf0;border-color:#f5e7be}
.sunpetal-rides button:disabled{opacity:.65}
body[data-build-mode=true] .sunpetal-rides,body[data-hud-menu=true] .sunpetal-rides,body[data-hud-map=true] .sunpetal-rides{display:none!important}
@media(max-height:480px){.sunpetal-rides{bottom:calc(var(--hud-bottom,10px) + 94px)}.sunpetal-rides button{min-height:40px;padding:6px 10px}}
`;
export function mountRideVehicles({T,scene,loader,region,stage,actor,getAvatar,ground,standHeight=(x,z)=>ground(x,z)+.025,land,water=()=>null,enabled,notify=()=>{},onChange=()=>{},redraw=()=>{},onTransit=null,remote=false}){
 const slot=new T.Group();slot.name='Travel vehicles';scene.add(slot);
 let mode=null,expanded=false,pending=false,embark=null,lastLand=null,poseAvatar=null,oldPivot=null,parked=null,disposed=false,lastHeading=0,spin=0,lean=0,steer=0;
 const models={},loading={},partMap={},tmp=new T.Vector3(),aim=new T.Vector3(),q=new T.Quaternion(),rest=new T.Quaternion();
 const ax=new T.Vector3(1,0,0),ay=new T.Vector3(0,1,0),az=new T.Vector3(0,0,1);
 let style=document.querySelector('#sunpetal-rides-style');if(!remote&&!style){style=document.createElement('style');style.id='sunpetal-rides-style';style.textContent=css;document.head.append(style)}
 const controls=document.createElement('div');controls.className='sunpetal-rides';controls.hidden=true;controls.setAttribute('aria-label','Travel vehicles');
 const buttons={};for(const key of Object.keys(RIDE_SPECS)){const b=document.createElement('button');b.type='button';b.dataset.ride=key;b.textContent=RIDE_SPECS[key].label;controls.append(b);buttons[key]=b;b.onclick=()=>toggle(key);}
 const transit=document.createElement('button');transit.type='button';transit.textContent='✧ Bus & waygates';transit.dataset.rideTransit='true';transit.hidden=true;transit.onclick=()=>{expanded=false;updateUI();onTransit?.()};controls.append(transit);
 const launcher=document.createElement('button');launcher.type='button';launcher.textContent='Travel';launcher.setAttribute('aria-expanded','false');launcher.onclick=()=>{expanded=!expanded;updateUI()};controls.append(launcher);if(!remote)document.body.append(controls);
 const boatRegion=['beach','marsh','hills'].includes(region);
 const pass=(key,x,z,px=x,pz=z)=>key==='boat'?water(x,z)!==null:land(x,z,px,pz);
 const clear=(key,x,z,yaw)=>footprintClear((...a)=>pass(key,...a),x,z,yaw,RIDE_SPECS[key]);
 const dry=(x,z,px=x,pz=z)=>land(x,z,px,pz)&&water(x,z)===null;
 const dryPath=(x,z,X,Z)=>{let px=x,pz=z;const n=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)/.15));for(let i=1;i<=n;i++){const a=x+(X-x)*i/n,b=z+(Z-z)*i/n;if(!dry(a,b,px,pz))return false;px=a;pz=b;}return true;};
 async function prepare(key){
  if(models[key])return true;
  loading[key]??=loader.loadAsync(key==='scooter'?'../environment/scooter/Sunpetal_Scooter_V2.glb':key==='buggy'?'./build-world-assets/models/sunpetal_blossom_buggy_v4_handcrafted_game.glb':'./build-world-assets/models/sunpetal_lily_boat_v4_handcrafted_game.glb').then(g=>{
   if(disposed)return false;
   const model=g.scene,root=new T.Group();root.name=RIDE_SPECS[key].label;root.add(model);slot.add(root);root.visible=false;
   const scale=key==='scooter'?.67:.72;const bounds=new T.Box3().setFromObject(model);
   model.scale.setScalar(scale);model.position.y=-bounds.min.y*scale-(key==='boat'?.16:0);
   model.traverse(o=>{if(o.isMesh){o.castShadow=key!=='boat';o.receiveShadow=true}});
   const names=key==='scooter'?['Chassis_Lean','Steering','Wheel_Front','Wheel_Rear','Rider_Seat','Grip_L','Grip_R','Foot_L','Foot_R']:key==='buggy'?['Seat_Driver_Anchor','Seat_Passenger_Anchor','Steering_Wheel_Pivot','Wheel_Front_L','Wheel_Front_R','Wheel_Rear_L','Wheel_Rear_R']:['Seat_Port_Anchor','Seat_Starboard_Anchor'];
   const parts=Object.fromEntries(names.map(n=>[n,model.getObjectByName(n)]));
   if(names.some(n=>!parts[n])){root.removeFromParent();throw Error('missing vehicle anchor')}
   for(const p of Object.values(parts))p.userData.rideRest=p.quaternion.clone();
   models[key]={root,model};partMap[key]=parts;return true;
  }).catch(e=>{console.warn('Vehicle load failed',key,e);return false}).finally(()=>delete loading[key]);
  return loading[key];
 }
 function updateUI(){
  if(remote)return;
  const visible=!!actor()&&enabled();controls.hidden=!visible;if(!visible)expanded=false;launcher.hidden=!!mode;transit.hidden=!onTransit||!expanded||!!mode;transit.disabled=pending;launcher.setAttribute('aria-expanded',String(expanded));const title=expanded?'Close travel':'✿ Travel';if(launcher.textContent!==title)launcher.textContent=title;
  for(const [key,b] of Object.entries(buttons)){
   b.hidden=key==='boat'&&!boatRegion||!!mode&&key!==mode||!mode&&!expanded;
   b.disabled=pending;b.dataset.active=String(mode===key);
   const label=pending?'Calling…':mode===key?(key==='boat'?'Dock boat':key==='buggy'?'Park buggy':'Park scooter'):key==='boat'?'✿ Lily boat':key==='buggy'?'Blossom buggy':'🛵 Scooter';if(b.textContent!==label)b.textContent=label;
   b.setAttribute('aria-pressed',String(mode===key));
  }
 }
 function bones(pivot){
  if(pivot.userData.rideBones)return pivot.userData.rideBones;
  const by={};pivot.traverse(o=>{if(o.isBone)by[o.name]=o;});
  return pivot.userData.rideBones={hip:by.Hips,legs:[[by.LeftUpLeg,by.LeftLeg,by.LeftFoot,by.LeftToeBase],[by.RightUpLeg,by.RightLeg,by.RightFoot,by.RightToeBase]],arms:[[by.LeftArm,by.LeftForeArm,by.LeftHand,by.LeftHandIndex1],[by.RightArm,by.RightForeArm,by.RightHand,by.RightHandIndex1]]};
 }
 function turnBone(bone,child,target){
  if(!bone?.parent||!child)return;
  const from=child.getWorldPosition(new T.Vector3()).sub(bone.getWorldPosition(new T.Vector3())).normalize(),to=target.clone().sub(bone.getWorldPosition(new T.Vector3())).normalize();
  if(from.lengthSq()<.4||to.lengthSq()<.4)return;
  const parent=bone.parent.getWorldQuaternion(new T.Quaternion());
  const rot=new T.Quaternion().setFromUnitVectors(from,to).premultiply(parent.clone().invert()).multiply(parent);
  bone.quaternion.premultiply(rot);bone.updateMatrixWorld(true);
 }
 function solveChain(chain,end,pole){
  const [upper,mid,tip]=chain;if(!upper||!mid||!tip)return;
  const A=upper.getWorldPosition(new T.Vector3()),B=mid.getWorldPosition(new T.Vector3()),C=tip.getWorldPosition(new T.Vector3()),a=A.distanceTo(B),b=B.distanceTo(C);
  if(a<.001||b<.001)return;
  const axis=end.clone().sub(A),dist=Math.max(Math.abs(a-b)+.001,Math.min(a+b-.003,axis.length()));axis.normalize();
  if(axis.lengthSq()<.4)return;
  pole.addScaledVector(axis,-pole.dot(axis)).normalize();if(pole.lengthSq()<.4)pole.set(0,1,0).addScaledVector(axis,-axis.y).normalize();
  const along=(a*a+dist*dist-b*b)/(2*dist),height=Math.sqrt(Math.max(0,a*a-along*along));
  turnBone(upper,mid,A.clone().addScaledVector(axis,along).addScaledVector(pole,height));
  turnBone(mid,tip,A.clone().addScaledVector(axis,dist));
 }
 function restorePose(){
  if(!poseAvatar)return;const av=poseAvatar;
  av.pivot.position.copy(oldPivot.position);av.pivot.quaternion.copy(oldPivot.rotation);
  av.mixer.stopAllAction();av.mixer.clipAction(av.clips.get('Idle')).reset().play();av.mixer.update(0);poseAvatar=null;oldPivot=null;
 }
 function pivotGrip(wheel,side){return wheel.localToWorld(new T.Vector3(side*.145,.02,-.022));}
 function ridePose(key){
  const av=getAvatar(),a=actor();if(!av||!a)return;
  if(poseAvatar!==av){restorePose();poseAvatar=av;oldPivot={position:av.pivot.position.clone(),rotation:av.pivot.quaternion.clone()};}
  const b=bones(av.pivot);
  if(!b.hip)return;const clip=av.clips.get('Chair_Sit_Idle_F')||av.clips.get('Sit_Cross_Legged')||av.clips.get('Idle');
  // Resample the same authored seated pose every frame. IK corrections never accumulate.
  av.mixer.stopAllAction();const action=av.mixer.clipAction(clip).reset().play();action.paused=true;action.time=Math.min(clip.duration*.23,.5);av.mixer.update(0);
  av.pivot.position.copy(oldPivot.position);av.pivot.quaternion.copy(oldPivot.rotation);
  if(key==='scooter'){av.pivot.rotateX(.58);av.pivot.rotateZ(lean);}else if(key==='buggy')av.pivot.rotateX(.17);a.updateMatrixWorld(true);
  const parts=partMap[key],seat=parts[key==='scooter'?'Rider_Seat':key==='buggy'?'Seat_Driver_Anchor':'Seat_Port_Anchor'].getWorldPosition(new T.Vector3()),yaw=a.rotation.y,fwd=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw)),right=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const height=key==='scooter'?.08:.10;seat.y+=height;
  if(key==='scooter')seat.addScaledVector(fwd,.17);else if(key==='buggy')seat.addScaledVector(fwd,.045);
  const local=a.worldToLocal(seat.clone()),hip=a.worldToLocal(b.hip.getWorldPosition(new T.Vector3()));
  av.pivot.position.add(local.sub(hip));a.updateMatrixWorld(true);
  for(let i=0;i<2;i++){
   // Avatars face +Z; anatomical left is +X, opposite the asset anchor labels.
   const side=i===0?1:-1;
   let end;
   if(key==='scooter'){end=parts[i===0?'Foot_R':'Foot_L'].getWorldPosition(new T.Vector3()).addScaledVector(fwd,-.065);end.y+=.035;}
   else{end=seat.clone().addScaledVector(right,side*.10).addScaledVector(fwd,key==='buggy'?.30:.27);end.y-=key==='buggy'?.32:.33;}
   const leg=b.legs[i];solveChain(leg,end,fwd.clone().addScaledVector(right,side*(key==='scooter'?.27:.07)));
   if(leg[2]&&leg[3]){const toe=leg[2].getWorldPosition(new T.Vector3()).addScaledVector(fwd,.14);toe.y-=.03;turnBone(leg[2],leg[3],toe);}
   if(key==='scooter'){
    const target=parts[i===0?'Grip_R':'Grip_L'].getWorldPosition(new T.Vector3()).addScaledVector(fwd,-.025);
    solveChain(b.arms[i],target,right.clone().multiplyScalar(side).add(new T.Vector3(0,-.65,0)));
   }else if(key==='buggy'){const target=pivotGrip(parts.Steering_Wheel_Pivot,side);solveChain(b.arms[i],target,right.clone().multiplyScalar(side).add(new T.Vector3(0,-.65,0)));
   }else if(key==='boat'){
    // Rest each hand on its own thigh, preserving the relaxed seated silhouette.
    const arm=b.arms[i],knee=leg[1]?.getWorldPosition(new T.Vector3()),thigh=leg[0]?.getWorldPosition(new T.Vector3());
    if(arm[0]&&arm[1]&&arm[2]&&knee&&thigh){const target=thigh.clone().lerp(knee,.56).addScaledVector(right,side*.012);target.y+=.105;
     solveChain(arm,target,right.clone().multiplyScalar(side*.48).add(new T.Vector3(0,-1,0)));
     const hand=arm[2],middle=hand.getObjectByName(hand.name+'Middle1'),pinky=hand.getObjectByName(hand.name+'Pinky1'),index=arm[3];
     const fingerAim=hand.getWorldPosition(new T.Vector3()).addScaledVector(fwd,.10);fingerAim.y-=.018;
     turnBone(hand,middle||index,fingerAim);
     // Roll the palm down onto the thigh; keep the little-finger edge outward.
     if(middle&&pinky&&index){const axis=middle.getWorldPosition(new T.Vector3()).sub(hand.getWorldPosition(new T.Vector3())).normalize();
      const across=pinky.getWorldPosition(new T.Vector3()).sub(index.getWorldPosition(new T.Vector3()));
      across.addScaledVector(axis,-across.dot(axis)).normalize();
      const desired=right.clone().multiplyScalar(side);desired.addScaledVector(axis,-desired.dot(axis)).normalize();
      const angle=Math.atan2(axis.dot(across.clone().cross(desired)),across.dot(desired)),parent=hand.parent.getWorldQuaternion(new T.Quaternion());
      hand.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,angle).premultiply(parent.clone().invert()).multiply(parent));hand.updateMatrixWorld(true);
     }
    }
   }
  }
  a.updateMatrixWorld(true);
 }
 function sync(dt=0,moved=0){
  const a=actor();updateUI();
  for(const [k,m] of Object.entries(models))m.root.visible=mode===k||parked?.key===k;
  if(!mode||!a)return;
  const m=models[mode],p=partMap[mode],yaw=a.rotation.y;const h=mode==='boat'?water(a.position.x,a.position.z):ground(a.position.x,a.position.z);
  if(h===null||!Number.isFinite(h))return;
  m.root.position.set(a.position.x,h,a.position.z);m.root.rotation.set(0,yaw,0);
  if(mode!=='boat'){
   const delta=dt>0&&moved>.001?Math.max(-4,Math.min(4,wrapAngle(yaw-lastHeading)/dt)):0;lastHeading=yaw;
   spin=(spin+moved/(mode==='scooter'?.302*.67:.365*.72))%(2*Math.PI);
   lean=T.MathUtils.lerp(lean,-delta*.038,1-Math.exp(-dt*10));steer=T.MathUtils.lerp(steer,delta*.083,1-Math.exp(-dt*12));
   if(mode==='scooter'){for(const n of ['Wheel_Front','Wheel_Rear'])p[n].quaternion.copy(p[n].userData.rideRest).premultiply(q.setFromAxisAngle(ax,spin));p.Steering.quaternion.copy(p.Steering.userData.rideRest).premultiply(q.setFromAxisAngle(ay,steer));p.Chassis_Lean.quaternion.copy(p.Chassis_Lean.userData.rideRest).premultiply(q.setFromAxisAngle(az,lean));}else{for(const n of ['Wheel_Front_L','Wheel_Front_R','Wheel_Rear_L','Wheel_Rear_R']){p[n].quaternion.copy(p[n].userData.rideRest).premultiply(q.setFromAxisAngle(ax,spin));if(n.includes('Front'))p[n].quaternion.premultiply(q.setFromAxisAngle(ay,steer));}p.Steering_Wheel_Pivot.quaternion.copy(p.Steering_Wheel_Pivot.userData.rideRest).premultiply(q.setFromAxisAngle(new T.Vector3(0,-.76,.65).normalize(),steer*2.4));}
  }
  m.root.updateMatrixWorld(true);ridePose(mode);
 }
 function park(force=false,leaveVisible=true){
  if(!mode)return true;const a=actor(),key=mode;
  if(!a){mode=null;restorePose();document.body.dataset.rideMode='';return true;}
  const {x,z}=a.position,yaw=a.rotation.y;let target;
  if(key==='boat'){
   target=nearestRidePoint(x,z,yaw,6,(X,Z)=>dry(X,Z),.35);
   if(!target&&!force){notify('Sail closer to the shore before docking.');return false;}
   if(force&&!target&&embark&&dry(embark.x,embark.z))target=embark;
   if(force&&!target&&embark)target=nearestRidePoint(embark.x,embark.z,yaw,4,(X,Z)=>dry(X,Z),.35);
  }else{
   const side=key==='buggy'?1.05:.73;
   target=nearestRidePoint(x+Math.cos(yaw)*side,z-Math.sin(yaw)*side,yaw,1.8,(X,Z)=>dryPath(x,z,X,Z),.35)??(dry(x,z)?{x,z}:null);
   if(force&&!target&&lastLand&&dry(lastLand.x,lastLand.z))target=lastLand;
  }
  if(!target||!dry(target.x,target.z)){notify('Find a clear, dry spot before getting off.');return false;}
  parked=leaveVisible?{key,x,z,yaw}:null;mode=null;restorePose();
  a.position.set(target.x,standHeight(target.x,target.z),target.z);embark=null;lastLand=null;document.body.dataset.rideMode='';expanded=false;
  onChange(null);sync();redraw();return true;
 }
 async function toggle(key){
  if(mode===key){park();return;}
  if(mode||pending||!enabled())return;
  const a=actor(),av=getAvatar();if(!a||!av)return;
  const origin={x:a.position.x,z:a.position.z,heading:a.rotation.y};let loc={...origin};
  if(key!=='boat'){
   const headings=[origin.heading,origin.heading+Math.PI/2,origin.heading-Math.PI/2,origin.heading+Math.PI];
   const candidates=headings.map(h=>nearestRidePoint(origin.x,origin.z,h,1.5,(X,Z,y)=>dryPath(origin.x,origin.z,X,Z)&&clear(key,X,Z,y),.25)).filter(Boolean).sort((a,b)=>Math.hypot(a.x-origin.x,a.z-origin.z)-Math.hypot(b.x-origin.x,b.z-origin.z));
   if(!candidates.length){notify('Find a larger clear, dry spot to call your '+RIDE_SPECS[key].label.toLowerCase()+'.');return;}
   loc=candidates[0];
  }else{
   if(!boatRegion)return;
   const candidate=nearestRidePoint(loc.x,loc.z,loc.heading,8,(X,Z,yaw)=>clear(key,X,Z,yaw),.4)||nearestRidePoint(loc.x,loc.z,loc.heading+Math.PI/2,8,(X,Z,yaw)=>clear(key,X,Z,yaw),.4);
   if(!candidate){notify('Walk to a clear shoreline to launch the lily boat.');return;}
   loc=candidate;
  }
  pending=true;updateUI();const ready=await prepare(key);pending=false;
  if(disposed||!ready||!enabled()||actor()!==a||getAvatar()!==av){if(!ready)notify('Vehicle could not load. Try again.');updateUI();return;}
  if(Math.hypot(a.position.x-origin.x,a.position.z-origin.z)>.45||!clear(key,loc.x,loc.z,loc.heading)||(key!=='boat'&&!dryPath(a.position.x,a.position.z,loc.x,loc.z))){notify('Move to a clear spot and try again.');updateUI();return;}
  embark={x:a.position.x,z:a.position.z};lastLand=key==='boat'?null:{x:loc.x,z:loc.z};parked=null;mode=key;expanded=false;spin=lean=steer=0;lastHeading=loc.heading;
  a.rotation.y=loc.heading;a.position.set(loc.x,(key==='boat'?water(loc.x,loc.z):ground(loc.x,loc.z))+.025,loc.z);
  document.body.dataset.rideMode=key;onChange(key);sync();redraw();
 }
 function step(vx,vz,dt){
  const a=actor();if(!mode||!a)return 0;
  const result=moveRide({x:a.position.x,z:a.position.z,heading:a.rotation.y},vx,vz,dt,RIDE_SPECS[mode],(...args)=>pass(mode,...args));
  a.rotation.y=result.heading;a.position.x=result.x;a.position.z=result.z;
  a.position.y=(mode==='boat'?water(result.x,result.z):ground(result.x,result.z))+.025;
  if(mode!=='boat'&&dry(result.x,result.z))lastLand={x:result.x,z:result.z};
  sync(dt,result.moved);return result.moved;
 }
 const shortcut=e=>{if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.('input,textarea,select,[contenteditable=true]'))return;if(e.key.toLowerCase()==='v'&&enabled()){e.preventDefault();toggle(mode||'scooter')}if(e.key.toLowerCase()==='b'&&boatRegion&&enabled()){e.preventDefault();toggle(mode||'boat')}if(e.key.toLowerCase()==='c'&&enabled()){e.preventDefault();toggle(mode||'buggy')}};
 if(!remote)window.addEventListener('keydown',shortcut);
 function syncRemote(key,dt=0,moved=0){
  if(!remote)return false;
  if(!Object.hasOwn(RIDE_SPECS,key)){mode=null;restorePose();sync();return false;}
  if(!models[key]){if(!loading[key])prepare(key);if(mode){mode=null;restorePose();sync();}return false;}
  if(mode!==key){mode=key;spin=lean=steer=0;lastHeading=actor()?.rotation.y??0;}
  sync(dt,moved);return true;
 }
 return {syncRemote,get active(){return mode},get pending(){return pending},toggle,park,step,sync,updateUI,get safePosition(){return mode==='boat'?embark:mode?lastLand:null},dispose(){disposed=true;if(remote){mode=null;restorePose()}else park(true,false);controls.remove();slot.removeFromParent();if(!remote)window.removeEventListener('keydown',shortcut)}};
}
