// Start-up screen (Joyce's title art): Play continues a saved game or starts a new one; Settings holds New Game and Load save file.
// The story opening (prologue and the arrival flyover) only plays for a new game; Continue skips it.
import {snapshot,validSave,applySave} from './reef-save.js';

const NEW_GAME='sunpetal-new-game';      // sessionStorage: set right before the reload that starts a fresh game
const META='sunpetal-backup-meta';

const hasSave=()=>{try{return ['sunpetal-life-v1','sunpetal-homes-v1','sunpetal-story-v1'].some(k=>localStorage.getItem(k));}catch{return false;}};
const lastPlayed=()=>{try{const t=+localStorage.getItem(META);return t?new Date(t).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'';}catch{return '';}};

let ready=false;document.addEventListener('sunpetal-ready',()=>{ready=true;},{once:true});
let resolveChoice;
// reef3d.js waits on this before it runs any story opening.
window.sunpetalTitle=new Promise(r=>{resolveChoice=r;});

// Hot spots over the buttons painted into the title art, in the art's own pixels (1672 x 941).
const ART={w:1672,h:941,src:'./assets/title-screen.webp'};
const SPOTS={play:[612,596,1062,684],settings:[698,703,972,760],exit:[698,775,972,832]};

function css(){
  const s=document.createElement('style');s.id='title-css';
  s.textContent=`
  body.title-open #game-ui,body.title-open #startup{visibility:hidden}
  .sv-title{position:fixed;inset:0;z-index:9000;overflow:hidden;background:#f6c6d6;font-family:Georgia,'Times New Roman',serif;transition:opacity .7s ease}
  .sv-title.out{opacity:0;pointer-events:none}
  .sv-title::before{content:'';position:absolute;inset:-40px;background:url(${ART.src}) center/cover;filter:blur(18px) saturate(1.1);opacity:.9}
  .sv-title .art{position:absolute;left:0;top:0;transform-origin:0 0;width:${ART.w}px;height:${ART.h}px}
  .sv-title .art img{display:block;width:100%;height:100%;user-select:none;-webkit-user-drag:none}
  .sv-title .spot{position:absolute;background:none;border:0;padding:0;margin:0;cursor:pointer;border-radius:999px;-webkit-tap-highlight-color:transparent}
  .sv-title .spot::after{content:'';position:absolute;inset:-4%;border-radius:inherit;opacity:0;transition:opacity .15s;
    background:radial-gradient(closest-side,rgba(255,250,220,.55),rgba(255,240,200,0));mix-blend-mode:screen}
  .sv-title .spot:hover::after,.sv-title .spot:focus-visible::after{opacity:.6}
  .sv-title .spot:active::after{opacity:1}
  .sv-title .spot:disabled{cursor:default}
  .sv-title .glint{position:absolute;width:6px;height:6px;border-radius:50%;background:#fff6c8;box-shadow:0 0 10px 4px rgba(255,232,150,.8);opacity:0;animation:svTw 4s ease-in-out infinite;pointer-events:none}
  .sv-title .panel{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(360px,calc(100% - 40px));max-height:calc(100% - 24px);overflow:auto;
    padding:16px 20px 14px;border-radius:22px;text-align:center;background:rgba(255,248,236,.96);border:3px solid #e2b768;box-shadow:0 10px 40px rgba(120,40,80,.35);display:none}
  .sv-title.panel-on .panel{display:block}
  .sv-title .panel h2{margin:0 0 6px;color:#9a3157;font-size:22px}
  .sv-title .panel p{margin:0 0 10px;color:#7d4a63;font-size:14px;line-height:1.35}
  .sv-title .panel .btns{display:flex;flex-direction:column;gap:8px;align-items:center}
  .sv-title .panel button{font:inherit;font-size:16px;min-width:210px;padding:8px 18px;border-radius:999px;cursor:pointer;border:2px solid #d9a85a;background:#fffaf0;color:#9a3157}
  .sv-title .panel button.main{background:linear-gradient(#f39ab7,#d9668c);color:#fff;border-color:#e2b768}
  .sv-title .note{position:absolute;left:0;right:0;bottom:2.5%;text-align:center;color:#fff;font-size:15px;font-style:italic;text-shadow:0 1px 4px rgba(120,40,80,.9);pointer-events:none}
  @keyframes svTw{50%{opacity:1;transform:scale(1.4)}}
  .sv-title .sway{position:absolute;background:url(${ART.src}) no-repeat;background-size:${ART.w}px ${ART.h}px;pointer-events:none;
    -webkit-mask-image:radial-gradient(closest-side,#000 62%,transparent 100%);mask-image:radial-gradient(closest-side,#000 62%,transparent 100%);
    animation:svSway var(--t,5s) ease-in-out infinite alternate;animation-delay:var(--d,0s)}
  @keyframes svSway{from{transform:rotate(calc(var(--a,1deg) * -1)) translateX(calc(var(--x,0px) * -1))}to{transform:rotate(var(--a,1deg)) translateX(var(--x,0px))}}
  .sv-title canvas.petals{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
  @media (prefers-reduced-motion:reduce){.sv-title .glint,.sv-title .sway{animation:none}}`;
  document.head.append(s);
}

