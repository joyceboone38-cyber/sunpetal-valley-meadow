import * as T from './vendor/three.module.min.js';

const TAU = 2*Math.PI;
const UP = new T.Vector3(0,1,0);
const RIGHT = new T.Vector3(1,0,0);
const FORWARD = new T.Vector3(0,0,1);
const SIDES = ['L','R'];

function stepAt(phase, stance) {
  if(phase<stance) return {z:.5-phase/stance,lift:0};

  const swing=(phase-stance)/(1-stance);
  const smooth=swing*swing*(3-2*swing);
  // Match the contact speed on both ends before sweeping the leg forward.
  const tangent=-(1-stance)/stance;
  const join=swing*(1-swing)*(1-2*swing);
  return {z:-.5+smooth+tangent*join,lift:Math.sin(swing*Math.PI)**2};
}

function rotateLocally(entry, axis, angle) {
  if(!entry) return;
  const delta=new T.Quaternion().setFromAxisAngle(axis,angle);
  entry.bone.quaternion.multiply(entry.inverseWorld.clone().multiply(delta).multiply(entry.world));
}

function setWorldRotation(bone, world) {
  const parent=bone.parent.getWorldQuaternion(new T.Quaternion());
  bone.quaternion.copy(parent.invert().multiply(world));
}

function aimAt(bone, child, goal) {
  const start=bone.getWorldPosition(new T.Vector3());
  const axis=child.getWorldPosition(new T.Vector3()).sub(start).normalize();
  const target=goal.clone().sub(start).normalize();
  const delta=new T.Quaternion().setFromUnitVectors(axis,target);
  setWorldRotation(bone,delta.multiply(bone.getWorldQuaternion(new T.Quaternion())));
}

export function makeCookingClip(model,{name='Cooking',aliases=false}={}) {
  const armJoints=['UpperArm','Forearm','Hand'];
  const joints=['Chest','Head',...SIDES.flatMap(side=>armJoints.map(part=>part+side))];
  const bones=new Map(joints.map(name=>[name,aliases?(BONE_ALIASES[name]||[name]).map(n=>model.getObjectByName(n)).find(Boolean):model.getObjectByName(name)]));
  if([...bones.values()].some(bone=>!bone?.isBone))return;
  const rest=new Map([...bones].map(([name,bone])=>[name,bone.quaternion.clone()]));
  const axes=new Map(['Chest','Head'].map(name=>[
    name,RIGHT.clone().applyQuaternion(bones.get(name).getWorldQuaternion(new T.Quaternion()).invert())
  ]));
  const tracks=new Map(joints.map(name=>[name,[]]));
  const times=[],duration=1.42,samples=24;
  const chest=bones.get('Chest'),head=bones.get('Head');
  const arms=SIDES.map(side=>{
    const [shoulder,elbow,hand]=armJoints.map(part=>bones.get(part+side));
    const start=shoulder.getWorldPosition(new T.Vector3());
    const middle=elbow.getWorldPosition(new T.Vector3());
    const end=hand.getWorldPosition(new T.Vector3());
    return {side,shoulder,elbow,hand,upper:start.distanceTo(middle),lower:middle.distanceTo(end)};
  });
  const reset=()=>{for(const [name,bone] of bones)bone.quaternion.copy(rest.get(name));};
  for(let frame=0;frame<=samples;frame++){
    const phase=frame/samples*TAU;
    reset();
    chest.quaternion.multiply(new T.Quaternion().setFromAxisAngle(axes.get('Chest'),.11+.035*Math.cos(phase)));
    head.quaternion.multiply(new T.Quaternion().setFromAxisAngle(axes.get('Head'),.16+.065*Math.sin(phase)));
    const centerX=chest.getWorldPosition(new T.Vector3()).x;
    for(const {side,shoulder,elbow,hand,upper,lower} of arms){
      const start=shoulder.getWorldPosition(new T.Vector3());
      const sideSign=Math.sign(start.x-centerX);
      const length=upper+lower;
      const stir=side==='L';
      const reach=stir
        ?new T.Vector3(-sideSign*.43+.22*Math.cos(phase),-.40+.055*Math.sin(phase),.73+.12*Math.sin(phase))
        :new T.Vector3(-sideSign*.21,-.59,.64);
      const distance=Math.min(reach.length()*length,length-.001);
      const axis=reach.normalize();
      const pole=new T.Vector3(.62*sideSign,-1,-.12);
      pole.addScaledVector(axis,-pole.dot(axis)).normalize();
      const along=(upper**2-lower**2+distance**2)/(2*distance);
      const bend=Math.sqrt(Math.max(0,upper**2-along**2));
      aimAt(shoulder,elbow,start.clone().addScaledVector(axis,along).addScaledVector(pole,bend));
      aimAt(elbow,hand,start.addScaledVector(axis,distance));
      if(stir)hand.quaternion.multiply(new T.Quaternion().setFromAxisAngle(UP,.17*Math.sin(phase)));
    }
    times.push(frame/samples*duration);
    for(const [name,bone] of bones)tracks.get(name).push(...bone.quaternion.toArray());
  }
  reset();
  model.updateMatrixWorld(true);
  return new T.AnimationClip(name,duration,[...tracks].map(([joint,values])=>
    new T.QuaternionKeyframeTrack(bones.get(joint).name+'.quaternion',times,values)));
}

