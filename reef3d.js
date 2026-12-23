import {createWorldBuild} from './sunpetal-build-world.mjs';
import {terrainForBuild,setWorldBuildDeck} from './reef-plaza-floor.js?v=compact-coast-1';
import {fishWaterAt,setWorldBuildFishingDeck} from './world-fishing.js?v=compact-coast-1';
import {plazaShopAt,plazaShopAction} from './sunpetal-storefronts.mjs?v=bakery-planters-1';
import { showActionPrompt } from './sunpetal-action-prompt.mjs?v=townie-talk-1';
import {sound} from './sunpetal-audio.mjs?v=1';
import {stoneAt} from './sound-cues.mjs?v=1';
import { backupNow } from "./reef-save.js";
import {createBuildMode} from './reef-build-mode.js';
import {buildLot,loadBuildLot,homeKitchen,homeDoors} from './reef-build-lot.js';
import { COMPACT,compactX,compactZ } from './sunpetal-compact-map.mjs';
import { SEA_LOOP,SEA_ENTRY,nearSeaEntry,coastalSwimBand,offshoreCrossing,makeSeaMist } from './sunpetal-sea-loop.mjs';
import { createReef } from './reef-scene.js?v=world-build-release-1';
import {routeTo,standFor,worldAnchor} from './biome-cookout-data.mjs';
import {beachFixtureBlock} from './sunpetal-beach-cluster.mjs';
import { outdoorHearth, atOutdoorHearth, hearthBlocked } from './outdoor-hearth.mjs';
import { reefLayout } from './reef-layout.js?v=compact-coast-1';
import { seabedSolidsWorld, inForestRiver, villageBuildings, seabedFrame, playerLotIds } from './reef-seabed-layout.js';
const HUB_WORLD_SOLIDS=[...hubSolids(seabedFrame),...marketSolids(seabedFrame),...busSolids(seabedFrame)];
const NEIGHBOR_WORLD_SOLIDS=neighborSolids(seabedFrame);
const SOLIDS_WITH_NEIGHBORS=[...HUB_WORLD_SOLIDS,...NEIGHBOR_WORLD_SOLIDS];
const FESTIVAL_ON=festivalOn();
import { homeStore, createHomeDialog } from './reef-homes.js';
import { NATURE_SOLIDS } from './reef-forests.js';
import { townSolids } from './reef-town-solids.js';
import { OLD_LAYOUT } from './layout-switch.js';
import { hubSolids } from './hub-world.js';
import { neighborSolids, neighborsReady } from './neighbor-homes.mjs';
import { blossomBlock } from './blossom-trees.mjs?v=orchard-gardens-1';
import { landscapeBlock } from './plaza-landscaping.mjs?v=orchard-gardens-1';
import { shopOpen, shopHours } from './hub-shops.js';
import { marketSolids, stallAt } from './market.js';
import { festivalOn, festivalCircles, FESTIVAL_TREE, onFestivalPond } from './festival.js?v=plaza-night-all-1';
import { areaName } from './world-terrain.js';
import { nearestWild, harvestWild, wildLabel, wildKind, natureBlock } from './world-nature.js';
import { orchardNearby, orchardBlock, shakeTree, plantTree, FRUIT_TREES } from './orchard.js';
import { connectLife, loadLife } from './reef-activities.js?v=compact-coast-1';
import { outfits } from './reef-avatar.js?v=biome-cookouts-1';
import { createStick } from './reef-touch.js'; // [sunpetal-stick]
import { createDecorator } from './reef-decorate.js?v=cottage-decor-1';
import { createWorldMap } from './reef-map.js?v=compact-coast-1';
import { iceAt } from './reef-world-water.js';
import { nearestBusStop, busArrival, busSolids } from './reef-bus.js';
import { nearestFarmer, talkToFarmer } from './reef-farm-zone.js';
import { initStory, emit as storyEmit, on as storyOn, startDialogue, assignedLot, buildYard, createEvening, STARTER_RECIPE, story as storyState, runPrologue, createJournal, flag as storyFlag, setFlag as setStoryFlag, mermaidOpen, mermaidLevel, levelInfo, createBloom, showBanner, createCoop, showArrivalUi, arrivalCamera, startMailQuests, mailState, requestMail, claimMail, dropMail, friendInfo, giveGift, preference, isNeighbor, NEIGHBORS, boardState, completeRequest, remarkFor, createKeepsakes, revealFor, takeLetter, finaleAt, finaleReady, markFinaleSeen, GUESTS, guestSpot, FINALE_TREE, FINALE_TOTAL, FINALE_LETTER, FINALE_NOTE, FINALE_REWARD, isEvening } from './story/index.js?v=compact-coast-1';
import { createFinaleFx } from './reef-finale-fx.js';
import { startFestival, offerToTree, treeInfo, TREE } from './story/festival.js';
import { worldPlan } from './reef-world-plan.js';
import { createCaretaker } from './story/caretaker.js?v=bakery-planters-1';
import { TEACHERS, nextMemory, teacherById } from './story/teachers.js';
import { FORESTS } from './reef-forests.js';
import * as THREE_FOR_COOP from './vendor/three.module.min.js';
import { nearestAnimal, petAnimal, nearestHuntable, huntAnimal, scareAnimal } from './reef-animals.js';
import { nearestForage, harvestForage, forageLabel, fishingTarget } from './reef-gather.js?v=compact-coast-1';
import { startFishing, startHunt } from './reef-minigames.js?v=compact-coast-1';
import { createBag } from './reef-bag.js?v=cottage-table-food-1';
import { busy, cookFx } from './reef-busy.js';
import { has as hasBuff } from './reef-buffs.js';
import { ING, HUNT, HUNT_GOODS } from './reef-cook-data.js';
import { currentBow, huntLevel, huntProgress, recordHunt, extraDrop, HUNT_MAX_LEVEL } from './story/hunting.js';
export { useEmbeddedReefAssets } from './reef-model-loader.js';

let canvas = document.querySelector('#world');
const action = document.querySelector('#interact');
const travelButton = document.querySelector('#travel');
const areaAction = document.querySelector('#area-action');
let activeTownieTalk=null;
const scooterButton=document.querySelector('#scooter-control');
const farmAccess = document.querySelector('#farm-access');
let villageGo = document.querySelector('#village-go');
if(!villageGo){villageGo=document.createElement('button');villageGo.type='button';villageGo.id='village-go';villageGo.textContent='Homes Village';const cs=getComputedStyle(farmAccess);['display','width','minHeight','marginTop','padding','border','borderRadius','background','color','fontSize','fontWeight','fontFamily','cursor','boxShadow'].forEach(k=>{villageGo.style[k]=cs[k];});villageGo.style.display='block';farmAccess.after(villageGo);}
const isBuildLot=house=>playerLotIds.includes(house.id);
// Cleared map: the Build Mode lot past the street arch is always hers (no BUILD LOT signs to buy from yet); it keeps lot 3's save slot.
const ownedBuildLot=()=>OLD_LAYOUT?villageBuildings.find(house=>isBuildLot(house)&&homeStore.owned(house.id)):{id:buildLot.id};
const buildButton=document.querySelector('#build-open');
let beforeBuilding,appliedBuild;
const buildArrival=()=>({x:buildLot.x-buildLot.cell/2,z:buildLot.z+buildLot.toward*(buildLot.size*buildLot.cell/2+.55)});
const buildMode=createBuildMode({
  world:()=>view,
  onSave(layout){appliedBuild=layout;},
  onClose(){
    view?.endBuild(appliedBuild??loadBuildLot());
    if(appliedBuild)changeSpace('outdoor',buildArrival(),buildLot.toward>0?Math.PI:0);
    else if(beforeBuilding){
      const {space,heading,room,x,z,forestVisit}=beforeBuilding;
      player.forestVisit=forestVisit;
      changeSpace(space,{x,z},heading,room);
    }
    appliedBuild=beforeBuilding=undefined;
    view?.resetCamera();
    last=0;
  }
});
function startBuild(){
  if(player.riding)return;
  if(!view||current||cooking||doorBusy||player.space==='cottage'||menuOpen())return;
  if(view.isFarming()||player.jump)return;
  if(!ownedBuildLot()){
    showHomeDialog({heading:'Build Mode needs a lot',text:'Buy a Build Lot first. Look for the BUILD LOT signs in the village. Your first home is free.',buttons:[{label:'Okay',primary:true}]});
    return;
  }
  view.setBuildHome(ownedBuildLot());
  beforeBuilding={...player};
  player.forestVisit=true;
  changeSpace('outdoor',buildArrival(),buildLot.toward>0?Math.PI:0);
  view.beginBuild();
  buildMode.open();
}
buildButton.addEventListener('click',startBuild);
const guide = document.querySelector('#guide');
const questName = document.querySelector('#questName');
const questText = document.querySelector('#questText');
const location = document.querySelector('#location');
const progressText = document.querySelector('#progressText');
const progressFill = document.querySelector('#progressFill');
const fountainChoices = document.querySelector('#fountainChoices');
const spotButtons = [...document.querySelectorAll('[data-fountain-spot]')];
const storageKey = 'sunpetal-3d-progress-v1';
const decorKey = 'sunpetal-fountain-spot';

const { farm, jelly, shelf, station, grotto, glass, secondBed, displaySpots, travelLandings,
  farmIsland, outdoorBounds, onFarmIsland, cottageRoom, cottageDoor, cottageExit, boutiqueRoom, boutiqueDoor, boutiqueExit, boutiqueExitHeading, farmDock, kitchen, wardrobe } = reefLayout;
const inBoutique=()=>player.space==='cottage'&&player.room==='boutique';
const roomBounds=()=>player.space!=='cottage'?outdoorBounds:inBoutique()?boutiqueRoom.bounds:cottageRoom.bounds;
const quests = [
  { ...jelly, name: 'Meet Luma', text: 'Swim to Luma, the little fox fairy, in the channel.', action: 'Meet Luma' },
  { ...jelly, name: 'Ride the current', text: 'Let Luma guide you to Moonlace Reef.', action: 'Ride current' },
  { ...shelf, name: 'Find a tomato seed', text: 'Collect the seed on the reef shelf.', action: 'Collect seed' },
  { ...farm, name: 'Plant at home', text: 'Bring your seed to the glowing bed at home. Use Travel to return quickly.', action: 'Plant seed' },
  { ...farm, name: 'Tend your tomatoes', text: 'Tend the new shoots so they fruit.', action: 'Tend tomatoes' },
  { ...farm, name: 'First harvest', text: 'Harvest the tomatoes for your crafting table.', action: 'Harvest tomatoes' },
  { ...station, name: 'Craft a moonlace lantern', text: 'Take the harvest to the crafting table beside the farm.', action: 'Craft lantern' },
  { ...grotto, name: 'The Glassfin Grotto', text: 'Travel to the reef and collect a potato seed among the violet arches.', action: 'Collect potato seed' },
  { ...glass, name: 'A glint in the reef', text: 'Gather a piece of tideglass from the rocky edge.', action: 'Collect tideglass' },
  { ...secondBed, name: 'Plant potatoes', text: 'Return home and plant potatoes in the second garden bed.', action: 'Plant potatoes' },
  { ...secondBed, name: 'Tend your potatoes', text: 'Tend the plants until they flower.', action: 'Tend potatoes' },
  { ...secondBed, name: 'Harvest potatoes', text: 'Dig up the potatoes for the fountain recipe.', action: 'Harvest potatoes' },
  { ...station, name: 'Craft a tideglass fountain', text: 'Combine potatoes and tideglass at the crafting table.', action: 'Craft fountain' }
];

const lifeState=loadLife();
function showStartupError(message) {
  document.dispatchEvent(new CustomEvent('sunpetal-startup-error',{detail:message}));
}

let view,natureGrid,natureCount=-1;

let step = 0;
try {
  const value = Number(localStorage.getItem(storageKey));
  if (Number.isInteger(value) && value >= 0 && value <= quests.length) step = value;
} catch {}

let display = -1;
try {
  const savedSpot = localStorage.getItem(decorKey);
  if (step === quests.length && ['0', '1'].includes(savedSpot)) display = Number(savedSpot);
} catch {}

const player = { x: farmIsland.arrival.x, z: farmIsland.arrival.z, vx: 0, vz: 0, heading: -Math.PI/2, space:'farm' };

const cookingPoint={x:kitchen.x-.22,z:kitchen.z+1.02,space:'cottage'};
const wardrobePoint={x:wardrobe.x+.18,z:wardrobe.z+1.08,space:'cottage'};
const keys = new Set();
const stick = createStick({onStart:()=>{target=pendingAction=pendingVisit=undefined;}}); // [sunpetal-stick]
const directions = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift']);
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const clamp = (value, low, high) => Math.max(low,Math.min(high,value));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let target, pendingAction, pendingVisit, current, cooking, boostUntil = 0, last = 0, selectedDisplay = -1;
let frameRequest,firstFrame,hasStarted=false;
// The game opens in the Homes Village (see the start block below).
let openFarmOnStart=!window.location||!['plaza','cottage','boutique'].includes(new URLSearchParams(window.location.search).get('area'));
let worldBuilder;
const life=connectLife({
  worldFurnitureCount:id=>worldBuilder?.worldUsesBoutique(id)??0,
  state:lifeState,getView:()=>view,layout:reefLayout,player,
  onOpen(){keys.clear();stick.reset();player.vx=player.vz=0;},
  canOpen:()=>!current&&!cooking&&!guide.open,
  canExploreMoonlace:()=>step>=2,
  travelTo:area=>{
    if(player.space==='cottage')leaveCottage();
    beginCurrent(travelLandings[area]);
  },
  walkTo,performFarm,openFarm,cookingPoint,startCooking,wardrobePoint,
  openRequests:()=>openBoard(),
  startDecorating:id=>{
    if(player.space==='cottage'&&!inBoutique())decor.enter(id);
    else goToCottagePoint(cottageRoom.arrival,()=>decor.enter(id));
  },
  goToKitchen:onArrival=>goToCottagePoint(cookingPoint,onArrival),
  goToWardrobe:onArrival=>goToCottagePoint(wardrobePoint,onArrival)
});
// Story hooks: tell the quest system where the player is, only when it changes.
initStory({addShells:n=>life.addShells(n),grantItem:(id,n)=>life.grantItem(id,n),notice:text=>life.report(text)});
storyOn('water-crop',()=>sound.play('watering_can',.67));
storyOn('harvest-crop',()=>sound.play('harvest',.65));
storyOn('quest-completed',()=>sound.play('quest_complete',.75));
// Walking into a forest park names it once per visit and counts as discovering it.
{let inPark=null;setInterval(()=>{if(player.space!=='outdoor')return;const lx=player.x-seabedFrame.x,lz=player.z-seabedFrame.z;const f=FORESTS.find(f=>Math.hypot(lx-f.center[0],lz-f.center[1])<f.radius*.8);
  if((f?.id||null)===inPark)return;inPark=f?.id||null;if(f){life.report('You found '+f.name+': '+f.blurb.toLowerCase());storyEmit('enter-location',{place:'forest-'+f.id});}},700);}
