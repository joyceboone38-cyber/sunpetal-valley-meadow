// The in-game island map: land, hills, lakes, rivers, the loop road, lots, zones and a pulsing marker for you.
// Tap a named place to walk there. Open with the Map button or the M key.
import { COMPACT,compactX,compactZ,coastWalkSamples } from './sunpetal-compact-map.mjs';
import {worldPlan,lotPosition,ringRoute} from './reef-world-plan.js';
import {riverPaths,seaStart} from './reef-world-water.js';
import {relief} from './reef-relief.js';
import {seabedPads,seabedFrame,homeLots} from './reef-seabed-layout.js';
import {BUS_STOPS} from './reef-bus.js';
import {OLD_LAYOUT} from './layout-switch.js';
import {RIVERS,PATHS,PONDS,BRIDGES,FESTIVAL_TREE_AT} from './world-terrain.js';
import {loadWorldGround} from './world-ground.js?v=compact-coast-1';
import {HUB} from './hub-layout.js';
import {COOKOUTS,COOKOUT_TRANSIT} from './biome-cookout-data.mjs';
import {createPlazaAtlas} from './book-atlas.mjs?v=storybook-3';

// The cleared map covers the whole 800 m biome map; the old island map was 340 m.
const S=720,HALF=OLD_LAYOUT?170:400,TIGHT=COMPACT&&!OLD_LAYOUT;
const K=TIGHT?S/Math.max(compactX.map(400)-compactX.map(-400),compactZ.map(400)-compactZ.map(-400)):S/(HALF*2);
const mx=TIGHT?(compactX.map(400)+compactX.map(-400))/2:0,mz=TIGHT?(compactZ.map(400)+compactZ.map(-400))/2:0;
const px=(x,z)=>[S/2+((TIGHT?compactX.map(x):x)-mx)*K,S/2+((TIGHT?compactZ.map(z):z)-mz)*K];
const PLACES=[
  {id:'hub',label:'Town Center',x:0,z:-14,go:{x:0,z:6}},
  {id:'entrance',label:'Town Entrance',x:0,z:40,go:{x:0,z:46}},
  {id:'lots',label:'Your Lots',x:0,z:88,go:{x:0,z:68}},
  {id:'events',label:'Events Area',x:-112,z:56,go:{x:-110,z:52}},
  {id:'farm',label:'Farm Zone',x:99,z:-40,go:{x:96,z:-27}},
  {id:'fishing',label:'Fishing Village',x:0,z:126,note:'soon',go:{x:0,z:120}},
  {id:'pier',label:'Farm Island pier',x:52,z:94,go:{x:52,z:93}},
  {id:'mountains',label:'Mountains and Onsen',x:0,z:-136,note:'after Christmas'}
];
// Cleared map: area names (not walk targets, the village is too far from them; the bus gets you there).
const BIOME_PLACES=[
  {id:'village',label:'Sunpetal Village',x:0,z:-20},
  {id:'mountain',label:'Snowy Mountain',x:-300,z:-120},
  {id:'desert',label:'Sunstone Desert',x:-60,z:-280},
  {id:'marsh',label:'Willowfen Marsh',x:40,z:200},
  {id:'forest',label:'Forest',x:-240,z:200},
  {id:'hills',label:'East Hills',x:230,z:-80},
  {id:'sea',label:'Sea',x:0,z:360}
];

