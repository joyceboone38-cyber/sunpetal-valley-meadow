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
// Rollback: point WARDROBE_FILE at V2 (or V1 with LOOKS skirt/trousers); both files are kept.
export const WARDROBE_FILE='./characters/Sunpetal_Modular_Wardrobe_V3_GreenSkirt.glb';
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
  let current;
  function equip(look){
    if(!LOOKS.includes(look))throw new Error('Unknown wardrobe look: '+look);
    for(const [key,meshes] of parts)for(const mesh of meshes)mesh.visible=key===look;
    current=look;return current;
  }
  function next(){return equip(LOOKS[(LOOKS.indexOf(current)+1)%LOOKS.length]);}
  equip(initial);
  return {equip,next,get current(){return current;}};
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
  model.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(model,true),center=bounds.getCenter(new T.Vector3());
  const height=bounds.max.y-bounds.min.y;
  if(!Number.isFinite(height)||height<=0)throw new Error('Invalid prototype bounds');
  const hips=model.getObjectByName('Hips');
  const clips=mapAuthoredClips(animations,hips);
  const head=model.getObjectByName('Head');
  const eyeLine=head?head.getWorldPosition(new T.Vector3()).y+height*.06-bounds.min.y:height*.87;
  if(!Number.isFinite(eyeLine)||eyeLine<=0)throw new Error('Invalid prototype eye line');
  const factor=1.12/eyeLine;
  model.position.set(-center.x,-bounds.min.y,-center.z);
  const pivot=new T.Group();pivot.add(model);pivot.scale.setScalar(factor);
  model.traverse(o=>{if(o.isSkinnedMesh){o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;}});
  addWardrobeControl(wardrobe);
  return {soleSamples:[],wardrobe,pivot,clips,height:height*factor,mixer:new T.AnimationMixer(pivot),
    expression:{update(){}},wrist:model.getObjectByName('LeftHand'),
    authoredRig:true,hasOwnRun:true,grounded:true,review:false,
    clipCount:animations.length,forward:'+Z'};
}
