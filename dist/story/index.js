// Story bootstrap: loads state, registers quests and dialogue, and connects rewards and notices to the game.
import {loadStory,story,flag,setFlag} from './state.js';
import {registerQuests,startQuestEngine,trackedSummary,questsBy,questStatus,acceptQuest,turnInQuest,trackQuest} from './quests.js';
import {registerDialogue,startDialogue,entryFor} from './dialogue.js';
import {CHAPTER_ONE,STARTER_KIT,STORY_ITEMS,itemLocked} from './quest-data.js';
import {CARETAKER} from './dialogue-data.js';
import {emit,on,EVENTS} from './events.js';

let game={addShells:()=>{},grantItem:()=>false,notice:()=>{}};
export function initStory(api){
  game={...game,...api};
  loadStory();
  const grant=r=>{
    if(r.type==='shells')game.addShells(r.amount);
    else if(r.type==='flag')setFlag(r.flag);
    else if(r.item){if(!game.grantItem(r.item,r.count||1))console.warn('story reward item not in this game yet:',r.item);}
  };
  registerQuests(CHAPTER_ONE,{grant,notify:n=>{
    if(n.type==='accepted')game.notice('New quest: '+n.quest.title);
    if(n.type==='completed')game.notice('Quest complete: '+n.quest.title);
    if(n.type==='ready')game.notice('Ready to turn in: '+n.quest.title);
  }});
  registerDialogue(CARETAKER,{grant});
  startQuestEngine();
  if(flag('chapterOneComplete'))game.notice('MAIN STORYLINE UNLOCKED: THE FORGOTTEN BLOOM');
  return api;
}
export {story,flag,setFlag,emit,on,EVENTS,trackedSummary,questsBy,questStatus,acceptQuest,turnInQuest,trackQuest,startDialogue,entryFor,STARTER_KIT,STORY_ITEMS,itemLocked};
