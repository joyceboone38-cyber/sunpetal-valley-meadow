import {mountWorldSeating} from './world-seating.mjs?v=seating-1';
let worldSeating=null;
import {createBuildCameraRig} from './build-camera-rig.mjs?v=life-1';
import {createTreeBreeze,isTreeAsset} from './tree-breeze.mjs?v=life-1';
import {mountRideVehicles,boatWaterLevel} from './ride-vehicles.mjs?v=transport-1';
import {mountPlayerMagic} from './player-magic.mjs?v=friendship-wings-1';
import {mountRelics} from './waygate-world.mjs?v=friendship-wings-1';
import {isRegionUnlocked} from './waygate-quests.mjs?v=friendship-wings-1';
import {mountFarming} from './farming-gameplay.mjs?v=life-1';
import {mountCooking,regionalCookingStations,stationAnimation} from './cooking-gameplay.mjs?v=life-1';
import {layerExemptions} from './build-layering.mjs?v=build-v4';
import {createResourceCooldowns,uniqueFinds,canGather,fishingDeckTop,fishingSpot,nearestActivity as nearestActivityBase} from './region-activities.mjs';
import {FISH_V2,fishQueue,fishSpec,fishHabitats} from './fish-v2-region.mjs?v=hobbies-1';
import {createFishDisplay} from './fish-v2-display.mjs?v=hobbies-1';
import {bugKind,installBugFlight,updateBugFlight,visibleBugNode,bugReach,BugSweep} from './bug-hobby.mjs?v=hobbies-1';
import {mountNPCHomes,npcHomesBlocked,npcHomesDecorBlock,getNPCHomeReturn} from './npc-homes-runtime.mjs?v=friendship-wings-1';
import {mountBiomeMusic} from './biome-music.mjs?v=private-soundtrack-1';
import {avatarZoomMin,createSmoothZoom,bindCameraGestures} from './camera-gestures.mjs?v=1';
import {mountCoopScene} from './coop-scene.mjs?v=seating-1';
import {mountMobileJoystick} from './mobile-joystick.mjs?v=1';
import {createValleyAtmosphere} from './valley-atmosphere.mjs';
import {mountPlayHud} from './play-hud.mjs?v=mobile-tools-1';
import {restoreTravelSession,getResumeVisit,installAutosave,saveCurrentGame} from './save-system.mjs?v=coop-1';
import {createSeedlight} from './seedlight-guide.mjs?v=life-1';
import {makeStoryGuide} from './seedlight-story.mjs?v=seedlight-guide-1';
import {mountNPCs} from './npc-runtime.mjs?v=life-1';
let seedlight=null,npcs=null,coop=null;
import {mountTutorial,tutorialAction} from './tutorial.mjs?v=friendship-wings-1';
import {createCatalogRuntime} from './world-build-catalog.mjs?v=delete-1';
import {createRegistry,mountDecorator,editableName} from './world-decorate.mjs?v=interior-buy-1';
import {createGateMagic} from './gate-magic.mjs';
import {mountTravel,REGIONS,approach,gateLocal,hasArrival,hasBusArrival,busPoint,BUS_STOPS,readTravelState,saveTravelState} from './world-travel.mjs?v=transport-1';
import {preparePlazaAvatar} from './plaza-wardrobe.mjs?v=relaxed-idles-1';
import {buildBiomeLights} from './biome-lanterns.mjs';
import * as T from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/three-addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/three-addons/libs/meshopt_decoder.module.js';
import {worldGround,worldColor,worldWaterBlocks,riverLevel,RIVERS,PONDS,PATHS,BRIDGES,deckHeight,bridgeTop,biomeAt,growsHere,BUS_ROUTE,areaName} from './world-terrain.js';
import {COOKOUTS,cookoutReserved,cookoutDeckOffset,localBlocked} from './biome-cookout-data.mjs';
import {HUB,HUB_HEIGHTS} from './hub-layout.js';
import {plans,assetNames} from './layout-plan.mjs';
import {forestScatter,forestGroundTexture,forestGrassSeatY,forestLandmarks,pathClearance as forestPathClearance} from './forest-layout-v2.mjs';
import {FORAGE,DESTINATIONS,createForestActivities} from './forest-activities.mjs';
import {marshScatter,marshTexture,marshLandmarks,marshDocks,MARSH_DESTINATIONS,marshPathClearance} from './marsh-layout.mjs';
import {MARSH_FIND_TYPES,available,appendMarshFinds,createFishingState} from './marsh-collectibles.mjs';
import {hillsScatter,hillsGround,hillsTexture,hillsLandmarks,HILLS_DESTINATIONS,HILLS_TYPES,HILLS_PICNICS,lake,pathClear as hillsPathClearance} from "./hills-layout.mjs";
Object.assign(FORAGE,MARSH_FIND_TYPES,HILLS_TYPES);
Object.assign(DESTINATIONS['Wildflower clearing'],{info:'Watch blue butterflies and bees among the wildflowers. Use your net to catch nearby insects, or gather lavender and chamomile.',types:['lavender','chamomile','morpho','bumblebee']});
import {BENCH_SCALE,HILLS_BENCH_TESTS,anchorsForBench} from "./hills-seating.mjs";
import {addSoftGrass} from './forest-soft-grass.mjs';
import {createMountainZone} from './mountain-zone.mjs';
import {createWinterGate} from './winter-gate-art.mjs';
import * as meadowFinal from './meadow-christmas.mjs';
import * as desertFinal from './desert-christmas.mjs';
import * as beachFinal from './beach-christmas.mjs?v=friendship-wings-1';
import * as winterFinal from './winter-christmas.mjs';
import * as villageFinal from './village-christmas.mjs';
const regionFinal={meadow:meadowFinal,desert:desertFinal,beach:beachFinal,mountain:winterFinal,festival:winterFinal,village:villageFinal};
for(const [key,mod] of Object.entries(regionFinal)){
 const patch=key==='mountain'?mod.mountainPatch:key==='festival'?mod.festivalPatch:mod.planPatch;
 if(patch)Object.assign(plans[key],patch);
 if(mod.findTypes)Object.assign(FORAGE,mod.findTypes);
}

restoreTravelSession();
const $=s=>document.querySelector(s),stage=$('#stage'),loadNote=$('#loading'),labels=$('#labels');
let id=new URL(location.href).searchParams.get('biome');if(!plans[id])id='meadow';
if(id==='village')location.replace('./town-square.html');
// Older saves may resume exactly where they were. Never leave the player
// trapped out of the plaza. New direct entries cannot bypass the quest.
const accessURL=new URL(location.href),legacyResume=getResumeVisit(),returnFromHome=getNPCHomeReturn(id);
if(id!=='village'&&!isRegionUnlocked(id,readTravelState().player)&&!(accessURL.searchParams.get('resume')==='1'&&legacyResume?.region===id)&&!(returnFromHome&&legacyResume?.region===id)){location.replace('./town-square.html?resume=1&sealed='+encodeURIComponent(id)+'&v=friendship-wings-1');throw Error('Waygate is sealed');}
const p=plans[id],finalRegion=regionFinal[id],isMountain=['mountain','festival'].includes(id),originalField=['forest','marsh','hills'].includes(id),isField=originalField||!!finalRegion?.createFinds,destinations=id==='marsh'?MARSH_DESTINATIONS:id==='hills'?HILLS_DESTINATIONS:id==='forest'?DESTINATIONS:(finalRegion?.destinationsByRegion?.[id]||finalRegion?.destinations||{});
let lights=null;const lightingObstacles=[];
let bugSweep=null,bugClock=0;const bugClips=new Map(),bugFlights=[];
let night=false,showPins=true,closed=false,angle=isField?0:.28,elev=isField?1.52:.88,dist=p.focus[2],center=new T.Vector3(p.focus[0],0,p.focus[1]),mount=null;
const treeBreeze=createTreeBreeze(T);
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),root=new T.Group(),scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.08,1000);
const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(1.3,devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NoToneMapping;stage.prepend(renderer.domElement);
const sky=new T.HemisphereLight('#fff7e4','#6d7766',1.55),sun=new T.DirectionalLight('#fff0d5',1.55);sun.position.set(-30,70,50);scene.add(root,sky,sun);scene.background=new T.Color('#badbd9');
let skyView=false,lastSkyDraw=0;const atmosphere=createValleyAtmosphere(T,scene,{onReady:ok=>{document.body.dataset.skyClouds=ok?'ready':'unavailable';if(document.body.dataset.loaded==='true')draw()}});document.body.dataset.sky='layered-storybook';
const modelCache=new Map(),cookoutClips=new Map(),cookoutNodes=new Map(),failed=[],pending=[],forestDetails=[];
const fishingDocks=id==='hills'?[lake]:id==='marsh'?marshDocks:(finalRegion?.fishingDocks??[]);
function initFishing(){let state=createFishingState();if(id==='hills')state[lake.name]={queue:['bluegill','carp','catfish'],caught:[],rareCaught:false};if(finalRegion?.fishQueues)for(const [name,queue] of Object.entries(finalRegion.fishQueues))state[name]={queue:[...queue],caught:[],rareCaught:false};return state}
const fishingState=initFishing(),resourceState=createResourceCooldowns({region:id,profile:readTravelState().player});
const fishDisplay=createFishDisplay(T,loader,root,{onReady:()=>draw()});
for(const [fishId,spec] of Object.entries(FISH_V2))FORAGE[fishId]={...FORAGE[fishId],...spec};
const regionalFishQueue=area=>fishQueue(id,area,night,fishingState[area]?.queue);
let castArea=null,castReadyAt=0,castExpires=0,caughtFish=null,fishReveal=null,fishBobber=null,fishMixer=null,fishLine=null,fishRod=null,rodTip=null,rodLoad=null,actionMotion=null;
let walkingActions=null,nearby=null,lastActionSample=0,lastResourceRefresh=0,receiptUntil=0,actionReceipt='';
let wildNodes=[],testBag=readTravelState().bag,activeArea=null,selectedFind=null,findMarker=null,activityPanel=null,showFinds=false;
let seatTestActors=[],seatTestRequest=0;
let rides=null,playerMagic=null,residentHomes=null,farming=null,cooking=null,relics=null,playHud=null;let gateMagic=null,lastDrawSize="",travel=null,travelWalk=false,trActor=null,trAvatar=null,trLoad=null,trMoving=false,trRoute=[],trResolve=null,trReject=null,trStarted=0,trLast=performance.now();
const trKeys=new Set();
const gameplayPanelOpen=()=>!!worldSeating?.active||['cookingOpen','farmingOpen'].some(k=>document.body.dataset[k]==='true');
const locomotionPanelOpen=()=>!!worldSeating?.active||document.body.dataset.cookingOpen==='true';
const trButtons=document.createElement('div');trButtons.className='region-keys';trButtons.hidden=true;trButtons.innerHTML='<button data-travel-key="w">↑</button><button data-travel-key="a">←</button><button data-travel-key="s">↓</button><button data-travel-key="d">→</button>';stage.append(trButtons);
const playerStick=mountMobileJoystick({stage,legacyControls:trButtons,enabled:()=>travelWalk&&!!trActor&&!decorator?.active&&!travel?.active&&!travel?.busy&&!npcs?.visible&&!coop?.visible&&!locomotionPanelOpen()});
const trToggle=document.createElement('button');trToggle.textContent='Walk';trToggle.id='regionWalk';trToggle.setAttribute('aria-pressed','false');$('.overlay').append(trToggle);
function stopWalking(){if(worldSeating?.active&&!worldSeating.stand())return;if(travel?.busy)return;if(rides?.active&&!rides.park(true,false))return;clearFishing();stopActionMotion();walkingActions&&(walkingActions.hidden=true);cameraGestures.reset();playerStick.reset();travelWalk=false;renderer.setPixelRatio(Math.min(1.3,devicePixelRatio));lastDrawSize="";trKeys.clear();trButtons.hidden=true;trToggle.setAttribute('aria-pressed','false');if(trActor)trActor.visible=false;}
function dockDeck(x,z){let h=null;for(const d of fishingDocks){const top=fishingDeckTop(d,x,z,ground);if(top!==null)h=h===null?top:Math.max(h,top);}return h;}
function movementGround(x,z){return Math.max(ground(x,z)+cookoutDeckOffset(x,z),bridgeTop(x,z)??-Infinity,dockDeck(x,z)??-Infinity);}
function canStep(x,z,px,pz){
 if(!inBounds(x,z,-.25))return false;
 if(residentHomes&&npcHomesBlocked(id,x,z,.2))return false;
 const local=gateLocal(id,x,z),gate=REGIONS[id];
 if(Math.abs(local.along)<.85&&Math.abs(local.lateral)>.70&&Math.abs(local.lateral)<2)return false;
 const lane=Math.abs(local.lateral)<.65&&Math.abs(local.along)<3.25;
 if(!lane&&mount&&!mount.walkable(x,z))return false;
 const h=movementGround(x,z);if(dockDeck(x,z)===null&&cookoutDeckOffset(x,z)<=0&&(worldWaterBlocks(x,z,h)||(id==='beach'&&h<-.43)))return false;
 if(COOKOUTS.filter(c=>p.cookouts?.includes(c.id)).some(c=>localBlocked(c,x-c.local[0],z-c.local[1],.23)))return false;
 if(!lane&&lightingObstacles.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+.19))return false;
 return Math.abs(h-movementGround(px,pz))<.52;
}
async function enterWalk(atGate=false,atBus=null){if(worldSeating?.active&&!worldSeating.stand())return false;if(rides?.active&&!rides.park(true,false))return false;cameraGestures.reset();if(decorator?.active)decorator.close();
 if(!trLoad)trLoad=preparePlazaAvatar(url=>loader.loadAsync(url),readTravelState().look).then(a=>{trAvatar=a;trActor=new T.Group();trActor.add(a.pivot);scene.add(trActor);playerMagic=mountPlayerMagic({T,loader,avatar:a,actor:trActor,profile:()=>readTravelState().player});a.mixer.clipAction(a.clips.get('Idle')).play();return a}).catch(e=>{trLoad=null;throw e});
 await trLoad;
 const a=atBus!==null?busPoint(id,atBus):approach(id);if(atGate||!travelWalk||atBus!==null){trActor.position.set(a.x,movementGround(a.x,a.z)+.025,a.z);const g=REGIONS[id];trActor.rotation.y=atBus!==null?a.yaw+Math.PI:g.yaw+(g.inside<0?Math.PI:0);angle=trActor.rotation.y+Math.PI;}
 trActor.visible=true;travelWalk=true;renderer.setPixelRatio(Math.min(1,devicePixelRatio));lastDrawSize="";trButtons.hidden=false;trToggle.setAttribute('aria-pressed','true');elev=.34;dist=6.0;center.set(trActor.position.x,trActor.position.y+.65,trActor.position.z);mount?.updatePlayer(trActor.position.x,trActor.position.z);draw();
}
function travelCross(points){clearFishing();stopActionMotion();playerStick.reset();trKeys.clear();return new Promise((resolve,reject)=>{trRoute=points.slice();trResolve=resolve;trReject=reject;trStarted=performance.now()})}
async function gateApproach(){try{return await enterWalk(true)}catch(e){loadNote.hidden=false;loadNote.textContent='Could not load player: '+e.message;return false}}
trToggle.onclick=()=>{if(travel?.busy)return;if(travelWalk){stopWalking();draw()}else gateApproach()};
const normKey=k=>({ArrowUp:'w',ArrowLeft:'a',ArrowDown:'s',ArrowRight:'d'}[k]||k.toLowerCase());
addEventListener('keydown',e=>{if(!travelWalk||travel?.active||travel?.busy||decorator?.active||npcs?.visible||coop?.visible||locomotionPanelOpen()||document.body.dataset.hudMenu==='true'||document.body.dataset.hudMap==='true')return;const k=normKey(e.key);if('wasd'.includes(k)&&k.length===1){e.preventDefault();trKeys.add(k)}});addEventListener('keyup',e=>trKeys.delete(normKey(e.key)));addEventListener('blur',()=>trKeys.clear());for(const b of trButtons.querySelectorAll('button')){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);trKeys.add(b.dataset.travelKey)};b.onpointerup=b.onpointercancel=()=>trKeys.delete(b.dataset.travelKey)}
function walkFrame(now){playHud?.tools?.update();
 if(closed)return;requestAnimationFrame(walkFrame);const dt=Math.min(.22,(now-trLast)/1000);trLast=now;updateBugs(dt);const stick=playerStick.sample();farming?.update();cooking?.update(dt);relics?.update(dt);playerMagic?.update();worldSeating?.refresh(now);document.body.dataset.farmingOpen=String(!!farming?.visible);coop?.update(dt,{actor:trActor,active:travelWalk&&!decorator?.active&&!travel?.busy,moving:trMoving,pose:worldSeating?.pose,ride:rides?.active});seedlight?.update(dt,trActor,camera,travelWalk&&!decorator?.active);npcs?.update(dt,trActor,!rides?.active&&travelWalk&&!decorator?.active&&!travel?.active&&!travel?.busy&&!gameplayPanelOpen()&&!actionMotion&&!castArea);if(npcs?.visible||coop?.visible||locomotionPanelOpen()||document.body.dataset.hudMenu==='true'||document.body.dataset.hudMap==='true'){playerStick.reset();trKeys.clear();}if(!travelWalk||!trActor){if(walkingActions)walkingActions.hidden=true;if(!decorator?.active&&(atmosphere.transitioning||elev<.55||treeBreeze.active&&dist<75||bugFlights.some(b=>b.o.visible))&&now-lastSkyDraw>(treeBreeze.active&&dist<75?125:250)){lastSkyDraw=now;draw()}return;}
 if(worldSeating?.active){trKeys.clear();playerStick.reset();trAvatar.mixer.update(dt);if(walkingActions)walkingActions.hidden=true;draw();return;}
 let v=new T.Vector2(),actor=trActor.position;
 if(trRoute.length){const t=trRoute[0];v.set(t.x-actor.x,t.z-actor.z);if(v.length()<.11){trRoute.shift();if(!trRoute.length){trResolve?.();trResolve=trReject=null}v.set(0,0)}else if(now-trStarted>30000){trRoute=[];trReject?.(Error('Gate path blocked. Try the gate approach again.'));trReject=trResolve=null}}
 else if(!travel?.active&&!travel?.busy&&!npcs?.visible&&!coop?.visible&&!locomotionPanelOpen()&&document.body.dataset.hudMenu!=='true'&&document.body.dataset.hudMap!=='true'){const x=stick.x+Number(trKeys.has('d'))-Number(trKeys.has('a')),z=stick.z+Number(trKeys.has('s'))-Number(trKeys.has('w')),c=Math.cos(angle),s=Math.sin(angle);v.set(x*c+z*s,-x*s+z*c);}
 if(farming?.busy||cooking?.visible)v.set(0,0);if(v.lengthSq()>.001&&castArea)clearFishing();if(actionMotion&&!castArea&&(performance.now()<actionMotion.until||bugSweep?.active))v.set(0,0);if(rides?.active){const moved=rides.step(v.x,v.y,dt);trMoving=moved>.001;center.set(actor.x,actor.y+.65,actor.z);mount?.updatePlayer(actor.x,actor.z);if(moved>.001&&!trRoute.length&&(trKeys.size||stick.active))tutorialAction('walk');if(walkingActions)walkingActions.hidden=true;document.body.dataset.playerX=actor.x.toFixed(2);document.body.dataset.playerZ=actor.z.toFixed(2);draw();return;}const moving=v.lengthSq()>.001;if(moving){const beforeX=actor.x,beforeZ=actor.z;const manual=!trRoute.length&&(trKeys.size>0||stick.active);const length=trRoute.length?Math.min(dt*3.2,v.length()):dt*3.2*Math.min(1,v.length()),steps=Math.ceil(length/.12);v.normalize().multiplyScalar(length/steps);for(let i=0;i<steps;i++){const X=actor.x+v.x,Z=actor.z+v.y;if(canStep(X,actor.z,actor.x,actor.z))actor.x=X;if(canStep(actor.x,Z,actor.x,actor.z))actor.z=Z;}actor.y=movementGround(actor.x,actor.z)+.025;trActor.rotation.y=Math.atan2(v.x,v.y);center.set(actor.x,actor.y+.65,actor.z);mount?.updatePlayer(actor.x,actor.z);if(manual&&Math.hypot(actor.x-beforeX,actor.z-beforeZ)>.001)tutorialAction('walk')}
 if(moving!==trMoving){trMoving=moving;if(!actionMotion){trAvatar.mixer.stopAllAction();trAvatar.mixer.clipAction(trAvatar.clips.get(moving?'Walk':'Idle')).play()}}updateActionMotion(dt,now);trAvatar.mixer.update(dt);if(bugSweep?.active){if(canWalkAction())bugSweep.update(dt);else bugSweep.stop({cancel:true})}updateFishingVisuals(dt,now);updateWalkingActions(now);document.body.dataset.playerX=actor.x.toFixed(2);document.body.dataset.playerZ=actor.z.toFixed(2);draw();
}

