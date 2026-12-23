import * as T from './vendor/three.module.min.js';
import {createWinterGate} from './winter-gate-art.mjs';
import {key,unlocked,light,resident,linkTo} from './biome-gate-state.mjs';
const $=s=>document.querySelector(s),main=$('main'),travel=$('#travel'),note=$('#note'),failure=$('#failure');
let store;try{store=localStorage}catch{}
let lit=unlocked(store),leaving=false,closed=false,ready=false,gate,plaza,returnAvailable=false;
const zone=resident(location.href,lit),requested=new URL(location.href).searchParams.get('zone');
if(requested!==zone)history.replaceState(null,'',linkTo(location.href,zone));
$('#title').textContent=zone==='plaza'?'Sunpetal Plaza':'Snowy Mountain';
$('#pad').hidden=$('#brake').hidden=$('#rink-actions').hidden=$('#mountain-hud').hidden=zone!=='winter';
if(requested==='winter'&&zone==='plaza')note.textContent='Light the lantern in the Plaza first.';
const disposers=[];
function markLoaded(){ready=true;main.dataset.residentZone=zone;main.dataset.contexts='1';sync()}
function markLost(){ready=false;main.dataset.residentZone='none';main.dataset.contexts='0';sync()}
function terminate(fn){if(closed)fn();else disposers.push(fn)}
function close(){if(closed)return;closed=true;ready=false;travel.disabled=true;
 for(const fn of disposers.splice(0).reverse())try{fn()}catch(e){console.warn('Zone teardown',e)}
 main.dataset.residentZone='none';main.dataset.contexts='0';
}
addEventListener('pagehide',close,{once:true});
// A page revived from bfcache has already given up its graphics context. Restore only its one zone.
addEventListener('pageshow',e=>{if(e.persisted||closed)location.reload()});
function placeGate(scene,x,y,z){
 if(closed)return;
 gate=createWinterGate(T,{unlocked:lit});gate.group.position.set(x,y,z);scene.add(gate.group);
 terminate(()=>{gate.dispose();gate.group.removeFromParent()});
}
function sync(){
 travel.disabled=!ready||leaving||(zone==='winter'&&!returnAvailable);
 travel.textContent=zone==='winter'?(returnAvailable?'Return to Plaza':'Return via the frosted gate'):lit?'Enter Snowy Mountain':'Light the lantern';
 gate?.setUnlocked(lit);plaza?.invalidate();
}
function navigate(target){
 if(leaving)return;leaving=true;sync();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 $('#transition').classList.add('active');
 setTimeout(()=>location.assign(linkTo(location.href,target)),reduced?0:250);
}
addEventListener('storage',e=>{
 if(e.key!==key&&e.key!==null)return;
 lit=unlocked(store);
 if(zone==='winter'&&!lit){navigate('plaza');return}
 sync();
});
travel.addEventListener('click',()=>{
 if(!ready||leaving)return;
 if(zone==='winter'){if(returnAvailable)navigate('plaza');return}
 if(lit){navigate('winter');return}
 lit=light(store);sync();
 note.textContent=lit?'The lantern is lit. This browser will remember it.':'This browser blocks test storage. Allow site storage to unlock the gate.';
});
function setReturnAvailable(next){if(next===returnAvailable)return;returnAvailable=next;sync()}
const config={placeGate,markLoaded,markLost,terminate,setReturnAvailable};
try{
 if(zone==='winter')await (await import('./biome-gate-winter.mjs')).startRink(config);
 else plaza=await (await import('./biome-gate-plaza.mjs')).startPlaza(config);
}catch(e){
 console.error(e);close();failure.hidden=false;failure.textContent='This zone’s 3D graphics could not start. You can still try the 2D rink above.';
}
