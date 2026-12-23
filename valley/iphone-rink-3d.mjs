import * as T from './vendor/three.module.min.js';
import {makeFestivalRink,iceAcceleration,rinkArrival,onRink} from './winter-rink.mjs';
import {FESTIVAL_POND as P,worldGround} from './world-terrain.js';

const clamp=T.MathUtils.clamp;
export const makeSkater=()=>({x:rinkArrival.x,z:rinkArrival.z,vx:0,vz:0});
export function stepSkater(s,x,z,braking,dt){
  if(braking)x=z=0;
  const magnitude=Math.hypot(x,z)||1,pace=Math.min(1,magnitude);
  const response=1-Math.exp(-dt*iceAcceleration(x||z,braking));
  s.vx+=(5.1*x*pace/magnitude-s.vx)*response;
  s.vz+=(5.1*z*pace/magnitude-s.vz)*response;
  const nx=s.x+s.vx*dt,nz=s.z+s.vz*dt;
  if(onRink(nx,nz)){s.x=nx;s.z=nz}
  else{
    // Keep this comparison on the ice, unlike the full world: preserve tangential drift along the rim.
    const radius=Math.hypot((nx-P.x)/P.rx,(nz-P.z)/P.rz),edge=.968;
    s.x=P.x+(nx-P.x)*edge/radius;s.z=P.z+(nz-P.z)*edge/radius;
    const gx=(s.x-P.x)/(P.rx**2),gz=(s.z-P.z)/(P.rz**2),d=Math.hypot(gx,gz);
    const outward=Math.max(0,(s.vx*gx+s.vz*gz)/d);s.vx-=outward*gx/d;s.vz-=outward*gz/d;
  }
  return s;
}
export const fitPixels=(w,h)=>{const s=Math.min(1,960/w,720/h,Math.sqrt(420000/(w*h)));return [Math.max(1,Math.floor(w*s)),Math.max(1,Math.floor(h*s))];};