function hubY(x,z){const gx=T.MathUtils.clamp(x-HUB.x0,0,HUB.nx-1.0001),gz=T.MathUtils.clamp(z-HUB.z0,0,HUB.nz-1.0001),i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j,at=(x,z)=>HUB_HEIGHTS[z*HUB.nx+x];return T.MathUtils.lerp(T.MathUtils.lerp(at(i,j),at(i+1,j),fx),T.MathUtils.lerp(at(i,j+1),at(i+1,j+1),fx),fz)}
const ground=(x,z)=>id==='village'?hubY(x,z):id==='hills'?hillsGround(x,z):mount?.groundAt(x,z)??worldGround(x,z);
const decorRegistry=createRegistry(T,id,ground);let decorator=null,buildCameraRig=null,lockedProps=[];
const inBounds=(x,z,m=0)=>x>=p.bounds[0]-m&&x<=p.bounds[1]+m&&z>=p.bounds[2]-m&&z<=p.bounds[3]+m;
function load(file){if(!modelCache.has(file)){const cookout=/^Sunpetal_(Forest|Lakeside|Meadow|Marsh|Snow|Coast)_Cookout_Performance$/.test(file);const source=cookout?fetch('../environment/cooking/biomes/'+file+'.glb.gz').then(async r=>{if(!r.ok)throw Error('Could not load cooking station');const b=await r.arrayBuffer(),magic=new Uint8Array(b,0,2);return magic[0]===0x67&&magic[1]===0x6c?b:new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}).then(b=>loader.parseAsync(b,'')):loader.loadAsync('./layout-assets/'+file+'.glb');modelCache.set(file,source.then(g=>{if(cookout)cookoutClips.set(file,g.animations);if(/^(Blue_Morpho|Bumblebee|Dragonfly|Firefly)$/.test(file))bugClips.set(file,g.animations);return g.scene}));}return modelCache.get(file)}
async function asset(file,x,z,yaw=0,s=1,y=null,edit=true){const base=await load(file);if(closed)return;const a=base.clone(true);a.name=file;a.position.set(x,y??ground(x,z),z);a.rotation.y=yaw;if(Array.isArray(s))a.scale.set(...s);else a.scale.setScalar(s);root.add(a);treeBreeze.attachTree(a,file);if(edit&&editableName(file)){let obstacle=null;const entry=decorRegistry.addObject(a,file,{onMove:t=>{if(obstacle){obstacle.x=t.x;obstacle.z=t.z}}});if(entry&&entry.r>.38){obstacle={x,z,r:entry.r,name:file};lightingObstacles.push(obstacle)}if(entry&&/bench|chair|table|crate|barrel|basket|flower|shrub|pot|rug/i.test(file)&&!/harvest|ready|pickup|relic|quest|cookout|stall|bus|gate/i.test(file)){entry.deletableOriginal=true;entry.authoredRoot=a;entry.onDeleteVisibility=deleted=>{if(!obstacle)return;const i=lightingObstacles.indexOf(obstacle);if(deleted&&i>=0)lightingObstacles.splice(i,1);else if(!deleted&&i<0)lightingObstacles.push(obstacle)}}}
 else if(edit&&/shelter|pavilion|pier|tide_pool|ice_sculpture|mooring|mine|bus|cookout|signpost/i.test(file)){let r=/cookout|pavilion|pier|mine/i.test(file)?3.7:/bus|shelter/i.test(file)?2.25:1;lockedProps.push({x,z,r,name:file})}return a}