startMailQuests({addShells:n=>life.addShells(n),notice:text=>life.report(text)});
setInterval(()=>{const st=mailState();view?.elena?.setMarker(st.active?.ready?'pay':(!st.active&&st.left>0?'give':null));},1000);
function talkElena(){
  stopForAction();storyEmit('talk-npc',{npc:'elena'});
  const st=mailState(),a=st.active,close={label:'See you around'};
  const head='Elena, Mail Carrier';
  if(a?.ready){showHomeDialog({heading:head,text:'You delivered it! Here is your pay: '+a.reward+' shells. That is '+(st.done+1)+' of '+st.max+' parcels today.',buttons:[{label:'Collect '+a.reward+' shells',primary:true,run:()=>{claimMail();view?.celebrate?.('harvest');}}]});return;}
  if(a){showHomeDialog({heading:head,text:a.text+'\nProgress: '+a.have+' of '+a.need+'. Pays '+a.reward+' shells.',buttons:[{label:'On it!',primary:true},{label:'Drop this errand',run:()=>{dropMail();life.report('Errand dropped. Ask Elena for another any time.');}}]});return;}
  if(st.finishedToday){showHomeDialog({heading:head,text:'That is all the mail for today. Five parcels, and you were wonderful. Come back tomorrow and I will have more.',buttons:[{label:'Thanks, Elena',primary:true},{label:'Give a gift',run:()=>offerGift('elena',head)}]});return;}
  showHomeDialog({heading:head,text:'Hello there! I carry the mail all over Sunpetal Valley. Want an errand? The '+(st.done+1===1?'first':'next')+' one pays '+st.reward+' shells. You can do '+st.left+' more today.',buttons:[
    {label:'Any mail for me?',primary:true,run:()=>{const e=requestMail();if(e)showHomeDialog({heading:head,text:e.text+'\nIt pays '+e.reward+' shells.',buttons:[{label:'I will take it',primary:true}]});}},
    {label:'Give a gift',run:()=>offerGift('elena','Elena, Mail Carrier')},
    {label:'Not right now'}]});
}
// Neighbors comment on what you have been up to (hobby levels, friendship, Collection), once per piece of news, then the normal chat.
function revealThen(npcId,name,next){
  const text=revealFor(npcId,{addShells:n=>life.addShells(n)});
  if(!text)return false;
  view?.celebrate?.('harvest');
  const afterReveal=()=>{
    const letter=takeLetter({addShells:n=>life.addShells(n)});
    if(!letter){next?.();return;}
    showHomeDialog({heading:'A letter sealed with a golden flower',text:letter+'\n(+150 shells)',buttons:[{label:'Fold it carefully',primary:true,run:next}]});
  };
  showHomeDialog({heading:name,text:text+'\n(+50 shells)',buttons:[{label:'Thank you',primary:true,run:afterReveal}]});return true;
}
function withRemark(npcId,name,next){
  if(revealThen(npcId,name,next))return;
  const text=remarkFor(npcId);
  if(!text){next();return;}
  showHomeDialog({heading:name,text,buttons:[{label:'Thank you',primary:true,run:next}]});
}
// The Festival Tree in the Events area: hang a holiday dish on it, and the tree grows for everyone.
function openTree(){
  const ck=life.cooking,t=treeInfo();
  const holidayKeys=()=>Object.entries(ck.state.dishes||{}).filter(([k,n])=>n>0&&ck.recipes.find(r=>r.id===k.split(':')[0])?.cat==='Holiday').map(([k])=>k).sort((a,b)=>Number(a.split(':')[1])-Number(b.split(':')[1]));
  const have=holidayKeys().length;
  const progress=t.next?t.count+' of '+t.next+' offerings for the next stage':'The tree is shining at full glow';
  const who='You '+t.mine+(t.theirs?' · your friend '+t.theirs:'');
  const head='Festival Tree';
  if(!t.festival){showHomeDialog({heading:head,text:(t.full?'The tree shines at full glow. Thank you, everyone!':'The Winter Festival is over, but the tree stays just as you decorated it.')+' ('+who+')',buttons:[{label:'Lovely',primary:true}]});return;}
  const text='Everyone in the valley is decorating it together. Stage: '+t.stageName+'. '+progress+'. ('+who+')\nYou can hang '+t.left+' more today.';
  const buttons=[];
  if(t.left>0&&have>0&&!t.full)buttons.push({label:'Hang a holiday dish ('+TREE.offerReward+' shells)',primary:true,run:()=>{
    const k=holidayKeys()[0];ck.state.dishes[k]-=1;if(!ck.state.dishes[k])delete ck.state.dishes[k];ck.store();
    const res=offerToTree();if(!res.ok)return;
    view?.celebrate?.('harvest');
    showHomeDialog({heading:head,text:res.grew?'The tree just grew! Look how it shines.':'You hung it on a branch. +'+res.reward+' shells.',buttons:[{label:'Hang another',run:openTree},{label:'Done',primary:true}]});}});
  const hint=t.full?'The tree is already at full glow.':t.left<=0?'You hung all '+TREE.perDay+' for today. Come back tomorrow!':have<=0?'You need a holiday dish. Gingerbread cookies, eggnog and peppermint hot chocolate are good first ones.':'';
  buttons.push({label:hint?'Okay':'Not now',primary:!buttons.length});
  showHomeDialog({heading:head,text:text+(hint?'\n'+hint:''),buttons});
}
// Neighbor requests (Phone > Requests): five a day. Bring the item, get shells and friendship.
function openBoard(){
  const ck=life.cooking,st=boardState();
  const holidayKey=k=>ck.recipes.find(r=>r.id===k.split(':')[0])?.cat==='Holiday';
  const dishKeys=(holiday)=>Object.entries(ck.state.dishes||{}).filter(([k,n])=>n>0&&(!holiday||holidayKey(k))).map(([k])=>k).sort((a,b)=>Number(a.split(':')[1])-Number(b.split(':')[1]));
  const have=q=>q.kind==='dish'?dishKeys(q.holiday).length:ck.stock(q.item);
  const buttons=st.requests.map(q=>({
    label:(q.done?'Done: ':'')+q.npcName+' wants '+(q.kind==='dish'?q.label:q.count+' '+q.label)+' ('+q.reward+' shells)'+(q.done?'':' · you have '+have(q)),
    primary:!q.done&&have(q)>=q.count,
    run:()=>{
      if(q.done){openBoard();return;}
      if(have(q)<q.count){showHomeDialog({heading:'Requests',text:q.npcName+' needs '+(q.kind==='dish'?q.label:q.count+' '+q.label)+'. You have '+have(q)+'. '+(q.holiday?'Gingerbread cookies, eggnog, peppermint hot chocolate and more are in the Holiday section of your recipes.':'Berries, herbs, mushrooms, fish and your garden crops all turn up while you explore.'),buttons:[{label:'Back to requests',primary:true,run:openBoard}]});return;}
      if(q.kind==='dish'){const k=dishKeys(q.holiday)[0];ck.state.dishes[k]-=1;if(!ck.state.dishes[k])delete ck.state.dishes[k];}else ck.take(q.item,q.count);
      ck.store();
      const res=completeRequest(q.idx);if(!res)return;
      view?.celebrate?.('harvest');
      showHomeDialog({heading:'Requests',text:q.npcName+' says thank you! You earned '+res.reward+' shells and a little friendship.'+(res.bonus?' Every request is done, so there is a bonus of '+res.bonus+' shells too!':''),buttons:[{label:'Back to requests',primary:true,run:openBoard},{label:'Done'}]});
    }}));
  buttons.push({label:'Close'});
  showHomeDialog({heading:'Neighbor requests',text:'Neighbors ask for something new every day. '+st.doneCount+' of '+st.requests.length+' done today.',buttons});
}
// Give a gift: lists what you carry, best matches first, one gift per neighbor per day.
function offerGift(npcId,name){
  const fi=friendInfo(npcId);
  if(!fi.canGift){showHomeDialog({heading:name,text:'You already gave me a gift today. Come back tomorrow, and thank you again!',buttons:[{label:'See you tomorrow',primary:true}]});return;}
  const ck=life.cooking,rank={love:0,like:1,nice:2};
  const opts=[];
  for(const i of Object.values(ck.ingredients)){const n=ck.stock(i.id);if(n>0)opts.push({kind:'item',id:i.id,label:i.icon+' '+i.name+' x'+n,pref:preference(npcId,i.id)});}
  for(const [key,n] of Object.entries(ck.state.dishes||{})){if(n<1)continue;const [rid,st]=key.split(':'),r=ck.recipes.find(x=>x.id===rid);if(r)opts.push({kind:'dish',id:rid,key,stars:Number(st),label:r.icon+' '+r.name+' '+'★'.repeat(Number(st))+' x'+n,pref:'like'});}
  if(!opts.length){showHomeDialog({heading:name,text:'You have nothing to give right now. Berries, herbs, fish and cooked dishes all make lovely gifts.',buttons:[{label:'Okay',primary:true}]});return;}
  opts.sort((a,b)=>rank[a.pref]-rank[b.pref]||a.label.localeCompare(b.label));
  const buttons=opts.slice(0,6).map((o,i)=>({label:o.label,primary:i===0,run:()=>{
    if(o.kind==='dish'){ck.state.dishes[o.key]-=1;if(!ck.state.dishes[o.key])delete ck.state.dishes[o.key];}else ck.take(o.id,1);
    ck.store();
    const res=giveGift(npcId,o.id,{isDish:o.kind==='dish',stars:o.stars||0,bonus:hasBuff('cheer')?4:0});if(!res)return;
    storyEmit('give-gift',{item:o.id,to:npcId});view?.celebrate?.('harvest');
    const fi2=friendInfo(npcId);
    showHomeDialog({heading:name,text:res.reaction+(res.pref==='love'?' (Favorite! +'+res.gain+')':' (+'+res.gain+')'),buttons:[{label:'Friendship: '+fi2.tierName.toLowerCase(),primary:true}]});}}));
  buttons.push({label:'Never mind'});
  showHomeDialog({heading:name,text:'What would you like to give?'+(opts.length>6?' (Your best picks are shown.)':''),buttons});
}
function showLine(session,heading,npc){
  const line=session.current();if(!line)return;
  const speaker=line.speaker==='You'?'You':heading;
  if(line.choices.length){showHomeDialog({heading:speaker,text:line.text,buttons:line.choices.map((c,i)=>({label:c.text,primary:i===0,run:()=>{session.choose(i);showLine(session,heading,npc);}}))});return;}
  showHomeDialog({heading:speaker,text:line.text,buttons:[{label:line.last?'Goodbye':'Next',primary:true,run:()=>{const nxt=session.advance();if(nxt)showLine(session,heading,npc);}},...(line.last&&npc&&isNeighbor(npc)?[{label:'Give a gift',run:()=>offerGift(npc,heading)}]:[])]});
}
function talkCaretaker(){
  stopForAction();
  if(storyFlag('caretakerMet')&&revealThen('caretaker',view.caretaker.name,()=>{}))return;
  const session=startDialogue('caretaker',{byNpc:true});if(!session)return;
  storyEmit('talk-npc',{npc:'caretaker'});
  showLine(session,view.caretaker.name,'caretaker');
}
let placedCookout=null;
worldBuilder=createWorldBuild({
 player:()=>player,view:()=>view,canvas,frame:seabedFrame,ground:(x,z)=>reefLayout.floorAt(x,z),terrain:terrainForBuild,
 walkable:reefLayout.onPlazaFloor,waterAt:(x,z)=>fishWaterAt(x,z,true),
 canUseBoutique:id=>life.stash[id]??0,notice:t=>life.report(t),
 knownBlock(x,z,r){return !!(nearestWild(x,z,r+.25)||natureBlock(x,z,r)||orchardBlock(x,z,r)||
  blossomBlock(view?.scene,x+seabedFrame.x,z+seabedFrame.z)||landscapeBlock(view?.scene,x+seabedFrame.x,z+seabedFrame.z)||
  view?.buildLotBlocked(x+seabedFrame.x,z+seabedFrame.z,0));},
 canOpen:()=>!!view&&!OLD_LAYOUT&&player.space==='outdoor'&&!player.seaTour&&!player.riding&&!player.jump&&!menuOpen()&&!current&&!cooking&&!doorBusy&&!buildMode.active&&!view.isFarming(),
 opened(){if(player.cookoutSeat)standUpCookout();stopForAction();stick.reset();keys.clear();},
 closed(){keys.clear();stopForAction();last=0;backupNow();}
});
setWorldBuildDeck((x,z)=>worldBuilder.deckAt(x,z));
setWorldBuildFishingDeck((x,z)=>worldBuilder.deckAt(x+seabedFrame.x,z+seabedFrame.z));
const worldBuildButton=document.createElement('button');worldBuildButton.id='world-build-open';worldBuildButton.type='button';worldBuildButton.textContent='World Build';
buildButton.after(worldBuildButton);worldBuildButton.addEventListener('click',()=>{if(!worldBuilder.open())life.report('Go outside and finish your current activity to open World Build.');});
const newValleyButton=document.createElement('button');newValleyButton.id='new-valley-open';newValleyButton.type='button';newValleyButton.textContent='Explore New Valley';worldBuildButton.after(newValleyButton);newValleyButton.addEventListener('click',()=>{backupNow();window.location.href='./valley/';});
const coop=createCoop({onBuildConnected:send=>worldBuilder.connect(send),onBuildDisconnected:()=>worldBuilder.disconnect(),onBuildMessage:m=>worldBuilder.receive(m),addShells:n=>life.addShells(n),getShells:()=>lifeState.shells,notice:text=>life.report(text),name:()=>storyFlag('coopName')||'Friend'});
startFestival({addShells:n=>life.addShells(n),notice:text=>life.report(text),sendCount:n=>coop.sendTree(n)});
let yard=null,evening=null,bloom=null,coopReady=false;let keepsakes=null;function ensureKeepsakes(){if(keepsakes||!view?.scene)return;keepsakes=createKeepsakes(view.scene,{x:seabedFrame.x,z:seabedFrame.z},{addShells:n=>life.addShells(n),notice:text=>life.report(text)});}
// The arrival cutscene: locks the controls, flies the camera over the village, then hands everything back. Skippable and replayable.
function playArrival({replay=false}={}){
  if(cine||!view?.setCinematic||player.space!=='outdoor')return;
  keys.clear();stick.reset?.();emotePanel.hidden=true;
  const ui=showArrivalUi({onSkip:()=>end()});
  cine={t:0,start:performance.now()};
  const end=()=>{if(!cine)return;cine=null;view.setCinematic(null);ui.close();if(!replay)setStoryFlag('arrivalSeen');};
  view.setCinematic((dt,normal)=>{
    if(!cine)return null;
    cine.t=(performance.now()-cine.start)/1000;   // wall clock: a slow device skips frames but the scene still ends on time
    const c=arrivalCamera(cine.t,normal);
    ui.caption(c.caption);
    if(c.done){end();return null;}
    return c;
  });
}

// ===== The ending: "The Boats Come Home" (story/finale.js), and the evenings after it =====
let finaleFx=null,bramNpc=null,finaleBusy=false,finaleDeclined=false,gathered=false,after=0;
const fxLevels={lamps:0,tide:0,boats:0,glow:0,fireflies:0,lampFade:1};
const savedSpots=new Map();
const finaleNpc=id=>id==='caretaker'?view?.caretaker:id==='elena'?view?.elena:id==='bram'?bramNpc:view?.shopkeepers?.find(s=>s.id===id);
let teacherNpcs=[];
// Tamsin looks like an ordinary net mender until the ending. Once the valley has woken she turns out to be the sea witch.
const TEACHER_MODEL=t=>t.id==='tamsin'&&storyFlag('finaleSeen')?{model:'./characters/Npc_Witch_Copper.glb',modelYaw:-Math.PI/2}:{model:'./characters/Farm_NPC_V7.glb'};
const makeTeacher=(t,i)=>createCaretaker(THREE_FOR_COOP,view.scene,{x:t.x+seabedFrame.x,z:t.z+seabedFrame.z,y:.12,name:t.name,range:2.4,...TEACHER_MODEL(t)}).then(v=>{v.id=t.id;teacherNpcs[i]=v;}).catch(()=>{});
function ensureTeachers(){
  if(teacherNpcs.length||!view?.scene)return;teacherNpcs=[null,null];
  TEACHERS.forEach(makeTeacher);
}
// Called when the ending finishes for the first time: swap Tamsin's look without a reload.
function revealTamsin(){
  const i=TEACHERS.findIndex(t=>t.id==='tamsin');if(i<0||!teacherNpcs.length||!view?.scene)return;
  const old=teacherNpcs[i];if(old?.root)view.scene.remove(old.root);teacherNpcs[i]=null;makeTeacher(TEACHERS[i],i);
}
function talkTeacher(t){
  stopForAction();storyEmit('talk-npc',{npc:t.id});
  showHomeDialog({heading:t.name+', '+t.role,text:nextMemory(t.id),buttons:[{label:'Thank you',primary:true}]});
}
function ensureFinale(){
  if(finaleFx||!view?.scene)return;
  finaleFx=createFinaleFx(THREE_FOR_COOP,view.scene);finaleFx.preload();
  // Bram, the fisherman who keeps the old tales, stands by the pier once the valley has woken. Until then he is not in the village.
  createCaretaker(THREE_FOR_COOP,view.scene,{x:FINALE_TREE.x+2.5,z:FINALE_TREE.z+130,y:.12,model:'./characters/Farm_NPC_V7.glb',name:'Bram',range:2.4}).then(v=>{bramNpc=v;v.root.visible=storyFlag('finaleSeen')&&!gathered;}).catch(()=>{});
}
function gatherNeighbors(on){
  GUESTS.forEach((g,i)=>{
    const n=finaleNpc(g.id);if(!n)return;const root=n.root;
    if(on){
      if(!savedSpots.has(g.id))savedSpots.set(g.id,root.position.clone());
      const p=guestSpot(i);root.visible=true;root.position.set(p.x,root.position.y,p.z);
      n.face?.({x:FINALE_TREE.x,z:FINALE_TREE.z});n.hold?.({x:p.x,z:p.z,yaw:Math.atan2(FINALE_TREE.x-p.x,FINALE_TREE.z-p.z)});
    }else{
      const o=savedSpots.get(g.id);if(o)root.position.copy(o);savedSpots.delete(g.id);
      n.face?.(null);n.hold?.(null);if(g.id==='bram')root.visible=storyFlag('finaleSeen');
    }
  });
  gathered=on;
}
function showNoteArt(done){
    if(!document.getElementById('note-art-css')){const st=document.createElement('style');st.id='note-art-css';st.textContent='.note-art{position:fixed;inset:0;z-index:400;display:flex;align-items:center;justify-content:center;background:#1c1020;opacity:0;transition:opacity 2.4s ease-in-out}.note-art.on{opacity:1}@keyframes noteBtn{to{opacity:1}}.note-art img{width:100%;height:100%;object-fit:contain}.note-art button{opacity:0;animation:noteBtn 1s ease 2.6s forwards;position:absolute;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);padding:.7rem 1.6rem;border-radius:999px;border:2px solid #fff;background:linear-gradient(#ff9ec4,#f06a9d);color:#fff;font:700 1rem system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 14px #0006}';document.head.append(st);}
    const box=document.createElement('div');box.className='note-art';box.setAttribute('role','dialog');box.setAttribute('aria-label',FINALE_NOTE.text);
    const img=new Image();img.alt=FINALE_NOTE.text;img.src=FINALE_NOTE.image;
    const b=document.createElement('button');b.type='button';b.textContent='Continue';
    let gone=false;const go=()=>{if(gone)return;gone=true;document.removeEventListener('keydown',key);box.classList.remove('on');box.style.transitionDuration='1.2s';setTimeout(()=>{box.remove();done();},1200);};
    const key=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go();}};
    b.onclick=go;document.addEventListener('keydown',key);
    box.append(img,b);document.body.append(box);requestAnimationFrame(()=>requestAnimationFrame(()=>box.classList.add('on')));b.focus({preventScroll:true});
    img.onerror=()=>{box.remove();document.removeEventListener('keydown',key);showHomeDialog({heading:FINALE_NOTE.heading||'A note from the one who made this',text:FINALE_NOTE.text,buttons:[{label:'Continue',primary:true,run:done}]});};
  }
