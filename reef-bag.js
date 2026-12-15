// The Bag: one list of everything she carries, grouped, openable from anywhere (the Bag button in the top-right row).
// It only reads the cooking stock (larder and garden pantry), so the bag and the larder always show the same numbers.
import {RECIPE_BY_ID} from './reef-cook-data.js';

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
.bag-tools{display:flex;gap:9px;flex-wrap:wrap;margin-top:12px}
.bag-tool{display:flex;align-items:center;gap:10px;background:#fff;border:2px solid #f5d6e2;border-radius:16px;padding:8px 12px;box-shadow:0 3px 0 #f0c3d6;font:700 14px system-ui,sans-serif;color:#5a3a4a;cursor:pointer}
.bag-tool .ic{font-size:26px}
.bag-tool small{display:block;font-weight:600;font-size:11px;color:#a07a8a}
.bag-tool.on{border-color:#ff8fb1;background:#fff0f5}
.bag-empty{padding:36px 10px;text-align:center;font-size:14px;line-height:1.5;color:#8a6a7a}
html.hud2 #bag-open::before{content:"🎒"}
`;
// Tools (free digging): tools = {list:[{id,name,icon,note}], holding:()=>id|null, hold:id|null=>void}
export function createBag(cooking,tools=null){
  if(!document.getElementById('bag-css')){const s=document.createElement('style');s.id='bag-css';s.textContent=CSS;document.head.append(s);}
  const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
  const root=el('div','bag');root.hidden=true;
  const card=el('div','bag-card'),head=el('div','bag-head'),title=el('div','bag-title','Bag'),chip=el('div','bag-chip'),x=el('button','bag-x','✕');x.type='button';x.setAttribute('aria-label','Close the bag');
  const body=el('div','bag-body');head.append(title,chip,x);card.append(head,body);root.append(card);document.body.append(root);
  function render(){
    const items=Object.values(cooking.ingredients).filter(i=>cooking.stock(i.id)>0);
    const dishes=Object.entries(cooking.state.dishes||{}).map(([k,n])=>{const [id,st]=k.split(':'),r=RECIPE_BY_ID[id];return r&&n>0?{r,n,stars:+st}:null;}).filter(Boolean);
    const total=items.reduce((s,i)=>s+cooking.stock(i.id),0)+dishes.reduce((s,d)=>s+d.n,0);
    chip.textContent=total+(total===1?' item':' items');
    body.replaceChildren();
    // Tools first, like Animal Crossing's tool ring: tap to hold, tap again to put away
    if(tools){
      const sec=el('section','bag-group'),h=el('h3','','🧰 Tools'),row=el('div','bag-tools');
      for(const t of tools.list){
        const on=tools.holding()===t.id,b=el('button','bag-tool'+(on?' on':''));b.type='button';
        const txt=el('span','',(on?'Put away the ':'Hold the ')+t.name.toLowerCase());txt.append(el('small','',on?'In your hand':t.note));
        b.append(el('span','ic',t.icon),txt);
        b.onclick=()=>{tools.hold(on?null:t.id);hide();};
        row.append(b);
      }
      sec.append(h,row);body.append(sec);
    }
    if(!total){body.append(el('div','bag-empty','Your bag is empty.\nPick berries and herbs in the woods, fish at the pier, or hunt in the forest and it all goes in here.'));body.lastChild.style.whiteSpace='pre-line';return;}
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
      for(const d of dishes){const t=el('div','bag-tile');t.append(el('div','ic',d.r.icon),el('div','nm',d.r.name),el('div','st','★'.repeat(d.stars)),el('div','ct','×'+d.n));grid.append(t);}
      sec.append(h,grid);body.append(sec);
    }
  }
  let timer=0;
  const show=()=>{render();root.hidden=false;clearInterval(timer);timer=setInterval(render,600);};
  const hide=()=>{root.hidden=true;clearInterval(timer);};
  x.onclick=hide;root.addEventListener('click',e=>{if(e.target===root)hide();});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.hidden){hide();e.stopPropagation();}},true);
  // the button sits with the other top-right icons (the HUD adopts anything listed in its icon row)
  const btn=el('button','','Bag');btn.type='button';btn.id='bag-open';
  const anchor=document.querySelector('#life-open');anchor?.parentElement?.insertBefore(btn,anchor);btn.onclick=()=>root.hidden?show():hide();
  return {show,hide,get isOpen(){return !root.hidden;}};
}