function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}

function show(){
  css();document.body.classList.add('title-open');
  const root=el('div','sv-title');root.setAttribute('role','dialog');root.setAttribute('aria-label','Sunpetal Valley');
  const art=el('div','art'),img=new Image();img.src=ART.src;img.alt='';img.decoding='async';art.append(img);root.append(art);
  // Flowers that sway in the breeze: soft-edged copies of parts of the art, rocking gently from their stems.
  // [left, top, width, height, pivot x %, pivot y %, angle, sway px, seconds]
  for(const [x,y,w,h,px,py,ang,sx,t] of [
    [0,0,600,330,22,78,.7,4,6.5],          // cherry blossom canopy, from the trunk
    [1250,500,400,441,50,100,2.2,0,4.2],   // big glowing lily
    [1150,640,230,150,30,100,3,3,3.6],     // small golden petal by the path
    [1480,560,192,381,40,100,2.6,0,3.8],   // pink flowers, right edge
    [1500,780,172,161,50,100,3.2,0,3.1],   // pink flowers, front right
    [130,760,280,181,50,100,3,0,3.4],      // pink flowers, front left
    [300,560,240,220,50,100,2.4,0,4.6],    // white daisies by the fence
    [1150,520,330,170,50,100,2,0,4.9],     // pink blooms under the arch
  ]){const d=el('div','sway');Object.assign(d.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px',backgroundPosition:`${-x}px ${-y}px`,transformOrigin:`${px}% ${py}%`});
    d.style.setProperty('--a',ang+'deg');d.style.setProperty('--x',sx+'px');d.style.setProperty('--t',t+'s');d.style.setProperty('--d',(-Math.random()*t).toFixed(2)+'s');art.append(d);}
  const petals=el('canvas','petals');root.append(petals);const stopPetals=runPetals(petals);
  // a few twinkles on the glowing flowers and the arch
  for(const [x,y,d] of [[1440,640,0],[1520,700,1.3],[850,80,2.1],[1190,170,.7],[560,290,2.8],[1470,420,1.9]]){const g=el('div','glint');g.style.left=x+'px';g.style.top=y+'px';g.style.animationDelay=d+'s';art.append(g);}
  const saved=hasSave();
  const spot=(name,label,run)=>{const [x1,y1,x2,y2]=SPOTS[name];const b=el('button','spot');b.type='button';b.setAttribute('aria-label',label);
    Object.assign(b.style,{left:x1+'px',top:y1+'px',width:(x2-x1)+'px',height:(y2-y1)+'px'});b.onclick=run;art.append(b);return b;};
  spot('play',saved?'Play: continue your game':'Play: start a new game',()=>choose(saved?'continue':'new'));
  spot('settings','Settings',()=>openPanel('settings'));
  spot('exit','Exit',()=>openPanel('exit'));
  const note=el('div','note');root.append(note);
  const panel=el('div','panel');root.append(panel);
  const file=document.createElement('input');file.type='file';file.accept='.json,application/json';file.hidden=true;root.append(file);

  // Fill the screen with the art (cover) and keep the hot spots on the painted buttons.
  const fit=()=>{const W=innerWidth,H=innerHeight;
    // Cover the screen, but never so much that the title or the Exit button is cut off; a soft blur fills any side gap.
    const SAFE=[6,SPOTS.exit[3]+12],k=Math.min(Math.max(W/ART.w,H/ART.h),H/(SAFE[1]-SAFE[0]));
    let ox=(W-ART.w*k)/2,oy=(H-ART.h*k)/2;
    if(oy+SAFE[1]*k>H)oy=H-SAFE[1]*k;if(oy+SAFE[0]*k<0)oy=-SAFE[0]*k;
    art.style.transform=`translate(${ox}px,${oy}px) scale(${k})`;};
  fit();addEventListener('resize',fit);

  function openPanel(kind){
    panel.replaceChildren();root.classList.add('panel-on');
    const btns=el('div','btns');
    const back=el('button',null,'Back');back.onclick=()=>root.classList.remove('panel-on');
    if(kind==='settings'){
      panel.append(el('h2',null,'Settings'));
      const when=lastPlayed();panel.append(el('p',null,saved?('Your game saves by itself.'+(when?' Last played '+when+'.':'')):'No saved game yet. Press Play to begin.'));
      const fresh=el('button',null,'Start a new game');fresh.onclick=()=>saved?openPanel('confirm'):choose('new');
      const load=el('button',null,'Load save file');load.onclick=()=>file.click();
      btns.append(fresh,load,back);
    }else if(kind==='confirm'){
      panel.append(el('h2',null,'Start over?'),el('p',null,'Your current village, home and garden will be replaced by a brand new game. A backup copy is kept on this device.'));
      const yes=el('button','main','Start new game');yes.onclick=startNewGame;
      const no=el('button',null,'Keep my game');no.onclick=()=>openPanel('settings');
      btns.append(yes,no);
    }else{
      panel.append(el('h2',null,'See you soon'),el('p',null,'Your game is saved. You can close this tab or app whenever you like.'));
      const stay=el('button','main','Back to the valley');stay.onclick=()=>root.classList.remove('panel-on');
      btns.append(stay);
    }
    panel.append(btns);
  }

  file.onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    try{const o=JSON.parse(await f.text());if(!validSave(o))throw 0;applySave(o);root.classList.remove('panel-on');note.textContent='Save loaded. Opening it…';setTimeout(()=>location.reload(),400);}
    catch{panel.querySelector('p').textContent='That file is not a Sunpetal Valley save.';}
  };

  function choose(kind){
    for(const b of root.querySelectorAll('button'))b.disabled=true;root.classList.remove('panel-on');
    resolveChoice(kind);
    const leave=()=>{root.classList.add('out');document.body.classList.remove('title-open');removeEventListener('resize',fit);setTimeout(()=>{stopPetals();root.remove();},800);};
    if(ready)leave();
    else{note.textContent='Getting the valley ready…';document.addEventListener('sunpetal-ready',leave,{once:true});}
  }
  async function startNewGame(){
    for(const b of root.querySelectorAll('button'))b.disabled=true;root.classList.remove('panel-on');note.textContent='Starting a new game…';
    // Keep the old game as a separate backup, then clear it and reload into a clean start.
    try{const snap=snapshot();if(Object.keys(snap.data).length)await keepOld(snap);}catch{}
    try{for(const k of Object.keys(localStorage))if(k.startsWith('sunpetal-'))localStorage.removeItem(k);}catch{}
    try{sessionStorage.setItem(NEW_GAME,'1');}catch{}
    location.reload();
  }
  // Startup errors need the normal loading panel, so step aside for them.
  document.addEventListener('sunpetal-startup-error',()=>{root.remove();document.body.classList.remove('title-open');},{once:true});
  document.body.append(root);
}

