import {CUES} from './sound-cues.mjs?v=1';
const PREF='sunpetal-sound-v1';
const clamp=x=>Math.max(0,Math.min(1,x));
const pick=(n,f)=>Number.isFinite(n)?clamp(n):f;

function setup(){
  let stored;
  try{stored=JSON.parse(localStorage.getItem(PREF)||'{}');}catch{}
  const volume={music:pick(stored?.music,.58),effects:pick(stored?.effects,.68)};
  let ctx,musicGain,fxGain,unlocked=false,playing=false,sceneBlocked=false;
  let desired='day',fountainLevel=0,cricketLevel=0,footRun=0,footIndex=0,voiceCount=0,paused=false,warming=false;
  const loops=new Map(),cache=new Map(),recent=new Map(),reads=new Map();
  const files={day:40,night:41.1428541667,fountain:16,crickets:16};
  const listeners=['pointerdown','pointerup','keydown','click'];

  function load(name){
    if(cache.has(name))return cache.get(name);
    // A network failure can be retried, but never every render frame.
    if((reads.get(name)||0)>performance.now())return Promise.resolve(null);
    const task=fetch(new URL('./audio/'+name+'.mp3',import.meta.url))
      .then(r=>{if(!r.ok)throw Error('Audio unavailable');return r.arrayBuffer();})
      .then(bytes=>ctx.decodeAudioData(bytes))
      .catch(()=>{cache.delete(name);reads.set(name,performance.now()+8000);return null;});
    cache.set(name,task);return task;
  }
  function glide(node,value,seconds){
    if(!node||Math.abs(node.target-value)<.008)return;
    node.target=value;node.gain.setTargetAtTime(value,ctx.currentTime,seconds);
  }
  function layer(name,level,seconds){
    const exists=loops.get(name);
    if(exists){glide(exists.gain,level,seconds);return;}
    if(!level||!unlocked)return;
    // Claim this layer before fetching so multiple scene updates share one source.
    const rec={gain:null,level,seconds};loops.set(name,rec);
    load(name).then(buf=>{
      if(!buf){loops.delete(name);return;}
      if(loops.get(name)!==rec)return;
      const src=ctx.createBufferSource(),g=ctx.createGain();
      src.buffer=buf;src.loop=true;src.loopStart=0;src.loopEnd=Math.min(buf.duration,files[name]);
      g.gain.value=0;g.target=0;rec.gain=g;
      src.connect(g).connect(name==='day'||name==='night'?musicGain:fxGain);src.start();
      mix();
    });
  }
  function mix(){
    if(!unlocked)return;
    const ok=playing&&!sceneBlocked&&!paused;
    glide(musicGain,.68*volume.music,.042);
    glide(fxGain,.84*volume.effects,.035);
    layer('day',ok&&desired==='day'&&volume.music>0?1:0,.36);
    layer('night',ok&&desired==='night'&&volume.music>0?1:0,.36);
    layer('fountain',ok&&volume.effects>0?fountainLevel:0,.35);
    layer('crickets',ok&&volume.effects>0?cricketLevel:0,.35);
  }
  function unlock(evt){
    if(evt&&!evt.isTrusted)return;
    if(document.hidden)return;
    try{
      const Context=globalThis.AudioContext||globalThis.webkitAudioContext;
      if(!Context)return;
      if(!ctx){
        ctx=new Context();
        musicGain=ctx.createGain();fxGain=ctx.createGain();
        musicGain.connect(ctx.destination);fxGain.connect(ctx.destination);
        musicGain.gain.value=0;fxGain.gain.value=0;
      }
      if(ctx.state==='running'&&unlocked)return;
      Promise.resolve(ctx.resume()).then(()=>{
        if(ctx.state!=='running')return;
        unlocked=true;
        if(!warming){warming=true;load('effects');}
        mix();
      }).catch(()=>{});
    }catch{}
  }
  for(const kind of listeners)document.addEventListener(kind,unlock,true);
  document.addEventListener('visibilitychange',()=>{
    paused=document.hidden;
    mix();
    if(paused&&ctx?.state==='running')ctx.suspend().catch(()=>{});
    else if(!paused&&unlocked){ctx.resume().then(mix).catch(()=>{});}
  });
  document.addEventListener('sunpetal-ready',()=>{playing=true;mix();});

  function play(name,strength=1){
    const info=CUES[name];
    if(!info||!playing||!unlocked||paused||sceneBlocked||!volume.effects||ctx.state!=='running'||voiceCount>=7)return;
    const when=performance.now(),gap=name==='ui_select'?85:name.startsWith('step_')?150:name==='harvest'||name==='watering_can'?300:120;
    if(when-(recent.get(name)??-1e9)<gap)return;
    recent.set(name,when);
    load('effects').then(buf=>{
      if(!buf||!playing||sceneBlocked||paused||!volume.effects||ctx.state!=='running'||performance.now()-when>300||voiceCount>=7)return;
      const [offset,duration]=info;
      if(offset+duration>buf.duration)return;
      const src=ctx.createBufferSource(),g=ctx.createGain();
      src.buffer=buf;g.gain.value=strength;
      src.connect(g).connect(fxGain);
      voiceCount++;src.onended=()=>{voiceCount--;src.disconnect();g.disconnect();};
      src.start(ctx.currentTime,offset,duration);
    });
  }
  function ambience({night,blocked,outside,fountain,hearth}){
    const nextMode=night?'night':'day';
    const f=outside?clamp(1-fountain/13)*.87:0,n=outside&&night?.48:0;
    if(sceneBlocked!==blocked||desired!==nextMode||Math.abs(f-fountainLevel)>.025||Math.abs(n-cricketLevel)>.025){
      desired=nextMode;sceneBlocked=blocked;fountainLevel=f;cricketLevel=n;mix();
    }
    if(outside&&hearth<3.5&&performance.now()-(recent.get('hearth_crackle')??-1e9)>2300){
      play('hearth_crackle',.29*clamp(1-hearth/4.2));
    }
  }
  function step(distance,stone){
    if(distance<=0||distance>2){footRun=0;return;}
    footRun+=distance;
    if(footRun<.94)return;
    footRun%=.94;footIndex=1-footIndex;
    play('step_'+(stone?'stone':'grass')+'_'+(footIndex+1),.38);
  }
  function stop(){
    playing=false;sceneBlocked=false;
    for(const rec of loops.values())glide(rec.gain,0,.07);
    footRun=0;
  }
  function installSettings(menu){
    const details=document.createElement('details');details.id='sound-settings';
    const heading=document.createElement('summary');heading.textContent='Sound settings';details.append(heading);
    for(const [key,title] of [['music','Music'],['effects','Sound effects']]){
      const row=document.createElement('div');row.className='sound-row';
      const label=document.createElement('label');label.htmlFor='sv-volume-'+key;label.textContent=title;
      const range=document.createElement('input');range.id=label.htmlFor;range.type='range';range.min='0';range.max='100';range.step='1';range.value=String(Math.round(volume[key]*100));
      const value=document.createElement('output');value.htmlFor=range.id;value.value=range.value+'%';
      range.addEventListener('input',()=>{
        volume[key]=clamp(Number(range.value)/100);
        value.value=range.value+'%';
        try{localStorage.setItem(PREF,JSON.stringify(volume));}catch{}
        mix();
      });
      range.addEventListener('change',()=>{if(key==='effects')play('ui_select',.53);});
      row.append(label,range,value);details.append(row);
    }
    menu.append(details);
  }
  document.addEventListener('click',event=>{
    const b=event.target.closest?.('button');
    if(!event.isTrusted||!b||b.disabled||b.matches('[aria-disabled=true]'))return;
    if(b.closest('.book-journal')&&!b.matches('[aria-label="Close"]'))play('journal_page',.48);
    else if(b.matches('#map-close,#hud-menu #help')||b.closest('#life-panel')&&/^\s*(close|back|home)\b/i.test(b.textContent))play('ui_back',.51);
    else if(b.matches('#hud-menu-btn,#hud-icons button,#sky-pilot button')&&!b.matches('#jump,#burst'))play('ui_select',.5);
  },true);
  return {play,step,ambience,stop,installSettings};
}
export const sound=setup();