function schedule(f,label){pending.push(f.catch(e=>{failed.push(label);console.warn(label,e)}))}
function mesh(pos,ix,mat,cols){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(cols)g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,mat);root.add(m);return m}
const earth=new T.MeshLambertMaterial({vertexColors:true}),waterMaterial=new T.MeshPhongMaterial({color:'#53aab5',shininess:45,side:T.DoubleSide,transparent:true,opacity:.91}),pathMaterial=new T.MeshLambertMaterial({color:'#bc986b',side:T.DoubleSide}),wood=new T.MeshLambertMaterial({color:'#aa8666',side:T.DoubleSide});
function groundMesh(){const step=isField?1.05:1.65,[x0,x1,z0,z1]=p.bounds,nx=Math.ceil((x1-x0)/step)+1,nz=Math.ceil((z1-z0)/step)+1,ps=[],ix=[],cs=[],color=new T.Color();for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=T.MathUtils.lerp(x0,x1,i/(nx-1)),z=T.MathUtils.lerp(z0,z1,j/(nz-1)),h=ground(x,z),c=worldColor(x,z,h,Math.abs(worldGround(x+1,z)-h));ps.push(x,h,z);color.setRGB(...c,T.SRGBColorSpace);cs.push(color.r,color.g,color.b);if(i&&j){const q=j*nx+i;ix.push(q-nx-1,q-1,q-nx,q-nx,q-1,q)}}const m=mesh(ps,ix,earth,cs);if(isField){const uv=[];for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)uv.push(i/(nx-1),1-j/(nz-1));m.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));}return m}
function strip(pts,w,height,material){let ps=[],ix=[],prev=-1,acc=0;
for(let i=0;i<pts.length-1;i++){const [a,b]=pts[i],[c,d]=pts[i+1],len=Math.hypot(c-a,d-b),n=Math.ceil(len/.9);if(!n)continue;for(let k=0;k<=n;k++){if(k===n&&i<pts.length-2)continue;const t=k/n,x=a+(c-a)*t,z=b+(d-b)*t;if(!inBounds(x,z)){prev=-1;continue}const j=ps.length/3;for(const side of [-1,1]){const X=x-(d-b)/len*w*side,Z=z+(c-a)/len*w*side;ps.push(X,height(X,Z,acc+t*len),Z)}if(prev!==-1)ix.push(prev,j,prev+1,prev+1,j,j+1);prev=j;}acc+=len;}if(ix.length)mesh(ps,ix,material)}
function hillsRiver(r){const ps=[],ix=[];let acc=0,prev=-1;for(let i=0;i<r.pts.length-1;i++){const a=r.pts[i],b=r.pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),n=Math.ceil(len/.8);for(let k=0;k<=n;k++){if(k===0&&i>0)continue;let t=k/n,x=a[0]+dx*t,z=a[1]+dz*t;if(!inBounds(x,z,1)){prev=-1;continue;}let nx=-dz/len,nz=dx/len;if(k===n&&i+2<r.pts.length){let c=r.pts[i+2],l=Math.hypot(c[0]-b[0],c[1]-b[1]),mx=-(c[1]-b[1])/l,mz=(c[0]-b[0])/l,f=1+nx*mx+nz*mz-0.00001;nx=(nx+mx)/f;nz=(nz+mz)/f}let j=ps.length/3;for(const side of [-1,1])ps.push(x+nx*(r.hw+.3)*side,riverLevel(r,acc+t*len)+.014,z+nz*(r.hw+.3)*side);if(prev>=0)ix.push(prev,j,prev+1,prev+1,j,j+1);prev=j}acc+=len;}if(ix.length)mesh(ps,ix,waterMaterial)}
function waters(){for(const r of RIVERS){if(id==='hills')hillsRiver(r);else strip(r.pts,r.hw+.3,(x,z,d)=>riverLevel(r,d)+.012,waterMaterial);}for(const [x,z,rx,rz] of PONDS){if(id==='marsh')continue;if(!inBounds(x,z,15))continue;const m=new T.Mesh(new T.CircleGeometry(1,48),waterMaterial);m.rotation.x=-Math.PI/2;m.scale.set(rx,rz,1);m.position.set(x,-.285,z);root.add(m)}if(id==='beach'){const m=new T.Mesh(new T.PlaneGeometry(p.bounds[1]-p.bounds[0],p.bounds[3]-245),waterMaterial);m.rotation.x=-Math.PI/2;m.position.set((p.bounds[0]+p.bounds[1])/2,-.32,(245+p.bounds[3])/2);root.add(m)}}
function paths(){if(!originalField&&!['meadow','desert','beach'].includes(id))for(const r of PATHS)strip(r.pts,1.30,(x,z)=>worldGround(x,z)+.095,pathMaterial);for(const b of BRIDGES){if(!inBounds(b.x,b.z,5))continue;const s=Math.sin(b.yaw),c=Math.cos(b.yaw);let ps=[],ix=[];for(let i=0;i<=16;i++){const d=(i/8-1)*b.half;for(const side of [-1,1])ps.push(b.x+s*d+c*b.width*side,deckHeight(b,d)+.025,b.z+c*d-s*b.width*side);if(i){const k=i*2;ix.push(k-2,k,k-1,k-1,k,k+1)}}mesh(ps,ix,wood)}}
// A woven picnic rug on the original terrain, with a sage-and-cream check pattern.
function picnicCloth(cx=-197,cz=217.4,accent='#a7ba8e',border='#c18b78',w=2.8,d=2.1){
 const nx=12,nz=9,ps=[],ix=[],colors=[],c=new T.Color();
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const x=cx-w/2+w*i/nx,z=cz-d/2+d*j/nz,X=x+w/nx,Z=z+d/nz,base=ps.length/3;
  const edge=i===0||j===0||i===nx-1||j===nz-1;
  c.set(edge?border:(i%2===j%2?'#f0ddc3':accent));
  for(const [a,b] of [[x,z],[X,z],[x,Z],[X,Z]]){ps.push(a,ground(a,b)+.045,b);colors.push(c.r,c.g,c.b)}
  ix.push(base,base+2,base+1,base+1,base+2,base+3);
 }
 mesh(ps,ix,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),colors)
}
async function buildForestFinds(f){
 wildNodes=uniqueFinds(id==='marsh'?appendMarshFinds(f):id==='hills'?f.resources:id==='forest'?createForestActivities(f,p.bounds):f);if(id==='forest'){const flowers=wildNodes.filter(n=>n.area==='Wildflower clearing'&&['lavender','chamomile'].includes(n.type));for(let i=0;i<Math.min(6,flowers.length);i++){const f=flowers[i],type=i%2?'bumblebee':'morpho';wildNodes.push({id:'forest-bug-'+f.id,type,area:f.area,x:f.x,z:f.z,y:ground(f.x,f.z)+.72,scale:1,yaw:f.yaw,ready:true})}}for(const n of wildNodes)n.ready=resourceState.ready(n);
 await Promise.all(wildNodes.map(async n=>{try{
   const spec=FORAGE[n.type];n.ripe=await asset(n.model||spec.model,n.x,n.z,n.yaw,n.scale,n.y-.015,false);
   if(n.ripe&&spec.fit){const box=new T.Box3().setFromObject(n.ripe),size=box.getSize(new T.Vector3());n.ripe.scale.multiplyScalar(spec.fit/Math.max(size.x,size.y,size.z,.0001));}
   if(spec.bare)n.bare=await asset(spec.bare,n.x,n.z,n.yaw,n.scale,n.y-.015,false);
   if(n.ripe){n.ripe.userData.findId=n.id;if(spec.night)n.ripe.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.emissive?.set(n.type==='firefly'?'#c9ed68':'#9084ff');if('emissiveIntensity' in m.material)m.material.emissiveIntensity=n.type==='firefly'?.75:.44}})}
   if(n.bare)n.bare.visible=false;if(bugKind(n.type)&&n.ripe){const flight=installBugFlight(T,n,bugClips.get(n.model||spec.model),ground);if(flight)bugFlights.push(flight)}
 }catch(err){console.warn('Find model unavailable',n.id,err);}}));
 document.body.dataset.finds=wildNodes.length;if(id==='forest')document.body.dataset.forestFinds=wildNodes.length;
 refreshActivities();
}
function updateBugs(dt){bugClock+=Math.max(0,dt);for(const b of bugFlights)updateBugFlight(T,b,dt,bugClock)}
function nearestActivity(options){const original=new Map(options.nodes.map(n=>[n.id,n]));const actor=options.actor;const nodes=options.nodes.flatMap(n=>bugKind(n.type)?bugReach(n,actor)?[visibleBugNode(n)]:[]:[n]);const result=nearestActivityBase({...options,nodes});if(result?.kind==='find')result.node=original.get(result.node.id);return result}
function visibleFind(n){return dist<58&&Math.hypot(n.x-center.x,n.z-center.z)<Math.max(14,dist*.72)}
function updateForestFinds(){
 for(const n of wildNodes){const near=id==='hills'&&n.area==='Orchard'||visibleFind(n);if(n.ripe)n.ripe.visible=near&&n.ready&&available(FORAGE[n.type],night);if(n.bare)n.bare.visible=near&&!n.ready;}
 if(!findMarker)return;
 const n=selectedFind;if(travelWalk||!n||!n.ready||!available(FORAGE[n.type],night)){findMarker.hidden=true;return}
 const at=visibleBugNode(n)||n,v=new T.Vector3(at.x,at.y+(bugKind(n.type)?.22:FORAGE[n.type].r>.8?1.15:.67),at.z).project(camera);
 findMarker.hidden=!(dist<28&&v.z<1&&Math.abs(v.x)<.95&&Math.abs(v.y)<.94);
 if(!findMarker.hidden){findMarker.style.left=((v.x+1)*50)+'%';findMarker.style.top=((1-v.y)*50)+'%';findMarker.textContent='Find: '+FORAGE[n.type].label}
}
function gameplayGrant(item,count){
 const bag={...readTravelState().bag},old=bag[item]??0;if(!Number.isSafeInteger(old)||old<0||old+count>9999)return false;bag[item]=old+count;testBag=saveTravelState({bag}).bag;return readTravelState().bag[item]===bag[item];
}
function gameplayEvent(action,item){document.dispatchEvent(new CustomEvent('sunpetal-gameplay',{detail:{action,item,count:1,region:id}}))}
function canWalkAction(){return !!(!rides?.active&&travelWalk&&trActor?.visible&&!decorator?.active&&!travel?.active&&!travel?.busy&&!trRoute.length&&!npcs?.visible&&!coop?.visible&&!gameplayPanelOpen()&&document.body.dataset.hudMenu!=='true'&&document.body.dataset.hudMap!=='true')}
function tellActivity(message){actionReceipt=message;receiptUntil=performance.now()+3000;refreshActivities(message);if(walkingActions&&canWalkAction()){walkingActions.querySelector('.walking-receipt').textContent=message;walkingActions.hidden=false}}
function startBugCatch(n){if(!canWalkAction()||castArea||actionMotion||!n?.ready||!resourceState.ready(n)||!available(FORAGE[n.type],night)||!bugReach(n,trActor.position)){tellActivity('Move closer to the flying insect, then use your net.');return false}
 if(!n.bug?.act){tellActivity('This insect is still loading. Try again shortly.');return false}if(!bugSweep)bugSweep=new BugSweep({T,actor:trActor,avatar:trAvatar,scene:root,onContact:node=>{if(!canWalkAction()||!bugReach(node,trActor.position)||!available(FORAGE[node.type],night))return false;const target=visibleBugNode(node),result=resourceState.take(target,FORAGE[node.type],trActor.position,night,gameplayGrant);if(!result)return false;node.ready=false;node.ripe.visible=false;selectedFind=null;tutorialAction('gather');gameplayEvent('gather',node.type);tellActivity('Caught '+FORAGE[node.type].label+'! Added to your satchel.');return true},onEnd:(hit,cancel)=>{if(actionMotion?.name==='Net_Catch')stopActionMotion();if(!hit&&!cancel)tellActivity('The insect slipped past the net. Try again!')}});
 const target=visibleBugNode(n);trActor.rotation.y=Math.atan2(target.x-trActor.position.x,target.z-trActor.position.z);if(!bugSweep.start(n))return false;playActionMotion('Net_Catch',1750);return true;
}
function pickFind(n){
 if(bugKind(n?.type))return startBugCatch(n);
 if(!canWalkAction()||castArea||actionMotion||!n?.ripe||!canGather(n,FORAGE[n.type],trActor.position,night)){tellActivity('Walk closer to gather this find.');return false}
 const spec=FORAGE[n.type],result=resourceState.take(n,spec,trActor.position,night,gameplayGrant);if(!result)return false;
 n.ready=false;selectedFind=null;trActor.rotation.y=Math.atan2(n.x-trActor.position.x,n.z-trActor.position.z);playActionMotion('Collect_Object',Math.max(850,Math.min(1800,(trAvatar?.clips.get('Collect_Object')?.duration??.85)*1000)));
 tutorialAction('gather');gameplayEvent('gather',n.type);tellActivity((spec.verb==='Catch'?'Caught ':'Gathered ')+result.count+' '+spec.label+'!');draw();return true;
}
function focusFind(type){
 const ready=wildNodes.filter(n=>n.type===type&&n.ready&&available(FORAGE[n.type],night)&&(n.area===activeArea||!activeArea));
 const n=ready.sort((a,b)=>Math.hypot(a.x-center.x,a.z-center.z)-Math.hypot(b.x-center.x,b.z-center.z))[0];if(!n)return;
 selectedFind=n;
 if(id!=='forest'){clearFishing();elev=id==='hills'&&n.area==='Orchard'?.73:1.30;angle=.18;selectView(n.x,n.z,n.area==='Orchard'?8:5.3);refreshActivities('Walk to this find and use the nearby action.');return;}
 // Look from a clear side of large trees instead of placing the camera inside the canopy.
 // Shoot a short ray outwards from the resource target; use the first open framed view.
 scene.updateMatrixWorld(true);
 const target=new T.Vector3(n.x,n.y+.55,n.z),ray=new T.Raycaster(),D=7.0;
 const candidates=[];for(const E of [.36,.50,.72,1.1])for(let i=0;i<8;i++){
 const A=.2+i*Math.PI/4,direction=new T.Vector3(Math.sin(A)*Math.cos(E),Math.sin(E),Math.cos(A)*Math.cos(E));
 ray.set(target,direction);ray.far=D+.5;
 const hit=ray.intersectObjects(root.children,true).find(h=>h.distance>.4&&h.object.visible&&h.object.parent?.visible!==false);
 candidates.push({A,E,clear:hit?hit.distance:D+.5});if(!hit)break;
 }
 const best=candidates.find(c=>c.clear>=D+.5)||candidates.sort((a,b)=>b.clear-a.clear)[0];
 elev=best.E;angle=best.A;selectView(n.x,n.z,Math.min(D,Math.max(3,best.clear-.55)));refreshActivities('Walk to this find and use the nearby action.');
}
function stopActionMotion(){if(!actionMotion)return;const wasNet=actionMotion.name==='Net_Catch';actionMotion=null;if(wasNet)bugSweep?.stop({cancel:true});if(trAvatar){trAvatar.mixer.stopAllAction();trAvatar.mixer.clipAction(trAvatar.clips.get(trMoving?'Walk':'Idle')).reset().play()}}
function playActionMotion(name,ms,loop=false){if(!trAvatar)return;const clip=trAvatar.clips.get(name);if(!clip){if(name==='Net_Catch'){trMoving=false;trAvatar.mixer.stopAllAction();trAvatar.mixer.clipAction(trAvatar.clips.get('Idle')).reset().play()}actionMotion={name,until:performance.now()+ms,action:null};return;}trMoving=false;trAvatar.mixer.stopAllAction();const action=trAvatar.mixer.clipAction(clip);action.reset().setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1);action.clampWhenFinished=!loop;action.play();actionMotion={name,action,until:performance.now()+ms}}
function updateActionMotion(dt,now){if(castArea&&actionMotion?.name==='Fish_Cast'&&now>=actionMotion.until)playActionMotion('Fish_Wait',999999,true);else if(caughtFish&&actionMotion?.name==='Fish_Reel'&&now>=actionMotion.until)playActionMotion('Fish_Catch',1700);else if(actionMotion&&!castArea&&!bugSweep?.active&&now>=actionMotion.until)stopActionMotion()}
function clearFishing(keepShadow=false){const wasFishing=!!castArea||!!caughtFish;castArea=null;castReadyAt=castExpires=0;caughtFish=null;
 if(fishBobber){root.remove(fishBobber);fishBobber=null}fishDisplay.clear({keepShadow:keepShadow===true});
 if(fishLine){root.remove(fishLine);fishLine.geometry.dispose();fishLine.material.dispose();fishLine=null}if(fishRod)fishRod.visible=false;if(wasFishing&&actionMotion?.name?.startsWith('Fish_'))stopActionMotion()}
