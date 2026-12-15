import {has as hasBuff} from './reef-buffs.js';
import { levelInfo } from './story/levels.js';
import "./reef-save.js";
import { onPlaza } from './reef-plaza-floor.js';
import { outfits } from './reef-avatar.js';
import { reefPosterUrl } from './reef-model-loader.js';
import { reefLayout, placePlot, clearPlot, HOME_GARDEN_FIRST } from './reef-layout.js';
import { seabedFrame } from './reef-seabed-layout.js';
import { furnitureCatalog, furnitureById, furnitureRadius, roomFloor, furnitureCategories, furnitureCategory } from './reef-furniture.js'; // [sunpetal-shop]
import { MARKET_STALLS, marketOpen } from './market.js';
import { sanitizeCooking } from './reef-cook-data.js';
import { createCooking } from './reef-cooking.js';
import { emit as storyEmit } from './story/events.js';
import { luckyHarvestBonus, rollCropQuality, QUALITY_MULT } from './story/hobbies.js';
import { crops, cropById, legMs, tileStage, tileProgress, describeTime, setGrowthBoost, OLD_CROP_IDS } from './reef-crops.js';

const makeButton=(label,action)=>{
  const button=document.createElement('button');
  button.type='button';
  button.textContent=label;
  button.addEventListener('click',action);
  return button;
};

// Little clothing icons for Dress Up, filled with the piece's own colour.
function pieceIcon(shape,colour){
  const d={
    blouse:'M18 10 L26 7 Q32 12 38 7 L46 10 L54 20 L46 25 L44 22 L44 54 L20 54 L20 22 L18 25 L10 20 Z',
    tee:'M17 10 L26 7 Q32 12 38 7 L47 10 L56 22 L47 27 L44 23 L44 55 L20 55 L20 23 L17 27 L8 22 Z',
    long:'M18 10 L26 7 Q32 12 38 7 L46 10 L58 46 L50 49 L44 26 L44 55 L20 55 L20 26 L14 49 L6 46 Z',
    skirt:'M21 10 L43 10 L44 16 L54 52 Q32 58 10 52 L20 16 Z',
    trousers:'M19 8 L45 8 L48 56 L36 56 L32 24 L28 56 L16 56 Z',
    shorts:'M18 14 L46 14 L50 40 L35 42 L32 28 L29 42 L14 40 Z',
    dress:'M24 6 L40 6 L42 18 L52 54 Q32 60 12 54 L22 18 Z',
    flat:'M8 38 Q10 30 22 30 L30 30 Q34 36 44 36 Q56 36 56 44 L56 48 L8 48 Z',
    sneaker:'M8 30 L24 28 Q30 34 40 34 Q56 35 57 44 L57 50 L7 50 Z',
    boot:'M14 8 L32 8 L32 34 Q46 34 54 40 L56 50 L12 50 Z',
    sandal:'M8 44 L56 44 L56 49 L8 49 Z M14 44 L22 30 L28 44 M30 44 L38 32 L46 44'
  }[shape]||'M12 12 H52 V52 H12 Z';
  return '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="'+d+'" fill="'+colour+'" stroke="#7a5560" stroke-width="2.2" stroke-linejoin="round"/></svg>';
}
const storageKey='sunpetal-life-v1';
const recipes=[
  {id:'moonlaceTea',name:'Fresh tomato juice',needs:{tomato:2},duration:25,price:30},
  {id:'tideglowStew',name:'Harvest stew',needs:{tomato:1,potato:1},duration:45,price:55}
];
const tabs=['Wardrobe','Garden','Market','Boutique','Home','Kitchen','Explore','Workshop'];
// The phone's home screen: one app per activity. Pastel icons, like the apps on a NookPhone.
const apps={
  Wardrobe:{icon:'\u{1F457}',bg:'linear-gradient(160deg,#ffd6e4,#ffadc8)'},
  Garden:{icon:'\u{1F331}',bg:'linear-gradient(160deg,#d9f5d2,#a6dfa0)'},
  Market:{icon:'\u{1F9FA}',bg:'linear-gradient(160deg,#ffe9c4,#ffc98a)'},
  Boutique:{icon:'\u{1F6CD}\u{FE0F}',bg:'linear-gradient(160deg,#eadcff,#c9b0f6)'},
  Home:{icon:'\u{1F3E1}',bg:'linear-gradient(160deg,#ffe3d4,#ffbf9e)'},
  Kitchen:{icon:'\u{1F373}',bg:'linear-gradient(160deg,#fff3c4,#ffdf7e)'},
  Explore:{icon:'\u{1F9ED}',bg:'linear-gradient(160deg,#d3f0fb,#9fd8f0)'},
  Workshop:{icon:'\u{1F528}',bg:'linear-gradient(160deg,#e6dccf,#cdb89e)'},
  Requests:{icon:'\u{1F4DC}',bg:'linear-gradient(160deg,#e3dcff,#b9a8f2)'}
};
// Prices in shells. The first outfit is free, and any look you already wear stays yours.
const outfitPrices={Elf_Girl:0};
const shellCap=999999999;
const starterShells=40;
const starterSeeds={tomato:6,potato:4};
const maxHome=150;
const dailyPerShelf=4;
// Where the first five furniture pieces used to sit, so older saves keep their layout.
const legacySpots={starfishRug:[1.75,.25],pearlLamp:[-3.0,.35],coralPlanter:[3.0,.3],shellSofa:[-2.85,1.35,1],glamVanity:[3.05,1.65,3]};
const destination=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const lumaSwimTime=(from,to)=>Math.max(680,Math.round(destination(from,to)*130)+290);
const wholeNumber=value=>Number.isSafeInteger(value)&&value>=0;
const snap=value=>Math.round(value*4)/4;
const clampFloor=(x,z)=>({
  x:Math.min(roomFloor.right,Math.max(roomFloor.left,snap(x))),
  z:Math.min(roomFloor.front,Math.max(roomFloor.back,snap(z)))
});
let uidCounter=0;
const newUid=()=>'f'+Date.now().toString(36)+(uidCounter++).toString(36);

// The shelf changes every day at 8 am UTC, like Scrooge's store in Dreamlight Valley.
const shelfDay=now=>Math.floor((now-8*3600e3)/864e5);
export function dailyShelf(now=Date.now()) {
  let seed=shelfDay(now)*2654435761>>>0;
  const random=()=>{seed=(seed+0x6D2B79F5)>>>0;let t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};
  const pool=furnitureCatalog.filter(item=>item.daily);
  for(let i=pool.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [pool[i],pool[j]]=[pool[j],pool[i]];
  }
  return pool.slice(0,dailyPerShelf);
}
// Market day: each day one crop is in demand (sells for 35% more) and a different crop's seeds are 25% off. Same 8 am UTC reset as the shelf.
export function dailyMarket(now=Date.now()) {
  let seed=(shelfDay(now)*40503+977)*2654435761>>>0;
  const random=()=>{seed=(seed+0x6D2B79F5)>>>0;let t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};
  const demand=Math.floor(random()*crops.length);
  let sale=Math.floor(random()*(crops.length-1));if(sale>=demand)sale++;
  return {demand:crops[demand].id,sale:crops[sale].id};
}
const msUntilNewShelf=now=>(shelfDay(now)+1)*864e5+8*3600e3-now;

function validPlot(value) {
  if(!value||typeof value!=='object'||'readyAt' in value)return null;
  // an empty plot in a save was a dug hole (that is all an empty plot could be), so it stays one
  const at=Number.isFinite(value.x)&&Number.isFinite(value.z)?{x:value.x,z:value.z}:{};   // where a dug hole is (free digging)
  if(!value.crop)return cropById[value.last]?{dug:true,last:value.last,...at}:{dug:true,...at};
  const crop=cropById[value.crop];
  if(!crop||!Number.isInteger(value.watered)||value.watered<0||value.watered>crop.waters)return {dug:true,...at};
  if(!Number.isFinite(value.until)||value.until<0)return {dug:true,...at};
  const plot={crop:crop.id,watered:value.watered,until:value.until,...at};
  if(cropById[value.last])plot.last=value.last;
  if(Number.isFinite(value.tendAt)&&value.tendAt>0){
    plot.tendAt=value.tendAt;
    plot.tendDone=value.tendDone===true;
  }
  return plot;
}

