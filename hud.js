import {sound} from './sunpetal-audio.mjs?v=1';
// The game HUD as one system, built for a phone held sideways first and scaled up for desktop.
//
// Zones (all inside #game-ui, so the existing hide rules for cooking and build mode still apply):
//   top left   player chip: level ring, shells, where you are
//   top right  four icon buttons (Journal, Map, Life, Menu) with the story tracker under them
//   bottom     joystick on the left; on the right a context prompt (talk, buy, quest marker) over the Jump and Burst buttons
//   Menu       a sheet with everything else: travel, Farm Island, Homes Village, Build Mode, Emotes, Save, Help and the quest card
//
// Nothing is rewritten: the existing buttons keep their ids and handlers and are only moved into these zones,
// so every feature keeps working. Buttons that other modules add later (Journal, Save, shells) are picked up as they appear.
import {levelInfo} from './story/levels.js';

const ui=document.querySelector('#game-ui');
if(ui&&!document.getElementById('hud-css')){
  const css=document.createElement('style');css.id='hud-css';
  css.textContent=`
html.hud2{--hud-pad:max(10px,env(safe-area-inset-left,0px));--hud-top:max(10px,env(safe-area-inset-top,0px));--hud-bot:max(12px,env(safe-area-inset-bottom,0px));--hud-right:max(10px,env(safe-area-inset-right,0px));--hud-ink:#5b2a45;--hud-card:#fff7fb;--hud-line:#f3b7d2}
html.hud2 #game-ui .controls,html.hud2 #game-ui .touch-help{display:none!important}
.hud-zone{position:absolute;z-index:2;pointer-events:none}
.hud-zone>*{pointer-events:auto}
/* ---- player chip ---- */
#hud-top-left{top:var(--hud-top);left:var(--hud-pad)}
#hud-chip{display:flex;align-items:center;gap:9px;padding:6px 14px 6px 6px;background:var(--hud-card);border:2px solid #fff;border-radius:999px;box-shadow:0 4px 0 #e9b3cb,0 8px 22px #7a2a5a40;color:var(--hud-ink);max-width:min(300px,52vw)}
#hud-lv{--p:0;position:relative;flex:none;width:clamp(46px,7vh,56px);aspect-ratio:1;border-radius:50%;background:conic-gradient(#ff7ab8 calc(var(--p)*1%),#f6d9e6 0);display:grid;place-items:center}
#hud-lv::before{content:"";position:absolute;inset:5px;border-radius:50%;background:linear-gradient(160deg,#ffb7da,#ff7ab8);box-shadow:inset 0 2px 0 #fff9,inset 0 -3px 0 #d94b92}
#hud-lv b{position:relative;font:800 clamp(1rem,2.6vh,1.2rem)/1 system-ui,sans-serif;color:#fff;text-shadow:0 1px 0 #c13b82}
#hud-lv small{position:absolute;bottom:-5px;left:50%;transform:translateX(-50%);font:700 .52rem/1 system-ui,sans-serif;letter-spacing:.06em;color:#fff;background:#b0407f;border-radius:99px;padding:2px 5px}
#hud-info{display:grid;gap:2px;min-width:0}
#hud-info .location{position:static!important;transform:none!important;background:none!important;border:0!important;padding:0!important;color:var(--hud-ink)!important;font:700 .8rem/1.15 system-ui,sans-serif!important;letter-spacing:0!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:34vw}
#hud-info .shells{position:static!important;display:inline-flex;align-items:center;gap:4px;width:max-content;padding:2px 9px!important;margin:0!important;border-radius:99px!important;background:#fff0b8!important;border:1px solid #f0c85a!important;color:#7a5200!important;font:800 .74rem/1.3 system-ui,sans-serif!important;box-shadow:none!important;text-shadow:none!important}
#hud-info .shells::before{content:"🐚"}
/* ---- top right icon row ---- */
#hud-top-right{top:var(--hud-top);right:var(--hud-right);display:flex;flex-direction:column;align-items:flex-end;gap:8px}
#hud-icons{display:flex;gap:7px}
html.hud2 #hud-icons button,html.hud2 #hud-menu-btn{display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:1px;width:clamp(48px,8.5vh,58px);height:clamp(48px,8.5vh,58px);padding:0!important;margin:0!important;border-radius:16px!important;border:2px solid #fff!important;background:var(--hud-card)!important;color:var(--hud-ink)!important;font:700 .6rem/1 system-ui,sans-serif!important;text-shadow:none!important;box-shadow:0 4px 0 #e9b3cb,0 8px 18px #7a2a5a33!important;letter-spacing:0;text-transform:none}
html.hud2 #hud-icons button::before,html.hud2 #hud-menu-btn::before{font-size:1.35rem;line-height:1}
html.hud2 #journal-open::before{content:"📖"}html.hud2 #map-open::before{content:"🗺️"}html.hud2 #life-open::before{content:"📱"}html.hud2 #life-open .phone-glyph{display:none}html.hud2 #hud-menu-btn::before{content:"☰"}
html.hud2 #hud-icons button:active,html.hud2 #hud-menu-btn:active{transform:translateY(2px);box-shadow:0 2px 0 #e9b3cb!important}
html.hud2 #hud-menu-btn[aria-expanded=true]{background:#ffd3e6!important}
html.hud2 #sv-track{position:static!important;margin:0;max-width:min(260px,40vw)}
/* ---- menu sheet ---- */
#hud-scrim{position:absolute;inset:0;z-index:3;background:#2a0f4d33}
#hud-scrim[hidden],#hud-menu[hidden]{display:none}
#hud-menu{position:absolute;z-index:4;top:calc(var(--hud-top) + clamp(58px,10vh,68px));right:var(--hud-right);width:min(340px,calc(100vw - 20px));max-height:calc(100% - var(--hud-top) - clamp(70px,12vh,80px) - var(--hud-bot));overflow:auto;overscroll-behavior:contain;padding:12px;background:var(--hud-card);border:2px solid #fff;border-radius:20px;box-shadow:0 6px 0 #e9b3cb,0 18px 40px #4a1a4a66;color:var(--hud-ink)}
#hud-menu header{position:static!important;max-width:none!important;width:auto!important;padding:2px 4px 10px!important;background:none!important;border:0!important;box-shadow:none!important;backdrop-filter:none!important}
#hud-menu header h1{font-size:1.2rem!important;color:#b0407f!important}
#hud-menu header span:not(#progressFill){color:#b07090!important;font-size:.6rem!important}
#hud-menu .progress-label{color:var(--hud-ink)!important}
#hud-menu .progress-track{background:#f3d3e3!important}
#hud-menu-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#sound-settings{margin-top:12px;border:1px solid #c3d3bc;border-radius:14px;background:#f2f7e8;color:#354832}
#sound-settings summary{min-height:44px;box-sizing:border-box;padding:11px 12px;font:800 .9rem/1.3 system-ui;cursor:pointer;touch-action:manipulation}
#sound-settings .sound-row{display:grid;grid-template-columns:93px minmax(48px,1fr) 39px;min-height:44px;align-items:center;gap:6px;padding:0 10px;font:700 .77rem/1.15 system-ui}
#sound-settings input{width:100%;min-width:0;min-height:38px;margin:0;accent-color:#47734c}
#sound-settings output{text-align:right;font-variant-numeric:tabular-nums}
#sound-settings :is(summary,input):focus-visible{outline:2px solid #79547f;outline-offset:2px}

html.hud2 #hud-menu-grid button{width:100%!important;min-height:46px;margin:0!important;padding:.5rem .6rem!important;font:700 .8rem/1.2 system-ui,sans-serif!important;border-radius:14px!important;border:2px solid #fff!important;background:linear-gradient(180deg,#ffb2d8,#ff7ab8)!important;color:#fff!important;text-shadow:0 1px 0 #c13b82!important;box-shadow:0 3px 0 #d94b92!important;white-space:normal;text-align:center;display:flex!important;align-items:center;justify-content:center}
html.hud2 #hud-menu-grid button:disabled{background:#f1dde7!important;color:#a8788e!important;text-shadow:none!important;box-shadow:0 3px 0 #dbbccb!important}
html.hud2 #hud-menu-grid button[hidden]{display:none!important}
html.hud2 #hud-menu-grid #travel{grid-column:1/-1}
html.hud2 #hud-menu-grid #farm-access,html.hud2 #hud-menu-grid #village-go{background:linear-gradient(180deg,#9fe6cc,#52c39b)!important;box-shadow:0 3px 0 #2f9a75!important;text-shadow:0 1px 0 #2a8566!important}
#hud-menu .quest{position:static!important;width:auto!important;margin-top:10px;padding:10px 12px!important;background:#fff0f7!important;border:1px solid #f3b7d2!important;box-shadow:none!important;backdrop-filter:none!important;border-radius:14px!important}
#hud-menu .quest .eyebrow{color:#b0407f!important}
#hud-menu .quest h2{color:#8a2d63!important;font-size:1rem!important}
#hud-menu .quest p{color:var(--hud-ink)!important;font-size:.8rem!important}
#hud-menu .quest button{background:#fff!important;color:var(--hud-ink)!important;text-shadow:none!important;border:1px solid #f3b7d2!important;box-shadow:none!important}
body[data-space="farm"] #hud-menu .quest,body[data-space="cottage"] #hud-menu .quest{display:none}
/* ---- bottom right: context prompt over Jump and Burst ---- */
html.hud2 .actions{right:var(--hud-right)!important;bottom:var(--hud-bot)!important;left:auto!important;display:grid!important;grid-template-columns:auto auto;gap:10px!important;align-items:end;justify-items:end;max-width:none!important;flex-wrap:nowrap!important}
html.hud2 .actions #area-action,html.hud2 .actions #interact{grid-column:1/-1;max-width:min(260px,46vw);min-height:46px;padding:.55rem 1rem!important;font:700 .88rem/1.2 system-ui,sans-serif!important;border-radius:999px!important;white-space:normal;text-align:center}
html.hud2 .actions #area-action:not([hidden])~#interact{display:none}
html.hud2 .actions #burst,html.hud2 .actions #jump{display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:50%!important;padding:0!important;font:800 .62rem/1 system-ui,sans-serif!important;letter-spacing:.03em;text-transform:uppercase}
html.hud2 .actions #jump{width:clamp(62px,15vh,76px);height:clamp(62px,15vh,76px)}
html.hud2 .actions #burst{width:clamp(52px,12vh,62px);height:clamp(52px,12vh,62px);margin-bottom:6px}
html.hud2 .actions #jump::before,html.hud2 .actions #burst::before{font-size:1.4rem;line-height:1;text-transform:none}
html.hud2 .actions #jump::before{content:"⤴"}html.hud2 .actions #burst::before{content:"⚡"}
/* keep the joystick clear of the left chip on short screens */
html.hud2 #stick{bottom:max(14px,env(safe-area-inset-bottom,0px))!important;left:max(16px,env(safe-area-inset-left,0px))!important}
body[data-cooking] :is(#hud-top-left,#hud-top-right,#hud-menu,#hud-scrim){visibility:hidden}
@media(min-width:900px) and (min-height:600px){#hud-chip{max-width:340px}#hud-info .location{font-size:.9rem!important}}
@media(max-height:430px){#hud-chip{padding:4px 12px 4px 4px}#hud-info .shells{font-size:.68rem!important}}
`;
  document.head.append(css);

  // The game builds some of its buttons at boot and expects them where index.html put them, so wait until it is ready before rearranging.
  const start=()=>{
  const el=(tag,id,cls)=>{const e=document.createElement(tag);if(id)e.id=id;if(cls)e.className=cls;return e;};
  const topLeft=el('div','hud-top-left','hud-zone'),chip=el('div','hud-chip'),lv=el('div','hud-lv'),lvNum=el('b'),lvTag=el('small'),info=el('div','hud-info');
  lvTag.textContent='LV';lv.append(lvNum,lvTag);chip.append(lv,info);topLeft.append(chip);
  const topRight=el('div','hud-top-right','hud-zone'),icons=el('div','hud-icons'),menuBtn=el('button','hud-menu-btn');
  menuBtn.type='button';menuBtn.textContent='Menu';menuBtn.setAttribute('aria-expanded','false');menuBtn.setAttribute('aria-controls','hud-menu');
  topRight.append(icons);
  const scrim=el('div','hud-scrim');scrim.hidden=true;
  const menu=el('div','hud-menu');menu.hidden=true;menu.setAttribute('role','dialog');menu.setAttribute('aria-label','Menu');
  const grid=el('div','hud-menu-grid');
  ui.prepend(topLeft,topRight);ui.append(scrim,menu);

  // Full screen. Computers and iPads use the browser's full screen. An iPhone browser has none, so the button explains how to open the game from the Home Screen, which is full screen.
  {
    const root=document.documentElement,fsBtn=el('button','fullscreen-btn');fsBtn.type='button';
    const standalone=Boolean(navigator.standalone)||matchMedia('(display-mode: fullscreen)').matches||matchMedia('(display-mode: standalone)').matches;
    const canFs=Boolean(root.requestFullscreen||root.webkitRequestFullscreen);
    const isFs=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement);
    const label=()=>{fsBtn.textContent=isFs()?'Exit full screen':'Full screen';};label();
    const tip=el('div','fs-tip');tip.hidden=true;
    tip.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60;width:min(420px,calc(100% - 32px));padding:18px 20px;border-radius:18px;background:#fff7f1;color:#4a2b45;box-shadow:0 12px 40px #0006;font:15px/1.45 system-ui,sans-serif;text-align:center';
    tip.innerHTML='<b style="font-size:17px">Play full screen on iPhone</b><p style="margin:10px 0">Tap the Share button in Safari, choose Add to Home Screen, then open Sunpetal from your Home Screen. It opens with no browser bars.</p>';
    const ok=document.createElement('button');ok.type='button';ok.textContent='Got it';ok.onclick=()=>{tip.hidden=true;};tip.append(ok);document.body.append(tip);
    fsBtn.onclick=async()=>{
      try{
        if(!canFs){tip.hidden=false;return;}
        if(isFs()){await(document.exitFullscreen||document.webkitExitFullscreen).call(document);}
        else{await(root.requestFullscreen||root.webkitRequestFullscreen).call(root);try{await screen.orientation?.lock?.('landscape');}catch{}}
      }catch{tip.hidden=false;}
      label();
    };
    document.addEventListener('fullscreenchange',label);document.addEventListener('webkitfullscreenchange',label);
    fsBtn.style.order='99';fsBtn.style.gridColumn='1 / -1';
    if(!standalone)grid.append(fsBtn);
  }

  const setMenu=open=>{menu.hidden=scrim.hidden=!open;menuBtn.setAttribute('aria-expanded',String(open));};
  menuBtn.onclick=()=>setMenu(menu.hidden);scrim.onclick=()=>setMenu(false);
  addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false);});
  // Tapping a menu action closes the sheet (the Quest card and header stay put).
  grid.addEventListener('click',e=>{if(e.target.closest('button'))setTimeout(()=>setMenu(false),0);});

  const header=ui.querySelector('header'),quest=ui.querySelector('.quest');
  if(header)menu.append(header);
  menu.append(grid);
  sound.installSettings(menu);
  if(quest)menu.append(quest);

  const ICONS=['journal-open','bag-open','map-open','life-open'],GRID=['travel','farm-access','village-go','build-open','world-build-open','emote-open','look-toggle','save-open','help'];
  const place=(id,parent)=>{const b=document.getElementById(id);if(b&&b.parentElement!==parent)parent.append(b);};
  function adopt(){
    ICONS.forEach(id=>place(id,icons));if(menuBtn.parentElement!==icons||icons.lastElementChild!==menuBtn)icons.append(menuBtn);
    GRID.forEach(id=>place(id,grid));
    const loc=ui.querySelector('.location');if(loc&&loc.parentElement!==info)info.prepend(loc);
    const sh=document.getElementById('shells');if(sh&&sh.parentElement!==info)info.append(sh);
    const tr=document.getElementById('sv-track');if(tr&&tr.parentElement!==topRight)topRight.append(tr);
  }
  document.documentElement.classList.add('hud2');
  adopt();
  let adoptT=0;new MutationObserver(()=>{if(adoptT)return;adoptT=setTimeout(()=>{adoptT=0;adopt();},400);}).observe(document.body,{childList:true,subtree:true});
  // The legacy quest card carries the Fountain choices at the end of the old story: open the menu so they are seen.
  const fc=document.getElementById('fountainChoices');
  if(fc)new MutationObserver(()=>{if(!fc.hidden)setMenu(true);}).observe(fc,{attributes:true,attributeFilter:['hidden']});

  // Level ring and number. Cheap enough to poll twice a second.
  let last='';
  const tick=()=>{
    try{const li=levelInfo(),p=li.max?100:li.span?Math.round(li.into/li.span*100):0,key=li.level+':'+p;
      if(key!==last){last=key;lvNum.textContent=li.level;lv.style.setProperty('--p',p);lv.title='Level '+li.level+(li.max?'':' · '+li.into+' / '+li.span+' xp');}}catch{}
  };
  tick();setInterval(tick,500);
  };
  const waitReady=()=>{if(!ui.hidden&&ui.getBoundingClientRect().width>0)start();else setTimeout(waitReady,250);};
  waitReady();
}

// Sunpetal is a sideways game on phones. Held upright, cover the screen with a turn-your-phone prompt and pause input.
if(!document.getElementById('rot-css')){
  const s=document.createElement('style');s.id='rot-css';
  s.textContent=`#rotate-gate{display:none}
@media (orientation:portrait) and (pointer:coarse) and (max-width:900px){
#rotate-gate{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;background:linear-gradient(160deg,#ffd3e6,#cfe8ff);color:#5b2a45;font:700 1.25rem/1.3 system-ui,sans-serif}
#rotate-gate .ph{font-size:4rem;display:inline-block;animation:rot-turn 2.4s ease-in-out infinite}
#rotate-gate small{font:600 .85rem/1.3 system-ui,sans-serif;color:#8a5a73}
}
@keyframes rot-turn{0%,20%{transform:rotate(0)}60%,100%{transform:rotate(-90deg)}}`;
  document.head.append(s);
  const g=document.createElement('div');g.id='rotate-gate';
  g.innerHTML='<div class="ph">📱</div><div>Turn your phone sideways</div><small>Sunpetal Valley plays in landscape</small>';
  document.body.append(g);
  try{screen.orientation?.lock?.('landscape').catch(()=>{});}catch{}
}
