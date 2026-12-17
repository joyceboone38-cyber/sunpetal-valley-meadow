// Fishing and hunting mini-games: small, forgiving, one-thumb. Both are bottom-of-screen cards over the live world.
import {ING,FISH,bitesAt,hoursText} from './reef-cook-data.js';
import {setBusy} from './reef-busy.js';
import {bobberApi} from './reef-gather.js?v=compact-coast-1';
import {fishBarBonus} from './story/hobbies.js';
import {has as hasBuff} from './reef-buffs.js';

const CSS=`
.mg{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:55;background:rgba(255,248,243,.96);border-radius:20px;box-shadow:0 10px 40px rgba(90,40,70,.35);padding:12px 16px;width:min(94vw,360px);text-align:center;color:#5a3a4a;font-family:inherit}
.mg[hidden]{display:none}
.mg.side{left:auto;right:14px;bottom:auto;top:46%;transform:translateY(-50%);width:210px}
.mg h4{margin:0 0 4px;font-size:16px}.mg p{margin:2px 0 8px;font-size:13px;color:#a98a98}
.mg canvas[hidden]{display:none}
.mg canvas{display:block;margin:6px auto;border-radius:14px;touch-action:none}
.mg button{border:0;border-radius:999px;font-weight:900;font-size:17px;padding:10px 28px;cursor:pointer;touch-action:manipulation}
.mg .go{background:linear-gradient(180deg,#ff8fb1,#f0658f);color:#fff;box-shadow:0 4px 0 #c94a73}
.mg .go.pulse{animation:mgpulse .45s ease-in-out infinite alternate}
@keyframes mgpulse{from{transform:scale(1)}to{transform:scale(1.12)}}
.mg .quit{background:none;color:#a98a98;font-size:12px;text-decoration:underline;padding:6px;font-weight:700}
`;
let css=false;
function card(){
  if(!css){const s=document.createElement('style');s.textContent=CSS;document.head.append(s);css=true;}
  const c=document.createElement('div');c.className='mg';document.body.append(c);return c;
}
const pickWeighted=list=>{let t=list.reduce((s,x)=>s+x.w,0),r=Math.random()*t;for(const x of list){r-=x.w;if(r<=0)return x;}return list[0];};
const btn=(label,cls,fn)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.addEventListener('click',fn);return b;};
let active=null;
export const minigameActive=()=>Boolean(active);

