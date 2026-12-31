import {createBuildCameraRig} from './build-camera-rig.mjs?v=life-1';
import {homeLotPlayer,homeLotName,homeBuildURL,customWorkshopURL,readyHomesURL,setLotSource,villageHomeURL} from './home-navigation.mjs?v=home-choice-1';
import {ensureReadyBlueprint,isWorkshopLot} from './ready-blueprints.mjs?v=home-choice-1';
import {activateWorkshop,resetWorkshop,hasWorkshopArchive} from './workshop-choice.mjs?v=home-choice-1';
import * as T from 'three';
import {GLTFLoader} from './vendor/three-addons/loaders/GLTFLoader.js';
import {createCatalogRuntime} from './world-build-catalog.mjs?v=delete-1';
import {createRegistry,mountDecorator} from './world-decorate.mjs?v=home-choice-1';
import {pieceElevation} from './home-parts-catalog.mjs?v=room-tools-1';
import {mountRoomTools} from './home-room-tools.mjs?v=build-v4';
import {validateHomeLot,canRemoveHomePiece,prefabFootprints} from './home-lot-rules.mjs?v=room-tools-1';
import {createTerrainSession,validateTerrainPlacement} from './terrain-model.mjs?v=terrain-1';
import {createTerrainView} from './terrain-view.mjs?v=terrain-1';
import {mountTerrainTools} from './terrain-tools.mjs?v=terrain-1';
import {savedVillageProtection} from './terrain-lot-world.mjs?v=terrain-1';
const params=new URLSearchParams(location.search),who=homeLotPlayer(params.get('player')??undefined),region='home-lot-'+who;
const workshopActive=isWorkshopLot(who);
const intent=params.get('intent');
const status=document.querySelector('#lot-status');
const currentEdit=document.querySelector('#edit-active');
currentEdit.href=homeBuildURL(who);
const readyLink=document.querySelector('#ready-home-link');
readyLink.href=readyHomesURL(who);
if(!workshopActive&&intent!=='custom'&&intent!=='clear'){
 location.replace(homeBuildURL(who));
}else{
 // Explicitly pin a premade home before saving any custom draft. Otherwise a
 // legacy omitted lot-source flag could make a saved draft become active.
 if(!workshopActive&&(!ensureReadyBlueprint(who)||!setLotSource(who,'ready'))){
  status.textContent='Unable to protect your installed house. Return to My Home and try again.';
 }else{
  if(intent==='clear'){
   const text=workshopActive?'Clear the buildings, furniture and terrain on your active custom lot? The current custom layout will be archived and can be restored. Premade home edits are not affected.':'Clear the separate custom draft and start with flat, empty land? Your installed home will stay on your lot until you explicitly use the custom layout. The previous draft will be archived.';
   if(!confirm(text)){location.replace(workshopActive?customWorkshopURL(who):readyHomesURL(who));}
   else if(!resetWorkshop(who)){status.textContent='Could not safely archive the previous draft. Nothing was cleared.';}
   else{location.replace(customWorkshopURL(who));}
  }else await editWorkshop();
 }
}

