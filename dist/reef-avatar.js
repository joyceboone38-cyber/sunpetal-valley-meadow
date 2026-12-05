import * as T from './vendor/three.module.min.js';
import { loadReefModel } from './reef-model-loader.js';
import { makeCookingClip, makeReefGaits } from './character-gait.js';
import { prepareCharacterExpression } from './character-expression.js';
import { prepareCharacterFinish } from './character-finish.js';
import { buildMoonlaceCharm } from './reef-keepsake.js';
import { createSwimMotion } from './reef-motion.js';

const actions={
  JumpStart:'Jump_Start',JumpAir:'Jump_Air',JumpLand:'Jump_Land',
  Dig:'Farm_Dig_Trowel_V2',Plant:'Farm_Plant_Seed_V1',
  Water:'Farm_Water_Can_V1',Harvest:'Farm_Harvest_Pull_V1'
};
export const outfits=[{id:'Elf_Girl',name:'Elf Girl'},{id:'Elf_V6',name:'Elf V6 (test)'}];

function swimClip(model){
  const times=[0,.275,.55,.825,1.1],tracks=[];
  const axis=new T.Vector3(1,0,0);
  for(const [pattern,amplitude,offset] of [
    [/^Thigh/,.16,.12],[/^Shin/,.22,-.14],[/^Foot/,.11,.07],
    [/^UpperArm/,.25,-.38],[/^Forearm/,.14,-.18],[/^Chest$/,.08,0]
  ]){
    model.traverse(bone=>{
      if(!bone.isBone||!pattern.test(bone.name))return;
      const sign=bone.name.endsWith('R')?-1:1;
      const local=axis.clone().applyQuaternion(bone.getWorldQuaternion(new T.Quaternion()).invert());
      const values=times.flatMap(t=>bone.quaternion.clone().multiply(new T.Quaternion().setFromAxisAngle(
        local,offset+amplitude*Math.sin(t/1.1*Math.PI*2)*sign
      )).toArray());
      tracks.push(new T.QuaternionKeyframeTrack(bone.name+'.quaternion',times,values));
    });
  }
  return new T.AnimationClip('Channel Swim',1.1,tracks);
}