export function startRink(){
 const $=s=>document.querySelector(s),stage=$('#stage'),failure=$('#failure'),pad=$('#pad'),knob=$('#knob'),brake=$('#brake'),stats=$('#stats');
 const canvas=document.createElement('canvas');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
 if(!gl)throw new Error('WebGL2 canvas unavailable');
 const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:false,powerPreference:'low-power'});
 renderer.setPixelRatio(1);renderer.toneMapping=T.NoToneMapping;renderer.shadowMap.enabled=false;stage.prepend(canvas);
 const scene=new T.Scene();const day=new T.Color('#dcecf4'),nightColor=new T.Color('#14253c');
 scene.background=day.clone();scene.fog=new T.Fog(scene.background,31,77);
 const camera=new T.PerspectiveCamera(54,1,.1,82);
 const ambient=new T.HemisphereLight('#f3fbff','#9faac2',2.05),sun=new T.DirectionalLight('#ffe8ce',1.32);sun.position.set(-9,14,7);scene.add(ambient,sun);
 const groundGeo=new T.PlaneGeometry(70,92,34,44);groundGeo.rotateX(-Math.PI/2);
 const pos=groundGeo.attributes.position,snowRgb=[],snowA=new T.Color('#e6f1f6'),snowB=new T.Color('#b6cbdc'),snow=snowA.clone();
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i)+P.x,z=pos.getZ(i)+P.z,y=worldGround(x,z);
   pos.setY(i,y);const shape=.18+.12*Math.sin(.7*x)*Math.sin(.31*z)+.19*Math.sin(.19*x+.32*z);
   snow.copy(snowA).lerp(snowB,shape);snowRgb.push(snow.r,snow.g,snow.b);
 }
 groundGeo.translate(P.x,0,P.z);groundGeo.computeVertexNormals();
 groundGeo.setAttribute('color',new T.Float32BufferAttribute(snowRgb,3));
 scene.add(new T.Mesh(groundGeo,new T.MeshBasicMaterial({vertexColors:true})));
 const rink=makeFestivalRink(scene,{x:0,z:0},worldGround);rink.setNight(0);
 // A single batch of lane-side evergreen silhouettes; no files or textures.
 const pines=new T.InstancedMesh(new T.ConeGeometry(1.35,4.25,6),new T.MeshBasicMaterial({color:'#638c8a'}),27),obj=new T.Object3D();
 let i=0;for(const side of [-1,1])for(let n=0;n<13;n++){
   const x=P.x+side*(17+3.1*Math.sin(n*1.4)),z=P.z-30+n*5.25,y=worldGround(x,z),s=.72+.48*(Math.sin(n*1.9+side)+1)/2;
   obj.position.set(x,y+1.8*s,z);obj.scale.setScalar(s);obj.rotation.y=n*.7;obj.updateMatrix();pines.setMatrixAt(i++,obj.matrix);
 }
 obj.position.set(P.x-2,worldGround(P.x-2,P.z-27)+3.1,P.z-27);obj.scale.setScalar(1.55);obj.updateMatrix();pines.setMatrixAt(i,obj.matrix);pines.computeBoundingSphere();scene.add(pines);
 // A tiny proxy skater instead of loading costumes, hair, animations or avatars.
 const skater=new T.Group();scene.add(skater);
 const mesh=(geometry,color,x,y,z)=>{const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color}));m.position.set(x,y,z);skater.add(m);return m;};
 mesh(new T.CylinderGeometry(.23,.29,.50,8),'#a74268',0,.74,0);
 mesh(new T.SphereGeometry(.21,10,7),'#78503c',0,1.13,0);
 mesh(new T.SphereGeometry(.23,10,5,0,Math.PI*2,0,Math.PI*.58),'#ffe4a4',0,1.19,0);
 const legs=[mesh(new T.BoxGeometry(.13,.36,.16),'#414767',-.13,.31,0),mesh(new T.BoxGeometry(.13,.36,.16),'#414767',.13,.31,0)];
 const runners=[mesh(new T.BoxGeometry(.13,.056,.34),'#effbff',-.13,.075,0),mesh(new T.BoxGeometry(.13,.056,.34),'#effbff',.13,.075,0)];
 const contact=new T.Mesh(new T.CircleGeometry(.42,16),new T.MeshBasicMaterial({color:'#22385f',transparent:true,opacity:.24,depthWrite:false}));contact.rotation.x=-Math.PI/2;scene.add(contact);
 let state=makeSkater(),night=false,moving=true,last=performance.now(),frameCount=0,ms=0,latestFps=0,id=0,pressId=null,brakeId=null,joyX=0,joyZ=0;
 const keys=new Set(),handled=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','b',' ']);
 function stopInput(){keys.clear();releasePad();brakeId=null}
 function releasePad(){pressId=null;joyX=joyZ=0;knob.style.transform=''}
 function padMove(e){if(e.pointerId!==pressId)return;const b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2,m=Math.max(36,Math.hypot(x,z));joyX=x/m;joyZ=z/m;knob.style.transform='translate('+joyX*31+'px,'+joyZ*31+'px)'}
 pad.addEventListener('pointerdown',e=>{if(pressId!==null)return;pressId=e.pointerId;pad.setPointerCapture(e.pointerId);padMove(e)});
 pad.addEventListener('pointermove',padMove);
 for(const change of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(change,e=>{if(e.pointerId===pressId)releasePad()});
 brake.addEventListener('pointerdown',e=>{brakeId=e.pointerId;brake.setPointerCapture(e.pointerId)});
 for(const change of ['pointerup','pointercancel','lostpointercapture'])brake.addEventListener(change,e=>{if(e.pointerId===brakeId)brakeId=null});
 addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(handled.has(k)&&!(k===' '&&e.target instanceof HTMLButtonElement)){keys.add(k);e.preventDefault()}});
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',stopInput);
 function updateScreen(){
   const width=Math.max(1,stage.clientWidth),height=Math.max(1,stage.clientHeight);
   renderer.setSize(...fitPixels(width,height),false);camera.aspect=width/height;camera.updateProjectionMatrix();
 }
 new ResizeObserver(updateScreen).observe(stage);updateScreen();
 $('#night').addEventListener('click',e=>{
   night=!night;e.currentTarget.setAttribute('aria-pressed',String(night));scene.background.copy(night?nightColor:day);scene.fog.color.copy(scene.background);
   rink.setNight(Number(night));ambient.intensity=night?.67:2.05;sun.intensity=night?.54:1.32;sun.color.set(night?'#a5cbff':'#ffe8ce');
 });
 $('#reset').addEventListener('click',()=>{state=makeSkater();stopInput()});
 let lastDraw=0;
 function tick(now){
   const elapsed=now-lastDraw;
   // Limit high-refresh hardware to roughly 30 draws per second; stop entirely when the tab is hidden.
   id=requestAnimationFrame(tick);if(elapsed<32)return;lastDraw=now;
   const dt=Math.min(.060,(now-last)/1000);frameCount++;ms+=Math.min(now-last,2000);last=now;
   const braking=brakeId!==null||keys.has('b')||keys.has(' ');
   const x=joyX+Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
   const z=joyZ+Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
   stepSkater(state,x,z,braking,dt);
   const speed=Math.hypot(state.vx,state.vz);
   skater.position.set(state.x,P.ice+.035,state.z);contact.position.set(state.x,P.ice+.028,state.z);
   if(speed>.08)skater.rotation.y=Math.atan2(state.vx,state.vz);
   for(let j=0;j<2;j++){const stride=Math.sin(now*.007+j*Math.PI)*speed*.034;legs[j].position.z=stride;runners[j].position.z=stride}
   const zoom=camera.aspect<.8?1.32:1;
   camera.position.set(state.x,P.ice+8.4*zoom,state.z+14.3*zoom);camera.lookAt(state.x,P.ice+.4,state.z-2.2);
   renderer.render(scene,camera);
   if(!failure.hidden)failure.hidden=true;
   if(ms>=600){latestFps=Math.round(frameCount*1000/ms);ms=0;frameCount=0}
   const status=braking?'Braking':speed>.12?'Gliding':'Ready';
   stats.value=status+' · '+speed.toFixed(1)+' m/s'+(latestFps?' · '+latestFps+' FPS':'');
   stats.dataset.drawCalls=renderer.info.render.calls;stats.dataset.triangles=renderer.info.render.triangles;stats.dataset.textures=renderer.info.memory.textures;
 }
 function pause(){if(!moving)return;moving=false;cancelAnimationFrame(id);stopInput()}
 function resume(){if(moving)return;moving=true;last=performance.now();lastDraw=0;id=requestAnimationFrame(tick)}
 document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();failure.hidden=false;failure.textContent='3D graphics stopped. Use the 2D fallback above.';stats.value='Graphics stopped'});
 canvas.addEventListener('webglcontextrestored',()=>{if(!document.hidden)resume()});
 addEventListener('pagehide',pause);addEventListener('pageshow',()=>{if(!document.hidden)resume()});
 id=requestAnimationFrame(tick);
}