async function editWorkshop(){
document.querySelector('#lot-options').hidden=false;
document.querySelector('header h1').textContent=homeLotName(who)+(workshopActive?' · Current custom lot':' · Custom home draft');
const back=document.querySelector('#back-lot');back.href=villageHomeURL(who);back.textContent=workshopActive?'Done · Return home':'Return without replacing';
status.textContent=workshopActive?'You are editing your active custom lot. Changes save on this device.':'Your installed home is unchanged. This is a separate draft.';
const finish=document.querySelector('#finish-lot');finish.href=villageHomeURL(who);
finish.textContent=workshopActive?'Save & return':'Replace with custom layout';
finish.addEventListener('click',e=>{e.preventDefault();
 if(!workshopActive&&!confirm('Replace the installed house with this custom layout? Your premade selection and interior changes will stay saved. You may restore the house from My Home.'))return;
 if(!activateWorkshop(who)){status.textContent='Could not save this choice. Your existing design was not changed.';return;}
 location.assign(villageHomeURL(who));
});
const clear=document.querySelector('#clear-workshop');
clear.onclick=()=>location.assign(customWorkshopURL(who,true));
const restore=document.querySelector('#restore-workshop');restore.hidden=!hasWorkshopArchive(who);
restore.onclick=()=>{if(!confirm('Restore the archived custom layout? Your present custom layout will be archived in its place.'))return;if(resetWorkshop(who,localStorage,true))location.replace(customWorkshopURL(who));else status.textContent='Could not restore the archived layout. Nothing was changed.'};

const stage=document.querySelector('#stage'),scene=new T.Scene();scene.background=new T.Color('#c9e1d6');const root=new T.Group();scene.add(root);
const camera=new T.PerspectiveCamera(44,1,.1,130),renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;stage.prepend(renderer.domElement);
scene.add(new T.HemisphereLight('#fff3d9','#74866d',2.2));const light=new T.DirectionalLight('#fff4d9',3);light.position.set(-12,22,13);light.castShadow=true;light.shadow.mapSize.set(1024,1024);Object.assign(light.shadow.camera,{left:-20,right:20,top:20,bottom:-20,far:70});light.shadow.normalBias=.02;scene.add(light);
function slab(w,d,y,color,x=0,z=0){const m=new T.Mesh(new T.BoxGeometry(w,.12,d),new T.MeshStandardMaterial({color}));m.position.set(x,y,z);m.receiveShadow=true;scene.add(m)}
// Four surrounding slabs leave the entire sculptable lot open underneath. A flat
// slab below it would conceal ponds and cut hills in this actual 3D editor.
slab(64,20,-.06,'#9cb887',0,-22);slab(64,20,-.06,'#9cb887',0,22);slab(20,24,-.06,'#9cb887',-22,0);slab(20,24,-.06,'#9cb887',22,0);
const terrain=createTerrainSession(region),terrainView=createTerrainView({T,scene,session:terrain,grid:true});
const grid=new T.GridHelper(24,24,'#79876d','#b9ad91');grid.position.y=.012;grid.visible=false;scene.add(grid);const border=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(24,.02,24)),new T.LineBasicMaterial({color:'#778965'}));border.position.y=.023;scene.add(border);
let level=0,angle=.68,elev=.85,dist=30,hideRoof=false,hideWalls=false,center=new T.Vector3(0,0,0);
const ground=(x,z)=>terrain.heightAt(x,z),registry=createRegistry(T,region,ground),loader=new GLTFLoader();
const check=(e,t,items)=>validateHomeLot(e,t,items)||validateTerrainPlacement(terrain.state,e,t,items,prefabFootprints)||(e.id&&items.includes(e)?canRemoveHomePiece(e,items,t):null);
const runtime=createCatalogRuntime({T,region,registry,scene,root,loader,ground,validate:check,canRemove:canRemoveHomePiece,placementOffset:(a,s)=>s==='home-lot'?(a.homePrefab?0:a.part?pieceElevation(a,level):level*3+.2):0});
await runtime.restore();
function draw(){for(const node of root.children){const e=registry.rootMap.get(node);if(!e)continue;node.visible=!(hideRoof&&['roof','glassroof','chimney'].includes(e.part)||hideWalls&&['wall','window','door','glasswall','partition','arch'].includes(e.part));}const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;const size=renderer.getSize(new T.Vector2());if(size.x!==w||size.y!==h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}camera.position.set(center.x+dist*Math.sin(angle)*Math.cos(elev),center.y+dist*Math.sin(elev),center.z+dist*Math.cos(angle)*Math.cos(elev));camera.lookAt(center);camera.updateMatrixWorld(true);renderer.render(scene,camera)}
const buildRig=createBuildCameraRig({read:()=>({target:center,angle,elev,distance:dist}),write:q=>{center.set(q.target.x,q.target.y,q.target.z);angle=q.angle;elev=q.elev;dist=q.distance},draw,viewport:()=>({width:stage.clientWidth,height:stage.clientHeight}),fov:camera.fov,limits:()=>({x:[-14,14],z:[-14,14],distance:[3.8,60]})});
const decorator=mountDecorator({T,region,registry,scene,camera,canvas:renderer.domElement,stage,renderer,validate:check,groundPick:(ray,entry,target)=>{if((target?.offset??0)>.25||target?.supportId)return null;return terrainView.raycast(ray,{includeWater:false})?.point??null},redraw:draw,scope:()=> 'home-lot',catalogRuntime:runtime,cameraOps:{...buildRig,center:()=>center,frame:()=>buildRig.fit([[-12,level*3,-12],[12,level*3+2.6,12]],{y:level*3+.5})},focusItem:e=>{buildRig.focus({x:e.current.x,y:e.floorAt(e.current.x,e.current.z)+(e.offset??level*3)+.55,z:e.current.z})},onMode:on=>{if(!on)draw()}});
const tools=document.createElement('details');tools.className='home-tools';tools.innerHTML='<summary>⌂ Lot settings · '+homeLotName(who)+'</summary><div class="home-tools-row"><label>Player <select aria-label="Choose home lot" id="lot-player"><option value="joy">Joy</option><option value="tay">Taylor</option></select></label><label>Floor <select aria-label="Building floor" id="lot-level"><option value="0">Ground floor</option><option value="1">Upper floor</option></select></label></div><div class="home-tools-row"><button id="roof-toggle" aria-pressed="false" title="Hide roof pieces to view rooms">Hide roof</button><a id="lot-ready-homes">Premade homes</a><a id="lot-finish">Use custom layout &amp; return</a></div>';
 stage.querySelector('.decor-catalog-head').after(tools);tools.querySelector('#lot-ready-homes').href=readyHomesURL(who);tools.querySelector('#lot-finish').href=villageHomeURL(who);tools.querySelector('#lot-finish').textContent=finish.textContent;tools.querySelector('#lot-finish').onclick=e=>{e.preventDefault();finish.click()};
 document.querySelector('#ready-home-link')?.setAttribute('href',readyHomesURL(who));
