// Real approved wing meshes, reward settings per player, no avatar swaps.
import {finaleRewardsUnlocked} from './waygate-quests.mjs?v=friendship-wings-1';
export const MAGIC_KEY='sunpetal-magic-accessory-v1';
export const WING_LOOKS=Object.freeze({none:'No wings',blossom:'Blossom', 'moonlit-lotus':'Moonlit Lotus','dewdrop-garden':'Dewdrop Garden',starlight:'Starlight'});
export const WING_SCALE=.616;
const legacy={light:'blossom',dark:'moonlit-lotus'};
const models={blossom:'blossom.glb','moonlit-lotus':'moonlit-lotus.glb','dewdrop-garden':'dewdrop-garden.glb',starlight:'starlight.glb'};
function raw(storage){try{return JSON.parse(storage?.getItem(MAGIC_KEY)||'{}')||{}}catch{return {}}}
export function readWingChoice(who,storage=globalThis.localStorage){if(!finaleRewardsUnlocked(who,storage))return 'none';const saved=raw(storage)[who],value=Object.hasOwn(legacy,saved)?legacy[saved]:saved;return Object.hasOwn(WING_LOOKS,value)?value:'none'}
export function chooseWings(who,style,storage=globalThis.localStorage){if(!['joy','taylor'].includes(who)||!Object.hasOwn(WING_LOOKS,style)||!finaleRewardsUnlocked(who,storage))return false;try{storage.setItem(MAGIC_KEY,JSON.stringify({...raw(storage),[who]:style}));return true}catch{return false}}
export function mountPlayerMagic({T,loader,avatar,actor,profile}){
 const spine=avatar.pivot.getObjectByName('Spine2')||avatar.pivot.getObjectByName('Spine1'),world=new T.Vector3();
 let desired='none',active=null,stamp=0,serial=0,closed=false;
 function disposeMesh(root){const geometries=new Set(),materials=new Set(),textures=new Set();root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m){materials.add(m);for(const x of Object.values(m))if(x?.isTexture)textures.add(x)}});for(const x of textures)x.dispose();for(const x of materials)x.dispose();for(const x of geometries)x.dispose();}
 function clear(){if(active){actor.remove(active.root);active.root.visible=false;disposeMesh(active.root);active=null;}}
 function sync(){const wanted=readWingChoice(profile());if(wanted===desired)return;desired=wanted;const seq=++serial;if(wanted==='none'){clear();document.body.dataset.fairyWings='none';return}
 loader.loadAsync('./characters/magic/'+models[wanted]+'?v=friendship-wings-1').then(g=>{
 if(closed||seq!==serial){disposeMesh(g.scene);return;}const left=g.scene.getObjectByName('Wing_L'),right=g.scene.getObjectByName('Wing_R');if(!spine||!left||!right){disposeMesh(g.scene);throw Error('Approved wing hinges missing');}
 const root=new T.Group();root.name='Fairy magic · '+wanted;root.scale.setScalar(WING_SCALE);root.add(g.scene);actor.add(root);clear();active={root,left,right,lq:left.quaternion.clone(),rq:right.quaternion.clone()};document.body.dataset.fairyWings=wanted;update();
 }).catch(e=>{if(closed||seq!==serial)return;console.warn('Fairy wings could not be loaded',e);clear();document.body.dataset.fairyWings='none';});
 }
 function update(){if(closed)return;const now=performance.now();if(now-stamp>500){stamp=now;sync()}if(!active||!spine)return;
 const {root,left,right,lq,rq}=active;actor.updateWorldMatrix(true,false);spine.getWorldPosition(world);root.position.copy(actor.worldToLocal(world));root.position.y+=.020;root.position.z-=.073;
 const flutter=Math.sin(now*.004)*.16;left.quaternion.copy(lq).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),flutter));right.quaternion.copy(rq).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-flutter));root.visible=actor.visible!==false;
 }
 document.addEventListener('sunpetal-magic-changed',sync);document.addEventListener('sunpetal-waygate-changed',sync);sync();
 return {update,dispose(){closed=true;serial++;clear();document.removeEventListener('sunpetal-magic-changed',sync);document.removeEventListener('sunpetal-waygate-changed',sync)}};
}
export function mountMysticGifts({aside,profile,notify=()=>{}}){
 const doc=aside.ownerDocument,section=doc.createElement('section');section.className='mystic-gifts';section.hidden=true;aside.querySelector('.sunpetal-quick-menu')?.after(section);
 function render(){section.replaceChildren();const h=doc.createElement('h3');h.textContent='Mystic gifts';const p=doc.createElement('p');section.append(h,p);if(!finaleRewardsUnlocked(profile())){p.textContent='Awaken all eight waygates and restore the Everlasting Bloom to reveal its gifts.';return}p.textContent='The Everlasting Bloom has awakened. Choose your fairy wings.';const options=doc.createElement('div');options.className='mystic-wing-choices';for(const [id,name] of Object.entries(WING_LOOKS)){const b=doc.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',String(readWingChoice(profile())===id));b.onclick=()=>{if(chooseWings(profile(),id)){document.dispatchEvent(new Event('sunpetal-magic-changed'));notify(id==='none'?'Wings tucked away':name+' equipped');render()}};options.append(b)}section.append(options);const m=doc.createElement('p');m.className='mystic-mermaid';m.textContent='✧ Mermaid magic awakened. A fitted mermaid form is not available yet.';section.append(m);}
 function show(){section.hidden=false;render();section.scrollIntoView({block:'start',behavior:'smooth'})}
 document.addEventListener('sunpetal-waygate-changed',()=>{if(!section.hidden)render()});return {section,show};
}
