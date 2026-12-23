const TITLE='World Build';
export const WORLD_BUILD_CATEGORIES=['All','Collections','Furniture','Landscaping','Buildings and structures','Lighting','Pathways and fences','Transportation','Functional hobby stations','Seasonal decorations','My saved collections'];
export const WORLD_BUILD_BIOMES=['Plaza','Meadow','Forest','Willowfen Marsh','East Hills','Sunstone Desert','Snowy Mountain','Winter Festival','Beach and Sea'];
const plural=(n,s)=>n+' '+(n===1?s:s==='entry'?'entries':s+'s');
const normal=s=>String(s??'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const biomeAliases={
 'sunpetal plaza':'plaza','sunpetal village':'plaza',village:'plaza','forest path':'forest','forest grove':'forest',
 marsh:'willowfen marsh',willowfen:'willowfen marsh',east:'east hills',hills:'east hills','east hill':'east hills',
 desert:'sunstone desert',sunstone:'sunstone desert',mountain:'snowy mountain',snow:'snowy mountain','snowy mountains':'snowy mountain',
 festival:'winter festival','winterfest':'winter festival','winter festival village':'winter festival',
 beach:'beach and sea',sea:'beach and sea',coast:'beach and sea','beach sea':'beach and sea'
};
const categoryAliases={
 collection:'collections',structures:'buildings and structures',structure:'buildings and structures',buildings:'buildings and structures',
 lamps:'lighting',plants:'landscaping',nature:'landscaping','pathways fences':'pathways and fences',paths:'pathways and fences',pathways:'pathways and fences',fences:'pathways and fences',
 hobbies:'functional hobby stations','hobby stations':'functional hobby stations','functional stations':'functional hobby stations',functional:'functional hobby stations',
 seasonal:'seasonal decorations','my saved sets':'my saved collections',saved:'my saved collections'
};
function key(value,aliases){const n=normal(value);return aliases[n]||n;}
const catKey=value=>key(value,categoryAliases);
const bioKey=value=>key(value,biomeAliases);
const label=v=>typeof v==='string'?v:String(v?.label??v?.name??v?.id??'');
const inputKey=v=>typeof v==='string'?v:v?.id??v?.label??v?.name;
function pair(values,fallback,canonical){
 const out=new Map(fallback.map(n=>[canonical(n),n]));
 for(const v of Array.isArray(values)?values:Object.entries(values??{}).map(([id,label])=>({id,label})))if(canonical(inputKey(v))&&!out.has(canonical(inputKey(v))))out.set(canonical(inputKey(v)),label(v));
 return out;
}
const cardIcon={collections:'▦',furniture:'◇',landscaping:'♧','buildings and structures':'⌂',lighting:'✧','pathways and fences':'≋',transportation:'➝','functional hobby stations':'⚒','seasonal decorations':'❆','my saved collections':'☆'};
const editable=e=>e?.closest?.('input,textarea,select,[contenteditable="true"]');
export function createWorldBuildUI({assets=[],collections=[],biomes,categories,onAction=()=>{}}={}){
 const doc=document;
 const cssURL=new URL('./sunpetal-build-world.css',import.meta.url).href;
 if(!doc.querySelector('link[data-sv-world-build-css]')){
  const css=doc.createElement('link');css.rel='stylesheet';css.href=cssURL;css.dataset.svWorldBuildCss='';doc.head.append(css);
 }
 const region=doc.createElement('section');
 region.className='svwb';region.hidden=true;region.setAttribute('aria-label','Sunpetal world build mode');
 region.innerHTML=`
  <div class="svwb-top">
   <div class="svwb-brand"><p>Sunpetal Valley</p><h2>Decorate</h2><span data-svwb-area></span></div>
   <button class="svwb-close" data-cmd="close" type="button">Done</button>
  </div>
  <div class="svwb-camera" role="group" aria-label="Building camera">
   <button data-cmd="orbit" data-delta="-1" type="button" title="Orbit left" aria-label="Orbit left">↶</button>
   <button data-cmd="orbit" data-delta="1" type="button" title="Orbit right" aria-label="Orbit right">↷</button>
   <button data-cmd="zoom" data-delta="-1" type="button" title="Zoom out" aria-label="Zoom out">−</button>
   <button data-cmd="zoom" data-delta="1" type="button" title="Zoom in" aria-label="Zoom in">+</button>
  </div>
  <aside class="svwb-catalog" aria-label="Build catalog">
   <div class="svwb-catalog-head">
    <div><strong>Catalog</strong><span data-svwb-count></span></div>
    <button data-cmd="collapse" type="button" aria-expanded="true" aria-controls="svwb-browser"><span data-svwb-collapse>Hide</span></button>
   </div>
   <div class="svwb-browser" id="svwb-browser">
    <div class="svwb-filters">
     <label><span>Biome</span><select data-svwb-biome aria-label="Filter by biome"></select></label>
     <label><span>Search</span><input type="search" data-svwb-search placeholder="Find a piece" aria-label="Search catalog"></label>
    </div>
    <nav class="svwb-categories" aria-label="Catalog categories"></nav>
    <div class="svwb-list" aria-label="Matching items"></div>
   </div>
  </aside>
  <div class="svwb-tools">
   <div class="svwb-status" role="status"><span data-svwb-dot></span><div><strong data-svwb-selection></strong><span data-svwb-reason></span></div></div>
   <div class="svwb-row" role="group" aria-label="Placement controls">
    <button class="svwb-place" data-cmd="place" type="button">Place</button>
    <button data-cmd="move" type="button">Move</button>
    <button data-cmd="rotate" data-delta="1" type="button">Rotate</button>
    <button data-cmd="remove" type="button">Remove</button>
    <button data-cmd="cancel" type="button">Cancel</button>
   </div>
   <div class="svwb-row svwb-row-secondary" role="group" aria-label="History and settings">
    <button data-cmd="undo" type="button" title="Undo">Undo</button>
    <button data-cmd="redo" type="button" title="Redo">Redo</button>
    <button data-cmd="snap" type="button" aria-pressed="false">Grid off</button>
    <button data-cmd="assemble" type="button" aria-pressed="false">Pick set</button>
    <button data-cmd="saveForm" type="button">Save set</button>
   </div>
   <form class="svwb-save" hidden>
    <label for="svwb-set-name">Name your collection</label>
    <div><input id="svwb-set-name" name="name" type="text" maxlength="40" placeholder="A winter reading nook" required><button type="submit">Save</button><button type="button" data-cmd="cancelSave">Cancel</button></div>
   </form>
   <details class="svwb-help"><summary>Controls</summary><p class="svwb-desktop-hint">Click or tap the world to choose a spot. Drag to pan; use the arrows above to orbit. Scroll to zoom. Enter: place · R: rotate · Esc: cancel or exit.</p><p class="svwb-touch-hint">Tap terrain to choose a spot. Drag to pan, then use the camera buttons to rotate or zoom.</p></details>
  </div>`;
 doc.body.append(region);
 const $=selector=>region.querySelector(selector);
 const refs={area:$('[data-svwb-area]'),count:$('[data-svwb-count]'),browser:$('.svwb-browser'),biome:$('[data-svwb-biome]'),
  search:$('[data-svwb-search]'),nav:$('.svwb-categories'),list:$('.svwb-list'),dot:$('[data-svwb-dot]'),
  selection:$('[data-svwb-selection]'),reason:$('[data-svwb-reason]'),collapse:$('[data-cmd="collapse"]'),
  collapseText:$('[data-svwb-collapse]'),save:$('.svwb-save'),name:$('#svwb-set-name')};
 const btn={};for(const n of ['place','move','rotate','remove','cancel','undo','redo','snap','saveForm','close'])btn[n]=$('[data-cmd="'+n+'"]');
 const catLabels=pair(categories,WORLD_BUILD_CATEGORIES,catKey);
 const biomeLabels=pair(biomes,WORLD_BUILD_BIOMES,bioKey);
 const listAssets=Array.isArray(assets)?assets:Object.values(assets??{});
 const listCollections=Array.isArray(collections)?collections:Object.values(collections??{});
 for(const asset of listAssets)if(asset?.category&&!catLabels.has(catKey(asset.category)))catLabels.set(catKey(asset.category),label(asset.category));
 let state={mode:'idle',selected:null,valid:false,snap:false,canUndo:false,canRedo:false,saved:[],area:null};
 let category='all',activeBiome='',query='',expanded=true,shown=false,previousFocus=null,lastListKey='',lastSelectionKey='',biomeChanged=true;
 let savedMemo=state.saved;
 const setText=(e,t)=>{t=String(t??'');if(e.textContent!==t)e.textContent=t;};
 function out(type,extras={}){return onAction({type,...extras});}
 function selectOption(text,id){const o=doc.createElement('option');o.textContent=text;o.value=id;return o;}
 refs.biome.append(selectOption('All biomes',''));
 for(const [id,caption] of biomeLabels)refs.biome.append(selectOption(caption,id));
 for(const [id,caption] of catLabels){
  const button=doc.createElement('button');button.className='svwb-category';button.type='button';button.dataset.category=id;button.textContent=caption;
  button.setAttribute('aria-pressed',String(id===category));refs.nav.append(button);
 }
 function setExpanded(v){
  expanded=Boolean(v);refs.browser.hidden=!expanded;refs.collapse.setAttribute('aria-expanded',String(expanded));
  setText(refs.collapseText,expanded?'Hide':'Browse');region.classList.toggle('svwb-catalog-min',!expanded);
 }
 function icon(target,value){const symbol=doc.createElement('span');symbol.className='svwb-icon';symbol.textContent=value;symbol.setAttribute('aria-hidden','true');target.append(symbol);}
 function renderList(force=false){
  const types=category==='collections'?'selectCollection':category==='my saved collections'?'selectSaved':'selectAsset';
  const pool=category==='all'?[...listCollections,...listAssets]:types==='selectCollection'?listCollections:types==='selectSaved'?savedMemo:listAssets.filter(a=>(catKey(a.category)||'furniture')===category);
  const filtered=pool.filter(a=>{
   const bins=(Array.isArray(a.biomes)?a.biomes:a.biomes?[a.biomes]:[]).map(bioKey);
   return (!activeBiome||!bins.length||bins.includes(activeBiome))&&(!query||normal([label(a),label(a.category),...bins].join(' ')).includes(query));
  });
  const signature=[category,activeBiome,query,filtered.map(a=>[a.id,label(a),a.thumb,a.items?.length]).join('|')].join(';');
  if(!force&&lastListKey===signature)return;
  lastListKey=signature;
  for(const node of refs.nav.children)node.setAttribute('aria-pressed',String(node.dataset.category===category));
  setText(refs.count,plural(filtered.length,category==='all'?'entry':types==='selectAsset'?'item':'set'));
  const focused=doc.activeElement?.dataset.item;
  refs.list.replaceChildren();
  if(!filtered.length){
   const p=doc.createElement('p');p.className='svwb-empty';
   p.textContent=types==='selectSaved'&&!query?'Your saved collections will appear here.':activeBiome?'Nothing matches here. Try All biomes.':'No matching items.';refs.list.append(p);return;
  }
  const fragment=doc.createDocumentFragment();
  for(const a of filtered){
   if(!a?.id)continue;
   const card=doc.createElement('button');card.type='button';card.className='svwb-card';card.dataset.cmd=Array.isArray(a.items)?(types==='selectSaved'?'selectSaved':'selectCollection'):'selectAsset';card.dataset.item=a.id;
   const thumb=doc.createElement('span');thumb.className='svwb-thumb';icon(thumb,cardIcon[category]??'◇');
   if(a.thumb){
    const image=doc.createElement('img');image.alt='';image.loading='lazy';image.decoding='async';image.src=a.thumb;
    image.addEventListener('error',()=>image.remove(),{once:true});thumb.append(image);
   }
   const title=doc.createElement('span');title.className='svwb-card-title';title.textContent=label(a);
   card.setAttribute('aria-pressed',String(state.selected?.id===a.id));
   card.title=label(a);card.setAttribute('aria-label',label(a));card.append(thumb,title);
   if(Array.isArray(a.items)){
    const count=doc.createElement('small');count.textContent=plural(a.items.length,'piece');card.append(count);
   }
   fragment.append(card);
  }
  refs.list.append(fragment);
  if(focused)Array.from(refs.list.children).find(x=>x.dataset.item===focused)?.focus({preventScroll:true});
 }
 function update(next={}){
  state={...state,...next};
  const isGhost=state.mode==='placing'||state.mode==='move';
  const isSelected=state.mode==='selected';
  const cardHighlight=state.selected?.asset??state.selected?.catalogId??state.selected?.id??'';
  if(lastSelectionKey!==cardHighlight){
   lastSelectionKey=cardHighlight;
   for(const node of refs.list.children)if(node.dataset.item)node.setAttribute('aria-pressed',String(node.dataset.item===cardHighlight));
  }
  const areaCaption=biomeLabels.get(bioKey(inputKey(state.area)))??label(state.area);
  setText(refs.area,areaCaption);
  setText(refs.selection,state.selected?label(state.selected):'Choose a piece or collection');
  setText(refs.reason,state.notice||(isGhost?(state.reason||(state.valid?'Ready to place':'Tap an open spot')):isSelected?(state.reason||'Move or remove this piece'):'Select a card, then choose a spot in the world.'));
  refs.dot.className=isGhost?(state.valid?'is-valid':'is-invalid'):'';
  btn.place.hidden=!isGhost;btn.place.disabled=!state.valid;
  btn.move.hidden=!isSelected;btn.remove.hidden=!isSelected;
  btn.rotate.hidden=!(isGhost||isSelected);
  btn.cancel.hidden=!(isGhost||isSelected);
  btn.undo.disabled=!state.canUndo;btn.redo.disabled=!state.canRedo;
  btn.snap.setAttribute('aria-pressed',String(Boolean(state.snap)));setText(btn.snap,state.snap?'Grid on':'Grid off');
  const assemble=$('[data-cmd=assemble]');assemble.setAttribute('aria-pressed',String(!!state.assembling));setText(assemble,state.assembling?'Picked '+(state.setCount||0):'Pick set');
  btn.saveForm.disabled=state.canSaveSet===undefined?!Boolean(isSelected||state.canUndo):!state.canSaveSet;
  if(next.saved!==undefined)savedMemo=Array.isArray(state.saved)?state.saved:Object.values(state.saved??{});
  if(shown&&!biomeChanged&&next.area&&bioKey(inputKey(next.area))!==activeBiome){
   const id=bioKey(inputKey(next.area));if(biomeLabels.has(id)){activeBiome=id;refs.biome.value=id;}
  }
  if(shown)renderList();
 }
 function open(){
  if(shown)return;
  previousFocus=doc.activeElement;shown=true;region.hidden=false;
  if(!biomeChanged&&state.area){const id=bioKey(inputKey(state.area));if(biomeLabels.has(id)){activeBiome=id;refs.biome.value=id;}}
  doc.body.classList.add('sv-world-build-open');
  setExpanded(true);update();renderList(true);
  btn.close.focus({preventScroll:true});
 }
 function close(){
  if(!shown)return;
  shown=false;region.hidden=true;refs.save.hidden=true;doc.body.classList.remove('sv-world-build-open');
  if(previousFocus?.isConnected)previousFocus.focus?.({preventScroll:true});previousFocus=null;
 }
 function chooseCategory(id){
  if(!catLabels.has(id)||category===id)return;
  category=id;refs.list.scrollTop=0;refs.list.scrollLeft=0;renderList();
 }
 function cancelSave(){refs.save.hidden=true;btn.saveForm.focus({preventScroll:true});}
 region.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled||!region.contains(b))return;
  if(b.dataset.category){chooseCategory(b.dataset.category);return;}
  const c=b.dataset.cmd;if(!c)return;
  if(c==='collapse'){setExpanded(!expanded);return;}
  if(c==='saveForm'){refs.save.hidden=false;refs.name.value='';refs.name.focus();return;}
  if(c==='cancelSave'){cancelSave();return;}
  const payload={};
  if(b.dataset.item)payload.id=b.dataset.item;
  if(b.dataset.delta)payload.delta=Number(b.dataset.delta);
  const result=out(c,payload);
  if((c==='selectAsset'||c==='selectCollection'||c==='selectSaved')&&matchMedia('(max-width:750px) and (orientation:portrait), (max-height:580px)').matches&&result!==false)setExpanded(false);
 });
 refs.save.addEventListener('submit',e=>{
  e.preventDefault();const name=refs.name.value.trim();if(!name)return;
  const result=out('saveSet',{label:name});
  if(result===false||result?.ok===false)return;
  refs.save.hidden=true;chooseCategory('my saved collections');if(!expanded)setExpanded(true);
 });
 refs.biome.addEventListener('change',()=>{biomeChanged=true;activeBiome=refs.biome.value;refs.list.scrollTop=0;refs.list.scrollLeft=0;renderList();});
 refs.search.addEventListener('input',()=>{query=normal(refs.search.value);renderList();});
 region.addEventListener('keydown',e=>{if(editable(e.target)&&e.key!=='Escape')e.stopPropagation();if(e.key==='Escape'&&!refs.save.hidden){e.preventDefault();e.stopPropagation();cancelSave();}});
 setExpanded(true);update();
 return {open,close,update,element:region,destroy(){close();region.remove();}};
}
