import assert from 'node:assert/strict';
import {readNPCFriendship,greetNPC,giftChoices,giveNPCGift,claimFriendshipGift} from './npc-friendship.mjs';
import {acceptQuest,recordGateEvent,turnInQuest,readGateState,WAYGATE_KEY} from './waygate-quests.mjs';
import {readJourney,reconcileNeighborGreetings,recordJourney} from './adventure-journey.mjs';
class Store {m=new Map;get length(){return this.m.size}key(i){return [...this.m.keys()][i]}getItem(k){return this.m.get(k)??null}setItem(k,v){if(this.fail===k)throw Error('full');this.m.set(k,v)}removeItem(k){this.m.delete(k)}}
const storage=new Store,commerceKey='sunpetal-plaza-commerce-preview-v1',key='sunpetal-npc:joy:daisy',wallet={version:1,shells:42,larder:{milk:2},dishes:{'berryPancakes:1':1},seeds:{},stash:{},owned:{outfits:[]}};
storage.setItem(commerceKey,JSON.stringify(wallet));storage.setItem('sunpetal-npc:plaza_joy_hibiscus:daisy',JSON.stringify({points:3,day:'2026-12-23'}));
let bag={blueberry:2,mooncap:1,'sunpetal-charm':1},player='joy',read=()=>({player,bag}),save=p=>{bag=p.bag};
const opts={storage,read,save,day:'2026-12-24'};
assert.equal(greetNPC(storage,'joy','daisy',opts.day).state.points,4);
assert.equal(greetNPC(storage,'joy','daisy',opts.day).gained,0);
assert.deepEqual(giftChoices(storage,read).map(x=>x.id).sort(),['berryPancakes:1','blueberry','milk']);
assert.equal(giveNPCGift('joy','daisy','bag','mooncap',opts).ok,false);
assert.equal(giveNPCGift('joy','daisy','bag','blueberry',opts).state.points,6);
assert.equal(bag.blueberry,1);assert.equal(bag.mooncap,1);assert.equal(giveNPCGift('joy','daisy','bag','blueberry',opts).ok,false);
assert.equal(claimFriendshipGift('joy','daisy',5,opts).ok,true);assert.equal(JSON.parse(storage.getItem(commerceKey)).seeds.tomato,1);assert.equal(claimFriendshipGift('joy','daisy',5,opts).ok,false);
assert.equal(greetNPC(storage,'joy','daisy','2026-12-25').state.points,7);assert.equal(readNPCFriendship(storage,'joy','daisy').giftDay,opts.day);
assert(acceptQuest('meadow','daisy','village','joy',storage).ok);assert(recordGateEvent({action:'home',region:'village'},'joy',storage).ok);assert.equal(turnInQuest('meadow','daisy','village','joy',storage).friendshipGained,3);assert.equal(readNPCFriendship(storage,'joy','daisy').points,10);assert.deepEqual(readNPCFriendship(storage,'joy','daisy').claimed,[5]);
assert.equal(readNPCFriendship(storage,'taylor','daisy').points,0);player='taylor';assert.equal(giveNPCGift('joy','daisy','bag','blueberry',{...opts,day:'2026-12-25'}).ok,false);assert.equal(claimFriendshipGift('joy','daisy',10,opts).ok,false);player='joy';
const before=storage.getItem(commerceKey);storage.fail=key;assert.equal(giveNPCGift('joy','daisy','larder','milk',{...opts,day:'2026-12-25'}).ok,false);assert.equal(storage.getItem(commerceKey),before);
assert.equal(giveNPCGift('joy','daisy','bag','blueberry',{...opts,day:'2026-12-25'}).ok,false);assert.equal(bag.blueberry,1);
assert.equal(claimFriendshipGift('joy','daisy',10,opts).ok,false);assert.equal(storage.getItem(commerceKey),before);storage.fail=null;
assert.equal(claimFriendshipGift('joy','daisy',10,opts).ok,true);assert.equal(JSON.parse(storage.getItem(commerceKey)).seeds.carrot,2);assert.equal(JSON.parse(storage.getItem(commerceKey)).shells,42);
greetNPC(storage,'joy','willa',opts.day);greetNPC(storage,'joy','sorrel',opts.day);assert.equal(reconcileNeighborGreetings('joy',storage).progress.talk,3);assert.equal(readJourney('joy',storage).progress.talk,3);assert.equal(recordJourney('talk',{item:'daisy'},'joy',storage),null);assert.equal(reconcileNeighborGreetings('taylor',storage).progress.talk,undefined);
// Planting before accepting Sunny's quest never requires replanting a healthy crop.
storage.setItem(WAYGATE_KEY,JSON.stringify({joy:{quests:{meadow:{stage:'complete'},forest:{stage:'accepted'}}}}));
assert(recordGateEvent({action:'harvest',item:'tomato',region:'meadow'},'joy',storage).ok);
assert.equal(readGateState('joy',storage).quests.forest.stage,'return');
console.log('PASS real inventory gift, protected relics, same-day repeat, milestone rewards, profile guard, rollback, existing greeting migration, quest reward preservation, previously planted Meadow harvest completes Sunny request.');

const {snapshot,applySave}=await import('./save-system.mjs');const restored=new Store();applySave(snapshot(storage,new Store()),restored,new Store());assert.deepEqual(readNPCFriendship(restored,'joy','daisy'),readNPCFriendship(storage,'joy','daisy'));assert.equal(readGateState('joy',restored).quests.forest.stage,'return');assert.equal(readNPCFriendship(restored,'taylor','daisy').points,0);console.log('PASS export/import restores friendship, claims and quest progression');
