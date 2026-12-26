import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import {walkable,setResidentialGateFootprints,residentialGateBlocked,setRearNeighborhood,residentialWorldMinZ} from './town-square-plan.mjs';
registerHooks({resolve(spec,ctx,next){return spec==='three'?{url:new URL('./vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(spec,ctx)}});
globalThis.self=globalThis;
globalThis.createImageBitmap=async blob=>{const b=new Uint8Array(await blob.arrayBuffer());if(b[0]===137&&b[1]===80){const v=new DataView(b.buffer);return {width:v.getUint32(16),height:v.getUint32(20),close(){}}}throw new Error('Unexpected texture format')};
const T=await import('./vendor/three.module.min.js');
const {GLTFLoader}=await import('./vendor/three-addons/loaders/GLTFLoader.js');
test('exact batched gate GLB, native frame and pedestrian clearance',async()=>{
 const b=await readFile(new URL('./layout-assets/Floral_Home_Gate_V3.glb',import.meta.url));const model=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;model.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(model),size=bb.getSize(new T.Vector3());
 console.log("GATE SIZE",size.toArray(),bb.min.toArray(),bb.max.toArray());assert.ok(size.x>7.12&&size.x<7.15);assert.ok(size.y>3.94&&size.y<4.01);assert.ok(size.z<.9);const left=model.getObjectByName('LightAnchor_L'),right=model.getObjectByName('LightAnchor_R');assert.ok(left&&right);const v=left.getWorldPosition(new T.Vector3());assert.ok(Math.abs(v.x+2.23)<.01&&Math.abs(v.y-1.81)<.01);
 let tris=0,meshes=0;model.traverse(o=>{if(o.isMesh){meshes++;tris+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3}});assert.equal(tris,67692);assert.ok(meshes<=32);
 setResidentialGateFootprints([{minX:-3.58,maxX:-1.4103,minZ:-42.47,maxZ:-41.54},{minX:1.4103,maxX:3.58,minZ:-42.47,maxZ:-41.54}]);
 // Real player movement samples axis-by-axis steps across the gate and perimeter.
 for(const x of [0,-.9,.9]){let z=-39;while(z>-50){const n=z-.10;assert.ok(walkable(x,n),`blocked at ${x},${n}`);z=n}}
 for(const x of [-3,-2,-1.4,1.4,2,3])assert.equal(walkable(x,-42),false);
 assert.equal(residentialGateBlocked(3.2,-42,.5),true);
 assert.equal(walkable(0,44),true);assert.equal(walkable(2,44),false);
 setResidentialGateFootprints(null);assert.equal(walkable(1.2,-42),false);
});
test('rear bounds open only when neighborhood successfully mounts, private lots remain untouched',()=>{
 assert.equal(residentialWorldMinZ(),-74);assert.equal(walkable(0,-75),false);
 setRearNeighborhood([{minX:-10,maxX:-3,minZ:-85,maxZ:-79}],-108);
 assert.equal(walkable(0,-100),true);assert.equal(walkable(-5,-82),false);assert.equal(walkable(0,-109),false);
 assert.equal(walkable(0,-73),true);setRearNeighborhood([],-74);
});