// Cleared map: drawn from the baked biome map's own colours, with the rivers, dirt paths, bridges and the village on top.
function drawBiomeBase(){
  const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');
  g.fillStyle='#bfe3c8';g.fillRect(0,0,S,S);
  loadWorldGround().then(w=>{
    const img=g.createImageData(w.N,w.N);
    for(let k=0;k<w.N*w.N;k++){
      const i=k%w.N,j=(k/w.N)|0,h=w.H[k],sh=(w.H[Math.min(w.N*w.N-1,k+w.N+1)]-w.H[Math.max(0,k-w.N-1)])*-6;
      img.data[k*4]=w.col[k*3]+sh;img.data[k*4+1]=w.col[k*3+1]+sh;img.data[k*4+2]=w.col[k*3+2]+sh;img.data[k*4+3]=255;}
    const tmpColors=img.data;const tmp=document.createElement('canvas');tmp.width=tmp.height=w.N;tmp.getContext('2d').putImageData(img,0,0);
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    const [a0,b0]=px(w.O,w.O),[a1,b1]=px(w.O+(w.N-1)*w.STEP,w.O+(w.N-1)*w.STEP);if(!TIGHT)g.drawImage(tmp,a0,b0,a1-a0,b1-b0);else{
      const img=g.createImageData(S,S);
      for(let y=0;y<S;y++)for(let x=0;x<S;x++){
        const u=Math.round((compactX.unmap((x-S/2)/K+mx)-w.O)/w.STEP);
        const v=Math.round((compactZ.unmap((y-S/2)/K+mz)-w.O)/w.STEP);
        if(u<0||v<0||u>=w.N||v>=w.N)continue;
        img.data.set(tmpColors.subarray((v*w.N+u)*4,(v*w.N+u)*4+4),(y*S+x)*4);
      }
      g.putImageData(img,0,0);
    }
    g.lineCap='round';g.lineJoin='round';
    const line=(pts,col,wd)=>{g.strokeStyle=col;g.lineWidth=wd;g.beginPath();pts.forEach(([x,z],i)=>{const [a,b]=px(x,z);i?g.lineTo(a,b):g.moveTo(a,b);});g.stroke();};
    for(const r of RIVERS){line(r.pts,'#5fb6d4',Math.max(3,r.hw*2*K));}
    for(const [x,z,rx,rz] of PONDS){const [a,b]=px(x,z);g.fillStyle='#5fb6d4';g.beginPath();g.ellipse(a,b,rx*K,rz*K,0,0,7);g.fill();}
    for(const p of PATHS){line(p.pts,'#fff6e2',5);line(p.pts,'#c9a77a',3);}
    if(TIGHT){const shore=coastWalkSamples(2);line(shore,'#fff6e2',5);line(shore,'#b88e62',2.8);}
    for(const b of BRIDGES){const [a,c]=px(b.x,b.z);g.save();g.translate(a,c);g.rotate(-b.yaw);g.fillStyle='#8a6240';g.fillRect(-3,-b.half*K,6,b.half*2*K);g.restore();}
    // the village
    const [ha,hb]=px(HUB.x0,HUB.z0),[hc,hd]=px(HUB.x0+HUB.nx-1,HUB.z0+HUB.nz-1);
    g.fillStyle='#f4e6cc';g.strokeStyle='#ffffff';g.lineWidth=3;g.beginPath();g.roundRect(ha+(hc-ha)*.18,hb+(hd-hb)*.12,(hc-ha)*.64,(hd-hb)*.66,10);g.fill();g.stroke();
    g.fillStyle='#d9704f';for(const [x,z] of [[-25,-5],[25,-5],[-20,-30],[20,-30],[-20,35],[20,35],[0,-25],[-35,0],[35,0]]){const [a,b]=px(x,z);g.fillRect(a-3,b-3,6,6);}
    const [ta,tb]=px(FESTIVAL_TREE_AT.x,FESTIVAL_TREE_AT.z);g.fillStyle='#2f7d55';g.beginPath();g.moveTo(ta,tb-9);g.lineTo(ta+6,tb+5);g.lineTo(ta-6,tb+5);g.fill();
  }).catch(e=>console.error('map',e));
  return c;
}
function drawBase(){
  const c=document.createElement('canvas');c.width=c.height=S;
  const g=c.getContext('2d');
  g.fillStyle='#8fd6e4';g.fillRect(0,0,S,S);
  // land with hills shaded from the real relief grid
  const img=g.createImageData(S/2,S/2);
  for(let j=0;j<S/2;j++)for(let i=0;i<S/2;i++){
    const x=i/(S/2)*HALF*2-HALF,z=j/(S/2)*HALF*2-HALF;
    const sea=z>seaStart+3-Math.min(12,Math.abs(x)*.03);
    const h=relief(x,z),t=Math.min(1,h/8);
    let r,gr,b;
    if(sea){r=143;gr=214;b=228;}
    else{
      const grass=[170,212,142],hill=[128,170,108],peak=[205,196,150];
      const m=t<.5?t*2:1,n=t<.5?0:(t-.5)*2;
      r=grass[0]+(hill[0]-grass[0])*m+(peak[0]-hill[0])*n;
      gr=grass[1]+(hill[1]-grass[1])*m+(peak[1]-hill[1])*n;
      b=grass[2]+(hill[2]-grass[2])*m+(peak[2]-hill[2])*n;
      const shade=(relief(x+2,z+2)-relief(x-2,z-2))*7;r+=shade;gr+=shade;b+=shade;
    }
    const o=(j*(S/2)+i)*4;img.data[o]=r;img.data[o+1]=gr;img.data[o+2]=b;img.data[o+3]=255;
  }
  const tmp=document.createElement('canvas');tmp.width=tmp.height=S/2;tmp.getContext('2d').putImageData(img,0,0);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(tmp,0,0,S,S);
  // coast line softness
  g.strokeStyle='#ffffffaa';g.lineWidth=3;
  // rivers
  g.lineCap='round';g.lineJoin='round';
  for(const r of riverPaths){
    g.strokeStyle='#6fc3db';g.lineWidth=9*K/2;g.beginPath();
    r.pts.forEach(([x,z],i)=>{const [a,b]=px(x,z);i?g.lineTo(a,b):g.moveTo(a,b);});g.stroke();
    g.strokeStyle='#a9e6ee';g.lineWidth=4*K/2;g.stroke();
  }
  // lakes
  for(const l of worldPlan.lakes){
    const [a,b]=px(l.x,l.z);
    g.fillStyle='#6fc3db';g.beginPath();g.ellipse(a,b,l.rx*K*1.02,l.rz*K*1.02,0,0,7);g.fill();
    g.fillStyle='#a9e6ee';g.beginPath();g.ellipse(a,b,l.rx*K*.72,l.rz*K*.72,0,0,7);g.fill();
    g.strokeStyle='#ffffffcc';g.lineWidth=2;g.beginPath();g.ellipse(a,b,l.rx*K*1.02,l.rz*K*1.02,0,0,7);g.stroke();
  }
  // roads
  const road=(pts,w)=>{g.strokeStyle='#fff6e2';g.lineWidth=w;g.beginPath();pts.forEach(([x,z],i)=>{const [a,b]=px(x,z);i?g.lineTo(a,b):g.moveTo(a,b);});g.stroke();g.strokeStyle='#d8c4a0';g.lineWidth=w*.45;g.stroke();};
  road(ringRoute(60),7);
  for(const s of [[[0,50],[0,66],[0,92],[0,126]],[[0,-12],[0,-40],[0,-66],[0,-90]],[[-33,6],[-50,4],[-66,0],[-86,2],[-100,10],[-108,30],[-112,52]],[[38,7],[52,3],[66,0],[90,2],[110,4]]])road(s,5);
  // bridges
  for(const b of worldPlan.bridges||[]){const [a,c]=px(b.x,b.z);g.fillStyle='#b98757';g.fillRect(a-b.len*K/2,c-3,b.len*K,6);}
  // hub pads
  for(const p of seabedPads){
    const [a,b]=px(p.x,p.z);
    g.fillStyle=p.kind==='plaza'?'#ffd9e6':'#e8dcc4';g.strokeStyle='#ffffffcc';g.lineWidth=2;
    g.beginPath();g.arc(a,b,Math.max(5,p.r*K*.6),0,7);g.fill();g.stroke();
  }
  // lots
  for(const l of homeLots){
    const [a,b]=px(l.x,l.z),s=12*K;
    g.fillStyle=l.player?'#ff9fc4':'#a9cf8e';g.strokeStyle='#ffffff';g.lineWidth=2.5;
    g.beginPath();g.roundRect(a-s/2,b-s/2,s,s,4);g.fill();g.stroke();
    g.fillStyle='#fff';g.beginPath();g.moveTo(a-s*.28,b+s*.05);g.lineTo(a,b-s*.3);g.lineTo(a+s*.28,b+s*.05);g.lineTo(a+s*.2,b+s*.05);g.lineTo(a+s*.2,b+s*.28);g.lineTo(a-s*.2,b+s*.28);g.lineTo(a-s*.2,b+s*.05);g.closePath();g.fill();
  }
  // events flower field
  const f=worldPlan.events.flowerField,[fa,fb]=px(f.x,f.z);
  for(let i=0;i<60;i++){const a=i*2.399,r=Math.sqrt(i/60);g.fillStyle=['#ff9fc4','#ffd36e','#fff'][i%3];g.beginPath();g.arc(fa+Math.cos(a)*r*f.rx*K,fb+Math.sin(a)*r*f.rz*K,2.2,0,7);g.fill();}
  return c;
}