function playFinale({replay=false}={}){
  if(cine||finaleBusy||!view?.setCinematic||!view.setDusk||player.space!=='outdoor')return;
  ensureFinale();finaleBusy=true;
  keys.clear();stick.reset?.();emotePanel.hidden=true;
  // She watches from the plaza: the village only draws and animates near her.
  if(Math.hypot(player.x-FINALE_TREE.x,player.z-FINALE_TREE.z)>22){player.x=FINALE_TREE.x+5;player.z=FINALE_TREE.z+7;player.heading=Math.atan2(-5,-7);}
  const ui=showArrivalUi({onSkip:()=>{if(cine&&cine.t<FINALE_TOTAL)cine.skipped=performance.now()-FINALE_TOTAL*1000;}});
  cine={t:0,start:performance.now(),cards:false,cardsEnd:0,skipped:0};
  let gatheredNow=false;
  const finish=()=>{
    if(!cine)return;cine=null;view.setCinematic(null);ui.close();finaleBusy=false;
    fxLevels.lamps=fxLevels.tide=fxLevels.boats=fxLevels.glow=0;finaleFx?.hideBoats();
    if(!replay){markFinaleSeen();revealTamsin();life.addShells(FINALE_REWARD);life.report('The valley is magical again. +'+FINALE_REWARD+' shells');}
    if(!(storyFlag('finaleSeen')&&isEvening()))gatherNeighbors(false);   // a quiet evening keeps them at the tree; by day they go home
  };
  const cards=()=>{
    cine.cards=true;
    const L=FINALE_LETTER;
    const last=()=>{cine.cards=false;cine.cardsEnd=performance.now();};
    const closing=()=>showHomeDialog({heading:L.closing,text:'',buttons:[{label:'Back to the valley',primary:true,run:last}]});
    const note=()=>FINALE_NOTE.text&&FINALE_NOTE.image?showNoteArt(closing):FINALE_NOTE.text?showHomeDialog({heading:FINALE_NOTE.heading||'A note from the one who made this',text:FINALE_NOTE.text,buttons:[{label:'Continue',primary:true,run:closing}]}):closing();
    showHomeDialog({heading:L.title,text:L.greeting+'\n\n'+L.body.join('\n\n')+'\n\n'+L.signoff,buttons:[{label:'Continue',primary:true,run:note}]});
  };
  let cardsShown=false;
  view.setCinematic((dt,normal)=>{
    if(!cine)return null;
    const now=performance.now();
    let t=cine.skipped?Math.max((now-cine.skipped)/1000,0):(now-cine.start)/1000;   // wall clock: a slow device skips frames but the scene still ends on time
    if(cine.skipped&&t<FINALE_TOTAL)t=FINALE_TOTAL;
    if(cardsShown&&cine.cards)t=FINALE_TOTAL;
    else if(cardsShown)t=FINALE_TOTAL+(now-cine.cardsEnd)/1000;
    if(t>=FINALE_TOTAL&&!cardsShown){cardsShown=true;cards();t=FINALE_TOTAL;}
    const f=finaleAt(t,normal);
    ui.caption(f.caption?(f.caption.who?'“'+f.caption.text+'”\n— '+f.caption.who:f.caption):'');
    view.setDusk(f.dusk*.85*(t>FINALE_TOTAL?Math.max(0,1-(t-FINALE_TOTAL)/1.8):1));
    Object.assign(fxLevels,{lamps:f.lamps,tide:f.tide,boats:f.boats,glow:f.glow,fireflies:0,lampFade:t>FINALE_TOTAL?Math.max(0,1-(t-FINALE_TOTAL)/1.8):1});
    if(f.gather&&!gatheredNow){gatheredNow=true;gatherNeighbors(true);}
    if(f.done){view.setDusk(0);finish();return null;}
    return {pos:f.cam.pos,look:f.cam.look};
  });
}
// After the ending, real-clock evenings glow: a soft dusk, every street lantern lit, the shallows shimmering, fireflies at the tree and the neighbors gathered there.
function updateAfterglow(dt){
  if(!finaleFx||finaleBusy||!view?.setDusk)return;
  const want=storyFlag('finaleSeen')&&isEvening()&&player.space==='outdoor'?1:0;
  after+=(want-after)*Math.min(1,dt*.6);if(Math.abs(want-after)<.004)after=want;
  view.setDusk(after*.5);
  Object.assign(fxLevels,{lamps:after>.02?1:0,lampFade:after,tide:after*.5,boats:0,glow:0,fireflies:after});
  if(after>.9&&!gathered)gatherNeighbors(true);else if(after<.1&&gathered)gatherNeighbors(false);
}
function maybeOfferFinale(){
  if(finaleDeclined||cine||finaleBusy||!finaleReady()||player.space!=='outdoor'||menuOpen()||document.querySelector('dialog[open],.sv-pro'))return;
  if(Math.hypot(player.x-FINALE_TREE.x,player.z-FINALE_TREE.z)>26)return;
  finaleDeclined=true;   // asked once per visit; the Journal replays it, and it asks again next time she opens the game
  stopForAction();
  showHomeDialog({heading:'The valley is stirring',text:'The Everlasting Bloom is glowing, and every secret has been told. Something wonderful is about to happen in Sunpetal Valley. Watch it now?',buttons:[{label:'Watch',primary:true,run:()=>playFinale()},{label:'Not yet'}]});
}
function ensureBloom(){if(!coopReady&&view?.scene){coopReady=true;coop.attachWorld(THREE_FOR_COOP,view.scene,{createCaretaker,model:'./characters/Farm_NPC_V7.glb',floorAt:reefLayout.floorAt});}
  if(bloom||!view?.scene)return;bloom=createBloom(view.scene,{x:seabedFrame.x,z:seabedFrame.z},{notice:text=>life.report(text),banner:showBanner});}
function ensureYard(){if(yard||!view?.scene)return;const lot=assignedLot();if(!lot)return;const frame={x:seabedFrame.x,z:seabedFrame.z};yard=buildYard(view.scene,lot,frame,storyState().items);evening=createEvening(view.scene,lot,frame,{notice:text=>life.report(text)});}
function clearDebris(d){
  stopForAction();const got=yard.clear(d);if(!got)return;
  life.report('Cleared a '+got.label+' and found 1 '+got.gives);storyEmit('clear-resource',{kind:got.type,source:'yard',count:1});view?.celebrate?.('harvest');
}
function openStation(){
  stopForAction();storyEmit('enter-location',{place:'crafting-station'});
  const it=storyState().items,r=STARTER_RECIPE,have=k=>it[k]||0;
  const need=Object.entries(r.needs).map(([k,v])=>v+' '+k+' ('+have(k)+')').join(', ');
  showHomeDialog({heading:'Crafting Station',text:r.name+'\nNeeds '+need+'.\nSticks and stones turn up when you clear the garden.',buttons:[
    {label:'Craft '+r.name,primary:true,disabled:!yard.canCraft(),run:()=>{if(yard.craft()){life.report(r.name+' crafted');storyEmit('craft-item',{item:r.makes,station:'crafting',count:1});}}},
    {label:'Close'}]});
}
function talkShopkeeper(s){
  stopForAction();
  // Off the clock: they are home, not at the shop, and say when they open again.
  if(!OLD_LAYOUT&&!shopOpen(s.id)){showHomeDialog({heading:'The '+s.name,text:"I'm off for the day. The shop is open "+shopHours(s.id)+'. Come and see me then!',buttons:[{label:'Okay',primary:true}]});storyEmit('talk-npc',{npc:s.id,kind:'shopkeeper'});return;}
  if(revealThen(s.id,s.name,()=>{}))return;const session=startDialogue('shop-'+s.id);if(!session)return;
  storyEmit('talk-npc',{npc:s.id,kind:'shopkeeper'});showLine(session,s.name,s.id);
}
let lastPlace='',lastKitchen=false,lastYard=false,lastMirror=false;
function trackPlace(){
  const place=player.space==='cottage'?(inBoutique()?'boutique':'cottage-inside'):player.space;
  if(place!==lastPlace){lastPlace=place;storyEmit('enter-location',{place});}
  const atKitchen=player.space==='cottage'&&!inBoutique()&&Math.hypot(player.x-kitchen.x,player.z-kitchen.z)<2.2;
  if(atKitchen&&!lastKitchen)storyEmit('enter-location',{place:'cottage-kitchen'});
  lastKitchen=atKitchen;
  const atMirror=player.space==='cottage'&&!inBoutique()&&Math.hypot(player.x-wardrobe.x,player.z-wardrobe.z)<2.2;
  if(atMirror&&!lastMirror)storyEmit('enter-location',{place:'cottage-wardrobe'});
  lastMirror=atMirror;
  const lot=assignedLot();
  if(lot){const inYard=player.space==='outdoor'&&Math.hypot(player.x-seabedFrame.x-lot.x,player.z-seabedFrame.z-lot.z)<7;if(inYard&&!lastYard)storyEmit('enter-location',{place:'cottage-yard'});lastYard=inYard;}
}
const decor=createDecorator({life,getView:()=>view,player,room:cottageRoom,
  onChange:()=>{keys.clear();stick.reset();target=pendingAction=pendingVisit=undefined;}});
let worldMap=null;
let cine=null;   // the arrival cutscene while it plays
const bag=createBag(life.cooking,{getView:()=>view,inHome:()=>player.space==='cottage'&&!inBoutique()&&(player.level|0)===0});
// Lighting: Storybook (the golden valley) or Studio (Blender's default viewport lighting). Saved on this device.
const lookBtn=document.createElement('button');lookBtn.type='button';lookBtn.id='look-toggle';
let look='studio';try{look=localStorage.getItem('sunpetal-look')==='storybook'?'storybook':'studio';}catch{}
const showLook=()=>{lookBtn.textContent='Lighting: '+(look==='studio'?'Studio':'Storybook');view?.setLook?.(look);};
lookBtn.addEventListener('click',()=>{look=look==='studio'?'storybook':'studio';try{localStorage.setItem('sunpetal-look',look);}catch{}showLook();});
document.getElementById('game-ui')?.append(lookBtn);lookBtn.textContent='Lighting: '+(look==='studio'?'Studio':'Storybook');
const menuOpen=()=>Boolean(worldBuilder?.active)||Boolean(cine)||document.body.classList.contains('title-open')||bag.isOpen||guide.open||life.panel.open||decor.active||busy.active||Boolean(worldMap?.isOpen());

// The stove scene is running at a real stove: she cooks (clip, steam, camera), turned to face it.
const outdoorCookSite=outdoorHearth(reefLayout);
let selectedCookout=null;
const cookoutPeer=()=>{const p=coop.state.partner;return coop.state.status==='connected'&&p?.space==='outdoor'&&Date.now()-p.seen<6000?p:null;};
function standUpCookout(){
  const seat=player.cookoutSeat;if(!seat)return;
  delete player.cookoutSeat;player.x=seat.approach.x;player.z=seat.approach.z;player.vx=player.vz=0;
}
function walkCookoutPath(s,to,arrive){
  if(player.cookoutSeat)standUpCookout();
  const path=routeTo(s,player,to);if(!path){life.report('Walk closer to the open side of '+s.label+'.');return;}
  const next=()=>{if(!path.length){arrive();return;}walkTo(path.shift(),next);};next();
}
function openBiomeCookout(s){
  if(!s||player.space!=='outdoor'||player.riding||menuOpen()||current||cooking||player.jump||!view?.biomeCookout(s.id))return;
  if(cookoutPeer()?.cookoutStation===s.id){life.report('Your friend is cooking here. Try another stove or wait a moment.');return;}
  walkCookoutPath(s,standFor(s),()=>{
    if(player.space!=='outdoor'||menuOpen()||current||cooking||player.jump||!view?.biomeCookout(s.id))return;
    if(cookoutPeer()?.cookoutStation===s.id){life.report('Your friend is using this stove.');return;}
    selectedCookout=s.id;player.cookoutStation=s.id;stopForAction();player.heading=standFor(s).heading;
    life.cooking.open({station:'outdoor-hearth',stationLabel:s.label,onClose:()=>{selectedCookout=null;delete player.cookoutStation;delete player.cookoutMethod;}});
  });
}
function sitAtBiomeCookout(s,seat){
  if(player.space!=='outdoor'||player.riding||menuOpen()||cooking||current||player.jump||!view?.biomeCookout(s.id))return;
  if(cookoutPeer()?.cookoutSeat===s.id+':'+seat.name){life.report('That seat is already taken.');return;}
  if(!view.canPicnicSit?.(player)){life.report('This outfit does not have its matching seated animation yet.');return;}
  const approach={x:s.x+seat.approach[0],z:s.z+seat.approach[2],space:'outdoor',precise:true};
  walkCookoutPath(s,approach,()=>{
    if(player.space!=='outdoor'||menuOpen()||current||cooking||!view.canPicnicSit?.(player))return;
    if(cookoutPeer()?.cookoutSeat===s.id+':'+seat.name){life.report('Your friend sat there first. Try the other seat.');return;}
    const at=worldAnchor(s,seat);stopForAction();
    player.x=at.x;player.z=at.z;player.heading=at.heading;
    player.cookoutSeat={id:s.id+':'+seat.name,x:at.x,y:at.y,z:at.z,approach};
  });
}
const outdoorStoveLive=()=>Boolean(cookFx.live&&cookFx.station==='outdoor-hearth'&&player.space==='outdoor');
const stoveLive=()=>Boolean(cookFx.live&&(cookFx.station==='home'||outdoorStoveLive()));
function openOutdoorHearth(){
  if(player.space!=='outdoor'||menuOpen()||current||cooking||player.jump||!view?.hasOutdoorHearth?.())return;
  selectedCookout=null;delete player.cookoutStation;delete player.cookoutMethod;
  const s=outdoorCookSite;
  const open=()=>{
    if(player.space!=='outdoor'||menuOpen()||current||cooking||player.jump)return;
    stopForAction();
    player.heading=Math.atan2(s.x-player.x,s.z-player.z);
    life.cooking.open({station:'outdoor-hearth'});
  };
  // Approach from the front. If she starts behind it, walk around its right edge.
  if(player.z<s.z+.95){
    const side=s.x+s.hx+.62;
    const forward=()=>walkTo({x:side,z:s.stand.z,space:'outdoor',precise:true},()=>walkTo(s.stand,open));
    if(player.x>side-.1)forward();
    else if(player.z<s.z-s.hz-.38)walkTo({x:side,z:player.z,space:'outdoor',precise:true},forward);
    else if(player.x>=s.x)walkTo({x:side,z:player.z,space:'outdoor',precise:true},forward);
    else walkTo({x:Math.min(player.x,s.x-s.hx-.55),z:s.stand.z,space:'outdoor',precise:true},()=>walkTo(s.stand,open));
  }else walkTo(s.stand,open);
}
let stoveFaced=false,stoveSlide=null;
function faceStove(){
  let at=null;
  if(outdoorStoveLive()){const s=view?.biomeCookout(selectedCookout);at=placedCookout?.hand??(s?{x:s.x+s.hand[0],z:s.z+s.hand[2]}:outdoorCookSite);}
  else if(player.space==='cottage'){at=kitchen;if(distance(player,cookingPoint)>.25)stoveSlide={x:player.x,z:player.z,t:performance.now()};}
  else{let bd=1e9;for(const o of homeKitchen.stoves){const d=Math.hypot(player.x-o.x,player.z-o.z);if(d<bd){bd=d;at=o;}}if(bd>3.5)at=null;}
  if(at)player.heading=Math.atan2(at.x-player.x,at.z-player.z);
  player.vx=player.vz=0;
}
function startCooking(finish){
  if(!view||cooking||player.space!=='cottage')return false;
  cooking={started:performance.now(),x:player.x,z:player.z,heading:player.heading,finish};
  keys.clear();
  target=pendingAction=pendingVisit=undefined;
  player.vx=player.vz=boostUntil=0;
  document.body.dataset.cooking='true';
  return true;
}

