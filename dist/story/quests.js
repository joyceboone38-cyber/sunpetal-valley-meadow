// Quest engine. Quests are data (see quest-data.js). Progress comes only from gameplay events.
// States: locked, available, active, ready, completed. Rewards are granted through grantOnce, so they cannot repeat.
import {on,emit,EVENTS} from './events.js';
import {story,saveStory,grantOnce} from './state.js';

let defs={},byId={},hooks={grant:()=>{},notify:()=>{}};
export function registerQuests(list,h={}){
  defs=list;byId=Object.fromEntries(list.map(q=>[q.id,q]));hooks={...hooks,...h};
  for(const q of list)if(!story().quests[q.id])story().quests[q.id]={status:'locked',progress:{}};
  refreshAvailability();
}
const rec=id=>story().quests[id];
export const questStatus=id=>rec(id)?.status||'locked';
export const questDef=id=>byId[id];
export const allQuests=()=>defs;

function prereqsMet(q){
  return (q.prerequisites||[]).every(id=>questStatus(id)==='completed')&&(!q.minLevel||story().level>=q.minLevel)
    &&(!q.requiresFlag||story().flags[q.requiresFlag]);
}
export function refreshAvailability(){
  let changed=false;
  for(const q of defs){const r=rec(q.id);if(r.status==='locked'&&prereqsMet(q)){r.status='available';changed=true;hooks.notify({type:'available',quest:q});}}
  if(changed)saveStory();
}
export function acceptQuest(id){
  const q=byId[id],r=rec(id);
  if(!q||!r||r.status!=='available')return false;      // accepting twice or too early does nothing
  r.status='active';r.progress={};
  for(const o of q.objectives)r.progress[o.id]=0;
  if(!story().tracked&&q.category!=='cooperative')story().tracked=id;
  saveStory();hooks.notify({type:'accepted',quest:q});
  checkReady(q);
  return true;
}
const matches=(o,evt)=>o.event===evt.type&&Object.entries(o.match||{}).every(([k,v])=>Array.isArray(v)?v.includes(evt[k]):evt[k]===v);
function checkReady(q){
  const r=rec(q.id);if(r.status!=='active')return;
  if(q.objectives.every(o=>(r.progress[o.id]||0)>=(o.count||1))){
    r.status=q.turnIn?'ready':'completed';saveStory();
    if(q.turnIn)hooks.notify({type:'ready',quest:q});else finish(q);
  }
}
export function turnInQuest(id){
  const q=byId[id],r=rec(id);
  if(!q||r?.status!=='ready')return false;
  r.status='completed';saveStory();finish(q);return true;
}
function finish(q){
  const r=rec(q.id);r.status='completed';
  for(const [i,rw] of (q.rewards||[]).entries())grantOnce(`quest:${q.id}:${i}`,()=>hooks.grant(rw,q));
  if(story().tracked===q.id)story().tracked=null;
  saveStory();hooks.notify({type:'completed',quest:q});
  for(const next of q.followUps||[])if(questStatus(next)==='locked')refreshAvailability();
  refreshAvailability();
  if((q.autoAccept||[]).length)for(const n of q.autoAccept)acceptQuest(n);
  emit(EVENTS.QUEST_COMPLETED,{quest:q.id});
}
function handle(evt){
  let touched=false;
  for(const q of defs){
    const r=rec(q.id);if(r.status!=='active')continue;
    let hit=false;
    for(const o of q.objectives){
      if(!matches(o,evt))continue;
      const have=r.progress[o.id]||0,need=o.count||1;
      if(have>=need)continue;
      // distinct objectives count each target once (a plot or a place cannot be counted twice)
      if(o.distinct){const seen=(r.seen=r.seen||{})[o.id]=(r.seen?.[o.id]||[]);const key=evt[o.distinct];if(seen.includes(key))continue;seen.push(key);}
      r.progress[o.id]=Math.min(need,have+(o.distinct?1:(evt.count||1)));touched=hit=true;
    }
    if(hit)checkReady(q);
  }
  if(touched)saveStory();
}
export function startQuestEngine(){on('*',handle);}
export const trackQuest=id=>{if(questStatus(id)==='active'){story().tracked=id;saveStory();}};
export function trackedSummary(){
  const id=story().tracked,q=byId[id];if(!q)return null;
  const r=rec(id),o=q.objectives.find(o=>(r.progress[o.id]||0)<(o.count||1))||q.objectives.at(-1);
  return {id,title:q.title,hint:o.hint||o.label,progress:r.progress[o.id]||0,count:o.count||1};
}
export const questsBy=status=>defs.filter(q=>questStatus(q.id)===status);
