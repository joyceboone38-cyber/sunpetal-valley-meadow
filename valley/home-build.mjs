import {homeLotPlayer,homeLotName,homeBuildURL,readyHomesURL,setLotSource,readLotSource,villageHomeURL} from './home-navigation.mjs?v=build-v3';
import * as T from 'three';
import {GLTFLoader} from './vendor/three-addons/loaders/GLTFLoader.js';
import {createCatalogRuntime} from './world-build-catalog.mjs?v=build-v3';
import {createRegistry,mountDecorator} from './world-decorate.mjs?v=build-v3';
import {pieceElevation} from './home-parts-catalog.mjs?v=room-tools-1';
import {mountRoomTools} from './home-room-tools.mjs?v=build-v3';
import {validateHomeLot,canRemoveHomePiece} from './home-lot-rules.mjs?v=room-tools-1';
const params=new URLSearchParams(location.search),who=homeLotPlayer(params.get('player')??undefined),region='home-lot-'+who;
document.querySelector('header h1').textContent=homeLotName(who)+'’s Custom Workshop';
const back=document.querySelector('#back-lot');back.href=villageHomeURL(who);const existingSource=readLotSource(who);if(existingSource==='ready')document.querySelector('#lot-status').textContent='Your premade house remains active until you choose Use custom layout.';
const finish=document.querySelector('#finish-lot');finish.href=villageHomeURL(who);finish.addEventListener('click',e=>{e.preventDefault();if(!setLotSource(who,'workshop')){document.querySelector('#lot-status').textContent='Could not save this choice. Your existing design was not changed.';return}location.assign(villageHomeURL(who))});

const stage=document.querySelector('#stage'),scene=new T.Scene();scene.background=new T.Color('#c9e1d6');const root=new T.Group();scene.add(root);
const camera=new T.PerspectiveCamera(44,1,.1,130),renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;stage.prepend(renderer.domElement);
scene.add(new T.HemisphereLight('#fff3d9','#74866d',2.2));const light=new T.DirectionalLight('#fff4d9',3);light.position.set(-12,22,13);light.castShadow=true;light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-20,right:20,top:20,bottom:-20,far:70});light.shadow.normalBias=.02;scene.add(light);
function slab(w,d,y,color){const m=new T.Mesh(new T.BoxGeometry(w,.12,d),new T.MeshStandardMaterial({color}));m.position.y=y;m.receiveShadow=true;scene.add(m)}
slab(64,64,-.14,'#9cb887');slab(24,24,-.06,'#dfd8bc');
const grid=new T.GridHelper(24,24,'#79876d','#b9ad91');grid.position.y=.012;scene.add(grid);const border=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(24,.02,24)),new T.LineBasicMaterial({color:'#778965'}));border.position.y=.023;scene.add(border);
let level=0,angle=.68,elev=.85,dist=30,hideRoof=false,hideWalls=false,center=new T.Vector3(0,0,0);
const ground=()=>0,registry=createRegistry(T,region,ground),loader=new GLTFLoader();
const check=(e,t,items)=>validateHomeLot(e,t,items)||(e.id&&items.includes(e)?canRemoveHomePiece(e,items,t):null);
const runtime=createCatalogRuntime({T,region,registry,scene,root,loader,ground,validate:check,canRemove:canRemoveHomePiece,placementOffset:(a,s)=>s==='home-lot'?(a.homePrefab?0:a.part?pieceElevation(a,level):level*3+.2):0});
await runtime.restore();
function draw(){for(const node of root.children){const e=registry.rootMap.get(node);if(!e)continue;node.visible=!(hideRoof&&['roof','glassroof','chimney'].includes(e.part)||hideWalls&&['wall','window','door','glasswall','partition','arch'].includes(e.part));}const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;const size=renderer.getSize(new T.Vector2());if(size.x!==w||size.y!==h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}camera.position.set(center.x+dist*Math.sin(angle)*Math.cos(elev),center.y+dist*Math.sin(elev),center.z+dist*Math.cos(angle)*Math.cos(elev));camera.lookAt(center);renderer.render(scene,camera)}
const decorator=mountDecorator({T,region,registry,scene,camera,canvas:renderer.domElement,stage,renderer,validate:check,redraw:draw,scope:()=> 'home-lot',catalogRuntime:runtime,cameraOps:{center:()=>center,pan:(dx,dy)=>{const k=dist*.9/stage.clientHeight,c=Math.cos(angle),s=Math.sin(angle);center.x=T.MathUtils.clamp(center.x-dx*k*c+dy*k*s,-12,12);center.z=T.MathUtils.clamp(center.z+dx*k*s+dy*k*c,-12,12);draw()},orbit:(dx,dy)=>{angle-=dx*.012;elev=T.MathUtils.clamp(elev+dy*.006,.25,1.52);draw()},zoom:f=>{dist=T.MathUtils.clamp(dist*f,4,55);draw()},top:on=>{if(on){angle=0;elev=1.565}else{angle=.68;elev=.85}draw()}},focusItem:e=>{center.x=e.current.x;center.z=e.current.z;center.y=(e.offset||level*3)+.8;dist=Math.max(12,Math.min(dist,24));draw()},onMode:on=>{if(!on)draw()}});
const tools=document.createElement('details');tools.className='home-tools';tools.innerHTML='<summary>⌂ Lot settings · '+homeLotName(who)+'</summary><div class="home-tools-row"><label>Player <select aria-label="Choose home lot" id="lot-player"><option value="joy">Joy</option><option value="tay">Taylor</option></select></label><label>Floor <select aria-label="Building floor" id="lot-level"><option value="0">Ground floor</option><option value="1">Upper floor</option></select></label></div><div class="home-tools-row"><button id="roof-toggle" aria-pressed="false" title="Hide roof pieces to view rooms">Hide roof</button><a id="lot-ready-homes">Premade homes</a><a id="lot-finish">Use custom layout &amp; return</a></div>';
 stage.querySelector('.decor-catalog-head').after(tools);tools.querySelector('#lot-ready-homes').href=readyHomesURL(who);tools.querySelector('#lot-finish').href=villageHomeURL(who);tools.querySelector('#lot-finish').onclick=e=>{e.preventDefault();finish.click()};
 document.querySelector('#ready-home-link')?.setAttribute('href',readyHomesURL(who));
const player=document.querySelector('#lot-player');player.value=who;player.onchange=()=>location.assign(homeBuildURL(player.value));
const floor=document.querySelector('#lot-level');let roomTools;const setLevel=n=>{floor.value=String(n);level=n;center.y=level*3;grid.position.y=level*3+.016;decorator.refreshScope();roomTools?.syncFloor();draw()};floor.onchange=()=>setLevel(Number(floor.value));
function toggleRoof(){hideRoof=!hideRoof;const b=document.querySelector('#roof-toggle');b.textContent=hideRoof?'Show roof':'Hide roof';b.setAttribute('aria-pressed',hideRoof);draw();return hideRoof}
function toggleWalls(){hideWalls=!hideWalls;draw();return hideWalls}
document.querySelector('#roof-toggle').onclick=toggleRoof;
roomTools=mountRoomTools({T,stage,canvas:renderer.domElement,scene,camera,decorator,registry,draw,getLevel:()=>level,setLevel,toggleRoof,toggleWalls,homeCatalogURL:readyHomesURL(who)});
// The main Done button exits the editing overlay; the visible header always
// provides the explicit save-and-return action, even when no catalog is open.
new ResizeObserver(draw).observe(stage);document.querySelector('#buildMode').click();draw();