function updateCooking(now){
  const elapsed=Math.max(0,now-cooking.started);
  const progress=reduceMotion?1:clamp(elapsed/360,0,1);
  const eased=progress*progress*(3-2*progress);
  const heading=Math.atan2(kitchen.x-cookingPoint.x,kitchen.z+.16-cookingPoint.z);
  const turn=heading-cooking.heading;
  player.x=cooking.x+(cookingPoint.x-cooking.x)*eased;
  player.z=cooking.z+(cookingPoint.z-cooking.z)*eased;
  player.heading=cooking.heading+Math.atan2(Math.sin(turn),Math.cos(turn))*eased;
  if(elapsed<3600)return;
  const {finish}=cooking;
  cooking=undefined;
  delete document.body.dataset.cooking;
  finish();
}

let doorBusy=false,doorArmed=false;
function changeSpace(space,arrival,heading,room){
  if(SEA_LOOP)leaveSeaLoop();
  delete player.cookoutSeat;delete player.cookoutStation;delete player.cookoutMethod;selectedCookout=null;placedCookout=null;
  if(player.riding)parkScooter(false);
  view?.cancelFarm();
  delete player.jump;
  doorArmed=false;
  Object.assign(player,arrival,{space,heading,vx:0,vz:0,room:space==='cottage'?room:undefined});
  keys.clear();
  target=pendingAction=pendingVisit=undefined;
}

let homeReturn;
// Her bed: a cozy rest that saves the game.
function sleepAtHome(){
  stopForAction();
  backupNow();
  showHomeDialog({heading:'Sweet dreams',text:'You curl up for a cozy rest. Your game is saved.',buttons:[{label:'Good morning!',primary:true}]});
}
// Start small, unlock rooms: a locked room opens for its shell price, saved with the game.
function unlockHomeRoom(home,room){
  stopForAction();
  showHomeDialog({heading:'Open the '+room.name.toLowerCase()+'?',text:'Fix up the '+room.name.toLowerCase()+' for '+room.cost+' shells.',buttons:[
    {label:'Not yet'},
    {label:'Unlock · '+room.cost,primary:true,run:()=>{
      if(!life.spendShells(room.cost)){life.report('You need '+room.cost+' shells to open the '+room.name.toLowerCase()+'.');return;}
      home.unlock(room.name);backupNow();life.report('The '+room.name.toLowerCase()+' is open. Make it yours!');
    }}]});
}
function leaveCottage(){
  sound.play('cottage_door',.60);
  if(homeReturn&&!inBoutique()){const back=homeReturn;homeReturn=undefined;changeSpace('outdoor',{x:back.x,z:back.z},back.heading);return;}
  if(inBoutique())changeSpace('outdoor',{x:boutiqueExit.x,z:boutiqueExit.z},boutiqueExitHeading);
  else changeSpace('outdoor',{x:cottageExit.x,z:cottageExit.z},0);
}
function openBoutique(onArrival){
  changeSpace('cottage',boutiqueRoom.arrival,Math.PI,'boutique');
  onArrival?.();
}

function walkTo(point,onArrival){
  if(current||cooking)return;
  if(player.space==='cottage'&&point.space!=='cottage')leaveCottage();
  if(distance(point,player)<(point.precise?.1:.68)){onArrival?.();return;}
  target={...point};
  pendingAction=undefined;
  pendingVisit=onArrival;
}

function openFarm(){
  if(player.forestVisit){
    player.forestVisit=false;
    changeSpace('farm',farmIsland.arrival,-Math.PI/2);
  }else if(player.space!=='farm')walkTo(farmIsland.arrival);
}

let afterCottage=null;   // the door can open on its own as she walks up to it, so a waiting next step (mirror, stove) is kept here
function openCottage(onArrival){
  sound.play('cottage_door',.64);
  const next=typeof onArrival==='function'?onArrival:afterCottage;afterCottage=null;
  homeReturn=undefined;
  changeSpace('cottage',cottageRoom.arrival,Math.PI);
  if(next)setTimeout(next,80);
}

function goToCottagePoint(point,onArrival){
  if(inBoutique())leaveCottage();
  const approach=()=>walkTo(point,onArrival);
  if(player.space==='cottage')approach();
  else{afterCottage=approach;walkTo(cottageDoor,()=>openCottage());}
}

function mirrorNearby(){
  const distanceToMirror=distance(player,wardrobePoint);
  return distanceToMirror<1.7&&distanceToMirror<distance(player,cookingPoint);
}

const HUNT_ICON={rabbit:'🐇','arctic hare':'🐇',deer:'🦌',duck:'🦆'};
const stopForAction=()=>{keys.clear();stick.reset();target=pendingAction=pendingVisit=undefined;player.vx=player.vz=0;};
// Fruit trees (orchard.js): shake a ripe one and gather what falls; buy a sapling for a spot in your yard.
function shakeFruitTree(t){
  stopForAction();
  player.heading=Math.atan2(t.x-(player.x-seabedFrame.x),t.z-(player.z-seabedFrame.z));
  const got=shakeTree(t);
  setTimeout(()=>{life.cooking.add(got.id,got.count);storyEmit('collect-item',{item:got.id,count:got.count});
    life.report('Gathered '+got.count+' '+ING[got.id].name.toLowerCase()+' from the tree');view?.celebrate?.('harvest');},1300);
}
function chooseFruitTree(t){
  stopForAction();
  showHomeDialog({heading:'Plant a fruit tree',text:'Pick a sapling for this spot in your yard. It grows into a tree in about 45 minutes, then fruits. Shake it when the fruit is ripe; it grows back in about 3 hours.',
    buttons:[...Object.entries(FRUIT_TREES).map(([kind,f])=>({label:f.name+' · '+f.price,disabled:life.shells<f.price,run:()=>{
      if(!life.spendShells(f.price)){life.report('You need '+f.price+' shells for a '+f.name.toLowerCase()+' sapling.');return;}
      plantTree(t,kind);backupNow();life.report('You planted a '+f.name.toLowerCase()+' sapling.');
    }})),{label:'Not now'}]});
}
function pickForage(node){
  stopForAction();
  const commit=()=>{
    const got=node.wild?harvestWild(node):harvestForage(node);if(hasBuff('warm')&&Math.random()<.35)got.count+=1;life.cooking.add(got.id,got.count);storyEmit('collect-item',{item:got.id,count:got.count});storyEmit('clear-resource',{kind:node.wild?wildKind(node):node.type,count:1});
    let extra='';if(Math.random()<.06){life.cooking.add('honey',1);extra=' and a bit of honeycomb!';}
    life.report('Picked '+got.count+' '+ING[got.id].name.toLowerCase()+extra);view?.celebrate?.('harvest');
  };
  // She turns to the plant, bends down and pulls (the farm harvest clip); the pick lands at the moment her hands close on it.
  if(!view||view.isFarming()||player.jump||!view.canJump()){commit();return;}
  player.heading=Math.atan2(node.x-(player.x-seabedFrame.x),node.z-(player.z-seabedFrame.z));
  if(!view.playFarm('Harvest',1.5,commit))commit();
}
function castLine(spot){
  stopForAction();const lx=player.x-seabedFrame.x,lz=player.z-seabedFrame.z;
  player.heading=Math.atan2(spot.x-lx,spot.z-lz);
  // The game camera looks north, so water to her south (the beach, a river's south bank) would sit below the screen:
  // then the camera eases over her shoulder toward the bobber, the way it does for hunting, and back when she stops.
  const facingCamera=spot.z>lz+1.5;
  if(facingCamera)view?.huntView?.(true,spot.x+seabedFrame.x,spot.y??0,spot.z+seabedFrame.z);
  startFishing({kind:spot.kind,target:spot,from:{x:lx,z:lz},pose:n=>view?.fishPose?.(n)??false,tip:out=>view?.fishTip?.(out)??false,onCatch:(id,size)=>{life.cooking.add(id,1);storyEmit('catch-fish',{fish:id});storyEmit('collect-item',{item:id,count:1});life.report('Caught '+ING[id].name.toLowerCase().replace(/s$/,'')+' ('+size+' kg)');view?.celebrate?.('harvest');},onEnd:()=>{if(facingCamera)view?.huntView?.(false);}});
}
function huntAt(prey){
  stopForAction();const lx=player.x-seabedFrame.x,lz=player.z-seabedFrame.z;
  player.heading=Math.atan2(prey.x-lx,prey.z-lz);
  const bow=currentBow(),lvl=huntLevel();
  const skill='Level '+lvl+(lvl>=HUNT_MAX_LEVEL?' (best)':' · '+Math.round(huntProgress()*100)+'%');
  const wv=new THREE_FOR_COOP.Vector3();
  const where=()=>{prey.g.getWorldPosition(wv);return wv;};
  view?.huntView?.(true,where().x,where().y,where().z);
  startHunt({label:prey.spec.label,icon:HUNT_ICON[prey.spec.label]||'🐇',bow,skill,onEnd:()=>view?.huntView?.(false),
    track:()=>{const w=where();view?.huntView?.(true,w.x,w.y,w.z);return view?.project?.(w.x,w.y+.45,w.z)||null;},pose:n=>view?.huntPose?.(n)??false,shot:(p,d)=>view?.huntShot?.(p,d)??false,getPrey:()=>({x:prey.x,z:prey.z}),onResult:ok=>{
    const label=prey.spec.label;
    if(ok){
      const id=huntAnimal(prey),n=1+(Math.random()<.3?1:0);life.cooking.add(id,n);
      // besides meat the animal leaves something to sell. A better bow sometimes finds a little more, and a deer may shed an antler.
      const goods=HUNT_GOODS[label],more=extraDrop(bow.bonus)?1:0;
      const found=[ING[id].name.toLowerCase()+' x'+n];
      if(goods){life.cooking.add(goods,1+more);found.push(ING[goods].name.toLowerCase()+(more?' x2':''));}
      if(label==='deer'&&bow.bonus>=.2&&Math.random()<.25){life.cooking.add('antler',1);found.push('a shed antler');}
      life.report('Got '+found.join(', '));view?.celebrate?.('harvest');
    }else scareAnimal(prey,lx,lz);
    const r=recordHunt(label,ok);
    if(r.newBow)setTimeout(()=>life.report('Hunting level '+r.level+'! You earned the '+r.bow.name+': a wider sweet spot and '+r.bow.arrows+' arrows.'),1800);
    else if(r.leveled)setTimeout(()=>life.report('Hunting level '+r.level+'! Your aim is steadier.'),1800);
  }});
}
function browseStorefront(shop){
 return plazaShopAction(shop,{
  now:()=>new Date(),
  openLife:tab=>{stopForAction();life.show(tab);},
  openMarket:()=>{stopForAction();life.cooking.open({tab:'Market'});},
  openCounter:shop=>{
   stopForAction();
   const offered=shop.stock.map(id=>ING[id]).filter(i=>i&&i.buy>0);
   showHomeDialog({
    heading:shop.label+' counter',
    text:offered.length?'Fresh pantry goods for your next recipe.':'Browse pantry basics from the market.',
    buttons:[...offered.map(i=>({label:i.name+' · '+i.buy+' shells',disabled:life.shells<i.buy,run:()=>{
      if(!shopOpen(shop.id)){life.report(shop.label+' just closed.');return;}
      if(!life.spendShells(i.buy)){life.report('Not enough shells.');return;}
      life.cooking.add(i.id,1);life.report('Bought '+i.name.toLowerCase());browseStorefront(shop).run();
    }})),{label:'Close',primary:offered.length===0}],
   });
  },
  dialog:opts=>{stopForAction();showHomeDialog(opts);},
 });
}
let seaFade=null, seaWait=0, seaWet=false, setSeaMist=null;
const localSea=(x=player.x,z=player.z)=>({x:x-seabedFrame.x,z:z-seabedFrame.z});
const seaAllowed=(x,z)=>player.seaTour&&player.space==='outdoor'&&!player.riding&&coastalSwimBand(x-seabedFrame.x,z-seabedFrame.z);
function leaveSeaLoop(){
 if(!player.seaTour&&!seaFade)return;
 seaFade=null;seaWet=false;seaWait=0;delete player.seaTour;setSeaMist?.(0);
}
function enterSeaLoop(){
 if(!SEA_LOOP||OLD_LAYOUT||player.riding||player.jump||!landAvailable())return;
 if(!nearSeaEntry(player.x-seabedFrame.x,player.z-seabedFrame.z))return;
 stopForAction();seaWet=false;player.seaTour=true;
 life.report('Swim out to follow the sea around Sunpetal. Back to shore brings you here.');
}
function returnToSeaEntry(){
 leaveSeaLoop();stopForAction();
 player.x=seabedFrame.x+SEA_ENTRY.x;player.z=seabedFrame.z+SEA_ENTRY.z;player.heading=SEA_ENTRY.heading;
 view?.focusSeaLoop?.(player.x,player.z);
 life.report('Back at Sunpetal Beach.');
}
function tickSeaLoop(now){
 if(!seaFade)return;
 const f=seaFade,p=Math.min(1,(now-f.at)/f.ms),up=Math.min(1,p/.39),down=Math.max(0,(p-.58)/.42);
 const smooth=a=>a*a*(3-2*a);setSeaMist?.(smooth(up)*(1-smooth(down)));
 if(p>=.44&&!f.jumped){
  f.jumped=true;player.x=seabedFrame.x+f.to.x;player.z=seabedFrame.z+f.to.z;
  player.heading=Math.atan2(f.to.vx,f.to.vz);
  view?.focusSeaLoop?.(player.x,player.z);
 }
 if(p>=1){seaFade=null;setSeaMist?.(0);seaWait=now+700;player.vx=f.to.vx;player.vz=f.to.vz;}
}
function runPlacedWorldAction(item){
  if(!item||player.space!=='outdoor'||menuOpen()||player.riding||current||cooking||player.jump)return;
  if(item.type==='fish'){
    const seek=fishingTarget(player.x-seabedFrame.x,player.z-seabedFrame.z,Math.PI+item.yaw);
    if(seek)castLine(seek);else life.report('Walk onto the pier and face the open water.');
    return;
  }
  const yaw=item.yaw??0;
  const approaches=[0,Math.PI*.5,-Math.PI*.5,Math.PI].map(t=>({x:item.x+Math.sin(yaw+t)*(item.range*.83+.43),z:item.z+Math.cos(yaw+t)*(item.range*.83+.43),space:'outdoor',precise:true}));
  const at=approaches.filter(p=>landAvailable()&&reefLayout.onPlazaFloor(p.x,p.z)&&!rideSolid(p.x,p.z,.26)).sort((a,b)=>distance(a,player)-distance(b,player))[0];
  if(!at){life.report('Leave a little room to reach this piece.');return;}
  walkTo(at,()=>{
    if(player.space!=='outdoor'||menuOpen()||player.riding||current||cooking||!worldBuilder.store.get(item.id))return;
    stopForAction();
    if(item.type==='rest'){sleepAtHome();return;}
    if(item.type==='cook'){
      selectedCookout=null;placedCookout={x:item.x,z:item.z,stand:{x:at.x,z:at.z},hand:{x:item.x,y:item.y+Math.min(1.12,item.dimensions[1]*.7)*(item.scale??1),z:item.z}};
      player.heading=Math.atan2(item.x-player.x,item.z-player.z);
      life.cooking.open({station:'outdoor-hearth',stationLabel:item.label,onClose:()=>{placedCookout=null;}});
      return;
    }
    if(item.type==='sit'){
      if(cookoutPeer()?.cookoutSeat==='build:'+item.id){life.report('Your friend is sitting here.');return;}
      if(!view?.canPicnicSit?.(player)){life.report('This outfit does not have a seated animation yet.');return;}
      const shift=(item.assetInfo?.seatOffset??.015)*(item.scale??1);
      player.x=item.x+Math.sin(yaw)*shift;player.z=item.z+Math.cos(yaw)*shift;player.heading=yaw;
      player.cookoutSeat={id:'build:'+item.id,x:player.x,y:item.y+Math.min(.49,item.dimensions[1]*.48)*(item.scale??1),z:player.z,approach:at};
    }
  });
}