async function ensureRod(){if(fishRod||!trActor)return;if(!rodLoad)rodLoad=loader.loadAsync('../environment/tools-v2/Fishing_Rod.glb').then(g=>{fishRod=g.scene;rodTip=fishRod.getObjectByName('ACTION_POINT_Fishing_Rod');fishRod.visible=false;trActor.add(fishRod)}).catch(e=>console.warn('Fishing rod unavailable',e));await rodLoad}
function startFishing(area){
 if(!canWalkAction()||actionMotion||castArea||caughtFish)return false;const d=fishingDocks.find(d=>d.name===area),queue=regionalFishQueue(area);
 if(!d||!fishingSpot(d,trActor.position,ground)){tellActivity('Walk to the end of the fishing pier.');return false}
 resourceState.refresh();const nextFish=resourceState.peekFish(area,queue,night);if(!nextFish){tellActivity('Let the fish return for a moment.');return false}
 clearFishing();castArea=area;castReadyAt=performance.now()+2400;castExpires=performance.now()+18000;
 const bx=d.bobberX??d.x+1.9,bz=d.bobberZ??d.end-d.sign*1.8;
 trActor.rotation.y=Math.atan2(bx-trActor.position.x,bz-trActor.position.z);
 const group=new T.Group(),rubber=new T.Mesh(new T.SphereGeometry(.095,10,8),new T.MeshLambertMaterial({color:'#ef724b'}));
 rubber.position.y=.035;group.add(rubber);const ring=new T.Mesh(new T.RingGeometry(.28,.31,26),new T.MeshBasicMaterial({color:'#d9f0df',side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.012;group.add(ring);group.position.set(bx,d.waterY??-.263,bz);group.userData.waterY=group.position.y;root.add(group);fishBobber=group;fishDisplay.cast(nextFish,{x:bx,z:bz,y:group.position.y,readyAt:castReadyAt});
 const lineGeo=new T.BufferGeometry();lineGeo.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(6),3));fishLine=new T.Line(lineGeo,new T.LineBasicMaterial({color:'#e8ddaf',transparent:true,opacity:.74}));fishLine.frustumCulled=false;root.add(fishLine);fishLine.visible=false;
 ensureRod();playActionMotion('Fish_Cast',1050);tellActivity('Line cast. Wait for a bite!');return true;
}
async function reelFromDock(area){
 if(!castArea||castArea!==area||!canWalkAction()||performance.now()<castReadyAt)return false;
 const d=fishingDocks.find(d=>d.name===area);if(!d||!fishingSpot(d,trActor.position,ground)){clearFishing();return false}
 const result=resourceState.catchFish(area,regionalFishQueue(area),night,gameplayGrant);if(!result){clearFishing();tellActivity('The fish slipped away. Try again soon.');return false}
 clearFishing(true);caughtFish={area,type:result.item,until:performance.now()+7000};const token=caughtFish;const spec=FORAGE[result.item];
 tutorialAction('fish');gameplayEvent('fish',result.item);playActionMotion('Fish_Reel',820);tellActivity('Caught '+spec.label+' · '+(spec.rarity||'Common')+'! Added to your satchel.');
 const ok=await fishDisplay.catchFish(result.item,{revealAt:performance.now()+820,fallbackURL:spec.model?'./layout-assets/'+spec.model+'.glb':undefined,onReveal:()=>{if(token===caughtFish)token.until=performance.now()+2600}});if(!ok&&token===caughtFish)token.until=Math.min(token.until,performance.now()+1500);return true;
}
const rodUp=new T.Vector3(0,1,0),rodPosition=new T.Vector3(),rodQ=new T.Quaternion(),tipWorld=new T.Vector3();
function updateFishingVisuals(dt,now){
 if(castArea&&(!canWalkAction()||now>castExpires)){clearFishing();return}
 if(caughtFish&&now>=caughtFish.until){clearFishing();return}

 if(fishBobber){fishBobber.position.y=fishBobber.userData.waterY+.025*Math.sin(now*.008)*(now>=castReadyAt?2.4:1)}
 const fishing=!!(castArea||caughtFish),hand=trAvatar?.rodHand;
 if(fishRod&&hand&&fishing){const a=actionMotion?.action,clip=a?.getClip(),times=clip?.rodTimes;let pitch=.8;
  if(times?.length){let i=1;const t=Math.min(a.time,clip.duration);while(i<times.length-1&&times[i]<t)i++;const k=Math.min(1,Math.max(0,(t-times[i-1])/(times[i]-times[i-1]||1)));pitch=clip.rodPitch[i-1]+(clip.rodPitch[i]-clip.rodPitch[i-1])*k}
  trActor.updateMatrixWorld(true);hand.getWorldPosition(rodPosition);fishRod.position.copy(trActor.worldToLocal(rodPosition));fishRod.quaternion.setFromUnitVectors(rodUp,new T.Vector3(0,Math.sin(pitch),Math.cos(pitch)).normalize());fishRod.visible=true;fishRod.updateMatrixWorld(true);
  if(fishLine&&fishBobber){const a=fishLine.geometry.attributes.position;rodTip?.getWorldPosition(tipWorld);if(!rodTip)fishRod.getWorldPosition(tipWorld);a.setXYZ(0,tipWorld.x,tipWorld.y,tipWorld.z);a.setXYZ(1,fishBobber.position.x,fishBobber.position.y,fishBobber.position.z);a.needsUpdate=true;fishLine.visible=true}
 }else if(fishRod)fishRod.visible=false;
 fishDisplay.update(dt,now,trActor);
}
function updateWalkingActions(now=performance.now()){
 if(!walkingActions)return;if(now-lastResourceRefresh>1000){lastResourceRefresh=now;resourceState.refresh();for(const n of wildNodes)n.ready=resourceState.ready(n);}
 if(now-lastActionSample<125)return;lastActionSample=now;
 const can=canWalkAction();if(!can){walkingActions.hidden=true;return}
 nearby=nearestActivity({nodes:wildNodes,docks:fishingDocks,actor:trActor.position,specs:FORAGE,night,state:resourceState,ground});
 const b=walkingActions.querySelector('.walking-action'),cancel=walkingActions.querySelector('.walking-cancel'),receipt=walkingActions.querySelector('.walking-receipt');
 const text=receiptUntil>now?actionReceipt:'';receipt.textContent=text;receipt.hidden=!text;cancel.hidden=!castArea;
 if(castArea){b.hidden=false;b.disabled=now<castReadyAt;b.textContent=now<castReadyAt?'Waiting for a bite…':'Reel in fish';}
 else if(nearby?.kind==='find'&&!actionMotion){b.hidden=false;b.disabled=false;b.textContent=(bugKind(nearby.node.type)?'Net ·':nearby.spec.verb||'Gather')+' '+nearby.spec.label;}
 else if(nearby?.kind==='fish'&&!actionMotion){const ready=resourceState.dockReady(nearby.dock.name);b.hidden=false;b.disabled=!ready;b.textContent=ready?'🎣 Fish · '+nearby.dock.name:'Fish returning…';}
 else b.hidden=true;
 walkingActions.hidden=b.hidden&&receipt.hidden&&cancel.hidden;
}
function clearSeatTest(){
 seatTestRequest++;for(const a of seatTestActors)root.remove(a);seatTestActors=[];
}
async function showSeatTest(area){
 const initial=HILLS_BENCH_TESTS[area];if(!initial)return;const moved=decorRegistry.entries.find(e=>e.raw==='Sunpetal_Picnic_Bench_SeatFit'&&Math.hypot(e.original.x-initial.x,e.original.z-initial.z)<.05);const site=moved?moved.current:initial;
 clearSeatTest();const request=seatTestRequest;
 refreshActivities('Loading Joy and Taylor’s actual avatar rigs…');
 try{
  const {preparePlazaAvatar}=await import('./plaza-wardrobe.mjs?v=relaxed-idles-1');
  const loadAvatar=url=>loader.loadAsync(url);
  const ids=['plaza_joy_hibiscus','plaza_taylor_lilybell'],slots=anchorsForBench(site.x,site.z,site.yaw,ground);
  const models=await Promise.all(ids.map(id=>preparePlazaAvatar(loadAvatar,id)));
  if(request!==seatTestRequest||activeArea!==area)return;
  const results=[];
  for(const [i,a] of models.entries()){
   const slot=slots[i],actor=new T.Group();actor.add(a.pivot);actor.rotation.y=slot.heading;actor.position.set(slot.x,slot.y,slot.z);root.add(actor);
   const clip=a.clips.get(i===0?'Chair_Sit_Idle_F':'Sit_Cross_Legged');
   if(!clip)throw Error('Missing seated animation');
   const action=a.mixer.clipAction(clip);action.play();a.mixer.setTime(Math.min(.8,clip.duration*.45));actor.updateMatrixWorld(true);
   // Match the live game's measured seat + hip anchor, rather than placing the animation on the ground.
   const hip=actor.getObjectByName('Hips'),hipWorld=hip.getWorldPosition(new T.Vector3());actor.position.add(new T.Vector3(slot.x,slot.y+.145,slot.z).sub(hipWorld));actor.updateMatrixWorld(true);
   // Check every skinned vertex, including shoes and Taylor's skirt, against the actual terrain.
   let clearance=Infinity;const v=new T.Vector3();actor.traverse(m=>{if(!m.isSkinnedMesh)return;const p=m.geometry.attributes.position;for(let j=0;j<p.count;j++){m.getVertexPosition(j,v).applyMatrix4(m.matrixWorld);clearance=Math.min(clearance,v.y-ground(v.x,v.z));}});
   results.push({look:ids[i],clip:clip.name,seat:slot.y,groundClearance:clearance});
   seatTestActors.push(actor);
  }
  document.body.dataset.benchSeatTest=JSON.stringify(results);
  angle=site.yaw+.28;elev=.30;selectView(site.x,site.z,6.7);
  refreshActivities(results.every(r=>r.groundClearance>=-.015)?'Both outfits clear the terrain at this seated frame.':'Seat alignment needs another height adjustment for one or both outfits.');
 }catch(err){console.error(err);clearSeatTest();refreshActivities('The avatar seat preview could not load.');}
}
function refreshActivities(message=''){
 if(!activityPanel)return;
 const info=destinations[activeArea];
 const title=activityPanel.querySelector('.activity-title');title.textContent=activeArea||(id==='marsh'?'Willowfen field guide':id==='hills'?'East Hills field guide':p.name+' field guide');
 const details=activityPanel.querySelector('.activity-info');
 details.textContent=info?.info||(activeArea==='Trail finds'?'Find the regional resources at irregular places along the trails.':'Choose a destination to discover local plants, critters and places to rest.');
 const bucket=activityPanel.querySelector('.activity-finds');bucket.replaceChildren();
 const ns=wildNodes.filter(n=>n.area===activeArea||activeArea==='Trail finds'&&n.area==='Trail finds');
 for(const type of new Set(ns.map(n=>n.type))){
   const spec=FORAGE[type],count=ns.filter(n=>n.type===type&&n.ready).length;
   const b=document.createElement('button');b.className='find-option';b.textContent=spec.label+' · '+count+(!available(spec,night)?(spec.night?' (night only)':' (day only)'):'');
   b.disabled=!count||!available(spec,night);b.onclick=()=>focusFind(type);bucket.append(b);
 }
 if(fishingState[activeArea]&&fishingDocks.some(d=>d.name===activeArea)){const b=document.createElement('p');const cycle=regionalFishQueue(activeArea)||[];b.textContent='Walk to the end of the pier to fish. '+new Set(cycle).size+' species may bite '+(night?'at night.':'during the day.');bucket.append(b);}
 if(id==='hills'&&HILLS_BENCH_TESTS[activeArea]&&new URL(location.href).searchParams.get('debug')==='1'){const button=document.createElement('button');button.textContent=seatTestActors.length?'Stand up':'Sit together';button.onclick=()=>{if(seatTestActors.length){clearSeatTest();refreshActivities('Both are standing.');draw()}else showSeatTest(activeArea)};bucket.append(button)}
 if(info?.rest){const b=document.createElement('button');b.textContent='Rest here';b.onclick=()=>{selectedFind=null;refreshActivities('Take a break and enjoy the view.');draw()};bucket.append(b)}
 if(!activeArea&&wildNodes.some(n=>n.area==='Trail finds')){const b=document.createElement('button');b.textContent='Find resources along the trails';b.onclick=()=>{activeArea='Trail finds';refreshActivities()};bucket.append(b)}
 testBag=readTravelState().bag;const bagEl=activityPanel.querySelector('.test-bag');bagEl.textContent=Object.keys(testBag).length?Object.entries(testBag).map(([k,v])=>(FORAGE[k]?.label||k)+' ×'+v).join(' · '):'Empty';
 activityPanel.querySelector('.activity-status').textContent=message||'';activityPanel.querySelector('summary').textContent='Foraging satchel · '+Object.values(testBag).reduce((a,b)=>a+b,0);
}
function setupForestActivities(){
 const css=document.createElement('link');css.rel='stylesheet';css.href='./region-activities.css?v=friendship-wings-1';document.head.append(css);
 activityPanel=document.createElement('section');activityPanel.className='forest-activity';activityPanel.innerHTML='<strong class="activity-title">Field guide</strong><p class="activity-info"></p><div class="activity-finds"></div><div class="activity-status" role="status"></div><details><summary>Foraging satchel</summary><p class="test-bag">Empty</p></details>';
 $('#poi').before(activityPanel);
 findMarker=document.createElement('button');findMarker.className='find-marker';findMarker.hidden=true;findMarker.onclick=()=>tellActivity('Walk closer to gather this find.');stage.append(findMarker);
 walkingActions=document.createElement('section');walkingActions.className='walking-activities';walkingActions.hidden=true;walkingActions.innerHTML='<p class="walking-receipt" role="status" aria-live="polite" hidden></p><div><button type="button" class="walking-action" hidden>Gather</button><button type="button" class="walking-cancel" hidden>Cancel</button></div>';stage.append(walkingActions);
 walkingActions.querySelector('.walking-action').onclick=()=>{if(!canWalkAction())return;if(castArea){reelFromDock(castArea);return;}const a=nearestActivity({nodes:wildNodes,docks:fishingDocks,actor:trActor.position,specs:FORAGE,night,state:resourceState,ground});if(a?.kind==='find')pickFind(a.node);else if(a?.kind==='fish')startFishing(a.dock.name);};
 walkingActions.querySelector('.walking-cancel').onclick=()=>{clearFishing();tellActivity('Fishing cancelled.');updateWalkingActions()};
 const trailButton=document.createElement('button');trailButton.textContent='Trail finds (along the paths)';trailButton.onclick=()=>{activeArea='Trail finds';selectedFind=null;refreshActivities();focusFind('blueberry')};if(id==='forest'||id==='marsh')$('#poi').append(trailButton);
 refreshActivities();
}
function proposed(){for(const r of p.routes)strip(r,.62,(x,z)=>ground(x,z)+.15,new T.MeshLambertMaterial({color:'#d1b379',side:T.DoubleSide}))}
const placements=[p.gate,...p.props??[]].filter(Boolean);
function nearSegment(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=T.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)}
function reserved(x,z){return placements.some(([i,a,b])=>Math.hypot(x-a,z-b)<(i<=8?6:3.5))||p.routes.some(r=>r.slice(1).some((b,i)=>nearSegment(x,z,r[i],b)<2.4))}
function bake(o){let g=o.geometry.clone();g.morphAttributes={};for(const k of ['position','normal']){const a=g.attributes[k];if(a&&(a.normalized||!(a.array instanceof Float32Array)||a.isInterleavedBufferAttribute)){const f=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){f[i*3]=a.getX(i);f[i*3+1]=a.getY(i);f[i*3+2]=a.getZ(i)}g.setAttribute(k,new T.BufferAttribute(f,3))}}g.applyMatrix4(o.matrixWorld);return g}
// Solid cattail clusters, no transparent cards or black-speckled foliage.
function addMarshReeds(rs,file){
 const verts=[],colors=[],faces=[],add=(x,y,z,c)=>{verts.push(x,y,z);colors.push(c.r,c.g,c.b);return verts.length/3-1};
 const green=new T.Color('#78884a'),tip=new T.Color('#a6ad69'),stem=new T.Color('#677849'),brown=new T.Color('#71503b'),top=new T.Color('#a47a51');
 function tube(x,z,y0,y1,r0,r1,c0,c1,n=7){let base=verts.length/3;for(let j=0;j<2;j++)for(let k=0;k<n;k++){let a=k*Math.PI*2/n,r=j?r1:r0;add(x+Math.cos(a)*r,j?y1:y0,z+Math.sin(a)*r,j?c1:c0)}for(let k=0;k<n;k++){let i=base+k,l=base+(k+1)%n;faces.push(i,l,l+n,i,l+n,i+n)}for(let k=1;k<n-1;k++){faces.push(base,base+k+1,base+k,base+n,base+n+k,base+n+k+1)}}
 for(let k=0;k<8;k++){let a=k*2.399+(file==='CatTail_1'?.15:.7),dx=Math.cos(a),dz=Math.sin(a),h=.44+(k%4)*.13,w=.045+(k%3)*.012,bend=.14+(k%3)*.10;let prev=null;for(let j=0;j<5;j++){let t=j/4,x=dx*(.08+bend*t*t),z=dz*(.08+bend*t*t),y=h*(t-.12*t*t)-.045,ww=w*(1-t*.92),c=green.clone().lerp(tip,t*.75);const row=[add(x-dz*ww,y,z+dx*ww,c),add(x,y+.018*Math.sin(t*Math.PI),z,c),add(x+dz*ww,y,z-dx*ww,c)];if(prev)for(let n=0;n<2;n++)faces.push(prev[n],row[n],prev[n+1],prev[n+1],row[n],row[n+1]);prev=row;}}
 for(let k=0;k<3;k++){let x=(k-1)*.115,z=(k%2-.5)*.16,h=.61+(k%3)*.10;tube(x,z,-.03,h,.014,.011,stem,green);tube(x,z,h-.045,h+.09,.036,.042,brown,brown);tube(x,z,h+.09,h+.13,.042,.024,brown,top);tube(x,z,h+.13,h+.17,.008,.005,stem,tip,5)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(faces);g.computeVertexNormals();const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const group=new Map();for(let i=0;i<rs.length;i++){const r=rs[i];if(i%3===1)continue;const key=Math.floor(r[0]/20)+','+Math.floor(r[1]/20);if(!group.has(key))group.set(key,[]);group.get(key).push(r)}
 for(const chunk of group.values()){const m=new T.InstancedMesh(g,mat,chunk.length),o=new T.Object3D();for(const [j,[x,z,s,yaw]] of chunk.entries()){o.position.set(x,worldGround(x,z)-.025,z);o.rotation.y=yaw;o.scale.setScalar(Math.max(.83,s*1.25));o.updateMatrix();m.setMatrixAt(j,o.matrix)}m.computeBoundingSphere();root.add(m);forestDetails.push({ins:m,x:chunk.reduce((a,r)=>a+r[0],0)/chunk.length,z:chunk.reduce((a,r)=>a+r[1],0)/chunk.length})}
}
async function scatter(file,rs){if(!rs.length)return;const sourceFile=file;const partRefs=new Map(rs.map(r=>[r,[]]));if(/Tree|Far|Shrub|Bush|Rock|cactus|palm|blossom/i.test(file))for(const [x,z,s] of rs)lightingObstacles.push({x,z,r:Math.min(2.1,Math.max(.55,(/Tree|Far|palm|blossom/i.test(file)?1.04:.79)*s)),name:file});if(id==='marsh'&&/^CatTail_[12]$/.test(file)){addMarshReeds(rs,file);return;}if(id==='forest'&&(file==='Bush_Common'||file==='Bush_Common_Flowers'))file=file==='Bush_Common'?'Forest_Soft_Shrub':'Forest_Blooming_Shrub';if(isField&&/^Grass_Common_(Tall|Short)$/.test(file)){addSoftGrass(T,root,rs,file,p.bounds,forestDetails,id==='hills'?hillsGround:null);return;}const base=await load(file);if(closed)return;base.updateMatrixWorld(true);const treeBounds=new T.Box3().setFromObject(base),size=treeBounds.getSize(new T.Vector3());
 const groups=new Map();for(const r of rs){const k=isField&&rs.length>18?Math.floor(r[0]/20)+','+Math.floor(r[1]/20):'all';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
 base.traverse(o=>{if(!o.isMesh)return;const g=bake(o),wind=isTreeAsset(file)?treeBreeze.preparePart(g,o.material,treeBounds,new T.Matrix4(),{owned:true}):null;for(const chunk of groups.values()){const ins=new T.InstancedMesh(g,wind?.material??o.material,chunk.length),obj=new T.Object3D();chunk.forEach(([x,z,s,r],i)=>{obj.position.set(x,id==='forest'&&/^Grass_Common_(Tall|Short)$/.test(file)?forestGrassSeatY(x,z,s,file,p.bounds):ground(x,z),z);obj.rotation.set(0,r,0);obj.scale.setScalar(s);obj.updateMatrix();ins.setMatrixAt(i,obj.matrix);partRefs.get(chunk[i]).push([ins,i])});if(wind?.active)treeBreeze.applyPart(ins,wind);ins.instanceMatrix.needsUpdate=true;ins.computeBoundingSphere();root.add(ins);if(isField&&(/Grass_|Fern_|Mushroom_|Chanterelle|Flower_[34]_Group|Twig_Bundle/.test(file)||(['marsh','hills'].includes(id)&&/Forest_.*Shrub|CatTail/.test(file)))){const x=chunk.reduce((a,r)=>a+r[0],0)/chunk.length,z=chunk.reduce((a,r)=>a+r[1],0)/chunk.length;forestDetails.push({ins,x,z});}}});if(editableName(file)){for(const r of rs){const [x,z,s,yaw]=r,parts=partRefs.get(r);if(!parts.length)continue;const obstacle=lightingObstacles.find(a=>a.x===x&&a.z===z&&a.name===sourceFile);decorRegistry.addInstance(file,x,z,yaw,s,{size:size.clone().multiplyScalar(s),parts,onMove:t=>{if(obstacle){obstacle.x=t.x;obstacle.z=t.z}for(const [mesh] of parts)mesh.userData.decorChanged=true;}});}}}
async function trees(){const M={forest:[7,.84,['Oak','Birch','Pine']],meadow:[19,.32,['Oak','Birch']],hills:[16,.40,['Oak','Birch','Pine']],marsh:[15,.37,['Willow','Willow','Birch']],desert:[22,0,[]],beach:[20,0,[]]};const [step,chance,species]=M[id]??M.meadow;
let s=20261215;const rnd=()=>((s=(1664525*s+1013904223)>>>0)/4294967296),records={},trees=[];
function rec(X,Z,kind,r3,r4){if(!inBounds(X,Z)||!growsHere(X,Z,1.6)||reserved(X,Z)||trees.some(([a,b])=>Math.hypot(X-a,Z-b)<3.2))return;trees.push([X,Z]);let near=Math.hypot(X-p.focus[0],Z-p.focus[1])<28,name=kind+(near?'_Tree':'_Far');(records[name]??=[]).push([X,Z,.85+r3*.3,r4*Math.PI*2])}
if(chance)for(let x=-400;x<400;x+=step)for(let z=-400;z<400;z+=step){const X=x+(rnd()-.5)*step*.9,Z=z+(rnd()-.5)*step*.9,r=rnd(),r2=rnd(),r3=rnd(),r4=rnd();if(!inBounds(X,Z)||r>chance||biomeAt(X,Z)!==id)continue;rec(X,Z,species[Math.min(species.length-1,Math.floor(r2*species.length))],r3,r4)}
if(id==='marsh')for(const [x,z,rx,rz] of PONDS)for(let a=.5;a<6.28;a+=1.3)rec(x+Math.cos(a)*(rx+8),z+Math.sin(a)*(rz+8),'Willow',rnd(),rnd())
if(id==='forest')for(let i=0;i<80;i++){const x=p.focus[0]+(rnd()-.5)*85,z=p.focus[1]+(rnd()-.5)*85;if(biomeAt(x,z)==='forest'&&Math.hypot(x-p.focus[0],z-p.focus[1])>11)rec(x,z,species[Math.floor(rnd()*species.length)],rnd(),rnd())}
if(trees.length){const g=new T.CircleGeometry(1,14);g.rotateX(-Math.PI/2);const mat=new T.MeshBasicMaterial({color:'#305236',transparent:true,opacity:.20,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),m=new T.InstancedMesh(g,mat,trees.length),obj=new T.Object3D();trees.forEach(([x,z],i)=>{obj.position.set(x,worldGround(x,z)+.05,z);obj.scale.set(2.0,1,1.65);obj.updateMatrix();m.setMatrixAt(i,obj.matrix)});root.add(m)}
const flowerFiles=id==='forest'?['Chanterelle_Patch','Flower_3_Group','Bush_Common_Flowers']:id==='marsh'?['Mint_Ready','Flower_4_Group']:id==='desert'?['16_Desert_Agave']:id==='beach'?['Sea_Thrift_Dune_Grass']:['Lavender_Ready','Chamomile_Ready','Flower_3_Group','Bush_Common_Flowers'];const flowers={};const n=id==='forest'?70:id==='desert'?11:id==='beach'?0:55;
for(let j=0;j<n;j++){const x=p.focus[0]+(rnd()-.5)*78,z=p.focus[1]+(rnd()-.5)*78;if(!inBounds(x,z)||worldWaterBlocks(x,z,worldGround(x,z))||worldGround(x,z)<-.24||reserved(x,z)||(!['desert','beach'].includes(id)&&!growsHere(x,z,.5)))continue;const f=flowerFiles[Math.floor(rnd()*flowerFiles.length)];(flowers[f]??=[]).push([x,z,.85+rnd()*.7,rnd()*6.28])}
if(id==='desert'){flowers['15_Desert_Sandstone_Cluster']=[[-124,-233,2.2,.8],[-129,-225,1.65,2],[-116,-241,1.7,-.5],[-58,-230,2.4,1.9],[-61,-237,1.8,1.2],[-111,-184,1.4,1.2]];for(let j=0;j<8;j++){const x=-75+(rnd()-.5)*9,z=-224+(rnd()-.5)*7;if(!reserved(x,z))(flowers['16_Desert_Agave']??=[]).push([x,z,.65+rnd()*.45,rnd()*6.28])}}
if(id==='beach'){const dune=flowers['Sea_Thrift_Dune_Grass']=[];for(const [x,z,w,l,n]of [[16.9,266.6,2.5,1.9,7],[29.9,263.8,2.6,1.9,8],[48,267.6,2.75,1.4,8],[57.5,270.65,2.4,1.15,7],[66.3,272.1,2.25,1.28,6]])for(let j=0;j<n;j++){const a=j*2.4,r=Math.sqrt((j+.4)/n),X=x+Math.cos(a)*w*r,Z=z+Math.sin(a)*l*r;if(!reserved(X,Z))dune.push([X,Z,.6+rnd()*.4,a])}}
if(id==='marsh'){const reed=flowers['CatTail_1']=[],reed2=flowers['CatTail_2']=[];for(const [x,z,rx,rz]of PONDS)for(let a=0;a<6.28;a+=.4){const X=x+Math.cos(a)*(rx+1.2),Z=z+Math.sin(a)*(rz+1.1);if(!reserved(X,Z))(rnd()<.5?reed:reed2).push([X,Z,.6+rnd()*.4,rnd()*6.28])}for(const f of ['Water_Lily_Leaf_1','Water_Lily_Blossom_1']){const base=await load(f);for(const [x,z,rx,rz]of PONDS)for(let j=0;j<6;j++)await asset(f,x+(rnd()-.5)*rx,z+(rnd()-.5)*rz,rnd()*6.28,.7+rnd()*.45,-.27)}}
await Promise.all([...Object.entries(records),...Object.entries(flowers)].map(([name,rs])=>scatter(name,rs)))}
// Five short, independently inspectable fishing docks. Ends over deep water,
// approach ramp begins on dry bank. Planks and posts are grouped as one lightweight mesh per dock.
function buildMarshPonds(f,docks=marshDocks){
 const pondCanvas=document.createElement('canvas');pondCanvas.width=pondCanvas.height=256;const pc=pondCanvas.getContext('2d'),pg=pc.createRadialGradient(128,128,10,128,128,128);pg.addColorStop(0,'#3d929a');pg.addColorStop(.65,'#55adae');pg.addColorStop(.88,'#77c3b1');pg.addColorStop(1,'#a2cdb1');pc.fillStyle=pg;pc.fillRect(0,0,256,256);const texture=new T.CanvasTexture(pondCanvas);texture.colorSpace=T.SRGBColorSpace;
 const texImage=new Image();texImage.onload=()=>{pc.globalAlpha=.18;pc.globalCompositeOperation='soft-light';pc.drawImage(texImage,0,0,256,256);pc.globalAlpha=1;pc.globalCompositeOperation='source-over';texture.needsUpdate=true;draw()};texImage.src='./layout-assets/'+(id==='hills'?'lake_color':'pond_color')+'.webp';
 const waterMat=new T.MeshPhongMaterial({map:texture,color:'#ffffff',shininess:68,transparent:true,opacity:.94,side:T.DoubleSide});
 const plankMats=['#ad8158','#b88e62','#a77c55','#bd946b'].map(color=>new T.MeshLambertMaterial({color})),poleMat=new T.MeshLambertMaterial({color:'#80603e'}),geo=new T.BoxGeometry(1,1,1);
 const placeBox=(mat,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);root.add(m);return m};
 const leafMat=new T.MeshBasicMaterial({color:'#285a54',transparent:true,opacity:.46,depthWrite:false,side:T.DoubleSide});
 const rippleMat=new T.MeshBasicMaterial({color:'#c1eee2',transparent:true,opacity:.30,depthWrite:false,side:T.DoubleSide});
 for(let index=0;index<docks.length;index++){
  const d=docks[index],m=new T.Mesh(new T.CircleGeometry(1,64),waterMat);m.rotation.x=-Math.PI/2;m.scale.set(d.rx*(id==='hills'?1.34:1.08),d.rz*(id==='hills'?1.34:1.08),1);m.position.set(d.x,-.285,d.z);root.add(m);
  const length=Math.abs(d.start-d.end),n=Math.ceil(length/.34),dy=ground(d.x,d.start)+.065,deckY=Math.max(.04,dy-.06),offset=d.end-d.start;
  for(let i=0;i<n;i++){let t=(i+.5)/n,z=d.start+offset*t,h=dy+(deckY-dy)*Math.min(1,t*3);placeBox(plankMats[i%4],d.x,h,z,2.1,.12,length/n-.018);}
  for(let t of [.12,.49,.9])for(let side of [-1,1]){let z=d.start+offset*t,x=d.x+side*.96,g=ground(x,z),top=deckY+.18;placeBox(poleMat,x,(g+top)/2,z,.16,Math.max(.18,top-g),.16)}
  // wider end landing where two players can fish.
  for(let j=0;j<4;j++){let z=d.end+d.sign*(j*.32-.48);placeBox(plankMats[j%4],d.x,deckY,z,2.65,.12,.305);}
  // A few subtle surface rings and anonymous fish shadows, not visible fish models.
  for(let j=0;j<5;j++){let a=j*2.399+index*.73,rr=.15+(j%3)*.13,x=d.x+Math.cos(a)*d.rx*rr,z=d.z+Math.sin(a)*d.rz*rr;if(ground(x,z)>-.5)continue;
    let fish=new T.Mesh(new T.CircleGeometry(1,16),leafMat);fish.rotation.set(-Math.PI/2,0,a);fish.scale.set(.40+j*.035,.13+j*.008,1);fish.position.set(x,-.278,z);root.add(fish);
    let ring=new T.Mesh(new T.RingGeometry(.44,.48,28),rippleMat);ring.rotation.x=-Math.PI/2;ring.position.set(x+.8,-.275,z+.65);root.add(ring);
  }
 }
 for(const [file,x,z,s,yaw] of f.waterRecords)schedule(asset(file,x,z,yaw,s,-.265),file);
}
async function build(){let terrain=null;if(isMountain){mount=await createMountainZone(T,scene,{low:true,travelGates:true});for(const mesh of mount.root.children){if(mesh.isInstancedMesh&&isTreeAsset(mesh.name)){mesh.geometry.computeBoundingBox();const wind=treeBreeze.preparePart(mesh.geometry,mesh.material,mesh.geometry.boundingBox);treeBreeze.applyPart(mesh,wind);if(wind.active)mesh.computeBoundingSphere();}}const gate=createWinterGate(T,{unlocked:true});gate.group.position.set(-261.75,ground(-261.75,26.65),26.65);root.add(gate.group);mount.updatePlayer(p.focus[0],p.focus[1]);if(id==='mountain'){
  const mx=-291,mz=-39;const road=[[-267,-12],[-276,-19],[-284,-25],[-290,-34],[-291,-36.4]];
  // Mine road is painted onto the original terrain by winter-christmas.mjs.
  schedule(asset('13_East_Hills_Mine_Entrance',mx,mz,0,1.60).then(o=>{
    const shape=new T.Shape();shape.moveTo(-1.16,0);shape.lineTo(1.16,0);shape.lineTo(1.16,1.85);shape.quadraticCurveTo(1.05,2.55,0,2.55);shape.quadraticCurveTo(-1.05,2.55,-1.16,1.85);shape.closePath();const tunnel=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:'#292d35',side:T.DoubleSide}));tunnel.position.set(mx,ground(mx,mz+.72)-.035,mz+.72);root.add(tunnel);
  }),'Mountain mine');
  for(const [x,z,s,r] of [[-295,-40,1.8,.4],[-287,-40,1.5,.7],[-294,-43,2.1,.1],[-291,-45,1.8,1.7],[-288,-43,1.7,.5]])schedule(asset('Rock_Medium_2',x,z,r,s),'Mine rock shoulder');
  schedule(asset('tp-street_lantern',-294,-35,0,.8),'Mine lantern');schedule(asset('direction_signpost',-284,-27,.5,.8),'Mine trail sign');
 }}
