import {sound} from './sunpetal-audio.mjs?v=1';
import { emit as storyEmit } from './story/events.js';
import { dishPriceFactor } from './story/hobbies.js';
import { festivalDishFactor } from './story/seasonal.js';
// The cookbook, larder, market and the stove scene. One overlay with three tabs (Cook, Larder, Market); cooking
// itself plays a little animated stove scene (chopping, sizzling, simmering, baking) with a timing mini-game that
// decides how many stars the dish earns. Ingredients come from foraging, fishing, hunting, the garden or the market.
import {variantSlot,variantKey,variantsOf,variantName,ING,INGREDIENTS,KINDS,GROUPS,isGroup,groupMembers,RECIPES,RECIPE_BY_ID,CATEGORIES,LEVEL_XP,MAX_LEVEL,levelFor,starMultiplier,recipeXp} from './reef-cook-data.js';
import {setBusy,cookFx} from './reef-busy.js';
import {preloadDish} from './reef-dish-pop.js';
import {BUFFS,kindsFor,minutesFor,describe,bindMeal,has,createBuffChip} from './reef-buffs.js';

const CSS=`
.cook{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(70,40,60,.45);backdrop-filter:blur(3px);font-family:inherit}
.cook[hidden]{display:none}
.cook-card{width:min(96vw,980px);height:min(94vh,680px);background:#fff8f3;border-radius:22px;box-shadow:0 18px 60px rgba(90,40,70,.4);display:flex;flex-direction:column;overflow:hidden;color:#5a3a4a}
.cook-head{display:flex;align-items:center;gap:10px;padding:10px 14px;background:linear-gradient(90deg,#ffd9e4,#ffe9d2);flex-wrap:wrap}
.cook-title{font-weight:800;font-size:18px;margin-right:auto}
.cook-chip{background:#fff;border-radius:999px;padding:5px 11px;font-size:13px;font-weight:700;box-shadow:0 1px 0 rgba(0,0,0,.06)}
.cook-xp{display:inline-block;width:70px;height:8px;border-radius:5px;background:#f3d3dc;vertical-align:middle;margin-left:6px;overflow:hidden}
.cook-xp i{display:block;height:100%;background:linear-gradient(90deg,#ff8fb1,#ffb35c)}
.cook-x{border:0;background:#fff;border-radius:50%;width:34px;height:34px;font-size:18px;cursor:pointer;font-weight:800;color:#c0587a}
.cook-tabs{display:flex;gap:6px;padding:8px 12px 0;background:#fff3ec}
.cook-tabs button{border:0;background:#ffe4d6;border-radius:12px 12px 0 0;padding:8px 16px;font-weight:800;color:#a86a54;cursor:pointer;font-size:14px}
.cook-tabs button[aria-pressed=true]{background:#fff8f3;color:#d8567e}
.cook-body{flex:1;min-height:0;display:flex}
.cook-list{width:40%;min-width:260px;border-right:2px solid #ffe6dc;display:flex;flex-direction:column;min-height:0}
.cook-filters{display:flex;gap:5px;flex-wrap:wrap;padding:8px 10px}
.cook-filters button{border:0;border-radius:999px;background:#ffeadf;padding:4px 10px;font-size:12px;font-weight:700;color:#a86a54;cursor:pointer}
.cook-filters button[aria-pressed=true]{background:#ff8fb1;color:#fff}
.cook-scroll{overflow:auto;flex:1;padding:4px 10px 12px;min-height:0}
.cook-row{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:14px;background:#fff;margin-bottom:6px;box-shadow:0 1px 0 rgba(0,0,0,.05);cursor:pointer;border:2px solid transparent}
.cook-row[aria-selected=true]{border-color:#ff8fb1}
.cook-row .ic{font-size:26px;width:34px;text-align:center}
.cook-row .nm{font-weight:800;font-size:14px;line-height:1.15}
.cook-row .sub{font-size:11.5px;color:#a98a98}
.cook-row.lock{opacity:.55}
.cook-row .tag{margin-left:auto;font-size:11px;font-weight:800;border-radius:999px;padding:3px 8px;background:#e8f7ef;color:#3b9a6c;white-space:nowrap}
.cook-row .tag.no{background:#fde7ea;color:#cc5a6e}.cook-row .tag.lv{background:#eee;color:#888}
.cook-detail{flex:1;padding:14px 18px;overflow:auto;min-width:0}
.cook-big{font-size:64px;line-height:1;text-align:center}
.cook-detail h3{margin:6px 0 2px;text-align:center;font-size:20px}
.cook-detail .desc{text-align:center;color:#a98a98;font-size:13px;margin-bottom:10px}
.cook-needs{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:10px 0}
.cook-need{background:#fff;border-radius:14px;padding:8px 10px;min-width:92px;text-align:center;box-shadow:0 1px 0 rgba(0,0,0,.06);font-size:12px}
.cook-need b{display:block;font-size:22px}
.cook-need.ok{outline:2px solid #8ad3ab}.cook-need.no{outline:2px solid #f4a6b4;background:#fff4f5}
.cook-meta{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;font-size:12.5px;font-weight:700;margin-bottom:12px}
.cook-meta span{background:#ffeadf;border-radius:999px;padding:4px 10px}
.cook-go{display:block;margin:6px auto;border:0;border-radius:999px;background:linear-gradient(180deg,#ff8fb1,#f0658f);color:#fff;font-size:18px;font-weight:900;padding:12px 38px;cursor:pointer;box-shadow:0 4px 0 #c94a73}
.cook-go:disabled{background:#e6d6dc;box-shadow:0 4px 0 #cdb9c2;color:#fff;cursor:not-allowed}
.cook-hint{text-align:center;font-size:12.5px;color:#a98a98;margin-top:6px}
.cook-sec{font-weight:900;font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:#d8567e;margin:12px 4px 6px}
.cook-line{display:flex;align-items:center;gap:10px;background:#fff;border-radius:14px;padding:7px 10px;margin-bottom:6px}
.cook-line .ic{font-size:24px;width:32px;text-align:center}
.cook-line .nm{font-weight:800;font-size:14px}.cook-line .sub{font-size:11.5px;color:#a98a98}
.cook-line .act{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.cook-line button,.cook-seg button,.cook-back{border:0;border-radius:999px;background:#ffd3e0;color:#b6406a;font-weight:800;font-size:12.5px;padding:6px 12px;cursor:pointer}
.cook-line button:disabled{opacity:.4;cursor:not-allowed}
.cook-seg{display:flex;gap:6px;margin:8px 4px}.cook-seg button[aria-pressed=true]{background:#ff8fb1;color:#fff}
.cook-pane{flex:1;overflow:auto;padding:6px 14px 16px;min-width:0}
.cook-stage{flex:1;display:flex;flex-direction:column;align-items:center;padding:8px 12px;gap:8px;min-height:0}
.cook-stage canvas{width:100%;max-width:760px;flex:1;min-height:0;object-fit:contain;border-radius:18px;background:#ffe9dc;touch-action:manipulation}
.cook-hud{width:100%;max-width:760px;display:flex;align-items:center;gap:10px}
.cook-bar{flex:1;height:12px;border-radius:8px;background:#f3d3dc;overflow:hidden}.cook-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ff8fb1,#ffb35c)}
.cook-say{font-weight:800;font-size:14px;min-width:150px}
.cook-stir{border:0;border-radius:999px;background:linear-gradient(180deg,#ffb35c,#ff8a3d);color:#fff;font-weight:900;font-size:18px;padding:10px 30px;cursor:pointer;box-shadow:0 4px 0 #cc6a25;touch-action:manipulation}
.cook-skip{border:0;background:none;color:#a98a98;font-weight:700;font-size:12px;cursor:pointer;text-decoration:underline}
.cook-result{text-align:center}
.cook-src{font-size:10.5px;font-weight:700;color:#cc5a6e;margin-top:2px}
.cook-buy{display:block;margin:4px auto 8px;border:0;border-radius:999px;background:#ffd3e0;color:#b6406a;font-weight:800;font-size:13px;padding:8px 16px;cursor:pointer}
.cook-buy:disabled{opacity:.45;cursor:not-allowed}
.cook-star{border:0;background:none;font-size:20px;color:#ffb21e;cursor:pointer;padding:0 4px;margin-left:4px}
.cook.live{background:transparent;backdrop-filter:none;pointer-events:none;align-items:flex-end}
/* Outdoor cooking leaves the scene open; only a thumb-sized timing control remains. */
.cook.live.outdoor-cooking{justify-content:flex-end}
.cook.live.outdoor-cooking .cook-card{width:min(225px,38vw);margin:0 max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) 0;background:#fff8f3eb}
.cook.live.outdoor-cooking .cook-live{padding:8px 10px}
.cook.live.outdoor-cooking .cook-live .top{gap:5px}
.cook.live.outdoor-cooking .cook-live .top .ic,.cook.live.outdoor-cooking .cook-live .top .nm{display:none}
.cook.live.outdoor-cooking .cook-live .top .cook-say{font-size:11px;text-align:left;margin:0 auto 0 0}
.cook.live.outdoor-cooking .cook-stir{min-height:44px;font-size:14px;padding:4px 12px}
.cook.live.outdoor-cooking .cook-skip{min-height:28px}
.cook.live .cook-card{pointer-events:auto;width:min(92vw,520px);height:auto;margin-bottom:14px;border-radius:22px;background:rgba(255,248,243,.96)}
.cook-live{display:flex;flex-direction:column;gap:8px;padding:10px 14px 12px}
.cook-live .cook-bar{height:7px}.cook-live .cook-stir{font-size:16px;padding:7px 24px}
.cook-live .top{display:flex;align-items:center;gap:10px}
.cook-live .top .ic{font-size:26px}.cook-live .top .nm{font-weight:900;font-size:15px}.cook-live .top .cook-say{margin-left:auto;min-width:0;text-align:right;color:#a98a98}
.cook-live .row{display:flex;align-items:center;gap:12px}
.cook-gauge{position:relative;flex:1;height:22px;border-radius:12px;background:#ffe0e8;box-shadow:inset 0 0 0 2px #fff;opacity:.35;transition:opacity .15s}
.cook-gauge.on{opacity:1}
.cook-gauge .zone{position:absolute;top:2px;bottom:2px;border-radius:9px;background:#8ad3ab}.cook-gauge .zone i{position:absolute;left:25%;right:25%;top:0;bottom:0;border-radius:9px;background:#4fb58a}
.cook-gauge .ptr{position:absolute;top:-6px;width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-top:12px solid #e8567e;transform:translateX(-8px)}
.cook-pop{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);font-weight:900;font-size:26px;white-space:nowrap;text-shadow:0 2px 0 #fff;opacity:0;transition:opacity .2s;pointer-events:none}
.cook-live{position:relative}
@media (max-width:720px){.cook.live .cook-card{height:auto;border-radius:20px}}
.cook-stars{font-size:34px;letter-spacing:4px;color:#ffb21e}
@media (max-width:720px){
 .cook-list{width:100%;border-right:0}.cook-body.detail .cook-list{display:none}.cook-body:not(.detail) .cook-detail{display:none}
 .cook-card{height:96vh;border-radius:16px}.cook-title{font-size:15px}
}
`;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const btn=(label,fn,cls)=>{const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;};
const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n);

