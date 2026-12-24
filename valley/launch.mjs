// Original approved Sunpetal title art, opening film and invitation letter,
// connected to the current shared wardrobe and durable connected-valley saves.
import {NARRATION,LETTER} from '../story/prologue-text.js';
import {runPetals} from './launch-petals.mjs';
import {SHARED_LOOKS,BASE_LOOK} from './player-look-data.mjs';
import {readTravelState,selectPlayer} from './world-travel.mjs?v=player-hud-2';
import {restoreTravelSession,saveCurrentGame,getResumeVisit,hasConnectedProgress,isIntroSeen,markIntroSeen,mountSaveDialog,resumeURL,lastSaved,formatSaveTime,REGION_IDS} from './save-system.mjs?v=player-hud-2';
restoreTravelSession();
const $=s=>document.querySelector(s),title=$('#title-screen'),panel=$('#launch-panel'),opening=$('#opening-stage'),wardrobe=$('#wardrobe-screen'),cards=$('.wardrobe');
const current=readTravelState(),originalProfile=current.player;
let profile=current.player,look=current.look,filter='all',launchMode='select',stopPetals=null;
const memoryKey='sunpetal-profile-outfits-v1';let memory={};try{memory=JSON.parse(localStorage.getItem(memoryKey)||'{}')||{}}catch{}
if(!memory||typeof memory!=='object'||Array.isArray(memory))memory={};
memory[profile]=look;
const query=new URLSearchParams(location.search),ret=query.get('return'),region=query.get('biome');
const returning=ret==='biome'||ret==='plaza'||ret==='village';
const names={village:'Sunpetal Village',meadow:'Sunpetal Meadow',forest:'Forest Path',marsh:'Willowfen Marsh',hills:'East Hills',desert:'Sunstone Desert',mountain:'Snowy Mountain',festival:'Winter Festival',beach:'Beach & Sea'};
const nameOf=p=>p==='taylor'?'Taylor':'Joy';
function returnURL(){
 const r=ret==='biome'&&REGION_IDS.includes(region)&&region!=='village'?region:'village';
 const u=new URL(r==='village'?'./town-square.html':'./biome-layout.html',import.meta.url);
 if(r!=='village')u.searchParams.set('biome',r);u.searchParams.set('resume','1');u.searchParams.set('v','player-hud-2');return u.href;
}
function newURL(){
 const u=new URL('./town-square.html',import.meta.url);u.searchParams.set('start','1');u.searchParams.set('intro','1');u.searchParams.set('v','player-hud-2');return u.href;
}
function hideTitle(){
 title.hidden=true;document.body.classList.remove('title-open');stopPetals?.();stopPetals=null;title.querySelector('canvas.petals')?.remove();
}
function showTitle(){
 wardrobe.hidden=true;opening.hidden=true;panel.hidden=true;title.hidden=false;document.body.classList.add('title-open');
 if(!stopPetals){const cv=document.createElement('canvas');cv.className='petals';cv.setAttribute('aria-hidden','true');title.append(cv);try{stopPetals=runPetals(cv)}catch{cv.remove();stopPetals=()=>{}}}
 const visit=getResumeVisit(profile),stamp=lastSaved();$('#title-note').textContent=(visit?nameOf(profile)+' · '+(names[visit.region]||visit.region):'A little world for best friends')+(stamp?' · Saved '+formatSaveTime(stamp):'');
}
const dialog=mountSaveDialog({getVisit:()=>({})});
function menu(head,desc,buttons,note=''){
 panel.querySelector('h2').textContent=head;panel.querySelector('p').textContent=desc;panel.querySelector('small').textContent=note;
 const box=panel.querySelector('.buttons');box.replaceChildren();
 for(const [label,run,primary=false] of buttons){const b=document.createElement('button');b.type='button';b.textContent=label;b.classList.toggle('primary',primary);b.onclick=run;box.append(b);}
 panel.hidden=false;box.querySelector('button')?.focus();
}
function leaveMenu(){panel.hidden=true;}
function selectedLook(){
 const fromMemory=memory[profile];return SHARED_LOOKS[fromMemory]?fromMemory:BASE_LOOK[profile];
}
function commitSelection(){
 if(!selectPlayer(look,localStorage,sessionStorage,profile))return false;
 memory[profile]=look;try{localStorage.setItem(memoryKey,JSON.stringify(memory))}catch{}
 return true;
}
function continueGame(){
 // The previously selected look and player are independent. Never infer which
 // best friend is playing from the costume's collection when a profile exists.
 look=selectedLook();if(!commitSelection())return;location.assign(resumeURL(profile));
}
function playMenu(){
 if(!hasConnectedProgress()){
  leaveMenu();beginOpening(()=>openWardrobe('first'));return;
 }
 const visit=getResumeVisit(profile),where=visit?(names[visit.region]||visit.region):'Sunpetal Village';
 menu('Welcome back, '+nameOf(profile)+'!', 'Continue your adventure in '+where+', or select either best friend and any look.',
 [
  ['Continue · '+nameOf(profile),continueGame,true],
  ['Choose player & outfit',()=>openWardrobe('select')],
  ['Watch the opening again',()=>beginOpening(()=>{showTitle();playMenu();})],
  ['Back',leaveMenu]
 ],'No saved progress is reset.');
}
function settingsMenu(){
 menu('Settings','Manage your save and revisit your original invitation to the valley.',[
  ['Save & backup',()=>{leaveMenu();dialog.show()},true],
  ['Watch the opening',()=>beginOpening(()=>{showTitle();settingsMenu();})],
  ['Choose player & outfit',()=>openWardrobe('select')],
  ['Back',leaveMenu]
 ],'Save files include both best friends’ records on this device.');
}
function exitMenu(){
 menu('See you soon','You can save your progress or simply close the tab when you are ready.',[
  ['Save & backup',()=>{leaveMenu();dialog.show()},true],
  ['Back to title',leaveMenu]
 ]);
}
const titleActions={play:playMenu,settings:settingsMenu,exit:exitMenu};
for(const b of document.querySelectorAll('[data-title]'))b.onclick=titleActions[b.dataset.title];
panel.onclick=e=>{if(e.target===panel)leaveMenu();};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){leaveMenu();e.stopPropagation();}});
function openWardrobe(mode){
 launchMode=mode;leaveMenu();hideTitle();opening.hidden=true;wardrobe.hidden=false;
 $('#play').textContent=mode==='return'?'Wear & return ✿':mode==='first'?'Begin adventure ✿':'Enter valley ✿';refresh();
}
for(const [id,d] of Object.entries(SHARED_LOOKS)){
 const b=document.createElement('button');b.className='look';b.dataset.look=id;b.dataset.person=d.person;
 b.innerHTML='<img alt="" loading="lazy"><strong></strong><small></small>';
 b.querySelector('img').src=new URL(d.thumb,import.meta.url).href;b.querySelector('strong').textContent=d.title;b.querySelector('small').textContent=d.name+' collection';
 b.onclick=()=>{look=id;memory[profile]=look;refresh()};cards.append(b);
}
function refresh(){
 for(const b of document.querySelectorAll('[data-profile]'))b.setAttribute('aria-pressed',String(b.dataset.profile===profile));
 for(const b of document.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.filter===filter));
 for(const b of cards.children){b.hidden=filter!=='all'&&b.dataset.person!==filter;b.setAttribute('aria-pressed',String(b.dataset.look===look));}
 const d=SHARED_LOOKS[look]??SHARED_LOOKS[BASE_LOOK[profile]],visit=getResumeVisit(profile);
 $('#selected').textContent=nameOf(profile)+' wearing '+d.title+(visit&&launchMode==='select'?' · Continue '+(names[visit.region]||visit.region):'');
}
for(const b of document.querySelectorAll('[data-profile]'))b.onclick=()=>{memory[profile]=look;profile=b.dataset.profile;look=selectedLook();refresh();};
for(const b of document.querySelectorAll('[data-filter]'))b.onclick=()=>{filter=b.dataset.filter;refresh();};
$('#wardrobe-back').onclick=()=>showTitle();
function enterFirst(){if(!commitSelection())return;markIntroSeen(profile);location.assign(newURL());}
$('#play').onclick=()=>{
 if(launchMode==='return'){if(commitSelection())location.assign(returnURL());return;}
 if(launchMode==='first'){enterFirst();return;}
 // A second best friend who has not played yet can have the same original
 // first-time experience. Legacy players with progress keep Continue.
 if(!getResumeVisit(profile)&&!isIntroSeen(profile)&&(!hasConnectedProgress()||profile!==originalProfile)){
  beginOpening(enterFirst);return;
 }
 if(commitSelection())location.assign(resumeURL(profile));
};
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
// Reuse the original narrative and invitation verbatim, including the
// media-failure text fallback. No replacement visuals, narration or music.
function beginOpening(onDone){
 leaveMenu();hideTitle();wardrobe.hidden=true;opening.hidden=false;opening.replaceChildren();
 const video=el('video','film');video.src=new URL('../assets/video/opening.mp4',import.meta.url).href;video.poster=new URL('../assets/video/opening-poster.jpg',import.meta.url).href;video.playsInline=true;video.preload='metadata';video.controls=true;video.setAttribute('aria-label','Original Sunpetal Valley opening film');
 const skip=el('button','skip','Skip video');skip.type='button';
 const content=el('div','story-content');content.hidden=true;opening.append(video,skip,content);
 let step='film',ended=false,finished=false,sound=null,narr=0;
 function stopFilm(){if(ended)return;ended=true;video.pause();video.remove();sound?.remove();content.hidden=false;}
 function finish(){if(finished)return;finished=true;stopFilm();opening.hidden=true;opening.replaceChildren();document.removeEventListener('keydown',key,true);onDone();}
 function envelope(){
  stopFilm();step='envelope';skip.textContent='Skip letter';skip.onclick=finish;content.replaceChildren();
  const env=el('button','envelope');env.type='button';env.setAttribute('aria-label','Open the golden-flower invitation');env.append(el('span','seal','❀'));
  content.append(env,el('p','','A letter sealed with a golden flower.'),el('small','','Tap the envelope to open it'));env.onclick=letter;env.focus();
 }
 function letter(){
  step='letter';content.replaceChildren();const card=el('article','letter');card.append(el('h2','',LETTER.title),el('p','',LETTER.greeting));
  for(const p of LETTER.body)card.append(el('p','',p));
  card.append(el('p','signoff','— '+LETTER.signoff),el('p','enclosed',LETTER.enclosed));content.append(card);
  const go=el('button','','Begin');go.type='button';go.onclick=finish;content.append(go);skip.textContent='Skip letter';skip.onclick=finish;go.focus();
 }
 function narration(){
  stopFilm();step='text';content.replaceChildren();content.append(el('p','',NARRATION[narr]));
  const next=el('button','',narr===NARRATION.length-1?'Open the letter':'Continue');next.type='button';next.onclick=()=>{if(++narr<NARRATION.length)narration();else envelope();};content.append(next);
  skip.textContent='Skip to letter';skip.onclick=envelope;next.focus();
 }
 function key(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(step==='film'||step==='text')envelope();else finish();}}
 document.addEventListener('keydown',key,true);
 video.addEventListener('ended',()=>{if(!finished)envelope();},{once:true});
 video.addEventListener('error',()=>{if(!finished&&!ended)narration();},{once:true});
 skip.onclick=envelope;
 // Use the same media bytes with their existing embedded soundtrack. A
 // user gesture can permit sound; provide the original-style sound fallback.
 const attempt=video.play();if(attempt?.catch)attempt.catch(()=>{if(ended||finished)return;video.muted=true;video.play()?.catch(()=>{});sound=el('button','sound','Tap for sound');sound.type='button';sound.onclick=()=>{video.muted=false;video.play()?.catch(()=>{});sound.remove();};opening.append(sound);});
}
refresh();
if(returning)openWardrobe('return');else showTitle();
