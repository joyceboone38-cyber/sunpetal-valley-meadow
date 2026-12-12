// Save system: one place that backs up every Sunpetal key, restores after a wipe, and lets Joyce export or import a save file.
const PREFIX='sunpetal-';
const SKIP=/^sunpetal-(startup-error|ready|illustrated-ready|backup-)/;
const DB='sunpetal-save-db',STORE='slots',META='sunpetal-backup-meta';
const gameKeys=()=>{const out=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith(PREFIX)&&!SKIP.test(k))out.push(k);}}catch{}return out;};
export function snapshot(){
  const data={};
  for(const k of gameKeys()){try{data[k]=localStorage.getItem(k);}catch{}}
  return {game:'sunpetal-valley',version:1,savedAt:Date.now(),data};
}
export function validSave(o){
  if(!o||o.game!=='sunpetal-valley'||typeof o.data!=='object'||!o.data)return false;
  return Object.entries(o.data).every(([k,v])=>k.startsWith(PREFIX)&&!SKIP.test(k)&&typeof v==='string');
}
export function applySave(o){
  if(!validSave(o))throw new Error('That is not a Sunpetal Valley save.');
  for(const k of gameKeys())localStorage.removeItem(k);
  for(const [k,v] of Object.entries(o.data))localStorage.setItem(k,v);
}
const hasProgress=()=>{try{return !!localStorage.getItem('sunpetal-life-v1')||!!localStorage.getItem('sunpetal-homes-v1');}catch{return false;}};

// IndexedDB mirror: a second copy that can survive when localStorage is cleared or corrupted.
const openDb=()=>new Promise((res,rej)=>{
  if(!window.indexedDB)return rej(new Error('no idb'));
  const r=indexedDB.open(DB,1);
  r.onupgradeneeded=()=>r.result.createObjectStore(STORE);
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);
});
let dbp=null;
const idb=async(mode,fn)=>{dbp=dbp||openDb();const db=await dbp;return new Promise((res,rej)=>{const tx=db.transaction(STORE,mode);const out=fn(tx.objectStore(STORE));tx.oncomplete=()=>res(out&&out.result);tx.onerror=()=>rej(tx.error);});};
const idbPut=(key,val)=>idb('readwrite',s=>s.put(val,key)).catch(()=>{});
const idbGet=key=>idb('readonly',s=>s.get(key)).catch(()=>undefined);

let restoredFrom=null;
// Runs before the rest of the game reads its saves (top-level await holds the other modules back).
try{
  // A New Game from the start-up screen clears the save on purpose, so do not pull the old one back.
  let newGame=false;try{newGame=sessionStorage.getItem('sunpetal-new-game')==='1';}catch{}
  if(!hasProgress()&&!newGame){
    const slot=await Promise.race([idbGet('latest'),new Promise(r=>setTimeout(()=>r(undefined),1500))]);
    if(slot&&validSave(slot)&&Object.keys(slot.data).length){applySave(slot);restoredFrom=slot.savedAt;}
  }
}catch{}

let lastSaved=0;
async function backupNow(){
  const snap=snapshot();
  if(!Object.keys(snap.data).length)return null;
  lastSaved=snap.savedAt;
  try{localStorage.setItem(META,String(lastSaved));}catch{}
  // keep three rolling copies, newest first, so a bad write never wipes the only backup
  const prev=await idbGet('latest');
  if(prev&&validSave(prev)){const p2=await idbGet('prev1');if(p2)await idbPut('prev2',p2);await idbPut('prev1',prev);}
  await idbPut('latest',snap);
  return snap;
}
const fmt=t=>t?new Date(t).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'not yet';