async function prepareOutfit(id) {
  const {scene:model,animations}=await loadReefModel('./characters/'+id+'.glb');
  const v6=id==='Elf_V6';
  if(v6){const drop=[];model.traverse(o=>{if(o.name==='Elf_Male_Horns')drop.push(o);});drop.forEach(o=>o.removeFromParent());}
  model.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(model,true);
  const center=bounds.getCenter(new T.Vector3());
  const height=bounds.max.y-bounds.min.y;
  let gaits=[],expression={update(){},eyeHeight:undefined},swim,cooking;
  try{gaits=v6?[]:makeReefGaits(model,height,id==='Tideglass-Witch'||id==='Starwing-Fairy');}catch(error){console.warn('gaits',error);}
  try{expression=prepareCharacterExpression(model,id);}catch(error){console.warn('expression',error);}
  swim=v6?undefined:swimClip(model);
  cooking=v6?undefined:makeCookingClip(model);
  model.position.set(-center.x,-bounds.min.y,-center.z);
  const pivot=new T.Group();
  pivot.add(model);
  const head=model.getObjectByName('Head')??model.getObjectByName('head');
  const headY=head?head.getWorldPosition(new T.Vector3()).y+height*.035:undefined;
  const eyeLine=(expression.eyeHeight??headY??bounds.min.y+height*.86)-bounds.min.y;
  // Scale by the wearer's eye line, so hats and wings do not resize their body.
  const factor=1.12/eyeLine;
  pivot.scale.setScalar(factor);
  prepareCharacterFinish(pivot)(true);
  // The model's own Idle, Walk and Run win over the generated gaits.
  // Rigs with their own Swim and no leg bones for the generated swim: use the model's Swim as the channel swim.
  const own=animations.find(clip=>clip.name==='Swim');
  const clips=new Map(gaits.concat(animations,swim?[swim]:[]).map(clip=>[clip.name,clip]));
  if(v6){
    // Unreal-style rig with its own clips: map them onto the game's states and keep the body from sliding.
    const lock=clip=>{for(const track of clip.tracks){if(!/^(root|pelvis)\.position$/.test(track.name))continue;for(let i=0;i<track.values.length;i+=3){track.values[i]=track.values[0];track.values[i+2]=track.values[2];}}return clip;};
    const alias=(name,from)=>{const source=clips.get(from);if(!source)return;const clip=source.clone();clip.name=name;clips.set(name,lock(clip));};
    alias('Idle','Idle_Loop');alias('Walk','Walk_Loop');alias('Run','Jog_Fwd_Loop');
    alias('Jump_Air','Jump_Loop');
    alias('Dig','Interact');alias('Plant','PickUp_Table');alias('Water','Interact');alias('Harvest','PickUp_Table');
    alias('Cooking','Interact');alias('Channel Swim','Walk_Loop');alias('Water Idle','Idle_Loop');
    for(const name of ['Jump_Start','Jump_Land'])if(clips.has(name))lock(clips.get(name));
  }
  if(own){const channel=own.clone();channel.name='Channel Swim';clips.set('Channel Swim',channel);}
  if(id==='Elf_Girl'){
    // Her authored Walk and Run carry the body forward, so she slid and snapped back each step; keep the steps, drop the travel.
    // Her authored Idle is a throwing pose: the calm look-around replaces it.
    const hipsName=model.getObjectByName('Hips')?.name;
    const lock=clip=>{
      const travel=clip.tracks.find(track=>track.name===hipsName+'.position');
      if(travel)for(let i=0;i<travel.values.length;i+=3){travel.values[i]=travel.values[0];travel.values[i+2]=travel.values[2];}
      return clip;
    };
    const own=(name,from=name)=>{
      const source=clips.get(from);
      if(!source)return;
      const clip=source.clone();
      clip.name=name;
      clips.set(name,lock(clip));
    };
    own('Idle','Idle_Look_Around');own('Walk');own('Run');
    // The Sea Fairy animation library (swim, cooking, farming, jumps, dances) retargeted onto her skeleton, for every clip she lacks.
    try{
      const library=(await loadReefModel('./animations/Sea_Fairy_Animations.glb')).animations;
      const bones=new Set();
      model.traverse(object=>{if(object.isBone)bones.add(object.name);});
      const libIdle=library.find(clip=>clip.name==='Idle_15');
      const libHips=libIdle?.tracks.find(track=>track.name.endsWith('Hips.position'));
      const elfHips=clips.get('Idle').tracks.find(track=>track.name===hipsName+'.position');
      const ratio=libHips&&elfHips?elfHips.values[1]/libHips.values[1]:1;
      const retarget=(clip,name)=>{
        const tracks=[];
        for(const track of clip.tracks){
          const cut=track.name.lastIndexOf('.');
          const node=track.name.slice(0,cut).replace(/^mixamorig:?/,'');
          if(!bones.has(node))continue;
          if(track.name.endsWith('.position')&&node!=='Hips')continue;
          const copy=track.clone();
          copy.name=node+track.name.slice(cut);
          if(copy.name.endsWith('.position'))for(let i=0;i<copy.values.length;i++)copy.values[i]*=ratio;
          tracks.push(copy);
        }
        return lock(new T.AnimationClip(name,clip.duration,tracks));
      };
      const shared=new Map(library.map(clip=>[clip.name,clip]));
      for(const [state,name] of Object.entries({'Channel Swim':'Swim_Forward','Water Idle':'Swim_Idle',Cooking:'mage_soell_cast_3',...actions})){
        if(shared.has(name))clips.set(state,retarget(shared.get(name),state));
      }
      for(const [name,clip] of shared)if(!clips.has(name))clips.set(name,retarget(clip,name));
    }catch(error){console.warn('Sea Fairy animation library unavailable',error);}
  }
  if(!clips.has('Run')&&clips.has('Walk')){const run=clips.get('Walk').clone();run.name='Run';clips.set('Run',run);}
  if(cooking)clips.set(cooking.name,cooking);
  else if(clips.has('Spell Cast')){
    // No generated cooking clip for this rig: stir with the model's own casting motion.
    const stir=clips.get('Spell Cast').clone();
    stir.name='Cooking';
    clips.set('Cooking',stir);
  }
  return {
    pivot,clips,expression,height:height*factor,mixer:new T.AnimationMixer(pivot),
    wrist:model.getObjectByName('HandL')??model.getObjectByName('Hand.L')??model.getObjectByName('hand.L')??model.getObjectByName('LeftHand'),
    review:id==='Elf_Girl'||v6,hasOwnRun:id==='Elf_Girl'||v6
  };
}

