import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/three-addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/three-addons/libs/meshopt_decoder.module.js';
import {HUB,HUB_HEIGHTS} from './hub-layout.js';

export function hubY(lx,lz){
 const gx=T.MathUtils.clamp(lx-HUB.x0,0,HUB.nx-1.0001),gz=T.MathUtils.clamp(lz-HUB.z0,0,HUB.nz-1.0001);
 const i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j,at=(x,z)=>HUB_HEIGHTS[z*HUB.nx+x];
 const a=at(i,j),b=at(i+1,j),c=at(i,j+1),d=at(i+1,j+1);
 return fx>=fz?a+(b-a)*fx+(d-b)*fz:a+(d-c)*fx+(c-a)*fz;
}
export const plazaAssets=['./biome-gate-plaza-ground.glb','./biome-gate-plaza-scenery.glb'];
const gate={x:0,z:9.3};
export async function startPlaza({placeGate,markLoaded,markLost,terminate}){
 const stage=document.querySelector('#stage'),failure=document.querySelector('#failure'),stats=document.querySelector('#stats');
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,stencil:false,depth:true,powerPreference:'low-power',preserveDrawingBuffer:false});
 if(!gl)throw new Error('WebGL2 is unavailable');
 const renderer=new T.WebGLRenderer({canvas,context:gl});renderer.setPixelRatio(1);renderer.shadowMap.enabled=false;renderer.toneMapping=T.NoToneMapping;stage.prepend(canvas);
 const scene=new T.Scene();scene.background=new T.Color('#e4ede7');scene.fog=new T.Fog(scene.background,23,48);
 const camera=new T.PerspectiveCamera(50,1,.15,58);
 const light=new T.HemisphereLight('#fff4dc','#a2a5ab',1.86),sun=new T.DirectionalLight('#ffe9cf',1.36);
 sun.position.set(5,8,14);scene.add(light,sun);
 const ground=new T.PlaneGeometry(74,66,36,32);ground.rotateX(-Math.PI/2);
 const p=ground.attributes.position;
 const colors=[],a=new T.Color('#adbd86'),b=new T.Color('#739065'),c=new T.Color();
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i)+8;
   p.setY(i,hubY(x,z)-.055);
   c.copy(a).lerp(b,.32+.18*Math.sin(.47*x+.29*z)*Math.sin(.69*z));colors.push(c.r,c.g,c.b);
 }
 ground.translate(0,0,8);ground.computeVertexNormals();
 ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 scene.add(new T.Mesh(ground,new T.MeshBasicMaterial({vertexColors:true})));
 placeGate(scene,gate.x,hubY(gate.x,gate.z)+.036,gate.z);
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 let closed=false,dirty=true,first=true,id=0;
 function resize(){
   const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight),s=Math.min(1,960/w,720/h,Math.sqrt(420000/(w*h)));
   renderer.setSize(Math.max(1,w*s|0),Math.max(1,h*s|0),false);
   camera.aspect=w/h;camera.updateProjectionMatrix();
   camera.position.set(camera.aspect<.8?3.5:5.4,3.2,camera.aspect<.8?17.9:19.5);
   camera.lookAt(-.8,1.5,8.4);dirty=true;queue();
 }
 const ro=new ResizeObserver(resize);
 function pause(){cancelAnimationFrame(id);id=0}
 function queue(){if(!closed&&!document.hidden&&!id)id=requestAnimationFrame(draw)}
 function draw(){
   id=0;if(closed||!dirty)return;dirty=false;renderer.render(scene,camera);
   const {calls,triangles}=renderer.info.render;Object.assign(stats.dataset,{drawCalls:calls,triangles,textures:renderer.info.memory.textures});
   if(first){first=false;failure.hidden=true;markLoaded()}
 }
 function disposeScene(root){
   const geo=new Set(),materials=new Set(),textures=new Set();
   root.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m)});
   materials.forEach(m=>{for(const k of Object.keys(m))if(m[k]?.isTexture)textures.add(m[k]);m.dispose()});
   textures.forEach(t=>{t.image?.close?.();t.dispose()});geo.forEach(g=>g.dispose());
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else queue()});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(closed)return;pause();markLost();first=true;failure.hidden=false;failure.textContent='3D graphics stopped. Try reloading or use the 2D rink above.'});
 canvas.addEventListener('webglcontextrestored',()=>{if(!closed){dirty=true;queue()}});
 terminate(()=>{closed=true;pause();ro.disconnect();disposeScene(scene);scene.clear();renderer.dispose();renderer.forceContextLoss();canvas.remove()});
 await Promise.all(plazaAssets.map(async url=>{
   const g=await loader.loadAsync(url);if(closed){disposeScene(g.scene);return}scene.add(g.scene);
 }));
 if(!closed){ro.observe(stage);resize()}
 return {invalidate(){dirty=true;queue()}};
}