function nearbyAreaAction(now=Date.now()){
  if(seaFade)return;
  if(player.seaTour&&player.space==='outdoor')return {label:'Back to shore',run:returnToSeaEntry};
  if(SEA_LOOP&&!OLD_LAYOUT&&player.space==='outdoor'&&!player.riding&&!current&&!player.jump&&nearSeaEntry(player.x-seabedFrame.x,player.z-seabedFrame.z))return {label:'Swim out',run:enterSeaLoop};
  if(player.riding)return;
  if(current)return;
  if(view?.isFarming())return {label:'Cancel farm action',run:()=>view.cancelFarm()};
  if(player.cookoutSeat)return {label:'Stand up',run:standUpCookout};
  const biome=view?.nearbyBiomeCookout?.(player,cookoutPeer()?.cookoutSeat);
  if(biome)return biome.kind==='cook'?{label:'Cook · '+biome.s.label,run:()=>openBiomeCookout(biome.s)}:{label:'Sit at picnic table',run:()=>sitAtBiomeCookout(biome.s,biome.seat)};
  if(view?.hasOutdoorHearth?.()&&atOutdoorHearth(player,outdoorCookSite))return {label:'Cook at the sunflower hearth',run:openOutdoorHearth};
  if((player.space==='farm'||player.space==='outdoor')&&distance(player,cottageDoor)<2.35)return {label:'Enter cottage',run:openCottage};
  // Sunpetal Market (December to Lunar New Year): shop at whichever stall counter she is standing at.
  {const stall=!OLD_LAYOUT&&player.space==='outdoor'?stallAt(player,seabedFrame):null;if(stall)return {label:'Shop at the '+stall.name,run:()=>life.openStall(stall.id)};}
  if(player.space==='farm'){
    return life.lumaTending(now)
      ? {label:'Luma watering…',disabled:true}
      : {label:'Ask Luma',run:life.askLuma};
  }
  if(inBoutique())return {label:'Browse the Boutique',run:()=>life.show('Boutique')};
  const home=player.space==='cottage'&&!inBoutique()?view?.homeInterior?.():null;
  if(home){
    const lx=player.x-cottageRoom.x,lz=player.z-cottageRoom.z,lv=player.level|0;
    if(lv===0&&Math.hypot(lx-home.exit.x,lz-home.exit.z)<1)return {label:'Go outside',run:leaveCottage};
    const bed=home.stations.Bed;
    if(bed&&Math.hypot(lx-bed.x,lz-bed.z)<1.7)return {label:'Sleep',run:sleepAtHome};
    const locked=home.lockedNear(lx,lz,lv);
    if(locked)return {label:'Unlock '+locked.name+' · '+locked.cost+' shells',run:()=>unlockHomeRoom(home,locked)};
  }
  if(player.space==='cottage')return;
  if(player.space!=='outdoor')return;
  const built=worldBuilder.nearby(player);if(built)return {label:({sit:'Sit',rest:'Rest',cook:'Cook',fish:'Cast a line'})[built.type]+' · '+built.label,run:()=>runPlacedWorldAction(built)};
  const kp=player.space==='outdoor'?keepsakes?.near(player.x,player.z):null;
  if(kp)return {label:'Pick up the '+kp.name.toLowerCase(),run:()=>{stopForAction();const k=keepsakes.pick(kp);if(!k)return;view?.celebrate?.('harvest');showHomeDialog({heading:k.name,text:k.hint+'\n(+10 shells)',buttons:[{label:'Keep it safe',primary:true}]});}};
  if(evening?.nearSeed(player.x,player.z))return {label:'Pick up the golden seed',run:()=>{stopForAction();evening.pickSeed();view?.celebrate?.('harvest');}};
  {const ba=bloom?.action(player.x,player.z);if(ba)return ba;}
  if(yard){const d=yard.nearestDebris(player.x,player.z);if(d)return {label:'Clear the '+({branch:'fallen branch',rock:'loose rock',weed:'weeds'}[d.type]),run:()=>clearDebris(d)};if(yard.nearStation(player.x,player.z))return {label:'Use crafting station',run:openStation};}
  {const hd=homeDoors.find(d=>Math.hypot(player.x-d.x,player.z-d.z)<1.35);if(hd)return {label:hd.closed?'Open the door':'Close the door',run:()=>{view?.toggleHomeDoor(hd.key);}};}
  {const tn=teacherNpcs.find(n=>n&&n.near(player.x,player.z));if(tn){const t=teacherById(tn.id);return {label:'Talk to '+t.name,run:()=>talkTeacher(t)};}}
  // Storefront menus live at the building door; legacy dialogue lives at the keeper’s work spot.
  if(!OLD_LAYOUT){const shop=plazaShopAt(player.x,player.z,seabedFrame);if(shop)return browseStorefront(shop);}
  const shopper=view?.shopkeepers?.find(s=>s.near(player.x,player.z));
  if(shopper)return {label:(shopper.isTownie?'Talk to ':'Talk to the ')+shopper.name,townieTalk:shopper.isTownie?shopper:null,run:()=>withRemark(shopper.id,'The '+shopper.name,()=>talkShopkeeper(shopper))};
  // The Festival Tree: in the old event area, or in the Winter Festival plaza on the cleared map (December to Lunar New Year).
  if(OLD_LAYOUT||festivalOn()){const ft=OLD_LAYOUT?worldPlan.events.tree:FESTIVAL_TREE;if(Math.hypot(player.x-(ft.x+seabedFrame.x),player.z-(ft.z+seabedFrame.z))<4.8)return {label:'Decorate the Festival Tree',run:openTree};}
  {const nb=view?.noticeBoard;if(nb&&Math.hypot(player.x-nb.x,player.z-nb.z)<2.4)return {label:'Read the notice board',run:openBoard};}
  if(view?.elena?.near(player.x,player.z))return {label:'Talk to Elena',run:()=>withRemark('elena','Elena, Mail Carrier',talkElena)};
  if(view?.caretaker?.near(player.x,player.z))return {label:'Talk to '+view.caretaker.name,run:()=>withRemark('caretaker',view.caretaker.name,talkCaretaker)};
  const farmer=nearestFarmer(player.x-seabedFrame.x,player.z-seabedFrame.z);
  if(farmer)return {label:'Chat with '+farmer.p.name,run:()=>withRemark(farmer.p.id,farmer.p.name,()=>{const t=talkToFarmer(farmer);storyEmit('talk-npc',{npc:farmer.p.id});showHomeDialog({heading:t.name,text:t.line,buttons:[{label:'See you around',primary:true},...(isNeighbor(farmer.p.id)?[{label:'Give a gift',run:()=>offerGift(farmer.p.id,t.name)}]:[])]});})};
  const critter=nearestAnimal(player.x-seabedFrame.x,player.z-seabedFrame.z);
  if(critter)return {label:'Pet the '+critter.spec.label,run:()=>petAnimal(critter,player.x-seabedFrame.x,player.z-seabedFrame.z)};
  {
    const lx=player.x-seabedFrame.x,lz=player.z-seabedFrame.z;
    const near=list=>list.some(o=>(o.level|0)===(player.level|0)&&Math.hypot(player.x-o.x,player.z-o.z)<1.7);
    if(near(homeKitchen.stoves))return {label:'Cook at the stove',run:()=>{stopForAction();life.cooking.open({station:'home'});}};
    if(near(homeKitchen.fridges))return {label:'Open the fridge',run:()=>{stopForAction();life.cooking.open({station:'home',tab:'Larder'});}};
    if(!OLD_LAYOUT){const f=orchardNearby(lx,lz);if(f){
      if(f.kind==='shake')return {label:f.label,run:()=>shakeFruitTree(f.tree)};
      if(f.kind==='plant')return {label:'Plant a fruit tree',run:()=>chooseFruitTree(f.tree)};
      return {label:f.label,disabled:true,run:()=>{}};
    }}
    if(!OLD_LAYOUT){const w=nearestWild(lx,lz,1.9);if(w){w.wild=true;return {label:wildLabel(w),run:()=>pickForage(w)};}}
    const node=OLD_LAYOUT?nearestForage(lx,lz,1.9):null;
    if(node)return {label:forageLabel(node),run:()=>pickForage(node)};
  }
  const stop=nearestBusStop(player);
  if(stop)return {label:'Take the bus',run:()=>worldMap.open({bus:true,from:stop})};
  if(distance(player,cottageDoor)<2.35)return {label:'Enter cottage',run:openCottage};
  if(distance(player,boutiqueDoor)<2.6)return {label:'Enter Boutique',run:openBoutique};
  for(const house of villageBuildings){
    const toward=Math.sign(Math.cos(house.yaw))||1;
    const door={x:house.x+seabedFrame.x+1.9,z:house.z+seabedFrame.z+toward*6.4};
    if(distance(player,door)>3.2)continue;
    if(!isBuildLot(house))return {label:'Knock on the door',run:()=>showHomeDialog({heading:'A neighbor lives here',text:'Nobody answers yet. Say hello when you see them around town.',buttons:[{label:'Okay',primary:true}]})};
    if(homeStore.owned(house.id))return isBuildLot(house)?{label:'Build your home',run:startBuild}:{label:'Enter your home',run:()=>enterHome(house)};
    const price=homeStore.priceOf(house);
    return {label:price?'Buy this lot · '+price.toLocaleString()+' shells':'Claim this lot · free',run:()=>askHome(house)};
  }
  if(distance(player,farmDock)<2.05)return {label:'Swim to Farm Island',run:openFarm};
  {
    const lx=player.x-seabedFrame.x,lz=player.z-seabedFrame.z;
    const spot=fishingTarget(lx,lz,player.heading);
    if(spot)return {label:'Cast a line',run:()=>castLine(spot)};
    const prey=nearestHuntable(lx,lz,9);
    if(prey)return {label:'Hunt the '+prey.spec.label,run:()=>huntAt(prey)};
  }
}

const showHomeDialog=createHomeDialog();
function enterHome(house){
  const toward=Math.sign(Math.cos(house.yaw))||1;
  changeSpace('cottage',cottageRoom.arrival,Math.PI);
  homeReturn={x:house.x+seabedFrame.x,z:house.z+seabedFrame.z+toward*3.4,heading:toward>0?0:Math.PI};
}
function askHome(house){
  if(!homeStore.owned(house.id)&&ownedBuildLot()){showHomeDialog({heading:'You already have a lot',text:'One lot is plenty for now. More lots are coming in a later update.',buttons:[{label:'Okay',primary:true}]});return;}
  if(homeStore.owned(house.id)){if(isBuildLot(house))startBuild();else enterHome(house);return;}
  const price=homeStore.priceOf(house),list=homeStore.listPrice(house);
  const enough=life.shells>=price;
  const kind=isBuildLot(house)?'A Build Lot: an empty plot where you design your own house in Build Mode, with walls, doors, windows, a roof and furniture. ':'A move-in ready home with a cozy room you can decorate. ';
  const text=kind+(price===0
    ? 'This one could be yours. It lists for '+list.toLocaleString()+' shells, but your first home is free.'
    : 'This home costs '+price.toLocaleString()+' shells. You have '+life.shells.toLocaleString()+'.'+(enough?'':'\nGrow and sell a few more crops first.'));
  showHomeDialog({heading:'Claim this lot?',text,buttons:[
    {label:'Not yet'},
    {label:price?'Buy for '+price.toLocaleString()+' shells':'Take the keys',primary:true,disabled:!enough,run:()=>{
      if(homeStore.buy(house,amount=>life.spendShells(amount)))showHomeDialog({heading:'Welcome home',text:'The keys are yours. Hang a lantern by the door and make it feel like you.',buttons:[{label:isBuildLot(house)?'Start building':'Step inside',primary:true,run:()=>isBuildLot(house)?startBuild():enterHome(house)},{label:'Later'}]});
    }}
  ]});
}
homeStore.subscribe(()=>{const house=ownedBuildLot();if(house)view?.setBuildHome(house);});
document.addEventListener('sunpetal-ready',()=>{(window.sunpetalTitle||Promise.resolve('continue')).then(choice=>{
  // Continue from the start-up screen never replays the opening; only a new game does.
  if(choice==='continue'){if(!storyFlag('prologueDone'))setStoryFlag('prologueDone');if(!storyFlag('arrivalSeen'))setStoryFlag('arrivalSeen');homeStore.markLetterSeen();}
  const house=ownedBuildLot();if(house)view?.setBuildHome(house);
  const journal=createJournal({onReplay:()=>runPrologue({replay:true}),onReplayArrival:()=>{if(player.space==='outdoor')playArrival({replay:true});else life.report('Visit the village to watch the arrival.');},onReplayFinale:()=>{if(player.space==='outdoor')playFinale({replay:true});else life.report('Go outside to watch the ending.');},coop});window.sunpetalJournal=journal;
  // New opening: the invitation replaces Grandma's letter. Finishing or skipping it saves, and opens the wardrobe for character creation.
  if(!storyFlag('prologueDone')){runPrologue({onDone:()=>{homeStore.markLetterSeen();setTimeout(()=>life.show('Wardrobe'),600);}});return;}
  // Grandma's letter is retired: it does not fit the story now. Anyone who never saw it is simply marked as having seen it.
  if(!homeStore.letterSeen)homeStore.markLetterSeen();
});},{once:true});

function activeQuest() {
  if (quests[step]) return quests[step];
  const choices = displaySpots.map((spot, index) => ({ ...spot, index })).filter(spot => spot.index !== display);
  const selected = choices.find(spot => spot.index === selectedDisplay);
  const spot = selected ?? choices.reduce((best, option) => distance(player,option) < distance(player,best) ? option : best);
  return { ...spot, action: display < 0 ? 'Place fountain' : 'Move fountain' };
}

function updateQuest() {
  if (!view) return;
  const quest = quests[step];
  questName.textContent = quest?.name ?? (display < 0 ? 'Choose a fountain home' : 'Tideglass fountain placed');
  questText.textContent = quest?.text ?? (display < 0
    ? 'Choose Fountain steps or Garden overlook below. Swim to the glowing pad to place your fountain.'
    : `Your fountain is at ${displaySpots[display].name.toLowerCase()}. Choose the other site to move it.`);
  const completed = Math.min(step, quests.length);
  progressText.textContent = step === quests.length ? 'Fountain unlocked' : `Story ${completed + 1} / ${quests.length}`;
  progressFill.style.width = `${completed / quests.length * 100}%`;
  document.querySelector('.progress-track').setAttribute('aria-valuenow', String(completed));
  fountainChoices.hidden = step !== quests.length;
  for (const button of spotButtons) {
    const index = Number(button.dataset.fountainSpot);
    const occupied = index === display;
    button.disabled = occupied;
    button.setAttribute('aria-pressed', String(index === selectedDisplay || occupied));
    button.textContent = `${displaySpots[index].name}${occupied ? ' · placed' : ''}`;
  }
}

function advance() {
  step++;
  selectedDisplay = -1;
  try { localStorage.setItem(storageKey, String(step)); } catch {}
  updateQuest();
}

function beginCurrent(destination, intro = false) {
  if (!view || menuOpen() || current || (!intro && step < 2)) return false;
  view.cancelFarm();
  delete player.jump;
  current = {
    x: player.x, z: player.z,
    endX: destination.x, endZ: destination.z,
    started: performance.now(), duration: reduceMotion ? 900 : 2300,
    intro
  };
  player.vx = 0;
  player.vz = 0;
  target = undefined;
  pendingAction = undefined;
  pendingVisit = undefined;
  return true;
}

