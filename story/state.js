// Persistent story state: one JSON blob under one key, with a version field so later chapters can migrate it.
// Everything that grants something (rewards, starter items) is recorded here so a retry can never grant twice.
export const STORY_KEY='sunpetal-story-v1';
const VERSION=1;
const blank=()=>({v:VERSION,chapter:1,flags:{},quests:{},tracked:null,granted:{},dialogue:{seen:{},choices:{}},world:{bloomStage:0},relations:{},items:{},level:1,xp:0,xpSeen:{},xpDay:null,history:[]});
const storage=()=>{try{return globalThis.localStorage||null;}catch{return null;}};
function migrate(o){
  const s={...blank(),...(o&&typeof o==='object'?o:{})};
  if(!Array.isArray(s.history))s.history=[];
  for(const k of ['flags','quests','granted','world','relations','items'])if(!s[k]||typeof s[k]!=='object')s[k]=blank()[k];
  if(!s.dialogue||typeof s.dialogue!=='object')s.dialogue=blank().dialogue;
  s.dialogue.seen=s.dialogue.seen||{};s.dialogue.choices=s.dialogue.choices||{};
  s.v=VERSION;return s;
}
let state=blank();
const subs=new Set();
export function loadStory(){
  try{const raw=storage()?.getItem(STORY_KEY);state=migrate(raw?JSON.parse(raw):null);}catch{state=blank();}
  return state;
}
export function saveStory(){
  try{storage()?.setItem(STORY_KEY,JSON.stringify(state));}catch{}
  for(const fn of subs)fn(state);
}
export const story=()=>state;
export const subscribe=fn=>{subs.add(fn);return()=>subs.delete(fn);};
export const flag=name=>state.flags[name];
export function setFlag(name,value=true){if(state.flags[name]===value)return;state.flags[name]=value;saveStory();}
// grantOnce: runs the grant a single time per key, even across reloads and reconnects.
export function grantOnce(key,run){
  if(state.granted[key])return false;
  state.granted[key]=Date.now();saveStory();
  try{run?.();}catch(error){console.error('grant',key,error);}
  return true;
}
export function resetStoryForTests(){state=blank();}