else if(id==='village'){for(const file of ['hub_ground','hub_buildings','hub_decor'])schedule(asset(file,0,0,0,1,0).then(o=>{if(file==='hub_buildings'&&o)o.traverse(n=>{if(n.name.startsWith('asset_01 '))n.visible=false})}),file)}
else{terrain=groundMesh();waters();paths();if(id==='forest'){
const f=forestScatter(p.bounds);picnicCloth();
const activityPromise=buildForestFinds(f);schedule(activityPromise,'forest gathering models');
for(const [file,x,z,yaw,scale] of [['tg-bread_roll',-197.65,217.25,0,.82],['tg-cookie',-197.3,217.75,.3,.65],['kr-bowl',-196.55,217.95,0,.43],['tg-bread_roll',-196.55,217.95,.2,.55]])schedule(asset(file,x,z,yaw,scale,ground(x,z)+(file==='tg-bread_roll'&&x===-196.55?.17:.06)),file);
for(const [file,x,z,yaw,scale] of forestLandmarks)schedule(asset(file,x,z,yaw,scale),file);schedule(forestGroundTexture(T,p.bounds,f.trees).then(tex=>{terrain.material=new T.MeshLambertMaterial({map:tex,color:'#fff5e0'});terrain.geometry.deleteAttribute('color')}),'painted forest floor');
schedule(Promise.all(Object.entries(f.records).map(([name,rs])=>scatter(name,rs))),'forest groves');document.body.dataset.forestTrees=f.trees.length;document.body.dataset.forestGroundItems=f.groundItems.length;
}else if(id==='marsh'){const f=marshScatter(p.bounds);schedule(marshTexture(T,p.bounds,f.trees).then(tex=>{terrain.material=new T.MeshLambertMaterial({map:tex,color:'#fff8e8'});terrain.geometry.deleteAttribute('color')}),'marsh terrain');schedule(buildForestFinds(f),'marsh gathering models');for(const [file,x,z,yaw,s] of marshLandmarks)schedule(asset(file,x,z,yaw,s),file);buildMarshPonds(f);schedule(Promise.all(Object.entries(f.records).map(([file,rs])=>scatter(file,rs))),'marsh foliage');document.body.dataset.marshPonds=marshDocks.length;document.body.dataset.marshTrees=f.trees.length;}else if(id==='hills'){
 const f=hillsScatter(p.bounds);schedule(hillsTexture(T,p.bounds,f.trees).then(tex=>{terrain.material=new T.MeshLambertMaterial({map:tex,color:'#fff7df'});terrain.geometry.deleteAttribute('color')}),'hills terrain');schedule(buildForestFinds(f),'hills gathering models');
 for(const [file,x,z,yaw,s] of hillsLandmarks)schedule(asset(file==='tp-bench'?'Sunpetal_Picnic_Bench_SeatFit':file,x,z,yaw,file==='tp-bench'?BENCH_SCALE:s),file);
 for(const q of HILLS_PICNICS){picnicCloth(q.x,q.z,q.color,q.edge,3.0,2.2);for(const [file,dx,dz,scale] of (q.x===128?[['apple_fruit',-.68,.2,1.1],['peach_fruit',-.40,.35,1.0],['cherry_fruit',-.15,.21,1.1],['kr-bowl',.42,-.49,.48]]:q.x===243?[['tg-cookie',-.55,.25,.78],['tg-cookie',-.17,.4,.61],['kr-bowl',.42,-.49,.48]]:[['tg-bread_roll',-.65,.2,.75],['tg-cookie',.03,.4,.68],['kr-bowl',.42,-.49,.48]])){const x=q.x+dx,z=q.z+dz;schedule(asset(file,x,z,.27,scale,ground(x,z)+.07),file);}}
 document.body.dataset.hillsPicnics=HILLS_PICNICS.length;
 buildMarshPonds(f,[lake]);schedule(Promise.all(Object.entries(f.records).map(([file,rs])=>scatter(file,rs))),'hills foliage');
 document.body.dataset.hillsTrees=f.trees.length;document.body.dataset.hillsFinds=f.resources.length;
 }else if(!finalRegion?.buildRegion||id==='beach')schedule(trees(),'tree layout');for(const b of BUS_ROUTE.filter(b=>inBounds(b.x,b.z)&&!b.inHub))schedule(asset('Sunpetal_Bus_Stop',b.x,b.z,b.yaw,1,ground(b.x,b.z)-.14),b.name);
for(const c of COOKOUTS.filter(c=>p.cookouts?.includes(c.id))){const file=c.asset.replace('.glb.gz','');schedule(asset(file,...c.local,0,1,c.padY).then(node=>cookoutNodes.set(c.id,{node,file})),c.label);}
if(id==='beach'){schedule(asset('Sunpetal_Fishing_Pier',23,285.5,Math.PI,[1.34,1.22,2.06],-.32),'Cookout pier');schedule(asset('Sunpetal_Fishing_Pier',52,284,Math.PI+.13,[1.1,1.03,1.58],-.32),'Cove pier');for(const [x,z,r,f]of[[58.3,276.25,.32,'Round'],[62.9,278.05,1.25,'Long']])schedule(asset('Tide_Pool_'+f,x,z,r,1.6).then(o=>{o?.traverse(n=>{if(n.isMesh&&/water|surface/i.test(n.name))n.material=waterMaterial.clone()})}),'tide pool')}}
if(id==='beach')await Promise.all(pending);
if(finalRegion?.buildRegion){ await finalRegion.buildRegion({T,root,scene,ground,asset,scatter,schedule,strip,p,id,mount,terrain,reserved,worldWaterBlocks,worldGround,worldColor,PATHS,COOKOUTS,picnicCloth}); }
if(isMountain){
 for(const o of root.children.filter(o=>/Frostwood pine|Lantern garden fir/.test(o.name)))decorRegistry.addObject(o,o.name,{force:true});
 for(const mesh of mount.root.children.filter(o=>o.isInstancedMesh&&/Original (Festival firs|Mountain pine LOD)/.test(o.name))){
  mesh.geometry.computeBoundingBox();const size=mesh.geometry.boundingBox.getSize(new T.Vector3());
  for(let i=0;i<mesh.count;i++){const m=new T.Matrix4(),pos=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();mesh.getMatrixAt(i,m);m.decompose(pos,q,s);const {x,z}=pos;if(!inBounds(x,z)||id==='mountain'&&x>=-300&&x<=-212&&z>=-36&&z<=77)continue;
   const rec=mount.treeObstacle(x,z);if(!rec)continue;const ent=decorRegistry.addInstance(mesh.name.includes('Festival')?'Snowy fir tree':'Mountain pine tree',x,z,new T.Euler().setFromQuaternion(q,'YXZ').y,s.x,{size:size.clone().multiplyScalar(s.x),parts:[[mesh,i]],offset:pos.y-ground(x,z),force:true,onMove:t=>{mount.moveTreeObstacle(rec,t.x,t.z);mesh.userData.decorChanged=true;}});if(ent)ent.mountainObstacle=rec;
  }
 }
}
if(finalRegion?.createFinds){const nodes=await finalRegion.createFinds(id,{ground,p,mount});schedule(buildForestFinds(nodes),'regional collectible models');}
if(!['meadow','desert','beach','mountain','festival'].includes(id))proposed();
for(const [i,x,z,r] of placements)schedule(asset(assetNames[i],x,z,r,id==='hills'&&i===13?1.48:1),assetNames[i]);
await Promise.all(pending);lights=await buildBiomeLights({T,root,scene,id,p,ground,asset,mount,wildNodes,scatterObstacles:lightingObstacles});}
function selectView(x,z,d){if(travel?.busy)return;cameraGestures.reset();if(decorator?.active)decorator.close();if(travelWalk)stopWalking();center.set(x,ground(x,z)+1,z);dist=d;mount?.updatePlayer(x,z);draw()}
const pinEls=p.points.map(([n,x,z])=>{const e=document.createElement('div');e.className='pin';e.textContent=n;labels.append(e);const b=document.createElement('button');b.textContent=n;b.onclick=()=>{if(isField){if(id==='hills'&&activeArea!==n)clearSeatTest();if(fishingDocks.length&&activeArea!==n)clearFishing();activeArea=n;selectedFind=null;refreshActivities();elev=n==='Forest arrival'||n==='Marsh arrival'||n==='East Hills arrival'?.50:.73;angle=n==='Forest arrival'?Math.PI-.54:n==='Marsh arrival'?Math.PI-.2:n==='East Hills arrival'?Math.PI/2-.12:n==='Ancient grove'?.75:.12;selectView(x,z,n==='Forest arrival'?17:id==='marsh'?29:id==='hills'?(n==='Blossom lake'?48:n==='Orchard'?51:25):id==='mountain'?34:22)}else selectView(x,z,14)};$('#poi').append(b);return {e,x,z}})
if(isField)setupForestActivities();
if(id==='mountain'){const b=document.createElement('button');b.textContent='Enter Frostvein Mine';b.onclick=()=>location.href='./mine-layout.html';$('#poi').append(b);}
function validateDecor(e,t,items){
 const r=e.r,rr=Math.max(.12,r),layers=layerExemptions(e,t,items);const relicBlock=relics?.decorateBlock(t.x,t.z,rr);if(relicBlock)return relicBlock;const farmBlock=farming?.decorateBlock(t.x,t.z,rr);if(farmBlock)return farmBlock;const npcBlock=npcHomesDecorBlock(id,t.x,t.z,rr);if(npcBlock)return npcBlock;if(!inBounds(t.x,t.z,-(rr+.35)))return 'Keep items inside this biome.';
 const g=REGIONS[id];if(Math.hypot(t.x-g.x,t.z-g.z)<4.4+rr)return 'Keep the travel gate approach clear.';
 if(BUS_STOPS[id].some(b=>Math.hypot(t.x-b.x,t.z-b.z)<3.8+rr))return 'Keep the bus stop approach clear.';
 if(cookoutReserved(t.x,t.z,rr))return 'Keep the cooking and seating station clear.';
 const H=ground(t.x,t.z);for(const [dx,dz] of [[0,0],[rr,0],[-rr,0],[0,rr],[0,-rr]]){
  const x=t.x+dx,z=t.z+dz,h=ground(x,z);
  if(worldWaterBlocks(x,z,h)||(id==='beach'&&h<-.43)||fishingDocks.some(d=>d.rx&&Math.hypot((x-d.x)/d.rx,(z-d.z)/d.rz)<1.02))return 'Place the item on dry land.';
  if(Math.abs(h-H)>.35)return 'Choose a flatter spot.';
 }
 if(bridgeTop(t.x,t.z)!==null)return 'Keep the bridge clear.';
 if(id==='mountain'&&Math.hypot(t.x+291,t.z+39)<6+rr)return 'Keep the mine entrance clear.';
 if(id==='festival'&&Math.hypot(t.x+267,t.z+1)<19+rr)return 'Keep the skating rink clear.';
 const route=[...PATHS.map(x=>({pts:x.pts,w:1.25})),...p.routes.map(pts=>({pts,w:.85}))];let road=route.some(q=>q.pts.slice(1).some((b,i)=>nearSegment(t.x,t.z,q.pts[i],b)<q.w+rr+.15));
 if(id==='forest')road||=forestPathClearance(t.x,t.z)<rr+.15;
 if(id==='marsh')road||=marshPathClearance(t.x,t.z)<rr+.15;
 if(id==='hills')road||=hillsPathClearance(t.x,t.z)<rr+.15;
 if(road)return 'Keep main walking trails clear.';
 if(lockedProps.some(o=>Math.hypot(t.x-o.x,t.z-o.z)<rr+o.r))return 'That spot is reserved for a fixed fixture.';
 if(wildNodes.some(n=>!bugKind(n.type)&&Math.hypot(t.x-n.x,t.z-n.z)<rr+.35))return 'Keep a collectible spot accessible.';
 if(items.some(o=>o!==e&&!layers.allowed.has(o)&&Math.hypot(t.x-o.current.x,t.z-o.current.z)<rr+o.r+.04))return 'Another prop is in that spot.';
 if(isMountain&&mount&&!mount.walkable(t.x,t.z,e.mountainObstacle))return 'Keep fixed winter scenery and approaches clear.';
 return null;
}
async function setupDecorator(){let prior=null,lastBuild=null;
 buildCameraRig=createBuildCameraRig({read:()=>({target:center,angle,elev,distance:dist}),write:q=>{center.set(q.target.x,q.target.y,q.target.z);angle=q.angle;elev=q.elev;dist=q.distance},draw,viewport:()=>({width:stage.clientWidth,height:stage.clientHeight}),fov:camera.fov,limits:()=>({x:[p.bounds[0]-5,p.bounds[1]+5],z:[p.bounds[2]-5,p.bounds[3]+5],distance:[4.5,Math.max(p.bounds[1]-p.bounds[0],p.bounds[3]-p.bounds[2])*1.6]})});
 const cameraOps={...buildCameraRig,center:()=>center,pan:(dx,dy)=>{buildCameraRig.pan(dx,dy);center.y=ground(center.x,center.z)+.55;mount?.updatePlayer(center.x,center.z);draw()},frame:()=>{const q=buildCameraRig.snapshot(),x=prior?.center.x??center.x,z=prior?.center.z??center.z;buildCameraRig.restore({...q,target:[x,ground(x,z)+.55,z],distance:24});mount?.updatePlayer(center.x,center.z);draw()}};

 const catalogRuntime=createCatalogRuntime({T,treeBreeze,region:id,registry:decorRegistry,scene,root,loader,ground,validate:validateDecor,
  bind:info=>{let obstacle=null;return {attach:e=>{if(!info.solid)return;obstacle??={x:e.current.x,z:e.current.z,r:e.r,name:info.raw};if(!lightingObstacles.includes(obstacle))lightingObstacles.push(obstacle);e.obstacle=obstacle;},detach:()=>{const i=lightingObstacles.indexOf(obstacle);if(i>=0)lightingObstacles.splice(i,1);},move:t=>{if(obstacle){obstacle.x=t.x;obstacle.z=t.z}}};}});
 await catalogRuntime.restore();decorator=mountDecorator({catalogRuntime,T,region:id,registry:decorRegistry,scene,camera,canvas:renderer.domElement,stage,renderer,validate:validateDecor,cameraOps,redraw:draw,canEdit:()=>!worldSeating?.active&&!travel?.busy&&!travel?.active,focusItem:e=>{buildCameraRig.focus({x:e.current.x,y:ground(e.current.x,e.current.z)+.55,z:e.current.z});mount?.updatePlayer(center.x,center.z)},onMode:on=>{cameraGestures.reset();buildCameraRig.stop();if(on){prior={walking:travelWalk,center:center.clone(),angle,elev,dist,showPins};stopWalking();clearFishing();clearSeatTest();selectedFind=null;showPins=false;$('#pins').setAttribute('aria-pressed','false');const nearby=lastBuild&&(!prior.walking||Math.hypot(prior.center.x-lastBuild.target[0],prior.center.z-lastBuild.target[2])<28);if(nearby)buildCameraRig.restore(lastBuild,false);else{elev=.95;dist=prior.walking?19:Math.min(36,Math.max(18,dist*.50));center.y=ground(center.x,center.z)+.55;}}else if(prior){lastBuild=buildCameraRig.snapshot();({angle,elev,dist,showPins}=prior);center.copy(prior.center);$('#pins').setAttribute('aria-pressed',showPins);if(prior.walking&&trActor){travelWalk=true;trActor.visible=true;trButtons.hidden=false;trToggle.setAttribute('aria-pressed','true');renderer.setPixelRatio(Math.min(1,devicePixelRatio));lastDrawSize='';}prior=null;}mount?.updatePlayer(center.x,center.z);draw();}})}
