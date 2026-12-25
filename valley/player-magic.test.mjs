import assert from 'node:assert/strict';
import fs from 'node:fs';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,next){if(s==='three')return {url:new URL('./vendor/three.module.min.js',import.meta.url).href,shortCircuit:true};return next(s,c)}});
globalThis.self=globalThis;
// Node has no browser bitmap decoder; inspect embedded image headers for the GLTF loader.
globalThis.createImageBitmap=async blob=>{
 const b=new Uint8Array(await blob.arrayBuffer()),v=new DataView(b.buffer);
 if(b[0]===137&&b[1]===80)return {width:v.getUint32(16),height:v.getUint32(20),close(){}};
 if(b[0]===255&&b[1]===216){let i=2;while(i<b.length){while(b[i]===255)i++;const m=b[i++];if(m===216||m===217)continue;const len=v.getUint16(i);if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(m))return {height:v.getUint16(i+3),width:v.getUint16(i+5),close(){}};i+=len}}
 throw Error('Invalid image header');
};
const T=await import('./vendor/three.module.min.js');
const {GLTFLoader}=await import('./vendor/three-addons/loaders/GLTFLoader.js');
const {preparePlazaAvatar}=await import('./plaza-wardrobe.mjs');
const {MAGIC_KEY,WING_LOOKS,WING_SCALE,chooseWings,readWingChoice,mountPlayerMagic}=await import('./player-magic.mjs');
const {WAYGATE_KEY,WAYGATE_QUESTS}=await import('./waygate-quests.mjs');
const keys=new Map();globalThis.localStorage={getItem:k=>keys.get(k)??null,setItem:(k,v)=>keys.set(k,String(v)),removeItem:k=>keys.delete(k)};
globalThis.document=new EventTarget();document.body={dataset:{}};
const unlock=()=>({quests:Object.fromEntries(WAYGATE_QUESTS.map(q=>[q.id,{stage:'complete'}])),finale:'complete'});
assert(!chooseWings('joy','blossom'));assert.equal(readWingChoice('joy'),'none');
localStorage.setItem(WAYGATE_KEY,JSON.stringify({joy:unlock()}));
localStorage.setItem(MAGIC_KEY,JSON.stringify({joy:'light',taylor:'dark'}));
assert.equal(readWingChoice('joy'),'blossom');assert.equal(readWingChoice('taylor'),'none');
localStorage.setItem(WAYGATE_KEY,JSON.stringify({joy:unlock(),taylor:unlock()}));
assert.equal(readWingChoice('taylor'),'moonlit-lotus');assert(!chooseWings('joy','light'));
assert.equal(WING_SCALE,.616);
const load=async path=>{
 const bytes=fs.readFileSync(new URL(path.split('?')[0],import.meta.url));
 return new Promise((res,rej)=>new GLTFLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'',res,rej));
};
const wait=async id=>{const deadline=Date.now()+8000;while(document.body.dataset.fairyWings!==id&&Date.now()<deadline)await new Promise(r=>setTimeout(r,25));assert.equal(document.body.dataset.fairyWings,id)};
for(const [person,look] of [['joy','plaza_joy_peony_festival'],['taylor','plaza_taylor_midnight_lotus']]){
 const avatar=await preparePlazaAvatar(load,look),actor=new T.Group();actor.add(avatar.pivot);
 chooseWings(person,'none');const mount=mountPlayerMagic({T,loader:{loadAsync:load},avatar,actor,profile:()=>person});
 for(const id of Object.keys(WING_LOOKS).filter(k=>k!=='none')){
  assert(chooseWings(person,id));document.dispatchEvent(new Event('sunpetal-magic-changed'));await wait(id);mount.update();
  const wing=actor.children.find(o=>o.name==='Fairy magic · '+id);assert(wing);assert.equal(wing.scale.x,.616);
  assert.equal(actor.children.filter(o=>o.name.startsWith('Fairy magic')).length,1);
  const spine=avatar.pivot.getObjectByName('Spine2')||avatar.pivot.getObjectByName('Spine1');const pos=actor.worldToLocal(spine.getWorldPosition(new T.Vector3()));pos.y+=.020;pos.z-=.073;assert(pos.distanceTo(wing.position)<.001);
  const l=wing.getObjectByName('Wing_L'),r=wing.getObjectByName('Wing_R');assert(l&&r);
  const size=new T.Box3().setFromObject(wing,true).getSize(new T.Vector3());assert(size.x>.55&&size.x<.8);
  const initial=l.quaternion.clone();await new Promise(r=>setTimeout(r,100));mount.update();assert(initial.angleTo(l.quaternion)>0.001);
  assert(wing.getObjectByName('Wing_Center'));
  console.log(person,id,'scale',wing.scale.x,'span',size.x.toFixed(3));
 }
 assert(chooseWings(person,'none'));document.dispatchEvent(new Event('sunpetal-magic-changed'));await wait('none');assert.equal(actor.children.length,1);mount.dispose();
}
assert.equal(readWingChoice('joy'),'none');assert.equal(readWingChoice('taylor'),'none');
console.log('PASS all four approved actual GLBs on both real avatar rigs, migration, gate restriction, switching, hinge animation');
// Exercise the actual Mystic Gifts menu as the player uses it.
const {mountMysticGifts}=await import('./player-magic.mjs');
class Elem{
 constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.ownerDocument=document;this.hidden=false;}
 append(...els){this.children.push(...els)} replaceChildren(...els){this.children=els} after(el){this.parent.append(el)}
 setAttribute(k,v){this.attrs[k]=v} scrollIntoView(){}
 querySelector(selector){return this.children.find(x=>'.'+x.className===selector)}
}
document.createElement=tag=>new Elem(tag);
const aside=new Elem('aside'),quick=new Elem('div');quick.className='sunpetal-quick-menu';quick.parent=aside;aside.append(quick);let who='joy';const notices=[];
const menu=mountMysticGifts({aside,profile:()=>who,notify:t=>notices.push(t)});menu.show();
const buttons=()=>menu.section.children.find(x=>x.className==='mystic-wing-choices')?.children??[];
assert.equal(buttons().length,5);assert.deepEqual(buttons().map(x=>x.textContent),Object.values(WING_LOOKS));buttons().find(x=>x.textContent==='Starlight').onclick();
assert.equal(readWingChoice('joy'),'starlight');assert.equal(readWingChoice('taylor'),'none');assert.equal(buttons().find(x=>x.textContent==='Starlight').attrs['aria-pressed'],'true');
who='taylor';menu.show();buttons().find(x=>x.textContent==='Dewdrop Garden').onclick();assert.equal(readWingChoice('taylor'),'dewdrop-garden');assert.equal(readWingChoice('joy'),'starlight');
localStorage.setItem(WAYGATE_KEY,JSON.stringify({joy:unlock()}));menu.show();assert.equal(buttons().length,0);
console.log('PASS actual menu choices, saved selection and locked reward');
