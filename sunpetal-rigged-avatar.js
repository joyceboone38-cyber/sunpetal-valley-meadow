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
function addShoeControl(shoes){
  if(typeof document==='undefined'||new URLSearchParams(window.location.search).get('avatarTest')==='off')return;
  document.getElementById('sunpetal-shoe-test')?.remove();
  const button=document.createElement('button');button.id='sunpetal-shoe-test';button.type='button';
  Object.assign(button.style,{position:'fixed',top:'calc(50% + 116px)',left:'12px',transform:'translateY(-50%)',zIndex:'10000',fontWeight:'700',boxShadow:'0 2px 8px #0005',padding:'12px',background:'#fbf1e3',color:'#4a3420',border:'1px solid #b08a5c',borderRadius:'8px'});
  const label={original:'Mary Janes',sneakers:'sneakers',boots:'boots',flats:'flats',sandals:'sandals'};
  const refresh=()=>{button.textContent='Try '+label[SHOES[(SHOES.indexOf(shoes.current)+1)%SHOES.length]];};
  button.addEventListener('pointerdown',e=>e.stopPropagation());
  button.addEventListener('click',e=>{e.stopPropagation();shoes.next();refresh();});
  {const v=new URLSearchParams(window.location.search).get('shoes');shoes.equip(SHOES.includes(v)?v:'original');}refresh();document.body.append(button);
}
function addTopControl(tops){
  if(typeof document==='undefined'||new URLSearchParams(window.location.search).get('avatarTest')==='off')return;
  document.getElementById('sunpetal-top-test')?.remove();
  const button=document.createElement('button');button.id='sunpetal-top-test';button.type='button';
  Object.assign(button.style,{position:'fixed',top:'calc(50% + 58px)',left:'12px',transform:'translateY(-50%)',zIndex:'10000',fontWeight:'700',boxShadow:'0 2px 8px #0005',padding:'12px',background:'#e8f6f4',color:'#203c3a',border:'1px solid #5d9c96',borderRadius:'8px'});
  const label={blouse:'blouse',short:'T-shirt',long:'long sleeve'};
  const refresh=()=>{button.textContent='Try '+label[TOPS[(TOPS.indexOf(tops.current)+1)%TOPS.length]];};
  button.addEventListener('pointerdown',e=>e.stopPropagation());
  button.addEventListener('click',e=>{e.stopPropagation();tops.next();refresh();});
  {const t=new URLSearchParams(window.location.search).get('top');tops.equip(TOPS.includes(t)?t:'blouse');}refresh();document.body.append(button);
}
function addWardrobeControl(wardrobe){
  if(typeof document==='undefined'||new URLSearchParams(window.location.search).get('avatarTest')==='off')return;
  document.getElementById('sunpetal-wardrobe-test')?.remove();
  const button=document.createElement('button');button.id='sunpetal-wardrobe-test';button.type='button';
  Object.assign(button.style,{position:'fixed',top:'50%',left:'12px',transform:'translateY(-50%)',zIndex:'10000',fontWeight:'700',boxShadow:'0 2px 8px #0005',padding:'12px',background:'#f5ebff',color:'#302344',border:'1px solid #9479ac',borderRadius:'8px'});
  const label={skirt:'Skirt',trousers:'Trousers',shorts:'Shorts'};
  const refresh=()=>{const n=LOOKS[(LOOKS.indexOf(wardrobe.current)+1)%LOOKS.length];button.textContent='Try '+label[n].toLowerCase();};
  button.addEventListener('pointerdown',e=>e.stopPropagation());
  button.addEventListener('click',e=>{e.stopPropagation();wardrobe.next();refresh();});
  {const w=new URLSearchParams(window.location.search).get('wardrobe');wardrobe.equip(LOOKS.includes(w)?w:'skirt');}refresh();document.body.append(button);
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
  addWardrobeControl(wardrobe);addTopControl(tops);addShoeControl(shoes);
  wardrobe.onChange(sitFor);
  return {soleSamples:[],wardrobe,tops,shoes,pivot,clips,height:height*factor,mixer:new T.AnimationMixer(pivot),
    expression:{update(){}},wrist:model.getObjectByName('LeftHand'),
    authoredRig:true,hasOwnRun:true,grounded:true,review:clips.has('JumpStart')&&clips.has('Dig'),
    clipCount:animations.length,forward:'+Z'};
}
