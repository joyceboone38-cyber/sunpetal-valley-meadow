import {prepareDiningMotion} from './dining-motion.mjs?v=dining-1';
import {SHARED_LOOKS} from './player-look-data.mjs';
import * as T from './vendor/three.module.min.js';
import {makeCookingClip,makeFishingClips,makeHuntClips} from './character-gait.js';
import {makeRelaxedIdle} from './relaxed-idles.mjs';
export const PLAZA_DEFAULT_LOOK='plaza_joy_hibiscus';
const baseFor={joy:PLAZA_DEFAULT_LOOK,taylor:'plaza_taylor_lilybell'};
export const PLAZA_LOOKS=SHARED_LOOKS;
const key='sunpetal-private-plaza-look-v1';
export function readPlazaLook(storage=globalThis.localStorage){
 try{const id=storage?.getItem(key);return Object.hasOwn(PLAZA_LOOKS,id)?id:null;}catch{return null;}
}
export function savePlazaLook(id,storage=globalThis.localStorage){
 if(!Object.hasOwn(PLAZA_LOOKS,id))return false;
 try{storage?.setItem(key,id);return true;}catch{return false;}
}
export const isPlazaWardrobeTest=()=>typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('area')==='bakery';
const names={
 JumpStart:'Jump_Start',JumpAir:'Jump_Air',JumpLand:'Jump_Land',Dig:'Farm_Dig_Trowel_V2',Plant:'Farm_Plant_Seed_V1',
 Water:'Farm_Water_Can_V1',Harvest:'Farm_Harvest_Pull_V1','Channel Swim':'human_000061','Water Idle':'Swim_Idle',
 Sit_Cross_Legged:'human_000085',Chair_Sit_Idle_F:'Chair_Sit_Idle_F',
 Collect_Object:'Collect_Object',Big_Wave_Hello:'Big_Wave_Hello',Wave_One_Hand:'Wave_One_Hand',Hop:'Hop',Angry_Stomp:'Angry_Stomp',
};
const boundsScale=1.31;
const donorClips=new Map();
let actionLibrary;
const partOf=n=>n.slice(0,n.lastIndexOf('.'));
const pinRoot=(clip,root)=>{
 const t=clip.tracks.find(t=>t.name==='Hips.position');
 if(t)for(let i=0;i<t.values.length;i+=3){t.values[i]=root.position.x;t.values[i+2]=root.position.z;}
 return clip;
};
function restNudge(clip,amount,bones,stand){
 const q=new T.Quaternion(),rest=new T.Quaternion(),out=new T.Quaternion();
 for(const t of clip.tracks){
  const entry=bones.get(partOf(t.name)),pose=stand?.tracks.find(s=>s.name===t.name);
  if(!entry||!pose)continue;
  if(t.name==='Hips.position'){
   for(let i=1;i<t.values.length;i+=3)t.values[i]=pose.values[1]+(t.values[i]-pose.values[1])*amount;
  }
  if(!/^(Left|Right)(UpLeg|Leg|Foot|ToeBase)\.quaternion$/.test(t.name))continue;
  rest.fromArray(pose.values,0).normalize();
  for(let i=0;i<t.values.length;i+=4)out.copy(rest).slerp(q.fromArray(t.values,i),amount).normalize().toArray(t.values,i);
 }
}
function retarget(original,bones,source,n){
 const clip=original.clone();clip.name=n;
 const hip=source.getObjectByName('Hips'),onto=bones.get('Hips');
 const ratio=T.MathUtils.clamp(Math.abs(onto.position.y)/(Math.abs(hip?.position.y)||1),.70,1.35);
 const q=new T.Quaternion(),delta=new T.Quaternion();
 clip.tracks=clip.tracks.filter(t=>{
  const id=partOf(t.name),from=source.getObjectByName(id),dest=bones.get(id);
  if(!from||!dest)return false;
  if(t.name.endsWith('.quaternion')&&t.getValueSize()===4){
   // Convert the authored rest-relative joint rotation into the destination rest frame.
   delta.copy(dest.quaternion).multiply(q.copy(from.quaternion).invert());
   for(let i=0;i<t.values.length;i+=4)q.fromArray(t.values,i).premultiply(delta).normalize().toArray(t.values,i);
   return true;
  }
  if(id==='Hips'&&t.name.endsWith('.position')&&t.getValueSize()===3){
   for(let i=0;i<t.values.length;i+=3){
    t.values[i]=dest.position.x;
    t.values[i+1]=dest.position.y+(t.values[i+1]-from.position.y)*ratio;
    t.values[i+2]=dest.position.z;
   }
   return true;
  }
  return false;
 });
 return clip;
}
function calmPose(walk,bones){
 const times=[0,1,2],a=new T.Quaternion(),b=new T.Quaternion();
 const tracks=walk.tracks.flatMap(t=>{
  const id=partOf(t.name),joint=bones.get(id);if(!joint)return [];
  if(t.name==='Hips.position'){
   const loc=joint.position.toArray();loc[1]=joint.position.y*.991;
   return [new T.VectorKeyframeTrack(t.name,times,[...loc,loc[0],loc[1]+.006,loc[2],...loc])];
  }
  if(!t.name.endsWith('.quaternion'))return [];
  a.copy(joint.quaternion);
  // Native walk midpoints give relaxed arms; lower body stays grounded in its own bind stance.
  if(/(Arm|Hand)/.test(id)){
   const interp=t.createInterpolant();a.fromArray(interp.evaluate(walk.duration*.17)).slerp(b.fromArray(interp.evaluate(walk.duration*.67)),.5);
  }
  const rot=a.normalize().toArray();
  return [new T.QuaternionKeyframeTrack(t.name,times,[...rot,...rot,...rot])];
 });
 return new T.AnimationClip('Idle',2,tracks);
}
function retainSolves(primary,fallback,name){
 if(!primary)return fallback;
 const used=new Set(primary.tracks.map(t=>t.name));
 const extras=fallback.tracks.filter(t=>!used.has(t.name));
 const clip=new T.AnimationClip(name,primary.duration,primary.tracks.concat(extras));
 clip.rodPitch=primary.rodPitch;clip.rodTimes=primary.rodTimes;
 return clip;
}
export async function preparePlazaAvatar(load,id){
 const def=PLAZA_LOOKS[id];
 if(!def)throw Error('Unknown plaza wardrobe look');
 const base=baseFor[def.person],model=await load(def.file);
 if(!def.smart&&model.animations?.length&&!donorClips.has(base))donorClips.set(base,Promise.resolve(model.animations));
 if(!def.smart&&!donorClips.has(base))donorClips.set(base,load(PLAZA_LOOKS[base].file).then(x=>x.animations).catch(err=>{donorClips.delete(base);throw err;}));
 if(!def.smart)actionLibrary??=load('./characters/Sunpetal_Animation_Library.glb').catch(e=>{actionLibrary=null;throw e;});
 const [motion,library]=def.smart?[model.animations,null]:await Promise.all([donorClips.get(base),actionLibrary]);
 const scene=model.scene,bones=new Map();
 scene.traverse(o=>{if(o.isBone)bones.set(o.name,o);});
 const hips=bones.get('Hips'),skin=scene.getObjectByProperty('isSkinnedMesh',true);
 if(!hips||!skin||(!def.smart&&(bones.size!==52||skin.skeleton.bones.length!==52))||(def.smart&&['LeftHand','RightHand','LeftFoot','RightFoot','LeftHandIndex1','RightHandIndex1'].some(k=>!bones.has(k))))throw Error('Invalid plaza wardrobe skeleton');
 scene.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(scene,true),mid=bounds.getCenter(new T.Vector3());
 const height=bounds.max.y-bounds.min.y;
 if(!Number.isFinite(height)||height<(def.smart?1.38:1.5)||height>2.25)throw Error('Invalid plaza wardrobe bounds');
 const walk=motion.find(c=>c.name===(def.smart?'Walk':'Walking'))?.clone(),run=motion.find(c=>c.name===(def.smart?'Run':'Running'))?.clone();
 if(!walk||!run)throw Error('Missing authored walk or run');
 walk.name='Walk';run.name='Run';
 const idle=def.smart?(motion.find(c=>c.name==='Idle')?.clone()||calmPose(walk,bones)):calmPose(walk,bones);
 const standingIdle=makeRelaxedIdle(scene,idle,walk,{name:'Idle',player:true,seed:def.person});
 const clips=new Map([['Idle',standingIdle],['Walk',pinRoot(walk,hips)],['Run',pinRoot(run,hips)]]);
 if(def.sit==='dress'&&!def.smart){
  // Less stride lets skirts and coat hems clear the knees while they are reviewed.
  restNudge(walk,.80,bones,idle);restNudge(run,.69,bones,idle);
 }
 if(def.smart){for(const c of motion)if(!clips.has(c.name))clips.set(c.name,c.clone());}
 else for(const [name,sourceName] of Object.entries(names)){
  const source=library.animations.find(c=>c.name===sourceName);
  if(!source)continue;
  const fitted=retarget(source,bones,library.scene,name);
  if(fitted.tracks.length<10)continue;
  if(['Dig','Plant','Water','Harvest'].includes(name))restNudge(fitted,name==='Plant'?.32:.57,bones,idle);
  clips.set(name,fitted);
 }
 // Always provide a water fallback; the wearer must not be stranded when a library clip was omitted.
 if(!clips.has('Channel Swim'))clips.set('Channel Swim',idle);
 if(!clips.has('Water Idle'))clips.set('Water Idle',idle);
 const stir=makeCookingClip(scene,{name:'Cooking',aliases:true});
 if(stir){
  clips.set('Cooking',retainSolves(stir,idle,'Cooking'));
  const outdoor=stir.clone();outdoor.name='Outdoor Cooking';clips.set(outdoor.name,retainSolves(outdoor,idle,outdoor.name));
 }
 for(const c of [...makeFishingClips(scene),...makeHuntClips(scene)])clips.set(c.name,retainSolves(c,idle,c.name));
 scene.position.set(-mid.x,-bounds.min.y,-mid.z);
 const pivot=new T.Group();pivot.name='Plaza wardrobe '+def.name+' '+def.title;pivot.add(scene);pivot.scale.setScalar(boundsScale/height);
 scene.traverse(o=>{if(o.isSkinnedMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
 // Sample actual sole vertices in the final local coordinates. Foot planting
 // already runs in the game; only the selected model's small sample is updated.
 pivot.updateMatrixWorld(true);
 const soleSamples=[],groundIds=[],v=new T.Vector3();
 scene.traverse(o=>{
  if(!o.isSkinnedMesh)return;
  const ids=[],positions=o.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
   o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);if(v.y<.058)ids.push(i);
  }
  const step=Math.max(1,Math.ceil(ids.length/54));if(ids.length){soleSamples.push({mesh:o,indices:ids.filter((_,i)=>i%step===0)});groundIds.push({mesh:o,indices:ids});}
 });
 // Idle has static lower-body joints. Align its exact sole vertices once, without shifting future walking, running or tool poses.
 const mixer=new T.AnimationMixer(pivot),groundAction=mixer.clipAction(standingIdle);groundAction.play();mixer.setTime(0);pivot.updateMatrixWorld(true);let idleFloor=Infinity;
 for(const {mesh,indices} of groundIds)for(const i of indices){mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);idleFloor=Math.min(idleFloor,v.y)}
 const hipTrack=standingIdle.tracks.find(t=>t.name==='Hips.position');mixer.stopAllAction();mixer.uncacheAction(standingIdle);
 if(hipTrack&&Number.isFinite(idleFloor)&&Math.abs(idleFloor)<.08)for(let i=1;i<hipTrack.values.length;i+=3)hipTrack.values[i]-=idleFloor/pivot.scale.y;
 pivot.updateMatrixWorld(true);
 const result={fabric:null,soleSamples,pivot,clips,height:boundsScale,mixer,expression:{update(){}},
  authoredRig:true,hasOwnRun:true,grounded:false,review:['JumpStart','JumpAir','JumpLand','Dig','Plant','Water','Harvest'].every(n=>clips.has(n)),
  clipCount:clips.size,wrist:bones.get('LeftHand'),rodHand:bones.get('RightHand'),forward:'+Z',outfitSit:def.sit};
 try{prepareDiningMotion(T,result)}catch(e){console.warn('Optional dining animation unavailable',e)}return result;
}