// Saves from before Crop Collection V2 grew sea crops: each becomes the new crop on the same rung of the price ladder,
// and tomatoes, potatoes and carrots bought at the market (now grown, not sold) move into the pantry with the harvest.
function migrateCrops(saved){
  const move=(obj,merge)=>{if(!obj||typeof obj!=='object')return;for(const [o,n] of Object.entries(OLD_CROP_IDS))if(o in obj){
    if(merge&&Number.isFinite(obj[o])&&Number.isFinite(obj[n]??0))obj[n]=(obj[n]||0)+obj[o];else if(!(n in obj))obj[n]=obj[o];delete obj[o];}};
  move(saved.pantry,true);move(saved.seeds,true);
  if(saved.cropQ&&typeof saved.cropQ==='object')for(const [o,n] of Object.entries(OLD_CROP_IDS))if(saved.cropQ[o]){const a=saved.cropQ[o],b=saved.cropQ[n]||{s:0,g:0};saved.cropQ[n]={s:(b.s|0)+(a.s|0),g:(b.g|0)+(a.g|0)};delete saved.cropQ[o];}
  if(OLD_CROP_IDS[saved.seedPick])saved.seedPick=OLD_CROP_IDS[saved.seedPick];
  if(Array.isArray(saved.plots))for(const p of saved.plots)if(p&&typeof p==='object'){if(OLD_CROP_IDS[p.crop])p.crop=OLD_CROP_IDS[p.crop];if(OLD_CROP_IDS[p.last])p.last=OLD_CROP_IDS[p.last];}
  if(saved.larder&&typeof saved.larder==='object'){saved.pantry??={};for(const id of ['tomato','potato','carrot'])if(Number.isFinite(saved.larder[id])){saved.pantry[id]=(saved.pantry[id]||0)+saved.larder[id];delete saved.larder[id];}}
}
export function loadLife() {
  const start={outfit:outfits[0].id,quality:'low',
    pantry:Object.fromEntries(crops.map(crop=>[crop.id,0])),cropQ:Object.fromEntries(crops.map(crop=>[crop.id,{s:0,g:0}])),seeds:{...starterSeeds},seedPick:'',
    packed:{moonlaceTea:0,tideglowStew:0},plots:reefLayout.fieldPlots.map(()=>null),discovered:[],meal:null,
    style:{pearlFound:false,charmMade:false,charmEquipped:false},
    shells:starterShells,owned:{outfits:outfits.map(o=>o.id)},home:[],stash:{},sirenDefault:true,fastGrow:true};
  try{
    const saved=JSON.parse(localStorage.getItem(storageKey));
    if(saved&&typeof saved==='object')migrateCrops(saved);
    if(saved&&typeof saved==='object'){
      if(outfits.some(outfit=>outfit.id===saved.outfit)) start.outfit=saved.outfit;
      if(saved.quality==='low'||saved.quality==='high') start.quality=saved.quality;
      if(saved.fastGrow===false) start.fastGrow=false;
      for(const {id} of crops){
        if(wholeNumber(saved.pantry?.[id])) start.pantry[id]=saved.pantry[id];
        if(wholeNumber(saved.cropQ?.[id]?.s)) start.cropQ[id].s=saved.cropQ[id].s;
        if(wholeNumber(saved.cropQ?.[id]?.g)) start.cropQ[id].g=saved.cropQ[id].g;
      }
      for(const {id} of recipes){
        if(wholeNumber(saved.packed?.[id])) start.packed[id]=saved.packed[id];
      }
      // A save from before seeds existed keeps its shells and gets a few starter seeds.
      if(saved.seeds&&typeof saved.seeds==='object'){
        start.seeds={};
        for(const {id} of crops){
          if(wholeNumber(saved.seeds[id])&&saved.seeds[id]>0) start.seeds[id]=saved.seeds[id];
        }
      }
      if(typeof saved.seedPick==='string'&&cropById[saved.seedPick]) start.seedPick=saved.seedPick;
      start.plots=start.plots.map((_,index)=>validPlot(saved.plots?.[index]));
      // free digging: a crop slot is only in the world while its hole is; one without a place is empty
      start.plots=start.plots.map((plot,index)=>{const slot=reefLayout.fieldPlots[index];if(!slot?.free)return plot;
        if(plot&&Number.isFinite(plot.x)){placePlot(index,plot.x,plot.z);return plot;}
        // a crop from the old garden beds keeps growing: it gets a hole where that bed was, in the yard west of the Player Home
        const k=index-HOME_GARDEN_FIRST;
        if(plot?.crop&&k>=0&&k<12){const x=seabedFrame.x-36+(k%3)*1.0,z=seabedFrame.z-62+Math.floor(k/3)*1.1;plot.x=x;plot.z=z;placePlot(index,x,z);return plot;}
        return null;});
      if(Array.isArray(saved.discovered)) start.discovered=saved.discovered.filter(value=>typeof value==='string');
      if(typeof saved.meal?.name==='string'&&Number.isFinite(saved.meal.until)) start.meal=saved.meal;
      start.style.charmMade=saved.style?.charmMade===true;
      start.style.pearlFound=start.style.charmMade||saved.style?.pearlFound===true;
      start.style.charmEquipped=start.style.charmMade&&saved.style?.charmEquipped===true;
      if(wholeNumber(saved.shells)) start.shells=Math.min(shellCap,saved.shells);
      if(Array.isArray(saved.owned?.outfits)){
        for(const id of saved.owned.outfits){
          if(outfits.some(outfit=>outfit.id===id)&&!start.owned.outfits.includes(id)) start.owned.outfits.push(id);
        }
      }
      if(!start.owned.outfits.includes(start.outfit)) start.owned.outfits.push(start.outfit);
      const seen=new Set();
      if(Array.isArray(saved.home)){
        for(const entry of saved.home){
          if(start.home.length>=maxHome||!furnitureById[entry?.id]||typeof entry.uid!=='string'||entry.uid.length>40||seen.has(entry.uid))continue;
          if(!Number.isFinite(entry.x)||!Number.isFinite(entry.z))continue;
          seen.add(entry.uid);
          start.home.push({uid:entry.uid,id:entry.id,...clampFloor(entry.x,entry.z),rot:Number.isInteger(entry.rot)?((entry.rot%4)+4)%4:0});
        }
      }else if(Array.isArray(saved.owned?.furniture)){
        for(const id of saved.owned.furniture){
          const spot=legacySpots[id];
          if(spot&&!start.home.some(item=>item.id===id)) start.home.push({uid:newUid(),id,x:spot[0],z:spot[1],rot:spot[2]??0});
        }
      }
      if(saved.stash&&typeof saved.stash==='object'){
        for(const {id} of furnitureCatalog){
          if(wholeNumber(saved.stash[id])&&saved.stash[id]>0) start.stash[id]=Math.min(99,saved.stash[id]);
        }
      }
    }
  }catch{}
  {let raw=null;try{raw=JSON.parse(localStorage.getItem(storageKey));}catch{}sanitizeCooking(raw,start);}
  setGrowthBoost(start.fastGrow?20:1);
  return start;
}

