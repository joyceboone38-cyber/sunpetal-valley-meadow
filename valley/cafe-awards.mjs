// Original Sunpetal collectible awards: earned by gameplay, never bought.
// Save data is per-player, independent of recipe mastery and personal stock.
export const CAFE_AWARDS_KEY='sunpetal-cafe-awards-v1';
const BEST_KEY='sunpetal-kitchen-rush-record-v1';
const who=x=>x==='taylor'?'taylor':'joy';
const integer=(x,max=1000000)=>Number.isSafeInteger(x)&&x>=0?Math.min(x,max):0;
const defs=[
 {id:'first-plate',name:'First Plate',type:'Ribbon',description:'Serve your first café order.',measure:s=>s.orders,target:1},
 {id:'full-table',name:'Full Table',type:'Ribbon',description:'Complete a shift with all 3 orders.',measure:s=>s.perfect,target:1},
 {id:'bronze-spoon',name:'Bronze Spoon',type:'Medal',description:'Score 320 points in a completed rush.',measure:s=>s.bestComplete,target:320},
 {id:'silver-whisk',name:'Silver Whisk',type:'Medal',description:'Score 345 points in a completed rush.',measure:s=>s.bestComplete,target:345},
 {id:'golden-sunflower',name:'Golden Sunflower',type:'Trophy',description:'Score 365 points in a completed rush.',measure:s=>s.bestComplete,target:365},
 {id:'busy-bee',name:'Busy Bee',type:'Badge',description:'Serve 12 orders across café shifts.',measure:s=>s.orders,target:12},
 {id:'roseberry-regular',name:'Roseberry Regular',type:'Medal',description:'Complete 5 full café shifts.',measure:s=>s.perfect,target:5},
 {id:'besties',name:'Besties in Aprons',type:'Trophy',description:'Finish a full shift with both friends completing tasks.',measure:s=>s.together,target:1},
 {id:'grand-chef',name:'Grand Chef',type:'Trophy',description:'Serve 30 orders across café shifts.',measure:s=>s.orders,target:30}
];
export const CAFE_AWARDS=Object.freeze(defs.map(Object.freeze));
const make=()=>({orders:0,perfect:0,together:0,bestComplete:0,shifts:0,earned:{},recent:[]});
function clean(raw){
 const out={version:1,profiles:{joy:make(),taylor:make()}};
 if(raw?.version!==1)return out;
 for(const p of ['joy','taylor']){
  const a=raw.profiles?.[p];if(!a||typeof a!=='object')continue;const s=out.profiles[p];
  for(const k of ['orders','perfect','together','bestComplete','shifts'])s[k]=integer(a[k],k==='bestComplete'?420:1000000);
  for(const d of CAFE_AWARDS){const at=a.earned?.[d.id];if(typeof at==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/.test(at)&&Number.isFinite(Date.parse(at)))s.earned[d.id]=at}
  s.recent=Array.isArray(a.recent)?a.recent.filter(i=>typeof i==='string'&&/^[a-z0-9]{8,50}$/.test(i)).slice(-120):[];
 }
 return out;
}
function storeRead(storage){try{return clean(JSON.parse(storage?.getItem(CAFE_AWARDS_KEY)??'null'))}catch{return clean(null)}}
export function readCafeAwards(profile,storage=globalThis.localStorage){return storeRead(storage).profiles[who(profile)]}
export function readCafeBest(profile,storage=globalThis.localStorage){try{return integer(JSON.parse(storage?.getItem(BEST_KEY)??'{}')?.[who(profile)],420)}catch{return 0}}
export function awardCafeRound(profile,summary,{storage=globalThis.localStorage,now=()=>new Date()}={}){
 if(!summary||!['complete','timeout'].includes(summary.reason)||!(/^[a-z0-9]{8,50}$/).test(summary.id??'')||!Number.isInteger(summary.served)||summary.served<0||summary.served>3||!Number.isInteger(summary.score)||summary.score<0||summary.score>420||summary.score<summary.served*100||summary.reason==='complete'&&(summary.served!==3||summary.score<300)||summary.reason==='timeout'&&summary.score!==summary.served*100)return {ok:false,unlocked:[]};
 const state=storeRead(storage),s=state.profiles[who(profile)];if(s.recent.includes(summary.id))return {ok:true,unlocked:[],state:s,duplicate:true};
 s.shifts++;s.orders+=summary.served;
 if(summary.reason==='complete'){s.perfect++;s.bestComplete=Math.max(s.bestComplete,summary.score);if(summary.together===true)s.together++}
 s.recent=[...s.recent,summary.id].slice(-120);const unlocked=[],at=now().toISOString();
 for(const d of CAFE_AWARDS)if(!s.earned[d.id]&&d.measure(s)>=d.target){s.earned[d.id]=at;unlocked.push(d)}
 try{storage.setItem(CAFE_AWARDS_KEY,JSON.stringify(state));if(!readCafeAwards(profile,storage).recent.includes(summary.id))throw Error('Could not persist awards');return {ok:true,unlocked,state:s}}catch{return {ok:false,unlocked:[]}}
}
const NS='http://www.w3.org/2000/svg';
export function awardArt(doc,id,cls='cafe-award-art'){
 const svg=doc.createElementNS(NS,'svg');svg.setAttribute('class',cls);svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox','0 0 120 112');svg.setAttribute('focusable','false');
 const use=doc.createElementNS(NS,'use');use.setAttribute('href',new URL('./cafe-awards.svg?v=awards-1',import.meta.url).href+'#'+id);use.setAttribute('width','120');use.setAttribute('height','112');svg.append(use);return svg;
}
export function mountCafeAwardBook(parent,{profile,storage=globalThis.localStorage,onBack=()=>{}}={}){
 const doc=parent.ownerDocument??document,el=(tag,cls,txt)=>{const a=doc.createElement(tag);if(cls)a.className=cls;if(txt!=null)a.textContent=txt;return a};
 if(!doc.querySelector?.('link[data-cafe-awards-theme]')){const l=el('link');l.rel='stylesheet';l.href=new URL('./cafe-awards.css?v=awards-1',import.meta.url).href;l.dataset.cafeAwardsTheme='true';doc.head.append(l)}
 const section=el('section','cafe-award-book');section.hidden=true;section.setAttribute('aria-label','Roseberry awards');parent.append(section);
 function render(){const p=profile(),s=readCafeAwards(p,storage),total=Object.keys(s.earned).length;
  section.replaceChildren();const header=el('div','cafe-award-intro');const back=el('button','cafe-award-back','‹ Adventure journal');back.onclick=onBack;header.append(back,el('small','cafe-award-kicker','ROSEBERRY BAKERY · AWARD COLLECTION'),el('h2','','The Chef’s Cabinet'),el('p','', (p==='taylor'?'Taylor':'Joy')+'’s keepsakes • '+total+' of '+CAFE_AWARDS.length+' collected'));const hero=el('div','cafe-award-hero');hero.append(awardArt(doc,'golden-sunflower','cafe-award-crest'),header);section.append(hero);
  const stats=el('div','cafe-award-stats');for(const [value,label] of [[Math.max(s.bestComplete,readCafeBest(p,storage)),'Personal best'],[s.orders,'Orders served'],[s.perfect,'Full shifts']]){const d=el('div');d.append(el('strong','',value),el('small','',label));stats.append(d)}section.append(stats,el('p','cafe-award-note','Cook at the Roseberry service counter. Collect awards automatically when a timed rush ends; your personal ingredients are safe.'));
  const grid=el('div','cafe-award-grid');for(const d of CAFE_AWARDS){const card=el('article','cafe-award-card');const earned=!!s.earned[d.id];card.dataset.earned=String(earned);const art=awardArt(doc,d.id);const state=el('span','cafe-award-state',earned?'Collected':'Locked');const amt=Math.min(d.target,d.measure(s));const prog=el('progress','cafe-award-progress');prog.max=d.target;prog.value=amt;prog.setAttribute('aria-label',d.name+' progress');const details=el('div','cafe-award-details');details.append(el('small','cafe-award-type',d.type),el('h3','',d.name),el('p','',d.description),prog,el('span','cafe-award-count',amt+' / '+d.target));if(earned){const date=new Date(s.earned[d.id]);details.append(el('small','cafe-award-date','Earned '+date.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})))}card.append(art,state,details);grid.append(card)}section.append(grid);
 }
 function show(on){section.hidden=!on;if(on)render()}
 return {section,show,render};
}