// ---------------------------------------------------------------- fishing
// Animal Crossing timing, then a forgiving reel bar. She casts with a rod (arm animations come from the avatar through
// pose()), a fish shadow swims to the bobber, circles, nibbles one or two times, and only the big splash and the "!" mean
// it is time to hook it. Tapping early just scares that fish off; there is no failing, only another fish.
const FISH_COLOR={perch:'#7fae6a',carp:'#d9a05a',trout:'#e0889c',catfish:'#8f7f70',goldkoi:'#ffb43a',sardine:'#a8c8dc',shrimp:'#ff9a7a',seabass:'#8fa8c8',squid:'#d9a0c8',crab:'#e8603c',lobster:'#d94a3a'};
export function startFishing({kind,target,from,onCatch,onEnd,pose=()=>false,tip}){
  if(active)return;
  const c=card();active={close:()=>finish()};setBusy('fishing');
  bobberApi.prepare(target.x,target.z,from.x,from.z,target.y);bobberApi.setTip(tip||null);
  // only the fish that bite at this hour on her clock; the rare night and morning fish join the list in their hours
  const hour=new Date().getHours(),table=(FISH[kind]||FISH.river).filter(f=>bitesAt(f,hour));
  let phase='cast',t=0,raf=0,last=performance.now(),fish=null,held=false,zone=.5,zv=0,fpos=.5,ftarget=.5,fnext=0,progress=.3,reelT=0,splashT=0,gone=false,nextFishIn=0,ending=false;
  let hooked=null,F=null;
  const title=document.createElement('h4'),msg=document.createElement('p');
  const cv=document.createElement('canvas');cv.width=96;cv.height=230;cv.hidden=true;
  const act=btn('Hook it!','go',()=>press());act.hidden=true;
  const quit=btn('Pull the line in','quit',()=>finish());
  c.append(title,msg,cv,act,quit);
  const g=cv.getContext('2d');
  const say=(h,m)=>{title.textContent=h;msg.textContent=m;};
  say('Casting…','Here it goes.');
  pose('cast');
  const key=e=>{if(e.code==='Space'||e.key==='Enter'){e.preventDefault();if(e.type==='keydown'){held=true;press();}else held=false;}};
  addEventListener('keydown',key);addEventListener('keyup',key);
  const up=()=>{held=false;};cv.addEventListener('pointerdown',()=>{held=true;});addEventListener('pointerup',up);
  act.addEventListener('pointerdown',()=>{held=true;});
  let released=false;
  function spawnFish(){
    const f=pickWeighted(table),bp=bobberApi.pos();
    let sx=bp.x,sz=bp.z,ok=false;const a0=Math.random()*Math.PI*2;
    for(const r of [2.2,1.6,1.1]){for(let i=0;i<12&&!ok;i++){const a=a0+i*Math.PI/6,x=bp.x+Math.cos(a)*r,z=bp.z+Math.sin(a)*r;if(bobberApi.water(x,z)){sx=x;sz=z;ok=true;}}if(ok)break;}
    F={f,x:sx,z:sz,dx:-1,dz:0,st:'approach',t:0,nib:0,nibMax:hasBuff('lucky')?1:1+Math.floor(Math.random()*2),size:.5+f.diff*.45,orb:Math.atan2(sz-bp.z,sx-bp.x),circle:.9+Math.random()*.7,alpha:0,nibT:0,biteT:0};
    F.dx=bp.x-sx;F.dz=bp.z-sz;
  }
  function moveFish(dt){
    const bp=bobberApi.pos();let tx=bp.x,tz=bp.z,speed=1.1;
    F.t+=dt;F.alpha=Math.min(.45,F.alpha+dt*.9);
    if(F.st==='approach'){
      const d=Math.hypot(F.x-bp.x,F.z-bp.z);F.orb=Math.atan2(F.z-bp.z,F.x-bp.x);
      tx=bp.x+Math.cos(F.orb)*.7;tz=bp.z+Math.sin(F.orb)*.7;
      if(d<.85){F.st='circle';F.t=0;}
    }else if(F.st==='circle'){
      F.orb+=1.5*dt;tx=bp.x+Math.cos(F.orb)*.6;tz=bp.z+Math.sin(F.orb)*.6;speed=1.8;
      if(F.t>F.circle){F.st='nibble';F.t=0;F.nibT=.45;}
    }else if(F.st==='nibble'){
      // it swims up to the bobber, turns to face it and noses it
      tx=bp.x+Math.cos(F.orb)*.3;tz=bp.z+Math.sin(F.orb)*.3;speed=1.2;
      F.nibT-=dt;
      if(F.nibT<=0){
        if(F.nib<F.nibMax){F.nib++;bobberApi.nibble();F.nibT=.85;msg.textContent='A nibble. Not yet…';}
        else{F.st='bite';F.t=0;bobberApi.bite(true);act.classList.add('pulse');say('A bite!','Hook it now!');}
      }
    }else if(F.st==='bite'){
      tx=bp.x+Math.cos(F.orb)*.12;tz=bp.z+Math.sin(F.orb)*.12;speed=.8;
      if(F.t>(hasBuff('lucky')?4:3)){bobberApi.bite(false);act.classList.remove('pulse');scare('It slipped off the hook. Waiting for another one…');}
    }else if(F.st==='flee'){
      const away=Math.atan2(F.z-bp.z,F.x-bp.x);tx=F.x+Math.cos(away)*3;tz=F.z+Math.sin(away)*3;speed=2.4;F.alpha=Math.max(0,F.alpha-dt*1.1);
      if(F.alpha<=0){bobberApi.hideShadow();F=null;nextFishIn=(1.2+Math.random()*1.6)*(hasBuff('lucky')?.55:1);return;}
    }
    const dx=tx-F.x,dz=tz-F.z,d=Math.hypot(dx,dz);
    if(d>.01){const step=Math.min(d,speed*dt);F.x+=dx/d*step;F.z+=dz/d*step;F.dx+=((dx/d)-F.dx)*Math.min(1,dt*6);F.dz+=((dz/d)-F.dz)*Math.min(1,dt*6);}
    if(F.st==='nibble'||F.st==='bite'){F.dx=bp.x-F.x||F.dx;F.dz=bp.z-F.z||F.dz;}
    bobberApi.shadow(F.x,F.z,Math.atan2(-F.dz,F.dx),F.size,F.alpha,F.f.id);
  }
  function scare(text){
    if(F)F.st='flee';
    say('Fishing',text);act.classList.remove('pulse');
  }
  function press(){
    if(phase!=='wait'||!F)return;
    if(F.st==='bite'){hook();return;}
    if(F.st==='flee')return;
    bobberApi.splash(bobberApi.pos().x,bobberApi.pos().z,.3);
    say('Fishing','Not yet. Wait for the big splash and the !');   // hooking early is forgiven: the fish stays
  }
  function hook(){
    hooked=F.f;fish=hooked;phase='hook';t=0;bobberApi.hideShadow();F=null;act.classList.remove('pulse');
    say('Got it!','Hold on…');act.hidden=true;pose('bite');
  }
  function startReel(){
    phase='reel';pose('reel');bobberApi.bang(false);c.classList.add('side');
    say('Reel it in!','Hold to lift the green bar and keep the fish inside it.');
    cv.hidden=false;act.textContent='Hold to reel';act.hidden=false;
    zone=.5;zv=0;fpos=.5;progress=.3;reelT=0;
  }
  function end(success){
    phase='over';c.classList.remove('side');cv.hidden=true;act.hidden=true;bobberApi.bite(false);bobberApi.reel(0,0);act.classList.remove('pulse');
    const again=btn('Cast again','go',()=>{c.remove();active=null;removeEventListener('keydown',key);removeEventListener('keyup',key);removeEventListener('pointerup',up);bobberApi.releaseCatch();bobberApi.hide();setBusy('');startFishing({kind,target,from,onCatch,onEnd,pose,tip});});
    if(success){
      ending=true;pose('catch');
      const ing=ING[fish.id];const size=Math.round((.6+Math.random()*1.1)*(fish.diff>.8?3:fish.diff>.5?1.6:1)*10)/10;
      say('…','');
      bobberApi.catchFish(FISH_COLOR[fish.id]||'#8fb8d8',Math.min(.7,.3+size*.14),()=>{
        say('You caught '+(/^[aeiou]/i.test(ing.name)?'an ':'a ')+ing.name.replace(/s$/,'')+'!',ing.icon+' '+size+' kg'+(fish.hours?' · only bites '+hoursText(fish):''));
        onCatch?.(fish.id,size);quit.textContent='Done';c.insertBefore(again,quit);
      },fish.id);
    }else{
      pose('miss');bobberApi.splash(bobberApi.pos().x,bobberApi.pos().z,.7);
      say('It slipped away…','That is all right. Cast again whenever you like.');quit.textContent='Close';c.insertBefore(again,quit);
    }
  }
  function finish(){
    cancelAnimationFrame(raf);removeEventListener('keydown',key);removeEventListener('keyup',key);removeEventListener('pointerup',up);
    bobberApi.releaseCatch();bobberApi.hide();bobberApi.setTip(null);pose(null);c.remove();active=null;setBusy('');onEnd?.();
  }
  function frame(now){
    const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;
    if(phase==='cast'){
      if(!released&&t>=.55){released=true;bobberApi.cast(()=>{if(phase==='cast'){phase='wait';t=0;pose('wait');say('Fishing','Watch the water. Hook it only at the big splash and the !');act.textContent='Hook it!';act.hidden=false;nextFishIn=.5+Math.random()*.9;}});}
      if(t>2.5&&phase==='cast'){phase='wait';t=0;pose('wait');act.hidden=false;nextFishIn=.5;}
    }else if(phase==='wait'){
      if(F)moveFish(dt);else{nextFishIn-=dt;if(nextFishIn<=0)spawnFish();}
    }else if(phase==='hook'){
      if(t>.55)startReel();
    }else if(phase==='reel'){
      reelT+=dt;
      // the fish drifts to random targets; harder fish move faster
      fnext-=dt;if(fnext<=0){ftarget=.1+Math.random()*.8;fnext=1.2+Math.random()*(1.6-fish.diff);}
      fpos+=(ftarget-fpos)*Math.min(1,dt*(1+fish.diff*1.6));
      zv+=(held?1.9:-1.5)*dt*1.4;zv*=.93;zone=Math.max(.1,Math.min(.9,zone+zv*dt));if(zone<=.1||zone>=.9)zv=0;
      const half=.23+fishBarBonus(),inside=Math.abs(fpos-zone)<half;
      progress=Math.max(.04,progress+(inside?.4:-.06-fish.diff*.03)*dt);   // it never drains to nothing: nothing to fail
      // the bobber darts about with the fish and slides toward her as the bar fills
      bobberApi.reel(Math.max(0,Math.min(1,progress)),(fpos-.5)*2);
      splashT-=dt;if(splashT<=0){splashT=inside?.55:.9;const bp=bobberApi.pos();bobberApi.splash(bp.x+(Math.random()-.5)*.6,bp.z+(Math.random()-.5)*.6,.35);}
      g.clearRect(0,0,96,230);g.fillStyle='#d9ecf7';g.beginPath();g.roundRect(28,6,40,218,12);g.fill();
      g.fillStyle=inside?'#6fcf9a':'#8ad3ab';g.beginPath();g.roundRect(28,6+(1-(zone+half+.01))*218,40,(half*2+.02)*218,10);g.fill();
      g.font='26px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('🐟',48,6+(1-fpos)*218);
      g.fillStyle='#ffd3e0';g.fillRect(74,6,8,218);g.fillStyle='#ff6f9e';g.fillRect(74,6+(1-Math.max(0,Math.min(1,progress)))*218,8,Math.max(0,Math.min(1,progress))*218);
      if(progress>=1)end(true);
      else if(reelT>26)end(true);   // a long tussle ends with the fish tired out, never a loss
    }
    if(phase!=='over'||ending||true)raf=requestAnimationFrame(frame);
  }
  raf=requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- hunting
// Hold to draw the bow, a ring closes in, and when she is fully drawn it flashes and starts to breathe in and out. Let go
// when the ring is smallest. The arrow flies to the real animal in the world. Three arrows, nothing to fail.
export function startHunt({label,icon,onResult,onEnd,pose=()=>false,shot,getPrey,bow={sweet:.26,arrows:3,name:'Makeshift bow'},skill='',track=null}){
  if(active)return;
  const c=card();c.classList.add('side');active={close:()=>finish()};setBusy('hunting');
  const title=document.createElement('h4'),msg=document.createElement('p');title.textContent='Hunting: '+label;
  const cv=document.createElement('canvas');cv.width=220;cv.height=150;cv.style.maxWidth='100%';
  const drawBtn=btn('Hold to draw','go',()=>{});const quit=btn('Walk away','quit',()=>finish());
  const world=document.createElement('canvas');world.width=world.height=200;world.style.cssText='position:fixed;pointer-events:none;z-index:70;display:none;width:200px;height:200px';document.body.append(world);const wg=world.getContext('2d');
  const gear=document.createElement('p');gear.className='hunt-gear';gear.style.cssText='margin:0 0 4px;font-size:12px;opacity:.75';gear.textContent=bow.name+(skill?' · '+skill:'');
  c.append(title,gear,msg,cv,drawBtn,quit);const g=cv.getContext('2d');
  let arrows=bow.arrows,phase='ready',t=0,r=1,raf=0,last=performance.now(),fired=false,flash=0,wasHit=false,timer=0;
  const SWEET0=bow.sweet;const sweetNow=()=>Math.min(.46,SWEET0*(hasBuff('steady')?1.35:1));
  const say=(h,m)=>{if(h!==null)title.textContent=h;msg.textContent=m;};
  const ease=x=>x*x*(3-2*x);
  pose('ready');say(null,'Hold the button to draw the bow. Let go when the ring is smallest. Arrows left: '+arrows);
  function press(){
    if(phase!=='ready')return;
    phase='draw';t=0;pose('draw');say(null,'Drawing…');
  }
  function release(){
    if(phase==='draw'){loose(false,'Too soon. Draw all the way back first.');}
    else if(phase==='hold'){loose(r<=sweetNow(),r<=sweetNow()?'':'The ring was still wide. Wait for it to shrink.');}
  }
  function loose(hit,why){
    phase='shoot';t=0;fired=false;wasHit=hit;arrows--;pose('shoot');drawBtn.hidden=true;
    c.dataset.why=why;
  }
  const key=e=>{if(e.code==='Space'){e.preventDefault();if(e.type==='keydown'){if(!e.repeat)press();}else release();}};
  addEventListener('keydown',key);addEventListener('keyup',key);
  drawBtn.addEventListener('pointerdown',e=>{e.preventDefault();press();});
  const up=()=>release();addEventListener('pointerup',up);
  // A touch the phone takes over (a swipe, a call, switching apps) puts the bow down without spending an arrow.
  const abort=()=>{if(phase==='draw'||phase==='hold'){phase='ready';r=1;t=0;pose('ready');say(null,'Hold the button to draw the bow. Arrows left: '+arrows);}};
  addEventListener('pointercancel',abort);addEventListener('blur',abort);
  drawBtn.style.touchAction='none';
  // Every shot settles exactly once. If the arrow never reports landing (no effects layer, a hidden tab, a missed frame),
  // a timer settles it, so the hunt can never sit with its button hidden.
  let landed=true,guard=0;
  function fly(){
    const pos={x:0,y:0,z:0,copy(v){this.x=v.x;this.y=v.y;this.z=v.z;return this;}},dir={x:0,y:0,z:1,copy(v){this.x=v.x;this.y=v.y;this.z=v.z;return this;}};
    const prey=getPrey?.();
    landed=false;clearTimeout(guard);
    if(!shot?.(pos,dir)||!prey){settle(wasHit);return;}
    guard=setTimeout(()=>settle(wasHit),2200);
    try{bobberApi.arrowFly(pos,dir,prey.x,prey.z,wasHit,settle);}catch(e){settle(wasHit);}
  }
  function settle(hit){
    if(landed)return;landed=true;clearTimeout(guard);
    if(hit){
      phase='over';pose('cheer');say('A clean shot!',icon+' You got it.');quit.textContent='Done';onResult?.(true);
    }else if(arrows>0){
      phase='wait';timer=1.0;say('Missed!',(c.dataset.why||'Just wide.')+' Arrows left: '+arrows);pose('miss');
    }else{
      phase='over';pose('miss');say('It bolted into the brush.','That is all right. Try again whenever you like.');quit.textContent='Close';onResult?.(false);
    }
  }
  function finish(){cancelAnimationFrame(raf);clearTimeout(guard);landed=true;removeEventListener('keydown',key);removeEventListener('keyup',key);removeEventListener('pointerup',up);removeEventListener('pointercancel',abort);removeEventListener('blur',abort);pose(null);world.remove();c.remove();active=null;setBusy('');onEnd?.();}
  function frame(now){
    const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;
    if(phase==='draw'){r=1-.5*ease(Math.min(1,t/1.0));if(t>=1.0){phase='hold';t=0;pose('hold');flash=1;say(null,'Ready! Let go when the ring is smallest.');}}
    else if(phase==='hold'){r=.31+.19*Math.cos(t*Math.PI*2/1.4);}
    else if(phase==='shoot'){if(!fired&&t>=.12){fired=true;fly();}}
    else if(phase==='wait'){timer-=dt;if(timer<=0){phase='ready';r=1;t=0;pose('ready');drawBtn.hidden=false;say(null,'Hold the button to draw the bow. Arrows left: '+arrows);}}
    if(phase==='ready')r=1;
    // the ring: a pink ring closes on the animal; it turns green when it is small enough to let go
    const good=r<=sweetNow()&&(phase==='hold');
    function paint(g,w,h,k,hud){
      g.clearRect(0,0,w,h);
      const cx=w/2,cy=hud?75:h/2,sweet=(14+sweetNow()*56)*k,ring=(14+r*56)*k;
      g.fillStyle='rgba(120,200,150,.22)';g.beginPath();g.arc(cx,cy,sweet,0,7);g.fill();
      g.strokeStyle='rgba(111,207,154,.9)';g.lineWidth=2;g.setLineDash([4,4]);g.beginPath();g.arc(cx,cy,sweet,0,7);g.stroke();g.setLineDash([]);
      if(hud){g.font='38px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(icon,cx,cy+2);}
      g.strokeStyle=good?'#3fbf7f':'#ff6f9e';g.lineWidth=phase==='ready'?2:4;g.beginPath();g.arc(cx,cy,ring,0,7);g.stroke();
      if(flash>0){g.strokeStyle='rgba(255,255,255,'+flash+')';g.lineWidth=8;g.beginPath();g.arc(cx,cy,ring+6*(1-flash),0,7);g.stroke();}
      if(hud){g.font='16px sans-serif';g.textAlign='left';g.fillText('🏹'.repeat(Math.max(0,arrows)),8,138);}
    }
    // aiming in the world: the ring sits on the animal itself. If the animal cannot be placed on screen, the card shows the ring instead.
    let spot=null;try{spot=track?.()||null;}catch(e){spot=null;}
    if(spot&&phase!=='over'){
      world.style.display='block';world.style.left=(spot.x-100)+'px';world.style.top=(spot.y-100)+'px';
      paint(wg,200,200,1.35,false);cv.style.display='none';
    }else{world.style.display='none';cv.style.display=phase==='over'?'none':'';paint(g,220,150,1,true);}
    const gearText=bow.name+(skill?' · '+skill:'')+(spot?'   '+'🏹'.repeat(Math.max(0,arrows)):'');
    if(gear.textContent!==gearText)gear.textContent=gearText;
    flash=Math.max(0,flash-dt*2.2);
    drawBtn.textContent=phase==='hold'?'Let go!':phase==='draw'?'Keep holding…':'Hold to draw';
    raf=requestAnimationFrame(frame);
  }
  raf=requestAnimationFrame(frame);
}
