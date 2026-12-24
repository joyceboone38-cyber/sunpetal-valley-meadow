import assert from 'node:assert/strict';
import {WAYGATE_QUESTS,WAYGATE_KEY,readGateState,questView,questsForNPC,acceptQuest,recordGateEvent,turnInQuest,collectRelic,activateGate,isRegionUnlocked,canGateTravel,allRelicsAwakened,completeWaygateFinale,finaleRewardsUnlocked} from './waygate-quests.mjs';
class Storage{m=new Map();getItem(k){return this.m.get(k)??null}setItem(k,v){this.m.set(k,String(v))}removeItem(k){this.m.delete(k)}}
const s=new Storage(),joy='joy',tay='taylor';
s.setItem('sunpetal-homes-v1','{"example":"unchanged"}');
s.setItem('sunpetal-plaza-commerce-preview-v1','{"example":"unchanged"}');
assert.deepEqual(readGateState(joy,s).unlocked,['village']);
assert.equal(questsForNPC('daisy','village',joy,s)[0].stage,'available');
assert.equal(acceptQuest('forest','sunny','meadow',joy,s).ok,false);
assert.equal(recordGateEvent({action:'gather',item:'mint',region:'meadow'},joy,s).ok,false);
assert.equal(canGateTravel('village','meadow',joy,s),false);
assert.equal(canGateTravel('forest','village',joy,s),true);
assert.equal(canGateTravel('forest','village',joy,s,{bus:true}),true);
assert.equal(completeWaygateFinale('village',joy,s).ok,false);
// A previous real home entry is recognized on acceptance, but only for its own profile.
s.setItem('sunpetal-connected-journey-v1',JSON.stringify({joy:{progress:{home:1}}}));
s.setItem('sunpetal-npc:joy:daisy',JSON.stringify({points:7,day:'2026-12-24'}));
let eventId=0;
for(const q of WAYGATE_QUESTS){
 assert.equal(questView(q.id,joy,s).stage,'available',q.id);
 assert.equal(acceptQuest(q.id,'wrong',q.npcRegion,joy,s).ok,false);
 assert.equal(acceptQuest(q.id,q.npc,'beach',joy,s).ok,false);
 assert(acceptQuest(q.id,q.npc,q.npcRegion,joy,s).ok,q.id);
 assert.equal(acceptQuest(q.id,q.npc,q.npcRegion,joy,s).ok,false);
 if(q.id==='meadow')assert.equal(questView(q.id,joy,s).stage,'return');
 else {
  assert.equal(turnInQuest(q.id,q.npc,q.npcRegion,joy,s).ok,false);
  for(const goal of q.objectives){
   const d={action:goal.action,item:goal.items?.[0],region:Array.isArray(goal.region)?goal.region[0]:goal.region,count:1,eventId:'event-'+(++eventId)};
   assert.equal(recordGateEvent({...d,region:'festival'},joy,s).ok,false);
   assert.equal(recordGateEvent({...d,item:'not-a-real-item'},joy,s).ok,false);
   assert(recordGateEvent(d,joy,s).ok,q.id+'/'+goal.id);
   assert.equal(recordGateEvent(d,joy,s).ok,false);
   for(let i=1;i<goal.count;i++)assert(recordGateEvent({...d,eventId:'event-'+(++eventId)},joy,s).ok);
  }
 }
 assert.equal(questView(q.id,joy,s).stage,'return');
 assert.equal(collectRelic(q.id,q.clueRegion,joy,s).ok,false);
 assert.equal(activateGate(q.id,'village',joy,s).ok,false);
 assert.equal(turnInQuest(q.id,q.npc,q.npcRegion,joy,s).friendshipGained,3);
 assert.equal(turnInQuest(q.id,q.npc,q.npcRegion,joy,s).ok,false);
 assert.equal(questView(q.id,joy,s).stage,'clue');
 assert.equal(collectRelic(q.id,'festival',joy,s).ok,false);
 assert(collectRelic(q.id,q.clueRegion,joy,s).ok);
 assert.equal(collectRelic(q.id,q.clueRegion,joy,s).ok,false);
 assert(readGateState(joy,s).keepsakes.includes(q.relicId));
 assert.equal(isRegionUnlocked(q.id,joy,s),false);
 assert.equal(activateGate(q.id,'forest',joy,s).ok,false);
 assert(activateGate(q.id,'village',joy,s).ok);
 assert.equal(activateGate(q.id,'village',joy,s).ok,false);
 assert.equal(questView(q.id,joy,s).stage,'complete');
 assert(isRegionUnlocked(q.id,joy,s));
 assert(canGateTravel('village',q.id,joy,s));
 assert.equal(isRegionUnlocked(q.id,tay,s),false);
}
assert.deepEqual(JSON.parse(s.getItem('sunpetal-npc:joy:daisy')),{points:10,day:'2026-12-24'});
assert.equal(readGateState(joy,s).keepsakes.length,8);
assert.equal(readGateState(joy,s).unlocked.length,9);
assert(allRelicsAwakened(joy,s));assert(!allRelicsAwakened(tay,s));
assert.equal(readGateState(joy,s).finale,'ready');assert(!finaleRewardsUnlocked(joy,s));
assert.equal(completeWaygateFinale('meadow',joy,s).ok,false);
assert.deepEqual(completeWaygateFinale('village',joy,s).rewards,['fairy-wings','mermaids']);
assert(finaleRewardsUnlocked(joy,s));assert.equal(completeWaygateFinale('village',joy,s).ok,false);
assert(!finaleRewardsUnlocked(tay,s));
assert(canGateTravel('beach','festival',joy,s,{bus:true}));assert(!canGateTravel('beach','festival',joy,s));
assert(acceptQuest('meadow','daisy','village',tay,s).ok);assert.equal(questView('meadow',tay,s).stage,'accepted');
assert(recordGateEvent({action:'home',region:'village'},tay,s).ok);assert.equal(questView('meadow',tay,s).stage,'return');
assert.equal(questView('meadow',joy,s).stage,'complete');
assert.equal(s.getItem('sunpetal-homes-v1'),'{"example":"unchanged"}');
assert.equal(s.getItem('sunpetal-plaza-commerce-preview-v1'),'{"example":"unchanged"}');
const prior=s.getItem(WAYGATE_KEY),old=s.getItem('sunpetal-npc:taylor:daisy'),write=s.setItem.bind(s);s.setItem=(k,v)=>{if(k===WAYGATE_KEY)throw Error('failed');write(k,v)};
assert.equal(turnInQuest('meadow','daisy','village',tay,s).ok,false);assert.equal(s.getItem(WAYGATE_KEY),prior);assert.equal(s.getItem('sunpetal-npc:taylor:daisy'),old);
console.log('PASS all eight gates, real regional objectives, wrong path/stage/item/region, duplicate event/completion, home visit migration, profile isolation, friendship +3 and rollback, protected keepsakes, return travel, final tree interaction and rewards, home and bag untouched.');