const player=document.querySelector('#lot-player');player.value=who;player.onchange=()=>location.assign(customWorkshopURL(player.value));
const floor=document.querySelector('#lot-level');let roomTools,terrainTools;const setLevel=n=>{floor.value=String(n);level=n;buildRig.floor(level*3+.45);grid.position.y=level*3+.016;grid.visible=level!==0;terrainView.showGrid(level===0);decorator.refreshScope();roomTools?.syncFloor();terrainTools?.syncFloor();draw()};floor.onchange=()=>setLevel(Number(floor.value));
function toggleRoof(){hideRoof=!hideRoof;const b=document.querySelector('#roof-toggle');b.textContent=hideRoof?'Show roof':'Hide roof';b.setAttribute('aria-pressed',hideRoof);draw();return hideRoof}
function toggleWalls(){hideWalls=!hideWalls;draw();return hideWalls}
document.querySelector('#roof-toggle').onclick=toggleRoof;
roomTools=mountRoomTools({T,stage,canvas:renderer.domElement,scene,camera,decorator,registry,draw,getLevel:()=>level,setLevel,toggleRoof,toggleWalls,groundRay:ray=>terrainView.raycast(ray,{includeWater:false}),homeCatalogURL:readyHomesURL(who)});
terrainTools=mountTerrainTools({T,stage,canvas:renderer.domElement,scene,camera,decorator,registry,session:terrain,view:terrainView,draw,getLevel:()=>level,setLevel,prefabFootprints,collectExtraProtection:()=>savedVillageProtection(who),closeRoomTools:()=>{roomTools?.close();const p=stage.querySelector('.room-brush-panel');if(p)p.hidden=true;stage.querySelector('#room-build-tools')?.setAttribute('aria-pressed','false')}});
// The main Done button exits the editing overlay; the visible header always
// provides the explicit save-and-return action, even when no catalog is open.
new ResizeObserver(draw).observe(stage);document.querySelector('#buildMode').click();draw();


}
