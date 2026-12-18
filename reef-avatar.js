import * as T from './vendor/three.module.min.js';
import { loadReefModel } from './reef-model-loader.js';
import { makeCookingClip, makeReefGaits, makeFishingClips, makeHuntClips } from './character-gait.js?v=sunflower-cooking-1';
import { prepareCharacterExpression } from './character-expression.js';
import { prepareCharacterFinish } from './character-finish.js';
import { buildMoonlaceCharm } from './reef-keepsake.js';
import { createWateringEffect } from './watering-effect.js';
import { createSwimMotion } from './reef-motion.js';
import { TEST_OUTFIT, prepareRiggedAvatar, CHARACTERS, prepareRiggedCharacter } from './sunpetal-rigged-avatar.js';

const UPV=new T.Vector3(0,1,0);
const actions={
  JumpStart:'Jump_Start',JumpAir:'Jump_Air',JumpLand:'Jump_Land',
  Dig:'Farm_Dig_Trowel_V2',Plant:'Farm_Plant_Seed_V1',
  Water:'Farm_Water_Can_V1',Harvest:'Farm_Harvest_Pull_V1'
};
export const outfits=[...Object.entries(CHARACTERS).map(([id,c])=>({id,name:c.name})),{id:TEST_OUTFIT,name:'Sunpetal Prototype'}];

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
  if(id===TEST_OUTFIT||CHARACTERS[id]){
    const avatar=id===TEST_OUTFIT?await prepareRiggedAvatar(T,loadReefModel):await prepareRiggedCharacter(T,loadReefModel,id);
    const stir=makeCookingClip(avatar.pivot,{name:'Outdoor Cooking',aliases:true});
    if(stir)avatar.clips.set(stir.name,stir);
    return avatar;
  }
  const {scene:model,animations}=await loadReefModel('./characters/'+id+'.glb');
  model.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(model,true);
  const center=bounds.getCenter(new T.Vector3());
  const height=bounds.max.y-bounds.min.y;
  const gaits=makeReefGaits(model,height,id==='Tideglass-Witch'||id==='Starwing-Fairy');
  const expression=prepareCharacterExpression(model,id);
  const swim=swimClip(model);
  const cooking=makeCookingClip(model);
  const fishing=makeFishingClips(model);
  const hunting=makeHuntClips(model);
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
  const clips=new Map(gaits.concat(animations,swim).map(clip=>[clip.name,clip]));
  if(own){const channel=own.clone();channel.name='Channel Swim';clips.set('Channel Swim',channel);}
  if(id==='Elf_Girl'){
    // Her authored Walk and Run carry the body forward, so she slid and snapped back each step; keep the steps, drop the travel.
    // Her authored Idle is a throwing pose: the calm Idle_15 replaces it.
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
    own('Idle','Idle_15');own('Walk');own('Run');
    // Her file carries the whole animation library (swim, cooking, farming, jumps, emotes), so she uses her own clips.
    for(const [state,name] of Object.entries({'Channel Swim':'Swim_Forward','Water Idle':'Swim_Idle',Cooking:'mage_soell_cast_3',...actions})){
      const source=clips.get(name);
      if(!source)continue;
      const clip=source.clone();clip.name=state;clips.set(state,lock(clip));
    }
    for(const [name,clip] of [...clips])if(/^(Jump_|Farm_|Swim_|Fairy_)/.test(name))lock(clip);
    // The farm clips fold her hips: the thighs flex hard and the knees bend the other way, so the shorts bunch into a spike at the hip.
    // Keep only part of that leg motion (blend toward her standing pose) and lower the hips by the same share, so the work is done by the back and arms.
    {
      const ref=clips.get('Idle');
      const legTrack=/^(Left|Right)(UpLeg|Leg)\.quaternion$/;
      const base=new Map();
      ref?.tracks.forEach(t=>{if(legTrack.test(t.name))base.set(t.name,new T.Quaternion().fromArray(t.values,0));});
      const hipRef=ref?.tracks.find(t=>t.name===hipsName+'.position');
      const q=new T.Quaternion(),o=new T.Quaternion();
      const soften=(clip,k)=>{
        for(const t of clip.tracks){
          const b=base.get(t.name);
          if(b){
            for(let i=0;i<t.values.length;i+=4){
              q.fromArray(t.values,i);
              if(b.dot(q)<0){q.set(-q.x,-q.y,-q.z,-q.w);}
              o.copy(b).slerp(q,k).toArray(t.values,i);
            }
          }else if(hipRef&&t.name===hipsName+'.position'){
            for(let i=0;i<t.values.length;i+=3)t.values[i+1]=hipRef.values[1]+(t.values[i+1]-hipRef.values[1])*k;
          }
        }
      };
      // Planting is the deepest crouch (the thighs fold almost flat), so it keeps the least of it.
      for(const [name,k] of [['Dig',.35],['Plant',.12],['Water',.35],['Harvest',.35]]){const c=clips.get(name);if(c)soften(c,k);}
    }
  }
  if(!clips.has('Run')&&clips.has('Walk')){const run=clips.get('Walk').clone();run.name='Run';clips.set('Run',run);}
  for(const clip of fishing.concat(hunting))clips.set(clip.name,clip);
  if(cooking)clips.set(cooking.name,cooking);
  else if(clips.has('Spell Cast')){
    // No generated cooking clip for this rig: stir with the model's own casting motion.
    const stir=clips.get('Spell Cast').clone();
    stir.name='Cooking';
    clips.set('Cooking',stir);
  }
  // Cache a small set of sole vertices from the unanimated model. Evaluate only
  // these vertices during locomotion, rather than scanning the entire avatar.
  pivot.updateMatrixWorld(true);
  const soleSamples=[];
  if(true){
    const restBox=new T.Box3().setFromObject(pivot,true);
    const v=new T.Vector3();
    pivot.traverse(mesh=>{
      if(!mesh.isMesh||!mesh.geometry?.attributes?.position||!mesh.getVertexPosition)return;
      const candidates=[];
      const count=mesh.geometry.attributes.position.count;
      for(let i=0;i<count;i++){
        mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);
        if(v.y<=restBox.min.y+.09)candidates.push(i);
      }
      if(candidates.length){
        const stride=Math.max(1,Math.floor(candidates.length/64));
        soleSamples.push({mesh,indices:candidates.filter((_,i)=>i%stride===0)});
      }
    });
  }
  return {
    soleSamples,pivot,clips,expression,height:height*factor,mixer:new T.AnimationMixer(pivot),
    rodHand:model.getObjectByName('HandR')??model.getObjectByName('RightHand'),
    wrist:model.getObjectByName('HandL')??model.getObjectByName('Hand.L')??model.getObjectByName('hand.L')??model.getObjectByName('LeftHand'),
    review:id==='Elf_Girl',hasOwnRun:id==='Elf_Girl'
  };
}


