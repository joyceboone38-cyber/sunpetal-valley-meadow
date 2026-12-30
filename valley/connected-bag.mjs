import {storyArt} from './storybook-ui.mjs?v=storybook-1';
import {readGateState,WAYGATE_QUESTS} from './waygate-quests.mjs?v=friendship-wings-1';
// The region bag reads the same saved purchases and collected items as the
// village shop bag; it is a read-only inventory view, not a second inventory.
import {readTravelState} from './world-travel.mjs';
import {CATALOG} from './town-shop-catalog.mjs';
import {ING,RECIPE_BY_ID} from '../reef-cook-data.js';
import {COMMERCE_KEY,readJourney} from './adventure-journey.mjs';
const friendly=id=>String(id).replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[-_]/g,' ').replace(/^./,x=>x.toUpperCase());
const itemMap=new Map(Object.values(CATALOG).flat().map(i=>[i.type+'|'+i.id,i.name]));
const names={blueberry:'Blueberries',blackberry:'Blackberries',raspberry:'Raspberries',chanterelle:'Chanterelles',oyster:'Oyster mushrooms',mooncap:'Mooncap',fallenwood:'Fallen branches',sandstone:'Sandstone pieces',goldkoi:'Golden koi'};
const label=id=>names[id]||ING[id]?.name||RECIPE_BY_ID[id]?.name||friendly(id);
export function starterSeedRows(storage,profile){try{const p=JSON.parse(storage.getItem('sunpetal-connected-farming-v1')||'{}')?.profiles?.[profile];return Object.entries(p?.starter||{}).filter(([,n])=>Number.isSafeInteger(n)&&n>0).map(([id,n])=>({name:label(id)+' seed',n}))}catch{return []}}
export function connectedInventory(storage=globalThis.localStorage,travel=readTravelState()){
 let c={};try{c=JSON.parse(storage.getItem(COMMERCE_KEY)||'{}')}catch{}
 const groups=[];
 for(const [key,title]of [['larder','Pantry ingredients'],['dishes','Cooked meals'],['seeds','Seeds'],['stash','Furniture & crafting']]){
  const rows=Object.entries(c[key]||{}).filter(([,n])=>Number.isSafeInteger(n)&&n>0).map(([id,n])=>{const base=id.split(':')[0];return {id,name:itemMap.get(key+'|'+base)||label(base),n}});if(rows.length)groups.push({title,rows});
 }
 const starter=starterSeedRows(storage,travel.player);if(starter.length)groups.push({title:'Starter seeds',rows:starter});
 const rows=Object.entries(travel.bag||{}).filter(([,n])=>Number.isSafeInteger(n)&&n>0).map(([id,n])=>({id,name:label(id),n}));if(rows.length)groups.push({title:'Gathered, grown & caught',rows});
 const journey=readJourney(travel.player,storage);const keepsakes=[];if(journey.story.seed&&!journey.story.bloom)keepsakes.push({name:'Golden Seed · keepsake',n:1});const gate=readGateState(travel.player,storage);for(const q of WAYGATE_QUESTS)if(gate.keepsakes.includes(q.relicId))keepsakes.push({name:q.relic+' · '+(gate.unlocked.includes(q.id)?'awakened':'discovered'),n:1});if(keepsakes.length)groups.push({title:'Story keepsakes',rows:keepsakes});
 return {shells:Number.isSafeInteger(c.shells)?c.shells:500,groups};
}
export function mountConnectedBag(aside){
 const doc=aside.ownerDocument,section=doc.createElement('section');section.className='sunpetal-connected-bag';section.hidden=true;section.setAttribute('aria-label','Valley bag');aside.append(section);
 const el=(tag,text,cls)=>{const n=doc.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n};
 function render(){const {shells,groups}=connectedInventory();section.replaceChildren(el('h3','🐚 '+shells.toLocaleString()+' shells'));if(!groups.length)section.append(el('p','Your bag is empty. Gather a berry, plant something, or try fishing.'));for(const group of groups){const card=el('section','');card.append(el('h3',group.title));for(const r of group.rows){const row=el('div','','connected-bag-row');const id=r.id?.split(':')[0],art=storyArt(doc,RECIPE_BY_ID[id]?'dish-'+id:ING[id]?'item-'+id:'icon-bag','storybook-stock-art');row.append(art,el('span',r.name),el('strong','×'+r.n));card.append(row)}section.append(card)}}
 return {render,section};
}
