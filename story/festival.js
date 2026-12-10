// The Festival Tree. During the Winter Festival everyone hangs holiday dishes on the big tree in the Events area.
// The tree grows through three stages (ornaments, lights, full glow). Your offerings and your friend's add together.
// A stage is paid out once per player. Up to 3 offerings per player per day so it lasts the whole festival.
import {story,saveStory} from './state.js';
import {winterFestival} from './seasonal.js';

export const TREE={stages:[6,18,36],rewards:[50,100,300],perDay:3,offerReward:40,names:['bare','ornaments','lights','full glow']};
const dayKey=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
const rec=()=>{const s=story();if(!s.festival)s.festival={mine:0,theirs:0,claimed:0,day:'',today:0};const f=s.festival;if(f.day!==dayKey()){f.day=dayKey();f.today=0;}return f;};
export const treeCount=()=>{const f=rec();return f.mine+f.theirs;};
export const treeStage=()=>{const c=treeCount();return c>=TREE.stages[2]?3:c>=TREE.stages[1]?2:c>=TREE.stages[0]?1:0;};
export const myOfferings=()=>rec().mine;
export function treeInfo(){
  const f=rec(),stage=treeStage(),next=TREE.stages[stage]??null;
  return {count:f.mine+f.theirs,mine:f.mine,theirs:f.theirs,stage,stageName:TREE.names[stage],next,left:Math.max(0,TREE.perDay-f.today),festival:winterFestival().active,full:stage>=3};
}
let hooks={addShells:()=>{},notice:()=>{},sendCount:()=>{}};
export function startFestival(h={}){hooks={...hooks,...h};claim();}
// Pay out any stage you have not been paid for yet (also runs when your friend's offerings push the tree forward).
function claim(){
  const f=rec(),stage=treeStage();let paid=0;
  while(f.claimed<stage){paid+=TREE.rewards[f.claimed];f.claimed++;}
  if(paid){saveStory();hooks.addShells(paid);hooks.notice('The Festival Tree grew! Everyone gets '+paid+' shells.');}
}
// The caller has already taken a holiday dish from the player. Returns {ok,reward} or {ok:false,reason}.
export function offerToTree(){
  const f=rec();
  if(!winterFestival().active)return {ok:false,reason:'over'};
  if(f.today>=TREE.perDay)return {ok:false,reason:'limit'};
  f.mine++;f.today++;saveStory();
  hooks.addShells(TREE.offerReward);hooks.sendCount(f.mine);
  const before=f.claimed;claim();
  return {ok:true,reward:TREE.offerReward,grew:f.claimed>before,stage:treeStage()};
}
// Friend's count arrives over co-op. Only goes up.
export function setPartnerOfferings(n){
  if(!Number.isInteger(n)||n<0||n>999)return;
  const f=rec();if(n<=f.theirs)return;
  f.theirs=n;saveStory();claim();
}
