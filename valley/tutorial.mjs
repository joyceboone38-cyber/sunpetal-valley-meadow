// Action-backed onboarding for the redesigned valley. No legacy character or save reset.
import {readTravelState,PLAYER_LOOKS} from './world-travel.mjs?v=coop-1';
import {BASE_LOOK} from './player-look-data.mjs';
export const TUTORIAL_KEY='sunpetal-tutorial-v1';
export const LESSONS=Object.freeze([
 {id:'walk',title:'Take your first steps',instructions:'Follow my glow! Use the joystick on mobile, or WASD / arrow keys on a keyboard. Walk forward or to the side.'},
 {id:'tree',title:'Discover the Everlasting Bloom',instructions:'Come with me to the Everlasting Bloom! Walk into the village and find the dormant tree in the center of the square.'},
 {id:'buy',title:'Visit a shop',instructions:'Walk into a shop, approach the counter, and buy an item. Try the bakery or flower shop.'},
 {id:'decorate',title:'Make the valley your own',instructions:'Open Decorate, choose an item or set, find a clear space, and press Place.'},
 {id:'travel',title:'Explore another biome',instructions:'There’s a whole valley beyond the plaza! Approach a magical gate or bus stop, choose Forest Path or another destination, and travel there.'},
 {id:'gather',title:'Gather something useful',instructions:'Walk near a berry, herb, mushroom or other find and tap the nearby Gather or Catch action in any biome.'},
 {id:'plant',title:'Plant something new',instructions:'Find a clear patch of soil in the Meadow or on your personal lot. Open Garden, dig a small hole, and plant a starter seed.'},
 {id:'water',title:'Water your seed',instructions:'Stand near the planted seed and water it. Crops grow while you explore; some need a second watering.'},
 {id:'harvest',title:'Harvest your first crop',instructions:'Return to your garden when a crop is ripe. Tap Harvest to add it to your bag.'},
 {id:'cook',title:'Make something delicious',instructions:'Visit a picnic cookout, bakery stove or a home kitchen. Open the cookbook and prepare a recipe from your bag and pantry.'},
 {id:'fish',title:'Catch your first fish',instructions:'Walk to the end of a fishing pier at Willowfen Marsh, East Hills or Beach & Sea. Cast, wait for a bite, and reel it in.'},
]);
const ids=new Set(LESSONS.map(x=>x.id));
let panel=null,visible=true,activePlayer=null,sessionState={done:[],hidden:false};
export function readTutorial(player=BASE_LOOK[readTravelState().player],storage=globalThis.localStorage){
 try{let row=JSON.parse(storage?.getItem(TUTORIAL_KEY)||'{}')?.[player];return {done:Array.isArray(row?.done)?[...new Set(row.done.filter(x=>ids.has(x)))]:[],hidden:!!row?.hidden}}catch{return {done:[],hidden:false}}
}
export function recordTutorial(player,id,storage=globalThis.localStorage){
 if(!ids.has(id))return false;try{const all=JSON.parse(storage?.getItem(TUTORIAL_KEY)||'{}');const row=readTutorial(player,storage);if(row.done.includes(id))return false;row.done.push(id);all[player]=row;storage?.setItem(TUTORIAL_KEY,JSON.stringify(all));return true}catch{return false}
}
export function tutorialAction(id){
 if(!ids.has(id))return;
 const player=activePlayer??BASE_LOOK[readTravelState().player];if(sessionState.done.includes(id)&&activePlayer===player)return;
 recordTutorial(player,id);if(activePlayer===player){if(!sessionState.done.includes(id))sessionState.done.push(id);render()}
}
function rememberHidden(hidden){sessionState.hidden=hidden;try{const all=JSON.parse(localStorage.getItem(TUTORIAL_KEY)||'{}');all[activePlayer]={...readTutorial(activePlayer),hidden};localStorage.setItem(TUTORIAL_KEY,JSON.stringify(all))}catch{}}
function render(){
 if(!panel)return;
 const done=sessionState.done,step=LESSONS.find(x=>!done.includes(x.id));panel.querySelector('[data-tutorial-progress]').textContent=done.length+' / '+LESSONS.length;panel.querySelector('[data-tutorial-title]').textContent=step?.title??'Ready to explore!';
 panel.querySelector('[data-tutorial-copy]').textContent=step?.instructions??'Wonderful! You learned the basics. Keep exploring and make Sunpetal yours.';
 const list=panel.querySelector('[data-tutorial-list]');list.replaceChildren();
 for(const lesson of LESSONS){const li=document.createElement('li');li.textContent=(done.includes(lesson.id)?'✓ ':'○ ')+lesson.title;li.classList.toggle('done',done.includes(lesson.id));list.append(li)}
 panel.querySelector('[data-tutorial-body]').hidden=sessionState.hidden;
 panel.querySelector('[data-tutorial-hide]').textContent=sessionState.hidden?'Show guide':'Hide guide';
 document.body.dataset.tutorialProgress=String(done.length);
}
export function mountTutorial(){
 activePlayer=BASE_LOOK[readTravelState().player];sessionState=readTutorial(activePlayer);
 panel=document.createElement('section');panel.className='sunpetal-tutorial';panel.setAttribute('aria-label','Getting started');panel.innerHTML='<div class="tutorial-head"><strong>✦ Seedlight · Hello, '+PLAYER_LOOKS[activePlayer]+'</strong><span data-tutorial-progress></span></div><button class="tutorial-toggle" data-tutorial-hide type="button">Hide guide</button><div data-tutorial-body><h3 data-tutorial-title></h3><p data-tutorial-copy aria-live="polite"></p><details><summary>All lessons</summary><ol data-tutorial-list></ol></details></div>';
 document.querySelector('aside')?.prepend(panel);
 const css=document.createElement('style');css.textContent='.sunpetal-tutorial{background:#fff6e2;border:1px solid #d6bd93;border-radius:16px;padding:12px;margin-bottom:12px;color:#4a654d}.tutorial-head{display:flex;justify-content:space-between;gap:10px;align-items:center}.tutorial-head strong{font:700 17px Georgia}.tutorial-head span{font-size:12px;color:#7f725d}.sunpetal-tutorial h3{font:700 19px Georgia;margin:9px 0 5px;color:#366449}.sunpetal-tutorial p{font-size:13px;line-height:1.45;margin:4px 0 10px}.sunpetal-tutorial ol{list-style:none;padding:0;font-size:12px}.sunpetal-tutorial li{margin:6px 0}.sunpetal-tutorial li.done{color:#467c53;font-weight:600}.sunpetal-tutorial small{display:block;margin-top:8px;color:#8c765b}.tutorial-toggle{margin-top:5px;padding:5px 9px!important;font-size:12px!important}';document.head.append(css);
 panel.querySelector('[data-tutorial-hide]').onclick=()=>{rememberHidden(!sessionState.hidden);render()};render();return panel;
}
