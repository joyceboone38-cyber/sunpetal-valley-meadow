import {buildLot,emptyLot,loadBuildLot,saveBuildLot} from './reef-build-lot.js';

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
  erase:['Erase','Tap a tile or edge to remove a piece.']
};
const catalog={
  Structure:['wall','door','window','roof'],
  Surfaces:['floor','planks','path'],
  Outdoors:['fence','stone','planter'],
  Furniture:['table','shelf']
};
const swatches={
  wall:'#ead4a9',door:'#a47759',window:'#92c7c7',roof:'#986177',
  floor:'#dab585',planks:'#ad7954',path:'#a2825e',
  fence:'#b28660',stone:'#768b5e',planter:'#79a35c',
  table:'#b37a58',shelf:'#9b687d'
};
const sizePx=512;
const spacing=sizePx/size;

export function createBuildMode({onSave,onClose}){
  const dialog=document.createElement('dialog');
  dialog.className='build-mode glass';
  dialog.setAttribute('aria-labelledby','build-title');
  dialog.innerHTML=`
    <div class="build-heading"><h2 id="build-title">Build Mode</h2><button type="button" data-close>Close</button></div>
    <div class="build-content">
      <div class="build-board"><canvas width="512" height="512" aria-label="Building grid"></canvas></div>
      <div class="build-sidebar">
        <h3 class="build-catalog-title">Build Catalog</h3>
        <div class="build-categories" role="group" aria-label="Catalog categories"></div>
        <div class="build-tools" role="group" aria-label="Catalog pieces"></div>
        <p class="build-instructions"></p>
        <div class="build-history"><button type="button" data-undo>Undo</button><button type="button" data-redo>Redo</button><button type="button" data-rotate>Rotate</button><button type="button" data-erase>Erase</button></div>
        <button type="button" data-template>Quick cottage</button>
        <p class="build-status" role="status"></p>
        <button type="button" data-save>Save &amp; play</button>
      </div>
    </div>`;
  document.body.append(dialog);
  const canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d');
  const status=dialog.querySelector('.build-status');
  const selectors=dialog.querySelector('.build-tools');
  const undo=dialog.querySelector('[data-undo]'),redo=dialog.querySelector('[data-redo]');
  const rotate=dialog.querySelector('[data-rotate]');
  const categories=dialog.querySelector('.build-categories');
  const erase=dialog.querySelector('[data-erase]');
  const buttons=new Map([['erase',erase]]);
  let layout=emptyLot(),history=[],future=[],tool='wall',rotation=0,stroke,dirty=false;

  function draw(){
    ctx.fillStyle='#a9b68a';ctx.fillRect(0,0,sizePx,sizePx);
    for(const key of Object.keys(layout.tiles)){
      const [x,z]=key.split(',').map(Number);
      ctx.fillStyle=layout.tiles[key]==='path'?'#a2825e':layout.tiles[key]==='planks'?'#ad7954':(x+z)%2?'#d3aa78':'#dab585';
      ctx.fillRect(x*spacing,z*spacing,spacing,spacing);
    }
    ctx.beginPath();
    for(let i=0;i<=size;i++){
      const j=i*spacing;
      ctx.moveTo(j,0);ctx.lineTo(j,sizePx);ctx.moveTo(0,j);ctx.lineTo(sizePx,j);
    }
    ctx.lineWidth=1.5;ctx.strokeStyle='#46583c70';ctx.stroke();
    if(layout.roof){
      ctx.strokeStyle='#784868';ctx.setLineDash([6,4]);
      ctx.strokeRect(3,3,sizePx-6,sizePx-6);ctx.setLineDash([]);
    }
    for(const [key,kind] of Object.entries(layout.edges)){
      const [axis,x,z]=key.split(',');
      const px=+x*spacing,pz=+z*spacing;
      ctx.beginPath();ctx.moveTo(px,pz);ctx.lineTo(px+(axis==='h'?spacing:0),pz+(axis==='v'?spacing:0));
      ctx.strokeStyle={wall:'#80533d',door:'#f2dfaa',window:'#a6e3df',fence:'#ae824d',stone:'#60794b'}[kind];
      ctx.lineWidth=['fence','stone'].includes(kind)?5:9;
      ctx.setLineDash(kind==='door'?[6,5]:[]);
      ctx.stroke();ctx.setLineDash([]);
    }
    for(const [key,item] of Object.entries(layout.items)){
      const [x,z]=key.split(',').map(Number);
      const px=(x+.5)*spacing,pz=(z+.5)*spacing;
      ctx.fillStyle=item.kind==='table'?'#754e38':item.kind==='shelf'?'#804c79':'#567247';
      const w=item.rotation%2===0?38:26,h=item.rotation%2===0?26:38;
      ctx.fillRect(px-w/2,pz-h/2,w,h);
    }
    undo.disabled=!history.length;redo.disabled=!future.length;
    rotate.disabled=!['table','planter','shelf'].includes(tool);
    for(const [kind,button] of buttons)button.setAttribute('aria-pressed',String(kind==='roof'?layout.roof:kind===tool));
  }

  function commit(before){
    if(JSON.stringify(before)===JSON.stringify(layout))return;
    history.push(before);
    future=[];
    dirty=true;
    status.textContent='Unsaved changes';
    draw();
  }

  function selectTool(kind){
    if(kind==='roof'){
      const before=structuredClone(layout);
      layout.roof=!layout.roof;
      commit(before);
    }else tool=kind;
    dialog.querySelector('.build-instructions').textContent=tools[kind][1];
    draw();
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
      swatch.style.setProperty('--swatch',swatches[kind]);
      swatch.setAttribute('aria-hidden','true');
      button.append(swatch,tools[kind][0]);
      button.addEventListener('click',()=>selectTool(kind));
      buttons.set(kind,button);
      cards.append(button);
    }
    sections.set(name,{tab,cards});
    tab.addEventListener('click',()=>{
      showCategory(name);
      if(!kinds.includes(tool))selectTool(kinds[0]);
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
    if(['wall','fence','stone'].includes(tool)){
      const dx=Math.abs(x-ax),dz=Math.abs(z-az);
      const horizontal=dx+dz<.22?nearestEdge(ax,az).startsWith('h'):dx>=dz;
      const from=Math.floor(horizontal?Math.min(x,ax):Math.min(z,az));
      const to=Math.floor(horizontal?Math.max(x,ax):Math.max(z,az));
      for(let i=from;i<=to;i++){
        const key=horizontal?'h,'+i+','+Math.round(az):'v,'+Math.round(ax)+','+i;
        layout.edges[key]=tool;
      }
    }else if(['floor','path','planks'].includes(tool)){
      for(let j=Math.floor(Math.min(z,az));j<=Math.floor(Math.max(z,az));j++){
        for(let i=Math.floor(Math.min(x,ax));i<=Math.floor(Math.max(x,ax));i++)layout.tiles[i+','+j]=tool;
      }
    }else if(tool==='door'||tool==='window'){
      const key=nearestEdge(x,z);
      if(['wall','door','window'].includes(layout.edges[key]))layout.edges[key]=tool;
      else status.textContent='Draw a wall here first.';
    }else if(tool==='erase'){
      const edge=nearestEdge(x,z);
      if(Math.min(Math.abs(x-Math.round(x)),Math.abs(z-Math.round(z)))<.22&&layout.edges[edge])delete layout.edges[edge];
      else if(layout.items[cellKey])delete layout.items[cellKey];
      else delete layout.tiles[cellKey];
    }else layout.items[cellKey]={kind:tool,rotation};
    draw();
  }

  canvas.addEventListener('pointerdown',event=>{
    if(stroke||event.button!==0)return;
    canvas.setPointerCapture(event.pointerId);
    stroke={start:gridPoint(event),before:structuredClone(layout),id:event.pointerId};
    paint(stroke.start);
  });
  canvas.addEventListener('pointermove',event=>{
    if(stroke?.id===event.pointerId&&['wall','fence','stone','floor','path','planks'].includes(tool))paint(gridPoint(event));
  });
  canvas.addEventListener('pointerup',event=>{
    if(stroke?.id!==event.pointerId)return;
    const {before}=stroke;stroke=null;commit(before);
  });
  canvas.addEventListener('pointercancel',()=>{
    if(!stroke)return;
    layout=stroke.before;stroke=null;draw();
  });
  undo.addEventListener('click',()=>{
    if(!history.length)return;
    future.push(layout);layout=history.pop();dirty=true;draw();
  });
  redo.addEventListener('click',()=>{
    if(!future.length)return;
    history.push(layout);layout=future.pop();dirty=true;draw();
  });
  rotate.addEventListener('click',()=>{
    rotation=(rotation+1)%4;status.textContent=rotation*90+'° for the next object';
  });
  dialog.querySelector('[data-template]').addEventListener('click',()=>{
    const before=structuredClone(layout);
    layout=emptyLot();
    for(let i=1;i<7;i++)for(let j=1;j<6;j++)layout.tiles[i+','+j]=true;
    for(let i=1;i<7;i++){
      layout.edges['h,'+i+',1']='wall';
      layout.edges['h,'+i+',6']=i===3?'door':i===5?'window':'wall';
    }
    for(let j=1;j<6;j++){
      layout.edges['v,1,'+j]='wall';layout.edges['v,7,'+j]='wall';
    }
    layout.items['2,3']={kind:'table',rotation:0};
    layout.items['5,5']={kind:'planter',rotation:0};
    layout.roof=true;
    commit(before);
  });
  dialog.querySelector('[data-save]').addEventListener('click',()=>{
    try{
      saveBuildLot(layout);
      dirty=false;
      onSave(layout);
      dialog.close();
    }catch{
      status.textContent='Could not save on this device.';
    }
  });
  function close(){
    if(dirty&&!window.confirm('Discard unsaved build changes?'))return;
    dialog.close();
  }
  dialog.querySelector('[data-close]').addEventListener('click',close);
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  dialog.addEventListener('close',onClose);

  return {open(){
    layout=loadBuildLot()??emptyLot();
    history=[];future=[];dirty=false;stroke=null;
    status.textContent='';
    dialog.querySelector('.build-instructions').textContent=tools[tool][1];
    draw();
    dialog.showModal();
  },get active(){return dialog.open;}};
}
