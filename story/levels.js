// Level system: xp from gameplay events and quests, levels from a configurable curve. Reuses the event bus; no polling.
import {story,saveStory} from './state.js';
import {on,emit,EVENTS} from './events.js';
import {STORY_CONFIG} from './story-config.js';
import {refreshAvailability} from './quests.js';

const cfg=()=>STORY_CONFIG.leveling;
let hooks={notify:()=>{}};
export const xpForLevel=L=>L<=1?0:Math.round(cfg().base*(L-1)*L/2);   // total xp needed to reach level L
export function levelFromXp(xp){let L=1;while(L<cfg().max&&xp>=xpForLevel(L+1))L++;return L;}
export function levelInfo(){
  const s=story(),L=s.level,lo=xpForLevel(L),hi=xpForLevel(L+1),max=L>=cfg().max;
  return {level:L,xp:s.xp,into:s.xp-lo,span:max?0:hi-lo,max};
}
const today=()=>new Date().toISOString().slice(0,10);
// addXp(n,source,{capped}) returns the xp actually added. Quest rewards pass capped:false (they are one-time already).
export function addXp(n,source='play',{capped=true}={}){
  const s=story();if(!(n>0))return 0;
  if(capped){
    const d=(s.xpDay=s.xpDay&&s.xpDay.date===today()?s.xpDay:{date:today(),total:0});
    n=Math.max(0,Math.min(n,cfg().dailyCap-d.total));if(!n)return 0;d.total+=n;
  }
  s.xp+=n;
  const before=s.level,after=Math.max(before,levelFromXp(s.xp));   // levels never go down
  s.level=after;saveStory();
  for(let L=before+1;L<=after;L++){hooks.notify({type:'level',level:L});emit(EVENTS.REACH_LEVEL,{level:L});}
  if(after>before)refreshAvailability();    // quests that need a level can now open
  return n;
}
export function startLeveling(h={}){
  hooks={...hooks,...h};
  const s=story();
  if(typeof s.xp!=='number')s.xp=xpForLevel(s.level||1);       // older saves: start at the bottom of their level
  if(!s.xpSeen)s.xpSeen={};
  s.level=Math.max(s.level||1,levelFromXp(s.xp));
  on('*',evt=>{
    const rule=cfg().rules[evt.type];if(!rule)return;
    if(rule.once){
      const key=evt.type+':'+(evt[rule.once]??'');const seen=story().xpSeen;
      if(seen[key])return;seen[key]=1;
    }
    addXp(rule.xp*(rule.once?1:Math.max(1,Math.min(evt.count||1,10))),evt.type);
  });
}
// The mermaid lock. Open when disabled, when the player is high enough, or with ?unlockAll=1.
export function mermaidOpen(){
  const m=STORY_CONFIG.mermaidLock||{};
  try{if(globalThis.location&&/[?&]unlockAll=1/.test(globalThis.location.search))return true;}catch{}
  return !m.enabled||story().level>=m.level;
}
export const mermaidLevel=()=>(STORY_CONFIG.mermaidLock||{}).level??STORY_CONFIG.mermaidUnlockLevel;
