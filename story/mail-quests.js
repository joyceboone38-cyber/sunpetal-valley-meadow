// Elena the mail carrier hands out repeatable errands, only when you ask her. Five completed per day, with big shell rewards.
// One errand at a time. Progress counts only after you accept, so old work never counts and rewards can only be claimed once.
import {story,saveStory} from './state.js';
import {on,emit} from './events.js';

export const MAIL_DAILY_MAX=5;
// Rewards climb through the day: the fifth parcel pays the most.
export const MAIL_REWARDS=[200,260,330,410,520];
const SHOPS={bakery:'Baker',cafe:'Cafe Keeper',flower_shop:'Florist',general_store:'Shopkeeper',boutique:'Fisherman',craft_workshop:'Crafter'};
const pick=a=>a[Math.floor(Math.random()*a.length)];
// Each template builds an errand: what to do, which event counts, how many.
const TEMPLATES=[
  {kind:'deliver',make:()=>{const id=pick(Object.keys(SHOPS));return {text:'Deliver a parcel to the '+SHOPS[id]+(id==='boutique'?' at the beach.':' in the plaza.'),event:'talk-npc',match:{npc:id,kind:'shopkeeper'},need:1,verb:'Deliver'};}},
  {kind:'deliver',make:()=>{const id=pick(Object.keys(SHOPS));return {text:'Take this letter to the '+SHOPS[id]+'. They are expecting it.',event:'talk-npc',match:{npc:id,kind:'shopkeeper'},need:1,verb:'Deliver'};}},
  {kind:'harvest',make:()=>({text:'Customers are asking for fresh produce. Harvest 4 crops.',event:'harvest-crop',match:{},need:4,verb:'Harvest'})},
  {kind:'plant',make:()=>({text:'A seed delivery came in for you. Plant 3 seeds.',event:'plant-crop',match:{},need:3,verb:'Plant'})},
  {kind:'water',make:()=>({text:'The gardens look thirsty. Water 5 crops.',event:'water-crop',match:{},need:5,verb:'Water'})},
  {kind:'fish',make:()=>({text:'The cafe needs fish for tonight. Catch 2 fish.',event:'catch-fish',match:{},need:2,verb:'Catch'})},
  {kind:'cook',make:()=>({text:'Someone sent a recipe card. Cook 1 meal.',event:'cook-meal',match:{},need:1,verb:'Cook'})},
  {kind:'forage',make:()=>({text:'A parcel of tools is overdue. Gather or clear 4 things around the valley.',event:'clear-resource',match:{},need:4,verb:'Gather'})}
];
const dayKey=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
function rec(){
  const s=story();
  if(!s.mail||typeof s.mail!=='object')s.mail={day:dayKey(),done:0,active:null,last:null};
  if(s.mail.day!==dayKey()){s.mail.day=dayKey();s.mail.done=0;s.mail.active=null;}   // a new day wipes the count and any unfinished parcel
  return s.mail;
}
let hooks={addShells:()=>{},notice:()=>{}};
export function startMailQuests(h={}){
  hooks={...hooks,...h};
  on('*',evt=>{
    const m=rec(),a=m.active;if(!a||a.ready)return;
    if(evt.type!==a.event)return;
    if(!Object.entries(a.match||{}).every(([k,v])=>evt[k]===v))return;
    a.have=Math.min(a.need,a.have+(evt.count||1));
    if(a.have>=a.need){a.ready=true;hooks.notice('Errand done! Go back to Elena for your pay.');}
    saveStory();
  });
}
export function mailState(){
  const m=rec(),a=m.active;
  return {done:m.done,max:MAIL_DAILY_MAX,left:Math.max(0,MAIL_DAILY_MAX-m.done),active:a,reward:MAIL_REWARDS[Math.min(m.done,MAIL_REWARDS.length-1)],finishedToday:m.done>=MAIL_DAILY_MAX};
}
// Ask Elena for an errand. Returns the errand, or null when the daily five are done or one is already open.
export function requestMail(){
  const m=rec();
  if(m.done>=MAIL_DAILY_MAX||m.active)return null;
  let t;for(let i=0;i<6;i++){t=pick(TEMPLATES);if(t.kind!==m.last)break;}   // avoid the same kind twice in a row
  const e=t.make();
  m.active={kind:t.kind,text:e.text,event:e.event,match:e.match,need:e.need,have:0,ready:false,reward:MAIL_REWARDS[m.done],verb:e.verb};
  m.last=t.kind;saveStory();hooks.notice('New errand from Elena: '+e.verb);
  return m.active;
}
// Hand in a finished errand. Pays once, then clears the slot.
export function claimMail(){
  const m=rec(),a=m.active;
  if(!a||!a.ready)return 0;
  m.active=null;m.done+=1;saveStory();
  hooks.addShells(a.reward);emit('mail-delivered',{count:m.done});
  hooks.notice('Elena paid you '+a.reward+' shells! ('+m.done+' of '+MAIL_DAILY_MAX+' today)');
  return a.reward;
}
// Give up the current errand without penalty and without it counting toward the five.
export function dropMail(){const m=rec();if(!m.active)return false;m.active=null;saveStory();return true;}
