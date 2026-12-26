// This same-origin shell keeps the private peer connection alive while the
// actual game navigates its normal gate, bus and wardrobe URLs inside the frame.
import {createCoopTransport} from './coop-transport.mjs?v=vehicles-1';
import {makeCoopPanel} from './coop-scene.mjs?v=vehicles-1';
import {readTravelState} from './world-travel.mjs?v=coop-1';
const q=new URL(location.href).searchParams;
const frame=document.getElementById('world'),wait=document.getElementById('wait');
const {player,look}=readTravelState();const transport=createCoopTransport({identity:{player,look}});
window.sunpetalCoopShell={transport,get identity(){return transport.identity},setIdentity:value=>transport.setIdentity(value),consumeOpen(){return false}};
const name=q.get('scene')==='biome-layout.html'?'biome-layout.html':'town-square.html';
const target=new URL(name,location.href);
const raw=q.get('query');if(raw){const bits=new URLSearchParams(raw);for(const [k,v] of bits)if(['biome','resume','v','mine'].includes(k))target.searchParams.set(k,v)}
target.searchParams.set('resume','1');
let started=false,panel=null;function start(){if(started)return;started=true;panel?.dispose();wait.hidden=false;frame.hidden=false;frame.addEventListener('load',()=>{wait.hidden=true},{once:true});frame.src=target.href}
if(q.get('open')==='1'){frame.hidden=true;wait.hidden=true;panel=makeCoopPanel(transport,{onHide:start});panel.show()}else start();
window.addEventListener('pagehide',()=>transport.disconnect(),{once:true});