function legAtPose(leg, phase, settings) {
  const {thigh,shin,foot}=leg;
  const {z,lift}=stepAt(phase,settings.stance);
  const ankle=leg.ankle.clone().add(new T.Vector3(0,lift*settings.lift,z*settings.stride));
  const hip=thigh.getWorldPosition(new T.Vector3());
  const axis=ankle.clone().sub(hip);
  const distance=T.MathUtils.clamp(axis.length(),.001,leg.upper+leg.lower-.0001);
  axis.normalize();
  const pole=leg.pole.clone().addScaledVector(axis,-leg.pole.dot(axis)).normalize();
  const forward=(leg.upper**2-leg.lower**2+distance**2)/(2*distance);
  const bend=Math.sqrt(Math.max(0,leg.upper**2-forward**2));
  const knee=hip.clone().addScaledVector(axis,forward).addScaledVector(pole,bend);
  aimAt(thigh,shin,knee);
  aimAt(shin,foot,ankle);
  const liftRotation=new T.Quaternion().setFromAxisAngle(RIGHT,-lift*.18);
  setWorldRotation(foot,liftRotation.multiply(leg.rotation));
}

export function makeReefGaits(model,height,restrictedStride) {
  const bones=new Map();
  model.updateMatrixWorld(true);
  model.traverse(node=>{
    if(!node.isBone) return;
    const world=node.getWorldQuaternion(new T.Quaternion());
    bones.set(node.name,{bone:node,world,inverseWorld:world.clone().invert(),
      position:node.position.clone(),rotation:node.quaternion.clone()});
  });
  const root=bones.get('Root');
  if(!root||SIDES.some(side=>['Thigh','Shin','Foot'].some(part=>!bones.has(part+side)))) return [];
  const rootSpace=new T.Matrix3().setFromMatrix4(root.bone.parent.matrixWorld).invert();

  const legs=SIDES.map(side=>{
    const thigh=bones.get('Thigh'+side).bone;
    const shin=bones.get('Shin'+side).bone;
    const foot=bones.get('Foot'+side).bone;
    const hip=thigh.getWorldPosition(new T.Vector3());
    const knee=shin.getWorldPosition(new T.Vector3());
    const ankle=foot.getWorldPosition(new T.Vector3());
    const axis=ankle.clone().sub(hip).normalize();
    const pole=FORWARD.clone().addScaledVector(axis,-FORWARD.dot(axis)).normalize();
    return {side,thigh,shin,foot,ankle,pole,upper:hip.distanceTo(knee),lower:knee.distanceTo(ankle),
      rotation:foot.getWorldQuaternion(new T.Quaternion())};
  });

  function reset() {
    for(const {bone,position,rotation} of bones.values()){
      bone.position.copy(position);
      bone.quaternion.copy(rotation);
    }
    model.updateMatrixWorld(true);
  }

  function makeClip(name,duration,settings) {
    const times=[],rootPositions=[];
    const rotations=new Map([...bones.keys()].map(name=>[name,[]]));
    const samples=48;
    for(let frame=0;frame<=samples;frame++){
      const cycle=frame%samples/samples;
      const phase=cycle*TAU;
      reset();
      const dip=height*(-settings.crouch+settings.bounce*(.5-.5*Math.cos(phase*2)));
      root.bone.position.add(new T.Vector3(height*.008*Math.sin(phase),dip,0).applyMatrix3(rootSpace));
      const lean=settings.lean;
      rotateLocally(bones.get('Hips'),UP,.056*Math.cos(phase));
      rotateLocally(bones.get('Spine'),RIGHT,lean*.64);
      rotateLocally(bones.get('Chest'),RIGHT,lean*.36);
      rotateLocally(bones.get('Chest'),UP,-.080*Math.cos(phase-.19));
      rotateLocally(bones.get('Head'),RIGHT,-lean*.64);
      rotateLocally(bones.get('Head'),UP,.042*Math.cos(phase-.28));
      rotateLocally(bones.get('DrapeUpper'),RIGHT,-lean*.85);
      rotateLocally(bones.get('DrapeLower'),RIGHT,-lean*.50+.055*Math.sin(phase-.47));
      for(const [index,leg] of legs.entries()){
        const p=(cycle+index*.5)%1;
        const arm=p*TAU;
        const side=leg.side;
        const sign=index===0?1:-1;
        rotateLocally(bones.get('UpperArm'+side),RIGHT,settings.arm*Math.cos(arm-.15));
        rotateLocally(bones.get('Forearm'+side),RIGHT,-settings.elbow+.069*Math.cos(arm-.55));
        rotateLocally(bones.get('Hand'+side),RIGHT,.045*Math.cos(arm-.79));
        rotateLocally(bones.get('WingUpper'+side),UP,sign*.042*Math.sin(phase*2-.1));
        rotateLocally(bones.get('WingLower'+side),UP,sign*.037*Math.sin(phase*2-.58));
        legAtPose(leg,p,settings);
      }
      times.push(frame/samples*duration);
      rootPositions.push(...root.bone.position.toArray());
      for(const [name,entry] of bones) rotations.get(name).push(...entry.bone.quaternion.toArray());
    }
    reset();
    const tracks=[new T.VectorKeyframeTrack('Root.position',times,rootPositions)];
    for(const [bone,values] of rotations){
      tracks.push(new T.QuaternionKeyframeTrack(bone+'.quaternion',times,values));
    }
    return new T.AnimationClip(name,duration,tracks);
  }

  const short=restrictedStride?.82:1;
  return [
    makeClip('Walk',1.24,{stride:height*.226*short,stance:.60,lift:height*.051,
      crouch:.024,bounce:.011,arm:.28,elbow:.16,lean:.027}),
    makeClip('Run',.86,{stride:height*.323*short,stance:.492,lift:height*.101,
      crouch:.035,bounce:.016,arm:.47,elbow:.51,lean:.096})
  ];
}