// Original in-place alternating skating push; keep the calm idle pose for the unmodified bones.
function skatingClip(T,avatar,bones){
  const idle=avatar.clips.get('Idle');
  if(!idle||!bones.legs.every(l=>l[0]&&l[1]&&l[2]))return null;
  const dur=1.5,times=[0,.1875,.375,.5625,.75,.9375,1.125,1.3125,1.5],tracks=new Map();
  for(const t of idle.tracks){
    const size=t.getValueSize(),v=Array.from(t.values.slice(0,size)),base=t.clone();
    base.times=new Float32Array([0,dur]);base.values=new Float32Array([...v,...v]);tracks.set(t.name,base);
  }
  avatar.pivot.updateMatrixWorld(true);
  const q=new T.Quaternion(),axisX=new T.Vector3(1,0,0),axisZ=new T.Vector3(0,0,1);
  const add=(bone,fn)=>{
    if(!bone)return;
    const name=bone.name+'.quaternion',old=tracks.get(name);
    const root=old?new T.Quaternion().fromArray(old.values,0):bone.quaternion.clone();
    const inv=bone.getWorldQuaternion(new T.Quaternion()).invert();
    const x=axisX.clone().applyQuaternion(inv),z=axisZ.clone().applyQuaternion(inv);
    const values=times.flatMap(t=>{const [pitch,roll]=fn(t/dur*2*Math.PI);return root.clone().multiply(q.setFromAxisAngle(x,pitch)).multiply(new T.Quaternion().setFromAxisAngle(z,roll)).normalize().toArray();});
    tracks.set(name,new T.QuaternionKeyframeTrack(name,times,values));
  };
  bones.legs.forEach(([thigh,knee,foot],i)=>{
    const side=i===0?1:-1,push=p=>Math.max(0,Math.sin(p+i*Math.PI));
    add(thigh,p=>[-.14+.30*push(p),side*(.10+.15*push(p))]);
    add(knee,p=>[.22+.21*push(p),0]);add(foot,p=>[-.10-.08*push(p),0]);
  });
  bones.arms.forEach(([upper,elbow],i)=>{
    const side=i===0?1:-1;
    add(upper,p=>[-.04+.13*Math.sin(p+i*Math.PI),side*(.24+.07*Math.sin(p+i*Math.PI))]);add(elbow,p=>[-.13,0]);
  });
  return new T.AnimationClip('Skate Glide',dur,[...tracks.values()]);
}

