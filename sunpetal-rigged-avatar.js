import {makeFishingClips,makeHuntClips} from './character-gait.js';
// Sunpetal prototype: keep the original authored skeleton and morph tracks.
export const TEST_OUTFIT='Sunpetal_Rigged_Base_Skirt_V1';
export const CLIP_MAP=Object.freeze({Idle:'human_000093',Walk:'human_000089',Run:'human_000029','Channel Swim':'human_000061',
  // Sit rule: in the skirt she uses the crossed-leg sit. This file has no other sit, so the other looks use it too.
  Sit_Cross_Legged:'human_000085'});
export function mapAuthoredClips(animations,hips){
  const clips=new Map(animations.map(clip=>[clip.name,clip]));
  if(!hips)throw new Error('Prototype Hips bone missing');
  for(const [state,source] of Object.entries(CLIP_MAP)){
    const original=clips.get(source);
    if(!original)throw new Error('Missing authored animation '+source);
    const clip=original.clone();clip.name=state;
    // The game already drives world translation. Remove horizontal root motion
    // without removing vertical gait motion, skeletal rotations or skirt morphs.
    const root=clip.tracks.find(t=>t.name===hips.name+'.position');
    if(!root||root.getValueSize()!==3)throw new Error('Missing root translation: '+source);
    for(let i=0;i<root.values.length;i+=3){root.values[i]=hips.position.x;root.values[i+2]=hips.position.z;}
    clips.set(state,clip);
  }
  return clips;
}
// The lower-body selection is an exclusive mesh set, not a clothing overlay.
// V2 added the Elf Girl shorts (three looks). V3 replaces only the skirt mesh with the green pinafore skirt.
// V4 adds 23 clips copied from Elf Girl (same 52 bones): jumps, farming, gathering, social emotes, swim idle, cooking, chair sit.
// Rollback: point WARDROBE_FILE at V3 (green skirt, 7 clips), V2 or V1; all files are kept.
// V5 adds two basic tops (cream T-shirt, teal long sleeve) as extra meshes on the same skin. Rollback: point at V4.
// V6 adds four footwear pairs (sneakers, boots, flats, sandals) on the same skin. Rollback: point at V5.
export const WARDROBE_FILE='./characters/Sunpetal_Modular_Wardrobe_V6_Footwear.glb';
// Shoe slot, independent of tops and bottoms. Each pair replaces the original shoes and socks.
export const SHOES=Object.freeze(['original','sneakers','boots','flats','sandals']);
export function createShoeWardrobe(model){
  const get=(...names)=>names.map(n=>model.getObjectByName(n)).find(Boolean);
  const choices={original:[get('root1','root.1'),get('root7','root.7')]};
  for(const label of ['Sneakers','Boots','Flats','Sandals'])choices[label.toLowerCase()]=['Right','Left'].map(side=>get('Wardrobe_Shoes_'+label+'_'+side));
  const all=Object.values(choices).flat();
  if(all.some(o=>!o)||new Set(all).size!==all.length)throw new Error('Missing or duplicate footwear');
  // Multi-material pairs load as groups of skinned meshes; every one must use the live skeleton.
  const skinned=o=>{const f=[];o.traverse(m=>{if(m.isSkinnedMesh)f.push(m);});return f;};
  const bones=skinned(choices.original[0])[0]?.skeleton.bones;
  if(bones?.length!==52||all.some(o=>!skinned(o).length||skinned(o).some(m=>m.skeleton.bones.some((b,i)=>b!==bones[i]))))throw new Error('Footwear must share the live 52-bone rig');
  let current;
  function equip(id){
    if(!SHOES.includes(id))throw new Error('Unknown shoes '+id);
    for(const [key,objects] of Object.entries(choices))for(const o of objects)o.visible=key===id;
    current=id;return id;
  }
  function next(){return equip(SHOES[(SHOES.indexOf(current)+1)%SHOES.length]);}
  equip('original');
  return {equip,next,get current(){return current;}};
}
// Top slot, independent of the bottoms. Long sleeves hide the bare arms and show replacement hands.
export const TOPS=Object.freeze(['blouse','short','long']);
export function createTopWardrobe(model){
  const get=n=>model.getObjectByName(n);
  const choices={blouse:get('root3')??get('root.3'),short:get('Wardrobe_Top_BasicShort'),long:get('Wardrobe_Top_BasicLong')};
  const arms=[get('root0')??get('root.0'),get('root9')??get('root.9')];
  const hands=[get('Wardrobe_LongSleeve_RightHand'),get('Wardrobe_LongSleeve_LeftHand')];
  const all=[...Object.values(choices),...arms,...hands];
  if(all.some(m=>!m?.isSkinnedMesh))throw new Error('Missing skinned top, arm or hand mesh');
  const bones=choices.blouse.skeleton.bones;
  if(bones.length!==52||all.some(m=>m.skeleton.bones.some((b,i)=>b!==bones[i])))throw new Error('Tops must share the live 52-bone rig');
  let current;
  function equip(id){
    if(!TOPS.includes(id))throw new Error('Unknown top '+id);
    for(const [key,mesh] of Object.entries(choices))mesh.visible=key===id;
    for(const mesh of arms)mesh.visible=id!=='long';
    for(const mesh of hands)mesh.visible=id==='long';
    current=id;return id;
  }
  function next(){return equip(TOPS[(TOPS.indexOf(current)+1)%TOPS.length]);}
  equip('blouse');
  return {equip,next,get current(){return current;}};
}
// Game action name -> clip in the file (same names the game uses for Elf Girl).
export const ACTION_CLIPS=Object.freeze({JumpStart:'Jump_Start',JumpAir:'Jump_Air',JumpLand:'Jump_Land',
  Dig:'Farm_Dig_Trowel_V2',Plant:'Farm_Plant_Seed_V1',Water:'Farm_Water_Can_V1',Harvest:'Farm_Harvest_Pull_V1',
  'Water Idle':'Swim_Idle',Cooking:'mage_soell_cast_3'});