// Moonlace Reef (the mermaid world) opens at a story level; the trip back is always free.
function mermaidGate(){
  if(mermaidOpen())return true;
  life.report('Moonlace Reef opens at level '+mermaidLevel()+'. You are level '+levelInfo().level+'. Keep tending the valley!');
  return false;
}
function travel() {
  if(!view||menuOpen()||current||cooking||view.isFarming())return;
  if(player.space==='cottage'){
    leaveCottage();
    return;
  }
  if(player.space==='farm'){
    walkTo(farmDock);
    return;
  }
  if(step<2)return;
  if(player.x<4.5&&!mermaidGate())return;
  const destination = player.x < 4.5 ? travelLandings.reef : travelLandings.home;
  beginCurrent(destination);
}

function chooseSpot(index) {
  if (step !== quests.length || index === display || current || cooking || !view) return;
  selectedDisplay = index;
  target = { x: displaySpots[index].x, z: displaySpots[index].z };
  pendingAction = { step, index };
  pendingVisit = undefined;
  updateQuest();
}

function interact() {
  if(player.riding){parkScooter();return;}
  if(view&&player.space==='outdoor'&&life.inGarden()&&!menuOpen()&&!current&&!cooking&&!player.jump&&!view.isFarming()&&life.closestBed()>=0){life.farmAction();return;}
  if(view&&!menuOpen()&&!current&&!cooking&&player.space==='outdoor'&&!player.jump){
    const q=activeQuest();
    if(!q||distance(player,q)>1.5){const h=nearbyAreaAction();if(h&&!h.disabled&&h.run){h.run();return;}}
  }
  const quest = activeQuest();
  if (!view || !quest || menuOpen() || current || cooking || view.isFarming() || player.jump) return;
  if(player.space==='farm'){
    if(target?.farmBed===undefined)life.farmAction();
    return;
  }
  if(inBoutique()){life.show('Boutique');return;}
  if(player.space==='cottage'){
    if(mirrorNearby())life.visitWardrobe();
    else goToCottagePoint(cookingPoint,()=>life.cooking.open({station:'home'}));
    return;
  }
  pendingVisit = undefined;
  if (distance(player,quest) > 1.5) {
    target = { x: quest.x, z: quest.z };
    pendingAction = { step, index: quest.index };
    return;
  }
  target = undefined;
  pendingAction = undefined;
  if (step === quests.length) {
    if (quest.index === display) return;
    display = quest.index;
    selectedDisplay = -1;
    try { localStorage.setItem(decorKey, String(display)); } catch {}
    updateQuest();
    return;
  }
  if (step === 1) {
    if(!mermaidGate())return;
    beginCurrent(travelLandings.reef, true);
    return;
  }
  advance();
}

function performFarm(index,name,at,eligible,commit){
  if(!view||view.isFarming()||player.jump||current||cooking)return;
  if(!view.canJump()){commit();return;}
  const plot=reefLayout.fieldPlots[index];
  if(!plot)return;
  const begin=()=>{
    if(!eligible()||menuOpen()||buildMode.active||current||player.jump)return;
    player.heading=Math.atan2(plot.x-player.x,plot.z-player.z);
    player.vx=player.vz=0;
    keys.clear();
    stick.reset();
    view.playFarm(name,at,commit);
  };
  walkTo({...plot.approach,farmBed:index,precise:true},begin);
}

function landAvailable(){
  return player.space!=='outdoor'||reefLayout.onPlazaFloor(player.x,player.z);
}

let scooterPending=false;
function rideSolid(x,z,margin=.31){
 if(worldBuilder?.blocked(x,z,margin))return true;
 for(const b of (neighborsReady(view?.scene)?SOLIDS_WITH_NEIGHBORS:HUB_WORLD_SOLIDS)){
  const dx=x-b.x,dz=z-b.z;if(dx*dx+dz*dz>400)continue;
  const lx=dx*b.c-dz*b.s,lz=dx*b.s+dz*b.c;
  if(lx>b.x0-margin&&lx<b.x1+margin&&lz>b.z0-margin&&lz<b.z1+margin)return true;
 }
 if(Math.hypot(x-seabedFrame.x,z-seabedFrame.z)<3.10)return true;
 return !!(natureBlock(x-seabedFrame.x,z-seabedFrame.z,margin)||orchardBlock(x-seabedFrame.x,z-seabedFrame.z,margin)||
  blossomBlock(view?.scene,x,z)||landscapeBlock(view?.scene,x,z)||view?.buildLotBlocked(x,z,0)||
  (view?.hasOutdoorHearth?.()&&hearthBlocked({x,z,space:'outdoor'},outdoorCookSite))||view?.biomeCookoutBlocked?.(x,z,margin));
}
function clearRideSpot(x,z,heading,margin=.27,checkGround=true){
 if(!reefLayout.onPlazaFloor(x,z)||rideSolid(x,z,margin))return false;
 const F=reefLayout.floorAt(x,z),u=Math.sin(heading),v=Math.cos(heading);
 for(const d of [-.60,.69]){
  const xx=x+u*d,zz=z+v*d;
  if(!reefLayout.onPlazaFloor(xx,zz)||rideSolid(xx,zz,margin))return false;
  if(checkGround&&Math.abs(reefLayout.floorAt(xx,zz)-F)>.58)return false;
 }
 return true;
}
function parkScooter(stepAside=true){
 if(!player.riding)return;
 player.parkedScooter={x:player.x,z:player.z,heading:player.heading};
 player.riding=false;stopForAction();
 if(stepAside)for(const m of [-1,1]){
  const x=player.x+Math.cos(player.heading)*m*.78,z=player.z-Math.sin(player.heading)*m*.78;
  if(reefLayout.onPlazaFloor(x,z)&&!rideSolid(x,z,.27)){player.x=x;player.z=z;break;}
 }
}
async function toggleScooter(){
 if(player.cookoutSeat)standUpCookout();
 if(!view||menuOpen()||current||cooking||buildMode.active||OLD_LAYOUT||player.space!=='outdoor'||player.jump||player.seaTour||view.isFarming())return;
 if(player.riding){parkScooter();return;}
 if(scooterPending)return;
 const v=view;
 scooterPending=true;
 const ready=await v.prepareScooter();
 scooterPending=false;
 if(v!==view||menuOpen()||current||player.space!=='outdoor'||player.jump||view.isFarming())return;
 if(!ready){life.report('The scooter didn’t load. Tap Scooter to try again.');return;}
 let heading=player.heading,found=false;
 for(const a of [heading,heading+Math.PI/2,heading-Math.PI/2])
  if(clearRideSpot(player.x,player.z,a,.29)){heading=a;found=true;break;}
 if(!found){life.report('Find a clear, dry patch to call your scooter.');return;}
 stopForAction();player.heading=heading;player.parkedScooter=null;player.riding=true;
 try{if(!sessionStorage.getItem('sunpetal-scooter-tip')){sessionStorage.setItem('sunpetal-scooter-tip','1');life.report('Use the joystick or movement keys to ride. Tap Park to hop off.');}}catch{}
}
scooterButton?.addEventListener('click',toggleScooter);
function requestJump(){
  if(player.cookoutSeat){standUpCookout();return;}
  if(player.riding)return;
  if(!view?.canJump()||current||cooking||menuOpen()||buildMode.active||view.isFarming()||player.jump||!landAvailable())return;
  target=pendingAction=pendingVisit=undefined;
  player.jump={phase:'JumpStart',elapsed:0,height:0,velocity:3.10};sound.play('jump',.47);
}

function updateJump(dt){
  const jump=player.jump;
  if(!jump)return;
  if(!landAvailable()||current||cooking){delete player.jump;return;}
  jump.elapsed+=dt;
  if(jump.phase==='JumpStart'&&jump.elapsed>=.30){
    jump.phase='JumpAir';
    jump.elapsed=0;
  }else if(jump.phase==='JumpAir'){
    const previous=jump.velocity;
    jump.velocity-=10.5*dt;
    jump.height=Math.max(0,jump.height+(previous+jump.velocity)*.5*dt);
    if(jump.height===0&&jump.velocity<0){jump.phase='JumpLand';jump.elapsed=0;sound.play('land',.49);}
  }else if(jump.phase==='JumpLand'&&jump.elapsed>=.36)delete player.jump;
}

