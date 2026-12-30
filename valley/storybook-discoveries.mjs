import {ING} from '../reef-cook-data.js';
import {readTravelState} from './world-travel.mjs?v=friendship-wings-1';
import {readGateState,WAYGATE_QUESTS} from './waygate-quests.mjs?v=friendship-wings-1';
import {storyArt} from './storybook-ui.mjs';
import {FISH_V2,fishCanonical,fishHabitats,fishSpec} from './fish-v2-region.mjs?v=hobbies-1';
export const DISCOVERY_KEY='sunpetal-field-journal-v1';
const who=p=>p==='taylor'?'taylor':'joy';
const safeId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,60}$/.test(id)&&!Object.hasOwn(Object.prototype,id)&&id!=='prototype';
const knownForage=['strawberry','blueberry','blackberry','raspberry','cranberry','mint','basil','thyme','rosemary','chives','lavender','wildgarlic','chanterelle','porcini','truffle','hazelnut','chestnut','chamomile','oyster','redcap','mooncap','apple','peach','pear','orange','cherry','acorn','pinecone','clover','autumnleaf','cattail','waterlily','agaveleaf','desertbloom'];
const friendly=id=>id.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]/g,' ').replace(/^./,s=>s.toUpperCase());
const catalog={
 fish:[...Object.keys(FISH_V2),...Object.values(ING).filter(i=>['fish','prizefish','shellfish'].includes(i.kind)).map(i=>fishCanonical(i.id)),'shorecrab','seastar'],
 forage:knownForage,
 insects:['dragonfly','firefly','bumblebee','morpho','frog'],
 crops:Object.values(ING).filter(i=>i.crop).map(i=>i.id),
 treasures:[...WAYGATE_QUESTS.map(q=>q.relicId),'golden-seed','fallenwood','stone','crystal','sunstone','sandstone','driftwood','frostcrystal']
};
const names={...Object.fromEntries(WAYGATE_QUESTS.map(q=>[q.relicId,q.relic])),dragonfly:'Dragonflies',firefly:'Fireflies',bumblebee:'Bumblebees',morpho:'Blue butterflies',frog:'Frogs',cattail:'Cattail stalks',waterlily:'Water lilies',agaveleaf:'Agave leaves',desertbloom:'Cactus blossoms',redsnapper:'Red snapper',shorecrab:'Beach crabs',seastar:'Sea stars',fallenwood:'Fallen branches',sunstone:'Amber sunstones',sandstone:'Sandstone pieces',frostcrystal:'Frost crystals'};
function parse(storage){let raw;try{raw=JSON.parse(storage?.getItem(DISCOVERY_KEY)||'null')}catch{}const clean={version:1,profiles:{joy:{},taylor:{}}};if(raw?.version!==1)return clean;for(const p of ['joy','taylor'])for(const [id,r] of Object.entries(raw.profiles?.[p]||{})){if(safeId(id)&&['fish','forage','insects','crops','treasures'].includes(r?.category)){clean.profiles[p][id]={category:r.category,region:typeof r.region==='string'?r.region.slice(0,40):'',name:typeof r.name==='string'?r.name.slice(0,80):''}}}return clean}
export function readDiscoveries(profile,storage=globalThis.localStorage){return parse(storage).profiles[who(profile)]}
export function recordDiscovery({action,item,region},profile,storage=globalThis.localStorage){
 if(!safeId(item)||!['gather','fish','harvest','relic','seed'].includes(action))return false;
 const category=(action==='fish'||catalog.fish.includes(item))?'fish':action==='harvest'?'crops':action==='relic'||action==='seed'?'treasures':catalog.insects.includes(item)||/butterfly|dragonfly|beetle|firefly|bee|moth|grasshopper|ladybug|cricket|cicada|mantis/i.test(item)?'insects':(knownForage.includes(item)||ING[item]&&['fruit','berry','herb','mushroom','nut','veg'].includes(ING[item].kind))?'forage':'treasures';
 const state=parse(storage),records=state.profiles[who(profile)];if(records[item]||category==='fish'&&Object.keys(records).some(k=>records[k].category==='fish'&&fishCanonical(k)===fishCanonical(item)))return false;
 records[item]={category,region:typeof region==='string'?region.slice(0,40):'',name:fishSpec(item)?.label||ING[item]?.name||names[item]||friendly(item)};
 try{storage?.setItem(DISCOVERY_KEY,JSON.stringify(state));return true}catch{return false}
}
const labels={fish:'Fish & sea life',insects:'Critters',forage:'Plants & foraging',crops:'Crops',treasures:'Treasures & relics'};
const icons={fish:'fish',insects:'flower',forage:'forage',crops:'crop',treasures:'keepsake'};
export function mountFieldJournal(aside,{onBack=()=>{}}={}){
 const doc=aside.ownerDocument,section=doc.createElement('section');section.className='storybook-field';section.hidden=true;section.setAttribute('aria-label','Field journal');aside.append(section);
 let selected='fish';
 const el=(tag,txt='',cls='')=>{const e=doc.createElement(tag);e.textContent=txt;if(cls)e.className=cls;return e};
 function render(){
  if(section.hidden)return;
  const profile=readTravelState().player,stored=readDiscoveries(profile),known={...stored},gate=readGateState(profile);
  if(stored.snapper?.category==='fish'){known.redsnapper??=stored.snapper;delete known.snapper;}
  for(const id of gate.keepsakes||[])if(catalog.treasures.includes(id))known[id]??={category:'treasures',name:names[id]};
  section.replaceChildren();
  const heading=el('div','','storybook-field-head');heading.append(storyArt(doc,'icon-book'),el('h2','Field Journal'),el('p','A little book of wonders collected along the way.'));const back=el('button','‹ Adventure menu','storybook-back');back.type='button';back.onclick=onBack;section.append(back,heading);
  const tabs=el('nav','','storybook-tabs');tabs.setAttribute('aria-label','Collection chapters');
  for(const [key,title] of Object.entries(labels)){const b=el('button',title);b.type='button';b.setAttribute('aria-pressed',String(selected===key));b.onclick=()=>{selected=key;render();section.querySelector('.storybook-tabs [aria-pressed=true]')?.focus()};tabs.append(b)}section.append(tabs);
  const ids=[...new Set([...(catalog[selected]||[]),...Object.keys(known).filter(id=>known[id].category===selected)])],done=ids.filter(id=>known[id]).length;
  const summary=el('div','','storybook-field-summary');summary.append(storyArt(doc,'icon-'+icons[selected]),el('strong',labels[selected]),el('small',done+' / '+ids.length+' discovered'));section.append(summary);
  const list=el('div','','storybook-collection-grid');
  for(const id of ids){const found=known[id],card=el('article','','storybook-specimen');card.dataset.discovered=String(!!found);
    const image=storyArt(doc,ING[id]||['morpho','dragonfly','bumblebee','firefly','frog','waterlily','cattail','seastar','shorecrab','redsnapper','agaveleaf','desertbloom','mooncap','stone','crystal','frostcrystal','sunstone','sandstone','fallenwood','driftwood'].includes(id)?'item-'+id:'icon-'+icons[selected],'storybook-art');image.dataset.specimen=id;card.append(image,el('h3',found?(found.name||ING[id]?.name||names[id]||friendly(id)):'???'),el('small',found?(found.region?friendly(found.region)+' · Discovered':'Discovered'):(selected==='fish'&&fishSpec(id)?fishHabitats(id).map(x=>x.area+' · '+x.time.toLowerCase()).slice(0,2).join(' / ')||'Not yet found':'Not yet found')));list.append(card)}
  if(!ids.length)list.append(el('p','Find something in the valley to begin this chapter.'));
  section.append(list);
 }
 function event(e){if(recordDiscovery(e.detail||{},readTravelState().player))render()}
 doc.addEventListener('sunpetal-gameplay',event);doc.addEventListener('sunpetal-waygate-changed',render);
 return {section,render,show(on){section.hidden=!on;if(on)render()}};
}