// ---------------------------------------------------------------------------------------------------------------
// Fishing and bow animations. Like the cooking clip these are built from the rig: each frame places both hands at a
// reach point (in body space: inward, up, forward) and solves the arm bones, then leans the chest and nods the head.
// Every clip also carries the rod angle per frame (clip.rodTimes / clip.rodPitch, in radians above the horizon,
// positive pitch = tip up, pitch above pi/2 = tip behind her) so the prop in her hand follows the pose exactly.
const ease=x=>x*x*(3-2*x);
const mixv=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const seg=(u,a,b)=>ease(Math.min(1,Math.max(0,(u-a)/(b-a))));
const deg=d=>d*Math.PI/180;
const HOLD_R=[.18,-.55,.62],HOLD_L=[.10,-.30,.80];

const BONE_ALIASES={Chest:['Chest','Spine2'],Head:['Head','head'],
  UpperArmL:['UpperArmL','LeftArm'],ForearmL:['ForearmL','LeftForeArm'],HandL:['HandL','LeftHand'],
  UpperArmR:['UpperArmR','RightArm'],ForearmR:['ForearmR','RightForeArm'],HandR:['HandR','RightHand']};
function armClipBuilder(model) {
  const armJoints=['UpperArm','Forearm','Hand'];
  const joints=['Chest','Head',...SIDES.flatMap(side=>armJoints.map(part=>part+side))];
  const bones=new Map(joints.map(name=>[name,BONE_ALIASES[name].map(n=>model.getObjectByName(n)).find(Boolean)]));
  if([...bones.values()].some(bone=>!bone?.isBone))return;
  const rest=new Map([...bones].map(([name,bone])=>[name,bone.quaternion.clone()]));
  const axes=new Map(['Chest','Head'].map(name=>[
    name,RIGHT.clone().applyQuaternion(bones.get(name).getWorldQuaternion(new T.Quaternion()).invert())
  ]));
  const chest=bones.get('Chest'),head=bones.get('Head');
  const arms=SIDES.map(side=>{
    const [shoulder,elbow,hand]=armJoints.map(part=>bones.get(part+side));
    const start=shoulder.getWorldPosition(new T.Vector3());
    const middle=elbow.getWorldPosition(new T.Vector3());
    const end=hand.getWorldPosition(new T.Vector3());
    return {side,shoulder,elbow,hand,upper:start.distanceTo(middle),lower:middle.distanceTo(end)};
  });
  const centerX=chest.getWorldPosition(new T.Vector3()).x;
  const reset=()=>{for(const [name,bone] of bones)bone.quaternion.copy(rest.get(name));};
  // pose(u,t) -> {chest,head,R:[in,up,fwd],L:[in,up,fwd],rod:pitch}
  return function build(name,duration,samples,pose) {
    const tracks=new Map(joints.map(n=>[n,[]])),times=[],rod=[];
    for(let frame=0;frame<=samples;frame++){
      const u=frame/samples,p=pose(u,u*duration);
      reset();
      chest.quaternion.multiply(new T.Quaternion().setFromAxisAngle(axes.get('Chest'),p.chest));
      head.quaternion.multiply(new T.Quaternion().setFromAxisAngle(axes.get('Head'),p.head));
      for(const {side,shoulder,elbow,hand,upper,lower} of arms){
        const start=shoulder.getWorldPosition(new T.Vector3());
        const sideSign=Math.sign(start.x-centerX);
        const length=upper+lower;
        const [inward,up,fwd]=side==='R'?p.R:p.L;
        const reach=new T.Vector3(-sideSign*inward,up,fwd);
        const distance=Math.min(reach.length()*length,length-.001);
        const axis=reach.normalize();
        const pole=new T.Vector3(.62*sideSign,-1,-.12);
        pole.addScaledVector(axis,-pole.dot(axis)).normalize();
        const along=(upper**2-lower**2+distance**2)/(2*distance);
        const bend=Math.sqrt(Math.max(0,upper**2-along**2));
        aimAt(shoulder,elbow,start.clone().addScaledVector(axis,along).addScaledVector(pole,bend));
        aimAt(elbow,hand,start.addScaledVector(axis,distance));
      }
      times.push(u*duration);rod.push(p.rod);
      for(const [n,bone] of bones)tracks.get(n).push(...bone.quaternion.toArray());
    }
    reset();model.updateMatrixWorld(true);
    const clip=new T.AnimationClip(name,duration,[...tracks].map(([n,values])=>new T.QuaternionKeyframeTrack(bones.get(n).name+'.quaternion',times,values)));
    clip.rodTimes=times;clip.rodPitch=rod;return clip;
  };
}