export function createAvatar(scene) {
  const actor=new T.Group();
  const body=new T.Group();
  actor.add(body);
  scene.add(actor);
  const cached=new Map();
  const wristPoint=new T.Vector3();
  const motion=createSwimMotion();
  let charm,gesture,tool,emote;
  const toolGeometry=new T.BoxGeometry(1,1,1);
  const toolMaterial=new T.MeshStandardMaterial({color:'#8d996f',roughness:.9});
  const handScale=new T.Vector3();

  function cancelFarm(){
    gesture=undefined;
    tool?.removeFromParent();
    tool=undefined;
  }

  const onceEmotes=new Set(['Big_Wave_Hello','Wave_One_Hand','Hop','Angry_Stomp']);
  function playEmote(name){
    if(!current?.clips.has(name)||gesture)return false;
    emote={name,once:onceEmotes.has(name)};
    return true;
  }
  function stopEmote(){emote=undefined;}

  function playFarm(name,at,commit){
    if(!current?.review||gesture)return false;
    gesture={name,at,commit,committed:false};
    if(activeName===name){active?.stop();active=activeName=undefined;}
    if(current.wrist&&(name==='Dig'||name==='Water')){
      tool=new T.Group();
      const piece=(x,y,z,w,h,d)=>{
        const mesh=new T.Mesh(toolGeometry,toolMaterial);
        mesh.position.set(x,y,z);
        mesh.scale.set(w,h,d);
        tool.add(mesh);
      };
      if(name==='Dig'){
        piece(0,.045,0,.025,.13,.025);
        piece(0,.13,0,.065,.075,.023);
      }else{
        piece(0,.09,.065,.13,.14,.14);
        piece(.097,.11,.065,.10,.025,.03);
        tool.quaternion.set(-.0561224,-.5912037,-.804504,.0100894);
      }
      current.wrist.add(tool);
    }
    return true;
  }
  let request=0,current,active,activeName,clock=0,lastTime=0,tilt=0,effort=0,loading=true,sway=0,swayPhase=0;

  async function equip(id) {
    if(!outfits.some(outfit=>outfit.id===id)) return false;
    const ticket=++request;
    loading=true;
    if(!cached.has(id)){
      cached.set(id,prepareOutfit(id).catch(error=>{
        cached.delete(id);
        throw error;
      }));
    }
    try{
      const outfit=await cached.get(id);
      if(ticket!==request)return false;
      cancelFarm();
      current?.mixer.stopAllAction();
      current?.pivot.removeFromParent();
      current=outfit;
      active=undefined;
      activeName=undefined;
      clock=0;
      body.add(outfit.pivot);
      actor.userData.outfit=id;
      return true;
    }catch(error){
      console.warn('Could not load avatar outfit',id,error);
      return false;
    }finally{
      if(ticket===request) loading=false;
    }
  }

  function update(player,time,dt,inWater,traveling,reducedMotion,charmEquipped,cooking,ground=0) {
    if(!current) return false;
    const speed=Math.hypot(player.vx,player.vz);
    const moving=speed>.25||traveling;
    if(emote&&(moving||inWater||cooking||player.jump?.phase))emote=undefined;
    const clip=gesture?.name||(current.review&&player.jump?.phase)||emote?.name||(cooking&&current.clips.has('Cooking')?'Cooking'
      :inWater&&moving?'Channel Swim':inWater&&current.clips.has('Water Idle')?'Water Idle':speed>7.9?'Run':moving?'Walk':'Idle');
    if(clip!==activeName){
      const next=current.mixer.clipAction(current.clips.get(clip));
      if(active) active.fadeOut(.24);
      const rate=clip==='Walk'&&!current.authoredRig?1.28:clip==='Run'&&!current.hasOwnRun?1.7:clip==='Cooking'&&reducedMotion?0:1;
      next.reset().setEffectiveWeight(1).setEffectiveTimeScale(rate);
      if(gesture||clip.startsWith('Jump')||(emote&&emote.once&&clip===emote.name)){
        next.setLoop(T.LoopOnce,1);
        next.clampWhenFinished=true;
      }
      next.play();
      if(active) next.fadeIn(.24);
      active=next;
      activeName=clip;
      actor.userData.animation=clip;
    }
    const rate=Math.max(dt,Math.min(.085,time-lastTime));
    lastTime=time;
    const previous=active.time;
    current.mixer.update(rate);
    if(emote?.once&&active.time>=active.getClip().duration-.03)emote=undefined;
    // The authored sits are chair sits; on open ground she drops to the floor.
    {
      const drop=emote?.name==='Sit_Cross_Legged'?-.52*current.pivot.scale.y:0;
      current.pivot.position.y+=(drop-current.pivot.position.y)*Math.min(1,dt*9);
    }
    if(gesture){
      if(!gesture.committed&&previous<gesture.at&&active.time>=gesture.at){
        gesture.committed=true;
        gesture.commit();
      }
      if(active.time>=active.getClip().duration)cancelFarm();
    }
    if(tool&&current.wrist){
      current.wrist.getWorldScale(handScale);
      tool.scale.set(1/handScale.x,1/handScale.y,1/handScale.z);
      if(gesture?.name==='Water')tool.position.y=.06*current.pivot.scale.y/handScale.y;
    }
    // Hair and skirt motion: the hair and skirt bones trail behind her as she moves, spring back when she stops, and drift in a light breeze.
    {
      const pv=current.pivot;
      if(!pv.userData.flow){
        const list=[];
        pv.traverse(o=>{
          if(!o.isBone)return;
          let m=/^hair(\d)$/.exec(o.name);
          if(m)list.push({bone:o,w:[0,.55,.95,1.35][+m[1]]||1,hair:true});
          m=/^skirt(\d+)_(\d)$/.exec(o.name);
          if(m)list.push({bone:o,w:[.5,.85,1.15][+m[2]]||1,hair:false,ph:+m[1]*.8});
        });
        pv.userData.flow={list,x:0,z:0,vx:0,vz:0};
      }
      const fl=pv.userData.flow;
      if(fl.list.length&&!reducedMotion&&!current.review){
        const step=Math.min(dt,.05);
        const gain=inWater?.085:.07,cap=inWater?.5:.38;
        let tx=-player.vx*gain,tz=-player.vz*gain;
        const mag=Math.hypot(tx,tz);if(mag>cap){tx*=cap/mag;tz*=cap/mag;}
        tx+=Math.sin(time*1.5)*.05+Math.sin(time*2.7+1)*.025;tz+=Math.cos(time*1.2+2)*.05+Math.cos(time*2.3)*.025;
        // Damped spring toward the target, slightly under-damped so it swings and settles.
        fl.vx+=((tx-fl.x)*46-fl.vx*6.2)*step;fl.vz+=((tz-fl.z)*46-fl.vz*6.2)*step;
        fl.x+=fl.vx*step;fl.z+=fl.vz*step;
        const down=new T.Vector3(0,-1,0),dir=new T.Vector3(fl.x,0,fl.z),ang=dir.length();
        if(ang>1e-4){
          dir.normalize();
          const axis=new T.Vector3().crossVectors(down,dir).normalize();
          const qw=new T.Quaternion(),qp=new T.Quaternion(),tmp=new T.Quaternion();
          for(const item of fl.list){
            const bone=item.bone,lag=item.hair?1:.8;
            const wobble=item.ph===undefined?0:Math.sin(time*2+item.ph)*.04;
            qw.setFromAxisAngle(axis,Math.min(.6,(ang*item.w*lag)+wobble));
            bone.parent.updateWorldMatrix(true,false);
            bone.parent.getWorldQuaternion(qp);
            // local = parentWorld^-1 * qw * parentWorld * local
            tmp.copy(qp).invert().multiply(qw).multiply(qp);
            bone.quaternion.premultiply(tmp);
          }
        }
      }
    }
    // Skirts without their own bones (the Siren's gown): the lower half of the mesh swings with the same spring, bending more toward the hem.
    {
      const pv=current.pivot;
      if(pv.userData.skirtShader===undefined){
        pv.userData.skirtShader=null;
        if(!current.authoredRig&&!(pv.userData.flow?.list||[]).some(i=>!i.hair)){
          const uni={uSway:{value:new T.Vector3()},uHip:{value:0},uRange:{value:1},uTime:{value:0}};
          let any=false;
          pv.traverse(o=>{
            if(!o.isSkinnedMesh||!o.material)return;
            o.geometry.computeBoundingBox();
            const bb=o.geometry.boundingBox,h=bb.max.y-bb.min.y;
            uni.uHip.value=bb.min.y+h*.52;uni.uRange.value=h*.52;
            const mats=Array.isArray(o.material)?o.material:[o.material];
            mats.forEach(m=>{
              m.onBeforeCompile=sh=>{
                Object.assign(sh.uniforms,uni);
                sh.vertexShader=sh.vertexShader
                  .replace('#include <common>','#include <common>\nuniform vec3 uSway;uniform float uHip;uniform float uRange;uniform float uTime;')
                  .replace('#include <skinning_vertex>','#include <skinning_vertex>\n{float k=clamp((uHip-position.y)/uRange,0.,1.);k=k*k*(.4+.6*k);transformed+=uSway*k*(1.+.12*sin(uTime*2.4+position.y*9.+position.x*6.));}');
              };
              m.customProgramCacheKey=()=>'skirtsway';
              m.needsUpdate=true;any=true;
            });
          });
          if(any)pv.userData.skirtShader=uni;
        }
      }
      const uni=pv.userData.skirtShader,fl=pv.userData.flow;
      if(uni&&fl){
        const q=new T.Quaternion();pv.getWorldQuaternion(q).invert();
        const sc=new T.Vector3();pv.getWorldScale(sc);
        const local=new T.Vector3(fl.x,0,fl.z).applyQuaternion(q);
        // world units -> mesh units, then a fraction of the skirt length.
        uni.uSway.value.copy(local).multiplyScalar(uni.uRange.value*.55*(reducedMotion?0:1));
        uni.uTime.value=time;
      }
    }
    // Hip sway: on land the whole figure rolls and twists a little with each step, so the walk is less stiff.
    {
      const pv=current.pivot,walking=!current.authoredRig&&!inWater&&!reducedMotion&&moving&&(activeName==='Walk'||activeName==='Run')&&active;
      if(!pv.userData.swayBase)pv.userData.swayBase={x:pv.position.x,ry:pv.rotation.y,rz:pv.rotation.z};
      const base=pv.userData.swayBase;
      sway=T.MathUtils.lerp(sway,walking?1:0,1-Math.exp(-dt*7));
      if(walking){const dur=active.getClip().duration||1;swayPhase=active.time/dur*Math.PI*2;}
      const run=activeName==='Run'?1.35:1;
      const s1=Math.sin(swayPhase+.4),amp=sway*run;
      pv.rotation.y=base.ry+s1*.11*amp;
      pv.rotation.z=base.rz+s1*.05*amp;
      pv.position.x=base.x+s1*.035*amp;
    }
    // Slower return when she stops, so she glides out of the swim instead of snapping upright.
    tilt=T.MathUtils.lerp(tilt,!current.authoredRig&&inWater&&moving?.92:0,1-Math.exp(-dt*(moving?5.4:2.7)));
    effort=T.MathUtils.lerp(effort,Math.min(1,speed/7),1-Math.exp(-dt*4));
    if(!reducedMotion) clock+=rate;
    current.expression.update(clock,effort);
    const hover=reducedMotion?0:Math.sin(time*2.1)*.038;
    const extra=motion.step(dt,{speed,heading:player.heading,moving,inWater,reduced:reducedMotion});
    const grounded=current.review&&!inWater;
    actor.position.set(player.x,grounded?ground+(player.jump?.height??0):(inWater?(player.swimY??.35):.14)+tilt*.30+hover+extra.lift,player.z);
    actor.rotation.y=player.heading;
    body.rotation.x=grounded?0:tilt+extra.pitch;
    body.rotation.z=grounded?0:extra.roll;
    body.scale.set(grounded?1:extra.sx,grounded?1:extra.sy,grounded?1:extra.sz);
    if(charmEquipped&&current.wrist){
      if(!charm){
        charm=buildMoonlaceCharm();
        body.add(charm);
      }
      current.wrist.getWorldPosition(wristPoint);
      body.worldToLocal(wristPoint);
      charm.position.copy(wristPoint);
      charm.position.x+=Math.sign(wristPoint.x)*.055;
      charm.position.z+=.085;
      charm.rotation.z=.16*Math.sin(clock*2.2);
      charm.visible=true;
    } else if(charm) charm.visible=false;
    return true;
  }
  return {equip,update,playFarm,cancelFarm,playEmote,stopEmote,isEmoting:()=>!!emote,isFarming:()=>!!gesture,canJump:()=>!!current?.review,react:kind=>motion.react(kind),usePlaceholder:()=>!current&&!loading,appearance:()=>({
    outfit:actor.userData.outfit,animation:actor.userData.animation,height:current?.height,clipCount:current?.clipCount,forward:current?.forward,farmTime:gesture?active?.time:null,
    eyeLine:current?1.12:undefined,hover:actor.position.y,charm:charm?.visible??false
  })};
}
