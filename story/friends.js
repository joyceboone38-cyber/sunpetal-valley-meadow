// Neighbor friendship, the way Heartopia and Dreamlight do it: talk once a day, give one gift a day, favorites count more.
// Five tiers from Stranger to Best Friend. Friendship never drops and nothing is ever "disliked" (the game has no fail states).
// Points live in story().relations so the dialogue system's relation checks keep working.
import {story,saveStory} from './state.js';
import {on} from './events.js';
import {ING} from '../reef-cook-data.js';

export const TIERS=[{name:'Stranger',at:0,reward:0},{name:'Acquaintance',at:40,reward:25},{name:'Friend',at:120,reward:60},{name:'Close friend',at:260,reward:120},{name:'Best friend',at:450,reward:250}];
// What each neighbor likes: loves are favorite items, kinds are categories they like. Anything else is still a nice thought.
export const NEIGHBORS={
  caretaker:{name:'Village Caretaker',loves:['mint','rosemary'],kinds:['herb','sweet']},
  elena:{name:'Elena',loves:['strawberry'],kinds:['berry','fish','shellfish']},
  marigold:{name:'Marigold',loves:['pumpkin'],kinds:['veg','herb']},
  bram:{name:'Bram',loves:['trout'],kinds:['fish','game']},
  pip:{name:'Pip',loves:['raspberry'],kinds:['berry','sweet']},
  bakery:{name:'Baker',loves:['butter'],kinds:['pantry','dairy','sweet']},
  cafe:{name:'Cafe Keeper',loves:['honey'],kinds:['herb','berry']},
  flower_shop:{name:'Florist',loves:['lavender','chamomile'],kinds:['herb','sweet']},
  general_store:{name:'Shopkeeper',loves:['salt'],kinds:['pantry','spice']},
  boutique:{name:'Boutique Keeper',loves:['cocoa'],kinds:['sweet','berry']},
  craft_workshop:{name:'Crafter',loves:['truffle'],kinds:['mushroom','nut']}
};
const today=()=>new Date().toISOString().slice(0,10);
const rec=id=>{const s=story();if(!s.friends)s.friends={};return s.friends[id]||(s.friends[id]={talkDay:'',giftDay:'',known:[]});};
export const points=id=>story().relations[id]||0;
export function tierOf(id){const p=points(id);let t=0;for(let i=0;i<TIERS.length;i++)if(p>=TIERS[i].at)t=i;return t;}
export function friendInfo(id){
  const t=tierOf(id),p=points(id),n=NEIGHBORS[id],next=TIERS[t+1];
  return {id,name:n?.name||id,tier:t,tierName:TIERS[t].name,points:p,into:p-TIERS[t].at,span:next?next.at-TIERS[t].at:0,max:!next,
    canGift:rec(id).giftDay!==today(),known:[...rec(id).known]};
}
export const isNeighbor=id=>Boolean(NEIGHBORS[id]);

let hooks={notify:()=>{},addShells:()=>{}};
export const addFriendship=(id,n)=>addPoints(id,n);
function addPoints(id,n){
  const before=tierOf(id);
  story().relations[id]=points(id)+n;saveStory();
  const after=tierOf(id);
  for(let t=before+1;t<=after;t++){
    const r=TIERS[t].reward;if(r)hooks.addShells(r);
    hooks.notify(`${NEIGHBORS[id]?.name||id} is now your ${TIERS[t].name.toLowerCase()}!`+(r?` A thank-you gift of ${r} shells.`:''));
  }
}
// How a neighbor feels about an item: 'love', 'like' or 'nice'.
export function preference(id,item,isDish=false){
  const n=NEIGHBORS[id];if(!n)return 'nice';
  if(isDish)return 'like';
  if(n.loves.includes(item))return 'love';
  const kind=ING[item]?.kind;
  return kind&&n.kinds.includes(kind)?'like':'nice';
}
const GAIN={love:60,like:25,nice:8};
const LINES={love:['That is my absolute favorite. Thank you so much!','You remembered! This is perfect.'],like:['Oh, I love this kind of thing. Thank you!','How thoughtful. This will get used today.'],nice:['That is kind of you. Thank you.','Aw, a gift! You did not have to.']};
// Give one gift. Returns {gain,reaction,pref,tierUp} or null when today's gift is already given.
export function giveGift(id,item,{isDish=false,stars=0,bonus=0}={}){
  if(!isNeighbor(id))return null;
  const r=rec(id);if(r.giftDay===today())return null;
  const pref=preference(id,item,isDish);
  const gain=GAIN[pref]+(isDish?Math.max(0,stars-1)*5:0)+Math.max(0,bonus|0);
  r.giftDay=today();
  if(pref==='love'&&!r.known.includes(item))r.known.push(item);
  const before=tierOf(id);addPoints(id,gain);
  const L=LINES[pref];
  return {gain,pref,reaction:L[Math.floor(Math.random()*L.length)],tierUp:tierOf(id)>before};
}
export function startFriends(h={}){
  hooks={...hooks,...h};
  // Talking once a day earns a little friendship, from any dialog that reports talk-npc.
  on('talk-npc',e=>{
    const id=e.npc;if(!isNeighbor(id))return;
    const r=rec(id);if(r.talkDay===today())return;
    r.talkDay=today();addPoints(id,10);
  });
}
