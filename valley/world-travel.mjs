import {questView,canGateTravel,isRegionUnlocked,activateGate} from './waygate-quests.mjs?v=friendship-wings-1';
import {PLAYER_LABELS,SHARED_LOOKS,BASE_LOOK} from './player-look-data.mjs';
import {persistTravelSession} from './save-system.mjs?v=coop-1';
// Private interconnected-world preview. Layout and game saves remain separate.
export const REGIONS=Object.freeze({
 village:{label:'Sunpetal Village',x:0,z:44,yaw:0,inside:-1},
 meadow:{label:'Sunpetal Meadow',x:13,z:81,yaw:Math.PI,inside:-1},
 forest:{label:'Forest Path',x:-176.5,z:127.5,yaw:Math.PI-.54,inside:-1},
 marsh:{label:'Willowfen Marsh',x:-9,z:130,yaw:Math.PI-.2,inside:-1},
 hills:{label:'East Hills',x:155,z:16,yaw:Math.PI/2-.12,inside:1},
 desert:{label:'Sunstone Desert',x:-85,z:-195,yaw:.31,inside:-1},
 mountain:{label:'Snowy Mountain',x:-261.75,z:26.65,yaw:0,inside:1},
 festival:{label:'Winter Festival',x:-249,z:19,yaw:0,inside:1},
 beach:{label:'Beach & Sea',x:37,z:264,yaw:0,inside:1},
});
export const neighbors=id=>id==='village'?Object.keys(REGIONS).filter(x=>x!=='village'):REGIONS[id]?['village']:[];
export const canTravel=(from,to)=>neighbors(from).includes(to);
export const gatePoint=(id,d=2.5)=>{const g=REGIONS[id];return {x:g.x+Math.sin(g.yaw)*g.inside*d,z:g.z+Math.cos(g.yaw)*g.inside*d}};
export const gateLocal=(id,x,z)=>{const g=REGIONS[id],dx=x-g.x,dz=z-g.z;return {lateral:dx*Math.cos(g.yaw)-dz*Math.sin(g.yaw),along:(dx*Math.sin(g.yaw)+dz*Math.cos(g.yaw))*g.inside}};
export const approach=id=>gatePoint(id,2.7);
export const inGateRange=(id,x,z)=>Math.hypot(x-REGIONS[id].x,z-REGIONS[id].z)<=3.6;
export function crossing(id,x,z){
 const l=gateLocal(id,x,z),side=l.along>=0?1:-1;
 return [gatePoint(id,side*2.35),gatePoint(id,0),gatePoint(id,-side*2.35)];
}
export function urlFor(from,to,base=location.href){
 if(!canTravel(from,to))throw Error('Unconnected gate');
 const u=new URL(to==='village'?'town-square.html':'biome-layout.html',base);
 if(to!=='village')u.searchParams.set('biome',to);
 u.searchParams.set('travel','1');u.searchParams.set('from',from);u.searchParams.set('v','transport-1');return u.href;
}
export const BUS_STOPS=Object.freeze({
 village:[{x:10,z:39.5,yaw:0,label:'Plaza bus stop'}],
 meadow:[{x:13,z:105,yaw:Math.PI,label:'Meadow bus stop'}],
 forest:[{x:-197,z:143,yaw:0,label:'Forest bus stop'}],
 marsh:[{x:2,z:144,yaw:0,label:'Marsh bus stop'},{x:87,z:239,yaw:0,label:'Koi trail bus stop'}],
 hills:[{x:185,z:13,yaw:0,label:'East Hills bus stop'}],
 desert:[{x:-90,z:-212,yaw:0,label:'Sunstone bus stop'}],
 mountain:[{x:-221,z:-7,yaw:Math.PI,label:'Snow Hearth bus stop'}],
 festival:[{x:-224,z:52,yaw:0,label:'Winter Festival bus stop'}],
 beach:[{x:37,z:258,yaw:-Math.PI/2,label:'Beach bus stop'}],
});
export const busNeighbors=id=>BUS_STOPS[id]?Object.keys(BUS_STOPS).filter(k=>k!==id):[];
export const busPoint=(id,i=0)=>{const s=BUS_STOPS[id][i];return {x:s.x+Math.sin(s.yaw)*2.75,z:s.z+Math.cos(s.yaw)*2.75,yaw:s.yaw}};
export const busNear=(id,x,z)=>BUS_STOPS[id]?.findIndex(s=>Math.hypot(x-s.x,z-s.z)<=3.75)??-1;
export function busUrl(from,to,base=location.href){if(!busNeighbors(from).includes(to))throw Error('Unknown bus route');const u=new URL(to==='village'?'town-square.html':'biome-layout.html',base);if(to!=='village')u.searchParams.set('biome',to);u.searchParams.set('bus','1');u.searchParams.set('from',from);u.searchParams.set('v','transport-1');return u.href;}
export function hasBusArrival(id,url=location.href){const p=new URL(url).searchParams;return p.get('bus')==='1'&&busNeighbors(p.get('from')).includes(id);}
export const hasArrival=(id,url=location.href)=>{const p=new URL(url).searchParams;return p.get('travel')==='1'&&canTravel(p.get('from'),id)};
const KEY='sunpetal-world-travel-test-state-v1';
export const PLAYER_KEY='sunpetal-selected-player-v1';
export const PLAYER_LOOKS=PLAYER_LABELS;
export const PROFILE_KEY='sunpetal-player-profile-v1';
export const validPlayer=id=>Object.hasOwn(PLAYER_LOOKS,id)?id:'plaza_joy_hibiscus';
function coopShell(){try{return window.parent!==window?window.parent.sunpetalCoopShell:null}catch{return null}}
export function readTravelState(storage=globalThis.sessionStorage,preferences=globalThis.localStorage){
 let look=null,player=null,s={};try{look=preferences?.getItem(PLAYER_KEY);player=preferences?.getItem(PROFILE_KEY)}catch{}try{s=JSON.parse(storage?.getItem(KEY)||'{}')||{}}catch{}
 const frozen=storage===globalThis.sessionStorage&&preferences===globalThis.localStorage?coopShell()?.identity:null;if(frozen){look=frozen.look;player=frozen.player}
 return {night:!!s.night,bag:s.bag&&typeof s.bag==='object'?s.bag:{},look:validPlayer(look||s.look),player:['joy','taylor'].includes(player)?player:(SHARED_LOOKS[validPlayer(look||s.look)].person)};
}
export function saveTravelState(patch,storage=globalThis.sessionStorage){const next={...readTravelState(storage),...patch};next.look=validPlayer(next.look);try{storage?.setItem(KEY,JSON.stringify(next));if(storage===globalThis.sessionStorage)persistTravelSession(globalThis.localStorage,storage)}catch{}return next}
export function selectPlayer(look,preferences=globalThis.localStorage,session=globalThis.sessionStorage,profile=null){
 if(!Object.hasOwn(PLAYER_LOOKS,look))return false;if(preferences===globalThis.localStorage&&session===globalThis.sessionStorage){const sh=coopShell();sh?.setIdentity({player:['joy','taylor'].includes(profile)?profile:sh.identity.player,look})}
 try{preferences?.setItem(PLAYER_KEY,look);if(['joy','taylor'].includes(profile))preferences?.setItem(PROFILE_KEY,profile)}catch{}
 saveTravelState({look},session);return true;
}
export function mountTravel({id,stage,approachGate,walkGate,onOpen,onBlocked,onTravel,position,isWalking,approachBus,canInteract=()=>true,canApproach=canInteract,beforeApproach=()=>true,notify=()=>{}}){
 let destination=null,active=false,busy=false,approaching=false,frame=0,mode='gate';
 const link=document.createElement('link');link.rel='stylesheet';link.href='./world-travel.css?v=transport-1';document.head.append(link);
 const area=document.createElement('section');area.className='waygate-tools';
 area.innerHTML='<div class="waygate-caption"><b>Waygate</b><span>Follow the golden petals</span></div><button class="waygate-approach">Go to travel gate</button><button class="waygate-open" disabled>Choose destination</button><p class="waygate-status" aria-live="polite">Walk up to the gate to travel.</p>';
 document.querySelector('aside').prepend(area);
 const bus=document.createElement('section');bus.className='waygate-tools bus-tools';bus.innerHTML='<div class="waygate-caption"><b>Valley bus</b><span>Choose your next stop</span></div><div class="bus-stops"></div><button class="bus-open" disabled>Choose bus destination</button><p class="bus-status" aria-live="polite">Walk up to a bus stop.</p>';area.after(bus);
 for(const [i,s] of BUS_STOPS[id].entries()){const b=document.createElement('button');b.textContent=BUS_STOPS[id].length>1?'Go to '+s.label:'Go to bus stop';b.onclick=()=>approachAndOpen('bus',i);bus.querySelector('.bus-stops').append(b)}
 const busChoose=bus.querySelector('.bus-open'),busStatus=bus.querySelector('.bus-status');
 const nearActions=document.createElement('div');nearActions.className='near-travel-actions';nearActions.setAttribute('aria-label','Nearby transportation');const nearBtn=document.createElement('button'),nearBus=document.createElement('button');nearBtn.type=nearBus.type='button';nearBtn.className='waygate-near';nearBus.className='waygate-near bus-near';nearBtn.hidden=nearBus.hidden=true;nearBtn.textContent='✧ Waygate';nearBus.textContent='↝ Board bus';nearActions.append(nearBtn,nearBus);stage.append(nearActions);
 const dialog=document.createElement('div');dialog.className='waygate-dialog';dialog.hidden=true;
 const card=document.createElement('section');card.className='waygate-card';card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label','Gate destinations');card.innerHTML='<div class="waygate-caption"><b>Where shall we go?</b><button class="waygate-close">Close</button></div><p>Choose a destination and walk through the arch.</p><div class="waygate-destinations"></div>';dialog.append(card);stage.append(dialog);
 const status=area.querySelector('.waygate-status'),choose=area.querySelector('.waygate-open'),go=area.querySelector('.waygate-approach');
 function open(which='gate'){if(busy||approaching||!(which==='gate'?eligible():busEligible()))return false;mode=which;card.setAttribute('aria-label',which==='gate'?'Gate destinations':'Bus destinations');card.querySelector('.waygate-caption b').textContent=which==='gate'?(id==='village'?'Where shall we go?':'Return to the plaza?'):'Choose your next stop';card.querySelector('p').textContent=which==='gate'?'Awaken discovered relics here, or walk through an open gate.':'Ride directly to any awakened valley.';renderOptions();dialog.hidden=false;active=true;document.body.dataset.gateMenu='open';update();card.querySelector('.waygate-close').focus();return true;}
 function close(){dialog.hidden=true;active=false;document.body.dataset.gateMenu='closed';}
 function eligible(){const p=position();return canInteract()&&isWalking()&&p&&inGateRange(id,p.x,p.z);}
 function busEligible(){const p=position();return canInteract()&&isWalking()&&p&&busNear(id,p.x,p.z)>=0;}
 let last='';function update(){const near=!!eligible(),atBus=!!busEligible(),signature=[near,atBus,busy,approaching,active,mode].join('/');if(signature===last)return;last=signature;choose.disabled=!near||busy||approaching;nearBtn.hidden=!near||busy||approaching||active;nearBus.hidden=!atBus||busy||approaching||active;go.disabled=busy||approaching;busChoose.disabled=!atBus||busy||approaching;for(const b of bus.querySelectorAll('.bus-stops button'))b.disabled=busy||approaching;busStatus.textContent=atBus?'At the stop · choose a destination.':'Walk up to a bus stop.';document.body.dataset.busNearby=String(!!atBus);if(!busy){status.textContent=near?'At the gate · choose where to go.':'Walk up to the gate to travel.';if(active&&!(mode==='gate'?near:atBus))close();}document.body.dataset.gateNearby=String(near);}
 async function approachAndOpen(which,index=0){
  if(busy||approaching)return false;if(!canApproach()){notify('Finish your current action and step outside before travelling.');return false;}
  approaching=true;close();update();
  try{if(!await beforeApproach(which)){approaching=false;update();return false;}const ok=await (which==='gate'?approachGate():approachBus(index));if(ok===false)throw Error('Could not reach the travel stop.');approaching=false;update();if(!open(which))throw Error('Move a little closer to the '+(which==='gate'?'waygate':'bus stop')+'.');return true;}catch(e){approaching=false;update();notify(e.message||'Could not approach the stop. Try again.');return false;}
 }
 go.onclick=()=>approachAndOpen('gate');
 choose.onclick=nearBtn.onclick=()=>open('gate');busChoose.onclick=nearBus.onclick=()=>open('bus');card.querySelector('.waygate-close').onclick=()=>{close();update()};dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();update()}});
 function renderOptions(){const targets=mode==='gate'?neighbors(id):busNeighbors(id),box=card.querySelector('.waygate-destinations');box.replaceChildren();
 for(const target of targets){const b=document.createElement('button');const profile=readTravelState().player,byBus=mode==='bus',q=target==='village'?null:questView(target,profile),allowed=canGateTravel(id,target,profile,localStorage,{bus:byBus});b.dataset.destination=target;
 const canAwaken=!byBus&&id==='village'&&q?.stage==='relic';
 b.textContent=(canAwaken?'✦ Awaken ':allowed?'':'🔒 ')+REGIONS[target].label;b.dataset.gateLocked=String(!allowed&&!canAwaken);if(!allowed&&!canAwaken){const clue=document.createElement('small');clue.textContent=q?.nextObjective||'Return to the village first.';clue.style.cssText='display:block;font:11px/1.3 system-ui;margin-top:5px;color:#766c51';b.append(clue);b.disabled=true;box.append(b);continue}
 b.onclick=async()=>{const byBus=mode==='bus';if(busy||!(byBus?busEligible():eligible()))return;
 if(canAwaken){const r=activateGate(target,id,readTravelState().player);if(!r.ok){status.textContent=r.reason;return}onOpen?.();setTimeout(()=>onBlocked?.(),1600);document.dispatchEvent(new Event('sunpetal-waygate-changed'));card.querySelector('p').textContent='✦ '+REGIONS[target].label+' awakened! The bus now travels there too.';renderOptions();return}
 if(!canGateTravel(id,target,readTravelState().player,localStorage,{bus:byBus}))return;busy=true;destination=target;close();update();const info=byBus?busStatus:status;info.textContent=(byBus?'Boarding bus to ':'Walking through to ')+REGIONS[target].label+'…';document.body.dataset.travelState=byBus?'boarding':'opening';try{if(!byBus){onOpen?.();await new Promise(r=>setTimeout(r,550));document.body.dataset.travelState='crossing';const p=position();await walkGate(crossing(id,p.x,p.z));}document.body.dataset.travelState='crossed';await onTravel?.(target);const curtain=document.createElement('div');curtain.className='waygate-curtain';curtain.innerHTML='<span></span><strong></strong><small></small>';curtain.querySelector('span').textContent=byBus?'🚌':'✦';curtain.querySelector('small').textContent=byBus?'Enjoy the ride…':'Following the golden petals…';curtain.querySelector('strong').textContent=REGIONS[target].label;stage.append(curtain);await new Promise(r=>setTimeout(r,byBus?650:420));location.assign(byBus?busUrl(id,target):urlFor(id,target));}catch(e){busy=false;onBlocked?.();document.body.dataset.travelState='blocked';stage.querySelector('.waygate-curtain')?.remove();update();info.textContent=e.message||'Could not travel. Try again.';notify(info.textContent);}};box.append(b)}
 }
 function loop(){update();frame=requestAnimationFrame(loop)}loop();addEventListener('pagehide',()=>cancelAnimationFrame(frame),{once:true});
 if(hasArrival(id)||hasBusArrival(id)){const arrive=document.createElement('div');arrive.className='waygate-arrive';arrive.textContent='Welcome to '+REGIONS[id].label;stage.append(arrive);setTimeout(()=>arrive.remove(),1800)}
 return {get busy(){return busy},get active(){return active},approachAndOpen,update};
}