function draw(){if(closed)return;rides?.updateUI();residentHomes?.update();const w=stage.clientWidth,h=stage.clientHeight;if(lastDrawSize!==w+"x"+h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(travelWalk&&!decorator?.active)dist=Math.max(dist,avatarZoomMin(camera.fov,camera.aspect));lastDrawSize=w+"x"+h;}const r=dist*Math.cos(elev);camera.position.set(center.x+Math.sin(angle)*r,center.y+Math.sin(elev)*dist,center.z+Math.cos(angle)*r);if(travelWalk&&!decorator?.active)camera.position.y=Math.max(camera.position.y,movementGround(camera.position.x,camera.position.z)+.38);document.body.dataset.cameraDistance=dist.toFixed(2);const aim=center.clone();if(skyView&&travelWalk&&!decorator?.active)aim.y+=dist*.48;camera.lookAt(aim);camera.updateMatrixWorld(true);atmosphere.update(camera,night);document.body.dataset.skyPhase=night?'night':'day';if(isField){for(const a of forestDetails){a.ins.visible=a.ins.userData.decorChanged||id==='meadow'||dist<105&&Math.hypot(a.x-center.x,a.z-center.z)<Math.max(24,dist*.72);}}if(isField)updateForestFinds();lights?.update(night,center);gateMagic?.update();treeBreeze.update();renderer.render(scene,camera);const used=[];for(const a of pinEls){const v=new T.Vector3(a.x,ground(a.x,a.z)+3,a.z).project(camera);let on=showPins&&v.z<1&&Math.abs(v.x)<.96&&Math.abs(v.y)<.92;const px=(v.x+1)*w/2,py=(1-v.y)*h/2;if(isField&&on&&dist>65){on=!used.some(([x,y])=>Math.abs(px-x)<106&&Math.abs(py-y)<27);if(on)used.push([px,py])}a.e.style.display=on?'block':'none';if(on){a.e.style.left=((v.x+1)*w/2)+'px';a.e.style.top=((1-v.y)*h/2)+'px'}}$('#stats').textContent='Explore '+p.name;}
for(const [k,v]of Object.entries(plans)){const b=document.createElement('button');b.textContent=v.name;b.setAttribute('aria-pressed',k===id);b.onclick=()=>{if(travel?.busy)return;if(k==='village'){location.href='./town-square.html?v=friendship-wings-1';return;}const u=new URL(location.href);u.search='';u.searchParams.set('biome',k);u.searchParams.set('v','friendship-wings-1');location.href=u};$('#zones').append(b)}
$('#title').textContent=p.name;$('#desc').textContent=({"meadow":"A sunny place for gathering berries and herbs, picnics, butterflies and a little gardening magic.","forest":"Follow winding woodland trails beneath the trees. Discover mushrooms, herbs, berries and quiet places to rest.","marsh":"Wander muddy banks and peaceful willow ponds. Gather lilies and cattails, watch dragonflies and fish from the lakeside docks.","hills":"Pick fruit in the orchard, discover flowers along the countryside paths and watch the sunset over Blossom Lake.","desert":"Walk the warm sandstone trails, gather agave and amber sunstones, and rest among the flowering cacti.","mountain":"Explore the snowy foothills, find frost crystals and warm up by the Snow Hearth. Frostvein Mine lies beyond the ridge.","festival":"Glide over the Lantern Ice Rink, visit the winter stalls, and follow the glowing paths beneath the Solstice tree.","beach":"Explore sandy shores and tide pools, gather shells and driftwood, and enjoy a quiet evening overlooking the sea.","village":"Visit the village square and meet your neighbors."})[id]||p.name;if(isField){document.querySelector('aside p small').textContent=id==='marsh'?'Visit a pond to gather, catch critters or fish. Look for fireflies, Mooncap and golden koi at night.':id==='hills'?'Harvest orchard fruit, gather wild plants, catch insects or fish at the lake.':'Explore a trail and gather local treasures. Some finds appear after dark.';$('#focus').textContent=id==='marsh'?'Full marsh':id==='hills'?'Full hills':id==='forest'?'Full forest':'Full region';}$('#focus').onclick=()=>{elev=isField?1.52:.88;if(isField){activeArea=null;selectedFind=null;if(id==='hills')clearSeatTest();if(fishingDocks.length)clearFishing();refreshActivities()}selectView(...p.focus)};$('#overview').onclick=()=>{const [a,b,c,d]=p.bounds;if(isField){elev=1.52;angle=0;activeArea=null;selectedFind=null;if(id==='hills')clearSeatTest();if(fishingDocks.length)clearFishing();refreshActivities();}selectView((a+b)/2,(c+d)/2,Math.max(b-a,d-c)*(isField?1.38:1.7))};const zoomButton=f=>{if(decorator?.active&&buildCameraRig){buildCameraRig.zoom(f)}else cameraZoom.scale(f)};$('#plus').onclick=()=>zoomButton(.82);$('#minus').onclick=()=>zoomButton(1/.82);$('#top').onclick=()=>{if(decorator?.active&&buildCameraRig)buildCameraRig.top(!buildCameraRig.isTop());else{elev=elev>1.35?.88:1.52;draw()}};$('#pins').onclick=e=>{showPins=!showPins;e.target.setAttribute('aria-pressed',showPins);draw()};const skyButton=document.createElement('button');skyButton.id='sky-view';skyButton.textContent='Sky view';skyButton.setAttribute('aria-pressed','false');$('#night').after(skyButton);skyButton.onclick=async()=>{if(!travelWalk)await gateApproach();skyView=!skyView;skyButton.setAttribute('aria-pressed',String(skyView));skyButton.textContent=skyView?'Return camera':'Sky view';draw()};$('#night').onclick=e=>{night=!night;saveTravelState({night});sky.intensity=night?.7:1.55;sun.intensity=night?.35:1.55;scene.background.set(night?'#263855':'#badbd9');mount?.setNight(night);if(isField){selectedFind=null;if(fishingDocks.length)clearFishing();refreshActivities()}e.target.setAttribute('aria-pressed',night);draw()}
const canvas=renderer.domElement;
const normalCamera=()=>!closed&&!decorator?.active&&!travel?.active&&!coop?.visible&&!locomotionPanelOpen();
const cameraZoom=createSmoothZoom({read:()=>dist,write:v=>dist=v,limits:()=>travelWalk?[avatarZoomMin(camera.fov,camera.aspect),28]:[4.5,720],redraw:draw,enabled:normalCamera});
const cameraGestures=bindCameraGestures(canvas,{enabled:normalCamera,orbit:(dx,dy)=>{angle-=.012*dx;elev=T.MathUtils.clamp(elev+.01*dy,.25,1.52);draw()},zoom:f=>cameraZoom.scale(f),tap:e=>{
 if(!canWalkAction()||castArea||actionMotion)return;const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);if(worldSeating?.tap(ray)||!isField)return;const ripe=wildNodes.filter(n=>n.ready&&n.ripe?.visible).map(n=>n.ripe);const hit=ray.intersectObjects(ripe,true)[0];if(hit){let o=hit.object;while(o&&!o.userData.findId)o=o.parent;const n=wildNodes.find(n=>n.id===o?.userData.findId);if(n&&(bugKind(n.type)?bugReach(n,trActor.position):canGather(n,FORAGE[n.type],trActor.position,night)))pickFind(n)}
},onReset:()=>cameraZoom.reset()});
const ro=new ResizeObserver(draw);ro.observe(stage);addEventListener('pagehide',()=>{worldSeating?.dispose();fishDisplay.clear();bugSweep?.dispose();rides?.dispose();closed=true;ro.disconnect();mount?.dispose();atmosphere.dispose();scene.traverse(o=>{o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){for(const k of Object.keys(m))if(m[k]?.isTexture)m[k].dispose();m.dispose()}});renderer.dispose();renderer.forceContextLoss()},{once:true});
try{await build();try{residentHomes=await mountNPCHomes({T,scene,loader,stage,region:id,ground:movementGround,position:()=>trActor?.position,isWalking:()=>travelWalk,canInteract:()=>!rides?.active&&!(decorator?.active||npcs?.visible||travel?.active||coop?.visible||gameplayPanelOpen()||document.body.dataset.hudMenu==='true'||document.body.dataset.hudMap==='true'),onEnter:()=>{saveTravelState({night});if(trActor)saveCurrentGame({region:id,position:{x:trActor.position.x,y:trActor.position.y,z:trActor.position.z,yaw:trActor.rotation.y},profile:readTravelState().player})}})}catch(e){console.warn('Resident houses unavailable',e)}if(id==='mountain'&&new URL(location.href).searchParams.get('mine'))selectView(-291,-39,25);else selectView(...p.focus);gateMagic=createGateMagic(T,scene,id,ground(REGIONS[id].x,REGIONS[id].z));travel=mountTravel({id,stage,approachGate:gateApproach,approachBus:i=>enterWalk(false,i),walkGate:travelCross,onOpen:()=>gateMagic.begin(),onBlocked:()=>gateMagic.end(),position:()=>trActor?.position,isWalking:()=>travelWalk,canInteract:()=>!rides?.active&&!decorator?.active&&!npcs?.visible&&!gameplayPanelOpen()&&!castArea&&!actionMotion&&!coop?.visible&&document.body.dataset.seedlightIntro!=='true',canApproach:()=>!decorator?.active&&!npcs?.visible&&!gameplayPanelOpen()&&!castArea&&!actionMotion&&!coop?.visible&&document.body.dataset.seedlightIntro!=='true',beforeApproach:()=>!rides?.active||rides.park(false,false),notify:t=>playHud?.notify(t),onTravel:()=>saveTravelState({night})});if(readTravelState().night&&!night)$('#night').click();if(hasBusArrival(id)){await enterWalk(false,0);document.body.dataset.arrivedFrom=new URL(location.href).searchParams.get('from');document.body.dataset.arrivalMethod='bus';}else if(hasArrival(id)){await enterWalk(true);document.body.dataset.arrivedFrom=new URL(location.href).searchParams.get('from');}await setupDecorator();if(!hasBusArrival(id)&&!hasArrival(id))await enterWalk(true);const getVisit=()=>{const safe=rides?.safePosition;return {region:id,position:worldSeating?.safePosition??(trActor?{x:safe?.x??trActor.position.x,y:safe?movementGround(safe.x,safe.z)+.025:trActor.position.y,z:safe?.z??trActor.position.z,yaw:trActor.rotation.y}:null)}};const residentReturn=returnFromHome||getNPCHomeReturn(id);if(residentReturn&&trActor&&canStep(residentReturn.x,residentReturn.z,residentReturn.x,residentReturn.z)){trActor.position.set(residentReturn.x,movementGround(residentReturn.x,residentReturn.z)+.025,residentReturn.z);trActor.rotation.y=Number.isFinite(residentReturn.yaw)?residentReturn.yaw:0;angle=trActor.rotation.y+Math.PI;center.set(residentReturn.x,trActor.position.y+.65,residentReturn.z);mount?.updatePlayer(residentReturn.x,residentReturn.z);draw();}
 if(new URL(location.href).searchParams.get('resume')==='1'&&!hasArrival(id)&&!hasBusArrival(id)){const saved=getResumeVisit();const q=saved?.position;if(saved?.region===id&&q&&Number.isFinite(q.x)&&Number.isFinite(q.z)&&canStep(q.x,q.z,q.x,q.z)&&!lockedProps.some(o=>Math.hypot(q.x-o.x,q.z-o.z)<o.r+.25)){trActor.position.set(q.x,movementGround(q.x,q.z)+.025,q.z);trActor.rotation.y=Number.isFinite(q.yaw)?q.yaw:0;angle=trActor.rotation.y+Math.PI;center.set(q.x,trActor.position.y+.65,q.z);mount?.updatePlayer(q.x,q.z);draw();document.body.dataset.resumed='true'}}
 coop=mountCoopScene({T,scene,loader,prepareAvatar:preparePlazaAvatar,region:id});mountTutorial();playHud=mountPlayHud({getVisit});
 const regionEligible=()=>!worldSeating?.active&&travelWalk&&!!trActor?.visible&&!decorator?.active&&!travel?.active&&!travel?.busy&&!trRoute.length&&!npcs?.visible&&!coop?.visible&&document.body.dataset.hudMenu!=='true'&&document.body.dataset.hudMap!=='true';
 worldSeating=mountWorldSeating({T,stage,registry:decorRegistry,actor:()=>trActor,getAvatar:()=>trAvatar,enabled:()=>regionEligible()&&!rides?.active&&!gameplayPanelOpen()&&!actionMotion&&!castArea,ground:(x,z)=>movementGround(x,z)+.025,canStand:(x,z,px=x,pz=z)=>canStep(x,z,px,pz)&&!lockedProps.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.24),stopMotion:()=>{trKeys.clear();playerStick.reset();trMoving=false},onPosition:()=>{if(trActor){center.set(trActor.position.x,trActor.position.y+.65,trActor.position.z);mount?.updatePlayer(trActor.position.x,trActor.position.z)}},redraw:draw,notify:t=>playHud?.notify(t),peer:()=>{try{const p=parent.sunpetalCoopShell?.transport?.state?.partner?.pose;return p?.visible&&p.region===id?p:null}catch{return null}}});
 const rideLand=(x,z,px=x,pz=z)=>canStep(x,z,px,pz)&&rideWater(x,z)===null&&!(id==='hills'&&Math.hypot((x-lake.x)/lake.rx,(z-lake.z)/lake.rz)<1&&ground(x,z)<-.27)&&!lockedProps.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.13)&&!wildNodes.some(o=>!bugKind(o.type)&&Math.hypot(x-o.x,z-o.z)<(FORAGE[o.type]?.r??.55)+.13);
 const rideWater=(x,z)=>boatWaterLevel({region:id,x,z,ground,inside:(X,Z)=>inBounds(X,Z,-.35),bridge:(X,Z)=>bridgeTop(X,Z)!==null,dock:(X,Z)=>dockDeck(X,Z)!==null||lockedProps.some(o=>Math.hypot(X-o.x,Z-o.z)<o.r),ponds:PONDS,lake});
 rides=mountRideVehicles({T,scene,loader,region:id,stage,actor:()=>trActor,getAvatar:()=>trAvatar,ground:movementGround,land:rideLand,water:rideWater,enabled:()=>regionEligible()&&!gameplayPanelOpen()&&!actionMotion&&!castArea,notify:t=>playHud?.notify(t),onTransit:()=>playHud?.setMap(true),onChange:()=>{trKeys.clear();playerStick.reset();trMoving=false;clearFishing();stopActionMotion()},redraw:draw});

 relics=mountRelics({T,scene,loader,stage,region:id,ground:movementGround,canStand:(x,z,px=x,pz=z)=>canStep(x,z,px,pz)&&!lockedProps.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.24)&&!wildNodes.some(o=>!bugKind(o.type)&&Math.hypot(x-o.x,z-o.z)<(FORAGE[o.type]?.r??.55)+.22),position:()=>trActor?.position,canInteract:()=>!rides?.active&&regionEligible()&&!gameplayPanelOpen()&&!actionMotion&&!castArea,notify:t=>playHud?.notify(t),redraw:draw});
 document.body.dataset.relicSites=JSON.stringify(relics.sites);
 const stations=regionalCookingStations(p.cookouts);for(const s of stations){const existing=cookoutNodes.get(s.id);s.enabled=!!existing?.node;if(s.enabled)s.animation=stationAnimation(T,existing.node,cookoutClips.get(existing.file),s);}
 cooking=mountCooking({stage,region:id,position:()=>trActor?.position,isWalking:()=>travelWalk,canInteract:()=>!rides?.active&&regionEligible()&&!castArea&&!farming?.visible&&(!actionMotion||cooking?.visible),stations,onBagChanged:bag=>{testBag=bag;refreshActivities()},onCooking:(active,recipe,station)=>{if(active){if(Number.isFinite(station.heading))trActor.rotation.y=station.heading;playActionMotion('Outdoor Cooking',(recipe.secs+2)*1000,true)}else stopActionMotion()}});
 farming=mountFarming({T,root,loader,stage,region:id,position:()=>trActor?.position,heading:()=>trActor?.rotation.y??0,ground,isWalking:()=>travelWalk,canInteract:()=>!rides?.active&&regionEligible()&&!castArea&&!cooking?.visible&&(!actionMotion||farming?.busy),canPlant:(x,z,r)=>canStep(x,z,x,z)&&!validateDecor({scope:'outdoors',r,name:'planting hole'}, {x,z,yaw:0},decorRegistry.entries),getBag:()=>readTravelState().bag,onBagChange:bag=>{testBag=bag;refreshActivities();window.dispatchEvent(new Event('sunpetal-economy-changed'))},redraw:draw,playAction:async(kind,target)=>{const name={dig:'Dig',plant:'Plant',water:'Water',harvest:'Harvest',fill:'Dig'}[kind]||'Collect_Object';trActor.rotation.y=Math.atan2(target.x-trActor.position.x,target.z-trActor.position.z);const dur=Math.max(550,Math.min(2200,(trAvatar?.clips.get(name)?.duration||1)*1000));playActionMotion(name,dur);await new Promise(r=>setTimeout(r,dur));stopActionMotion();return regionEligible()}});
 const aTool=(kind)=>nearestActivity({nodes:kind==='find'?wildNodes.filter(n=>!bugKind(n.type)):kind==='bug'?wildNodes.filter(n=>bugKind(n.type)):[],docks:kind==='fish'?fishingDocks:[],actor:trActor.position,specs:FORAGE,night,state:resourceState,ground});
 playHud?.tools?.configure({canShow:()=>!worldSeating?.active&&travelWalk&&!!trActor?.visible&&!rides?.active&&!decorator?.active&&!travel?.active&&!travel?.busy&&!trRoute.length&&!npcs?.visible&&!coop?.visible&&!cooking?.visible&&!farming?.busy&&(!actionMotion||!!castArea),
  fishLabel:()=>castArea?'Reel':'Fish',
  actions:{...(farming?.useTool?Object.fromEntries(['garden','dig','water','harvest'].map(k=>[k,()=>farming.useTool(k)])):{}),
   ...(wildNodes.length?{gather:()=>{if(!canWalkAction()||castArea||actionMotion)return {reason:'Finish the current action first.'};const a=aTool('find');if(!a||a.kind!=='find')return {reason:'Walk close to a plant, fruit or ground critter to gather.'};return pickFind(a.node)}}:{}),
   ...(wildNodes.some(n=>bugKind(n.type))?{net:()=>{if(!canWalkAction()||castArea||actionMotion)return {reason:'Finish the current action first.'};const a=aTool('bug');if(!a)return {reason:'Walk near a flying insect and swing your net.'};return startBugCatch(a.node)}}:{}),
   ...(fishingDocks.length?{fish:()=>{if(!canWalkAction())return {reason:'Walk to a fishing spot.'};if(castArea){if(performance.now()<castReadyAt)return {reason:'Wait for a bite, then reel in.'};return reelFromDock(castArea)}if(actionMotion)return {reason:'Finish the current action first.'};const a=aTool('fish');if(!a||a.kind!=='fish')return {reason:'Walk to the end of the fishing pier.'};return startFishing(a.dock.name)}}:{})
  }});
 mountBiomeMusic({region:id,getNight:()=>night});installAutosave({getVisit});mountNPCs({T,scene,loader,stage,region:id,canMove:(x,z,px=x,pz=z)=>canStep(x,z,px,pz)&&!lockedProps.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.25)&&!wildNodes.some(o=>!bugKind(o.type)&&Math.hypot(x-o.x,z-o.z)<(FORAGE[o.type]?.r??.55)+.25)&&Math.hypot(x-REGIONS[id].x,z-REGIONS[id].z)>4.1&&!BUS_STOPS[id].some(b=>Math.hypot(x-b.x,z-b.z)<4.5),ground:movementGround,playerKey:()=>readTravelState().player,merchantBag:{get:()=>{testBag=readTravelState().bag;return testBag},changed:r=>{testBag=readTravelState().bag;tutorialAction('buy');refreshActivities('Added '+r.item.label+' to your foraging satchel.')}}}).then(v=>{npcs=v;draw()}).catch(e=>console.warn('NPCs unavailable',e));try{const guideWalk=(x,z,px=x,pz=z)=>canStep(x,z,px,pz);
 const guideGoal=makeStoryGuide({region:id,scene,walk:guideWalk,sites:()=>relics?.sites??[],stations:()=>stations,finds:()=>wildNodes.filter(n=>n.ripe&&resourceState.ready(n)&&available(FORAGE[n.type],night)).map(n=>({...n,ready:true,label:FORAGE[n.type]?.label??n.type,reach:n.type==='waterlily'?2.5:Math.max(1.6,Math.min(2.25,(FORAGE[n.type]?.r??.5)+.85))})),canPlant:(x,z,r)=>!validateDecor({scope:'outdoors',r,name:'planting hole'},{x,z,yaw:0},decorRegistry.entries)});
 seedlight=await createSeedlight({T,scene,loader,stage,goalProvider:guideGoal,walk:guideWalk,ground:movementGround,paused:()=>!!rides?.active||!regionEligible()||gameplayPanelOpen()||!!(actionMotion||castArea||travel?.active||travel?.busy||npcs?.visible||coop?.visible||document.body.dataset.hudMenu==='true'||document.body.dataset.hudMap==='true')});document.body.dataset.guide='Seedlight';seedlight.update(0,trActor,camera,travelWalk);}catch(e){console.warn('Seedlight unavailable',e)}if(hasBusArrival(id)||hasArrival(id))tutorialAction('travel');document.body.dataset.activePlayer=readTravelState().look;document.body.dataset.playerProfile=readTravelState().player;document.querySelector('#player-switch').textContent='Player: '+(readTravelState().player==='taylor'?'Taylor':'Joy')+' · Switch';loadNote.hidden=true;requestAnimationFrame(walkFrame);if(failed.length)$('#stats').textContent='Loaded with '+failed.length+' unavailable asset(s)';document.body.dataset.loaded='true';document.body.dataset.failed=failed.join(',');}catch(e){console.error(e);loadNote.textContent='Could not start this region: '+e.message}
