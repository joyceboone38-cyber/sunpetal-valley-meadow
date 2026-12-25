import {readGateState,allRelicsAwakened,completeWaygateFinale,finaleRewardsUnlocked,isRegionUnlocked} from './waygate-quests.mjs?v=friendship-wings-1';
// Connected adventure journal. Reuses Chapter One's original milestones and
// rewards, mapped to the actions and residents in the redesigned valley.
import {readNPCFriendship,FRIENDSHIP_NPCS} from './npc-friendship.mjs?v=friendship-wings-1';
import {readTravelState} from './world-travel.mjs';
import {CHAPTER_ONE} from '../story/quest-data.js';
import {tutorialAction} from './tutorial.mjs?v=friendship-wings-1';
export const JOURNEY_KEY='sunpetal-connected-journey-v1', COMMERCE_KEY='sunpetal-plaza-commerce-preview-v1';
const original=id=>CHAPTER_ONE.find(q=>q.id===id);
const goal=(id,label,action,count=1,distinct=false)=>({id,label,action,count,distinct});
const mission=(id,description,objectives,reward=null)=>{const q=original(id);return {id,title:q?.title??'Fishing with Friends',description,objectives,reward:reward??{xp:q?.rewards.find(r=>r.type==='xp')?.amount??35,shells:q?.rewards.find(r=>r.type==='shells')?.amount??25}}};
export const MISSIONS=Object.freeze([
 mission('home-sweet-home','Visit the cottage you chose and step inside.',[goal('home','Enter your own home','home')]),
 mission('a-little-tlc','Gather ingredients from the valley trails.',[goal('gather','Gather five useful finds','gather',5)]),
 mission('planting-new-roots','Plant seeds in the earth, water them and harvest a crop.',[goal('plant','Plant three seeds','plant',3),goal('water','Water three plants','water',3),goal('harvest','Harvest a crop','harvest')],{xp:40,shells:40}),
 mission('a-taste-of-sunpetal','Visit a cooking station and prepare a meal using your ingredients.',[goal('cook','Cook one meal','cook')]),
 mission('meet-the-neighbors','Introduce yourself to three different friends in the valley.',[goal('talk','Meet three villagers','talk',3,true)]),
 mission('fishing-with-friends','Find a fishing pier and bring home two catches.',[goal('fish','Catch two fish','fish',2)],{xp:35,shells:35}),
 mission('something-unexpected','After the Meadow opens, look for a golden glow near your cottage at night.',[goal('seed','Discover the Golden Seed','seed')],{xp:60,shells:0}),
 mission('the-forgotten-bloom','Awaken the eight waygates, then bring their magic to the Everlasting Bloom.',[goal('bloom','Awaken the Everlasting Bloom','bloom')],{xp:150,shells:100})
]);
const main=MISSIONS.slice(0,6),validActions=new Set(MISSIONS.flatMap(q=>q.objectives.map(o=>o.action)).concat(['travel','buy','craft']));
const profile=()=>readTravelState().player;
const blank=()=>({v:1,xp:0,progress:{},seen:{},claimed:{},story:{seed:false,bloom:false}});
function parse(storage,key,fallback){try{return JSON.parse(storage.getItem(key)||'null')||fallback}catch{return fallback}}
export function readJourney(who=profile(),storage=globalThis.localStorage){
 const row=parse(storage,JOURNEY_KEY,{})[who];return {...blank(),...(row||{}),progress:row?.progress??{},seen:row?.seen??{},claimed:row?.claimed??{},story:{...blank().story,...row?.story}};
}
export function reconcileNeighborGreetings(who=profile(),storage=globalThis.localStorage){
 const state=readJourney(who,storage);let changed=false;
 for(const id of FRIENDSHIP_NPCS){const f=readNPCFriendship(storage,who,id);if(f.day&&f.points>0&&!state.seen['talk:'+id]){state.seen['talk:'+id]=true;changed=true;}}
 const actual=FRIENDSHIP_NPCS.filter(id=>state.seen['talk:'+id]).length,talk=Math.max(Math.min(3,Number(state.progress.talk)||0),Math.min(3,actual));
 if(talk!==(state.progress.talk||0)){state.progress.talk=talk;changed=true;}
 if(changed)try{writeJourney(who,state,storage)}catch{}
 return state;
}
function writeJourney(who,state,storage){const all=parse(storage,JOURNEY_KEY,{});all[who]=state;storage.setItem(JOURNEY_KEY,JSON.stringify(all));}
export const complete=(state,q)=>q.objectives.every(o=>(state.progress[o.id]||0)>=o.count);
export const mainComplete=state=>main.every(q=>complete(state,q));
export const unlocked=(state,q,who=profile(),storage=globalThis.localStorage)=>q.id==='something-unexpected'?(state.story.seed||isRegionUnlocked('meadow',who,storage)):q.id==='the-forgotten-bloom'?(state.story.bloom||allRelicsAwakened(who,storage)):true;
export const levelOf=xp=>Math.max(1,Math.min(30,Math.floor((1+Math.sqrt(1+8*Math.max(0,xp)/30))/2)));
const xpEvent={gather:1,plant:4,water:2,harvest:6,cook:10,fish:6,talk:8,home:5,seed:20,bloom:0,travel:5,buy:0,craft:8};
export function recordJourney(action,details={},who=profile(),storage=globalThis.localStorage){
 if(!validActions.has(action))return null;const state=readJourney(who,storage);
 if(action==='seed'&&(!isRegionUnlocked('meadow',who,storage)||state.story.seed))return null;
 if(action==='bloom'&&(!finaleRewardsUnlocked(who,storage)||state.story.bloom))return null;
 const qty=Math.max(1,Math.min(10,Math.floor(Number(details.count)||1)));
 const distinctKey=action==='talk'?String(details.item||details.npc||''):action==='home'?'home':action==='travel'?String(details.region||''):null;
 if(distinctKey!==null){if(!distinctKey||state.seen[action+':'+distinctKey])return null;state.seen[action+':'+distinctKey]=true;}
 for(const q of MISSIONS){if(q.id==='something-unexpected'&&!(state.story.seed||isRegionUnlocked('meadow',who,storage)))continue;if(q.id==='the-forgotten-bloom'&&!(state.story.bloom||allRelicsAwakened(who,storage)))continue;for(const o of q.objectives){if(o.action!==action)continue;state.progress[o.id]=Math.min(o.count,(state.progress[o.id]||0)+(o.distinct?1:qty));}}
 if(action==='seed')state.story.seed=true;if(action==='bloom'){state.story.seed=true;state.story.bloom=true;state.progress.bloom=1;}
 state.xp=Math.min(999999,Math.max(0,Number(state.xp)||0)+(xpEvent[action]||0)*qty);
 try{writeJourney(who,state,storage)}catch(e){console.warn('Adventure progress could not be saved',e);return null}
 if(storage===globalThis.localStorage&&['plant','water','harvest','cook','gather','fish'].includes(action))tutorialAction(action);return state;
}
export function claimJourney(id,who=profile(),storage=globalThis.localStorage){
 const q=MISSIONS.find(q=>q.id===id),state=readJourney(who,storage);
 if(!q||!unlocked(state,q,who,storage)||!complete(state,q)||state.claimed[id])return false;
 const wallet=parse(storage,COMMERCE_KEY,{version:1,shells:500,larder:{},dishes:{},seeds:{},stash:{},owned:{outfits:['plaza_joy_hibiscus']},kesiPurchases:{}});
 const prev=storage.getItem(COMMERCE_KEY);
 state.claimed[id]=true;state.xp=(Number(state.xp)||0)+q.reward.xp;
 wallet.shells=Math.min(999999999,(Number.isSafeInteger(wallet.shells)?wallet.shells:500)+q.reward.shells);
 try{storage.setItem(COMMERCE_KEY,JSON.stringify(wallet));writeJourney(who,state,storage);return true}
 catch(e){try{if(prev===null)storage.removeItem(COMMERCE_KEY);else storage.setItem(COMMERCE_KEY,prev)}catch{}return false}
}
export function gameplayEvent(action,item,region,count=1){document.dispatchEvent(new CustomEvent('sunpetal-gameplay',{detail:{action,item,region,count}}))}
export function mountJourney({aside,stage,notify=()=>{},region}){
 reconcileNeighborGreetings();
 const doc=aside.ownerDocument,section=doc.createElement('section');section.className='journey-card';section.setAttribute('aria-label','Adventure quests');
 let open=false,signature='';
 const title=doc.createElement('h3'),summary=doc.createElement('p'),track=doc.createElement('button'),list=doc.createElement('div');title.textContent='Learning the Valley';track.type='button';track.className='journey-toggle';track.textContent='View hobby milestones';list.className='journey-list';list.hidden=true;section.append(title,summary,track,list);aside.querySelector('.sunpetal-quick-menu')?.after(section);
 const make=(tag,text,cls)=>{const x=doc.createElement(tag);x.textContent=text;if(cls)x.className=cls;return x};
 function render(force=false){const state=readJourney(),done=MISSIONS.filter(q=>complete(state,q)).length,key=JSON.stringify(state)+open;if(key===signature&&!force)return;signature=key;
  summary.textContent='Level '+levelOf(state.xp)+' · '+state.xp+' XP · '+done+'/'+MISSIONS.length+' quests';track.textContent=open?'Hide milestones':'View hobby milestones';list.hidden=!open;if(!open)return;list.replaceChildren();
  for(const q of MISSIONS){const ready=unlocked(state,q),finished=complete(state,q),claimed=state.claimed[q.id];const row=make('article','','journey-task');row.append(make('strong',(claimed?'✓ ':finished?'✦ ':'')+q.title),make('p',ready?q.description:'Unlocks as you restore the valley.'));if(ready){for(const o of q.objectives){const n=Math.min(o.count,state.progress[o.id]||0);row.append(make('div',(n>=o.count?'✓ ':'○ ')+o.label+' · '+n+'/'+o.count,'journey-goal'))}const reward=make('small','Reward: '+q.reward.xp+' XP'+(q.reward.shells?' · '+q.reward.shells+' shells':''));row.append(reward);if(finished&&!claimed){const b=make('button','Claim reward');b.onclick=()=>{if(claimJourney(q.id)){window.dispatchEvent(new Event('sunpetal-economy-changed'));notify('Quest reward received: '+q.title);render(true)}};row.append(b)}if(claimed)row.append(make('small','Reward received','journey-done'))}list.append(row)}
 }
 track.onclick=()=>{open=!open;render(true)};
 function progress(e){const d=e.detail||{},before=readJourney();const after=recordJourney(d.action,d);if(!after)return;for(const q of MISSIONS)if(!complete(before,q)&&complete(after,q))notify('Quest complete! '+q.title+' · Claim in your journal.');render()}
 doc.addEventListener('sunpetal-gameplay',progress);render();if(region&&region!=='village')recordJourney('travel',{region});render();
 return {section,render,show(){open=true;render(true);section.scrollIntoView({block:'start',behavior:'smooth'})},dispose(){doc.removeEventListener('sunpetal-gameplay',progress);section.remove()}};
}