export function createAvatar(scene) {
  const actor=new T.Group();
  const body=new T.Group();
  actor.add(body);
  scene.add(actor);
  const cached=new Map();
  const wristPoint=new T.Vector3();
  const solePoint=new T.Vector3();
  const motion=createSwimMotion();
  const toolModels=new Map();
  const handTool=file=>{if(!toolModels.has(file))toolModels.set(file,loadReefModel(file).then(g=>g.scene).catch(()=>null));return toolModels.get(file);};
  let charm,gesture,tool,emote,fish=null,rodPitch=.8;
  const ONCE_FISH=new Set(['Fish_Cast','Fish_Bite','Fish_Catch','Fish_Miss','Hunt_Draw','Hunt_Shoot','Hunt_Cheer','Hunt_Miss']);
  let prop=null;
  const rod=new T.Group();rod.visible=false;actor.add(rod);
  {
    const mat=(color,rough=.7)=>new T.MeshStandardMaterial({color,roughness:rough});
    const part=(geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=false;rod.add(o);return o;};
    part(new T.CylinderGeometry(.019,.019,.27,10),mat('#8a5a3a'),0,-.085,0);          // cork-wood handle
    part(new T.CylinderGeometry(.022,.022,.05,10),mat('#e8b36a'),0,.065,0);           // gold ferrule
    part(new T.CylinderGeometry(.0045,.013,.98,8),mat('#e2ad6c',.55),0,.55,0);        // bamboo shaft
    part(new T.SphereGeometry(.009,8,6),mat('#fff4e0'),0,1.045,0);                    // tip bead
    const reel=part(new T.CylinderGeometry(.036,.036,.028,14),mat('#ff8fb1',.4),.045,.01,0);reel.rotation.z=Math.PI/2;
    part(new T.CylinderGeometry(.011,.011,.05,8),mat('#d9c6b0'),.035,.01,0).rotation.z=Math.PI/2;
    for(const y of [.35,.62,.85])part(new T.TorusGeometry(.011,.0022,6,10),mat('#c8a070'),0,y,.012);
  }
  // Fishing Rod V4 replaces the drawn rod once it loads: grip at the origin, rod along +Y, the line leaves from its tip guide.
  let rodTipNode=null;
  handTool('./environment/tools-v2/Fishing_Rod.glb').then(src=>{
    if(!src)return;
    const model=src.clone(true);model.traverse(o=>{if(o.isMesh)o.castShadow=false;});
    rod.clear();rod.add(model);rodTipNode=model.getObjectByName('ACTION_POINT_Fishing_Rod');
  });
  const rodTipWorld=new T.Vector3(),rodBase=new T.Vector3(),rodFwd=new T.Vector3(),rodDir=new T.Vector3(),rodQ=new T.Quaternion();
  const ROD_TIP=1.045;
  // Which fishing pose she is in: cast, wait, bite, reel, catch, miss, or null to put the rod away.
  function fishPose(name){
    if(!name){fish=null;prop=null;rod.visible=false;bow.visible=false;return true;}
    const clip='Fish_'+name[0].toUpperCase()+name.slice(1);
    if(!current?.clips.has(clip))return false;
    if(gesture)cancelFarm();emote=undefined;fish=clip;prop='rod';bow.visible=false;return true;
  }
  function placeRod(dt){
    const hand=current?.rodHand;
    if(!fish||prop!=='rod'||!hand||!active){rod.visible=false;return;}
    const clip=active.getClip(),times=clip.rodTimes;
    if(times){
      const t=Math.min(active.time,clip.duration);let i=1;while(i<times.length-1&&times[i]<t)i++;
      const span=times[i]-times[i-1]||1,k=Math.min(1,Math.max(0,(t-times[i-1])/span));
      const target=clip.rodPitch[i-1]+(clip.rodPitch[i]-clip.rodPitch[i-1])*k;
      rodPitch+=(target-rodPitch)*Math.min(1,dt*16);
    }
    current.pivot.updateWorldMatrix(true,true);
    hand.getWorldPosition(rodBase);
    current.pivot.getWorldQuaternion(rodQ);
    rodFwd.set(0,0,1).applyQuaternion(rodQ);
    rodDir.copy(rodFwd).multiplyScalar(Math.cos(rodPitch)).addScaledVector(UPV,Math.sin(rodPitch)).normalize();
    // Rod sits in actor space.
    rod.position.copy(actor.worldToLocal(rodBase.clone()));
    const aq=actor.getWorldQuaternion(new T.Quaternion());
    const local=rodDir.clone().applyQuaternion(aq.clone().invert());
    rod.quaternion.setFromUnitVectors(UPV,local);
    rod.visible=true;
    if(rodTipNode){rod.updateMatrixWorld(true);rodTipNode.getWorldPosition(rodTipWorld);}
    else rodTipWorld.copy(rodBase).addScaledVector(rodDir,ROD_TIP);
  }
  const fishTip=out=>{if(!fish||!rod.visible)return false;out.copy(rodTipWorld);return true;};

  // ---- the bow: a small curved wooden bow with a pink grip wrap, a thin string and an arrow ----
  const bow=new T.Group();bow.visible=false;actor.add(bow);
  const strTop=new T.Mesh(new T.CylinderGeometry(.0035,.0035,1,5),new T.MeshBasicMaterial({color:0xfff3e4})),strBot=strTop.clone();
  const arrow=new T.Group();arrow.visible=false;actor.add(arrow);
  actor.add(strTop,strBot);strTop.visible=strBot.visible=false;
  {
    const wood=new T.MeshStandardMaterial({color:'#b9824f',roughness:.6});
    const pts=[];for(let i=0;i<=16;i++){const t=i/16*2-1;pts.push(new T.Vector3(0,t*.4,-.13*t*t));}
    const limb=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.0145,6,false),wood);limb.castShadow=false;bow.add(limb);
    const grip=new T.Mesh(new T.CylinderGeometry(.021,.021,.13,10),new T.MeshStandardMaterial({color:'#ec8fb0',roughness:.5}));grip.castShadow=false;bow.add(grip);
    for(const s of [-1,1]){const tip=new T.Mesh(new T.SphereGeometry(.017,8,6),new T.MeshStandardMaterial({color:'#ffe8c0',roughness:.5}));tip.position.set(0,s*.4,-.13);bow.add(tip);}
    const shaft=new T.Mesh(new T.CylinderGeometry(.0058,.0058,.6,6),new T.MeshStandardMaterial({color:'#d9b98a',roughness:.6}));shaft.position.y=.3;arrow.add(shaft);
    const head=new T.Mesh(new T.ConeGeometry(.016,.065,6),new T.MeshStandardMaterial({color:'#cfd6dd',roughness:.4}));head.position.y=.63;arrow.add(head);
    for(let i=0;i<3;i++){const f=new T.Mesh(new T.BoxGeometry(.003,.09,.032),new T.MeshStandardMaterial({color:'#ff9db8',roughness:.7}));f.position.y=.06;f.rotation.y=i*Math.PI/3;arrow.add(f);}
  }
  const bV={L:new T.Vector3(),R:new T.Vector3(),X:new T.Vector3(),Y:new T.Vector3(),Z:new T.Vector3(),a:new T.Vector3(),b:new T.Vector3(),c:new T.Vector3(),nock:new T.Vector3(),m:new T.Matrix4(),q:new T.Quaternion(),aq:new T.Quaternion()};
  const shot={pos:new T.Vector3(),dir:new T.Vector3(0,0,1),ok:false};
  const HUNT_DRAWN=new Set(['Hunt_Ready','Hunt_Draw','Hunt_Hold']);
  function span(mesh,a,b){
    const d=bV.c.copy(b).sub(a),len=d.length();
    mesh.position.copy(actor.worldToLocal(bV.b.copy(a).add(b).multiplyScalar(.5)));
    mesh.scale.set(1,Math.max(.001,len),1);
    mesh.quaternion.setFromUnitVectors(UPV,d.normalize()).premultiply(bV.aq);
  }
  function huntPose(name){
    if(!name){fish=null;prop=null;rod.visible=false;bow.visible=false;arrow.visible=false;strTop.visible=strBot.visible=false;return true;}
    const clip='Hunt_'+name[0].toUpperCase()+name.slice(1);
    if(!current?.clips.has(clip))return false;
    if(name==='shoot'&&bow.visible)shot.ok=true;
    if(gesture)cancelFarm();emote=undefined;fish=clip;prop='bow';rod.visible=false;return true;
  }
  function placeBow(){
    const hl=current?.wrist,hr=current?.rodHand;
    if(!fish||prop!=='bow'||!hl||!hr||!active){bow.visible=false;arrow.visible=false;strTop.visible=strBot.visible=false;return;}
    current.pivot.updateWorldMatrix(true,true);
    hl.getWorldPosition(bV.L);hr.getWorldPosition(bV.R);
    current.pivot.getWorldQuaternion(bV.q);
    bV.Z.set(0,0,1).applyQuaternion(bV.q);bV.Z.y+=.05;bV.Z.normalize();
    bV.Y.copy(UPV).addScaledVector(bV.Z,-UPV.dot(bV.Z)).normalize();
    bV.X.crossVectors(bV.Y,bV.Z);
    actor.getWorldQuaternion(bV.aq);bV.aq.invert();
    bV.m.makeBasis(bV.X,bV.Y,bV.Z);bV.q.setFromRotationMatrix(bV.m);
    bow.position.copy(actor.worldToLocal(bV.a.copy(bV.L)));
    bow.quaternion.copy(bV.q).premultiply(bV.aq);bow.visible=true;
    // string: top limb tip to the nock to the bottom limb tip; the nock rides the drawing hand while she is drawn
    const top=bV.a.copy(bV.L).addScaledVector(bV.Y,.4).addScaledVector(bV.Z,-.13),bot=bV.b.copy(bV.L).addScaledVector(bV.Y,-.4).addScaledVector(bV.Z,-.13);
    const rest=bV.c.copy(bV.L).addScaledVector(bV.Z,-.13);
    const drawn=HUNT_DRAWN.has(fish),k=fish==='Hunt_Shoot'?Math.min(1,active.time/.15):1;
    if(drawn)bV.nock.copy(bV.R);else if(fish==='Hunt_Shoot')bV.nock.copy(bV.R).lerp(rest,k);else bV.nock.copy(rest);
    const t2=top.clone(),b2=bot.clone(),n2=bV.nock.clone();
    span(strTop,t2,n2);span(strBot,n2,b2);strTop.visible=strBot.visible=true;
    // the arrow sits on the string while she is ready, draws, or holds
    arrow.visible=drawn;
    if(drawn){
      const tipAt=bV.L.clone().addScaledVector(bV.Z,.12),dir=tipAt.clone().sub(n2).normalize();
      arrow.position.copy(actor.worldToLocal(n2.clone()));
      arrow.quaternion.setFromUnitVectors(UPV,dir.clone().transformDirection(new T.Matrix4().extractRotation(actor.matrixWorld).invert())).premultiply(new T.Quaternion());
      shot.pos.copy(n2).addScaledVector(dir,.66);shot.dir.copy(dir);
    }
  }
  function placeProps(dt){placeRod(dt);if(prop==='bow')placeBow();else{bow.visible=false;arrow.visible=false;strTop.visible=strBot.visible=false;}}
  const huntShot=(posOut,dirOut)=>{if(!shot.ok)return false;posOut.copy(shot.pos);dirOut.copy(shot.dir);return true;};
  // the V5 can is 0.57 m long; at 0.75 it reads as a big friendly can without hiding her arm
  const CAN_SCALE=.75,feetY=new T.Vector3();let canFx=null,canHolder=null;
  const canQ=new T.Quaternion(),canQ2=new T.Quaternion(),canTurn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI/2),canAxisZ=new T.Vector3(0,0,1);
  const toolGeometry=new T.BoxGeometry(1,1,1);
  const toolMaterial=new T.MeshStandardMaterial({color:'#8d996f',roughness:.9});
  const handScale=new T.Vector3();

  function cancelFarm(){
    gesture=undefined;
    tool?.removeFromParent();
    tool=undefined;
  }

  const onceEmotes=new Set(['Big_Wave_Hello','Wave_One_Hand','Hop','Angry_Stomp','Collect_Object']);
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
      // Swap the plain boxes for Joyce's tools once they load: Gardening Shovel V4 and Watering Can V5.
      // Both are built in metres with the grip at the origin (GRIP marker), so the grip goes in her hand.
      const mine=tool,isDig=name==='Dig';
      handTool(isDig?'./environment/tools-v2/Shovel.glb':'./environment/tools-v2/Watering_Can.glb').then(src=>{
        if(!src||tool!==mine)return;
        const model=src.clone(true);
        const holder=new T.Group();
        holder.add(model);
        if(isDig){holder.position.set(0,.02,0);}
        else{model.scale.setScalar(CAN_SCALE);holder.position.set(.02,.03,.04);canHolder=holder;}
        model.traverse(o=>{if(o.isMesh){o.castShadow=false;}});
        mine.clear();
        mine.add(holder);
        if(!isDig){try{canFx?.dispose();canFx=createWateringEffect(T,model,scene,{groundHeight:()=>actor.getWorldPosition(feetY).y+.02});}catch(e){canFx=null;}}
      });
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
      cancelFarm();fish=null;rod.visible=false;
      current?.mixer.stopAllAction();
      current?.pivot.removeFromParent();
      current=outfit;
      active=undefined;
      activeName=undefined;
      clock=0;
      body.add(outfit.pivot);
      if(!outfit.clips.has('Skate Glide')){
        const clip=skatingClip(T,outfit,scooterBones(outfit.pivot));
        if(clip)outfit.clips.set(clip.name,clip);
      }
      actor.userData.outfit=id;
      return true;
    }catch(error){
      console.warn("Could not load avatar outfit",id,error);
      return false;
    }finally{
      if(ticket===request) loading=false;
    }
  }

  const rigPos=new T.Vector3(),rigTarget=new T.Vector3(),bonePos=new T.Vector3(),rigAxis=new T.Vector3(),rigBase=new T.Quaternion(),rigTurn=new T.Quaternion();
  function scooterBones(pivot){
    if(!pivot.userData.scooterBones){const by={};pivot.traverse(o=>{if(o.isBone){const k=o.name.split(':').at(-1).replace(/^mixamorig/i,'').replace(/[^a-z]/gi,'').toLowerCase();by[k]??=o;}});
      pivot.userData.scooterBones={hip:by.hips??by.pelvis,legs:[[by.leftupleg??by.leftthigh,by.leftleg??by.leftshin,by.leftfoot,by.lefttoebase??by.lefttoe],[by.rightupleg??by.rightthigh,by.rightleg??by.rightshin,by.rightfoot,by.righttoebase??by.righttoe]],arms:[[by.leftarm??by.lupperarm,by.leftforearm??by.llowerarm,by.lefthand??by.lhand],[by.rightarm??by.rupperarm,by.rightforearm??by.rlowerarm,by.righthand??by.rhand]]};
    }
    return pivot.userData.scooterBones;
  }
  function turnBone(bone,child,target,gain){
    if(!bone?.parent||!child)return;
    bone.getWorldPosition(bonePos);child.getWorldPosition(rigAxis);rigAxis.sub(bonePos).normalize();rigTarget.copy(target).sub(bonePos).normalize();
    if(rigAxis.lengthSq()<.4||rigTarget.lengthSq()<.4)return;
    rigTurn.identity().slerp(new T.Quaternion().setFromUnitVectors(rigAxis,rigTarget),gain);
    bone.parent.getWorldQuaternion(rigBase);
    rigTurn.premultiply(rigBase.clone().invert()).multiply(rigBase);
    bone.quaternion.premultiply(rigTurn);bone.updateMatrixWorld(true);
  }
  function picnicClipFor(player){
    if(!current)return null;
    const legwear=String(player.bottomId??player.bottom??actor.userData.outfit??'');
    const name=/trouser|pants|shorts|jeans|leggings/i.test(legwear)?'Chair_Sit_Idle_F':'Sit_Cross_Legged';
    return current.clips.has(name)?name:null;
  }
  function update(player,time,dt,inWater,traveling,reducedMotion,charmEquipped,cooking,ground=0) {
    if(!current) return false;
    const speed=Math.hypot(player.vx,player.vz);
    const moving=speed>.25||traveling;
    if(emote&&(moving||inWater||cooking||player.jump?.phase))emote=undefined;
    const ride=player.scooterPose,picnicSeat=player.cookoutSeat&&!ride?player.cookoutSeat:null;
    const picnicClip=picnicSeat&&picnicClipFor(player);
    const chair=ride&&(current.clips.has('Chair_Sit_Idle_F')?'Chair_Sit_Idle_F':current.clips.has('Sit_Cross_Legged')?'Sit_Cross_Legged':'Idle');
    const clip=chair||picnicClip||gesture?.name||fish||(current.review&&player.jump?.phase)||emote?.name||(cooking==='outdoor'&&current.clips.has('Outdoor Cooking')?'Outdoor Cooking':cooking&&current.clips.has('Cooking')?'Cooking'
      :player.skating&&!inWater&&moving&&current.clips.has('Skate Glide')?'Skate Glide':inWater&&moving?'Channel Swim':inWater&&current.clips.has('Water Idle')?'Water Idle':speed>7.9?'Run':moving?'Walk':'Idle');
    if(clip!==activeName){
      const next=current.mixer.clipAction(current.clips.get(clip));
      if(active){if(ride)active.stop();else active.fadeOut(.24);}
      const rate=clip==='Walk'&&!current.authoredRig?1.28:clip==='Run'&&!current.hasOwnRun?1.7:(clip==='Cooking'||clip==='Outdoor Cooking')&&reducedMotion?0:1;
      next.reset().setEffectiveWeight(1).setEffectiveTimeScale(rate);
      if(gesture||clip.startsWith('Jump')||(fish&&ONCE_FISH.has(clip))||(emote&&emote.once&&clip===emote.name)){
        next.setLoop(T.LoopOnce,1);
        next.clampWhenFinished=true;
      }
      next.play();
      if(active&&!ride) next.fadeIn(.24);
      active=next;
      activeName=clip;
      actor.userData.animation=clip;
    }
    const rate=Math.max(dt,Math.min(.085,time-lastTime));
    lastTime=time;
    const previous=active.time;
    // Hold a stable seated frame instead of looping any chair-idle fidgets on the road.
    if(ride){active.paused=true;active.time=Math.min(.15,active.getClip().duration*.24);current.mixer.update(0);}
    else{active.paused=false;current.mixer.update(rate);}
    if(emote?.once&&active.time>=active.getClip().duration-.03)emote=undefined;
    placeProps(rate);
    // The authored sits are chair sits; on open ground she drops to the floor.
    {
      const drop=!ride&&!picnicSeat&&emote?.name==='Sit_Cross_Legged'?-.52*current.pivot.scale.y:0;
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
    // Watering Can V5 pours like its preview: upright, tip forward until the rose points down, pour, come back up.
    // The can is turned in world space (spout ahead of her), so it pours the same whatever her wrist does.
    if(canHolder&&tool&&gesture?.name==='Water'&&active&&canHolder.parent){
      const k=Math.min(1,active.time/Math.max(.1,active.getClip().duration)),ease=v=>v*v*(3-2*v),tilt=1.35*(k<.22?ease(k/.22):k<.78?1:ease(Math.max(0,1-(k-.78)/.22)));
      actor.getWorldQuaternion(canQ).multiply(canTurn).multiply(canQ2.setFromAxisAngle(canAxisZ,-tilt));
      canHolder.parent.getWorldQuaternion(canQ2).invert();
      canHolder.quaternion.copy(canQ2.multiply(canQ));
    }
    // the can sprays only while she is watering and its spout points down (Watering Can V5's own rule)
    if(canFx){canFx.update(dt,gesture?.name==='Water'&&Boolean(tool));if(!gesture&&!canFx.emitting&&canFx.mesh.count===0){/* keep for next time */}}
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
    const grounded=!inWater;
    actor.position.set(player.x,grounded?ground+(player.jump?.height??0):(inWater?(player.swimY??.35):.14)+tilt*.30+hover+extra.lift,player.z);
    actor.rotation.y=player.heading;
    const skating=player.skating&&grounded&&!cooking&&!player.jump;
    body.rotation.x=grounded?(skating&&!reducedMotion&&moving?.08:0):tilt+extra.pitch;
    body.rotation.z=grounded?(skating&&!reducedMotion&&moving?Math.sin(time*4.19)*.07:0):extra.roll;
    body.scale.set(grounded?1:extra.sx,grounded?1:extra.sy,grounded?1:extra.sz);
    // The authored character's foot pose can sit below its rest-pose origin.
    // Correct penetration against the actual walking surface without editing the rig.
    if(!ride&&!picnicSeat&&grounded&&current.soleSamples.length&&!emote&&!gesture&&!cooking&&!player.jump?.phase){
      actor.updateMatrixWorld(true);
      let lowest=Infinity;
      for(const {mesh,indices} of current.soleSamples){
        for(const i of indices){
          mesh.getVertexPosition(i,solePoint).applyMatrix4(mesh.matrixWorld);
          lowest=Math.min(lowest,solePoint.y);
        }
      }
      if(Number.isFinite(lowest))actor.position.y+=Math.max(0,Math.min(.55,ground+.035-lowest));
      actor.updateMatrixWorld(true);
    }
    if(picnicSeat&&picnicClip){
      const bones=scooterBones(current.pivot);actor.updateMatrixWorld(true);
      if(bones.hip){bones.hip.getWorldPosition(rigPos);rigTarget.set(picnicSeat.x,picnicSeat.y+.145,picnicSeat.z);actor.position.add(rigTarget.sub(rigPos));}
      else actor.position.y=picnicSeat.y-.43;
      actor.updateMatrixWorld(true);
    }
    if(ride){
      const bones=scooterBones(current.pivot);
      body.rotation.z=ride.lean;
      actor.updateMatrixWorld(true);
      if(bones.hip){
        bones.hip.getWorldPosition(rigPos);
        actor.position.add(rigTarget.copy(ride.seat).sub(rigPos));
        actor.position.x+=Math.sin(player.heading)*.19;actor.position.z+=Math.cos(player.heading)*.19;
        actor.position.y+=.154;
      }else actor.position.set(ride.seat.x,ride.seat.y+.03,ride.seat.z);
      actor.updateMatrixWorld(true);
      const fwd=new T.Vector3(Math.sin(player.heading),0,Math.cos(player.heading));
      for(const [i,[upper,knee,foot,toe]] of bones.legs.entries()){
        if(!upper||!knee||!foot)continue;
        // The twist plane aims the knee forward and slightly outward, so the boots land flat on the board.
        const A=upper.getWorldPosition(new T.Vector3());
        const B=knee.getWorldPosition(new T.Vector3());
        const C=foot.getWorldPosition(new T.Vector3());
        const a=A.distanceTo(B),b=B.distanceTo(C);
        const end=(i===0?ride.footL:ride.footR).clone().addScaledVector(fwd,-.145);end.y+=.067;
        const axis=end.clone().sub(A),dist=Math.max(.03,Math.min(a+b-.008,axis.length()));axis.normalize();
        const pole=fwd.clone().add(new T.Vector3(Math.cos(player.heading)*(i===0?-.3:.3),.11,-Math.sin(player.heading)*(i===0?-.3:.3)));
        pole.addScaledVector(axis,-pole.dot(axis)).normalize();
        const proj=(a*a+dist*dist-b*b)/(2*dist),height=Math.sqrt(Math.max(0,a*a-proj*proj));
        const mid=A.clone().addScaledVector(axis,proj).addScaledVector(pole,height);
        turnBone(upper,knee,mid,1);turnBone(knee,foot,end,1);
        if(toe){const aim=foot.getWorldPosition(new T.Vector3()).addScaledVector(fwd,.16);aim.y-=.04;turnBone(foot,toe,aim,1);}
      }
      for(const [i,[arm,elbow,hand]] of bones.arms.entries()){
        if(arm&&elbow&&hand){
          arm.getWorldPosition(rigPos);
          const a=rigPos.distanceTo(elbow.getWorldPosition(bonePos)),b=bonePos.distanceTo(hand.getWorldPosition(rigAxis));
          const grip=(i===0?ride.left:ride.right).clone();
          // She reaches toward the bars with slack in her elbows, not a hard grip.
          grip.lerp(rigPos,Math.max(.04,(a+b)*.16)/Math.max(.05,grip.distanceTo(rigPos)));
          const side=i===0?-1:1;
          const bent=rigPos.clone().lerp(grip,.52).add(new T.Vector3(Math.cos(player.heading)*side*.11,-.12,-Math.sin(player.heading)*side*.11));
          turnBone(arm,elbow,bent,.93);turnBone(elbow,hand,grip,.92);
        }
      }
    }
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
  return {equip,update,canPicnicSit:p=>Boolean(picnicClipFor(p)),playFarm,cancelFarm,playEmote,stopEmote,fishPose,fishTip,huntPose,huntShot,isEmoting:()=>!!emote,isFarming:()=>!!gesture,canJump:()=>!!current?.review,react:kind=>motion.react(kind),usePlaceholder:()=>!current&&!loading,appearance:()=>({
    outfit:actor.userData.outfit,animation:actor.userData.animation,rodVisible:rod.visible,bowVisible:bow.visible,height:current?.height,clipCount:current?.clipCount,forward:current?.forward,farmTime:gesture?active?.time:null,
    eyeLine:current?1.12:undefined,hover:actor.position.y,charm:charm?.visible??false
  })};
}

