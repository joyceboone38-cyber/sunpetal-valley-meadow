// The Bag: one list of everything she carries, grouped, openable from anywhere (the Bag button in the top-right row).
// It only reads the cooking stock (larder and garden pantry), so the bag and the larder always show the same numbers.
import {RECIPE_BY_ID} from './reef-cook-data.js?v=cottage-table-food-1';
import {TABLE_FOOD,prepareTableFood} from './reef-table-food.js?v=cottage-table-food-1';

const GROUPS=[
  {title:'Berries and herbs',icon:'🍓',has:i=>!i.crop&&(i.kind==='berry'||i.kind==='herb')},
  {title:'Mushrooms and nuts',icon:'🍄',has:i=>!i.crop&&(i.kind==='mushroom'||i.kind==='nut')},
  {title:'Fish',icon:'🐟',has:i=>!i.crop&&(i.kind==='fish'||i.kind==='shellfish')},
  {title:'Meat',icon:'🍗',has:i=>!i.crop&&i.kind==='game'},
  {title:'Hunt goods',icon:'🪶',has:i=>!i.crop&&i.kind==='hunt'},
  {title:'Crops',icon:'🌱',has:i=>Boolean(i.crop)||i.kind==='veg'},
  {title:'Market goods',icon:'🧺',has:()=>true}
];
const CSS=`
.bag{position:fixed;inset:0;z-index:61;display:flex;align-items:center;justify-content:center;background:rgba(70,40,60,.45);backdrop-filter:blur(3px);font-family:system-ui,sans-serif}
.bag[hidden]{display:none}
.bag-card{width:min(94vw,660px);max-height:min(86vh,720px);background:#fff8f3;border-radius:22px;box-shadow:0 18px 60px rgba(90,40,70,.4);display:flex;flex-direction:column;overflow:hidden;color:#5a3a4a}
.bag-head{display:flex;align-items:center;gap:10px;padding:12px 16px;background:linear-gradient(90deg,#ffd9e4,#ffe9d2)}
.bag-title{font-weight:800;font-size:19px;margin-right:auto}
.bag-chip{background:#fff;border-radius:999px;padding:4px 11px;font-size:13px;font-weight:700}
.bag-x{border:0;background:#fff;border-radius:999px;width:34px;height:34px;font-size:16px;font-weight:800;color:#a05a7a;cursor:pointer;box-shadow:0 2px 0 #e9b3cb}
.bag-body{overflow:auto;padding:6px 16px 18px}
.bag-group h3{margin:16px 0 8px;font-size:14px;font-weight:800;color:#a05a7a;display:flex;align-items:center;gap:6px}
.bag-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:9px}
.bag-tile{position:relative;background:#fff;border:2px solid #f5d6e2;border-radius:16px;padding:10px 6px 8px;text-align:center;box-shadow:0 3px 0 #f0c3d6}
.bag-tile .ic{font-size:30px;line-height:1.1}
.bag-tile .nm{font-size:12px;font-weight:700;margin-top:4px;line-height:1.15}
.bag-tile .ct{position:absolute;top:-7px;right:-5px;background:#ff8fb1;color:#fff;font-weight:800;font-size:12px;border-radius:999px;padding:2px 8px;box-shadow:0 2px 0 #d9647f}
.bag-tile .st{font-size:11px;color:#e0a030;letter-spacing:1px}
.bag-empty{padding:36px 10px;text-align:center;font-size:14px;line-height:1.5;color:#8a6a7a}
.bag-table-action{margin-top:7px;min-height:40px;border:none;border-radius:14px;background:#f6dce8;color:#542d41;padding:6px 11px;font-weight:800;cursor:pointer}
.bag-table-action[disabled]{cursor:default;opacity:.53}
.bag-table-picker{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;padding:12px;background:#fcf0e5;border:1px solid #edcbb9;border-radius:15px}
.bag-table-picker strong,.bag-table-picker p{width:100%;margin:0}
.bag-table-line{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:6px 8px;border-bottom:1px solid #ebd7cd}
html.hud2 #bag-open::before{content:"🎒"}
`;
export function createBag(cooking,{getView=()=>null,inHome=()=>false}={}){
  if(!document.getElementById('bag-css')){const s=document.createElement('style');s.id='bag-css';s.textContent=CSS;document.head.append(s);}
  const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
  const root=el('div','bag');root.hidden=true;
  const card=el('div','bag-card'),head=el('div','bag-head'),title=el('div','bag-title','Bag'),chip=el('div','bag-chip'),x=el('button','bag-x','✕');x.type='button';x.setAttribute('aria-label','Close the bag');
  const body=el('div','bag-body');head.append(title,chip,x);card.append(head,body);root.append(card);document.body.append(root);
  const state=cooking.state;
  const changed=()=>{cooking.store();signature='';render();};
  let selected='',message='',pending=false,signature='';
  const rowID=e=>e.uid+':'+e.slot;
  const action=(label,run)=>{
    const b=el('button','bag-table-action',label);b.type='button';b.onclick=run;return b;
  };
  const slots=()=>inHome()?getView()?.tableFoodSlots?.()??[]:[];
  function touchMessage(text){message=text;signature='';render();}
  function takeBack(e){
    const on=state.tableDishes??[];
    const at=on.findIndex(v=>rowID(v)===rowID(e)&&v.key===e.key);
    if(at<0)return;
    if((state.dishes[e.key]??0)>=999){touchMessage('Make room in your bag before picking up this dish.');return;}
    on.splice(at,1);
    state.dishes[e.key]=(state.dishes[e.key]??0)+1;
    message=RECIPE_BY_ID[e.key.split(':')[0]].name+' is back in your bag.';
    changed();
  }
  async function placeOn(e){
    if(pending||!selected)return;
    const key=selected;
    const stillFits=()=>Boolean(!root.hidden&&selected===key&&slots().some(v=>rowID(v)===rowID(e))&&(state.dishes[key]??0)>0&&(state.tableDishes?.length??0)<120&&!state.tableDishes?.some(v=>rowID(v)===rowID(e)));
    if(!stillFits()){touchMessage('That spot isn’t free. Try another table.');return;}
    pending=true;touchMessage('Getting your dish ready…');
    try{
      await prepareTableFood(key);
      if(!stillFits()){touchMessage('That spot changed. Your dish is still in your bag.');return;}
      state.tableDishes??=[];
      state.tableDishes.push({uid:e.uid,slot:e.slot,key});
      if(--state.dishes[key]===0)delete state.dishes[key];
      changed();hide();
    }catch{touchMessage('Couldn’t load that dish. It’s still in your bag.');}
    finally{pending=false;if(!root.hidden){signature='';render();}}
  }
  function render(){
    const items=Object.values(cooking.ingredients).filter(i=>cooking.stock(i.id)>0);
    const dishes=Object.entries(cooking.state.dishes||{}).map(([k,n])=>{const [id,st]=k.split(':'),r=RECIPE_BY_ID[id];return r&&n>0?{r,n,stars:+st,key:k}:null;}).filter(Boolean);
    const total=items.reduce((s,i)=>s+cooking.stock(i.id),0)+dishes.reduce((s,d)=>s+d.n,0);
    const on=state.tableDishes??[],here=inHome(), spots=slots();
    const sig=JSON.stringify([items.map(i=>[i.id,cooking.stock(i.id)]), dishes.map(d=>[d.key,d.n]),on,here,spots.map(v=>[rowID(v),v.label]),selected,message,pending]);
    if(signature===sig)return;
    signature=sig;
    chip.textContent=total+(total===1?' item':' items');
    body.replaceChildren();
    if(message){const info=el('p','bag-table-message',message);info.setAttribute('role','status');body.append(info);}
    if(on.length){
      const sec=el('section','bag-group');sec.append(el('h3','','On your tables'));
      if(!here)sec.append(el('p','','Go inside your cottage to pick a dish back up.'));
      for(const e of on){
        const r=RECIPE_BY_ID[e.key.split(':')[0]];if(!r)continue;
        const slot=spots.find(v=>rowID(e)===rowID(v));
        const line=el('div','bag-table-line'),label=r.name+' · '+(slot?.label??'Stored table');
        line.append(el('span','',label));
        if(here)line.append(action('Pick up '+r.name.toLowerCase(),()=>takeBack(e)));
        sec.append(line);
      }
      body.append(sec);
    }
    if(!total&&!on.length){body.append(el('div','bag-empty','Your bag is empty.\nPick berries and herbs in the woods, fish at the pier, or hunt in the forest and it all goes in here.'));body.lastChild.style.whiteSpace='pre-line';return;}
    const used=new Set();
    for(const g of GROUPS){
      const mine=items.filter(i=>!used.has(i.id)&&g.has(i));mine.forEach(i=>used.add(i.id));
      if(!mine.length)continue;
      mine.sort((a,b)=>a.name.localeCompare(b.name));
      const sec=el('section','bag-group'),h=el('h3','',g.icon+' '+g.title),grid=el('div','bag-grid');
      for(const i of mine){const t=el('div','bag-tile');t.title=i.name+' · sells for '+i.sell;t.append(el('div','ic',i.icon),el('div','nm',i.name),el('div','ct','×'+cooking.stock(i.id)));grid.append(t);}
      sec.append(h,grid);body.append(sec);
    }
    if(dishes.length){
      const sec=el('section','bag-group'),h=el('h3','','🍽️ Cooked dishes'),grid=el('div','bag-grid');
      dishes.sort((a,b)=>a.r.name.localeCompare(b.r.name));
      for(const d of dishes){
        const t=el('div','bag-tile');t.append(el('div','ic',d.r.icon),el('div','nm',d.r.name),el('div','st','★'.repeat(d.stars)),el('div','ct','×'+d.n));
        if(here&&TABLE_FOOD[d.r.id]){
          const b=action('Set on table',()=>{selected=selected===d.key?'':d.key;touchMessage('');});
          b.setAttribute('aria-label','Set '+d.r.name.toLowerCase()+' on table');
          b.setAttribute('aria-expanded',String(selected===d.key));t.append(b);
        }else if(here){t.append(el('div','nm','Not placeable yet'));}
        grid.append(t);
      }
      if(selected&&here&&state.dishes[selected]>0){
        const pick=el('div','bag-table-picker'),free=spots.filter(e=>!on.some(v=>rowID(v)===rowID(e)));
        pick.append(el('strong','','Set '+RECIPE_BY_ID[selected.split(':')[0]].name.toLowerCase()+' on…'));
        if(!spots.length)pick.append(el('p','','Place a plain dining or coffee table downstairs first.'));
        else if(!free.length)pick.append(el('p','','Your tables are full. Pick up a dish to make room.'));
        for(const e of free){const b=action(e.label,()=>placeOn(e));b.disabled=pending;pick.append(b);}
        sec.append(h,pick,grid);body.append(sec);return;
      }
      sec.append(h,grid);body.append(sec);
    }
  }
  let timer=0;
  const show=()=>{signature='';message='';root.hidden=false;render();clearInterval(timer);timer=setInterval(render,600);};
  const hide=()=>{root.hidden=true;selected='';signature='';clearInterval(timer);};
  x.onclick=hide;root.addEventListener('click',e=>{if(e.target===root)hide();});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.hidden){hide();e.stopPropagation();}},true);
  // the button sits with the other top-right icons (the HUD adopts anything listed in its icon row)
  const btn=el('button','','Bag');btn.type='button';btn.id='bag-open';
  const anchor=document.querySelector('#life-open');anchor?.parentElement?.insertBefore(btn,anchor);btn.onclick=()=>root.hidden?show():hide();
  return {show,hide,get isOpen(){return !root.hidden;}};
}
