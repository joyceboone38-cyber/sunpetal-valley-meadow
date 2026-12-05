import "./reef-save.js";
// Buying a home: every village home is for sale. The first one is free (Grandma's inheritance), the rest cost shells.
const KEY='sunpetal-homes-v1';
const prices={'Green_Leaf_Cottage.glb':450,'Pink_Mushroom_Cottage.glb':650,'Purple_Flower_Cottage.glb':550};
const listeners=new Set();
let state={owned:{},freeUsed:false,letterSeen:false};
try{
  const saved=JSON.parse(localStorage.getItem(KEY));
  if(saved&&typeof saved==='object'){
    if(saved.owned&&typeof saved.owned==='object')for(const [id,value] of Object.entries(saved.owned))if(value===true)state.owned[String(id).slice(0,40)]=true;
    state.freeUsed=saved.freeUsed===true;
    state.letterSeen=saved.letterSeen===true;
  }
}catch{}
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}
  for(const listener of listeners)listener(state);
}
export const homeStore={
  subscribe(listener){listeners.add(listener);listener(state);return()=>listeners.delete(listener);},
  owned:id=>state.owned[id]===true,
  get freeAvailable(){return !state.freeUsed;},
  get letterSeen(){return state.letterSeen;},
  markLetterSeen(){state.letterSeen=true;save();},
  priceOf(building){return state.freeUsed?(prices[building.file]??500):0;},
  listPrice:building=>prices[building.file]??500,
  count:()=>Object.keys(state.owned).length,
  // spend(price) must return true when the shells were taken.
  buy(building,spend){
    if(state.owned[building.id])return false;
    const price=this.priceOf(building);
    if(price>0&&!spend(price))return false;
    state.owned[building.id]=true;
    state.freeUsed=true;
    save();
    return true;
  }
};

export function createHomeDialog(){
  const dialog=document.querySelector('#home-dialog');
  const title=dialog.querySelector('h2');
  const body=dialog.querySelector('p');
  const row=dialog.querySelector('.home-actions');
  return function show({heading,text,buttons}){
    title.textContent=heading;
    body.textContent=text;
    row.replaceChildren();
    for(const {label,run,primary,disabled} of buttons){
      const button=document.createElement('button');
      button.type='button';
      button.textContent=label;
      if(primary)button.className='primary';
      button.disabled=!!disabled;
      button.addEventListener('click',()=>{dialog.close();run?.();});
      row.append(button);
    }
    if(!dialog.open)dialog.showModal();
  };
}
