// Hobbies and the Collection book. Four hobbies (gardening, fishing, foraging, cooking) each level on their own from
// the same gameplay events the quests use, and each level gives a small real perk. Everything the player catches,
// grows, picks or cooks is logged in the Collection. Nothing here polls; it only listens to the event bus.
import {story,saveStory} from './state.js';
import {on} from './events.js';
import {crops} from '../reef-crops.js';
import {ING,FISH,INGREDIENTS,RECIPES} from '../reef-cook-data.js';

export const HOBBY_MAX=10;
export const HOBBIES={
  gardening:{label:'Gardening',icon:'🌱',perk:L=>{const q=qualityChances(L);return 'Lucky harvests '+(L-1)*2+'% more likely'+(q.silver?'. Silver crops '+Math.round(q.silver*100)+'%':'')+(q.gold?', gold '+Math.round(q.gold*100)+'%':'');}},
  fishing:{label:'Fishing',icon:'🎣',perk:L=>'The green reeling bar is '+Math.round((L-1)*8.6)+'% wider'},
  foraging:{label:'Foraging',icon:'🧺',perk:L=>L>=3?'Every pick gives '+perkPick(L)+' extra':'Extra picks start at level 3'},
  cooking:{label:'Cooking',icon:'🍳',perk:L=>'Dishes sell for '+(L-1)*4+'% more'}
};
// Crop quality: silver sells for 25% more, gold for 50% more. Silver starts at gardening level 3, gold at level 6.
export const QUALITY_MULT={silver:1.25,gold:1.5};
export const qualityChances=L=>({silver:L>=3?.05*(L-2):0,gold:L>=6?.03*(L-5):0});
export function rollCropQuality(){
  const q=qualityChances(hobbyLevel('gardening')),r=Math.random();
  return r<q.gold?'gold':r<q.gold+q.silver?'silver':null;
}
const perkPick=L=>(L>=3?1:0)+(L>=6?1:0)+(L>=9?1:0);
export const xpForHobbyLevel=L=>L<=1?0:25*(L-1)*L/2;   // total xp to reach level L: 25, 75, 150, 250 ...

const state=()=>{
  const s=story();
  if(!s.hobbies)s.hobbies={};
  for(const k of Object.keys(HOBBIES))if(typeof s.hobbies[k]!=='number')s.hobbies[k]=0;
  if(!s.collection)s.collection={};
  for(const k of ['fish','crop','forage','dish'])if(!s.collection[k])s.collection[k]={};
  return s;
};
export function hobbyLevel(id){const xp=state().hobbies[id]||0;let L=1;while(L<HOBBY_MAX&&xp>=xpForHobbyLevel(L+1))L++;return L;}
export function hobbyInfo(id){
  const xp=state().hobbies[id]||0,L=hobbyLevel(id),max=L>=HOBBY_MAX;
  const lo=xpForHobbyLevel(L),hi=xpForHobbyLevel(L+1);
  return {id,level:L,xp,into:xp-lo,span:max?0:hi-lo,max,next:max?null:HOBBIES[id].perk(L+1),now:L>1?HOBBIES[id].perk(L):null};
}

let notify=()=>{};
function addHobbyXp(id,n){
  if(!(n>0))return;
  const s=state(),before=hobbyLevel(id);
  s.hobbies[id]+=n;saveStory();
  const after=hobbyLevel(id);
  if(after>before)notify({hobby:id,label:HOBBIES[id].label,level:after,perk:HOBBIES[id].perk(after)});
}

// ---- perks the rest of the game reads ----
export const luckyHarvestBonus=()=>(hobbyLevel('gardening')-1)*.02;
export const fishBarBonus=()=>(hobbyLevel('fishing')-1)*.012;      // added to the half-width of the green bar (.14 at level 1)
export const forageExtra=()=>perkPick(hobbyLevel('foraging'));
export const dishPriceFactor=()=>1+(hobbyLevel('cooking')-1)*.04;

// ---- collection ----
const FISH_IDS=new Set([...FISH.fresh,...FISH.sea].map(f=>f.id));
const FORAGE_KINDS=new Set(['berry','herb','mushroom','nut','treasure']);
const FORAGE_IDS=new Set(INGREDIENTS.filter(i=>FORAGE_KINDS.has(i.kind)).map(i=>i.id));
const bump=(group,id,n=1,extra)=>{
  const g=state().collection[group],first=!g[id];
  g[id]={...(g[id]||{n:0}),n:(g[id]?.n||0)+n,...(extra||{})};
  return first;
};
export function collectionData(){
  const c=state().collection;
  const row=(group,list)=>({group,items:list.map(i=>({...i,got:c[group][i.id]||null}))});
  return [
    {title:'Fish',...row('fish',[...FISH.fresh,...FISH.sea].map(f=>({id:f.id,name:ING[f.id]?.name||f.id,icon:ING[f.id]?.icon||'🐟'})))},
    {title:'Crops',...row('crop',crops.map(x=>({id:x.id,name:x.name,icon:'🌸',color:x.bloom})))},
    {title:'Foraged',...row('forage',INGREDIENTS.filter(i=>FORAGE_KINDS.has(i.kind)).map(i=>({id:i.id,name:i.name,icon:i.icon})))},
    {title:'Dishes',...row('dish',RECIPES.map(r=>({id:r.id,name:r.name,icon:r.icon||'🍽️'})))}
  ];
}

export function startHobbies(h={}){
  notify=h.notify||notify;
  state();
  on('plant-crop',()=>addHobbyXp('gardening',2));
  on('water-crop',()=>addHobbyXp('gardening',1));
  on('harvest-crop',e=>{
    addHobbyXp('gardening',4*Math.max(1,Math.min(e.count||1,3)));
    if(e.crop&&bump('crop',e.crop,e.count||1))notify({collected:'crop',id:e.crop,name:crops.find(x=>x.id===e.crop)?.name});
    saveStory();
  });
  on('catch-fish',e=>{
    addHobbyXp('fishing',8);
    if(e.fish&&FISH_IDS.has(e.fish)&&bump('fish',e.fish,1))notify({collected:'fish',id:e.fish,name:ING[e.fish]?.name});
    saveStory();
  });
  on('collect-item',e=>{
    if(!FORAGE_IDS.has(e.item))return;
    addHobbyXp('foraging',3);
    if(bump('forage',e.item,e.count||1))notify({collected:'forage',id:e.item,name:ING[e.item]?.name});
    saveStory();
  });
  on('cook-meal',e=>{
    const stars=Math.max(0,Math.min(5,e.stars||0));
    addHobbyXp('cooking',10+stars*4);
    if(e.recipe){
      const g=state().collection.dish,prev=g[e.recipe];
      const first=bump('dish',e.recipe,1,{stars:Math.max(stars,prev?.stars||0)});
      if(first)notify({collected:'dish',id:e.recipe,name:RECIPES.find(r=>r.id===e.recipe)?.name});
    }
    saveStory();
  });
}
