// Cozy meal boosts. Eating a cooked dish gives a gentle boost for a few minutes, matched to the kind of food, so cooking feeds
// back into what she already loves doing: walking the town, fishing, hunting, foraging, giving gifts and cooking itself.
// Nothing here can fail or punish. One meal is active at a time; eating again swaps or extends it.
export const BUFFS={
  stride:{name:'Spring in your step',icon:'👟',about:'You walk a little faster.'},
  lucky:{name:'Lucky bite',icon:'🎣',about:'Fish bite sooner and stay on the hook longer.'},
  steady:{name:'Steady hands',icon:'🏹',about:'A wider sweet spot when you draw the bow.'},
  warm:{name:'Warm belly',icon:'🧺',about:'Foraging sometimes turns up an extra one.'},
  cheer:{name:'Sweet cheer',icon:'💖',about:'Gifts to villagers mean a little more.'},
  calm:{name:'Calm hands',icon:'🍵',about:'The stirring pointer moves slower at the stove.'}
};
const BY_CAT={Breakfast:['stride'],'Sides and salads':['stride'],'Fish and shellfish':['lucky'],Game:['steady'],'Soups and stews':['warm'],'Baking and sweets':['cheer'],Drinks:['calm'],Holiday:['stride','warm']};
export const kindsFor=recipe=>BY_CAT[recipe?.cat]||['stride'];
export const minutesFor=stars=>[4,6,8][Math.min(2,Math.max(0,(stars|0)-1))];
export const describe=kinds=>kinds.map(k=>BUFFS[k]?.name).filter(Boolean).join(' and ');

let getMeal=()=>null;
export const bindMeal=fn=>{getMeal=fn;};
const kindsOf=m=>Array.isArray(m?.kinds)&&m.kinds.length?m.kinds:['stride']; // meals saved before boosts existed were a walking boost
export const has=kind=>{const meal=getMeal();return Boolean(meal&&meal.until>Date.now()&&kindsOf(meal).includes(kind));};

// A small chip under the level badge shows what she is enjoying and how long is left.
export function createBuffChip(getMeal){
  const chip=document.createElement('div');chip.id='meal-chip';chip.hidden=true;
  chip.style.cssText='position:fixed;left:14px;top:84px;z-index:40;background:rgba(255,248,243,.94);border-radius:999px;padding:5px 12px 5px 9px;font:800 12.5px inherit;font-family:inherit;color:#7a4a5c;box-shadow:0 2px 10px rgba(90,40,70,.18);pointer-events:none;white-space:nowrap';
  document.body.append(chip);
  const tick=()=>{
    const m=getMeal();
    if(!m||!(m.until>Date.now())){chip.hidden=true;return;}
    const left=Math.ceil((m.until-Date.now())/1000),kinds=kindsOf(m);
    chip.textContent=kinds.map(k=>BUFFS[k]?.icon||'').join('')+' '+describe(kinds)+' · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
    chip.title=kinds.map(k=>BUFFS[k]?.about).join(' ');chip.hidden=false;
  };
  tick();setInterval(tick,500);
  return chip;
}
