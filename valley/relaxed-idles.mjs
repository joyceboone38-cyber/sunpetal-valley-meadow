// Quiet grounded idle clips, assembled only from the model's existing authored
// walk/idle poses. Lower body and root are held at a verified standing frame.
import * as T from './vendor/three.module.min.js';
const BONE=n=>n.slice(0,n.lastIndexOf('.'));
const part=n=>n.slice(n.lastIndexOf('.')+1);
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const seedOf=s=>[...String(s)].reduce((a,c)=>((a*33)^c.charCodeAt(0))>>>0,5381);
const meanQ=(track,duration,steps=16)=>{
 const it=track.createInterpolant(),q=new T.Quaternion(),mean=new T.Quaternion().fromArray(it.evaluate(0)).normalize();
 for(let k=1;k<steps;k++)mean.slerp(q.fromArray(it.evaluate(duration*k/steps)).normalize(),1/(k+1)).normalize();
 return mean;
};
const sampleQ=(t,phase,d)=>new T.Quaternion().fromArray(t.createInterpolant().evaluate(phase*d)).normalize();
// Anatomy rather than opaque Bone_NNN numbers: follow the hip's upward branch,
// then identify the neck branch and shoulders from its highest branching point.
function classify(scene){
 const bones=new Map();scene.traverse(o=>{if(o.isBone)bones.set(o.name,o)});
 const roles=new Map();if(bones.has('Hips')){
  for(const k of bones.keys()){
   if(k==='Hips'||/^(Left|Right)(UpLeg|Leg|Foot|ToeBase)/.test(k))roles.set(k,'lower');
   else if(/^(Left|Right)(Shoulder|Arm|ForeArm|Hand)/.test(k))roles.set(k,'arm');
   else if(k==='Head'||k==='Neck')roles.set(k,'head');
   else if(/^Spine/.test(k))roles.set(k,'torso');
  }
 }else{
  const hip=bones.get('Bone_000');if(!hip)return {bones,roles};
  const kids=o=>o.children.filter(c=>c.isBone),wy=o=>o.getWorldPosition(new T.Vector3()).y;
  const mark=(o,r)=>{roles.set(o.name,r);for(const c of kids(o))mark(c,r)};
  const branches=kids(hip),spine=[...branches].sort((a,b)=>wy(b)-wy(a))[0];
  roles.set(hip.name,'lower');for(const c of branches)if(c!==spine)mark(c,'lower');
  let at=spine;if(!at)return {bones,roles};
  while(kids(at).length===1){roles.set(at.name,'torso');at=kids(at)[0]}
  roles.set(at.name,'torso');
  const top=kids(at),neck=[...top].sort((a,b)=>wy(b)-wy(a))[0];
  if(neck)mark(neck,'head');for(const c of top)if(c!==neck)mark(c,'arm');
 }
 return {bones,roles};
}
const STYLES=[
 {label:'Quiet stance',duration:5.4,amount:.13,armBlend:.12,head:.11,shift:.11},
 {label:'Easy lookout',duration:7.1,amount:.22,armBlend:.20,head:.20,shift:.12},
 {label:'Relaxed shopkeeper',duration:6.3,amount:.17,armBlend:.28,head:.13,shift:.16},
 {label:'Gentle pause',duration:8.0,amount:.14,armBlend:.39,head:.16,shift:.12}
];
export function idleStyleFor(id){return seedOf(id)%STYLES.length}
export function idlePhaseFor(id){return ((seedOf(id)>>>5)%997)/997}
export function makeRelaxedIdle(scene,standing,walk,{name='Idle',style=0,player=false,seed='',gesture=null}={}){
 if(!standing?.tracks?.length||!walk?.tracks?.length)return standing;
 scene.updateMatrixWorld(true);const {roles,bones}=classify(scene),config=player?{duration:6.2,amount:.13,armBlend:.08,head:.10,shift:.10}:STYLES[style%STYLES.length];
 const dur=config.duration,ph=idlePhaseFor(seed),times=Array.from({length:17},(_,i)=>dur*i/16);
 const walkTracks=new Map(walk.tracks.map(t=>[t.name,t])),standTracks=new Map(standing.tracks.map(t=>[t.name,t])),gestureTracks=new Map(gesture?.tracks.map(t=>[t.name,t])??[]);
 const tracks=[];const neutralPhase=player?.13:(.12+(style%4)*.13);
 const tracknames=new Set([...standTracks.keys(),...walkTracks.keys()]);
 for(const name of tracknames){
  const t=standTracks.get(name),w=walkTracks.get(name),g=gestureTracks.get(name),bone=BONE(name),kind=part(name),joint=bones.get(bone),role=roles.get(bone);
  if(!joint||!role||(!t&&!w))continue;
  if(kind==='position'&&(bone==='Hips'||bone==='Bone_000')){
   // Never add vertical bobbing or horizontal travel: preserve the planted
   // lower-body sample and only move upper-body bones for breathing.
   const xyz=t?Array.from(t.createInterpolant().evaluate(standing.duration*neutralPhase)):joint.position.toArray();xyz[0]=joint.position.x;xyz[2]=joint.position.z;
   tracks.push(new T.VectorKeyframeTrack(name,times,times.flatMap(()=>xyz)));continue;
  }
  if(kind!=='quaternion')continue;
  const st=t?sampleQ(t,neutralPhase,standing.duration):joint.quaternion.clone(),av=w?meanQ(w,walk.duration):st.clone(),avg=t?meanQ(t,standing.duration):st.clone();
  let base=st.clone();
  if(role==='arm'){
   base.copy(av).slerp(avg,config.armBlend);
   // Keep natural finger curl in the walk motion; don't over-flex fingers.
   if(/Hand.*[123]$/.test(bone))base.copy(av);
   else if(!player&&g&&style>=2){
    // A restrained stance derived from the existing talking pose makes
    // shopkeepers and villagers hold their arms differently without waving.
    const pose=sampleQ(g,style===2?.15:.70,gesture.duration),angle=base.angleTo(pose);base.slerp(pose,Math.min(style===2?.19:.31,.19/Math.max(.001,angle)));
   }
  } else if(role==='torso'||role==='head'){base.copy(av).slerp(avg,player?.22:[.12,.42,.22,.32][style%4])}
  const values=[];const q=new T.Quaternion(),src=new T.Quaternion();
  // The legacy base outfits only had a static synthetic standing pose. Use
  // their existing authored walk's upper-body motion as a tiny breath instead.
  const staticStand=t&&sampleQ(t,.0,standing.duration).angleTo(sampleQ(t,.43,standing.duration))<.015&&sampleQ(t,.2,standing.duration).angleTo(sampleQ(t,.77,standing.duration))<.015;
  const motion=(!t||staticStand)&&w?w:t,sourceDuration=motion===w?walk.duration:standing.duration;
  for(let i=0;i<times.length;i++){
   q.copy(base);
   if(role==='torso'||role==='head'||role==='arm'){
    if(motion){
     // Sample actual authored variations, smoothly reduced to an unhurried
     // one/two-degree breath, relaxed shoulder shift or head glance.
     const u=(i===16?0:i)/16;
     const p=(.5+.43*Math.sin(2*Math.PI*(u+ph+(role==='head'?.17:role==='arm'?.33:0))));
     src.copy(sampleQ(motion,p,sourceDuration));
     const fraction=role==='head'?config.head:role==='torso'?config.amount:config.shift*.55;
     const angle=base.angleTo(src);q.slerp(src,Math.min(fraction,(role==='head'?.10:role==='torso'?.045:.035)/Math.max(.001,angle)));
    }
   }
   q.normalize();values.push(...q.toArray());
  }
  tracks.push(new T.QuaternionKeyframeTrack(name,times,values));
 }
 return new T.AnimationClip(name,dur,tracks);
}
