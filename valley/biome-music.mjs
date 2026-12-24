import {soundtrackCue,installPrivateSoundtrack,readInstalledManifest,readInstalledTrack,removePrivateSoundtrack} from './private-soundtrack.mjs?v=1';
const PREF='sunpetal-sound-v1',PAUSED='sunpetal-soundtrack-paused-v1',SESSION_UNLOCK='sunpetal-private-music-unlocked';
const pick=(v,f)=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):f;
export function readMusicPreference(storage=globalThis.localStorage){try{const p=JSON.parse(storage?.getItem(PREF)||'{}')??{};return {volume:pick(p.music,.58),paused:storage?.getItem(PAUSED)==='1'}}catch{return {volume:.58,paused:false}}}
function saveVolume(volume){try{const p=JSON.parse(localStorage.getItem(PREF)||'{}')??{};localStorage.setItem(PREF,JSON.stringify({...p,music:volume}))}catch{}}
function savePause(paused){try{localStorage.setItem(PAUSED,paused?'1':'0')}catch{}}
// One media element, one source, one local object URL. The game scene owns it;
// a gate/bus navigation destroys it before the next scene opens.
export function createBiomeTrackPlayer({audio=new Audio(),makeURL=blob=>URL.createObjectURL(blob),revokeURL=url=>URL.revokeObjectURL(url),contextFactory=()=>{const C=globalThis.AudioContext||globalThis.webkitAudioContext;return C?new C():null},onChange=()=>{},fallbackURL=night=>new URL('../audio/'+(night?'night':'day')+'.mp3',import.meta.url).href,initial=readMusicPreference()}={}){
 audio.loop=true;audio.preload='metadata';audio.playsInline=true;audio.setAttribute?.('playsinline','');
 let volume=initial.volume,enabled=!initial.paused,unlocked=false,hidden=false,disposed=false,ctx=null,gain=null,source=null,objectURL=null,cue=null,status='ready',timer=null,revision=0,pendingKey=null;
 let night=false;
 const report=()=>onChange({enabled,unlocked,status,cue,volume});
 function applyVolume(level=enabled&&!hidden?volume:0){const value=.70*level;if(gain&&ctx){gain.gain.setTargetAtTime(value,ctx.currentTime,.08)}else try{audio.volume=value}catch{}}
 function attempt(){if(disposed||!unlocked||!enabled||hidden||!audio.src)return;const token=revision;let playing;try{playing=audio.play()}catch{status='tap';report();return}Promise.resolve(playing).then(()=>{if(token===revision&&!disposed){status='playing';report()}}).catch(()=>{if(token===revision&&!disposed){status='tap';report()}})}
 function unlock(){if(disposed)return;if(unlocked&&status==='playing'&&!audio.paused){if(ctx?.state==='suspended')ctx.resume().catch(()=>{});return}unlocked=true;if(!ctx)try{ctx=contextFactory();if(ctx){source=ctx.createMediaElementSource(audio);gain=ctx.createGain();source.connect(gain);gain.connect(ctx.destination);gain.gain.value=0;applyVolume()}}catch{gain=null;ctx?.close().catch(()=>{});ctx=null}
  // Invoke media playback in the same trusted event; do not await context.resume.
  ctx?.resume().catch(()=>{});applyVolume();attempt();
 }
 function setCue(next){
   if(disposed||!next||pendingKey===next.key)return;
   if(cue?.key===next.key){if(pendingKey!==null){revision++;clearTimeout(timer);pendingKey=null;night=cue.night;applyVolume();attempt()}return}
   revision++;const token=revision;clearTimeout(timer);pendingKey=next.key;night=next.night;const wasPlaying=status==='playing';
   const swap=()=>{if(disposed||token!==revision)return;pendingKey=null;audio.pause();if(objectURL)revokeURL(objectURL);objectURL=null;cue=next;
     if(next.blob){objectURL=makeURL(next.blob);audio.src=objectURL}else audio.src=next.url??fallbackURL(next.night);
     audio.load?.();status='ready';applyVolume();report();attempt();
   };
   if(wasPlaying&&enabled&&!hidden){applyVolume(0);timer=setTimeout(swap,220)}else swap()
 }
 function setVolume(v){volume=pick(v,volume);applyVolume();report()}
 function setEnabled(v){enabled=!!v;if(!enabled){audio.pause();status='paused';applyVolume(0)}else{applyVolume();attempt()}report()}
 function setHidden(v){hidden=!!v;if(hidden){audio.pause();applyVolume(0);ctx?.suspend().catch(()=>{})}else if(unlocked){ctx?.resume().catch(()=>{});applyVolume();attempt()}}
 function failed(){if(disposed||!cue)return;if(cue.private){setCue({key:'fallback:'+night,private:false,night,title:'Built-in '+(night?'night':'day')+' music',url:fallbackURL(night)})}else{status='unavailable';report()}}
 audio.addEventListener?.('error',failed);
 return {unlock,setCue,setVolume,setEnabled,setHidden,attempt,get state(){return {enabled,unlocked,status,cue,volume}},dispose(){disposed=true;revision++;clearTimeout(timer);audio.removeEventListener?.('error',failed);audio.pause();audio.removeAttribute?.('src');audio.load?.();if(objectURL)revokeURL(objectURL);objectURL=null;ctx?.close().catch(()=>{})}}
}
export function mountBiomeMusic({region,getNight=()=>false}){
 const aside=document.querySelector('main>aside');if(!aside)return null;
 const wrap=document.createElement('details');wrap.id='private-soundtrack-settings';wrap.className='sunpetal-sound-settings';wrap.style.cssText='margin:8px 0;padding:10px;border:1px solid #d8c7a3;border-radius:12px;background:#fff9e9;color:#50664c';
 const summary=document.createElement('summary');summary.textContent='Sound settings';summary.style.fontWeight='700';
 const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:8px;margin:9px 0';
 const label=document.createElement('label');label.htmlFor='sv-private-music-volume';label.textContent='Music';
 const range=document.createElement('input');range.id=label.htmlFor;range.type='range';range.min='0';range.max='100';range.step='1';range.style.cssText='width:100%;min-width:50px';
 const value=document.createElement('output');value.htmlFor=range.id;row.append(label,range,value);
 const toggle=document.createElement('button');toggle.type='button';
 const state=document.createElement('p');state.setAttribute('role','status');state.style.cssText='font-size:12px;margin:8px 0;color:#647653';
 const help=document.createElement('p');help.textContent='Install your private licensed Fantasy RPG soundtrack once on this device. No audio is uploaded; your existing game music remains if the pack is absent.';help.style.cssText='font-size:12px;margin:8px 0';
 const input=document.createElement('input');input.type='file';input.accept='.zip,application/zip';input.hidden=true;input.setAttribute('aria-label','Choose private soundtrack install ZIP');
 const install=document.createElement('button');install.type='button';install.textContent='Install private soundtrack ZIP';install.onclick=()=>input.click();
 const remove=document.createElement('button');remove.type='button';remove.textContent='Remove installed soundtrack';remove.hidden=true;
 const notice=document.createElement('p');notice.setAttribute('role','status');notice.style.cssText='font-size:12px;margin:6px 0;color:#8a5d43';
 wrap.append(summary,row,toggle,state,help,input,install,remove,notice);const quick=aside.querySelector('.sunpetal-quick-menu');if(quick)quick.after(wrap);else aside.prepend(wrap);
 let manifest=null,loading=false,disposed=false,selection=0,installedVersion=0,lastNight=null;
 const player=createBiomeTrackPlayer({onChange:s=>{range.value=Math.round(s.volume*100);value.value=range.value+'%';toggle.textContent=!s.enabled?'Resume music':!s.unlocked||s.status==='tap'?'Enable music':'Pause music';const text=s.cue?.private?'Private soundtrack · '+s.cue.title:'Built-in '+(s.cue?.night?'night':'day')+' music';state.textContent=text+(s.status==='tap'?' · Tap Enable music':s.status==='unavailable'?' · unavailable':'');document.body.dataset.soundtrack=s.cue?.private?'private':'fallback'}});
 function fallback(night){player.setCue({key:'fallback:'+night,private:false,night,title:'Built-in '+(night?'night':'day')+' music'})}
 async function refresh(force=false){
   if(disposed)return;const night=!!getNight();if(!force&&lastNight===night)return;lastNight=night;const seq=++selection,id=soundtrackCue(manifest,region,night);
   if(!id){fallback(night);return}
   try{const blob=await readInstalledTrack(id);if(disposed||seq!==selection)return;if(!blob||!blob.size)throw Error('Recording unavailable.');player.setCue({key:'private:'+installedVersion+':'+id,private:true,night,title:manifest.tracks[id].title,blob})}
   catch{if(!disposed&&seq===selection){notice.textContent='A private recording is unavailable; using the built-in music.';fallback(night)}}
 }
 const trusted=e=>{if(e.isTrusted&&!disposed){try{sessionStorage.setItem(SESSION_UNLOCK,'1')}catch{}player.unlock()}};
 for(const event of ['pointerdown','keydown','click'])document.addEventListener(event,trusted,true);
 function visibility(){player.setHidden(document.hidden)}document.addEventListener('visibilitychange',visibility);visibility();
 const nightButton=document.getElementById('night');nightButton?.addEventListener('click',()=>refresh());
 range.oninput=()=>{const volume=Number(range.value)/100;saveVolume(volume);player.setVolume(volume)};
 toggle.onclick=()=>{const s=player.state;if(!s.enabled){savePause(false);player.setEnabled(true);player.unlock()}else if(!s.unlocked||s.status==='tap'||s.status==='ready'){player.unlock()}else{savePause(true);player.setEnabled(false)}};
 function busy(v){loading=v;install.disabled=v;remove.disabled=v}
 input.onchange=async()=>{const file=input.files?.[0];if(!file||loading)return;busy(true);notice.textContent='Checking and saving your soundtrack locally…';try{manifest=await installPrivateSoundtrack(file);installedVersion++;remove.hidden=false;notice.textContent='Installed on this device. Use Enable music if your browser asks.';await refresh(true)}catch(e){notice.textContent=e.message||'Could not install soundtrack.'}finally{busy(false);input.value=''}};
 remove.onclick=async()=>{if(loading)return;busy(true);try{await removePrivateSoundtrack();manifest=null;installedVersion++;remove.hidden=true;notice.textContent='Private soundtrack removed from this browser.';await refresh(true)}catch(e){notice.textContent=e.message||'Could not remove soundtrack.'}finally{busy(false)}};
 const pref=readMusicPreference();range.value=Math.round(pref.volume*100);value.value=range.value+'%';toggle.textContent=pref.paused?'Resume music':'Enable music';
 const restoreGesture=()=>{try{if(!disposed&&sessionStorage.getItem(SESSION_UNLOCK)==='1'&&player.state.enabled)player.unlock()}catch{}};
 readInstalledManifest().then(async m=>{if(disposed)return;manifest=m;remove.hidden=!m;await refresh(true);restoreGesture()}).catch(async()=>{if(!disposed){notice.textContent='Local soundtrack storage unavailable; using built-in music.';await refresh(true);restoreGesture()}});
 // Observe night changes even when switched by travel restoration or another
 // game's control; the check does no work unless the phase actually changes.
 const poll=setInterval(()=>refresh(),700);
 const dispose=()=>{if(disposed)return;disposed=true;selection++;clearInterval(poll);for(const event of ['pointerdown','keydown','click'])document.removeEventListener(event,trusted,true);document.removeEventListener('visibilitychange',visibility);player.dispose()};
 window.addEventListener('pagehide',dispose,{once:true});
 return {player,dispose}
}
