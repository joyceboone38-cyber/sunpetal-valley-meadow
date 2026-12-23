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
  .sv-title canvas.breeze{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
  .sv-title canvas.petals{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
  @media (prefers-reduced-motion:reduce){.sv-title .glint{animation:none}}`;
  document.head.append(s);
}

function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}

function show(){
  css();document.body.classList.add('title-open');
  const root=el('div','sv-title');root.setAttribute('role','dialog');root.setAttribute('aria-label','Sunpetal Valley');
  const art=el('div','art'),img=new Image();img.crossOrigin='anonymous';img.src=ART.src;img.alt='';img.decoding='async';art.append(img);root.append(art);
  // Breeze: the art itself bends gently where the flowers are (a soft ripple, strongest at the blossoms, still at the stems).
  const stopBreeze=runBreeze(art,img);
  const petals=el('canvas','petals');root.append(petals);const stopPetals=runPetals(petals);
  // a few twinkles on the glowing flowers and the arch
  for(const [x,y,d] of [[1440,640,0],[1520,700,1.3],[850,80,2.1],[1190,170,.7],[560,290,2.8],[1470,420,1.9]]){const g=el('div','glint');g.style.left=x+'px';g.style.top=y+'px';g.style.animationDelay=d+'s';art.append(g);}
  const saved=hasSave();
  const spot=(name,label,run)=>{const [x1,y1,x2,y2]=SPOTS[name];const b=el('button','spot');b.type='button';b.setAttribute('aria-label',label);
    Object.assign(b.style,{left:x1+'px',top:y1+'px',width:(x2-x1)+'px',height:(y2-y1)+'px'});b.onclick=run;art.append(b);return b;};
  spot('play',saved?'Play: continue your game':'Play: start a new game',()=>choose(saved?'continue':'new'));
  spot('settings','Settings',()=>openPanel('settings'));
  spot('exit','Exit',()=>openPanel('exit'));
  const valley=el('a','valley-link','Explore the New Valley');valley.href='./valley/';valley.setAttribute('aria-label','Explore the redesigned Sunpetal Valley beta');valley.title='New biomes and decorating; story progress stays in Play';Object.assign(valley.style,{position:'absolute',right:'max(12px,env(safe-area-inset-right))',top:'max(12px,env(safe-area-inset-top))',padding:'10px 15px',background:'#fff8e9',color:'#436c52',border:'2px solid #d9b66d',borderRadius:'18px',textDecoration:'none',fontWeight:'bold',fontSize:'clamp(13px,2.2vw,18px)',boxShadow:'0 4px 14px #0003',zIndex:'2'});root.append(valley);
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
    const leave=()=>{root.classList.add('out');document.body.classList.remove('title-open');removeEventListener('resize',fit);setTimeout(()=>{stopPetals();stopBreeze();root.remove();},800);};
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

// Breeze over the painted flowers. WebGL bends the picture a little inside soft regions around each plant:
// strongest at the blossoms, zero at the stem base, so nothing is cut out or copied and no edges show.
// Regions in art pixels: centre x, centre y, radius x, radius y, base y (no motion below), strength px, speed.
const BREEZE=[
  [300,120,330,170, 330,5,.55],   // cherry blossom canopy
  [1440,640,170,170,880,7,.9],    // big glowing lily
  [1225,690,90,60,  760,5,1.1],   // small golden petal by the path
  [1590,620,110,170,930,5,.8],    // pink flowers, right edge
  [1580,860,120,90, 941,5,1.0],   // pink flowers, front right
  [250,860,170,95,  941,5,.95],   // pink flowers, front left
  [440,690,140,110, 800,4,.85],   // white daisies by the fence
  [1290,560,190,90, 640,4,.75],   // blooms under the arch
];
function runBreeze(art,img){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return ()=>{};
  const cv=document.createElement('canvas');cv.className='breeze';
  const gl=cv.getContext('webgl',{premultipliedAlpha:false,antialias:false});if(!gl)return ()=>{};
  const vs=`attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`;
  const fs=`precision mediump float;varying vec2 uv;uniform sampler2D tex;uniform float t;uniform vec2 size;uniform vec4 r[8];uniform vec3 q[8];
  void main(){vec2 px=uv*size;vec2 off=vec2(0.);float glow=0.;
    for(int i=0;i<8;i++){vec2 d=(px-r[i].xy)/r[i].zw;float w=1.-smoothstep(.55,1.,length(d));
      float h=clamp((q[i].x-px.y)/(q[i].x-(r[i].y-r[i].w)),0.,1.);w*=h*h;          // bend more toward the top of the plant
      float ph=t*q[i].z+px.y*.012+float(i)*1.7;
      off.x+=w*q[i].y*(sin(ph)+.35*sin(ph*2.3+1.));off.y+=w*q[i].y*.25*sin(ph*1.6);
      if(i==1)glow+=w*.07*(.5+.5*sin(t*1.4));}
    vec4 c=texture2D(tex,(px-off)/size);gl_FragColor=vec4(c.rgb*(1.+glow),1.);}`;
  const sh=(type,src)=>{const o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);return o;};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return ()=>{};
  gl.useProgram(pr);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const U=n=>gl.getUniformLocation(pr,n);
  gl.uniform2f(U('size'),ART.w,ART.h);
  gl.uniform4fv(U('r'),new Float32Array(BREEZE.flatMap(b=>[b[0],b[1],b[2],b[3]])));
  gl.uniform3fv(U('q'),new Float32Array(BREEZE.flatMap(b=>[b[4],b[5],b[6]])));
  let run=true,started=false;
  const begin=()=>{
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);}catch(e){console.warn('title breeze off',e);cv.remove();return;} // the still art stays
    const tl=U('t');let last=0;
    const frame=now=>{if(!run)return;requestAnimationFrame(frame);if(now-last<30)return;last=now; // about 30 fps is plenty for a breeze
      const k=art.getBoundingClientRect().width/ART.w,dpr=Math.min(2,devicePixelRatio||1);
      const w=Math.min(ART.w,Math.round(ART.w*k*dpr)),h=Math.round(w*ART.h/ART.w);
      if(cv.width!==w){cv.width=w;cv.height=h;gl.viewport(0,0,w,h);}
      gl.uniform1f(tl,now/1000);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      if(!started){started=true;img.style.visibility='hidden';}};
    requestAnimationFrame(frame);};
  art.insertBefore(cv,img.nextSibling);
  if(img.complete&&img.naturalWidth)begin();else img.addEventListener('load',begin,{once:true});
  return ()=>{run=false;};
}

// Petals drifting across the screen. Painted sakura petals (soft gradient, notched tip, centre crease) in three depths:
// small and faint far away, larger and quicker close up, like the drifting blossoms in cozy-game title screens.
function petalSprite(base,edge){
  const c=document.createElement('canvas'),S=64;c.width=c.height=S;const g=c.getContext('2d');
  g.translate(S/2,S/2);
  const path=()=>{g.beginPath();g.moveTo(0,26);                         // stem end
    g.bezierCurveTo(-20,12,-19,-14,-7,-24);g.quadraticCurveTo(-3,-27,0,-21); // left lobe to the notch
    g.quadraticCurveTo(3,-27,7,-24);g.bezierCurveTo(19,-14,20,12,0,26);g.closePath();};
  const gr=g.createRadialGradient(0,20,2,0,-6,34);gr.addColorStop(0,base);gr.addColorStop(1,edge);
  g.shadowColor='rgba(140,30,70,.45)';g.shadowBlur=5;path();g.fillStyle=gr;g.fill();g.shadowBlur=0;
  g.globalAlpha=.5;g.strokeStyle=base;g.lineWidth=1.5;path();g.stroke();g.globalAlpha=1;
  g.globalAlpha=.35;g.strokeStyle='#fff';g.lineWidth=1.4;g.beginPath();g.moveTo(0,22);g.quadraticCurveTo(-2,0,0,-17);g.stroke(); // crease
  g.globalAlpha=.25;g.fillStyle='#fff';g.beginPath();g.ellipse(-7,-6,4,10,-.3,0,6.28);g.fill();                                     // sheen
  return c;
}
function runPetals(cv){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return ()=>{};
  const g=cv.getContext('2d');
  const sprites=[petalSprite('#e0517f','#ffb3cb'),petalSprite('#e86a95','#ffc4d7'),petalSprite('#d9487a','#ff9fbd'),petalSprite('#f07ea3','#ffd0df'),petalSprite('#e6a12e','#ffe18a')];
  let W=0,H=0,dpr=1,run=true,last=performance.now();
  const size=()=>{dpr=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;};
  const make=anywhere=>{const z=Math.random()<.15?1.5+Math.random()*.4:.45+Math.random()*.75; // a few close ones
    const s=H*.0034*z;
    return {z,s,x:anywhere?Math.random()*W:-30-Math.random()*W*.25,y:anywhere?Math.random()*H:-30+Math.random()*H*.6,
      vx:(22+Math.random()*22)*z,vy:(9+Math.random()*12)*z,r:Math.random()*6.28,vr:(Math.random()-.5)*1.1,
      f:Math.random()*6.28,vf:1.2+Math.random()*1.6,w:Math.random()*6.28,
      img:sprites[Math.random()<.12?4:(Math.random()*4)|0],a:z>1.4?.8:.7+z*.25};};
  size();addEventListener('resize',size);
  const ps=Array.from({length:Math.round(Math.min(34,Math.max(18,W*H/16000)))},()=>make(true)).sort((a,b)=>a.z-b.z);
  const frame=now=>{if(!run)return;const dt=Math.min(.05,(now-last)/1000);last=now;
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
    const gust=.85+.3*Math.sin(now/2600)+.12*Math.sin(now/950);
    for(const p of ps){p.w+=dt*.9;p.f+=dt*p.vf;p.r+=dt*p.vr*(1+.5*Math.sin(p.w));
      p.x+=(p.vx*gust+Math.sin(p.w)*10*p.z)*dt;p.y+=(p.vy+Math.sin(p.w*1.4)*12*p.z)*dt;
      if(p.x>W+40||p.y>H+40){const n=make(false);Object.assign(p,n);}
      const flip=Math.cos(p.f),sz=p.s*26;
      g.save();g.translate(p.x,p.y);g.rotate(p.r);g.scale(.35+.65*Math.abs(flip),1); // tumbling: narrows as it turns edge-on
      g.globalAlpha=p.a*(flip<0?.8:1);g.drawImage(p.img,-sz/2,-sz/2,sz,sz);g.restore();}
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
