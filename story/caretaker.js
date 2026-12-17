import {STORY_CONFIG} from './story-config.js';
// The village caretaker: a standing NPC who greets the player and hands out the opening quests.
// Name, model and position are configuration (story-config.js) because the final design is not approved.
import {loadReefModel} from '../reef-model-loader.js';
import {prepareCharacterFinish} from '../character-finish.js';
import {clone as cloneSkinned} from '../vendor/three-addons/utils/SkeletonUtils.js';
// Several townspeople share a model file (the farm NPC is used six times). Load each file once and clone it,
// so they share one copy of the textures instead of each holding its own (phones run out of memory otherwise).
const modelCache=new Map();
const loadShared=url=>{if(!modelCache.has(url))modelCache.set(url,loadReefModel(url));return modelCache.get(url).then(({scene,animations})=>({scene:cloneSkinned(scene),animations}));};

// One shared feathered contact decal: no per-actor textures or dynamic shadow maps.
let contactGeometry,contactMaterial;
function townieContact(T){
  if(!contactMaterial){
    const size=32,data=new Uint8Array(size*size*4);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=(y*size+x)*4,r=Math.hypot((x+.5-size/2)/(size/2),(y+.5-size/2)/(size/2));
      data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(255*Math.max(0,1-r*r)**2);
    }
    const map=new T.DataTexture(data,size,size);map.magFilter=T.LinearFilter;map.minFilter=T.LinearFilter;map.needsUpdate=true;
    contactGeometry=new T.PlaneGeometry(.86,.67);contactGeometry.rotateX(-Math.PI/2);
    contactMaterial=new T.MeshBasicMaterial({map,color:0x392a33,transparent:true,opacity:.30,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  }
  const shadow=new T.Mesh(contactGeometry,contactMaterial);shadow.name='Townie contact shadow';shadow.position.y=.018;
  return shadow;
}
export async function createCaretaker(T,parent,{x,z,y=0,model,name='Village Caretaker',scale=1.12,range=2.6,modelYaw=0,townie=false}){
  const root=new T.Group();root.name=townie?name:'Village Caretaker';root.position.set(x,y,z);parent.add(root);
  let mixer=null,idle=null,walk=null,active=null,spin=0,lookAt=null; // lookAt: a world point to face instead of the player (the finale gathers everyone round the tree)
  try{
    const {scene:m,animations}=await loadShared(model);
    m.updateMatrixWorld(true);
    const b=new T.Box3().setFromObject(m,true),head=m.getObjectByName('Head');
    const eye=(head?head.getWorldPosition(new T.Vector3()).y+(b.max.y-b.min.y)*.035:b.min.y+(b.max.y-b.min.y)*.86)-b.min.y;
    const pivot=new T.Group();m.position.y=-b.min.y;pivot.add(m);pivot.scale.setScalar(scale/eye);
    if(modelYaw)pivot.rotation.y=modelYaw;   // for a model that was built facing sideways instead of toward +z
    prepareCharacterFinish(pivot)(true);
    const hips=m.getObjectByName('Hips')?.name;
    for(const c of animations){const t=c.tracks.find(t=>t.name===hips+'.position');if(t)for(let i=0;i<t.values.length;i+=3){t.values[i]=t.values[0];t.values[i+2]=t.values[2];}}
    mixer=new T.AnimationMixer(pivot);
    const clip=animations.find(c=>/^idle$/i.test(c.name))||animations.find(c=>/idle/i.test(c.name));
    if(clip){idle=mixer.clipAction(clip);idle.play();active=idle;}
    if(townie){const w=animations.find(c=>/^walk(?:_|$)/i.test(c.name));if(w)walk=mixer.clipAction(w);}
    root.add(pivot);
    if(townie)root.add(townieContact(T));
  }catch(error){console.warn('caretaker model unavailable',error);}
  // name tag
  const c=document.createElement('canvas');c.width=300;c.height=76;const g=c.getContext('2d');
  g.fillStyle='#fffaf0';g.beginPath();g.roundRect(4,4,292,68,28);g.fill();g.strokeStyle='#e0668f';g.lineWidth=5;g.stroke();
  g.fillStyle='#9a3157';g.font='bold 34px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(name,150,40);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const tag=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,opacity:0}));tag.scale.set(1.35,.34,1);tag.position.y=1.7;tag.renderOrder=5;tag.visible=false;root.add(tag);
  let talkPromptVisible=false;
  const fadeTag=(dt,d)=>{const {full,gone}=STORY_CONFIG.labels,k=Math.max(0,Math.min(1,(gone-d)/(gone-full)));
    tag.material.opacity+=(k-tag.material.opacity)*Math.min(1,dt*6);tag.visible=!talkPromptVisible&&tag.material.opacity>.03;};
  return {
    root,name,fadeTag,isTownie:townie,
    setTalkPromptVisible(v){if(townie){talkPromptVisible=v;tag.visible=!v&&tag.material.opacity>.03;}},
    setTownieWalking(v){const next=v?(walk??idle):idle;if(!townie||!next||next===active)return;next.reset().setEffectiveWeight(1).play();if(active)next.crossFadeFrom(active,.18,false);active=next;},
    tick(dt){mixer?.update(dt);},   // advance the idle animation only (used for a partner who moves on their own)
    // lx/lz are in the same local frame as x/z
    near:(lx,lz)=>Math.hypot(lx-root.position.x,lz-root.position.z)<range,
    face(pt){lookAt=pt||null;},
    update(dt,lx,lz){
      // Name tags only show up close, and fade in and out, so the village is not full of floating labels.
      const rx=root.position.x,rz=root.position.z;
      fadeTag(dt,Math.hypot(lx-rx,lz-rz));
      // Distant idle characters do not need skeletal animation each frame.
      if(Math.hypot(lx-rx,lz-rz)<24)mixer?.update(dt);
      const tx=lookAt?lookAt.x:lx,tz=lookAt?lookAt.z:lz;
      const want=Math.atan2(tx-rx,tz-rz);let d=want-root.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));
      if(lookAt||Math.hypot(lx-rx,lz-rz)<7)root.rotation.y+=d*Math.min(1,dt*4);
    }
  };
}
