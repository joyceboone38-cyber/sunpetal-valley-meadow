// Fishing and hunting mini-games: small, forgiving, one-thumb. Both are bottom-of-screen cards over the live world.
import {ING,FISH} from './reef-cook-data.js';
import {setBusy} from './reef-busy.js';
import {bobberApi} from './reef-gather.js';
import {fishBarBonus} from './story/hobbies.js';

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
  bobberApi.prepare(target.x,target.z,from.x,from.z);bobberApi.setTip(tip||null);
  const table=FISH[kind];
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
    F={f,x:sx,z:sz,dx:-1,dz:0,st:'approach',t:0,nib:0,nibMax:1+Math.floor(Math.random()*2),size:.5+f.diff*.45,orb:Math.atan2(sz-bp.z,sx-bp.x),circle:.9+Math.random()*.7,alpha:0,nibT:0,biteT:0};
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
      if(F.t>1.2){bobberApi.bite(false);act.classList.remove('pulse');scare('It slipped off the hook. Waiting for another one…');}
    }else if(F.st==='flee'){
      const away=Math.atan2(F.z-bp.z,F.x-bp.x);tx=F.x+Math.cos(away)*3;tz=F.z+Math.sin(away)*3;speed=2.4;F.alpha=Math.max(0,F.alpha-dt*1.1);
      if(F.alpha<=0){bobberApi.hideShadow();F=null;nextFishIn=1.2+Math.random()*1.6;return;}
    }
    const dx=tx-F.x,dz=tz-F.z,d=Math.hypot(dx,dz);
    if(d>.01){const step=Math.min(d,speed*dt);F.x+=dx/d*step;F.z+=dz/d*step;F.dx+=((dx/d)-F.dx)*Math.min(1,dt*6);F.dz+=((dz/d)-F.dz)*Math.min(1,dt*6);}
    if(F.st==='nibble'||F.st==='bite'){F.dx=bp.x-F.x||F.dx;F.dz=bp.z-F.z||F.dz;}
    bobberApi.shadow(F.x,F.z,Math.atan2(-F.dz,F.dx),F.size,F.alpha);
  }
  function scare(text){
    if(F)F.st='flee';
    say('Fishing',text);act.classList.remove('pulse');
  }
  function press(){
    if(phase!=='wait'||!F)return;
    if(F.st==='bite'){hook();return;}
    if(F.st==='flee')return;
    bobberApi.splash(bobberApi.pos().x,bobberApi.pos().z,.5);
    scare('Too early. The fish got spooked. Wait for the big splash and the !');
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
        say('You caught '+(/^[aeiou]/i.test(ing.name)?'an ':'a ')+ing.name.replace(/s$/,'')+'!',ing.icon+' '+size+' kg');
        onCatch?.(fish.id,size);quit.textContent='Done';c.insertBefore(again,quit);
      });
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
      fnext-=dt;if(fnext<=0){ftarget=.1+Math.random()*.8;fnext=.7+Math.random()*(1.4-fish.diff);}
      fpos+=(ftarget-fpos)*Math.min(1,dt*(1.5+fish.diff*3));
      zv+=(held?1.9:-1.5)*dt*1.4;zv*=.93;zone=Math.max(.1,Math.min(.9,zone+zv*dt));if(zone<=.1||zone>=.9)zv=0;
      const half=.14+fishBarBonus(),inside=Math.abs(fpos-zone)<half;
      progress+=(inside?.28:-.16-fish.diff*.08)*dt;
      // the bobber darts about with the fish and slides toward her as the bar fills
      bobberApi.reel(Math.max(0,Math.min(1,progress)),(fpos-.5)*2);
      splashT-=dt;if(splashT<=0){splashT=inside?.55:.9;const bp=bobberApi.pos();bobberApi.splash(bp.x+(Math.random()-.5)*.6,bp.z+(Math.random()-.5)*.6,.35);}
      g.clearRect(0,0,96,230);g.fillStyle='#d9ecf7';g.beginPath();g.roundRect(28,6,40,218,12);g.fill();
      g.fillStyle=inside?'#6fcf9a':'#8ad3ab';g.beginPath();g.roundRect(28,6+(1-(zone+half+.01))*218,40,(half*2+.02)*218,10);g.fill();
      g.font='26px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('🐟',48,6+(1-fpos)*218);
      g.fillStyle='#ffd3e0';g.fillRect(74,6,8,218);g.fillStyle='#ff6f9e';g.fillRect(74,6+(1-Math.max(0,Math.min(1,progress)))*218,8,Math.max(0,Math.min(1,progress))*218);
      if(progress>=1)end(true);
      else if(progress<=0||reelT>22)end(false);
    }
    if(phase!=='over'||ending||true)raf=requestAnimationFrame(frame);
  }
  raf=requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- hunting