export function createCooking({state,store,report,getView,spendShells,addShells,goToKitchen}){
  if(!document.getElementById('cook-css')){const s=document.createElement('style');s.id='cook-css';s.textContent=CSS;document.head.append(s);}
  const root=el('div','cook');root.hidden=true;
  const card=el('div','cook-card');root.append(card);document.body.append(root);
  state.larder??={};state.dishes??={};state.cookXp??=0;state.cooked??=0;state.dex??=[];state.favs??=[];state.variants??=[];
  bindMeal(()=>state.meal);
  const mealChip=createBuffChip(()=>state.meal);mealChip?.setAttribute('data-petal-buff','');
  let tab='Cook',cat='All',selected=RECIPES[0].id,station=null,stationLabel=null,marketMode='Buy',onlyReady=false,stage=null,narrow=false,showDetail=false,afterClose=null;
  const isCrop=id=>Boolean(ING[id]?.crop);
  const stock=id=>isCrop(id)?(state.pantry[id]||0):(state.larder[id]||0);
  const level=()=>levelFor(state.cookXp);
  function add(id,n=1){
    if(!ING[id]||n<1)return;
    if(isCrop(id))state.pantry[id]=(state.pantry[id]||0)+n;else state.larder[id]=Math.min(9999,(state.larder[id]||0)+n);
    if(!state.dex.includes(id)&&state.dex.length<200)state.dex.push(id);
    store();
  }
  function take(id,n){
    if(isCrop(id))state.pantry[id]=Math.max(0,(state.pantry[id]||0)-n);
    else{state.larder[id]=Math.max(0,(state.larder[id]||0)-n);if(!state.larder[id])delete state.larder[id];}
  }
  // Work out which actual ingredients a recipe will use. Groups use whatever you have the most of first.
  const picks={}; // recipe id -> {slot: ingredient id she chose to swap in}
  function resolve(recipe,choice=picks[recipe.id]){
    const used=[];
    const spare=Object.fromEntries(INGREDIENTS.map(i=>[i.id,stock(i.id)]));
    for(const c of Object.keys(ING))if(isCrop(c))spare[c]=stock(c);
    for(const [need,count] of Object.entries(recipe.needs)){
      let left=count;
      if(isGroup(need)){
        const want=choice?.[need];
        const members=groupMembers(need).filter(m=>spare[m.id]>0).sort((a,b)=>(b.id===want)-(a.id===want)||spare[b.id]-spare[a.id]);
        for(const m of members){const t=Math.min(left,spare[m.id]);if(t>0){used.push([m.id,t,need]);spare[m.id]-=t;left-=t;}if(!left)break;}
      }else{const t=Math.min(left,spare[need]||0);if(t>0){used.push([need,t,need]);spare[need]-=t;left-=t;}}
      if(left>0)return null;
    }
    return used;
  }
  const haveFor=(recipe,need)=>isGroup(need)?groupMembers(need).reduce((s,m)=>s+stock(m.id),0):stock(need);
  const canCook=recipe=>level()>=recipe.lvl&&Boolean(resolve(recipe));
  const dishCount=id=>[1,2,3].reduce((s,k)=>s+(state.dishes[id+':'+k]||0),0);

  // ============================ shell ====================================================
  // Hard-won ingredients (fish, game, truffles, rare catches) lift a dish: each counts half a perfect stir, up to one in all.
  const fineCount=used=>(used||[]).filter(([id])=>ING[id]&&ING[id].sell>=26).length;
  function render(){
    card.replaceChildren();
    root.classList.toggle('live',Boolean(stage?.live));
    root.classList.remove('outdoor-result');
    root.classList.toggle('outdoor-cooking',Boolean(stage?.live&&stage.phase==='cooking'&&station==='outdoor-hearth'));
    if(stage?.live){card.append(liveView());return;}
    const lv=level(),next=LEVEL_XP[lv+1]??LEVEL_XP[MAX_LEVEL],base=LEVEL_XP[lv];
    const head=el('div','cook-head');
    head.append(el('div','cook-title',station==='pavilion'?'Sunpetal Market Kitchen':station==='home'?'Your kitchen':station==='outdoor-hearth'?(stationLabel||'Sunflower Hearth'):'Cookbook and pantry'));
    const lvChip=el('div','cook-chip','Cook level '+lv);const bar=el('span','cook-xp');const fill=el('i');fill.style.width=(lv>=MAX_LEVEL?100:Math.round((state.cookXp-base)/Math.max(1,next-base)*100))+'%';bar.append(fill);lvChip.append(bar);head.append(lvChip);
    head.append(el('div','cook-chip',state.shells.toLocaleString()+' shells'));
    const x=btn('✕',()=>close(),'cook-x');if(stage&&stage.phase!=='done')x.disabled=true;head.append(x);
    card.append(head);
    if(stage){card.append(stageView());return;}
    const tabs=el('div','cook-tabs');
    for(const t of ['Cook','Larder','Collection','Market']){const b=btn(t,()=>{tab=t;render();});b.setAttribute('aria-pressed',String(tab===t));tabs.append(b);}
    card.append(tabs);
    if(tab==='Cook')card.append(cookTab());else if(tab==='Larder')card.append(larderTab());else if(tab==='Collection')card.append(collectionTab());else card.append(marketTab());
  }
  function close(){
    if(stage&&stage.phase!=='done')return;
    stopStage();stage=null;cookFx.live=false;root.classList.remove('live','outdoor-cooking','outdoor-result');root.hidden=true;setBusy('');document.removeEventListener('keydown',onKey);
    const fn=afterClose;afterClose=null;fn?.();
  }
  function open(opts={}){
    station=opts.station??null;stationLabel=opts.stationLabel??null;cookFx.station=station;tab=opts.tab??'Cook';showDetail=false;stage=null;afterClose=opts.onClose??null;
    if(opts.recipe&&RECIPE_BY_ID[opts.recipe])selected=opts.recipe;
    root.hidden=false;setBusy('cooking');document.addEventListener('keydown',onKey);render();
  }
  function onKey(e){if(e.key==='Escape'&&(!stage||stage.phase==='done'))close();if((e.key===' '||e.key==='Enter')&&stage?.phase==='cooking'&&stage.window){e.preventDefault();stir();}}

  // ============================ cook tab ==================================================
  function status(recipe){
    if(level()<recipe.lvl)return ['Level '+recipe.lvl,'lv'];
    return resolve(recipe)?['Ready','']:['Need items','no'];
  }
  // Every dish with an 'any ...' slot has one variant per ingredient that fits it. Cooking each one fills the collection.
  function collectionTab(){
    const pane=el('div','cook-pane');
    const recs=RECIPES.filter(r=>variantSlot(r));
    const total=recs.reduce((a,r)=>a+variantsOf(r).length,0),got=state.variants.filter(k=>recs.some(r=>k.startsWith(r.id+':'))).length;
    pane.append(el('div','cook-hint','Swap the ingredient in a dish (tap its ingredient card in the cookbook) to discover a new variant. Found '+got+' of '+total+'.'));
    for(const r of recs){
      const line=el('div','cook-line');line.append(el('div','ic',r.icon));
      const t=el('div');const vs=variantsOf(r);const found=vs.filter(m=>state.variants.includes(variantKey(r,m.id)));
      t.append(el('div','nm',r.name+'  '+found.length+'/'+vs.length));
      const chips=el('div','sub');chips.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin-top:3px';
      for(const m of vs){const has=state.variants.includes(variantKey(r,m.id));const c=el('span',null,has?m.icon:'?');c.title=has?variantName(r,m):'Not found yet';c.style.cssText='background:'+(has?'#e8f7ef':'#f3e6ea')+';border-radius:999px;padding:1px 7px;font-size:13px;opacity:'+(has?1:.6);chips.append(c);}
      t.append(chips);line.append(t);pane.append(line);
    }
    return pane;
  }
  function toggleFav(id){const i=state.favs.indexOf(id);if(i>=0)state.favs.splice(i,1);else state.favs.push(id);store();render();}
  function cookTab(){
    const body=el('div','cook-body'+(showDetail?' detail':''));
    const list=el('div','cook-list');
    const filters=el('div','cook-filters');
    for(const c of ['All',...CATEGORIES]){const b=btn(c,()=>{cat=c;render();});b.setAttribute('aria-pressed',String(cat===c));filters.append(b);}
    const fav=btn('★ Favorites',()=>{cat=cat==='Favorites'?'All':'Favorites';render();});fav.setAttribute('aria-pressed',String(cat==='Favorites'));filters.insertBefore(fav,filters.children[1]||null);
    const ready=btn('Can cook now',()=>{onlyReady=!onlyReady;render();});ready.setAttribute('aria-pressed',String(onlyReady));filters.append(ready);
    list.append(filters);
    const scroll=el('div','cook-scroll');
    const rows=RECIPES.filter(r=>(cat==='All'||(cat==='Favorites'?state.favs.includes(r.id):r.cat===cat))&&(!onlyReady||canCook(r))).sort((a,b)=>(state.favs.includes(b.id)-state.favs.includes(a.id))||a.lvl-b.lvl);
    if(cat==='Favorites'&&!rows.length)scroll.append(el('div','cook-hint','Tap the star on a recipe to keep it here.'));
    if(!rows.length)scroll.append(el('div','cook-hint','Nothing you can cook with what you have yet. Forage, fish, hunt or shop at the market.'));
    for(const r of rows){
      const row=el('div','cook-row'+(level()<r.lvl?' lock':''));row.setAttribute('aria-selected',String(r.id===selected));
      row.append(el('div','ic',level()<r.lvl?'🔒':r.icon));
      const t=el('div');t.append(el('div','nm',r.name),el('div','sub',r.cat+(dishCount(r.id)?' · you have '+dishCount(r.id):'')));row.append(t);
      const [label,k]=status(r);row.append(el('div','tag '+k,label));
      const star=btn(state.favs.includes(r.id)?'★':'☆',e=>{e.stopPropagation();toggleFav(r.id);},'cook-star');star.title='Favorite';star.addEventListener('click',e=>e.stopPropagation());row.append(star);
      row.addEventListener('click',()=>{selected=r.id;showDetail=true;render();});
      scroll.append(row);
    }
    list.append(scroll);body.append(list);
    body.append(detail());
    return body;
  }
  function detail(){
    const d=el('div','cook-detail');
    const r=RECIPE_BY_ID[selected];if(!r)return d;
    if(window.innerWidth<=720)d.append(btn('← All recipes',()=>{showDetail=false;render();},'cook-back'));
    d.append(el('div','cook-big',r.icon),el('h3',null,r.name),el('div','desc',r.desc));
    const meta=el('div','cook-meta');
    meta.append(el('span',null,'Level '+r.lvl),el('span',null,'Sells for '+r.price+' shells'),el('span',null,r.method==='oven'?'Oven':r.method==='pot'?'Pot':r.method==='pan'?'Pan':r.method==='board'?'Chopping board':'Kettle'),el('span',null,'About '+r.secs+'s'));
    meta.append(el('span',null,'Eat: '+describe(kindsFor(r))));
    {const u=resolve(r);if(u&&fineCount(u))meta.append(el('span',null,'Fine ingredients: better stars'));}
    d.append(meta);
    const needs=el('div','cook-needs');
    for(const [need,count] of Object.entries(r.needs)){
      const have=haveFor(r,need);const info=isGroup(need)?GROUPS[need]:ING[need];
      const n=el('div','cook-need '+(have>=count?'ok':'no'));
      let shownIcon=info.icon,shownName=isGroup(need)?info.label:info.name;
      if(isGroup(need)){
        const held=groupMembers(need).filter(m=>stock(m.id)>0);
        const u=resolve(r),first=u?.find(x=>x[2]===need);
        if(first){shownIcon=ING[first[0]].icon;shownName=ING[first[0]].name;}
        if(held.length>1){
          n.style.cursor='pointer';n.title='Tap to swap the ingredient';
          n.addEventListener('click',()=>{const cur=first?.[0],i=Math.max(0,held.findIndex(m=>m.id===cur));(picks[r.id]??={})[need]=held[(i+1)%held.length].id;render();});
        }
      }
      n.append(el('b',null,shownIcon),el('div',null,shownName),el('div',null,have+' / '+count));
      if(isGroup(need)&&groupMembers(need).filter(m=>stock(m.id)>0).length>1)n.append(el('div','cook-src','Tap to swap'));
      if(have<count)n.append(el('div','cook-src',isGroup(need)?'Forage or hunt':(info.buy>0?'Market':'Find in the world')));
      needs.append(n);
    }
    d.append(needs);
    {// what the market could cover right now
      const buyList=Object.entries(r.needs).filter(([need,count])=>!isGroup(need)&&ING[need].buy>0&&stock(need)<count).map(([need,count])=>[need,count-stock(need)]);
      const cost=buyList.reduce((a,[id,n])=>a+ING[id].buy*n,0);
      if(buyList.length){const b=btn('Buy missing at the market ('+cost+' shells)',()=>{if(!spendShells(cost))return;for(const [id,n] of buyList)add(id,n);report('Bought the missing ingredients');render();},'cook-buy');b.disabled=state.shells<cost;d.append(b);}
    }
    const atStove=station==='pavilion'||station==='home'||station==='outdoor-hearth';
    const go=btn(atStove?'Cook!':'Cook at my kitchen',()=>{if(atStove)beginCook(r);else{const id=r.id;close();goToKitchen?.(()=>open({station:'home',recipe:id}));}},'cook-go');
    go.disabled=!canCook(r)||(!atStove&&!goToKitchen);d.append(go);
    d.append(el('div','cook-hint',level()<r.lvl?'Reach cook level '+r.lvl+' to learn this recipe.':!resolve(r)?'Missing ingredients. Forage, fish, hunt, or buy them in the Market tab.':atStove?'Ready when you are.':'You cook at a stove, so I will walk you to your cottage kitchen.'));
    return d;
  }

  // ============================ larder tab ================================================
  function larderTab(){
    const pane=el('div','cook-pane');
    const buff=state.meal?.until>Date.now()?state.meal:null;
    if(buff)pane.append(el('div','cook-hint','Currently enjoying: '+buff.name+' · '+describe(buff.kinds||['stride'])+' · '+Math.ceil((buff.until-Date.now())/60000)+' min left'));
    const dishes=Object.entries(state.dishes).filter(([,n])=>n>0).sort();
    pane.append(el('div','cook-sec','Dishes'));
    if(!dishes.length)pane.append(el('div','cook-hint','No dishes yet. Cook something at a stove.'));
    for(const [key,n] of dishes){
      const [id,s]=key.split(':');const r=RECIPE_BY_ID[id];const stars_=Number(s);const price=Math.round(r.price*starMultiplier(stars_)*dishPriceFactor()*festivalDishFactor(r));
      const line=el('div','cook-line');line.append(el('div','ic',r.icon));
      const t=el('div');t.append(el('div','nm',r.name+' '+stars(stars_)),el('div','sub','x'+n+' · sells '+price+' · eat: '+describe(kindsFor(r))));line.append(t);
      const act=el('div','act');
      act.append(btn('Eat',()=>eat(key)),btn('Sell 1',()=>sellDish(key,1)));if(n>1)act.append(btn('Sell all',()=>sellDish(key,n)));
      line.append(act);pane.append(line);
    }
    for(const kind of Object.keys(KINDS)){
      const items=Object.values(ING).filter(i=>i.kind===kind&&stock(i.id)>0);
      if(!items.length)continue;
      pane.append(el('div','cook-sec',KINDS[kind]));
      for(const i of items){
        const line=el('div','cook-line');line.append(el('div','ic',i.icon));
        const t=el('div');t.append(el('div','nm',i.name),el('div','sub','x'+stock(i.id)+' · sells '+i.sell));line.append(t);
        const act=el('div','act');act.append(btn('Sell 1',()=>sellItem(i.id,1)));if(stock(i.id)>1)act.append(btn('Sell all',()=>sellItem(i.id,stock(i.id))));line.append(act);pane.append(line);
      }
    }
    if(!Object.values(ING).some(i=>stock(i.id)>0))pane.append(el('div','cook-hint','Your larder is empty. Pick berries and herbs in the woods, fish, hunt, or shop in the Market tab.'));
    return pane;
  }
  // Eating swaps in the new meal, or stretches the current one (up to 15 minutes) when it is the same kind of food.
  function eatQuiet(key){
    if(!(state.dishes[key]>0))return null;
    const [id,st]=key.split(':');const r=RECIPE_BY_ID[id];const stars_=Number(st);
    state.dishes[key]--;if(!state.dishes[key])delete state.dishes[key];
    const kinds=kindsFor(r),add=minutesFor(stars_)*60000,now=Date.now();
    const same=state.meal?.until>now&&JSON.stringify(state.meal.kinds||['stride'])===JSON.stringify(kinds);
    state.meal={name:r.name,kinds,until:Math.min(now+15*60000,(same?state.meal.until:now)+add)};
    report('Yum! '+r.name+' · '+describe(kinds)+' for '+minutesFor(stars_)+' minutes');getView()?.celebrate?.('meal');store();
    return kinds;
  }
  function eat(key){if(eatQuiet(key))render();}
  function sellDish(key,n){
    const [id,s]=key.split(':');const r=RECIPE_BY_ID[id];const amount=Math.min(n,state.dishes[key]||0);if(amount<1)return;
    state.dishes[key]-=amount;if(!state.dishes[key])delete state.dishes[key];
    const gain=amount*Math.round(r.price*starMultiplier(Number(s))*dishPriceFactor()*festivalDishFactor(r));addShells(gain);report('Sold '+amount+' '+r.name.toLowerCase()+' for '+gain+' shells');getView()?.celebrate?.('harvest');render();
  }
  function sellItem(id,n){
    const amount=Math.min(n,stock(id));if(amount<1)return;take(id,amount);addShells(amount*ING[id].sell);report('Sold '+amount+' '+ING[id].name.toLowerCase()+' for '+amount*ING[id].sell+' shells');getView()?.celebrate?.('harvest');store();render();
  }

  // ============================ market tab ================================================
  function marketTab(){
    const pane=el('div','cook-pane');
    const seg=el('div','cook-seg');for(const m of ['Buy','Sell']){const b=btn(m,()=>{marketMode=m;render();});b.setAttribute('aria-pressed',String(marketMode===m));seg.append(b);}pane.append(seg);
    if(marketMode==='Buy'){
      for(const kind of Object.keys(KINDS)){
        const items=INGREDIENTS.filter(i=>i.kind===kind&&i.buy>0);if(!items.length)continue;
        pane.append(el('div','cook-sec',KINDS[kind]));
        for(const i of items){
          const line=el('div','cook-line');line.append(el('div','ic',i.icon));
          const t=el('div');t.append(el('div','nm',i.name),el('div','sub',i.buy+' shells · you have '+stock(i.id)));line.append(t);
          const act=el('div','act');
          for(const n of [1,5,10]){const b=btn('Buy '+n,()=>buyItem(i.id,n));b.disabled=state.shells<i.buy*n;act.append(b);}
          line.append(act);pane.append(line);
        }
      }
      pane.append(el('div','cook-hint','Berries, herbs, mushrooms, fish and game can only be found out in the world. The market sells the pantry basics.'));
    }else{
      const owned=Object.values(ING).filter(i=>stock(i.id)>0);
      const dishes=Object.entries(state.dishes).filter(([,n])=>n>0);
      if(!owned.length&&!dishes.length)pane.append(el('div','cook-hint','Nothing to sell yet.'));
      for(const [key,n] of dishes){
        const [id,s]=key.split(':');const r=RECIPE_BY_ID[id];const price=Math.round(r.price*starMultiplier(Number(s))*dishPriceFactor()*festivalDishFactor(r));
        const line=el('div','cook-line');line.append(el('div','ic',r.icon));const t=el('div');t.append(el('div','nm',r.name+' '+stars(Number(s))),el('div','sub','x'+n+' · '+price+' each'));line.append(t);
        const act=el('div','act');act.append(btn('Sell 1',()=>sellDish(key,1)));if(n>1)act.append(btn('Sell all',()=>sellDish(key,n)));line.append(act);pane.append(line);
      }
      for(const i of owned){
        const line=el('div','cook-line');line.append(el('div','ic',i.icon));const t=el('div');t.append(el('div','nm',i.name),el('div','sub','x'+stock(i.id)+' · '+i.sell+' each'));line.append(t);
        const act=el('div','act');act.append(btn('Sell 1',()=>sellItem(i.id,1)));if(stock(i.id)>1)act.append(btn('Sell all',()=>sellItem(i.id,stock(i.id))));line.append(act);pane.append(line);
      }
    }
    return pane;
  }
  function buyItem(id,n){
    const cost=ING[id].buy*n;if(!spendShells(cost))return;add(id,n);report('Bought '+n+' '+ING[id].name.toLowerCase());render();
  }

  // ============================ the stove scene ===========================================
  function beginCook(recipe){
    const used=resolve(recipe);if(!used||level()<recipe.lvl)return;
    for(const [id,n] of used)take(id,n);store();
    stage={recipe,used,phase:'cooking',t:0,hits:[],round:0,window:null,score:0,particles:[],flare:0,said:'',lastSay:'',skipped:false,
      rounds:[.3,.52,.74].map(at=>({at,zone:.25+Math.random()*.5,done:false})),seed:Math.random()*100,live:station==='home'||station==='outdoor-hearth'};
    cookFx.live=stage.live;cookFx.method=recipe.method;cookFx.serve=null;preloadDish(recipe.id);
    render();
  }
  function stageView(){
    const wrap=el('div','cook-stage');
    const cv=el('canvas');cv.width=760;cv.height=420;wrap.append(cv);
    stage.cv=cv;stage.g=cv.getContext('2d');
    const hud=el('div','cook-hud');
    const say=el('div','cook-say','Getting ready…');const bar=el('div','cook-bar');const fill=el('i');bar.append(fill);
    const stirB=btn('Stir!',()=>stir(),'cook-stir');const skip=btn('Skip',()=>skipCook(),'cook-skip');
    hud.append(say,bar,stirB,skip);wrap.append(hud);
    stage.say=say;stage.fill=fill;stage.stirB=stirB;stage.hud=hud;
    cv.addEventListener('pointerdown',()=>stir());
    stage.last=performance.now();stage.raf=requestAnimationFrame(tick);
    return wrap;
  }
  function liveView(){
    const r=stage.recipe;
    const wrap=el('div','cook-live');
    const top=el('div','top');const say=el('div','cook-say','Getting ready…');
    const skip=btn('Skip',()=>skipCook(),'cook-skip');
    top.append(el('div','ic',r.icon),el('div','nm',r.name),say,skip);
    const bar=el('div','cook-bar');const fill=el('i');bar.append(fill);
    const row=el('div','row');const gauge=el('div','cook-gauge');const zone=el('div','zone');zone.append(el('i'));const ptr=el('div','ptr');gauge.append(zone,ptr);
    const stirB=btn('Stir!',()=>stir(),'cook-stir');stirB.title='Space also stirs';
    row.append(gauge,stirB);
    const pop=el('div','cook-pop');
    const hud=el('div');hud.append(top,bar,row);hud.style.cssText='display:flex;flex-direction:column;gap:7px';
    wrap.append(hud,pop);
    Object.assign(stage,{say,fill,stirB,hud,gauge,zoneEl:zone,ptr,pop,skipEl:skip,live:true});
    stage.last=performance.now();stage.raf=requestAnimationFrame(tick);cookFx.live=true;
    return wrap;
  }
  function stopStage(){if(stage?.raf)cancelAnimationFrame(stage.raf);if(stage)stage.raf=0;cookFx.live=false;}
  function skipCook(){if(!stage||stage.phase!=='cooking')return;stage.skipped=true;finishCook();}
  function livePop(text,color){
    const p=stage?.pop;if(!p)return;p.textContent=text;p.style.color=color;p.style.opacity='1';
    clearTimeout(stage.popT);stage.popT=setTimeout(()=>{if(stage?.pop)stage.pop.style.opacity='0';},900);
  }
  function stir(){
    if(!stage||stage.phase!=='cooking'||!stage.window)return;
    sound.play('cook_stir',.71);
    const w=stage.window,d=Math.abs(w.pos-w.zone.zone);
    let q=d<.07?1:d<.14?.5:0;
    w.zone.done=true;w.zone.q=q;stage.hits.push(q);stage.flare=q?1:.2;stage.window=null;
    stage.popup={text:q===1?'Perfect!':q?'Nice!':'Oops!',t:0,color:q===1?'#ffb21e':q?'#ff8fb1':'#9a8a92'};
    if(stage.live){livePop(stage.popup.text,stage.popup.color);if(q)getView()?.celebrate?.('meal');return;}
    for(let k=0;k<(q?14:4);k++)stage.particles.push({k:'spark',x:380+(Math.random()-.5)*160,y:230,vx:(Math.random()-.5)*160,vy:-120-Math.random()*140,life:.8+Math.random()*.5,t:0});
  }
  function finishCook(){
    if(!stage||stage.phase==='done')return;
    const r=stage.recipe;
    {const slot=variantSlot(r);const u=slot&&stage.used.find(x=>x[2]===slot);const m=u&&ING[u[0]];
      if(m&&!stage.skipped){const k=variantKey(r,m.id);stage.variant=variantName(r,m);if(!state.variants.includes(k)){state.variants.push(k);stage.newVariant=true;state.cookXp+=6;}}}
    const fine=fineCount(stage.used),bonus=Math.min(1,fine*.5);const score=stage.hits.reduce((s,v)=>s+v,0)+bonus;
    const starsEarned=stage.skipped?1:score>=2.5?3:score>=1.5?2:1;
    state.dishes[r.id+':'+starsEarned]=(state.dishes[r.id+':'+starsEarned]||0)+1;
    const before=level();const xp=recipeXp(r,starsEarned);state.cookXp+=xp;state.cooked++;
    const after=level();stage.stars=starsEarned;stage.xp=xp;stage.levelUp=after>before?after:0;
    stage.unlocked=after>before?RECIPES.filter(x=>x.lvl>before&&x.lvl<=after).map(x=>x.name):[];
    sound.play('meal_ready',.76);
    storyEmit('cook-meal',{recipe:r.id,stars:starsEarned});stage.phase='done';stage.t=Math.max(stage.t,r.secs);stage.doneAt=performance.now();const xb=card.querySelector('.cook-x');if(xb)xb.disabled=false;
    for(let k=0;k<40;k++)stage.particles.push({k:'spark',x:380+(Math.random()-.5)*60,y:250,vx:(Math.random()-.5)*320,vy:-160-Math.random()*220,life:1.2+Math.random()*.8,t:0});
    store();getView()?.celebrate?.('harvest');
    cookFx.serve={id:r.id,icon:r.icon,stars:starsEarned,at:performance.now()};cookFx.live=false;root.classList.remove('outdoor-cooking');
    if(stage.live&&station==='outdoor-hearth')root.classList.add('outdoor-result');
    stage.hud.replaceChildren();
    const res=el('div','cook-result'),top=el('div','petal-result-top');
    const icon=el('span','petal-dish-icon',r.icon);icon.setAttribute('aria-hidden','true');
    const info=el('div','petal-result-info');info.setAttribute('role','status');
    const scoreRow=el('div','petal-result-score');
    const rating=el('span','cook-stars',stars(starsEarned));rating.setAttribute('role','img');rating.setAttribute('aria-label',starsEarned+' of 3 stars');
    scoreRow.append(rating,el('span','', '+'+xp+' cooking XP'+(stage.levelUp?' · Level '+stage.levelUp:'')));
    info.append(el('div','petal-result-title',r.name+' made!'),scoreRow);top.append(icon,info);res.append(top);
    if(stage.newVariant)res.append(el('div','cook-hint','New variant: '+stage.variant+' (+6 XP)'));
    if(fineCount(stage.used)&&!stage.skipped)res.append(el('div','cook-hint','Fine ingredients lifted this dish.'));
    if(stage.unlocked.length)res.append(el('div','cook-hint','New recipes: '+stage.unlocked.join(', ')));
    const row=el('div','petal-result-actions');
    const again=btn('Cook again',()=>{const rr=stage.recipe;stopStage();stage=null;if(canCook(rr)){beginCook(rr);}else render();},'petal-again');
    again.disabled=!canCook(r);
    const back=btn('Cookbook',()=>{stopStage();stage=null;render();},'petal-book');
    const key=r.id+':'+starsEarned;
    const eatB=btn('Eat it',()=>{if(eatQuiet(key)){eatB.textContent='Yum!';eatB.disabled=true;}},'petal-eat');
    eatB.title=describe(kindsFor(r));
    const done=btn('Done',()=>close(),'petal-done');
    row.append(eatB,done,again,back);res.append(row);stage.hud.style.flexDirection='column';stage.hud.append(res);
    done.focus({preventScroll:true});
    if(stage.cv)stage.cv.style.flex='1 1 auto';
  }
  const SAY={
    pan:['Heating the pan…','Sizzling…','Tossing it…','Almost golden…','Plating up…'],
    pot:['Filling the pot…','Bubbling…','Simmering gently…','Stirring…','Ladling out…'],
    oven:['Mixing it up…','Into the oven…','Warm and rising…','Smells amazing…','Out of the oven…'],
    board:['Rinsing everything…','Chop chop chop…','Tossing together…','Dressing…','Plating up…'],
    kettle:['Filling the kettle…','Heating up…','Steeping…','Pouring…','Serving…']
  };
  function tick(now){
    if(!stage||!stage.raf)return;
    const dt=Math.min(.2,(now-stage.last)/1000);stage.last=now;
    const r=stage.recipe;
    if(stage.phase==='cooking'){
      stage.t+=dt;const p=Math.min(1,stage.t/r.secs);
      stage.fill.style.width=Math.round(p*100)+'%';
      const say=SAY[r.method][Math.min(4,Math.floor(p*5))];if(say!==stage.lastSay){stage.say.textContent=say;stage.lastSay=say;}
      // timing windows
      if(!stage.window){
        const next=stage.rounds.find(x=>!x.done&&!x.open&&p>=x.at);
        if(next){next.open=true;stage.window={zone:next,start:stage.t,pos:0,dir:1};}
      }
      if(stage.window){
        const w=stage.window;const sp=(1.15+stage.rounds.indexOf(w.zone)*.25)*(has('calm')?.72:1);
        w.pos+=dt*sp*w.dir;if(w.pos>1){w.pos=1;w.dir=-1;}if(w.pos<0){w.pos=0;w.dir=1;}
        if(stage.t-w.start>3.4){w.zone.done=true;w.zone.q=0;stage.hits.push(0);stage.window=null;stage.popup={text:'Too slow!',t:0,color:'#9a8a92'};if(stage.live)livePop('Too slow!','#9a8a92');}
      }
      stage.stirB.disabled=!stage.window;stage.stirB.style.opacity=stage.window?1:.45;
      if(stage.live){const w=stage.window;stage.gauge.classList.toggle('on',Boolean(w));if(w){stage.zoneEl.style.left=(w.zone.zone*100-7)+'%';stage.zoneEl.style.width='14%';stage.ptr.style.left=(w.pos*100)+'%';}else stage.ptr.style.left='-20px';}
      if(stage.t>=r.secs)finishCook();
    }
    if(stage.flare>0)stage.flare=Math.max(0,stage.flare-dt*1.4);
    if(!stage.live)drawStage(dt);
    stage.raf=requestAnimationFrame(tick);
  }

  // ---- drawing ----
  const rr=(g,x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();};
  function flame(g,cx,cy,w,heat,t){
    const n=9;
    for(const [col,scale] of [['#ff7a2f',1],['#ffb347',.72],['#fff1a8',.42]]){
      g.fillStyle=col;
      for(let i=0;i<n;i++){
        const fx=cx-w/2+(i+.5)/n*w,hh=(16+Math.sin(t*9+i*1.7)*6+Math.sin(t*17+i*.9)*3)*heat*scale+8*scale;
        g.beginPath();g.moveTo(fx-w/n*.5,cy);g.quadraticCurveTo(fx-3,cy-hh*.5,fx+Math.sin(t*8+i)*2,cy-hh);g.quadraticCurveTo(fx+3,cy-hh*.5,fx+w/n*.5,cy);g.closePath();g.fill();
      }
    }
  }
  function emojiAt(g,txt,x,y,size,rot=0,alpha=1){g.save();g.globalAlpha=alpha;g.translate(x,y);g.rotate(rot);g.font=size+'px "Apple Color Emoji","Segoe UI Emoji",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,0,0);g.restore();}
  function drawStage(dt){
    const g=stage.g,W=760,H=420,r=stage.recipe,t=stage.t,p=Math.min(1,t/r.secs),phase=stage.phase;
    const heat=.75+Math.sin(t*3)*.08+stage.flare*.9+(phase==='cooking'?p*.25:0);
    // kitchen wall
    const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#ffe3d3');bg.addColorStop(1,'#ffcdb8');g.fillStyle=bg;g.fillRect(0,0,W,H);
    g.fillStyle='rgba(255,255,255,.35)';for(let x=0;x<W;x+=60)for(let y=0;y<230;y+=60){if(((x+y)/60)%2===0)g.fillRect(x,y,60,60);}
    // window with a warm sky
    rr(g,40,34,130,110,12);g.fillStyle='#cfeeff';g.fill();g.lineWidth=7;g.strokeStyle='#fff';g.stroke();g.beginPath();g.moveTo(105,34);g.lineTo(105,144);g.moveTo(40,89);g.lineTo(170,89);g.stroke();
    g.fillStyle='#fff';g.beginPath();g.arc(80,70,14,0,7);g.arc(96,66,12,0,7);g.fill();
    // shelf with jars and hanging herbs
    g.fillStyle='#c98f64';g.fillRect(560,70,170,10);
    ['#ff9fb4','#ffd36e','#9fe0b4','#b9a4ff'].forEach((c,i)=>{rr(g,572+i*40,36,28,34,6);g.fillStyle=c;g.fill();g.fillStyle='#fff';g.fillRect(576+i*40,32,20,6);});
    for(let i=0;i<5;i++){g.strokeStyle='#8a6a4a';g.beginPath();g.moveTo(600+i*22,108);g.lineTo(600+i*22,126);g.stroke();emojiAt(g,'🌿',600+i*22,138+Math.sin(t*2+i)*2,22);}
    // string lights
    for(let i=0;i<13;i++){const x=20+i*58,y=14+Math.sin(i*.9)*7;g.fillStyle=['#ff8fb1','#ffd36e','#9fe0b4','#b9a4ff'][i%4];g.globalAlpha=.75+Math.sin(t*3+i)*.25;g.beginPath();g.arc(x,y,5,0,7);g.fill();g.globalAlpha=1;}
    // counter
    g.fillStyle='#d79f72';g.fillRect(0,318,W,H-318);g.fillStyle='#efc197';g.fillRect(0,318,W,14);
    // the stove cabinet
    const sx=250,sy=206,sw=290,sh=122;
    if(r.method!=='oven'&&r.method!=='board'){
      rr(g,sx,sy,sw,sh,14);g.fillStyle='#5fb5ae';g.fill();rr(g,sx+8,sy+8,sw-16,sh-16,10);g.fillStyle='#7bd0c6';g.fill();
      for(let i=0;i<3;i++){g.fillStyle='#fff';g.beginPath();g.arc(sx+60+i*85,sy+86,14,0,7);g.fill();g.fillStyle='#e87a9c';g.fillRect(sx+58+i*85,sy+74,4,12);}
      rr(g,sx-6,sy-12,sw+12,18,8);g.fillStyle='#3e8f89';g.fill();
    }
    const cx=sx+sw/2,top=sy-12;
    const drops=Math.min(1,t/2.2);
    // ---- the vessel per method ----
    if(r.method==='pan'){
      g.fillStyle='#2f2f3a';for(const gx of [-60,0,60])g.fillRect(cx+gx-5,top-34,10,34);
      flame(g,cx,top,150,heat,t);
      g.save();g.translate(cx,top-66);
      g.fillStyle='#3a3a48';g.beginPath();g.ellipse(0,0,112,26,0,0,7);g.fill();g.fillStyle='#4b4b5c';g.beginPath();g.ellipse(0,-3,102,22,0,0,7);g.fill();
      g.fillStyle='#2f2f3a';g.save();g.rotate(-.05);rr(g,100,-9,120,14,7);g.fill();g.restore();
      g.fillStyle='rgba(255,170,90,'+(.15+p*.35)+')';g.beginPath();g.ellipse(0,-3,92,17,0,0,7);g.fill();
      g.restore();
      // ingredient bits that sizzle and toss on a perfect hit
      stage.used.forEach(([id],i)=>{const tt=Math.max(0,Math.min(1,(t-i*.28)/1.1));if(tt<=0)return;const ey=tt<1?-160+(top-84+160)*(tt*tt):top-84;const toss=Math.max(0,stage.flare)*40*Math.abs(Math.sin(t*14+i));emojiAt(g,ING[id].icon,cx-60+i*(120/Math.max(1,stage.used.length-1||1))+Math.sin(t*3+i)*5,ey-toss,tt<1?34:26+Math.sin(t*6+i)*1.5,Math.sin(t*5+i)*.3,p>.85?Math.max(0,1-(p-.85)/.15):1);});
      if(p>.3&&phase==='cooking')for(let k=0;k<2;k++)if(Math.random()<.35)stage.particles.push({k:'spark',x:cx+(Math.random()-.5)*150,y:top-84,vx:(Math.random()-.5)*50,vy:-60-Math.random()*60,life:.5,t:0,small:1});
    }else if(r.method==='pot'||r.method==='kettle'){
      g.fillStyle='#2f2f3a';for(const gx of [-60,0,60])g.fillRect(cx+gx-5,top-30,10,30);
      flame(g,cx,top,140,heat,t);
      g.save();g.translate(cx,top-32);
      if(r.method==='pot'){
        rr(g,-82,-96,164,92,16);g.fillStyle='#aab7c6';g.fill();rr(g,-82,-96,164,20,10);g.fillStyle='#c7d2de';g.fill();
        g.fillStyle='#8896a8';rr(g,-106,-70,24,10,5);g.fill();rr(g,82,-70,24,10,5);g.fill();
        const lid=Math.sin(t*9)*(p>.25?2.2:0);
        g.fillStyle='#d7e0ea';g.beginPath();g.ellipse(0,-98+lid,90,14,0,0,7);g.fill();g.fillStyle='#ff8fb1';g.beginPath();g.arc(0,-114+lid,8,0,7);g.fill();
      }else{
        g.fillStyle='#e87a9c';g.beginPath();g.ellipse(0,-50,70,52,0,0,7);g.fill();rr(g,-44,-108,88,20,10);g.fillStyle='#f4b0c4';g.fill();g.fillStyle='#ffd36e';g.beginPath();g.arc(0,-114,9,0,7);g.fill();
        g.strokeStyle='#e87a9c';g.lineWidth=12;g.beginPath();g.moveTo(66,-62);g.quadraticCurveTo(110,-80,100,-110);g.stroke();
        g.strokeStyle='#3e3e4a';g.lineWidth=9;g.beginPath();g.moveTo(-60,-80);g.quadraticCurveTo(-52,-130,0,-134);g.quadraticCurveTo(52,-130,60,-80);g.stroke();
      }
      g.restore();
      stage.used.forEach(([id],i)=>{const tt=Math.max(0,Math.min(1,(t-i*.3)/1.0));if(tt<=0||tt>=1)return;const ex=cx-50+i*30;const ey=-120+(top-140+120)*(tt*tt);emojiAt(g,ING[id].icon,ex,ey,32,tt*5,1-tt*tt*.4);});
      if(p>.2)for(let k=0;k<2;k++)if(Math.random()<.4)stage.particles.push({k:'bubble',x:cx+(Math.random()-.5)*100,y:top-110,vx:(Math.random()-.5)*14,vy:-24-Math.random()*26,life:.9,t:0});
    }else if(r.method==='oven'){
      rr(g,190,130,380,200,18);g.fillStyle='#5fb5ae';g.fill();rr(g,206,168,348,150,14);g.fillStyle='#3e8f89';g.fill();
      const glow=.25+Math.min(1,p*1.6)*.55+stage.flare*.2;
      rr(g,226,186,308,114,12);g.fillStyle='rgba(255,'+Math.round(150+60*glow)+',70,'+(.35+glow*.5)+')';g.fill();g.fillStyle='#2a2a33';g.fillRect(226,300,308,0);
      g.strokeStyle='#fff';g.lineWidth=7;rr(g,226,186,308,114,12);g.stroke();
      for(let i=0;i<4;i++){g.fillStyle='#fff';g.beginPath();g.arc(270+i*74,152,13,0,7);g.fill();g.fillStyle='#e87a9c';g.fillRect(268+i*74,140,4,12);}
      // tray in the window, ingredients morph into the dish
      g.fillStyle='#9aa4b0';rr(g,260,270,240,10,5);g.fill();
      const morph=Math.max(0,Math.min(1,(p-.45)/.3));
      stage.used.forEach(([id],i)=>{const tt=Math.max(0,Math.min(1,(t-i*.3)/1.0));if(tt<=0)return;const ex=300+i*(160/Math.max(1,stage.used.length-1||1));const ey=tt<1?-120+(246+120)*tt*tt:246;emojiAt(g,ING[id].icon,ex,ey,tt<1?32:26,0,1-morph);});
      emojiAt(g,r.icon,380,246-morph*10,40+morph*34+Math.sin(t*3)*1.5,0,morph);
      if(p>.25&&Math.random()<.2)stage.particles.push({k:'steam',x:380+(Math.random()-.5)*200,y:180,vx:(Math.random()-.5)*10,vy:-24,life:1.4,t:0});
    }else{ // board
      rr(g,190,236,380,86,16);g.fillStyle='#e8b985';g.fill();rr(g,198,242,364,74,12);g.fillStyle='#f4d1a2';g.fill();
      stage.used.forEach(([id],i)=>{
        const tt=Math.max(0,Math.min(1,(t-i*.3)/1.0));if(tt<=0)return;
        const ex=250+i*(260/Math.max(1,stage.used.length-1||1));const ey=tt<1?-100+(268+100)*tt*tt:268;
        const chop=Math.max(0,Math.min(1,(p-.2)/.55));
        if(chop<.6||tt<1)emojiAt(g,ING[id].icon,ex,ey,tt<1?34:30,0);
        else{for(let k=0;k<3;k++)emojiAt(g,ING[id].icon,ex-14+k*14,ey+Math.sin(k*2+i)*4,18,k*.8);}
      });
      // the knife
      const kx=250+((Math.sin(t*5)+1)/2)*240,ky=268-Math.abs(Math.sin(t*12))*46;
      g.save();g.translate(kx,ky);g.rotate(.25);g.fillStyle='#d8dee6';g.beginPath();g.moveTo(-8,-6);g.lineTo(52,-6);g.lineTo(52,22);g.lineTo(-8,12);g.closePath();g.fill();g.fillStyle='#8a5a3c';rr(g,-52,-6,44,16,8);g.fill();g.restore();
      if(p>.2&&p<.8&&Math.random()<.35)stage.particles.push({k:'spark',x:kx,y:272,vx:(Math.random()-.5)*60,vy:-60-Math.random()*40,life:.5,t:0,small:1});
    }
    // steam for pan, pot, kettle
    if((r.method==='pan'||r.method==='pot'||r.method==='kettle')&&p>.1&&Math.random()<(r.method==='kettle'?.5:.3))stage.particles.push({k:'steam',x:cx+(Math.random()-.5)*120,y:top-150,vx:(Math.random()-.5)*10,vy:-30-Math.random()*16,life:1.6,t:0});
    // particles
    for(let i=stage.particles.length-1;i>=0;i--){
      const q=stage.particles[i];q.t+=dt;if(q.t>q.life){stage.particles.splice(i,1);continue;}
      q.x+=q.vx*dt;q.y+=q.vy*dt;const a=1-q.t/q.life;
      if(q.k==='steam'){q.vy*=.995;g.fillStyle='rgba(255,255,255,'+a*.5+')';g.beginPath();g.arc(q.x,q.y,10+q.t*14,0,7);g.fill();}
      else if(q.k==='bubble'){g.strokeStyle='rgba(255,255,255,'+a+')';g.lineWidth=2;g.beginPath();g.arc(q.x,q.y,4+q.t*3,0,7);g.stroke();}
      else{q.vy+=260*dt;g.fillStyle=q.small?'rgba(255,214,120,'+a+')':'rgba(255,'+(180+Math.round(Math.random()*60))+',120,'+a+')';g.beginPath();if(q.small)g.arc(q.x,q.y,2.2,0,7);else{for(let s=0;s<5;s++){const an=s/5*6.283-1.57,ra=s%2?4:9;g.lineTo(q.x+Math.cos(an+q.t*4)*ra,q.y+Math.sin(an+q.t*4)*ra);}}g.closePath();g.fill();}
    }
    // timing gauge
    if(stage.window){
      const w=stage.window,gx=190,gw=380,gy=372;
      rr(g,gx-8,gy-22,gw+16,44,22);g.fillStyle='rgba(255,255,255,.9)';g.fill();
      g.fillStyle='#ffe0e8';rr(g,gx,gy-8,gw,16,8);g.fill();
      g.fillStyle='#8ad3ab';rr(g,gx+w.zone.zone*gw-gw*.07,gy-8,gw*.14,16,8);g.fill();
      g.fillStyle='#4fb58a';rr(g,gx+w.zone.zone*gw-gw*.035,gy-8,gw*.07,16,8);g.fill();
      const mx=gx+w.pos*gw;g.fillStyle='#e8567e';g.beginPath();g.moveTo(mx,gy-14);g.lineTo(mx-9,gy-30);g.lineTo(mx+9,gy-30);g.closePath();g.fill();
      g.fillStyle='#5a3a4a';g.font='bold 14px sans-serif';g.textAlign='center';g.fillText('Tap Stir when the pointer is in the green',380,gy+36);
    }
    if(stage.popup){const pp=stage.popup;pp.t+=dt;if(pp.t>1.1)stage.popup=null;else{g.save();g.globalAlpha=1-pp.t/1.1;g.font='900 34px sans-serif';g.textAlign='center';g.fillStyle=pp.color;g.strokeStyle='#fff';g.lineWidth=6;g.strokeText(pp.text,380,150-pp.t*40);g.fillText(pp.text,380,150-pp.t*40);g.restore();}}
    // finished dish on a plate
    if(phase==='done'){
      const dd=Math.min(1,(performance.now()-stage.doneAt)/500);
      g.fillStyle='rgba(255,248,243,'+.85*dd+')';g.fillRect(0,0,W,H);
      g.fillStyle='#fff';g.beginPath();g.ellipse(380,260,130,34,0,0,7);g.fill();g.fillStyle='#ffd3e0';g.beginPath();g.ellipse(380,256,104,24,0,0,7);g.fill();
      const bounce=Math.sin(dd*Math.PI)*24;emojiAt(g,r.icon,380,206-bounce,120*dd+10,Math.sin(performance.now()/500)*.06);
      for(let i=0;i<3;i++)emojiAt(g,i<stage.stars?'⭐':'✩',320+i*60,86+Math.sin(performance.now()/300+i)*4,i<stage.stars?44:30,0,dd);
    }
  }
  return {store,open,close,add,take,stock,level,canCook,resolve,get isOpen(){return !root.hidden;},recipes:RECIPES,ingredients:ING,state,render:()=>{if(!root.hidden)render();}};
}

