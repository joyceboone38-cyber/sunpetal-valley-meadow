import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {registerHooks} from 'node:module';
registerHooks({resolve(specifier,context,next){return specifier==='three'?{url:new URL('./vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(specifier,context)}});
globalThis.self=globalThis;
globalThis.createImageBitmap=async blob=>{const b=new Uint8Array(await blob.arrayBuffer()),v=new DataView(b.buffer);if(b[0]===137&&b[1]===80)return {width:v.getUint32(16),height:v.getUint32(20),close(){}};if(b[0]===255&&b[1]===216){let i=2;while(i+9<b.length){if(b[i]!==255){i++;continue}while(b[i]===255)i++;const marker=b[i++];if(marker===216||marker===217)continue;const len=v.getUint16(i);if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker))return{width:v.getUint16(i+5),height:v.getUint16(i+3),close(){}};i+=len;}}throw Error('Unknown texture header')};
const T=await import('./vendor/three.module.min.js');
const {GLTFLoader}=await import('./vendor/three-addons/loaders/GLTFLoader.js');
const {createSeedlight}=await import('./seedlight-guide.mjs');
const {guidePointAlong,clearGuideLeg}=await import('./seedlight-navigation.mjs');
const {walkable}=await import('./town-square-plan.mjs');
test('approved real GLB guides a simulated player using the actual town collision plan',async()=>{
 const bytes=await readFile(new URL('./characters/guide/Seedlight_Blossom_V2.glb',import.meta.url));
 const model=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const scene=new T.Scene(),actor=new T.Group(),camera=new T.PerspectiveCamera(45,1,.1,100);actor.position.set(0,.13,8);camera.position.set(3,4,12);camera.lookAt(actor.position);
 let goal={key:'daisy',label:'Meet Daisy',arrive:'Talk to Daisy',point:{x:0,z:-8},reach:1.4},pause=false;
 const guide=await createSeedlight({T,scene,loader:{loadAsync:async()=>model},goalProvider:()=>goal,walk:walkable,ground:()=>.13,paused:()=>pause});
 assert.ok(guide.clipDuration>3.9&&guide.clipDuration<4.1);assert.equal(guide.redesigned,true);assert.ok(Math.abs(guide.visualHeight-.42)<1e-8);let wings=[],skin=null,bones=0,triangles=0;guide.anchor.traverse(o=>{if(o.name==='Seedlight • luminous petal wing')wings.push(o);if(o.isSkinnedMesh){skin=o;triangles+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;}if(o.isBone)bones++;});assert.equal(wings.length,0);assert.equal(bones,8);assert.equal(triangles,35000);assert.ok(skin);
 guide.update(.016,actor,camera,true);assert.equal(guide.status.mode,'leading');assert.ok(guide.anchor.visible);
 assert.ok(Math.hypot(guide.anchor.position.x-actor.position.x,guide.anchor.position.z-actor.position.z)<3);
 let frames=0,old=actor.position.clone();
 while(guide.status.mode==='leading'&&frames++<1200){
  const route=guide.status.route,p=guidePointAlong(route,Math.min(.95,Math.hypot(actor.position.x-route[0].x,actor.position.z-route[0].z)+.17));if(p&&clearGuideLeg(actor.position,p,walkable)){actor.position.x=p.x;actor.position.z=p.z;}
  guide.update(.06,actor,camera,true);
  assert.ok(walkable(actor.position.x,actor.position.z));
  assert.ok(Math.hypot(guide.anchor.position.x-actor.position.x,guide.anchor.position.z-actor.position.z)<5.2);
  if(frames%20===0)old.copy(actor.position);
 }
 assert.ok(frames<1200,'guide stalled');assert.equal(guide.status.mode,'arrived');assert.ok(Math.hypot(actor.position.x-goal.point.x,actor.position.z-goal.point.z)<=goal.reach);
 goal={key:'relic',label:'Relic',arrive:'Discover the relic',point:{x:5.75,z:5.75},reach:.4};
 for(let i=0;i<16;i++)guide.update(.06,actor,camera,true);assert.equal(guide.status.label,'Relic');assert.equal(guide.status.mode,'leading');
 pause=true;guide.update(.06,actor,camera,true);assert.equal(guide.status.mode,'companion');assert.equal(scene.getObjectByName('Seedlight • golden trail').visible,false);
 guide.update(.06,actor,camera,false);assert.equal(guide.anchor.visible,false);
});

test('original approved guide as fallback if the new asset is unavailable',async()=>{
 const bytes=await readFile(new URL('./characters/guide/Seedlight.glb',import.meta.url));
 const orig=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const scene=new T.Scene(),guide=await createSeedlight({T,scene,loader:{loadAsync:async url=>{if(url.includes('Blossom_V2'))throw Error('test fallback');return orig;}}});
 assert.equal(guide.redesigned,false);assert.ok(Math.abs(guide.visualHeight-.60)<1e-8);let wings=0;guide.anchor.traverse(o=>{if(o.name==='Seedlight • luminous petal wing')wings++});assert.equal(wings,4);assert.ok(guide.clipDuration>3.9);
});