// Story interactions are actions at actual world locations, not debug buttons.
// Seedlight discovers the seed at dusk after the opening chapter's skills.
export function mountBloomQuest({stage,position,isWalking,canInteract=()=>true,isNight,notify=()=>{},onBloom=()=>{}}){
 const doc=stage.ownerDocument,button=doc.createElement('button');button.className='story-near';button.type='button';button.hidden=true;stage.append(button);
 function eligible(){const p=position();if(!p||!isWalking()||!canInteract())return null;const owner=profile(),state=readJourney(owner),gate=readGateState(owner),lotX=owner==='taylor'?16:-16;
  if(gate.finale==='ready'&&Math.hypot(p.x,p.z)<7.5)return 'bloom';
  if(gate.unlocked.includes('meadow')&&!state.story.seed&&isNight()&&Math.abs(p.x-lotX)<13&&Math.abs(p.z+62)<13)return 'seed';return null;
 }
 function celebration(){const dialog=doc.createElement('section');dialog.className='bloom-celebration';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');const c=doc.createElement('div');c.innerHTML='<div class="bloom-celebration-emblem">✿</div><small>THE WAYGATE RELICS · COMPLETE</small><h2>The Everlasting Bloom</h2><p>Eight little lights have found their way home. The valley remembers its magic at last.</p><p class="bloom-unlock">✦ Fairy magic &amp; mermaid magic awakened</p>';const close=doc.createElement('button');close.textContent='Welcome home';close.onclick=()=>{dialog.remove();doc.body.dataset.bloomCelebration='false'};c.append(close);dialog.append(c);stage.append(dialog);doc.body.dataset.bloomCelebration='true';}
 button.onclick=()=>{const action=eligible();if(!action)return;
  if(action==='seed'){gameplayEvent('seed','golden-seed','village');if(readJourney().story.seed)notify('Seedlight found a Golden Seed! The waygate treasures will help restore the Bloom.')}
  else{const r=completeWaygateFinale('village',profile());if(!r.ok){notify(r.reason);return;}const state=readJourney();if(!state.story.bloom)gameplayEvent('bloom','golden-seed','village');onBloom();doc.dispatchEvent(new Event('sunpetal-waygate-changed'));notify('The Everlasting Bloom has awakened!');celebration()}
  update();
 };
 let poll=0;function update(){const now=performance.now();if(now-poll<150)return;poll=now;const action=eligible();button.hidden=!action;if(action)button.textContent=action==='seed'?'✦ Investigate Seedlight’s glow':'✦ Awaken the Everlasting Bloom'}
 return {update,dispose(){button.remove()}};
}
