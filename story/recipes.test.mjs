// Every recipe ingredient must be obtainable: bought at the market, foraged, fished, hunted, or grown.
import {RECIPES,ING,INGREDIENTS,FORAGE,FISH,HUNT,GROUPS,groupMembers} from '../reef-cook-data.js';
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m);}};
const foraged=new Set(Object.values(FORAGE).flatMap(f=>f.variants.map(v=>v.id)));
const fished=new Set([...FISH.fresh,...FISH.sea].map(f=>f.id));
const hunted=new Set(Object.values(HUNT));
const how=id=>{const i=ING[id];if(!i)return null;if(i.buy>0)return 'market';if(i.crop)return 'garden';if(foraged.has(id))return 'forage';if(fished.has(id))return 'fish';if(hunted.has(id))return 'hunt';return null;};
for(const r of RECIPES){
  for(const id of Object.keys(r.needs||{})){
    if(id in GROUPS){ok(groupMembers(id).some(m=>how(m.id)),r.id+' group '+id+' has no obtainable member');continue;}
    ok(how(id),r.id+' needs '+id+' which cannot be obtained');
  }
}
const holiday=RECIPES.filter(r=>r.cat==='Holiday');
ok(holiday.length>=5,'five holiday dishes');
console.log(holiday.map(r=>r.id+': '+Object.keys(r.needs).map(i=>i+'('+(how(i)||'group')+')').join(', ')).join('\n'));
console.log('recipes',RECIPES.length,'pass',pass,'fail',fail);
