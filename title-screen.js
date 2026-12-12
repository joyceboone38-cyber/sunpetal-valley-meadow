// Start-up screen: Continue / New Game / Load save file, shown every time the game opens.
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

function css(){
  const s=document.createElement('style');s.id='title-css';
  s.textContent=`
  body.title-open #game-ui,body.title-open #startup{visibility:hidden}
  .sv-title{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;
    background:radial-gradient(120% 90% at 50% 110%,#ffd9a8 0%,#ffc4c9 38%,#f4b8d8 62%,#c9b6ee 100%);
    font-family:Georgia,'Times New Roman',serif;transition:opacity .7s ease;overflow:hidden}
  .sv-title.out{opacity:0;pointer-events:none}
  .sv-title .sun{position:absolute;left:50%;bottom:-38vmin;width:90vmin;height:90vmin;margin-left:-45vmin;border-radius:50%;
    background:radial-gradient(circle,#fff6dc 0%,#ffe2a6 40%,rgba(255,214,150,0) 70%);animation:svGlow 6s ease-in-out infinite}
  .sv-title .hill{position:absolute;bottom:-8vh;width:80vw;height:30vh;border-radius:50%;background:#9fd98c;opacity:.85}
  .sv-title .hill.a{left:-18vw;background:#8fd07e}.sv-title .hill.b{right:-20vw;bottom:-11vh;background:#a9e094}
  .sv-title .petal{position:absolute;top:-6vh;width:12px;height:9px;border-radius:60% 10% 60% 10%;background:#ff9fc1;opacity:.85;animation:svFall linear infinite}
  .sv-title .card{position:relative;text-align:center;padding:2.2vh 28px;max-width:420px;width:calc(100% - 40px)}
  body .sv-title h1{-webkit-text-fill-color:#9a3157;background:none;margin:0;font-size:clamp(34px,8vh,64px);color:#9a3157;letter-spacing:.5px;text-shadow:0 2px 0 #fff4f7,0 6px 22px rgba(255,255,255,.7)}
  .sv-title .sub{margin:.4vh 0 2.6vh;color:#7d4a63;font-style:italic;font-size:clamp(13px,2.6vh,17px)}
  .sv-title .btns{display:flex;flex-direction:column;gap:1.4vh;align-items:center}
  .sv-title button{font:inherit;font-size:clamp(15px,3vh,19px);min-width:230px;padding:1.3vh 22px;border-radius:999px;cursor:pointer;
    border:2px solid #e0668f;background:#fffaf0;color:#9a3157;box-shadow:0 4px 0 #e7a1b9}
  .sv-title button.main{background:linear-gradient(#ff9fbf,#e0668f);color:#fff;border-color:#c9547b;box-shadow:0 4px 0 #b3486c}
  .sv-title button:active{transform:translateY(2px);box-shadow:0 2px 0 #b3486c}
  .sv-title button small{display:block;font-size:.68em;opacity:.85;font-style:italic}
  .sv-title .note{min-height:1.4em;margin-top:1.4vh;color:#7d4a63;font-size:14px}
  .sv-title .ask{display:none}.sv-title.asking .ask{display:block}.sv-title.asking .btns.home{display:none}
  .sv-title .ask p{color:#7d4a63;margin:0 0 1.6vh;font-size:clamp(14px,2.8vh,17px);line-height:1.35}
  @keyframes svGlow{50%{transform:scale(1.05)}}
  @keyframes svFall{to{transform:translate(-14vw,112vh) rotate(540deg)}}
  @media (prefers-reduced-motion:reduce){.sv-title .petal,.sv-title .sun{animation:none}.sv-title .petal{display:none}}`;
  document.head.append(s);
}

function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}

function show(){
  css();document.body.classList.add('title-open');
  const root=el('div','sv-title');root.setAttribute('role','dialog');root.setAttribute('aria-label','Sunpetal Valley');
  root.append(el('div','sun'),el('div','hill a'),el('div','hill b'));
  for(let i=0;i<14;i++){const p=el('div','petal');p.style.left=(8+Math.random()*100)+'vw';p.style.animationDuration=(9+Math.random()*9)+'s';p.style.animationDelay=(-Math.random()*16)+'s';p.style.transform=`scale(${.7+Math.random()*.7})`;root.append(p);}
  const card=el('div','card');root.append(card);
  card.append(el('h1',null,'Sunpetal Valley'),el('p','sub','A little life by the sea'));
  const home=el('div','btns home'),ask=el('div','ask'),note=el('div','note');
  const file=document.createElement('input');file.type='file';file.accept='.json,application/json';file.hidden=true;
  card.append(home,ask,note,file);

  const saved=hasSave();
  if(saved){
    const cont=el('button','main');cont.append('Continue');const when=lastPlayed();if(when)cont.append(el('small',null,'Last played '+when));
    cont.onclick=()=>choose('continue');home.append(cont);
  }
  const fresh=el('button',saved?'':'main','New Game');
  fresh.onclick=()=>{if(saved)root.classList.add('asking');else choose('new');};
  const load=el('button',null,'Load save file');load.onclick=()=>file.click();
  home.append(fresh,load);

  ask.append(el('p',null,'Start a brand new game? Your current village, home and garden will be replaced. A backup copy is kept on this device.'));
  const askBtns=el('div','btns'),yes=el('button','main','Start new game'),no=el('button',null,'Go back');
  yes.onclick=startNewGame;no.onclick=()=>root.classList.remove('asking');
  askBtns.append(yes,no);ask.append(askBtns);

  file.onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    try{const o=JSON.parse(await f.text());if(!validSave(o))throw 0;applySave(o);note.textContent='Save loaded. Opening it…';setTimeout(()=>location.reload(),400);}
    catch{note.textContent='That file is not a Sunpetal Valley save.';}
  };

  function choose(kind){
    for(const b of card.querySelectorAll('button'))b.disabled=true;
    resolveChoice(kind);
    const leave=()=>{root.classList.add('out');document.body.classList.remove('title-open');setTimeout(()=>root.remove(),800);};
    if(ready)leave();
    else{note.textContent='Getting the valley ready…';document.addEventListener('sunpetal-ready',leave,{once:true});}
  }
  async function startNewGame(){
    for(const b of card.querySelectorAll('button'))b.disabled=true;note.textContent='Starting a new game…';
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
