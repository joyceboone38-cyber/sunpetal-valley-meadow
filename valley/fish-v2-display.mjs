// One on-demand approved fish and a shared anonymous shadow per encounter.
import {fishSpec,fishURL,shadowURL} from './fish-v2-region.mjs?v=hobbies-1';
export function createFishDisplay(T,loader,root,{clock=()=>performance.now(),onReady=()=>{}}={}){
 let shadow=null,shadowMixer=null,shadowCue=0,shadowAction=null,shadowClips=[],shadowToken=0,fish=null,fishMixer=null,fishGeneration=0,pending=null;
 const dispose=o=>{o?.traverse(n=>{if(!n.isMesh)return;n.geometry?.dispose();for(const m of Array.isArray(n.material)?n.material:[n.material]){if(!m)continue;for(const k of Object.keys(m))if(m[k]?.isTexture)m[k].dispose();m.dispose()}})};
 function clearShadow(){shadowToken++;shadowMixer?.stopAllAction();if(shadow){root.remove(shadow);dispose(shadow)}shadow=null;shadowMixer=null;shadowCue=0;shadowAction=null;shadowClips=[]}
 function clearFish(){fishGeneration++;fishMixer?.stopAllAction();if(fish){root.remove(fish);dispose(fish)}if(pending?.scene)dispose(pending.scene);pending=null;fish=null;fishMixer=null}
 function clear({keepShadow=false}={}){clearFish();if(!keepShadow)clearShadow()}
 function playShadow(name,repeat=false){const c=shadowClips.find(a=>a.name===name);if(!c||!shadowMixer)return;if(shadowAction)shadowAction.stop();shadowAction=shadowMixer.clipAction(c).reset().setLoop(repeat?T.LoopRepeat:T.LoopOnce,repeat?Infinity:1);shadowAction.clampWhenFinished=!repeat;shadowAction.play()}
 async function cast(id,{x,z,y,readyAt}){
  clearShadow();const token=shadowToken,spec=fishSpec(id);if(!spec)return;
  try{const g=await loader.loadAsync(shadowURL);if(token!==shadowToken){dispose(g.scene);return}
   shadow=new T.Group();shadow.add(g.scene);shadow.scale.setScalar(Math.max(.30,Math.min(.95,spec.shadow)));shadow.position.set(x+.75,y-.008,z+.7);shadow.userData={x,z,y,readyAt,started:clock()};shadow.traverse(n=>{if(n.isMesh){n.renderOrder=3;n.material.depthWrite=false}});
   root.add(shadow);shadowMixer=new T.AnimationMixer(g.scene);shadowClips=g.animations;playShadow('Shadow_Glide',true);onReady()
  }catch(e){console.warn('Anonymous catch shadow unavailable',e)}
 }
 async function catchFish(id,{revealAt,onReveal,fallbackURL}={}){
  clearFish();const token=fishGeneration,spec=fishSpec(id);if(!spec)return false;
  try{let g;try{g=await loader.loadAsync(fishURL(id))}catch(e){if(!fallbackURL)throw e;g=await loader.loadAsync(fallbackURL)}
   if(token!==fishGeneration){dispose(g.scene);return false}pending={scene:g.scene,clips:g.animations,revealAt,onReveal,spec};onReady();return true
  }catch(e){if(token===fishGeneration){console.warn('Catch display unavailable',e);clearShadow()}return false}
 }
 function update(dt,now,actor){
  if(shadow){const d=shadow.userData,f=Math.min(1,Math.max(0,(now-d.started)/Math.max(350,d.readyAt-d.started)));shadow.position.set(d.x+.75*(1-f)+.035*Math.sin(now*.006),d.y-.008,d.z+.7*(1-f));if(now>=d.readyAt&&shadowCue<2){shadowCue=2;playShadow('Shadow_Bite')}else if(now>=d.readyAt-650&&shadowCue===0){shadowCue=1;playShadow('Shadow_Nibble')}shadowMixer?.update(dt)}
  if(pending&&now>=pending.revealAt&&actor){const {scene,clips,spec,onReveal}=pending;pending=null;clearShadow();fish=new T.Group();fish.add(scene);const box=new T.Box3().setFromObject(scene),size=box.getSize(new T.Vector3());const fit=Math.max(.37,Math.min(.83,.32+spec.size*.46))/Math.max(size.x,size.y,size.z,.0001);fish.scale.setScalar(fit);fish.rotation.y=actor.rotation.y+Math.PI*.5;
   const mid=box.getCenter(new T.Vector3());const centered=new T.Group();centered.position.copy(mid.multiplyScalar(-1));fish.remove(scene);centered.add(scene);fish.add(centered);
   root.add(fish);fishMixer=new T.AnimationMixer(scene);const wriggle=clips.find(a=>a.name==='Catch_Wriggle'),idle=clips.find(a=>a.name==='Catch_Display_Idle'||a.name==='Display_Idle');
   if(wriggle){const a=fishMixer.clipAction(wriggle).reset().setLoop(T.LoopOnce,1);a.clampWhenFinished=true;if(idle)fishMixer.addEventListener('finished',e=>{if(e.action!==a)return;const b=fishMixer?.clipAction(idle);if(b){b.reset().setLoop(T.LoopRepeat,Infinity).play();a.crossFadeTo(b,.17,false)}});a.play()}else if(idle)fishMixer.clipAction(idle).play();
   onReveal?.();
  }
  if(fish&&actor){fish.position.set(actor.position.x+Math.sin(actor.rotation.y)*.65,actor.position.y+1.05,actor.position.z+Math.cos(actor.rotation.y)*.65);fishMixer?.update(dt)}
 }
 return {cast,catchFish,clear,update};
}
