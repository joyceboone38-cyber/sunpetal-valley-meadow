import {cottagePalette} from './reef-build-palette.js';
import {buildLot,emptyLot,loadBuildLot,saveBuildLot,STAIR_RUN} from './reef-build-lot.js';
import {furnitureCatalog,furnitureCategories,furnitureCategory} from './reef-furniture.js';
import {PRESET_HOMES,drawPresetThumb,mirrorForLot} from './reef-build-presets.js';

const {size}=buildLot;
const tools={
  wall:['Wall','Drag along a grid line to draw walls.'],
  floor:['Floor','Drag to lay floor tiles.'],
  planks:['Wood planks','Drag to lay rustic wooden flooring.'],
  path:['Dirt path','Drag to paint a dirt path.'],
  door:['Door','Choose a wall segment to make a doorway.'],
  window:['Window','Choose a wall segment to add a window.'],
  roof:['Roof','Toggle the roof over the floor area.'],
  table:['Table','Tap a tile to place a table.'],
  planter:['Planter','Tap a tile to place a planter.'],
  shelf:['Potion shelf','Tap a tile to place a shelf. Use Rotate to turn it.'],
  stone:['Mossy border','Drag along a grid line to lay a low stone border.'],
  fence:['Fence','Drag along a grid line. Leave a gap for an entrance.'],
  move:['Move','Drag an existing furnishing to an empty tile.'],
  erase:['Erase','Tap a tile or edge to remove a piece.']
};
const catalog={
  Structure:['wall','door','window','roof','p:stairs'],
  Surfaces:['floor','planks','path'],
  Outdoors:['fence','stone','planter','p:well','p:firepit','p:picnic','p:pergola','p:arch','p:mailbox','p:lamp','p:vegbed','p:lattice','p:greenhouse'],
  Furniture:['table','shelf']
};
// The whole furniture catalog, grouped into tabs. Pieces are stored as kind 'f:<id>'.
const furnitureTabs={};
for(const item of furnitureCatalog){
  const category=furnitureCategory(item);
  if(category==='Build')continue;
  tools['f:'+item.id]=[item.name,'Tap a tile to place. Rotate turns it.'];
  (furnitureTabs[category]??=[]).push('f:'+item.id);
}
for(const name of furnitureCategories)if(furnitureTabs[name])catalog[name]=furnitureTabs[name];
delete catalog.Furniture;
catalog.Furniture=['table','shelf'];
const swatches={...cottagePalette,door:cottagePalette.trim};
const wallPaints=[['Cream','#f6ead2'],['Blush','#f4c9cf'],['Mint','#cfe8d6'],['Sky','#c9dff0'],['Butter','#f7e3a1'],['Lavender','#d9cdee'],['Peach','#f6cfb0'],['Sage','#b7cfa5'],['Clay','#c9806a'],['Oak','#c79a68'],['Slate','#8d9bb0'],['Snow','#fffdf8']];
catalog.Paint=wallPaints.map(([,hex])=>'paint:'+hex);
// Roof shape, porch, dormers and the roof and trim colors.
const roofPaints=[['Terracotta','#a05d55'],['Slate blue','#5f7fa8'],['Plum','#8e62b4'],['Forest','#5f9a58'],['Rose','#d8738f'],['Golden','#d9a640'],['Charcoal','#4e4a55'],['Teal','#4f9aa3']];
const trimPaints=[['White trim','#fff6e8'],['Brown trim','#82563f'],['Mint trim','#b9ddc8'],['Navy trim','#3d4f78']];
tools['rs:gable']=['Gable roof','Classic two-sided roof.'];
tools['rs:hip']=['Hip roof','A four-sided roof, soft and cozy.'];
tools.porch=['Front porch','Toggle a covered porch with a step, posts and a lantern at your front door.'];
tools.dormers=['Dormers','Toggle little roof windows (gable roofs).'];
for(const [name,hex] of roofPaints)tools['roofc:'+hex]=[name+' roof','Tap to recolor the roof.'];
for(const [name,hex] of trimPaints)tools['trimc:'+hex]=[name,'Tap to recolor window and door trim.'];
catalog['Roof & Porch']=['rs:gable','rs:hip','porch','dormers',...roofPaints.map(([,h])=>'roofc:'+h),...trimPaints.map(([,h])=>'trimc:'+h)];