function css(){
  if(document.getElementById('save-css'))return;
  const s=document.createElement('style');s.id='save-css';
  s.textContent=`
  #save-open{position:relative}
  .savebox{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:#3a1b2c55;backdrop-filter:blur(3px);font-family:inherit}
  .savebox[hidden]{display:none}
  .savecard{width:min(440px,calc(100vw - 20px));max-height:calc(100dvh - 20px);overflow:auto;background:#fffaf0;color:#5b3a46;border:3px solid #fff;border-radius:26px;box-shadow:0 5px 0 #f3d3d6,0 18px 40px #b98a9a55;padding:16px 18px}
  .savecard h2{margin:0 0 2px;font-size:1.25rem;color:#d86a8f}
  .savecard p{margin:4px 0 10px;font-size:.86rem;line-height:1.35}
  .savecard .row{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
  .savecard button{font:inherit;font-weight:700;font-size:.85rem;padding:8px 14px;border-radius:999px;border:0;background:#fff;color:#5b3a46;box-shadow:0 3px 0 #f0cdd6;cursor:pointer}
  .savebox .savecard button{text-shadow:none;border:0;min-height:0}
  .savebox .savecard button.main{background:linear-gradient(#ffb36b,#ff8f5a);color:#fff;box-shadow:0 3px 0 #d96e3e}
  @media(max-height:520px){.savecard{padding:10px 14px}.savecard p{display:none}.savecard textarea{min-height:44px}}
  .savecard textarea{width:100%;min-height:70px;border-radius:14px;border:2px solid #f3d3d6;padding:8px;font:.7rem monospace;color:#5b3a46;background:#fff}
  .savecard .stamp{font-size:.8rem;background:#ffeef1;border-radius:12px;padding:6px 10px;margin:6px 0}
  .savecard .msg{min-height:1.2em;font-size:.82rem;color:#2f8f68;margin:4px 0}
  .savecard .msg.bad{color:#c0392b}
  `;
  document.head.appendChild(s);
}
function build(){
  css();
  const box=document.createElement('div');box.className='savebox';box.hidden=true;
  box.innerHTML=`<div class="savecard" role="dialog" aria-label="Save and backup">
  <h2>Save</h2>
  <p>Sunpetal Valley saves by itself every few seconds on this device. Use a save file to keep a safe copy or move to your phone.</p>
  <div class="stamp" data-stamp></div>
  <div class="row"><button class="main" data-now>Save now</button><button data-export>Download save file</button><button data-load>Load save file</button></div>
  <div class="row"><button data-copy>Copy save code</button><button data-paste>Load from code</button></div>
  <textarea data-code placeholder="Save code appears here. Paste a code here, then press Load from code." spellcheck="false"></textarea>
  <div class="msg" data-msg></div>
  <div class="row"><button data-prev>Restore previous backup</button><button data-cheat>Unlimited shells: off</button><button data-close>Close</button></div>
  <input type="file" accept=".json,application/json" data-file hidden></div>`;
  document.body.appendChild(box);
  const $=q=>box.querySelector(q),msg=(t,bad)=>{const m=$('[data-msg]');m.textContent=t;m.classList.toggle('bad',!!bad);};
  const stamp=()=>{$('[data-stamp]').textContent='Last saved: '+fmt(lastSaved||Number(localStorage.getItem(META))||0);};
  const show=()=>{stamp();msg('');box.hidden=false;};
  const hide=()=>{box.hidden=true;};
  box.addEventListener('click',e=>{if(e.target===box)hide();});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!box.hidden){hide();e.stopPropagation();}},true);
  const confirmReload=(snap,label)=>{try{applySave(snap);}catch(err){msg(err.message,true);return;}msg(label+' Reloading...');setTimeout(()=>location.reload(),700);};
  $('[data-now]').onclick=async()=>{const s=await backupNow();stamp();msg(s?'Saved. Your garden, home and cookbook are safe.':'Nothing to save yet.',!s);};
  $('[data-export]').onclick=async()=>{
    const s=snapshot();backupNow().then(stamp);
    const blob=new Blob([JSON.stringify(s)],{type:'application/json'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);
    const d=new Date();a.download=`sunpetal-save-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`;
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);msg('Save file downloaded.');
  };
  $('[data-load]').onclick=()=>$('[data-file]').click();
  $('[data-file]').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    try{const o=JSON.parse(await f.text());if(!validSave(o))throw 0;
      if(confirm('Replace the current game with this save from '+fmt(o.savedAt)+'?'))confirmReload(o,'Save loaded.');
    }catch{msg('That file is not a Sunpetal Valley save.',true);}
  };
  $('[data-copy]').onclick=async()=>{
    const s=snapshot();backupNow().then(stamp);
    const code=btoa(unescape(encodeURIComponent(JSON.stringify(s))));
    const t=$('[data-code]');t.value=code;t.select();
    let ok=false;try{await navigator.clipboard.writeText(code);ok=true;}catch{try{ok=document.execCommand('copy');}catch{}}
    msg(ok?'Save code copied. Paste it somewhere safe.':'Select the code above and copy it.');
  };
  $('[data-paste]').onclick=()=>{
    try{const o=JSON.parse(decodeURIComponent(escape(atob($('[data-code]').value.trim()))));if(!validSave(o))throw 0;
      if(confirm('Replace the current game with this save from '+fmt(o.savedAt)+'?'))confirmReload(o,'Save loaded.');
    }catch{msg('That code did not work. Copy the whole thing.',true);}
  };
  $('[data-prev]').onclick=async()=>{
    const p=(await idbGet('prev1'))||(await idbGet('prev2'));
    if(!p||!validSave(p)){msg('No older backup yet. They build up as you play.',true);return;}
    if(confirm('Go back to the backup from '+fmt(p.savedAt)+'?'))confirmReload(p,'Backup restored.');
  };
  const cheatBtn=$('[data-cheat]');
  const cheatOn=()=>localStorage.getItem('sunpetal-cheat-v1')==='1';
  const cheatLabel=()=>{cheatBtn.textContent='Unlimited shells: '+(cheatOn()?'on':'off');};cheatLabel();
  cheatBtn.onclick=()=>{localStorage.setItem('sunpetal-cheat-v1',cheatOn()?'0':'1');cheatLabel();dispatchEvent(new Event('sunpetal-cheat'));msg(cheatOn()?'Testing mode on. Shells never run out.':'Testing mode off.');};
  $('[data-close]').onclick=hide;
  const actions=document.querySelector('#life-open')?.parentElement;
  const btn=document.createElement('button');btn.type='button';btn.id='save-open';btn.textContent='Save';
  actions?.insertBefore(btn,document.querySelector('#life-open'));
  btn.addEventListener('click',show);
  return {show,toast:t=>{const s=document.querySelector('#life-feedback');if(s){s.textContent=t;s.hidden=false;setTimeout(()=>{s.hidden=true;},2600);}}};
}
function start(){
  const ui=build();
  if(restoredFrom)ui.toast('Your save was restored from backup.');
  // autosave: every 20s while playing, on tab hide, and before the page closes
  setInterval(()=>{if(!document.hidden)backupNow();},20000);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)backupNow();});
  addEventListener('pagehide',()=>{backupNow();});
  document.addEventListener('close',e=>{if(e.target?.tagName==='DIALOG')setTimeout(backupNow,400);},true);
  setTimeout(backupNow,4000);
  try{navigator.storage?.persist?.();}catch{}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
export {backupNow,fmt};