function move(now, dt) {
  if(seaFade){player.vx=player.vz=0;return;}
  if(cine){player.vx=player.vz=0;target=pendingAction=pendingVisit=undefined;return;}   // controls are locked during the cutscene
  if (current) {
    const progress = clamp((now-current.started)/current.duration,0,1);
    const p = progress*progress*(3-2*progress);
    player.x = current.x + (current.endX-current.x)*p;
    player.z = current.z + (current.endZ-current.z)*p + Math.sin(p*Math.PI)*1.8;
    player.heading = Math.atan2(current.endX-current.x,current.endZ-current.z);
    if (progress === 1) {
      player.x = current.endX;
      player.z = current.endZ;
      player.vx = 0;
      player.vz = 0;
      const intro = current.intro;
      current = undefined;
      if (intro) advance();
    }
    return;
  }

  let x = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
  let z = Number(keys.has('s') || keys.has('arrowdown')) - Number(keys.has('w') || keys.has('arrowup'));
  let pace = 1;
  const pad = stick.vector();
  if(player.cookoutSeat){if(x||z||pad.active||target)standUpCookout();else{player.vx=player.vz=0;return;}}
  if((x||z||pad.active)&&!cooking)afterCottage=null;   // taking control yourself cancels a trip to the mirror or the stove
  if (pad.active && !cooking) {
    target = pendingAction = pendingVisit = undefined;
    x = pad.x;
    z = pad.z;
  }
  if (target) {
    x = target.x-player.x;
    z = target.z-player.z;
    const remaining = Math.hypot(x,z);
    if (remaining <= (target.precise?.12:.54)) {
      player.x = target.x;
      player.z = target.z;
      player.vx = 0;
      player.vz = 0;
      target = undefined;
      const pending = pendingAction;
      pendingAction = undefined;
      const arrived=pendingVisit;
      pendingVisit=undefined;
      arrived?.();
      if (pending && pending.step === step) {
        if (step !== quests.length || activeQuest().index === pending.index) interact();
      }
      return;
    }
    pace = clamp(remaining/1.55,.18,1);
  } else if (x || z) {
    const heading=view.cameraHeading?.()??0;
    const sin=Math.sin(heading),cos=Math.cos(heading);
    [x,z]=[x*cos+z*sin,z*cos-x*sin];
  }
  const magnitude = Math.hypot(x,z) || 1;
  // A calm stroll: slower than before. Shift or the Burst button still sprints.
  const speed = (player.riding?13.4:player.seaTour&&!landAvailable()?6.0:keys.has('shift') || now < boostUntil ? 9 : 4.2)*pace*(pad.active?Math.min(1,Math.hypot(pad.x,pad.z)):1)*(player.riding?1:life.speedBoost);
  const onIce=player.space==='outdoor'&&(OLD_LAYOUT?iceAt(player.x-seabedFrame.x,player.z-seabedFrame.z):festivalOn()&&onFestivalPond(player.x-seabedFrame.x,player.z-seabedFrame.z));
  const response = 1-Math.exp(-dt*(player.riding ? (x||z ? 5.6 : 8.5) : onIce ? (x||z ? 1.6 : .45) : distance(player,farm)<2.8 ? 15 : x || z ? 9 : 6));
  const compactKeys=COMPACT&&!OLD_LAYOUT&&player.space==='outdoor';
  const sx=compactKeys?compactX.rate(player.x-seabedFrame.x):1,sz=compactKeys?compactZ.rate(player.z-seabedFrame.z):1;
  // Keep the same walking pace in visible metres after squeezing the gaps.
  // Target actions still follow their original direction in logical coordinates.
  const d=target?Math.hypot(x*sx,z*sz)||1:magnitude;
  player.vx += ((target?x:x/sx)/d*speed-player.vx)*response;
  player.vz += ((target?z:z/sz)/d*speed-player.vz)*response;
  const bounds=roomBounds();
  const startX=player.x,startZ=player.z;
  player.x = clamp(player.x+player.vx*dt,bounds.left,bounds.right);
  player.z = clamp(player.z+player.vz*dt,bounds.back,bounds.front);
  // Inside her Player Home: stay on the floors, stairs and unlocked rooms of the interior model; slide along walls.
  const home=player.space==='cottage'&&!inBoutique()?view?.homeInterior?.():null;
  if(home){
    const rx=cottageRoom.x,rz=cottageRoom.z,lv=player.level|0,ok=(x,z)=>home.allowed(x-rx,z-rz,lv).ok;
    if(!ok(player.x,player.z)){
      if(ok(player.x,startZ)){player.z=startZ;player.vz=0;}
      else if(ok(startX,player.z)){player.x=startX;player.vx=0;}
      else{player.x=startX;player.z=startZ;player.vx=0;player.vz=0;}
    }
  }
  if(player.space==='outdoor'&&OLD_LAYOUT)for(const solid of seabedSolidsWorld){
    if(solid.id===buildLot.original&&view.isBuildLotActive())continue;
    const dx=player.x-solid.x,dz=player.z-solid.z,d=Math.hypot(dx,dz);
    if(d<solid.r){const k=solid.r/(d||.001);player.x=solid.x+dx*k;player.z=solid.z+dz*k;const nx=dx/(d||.001),nz=dz/(d||.001),into=player.vx*nx+player.vz*nz;if(into<0){player.vx-=into*nx;player.vz-=into*nz;}}
  }
  if(view.hasOutdoorHearth?.()){const hit=hearthBlocked(player,outdoorCookSite);if(hit){player.x=hit.x;player.z=hit.z;if(hit.axis==='x')player.vx=0;else player.vz=0;}}
  if(player.space==='outdoor'&&view.biomeCookoutBlocked?.(player.x,player.z)){
    if(!view.biomeCookoutBlocked(player.x,startZ)){player.z=startZ;player.vz=0;}
    else if(!view.biomeCookoutBlocked(startX,player.z)){player.x=startX;player.vx=0;}
    else {player.x=startX;player.z=startZ;player.vx=player.vz=0;}
  }
  if(player.space==='outdoor'&&worldBuilder.blocked(player.x,player.z)){
    if(!worldBuilder.blocked(player.x,startZ)){player.z=startZ;player.vz=0;}
    else if(!worldBuilder.blocked(startX,player.z)){player.x=startX;player.vx=0;}
    else{player.x=startX;player.z=startZ;player.vx=player.vz=0;}
  }
  // Cleared map: the Everlasting Bloom's trunk plus the walls, posts, beds and rails of Joyce's Hub V18 (her draft collision proxies).
  if(player.space==='outdoor'&&!OLD_LAYOUT){
    for(const b of (neighborsReady(view?.scene)?SOLIDS_WITH_NEIGHBORS:HUB_WORLD_SOLIDS)){
      const dx=player.x-b.x,dz=player.z-b.z;if(dx*dx+dz*dz>400)continue;
      const lx=dx*b.c-dz*b.s,lz=dx*b.s+dz*b.c,m=.3;
      if(lx>b.x0-m&&lx<b.x1+m&&lz>b.z0-m&&lz<b.z1+m){
        const push=[[lx-(b.x0-m),-1,0],[(b.x1+m)-lx,1,0],[lz-(b.z0-m),0,-1],[(b.z1+m)-lz,0,1]].sort((p,q)=>p[0]-q[0])[0];
        const nlx=push[1]?(push[1]<0?b.x0-m:b.x1+m):lx,nlz=push[2]?(push[2]<0?b.z0-m:b.z1+m):lz;
        player.x=b.x+nlx*b.c+nlz*b.s;player.z=b.z-nlx*b.s+nlz*b.c;
      }
    }
  }
  // Winter Festival: the Solstice Tree, firs and snow friends are round blockers.
  if(player.space==='outdoor'&&!OLD_LAYOUT&&FESTIVAL_ON){
    for(const [cx,cz,r] of festivalCircles()){
      const dx=player.x-(seabedFrame.x+cx),dz=player.z-(seabedFrame.z+cz),d=Math.hypot(dx,dz),m=r+.3;
      if(d<m){const k=m/(d||.001);player.x=seabedFrame.x+cx+dx*k;player.z=seabedFrame.z+cz+dz*k;}
    }
  }
  if(player.space==='outdoor'&&!OLD_LAYOUT){
    const hit=blossomBlock(view?.scene,player.x,player.z)||landscapeBlock(view?.scene,player.x,player.z);
    if(hit){player.x=hit.x;player.z=hit.z;}
  }
  // Cleared map: tree trunks in the wild valley
  if(player.space==='outdoor'&&!OLD_LAYOUT){const p=natureBlock(player.x-seabedFrame.x,player.z-seabedFrame.z);if(p){player.x=p.x+seabedFrame.x;player.z=p.z+seabedFrame.z;}}
  if(player.space==='outdoor'&&!OLD_LAYOUT){const p=orchardBlock(player.x-seabedFrame.x,player.z-seabedFrame.z);if(p){player.x=p.x+seabedFrame.x;player.z=p.z+seabedFrame.z;}}
  if(player.space==='outdoor'&&worldBuilder.blocked(player.x,player.z)){
    if(!worldBuilder.blocked(player.x,startZ)){player.z=startZ;player.vz=0;}
    else if(!worldBuilder.blocked(startX,player.z)){player.x=startX;player.vx=0;}
    else{player.x=startX;player.z=startZ;player.vx=player.vz=0;}
  }
  // Cleared map: the Everlasting Bloom's trunk is the only solid outdoors (the town kit's plaza-centre circle, 6.4 kit units).
  if(player.space==='outdoor'&&!OLD_LAYOUT){const dx=player.x-seabedFrame.x,dz=player.z-seabedFrame.z,d=Math.hypot(dx,dz),r=6.4/2.3+.3;if(d<r){const k=r/(d||.001);player.x=seabedFrame.x+dx*k;player.z=seabedFrame.z+dz*k;}}
  if(player.space==='outdoor'&&OLD_LAYOUT){
    if(!natureGrid||natureCount!==NATURE_SOLIDS.length){natureCount=NATURE_SOLIDS.length;natureGrid=new Map();for(const [x,z,r] of NATURE_SOLIDS){const wx=x+seabedFrame.x,wz=z+seabedFrame.z,key=Math.floor(wx/6)+','+Math.floor(wz/6);(natureGrid.get(key)||natureGrid.set(key,[]).get(key)).push([wx,wz,r]);}}
    const gx=Math.floor(player.x/6),gz=Math.floor(player.z/6);
    for(let i=gx-1;i<=gx+1;i++)for(let j=gz-1;j<=gz+1;j++){const cell=natureGrid.get(i+','+j);if(!cell)continue;for(const [cx,cz,cr] of cell){const dx=player.x-cx,dz=player.z-cz,d=Math.hypot(dx,dz),m=cr+.28;if(d<m){const k=m/(d||.001);player.x=cx+dx*k;player.z=cz+dz*k;}}}
    for(const c of townSolids.circles){const dx=player.x-c.x,dz=player.z-c.z,d=Math.hypot(dx,dz);if(d<c.r+.3){const k=(c.r+.3)/(d||.001);player.x=c.x+dx*k;player.z=c.z+dz*k;}}
    for(const b of townSolids.boxes){
      const dx=player.x-b.x,dz=player.z-b.z,lx=dx*b.c-dz*b.s,lz=dx*b.s+dz*b.c,m=.3;
      if(lx>b.x0-m&&lx<b.x1+m&&lz>b.z0-m&&lz<b.z1+m){
        const push=[[lx-(b.x0-m),-1,0],[(b.x1+m)-lx,1,0],[lz-(b.z0-m),0,-1],[(b.z1+m)-lz,0,1]].sort((p,q)=>p[0]-q[0])[0];
        const nlx=push[1]?(push[1]<0?b.x0-m:b.x1+m):lx,nlz=push[2]?(push[2]<0?b.z0-m:b.z1+m):lz;
        player.x=b.x+nlx*b.c+nlz*b.s;player.z=b.z-nlx*b.s+nlz*b.c;
      }
    }
  }
  if(player.space==='outdoor'&&!OLD_LAYOUT&&beachFixtureBlock(player.x-seabedFrame.x,player.z-seabedFrame.z,startX-seabedFrame.x,startZ-seabedFrame.z)){
    player.x=startX;player.z=startZ;player.vx=player.vz=0;
  }
  // No swimming in the valley: she wades the shallows and the deeper water is a boundary. She only stops if she started on land, so she can never be trapped, and Luma's current is untouched.
  if(player.space==='outdoor'&&!current&&!player.jump&&!seaAllowed(player.x,player.z)&&reefLayout.onPlazaFloor(startX,startZ)&&!reefLayout.onPlazaFloor(player.x,player.z)){
    const endX=player.x,endZ=player.z;
    if(reefLayout.onPlazaFloor(endX,startZ)){player.x=endX;player.z=startZ;player.vz=0;}      // slide along the shore
    else if(reefLayout.onPlazaFloor(startX,endZ)){player.x=startX;player.z=endZ;player.vx=0;}
    else{player.x=startX;player.z=startZ;player.vx=0;player.vz=0;}
    if(now-(window.__edgeToast||0)>7000){
      window.__edgeToast=now;
      const lx=startX-seabedFrame.x,lz=startZ-seabedFrame.z,edge=lx<-120||lx>138||lz<-120;
      life.report(edge?'That is the edge of the valley. Let us head back.':'The water is too deep to wade here.');
    }
  }
  if(player.space==='cottage'&&!decor.active){
    // Walk around walls and furniture: push out of any box we have stepped into.
    const radius=.26;
    for(const box of view.furnitureSolids?.()??[]){
      const minX=box.minX-radius,maxX=box.maxX+radius,minZ=box.minZ-radius,maxZ=box.maxZ+radius;
      if(player.x<=minX||player.x>=maxX||player.z<=minZ||player.z>=maxZ)continue;
      const left=player.x-minX,right=maxX-player.x,back=player.z-minZ,front=maxZ-player.z;
      const least=Math.min(left,right,back,front);
      if(least===left){player.x=minX;if(player.vx>0)player.vx=0;}
      else if(least===right){player.x=maxX;if(player.vx<0)player.vx=0;}
      else if(least===back){player.z=minZ;if(player.vz>0)player.vz=0;}
      else{player.z=maxZ;if(player.vz<0)player.vz=0;}
    }
  }
  const level=player.level|0;
  if(player.space==='outdoor'&&view.buildLotBlocked(player.x,player.z,level)&&!view.buildLotBlocked(startX,startZ,level)){
    if(!view.buildLotBlocked(startX,player.z,level)){player.x=startX;player.vx=0;}
    else if(!view.buildLotBlocked(player.x,startZ,level)){player.z=startZ;player.vz=0;}
    else{player.x=startX;player.z=startZ;player.vx=player.vz=0;}
  }
  // Rivers, lakes and the sea are swum, not walls.
  if(player.space!=='cottage'&&reefLayout.farmHome){
    // The home is solid: slide around it instead of walking through.
    const fh=reefLayout.farmHome,dx=player.x-fh.x,dz=player.z-fh.z,d=Math.hypot(dx,dz);
    if(d<fh.radius){const k=fh.radius/(d||.001);player.x=fh.x+dx*k;player.z=fh.z+dz*k;}
  }
  if(player.riding&&Math.hypot(player.x-startX,player.z-startZ)>.001){
    const yaw=Math.atan2(player.vx,player.vz);
    // Keep the bike's nose and tail on ground, without changing the walking or swimming rules.
    if(!clearRideSpot(player.x,player.z,yaw,.28,false)){
      player.x=startX;player.z=startZ;player.vx=player.vz=0;
      // Allow turning on the spot when a steady rider approaches an obstacle.
      for(const a of [yaw,yaw+.40,yaw-.40])if(clearRideSpot(startX,startZ,a,.27,false)){player.heading=a;break;}
    }
  }
  if(player.seaTour){
    if(!seaAllowed(player.x,player.z)&&!landAvailable()){player.x=startX;player.z=startZ;player.vx=player.vz=0;}
    else if(!landAvailable()){
      seaWet=true;
      if(now>=seaWait){
        const to=offshoreCrossing(localSea(startX,startZ),localSea(),player.vx,player.vz);
        if(to&&!reefLayout.onPlazaFloor(seabedFrame.x+to.x,seabedFrame.z+to.z)){
          setSeaMist??=makeSeaMist();
          seaFade={at:now,ms:matchMedia('(prefers-reduced-motion: reduce)').matches?420:930,to,jumped:false};
          player.vx=player.vz=0;target=pendingAction=pendingVisit=undefined;
        }
      }
    }else if(seaWet||!coastalSwimBand(player.x-seabedFrame.x,player.z-seabedFrame.z))leaveSeaLoop();
  }
  if (Math.hypot(player.vx,player.vz) > .25) {
    const heading = Math.atan2(player.vx*sx,player.vz*sz);
    const difference = Math.atan2(Math.sin(heading-player.heading),Math.cos(heading-player.heading));
    player.heading += difference*(1-Math.exp(-dt*12));
  }
}

let nextSoundScene=0;
function frame(now) {
  if(!view)return;
  if(seaFade)tickSeaLoop(now);
  const dt = Math.min(.05,(now-(last||now))/1000);
  if(player.cookoutSeat&&(!view.canPicnicSit?.(player)||(cookoutPeer()?.cookoutSeat===player.cookoutSeat.id&&storyFlag('coopSlot')===1)))standUpCookout();
  player.cookoutMethod=outdoorStoveLive()&&selectedCookout?cookFx.method:null;
  last = now;
  if(stoveLive()){if(!stoveFaced){stoveFaced=true;faceStove();}}else{stoveFaced=false;stoveSlide=null;}
  if(outdoorStoveLive())document.body.dataset.cookingOutdoors='true';
  else delete document.body.dataset.cookingOutdoors;
  if(stoveSlide){const k=Math.min(1,(now-stoveSlide.t)/450),e=k*k*(3-2*k);player.x=stoveSlide.x+(cookingPoint.x-stoveSlide.x)*e;player.z=stoveSlide.z+(cookingPoint.z-stoveSlide.z)*e;player.heading=Math.atan2(kitchen.x-player.x,kitchen.z+.16-player.z);if(k>=1)stoveSlide=null;}
  const walkAudio=!player.riding&&!cooking&&!current&&!stoveSlide&&!player.jump&&!menuOpen()&&(!buildMode.active||buildMode.walking)&&!view.isFarming()&&landAvailable();
  const prevX=player.x,prevZ=player.z,prevSpace=player.space;
  if(cooking)updateCooking(now);
  else if(!menuOpen()&&(!buildMode.active||buildMode.walking)&&!view.isFarming())move(now,dt);
  sound.step(walkAudio&&prevSpace===player.space?Math.hypot(player.x-prevX,player.z-prevZ):0,
    player.space==='cottage'||stoneAt(player.x-seabedFrame.x,player.z-seabedFrame.z));
  if(!menuOpen()&&!buildMode.active)updateJump(dt);
  else view.cancelFarm();
  if(player.space!=='cottage')player.space=!player.forestVisit&&onFarmIsland(player)?'farm':'outdoor';
  trackPlace();ensureYard();ensureBloom();if(!cine&&!storyFlag('arrivalSeen')&&storyFlag('prologueDone')&&player.space==='outdoor'&&player.x<-60&&!menuOpen()&&!document.querySelector('dialog[open],.sv-pro'))playArrival();ensureKeepsakes();keepsakes?.update(dt,player);ensureTeachers();for(const n of teacherNpcs)n?.update(dt,player.x,player.z);ensureFinale();updateAfterglow(dt);finaleFx?.update(performance.now()/1000,fxLevels);maybeOfferFinale();evening?.update(dt,player);bloom?.update(dt);coop.update(dt,player);
  decor.sync();
  if(now>=nextSoundScene){
    nextSoundScene=now+160;
    const outside=player.space==='outdoor'&&player.x<4;
    const night=document.getElementById('sky-pilot-night')?.getAttribute('aria-pressed')==='true';
    sound.ambience({night,outside,blocked:!!cine||document.body.classList.contains('title-open')||!!document.querySelector('.sv-pro'),
      fountain:Math.hypot(player.x-seabedFrame.x+35,player.z-seabedFrame.z-19),
      hearth:Math.min(outdoorCookSite?Math.hypot(player.x-outdoorCookSite.x,player.z-outdoorCookSite.z):Infinity,view.closestBiomeCookout?.(player)??Infinity)});
  }
  const wallTime=Date.now();
  life.tick(wallTime);
  const quest = activeQuest();
  const bedTarget=target?.farmBed;
  const nearbyBed=life.inGarden()?life.closestBed():-1;
  const plotAction=life.inGarden()?life.worldBedAction(nearbyBed,wallTime):null;
  const label = current ? 'Riding current…' : pendingAction ? 'Swimming to marker…'
    : bedTarget!==undefined ? 'Swimming to bed…'
    : plotAction ? plotAction.label
    : inBoutique() ? 'Browse the Boutique'
    : player.space==='cottage' ? mirrorNearby()?'Change character':'Cook at stove'
    : quest ? (distance(player,quest)<=1.5 ? quest.action : 'Go to quest marker') : 'Quest complete';
  if (action.textContent !== label) action.textContent = label;
  action.disabled = !quest || Boolean(current) || bedTarget!==undefined || Boolean(plotAction?.disabled);
  const canTravel = (player.space!=='outdoor'||step>=2) && !current;
  travelButton.disabled = !canTravel;
  farmAccess.hidden=player.space==='farm';
  farmAccess.disabled=Boolean(current);
  villageGo.hidden=player.space==='cottage'||(player.space==='outdoor'&&player.x<-69);villageGo.disabled=Boolean(current);
  buildButton.hidden=player.space==='cottage';
  buildButton.disabled=Boolean(current||cooking);
  document.querySelector('#life-open').disabled=Boolean(current);
  if(scooterButton){
    scooterButton.hidden=OLD_LAYOUT||player.space!=='outdoor'||menuOpen()||buildMode.active||Boolean(current||cooking||player.seaTour);
    scooterButton.disabled=scooterPending||!!player.jump||view.isFarming();
    const label=player.riding?'Park':scooterPending?'Calling…':'Scooter';
    if(scooterButton.lastElementChild.textContent!==label)scooterButton.lastElementChild.textContent=label;
    if(scooterButton.getAttribute('aria-label')!==label)scooterButton.setAttribute('aria-label',label);
    document.body.toggleAttribute('data-riding-scooter',!!player.riding);
  }
  jumpButton.disabled=player.riding||!view.canJump()||!!(current||cooking||player.jump||view.isFarming())||!landAvailable();
  emoteButton.disabled=player.riding||!view||!!(current||cooking||player.jump||view.isFarming());
  if(emoteButton.disabled)emotePanel.hidden=true;
  const travelLabel = inBoutique()?'Leave Boutique':player.space==='cottage'?'Leave cottage':player.space==='farm'?'Return to the Plaza'
    :current?'Traveling…':player.x<4.5?(mermaidOpen()?'Travel to Moonlace':'Moonlace opens at level '+mermaidLevel()):'Return to Sunpetal';
  if (travelButton.textContent !== travelLabel) travelButton.textContent = travelLabel;
  travelButton.style.display=(player.space==='outdoor'&&!current&&window.innerWidth<720)?'none':'';
  // Doors open by themselves: step up to one and it swings open, then she goes inside.
  {
    const doors=[{p:cottageDoor,spaces:['outdoor','farm'],r:1.15,run:openCottage},{p:boutiqueDoor,spaces:['outdoor'],r:1.3,run:openBoutique}];
    const near=doors.find(d=>d.spaces.includes(player.space)&&distance(player,d.p)<d.r);
    if(!near&&!doorBusy&&!doors.some(d=>d.spaces.includes(player.space)&&distance(player,d.p)<d.r+.9))doorArmed=true;
    // Only walk in on purpose: she has to be heading toward the door (or have tapped it), and a jump past the door never counts.
    const toward=near&&(()=>{const dx=near.p.x-player.x,dz=near.p.z-player.z,L=Math.hypot(dx,dz)||1,sp=Math.hypot(player.vx,player.vz);return sp>.3&&(player.vx*dx+player.vz*dz)/(sp*L)>.5;})();
    const tapped=near&&target&&Math.hypot((target.x??1e9)-near.p.x,(target.z??1e9)-near.p.z)<1.8;
    if(near&&(toward||tapped)&&!player.riding&&!player.jump&&doorArmed&&!doorBusy&&!current&&!cooking&&!buildMode.active){
      doorBusy=true;keys.clear();target=pendingAction=pendingVisit=undefined;
      view.swingDoor?.(near.p.x,near.p.z,true);
      setTimeout(()=>{near.run();view.swingDoor?.(near.p.x,near.p.z,false);doorBusy=false;},520);
    }
    view.updateDoors?.(dt);
  }
  const here=nearbyAreaAction(wallTime);
  areaAction.hidden=!here;
  areaAction.disabled=Boolean(here?.disabled);
  const townieTalk=here?.townieTalk??null;
  showActionPrompt(areaAction,here?.label??'',Boolean(townieTalk));
  const shownTownie=townieTalk&&!document.body.matches('.title-open,.decorating,[data-cooking],[data-cooking-outdoors]')&&!document.querySelector('dialog[open],.world-build[open],.cook:not([hidden])')?townieTalk:null;
  if(shownTownie!==activeTownieTalk){
    activeTownieTalk?.setTalkPromptVisible(false);
    shownTownie?.setTalkPromptVisible(true);
    activeTownieTalk=shownTownie;
  }
  const region = player.space==='farm'?'Pearl Reef Sanctuary':inBoutique()?'Rosewood Boutique':player.space==='cottage'?'Sunpetal Cottage'
    :!OLD_LAYOUT?areaName(player.x-seabedFrame.x,player.z-seabedFrame.z)
    :player.x < -69 ? 'Homes Village' :player.x < 4 ? 'Sunpetal Plaza' : player.x > 8 ? (player.z < -3.3 ? 'Glassfin Grotto' : 'Moonlace Reef') : 'Luma’s Current';
  if (location.textContent !== region) location.textContent = region;
  document.body.dataset.questStep = String(step);
  document.body.dataset.fountainSpot = String(display);
  document.body.dataset.traveling = String(Boolean(current));
  document.body.dataset.playerX = player.x.toFixed(2);
  document.body.dataset.playerZ = player.z.toFixed(2);
  document.body.dataset.space=player.space;
  document.body.dataset.jump=player.jump?.phase??'';
  document.body.dataset.farming=String(!!view.isFarming());
  try {
    const lumaWork=OLD_LAYOUT&&player.space!=='cottage'&&player.x<-78.5?life.lumaWork(wallTime):undefined;   // old map farm only
    worldBuilder.update(dt);
    view.render({ player, quest:player.space==='outdoor'?quest:null, step, dt, time: now/1000, display,
      current: Boolean(current), cooking:Boolean(cooking)||stoveLive(), outdoorCooking:outdoorStoveLive(), outdoorCookMethod:cookFx.method,outdoorCookoutId:selectedCookout,placedCookout,peerCookoutId:cookoutPeer()?.cookoutMethod?cookoutPeer()?.cookoutStation:null,peerCookoutMethod:cookoutPeer()?.cookoutMethod, outdoorServe:cookFx.station==='outdoor-hearth'&&Boolean(cookFx.serve), reduceMotion, crops:life.crops,style:lifeState.style,lumaWork,lumaGuide:Boolean(storyFlag('prologueDone')&&!storyFlag('caretakerMet')),farmBed:bedTarget??nearbyBed,farmTargets:life.targetBeds(),tableDishes:lifeState.tableDishes });
  } catch(error) {
    console.error(error);
    stopReef();
    showStartupError('The 3D view could not draw the reef.');
    return;
  }
  if(!view)return;
  if(firstFrame){
    firstFrame=false;
    document.dispatchEvent(new Event('sunpetal-ready'));
  }
  frameRequest=requestAnimationFrame(frame);
}

