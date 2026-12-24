// Connected-valley save bridge. Existing localStorage keys remain authoritative.
// The gathering bag/day-night travel data used to live only in sessionStorage;
// mirror that one session record to durable storage without touching unrelated keys.
const PREFIX='sunpetal-';
const SKIP=/^sunpetal-(startup-error|ready|illustrated-ready|backup-)/;
export const TRAVEL_SESSION_KEY='sunpetal-world-travel-test-state-v1';
export const TRAVEL_DURABLE_KEY='sunpetal-connected-travel-state-v1';
export const RESUME_KEY='sunpetal-valley-resume-v1';
export const SAVE_META_KEY='sunpetal-backup-connected-meta';
export const INTRO_KEY='sunpetal-connected-opening-v1';
const PROFILE_KEY='sunpetal-player-profile-v1',LOOK_KEY='sunpetal-selected-player-v1',BEFORE_IMPORT='sunpetal-backup-before-import-v1';
export const REGION_IDS=Object.freeze(['village','meadow','forest','marsh','hills','desert','mountain','festival','beach']);
const profileOK=p=>p==='joy'||p==='taylor';
const regionOK=r=>REGION_IDS.includes(r);
const keyOK=k=>typeof k==='string'&&k.startsWith(PREFIX)&&!SKIP.test(k);
const objectOK=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const parsed=(value,fallback=null)=>{try{const result=JSON.parse(value);return objectOK(result)?result:fallback;}catch{return fallback;}};
function read(storage,key){try{return storage?.getItem(key)??null}catch{return null;}}
export function getActiveProfile(storage=globalThis.localStorage){if(storage===globalThis.localStorage)try{const frozen=window.parent!==window?window.parent.sunpetalCoopShell?.identity.player:null;if(profileOK(frozen))return frozen}catch{}const p=read(storage,PROFILE_KEY);return profileOK(p)?p:(read(storage,LOOK_KEY)?.startsWith('plaza_taylor_')?'taylor':'joy');}
function cleanPosition(p){
 if(!objectOK(p)||![p.x,p.z].every(Number.isFinite)||Math.abs(p.x)>500||Math.abs(p.z)>500)return null;
 const v={x:p.x,z:p.z};
 if(Number.isFinite(p.y)&&Math.abs(p.y)<500)v.y=p.y;
 if(Number.isFinite(p.yaw))v.yaw=p.yaw;
 return v;
}
const travelOK=v=>objectOK(v)&&(!('bag'in v)||objectOK(v.bag));
const travelRaw=v=>travelOK(parsed(v))?v:null;
export function restoreTravelSession(storage=globalThis.localStorage,session=globalThis.sessionStorage){
 try{const existing=travelRaw(read(session,TRAVEL_SESSION_KEY));if(existing)return true;
  const saved=travelRaw(read(storage,TRAVEL_DURABLE_KEY));if(saved){session?.setItem(TRAVEL_SESSION_KEY,saved);return true;}
 }catch{}return false;
}
export function persistTravelSession(storage=globalThis.localStorage,session=globalThis.sessionStorage){
 try{const raw=travelRaw(read(session,TRAVEL_SESSION_KEY));if(raw){storage?.setItem(TRAVEL_DURABLE_KEY,raw);return true;}}
 catch{}return false;
}
function resumeState(storage){const s=parsed(read(storage,RESUME_KEY),{});return {v:1,profiles:objectOK(s.profiles)?s.profiles:{}};}
export function getResumeVisit(profile=getActiveProfile(),storage=globalThis.localStorage){
 if(!profileOK(profile))return null;const v=resumeState(storage).profiles[profile];
 if(!objectOK(v)||!regionOK(v.region))return null;
 return {region:v.region,position:cleanPosition(v.position),savedAt:Number.isFinite(v.savedAt)?v.savedAt:0,profile};
}
export function isIntroSeen(profile=getActiveProfile(),storage=globalThis.localStorage){
 return !!parsed(read(storage,INTRO_KEY),{})[profile];
}
export function markIntroSeen(profile=getActiveProfile(),storage=globalThis.localStorage){
 if(!profileOK(profile))return false;try{const all=parsed(read(storage,INTRO_KEY),{});all[profile]={seenAt:Date.now()};storage?.setItem(INTRO_KEY,JSON.stringify(all));return true}catch{return false;}
}
export function gameKeys(storage=globalThis.localStorage){const out=[];try{for(let i=0;i<storage.length;i++){const k=storage.key(i);if(keyOK(k))out.push(k);}}catch{}return out;}
export function hasConnectedProgress(storage=globalThis.localStorage){
 // Older connected versions never wrote resume locations. Keep their wardrobe,
 // commerce, homes, tutorial and legacy story saves eligible for Continue.
 return ['sunpetal-life-v1','sunpetal-story-v1','sunpetal-homes-v1','sunpetal-home-designs-v1','sunpetal-plaza-commerce-preview-v1','sunpetal-tutorial-v1',LOOK_KEY,RESUME_KEY,INTRO_KEY,TRAVEL_DURABLE_KEY,'sunpetal-connected-decor-v1','sunpetal-build-catalog-placements-v1'].some(k=>read(storage,k)!==null)||gameKeys(storage).some(k=>k.startsWith('sunpetal-npc:'));
}
export function snapshot(storage=globalThis.localStorage,session=globalThis.sessionStorage){
 const data={};for(const k of gameKeys(storage)){const value=read(storage,k);if(typeof value==='string')data[k]=value;}
 const raw=travelRaw(read(session,TRAVEL_SESSION_KEY))??travelRaw(data[TRAVEL_DURABLE_KEY]);
 // Export schema stays compatible with the original game; the optional session
 // object is additive. The durable copy is also included for old readers.
 if(raw)data[TRAVEL_DURABLE_KEY]=raw;
 return {game:'sunpetal-valley',version:1,savedAt:Date.now(),data,...(raw?{session:{[TRAVEL_SESSION_KEY]:raw}}:{})};
}
export function validSave(value){
 if(!objectOK(value)||value.game!=='sunpetal-valley'||!objectOK(value.data))return false;
 return Object.entries(value.data).every(([k,v])=>keyOK(k)&&typeof v==='string')&&(!value.session||objectOK(value.session)&&Object.entries(value.session).every(([k,v])=>k===TRAVEL_SESSION_KEY&&typeof v==='string'&&!!travelRaw(v)));
}
// A legacy save file may not mention newer connected-world keys. Merge rather
// than clear them. Roll back *every affected key* if a storage write fails.
export function applySave(value,storage=globalThis.localStorage,session=globalThis.sessionStorage){
 if(!validSave(value))throw Error('That is not a valid Sunpetal Valley save.');
 const values={...value.data},raw=travelRaw(value.session?.[TRAVEL_SESSION_KEY])??travelRaw(values[TRAVEL_DURABLE_KEY]);
 if(raw)values[TRAVEL_DURABLE_KEY]=raw;
 const before=new Map(Object.keys(values).map(k=>[k,read(storage,k)]));
 const priorSession=read(session,TRAVEL_SESSION_KEY);
 try{
  for(const [key,val] of Object.entries(values))storage.setItem(key,val);
  if(raw)session?.setItem(TRAVEL_SESSION_KEY,raw);
 }catch(err){
  for(const [key,val] of before){try{val===null?storage.removeItem(key):storage.setItem(key,val);}catch{}}
  try{priorSession===null?session?.removeItem(TRAVEL_SESSION_KEY):session?.setItem(TRAVEL_SESSION_KEY,priorSession);}catch{}
  throw Error('The save could not be loaded. Your previous records were kept.');
 }
 return true;
}
let dbp=null;
const openDb=()=>new Promise((resolve,reject)=>{
 try{if(!globalThis.indexedDB)throw Error('No backup storage');
  const r=indexedDB.open('sunpetal-save-db',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('slots'))r.result.createObjectStore('slots')};
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Backup storage blocked'));
 }catch(e){reject(e);}
});
async function dbOp(mode,fn){try{dbp??=openDb();const db=await dbp;return await new Promise((res,rej)=>{const tx=db.transaction('slots',mode),r=fn(tx.objectStore('slots'));tx.oncomplete=()=>res(r?.result);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error);});}catch{return null;}}
const getBackup=k=>dbOp('readonly',s=>s.get(k));
const putBackup=(k,v)=>dbOp('readwrite',s=>s.put(v,k));
let backupQueue=Promise.resolve(),lastBackupSignature='',importedThisPage=false;
function backupSnapshot(snap,{force=false}={}){
 if(!Object.keys(snap.data).length)return backupQueue;
 // Position/time stamps change often; storing only two rolling slots plus a
 // pre-import copy avoids unbounded duplicates.
 const sig=JSON.stringify(snap.data);if(!force&&sig===lastBackupSignature)return backupQueue;
 lastBackupSignature=sig;
 backupQueue=backupQueue.catch(()=>{}).then(async()=>{const prev=await getBackup('connected-latest');if(validSave(prev))await putBackup('connected-prev',prev);await putBackup('connected-latest',snap);});
 return backupQueue;
}
export function saveCurrentGame({region,position,profile}={},storage=globalThis.localStorage,session=globalThis.sessionStorage){
 if(importedThisPage)return {savedAt:Date.now(),visit:null,ok:false,suppressed:true};
 profile=profileOK(profile)?profile:getActiveProfile(storage);
 persistTravelSession(storage,session);
 const savedAt=Date.now();let visit=null;
 try{
  if(regionOK(region)){
   const all=resumeState(storage),prior=all.profiles[profile],pos=cleanPosition(position);
   visit={region,position:pos??(prior?.region===region?cleanPosition(prior.position):null),savedAt};
   all.profiles[profile]=visit;storage?.setItem(RESUME_KEY,JSON.stringify(all));
  }
  const snap=snapshot(storage,session);
  if(Object.keys(snap.data).length){storage?.setItem(SAVE_META_KEY,String(savedAt));void backupSnapshot(snap);return {savedAt,visit,ok:true};}
 }catch{}
 return {savedAt,visit,ok:false};
}
export const formatSaveTime=t=>t?new Date(t).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'not yet';
export function lastSaved(storage=globalThis.localStorage){return Number(read(storage,SAVE_META_KEY))||Number(read(storage,'sunpetal-backup-meta'))||0;}
export function downloadSaveFile(storage=globalThis.localStorage,session=globalThis.sessionStorage){
 const data=snapshot(storage,session),blob=new Blob([JSON.stringify(data)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 const d=new Date(),ymd=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
 a.href=url;a.download='sunpetal-save-'+ymd+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);return data;
}
export async function importSave(value,storage=globalThis.localStorage,session=globalThis.sessionStorage){
 if(!validSave(value))throw Error('That is not a valid Sunpetal Valley save.');
 const old=snapshot(storage,session);
 // Keep the current game separately before any imported records replace it.
 const keep=putBackup('connected-before-import',old);
 const backed=await Promise.race([keep,new Promise(resolve=>setTimeout(()=>resolve(null),900))]);
 if(Object.keys(old.data).length&&!backed){try{storage.setItem(BEFORE_IMPORT,JSON.stringify(old));}catch{throw Error('Could not make a local backup. Download a save file before loading another one.')}}
 applySave(value,storage,session);importedThisPage=true;try{storage?.setItem(SAVE_META_KEY,String(Date.now()));}catch{}
 void backupSnapshot(snapshot(storage,session),{force:true});return true;
}
export function installAutosave({getVisit=()=>({}),interval=20000}={}){
 let active=true;
 function save(){if(!active)return;let visit={};try{visit=getVisit()??{}}catch{}return saveCurrentGame(visit);}
 const timer=setInterval(()=>{if(!document.hidden)save();},interval);
 const hide=()=>{if(document.hidden)save();};
 document.addEventListener('visibilitychange',hide);globalThis.addEventListener('pagehide',save);save();
 return {save,dispose(){active=false;clearInterval(timer);document.removeEventListener('visibilitychange',hide);globalThis.removeEventListener('pagehide',save);}};
}
let mounted=null;
export function resumeURL(profile=getActiveProfile(),storage=globalThis.localStorage){const visit=getResumeVisit(profile,storage),r=visit?.region??'village',url=new URL(r==='village'?'./town-square.html':'./biome-layout.html',import.meta.url);if(r!=='village')url.searchParams.set('biome',r);url.searchParams.set('resume','1');url.searchParams.set('v','coop-1');return url.href;}
export function mountSaveDialog({getVisit=()=>({}),onImported=()=>location.assign(resumeURL())}={}){
 if(mounted){mounted.setVisit(getVisit);return mounted;}
 const style=document.createElement('style');style.textContent=`
 .connected-save{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:14px;background:#233a35a8;backdrop-filter:blur(4px);font:15px system-ui,sans-serif;color:#47634e}
 .connected-save[hidden]{display:none}
 .connected-save .card{width:min(480px,100%);max-height:calc(100dvh - 28px);overflow:auto;border:2px solid #dfc8a0;border-radius:24px;background:#fff9ec;padding:20px;box-shadow:0 20px 60px #233a3555}
 .connected-save h2{margin:0;color:#537654;font:700 27px Georgia}.connected-save p{margin:8px 0;font-size:14px;line-height:1.4}
 .connected-save .row{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.connected-save button{border:1px solid #d9c19c;border-radius:12px;padding:10px 14px;background:#fffdf3;color:#42634d;font:700 14px system-ui;cursor:pointer;min-height:44px}
 .connected-save button.main{background:#64876a;color:#fffdf3}.connected-save .stamp{padding:10px 12px;border-radius:12px;background:#e7edd8;color:#46614e;font-size:13px}
 .connected-save .msg{min-height:20px;color:#396b47;font-size:13px}.connected-save .msg.bad{color:#a74852}
 `;document.head.append(style);
 const modal=document.createElement('div');modal.className='connected-save';modal.hidden=true;modal.innerHTML=`<section class="card" role="dialog" aria-modal="true" aria-label="Save and backup">
 <h2>✿ Save your valley</h2><p>Your connected-valley progress is saved on this device. Download a save to keep a copy or move to your phone. The file includes the saved records for both Joy and Taylor on this device.</p>
 <div class="stamp" aria-live="polite"></div><div class="row"><button class="main" data-save>Save now</button><button data-download>Download save file</button><button data-load>Load save file</button></div>
 <p>Loading a file updates matching saved records and keeps newer records missing from the file. We'll keep a backup of your current game first.</p>
 <p class="msg" aria-live="polite"></p><div class="row"><button data-restore>Restore previous backup</button><button data-close>Close</button></div>
 <input type="file" accept=".json,application/json" hidden data-file></section>`;
 document.body.append(modal);const $=s=>modal.querySelector(s),msg=(v,bad=false)=>{$('.msg').textContent=v;$('.msg').classList.toggle('bad',bad);};
 let getter=getVisit,returnFocus=null;
 function stamp(){const visit=getResumeVisit();$('.stamp').textContent='Last saved: '+formatSaveTime(lastSaved())+(visit?' · '+visit.region.replace(/^./,x=>x.toUpperCase()):'');}
 function save(){const report=saveCurrentGame(getter()??{});stamp();return report;}
 function show(){returnFocus=document.activeElement;modal.hidden=false;stamp();msg('');$('[data-save]').focus();}
 function close(){modal.hidden=true;returnFocus?.focus?.();}
 $('[data-save]').onclick=()=>{const r=save();msg(r.ok?'Saved. Your progress is safe on this device.':'Nothing to save yet, or storage is unavailable.',!r.ok);};
 $('[data-download]').onclick=()=>{save();downloadSaveFile();msg('Save file downloaded.');};
 $('[data-load]').onclick=()=>$('[data-file]').click();
 async function accept(value,label){if(!validSave(value)){msg('That file is not a Sunpetal Valley save.',true);return;}
  if(!globalThis.confirm('Load '+label+'? Matching Sunpetal records will be updated. A local backup is kept first.'))return;
  try{msg('Loading your save…');await importSave(value);msg('Save loaded. Reopening…');onImported();}catch(err){msg(err.message,true);}
 }
 $('[data-file]').onchange=async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;try{if(f.size>20*1024*1024)throw Error('Save file is too large.');await accept(JSON.parse(await f.text()),'the save from '+f.name);}catch(err){msg(err.message||'Could not read this save.',true);}};
 $('[data-restore]').onclick=async()=>{const v=(await getBackup('connected-before-import'))||parsed(read(localStorage,BEFORE_IMPORT))||(await getBackup('connected-prev'))||(await getBackup('prev1'));if(!validSave(v)){msg('No older backup is available yet.',true);return;}await accept(v,'the backup from '+formatSaveTime(v.savedAt));};
 $('[data-close]').onclick=close;modal.onclick=e=>{if(e.target===modal)close();};
 document.addEventListener('keydown',e=>{if(!modal.hidden&&e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}},true);
 mounted={show,close,save,get isVisible(){return !modal.hidden;},setVisit(fn){getter=fn;}};return mounted;
}