// Skirts and dresses sit cross-legged; trousers and shorts use the normal chair sit.
const CROSSED_SIT_LOOKS=new Set(['skirt','dress']);
export const LOOKS=Object.freeze(['skirt','trousers','shorts']);
const GROUPS=Object.freeze({
  skirt:['Wardrobe_Skirt_Cover','Wardrobe_Skirt','Wardrobe_Skirt_Legs'],
  trousers:['Wardrobe_Trousers'],
  shorts:['Wardrobe_Elf_Shorts','Wardrobe_Shorts_Legs']
});
export function createWardrobe(model,initial='skirt'){
  const parts=new Map(Object.entries(GROUPS).map(([look,names])=>[look,names.map(name=>{
    const part=model.getObjectByName(name);
    if(!part?.isSkinnedMesh)throw new Error('Missing skinned wardrobe part: '+name);
    return part;
  })]));
  let current;const listeners=[];
  function equip(look){
    if(!LOOKS.includes(look))throw new Error('Unknown wardrobe look: '+look);
    for(const [key,meshes] of parts)for(const mesh of meshes)mesh.visible=key===look;
    current=look;for(const fn of listeners)fn(look);return current;
  }
  function next(){return equip(LOOKS[(LOOKS.indexOf(current)+1)%LOOKS.length]);}
  equip(initial);
  return {equip,next,onChange(fn){listeners.push(fn);fn(current);},get current(){return current;}};
}
// ---- The closet: what the Dress Up app on the phone lists and puts on ----
// Pieces per slot. A dress (once there are dresses) replaces the top and the bottom together.
export const CLOSET=Object.freeze({
  top:[{id:'blouse',name:'Blouse',shape:'blouse'},{id:'short',name:'T-shirt',shape:'tee'},{id:'long',name:'Long sleeve',shape:'long'}],
  bottom:[{id:'skirt',name:'Green skirt',shape:'skirt'},{id:'trousers',name:'Trousers',shape:'trousers'},{id:'shorts',name:'Shorts',shape:'shorts'}],
  dress:[],
  shoes:[{id:'original',name:'Mary Janes',shape:'flat'},{id:'sneakers',name:'Sneakers',shape:'sneaker'},{id:'boots',name:'Boots',shape:'boot'},{id:'flats',name:'Flats',shape:'flat'},{id:'sandals',name:'Sandals',shape:'sandal'}]
});
const CLOSET_KEY='sunpetal-closet-v1';
// Each piece's swatch colour is read from its own texture (sampled at the piece's UVs), so new clothes get the right colour on their icon.
function pieceColour(objects){
  const meshes=[];for(const o of objects)o?.traverse?.(m=>{if(m.isMesh)meshes.push(m);});
  let r=0,g=0,b=0,n=0;
  for(const m of meshes){
    const mat=Array.isArray(m.material)?m.material[0]:m.material,img=mat?.map?.image,uv=m.geometry.attributes.uv;
    const tint=mat?.color??{r:1,g:1,b:1};
    let data=null,w=0,h=0;
    if(img&&uv&&typeof document!=='undefined'){
      try{const c=pieceColour.cache.get(img);if(c){({data,w,h}=c);}else{w=Math.min(256,img.width||256);h=Math.min(256,img.height||256);const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,w,h);data=x.getImageData(0,0,w,h).data;pieceColour.cache.set(img,{data,w,h});}}catch{data=null;}
    }
    const count=uv?uv.count:0,step=Math.max(1,Math.floor(count/240));
    if(data&&count){for(let i=0;i<count;i+=step){const u=((uv.getX(i)%1)+1)%1,v=((uv.getY(i)%1)+1)%1,k=(Math.min(h-1,v*h|0)*w+Math.min(w-1,u*w|0))*4;r+=data[k]/255*tint.r;g+=data[k+1]/255*tint.g;b+=data[k+2]/255*tint.b;n++;}}
    else{r+=tint.r;g+=tint.g;b+=tint.b;n++;}
  }
  if(!n)return '#e8d8cf';
  const hex=v=>Math.round(Math.min(1,v/n)*255).toString(16).padStart(2,'0');
  return '#'+hex(r)+hex(g)+hex(b);
}
pieceColour.cache=new Map();
export function createCloset(model,{wardrobe,tops,shoes}){
  const get=(...names)=>names.map(n=>model.getObjectByName(n)).find(Boolean);
  const objects={
    top:{blouse:[get('root3','root.3')],short:[get('Wardrobe_Top_BasicShort')],long:[get('Wardrobe_Top_BasicLong')]},
    bottom:{skirt:[get('Wardrobe_Skirt')],trousers:[get('Wardrobe_Trousers')],shorts:[get('Wardrobe_Elf_Shorts')]},
    shoes:{original:[get('root1','root.1')],sneakers:[get('Wardrobe_Shoes_Sneakers_Right')],boots:[get('Wardrobe_Shoes_Boots_Right')],flats:[get('Wardrobe_Shoes_Flats_Right')],sandals:[get('Wardrobe_Shoes_Sandals_Right')]}
  };
  const colours=new Map();
  const colour=(slot,id)=>{const fixed=CLOSET[slot]?.find(i=>i.id===id)?.colour;if(fixed)return fixed;const k=slot+':'+id;if(!colours.has(k))colours.set(k,pieceColour(objects[slot]?.[id]??[]));return colours.get(k);};
  const look=()=>({top:tops.current,bottom:wardrobe.current,dress:null,shoes:shoes.current});
  function wear(l={}){
    if(TOPS.includes(l.top))tops.equip(l.top);
    if(LOOKS.includes(l.bottom))wardrobe.equip(l.bottom);
    if(SHOES.includes(l.shoes))shoes.equip(l.shoes);
    return look();
  }
  const saved=()=>{try{return JSON.parse(localStorage.getItem(CLOSET_KEY))||null;}catch{return null;}};
  function save(){try{localStorage.setItem(CLOSET_KEY,JSON.stringify(look()));}catch{}return look();}
  // Start in the saved outfit. Test links can still pick pieces: ?top=long&wardrobe=shorts&shoes=boots
  wear(saved()??{});
  if(typeof window!=='undefined'){const q=new URLSearchParams(window.location.search);wear({top:q.get('top'),bottom:q.get('wardrobe'),shoes:q.get('shoes')});}
  return {items:CLOSET,look,wear,save,saved,colour};
}
// ---- Whole characters swapped at the mirror (each file is one rigged character on the same 52-bone Meshy rig) ----
// They borrow Sunpetal's animation library (walk, run, jumps, farming, emotes, sits): same bone names, so the clips fit.
export const ANIMATION_LIBRARY='./characters/Sunpetal_Animation_Library.glb';
export const CHARACTERS=Object.freeze({
  Sunpetal_Player_Updo:{file:'./characters/Sunpetal_Player_Updo.glb',name:'Updo',sit:'skirt',targetHeight:1.31},
  Sunpetal_Player_LongCurl:{file:'./characters/Sunpetal_Player_LongCurl.glb',name:'LongCurl',sit:'skirt'},
  Sunpetal_Braids_Teal:{file:'./characters/Sunpetal_Braids_Teal.glb',name:'Teal Braids',sit:'skirt'},
  Sunpetal_Player_Updo_Shorts:{file:'./characters/Sunpetal_Updo_Green_Shorts_Refined.glb',name:'Green Shorts Updo',sit:'shorts',targetHeight:1.31,preferredAuthoredMotion:true},
 Sunpetal_Player_Second:{file:'./characters/Sunpetal_Lavender_Shorts_Refined.glb',name:'Lavender Shorts LongCurl',sit:'shorts',targetHeight:1.31,preferredAuthoredMotion:true}
});
// The two baked shorts rigs use different bind poses. Keep their authored
// locomotion and apply action deltas to its own rest offsets, not another avatar's.
function fitBakedActions(T,character,library){
  const target=character.scene,source=library.scene;
  const owned=new Map(character.animations.map(clip=>[clip.name,clip]));
  const native=new Set([CLIP_MAP.Idle,CLIP_MAP.Walk,CLIP_MAP.Run]);
  const bones=new Map();
  target.traverse(b=>{if(b.isBone)bones.set(b.name,b);});
  const srcRoot=source.getObjectByName('Hips'),dstRoot=bones.get('Hips');
  const srcY=Math.abs(srcRoot?.position.y||0),dstY=Math.abs(dstRoot?.position.y||0);
  const rootRatio=srcY>.001&&dstY>.001?T.MathUtils.clamp(dstY/srcY,.75,1.25):1;
  const q=new T.Quaternion(),change=new T.Quaternion();
  return library.animations.map(clip=>{
    if(native.has(clip.name)&&owned.has(clip.name))return owned.get(clip.name);
    const fit=clip.clone();
    fit.tracks=fit.tracks.filter(track=>{
      const dot=track.name.lastIndexOf('.');
      const key=track.name.slice(0,dot),field=track.name.slice(dot+1);
      const from=source.getObjectByName(key),to=bones.get(key);
      if(!from||!to)return false; // Baked outfit has no separate clothing morph tracks.
      const v=track.values;
      if(field==='quaternion'&&track.getValueSize()===4){
        change.copy(to.quaternion).multiply(q.copy(from.quaternion).invert());
        for(let i=0;i<v.length;i+=4)q.fromArray(v,i).premultiply(change).normalize().toArray(v,i);
        return true;
      }
      if(field==='position'&&track.getValueSize()===3){
        for(let i=0;i<v.length;i+=3){
          v[i]=to.position.x+(key==='Hips'?(v[i]-from.position.x)*rootRatio:0);
          v[i+1]=to.position.y+(key==='Hips'?(v[i+1]-from.position.y)*rootRatio:0);
          v[i+2]=to.position.z+(key==='Hips'?(v[i+2]-from.position.z)*rootRatio:0);
        }
        return true;
      }
      return false;
    });
    return fit;
  });
}
export async function prepareRiggedCharacter(T,loadReefModel,id){
  const def=CHARACTERS[id];if(!def)throw new Error('Unknown character '+id);
  const [character,library]=await Promise.all([loadReefModel(def.file),loadReefModel(ANIMATION_LIBRARY)]);
  const model=character.scene;
  const animations=def.preferredAuthoredMotion ? fitBakedActions(T,character,library) : library.animations;
  model.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(model,true),center=bounds.getCenter(new T.Vector3());
  const height=bounds.max.y-bounds.min.y;
  const hips=model.getObjectByName('Hips');
  const clips=mapAuthoredClips(animations,hips);
  const lockTravel=clip=>{const t=clip.tracks.find(k=>k.name===hips.name+'.position');if(t)for(let i=0;i<t.values.length;i+=3){t.values[i]=t.values[0];t.values[i+2]=t.values[2];}return clip;};
  for(const [state,source] of Object.entries(ACTION_CLIPS)){const c=clips.get(source);if(!c)continue;const copy=lockTravel(c.clone());copy.name=state;clips.set(state,copy);}
  if(def.sit!=='skirt'){const chair=clips.get('Chair_Sit_Idle_F');if(chair){const c=chair.clone();c.name='Sit_Cross_Legged';clips.set('Sit_Cross_Legged',c);}}
  if(def.preferredAuthoredMotion)for(const clip of [...makeFishingClips(model),...makeHuntClips(model)])clips.set(clip.name,clip);
  // These cut-and-sewn short legs are baked to the skin. Keep the hand and
  // torso motion, but avoid importing the donor's deepest hip flexion.
  if(def.preferredAuthoredMotion){
    const idle=clips.get('Idle');
    const neutral=new Map(idle.tracks.filter(t=>/^(Left|Right)(UpLeg|Leg)\.quaternion$/.test(t.name))
      .map(t=>[t.name,new T.Quaternion().fromArray(t.values).normalize()]));
    const root=idle.tracks.find(t=>t.name==='Hips.position');
    const qt=new T.Quaternion(),blended=new T.Quaternion();
    for(const [name,factor] of Object.entries({Dig:.64,Plant:id==='Sunpetal_Player_Second'?.27:.44,Water:.75,Harvest:.65,...((id==='Sunpetal_Player_Second')&&{JumpStart:.75,JumpAir:.76,JumpLand:.75})})){
      const clip=clips.get(name);
      for(const t of clip?.tracks||[]){
        const pose=neutral.get(t.name);
        if(pose)for(let i=0;i<t.values.length;i+=4)blended.copy(pose).slerp(qt.fromArray(t.values,i),factor).normalize().toArray(t.values,i);
        if(root&&t.name==='Hips.position')for(let i=1;i<t.values.length;i+=3)t.values[i]=root.values[1]+(t.values[i]-root.values[1])*factor;
      }
    }
  }
  const head=model.getObjectByName('Head');
  const eyeLine=head?head.getWorldPosition(new T.Vector3()).y+height*.06-bounds.min.y:height*.87;
  const factor=def.targetHeight ? def.targetHeight/height : 1.12/eyeLine;
  model.position.set(-center.x,-bounds.min.y,-center.z);
  const pivot=new T.Group();pivot.add(model);pivot.scale.setScalar(factor);
  const bodies=[];model.traverse(o=>{if(o.isSkinnedMesh){o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;if(o.morphTargetDictionary)bodies.push(o);}});
  // Hair and skirt sway: the file's shape keys (Hair_Sway_L/R, Hair_Trail, Skirt_Sway_L/R, Skirt_Flare) follow her steps and speed.
  const sway={phase:0,last:0};
  const expression={update(clock,effort){
    const step=Math.sin(clock*2.2),breeze=.12+.05*Math.sin(clock*.7);
    const k=Math.min(1,effort*1.3);
    for(const m of bodies){
      const d=m.morphTargetDictionary,w=m.morphTargetInfluences,set=(n,v)=>{if(d[n]!==undefined)w[d[n]]=Math.max(0,Math.min(1,v));};
      set('Hair_Sway_L',(breeze+.55*k)*Math.max(0,step));set('Hair_Sway_R',(breeze+.55*k)*Math.max(0,-step));
      set('Hair_Trail',.7*k);set('Hair_Return',.25*(1-k)*Math.max(0,Math.sin(clock*.9)));
      set('Skirt_Sway_L',(.08+.5*k)*Math.max(0,-step));set('Skirt_Sway_R',(.08+.5*k)*Math.max(0,step));
      set('Skirt_Flare',.45*k*k);
    }
  }};
  return {soleSamples:[],pivot,clips,height:height*factor,mixer:new T.AnimationMixer(pivot),
    expression,wrist:model.getObjectByName('LeftHand'),rodHand:model.getObjectByName('RightHand'),
    authoredRig:true,hasOwnRun:true,grounded:true,review:clips.has('JumpStart')&&clips.has('Dig'),
    clipCount:animations.length,forward:'+Z'};
}
export async function prepareRiggedAvatar(T,loadReefModel){
  const {scene:model,animations}=await loadReefModel(WARDROBE_FILE);
  const wardrobe=createWardrobe(model);
  const tops=createTopWardrobe(model);
  const shoes=createShoeWardrobe(model);
  model.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(model,true),center=bounds.getCenter(new T.Vector3());
  const height=bounds.max.y-bounds.min.y;
  if(!Number.isFinite(height)||height<=0)throw new Error('Invalid prototype bounds');
  const hips=model.getObjectByName('Hips');
  const clips=mapAuthoredClips(animations,hips);
  // Game actions use the copied Elf Girl clips; horizontal hip travel is locked like hers so she stays on her spot.
  const lockTravel=clip=>{const t=clip.tracks.find(k=>k.name===hips.name+'.position');if(t)for(let i=0;i<t.values.length;i+=3){t.values[i]=t.values[0];t.values[i+2]=t.values[2];}return clip;};
  for(const [state,source] of Object.entries(ACTION_CLIPS)){const c=clips.get(source);if(!c)continue;const copy=lockTravel(c.clone());copy.name=state;clips.set(state,copy);}
  const crossedSit=clips.get('Sit_Cross_Legged'),chairSit=clips.get('Chair_Sit_Idle_F');
  const sitFor=look=>{const c=CROSSED_SIT_LOOKS.has(look)||!chairSit?crossedSit:chairSit;if(c){const copy=c===crossedSit?c:c.clone();copy.name='Sit_Cross_Legged';clips.set('Sit_Cross_Legged',copy);}};
  const head=model.getObjectByName('Head');
  const eyeLine=head?head.getWorldPosition(new T.Vector3()).y+height*.06-bounds.min.y:height*.87;
  if(!Number.isFinite(eyeLine)||eyeLine<=0)throw new Error('Invalid prototype eye line');
  const factor=1.12/eyeLine;
  model.position.set(-center.x,-bounds.min.y,-center.z);
  const pivot=new T.Group();pivot.add(model);pivot.scale.setScalar(factor);
  model.traverse(o=>{if(o.isSkinnedMesh){o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;}});
  wardrobe.onChange(sitFor);
  // The Dress Up app on the phone finds the closet here (the old test buttons are gone).
  const closet=createCloset(model,{wardrobe,tops,shoes});
  if(typeof window!=='undefined'){window.sunpetalCloset=closet;window.dispatchEvent(new Event('sunpetal-closet'));}
  return {soleSamples:[],wardrobe,tops,shoes,closet,pivot,clips,height:height*factor,mixer:new T.AnimationMixer(pivot),
    expression:{update(){}},wrist:model.getObjectByName('LeftHand'),
    authoredRig:true,hasOwnRun:true,grounded:true,review:clips.has('JumpStart')&&clips.has('Dig'),
    clipCount:animations.length,forward:'+Z'};
}
