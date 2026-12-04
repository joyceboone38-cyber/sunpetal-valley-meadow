// The in-game island map: land, hills, lakes, rivers, the loop road, lots, zones and a pulsing marker for you.
// Tap a named place to walk there. Open with the Map button or the M key.
import {worldPlan,lotPosition,ringRoute} from './reef-world-plan.js';
import {riverPaths,seaStart} from './reef-world-water.js';
import {relief} from './reef-relief.js';
import {seabedPads,seabedFrame,homeLots} from './reef-seabed-layout.js';
import {BUS_STOPS} from './reef-bus.js';

const S=720,HALF=170,K=S/(HALF*2);
const px=(x,z)=>[(x+HALF)*K,(z+HALF)*K];
const PLACES=[
  {id:'hub',label:'Town Center',x:0,z:-14,go:{x:0,z:6}},
  {id:'entrance',label:'Town Entrance',x:0,z:40,go:{x:0,z:46}},
  {id:'lots',label:'Your Lots',x:0,z:88,go:{x:0,z:68}},
  {id:'events',label:'Events Area',x:-112,z:56,go:{x:-110,z:52}},
  {id:'farm',label:'Farm Zone',x:108,z:-6,note:'soon',go:{x:104,z:4}},
  {id:'fishing',label:'Fishing Village',x:0,z:126,note:'soon',go:{x:0,z:120}},
  {id:'pier',label:'Farm Island pier',x:52,z:94,go:{x:52,z:93}},
  {id:'mountains',label:'Mountains and Onsen',x:0,z:-136,note:'after Christmas'}
];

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
  let mode='walk',fromStop=null;
  const style=document.createElement('style');
  style.textContent=`#map-open{}#map-dialog{width:min(780px,calc(100vw - 20px));max-width:none;padding:14px;max-height:calc(100dvh - 20px);overflow:auto}
#map-dialog h2{margin:0 0 8px;font:italic bold 1.35rem Georgia,serif}#map-wrap{position:relative;width:100%;aspect-ratio:1;border-radius:14px;overflow:hidden;box-shadow:0 0 0 3px #fff8}
#map-wrap canvas{position:absolute;inset:0;width:100%;height:100%;display:block}#map-hint{margin:8px 0 0;font-size:.85rem;opacity:.85}
#map-close{position:absolute;top:10px;right:12px}`;
  document.head.append(style);
  const dialog=document.createElement('dialog');dialog.id='map-dialog';dialog.className='glass';
  dialog.innerHTML='<button type="button" id="map-close" aria-label="Close map">Close</button><h2 id="map-title">Sunpetal Island</h2><div id="map-wrap"></div><p id="map-hint">Tap a place to walk there. M or Esc closes the map.</p>';
  document.body.append(dialog);
  const wrap=dialog.querySelector('#map-wrap');
  const base=drawBase();
  const layer=document.createElement('canvas');layer.width=layer.height=S;
  wrap.append(base,layer);
  const g=layer.getContext('2d');
  const hit=[],busHit=[];
  const labels=()=>{
    hit.length=0;
    g.font='700 17px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
    for(const p of PLACES){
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
    busHit.length=0;
    for(const st of BUS_STOPS){
      const [a,b]=px(st.x,st.z),here=fromStop&&fromStop.id===st.id,sel=mode==='bus'&&!here;
      const r=sel?15+Math.sin(t/300)*1.5:11;
      g.fillStyle=here?'#9aa7b4':'#2f7fc4';g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(a,b,r,0,7);g.fill();g.stroke();
      g.fillStyle='#fff';g.fillRect(a-6,b-5,12,8);g.fillStyle=here?'#9aa7b4':'#2f7fc4';g.fillRect(a-4,b-3,3,3);g.fillRect(a+1,b-3,3,3);
      g.fillStyle='#fff';g.beginPath();g.arc(a-3.5,b+4.5,1.6,0,7);g.arc(a+3.5,b+4.5,1.6,0,7);g.fill();
      if(mode==='bus'){
        g.font='700 15px Georgia,serif';const w=g.measureText(st.name).width+14;
        g.fillStyle=here?'#e5eaef':'#fff';g.strokeStyle='#2f7fc4';g.lineWidth=2;g.beginPath();g.roundRect(a-w/2,b+r+3,w,22,11);g.fill();g.stroke();
        g.fillStyle='#1f5f9a';g.fillText(here?st.name+' (you are here)':st.name,a,b+r+15);
        if(!here)busHit.push({st,x0:a-Math.max(w/2,r),x1:a+Math.max(w/2,r),y0:b-r,y1:b+r+25});
      }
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
  const open=(opts={})=>{
    if(dialog.open)return;
    mode=opts.bus?'bus':'walk';fromStop=opts.from||null;
    dialog.querySelector('#map-title').textContent=mode==='bus'?'Where to? Pick a bus stop':'Sunpetal Island';
    dialog.querySelector('#map-hint').textContent=mode==='bus'?'Tap a blue stop to ride there. Esc closes the map.':'Tap a place to walk there. Blue dots are bus stops. M or Esc closes the map.';
    dialog.showModal();raf=requestAnimationFrame(frame);
  };
  const close=()=>{if(dialog.open)dialog.close();};
  dialog.addEventListener('close',()=>cancelAnimationFrame(raf));
  dialog.querySelector('#map-close').addEventListener('click',close);
  layer.addEventListener('click',event=>{
    const r=layer.getBoundingClientRect(),x=(event.clientX-r.left)/r.width*S,y=(event.clientY-r.top)/r.height*S;
    const bh=busHit.find(h=>x>=h.x0&&x<=h.x1&&y>=h.y0&&y<=h.y1);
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
