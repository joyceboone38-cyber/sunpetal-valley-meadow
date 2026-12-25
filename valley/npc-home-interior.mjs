import {mountPlayerMagic} from './player-magic.mjs?v=friendship-wings-1';
import {mountCooking} from './cooking-gameplay.mjs?v=friendship-wings-1';
import {recordJourney} from './adventure-journey.mjs?v=friendship-wings-1';
import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/three-addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/three-addons/libs/meshopt_decoder.module.js';
import {NPC_HOME_BY_ID,NPC_HOME_FLOORS,roomWalkable,stairHeight} from './npc-homes-data.mjs';
import {batchHomeMeshes,npcHomeReturnURL} from './npc-homes-runtime.mjs';
import {preparePlazaAvatar} from './plaza-wardrobe.mjs?v=relaxed-idles-1';
import {readTravelState} from './world-travel.mjs';
import {restoreTravelSession} from './save-system.mjs?v=coop-1';
import {mountMobileJoystick} from './mobile-joystick.mjs';
import {avatarZoomMin,createSmoothZoom,bindCameraGestures} from './camera-gestures.mjs?v=1';
const $=s=>document.querySelector(s),stage=$('#stage'),loading=$('#loading');
const params=new URL(location.href).searchParams,id=params.get('home'),home=NPC_HOME_BY_ID[id],owner=['joy','tay'].includes(params.get('owner'))?params.get('owner'):null;
const outside=()=>owner?'./town-square.html?homeReturn='+owner+'&v=friendship-wings-1':npcHomeReturnURL(home);
if(!home){loading.textContent='Unknown resident home. Return outside.';throw Error('Unknown NPC home')}
restoreTravelSession();$('#title').textContent=owner?(owner==='joy'?'Joy':'Taylor')+'’s '+home.name:home.name;$('#return').href=outside();
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.05,60),renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;stage.prepend(renderer.domElement);scene.background=new T.Color('#d6d5c9');
const ambient=new T.HemisphereLight('#fff3e0','#a8b4a0',2.2),sun=new T.DirectionalLight('#ffefd7',2.0);sun.position.set(-5,9,6);scene.add(ambient,sun);
let floor=1,meta=null,room=null,avatar=null,actor=new T.Group(),cookingActive=false,ready=false,updating=false,showWalls=false,anim='Idle',last=performance.now(),lastSize='',moving=false;scene.add(actor);
const cooking=mountCooking({stage,region:home.region,position:()=>actor.position,isWalking:()=>ready&&!updating,canInteract:()=>ready&&!updating,space:()=>String(floor),stations:[],onCooking:(active,recipe,station)=>{cookingActive=active;keys.clear();if(active&&Number.isFinite(station.heading))actor.rotation.y=station.heading}});
document.addEventListener('sunpetal-gameplay',e=>recordJourney(e.detail?.action,e.detail));
function refreshHomeStation(){const stove=meta.blocks.find(b=>/stove/i.test(b[5]));cooking.registerStation({id:'home-stove',enabled:false});if(!stove)return;const [x,z,w,d,yaw]=stove;let best=null;for(const a of [yaw,yaw+Math.PI/2,yaw-Math.PI/2,yaw+Math.PI])for(let r=Math.max(w,d)/2+.35;r<=1.4;r+=.15){const xx=x+Math.sin(a)*r,zz=z+Math.cos(a)*r;if(roomWalkable(meta,floor,xx,zz)&&(!best||r<best.r))best={x:xx,z:zz,r,heading:Math.atan2(x-xx,z-zz)}}if(best)cooking.registerStation({id:'home-stove',label:'Home stove',...best,y:.025,space:String(floor),enabled:true});}
const keys=new Set(),keyMap={ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
const stick=mountMobileJoystick({stage,legacyControls:$('#keys'),enabled:()=>ready&&!updating});
const cameraDir=new T.Vector3(.67,.88,.96).normalize(),cameraFocus=new T.Vector3();
const zoomIn=$('#home-zoom-in'),zoomOut=$('#home-zoom-out');
new ResizeObserver(()=>stage.style.setProperty('--home-header-height',Math.ceil($('header').getBoundingClientRect().height)+'px')).observe($('header'));
let zoomDistance=null,previousOverview=null;
function distanceLimits(){const aspect=Math.max(.1,camera.aspect||1),scale=meta?Math.max(meta.width+(meta.annex?.width??0),meta.depth)/6.7:1;const overview=Math.max(7,9.7*scale/Math.max(.65,Math.min(1.3,aspect)))*Math.hypot(.67,.88,.96);const close=Math.max(2.55,avatarZoomMin(camera.fov,aspect,1.62,1.3));return {close,overview,far:Math.max(overview*1.4,close+1)}}
function constrainZoom(){const l=distanceLimits();if(zoomDistance===null||previousOverview!==null&&Math.abs(l.overview-previousOverview)>.05&&Math.abs(zoomDistance-previousOverview)<.05)zoomDistance=l.overview;zoomDistance=Math.max(l.close,Math.min(l.far,zoomDistance));previousOverview=l.overview;return l}
const indoorZoom=createSmoothZoom({read:()=>zoomDistance??distanceLimits().overview,write:v=>{zoomDistance=v},limits:()=>{const l=distanceLimits();return [l.close,l.far]},enabled:()=>ready&&!updating});
bindCameraGestures(renderer.domElement,{enabled:()=>ready&&!updating,zoom:f=>indoorZoom.scale(f),onReset:()=>indoorZoom.reset()});
zoomIn.onclick=()=>indoorZoom.scale(.78);zoomOut.onclick=()=>indoorZoom.scale(1.28);

addEventListener('keydown',e=>{const k=keyMap[e.key]??e.key.toLowerCase();if(['w','a','s','d'].includes(k)&&!cooking.visible){e.preventDefault();keys.add(k)}});
addEventListener('keyup',e=>keys.delete(keyMap[e.key]??e.key.toLowerCase()));addEventListener('blur',()=>{keys.clear();stick.reset()});
for(const b of document.querySelectorAll('[data-k]')){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.k)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(b.dataset.k)}
const R=.20;
function validStep(x,z,px,pz){if(!roomWalkable(meta,floor,x,z))return false;if(floor!==1||!meta.stair)return true;const y=stairHeight(meta,x,z),p=stairHeight(meta,px,pz);return Math.abs(y-p)<.24}
function action(name){if(!avatar||name===anim)return;const old=avatar.mixer.clipAction(avatar.clips.get(anim)),next=avatar.mixer.clipAction(avatar.clips.get(name));next.reset().fadeIn(.15).play();old.fadeOut(.15);anim=name}
function showCutaway(){if(!room)return;room.traverse(o=>{if(o.isMesh&&o.userData.npcCutaway)o.visible=showWalls});$('#walls').textContent=showWalls?'Cutaway view':'Show walls'}
function findClear(x,z){if(roomWalkable(meta,floor,x,z))return [x,z];for(let r=.10;r<=2;r+=.10)for(let j=0;j<24;j++){const a=j*Math.PI/12,xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r;if(roomWalkable(meta,floor,xx,zz))return [xx,zz]}throw Error('No clear room entry')}
function discard(g){if(!g)return;g.removeFromParent();g.traverse(o=>{if(o.isMesh){o.geometry?.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){for(const k of Object.keys(m))if(m[k]?.isTexture)m[k].dispose();m.dispose()}}})}
async function loadFloor(n,descending=false){if(updating)return;updating=true;keys.clear();stick.reset();loading.hidden=false;loading.textContent='Entering floor '+n+'…';const m=NPC_HOME_FLOORS[id+':'+n];if(!m){updating=false;loading.hidden=true;return}
 try{const g=await loader.loadAsync('./npc-homes-assets/'+id+'-floor-'+n+'.glb');const next=batchHomeMeshes(T,g.scene,{preserveCutaway:true});discard(room);scene.add(next);room=next;meta=m;floor=n;showWalls=false;showCutaway();let x=0,z=m.depth/2-.42,y=0;if(n===2&&m.stair){x=m.stair.x;z=m.stair.topZ-.29}else if(descending&&m.stair){x=m.stair.x;z=m.stair.topZ+.13;y=stairHeight(m,x,z)}
 [x,z]=findClear(x,z);actor.position.set(x,y+.025,z);actor.rotation.y=Math.PI;$('#subtitle').textContent='Floor '+n+' of '+home.floors+' · '+(owner?(owner==='joy'?'Joy':'Taylor'):home.resident)+'’s residence';document.body.dataset.npcHomeFloor=String(n);document.body.dataset.npcHome=id;ready=true;refreshHomeStation();if(owner===(readTravelState().player==='taylor'?'tay':'joy'))recordJourney('home',{region:'village'});constrainZoom();loading.hidden=true;zoomIn.disabled=zoomOut.disabled=false;
 }catch(e){console.error(e);loading.textContent='Could not open this floor. Return outside and try again.';ready=false}finally{updating=false}}