export function makeFishingClips(model) {
  const build=armClipBuilder(model);
  if(!build)return [];
  const P=(chestLean,headNod,R,L,rod)=>({chest:chestLean,head:headNod,R,L,rod});
  const clips=[];
  // Cast: wind the rod back over the shoulder, whip it forward (release at 0.55 s), settle into the wait pose.
  clips.push(build('Fish_Cast',1.0,26,u=>{
    const back=seg(u,0,.35),flick=seg(u,.35,.55),settle=seg(u,.55,1);
    let R=mixv(HOLD_R,[.20,.30,-.05],back),L=mixv(HOLD_L,[.15,-.05,.35],back),chest=-.22*back,rod=deg(45)+deg(70)*back;
    R=mixv(R,[.15,.28,.90],flick);L=mixv(L,[.12,-.10,.80],flick);chest+=.44*flick;rod-=deg(105)*flick;
    R=mixv(R,HOLD_R,settle);L=mixv(L,HOLD_L,settle);chest-=.17*settle;rod+=deg(30)*settle;
    return P(chest,.1+.12*settle,R,L,rod);
  }));
  // Wait: relaxed stance, eyes on the water, the rod tip bobs a little.
  clips.push(build('Fish_Wait',2.6,26,u=>{
    const s=Math.sin(u*TAU),s2=Math.sin(u*TAU*2);
    return P(.06+.012*s,.22+.03*s,[HOLD_R[0],HOLD_R[1]+.012*s2,HOLD_R[2]],HOLD_L,deg(45)+deg(1.6)*s2);
  }));
  // Bite: a quick hook set, the rod snaps up.
  clips.push(build('Fish_Bite',.55,16,u=>{
    const up=seg(u,0,.3),hold=seg(u,.3,1);
    return P(.06-.2*up+.08*hold,.22-.3*up+.2*hold,mixv(HOLD_R,[.18,-.28,.50],up),mixv(HOLD_L,[.10,-.05,.72],up),deg(45)+deg(35)*up-deg(8)*hold);
  }));
  // Reel: the right hand cranks small circles at the hip, the left steadies the rod, she leans into it.
  clips.push(build('Fish_Reel',.8,24,u=>{
    const a=u*TAU,pulse=Math.sin(a*2);
    return P(.10+.02*pulse,.2,[.18+.07*Math.cos(a),-.50+.07*Math.sin(a),.52],[HOLD_L[0],HOLD_L[1]-.03,HOLD_L[2]-.04],deg(58)+deg(3)*pulse);
  }));
  // Catch: lift the rod high with a proud little lean back, then hold the pose.
  clips.push(build('Fish_Catch',1.6,30,u=>{
    const lift=seg(u,0,.3),show=seg(u,.3,.5),sway=Math.sin(u*TAU*1.5)*.02*seg(u,.5,1);
    return P(.06-.2*lift+.05*show+sway,.22-.38*lift+.1*show,mixv(mixv(HOLD_R,[.2,.05,.55],lift),[.2,.18,.62],show),mixv(HOLD_L,[.10,.02,.74],lift),deg(45)+deg(38)*lift);
  }));
  // Miss: shoulders drop, a small sigh.
  clips.push(build('Fish_Miss',1.0,20,u=>{
    const d=seg(u,0,.45);
    return P(.06+.10*d,.22+.14*d,mixv(HOLD_R,[.18,-.66,.50],d),mixv(HOLD_L,[.10,-.56,.52],d),deg(45)-deg(20)*d);
  }));
  return clips;
}

