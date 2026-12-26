import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import {walkable,extraObstacles,setResidentialGateFootprints,setResidentialFenceEnabled,HOME_FENCE_LINES,residentialGateBlocked} from './town-square-plan.mjs';
import {courtyardObstacles,courtyardBlocked,COURTYARD_BEDS,courtyardBedGeometry} from './home-gate-courtyard.mjs';
import {RESIDENT_PATHS} from './npc-roam-paths.mjs';
registerHooks({resolve(spec,ctx,next){return spec==='three'?{url:new URL('./vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(spec,ctx)}});
globalThis.self=globalThis;
globalThis.createImageBitmap=async blob=>{const a=new Uint8Array(await blob.arrayBuffer()),v=new DataView(a.buffer);if(a[0]===137&&a[1]===80)return {width:v.getUint32(16),height:v.getUint32(20),close(){}};throw Error('Unexpected texture header')};
const T=await import('./vendor/three.module.min.js'),{GLTFLoader}=await import('./vendor/three-addons/loaders/GLTFLoader.js');
test('real fence asset native sizes and continuous collision match gate',async()=>{
 const b=await readFile(new URL('./layout-assets/Floral_Home_Fence_Extension.glb',import.meta.url)),g=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene,bounds=new T.Box3().setFromObject(g),sz=bounds.getSize(new T.Vector3());
 assert.ok(sz.x>38&&sz.x<38.6);assert.ok(sz.y<1.3);assert.ok(bounds.min.z<-6&&bounds.max.z<.22);
 let tris=0;g.traverse(o=>{if(o.isMesh)tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});assert.equal(tris,58992);
 setResidentialGateFootprints([{minX:-3.58,maxX:-1.4103,minZ:-42.47,maxZ:-41.53},{minX:1.4103,maxX:3.58,minZ:-42.47,maxZ:-41.53}]);setResidentialFenceEnabled(true);
 for(const line of HOME_FENCE_LINES)for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i];for(let t=0;t<=1;t+=.05)assert.ok(residentialGateBlocked(a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t,.2))}
 for(const x of [-.9,0,.9])for(let z=-34;z>-50;z-=.1)assert.ok(walkable(x,z),'entrance blocked at '+x+','+z);
});
test('raised courtyard does not block gate, Clara, or other village resident patrols',()=>{
 extraObstacles.splice(0,extraObstacles.length,...courtyardObstacles());
 for(const bed of COURTYARD_BEDS){assert.ok(courtyardBlocked(bed.x,bed.z));assert.ok(!walkable(bed.x,bed.z));const geom=courtyardBedGeometry(bed);assert.ok(geom.grass.positions.length&&geom.curb.indices.length);}
 for(const x of [-.9,0,.9])for(let z=-34;z>-48;z-=.1)assert.ok(walkable(x,z));
 const village=['anwen','eira','sorrel','iona','willa','nyx','ava','daisy','clara','penny','workshop'];
 for(const id of village){const points=RESIDENT_PATHS[id];for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.08);for(let k=0;k<=n;k++){const t=k/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;assert.equal(courtyardBlocked(x,z,.25),false,id+' crosses flowerbed');assert.equal(residentialGateBlocked(x,z,.25),false,id+' crosses fence')}}}
 setResidentialFenceEnabled(false);setResidentialGateFootprints(null);extraObstacles.length=0;
});
