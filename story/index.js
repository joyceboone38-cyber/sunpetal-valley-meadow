// Story bootstrap: loads state, registers quests and dialogue, and connects rewards and notices to the game.
import {loadStory,story,flag,setFlag,grantOnce} from './state.js';
import {registerQuests,startQuestEngine,trackedSummary,questsBy,questStatus,acceptQuest,turnInQuest,trackQuest} from './quests.js';
import {registerDialogue,startDialogue,entryFor} from './dialogue.js';
import {CHAPTER_ONE,STARTER_KIT,STORY_ITEMS,itemLocked} from './quest-data.js';
import {CARETAKER} from './dialogue-data.js?v=compact-coast-1';
import {emit,on,EVENTS} from './events.js';
import {STORY_CONFIG} from './story-config.js';
import {startLeveling,addXp,levelInfo,mermaidOpen,mermaidLevel} from './levels.js';
import {startHobbies} from './hobbies.js';
import {remarkFor} from './remarks.js?v=compact-coast-1';
import {winterFestival,WINTER} from './seasonal.js';
import {startBoard,boardState,completeRequest} from './board.js?v=compact-coast-1';
import {startFriends,friendInfo,giveGift,preference,isNeighbor,NEIGHBORS} from './friends.js?v=compact-coast-1';
import {homeLots} from '../reef-seabed-layout.js';

let game={addShells:()=>{},grantItem:()=>false,notice:()=>{}};
export function initStory(api){
  game={...game,...api};
  loadStory();
  const grant=r=>{
    if(r.type==='shells')game.addShells(r.amount);
    else if(r.type==='xp')addXp(r.amount,'quest',{capped:false});
    else if(r.type==='flag'){setFlag(r.flag);if(r.flag==='chapterOneComplete')setTimeout(()=>showBanner('MAIN STORYLINE UNLOCKED','THE FORGOTTEN BLOOM'),900);}
    else if(r.item){if(!game.grantItem(r.item,r.count||1)){const it=story().items;it[r.item]=(it[r.item]||0)+(r.count||1);}}   // items the game has no system for yet wait in the story pouch
  };
  registerQuests(CHAPTER_ONE,{grant,notify:n=>{
    if(n.type==='accepted')game.notice('New quest: '+n.quest.title);
    if(n.type==='completed')game.notice('Quest complete: '+n.quest.title);
    if(n.type==='ready')game.notice('Ready to turn in: '+n.quest.title);
  }});
  registerDialogue(CARETAKER,{grant,assign:assignCottage});
  startQuestEngine();
  startLeveling({notify:n=>{if(n.type==='level'){game.notice('Level '+n.level+'!');showBanner('LEVEL UP','LEVEL '+n.level);}}});
  {const w=winterFestival();if(w.active)setTimeout(()=>game.notice('The Winter Festival is on! Holiday dishes sell for '+Math.round(WINTER.dishBonus*100)+'% more. '+w.daysLeft+' days left.'),6000);}
  startBoard({addShells:n=>game.addShells(n),notice:text=>game.notice(text)});
  startFriends({notify:text=>game.notice(text),addShells:n=>game.addShells(n)});
  startHobbies({notify:n=>{
    if(n.level)game.notice(n.label+' level '+n.level+': '+n.perk);
    else if(n.collected)game.notice('New in your Collection'+(n.name?': '+n.name:''));
  }});
  return api;
}
// Each resident gets their own player lot. Assigned once; the starter kit is granted once per player.
export const assignedLot=()=>{const id=flag('assignedLot');return homeLots.find(l=>l.id===id)||null;};
export function assignCottage(slot){
  if(slot===undefined){const c=flag('coopSlot');slot=STORY_CONFIG.playerLotSlots[Number.isInteger(c)?c:0]??STORY_CONFIG.playerLotSlots[0];}   // the second player gets the second lot
  if(assignedLot())return assignedLot();
  const lots=homeLots.filter(l=>l.player),lot=lots[slot]||lots[0];
  if(!lot)return null;
  setFlag('assignedLot',lot.id);
  grantOnce('starter-kit',()=>{for(const k of STARTER_KIT){if(k.type==='shells')game.addShells(k.amount);else if(!game.grantItem(k.item,k.count)){story().items[k.item]=(story().items[k.item]||0)+k.count;}}});
  return lot;
}
export {buildYard} from './yard.js';
export {STARTER_RECIPE,DEBRIS} from './quest-data.js';
import {showBanner} from './ui.js?v=compact-coast-1';
export {createEvening,isEvening} from './evening.js';
export {createBloom,bloomStage} from './bloom.js';
export {createCoop} from './coop.js';
export {startMailQuests,mailState,requestMail,claimMail,dropMail} from './mail-quests.js?v=compact-coast-1';
export {runPrologue,createJournal,showBanner,showArrivalUi} from './ui.js?v=compact-coast-1';
export {arrivalCamera,arrivalLength} from './cutscene.js';
export {levelInfo,mermaidOpen,mermaidLevel,addXp,friendInfo,giveGift,preference,isNeighbor,NEIGHBORS,boardState,completeRequest,remarkFor};
export {story,flag,setFlag,emit,on,EVENTS,trackedSummary,questsBy,questStatus,acceptQuest,turnInQuest,trackQuest,startDialogue,entryFor,STARTER_KIT,STORY_ITEMS,itemLocked};
export {createKeepsakes,keepsakeSummary,revealFor,takeLetter,mysteryStatus} from './keepsakes.js';

export {finaleAt,finaleReady,finaleSeen,markFinaleSeen,GUESTS,guestSpot,TREE as FINALE_TREE,TOTAL as FINALE_TOTAL} from './finale.js';
export {FINALE_LETTER,FINALE_NOTE,FINALE_REWARD} from './finale-text.js';
