// The daily request board, like Heartopia's resident requests: five neighbors each ask for something every day.
// Hand it in for shells and friendship. Same five for everyone on a given day, no timers, nothing can fail.
// Different from Elena's errands, which are about doing things; the board is about bringing things.
import {story,saveStory} from './state.js';
import {emit} from './events.js';
import {NEIGHBORS,addFriendship} from './friends.js?v=compact-coast-1';
import {ING} from '../reef-cook-data.js';
import {crops} from '../reef-crops.js';
import {winterFestival,WINTER} from './seasonal.js';

export const BOARD_COUNT=5, BOARD_BONUS=150, FRIEND_PER_REQUEST=20;
// Only things the player can actually get by playing (staples you can just buy are left out).
const WANT_KINDS=['berry','herb','mushroom','nut','fish','shellfish','veg','game','sweet'];
const day=(now=Date.now())=>Math.floor((now-8*3600e3)/864e5);       // same 8 am UTC reset as the shelf and Market day
const cropIds=new Set(crops.map(c=>c.id));
const obtainable=id=>{const k=ING[id]?.kind;return WANT_KINDS.includes(k);};
function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
const wantsFor=id=>{
  const n=NEIGHBORS[id];
  const items=Object.keys(ING).filter(i=>obtainable(i)&&(n.kinds.includes(ING[i].kind)||n.loves.includes(i)));
  return items.length?items:[...cropIds];
};
// Today's five requests. Pure function of the date, so it is the same for both players.
export function todaysRequests(now=Date.now()){
  const r=rng(day(now)*2246822519+12345),ids=Object.keys(NEIGHBORS);
  for(let i=ids.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
  return ids.slice(0,BOARD_COUNT).map((npc,idx)=>{
    if(idx===BOARD_COUNT-1){if(winterFestival(new Date(now)).active)return {idx,npc,kind:'dish',holiday:true,item:'dish',label:'a holiday dish',count:1,reward:WINTER.boardDishReward};
      return {idx,npc,kind:'dish',item:'dish',label:'a cooked dish',count:1,reward:110};}   // one request a day wants a home-cooked dish
    const pool=wantsFor(npc),item=pool[Math.floor(r()*pool.length)],count=1+Math.floor(r()*3);
    const loved=NEIGHBORS[npc].loves.includes(item);
    return {idx,npc,kind:'item',item,label:ING[item].name,icon:ING[item].icon,count,reward:30*count+(loved?25:0)};
  });
}
const rec=()=>{const s=story(),d=day();if(!s.board||s.board.day!==d)s.board={day:d,done:[],bonus:false};return s.board;};
export function boardState(){
  const b=rec(),list=todaysRequests().map(q=>({...q,done:b.done.includes(q.idx),npcName:NEIGHBORS[q.npc].name}));
  return {requests:list,doneCount:b.done.length,all:b.done.length>=BOARD_COUNT};
}
let hooks={addShells:()=>{},notice:()=>{}};
export function startBoard(h={}){hooks={...hooks,...h};}
// Mark a request as handed in. The caller has already taken the items. Returns {reward,bonus} or null.
export function completeRequest(idx){
  const b=rec(),q=todaysRequests().find(x=>x.idx===idx);
  if(!q||b.done.includes(idx))return null;
  b.done.push(idx);saveStory();
  hooks.addShells(q.reward);addFriendship(q.npc,FRIEND_PER_REQUEST);
  emit('board-request',{npc:q.npc,item:q.item});
  let bonus=0;
  if(b.done.length>=BOARD_COUNT&&!b.bonus){b.bonus=true;bonus=BOARD_BONUS;hooks.addShells(bonus);saveStory();hooks.notice('Every request on the board is done! Bonus '+bonus+' shells.');}
  return {reward:q.reward,bonus,npc:q.npc};
}