export function createWorldMap({getPlayer,walkTo,canWalk=()=>true,onBus=()=>{}}){
  let mode='walk',fromStop=null;const places=OLD_LAYOUT?PLACES:BIOME_PLACES;
  const style=document.createElement('style');
  style.textContent=`#map-open{}#map-dialog{width:min(780px,calc(100vw - 20px));max-width:none;padding:14px;max-height:calc(100dvh - 20px);overflow:auto}
#map-dialog h2{margin:0 0 8px;font:italic bold 1.35rem Georgia,serif}#map-wrap{position:relative;width:min(100%,calc(100dvh - 130px));margin:0 auto;aspect-ratio:1;border-radius:14px;overflow:hidden;box-shadow:0 0 0 3px #fff8}
#map-wrap canvas{position:absolute;inset:0;width:100%;height:100%;display:block}#map-hint{margin:8px 0 0;font-size:.85rem;opacity:.85}
#map-close{position:absolute;top:10px;right:12px}
#bus-destinations{margin:8px 0 12px}#bus-destinations[hidden]{display:none!important}
#bus-destinations h3{font:700 .9rem Georgia,serif;margin:9px 0 5px;color:#526451}
#bus-destinations .dest-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
#bus-destinations button{min-height:44px;padding:6px 8px;border-radius:10px;border:1px solid #aec5aa;color:#2c5934;background:#f2faeb;font:600 .9rem system-ui;white-space:normal;line-height:1.15}
#bus-destinations button:disabled{opacity:.55}#bus-destinations button:focus-visible{outline:3px solid #2f7fc4}
#map-dialog.bus-map #map-wrap{width:min(100%,400px)}`;
  document.head.append(style);
  const dialog=document.createElement('dialog');dialog.id='map-dialog';dialog.className='glass';
  dialog.innerHTML='<button type="button" id="map-close" aria-label="Close map">Close</button><h2 id="map-title">Sunpetal Island</h2><div id="map-wrap"></div><p id="map-hint">Tap a place to walk there. M or Esc closes the map.</p>';
  document.body.append(dialog);
  const wrap=dialog.querySelector('#map-wrap');
  const destinations=document.createElement('section');destinations.id='bus-destinations';destinations.hidden=true;
  destinations.setAttribute('aria-label','Bus destinations');dialog.insertBefore(destinations,wrap);
  function renderDestinations(){
    destinations.hidden=mode!=='bus';if(mode!=='bus')return;
    destinations.replaceChildren();
    const labels=new Map(OLD_LAYOUT?[]:COOKOUT_TRANSIT.map(a=>[a.stop,COOKOUTS.find(s=>s.id===a.site)?.label]));
    const groups=OLD_LAYOUT?[['Destinations',BUS_STOPS]]:[['Cookouts and picnic areas',COOKOUT_TRANSIT.map(a=>BUS_STOPS.find(st=>st.id===a.stop)).filter(Boolean)],['Other stops',BUS_STOPS.filter(st=>!labels.has(st.id))]];
    for(const [title,stops] of groups){
      const h=document.createElement('h3');h.textContent=title;destinations.append(h);
      const grid=document.createElement('div');grid.className='dest-grid';
      for(const st of stops){
        const b=document.createElement('button');b.type='button';
        const label=labels.get(st.id)||st.name;const here=fromStop?.id===st.id;
        b.textContent=label+(here?' (Here)':'');b.disabled=here;b.setAttribute('aria-label',here?label+' — you are here':'Take the bus to '+label);
        b.onclick=()=>{close();onBus(st);};grid.append(b);
      }
      destinations.append(grid);
    }
  }
  const atlas=OLD_LAYOUT?null:createPlazaAtlas(document,()=>{const p=getPlayer();return p?.space==='outdoor'?{x:p.x-seabedFrame.x,z:p.z-seabedFrame.z}:null;});
  const viewbar=document.createElement('nav');viewbar.className='book-viewbar';viewbar.hidden=true;
  viewbar.setAttribute('aria-label','Map view');
  const switchers=new Map();
  for(const [k,label] of [['plaza','Plaza shops'],['valley','Valley map']]){
    const b=document.createElement('button');b.type='button';b.textContent=label;
    b.onclick=()=>setView(k);switchers.set(k,b);viewbar.append(b);
  }
  if(atlas){const label=document.createElement('p');label.className='atlas-eyebrow';label.textContent='SUNPETAL FIELD GUIDE  /  TOWN PLATE 01';dialog.insertBefore(label,dialog.querySelector('#map-title'));dialog.insertBefore(viewbar,wrap);dialog.insertBefore(atlas.root,wrap);atlas.root.hidden=true;}
  let selectedView='plaza';

  const base=OLD_LAYOUT?drawBase():drawBiomeBase();
  const layer=document.createElement('canvas');layer.width=layer.height=S;
  wrap.append(base,layer);
  const g=layer.getContext('2d');
  const hit=[],busHit=[];
  const labels=()=>{
    hit.length=0;
    g.font='700 17px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
    for(const p of places){
      const [a,b]=px(p.x,p.z);
      const text=p.label+(p.note?' ('+p.note+')':'');
      const w=g.measureText(text).width+16;
      g.fillStyle=p.note?'#ffffffcc':'#fff';g.strokeStyle=p.go?'#e0668f':'#9aa';g.lineWidth=2;
      g.beginPath();g.roundRect(a-w/2,b-13,w,26,13);g.fill();g.stroke();
      g.fillStyle=p.go?'#9a3157':'#667';g.fillText(text,a,b+1);
      if(p.go)hit.push({p,x0:a-w/2,x1:a+w/2,y0:b-13,y1:b+13});
    }
  };
  let raf=0,t0=0;
  const frame=t=>{
    g.clearRect(0,0,S,S);if(mode==='walk')labels();else hit.length=0;
    if(!OLD_LAYOUT&&mode==='walk'){
      const short={meadow:'Meadow',forest:'Forest',coast:'Coast',marsh:'Marsh',lakeside:'Lake',snow:'Snow'};
      for(const s of COOKOUTS){const [a,b]=px(...s.local);g.fillStyle='#b86a28';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(a,b,6,0,Math.PI*2);g.fill();g.stroke();
        g.font='700 10px system-ui';g.textAlign='center';g.textBaseline='middle';g.strokeStyle='#fff';g.lineWidth=3;const dy=['lakeside','meadow','snow'].includes(s.id)?-11:12;g.strokeText(short[s.id],a,b+dy);g.fillStyle='#78441f';g.fillText(short[s.id],a,b+dy);}
    }
    busHit.length=0;
    for(const st of BUS_STOPS){
      const [a,b]=px(st.x,st.z),here=fromStop&&fromStop.id===st.id,sel=mode==='bus'&&!here;
      const r=sel?15+Math.sin(t/300)*1.5:11;
      g.fillStyle=here?'#9aa7b4':'#2f7fc4';g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(a,b,r,0,7);g.fill();g.stroke();
      g.fillStyle='#fff';g.fillRect(a-6,b-5,12,8);g.fillStyle=here?'#9aa7b4':'#2f7fc4';g.fillRect(a-4,b-3,3,3);g.fillRect(a+1,b-3,3,3);
      g.fillStyle='#fff';g.beginPath();g.arc(a-3.5,b+4.5,1.6,0,7);g.arc(a+3.5,b+4.5,1.6,0,7);g.fill();
      if(mode==='bus'&&!here)busHit.push({st,x:a,y:b,r:r+3});
    }
    const pl=getPlayer();
    if(pl&&pl.space==='outdoor'){
      const [a,b]=px(pl.x-seabedFrame.x,pl.z-seabedFrame.z),pulse=(Math.sin(t/260)+1)/2;
      g.fillStyle='#ff5c9a44';g.beginPath();g.arc(a,b,12+pulse*8,0,7);g.fill();
      g.fillStyle='#ff3d86';g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(a,b,7,0,7);g.fill();g.stroke();
      g.font='700 14px Georgia,serif';g.fillStyle='#fff';g.strokeStyle='#9a3157';g.lineWidth=4;g.strokeText('You',a,b-20);g.fillText('You',a,b-20);
    }
    raf=requestAnimationFrame(frame);
  };
  function setView(which){
    selectedView=which;
    const isAtlas=Boolean(atlas&&mode==='walk'&&which==='plaza');
    viewbar.hidden=!(atlas&&mode==='walk');
    dialog.classList.toggle('book-plaza',isAtlas);
    dialog.classList.toggle('bus-map',mode==='bus');renderDestinations();
    wrap.hidden=isAtlas;
    if(atlas)atlas.root.hidden=!isAtlas;
    for(const [id,b] of switchers)b.setAttribute('aria-pressed',String(id===which));
    dialog.querySelector('#map-title').textContent=mode==='bus'?'Where to? Pick a bus stop':isAtlas?'Sunpetal Plaza':OLD_LAYOUT?'Sunpetal Island':'Sunpetal Valley';
    dialog.querySelector('#map-hint').textContent=isAtlas?'Tap a shop to see its hours and pin it on the map.':mode==='bus'?'Choose a destination above or tap a blue stop. Picnic areas are a short walk from the bus.':OLD_LAYOUT?'Tap a place to walk there. Blue dots are bus stops.':'Blue dots: bus stops. Orange dots: biome cooking and picnic areas.';
    cancelAnimationFrame(raf);
    if(isAtlas)atlas.refresh();
    else if(dialog.open)raf=requestAnimationFrame(frame);
  }
  const open=(opts={})=>{
    if(dialog.open)return;
    mode=opts.bus?'bus':'walk';fromStop=opts.from||null;
    setView(mode==='bus'?'valley':selectedView);
    dialog.showModal();
    if(!dialog.classList.contains('book-plaza'))raf=requestAnimationFrame(frame);
  };
  const close=()=>{if(dialog.open)dialog.close();};
  dialog.addEventListener('close',()=>cancelAnimationFrame(raf));
  dialog.querySelector('#map-close').addEventListener('click',close);
  layer.addEventListener('click',event=>{
    const r=layer.getBoundingClientRect(),x=(event.clientX-r.left)/r.width*S,y=(event.clientY-r.top)/r.height*S;
    const bh=busHit.filter(h=>Math.hypot(x-h.x,y-h.y)<=h.r).sort((a,b)=>Math.hypot(x-a.x,y-a.y)-Math.hypot(x-b.x,y-b.y))[0];
    if(bh&&mode==='bus'){close();onBus(bh.st);return;}
    const h=mode==='walk'?hit.find(h=>x>=h.x0&&x<=h.x1&&y>=h.y0&&y<=h.y1):null;
    if(!h)return;
    const pl=getPlayer();
    if(!canWalk()||!pl||pl.space!=='outdoor'){return;}
    close();
    walkTo({x:seabedFrame.x+h.p.go.x,z:seabedFrame.z+h.p.go.z});
  });
  return {open,close,toggle:()=>dialog.open?close():open(),isOpen:()=>dialog.open};
}

