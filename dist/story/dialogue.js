// Dialogue engine. Conversations are data (dialogue-data.js): nodes with text, optional choices, conditions and actions.
// The engine only decides what is said and what happens; the UI just shows current() and calls advance() or choose().
import {story,saveStory,setFlag,grantOnce} from './state.js';
import {questStatus,acceptQuest,turnInQuest} from './quests.js';
import {emit} from './events.js';

let nodes={},hooks={grant:()=>{},assign:()=>{}};
export function registerDialogue(list,h={}){nodes=Object.fromEntries(list.map(n=>[n.id,n]));hooks={...hooks,...h};}
export const node=id=>nodes[id];

export function conditionMet(c){
  if(!c)return true;
  if(Array.isArray(c))return c.every(conditionMet);
  const s=story();
  if(c.flag&&!s.flags[c.flag])return false;
  if(c.notFlag&&s.flags[c.notFlag])return false;
  if(c.quest&&questStatus(c.quest.id)!==c.quest.status)return false;
  if(c.questNot&&questStatus(c.questNot.id)===c.questNot.status)return false;
  if(c.minLevel&&s.level<c.minLevel)return false;
  if(c.relation&&(s.relations[c.relation.npc]||0)<c.relation.min)return false;
  if(c.seen&&!s.dialogue.seen[c.seen])return false;
  return true;
}
function run(actions){
  for(const a of actions||[]){
    if(a.acceptQuest)acceptQuest(a.acceptQuest);
    if(a.turnIn)turnInQuest(a.turnIn);
    if(a.assignCottage)hooks.assign();
    if(a.setFlag)setFlag(a.setFlag,a.value??true);
    if(a.grant)grantOnce(a.once||`dlg:${a.grant.item}:${a.grant.from||''}`,()=>hooks.grant(a.grant));   // gifts from dialogue are one-time
    if(a.relation){const r=story().relations;r[a.relation.npc]=(r[a.relation.npc]||0)+a.relation.add;saveStory();}
    if(a.emit)emit(a.emit.type,a.emit);
  }
}
// Pick the first conversation entry for an NPC whose conditions pass. Entries are tried in data order.
export function entryFor(npcId){
  return Object.values(nodes).find(n=>n.npc===npcId&&n.entry&&conditionMet(n.requires))||null;
}
export function startDialogue(idOrNpc,{byNpc=false}={}){
  const first=byNpc?entryFor(idOrNpc):nodes[idOrNpc];
  if(!first)return null;
  let cur=first;
  const session={
    current(){return cur?{id:cur.id,npc:cur.npc,speaker:cur.speaker,text:cur.text,choices:visibleChoices(cur),last:!cur.next&&!visibleChoices(cur).length}:null;},
    done(){return !cur;},
    enter(n){
      cur=n;
      if(!n)return;
      const s=story().dialogue;
      // completion actions run the first time a line is shown unless it is marked repeatable
      if(n.repeatable||!s.seen[n.id]){run(n.actions);}
      s.seen[n.id]=(s.seen[n.id]||0)+1;saveStory();
    },
    advance(){
      if(!cur)return null;
      if(visibleChoices(cur).length)return session.current();   // must choose
      session.enter(cur.next?nodes[cur.next]||null:null);
      return session.current();
    },
    choose(i){
      const list=visibleChoices(cur),c=list[i];if(!c)return session.current();
      const log=story().dialogue.choices;log[cur.id]=c.id||i;
      // a choice's actions are guarded by the line's first-time rule so repeating a chat cannot repeat a reward
      const key=`choice:${cur.id}:${c.id||i}`;
      if(c.repeatable)run(c.actions);else grantOnce(key,()=>run(c.actions));
      session.enter(c.next?nodes[c.next]||null:null);
      return session.current();
    }
  };
  session.enter(first);
  return session;
}
const visibleChoices=n=>(n?.choices||[]).filter(c=>conditionMet(c.requires));