$('#walls').onclick=()=>{showWalls=!showWalls;showCutaway()};$('#door').onclick=()=>location.href=outside();
$('#stairs').onclick=()=>{if(floor===2&&meta.stair)loadFloor(1,true);else if(floor===1&&meta.stair){const s=meta.stair;const start=findClear(s.x,s.bottomZ+.10);actor.position.set(start[0],.025,start[1]);$('#hint').textContent='Walk up the stairs to the next floor.'}};
let playerMagic=null;function frame(now){playerMagic?.update();requestAnimationFrame(frame);const dt=Math.min(.06,(now-last)/1000);last=now;const w=stage.clientWidth,h=stage.clientHeight;
 if(lastSize!==w+'x'+h){lastSize=w+'x'+h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
 if(ready&&!updating&&meta){cooking.update(dt);if(cooking.visible){keys.clear();stick.reset()}const sample=stick.sample(),x=cooking.visible?0:sample.x+Number(keys.has('d'))-Number(keys.has('a')),z=cooking.visible?0:sample.z+Number(keys.has('s'))-Number(keys.has('w'));const v=new T.Vector2(x,z);if(v.length()>1)v.normalize();
 // Camera points down the house's +Z front; keys move in room axes, same as the exterior.
 const p=actor.position;moving=false;const len=v.length();if(len>.02){const dx=v.x*dt*1.48,dz=v.y*dt*1.48;let xx=p.x+dx,zz=p.z+dz;if(validStep(xx,zz,p.x,p.z)){p.x=xx;p.z=zz;moving=true}else if(validStep(xx,p.z,p.x,p.z)){p.x=xx;moving=true}else if(validStep(p.x,zz,p.x,p.z)){p.z=zz;moving=true}if(moving)actor.rotation.y=Math.atan2(v.x,v.y)}
 const sy=floor===1?stairHeight(meta,p.x,p.z):0;p.y=sy+.025;action(cookingActive&&avatar?.clips.has('Cooking')?'Cooking':moving?'Walk':'Idle');avatar?.mixer.update(dt);
 if(floor===1&&meta.stair&&Math.abs(p.x-meta.stair.x)<.35&&p.z<=meta.stair.topZ+.12&&sy>meta.stair.rise-.22&&!updating)loadFloor(2);
 const nearDoor=floor===1&&Math.abs(p.x)<1.1&&p.z>meta.depth/2-1.12;$('#door').hidden=!nearDoor;
 const s=meta.stair,nearStair=!!s&&Math.hypot(p.x-s.x,p.z-(floor===1?s.bottomZ:s.topZ))<.9;$('#stairs').hidden=!nearStair;$('#stairs').textContent=floor===2?'Go downstairs':'Stair approach';
 document.body.dataset.npcHomePosition=[p.x.toFixed(2),p.y.toFixed(2),p.z.toFixed(2)].join(',');
 const {close,overview}=constrainZoom();
 // At overview retain the room-wide composition; closer views center on the
 // walking avatar instead of accidentally magnifying the room's center.
 const blend=T.MathUtils.clamp((overview-zoomDistance)/Math.max(.1,overview-close),0,1);
 cameraFocus.set(p.x*(.24+.76*blend),T.MathUtils.lerp(Math.min(1.35,p.y*.46)+.34,p.y+.79,blend),p.z*(.23+.77*blend));
 camera.position.copy(cameraFocus).addScaledVector(cameraDir,zoomDistance);camera.lookAt(cameraFocus);
 document.body.dataset.cameraDistance=zoomDistance.toFixed(2);
 zoomIn.disabled=zoomDistance<=close+.025;zoomOut.disabled=zoomDistance>=distanceLimits().far-.025;
 }
 renderer.render(scene,camera);
}
requestAnimationFrame(frame);
try{avatar=await preparePlazaAvatar(url=>loader.loadAsync(url),readTravelState().look);actor.add(avatar.pivot);playerMagic=mountPlayerMagic({T,loader,avatar,actor,profile:()=>readTravelState().player});avatar.mixer.clipAction(avatar.clips.get('Idle')).play();await loadFloor(1);document.body.dataset.loaded='true'}catch(e){console.error(e);loading.textContent='Could not load player or room. Return outside and try again.'}