// Yard pieces drawn from simple shapes (see yardProps in reef-build-lot.js).
const yardInfo={well:['Wishing well','A stone well with a little roof.','#9a948a'],firepit:['Fire pit','A ring of stones with a cozy fire.','#ff9b3d'],picnic:['Picnic table','Table with two benches.','#ae7d56'],arch:['Flower arch','A blooming arch to walk through. Place it at your gate.','#ff8fb8'],mailbox:['Mailbox','A little mailbox on a post.','#a96f55'],pergola:['Pergola','A vine-covered wooden pergola for a patio. You can walk under it.','#b8864e'],lamp:['Lamp post','A glowing lamp for your path.','#ffd98a'],vegbed:['Veggie bed','A raised bed of sprouting veggies.','#7e995e'],lattice:['Lattice fence','A white diamond-pattern garden fence section. Rotate to line it up.','#fff6e8'],greenhouse:['Greenhouse','A glass house with an arched roof and plants inside. Place it beside your home.','#cfe8e4'],stairs:['Staircase','Climbs to Floor 2. It runs 5 tiles the way you rotate it. Lay a Floor 2 tile where it ends and keep Floor 2 clear above it. Floor 1 only.','#c79f76']};
for(const [id,[name,about]] of Object.entries(yardInfo))tools['p:'+id]=[name,about+' Rotate turns it.'];
// House dressing: toggles and colors for window boxes, shutters, awnings, stone base and string lights.
const shutterPaints=[['Sage','#7aa37a'],['Navy','#3d4f78'],['Rose','#e79ab1'],['Cream','#fff6e8'],['Brown','#82563f'],['Forest','#3f6b45']];
const awningPaints=[['Rose','#d8738f'],['Sage','#7aa37a'],['Sky','#6fa3d0'],['Butter','#e8b94a'],['Lavender','#a58bd0'],['Tomato','#d65a4a']];
const doorPaints=[['Natural','#ae7d56'],['Sage','#7fa07a'],['Rose','#f0a3b9'],['Navy','#3d4f78'],['Butter','#f2c94c'],['Plum','#7b5a8a']];
const looks={
  'Cream cottage':{wallColor:'#f6ead2',roofColor:'#a05d55',trimColor:'#fff6e8',shutterColor:'#7aa37a',awningColor:'#d8738f',doorColor:'#ae7d56'},
  'Lavender sage':{wallColor:'#e2d8ee',roofColor:'#8d8a6e',trimColor:'#fff6e8',shutterColor:'#7aa37a',awningColor:'#7aa37a',doorColor:'#7fa07a'},
  'Storybook yellow':{wallColor:'#f2c94c',roofColor:'#c7684f',trimColor:'#fff6e8',shutterColor:'#3f6b45',awningColor:'#d65a4a',doorColor:'#3d4f78'},
  'Mint and pink':{wallColor:'#cfe8d6',roofColor:'#d8738f',trimColor:'#fff6e8',shutterColor:'#e79ab1',awningColor:'#d8738f',doorColor:'#f0a3b9'},
  'Timber and green':{wallColor:'#c79a68',roofColor:'#5f9a58',trimColor:'#fff6e8',shutterColor:'#3f6b45',awningColor:'#5f9a58',doorColor:'#82563f'},
  'Cafe rose':{wallColor:'#f0c4cf',roofColor:'#5f9a58',trimColor:'#fff6e8',shutterColor:'#3f6b45',awningColor:'#e79ab1',doorColor:'#3f6b45'}
};
const dressToggles={boxes:['Window boxes','Toggle flower boxes under every window.'],shutters:['Shutters','Toggle shutters beside every window.'],arch:['Arched windows','Toggle round-topped windows.'],siding:['Wall boards','Toggle painted wall boards.'],awning:['Awnings','Toggle striped awnings over doors and windows.'],stoneBase:['Stone base','Toggle a stone foundation along your walls.'],lights:['String lights','Toggle warm string lights across the front of the house.'],chimney:['Chimney','Toggle a brick chimney on the roof (needs a roof).']};
for(const [id,[name,about]] of Object.entries(dressToggles))tools['sx:'+id]=[name,about];
for(const [name,hex] of shutterPaints)tools['shutc:'+hex]=[name+' shutters','Tap to recolor the shutters.'];
for(const [name,hex] of awningPaints)tools['awnc:'+hex]=[name+' awning','Tap to recolor the awnings.'];
for(const [name,hex] of doorPaints)tools['doorc:'+hex]=[name+' door','Tap to recolor your door.'];
for(const [name,l] of Object.entries(looks))tools['look:'+name]=[name,'One tap sets walls, roof, trim, shutters, awnings and door together.'];
catalog.Exterior=[...Object.keys(looks).map(n=>'look:'+n),...Object.keys(dressToggles).map(n=>'sx:'+n),...shutterPaints.map(([,h])=>'shutc:'+h),...awningPaints.map(([,h])=>'awnc:'+h),...doorPaints.map(([,h])=>'doorc:'+h)];
const dressColorKey={shutc:'shutterColor',awnc:'awningColor',doorc:'doorColor'};
const dressColorDefault={shutterColor:'#7aa37a',awningColor:'#d8738f',doorColor:cottagePalette.planks};
for(const [name,hex] of wallPaints)tools['paint:'+hex]=[name,'Tap to repaint every wall.'];
const swatchOf=kind=>/^(paint|roofc|trimc|shutc|awnc|doorc):/.test(kind)?kind.slice(kind.indexOf(':')+1):kind.startsWith('look:')?looks[kind.slice(5)].wallColor:kind.startsWith('sx:')?'#e8d9b8':kind.startsWith('p:')?yardInfo[kind.slice(2)][2]:kind==='porch'?'#c79f76':/^rs:|^dormers$/.test(kind)?cottagePalette.roof:swatches[kind]||(kind.startsWith('f:')?(furnitureCatalog.find(i=>'f:'+i.id===kind)?.parts[0].tint||'#c79f76'):'#c79f76');
const isFurnitureKind=kind=>['table','planter','shelf'].includes(kind)||kind.startsWith('f:')||kind.startsWith('p:');
const isPlaceable=kind=>kind.startsWith('f:')||kind.startsWith('p:');
const sizePx=512;
const spacing=sizePx/size;

// A door is blocked when solid furniture sits on the tile just inside or just outside it.
const walkable=kind=>(kind.startsWith('f:')&&/rug|mat|floor/i.test(kind))||/^(rect|round|oval)?rug/i.test(kind)||kind==='p:arch';
function blockedDoors(l){
  const out=[];
  for(const [key,kind] of Object.entries(l.edges)){
    if(kind!=='door')continue;
    const [axis,a,b]=key.split(','),i=+a,j=+b;
    const sides=axis==='h'?[[i,j-1],[i,j]]:[[i-1,j],[i,j]];
    if(sides.some(([ci,cj])=>{const it=l.items[ci+','+cj];return it&&!walkable(it.kind);}))out.push({axis,i,j});
  }
  return out;
}

// Sims-style routing check: floor you can stand on but can never walk to from a door, because walls or furniture seal it off.
// A walkway one tile wide is enough; the rule of thumb is to keep it clear between the door, the rooms and the furniture.
function sealedTiles(l){
  const floor=k=>l.tiles[k]&&l.tiles[k]!=='path';
  const open=(i,j)=>floor(i+','+j)&&!(l.items[i+','+j]&&!walkable(l.items[i+','+j].kind));
  const doors=Object.entries(l.edges).filter(([,kind])=>kind==='door');
  if(!doors.length)return [];
  const seen=new Set(),queue=[];
  for(const [key] of doors){
    const [axis,a,b]=key.split(','),i=+a,j=+b;
    for(const [ci,cj] of axis==='h'?[[i,j-1],[i,j]]:[[i-1,j],[i,j]])if(open(ci,cj)&&!seen.has(ci+','+cj)){seen.add(ci+','+cj);queue.push([ci,cj]);}
  }
  const through=(axis,i,j)=>{const e=l.edges[axis+','+i+','+j];return !e||e==='door';};
  while(queue.length){
    const [i,j]=queue.pop();
    for(const [ni,nj,axis,ei,ej] of [[i+1,j,'v',i+1,j],[i-1,j,'v',i,j],[i,j+1,'h',i,j+1],[i,j-1,'h',i,j]]){
      const k=ni+','+nj;
      if(seen.has(k)||!open(ni,nj)||!through(axis,ei,ej))continue;
      seen.add(k);queue.push([ni,nj]);
    }
  }
  const out=[];
  for(const k of Object.keys(l.tiles)){if(!floor(k))continue;const [i,j]=k.split(',').map(Number);if(open(i,j)&&!seen.has(k))out.push([i,j]);}
  return out;
}

