// Story-led quest journal and world notifications. Quest state is independent
// from Chapter One and user inventories, and tracks each best friend separately.
import {WAYGATE_QUESTS,readGateState,questView,questsForNPC,acceptQuest,turnInQuest,recordGateEvent,isRegionUnlocked} from './waygate-quests.mjs?v=friendship-wings-1';
import {readTravelState} from './world-travel.mjs';
const who=()=>readTravelState().player;
const stateChanged=()=>document.dispatchEvent(new Event('sunpetal-waygate-changed'));
export const gateChanged=stateChanged;
const titleFor=q=>({meadow:'A Place to Belong',forest:'Seeds of Friendship',beach:'A Picnic by the Tide',marsh:'A Ranger’s Promise',hills:'The Botanical Notebook',desert:'Beyond the Orchard',mountain:'A Path Through the Sand',festival:'A Winter Wish'})[q.id]||q.relic;
const activeStages=['relic','clue','return','accepted','available'];
function allViews(){return WAYGATE_QUESTS.map(q=>questView(q.id,who()))}
export function trackedWaygate(storage=globalThis.localStorage,profile=who(),region=null){
 let selected='';try{selected=storage.getItem('sunpetal-waygate-track:'+profile)||''}catch{}
 const views=WAYGATE_QUESTS.map(q=>questView(q.id,profile,storage)),chosen=views.find(q=>q.id===selected&&activeStages.includes(q.stage));
 if(chosen)return chosen;
 // Honor local tasks before remote tasks, but found relics have priority.
 return views.find(q=>q.stage==='relic')||views.find(q=>q.stage==='clue'&&q.clueRegion===region)||
 views.find(q=>['accepted','return'].includes(q.stage)&&q.npcRegion===region)||
 views.find(q=>q.stage==='available'&&q.npcRegion===region)||
 activeStages.map(s=>views.find(q=>q.stage===s)).find(Boolean)||null;
}
const make=(doc,tag,txt,cls)=>{const e=doc.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e};
export function mountWaygateJournal({aside,stage,region,notify=()=>{},onOpen=()=>{}}){
 const doc=aside.ownerDocument,link=make(doc,'link');link.rel='stylesheet';link.href='./waygate-ui.css?v=friendship-wings-1';doc.head.append(link);
 const section=make(doc,'section',undefined,'waygate-journal');section.setAttribute('aria-label','Main story: The Waygate Relics');
 const heading=make(doc,'h3','The Waygate Relics'),summary=make(doc,'p'),toggle=make(doc,'button','Open story journal','waygate-journal-toggle'),list=make(doc,'div',undefined,'waygate-quest-list');list.hidden=true;section.append(heading,summary,toggle,list);aside.querySelector('.sunpetal-quick-menu')?.after(section);
 const tracker=make(doc,'button',undefined,'waygate-tracker');tracker.type='button';tracker.setAttribute('aria-label','Show tracked main quest');const trackerTitle=make(doc,'strong'),trackerText=make(doc,'span');tracker.append(trackerTitle,trackerText);stage.append(tracker);
 let opened=false,last='';
 function render(force=false){const views=allViews(),s=readGateState(who()),q=trackedWaygate(localStorage,who(),region),key=JSON.stringify(s)+opened+q?.id+'|'+q?.stage;if(!force&&last===key)return;last=key;
 const n=s.unlocked.length-1;summary.textContent=n+'/8 waygates awakened · '+(s.finale==='complete'?'The Everlasting Bloom is restored.':n===8?'Return to the Everlasting Bloom':'Restore the valley’s lost magic.');
 const slots=make(doc,'div',undefined,'relic-slots');for(const v of views){const chip=make(doc,'span',undefined,'relic-slot'+(v.stage==='complete'?' awake':v.stage==='relic'?' found':''));chip.title=v.relic+' · '+v.stage;const img=make(doc,'img');img.alt=v.relic;img.src='./waygate-relics/'+v.id+'.webp?v=friendship-wings-1';chip.append(img);slots.append(chip)}summary.after(slots);section.querySelectorAll('.relic-slots').forEach((x,i)=>{if(i>0)x.remove()});
 trackerTitle.textContent=q?'✧ '+titleFor(q):'✧ The Everlasting Bloom';trackerText.textContent=q?q.nextObjective:n===8?'Return to the plaza tree to restore its magic.':'Explore the valley';tracker.hidden=!q&&(n<8||s.finale==='complete');
 list.hidden=!opened;toggle.textContent=opened?'Close story journal':'Open story journal';if(!opened)return;list.replaceChildren();
 for(const v of views){const row=make(doc,'article',undefined,'waygate-quest'+(v.stage==='locked'?' is-locked':v.stage==='complete'?' is-complete':''));const top=make(doc,'div',undefined,'waygate-quest-head'),icon=make(doc,'img');icon.src='./waygate-relics/'+v.id+'.webp?v=friendship-wings-1';icon.alt='';const text=make(doc,'div');text.append(make(doc,'strong',titleFor(v)),make(doc,'small',v.destinationName+' · '+v.relic));top.append(icon,text);row.append(top,make(doc,'p',v.stage==='locked'?'Sealed · '+v.nextObjective:v.stage==='complete'?'✓ Gate awakened':v.nextObjective));
 if(v.stage==='accepted'||v.stage==='return')for(const o of v.objectives){const count=v.progress[o.id]||0;row.append(make(doc,'small',(count>=o.count?'✓ ':'○ ')+o.label+' · '+count+'/'+o.count,'waygate-progress'))}
 if(activeStages.includes(v.stage)){const b=make(doc,'button',q?.id===v.id?'Tracking ✓':'Track quest');b.type='button';b.disabled=q?.id===v.id;b.onclick=()=>{try{localStorage.setItem('sunpetal-waygate-track:'+who(),v.id)}catch{}render(true)};row.append(b)}
 list.append(row)}
 }
 function progress(e){const before=readGateState(who()),result=recordGateEvent(e.detail,who());if(result.ok){for(const q of WAYGATE_QUESTS)if(before.quests[q.id].stage!=='return'&&result.state.quests[q.id].stage==='return')notify('Return to '+q.npcName+' · request ready!');stateChanged()}else render()}
 function show(){opened=true;render(true);section.scrollIntoView({block:'start',behavior:'smooth'})}
 toggle.onclick=()=>{opened=!opened;render(true)};tracker.onclick=()=>{onOpen();show()};
 doc.addEventListener('sunpetal-gameplay',progress);doc.addEventListener('sunpetal-waygate-changed',()=>render(true));doc.addEventListener('visibilitychange',()=>render(true));render(true);
 return {section,show,render,tracker};
}
// Append to the existing in-world NPC dialogue (don't replace merchant functions).
export function mountNPCQuestDialogue(panel,npc,region,profile,notify=()=>{},isCurrent=()=>who()===profile){
 const doc=panel.ownerDocument,section=make(doc,'section',undefined,'npc-waygate');function render(message=''){
 section.replaceChildren();const quests=questsForNPC(npc,region,profile).filter(q=>q.stage!=='locked'&&q.stage!=='complete');if(!quests.length){section.hidden=true;return}section.hidden=false;
 for(const q of quests){const head=make(doc,'strong','✧ '+titleFor(q)),desc=make(doc,'p',q.stage==='available'?q.story:q.nextObjective);section.append(head,desc);
 let action=null,label='';if(q.stage==='available'){label='Accept quest';action=()=>acceptQuest(q.id,npc,region,profile)}
 if(q.stage==='return'){label='Finish the request';action=()=>turnInQuest(q.id,npc,region,profile)}
 if(action){const b=make(doc,'button',label);b.type='button';b.onclick=()=>{if(!isCurrent()){render('Reopen this conversation as your current player.');return}const r=action();if(r.ok){try{localStorage.setItem('sunpetal-waygate-track:'+profile,q.id)}catch{}stateChanged();notify(r.quest.stage==='clue'?'Friendship +3 · A new relic clue!':'Quest accepted');render(r.quest.stage==='clue'?'♡ Friendship grew! '+r.quest.clue:'Your request is in the journal.')}else render(r.reason)};section.append(b)}
 }if(message)section.append(make(doc,'small',message,'quest-receipt'))}
 render();panel.append(section);return section;
}
export function npcNeedsQuest(npc,region,profile){return questsForNPC(npc,region,profile).some(q=>['available','return'].includes(q.stage))}
// A very short opening conversation, only once per profile, never on every reload.
export function mountSeedlightWelcome({stage,region,notify=()=>{}}){
 if(region!=='village')return;const profile=who(),key='sunpetal-seedlight-welcome:'+profile;
 let seen=false;try{seen=!!localStorage.getItem(key)}catch{}if(seen||readGateState(profile).unlocked.length>1)return;
 const doc=stage.ownerDocument,dialog=make(doc,'section',undefined,'seedlight-welcome');dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
 const box=make(doc,'div',undefined,'seedlight-welcome-card'),portrait=make(doc,'div','✦','seedlight-welcome-icon'),name=make(doc,'small','SEEDLIGHT · YOUR LITTLE GUIDE'),heading=make(doc,'h2'),line=make(doc,'p'),next=make(doc,'button','Next'),skip=make(doc,'button','Start exploring','seedlight-skip');box.append(portrait,name,heading,line,next,skip);dialog.append(box);
 const pages=[['You found us!','The golden petal brought you here. I’m Seedlight, and I’ve been waiting for someone to bring our valley’s magic back.'],['A valley asleep','The Everlasting Bloom has forgotten how to flower. The old waygates have gone quiet, but their magic is still hidden in the valley. Help the residents and we’ll find it together.'],['A place of your own','Let’s meet Daisy, the village elder. She knows where your story begins. Move with the joystick or WASD, walk up to her, and tap Talk. Look for the golden quest mark.']];
 let i=0;function render(){heading.textContent=pages[i][0];line.textContent=pages[i][1];next.textContent=i===pages.length-1?'Let’s meet Daisy':'Next';name.textContent='SEEDLIGHT · '+(i+1)+' / '+pages.length}
 function end(){try{localStorage.setItem(key,'1')}catch{}dialog.remove();document.body.dataset.seedlightIntro='false';notify('Meet Daisy in Sunpetal Village.');}
 next.onclick=()=>i<pages.length-1?(i++,render()):end();skip.onclick=end;render();stage.append(dialog);document.body.dataset.seedlightIntro='true';
}
