// Original approved Sunpetal title art, opening film and invitation letter,
// connected to the current shared wardrobe and durable connected-valley saves.
import {NARRATION,LETTER} from '../story/prologue-text.js';
import {runPetals} from './launch-petals.mjs';
import {SHARED_LOOKS,BASE_LOOK} from './player-look-data.mjs';
import {readTravelState,selectPlayer} from './world-travel.mjs?v=friendship-wings-1';
import {restoreTravelSession,saveCurrentGame,getResumeVisit,hasConnectedProgress,isIntroSeen,markIntroSeen,mountSaveDialog,resumeURL,lastSaved,formatSaveTime,REGION_IDS} from './save-system.mjs?v=coop-1';
restoreTravelSession();
const $=s=>document.querySelector(s),title=$('#title-screen'),panel=$('#launch-panel'),opening=$('#opening-stage'),wardrobe=$('#wardrobe-screen'),cards=$('.wardrobe');
const current=readTravelState(),originalProfile=current.player;
let profile=current.player,look=current.look,filter='all',launchMode='select',stopPetals=null;
const memoryKey='sunpetal-profile-outfits-v1';let memory={};try{memory=JSON.parse(localStorage.getItem(memoryKey)||'{}')||{}}catch{}
if(!memory||typeof memory!=='object'||Array.isArray(memory))memory={};
memory[profile]=look;
const query=new URLSearchParams(location.search),ret=query.get('return'),region=query.get('biome');
const returning=ret==='biome'||ret==='plaza'||ret==='village';
const alreadyTogether=(()=>{try{return window.parent!==window&&!!window.parent.sunpetalCoopShell}catch{return false}})();
// Outfit filters describe the look itself, never which best friend modeled it.
const OUTFIT_STYLES=Object.freeze({
 plaza_joy_hibiscus:['cozy'],
 plaza_taylor_lilybell:['dress','cozy'],
 plaza_joy_starlight_gala:['formal','dress'],
 plaza_joy_coral_cove:['adventure','cozy'],
 plaza_joy_apricot_harvest:['cozy','adventure'],
 plaza_joy_peony_festival:['dress'],
 plaza_joy_starling_rider:['adventure','formal'],
 plaza_joy_velvet_eclipse:['adventure','formal'],
 plaza_joy_aurora_glace:['skating','dress'],
 plaza_joy_porcelain_bloom:['dress'],
 plaza_taylor_midnight_lotus:['cozy','formal'],
 plaza_joy_marigold_trail:['adventure'],
 plaza_taylor_morpho_cavalier:['formal','adventure'],
 plaza_joy_tideglass:['dress','formal'],
 plaza_joy_sunburst:['formal','dress']
});
const styleLabel=x=>x[0].toUpperCase()+x.slice(1);
const names={village:'Sunpetal Village',meadow:'Sunpetal Meadow',forest:'Forest Path',marsh:'Willowfen Marsh',hills:'East Hills',desert:'Sunstone Desert',mountain:'Snowy Mountain',festival:'Winter Festival',beach:'Beach & Sea'};
const nameOf=p=>p==='taylor'?'Taylor':'Joy';
const playerURL=p=>{const u=new URL(resumeURL(p));u.searchParams.set('v','friendship-wings-1');return u.href};
function returnURL(){
 const r=ret==='biome'&&REGION_IDS.includes(region)&&region!=='village'?region:'village';
 const u=new URL(r==='village'?'./town-square.html':'./biome-layout.html',import.meta.url);
 if(r!=='village')u.searchParams.set('biome',r);u.searchParams.set('resume','1');u.searchParams.set('v','friendship-wings-1');return u.href;
}
function newURL(){
 const u=new URL('./town-square.html',import.meta.url);u.searchParams.set('start','1');u.searchParams.set('intro','1');u.searchParams.set('v','friendship-wings-1');return u.href;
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
 look=selectedLook();if(!commitSelection())return;location.assign(playerURL(profile));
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
  ...(!alreadyTogether?[['Play together',()=>openWardrobe('coop')]]:[]),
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
 $('#play').textContent=mode==='return'?'Wear & return ✿':mode==='first'?'Begin adventure ✿':mode==='coop'?'Play together ♡':'Enter valley ✿';const together=$('#play-together');if(together)together.hidden=alreadyTogether||mode==='return'||mode==='coop';refresh();
}
for(const [id,d] of Object.entries(SHARED_LOOKS)){
 const b=document.createElement('button');b.className='look';b.dataset.look=id;const styles=OUTFIT_STYLES[id]??['cozy'];b.dataset.styles=styles.join(' ');
 b.innerHTML='<img alt="" loading="lazy"><strong></strong><small></small>';
 b.querySelector('img').src=new URL(d.thumb,import.meta.url).href;b.querySelector('strong').textContent=d.title;b.querySelector('small').textContent=styles.map(styleLabel).join(' · ');
 b.onclick=()=>{look=id;memory[profile]=look;refresh()};cards.append(b);
}
function refresh(){
 for(const b of document.querySelectorAll('[data-profile]'))b.setAttribute('aria-pressed',String(b.dataset.profile===profile));
 for(const b of document.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.filter===filter));
 for(const b of cards.children){b.hidden=filter!=='all'&&!b.dataset.styles.split(' ').includes(filter);b.setAttribute('aria-pressed',String(b.dataset.look===look));}
 const d=SHARED_LOOKS[look]??SHARED_LOOKS[BASE_LOOK[profile]],visit=getResumeVisit(profile);
 $('#selected').textContent=nameOf(profile)+' wearing '+d.title+(visit&&launchMode==='select'?' · Continue '+(names[visit.region]||visit.region):'');
}
for(const b of document.querySelectorAll('[data-profile]'))b.onclick=()=>{memory[profile]=look;profile=b.dataset.profile;look=selectedLook();refresh();};
for(const b of document.querySelectorAll('[data-filter]'))b.onclick=()=>{filter=b.dataset.filter;refresh();};
$('#wardrobe-back').onclick=()=>showTitle();
function enterFirst(){if(!commitSelection())return;markIntroSeen(profile);location.assign(newURL());}
function enterTogether(){
 const finish=()=>{if(!commitSelection())return;markIntroSeen(profile);const visit=new URL(playerURL(profile));if(alreadyTogether){location.assign(visit.href);return}
  const url=new URL('./coop-session.html',import.meta.url);url.searchParams.set('scene',visit.pathname.split('/').pop());url.searchParams.set('query',visit.searchParams.toString());url.searchParams.set('open','1');url.searchParams.set('v','2');location.assign(url.href)};
 if(launchMode!=='first'&&!getResumeVisit(profile)&&!isIntroSeen(profile)&&(!hasConnectedProgress()||profile!==originalProfile))beginOpening(finish);else finish();
}
const togetherButton=$('#play-together');if(togetherButton)togetherButton.onclick=enterTogether;
$('#play').onclick=()=>{
 if(launchMode==='coop'){enterTogether();return;}
 if(launchMode==='return'){if(commitSelection())location.assign(returnURL());return;}
 if(launchMode==='first'){enterFirst();return;}
 // A second best friend who has not played yet can have the same original
 // first-time experience. Legacy players with progress keep Continue.
 if(!getResumeVisit(profile)&&!isIntroSeen(profile)&&(!hasConnectedProgress()||profile!==originalProfile)){
  beginOpening(enterFirst);return;
 }
 if(commitSelection())location.assign(playerURL(profile));
};
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
// Reuse the original narrative and invitation verbatim, including the
// media-failure text fallback. No replacement visuals, narration or music.
function beginOpening(onDone){
 leaveMenu();hideTitle();wardrobe.hidden=true;opening.hidden=false;opening.classList.remove('invitation-stage');opening.replaceChildren();
 const video=el('video','film');video.src=new URL('../assets/video/opening.mp4',import.meta.url).href;video.poster=new URL('../assets/video/opening-poster.jpg',import.meta.url).href;video.playsInline=true;video.preload='metadata';video.controls=true;video.setAttribute('aria-label','Original Sunpetal Valley opening film');
 const skip=el('button','skip','Skip video');skip.type='button';
 const content=el('div','story-content');content.hidden=true;opening.append(video,skip,content);
 let step='film',ended=false,finished=false,sound=null,narr=0,openingTimer=0;
 function stopFilm(){if(ended)return;ended=true;video.pause();video.remove();sound?.remove();content.hidden=false;}
 function finish(){if(finished)return;finished=true;clearTimeout(openingTimer);stopFilm();opening.hidden=true;opening.replaceChildren();document.removeEventListener('keydown',key,true);onDone();}
 // The film itself showed the original cream envelope with its golden-flower
 // seal. This is the same physical invitation, framed by the approved title art.
 function flowerSeal(){
  const seal=el('span','seal');seal.setAttribute('aria-hidden','true');
  seal.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M32 30C21 21 22 11 32 5c10 6 11 16 0 25Zm2 2c9-11 20-10 25 0-5 10-16 11-25 0Zm-2 2c11 9 10 20 0 25-10-5-11-16 0-25Zm-2-2C21 43 10 42 5 32c5-10 16-11 25 0Z"/><path d="M31 30c-13-1-18-8-15-15 8-3 15 2 16 15m2 1c1-13 8-18 15-15 3 8-2 15-15 16m-1 2c13 1 18 8 15 15-8 3-15-2-16-15m-2-1c-1 13-8 18-15 15-3-8 2-15 15-16"/><circle cx="32" cy="32" r="5"/></g><circle cx="32" cy="32" r="2" fill="currentColor"/></svg>';
  return seal;
 }
 function envelope(){
  stopFilm();step='envelope';opening.classList.add('invitation-stage');content.className='story-content invitation-content unopened';skip.textContent='Skip letter';skip.onclick=finish;content.replaceChildren();
  const kicker=el('span','invitation-kicker','✧  A message from beyond the valley  ✧');
  const env=el('button','envelope');env.type='button';env.setAttribute('aria-label','Open the golden-flower invitation');
  for(const flap of ['paper','left-fold','right-fold','bottom-fold','top-fold']){const layer=el('span','env-'+flap);layer.setAttribute('aria-hidden','true');env.append(layer);}
  env.append(flowerSeal(),el('span','env-inscription','Sunpetal Valley'));
  const instruction=el('span','open-instruction','Break the golden seal to open');
  content.append(kicker,env,el('p','invitation-message','A letter sealed with a golden flower.'),instruction);
  env.onclick=()=>{if(step!=='envelope'||finished)return;step='unsealing';env.disabled=true;env.classList.add('unsealing');instruction.textContent='Opening your invitation…';if(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)letter();else openingTimer=setTimeout(letter,680);};
  env.focus({preventScroll:true});
 }
 function letter(){
  if(finished)return;step='letter';content.className='story-content invitation-content opened';content.replaceChildren();
  const scroll=el('div','letter-scroll');const card=el('article','letter');card.tabIndex=-1;card.setAttribute('aria-label','The invitation to Sunpetal Valley');
  for(const corner of ['top-left','top-right','bottom-left','bottom-right']){const flourish=el('span','letter-corner '+corner);flourish.setAttribute('aria-hidden','true');card.append(flourish);}
  const header=el('header','letter-heading');header.append(flowerSeal(),el('span','letter-kicker','✧  A golden-flower invitation  ✧'),el('h2','',LETTER.title));card.append(header,el('p','greeting',LETTER.greeting));
  for(const p of LETTER.body)card.append(el('p','',p));
  const signature=el('div','letter-signature');signature.append(flowerSeal(),el('p','signoff','— '+LETTER.signoff));card.append(signature,el('p','enclosed',LETTER.enclosed));scroll.append(card);
  const action=el('div','letter-action'),go=el('button','letter-begin','✿  Begin your adventure');go.type='button';go.onclick=finish;action.append(go);content.append(scroll,action);skip.textContent='Skip letter';skip.onclick=finish;scroll.scrollTop=0;card.focus({preventScroll:true});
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
