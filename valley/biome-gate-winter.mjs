import * as T from './vendor/three.module.min.js';
import {makeFestivalRink,onRink} from './winter-rink.mjs';
import {FESTIVAL_TREE_AT} from './world-terrain.js';
import {createMountainZone,mountainBounds} from './mountain-zone.mjs';
import {mountainGate,mountainArrival,makeExplorer,updateExplorer,surfaceAt,locationLabel,nearSkate,onFestivalGate,rinkLaunch} from './mountain-movement.mjs';
export async function startRink({placeGate,markLoaded,markLost,terminate,setReturnAvailable}){
 const $=s=>document.querySelector(s),stage=$('#stage'),failure=$('#failure'),pad=$('#pad'),knob=$('#knob'),action=$('#brake'),stats=$('#stats');
 const nightBtn=$('#night'),reset=$('#reset'),skateBtn=$('#mountain-skate'),where=$('#mountain-where'),route=$('#mountain-route'),marker=$('#mountain-landmark');
 const waypoints=[['Festival Tree',FESTIVAL_TREE_AT.x+4.8,FESTIVAL_TREE_AT.z],['North Summit',-345,-162.5],['Riverbank',-327,-140],['Cocoa Chalet',-261,40],['Festival Trail',-224,57]];
 let waypoint=0;
 marker?.addEventListener('click',()=>{waypoint=(waypoint+1)%waypoints.length;marker.textContent='Trail marker: '+waypoints[waypoint][0]});
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,stencil:false,depth:true,preserveDrawingBuffer:false,powerPreference:'low-power'});
 if(!gl)throw Error('WebGL2 canvas unavailable');
 const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:false,powerPreference:'low-power'});renderer.setPixelRatio(1);renderer.shadowMap.enabled=false;renderer.toneMapping=T.NoToneMapping;stage.prepend(canvas);canvas.style.touchAction='none';
 const scene=new T.Scene(),day=new T.Color('#dcebf4'),nightSky=new T.Color('#253954');scene.background=day.clone();scene.fog=new T.Fog(scene.background,61,177);
 const camera=new T.PerspectiveCamera(54,1,.12,192),ambient=new T.HemisphereLight('#f0f9ff','#a1a9ba',2),sun=new T.DirectionalLight('#ffe9d7',1.3);
 sun.position.set(-9,14,7);scene.add(ambient,sun);
 const loadAbort=new AbortController();
 let mountain,rink,closed=false,raf=0,observer,loaded=false,night=false,pressId=null,actionId=null,viewId=null,joyX=0,joyZ=0,heading=0;
 let p=makeExplorer(),last=performance.now(),lastDraw=0,fps=0,count=0,ms=0,priorSurface;
 const keys=new Set(),handled=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','b','shift',' ','q','e']);
 function leave(){keys.clear();releasePad();actionId=viewId=null}
 function pause(){cancelAnimationFrame(raf);raf=0;leave()}
 terminate(()=>{
   closed=true;loadAbort.abort();pause();observer?.disconnect();mountain?.dispose();mountain=null;rink=null;
   const geometries=new Set(),materials=new Set();
   scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m)});
   geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());scene.clear();
   renderer.dispose();renderer.forceContextLoss();canvas.remove();
 });
 mountain=await createMountainZone(T,scene,{isNight:false,signal:loadAbort.signal});
 if(closed){mountain.dispose();return}
 if(!mountain.walkable(mountainArrival.x,mountainArrival.z))throw Error('Mountain gate spawn is outside walkable terrain');
 rink=makeFestivalRink(scene,{x:0,z:0},mountain.groundAt);rink.setNight(0);
 placeGate(scene,mountainGate.x,surfaceAt(mountain,mountainGate.x,mountainGate.z)+.018,mountainGate.z);
 const player=new T.Group();scene.add(player);
 const make=(g,c,x,y,z)=>{const m=new T.Mesh(g,new T.MeshBasicMaterial({color:c}));m.position.set(x,y,z);player.add(m);return m};
 make(new T.CylinderGeometry(.23,.29,.5,8),'#a74268',0,.74,0);make(new T.SphereGeometry(.21,10,7),'#78503c',0,1.13,0);
 make(new T.SphereGeometry(.23,10,5,0,Math.PI*2,0,Math.PI*.58),'#ffe4a4',0,1.19,0);
 const legs=[make(new T.BoxGeometry(.13,.36,.16),'#414767',-.13,.31,0),make(new T.BoxGeometry(.13,.36,.16),'#414767',.13,.31,0)];
 const runners=[make(new T.BoxGeometry(.13,.056,.34),'#effbff',-.13,.075,0),make(new T.BoxGeometry(.13,.056,.34),'#effbff',.13,.075,0)];
 const contact=new T.Mesh(new T.CircleGeometry(.42,16),new T.MeshBasicMaterial({color:'#22385f',transparent:true,opacity:.24,depthWrite:false}));
 contact.rotation.x=-Math.PI/2;scene.add(contact);
 function resize(){
   const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight),s=Math.min(1,960/w,720/h,Math.sqrt(420000/(w*h)));
   renderer.setSize(Math.max(1,Math.floor(w*s)),Math.max(1,Math.floor(h*s)),false);camera.aspect=w/h;camera.updateProjectionMatrix();
 }
 observer=new ResizeObserver(resize);observer.observe(stage);resize();
 function releasePad(){pressId=null;joyX=joyZ=0;knob.style.transform=''}
 function padMove(e){if(e.pointerId!==pressId)return;const b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2,m=Math.max(36,Math.hypot(x,z));joyX=x/m;joyZ=z/m;knob.style.transform='translate('+joyX*31+'px,'+joyZ*31+'px)'}
 pad.addEventListener('pointerdown',e=>{if(pressId!==null)return;pressId=e.pointerId;pad.setPointerCapture(e.pointerId);padMove(e)});
 pad.addEventListener('pointermove',padMove);action.addEventListener('pointerdown',e=>{actionId=e.pointerId;action.setPointerCapture(e.pointerId)});
 let lastX=0;canvas.addEventListener('pointerdown',e=>{if(viewId!==null)return;viewId=e.pointerId;lastX=e.clientX;canvas.setPointerCapture(viewId)});
 canvas.addEventListener('pointermove',e=>{if(viewId!==e.pointerId)return;heading-=(e.clientX-lastX)*.009;lastX=e.clientX});
 for(const evt of ['pointerup','pointercancel','lostpointercapture']){
   pad.addEventListener(evt,e=>{if(e.pointerId===pressId)releasePad()});action.addEventListener(evt,e=>{if(e.pointerId===actionId)actionId=null});
   canvas.addEventListener(evt,e=>{if(e.pointerId===viewId)viewId=null});
 }
 addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(handled.has(k)&&!(k===' '&&e.target instanceof HTMLButtonElement)){keys.add(k);e.preventDefault()}});
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',leave);
 function resetView(at){p=at;heading=0;priorSurface=undefined;leave()}
 reset.addEventListener('click',()=>resetView(makeExplorer()));
 skateBtn?.addEventListener('click',()=>{if(nearSkate(p.x,p.z))resetView(rinkLaunch())});
 nightBtn.addEventListener('click',e=>{night=!night;e.currentTarget.setAttribute('aria-pressed',String(night));scene.background.copy(night?nightSky:day);scene.fog.color.copy(scene.background);rink.setNight(Number(night));mountain.setNight(night);ambient.intensity=night?.88:2;sun.intensity=night?.45:1.3;sun.color.set(night?'#a5c7ff':'#ffe9d7')});
 function pointTo(label,x,z){
   const dist=Math.hypot(x-p.x,z-p.z),angle=Math.atan2(x-p.x,p.z-z)+heading;
   return label+' '+Math.round(dist)+' m '+['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle/(Math.PI/4))%8+8)%8];
 }
 function tick(now){
   if(closed||document.hidden){raf=0;return}raf=requestAnimationFrame(tick);if(now-lastDraw<32)return;
   const dt=Math.min(.08,(now-last)/1000);lastDraw=now;count++;ms+=Math.min(now-last,1000);last=now;
   if(keys.has('q'))heading+=dt*1.7;if(keys.has('e'))heading-=dt*1.7;
   const u=joyX+Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),v=joyZ+Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
   const c=Math.cos(heading),s=Math.sin(heading),held=actionId!==null||keys.has('b')||keys.has(' ')||keys.has('shift');
   updateExplorer(p,mountain,u*c+v*s,v*c-u*s,held,dt);mountain.updatePlayer?.(p.x,p.z);
   const skating=onRink(p.x,p.z),speed=Math.hypot(p.vx,p.vz),y=surfaceAt(mountain,p.x,p.z);
   priorSurface=priorSurface===undefined?y:T.MathUtils.lerp(priorSurface,y,1-Math.exp(-dt*10));
   player.position.set(p.x,y+.047,p.z);player.rotation.y=p.yaw;contact.position.set(p.x,y+.032,p.z);contact.visible=skating;
   for(let j=0;j<2;j++){const step=Math.sin(now*.008+j*Math.PI)*speed*(skating?.034:.06);legs[j].position.z=step;runners[j].position.z=step}
   const narrow=camera.aspect<.8?1.18:1,back=(skating?14.3:11.6)*narrow,cameraX=p.x+s*back,cameraZ=p.z+c*back;
   const cameraY=Math.max(priorSurface+(skating?8.4:7.7)*narrow,mountain.groundAt(cameraX,cameraZ)+2.1);
   camera.position.set(cameraX,cameraY,cameraZ);camera.lookAt(p.x-s*2.25,priorSurface+.55,p.z-c*2.25);renderer.render(scene,camera);
   if(!loaded){loaded=true;failure.hidden=true;markLoaded()}
   const nearGate=onFestivalGate(p.x,p.z);setReturnAvailable?.(nearGate);if(skateBtn)skateBtn.hidden=!nearSkate(p.x,p.z);
   const actionText=skating?'Hold to brake':'Hold to sprint';if(action.textContent!==actionText)action.textContent=actionText;
   if(ms>=320||!stats.dataset.x){
     fps=Math.round(count*1000/Math.max(ms,1));ms=0;count=0;const v=renderer.info;
     Object.assign(stats.dataset,{x:p.x.toFixed(2),z:p.z.toFixed(2),y:y.toFixed(2),activity:skating?'skate':'walk',speed:speed.toFixed(2),nearGate:String(nearGate),drawCalls:v.render.calls,triangles:v.render.triangles,textures:v.memory.textures,zoneWidth:mountainBounds.maxX-mountainBounds.minX,zoneDepth:mountainBounds.maxZ-mountainBounds.minZ,landmark:waypoints[waypoint][0],landmarkX:waypoints[waypoint][1],landmarkZ:waypoints[waypoint][2]});
     stats.value=(skating?(held?'Braking':'Skating'):'Mountain trail')+' · '+speed.toFixed(1)+' m/s · '+fps+' FPS';
     if(where)where.textContent=locationLabel(p.x,p.z);
     if(route)route.textContent=(nearGate?'Frosted gate nearby':pointTo('Gate',mountainGate.x,mountainGate.z))+' · '+pointTo(...waypoints[waypoint]);
   }
 }
 function resume(){if(raf||closed||document.hidden)return;last=performance.now();lastDraw=0;raf=requestAnimationFrame(tick)}
 document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(closed)return;pause();loaded=false;markLost();failure.hidden=false;failure.textContent='3D graphics stopped. Reload this test or use the 2D rink above.'});
 canvas.addEventListener('webglcontextrestored',resume);resume();
}
