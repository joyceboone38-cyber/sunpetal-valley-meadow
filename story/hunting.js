// Hunting skill: it grows with every hunt, win or not, and better bows come with the levels. There is nothing to craft or repair,
// the best bow she has earned is simply the one in her hands. No fail states: a missed hunt still teaches her something.
import {story,saveStory} from './state.js';

// xp needed to reach each level (index 0 is level 1)
export const HUNT_XP=[0,5,12,24,40,60];
export const HUNT_MAX_LEVEL=HUNT_XP.length;

// sweet is the size of the green zone the ring must reach; arrows is how many tries a hunt gives; bonus is the chance of an extra drop.
export const BOWS=[
  {level:1,name:'Makeshift bow',sweet:.26,arrows:3,bonus:.00},
  {level:2,name:'Willow bow',sweet:.30,arrows:4,bonus:.10},
  {level:4,name:'Heartwood bow',sweet:.34,arrows:5,bonus:.22},
  {level:6,name:'Moonlit bow',sweet:.38,arrows:5,bonus:.35}
];

const ensure=()=>{const s=story();s.relations.hunting=s.relations.hunting||{xp:0,hunts:0,wins:0};return s.relations.hunting;};
export const huntXp=()=>ensure().xp|0;
export const levelForXp=xp=>{let l=1;for(let i=0;i<HUNT_XP.length;i++)if(xp>=HUNT_XP[i])l=i+1;return l;};
export const huntLevel=()=>levelForXp(huntXp());
export const bowFor=level=>[...BOWS].reverse().find(b=>level>=b.level)||BOWS[0];
export const currentBow=()=>bowFor(huntLevel());
// progress toward the next level as 0..1 (1 at the top)
export function huntProgress(){
  const xp=huntXp(),l=levelForXp(xp);if(l>=HUNT_MAX_LEVEL)return 1;
  const a=HUNT_XP[l-1],b=HUNT_XP[l];return (xp-a)/(b-a);
}
// xp per animal: small game teaches a little, deer a lot. A missed hunt still gives one point.
export const XP_FOR={rabbit:1,'arctic hare':2,duck:2,deer:3};
// Record a finished hunt. Returns what changed so the caller can say something kind.
export function recordHunt(label,won){
  const h=ensure(),before=levelForXp(h.xp|0),oldBow=bowFor(before);
  h.hunts=(h.hunts|0)+1;if(won)h.wins=(h.wins|0)+1;
  const gain=won?(XP_FOR[label]||1):1;
  h.xp=(h.xp|0)+gain;saveStory();
  const level=levelForXp(h.xp),bow=bowFor(level);
  return {gain,level,leveled:level>before,bow,newBow:bow.name!==oldBow.name};
}
// What a good hunt brings home: one of everything the animal gives, plus a chance of one more from a better bow.
export function extraDrop(bonus,rand=Math.random){return rand()<bonus;}