// Bow clips: she raises the bow arm, draws the string back to her cheek, holds with a tiny tremble, releases with a
// little recoil, then cheers or shrugs. Left arm = bow arm, right arm = string arm.
export function makeHuntClips(model) {
  const build=armClipBuilder(model);
  if(!build)return [];
  const BOW_L=[.02,.10,.98],NOCK_R=[.10,.05,.62],CHEEK_R=[.20,.20,.28];
  const P=(chest,head,R,L)=>({chest,head,R,L,rod:0});
  const clips=[];
  clips.push(build('Hunt_Ready',2.4,24,u=>{
    const s=Math.sin(u*TAU);
    return P(-.02+.006*s,.04,[NOCK_R[0],NOCK_R[1]+.008*s,NOCK_R[2]],[BOW_L[0],BOW_L[1]+.006*s,BOW_L[2]]);
  }));
  clips.push(build('Hunt_Draw',1.0,24,u=>{
    const d=seg(u,0,1);
    return P(-.02-.08*d,.04+.02*d,mixv(NOCK_R,CHEEK_R,d),[BOW_L[0],BOW_L[1]+.01*d,BOW_L[2]]);
  }));
  clips.push(build('Hunt_Hold',1.0,24,u=>{
    const s=Math.sin(u*TAU*3),c=Math.cos(u*TAU*2);
    return P(-.10+.004*s,.06,[CHEEK_R[0]+.004*c,CHEEK_R[1]+.006*s,CHEEK_R[2]],[BOW_L[0]+.004*s,BOW_L[1]+.01+.006*c,BOW_L[2]]);
  }));
  clips.push(build('Hunt_Shoot',.45,16,u=>{
    const snap=seg(u,0,.2),rest=seg(u,.2,1);
    let R=mixv(CHEEK_R,[.32,.14,.04],snap);R=mixv(R,[.18,-.1,.30],rest);
    const L=mixv(mixv([BOW_L[0],BOW_L[1]+.01,BOW_L[2]],[BOW_L[0],BOW_L[1]+.07,BOW_L[2]-.04],snap),BOW_L,rest);
    return P(-.10+.07*rest-.02*snap,.06,R,L);
  }));
  clips.push(build('Hunt_Cheer',1.5,28,u=>{
    const up=seg(u,0,.3),bounce=Math.sin(u*TAU*2)*.015*seg(u,.3,1);
    return P(-.02-.12*up,.04-.2*up,mixv(NOCK_R,[.26,.38,.42],up),mixv(BOW_L,[.26,.40,.46],up).map((v,i)=>i===1?v+bounce:v));
  }));
  clips.push(build('Hunt_Miss',1.0,20,u=>{
    const d=seg(u,0,.45);
    return P(.04+.12*d,.04+.2*d,mixv(NOCK_R,[.18,-.6,.5],d),mixv(BOW_L,[.10,-.45,.62],d));
  }));
  return clips;
}