// Petals drifting across the screen on a breeze, from the cherry tree side toward the right.
function runPetals(cv){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return ()=>{};
  const g=cv.getContext('2d'),COLORS=['#ff8fb4','#ff7aa6','#ffa6c4','#f9b6cf','#ffd36e','#ffc2d6'];
  let W=0,H=0,dpr=1,run=true,last=performance.now();
  const size=()=>{dpr=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;};
  const make=(anywhere)=>{const s=(8+Math.random()*8)*Math.max(.9,Math.min(1.5,H/600));
    return {x:anywhere?Math.random()*W:-20-Math.random()*W*.3,y:anywhere?Math.random()*H:Math.random()*H*.75-H*.15,s,
      vx:(28+Math.random()*40),vy:(10+Math.random()*22),r:Math.random()*6.28,vr:(Math.random()-.5)*2.4,f:Math.random()*6.28,vf:2+Math.random()*3,
      w:Math.random()*6.28,c:COLORS[(Math.random()*COLORS.length)|0],a:.75+Math.random()*.25};};
  size();addEventListener('resize',size);
  const count=()=>Math.round(Math.min(60,Math.max(34,W*H/11000)));
  const ps=Array.from({length:count()},()=>make(true));
  const frame=now=>{if(!run)return;const dt=Math.min(.05,(now-last)/1000);last=now;
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
    const gust=1+.45*Math.sin(now/2300)+.2*Math.sin(now/870);
    for(const p of ps){p.w+=dt*1.3;p.f+=dt*p.vf;p.r+=dt*p.vr;
      p.x+=(p.vx*gust+Math.sin(p.w)*14)*dt;p.y+=(p.vy+Math.cos(p.w*1.3)*18)*dt;
      if(p.x>W+30||p.y>H+30)Object.assign(p,make(false));
      g.save();g.translate(p.x,p.y);g.rotate(p.r);g.scale(Math.cos(p.f),1); // the flip makes it flutter
      g.globalAlpha=p.a;g.fillStyle=p.c;g.shadowColor='rgba(150,40,90,.35)';g.shadowBlur=3;g.beginPath();
      g.moveTo(0,-p.s);g.bezierCurveTo(p.s*.9,-p.s*.6,p.s*.7,p.s*.7,0,p.s);g.bezierCurveTo(-p.s*.7,p.s*.7,-p.s*.9,-p.s*.6,0,-p.s);g.fill();
      g.shadowBlur=0;g.globalAlpha=p.a*.45;g.fillStyle='#fff';g.beginPath();g.ellipse(-p.s*.15,-p.s*.2,p.s*.18,p.s*.45,0,0,6.28);g.fill();g.restore();}
    requestAnimationFrame(frame);};
  requestAnimationFrame(frame);
  return ()=>{run=false;removeEventListener('resize',size);};
}

function keepOld(snap){
  return new Promise(res=>{try{const r=indexedDB.open('sunpetal-save-db',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('slots');
    r.onsuccess=()=>{const tx=r.result.transaction('slots','readwrite');tx.objectStore('slots').put(snap,'before-new-game');tx.oncomplete=tx.onerror=()=>res();};
    r.onerror=()=>res();}catch{res();}});
}

// Right after New Game reloads the page, go straight into the opening instead of asking again.
let justStarted=false;try{justStarted=sessionStorage.getItem(NEW_GAME)==='1';sessionStorage.removeItem(NEW_GAME);}catch{}
if(justStarted)resolveChoice('new');
else if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',show);else show();
