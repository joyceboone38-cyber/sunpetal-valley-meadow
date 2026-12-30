import {DINING_SOURCE} from './dining-motion-source.mjs?v=dining-1';
const decode=s=>{let b=atob(s),out=new Int16Array(b.length/2);for(let i=0;i<out.length;i++)out[i]=b.charCodeAt(i*2)|(b.charCodeAt(i*2+1)<<8);return out};
export function prepareDiningMotion(T,avatar){
 if(!avatar||avatar.clips.has('Dining_Sip'))return avatar?.clips.has('Dining_Sip');
 const chair=avatar.clips.get(avatar.outfitSit==='dress'?'Sit_Cross_Legged':'Chair_Sit_Idle_F')??avatar.clips.get('Chair_Sit_Idle_F');if(!chair)return false;
 const src=DINING_SOURCE,srcClip=src.clips.Sit_and_Drink,rot=decode(srcClip.rotation),names=src.names,bones=new Map();
 avatar.pivot.traverse(b=>{if(b.isBone&&names.includes(b.name))bones.set(b.name,b)});if(names.some(n=>!bones.has(n)))return false;
 avatar.pivot.updateMatrixWorld(true);const restWorld=new Map([...bones].map(([n,b])=>[n,b.getWorldQuaternion(new T.Quaternion())])),parentWorld=new Map([...bones].map(([n,b])=>[n,b.parent.getWorldQuaternion(new T.Quaternion())]));
 const sample=Math.min(.65,chair.duration*.22),mixer=avatar.mixer,a=mixer.clipAction(chair).reset().play();a.time=sample;a.paused=true;mixer.update(0);avatar.pivot.updateMatrixWorld(true);
 const baseLocal=new Map([...bones].map(([n,b])=>[n,b.quaternion.clone()])),baseWorld=new Map([...bones].map(([n,b])=>[n,b.getWorldQuaternion(new T.Quaternion())]));
 const upper=names.filter(n=>/Spine|Shoulder|Arm|Hand|Neck|Head/.test(n)),upperSet=new Set(upper);
 // Use the authored right-hand drinking passage, while the lower body stays
 // precisely on the calibrated seat. Ease in/out to the regular sitting pose.
 const count=43,duration=3.5,times=Float32Array.from({length:count},(_,i)=>i*duration/(count-1));
 const values=new Map(names.map(n=>[n,[]]));const rootPos=bones.get('Hips').position.clone(),q=new T.Quaternion(),tmp=new T.Quaternion();
 for(let f=0;f<count;f++){
  const p=f/(count-1), donorTime=3.25+p*4.75, frame=Math.min(srcClip.frames,Math.round(donorTime/srcClip.duration*srcClip.frames)),ease=Math.min(1,p/.18,(1-p)/.18),weight=Math.max(0,ease*ease*(3-2*ease));
  const desired=new Map();
  for(const n of names){
   if(!upperSet.has(n)){desired.set(n,baseWorld.get(n));continue;}
   const i=(frame*names.length+names.indexOf(n))*4;q.set(rot[i]/32767,rot[i+1]/32767,rot[i+2]/32767,rot[i+3]/32767).normalize().multiply(restWorld.get(n));
   desired.set(n,baseWorld.get(n).clone().slerp(q,weight));
  }
  for(const n of names){
   const b=bones.get(n);if(!upperSet.has(n))q.copy(baseLocal.get(n));else {
    let ancestor=b.parent;while(ancestor&&!desired.has(ancestor.name))ancestor=ancestor.parent;
    let parent=ancestor?desired.get(ancestor.name).clone().multiply(baseWorld.get(ancestor.name).clone().invert()).multiply(b.parent.getWorldQuaternion(tmp)):b.parent.getWorldQuaternion(tmp);
    q.copy(parent).invert().multiply(desired.get(n)).normalize();
   }
   let v=values.get(n);if(v.length&&q.dot(tmp.fromArray(v,v.length-4))<0)q.set(-q.x,-q.y,-q.z,-q.w);v.push(...q.toArray());
  }
 }
 const tracks=names.map(n=>new T.QuaternionKeyframeTrack(n+'.quaternion',times,values.get(n)));tracks.push(new T.VectorKeyframeTrack('Hips.position',times,Float32Array.from({length:count*3},(_,i)=>rootPos.getComponent(i%3))));
 mixer.stopAllAction();const clip=new T.AnimationClip('Dining_Sip',duration,tracks);avatar.clips.set('Dining_Sip',clip);
 // Bites use the same seated authored hand-to-mouth motion, with food rather than a cup.
 const bite=clip.clone();bite.name='Dining_Bite';avatar.clips.set('Dining_Bite',bite);return true;
}
