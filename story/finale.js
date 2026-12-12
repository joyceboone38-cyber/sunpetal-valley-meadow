// The ending: "The Boats Come Home". Dusk falls over the valley, the harbor lamps light one by one, the tide wakes,
// Bram rings his bell, the boats sail in, and the five neighbors gather round the Everlasting Bloom.
// Pure timeline and camera math lives here (no browser needed) so it can be tested. The game applies it in reef3d.js
// and reef-finale-fx.js. Coordinates are world metres (plan + the seabed frame of -20,+2).
import {story,saveStory,flag,setFlag} from './state.js';
import {bloomStage} from './bloom.js';
import {lettersSolved} from './keepsakes.js';
import {FINALE_CAPTIONS,FINALE_LINES} from './finale-text.js';

export const TREE={x:-20,z:2};
export const PIER={x:-20,z0:133,z1:149};                       // the south fishing pier (world z)
export const BOAT_SLOTS=[{x:-24.6,z:139,yaw:Math.PI/2,kind:'boat-row-small'},{x:-15.4,z:142.5,yaw:-Math.PI/2,kind:'boat-row-large'},{x:-24.8,z:146,yaw:Math.PI/2,kind:'boat-row-large'},{x:-15.2,z:136,yaw:-Math.PI/2,kind:'boat-row-small'},{x:-20,z:156,yaw:0,kind:'ship-small'}];
export const GATHER_RADIUS=3.6;
// Where each neighbor stands round the tree, in the order they speak.
export const GUESTS=[{id:'caretaker',name:'Village Caretaker'},{id:'flower_shop',name:'Florist'},{id:'elena',name:'Elena'},{id:'craft_workshop',name:'Crafter'},{id:'bram',name:'Bram'}];
export const guestSpot=(i,n=GUESTS.length)=>{const a=-Math.PI*.15+i/n*Math.PI*2*.8;return {x:TREE.x+Math.cos(a)*GATHER_RADIUS,z:TREE.z+Math.sin(a)*GATHER_RADIUS};};

// ---- the trigger: full bloom, and every neighbor's secret pieced together (the letters are solved) ----
export const finaleSeen=()=>flag('finaleSeen');
export const finaleReady=()=>!finaleSeen()&&bloomStage()>=3&&lettersSolved();
export const markFinaleSeen=()=>{setFlag('finaleSeen');saveStory();};

const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const lerp=(a,b,t)=>a+(b-a)*t,mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const clamp01=v=>Math.max(0,Math.min(1,v));
const seg=(t,a,b)=>clamp01((t-a)/(b-a));                       // 0 before a, 1 after b

// Camera shots, back to back. Each is a pair of poses (or an orbit) eased over s seconds.
export const SHOTS=[
  {s:6, pos:[[TREE.x+26,12,TREE.z+30],[TREE.x+20,10,TREE.z+25]],look:[[TREE.x,5,TREE.z],[TREE.x,6,TREE.z]]},
  {s:12,pos:[[TREE.x+6,34,TREE.z+46],[TREE.x-10,48,TREE.z+78]],look:[[TREE.x,2,TREE.z+30],[TREE.x,0,TREE.z+70]]},
  {s:10,pos:[[PIER.x+13,5.5,PIER.z0-9],[PIER.x+10,4.2,PIER.z0-3]],look:[[PIER.x,1.5,PIER.z1+6],[PIER.x,1.2,PIER.z1+14]]},
  {s:17,pos:[[PIER.x-9,3.4,PIER.z0+4],[PIER.x+8,4.6,PIER.z1-4]],look:[[PIER.x,1.2,PIER.z1+22],[PIER.x-4,.8,PIER.z1+8]]},
  {s:30,orbit:{center:[TREE.x,1.3,TREE.z],r:[12.5,10.5],y:[4.4,4.9],a:[.35,1.6]}},
  {s:9, pos:[[TREE.x+10,3,TREE.z+12],[TREE.x+7,3.6,TREE.z+8.5]],look:[[TREE.x,6,TREE.z],[TREE.x,10,TREE.z]]}
];
export const TOTAL=SHOTS.reduce((a,s)=>a+s.s,0);                 // 84 s of scene, then the cards
const shotAt=t=>{let left=t;for(const sh of SHOTS){if(left<sh.s)return [sh,left/sh.s];left-=sh.s;}return [SHOTS.at(-1),1];};
function pose(shot,u){
  const k=ease(clamp01(u));
  if(shot.orbit){const o=shot.orbit,a=lerp(o.a[0],o.a[1],k),r=lerp(o.r[0],o.r[1],k),y=lerp(o.y[0],o.y[1],k);return {pos:[o.center[0]+Math.cos(a)*r,y,o.center[2]+Math.sin(a)*r],look:[...o.center]};}
  return {pos:mix(shot.pos[0],shot.pos[1],k),look:mix(shot.look[0],shot.look[1],k)};
}

// Everything the game needs at time t: camera, caption, and how far each effect has got (all 0..1).
export function finaleAt(t,normal){
  const [shot,u]=shotAt(t);
  let cam=pose(shot,u);
  const end=t-TOTAL,blend=1.8;
  if(end>0&&normal){const k=ease(clamp01(end/blend));cam={pos:mix(pose(SHOTS.at(-1),1).pos,normal.pos,k),look:mix(pose(SHOTS.at(-1),1).look,normal.look,k)};}
  // captions: narration while lamps and boats happen, then one line per neighbor
  let caption=null;
  if(t<5)caption=FINALE_CAPTIONS[0];
  else if(t<17)caption=FINALE_CAPTIONS[1];
  else if(t<28)caption=FINALE_CAPTIONS[2];
  else if(t<45)caption=FINALE_CAPTIONS[3];
  else if(t<75){const i=Math.min(FINALE_LINES.length-1,Math.floor((t-45)/6));caption=FINALE_LINES[i];}
  else if(t<TOTAL)caption=FINALE_CAPTIONS[4];
  return {
    cam,caption,
    dusk:ease(seg(t,0,7)),                 // the sky falls to dusk
    lamps:seg(t,5,17),                      // the wave of lamplight runs out from the tree
    tide:ease(seg(t,15,24)),                // the shallows start to glow
    bell:t>=23&&t<28,                       // Bram's bell
    boats:seg(t,26,43),                     // the boats sail in to their moorings
    gather:t>=40,                           // the neighbors walk to the tree (placed instantly out of sight of the camera)
    speaker:t>=45&&t<75?Math.min(FINALE_LINES.length-1,Math.floor((t-45)/6)):-1,
    glow:ease(seg(t,72,84)),                // the tree glows fully
    done:t>=TOTAL+blend
  };
}