// A gentle bow shot: the reticle drifts on your breathing, tap Shoot when it sits on the animal. Three arrows.
export function startHunt({label,icon,onResult,onEnd}){
  if(active)return;
  const c=card();active={close:()=>finish()};setBusy('hunting');
  const title=document.createElement('h4'),msg=document.createElement('p');title.textContent='Hunting: '+label;msg.textContent='Tap Shoot when the ring is on the animal. Arrows left: 3';
  const cv=document.createElement('canvas');cv.width=300;cv.height=240;
  const shoot=btn('Shoot','go',()=>fire());const quit=btn('Walk away','quit',()=>finish());
  c.append(title,msg,cv,shoot,quit);const g=cv.getContext('2d');
  let arrows=3,raf=0,last=performance.now(),t=0,done=false,flash=0,hitFx=0,tx=150,ty=130,tvx=22,tvy=8;
  const key=e=>{if(e.code==='Space'){e.preventDefault();fire();}};addEventListener('keydown',key);
  function fire(){
    if(done)return;
    const rx=150+Math.sin(t*1.7)*70+Math.sin(t*.9)*20,ry=120+Math.cos(t*1.3)*45;
    flash=1;arrows--;
    if(Math.hypot(rx-tx,ry-ty)<34){done=true;hitFx=1;title.textContent='A clean shot!';msg.textContent=icon+' You got it.';shoot.hidden=true;quit.textContent='Done';onResult?.(true);}
    else{msg.textContent=arrows>0?'Missed! Arrows left: '+arrows:'It bolted into the brush.';if(arrows<=0){done=true;shoot.hidden=true;quit.textContent='Close';onResult?.(false);}}
  }
  function finish(){cancelAnimationFrame(raf);removeEventListener('keydown',key);c.remove();active=null;setBusy('');onEnd?.();}
  function frame(now){
    const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;
    // the animal grazes and wanders a little inside the clearing
    tx+=tvx*dt;ty+=tvy*dt;if(tx<60||tx>240)tvx*=-1;if(ty<80||ty>180)tvy*=-1;if(Math.random()<.01)tvx=(Math.random()-.5)*50,tvy=(Math.random()-.5)*20;
    const bg=g.createLinearGradient(0,0,0,240);bg.addColorStop(0,'#cfeaff');bg.addColorStop(.5,'#cfeaff');bg.addColorStop(.5,'#8fd17a');bg.addColorStop(1,'#6bb560');g.fillStyle=bg;g.fillRect(0,0,300,240);
    for(let i=0;i<7;i++){g.fillStyle='#4b9a45';g.beginPath();g.arc(20+i*46,118+(i%2)*6,24,Math.PI,0);g.fill();}
    g.font='44px sans-serif';g.textAlign='center';g.textBaseline='middle';
    if(!(done&&hitFx)||hitFx>0){g.globalAlpha=done&&hitFx?Math.max(0,hitFx):1;g.fillText(icon,tx,ty+Math.sin(t*3)*2);g.globalAlpha=1;}
    if(hitFx>0)hitFx=Math.max(0,hitFx-dt*.8);
    if(!done||flash>0){
      const rx=150+Math.sin(t*1.7)*70+Math.sin(t*.9)*20,ry=120+Math.cos(t*1.3)*45;
      g.strokeStyle='rgba(255,90,120,'+(done?flash:1)+')';g.lineWidth=3;g.beginPath();g.arc(rx,ry,30,0,7);g.moveTo(rx-38,ry);g.lineTo(rx+38,ry);g.moveTo(rx,ry-38);g.lineTo(rx,ry+38);g.stroke();
    }
    if(flash>0)flash=Math.max(0,flash-dt*3);
    raf=requestAnimationFrame(frame);
  }
  raf=requestAnimationFrame(frame);
}