export function connectLife({state,getView,layout,player,walkTo,performFarm,onOpen,canOpen,canExploreMoonlace,travelTo,
  openFarm,goToKitchen,cookingPoint,startCooking,goToWardrobe,wardrobePoint,startDecorating,openRequests}) {
  const panel=document.querySelector('#life-panel');
  const content=panel.querySelector('#life-content');
  const buttons=panel.querySelector('#life-tabs');
  const note=document.querySelector('#life-note');
  const home=panel.querySelector('#phone-home');
  const back=panel.querySelector('#phone-back');
  const title=panel.querySelector('#life-title');
  const clock=panel.querySelector('#phone-clock');
  const phoneShells=panel.querySelector('#phone-shells');
  const status=document.querySelector('#life-feedback');
  const lowGraphics=document.querySelector('#low-graphics');
  let section=null,outfitRequest=0,noticeTimer,selectedUid='';   // section null = the phone's home screen
  let lumaButton;
  const landmarks=[
    {id:'shell',name:'My Home',point:layout.cottageLanding,hint:'Past the street arch'},
    {id:'pool',name:'Shell Fountain',point:onPlaza(-9.9,3.4),hint:'Sunpetal Plaza'},
    {id:'shelf',name:'Moonlace Shelf',point:layout.shelf,hint:'Moonlace Reef'},
    {id:'grotto',name:'Glassfin Grotto',point:layout.grotto,hint:'Moonlace Reef'}
  ];

  const actions=document.querySelector('.actions');
  const pill=document.createElement('div');
  pill.id='shells';
  pill.className='shells';
  pill.setAttribute('aria-label','Shells');
  actions?.insertBefore(pill,document.querySelector('#life-open'));
  const seedChip=makeButton('',()=>{
    if(!currentSeed()){goToStall('seeds');return;}
    cycleSeed();
  });
  seedChip.id='seed-chip';
  seedChip.className='seedchip';
  seedChip.hidden=true;
  actions?.insertBefore(seedChip,pill);
  const testingMode=()=>{try{return localStorage.getItem('sunpetal-cheat-v1')==='1';}catch{return false;}};
  function refreshShells(){pill.textContent=testingMode()?'Unlimited shells':state.shells.toLocaleString()+' shells';}
  function refreshSeedChip(){
    const id=currentSeed();
    seedChip.textContent=id?cropById[id].label+' seeds x'+state.seeds[id]:'No seeds';
  }
  function store() {
    if(testingMode())state.shells=Math.max(state.shells,500000000);
    try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{}
    refreshShells();
    refreshSeedChip();
  }
  addEventListener('sunpetal-cheat',()=>store());
  const near=point=>destination(player,point)<1.7;
  const freeDigging=layout.fieldPlots.some(p=>p.free);
  const homeGardenNear=()=>player.space==='outdoor'&&(freeDigging?layout.fieldPlots.some(p=>p.placed&&Math.hypot(player.x-p.x,player.z-p.z)<2.4):Boolean(layout.homeGarden)&&Math.hypot(player.x-layout.homeGarden.x,player.z-layout.homeGarden.z)<layout.homeGarden.r);
  const farmAt=()=>player.space==='farm'||homeGardenNear();

  function report(message) {
    status.textContent=message;
    status.hidden=false;
    clearTimeout(noticeTimer);
    noticeTimer=setTimeout(()=>{status.hidden=true;},4400);
  }

  // show() with no app opens the phone on its home screen; show('Garden') opens straight into that app.
  function show(tab=null) {
    if(!getView()||!canOpen())return;
    if(tab!==section)note.textContent='';
    section=tab;
    if(!panel.open){
      onOpen();
      panel.showModal();
      panel.querySelector('#life-close').focus();
    }
    update();
  }

  function visit(point,tab) {
    panel.close();
    walkTo(point,tab?()=>show(tab):undefined);
  }

  const stations={
    workshop:{x:layout.station.x+.94,z:layout.station.z+.62}
  };
  const atMirror=()=>player.space==='cottage'&&near(wardrobePoint);
  function visitWardrobe(){
    if(atMirror()){show('Wardrobe');return;}
    panel.close();
    goToWardrobe(()=>show('Wardrobe'));
  }
  function give(name,detail) {
    const row=document.createElement('div');
    row.className='life-row';
    const info=document.createElement('div');
    const title=document.createElement('strong');
    title.textContent=name;
    const html=document.createElement('small');
    html.textContent=detail;
    info.append(title,html);
    row.append(info);
    return row;
  }

  function infoLine(text) {
    const p=document.createElement('p');
    p.className='life-summary';
    p.textContent=text;
    content.append(p);
  }

  function heading(text) {
    const title=document.createElement('h3');
    title.className='farm-crop-title';
    title.textContent=text;
    content.append(title);
  }

  const pantryLine=()=>'Pantry · '+(crops.filter(crop=>state.pantry[crop.id]>0).map(crop=>state.pantry[crop.id]+' '+crop.label.toLowerCase()).join(' · ')||'empty');

  // ---- Dress Up: pick a top, a bottom (or a dress) and shoes, see them on her right away, then save ----
  function dressUpReady(){return Boolean(globalThis.sunpetalCloset);}
  let dressTab='top',dressHeading=.15,dressSession=null;
  const SLOT_TABS=[['top','Tops'],['bottom','Bottoms'],['dress','Dresses'],['shoes','Shoes'],['model','Characters']];
  // Mix-and-match clothes belong to the Sunpetal character; the Characters tab switches between whole character models.
  const MODULAR='Sunpetal_Rigged_Base_Skirt_V1',MODEL_KEY='sunpetal-model-v1';
  const currentModel=()=>globalThis.sunpetalModel||MODULAR;
  function dressUp(allowed){
    const closet=globalThis.sunpetalCloset??{look:()=>({}),wear(){},save(){},items:{},colour:()=>'#e8d8cf'},view=getView();
    // One session per visit to the app: the panel redraws now and then, but "before" stays what she had on when you opened it.
    if(!dressSession){
      dressSession={before:closet.look(),isModular:currentModel()===MODULAR};
      const refit=()=>dressSession?.fit?.();addEventListener('resize',refit);
      onLeave(()=>{removeEventListener('resize',refit);if(dressSession.isModular)closet.wear(dressSession.before);dressSession=null;view?.setFitting(false);});
    }
    const before=dressSession.before;
    // Frame her in the part of the screen the phone leaves free: left of it when docked at the side, above it when docked below.
    const fit=()=>{
      const r=panel.getBoundingClientRect(),W=innerWidth,H=innerHeight;
      const below=r.top>H*.3;
      const frame=below?{x:.5,y:Math.max(.2,r.top/2/H)}:{x:Math.max(.2,r.left/2/W),y:.5};
      const room=below?r.top/H:r.left/W;
      view?.setFitting(true,{heading:dressHeading,frame,zoom:Math.min(2.2,Math.max(1,.62/Math.max(.25,room)))});
    };
    dressSession.fit=fit;requestAnimationFrame(fit);
    fit();
    const turn=document.createElement('div');turn.className='dress-turn';
    turn.append(makeButton('\u21BA Turn',()=>{dressHeading+=Math.PI/4;fit();}),makeButton('Front',()=>{dressHeading=.15;fit();}),makeButton('Turn \u21BB',()=>{dressHeading-=Math.PI/4;fit();}));
    content.append(turn);
    const bar=document.createElement('div');bar.className='dress-tabs';
    const grid=document.createElement('div');grid.className='dress-grid';
    const slots=SLOT_TABS.filter(([slot])=>allowed.includes(slot)&&(slot==='model'||closet.items[slot]?.length));
    if(!slots.some(([slot])=>slot===dressTab))dressTab=slots[0][0];
    const paint=()=>{
      [...bar.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(slots[i][0]===dressTab)));
      grid.replaceChildren();
      const now=closet.look();
      if(dressTab==='model'){
        for(const outfit of outfits){
          const card=makeButton('',async()=>{
            if(outfit.id===currentModel())return;
            note.textContent='Changing character…';
            const ok=await view?.equip(outfit.id);
            if(!ok){note.textContent='That character could not load. Try again.';return;}
            globalThis.sunpetalModel=outfit.id;state.outfit=outfit.id;store();
            try{localStorage.setItem(MODEL_KEY,outfit.id);}catch{}
            if(outfit.id===MODULAR&&dressSession)dressSession.isModular=true;
            note.textContent='Now playing as '+(outfit.id===MODULAR?'Sunpetal':outfit.name)+'.';
            fit();paint();
          });
          card.className='dress-item';
          card.setAttribute('aria-pressed',String(outfit.id===currentModel()));
          card.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="20" r="11" fill="'+(outfit.id===MODULAR?'#f3b3c6':'#b9d9a8')+'" stroke="#7a5560" stroke-width="2.2"/><path d="M14 58 Q16 34 32 33 Q48 34 50 58 Z" fill="'+(outfit.id===MODULAR?'#f3b3c6':'#b9d9a8')+'" stroke="#7a5560" stroke-width="2.2"/></svg>';
          const label=document.createElement('span');label.textContent=outfit.id===MODULAR?'Sunpetal':outfit.name;card.append(label);
          grid.append(card);
        }
        return;
      }
      if(currentModel()!==MODULAR){
        const p=document.createElement('p');p.className='life-summary';p.style.gridColumn='1/-1';
        p.textContent='Mix-and-match clothes are for the Sunpetal character. Open Characters to switch back to her.';
        grid.append(p);return;
      }
      for(const item of closet.items[dressTab]){
        const card=makeButton('',()=>{
          closet.wear({[dressTab]:item.id});fit();
          note.textContent='Trying on '+item.name+'. Tap Save to keep this outfit.';
          paint();
        });
        card.className='dress-item';
        card.setAttribute('aria-pressed',String(now[dressTab]===item.id));
        card.innerHTML=pieceIcon(item.shape,closet.colour(dressTab,item.id));
        const label=document.createElement('span');label.textContent=item.name;card.append(label);
        grid.append(card);
      }
    };
    for(const [slot,label] of slots)bar.append(makeButton(label,()=>{dressTab=slot;paint();}));
    if(slots.length<2)bar.style.display='none';
    content.append(bar,grid);
    const actions=document.createElement('div');actions.className='dress-actions';
    const undo=makeButton('Undo changes',()=>{closet.wear(before);note.textContent='Back to the outfit you had on.';paint();});
    const save=makeButton('Save outfit',()=>{
      closet.save();Object.assign(before,closet.look());
      report('Outfit saved');note.textContent='Saved. She will wear this until you change it.';paint();
    });
    save.className='save';
    actions.append(undo,save);
    const onlyCharacters=allowed.length===1&&allowed[0]==='model';
    if(!onlyCharacters)content.append(actions);
    paint();
    if(!note.textContent)note.textContent=onlyCharacters?'Tap a character to swap. Your choice is remembered.':'Tap a piece to try it on. Nothing changes until you tap Save.';
  }
  // For now the mirror in the cottage is where you swap characters (clothes and hair customisation come later).
  function awayFromMirror(){
    infoLine('Swap characters at the mirror in your cottage.');
    const who=outfits.find(o=>o.id===currentModel());
    content.append(give('Playing as',who?.id===MODULAR?'Sunpetal':who?.name||'Sunpetal'));
    const mirror=makeButton('Go to my mirror',visitWardrobe);mirror.className='life-route';
    content.append(mirror);
  }
  function wardrobe(){
    {   // characters swap at the mirror for everyone (Elf Girl players too); the closet is only needed for clothes
      if(!atMirror()){awayFromMirror();return;}
      dressUp(['model']);
      const style=state.style;
      const accessory=give('Moonlace Charm',style.charmMade
        ? style.charmEquipped?'Equipped \u00B7 Floats beside your wrist':'A pearl and gold wrist charm'
        : 'Collect a Moonlace Pearl and craft it at the Workshop.');
      accessory.append(style.charmMade?makeButton(style.charmEquipped?'Remove charm':'Wear charm',()=>{style.charmEquipped=!style.charmEquipped;store();update();}):makeButton('Workshop',()=>{section='Workshop';update();}));
      content.append(accessory);
      return;
    }
    infoLine('Choose a look for your playable character.');
    if(!atMirror()){
      const mirror=makeButton('Visit the mirror',visitWardrobe);
      mirror.className='life-route';
      content.append(mirror);
    }
    const grid=document.createElement('div');
    grid.className='outfit-grid';
    for(const outfit of outfits){
      const owned=state.owned.outfits.includes(outfit.id);
      const button=makeButton('',async()=>{
        if(!owned){show('Boutique');return;}
        const ticket=++outfitRequest;
        const oldLabel=label.textContent;
        label.textContent='Putting on…';
        const view=getView();
        const equipped=await view?.equip(outfit.id);
        if(ticket!==outfitRequest||view!==getView()) return;
        if(equipped){
          state.outfit=outfit.id;
          store();
          panel.close();
          report('Wearing '+outfit.name);
          update();
        }else{
          label.textContent=oldLabel;
          note.textContent='That look could not load. Try choosing it again.';
        }
      });
      button.setAttribute('aria-pressed',String(owned&&outfit.id===state.outfit));
      button.className='outfit-card'+(owned?'':' locked');
      const poster=document.createElement('img');
      poster.src=reefPosterUrl('./characters/'+outfit.id+'.webp');
      poster.alt='';
      const label=document.createElement('span');
      label.textContent=owned?outfit.name:outfit.name+' · '+(outfitPrices[outfit.id]??0)+' shells';
      button.append(poster,label);
      grid.append(button);
    }
    content.append(grid);
    const style=state.style;
    const accessory=give('Moonlace Charm',style.charmMade
      ? style.charmEquipped?'Equipped · Floats beside your wrist':'A pearl and gold wrist charm'
      : 'Collect a Moonlace Pearl and craft it at the Workshop.');
    accessory.append(style.charmMade
      ? makeButton(style.charmEquipped?'Remove charm':'Wear charm',()=>{
        style.charmEquipped=!style.charmEquipped;
        store();
        update();
      })
      :makeButton('Workshop',()=>show('Workshop')));
    content.append(accessory);
    const inspect=makeButton('View outfit',()=>{
      panel.close();
      getView()?.setFitting(true);
    });
    inspect.className='life-route';
    content.append(inspect);
  }

  // ---- The field: dig, plant, water, wait, harvest ----
  const reach=1.15,bulkReach=1.75,bulkMax=12;
  const tileDistance=index=>destination(player,layout.fieldPlots[index]);
  const stageOf=(index,now)=>tileStage(state.plots[index],now);
  const pendingTend=(index,now)=>state.plots[index]?.tendAt>now;
  // Home garden plots open as you level up, like Heartopia's plant boxes.
  const playerLevel=()=>{try{return levelInfo().level|0;}catch{return 1;}};
  const lockedPlot=index=>{const plot=layout.fieldPlots[index];return Boolean(plot?.retired)||(Boolean(plot?.home)&&(plot.unlock??1)>playerLevel());};

  function currentSeed() {
    const picked=state.seedPick;
    if(picked&&state.seeds[picked]>0)return picked;
    const next=crops.find(crop=>state.seeds[crop.id]>0);
    return next?next.id:'';
  }
  function cycleSeed() {
    const owned=crops.filter(crop=>state.seeds[crop.id]>0);
    if(!owned.length)return;
    const at=owned.findIndex(crop=>crop.id===currentSeed());
    state.seedPick=owned[(at+1)%owned.length].id;
    store();
    update();
  }

  function closestBed() {
    if(!farmAt())return -1;
    let nearest=-1,range=reach;
    layout.fieldPlots.forEach((_,index)=>{
      if(lockedPlot(index))return;
      const distance=tileDistance(index);
      if(distance<range){nearest=index;range=distance;}
    });
    return nearest;
  }

  function tilesLike(index,now) {
    const stage=stageOf(index,now);
    const list=[index];
    const others=layout.fieldPlots.map((_,i)=>i).filter(i=>i!==index&&!lockedPlot(i)&&stageOf(i,now)===stage&&tileDistance(i)<(layout.fieldPlots[index]?.home?1.7:bulkReach)&&!pendingTend(i,now));
    others.sort((a,b)=>tileDistance(a)-tileDistance(b));
    return list.concat(others).slice(0,bulkMax);
  }

  // The plots the main button would work on right now, so the world can outline them with white corners.
  function targetBeds() {
    if(!farmAt()||getView()?.isFarming())return [];
    const index=closestBed();
    if(index<0)return [];
    const now=Date.now(),stage=stageOf(index,now);
    return stage===1||stage===4||(stage===2&&!pendingTend(index,now))?tilesLike(index,now):[index];
  }

  function worldBedAction(index,now) {
    if(getView()?.isFarming())return {label:'Working…',disabled:true};
    if(index<0)return {label:'Move onto the plots',disabled:true};
    const stage=stageOf(index,now);
    const count=stage===0||stage===1||stage===4||(stage===2&&!pendingTend(index,now))?tilesLike(index,now).length:1;
    const more=count>1?' '+count:'';
    if(stage===0)return {label:'Dig'+more};
    if(stage===1){
      const seed=currentSeed();
      if(!seed)return {label:'Get seeds'};
      return {label:'Plant '+(count>1?Math.min(count,state.seeds[seed])+' ':'')+cropById[seed].label};
    }
    if(stage===2)return pendingTend(index,now)?{label:'Luma is on it',disabled:true}:{label:'Water'+more};
    if(stage===3)return {label:'Growing · '+describeTime(state.plots[index].until-now),disabled:true};
    return {label:'Harvest'+more};
  }

  function waterTile(index,at) {
    const plot=state.plots[index];
    const crop=cropById[plot.crop];
    plot.watered++;
    plot.until=at+legMs(crop);
  }

  // Do the right thing for these tiles. Returns a short message, or '' if nothing happened.
  function work(indexes,now) {
    const stage=stageOf(indexes[0],now);
    if(stage===0){
      for(const i of indexes){const p=layout.fieldPlots[i];state.plots[i]=p.free?{dug:true,x:p.x,z:p.z}:{dug:true};}
      return indexes.length===1?'Dug a hole. Plant a seed in it.':'Dug '+indexes.length+' holes. Plant your seeds in them.';
    }
    if(stage===1){
      const id=currentSeed();
      if(!id)return '';
      let planted=0;
      for(const i of indexes){
        if(!(state.seeds[id]>0))break;
        state.seeds[id]--;
        const was=state.plots[i]||{};
        state.plots[i]={crop:id,watered:0,until:0,...(was.last?{last:was.last}:{}),...(Number.isFinite(was.x)?{x:was.x,z:was.z}:{})};
        planted++;storyEmit('plant-crop',{crop:id,plotId:i});
      }
      if(state.seeds[id]<1)delete state.seeds[id];
      return 'Planted '+planted+' '+cropById[id].label.toLowerCase()+'. Water '+(planted===1?'it':'them')+' to start growing.';
    }
    if(stage===2){
      for(const i of indexes){waterTile(i,now);storyEmit('water-crop',{crop:state.plots[i].crop,plotId:i});}
      return indexes.length===1?'Watered.':'Watered '+indexes.length+' tiles.';
    }
    if(stage===4){
      const found={},savedSeeds={},qualityFound={};
      let critical=false,rotatedAny=false;
      for(const i of indexes){
        const crop=cropById[state.plots[i].crop];
        // Crop rotation: a plot that grew something different last time is richer, so its luck is better.
        const rotated=Boolean(state.plots[i].last)&&state.plots[i].last!==crop.id;
        rotatedAny=rotatedAny||rotated;
        const lucky=Math.random()<(rotated?.22:.12)+luckyHarvestBonus();
        critical=critical||lucky;
        const amount=lucky?3:1;
        state.pantry[crop.id]+=amount;
        for(let u=0;u<amount;u++){const q=rollCropQuality();if(q){state.cropQ[crop.id][q==='gold'?'g':'s']++;qualityFound[q]=(qualityFound[q]||0)+1;}}
        found[crop.label]=(found[crop.label]??0)+amount;
        // Seed saving: now and then a harvest hands the seed back.
        if(Math.random()<.15){state.seeds[crop.id]=(state.seeds[crop.id]??0)+1;savedSeeds[crop.label]=(savedSeeds[crop.label]??0)+1;}
        storyEmit('harvest-crop',{crop:crop.id,plotId:i,count:amount});storyEmit('collect-item',{item:crop.id,count:amount});
        state.plots[i]={dug:true,last:crop.id,...(Number.isFinite(state.plots[i].x)?{x:state.plots[i].x,z:state.plots[i].z}:{})};
      }
      const text=Object.entries(found).map(([name,count])=>count+' '+name.toLowerCase()).join(', ');
      const saved=Object.entries(savedSeeds).map(([name,count])=>count+' '+name.toLowerCase()+' seed'+(count>1?'s':'')).join(', ');
      return (critical?'Critical harvest! ':'Harvested ')+text+'.'+(qualityFound.gold||qualityFound.silver?' '+[qualityFound.gold&&qualityFound.gold+' gold',qualityFound.silver&&qualityFound.silver+' silver'].filter(Boolean).join(' and ')+' quality.':'')+(saved?' Saved '+saved+'.':'')+(critical&&rotatedAny?' Rotating crops paid off.':'');
    }
    return '';
  }

  function celebrateTile(index,stage,message) {
    const id=state.plots[index]?.crop??currentSeed();
    const kind=stage===4?'harvest':stage===2?'tend':'plant';
    getView()?.celebrate?.(kind,{bed:index,color:id});
    return message;
  }

  const farmGestures={0:['Dig',1.15],1:['Plant',1.3333333333333333],2:['Water',1.10],4:['Harvest',1.50]};
  function performWork(index,stage,targets){
    const gesture=farmGestures[stage];
    if(!gesture||getView()?.isFarming())return;
    const seed=stage===1?currentSeed():null;
    let committed=false;
    const eligible=(now=Date.now())=>farmAt()&&tileDistance(index)<reach+.35&&
      stageOf(index,now)===stage&&!pendingTend(index,now)&&(stage!==1||currentSeed()===seed);
    performFarm(index,...gesture,eligible,()=>{
      const now=Date.now();
      if(committed||!eligible(now))return;
      committed=true;
      const valid=targets.filter(i=>stageOf(i,now)===stage&&!pendingTend(i,now));
      if(!valid.includes(index))return;
      const message=work(valid,now);
      if(!message)return;
      celebrateTile(index,stage,message);
      store();
      report(message);
      note.textContent=message;
      update();
    });
  }

  // ---- Free digging (cleared map), like Animal Crossing ----
  // She holds the shovel (picked in the Bag). Then the button digs a hole on the grass just ahead of her, or fills an
  // empty hole back in. A seed goes in a hole with the button as before, shovel or not. 24 holes can be in use at once.
  let holding=null,canDigAt=()=>false;
  function digSpot(){
    const h=player.heading??0,x=player.x+Math.sin(h)*.75,z=player.z+Math.cos(h)*.75;
    const gx=Math.round(x/.9)*.9,gz=Math.round(z/.9)*.9;    // a soft grid, so rows of holes line up like in Animal Crossing
    if(layout.fieldPlots.some(p=>p.placed&&Math.hypot(p.x-gx,p.z-gz)<.8))return null;
    return canDigAt(gx,gz)?{x:gx,z:gz}:null;
  }
  function shovelAction(){
    if(!freeDigging||holding!=='shovel'||player.space!=='outdoor'||getView()?.isFarming())return null;
    const i=closestBed(),now=Date.now();
    if(i>=0&&tileDistance(i)<.9){
      if(stageOf(i,now)===1)return {label:'Fill in the hole',run:()=>fillHole(i)};
      return null;   // a plant here: the usual water and harvest
    }
    const spot=digSpot();
    if(!spot)return {label:'Can’t dig here',disabled:true};
    if(!layout.fieldPlots.some((p,k)=>p.free&&!p.placed&&!state.plots[k]))return {label:'All 24 holes are in use',disabled:true};
    return {label:'Dig a hole',run:()=>digHole(spot)};
  }
  function digHole(spot){
    const i=layout.fieldPlots.findIndex((p,k)=>p.free&&!p.placed&&!state.plots[k]);
    if(i<0)return;
    placePlot(i,spot.x,spot.z);state.plots[i]=null;
    performWork(i,0,[i]);
    // if the dig was cancelled (she walked off), the slot goes back unused
    setTimeout(()=>{if(!state.plots[i]&&!getView()?.isFarming())clearPlot(i);},4000);
  }
  function fillHole(i){
    const eligible=()=>tileDistance(i)<reach+.35&&stageOf(i,Date.now())===1;
    let done=false;
    performFarm(i,'Dig',1.15,eligible,()=>{
      if(done||!eligible())return;done=true;
      state.plots[i]=null;clearPlot(i);store();report('Filled in the hole.');update();
    });
  }

  // The big action button: do the same job on every matching tile within reach.
  function farmAction() {
    if(!farmAt()||getView()?.isFarming())return;
    const now=Date.now();
    const index=closestBed();
    if(index<0)return;
    const stage=stageOf(index,now);
    if(stage===1&&!currentSeed()){goToStall('seeds');report('Buy seeds in the Market app.');return;}
    if(stage===3||(stage===2&&pendingTend(index,now)))return;
    performWork(index,stage,tilesLike(index,now));
  }

  // Tapping a dug plot with more than one kind of seed asks which one goes in it.
  // New crops show up here on their own: they only need an entry in reef-crops.js.
  let seedPicker;
  function closeSeedPicker() {
    seedPicker?.remove();
    seedPicker=undefined;
  }
  function openSeedPicker(index,owned) {
    closeSeedPicker();
    const box=document.createElement('div');
    box.id='seed-picker';
    box.setAttribute('role','dialog');
    box.setAttribute('aria-label','Choose a seed');
    Object.assign(box.style,{position:'fixed',left:'50%',bottom:'max(86px,env(safe-area-inset-bottom))',transform:'translateX(-50%)',
      zIndex:'40',width:'min(92vw,360px)',maxHeight:'55vh',overflowY:'auto',padding:'10px',borderRadius:'18px',
      background:'linear-gradient(180deg,#5b2c86f2,#3a1a63f2)',border:'1px solid #ffc6f2aa',boxShadow:'0 10px 30px #0008',
      color:'#fff',font:'600 14px system-ui,sans-serif'});
    const title=document.createElement('div');
    title.textContent='Plant which seed here?';
    Object.assign(title.style,{padding:'2px 6px 8px',fontWeight:'800',fontSize:'15px'});
    box.append(title);
    for(const crop of owned){
      const row=document.createElement('button');
      row.type='button';
      Object.assign(row.style,{display:'flex',alignItems:'center',gap:'10px',width:'100%',margin:'0 0 6px',padding:'8px 10px',
        borderRadius:'14px',border:'1px solid #ffffff55',background:'#ffffff18',color:'#fff',font:'inherit',textAlign:'left',cursor:'pointer'});
      const dot=document.createElement('span');
      Object.assign(dot.style,{flex:'none',width:'26px',height:'26px',borderRadius:'50%',background:crop.bloom,border:'3px solid '+crop.leaf});
      const text=document.createElement('span');
      text.style.flex='1';
      text.textContent=crop.label+'  x'+state.seeds[crop.id];
      const detail=document.createElement('small');
      detail.style.display='block';
      detail.style.opacity='.8';
      detail.textContent=describeTime(crop.seconds*1000)+' · '+crop.waters+(crop.waters>1?' waterings':' watering')+' · sells '+crop.price;
      text.append(detail);
      row.append(dot,text);
      row.addEventListener('click',event=>{
        event.stopPropagation();
        state.seedPick=crop.id;
        closeSeedPicker();
        plantHere(index);
      });
      box.append(row);
    }
    const more=document.createElement('button');
    more.type='button';
    more.textContent='Get more seeds';
    Object.assign(more.style,{width:'48%',padding:'8px',borderRadius:'12px',border:'1px solid #ffffff44',background:'transparent',color:'#fff',font:'inherit',cursor:'pointer',marginRight:'4%'});
    more.addEventListener('click',()=>{closeSeedPicker();goToStall('seeds');});
    const cancel=document.createElement('button');
    cancel.type='button';
    cancel.textContent='Cancel';
    Object.assign(cancel.style,{width:'48%',padding:'8px',borderRadius:'12px',border:'1px solid #ffffff44',background:'transparent',color:'#fff',font:'inherit',cursor:'pointer'});
    cancel.addEventListener('click',closeSeedPicker);
    box.append(more,cancel);
    document.body.append(box);
    seedPicker=box;
  }
  function plantHere(index) {
    if(!farmAt()||tileDistance(index)>=reach+.35)return;
    const at=Date.now();
    if(stageOf(index,at)!==1)return;
    performWork(index,1,[index]);
  }

  function useBed(index) {
    if(getView()?.isFarming()||!layout.fieldPlots[index])return;
    const now=Date.now();
    const run=()=>{
      if(!farmAt()||tileDistance(index)>=reach+.35)return;
      const at=Date.now();
      const stage=stageOf(index,at);
      if(stage===1&&!currentSeed()){goToStall('seeds');report('Buy seeds in the Market app.');return;}
      if(stage===1){
        const owned=crops.filter(crop=>state.seeds[crop.id]>0);
        if(owned.length>1){openSeedPicker(index,owned);return;}
      }
      if(stage===3){report('Growing · '+describeTime(state.plots[index].until-at));return;}
      if(pendingTend(index,at)){report('Luma is on it.');return;}
      performWork(index,stage,[index]);
    };
    if(tileDistance(index)<reach)run();
    else walkTo({...layout.fieldPlots[index].approach,farmBed:index},run);
    return now;
  }

  // Luma waters every thirsty tile, one after another.
  function settle(now) {
    let changed=false;
    state.plots.forEach((plot,index)=>{
      if(!plot?.tendAt||plot.tendDone||plot.tendAt>now)return;
      if(tileStage(plot,plot.tendAt)===2)waterTile(index,plot.tendAt);
      plot.tendDone=true;
      changed=true;
    });
    return changed;
  }

  function lumaTending(now) {
    return state.plots.some(plot=>plot?.tendAt>now);
  }

  function askLuma() {
    const now=Date.now();
    if(!farmAt()||lumaTending(now))return;
    const thirsty=layout.fieldPlots.flatMap((point,index)=>!lockedPlot(index)&&stageOf(index,now)===2?[{point,index,row:Math.floor(index/6)}]:[]);
    if(!thirsty.length){
      const message=state.plots.some(Boolean)?'Nothing is thirsty right now.':'Plant something first, then ask Luma to water it.';
      note.textContent=message;
      report(message);
      return;
    }
    thirsty.sort((a,b)=>a.row-b.row||(a.row%2?b.point.x-a.point.x:a.point.x-b.point.x));
    let from=layout.farmIsland.arrival,tendAt=now;
    for(const {point,index} of thirsty){
      tendAt+=lumaSwimTime(from,point);
      Object.assign(state.plots[index],{tendAt,tendDone:false});
      from=point;
    }
    store();
    note.textContent='Luma is watering '+thirsty.length+(thirsty.length===1?' tile.':' tiles.');
    report(note.textContent);
    getView()?.celebrate?.('ask');
    update();
  }

  function lumaWork(now) {
    let next,previous;
    layout.fieldPlots.forEach((point,index)=>{
      const tendAt=state.plots[index]?.tendAt;
      if(!tendAt)return;
      if(tendAt>now&&(!next||tendAt<next.tendAt))next={point,tendAt};
      if(tendAt<=now&&(!previous||tendAt>previous.tendAt))previous={point,tendAt};
    });
    if(!next)return;
    const close=previous&&next.tendAt-previous.tendAt===lumaSwimTime(previous.point,next.point);
    const from=close?previous.point:layout.farmIsland.arrival;
    const duration=lumaSwimTime(from,next.point);
    const fraction=Math.max(0,1-(next.tendAt-now)/duration);
    const progress=fraction*fraction*(3-2*fraction);
    return {x:from.x+(next.point.x-from.x)*progress,z:from.z+(next.point.z-from.z)*progress,
      heading:Math.atan2(next.point.x-from.x,next.point.z-from.z),pulse:Math.max(0,(fraction-.68)/.32)};
  }

  function garden() {
    lumaButton=undefined;
    infoLine(pantryLine());
    if(!farmAt()){
      infoLine('Your home garden beside your lot has 12 plots that open as you level up. Plant, water and wait, then harvest and sell in the Market app.');
      const route=makeButton('Swim to Farm Island',()=>{
        panel.close();
        openFarm();
      });
      route.className='life-route';
      content.append(route);
      return;
    }
    const now=Date.now();
    const counts=[0,0,0,0,0];   // untouched, dug, thirsty, growing, ready
    layout.fieldPlots.forEach((_,i)=>{if(!layout.fieldPlots[i].retired)counts[stageOf(i,now)]++;});
    infoLine('To dig '+counts[0]+' · Dug '+counts[1]+' · Thirsty '+counts[2]+' · Growing '+counts[3]+' · Ready '+counts[4]);
    infoLine('Stand at a plot and the white corners show what the big button will work on: dig a hole, plant your chosen seed, water it, then harvest when it is ripe. It works on every matching tile near you.');
    lumaButton=makeButton(lumaTending(now)?'Luma is watering…':'Ask Luma to water',askLuma);
    lumaButton.className='life-route';
    lumaButton.disabled=lumaTending(now);
    content.append(lumaButton);
    heading('Your seeds');
    const seed=currentSeed();
    const owned=crops.filter(crop=>state.seeds[crop.id]>0);
    if(!owned.length)infoLine('No seeds left. Buy more in the Market app.');
    for(const crop of owned){
      const row=give(crop.label+' · '+state.seeds[crop.id],crop.id===seed?'Planting this one':'Tap Use to plant this one');
      if(crop.id!==seed)row.append(makeButton('Use',()=>{state.seedPick=crop.id;store();update();}));
      content.append(row);
    }
    heading('Crop guide');
    for(const crop of crops){
      content.append(give(crop.label,describeTime(crop.seconds*1000)+' · '+crop.waters+(crop.waters>1?' waterings':' watering')+' · sells '+crop.price));
    }
  }

  const canCook=recipe=>Object.entries(recipe.needs).every(([name,count])=>state.pantry[name]>=count);
  const atStove=()=>player.space==='cottage'&&near(cookingPoint);
  const cooking=createCooking({state,store,report,getView,goToKitchen,
    spendShells:a=>{if(state.shells<a)return false;state.shells-=a;store();return true;},
    addShells:a=>{state.shells=Math.min(shellCap,state.shells+a);store();}});
  window.sunpetalCooking=cooking;
  function cookbookRow(station,tab){
    const row=give(tab==='Market'?'Pantry market':'Cookbook and pantry',tab==='Market'?'Buy flour, butter, eggs, spices and more. Sell what you gather and cook.':'44 recipes · cook level '+cooking.level()+' · forage, fish, hunt or shop for ingredients');
    const g=document.createElement('div');g.className='life-row-actions';
    g.append(makeButton(tab==='Market'?'Open':'Open cookbook',()=>{panel.close();cooking.open({station,tab});}));
    row.append(g);content.append(row);
  }
  function visitKitchen(){
    panel.close();
    goToKitchen(()=>cooking.open({station:'home'}));
  }
  function serve(recipe,base=Date.now()){
    state.meal={name:recipe.name,until:base+recipe.duration*1000};
    note.textContent=recipe.name+' ready. Swim speed increased.';
    report(recipe.name+' · '+recipe.duration+'s swim boost');
    getView()?.celebrate?.('meal');
  }

  function cook(recipe,pack=false){
    if(!atStove()){visitKitchen();return;}
    if(!canCook(recipe)||(pack&&state.packed[recipe.id]===Number.MAX_SAFE_INTEGER))return;
    if(!startCooking(()=>{
      for(const [name,count] of Object.entries(recipe.needs)) state.pantry[name]-=count;
      if(pack){
        state.packed[recipe.id]++;
        note.textContent=recipe.name+' packed. Open the Kitchen app on your phone anywhere to eat it.';
        report(recipe.name+' packed');
      }else serve(recipe);
      store();
    }))return;
    panel.close();
    report('Cooking '+recipe.name.toLowerCase()+'…');
  }

  function eat(recipe){
    if(state.packed[recipe.id]<1)return;
    state.packed[recipe.id]--;
    serve(recipe,Math.max(Date.now(),state.meal?.until??0));
    store();
    update();
  }

  function kitchen(){
    cookbookRow(atStove()?'home':null,'Cook');
    infoLine(pantryLine());
    for(const recipe of recipes){
      const packed=state.packed[recipe.id];
      if(!packed)continue;
      const row=give(recipe.name,packed+' packed · '+recipe.duration+'s swim boost');
      row.append(makeButton('Eat',()=>eat(recipe)));
      content.append(row);
    }
    if(!atStove()){
      const route=makeButton('Go to cottage kitchen',visitKitchen);
      route.className='life-route';
      content.append(route);
    }
  }

  function collectPearl(){
    if(state.style.pearlFound||!canExploreMoonlace()||!near(layout.moonlacePearl))return;
    state.style.pearlFound=true;
    store();
    report('Moonlace Pearl found');
    getView()?.celebrate?.('pearl');
    note.textContent='Bring your pearl to the Plaza Workshop.';
    update();
  }

  function findPearl(){
    if(state.style.pearlFound||!canExploreMoonlace())return;
    if(near(layout.moonlacePearl)){
      collectPearl();
      return;
    }
    panel.close();
    if(player.x<8)travelTo('reef');
    else walkTo(layout.moonlacePearl,collectPearl);
  }

  function explore(){
    const pearl=state.style.pearlFound;
    const unlocked=canExploreMoonlace();
    const souvenir=give('Moonlace Pearl',pearl?'Found along the path to Glassfin Grotto.'
      :unlocked?'Look for an open shell on the path to Glassfin Grotto.':'Ride Luma’s first current to unlock this find.');
    if(pearl)souvenir.append(makeButton('Workshop',()=>show('Workshop')));
    else if(unlocked){
      const label=near(layout.moonlacePearl)?'Collect pearl':player.x<8?'Travel to Moonlace':'Find pearl';
      souvenir.append(makeButton(label,findPearl));
    }
    content.append(souvenir);
    infoLine(state.discovered.length+' / '+landmarks.length+' places discovered');
    for(const landmark of landmarks){
      const visited=state.discovered.includes(landmark.id);
      const row=give(landmark.name,visited?landmark.hint+' · Discovered':landmark.hint);
      row.append(makeButton('Visit',()=>visit(landmark.point)));
      content.append(row);
    }
  }

  function workshop(){
    const style=state.style;
    const row=give('Moonlace Charm',style.charmMade?'Crafted · Available in your Wardrobe'
      :style.pearlFound?'Moonlace Pearl · 1 needed, 1 found':'Moonlace Pearl · 1 needed, 0 found');
    if(style.charmMade)row.append(makeButton('Open Wardrobe',()=>show('Wardrobe')));
    else if(!style.pearlFound)row.append(makeButton('Find pearl',()=>show('Explore')));
    else if(player.x>=8&&canExploreMoonlace())row.append(makeButton('Return to the Plaza',()=>{
      panel.close();
      travelTo('home');
    }));
    else if(!near(stations.workshop))row.append(makeButton('Go to workshop',()=>visit(stations.workshop,'Workshop')));
    else row.append(makeButton('Craft charm',()=>{
      if(style.charmMade||!near(stations.workshop))return;
      style.charmMade=true;
      store();storyEmit('craft-item',{item:'moonlace-charm',station:'workshop',count:1});
      note.textContent='Moonlace Charm crafted. Put it on in your Wardrobe.';
      report('Moonlace Charm crafted');
      getView()?.celebrate?.('charm');
      update();
    }));
    content.append(row);
  }

  // ---- Shops ----
  // The Market and Boutique tabs are open from the Life menu anywhere. Stalls come later.
  const atStall=()=>true;
  const tabFor={seeds:'Market',sell:'Market',boutique:'Boutique'};
  function goToStall(id) {
    show(tabFor[id]??'Market');
  }
  function stallRoute() {}

  function buySeed(crop,count) {
    const total=seedCost(crop)*count;
    if(state.shells<total)return;
    state.shells-=total;
    state.seeds[crop.id]=(state.seeds[crop.id]??0)+count;
    if(!state.seedPick)state.seedPick=crop.id;
    store();
    note.textContent='Bought '+count+' '+crop.label.toLowerCase()+' seed'+(count>1?'s':'')+'.';
    report(note.textContent);
    update();
  }

  // Quality counts can never exceed what is actually in the pantry (cooking uses crops too).
  const qualityOf=id=>{const q=state.cropQ[id],have=state.pantry[id]||0;q.g=Math.min(q.g,have);q.s=Math.min(q.s,have-q.g);return q;};
  const seedCost=crop=>crop.id===dailyMarket().sale?Math.max(1,Math.round(crop.seed*.75)):crop.seed;
  const cropPrice=crop=>crop.id===dailyMarket().demand?Math.round(crop.price*1.35):crop.price;
  const cropWorth=(crop,count)=>{const q=qualityOf(crop.id);let g=Math.min(count,q.g),s=Math.min(count-g,q.s),n=count-g-s;return {g,s,n,gain:Math.round(g*cropPrice(crop)*QUALITY_MULT.gold)+Math.round(s*cropPrice(crop)*QUALITY_MULT.silver)+n*cropPrice(crop)};};
  const sellable=()=>[
    ...crops.map(crop=>({kind:'pantry',id:crop.id,label:crop.name,price:cropPrice(crop)})),
    ...recipes.map(recipe=>({kind:'packed',id:recipe.id,label:recipe.name,price:recipe.price}))
  ].map(item=>({...item,count:state[item.kind][item.id]})).filter(item=>item.count>0);

  function sell(item,count) {
    if(!atStall('sell'))return;
    const amount=Math.min(count,state[item.kind][item.id]);
    if(amount<1)return;
    let gain=amount*item.price;
    if(item.kind==='pantry'){const w=cropWorth(cropById[item.id],amount);gain=w.gain;const q=state.cropQ[item.id];q.g-=w.g;q.s-=w.s;}
    state[item.kind][item.id]-=amount;
    state.shells=Math.min(shellCap,state.shells+gain);
    store();
    note.textContent='Sold '+amount+' '+item.label.toLowerCase()+' for '+gain+' shells.';
    report(note.textContent);
    getView()?.celebrate?.('harvest');
    update();
  }

  function market() {
    cookbookRow(null,'Market');
    infoLine('You have '+state.shells.toLocaleString()+' shells. Seeds cost shells, and everything you grow sells for more.');
    const seeds=atStall('seeds'),selling=atStall('sell');
    {const dm=dailyMarket(),dn=cropById[dm.demand].name,ds=cropById[dm.sale].label;infoLine('Market day: '+dn+' sell for 35% more today, and '+ds+' seeds are 25% off. New specials in '+describeTime(msUntilNewShelf(Date.now()))+'.');}
    heading('Magic growth');
    {
      const row=give('Fast growth · '+(state.fastGrow?'ON':'OFF'),state.fastGrow?'Every crop grows 20 times faster.':'Crops grow at their normal pace.');
      const group=document.createElement('div');group.className='life-row-actions';
      group.append(makeButton(state.fastGrow?'Turn off':'Turn on',()=>{state.fastGrow=!state.fastGrow;setGrowthBoost(state.fastGrow?20:1);store();show('Market');}));
      row.append(group);content.append(row);
      const tonic=give('Growth Tonic · 40 shells','Instantly ripens every planted crop in your garden.');
      const tg=document.createElement('div');tg.className='life-row-actions';
      const tb=makeButton('Buy and use',()=>{
        if(state.shells<40)return;
        let ripened=0;
        state.plots.forEach(plot=>{const crop=plot?.crop&&cropById[plot.crop];if(crop&&tileStage(plot,Date.now())!==4){plot.watered=crop.waters;plot.until=0;ripened++;}});
        if(!ripened){note.textContent='Nothing planted to ripen.';report(note.textContent);return;}
        state.shells-=40;store();note.textContent='Growth Tonic used. '+ripened+' crop'+(ripened>1?'s':'')+' ripened.';report(note.textContent);show('Market');
      });
      tb.disabled=state.shells<40;tg.append(tb);tonic.append(tg);content.append(tonic);
    }
    heading('Seeds');
    if(!seeds)stallRoute('seeds','Walk to the Seed Stall');
    for(const crop of crops){
      const row=give(crop.label+' seeds · '+seedCost(crop)+' shells'+(crop.id===dailyMarket().sale?' (25% off today)':''),
        describeTime(crop.seconds*1000)+' · '+crop.waters+(crop.waters>1?' waterings':' watering')+' · sells '+cropPrice(crop)+(crop.id===dailyMarket().demand?' (in demand today)':'')+' · you have '+(state.seeds[crop.id]??0));
      const group=document.createElement('div');
      group.className='life-row-actions';
      const one=makeButton('Buy 1',()=>buySeed(crop,1));
      const five=makeButton('Buy 5',()=>buySeed(crop,5));
      const many=makeButton('Buy 25',()=>buySeed(crop,25));
      many.disabled=!seeds||state.shells<seedCost(crop)*25;
      one.disabled=!seeds||state.shells<seedCost(crop);
      five.disabled=!seeds||state.shells<seedCost(crop)*5;
      group.append(one,five,many);
      row.append(group);
      content.append(row);
    }
    heading('Sell crops');
    if(!selling)stallRoute('sell','Walk to the Sell Stall');
    const items=sellable();
    if(!items.length)infoLine('Nothing to sell yet. Harvest crops or pack a dish in the kitchen.');
    for(const item of items){
      const qa=item.kind==='pantry'?qualityOf(item.id):null;
      const row=give(item.label,item.count+' · '+item.price+' shells each'+(qa&&(qa.g||qa.s)?' · '+[qa.g&&qa.g+' gold (+50%)',qa.s&&qa.s+' silver (+25%)'].filter(Boolean).join(', ')+', best sold first':''));
      const group=document.createElement('div');
      group.className='life-row-actions';
      const one=makeButton('Sell 1',()=>sell(item,1));
      one.disabled=!selling;
      group.append(one);
      if(item.count>1){
        const all=makeButton('Sell all',()=>sell(item,item.count));
        all.disabled=!selling;
        group.append(all);
      }
      row.append(group);
      content.append(row);
    }
  }

  // ---- Pearl Boutique and your home ----
  function buyOutfit(outfit) {
    const price=outfitPrices[outfit.id]??0;
    if(!atStall('boutique')||state.owned.outfits.includes(outfit.id)||state.shells<price)return;
    state.shells-=price;
    state.owned.outfits.push(outfit.id);
    store();
    note.textContent=outfit.name+' is yours. Put it on in your Wardrobe.';
    report(outfit.name+' bought');
    getView()?.celebrate?.('charm');
    update();
  }

  // The free spot closest to the middle of the room where a new piece fits without overlapping.
  function freeSpot(id) {
    const radius=furnitureRadius(furnitureById[id]);
    const spots=[];
    for(let z=roomFloor.back;z<=roomFloor.front;z+=.5){
      for(let x=roomFloor.left;x<=roomFloor.right;x+=.5)spots.push({x,z,d:Math.hypot(x,z-1.3)});
    }
    spots.sort((a,b)=>a.d-b.d);
    return spots.find(spot=>state.home.every(item=>
      Math.hypot(item.x-spot.x,item.z-spot.z)>(furnitureRadius(furnitureById[item.id])+radius)*.85+.1))??null;
  }
  function refreshHome() {
    getView()?.setFurniture?.(state.home,selectedUid);
  }

  function buyFurniture(item) {
    if(!(item.stall?marketOpen():atStall('boutique'))||state.shells<item.price)return;
    const count=state.home.length+Object.values(state.stash).reduce((a,b)=>a+b,0);
    if(count>=maxHome){report('Your home is full.');return;}
    state.shells-=item.price;
    const spot=freeSpot(item.id);
    if(spot)state.home.push({uid:newUid(),id:item.id,x:spot.x,z:spot.z,rot:0});
    else state.stash[item.id]=(state.stash[item.id]??0)+1;
    store();
    refreshHome();
    note.textContent=item.name+(spot?' is in your cottage. Open Home to move it.':' is in your stash. Open Home to place it.');
    report(item.name+' bought');
    getView()?.celebrate?.('charm');
    update();
  }

  function priceRow(item,detail) {
    const have=state.home.filter(piece=>piece.id===item.id).length+(state.stash[item.id]??0);
    const row=give(item.name+(have?' · you have '+have:''),item.price.toLocaleString()+' shells · '+(detail??item.about));
    const buy=makeButton('Buy',()=>buyFurniture(item));
    buy.disabled=!(item.stall?marketOpen():atStall('boutique'))||state.shells<item.price;
    row.append(buy);
    content.append(row);
  }

  function boutique() {
    const now=Date.now();
    infoLine('You have '+state.shells.toLocaleString()+' shells.');
    if(!atStall('boutique'))stallRoute('boutique','Walk to the Pearl Boutique');
    heading('Today’s shelf');
    infoLine('New pieces arrive in '+describeTime(msUntilNewShelf(now))+'.');
    for(const item of dailyShelf(now))priceRow(item);
    const stock=furnitureCatalog.filter(piece=>!piece.daily&&!piece.stall); // market pieces are sold at the market stalls
    for(const category of furnitureCategories){
      const pieces=stock.filter(piece=>furnitureCategory(piece)===category);
      if(!pieces.length)continue;
      heading(category);
      for(const item of pieces)priceRow(item);
    }
    heading('Looks');
    for(const outfit of outfits){
      const price=outfitPrices[outfit.id]??0;
      const owned=state.owned.outfits.includes(outfit.id);
      const row=give(outfit.name,owned?'Yours · Wear it in the Wardrobe':price.toLocaleString()+' shells');
      if(owned)row.append(makeButton('Wardrobe',()=>show('Wardrobe')));
      else{
        const buy=makeButton('Buy',()=>buyOutfit(outfit));
        buy.disabled=!atStall('boutique')||state.shells<price;
        row.append(buy);
      }
      content.append(row);
    }
  }

  function sellBack(id) {
    const item=furnitureById[id];
    if(!item||!(state.stash[id]>0))return;
    state.stash[id]--;
    if(!state.stash[id])delete state.stash[id];
    const refund=Math.floor(item.price*.75);
    state.shells=Math.min(shellCap,state.shells+refund);
    store();
    note.textContent='Sold '+item.name.toLowerCase()+' back for '+refund+' shells.';
    report(note.textContent);
    update();
  }

  function homeApp() {
    // House colours: Joyce's Player Home palette (roof, walls, timber, stone, door and trim). Tapping a swatch repaints the house right away and saves it.
    const hc=globalThis.sunpetalHomeColours;
    if(hc){
      heading('House colours');
      const NAMES={roof:'Roof',walls:'Walls',timber:'Timber',stone:'Stone',joinery:'Door & trim'};
      for(const [cat,options] of Object.entries(hc.palette.categories)){
        const row=document.createElement('div');row.className='life-row';row.style.cssText='flex-direction:column;align-items:flex-start;gap:6px';
        const label=document.createElement('strong');label.textContent=NAMES[cat]||cat;row.append(label);
        const sw=document.createElement('div');sw.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
        const paint=()=>{for(const b of sw.children){const on=b.dataset.id===hc.selection[cat];b.style.outline=on?'3px solid #d1587f':'1px solid #0002';b.style.outlineOffset=on?'2px':'0';b.setAttribute('aria-pressed',on);}};
        for(const o of options){
          const b=document.createElement('button');b.type='button';b.dataset.id=o.id;b.title=o.name;b.setAttribute('aria-label',(NAMES[cat]||cat)+': '+o.name);
          b.style.cssText=`width:34px;height:34px;border-radius:50%;border:2px solid #fff;background:${o.hex};cursor:pointer;padding:0;box-shadow:0 1px 3px #0003`;
          b.addEventListener('click',async()=>{note.textContent='Painting the '+(NAMES[cat]||cat).toLowerCase()+' '+o.name+'…';const ok=await hc.choose(cat,o.id);note.textContent=ok?(NAMES[cat]||cat)+': '+o.name:'';paint();});
          sw.append(b);
        }
        row.append(sw);content.append(row);paint();
      }
      heading('Furniture');
    }
    infoLine(state.home.length+' piece'+(state.home.length===1?'':'s')+' in your cottage. Furniture sells back for 75% of what you paid, once it is in your stash.');
    const decorate=makeButton('Decorate cottage',()=>{panel.close();startDecorating?.('');});
    decorate.className='life-route';
    content.append(decorate);
    const stashed=furnitureCatalog.filter(item=>state.stash[item.id]>0);
    heading('Stash');
    if(!stashed.length)infoLine('Nothing in your stash. Store a piece while decorating to see it here.');
    for(const item of stashed){
      const row=give(item.name+' · '+state.stash[item.id],'Place it anywhere in the cottage');
      const group=document.createElement('div');
      group.className='life-row-actions';
      group.append(makeButton('Place',()=>{panel.close();startDecorating?.(item.id);}),
        makeButton('Sell '+Math.floor(item.price*.75),()=>sellBack(item.id)));
      row.append(group);
      content.append(row);
    }
  }

  // The furniture helpers below are used by the decorating mode in reef-decorate.js.
  function placeItem(id,x,z) {
    if(!(state.stash[id]>0)||state.home.length>=maxHome)return '';
    const spot=clampFloor(x,z);
    state.stash[id]--;
    if(!state.stash[id])delete state.stash[id];
    const uid=newUid();
    state.home.push({uid,id,...spot,rot:0});
    selectedUid=uid;
    store();storyEmit('place-furniture',{item:id});
    refreshHome();
    return uid;
  }
  function moveItem(uid,x,z) {
    const item=state.home.find(piece=>piece.uid===uid);
    if(!item)return;
    Object.assign(item,clampFloor(x,z));
    store();
    refreshHome();
  }
  function rotateItem(uid) {
    const item=state.home.find(piece=>piece.uid===uid);
    if(!item)return;
    item.rot=(item.rot+1)%4;
    store();
    refreshHome();
  }
  function storeItem(uid) {
    const at=state.home.findIndex(piece=>piece.uid===uid);
    if(at<0)return;
    const [item]=state.home.splice(at,1);
    state.stash[item.id]=(state.stash[item.id]??0)+1;
    if(selectedUid===uid)selectedUid='';
    store();
    refreshHome();
  }
  function selectItem(uid) {
    selectedUid=uid;
    refreshHome();
  }

  const draw={Wardrobe:wardrobe,Garden:garden,Market:market,Boutique:boutique,Home:homeApp,Kitchen:kitchen,Explore:explore,Workshop:workshop};
  // Sunpetal Market stalls: each opens its own little shop when she talks at its counter.
  for(const stall of MARKET_STALLS)draw[stall.name]=()=>{
    infoLine('You have '+state.shells.toLocaleString()+' shells.');
    if(!marketOpen()){infoLine('The market has packed up until next December.');return;}
    infoLine('Holiday pieces are yours to keep all year. Place them with Decorate at home.');
    for(const item of furnitureCatalog.filter(piece=>piece.stall===stall.id))priceRow(item);
  };
  for(const tab of tabs){
    const app=document.createElement('button');app.type='button';app.className='app';
    const icon=document.createElement('i');icon.textContent=apps[tab].icon;icon.style.background=apps[tab].bg;
    const name=document.createElement('span');name.textContent=tab;
    app.append(icon,name);
    app.addEventListener('click',()=>{section=tab;note.textContent='';update();});
    home.append(app);
  }
  // Neighbor requests (they used to be on the Starry Notice Board in the plaza): open the day's list from anywhere.
  if(openRequests){
    const app=document.createElement('button');app.type='button';app.className='app';
    const icon=document.createElement('i');icon.textContent=apps.Requests.icon;icon.style.background=apps.Requests.bg;
    const name=document.createElement('span');name.textContent='Requests';
    app.append(icon,name);
    app.addEventListener('click',()=>{panel.close();openRequests();});
    home.append(app);
  }
  back.addEventListener('click',()=>{leaveApp();section=null;note.textContent='';update();});
  // Leaving an app tidies up after it (Dress Up puts back what you had on unless you saved).
  let leaveHook=null;
  function leaveApp(){const fn=leaveHook;leaveHook=null;fn?.();}
  function onLeave(fn){leaveHook=fn;}
  panel.addEventListener('close',()=>leaveApp());
  function refreshPhone(){
    const now=new Date();
    clock.textContent=now.getHours()%12||12;clock.textContent+=':'+String(now.getMinutes()).padStart(2,'0');
    phoneShells.textContent=testingMode()?'\u221E shells':state.shells.toLocaleString()+' shells';
  }
  for(const tab of tabs){
    buttons.append(makeButton(tab,()=>{
      section=tab;
      note.textContent='';
      update();
    }));
  }

  function update(){
    if(!farmAt())closeSeedPicker();
    if(!panel.open)return;
    refreshPhone();
    if(section!=='Wardrobe'&&dressSession)leaveApp();   // left Dress Up for another app: put back what she had on
    const atHome=!section;
    home.hidden=!atHome;back.hidden=atHome;
    title.textContent=atHome?'Sunpetal Phone':section;
    panel.classList.toggle('dressing',section==='Wardrobe'&&atMirror());
    if(atHome){content.replaceChildren();return;}
    [...buttons.children].forEach((button,index)=>{
      button.setAttribute('aria-pressed',String(tabs[index]===section));
    });
    content.replaceChildren();
    draw[section]();
  }

  function tick(now){
    for(const landmark of landmarks){
      if(!state.discovered.includes(landmark.id)&&near(landmark.point)){
        state.discovered.push(landmark.id);
        store();
        report('Discovered '+landmark.name);
      }
    }
    if(settle(now)){store();update();}
    seedChip.hidden=!farmAt();
  }

  refreshShells();
  refreshSeedChip();
  lowGraphics.checked=state.quality==='low';
  lowGraphics.addEventListener('change',()=>{
    state.quality=lowGraphics.checked?'low':'high';
    getView()?.setQuality(state.quality);
    store();
  });
  document.querySelector('#life-open').addEventListener('click',()=>{section=null;show();});
  panel.querySelector('#life-close').addEventListener('click',()=>panel.close());
  return {
    panel,show,tick,cooking,report,inGarden:farmAt,visitWardrobe,findPearl,closestBed,targetBeds,worldBedAction,useBed,farmAction,lumaWork,lumaTending,askLuma,
    goToStall,placeItem,moveItem,rotateItem,storeItem,selectItem,refreshHome,
    openStall(id){const stall=MARKET_STALLS.find(s=>s.id===id);if(stall)show(stall.name);},
    get crops(){
      const now=Date.now();
      return state.plots.map((plot,index)=>({s:tileStage(plot,now),c:plot?.crop??'',p:tileProgress(plot,now),locked:lockedPlot(index)}));
    },
    get speedBoost(){return hasBuff('stride')?1.13:1;},
    get shells(){return state.shells;},
    addShells(amount){if(amount>0){state.shells=Math.min(shellCap,state.shells+amount);store();}},
    // Story rewards: 'moonlace-seed' style ids add seeds, anything else is a pantry ingredient. Unknown ids are ignored, never invented.
    grantItem(id,count=1){const seed=/^(.+)-seed$/.exec(id);if(seed&&cropById[seed[1]]){state.seeds[seed[1]]=(state.seeds[seed[1]]||0)+count;store();return true;}if(id in state.pantry){state.pantry[id]+=count;store();return true;}return false;},
    // free digging: what she holds (null or 'shovel'), the dig test from the world, and the button's shovel job
    get holding(){return holding;},
    setHolding(tool){holding=tool||null;getView()?.holdTool?.(holding);},
    setDigTest(fn){canDigAt=fn;},
    shovelAction,freeDigging,
    spendShells(amount){if(!(amount>=0)||state.shells<amount)return false;state.shells-=amount;store();return true;},
    get home(){return state.home;},
    get stash(){return state.stash;},
    get selected(){return selectedUid;},
    stashCount:id=>state.stash[id]??0
  };
}