// Where a staircase goes: its direction and the tiles it covers, and what is wrong with it, if anything.
const stairDir=r=>{const a=(((r|0)%4)+4)%4*Math.PI/2;return [Math.round(Math.sin(a)),Math.round(Math.cos(a))];};
function stairIssue(l){
  for(const [key,item] of Object.entries(l.items)){
    if(item.kind!=='p:stairs')continue;
    const [i,j]=key.split(',').map(Number),[dx,dz]=stairDir(item.rotation);
    const li=i+dx*STAIR_RUN,lj=j+dz*STAIR_RUN;
    if(li<0||lj<0||li>=size||lj>=size)return 'A staircase runs off the lot. Move it or turn it.';
    if(!l.up?.tiles?.[li+','+lj])return 'A staircase needs a Floor 2 tile at its top end. Switch to Floor 2 and lay a floor there.';
    for(let k=0;k<STAIR_RUN;k++){
      const c=(i+dx*k)+','+(j+dz*k);
      if(l.up?.tiles?.[c])return 'Floor 2 is covering a staircase. Erase the Floor 2 tiles above it.';
      if(k&&l.items[c])return 'Something is in the way of the staircase.';
    }
  }
  return '';
}

// Saved blueprints live on this device. A home can also be shared as a short code and pasted on another device.
const BLUEPRINTS='sunpetal-blueprints-v1';
const readBlueprints=()=>{try{const v=JSON.parse(localStorage.getItem(BLUEPRINTS));return Array.isArray(v)?v:[];}catch{return [];}};
const writeBlueprints=list=>localStorage.setItem(BLUEPRINTS,JSON.stringify(list.slice(0,12)));
const encodeHome=l=>btoa(unescape(encodeURIComponent(JSON.stringify(l))));
// Anything pasted in is untrusted: rebuild it from known pieces only.
function decodeHome(code,grid){
  try{
    const raw=JSON.parse(decodeURIComponent(escape(atob(String(code).trim()))));
    if(!raw||typeof raw!=='object'||raw.grid!==grid)return null;
    const inGrid=(a,b)=>a>=0&&b>=0&&a<=grid&&b<=grid;
    const out={tiles:{},edges:{},items:{},roof:!!raw.roof,grid};
    const story=(src,dst)=>{
      for(const [k,v] of Object.entries(src.tiles||{})){const m=/^(\d{1,2}),(\d{1,2})$/.exec(k);if(m&&inGrid(+m[1],+m[2])&&['floor','planks','path'].includes(v))dst.tiles[k]=v;}
      for(const [k,v] of Object.entries(src.edges||{})){const m=/^[hv],(\d{1,2}),(\d{1,2})$/.exec(k);if(m&&inGrid(+m[1],+m[2])&&['wall','door','window','fence','stone'].includes(v))dst.edges[k]=v;}
      for(const [k,v] of Object.entries(src.items||{})){const m=/^(\d{1,2}),(\d{1,2})$/.exec(k);if(m&&inGrid(+m[1],+m[2])&&v&&/^[A-Za-z0-9:_-]{1,40}$/.test(String(v.kind)))dst.items[k]={kind:String(v.kind),rotation:[0,1,2,3].includes(v.rotation)?v.rotation:0};}
    };
    story(raw,out);
    if(raw.up&&typeof raw.up==='object'){const up={tiles:{},edges:{},items:{}};story(raw.up,up);if(Object.keys(up.tiles).length)out.up=up;}
    for(const key of ['wallColor','roofColor','trimColor'])if(/^#[0-9a-f]{6}$/i.test(raw[key]||''))out[key]=raw[key];
    if(['gable','hip'].includes(raw.roofStyle))out.roofStyle=raw.roofStyle;
    for(const key of ['shutterColor','awningColor','doorColor'])if(/^#[0-9a-f]{6}$/i.test(raw[key]||''))out[key]=raw[key];
    out.porch=!!raw.porch;out.dormers=!!raw.dormers;
    for(const key of ['boxes','shutters','awning','stoneBase','lights','chimney','arch','siding'])if(raw[key])out[key]=true;
    return Object.keys(out.tiles).length?out:null;
  }catch{return null;}
}

export function createBuildMode({world,onSave,onClose}){
  const dialog=document.createElement('dialog');
  dialog.className='build-mode glass';
  dialog.setAttribute('aria-labelledby','build-title');
  dialog.innerHTML=`
    <div class="build-heading"><h2 id="build-title">Build Mode</h2><div class="build-heading-actions"><button type="button" data-catalog aria-controls="build-sidebar" aria-expanded="true">Hide catalog</button><button type="button" data-close>Close</button></div></div>
    <div class="build-content">
      <div class="build-board">
        <div class="build-views" role="group" aria-label="Build view">
          <button type="button" data-grid aria-pressed="true">Grid</button>
          <button type="button" data-three aria-pressed="false">Village lot</button>
          <button type="button" data-walk aria-pressed="false" hidden>Walk</button>
          <button type="button" data-turn hidden>Turn view</button>
          <button type="button" data-overhead aria-pressed="true" hidden>Overhead</button>
          <button type="button" data-cutaway aria-pressed="true" hidden>Hide roof</button>
          <button type="button" data-floor="1" aria-pressed="true">Floor 1</button>
          <button type="button" data-floor="2" aria-pressed="false">Floor 2</button>
        </div>
        <canvas width="512" height="512" aria-label="Building grid"></canvas>
        <div class="build-preview" aria-label="Editable 3D building lot" hidden></div>
      </div>
      <div class="build-sidebar" id="build-sidebar">
        <h3 class="build-catalog-title">Build Catalog <small>Forest Cottage</small></h3>
        <div class="build-categories" role="group" aria-label="Catalog categories"></div>
        <div class="build-tools" role="group" aria-label="Catalog pieces"></div>
        <p class="build-instructions"></p>
        <button type="button" data-template>Quick cottage</button>
      </div>
    </div>
    <div class="build-footer">
      <button type="button" data-place hidden>Place here</button>
      <div class="build-history"><button type="button" data-undo>Undo</button><button type="button" data-redo>Redo</button><button type="button" data-rotate>Rotate</button><button type="button" data-move>Move</button><button type="button" data-erase>Erase</button></div>
      <p class="build-warning" role="alert" hidden></p>
      <p class="build-status" role="status"></p>
      <button type="button" data-save>Save &amp; play</button>
    </div>`;
  document.body.append(dialog);
  const canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d');
  const status=dialog.querySelector('.build-status');
  const warning=dialog.querySelector('.build-warning');
  const selectors=dialog.querySelector('.build-tools');
  const undo=dialog.querySelector('[data-undo]'),redo=dialog.querySelector('[data-redo]');
  const rotate=dialog.querySelector('[data-rotate]');
  const categories=dialog.querySelector('.build-categories');
  const erase=dialog.querySelector('[data-erase]');
  const buttons=new Map([['erase',erase],['move',dialog.querySelector('[data-move]')]]);
  let layout=emptyLot(),history=[],future=[],tool='wall',rotation=0,stroke,dirty=false,hoverKey='',floor=1;
  const EMPTY_STORY={tiles:{},edges:{},items:{}};
  // The story being edited: the ground floor is the layout itself, the upper floor lives in layout.up.
  const S=()=>floor===2?(layout.up||EMPTY_STORY):layout;
  const W=()=>{if(floor===2)layout.up??={tiles:{},edges:{},items:{}};return floor===2?layout.up:layout;};

  const previewCanvas=dialog.querySelector('.build-preview');
  const gridButton=dialog.querySelector('[data-grid]');
  const threeButton=dialog.querySelector('[data-three]');
  const turn=dialog.querySelector('[data-turn]');
  const overhead=dialog.querySelector('[data-overhead]');
  const walkButton=dialog.querySelector('[data-walk]'),placeButton=dialog.querySelector('[data-place]');
  const cutaway=dialog.querySelector('[data-cutaway]');
  const sidebar=dialog.querySelector('.build-sidebar');
  const catalogButton=dialog.querySelector('[data-catalog]');


  function setCatalog(open){
    if(!open&&sidebar.contains(document.activeElement))catalogButton.focus();
    sidebar.hidden=!open;
    dialog.classList.toggle('catalog-collapsed',!open);
    catalogButton.setAttribute('aria-expanded',String(open));
    catalogButton.textContent=open?'Hide catalog':'Catalog';
  }

  catalogButton.addEventListener('click',()=>setCatalog(sidebar.hidden));

  function switchView(in3D){
    dialog.classList.toggle('world-build',in3D);
    world()?.highlightBuild(null);
    canvas.hidden=in3D;
    previewCanvas.hidden=!in3D;
    gridButton.setAttribute('aria-pressed',String(!in3D));
    threeButton.setAttribute('aria-pressed',String(in3D));
    for(const control of [turn,overhead,cutaway,walkButton])control.hidden=!in3D;
    if(!in3D&&walking)setWalk(false);
    draw();
  }

  gridButton.addEventListener('click',()=>switchView(false));
  threeButton.addEventListener('click',()=>{
    switchView(true);
    if(!previewCanvas.hidden)setCatalog(true);
  });
  const floorButtons=[...dialog.querySelectorAll('[data-floor]')];
  function setFloor(n){
    floor=n;
    for(const b of floorButtons)b.setAttribute('aria-pressed',String(+b.dataset.floor===n));
    hoverKey='';
    world()?.setBuildFloor?.(n);
    status.textContent=n===2?'Floor 2: build walls, floors and windows above your home. A balcony is floor tiles with a fence around them.':(tools[tool]?.[1]||'');
    draw();
  }
  for(const b of floorButtons)b.addEventListener('click',()=>setFloor(+b.dataset.floor));
  turn.addEventListener('click',()=>world()?.turnBuild());
  for(const [button,method] of [[overhead,'overheadBuild'],[cutaway,'cutawayBuild']]){
    button.addEventListener('click',()=>{
      const value=button.getAttribute('aria-pressed')!=='true';
      button.setAttribute('aria-pressed',String(value));
      world()?.highlightBuild(null);
      world()?.[method](value);
    });
  }

  function drawStairs(key,item,alpha){
    const [x,z]=key.split(',').map(Number),[dx,dz]=stairDir(item.rotation);
    ctx.save();ctx.globalAlpha=alpha;
    const cx=(x+.5)*spacing,cz=(z+.5)*spacing;
    ctx.translate(cx,cz);ctx.rotate(Math.atan2(-dx,dz));
    // local +y of the canvas is the run direction
    ctx.fillStyle='#c79f76';ctx.fillRect(-spacing*.4,-spacing/2,spacing*.8,spacing*STAIR_RUN);
    ctx.strokeStyle='#82563f';ctx.lineWidth=2;
    for(let k=1;k<STAIR_RUN*3;k++){const yy=-spacing/2+k*spacing/3;ctx.beginPath();ctx.moveTo(-spacing*.4,yy);ctx.lineTo(spacing*.4,yy);ctx.stroke();}
    ctx.fillStyle='#82563f';ctx.beginPath();ctx.moveTo(0,-spacing/2+spacing*STAIR_RUN-4);ctx.lineTo(-spacing*.18,-spacing/2+spacing*(STAIR_RUN-.5));ctx.lineTo(spacing*.18,-spacing/2+spacing*(STAIR_RUN-.5));ctx.fill();
    ctx.restore();
  }
  function draw(){
    if(dialog.open||dialog.classList.contains('world-build'))world()?.draftBuild(layout);
    ctx.fillStyle='#a9b68a';ctx.fillRect(0,0,sizePx,sizePx);
    const stories=floor===2?[[layout,.3],[S(),1]]:[[layout,1]];
    for(const [story,alpha] of stories){
      ctx.globalAlpha=alpha;
      for(const key of Object.keys(story.tiles)){
        const [x,z]=key.split(',').map(Number);
        ctx.fillStyle=swatches[story.tiles[key]]??swatches.floor;
        ctx.fillRect(x*spacing,z*spacing,spacing,spacing);
      }
      ctx.globalAlpha=1;
    }
    ctx.beginPath();
    for(let i=0;i<=size;i++){
      const j=i*spacing;
      ctx.moveTo(j,0);ctx.lineTo(j,sizePx);ctx.moveTo(0,j);ctx.lineTo(sizePx,j);
    }
    ctx.lineWidth=1.5;ctx.strokeStyle='#46583c70';ctx.stroke();
    if(layout.roof){
      ctx.strokeStyle=swatches.roof;ctx.setLineDash([6,4]);
      ctx.strokeRect(3,3,sizePx-6,sizePx-6);ctx.setLineDash([]);
    }
    for(const [story,alpha] of stories){
      ctx.globalAlpha=alpha;
      for(const [key,kind] of Object.entries(story.edges)){
        const [axis,x,z]=key.split(',');
        const px=+x*spacing,pz=+z*spacing;
        ctx.beginPath();ctx.moveTo(px,pz);ctx.lineTo(px+(axis==='h'?spacing:0),pz+(axis==='v'?spacing:0));
        ctx.strokeStyle=kind==='wall'?swatches.trim:kind==='door'?swatches.wall:swatches[kind];
        ctx.lineWidth=['fence','stone'].includes(kind)?5:9;
        ctx.setLineDash(kind==='door'?[6,5]:[]);
        ctx.stroke();ctx.setLineDash([]);
      }
      ctx.globalAlpha=1;
    }
    for(const [key,item] of Object.entries(layout.items))if(item.kind==='p:stairs')drawStairs(key,item,floor===2?.45:1);
    const here=S();
    const blockedNow=blockedDoors(here);
    for(const d of blockedNow){
      const cx=(d.axis==='h'?d.i+.5:d.i)*spacing,cz=(d.axis==='h'?d.j:d.j+.5)*spacing;
      ctx.beginPath();ctx.arc(cx,cz,spacing*.7,0,7);ctx.lineWidth=4;ctx.strokeStyle='#e5484d';ctx.stroke();
    }
    const sealed=floor===1?sealedTiles(layout):[];
    for(const [ci,cj] of sealed){
      ctx.fillStyle='rgba(229,72,77,.35)';ctx.fillRect(ci*spacing+2,cj*spacing+2,spacing-4,spacing-4);
    }
    const doorCount=Object.values(layout.edges).filter(k=>k==='door').length;
    const hasWalls=Object.values(layout.edges).some(k=>k==='wall');
    const stairs=stairIssue(layout);
    warning.textContent=blockedNow.length?'A door is blocked by furniture. Move the piece so you can walk in.':stairs||(sealed.length?'The red floor cannot be reached. Leave a walkway at least one tile wide from the door, between rooms and around the furniture.':'')||(floor===1&&hasWalls&&!doorCount?'This home has no door yet. Add one from Structure.':'');
    warning.hidden=!warning.textContent;
    for(const [key,item] of Object.entries(here.items)){
      if(item.kind==='p:stairs')continue;
      const [x,z]=key.split(',').map(Number);
      const px=(x+.5)*spacing,pz=(z+.5)*spacing;
      ctx.fillStyle=swatchOf(item.kind);
      const w=spacing*(item.rotation%2===0?.78:.55),h=spacing*(item.rotation%2===0?.55:.78);
      ctx.fillRect(px-w/2,pz-h/2,w,h);
    }
    undo.disabled=!history.length;redo.disabled=!future.length;
    rotate.disabled=!isFurnitureKind(tool);
    for(const [kind,button] of buttons)button.setAttribute('aria-pressed',String(kind==='roof'?layout.roof:kind.startsWith('sx:')?!!layout[kind.slice(3)]:/^(shutc|awnc|doorc):/.test(kind)?(layout[dressColorKey[kind.split(':')[0]]]||dressColorDefault[dressColorKey[kind.split(':')[0]]])===kind.slice(kind.indexOf(':')+1):kind.startsWith('look:')?(layout.wallColor||cottagePalette.wall)===looks[kind.slice(5)].wallColor&&(layout.roofColor||cottagePalette.roof)===looks[kind.slice(5)].roofColor:kind==='porch'?!!layout.porch:kind==='dormers'?!!layout.dormers:kind.startsWith('rs:')?(layout.roofStyle||'gable')===kind.slice(3):kind.startsWith('roofc:')?(layout.roofColor||cottagePalette.roof)===kind.slice(6):kind.startsWith('trimc:')?(layout.trimColor||cottagePalette.base)===kind.slice(6):kind.startsWith('paint:')?(layout.wallColor||cottagePalette.wall)===kind.slice(6):kind===tool));
  }

  function commit(before){
    if(JSON.stringify(before)===JSON.stringify(layout))return;
    history.push(before);
    future=[];
    dirty=true;
    status.textContent=(tools[tool]?.[1]||'')+' · Unsaved changes';
    draw();
  }

  function selectTool(kind){
    if(kind.startsWith('paint:')){
      const before=structuredClone(layout);
      layout.wallColor=kind.slice(6);
      commit(before);
    }else if(/^(sx|shutc|awnc|doorc|look):/.test(kind)){
      const before=structuredClone(layout);
      const [group,value]=[kind.slice(0,kind.indexOf(':')),kind.slice(kind.indexOf(':')+1)];
      if(group==='sx'){layout[value]=!layout[value];if(value==='chimney'&&layout.chimney)layout.roof=true;}
      else if(group==='look')Object.assign(layout,looks[value]);
      else layout[dressColorKey[group]]=value;
      commit(before);
    }else if(kind==='roof'){
      const before=structuredClone(layout);
      layout.roof=!layout.roof;
      commit(before);
    }else if(kind==='porch'||kind==='dormers'||/^(rs|roofc|trimc):/.test(kind)){
      const before=structuredClone(layout);
      if(kind==='porch')layout.porch=!layout.porch;
      else if(kind==='dormers'){layout.dormers=!layout.dormers;if(layout.dormers)layout.roof=true;}
      else if(kind.startsWith('rs:'))layout.roofStyle=kind.slice(3);
      else if(kind.startsWith('roofc:'))layout.roofColor=kind.slice(6);
      else layout.trimColor=kind.slice(6);
      commit(before);
    }else tool=kind;
    if(kind==='move')status.textContent=tools.move[1];
    dialog.querySelector('.build-instructions').textContent=tools[kind][1];
    status.textContent=tools[kind][1]+(dirty?' · Unsaved changes':'');
    hoverKey='';draw();
  }

  const sections=new Map();
  for(const [name,kinds] of Object.entries(catalog)){
    const tab=document.createElement('button');
    tab.type='button';
    tab.textContent=name;
    const cards=document.createElement('div');
    cards.className='build-cards';
    for(const kind of kinds){
      const button=document.createElement('button');
      button.type='button';
      button.className='build-card';
      const swatch=document.createElement('span');
      swatch.className='build-swatch build-swatch-'+kind;
      swatch.style.setProperty('--swatch',swatchOf(kind));
      swatch.setAttribute('aria-hidden','true');
      button.append(swatch,tools[kind][0]);
      button.addEventListener('click',()=>selectTool(kind));
      buttons.set(kind,button);
      cards.append(button);
    }
    sections.set(name,{tab,cards});
    tab.addEventListener('click',()=>{
      showCategory(name);
      if(!kinds.includes(tool)&&name!=='Paint')selectTool(kinds[0]);
    });
    categories.append(tab);
    selectors.append(cards);
  }

  function showCategory(name){
    for(const [key,{tab,cards}] of sections){
      tab.setAttribute('aria-pressed',String(key===name));
      cards.hidden=key!==name;
    }
  }

  showCategory('Structure');
  erase.addEventListener('click',()=>selectTool('erase'));
  buttons.get('move').addEventListener('click',()=>selectTool('move'));

  function gridPoint(event){
    const rect=canvas.getBoundingClientRect();
    const clamp=value=>Math.max(0,Math.min(size-.0001,value));
    return [clamp((event.clientX-rect.left)/rect.width*size),clamp((event.clientY-rect.top)/rect.height*size)];
  }
  function nearestEdge(x,z){
    return Math.abs(z-Math.round(z))<=Math.abs(x-Math.round(x))
      ?'h,'+Math.floor(x)+','+Math.round(z)
      :'v,'+Math.round(x)+','+Math.floor(z);
  }
  function paint(point){
    const [x,z]=point,[ax,az]=stroke.start;
    const cellKey=Math.floor(x)+','+Math.floor(z);
    layout=structuredClone(stroke.before);
    const L=W();
    if(['wall','fence','stone'].includes(tool)){
      const dx=Math.abs(x-ax),dz=Math.abs(z-az);
      const horizontal=dx+dz<.22?nearestEdge(ax,az).startsWith('h'):dx>=dz;
      const from=Math.floor(horizontal?Math.min(x,ax):Math.min(z,az));
      const to=Math.floor(horizontal?Math.max(x,ax):Math.max(z,az));
      for(let i=from;i<=to;i++){
        const key=horizontal?'h,'+i+','+Math.round(az):'v,'+Math.round(ax)+','+i;
        L.edges[key]=tool;
      }
    }else if(['floor','path','planks'].includes(tool)){
      for(let j=Math.floor(Math.min(z,az));j<=Math.floor(Math.max(z,az));j++){
        for(let i=Math.floor(Math.min(x,ax));i<=Math.floor(Math.max(x,ax));i++)L.tiles[i+','+j]=tool;
      }
    }else if(tool==='door'||tool==='window'){
      const key=nearestEdge(x,z);
      if(['wall','door','window'].includes(L.edges[key]))L.edges[key]=tool;
      else status.textContent='Draw a wall here first.';
    }else if(tool==='move'){
      const source=Math.floor(ax)+','+Math.floor(az);
      const item=L.items[source];
      if(item&&cellKey!==source&&!L.items[cellKey]){
        delete L.items[source];
        L.items[cellKey]=item;
      }
    }else if(tool==='erase'){
      const edge=nearestEdge(x,z);
      if(Math.min(Math.abs(x-Math.round(x)),Math.abs(z-Math.round(z)))<.22&&L.edges[edge])delete L.edges[edge];
      else if(L.items[cellKey])delete L.items[cellKey];
      else delete L.tiles[cellKey];
    }else if(tool==='p:stairs'&&floor===2)status.textContent='Stairs go on Floor 1.';
    else L.items[cellKey]={kind:tool,rotation};
    draw();
  }

  // Live preview: show the piece exactly where it would land, redrawn only when the target cell or edge changes.
  const previewable=['wall','fence','stone','floor','planks','path','door','window','table','planter','shelf'];
  function previewAt(point){
    if(stroke||!point||!(previewable.includes(tool)||isPlaceable(tool))){hoverKey='';return;}
    const [x,z]=point;
    const target=['wall','fence','stone','door','window'].includes(tool)?nearestEdge(x,z):Math.floor(x)+','+Math.floor(z);
    const key=tool+'|'+rotation+'|'+target+'|'+JSON.stringify(layout).length;
    if(key===hoverKey)return;
    hoverKey=key;
    const committed=layout,message=status.textContent;
    stroke={start:point,before:committed};
    paint(point);
    layout=committed;stroke=null;
    status.textContent=message;
  }
  function clearPreview(){
    if(!hoverKey)return;
    hoverKey='';draw();
  }

  function highlight(point){
    if(!point){world()?.highlightBuild(null);return;}
    const [x,z]=point;
    if(['wall','fence','stone','door','window'].includes(tool)){
      const [axis,gridX,gridZ]=nearestEdge(x,z).split(',');
      world()?.highlightBuild([+gridX+(axis==='h'?.5:0),+gridZ+(axis==='v'?.5:0)],axis);
    }else world()?.highlightBuild([Math.floor(x)+.5,Math.floor(z)+.5]);
  }

  for(const surface of [canvas,previewCanvas]){
    const pointFor=(event,clamp)=>surface===canvas?gridPoint(event):world()?.buildPoint(event,clamp);
    surface.addEventListener('pointerdown',event=>{
      if(stroke||event.button!==0)return;
      const point=pointFor(event,false);
      if(!point)return;
      hoverKey='';
      surface.setPointerCapture(event.pointerId);
      stroke={start:point,before:structuredClone(layout),id:event.pointerId};
      if(surface===previewCanvas)highlight(point);
      paint(point);
    });
    surface.addEventListener('pointermove',event=>{
      const dragging=stroke?.id===event.pointerId;
      const point=pointFor(event,dragging);
      if(surface===previewCanvas)highlight(point);
      if(dragging&&point&&(['wall','fence','stone','floor','path','planks','move','door','window','table','planter','shelf'].includes(tool)||isPlaceable(tool)))paint(point);
      else if(!dragging&&surface===previewCanvas)previewAt(point);
    });
    surface.addEventListener('pointerleave',()=>{if(surface===previewCanvas){highlight(null);clearPreview();}});
    surface.addEventListener('pointerup',event=>{
      if(stroke?.id!==event.pointerId)return;
      const {before}=stroke;stroke=null;commit(before);
    });
    surface.addEventListener('pointercancel',()=>{
      if(!stroke)return;
      layout=stroke.before;stroke=null;draw();
    });
  }

  // Walk mode: she walks her lot with the normal camera. A cursor a step and a half ahead shows where the next piece lands.
  // Place uses whatever tool is selected, so furniture, floors and Erase all work. Walls, doors and windows stay in the overhead view.
  let walking=false,walkLoop=0,walkTarget=null;
  const EDGE_TOOLS=['wall','fence','stone','door','window','move'];
  function walkFrame(){
    if(!walking)return;
    walkTarget=world()?.walkPoint?.()||null;
    if(walkTarget&&!EDGE_TOOLS.includes(tool)){highlight(walkTarget);previewAt(walkTarget);}
    else{world()?.highlightBuild(null);clearPreview();}
    placeButton.disabled=!walkTarget;
    walkLoop=requestAnimationFrame(walkFrame);
  }
  function setWalk(on){
    if(on===walking)return;
    walking=on;
    walkButton.setAttribute('aria-pressed',String(on));
    dialog.classList.toggle('walk-build',on);
    placeButton.hidden=!on;
    world()?.walkBuild(on);
    // not modal while walking, so the stick and keys reach the game; modal again for the overhead view
    if(dialog.open){dialog.close();if(on)dialog.show();else dialog.showModal();}
    if(on){
      if(document.activeElement)document.activeElement.blur();
      setCatalog(false);
      status.textContent='Walk to where you want it, then press Place here. Pick a piece in the catalog first.';
      walkLoop=requestAnimationFrame(walkFrame);
    }else{
      cancelAnimationFrame(walkLoop);walkTarget=null;world()?.highlightBuild(null);clearPreview();
      setCatalog(true);
    }
  }
  walkButton.addEventListener('click',()=>setWalk(!walking));
  placeButton.addEventListener('click',()=>{
    if(!walking||stroke)return;
    if(EDGE_TOOLS.includes(tool)){status.textContent='Walls, doors, windows and Move are done from the overhead view. Pick a piece, floor or Erase.';return;}
    const point=world()?.walkPoint?.();if(!point)return;
    hoverKey='';
    stroke={start:point,before:structuredClone(layout),id:-1};
    paint(point);
    const {before}=stroke;stroke=null;commit(before);
  });
  undo.addEventListener('click',()=>{
    if(!history.length)return;
    future.push(layout);layout=history.pop();dirty=true;draw();
  });
  redo.addEventListener('click',()=>{
    if(!future.length)return;
    history.push(layout);layout=future.pop();dirty=true;draw();
  });
  function turnPiece(){
    rotation=(rotation+1)%4;hoverKey='';status.textContent=rotation*90+'° for the next object';
  }
  rotate.addEventListener('click',turnPiece);
  dialog.addEventListener('keydown',event=>{
    if(event.key.toLowerCase()==='r'&&!rotate.disabled){turnPiece();}
  });
  const templateButton=dialog.querySelector('[data-template]');
  templateButton.textContent='Starter cottage';
  const clearButton=document.createElement('button');
  clearButton.type='button';clearButton.textContent='Clear lot';
  dialog.querySelector('.build-history').append(templateButton,clearButton);
  clearButton.addEventListener('click',()=>{
    const before=structuredClone(layout);
    layout=emptyLot();
    commit(before);
    status.textContent='Lot cleared. Undo brings it back.';
  });
  dialog.addEventListener('keydown',event=>{
    if(!(event.ctrlKey||event.metaKey))return;
    const key=event.key.toLowerCase();
    if(key==='z'&&!event.shiftKey){event.preventDefault();undo.click();}
    else if(key==='y'||(key==='z'&&event.shiftKey)){event.preventDefault();redo.click();}
  });
  // Touch drag scrolling for the sheets, in case the browser does not pan inside the game's layers.
  const dragScroll=el=>{
    let id=null,startY=0,startTop=0,moved=false;
    el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;id=e.pointerId;startY=e.clientY;startTop=el.scrollTop;moved=false;});
    el.addEventListener('pointermove',e=>{
      if(e.pointerId!==id)return;
      const dy=e.clientY-startY;
      if(!moved&&Math.abs(dy)>8){moved=true;try{el.setPointerCapture(id);}catch{}}
      if(moved){el.scrollTop=startTop-dy;e.preventDefault();}
    });
    const end=e=>{if(e.pointerId!==id)return;id=null;if(moved)el.addEventListener('click',ev=>{ev.stopPropagation();ev.preventDefault();},{capture:true,once:true});};
    el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  };
  // Ready-made homes: pick one as a starting point, then keep editing. Undo brings your old design back.
  // They open in their own full-size sheet so the cards stay readable on a phone in landscape.
  {
    const style=document.createElement('style');
    style.textContent='.build-presets-open{margin-top:8px;width:100%;font:800 .85rem system-ui,sans-serif}'
      +'.build-sheet{position:fixed;inset:max(6px,env(safe-area-inset-top,0px)) max(6px,env(safe-area-inset-right,0px)) max(6px,env(safe-area-inset-bottom,0px)) max(6px,env(safe-area-inset-left,0px));z-index:50;display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:22px;background:#fffaf0;border:3px solid #fff;box-shadow:0 10px 40px rgba(80,40,60,.35)}'
      +'.build-sheet{pointer-events:auto;touch-action:pan-y}.build-sheet .build-preset-grid,.build-sheet.build-bp{touch-action:pan-y;overscroll-behavior:contain}.build-sheet button{touch-action:manipulation}.build-sheet[hidden]{display:none}'
      +'.build-sheet .build-sheet-top{position:static;display:flex;align-items:center;justify-content:space-between;gap:10px;flex:none}'
      +'.build-sheet h3{margin:0;font:800 1.05rem system-ui,sans-serif;color:#b04a78}'
      +'.build-sheet .build-preset-grid{flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;align-content:start;grid-auto-rows:max-content;padding:2px}'
      +'.build-sheet .build-preset{display:grid;grid-template-columns:76px 1fr;gap:10px;align-items:center;text-align:left;padding:8px 10px;border-radius:16px!important;min-height:0;height:auto!important;align-self:start}'
      +'.build-preset canvas{width:76px;height:76px;border-radius:10px}'
      +'.build-preset b{display:block;font:800 .9rem/1.15 system-ui,sans-serif}'
      +'@media(max-height:480px){.build-sheet{padding:6px 10px;gap:4px}.build-sheet h3{font-size:.9rem}.build-sheet .build-sheet-top button{padding:2px 12px;min-height:30px}.build-sheet .build-preset-grid{grid-template-columns:repeat(3,1fr);gap:6px}.build-sheet .build-preset{grid-template-columns:52px 1fr;gap:8px;padding:5px 8px}.build-preset canvas{width:52px;height:52px}.build-preset b{font-size:.78rem}.build-preset small{display:none}}'
      +'.build-preset small{display:block;margin-top:3px;font:600 .72rem/1.25 system-ui,sans-serif;opacity:.75}';
    document.head.append(style);
    const open=document.createElement('button');open.type='button';open.className='build-presets-open';open.textContent='Ready-made homes';
    const sheet=document.createElement('div');sheet.className='build-sheet';sheet.hidden=true;
    sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','Ready-made homes');
    sheet.innerHTML='<div class="build-sheet-top"><h3>Ready-made homes</h3><button type="button" data-sheet-close>Close</button></div><div class="build-preset-grid"></div>';
    const grid=sheet.querySelector('.build-preset-grid');
    const closeSheet=()=>{sheet.hidden=true;};
    sheet.querySelector('[data-sheet-close]').addEventListener('click',closeSheet);
    open.addEventListener('click',()=>{sheet.hidden=false;grid.scrollTop=0;});
    sheet.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();closeSheet();}});
    for(const preset of PRESET_HOMES){
      const button=document.createElement('button');button.type='button';button.className='build-preset';button.title=preset.blurb;
      const thumb=document.createElement('canvas');thumb.width=thumb.height=96;
      drawPresetThumb(thumb,preset.build(size));
      const label=document.createElement('span');
      const name=document.createElement('b');name.textContent=preset.name;
      const blurb=document.createElement('small');blurb.textContent=preset.blurb;
      label.append(name,blurb);
      button.append(thumb,label);
      button.addEventListener('click',()=>{
        if(Object.keys(layout.tiles).length&&!window.confirm('Replace your current design with the '+preset.name+'? You can Undo.'))return;
        const before=structuredClone(layout);
        layout=preset.build(size);
        if(buildLot.toward<0)layout=mirrorForLot(layout,size);
        commit(before);
        status.textContent=preset.name+': '+preset.blurb;
        closeSheet();
      });
      grid.append(button);
    }
    dragScroll(grid);
    dialog.append(sheet);
    dialog.querySelector('.build-sidebar').append(open);
  }
  // My blueprints: save the design on this device, reload it later, or share it as a code.
  {
    const style=document.createElement('style');
    style.textContent='.build-warning{margin:0;padding:5px 10px;border-radius:10px;background:#ffe3e3;color:#a02a2f;font:700 .8rem system-ui,sans-serif}.build-warning[hidden]{display:none}.build-sheet.build-bp{margin:0;overflow:auto}.build-bp-actions{display:flex;gap:8px;flex:none}.build-bp-list{flex:1;min-height:0;overflow:auto}.build-bp summary{cursor:pointer;font:700 .85rem system-ui,sans-serif;padding:6px 2px}.build-bp-row{display:flex;gap:4px;align-items:center;margin:4px 0}.build-bp-row span{flex:1;font:600 .75rem system-ui,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.build-bp button{font-size:.72rem;padding:4px 8px;border-radius:8px}.build-bp-actions{display:flex;gap:6px;flex-wrap:wrap}';
    document.head.append(style);
    const wrap=document.createElement('div');wrap.className='build-sheet build-bp';wrap.hidden=true;
    wrap.setAttribute('role','dialog');wrap.setAttribute('aria-label','My blueprints');
    wrap.innerHTML='<div class="build-sheet-top"><h3>My blueprints</h3><button type="button" data-sheet-close>Close</button></div><div class="build-bp-actions"><button type="button" data-bp-save>Save this home</button><button type="button" data-bp-import>Import code</button></div><div class="build-bp-list"></div>';
    const list=wrap.querySelector('.build-bp-list');
    const load=l=>{const before=structuredClone(layout);layout=structuredClone(l);commit(before);};
    const render=()=>{
      list.replaceChildren();
      const all=readBlueprints();
      if(!all.length){const p=document.createElement('p');p.textContent='Nothing saved yet.';p.style.cssText='margin:4px 0;font-size:.75rem';list.append(p);return;}
      all.forEach((bp,index)=>{
        const row=document.createElement('div');row.className='build-bp-row';
        const name=document.createElement('span');name.textContent=bp.name;name.title=bp.name;
        const use=document.createElement('button');use.type='button';use.textContent='Load';
        use.addEventListener('click',()=>{if(Object.keys(layout.tiles).length&&!window.confirm('Replace your current design with "'+bp.name+'"? You can Undo.'))return;load(bp.layout);status.textContent='Loaded "'+bp.name+'".';});
        const share=document.createElement('button');share.type='button';share.textContent='Share';
        share.addEventListener('click',async()=>{const code=encodeHome(bp.layout);try{await navigator.clipboard.writeText(code);status.textContent='Home code copied. Send it to a friend.';}catch{window.prompt('Copy this home code',code);}});
        const del=document.createElement('button');del.type='button';del.textContent='Delete';
        del.addEventListener('click',()=>{if(!window.confirm('Delete "'+bp.name+'"?'))return;const next=readBlueprints();next.splice(index,1);writeBlueprints(next);render();});
        row.append(name,use,share,del);list.append(row);
      });
    };
    wrap.querySelector('[data-bp-save]').addEventListener('click',()=>{
      if(!Object.keys(layout.tiles).length){status.textContent='Build something first, then save it.';return;}
      const name=(window.prompt('Name this blueprint','My home')||'').trim().slice(0,30);
      if(!name)return;
      const next=readBlueprints().filter(bp=>bp.name!==name);
      next.unshift({name,layout:structuredClone(layout),saved:Date.now()});
      try{writeBlueprints(next);render();status.textContent='Saved "'+name+'".';}catch{status.textContent='Could not save on this device.';}
    });
    wrap.querySelector('[data-bp-import]').addEventListener('click',()=>{
      const code=window.prompt('Paste a home code from a friend');
      if(!code)return;
      const imported=decodeHome(code,size);
      if(!imported){status.textContent='That code did not work.';return;}
      load(imported);status.textContent='Imported a home. Save it as a blueprint to keep it.';
    });
    render();
    const openBp=document.createElement('button');openBp.type='button';openBp.className='build-presets-open';openBp.textContent='My blueprints';
    const closeBp=()=>{wrap.hidden=true;};
    wrap.querySelector('[data-sheet-close]').addEventListener('click',closeBp);
    wrap.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();closeBp();}});
    openBp.addEventListener('click',()=>{render();wrap.hidden=false;});
    dragScroll(wrap);
    dialog.append(wrap);
    dialog.querySelector('.build-sidebar').append(openBp);
  }
  templateButton.addEventListener('click',()=>{
    const before=structuredClone(layout);
    layout=emptyLot();
    const ox=Math.floor((size-6)/2),oz=Math.floor((size-5)/2);
    for(let i=ox;i<ox+6;i++)for(let j=oz;j<oz+5;j++)layout.tiles[i+','+j]='planks';
    for(let i=ox;i<ox+6;i++){
      layout.edges['h,'+i+','+oz]='wall';
      layout.edges['h,'+i+','+(oz+5)]=i===ox+2?'door':i===ox+4?'window':'wall';
    }
    for(let j=oz;j<oz+5;j++){
      layout.edges['v,'+ox+','+j]='wall';layout.edges['v,'+(ox+6)+','+j]='wall';
    }
    layout.items[(ox+1)+','+(oz+2)]={kind:'table',rotation:0};
    layout.items[(ox+4)+','+(oz+4)]={kind:'planter',rotation:0};
    layout.roof=true;
    commit(before);
  });
  dialog.querySelector('[data-save]').addEventListener('click',()=>{
    try{
      saveBuildLot(layout);
      dirty=false;
      onSave(layout);
      finish();
    }catch{
      status.textContent='Could not save on this device.';
    }
  });
  function finish(){
    if(walking){walking=false;cancelAnimationFrame(walkLoop);dialog.classList.remove('walk-build');placeButton.hidden=true;walkButton.setAttribute('aria-pressed','false');}
    dialog.close();
    onClose();
  }
  function close(){
    if(dirty&&!window.confirm('Discard unsaved build changes?'))return;
    finish();
  }
  dialog.querySelector('[data-close]').addEventListener('click',close);
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});

  return {open(){
    walking=false;dialog.classList.remove('walk-build');placeButton.hidden=true;
    layout=loadBuildLot()??emptyLot();
    history=[];future=[];dirty=false;stroke=null;
    setFloor(1);
    status.textContent='';
    setCatalog(true);
    hoverKey='';
    overhead.setAttribute('aria-pressed','true');
    cutaway.setAttribute('aria-pressed','true');
    dialog.querySelector('.build-instructions').textContent=tools[tool][1];
    switchView(true);
    dialog.showModal();
  },get active(){return dialog.open;},get walking(){return walking;}};
}
