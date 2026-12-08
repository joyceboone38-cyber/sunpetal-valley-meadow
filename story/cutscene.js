// The arrival cutscene (spec section 5): a camera reveal of the village entrance, cottages, paths, shops and the dormant
// Everlasting Bloom, between character creation and the first caretaker talk. Pure camera math lives here so it can be
// tested without a browser; the game applies it through a camera hook and owns the control lock.
import {STORY_CONFIG} from './story-config.js';

const cfg=()=>STORY_CONFIG.arrival;
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;                 // smooth in and out
const lerp=(a,b,t)=>a+(b-a)*t,mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
// Each shot moves the camera and its look-at point from one pose to another over `s` seconds.
export function arrivalShots(){
  const c=cfg(),tree=c.tree;
  return [
    {s:5,pos:[[-92,6.5,18],[-84,4.2,14]],look:[[-78,1.4,7],[-74,1.4,6]],caption:c.captions[0]},
    {s:6,pos:[[-76,9,34],[-50,10,30]],look:[[-54,1.5,12],[-30,1.5,6]],caption:c.captions[1]},
    {s:6,orbit:{center:[c.plaza.x,1.2,c.plaza.z],r:[17,15],y:[6.5,5.5],a:[3.3,4.6]},caption:c.captions[2]},
    {s:6,pos:[[tree.x+6.9,5,tree.z+8.4],[tree.x+3.9,3.2,tree.z+4.6]],look:[[tree.x,2,tree.z],[tree.x,2.5,tree.z]],caption:c.captions[3]}
  ];
}
const SHOTS=arrivalShots();
export const arrivalLength=()=>SHOTS.reduce((a,s)=>a+s.s,0);
function pose(shot,u){
  const k=ease(Math.max(0,Math.min(1,u)));
  if(shot.orbit){
    const o=shot.orbit,a=lerp(o.a[0],o.a[1],k),r=lerp(o.r[0],o.r[1],k),y=lerp(o.y[0],o.y[1],k);
    return {pos:[o.center[0]+Math.cos(a)*r,y,o.center[2]+Math.sin(a)*r],look:[...o.center]};
  }
  return {pos:mix(shot.pos[0],shot.pos[1],k),look:mix(shot.look[0],shot.look[1],k)};
}
// Camera at time t (seconds). `normal` is where the regular gameplay camera is, so the end can glide back to it.
export function arrivalCamera(t,normal){
  let left=t;
  for(const shot of SHOTS){
    if(left<shot.s){const p=pose(shot,left/shot.s);return {...p,caption:shot.caption,done:false};}
    left-=shot.s;
  }
  const last=SHOTS.at(-1),end=pose(last,1),blend=cfg().blendBack;
  if(left>=blend||!normal)return {...end,caption:'',done:true};
  const k=ease(left/blend);
  return {pos:mix(end.pos,normal.pos,k),look:mix(end.look,normal.look,k),caption:'',done:false};
}