function selectWorldPoint(event){
  if(decor.active){decor.tap(event);return;}
  if (current || cooking || menuOpen() || view.isFarming() || player.jump) return;
  if(player.cookoutSeat)standUpCookout();
  if(player.riding){
    const point=view.pick(event.clientX,event.clientY);
    if(point&&reefLayout.onPlazaFloor(point.x,point.z)&&!rideSolid(point.x,point.z)){
      pendingAction=pendingVisit=undefined;
      target={x:point.x,z:point.z};
    }
    return;
  }
  const farmBed=view.pickFarmBed?.(event.clientX,event.clientY)??-1;
  if(farmBed>=0){
    target=pendingAction=pendingVisit=undefined;
    life.useBed(farmBed);
    return;
  }
  if(player.space==='cottage'&&!inBoutique()){
    if(view.hitsWardrobe?.(event.clientX,event.clientY)){life.visitWardrobe();return;}
    if(view.hitsKitchen?.(event.clientX,event.clientY)){goToCottagePoint(cookingPoint,()=>life.cooking.open({station:'home'}));return;}
  }
  const biomeHit=view.hitsBiomeCookout?.(event.clientX,event.clientY,player);
  if(biomeHit){openBiomeCookout(biomeHit.s);return;}
  if(player.space==='outdoor'&&view.hitsOutdoorHearth?.(event.clientX,event.clientY)){openOutdoorHearth();return;}
  if(player.space==='outdoor'&&view.hitsMoonlacePearl?.(event.clientX,event.clientY)){
    life.findPearl();
    return;
  }
  const point = view.pick(event.clientX,event.clientY);
  if (!point) return;
  if(player.space==='cottage'&&!inBoutique()&&distance(point,kitchen)<1.05){goToCottagePoint(cookingPoint,()=>life.cooking.open({station:'home'}));return;}
  if((player.space==='outdoor'||player.space==='farm')&&distance(point,cottageDoor)<1.1){walkTo(cottageDoor,openCottage);return;}
  if(player.space==='outdoor'&&distance(point,boutiqueDoor)<1.3){walkTo(boutiqueDoor,openBoutique);return;}
  if(player.space==='outdoor'&&distance(point,farmDock)<.82){walkTo(farmDock,openFarm);return;}
  if (player.space==='outdoor'&&step === quests.length) {
    const nearest = displaySpots.findIndex(spot => distance(spot,point) < 1.2 && spot !== displaySpots[display]);
    if (nearest >= 0) { chooseSpot(nearest); return; }
  }
  const bounds=roomBounds();
  target = { x:clamp(point.x,bounds.left,bounds.right),z:clamp(point.z,bounds.back,bounds.front) };
  pendingAction = undefined;
  pendingVisit = undefined;
}

const cameraKeys={
  '+':()=>view.zoomCamera(.83),'=':()=>view.zoomCamera(.83),'-':()=>view.zoomCamera(1/.83),
  '[':()=>view.rotateCamera(-Math.PI/8),']':()=>view.rotateCamera(Math.PI/8),
  '0':()=>view.resetCamera()
};
const pointers=new Map();
let cameraGesture=false;
window.addEventListener('keydown', event => {
  if (!view || cooking || menuOpen() || (buildMode.active&&!buildMode.walking) || event.ctrlKey || event.metaKey || event.altKey) return;
  if(event.target.closest?.('#sound-settings'))return;
  const key = event.key.toLowerCase();
  if(key==='escape'&&view.isFarming()){view.cancelFarm();return;}
  if(key===' '){event.preventDefault();if(!event.repeat)requestJump();return;}
  if (directions.has(key)) {
    event.preventDefault();
    keys.add(key);
    if (key !== 'shift') {
      target = undefined;
      pendingAction = undefined;
      pendingVisit = undefined;
    }
  }
  if (key === 'v' && !event.repeat) toggleScooter();
  if (key === 'e' && !event.repeat) interact();
  if (key === 't' && !event.repeat) travel();
  if (key === 'l' && !event.repeat && !current) life.show();
  if (Object.hasOwn(cameraKeys,key)) {
    event.preventDefault();
    cameraKeys[key]();
  }
});
window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
window.addEventListener('pagehide',event=>{if(!event.persisted)stopReef();});
function bindCanvas(canvas) {
  canvas.addEventListener('webglcontextlost',()=>{
    if(canvas!==document.querySelector('#world')||!view)return;
    stopReef();
    showStartupError('The 3D graphics stopped. You can retry with simpler graphics.');
  });
  function pinchSpan(){
    const [first,second]=pointers.values();
    return Math.hypot(first.x-second.x,first.y-second.y);
  }
  canvas.addEventListener('pointerdown',event=>{
    if(!view||cooking||(menuOpen()&&!decor.active)||event.button!==0||pointers.size>=2) return;
    if(!pointers.size) cameraGesture=false;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(pointers.size===2) cameraGesture=true;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    const point=pointers.get(event.pointerId);
    if(!point||cooking) return;
    const dx=event.clientX-point.x,dy=event.clientY-point.y;
    if(pointers.size===2){
      const before=pinchSpan();
      point.x=event.clientX;point.y=event.clientY;
      const after=pinchSpan();
      if(before>10&&after>10) view.zoomCamera(before/after);
      return;
    }
    if(!cameraGesture&&Math.hypot(dx,dy)<(event.pointerType==='touch'?8:5)) return;
    cameraGesture=true;
    canvas.classList.add('orbiting');
    view.rotateCamera(-dx*.007,dy*.005);
    point.x=event.clientX;point.y=event.clientY;
  });
  function endPointer(event,select){
    const point=pointers.get(event.pointerId);
    if(!point) return;
    pointers.delete(event.pointerId);
    if(!pointers.size) canvas.classList.remove('orbiting');
    if(select&&!cameraGesture&&Math.hypot(event.clientX-point.x,event.clientY-point.y)<9) selectWorldPoint(event);
  }
  canvas.addEventListener('pointerup',event=>endPointer(event,true));
  canvas.addEventListener('pointercancel',event=>endPointer(event,false));
  canvas.addEventListener('lostpointercapture',event=>endPointer(event,false));
  canvas.addEventListener('wheel',event=>{
    if(!view||cooking||(menuOpen()&&!decor.active)||event.ctrlKey||event.metaKey) return;
    event.preventDefault();
    const unit=event.deltaMode===1?16:event.deltaMode===2?canvas.clientHeight:1;
    view.zoomCamera(Math.exp(clamp(event.deltaY*unit*.00165,-1,1)));
  },{passive:false});
}
window.addEventListener('blur', () => {
  view?.cancelFarm();
  keys.clear(); target = undefined; pendingAction = undefined; pendingVisit = undefined;
  pointers.clear();
  canvas.classList.remove('orbiting');
});
const jumpButton=document.querySelector('#jump');
jumpButton.addEventListener('click',requestJump);
const emoteButton=document.querySelector('#emote-open');
const emotePanel=document.querySelector('#emote-panel');
const emoteList=[
  ['Dance','Dance','💃'],['Hip Hop','Hip_Hop_Dance_1','🎤'],['Party','All_Night_Dance','🪩'],['Strut','Confident_Strut','✨'],['Admire','Mirror_Viewing','🪞'],
  ['Wave','Big_Wave_Hello','👋'],['Hello','Wave_One_Hand','🙋'],['Hop','Hop','🐰'],['Sit','Sit_Cross_Legged','🧘'],['Grump','Angry_Stomp','😤']
];
for(const [label,clip,icon] of emoteList){
  const button=document.createElement('button');
  button.type='button';button.role='menuitem';
  button.innerHTML='<span>'+icon+'</span>'+label;
  button.addEventListener('click',()=>{emotePanel.hidden=true;view?.playEmote(clip);});
  emotePanel.append(button);
}
emoteButton.addEventListener('click',()=>{
  if(!view||current||cooking||menuOpen()||buildMode.active||view.isFarming()||player.jump)return;
  emotePanel.hidden=!emotePanel.hidden;
});
const fade=document.createElement('div');
fade.style.cssText='position:fixed;inset:0;background:#0b1226;opacity:0;pointer-events:none;transition:opacity .35s ease;z-index:40';
document.body.append(fade);
function rideBus(stop){
  sound.play('bus_bell',.62);
  fade.style.opacity='1';
  setTimeout(()=>{
    const a=busArrival(stop);
    changeSpace('outdoor',{x:a.x,z:a.z},a.heading);
    setTimeout(()=>{fade.style.opacity='0';},250);
  },380);
}
worldMap=createWorldMap({getPlayer:()=>player,walkTo:point=>walkTo(point),canWalk:()=>!current&&!cooking&&!buildMode.active,onBus:rideBus});
document.querySelector('#map-open').addEventListener('click',()=>worldMap.toggle());
addEventListener('keydown',event=>{
  if(event.key.toLowerCase()==='m'&&!event.repeat&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!buildMode.active&&!event.target.closest?.('input,textarea')&&!guide.open&&!life.panel.open&&!decor.active)worldMap.toggle();
});
addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!emotePanel.hidden)emotePanel.hidden=true;
  else if(event.key.toLowerCase()==='g'&&!event.repeat&&!menuOpen()&&!buildMode.active&&!event.target.closest?.('input,textarea')){emoteButton.click();}
});

action.addEventListener('click',interact);
travelButton.addEventListener('click',travel);
areaAction.addEventListener('click',()=>{if(!menuOpen())nearbyAreaAction()?.run?.();});
villageGo.addEventListener('click',()=>{
  if(current||menuOpen()||player.space==='cottage')return;
  player.forestVisit=true;
  changeSpace('outdoor',{x:-81,z:8.4},Math.PI);
});
farmAccess.addEventListener('click',()=>{if(current||menuOpen()||player.space==='farm')return;player.forestVisit=false;changeSpace('farm',farmIsland.arrival,-Math.PI/2);});
for (const button of spotButtons) button.addEventListener('click', () => chooseSpot(Number(button.dataset.fountainSpot)));
document.querySelector('#burst').addEventListener('click', () => { if(!cooking){boostUntil=performance.now()+1200;sound.play('burst',.56);} });
document.querySelector('#help').addEventListener('click', () => { if(!cooking){keys.clear();guide.showModal();} });

export function stopReef() {
  if(player.riding)parkScooter(false);
  if(scooterButton)scooterButton.hidden=true;
  sound.stop();
  if(frameRequest!==undefined)cancelAnimationFrame(frameRequest);
  frameRequest=undefined;
  const previous=view;
  view=undefined;
  keys.clear();
  pointers.clear();
  target=pendingAction=pendingVisit=current=cooking=undefined;
  delete document.body.dataset.cooking;
  player.vx=player.vz=0;
  boostUntil=last=0;
  if(guide.open)guide.close();
  if(life.panel.open)life.panel.close();
  previous?.cancelFarm();
  delete player.jump;
  previous?.dispose?.();
}

export function startReef({safeMode=false}={}) {
  stopReef();
  if(hasStarted){
    const fresh=canvas.cloneNode(false);
    fresh.classList.remove('orbiting');
    canvas.replaceWith(fresh);
    canvas=fresh;
  }
  hasStarted=true;
  const quality=safeMode?'low':lifeState.quality;
  try {
    // The mirror remembers which character you picked; otherwise you keep the look you had.
    let picked=null;try{picked=localStorage.getItem('sunpetal-model-v1');}catch{}
    const testAvatar=new URLSearchParams(window.location.search).get('avatarTest')==='on';
    const known=outfits.some(o=>o.id===picked);
    const startModel=known?picked:testAvatar?'Sunpetal_Rigged_Base_Skirt_V1':lifeState.outfit;
    window.sunpetalModel=startModel;
    view=createReef(canvas,{...reefLayout,buildTerrainAt:(x,z)=>Math.max(fishWaterAt(x-seabedFrame.x,z-seabedFrame.z)?.y??-99,terrainForBuild(x-seabedFrame.x,z-seabedFrame.z)),worldBuildBlocked:(x,z,r)=>worldBuilder.blocked(x,z,r),quality,simpleGraphics:safeMode,playerOutfit:startModel,fallbackPlayerOutfit:lifeState.outfit});
    showLook();
  } catch(error) {
    console.error(error);
    showStartupError(safeMode?'3D graphics are still unavailable here. You can try the illustrated reef.'
      :'The 3D graphics could not start in this window.');
    return;
  }
  lifeState.quality=quality;
  view.setFurniture?.(life.home,life.selected);
  document.querySelector('#low-graphics').checked=quality==='low';
  if(openFarmOnStart){
    openFarmOnStart=false;
    // The game opens in the Homes Village; ?area=farm still opens the farm island.
    if(new URLSearchParams(window.location.search).get('area')==='farm')changeSpace('farm',farmIsland.arrival,-Math.PI/2);
    else{
      // Open at home: on the path just outside your own front door. The village entrance is only the fallback.
      player.forestVisit=true;
      const home=ownedBuildLot();
      if(home){view.setBuildHome(home);changeSpace('outdoor',buildArrival(),buildLot.toward>0?Math.PI:0);}
      else changeSpace('outdoor',{x:-78,z:8.4},Math.PI);
    }
  }
  if(new URLSearchParams(window.location.search).get('area')==='plaza')changeSpace('outdoor',reefLayout.travelLandings.home,.9);
  if(new URLSearchParams(window.location.search).get('area')==='cottage')changeSpace('cottage',cottageRoom.arrival,Math.PI);
  if(new URLSearchParams(window.location.search).get('area')==='boutique')changeSpace('cottage',boutiqueRoom.arrival,Math.PI,'boutique');
  bindCanvas(canvas);
  updateQuest();
  firstFrame=true;
  frameRequest=requestAnimationFrame(frame);
}



