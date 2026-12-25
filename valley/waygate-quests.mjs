// Profile-scoped, additive quest state. Relics are keepsakes, never pantry or merchant inventory.
import {SHARED_LOOKS} from './player-look-data.mjs';
import {RECIPE_BY_ID} from '../reef-cook-data.js';
export const WAYGATE_KEY='sunpetal-waygate-quests-v1';
const JOURNEY_KEY='sunpetal-connected-journey-v1';
const herbs=['mint','rosemary','lavender','chamomile'],mushrooms=['chanterelle','oyster'];
const crops=['tomato','potato','carrot','wheat','corn','pumpkin'];
const fruit=['apple','peach','pear','orange','cherry'];
const allRecipes=Object.keys(RECIPE_BY_ID);
const warmMeals=Object.values(RECIPE_BY_ID).filter(r=>r.method!=='board'&&r.id!=='lavenderLemonade'&&r.id!=='moonlaceTea').map(r=>r.id);
const o=(id,label,action,region,count=1,items=null)=>({id,label,action,region,count,...(items?{items}: {})});
const q=(id,dest,relic,relicId,npc,npcName,npcRegion,prerequisite,clueRegion,clue,story,objectives)=>({id,destination:id,destinationName:dest,relic,relicId,npc,npcName,npcRegion,prerequisite,clueRegion,clue,story,objectives});
export const WAYGATE_QUESTS=Object.freeze([
 q('meadow','Sunpetal Meadow','Sunpetal Monolith','sunpetal-charm','daisy','Daisy','village','village','village','A sunflower carved into an ancient golden stone waits near the Everlasting Bloom, where the first village roots took hold.','Welcome home, dear. Step inside the home you chose, and I will tell you how the first garden came to be.',[o('home','Enter your personal home','home','village')]),
 q('forest','Forest Path','Whisperleaf','whisperleaf','sunny','Sunny','meadow','meadow','meadow','Look around Clover Corner and Blossom Grove for the green glow of an ancient carved acorn.','Would you help me grow a seed collection? Plant, water and harvest a crop in the meadow.',[o('plant','Plant a seed','plant','meadow',1,crops),o('water','Water a crop','water','meadow',1,crops),o('harvest','Harvest a ripe crop','harvest','meadow',1,crops)]),
 q('beach','Beach & Sea','Tideheart','tideheart','willa','Willa','village','meadow','meadow','The memory of my first seaside picnic is tucked beside the Tea Picnic in the Meadow.','Gather a couple of herbs in the meadow and cook a meal for our coastal picnic.',[o('herbs','Gather herbs twice','gather','meadow',2,herbs),o('meal','Prepare a meal at the Meadow picnic cookout or village bakery','cook',['meadow','village'],1,allRecipes)]),
 q('marsh','Willowfen Marsh','Moonlily','moonlily','thorn','Thorn','forest','forest','forest','An old Moonlily glimmers near the Ancient Grove, beside the forest path.','The forest trails are long. Could you gather herbs and mushrooms while I rest?', [o('herbs','Gather woodland herbs twice','gather','forest',2,herbs),o('mushrooms','Gather woodland mushrooms twice','gather','forest',2,mushrooms)]),
 q('hills','East Hills','Windrose Compass','windrose-compass','iona','Iona','village','marsh','marsh','Find a compass glimmer near the Lily Pond bank, on dry ground.','My botanical notebook needs a few drawings. Gather pond plants and herbs in Willowfen for me.',[o('pond','Gather cattails or water lilies twice','gather','marsh',2,['cattail','waterlily']),o('herbs','Gather marsh herbs twice','gather','marsh',2,herbs)]),
 q('desert','Sunstone Desert','Dawnshard','dawnshard','clara','Clara','village','hills','hills','An old travel note points to the shard at the Blossom Lake overlook.','Could you gather fresh orchard fruit? I will consult my old travel notes for the way beyond the hills.',[o('fruit','Gather orchard fruit three times','gather','hills',3,fruit)]),
 q('mountain','Snowy Mountain','Frostheart','frostheart','farah','Farah','desert','desert','desert','A cool glimmer waits by the Shade Pavilion and sandstone trail.','Help me map a safe route through the sand. Gather sandstone and an amber sunstone from the surface.',[o('stone','Gather sandstone twice','gather','desert',2,['sandstone']),o('sunstone','Gather an amber sunstone','gather','desert',1,['sunstone'])]),
 q('festival','Winter Festival','Wishbell','wishbell','isolde','Isolde','mountain','mountain','mountain','Listen near the safe trail approaching Crystal Ridge for the tiny chime.','A warm meal at the Snow Hearth and a frost crystal will help us prepare for the winter festival.',[o('meal','Cook a warm meal at the Snow Hearth','cook','mountain',1,warmMeals),o('frost','Gather a frost crystal','gather','mountain',1,['frostcrystal'])])
]);
const byId=new Map(WAYGATE_QUESTS.map(q=>[q.id,q]));
const validProfile=p=>p==='joy'||p==='taylor';
const stages=new Set(['accepted','return','clue','relic','complete']);
const object=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const parse=(storage,key)=>{try{return object(JSON.parse(storage?.getItem(key)||'{}'))}catch{return {}}};
const bounded=(n,max)=>Number.isSafeInteger(n)&&n>=0?Math.min(n,max):0;
const homeVisited=(who,storage)=>Number(parse(storage,JOURNEY_KEY)[who]?.progress?.home)>=1;
export function readGateState(who,storage=globalThis.localStorage){
 const raw=validProfile(who)?object(parse(storage,WAYGATE_KEY)[who]):{};
 const state={v:1,quests:{},unlocked:['village'],keepsakes:[],finale:'locked',seen:Array.isArray(raw.seen)?raw.seen.filter(x=>typeof x==='string').slice(-256):[]};
 for(const q of WAYGATE_QUESTS){
  const source=object(raw.quests?.[q.id]),progress={};
  for(const objective of q.objectives)progress[objective.id]=bounded(source.progress?.[objective.id],objective.count);
  let stage=stages.has(source.stage)?source.stage:null;
  if(!stage)stage=state.unlocked.includes(q.prerequisite)?'available':'locked';
  if(stage==='accepted'||stage==='return'){
   if(q.id==='meadow'&&homeVisited(who,storage))progress.home=1;
   if(q.id==='forest'){const rows=parse(storage,'sunpetal-connected-farming-v1').profiles?.[who]?.regions?.meadow;if(Array.isArray(rows)){if(rows.some(h=>crops.includes(h?.crop)))progress.plant=1;if(rows.some(h=>crops.includes(h?.crop)&&Number(h.watered)>0))progress.water=1;}}
   stage=q.objectives.every(o=>progress[o.id]>=o.count)?'return':'accepted';
  }
  state.quests[q.id]={stage,progress};
  if(stage==='complete')state.unlocked.push(q.id);
  if(stage==='relic'||stage==='complete')state.keepsakes.push(q.relicId);
 }
 state.finale=state.unlocked.length===WAYGATE_QUESTS.length+1?(raw.finale==='complete'?'complete':'ready'):'locked';
 return state;
}
function write(who,state,storage){
 if(!validProfile(who))return false;
 // Only mutate this profile. Keep all unknown profile/record fields intact for future migrations.
 try{const all=parse(storage,WAYGATE_KEY);all[who]={...object(all[who]),v:1,quests:{...state.quests},seen:state.seen,finale:state.finale};storage.setItem(WAYGATE_KEY,JSON.stringify(all));return true}catch{return false}
}
function view(q,state){
 const {stage,progress}=state.quests[q.id];
 let text='';
 switch(stage){
 case 'locked':text='Open '+(byId.get(q.prerequisite)?.destinationName??'the village')+' first.';break;
 case 'available':text='Speak with '+q.npcName+' in '+(byId.get(q.npcRegion)?.destinationName??'Sunpetal Village')+'.';break;
 case 'accepted':text=q.objectives.filter(o=>progress[o.id]<o.count).map(o=>o.label+' ('+progress[o.id]+'/'+o.count+')').join(' · ');break;
 case 'return':text='Return to '+q.npcName+' in '+(byId.get(q.npcRegion)?.destinationName??'Sunpetal Village')+'.';break;
 case 'clue':text=q.clue;break;
 case 'relic':text='Bring the '+q.relic+' to the magical arrival gate in Sunpetal Village.';break;
 case 'complete':text=q.destinationName+' is open. '+q.relic+' remains in your protected keepsakes.';break;
 }
 return {...q,stage,progress,nextObjective:text,available:stage==='available'};
}
export function questView(id,who,storage=globalThis.localStorage){const q=byId.get(id);return q?view(q,readGateState(who,storage)):null}
export function nextObjective(id,who,storage=globalThis.localStorage){return questView(id,who,storage)?.nextObjective??''}
export function questsForNPC(npc,region,who,storage=globalThis.localStorage){const state=readGateState(who,storage);return WAYGATE_QUESTS.filter(q=>q.npc===npc&&q.npcRegion===region).map(q=>view(q,state))}
const failure=(reason,state)=>({ok:false,reason,state});
const success=(id,who,storage)=>{const state=readGateState(who,storage);return {ok:true,state,quest:id?view(byId.get(id),state):undefined}};
export function acceptQuest(id,npc,region,who,storage=globalThis.localStorage){
 const state=readGateState(who,storage),q=byId.get(id);
 if(!validProfile(who)||!q||q.npc!==npc||q.npcRegion!==region||state.quests[id].stage!=='available'||!state.unlocked.includes(region))return failure('This request is not available here.',state);
 state.quests[id].stage='accepted';if(id==='meadow'&&homeVisited(who,storage)){state.quests[id].progress.home=1;state.quests[id].stage='return'}
 return write(who,state,storage)?success(id,who,storage):failure('Could not save this request.',state);
}
export function recordGateEvent(details,who,storage=globalThis.localStorage){
 const state=readGateState(who,storage),d=details??{};
 if(!validProfile(who)||!state.unlocked.includes(d.region)||!Number.isSafeInteger(d.count??1)||(d.count??1)<1)return failure('Invalid activity.',state);
 const eventId=typeof d.eventId==='string'&&d.eventId.length<=160?d.eventId:null;
 if(eventId&&state.seen.includes(eventId))return failure('Activity already credited.',state);
 let changed=false;
 for(const q of WAYGATE_QUESTS){const row=state.quests[q.id];if(row.stage!=='accepted')continue;
  // A real harvest from an already-planted Meadow crop proves both earlier steps.
  // This also avoids a quest dead end when a plant was grown before speaking to Sunny.
  if(q.id==='forest'&&d.action==='harvest'&&d.region==='meadow'&&crops.includes(d.item)){if(!row.progress.plant||!row.progress.water)changed=true;row.progress.plant=row.progress.water=1;}
  for(const goal of q.objectives){if(d.action!==goal.action||!(Array.isArray(goal.region)?goal.region.includes(d.region):goal.region===d.region)||(goal.items&&!goal.items.includes(d.item))||row.progress[goal.id]>=goal.count)continue;
   row.progress[goal.id]=Math.min(goal.count,row.progress[goal.id]+(d.count??1));changed=true;
  }
  if(q.objectives.every(o=>row.progress[o.id]>=o.count))row.stage='return';
 }
 if(!changed)return failure('No active request matches this activity.',state);
 if(eventId)state.seen=[...state.seen,eventId].slice(-256);
 return write(who,state,storage)?success(null,who,storage):failure('Could not save activity.',state);
}
const friendshipKey=(who,npc)=>'sunpetal-npc:'+who+':'+npc;
function friendship(storage,who,npc){
 const keys=[friendshipKey(who,npc),...Object.entries(SHARED_LOOKS).filter(([,v])=>v.person===who).map(([look])=>friendshipKey(look,npc))],f={points:0,day:''};
 for(const k of keys){const row=parse(storage,k);f.points=Math.max(f.points,Number.isFinite(row.points)?Math.max(0,row.points):0);if(typeof row.day==='string'&&row.day>f.day)f.day=row.day;}
 return f;
}
export function turnInQuest(id,npc,region,who,storage=globalThis.localStorage){
 const state=readGateState(who,storage),q=byId.get(id);
 if(!validProfile(who)||!q||q.npc!==npc||q.npcRegion!==region||state.quests[id].stage!=='return'||!state.unlocked.includes(region))return failure('Finish the request and return to its villager.',state);
 const key=friendshipKey(who,npc),f=friendship(storage,who,npc);let old;try{old=storage.getItem(key)}catch{return failure('Could not read your friendship reward.',state)}
 state.quests[id].stage='clue';
 try{storage.setItem(key,JSON.stringify({...parse(storage,key),...f,points:f.points+3}));if(!write(who,state,storage))throw Error('Save failed');return {...success(id,who,storage),friendshipGained:3};}
 catch{try{old==null?storage.removeItem(key):storage.setItem(key,old)}catch{}return failure('Could not save your friendship reward.',readGateState(who,storage));}
}
export function collectRelic(id,region,who,storage=globalThis.localStorage){
 const state=readGateState(who,storage),q=byId.get(id);
 if(!validProfile(who)||!q||q.clueRegion!==region||!state.unlocked.includes(region)||state.quests[id].stage!=='clue')return failure('This relic is not available here yet.',state);
 state.quests[id].stage='relic';return write(who,state,storage)?success(id,who,storage):failure('Could not save the relic.',state);
}
export function activateGate(id,region,who,storage=globalThis.localStorage){
 const state=readGateState(who,storage),q=byId.get(id);
 if(!validProfile(who)||!q||region!=='village'||!state.unlocked.includes(q.prerequisite)||state.quests[id].stage!=='relic')return failure('Find the relic and return to the village gate first.',state);
 state.quests[id].stage='complete';return write(who,state,storage)?success(id,who,storage):failure('Could not save this gate.',state);
}
export function isRegionUnlocked(region,who,storage=globalThis.localStorage){return readGateState(who,storage).unlocked.includes(region)}
export function canGateTravel(from,to,who,storage=globalThis.localStorage,{bus=false}={}){
 if(from===to||(!byId.has(from)&&from!=='village')||(!byId.has(to)&&to!=='village'))return false;
 if(to==='village')return true; // Existing travelers must not be stranded.
 if(!isRegionUnlocked(to,who,storage))return false;
 return bus?isRegionUnlocked(from,who,storage):from==='village';
}

export function allRelicsAwakened(who,storage=globalThis.localStorage){return readGateState(who,storage).unlocked.length===WAYGATE_QUESTS.length+1}
export function completeWaygateFinale(region,who,storage=globalThis.localStorage){
 const state=readGateState(who,storage);
 if(!validProfile(who)||region!=='village'||state.finale!=='ready')return failure('Awaken all eight waygates and visit the Everlasting Bloom first.',state);
 state.finale='complete';
 return write(who,state,storage)?{...success(null,who,storage),rewards:['fairy-wings','mermaids']}:failure('Could not save the Bloom restoration.',state);
}
export function finaleRewardsUnlocked(who,storage=globalThis.localStorage){return readGateState(who,storage).finale==='complete'}
