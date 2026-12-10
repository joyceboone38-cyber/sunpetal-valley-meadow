// Fishing and hunting mini-games: small, forgiving, one-thumb. Both are bottom-of-screen cards over the live world.
import {ING,FISH} from './reef-cook-data.js';
import {setBusy} from './reef-busy.js';
import {bobberApi} from './reef-gather.js';
import {fishBarBonus} from './story/hobbies.js';

const CSS=`
.mg{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:55;background:rgba(255,248,243,.96);border-radius:20px;box-shadow:0 10px 40px rgba(90,40,70,.35);padding:12px 16px;width:min(94vw,360px);text-align:center;color:#5a3a4a;font-family:inherit}
.mg[hidden]{display:none}
.mg h4{margin:0 0 4px;font-size:16px}.mg p{margin:2px 0 8px;font-size:13px;color:#a98a98}
.mg canvas{display:block;margin:6px auto;border-radius:14px;touch-action:none}
.mg button{border:0;border-radius:999px;font-weight:900;font-size:17px;padding:10px 28px;cursor:pointer;touch-action:manipulation}
.mg .go{background:linear-gradient(180deg,#ff8fb1,#f0658f);color:#fff;box-shadow:0 4px 0 #c94a73}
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
export function startFishing({kind,target,from,onCatch,onEnd}){
  if(active)return;
  const c=card();active={close:()=>finish()};setBusy('fishing');
  bobberApi.show(target.x,target.z,from.x,from.z);
  const table=FISH[kind];
  let phase='wait',t=0,biteAt=1.6+Math.random()*3.4,raf=0,last=performance.now(),fish=null,held=false,zone=.5,zv=0,fpos=.5,ftarget=.5,fnext=0,progress=.3,reelT=0;
  const title=document.createElement('h4'),msg=document.createElement('p');
  const cv=document.createElement('canvas');cv.width=96;cv.height=230;cv.hidden=true;
  const act=btn('Reel!','go',()=>press());act.hidden=true;
  const quit=btn('Pull the line in','quit',()=>finish());
  c.append(title,msg,cv,act,quit);
  const g=cv.getContext('2d');
  title.textContent='Fishing';msg.textContent='Waiting for a bite…';
  const key=e=>{if(e.code==='Space'||e.key==='Enter'){e.preventDefault();if(e.type==='keydown'){held=true;press();}else held=false;}};
  addEventListener('keydown',key);addEventListener('keyup',key);
  const up=()=>{held=false;};cv.addEventListener('pointerdown',()=>{held=true;});addEventListener('pointerup',up);
  act.addEventListener('pointerdown',()=>{held=true;});
  function press(){
    if(phase==='bite'){startReel();}
  }
  function startReel(){
    phase='reel';fish=pickWeighted(table);bobberApi.bite(true);
    title.textContent='Reel it in!';msg.textContent='Hold to lift the green bar and keep the fish inside it.';
    cv.hidden=false;act.textContent='Hold to reel';act.hidden=false;
    zone=.5;zv=0;fpos=.5;progress=.3;reelT=0;
  }
  function end(success){
    phase='over';cancelAnimationFrame(raf);bobberApi.bite(false);cv.hidden=true;act.hidden=true;
    if(success){
      const ing=ING[fish.id];const size=Math.round((.6+Math.random()*1.1)*(fish.diff>.8?3:fish.diff>.5?1.6:1)*10)/10;
      title.textContent='You caught '+(/^[aeiou]/i.test(ing.name)?'an ':'a ')+ing.name.replace(/s$/,'')+'!';msg.textContent=ing.icon+' '+size+' kg';
      onCatch?.(fish.id,size);
    }else{title.textContent='It got away…';msg.textContent='Try again. The bobber is still in the water.';}
    quit.textContent=success?'Done':'Close';
    const again=btn('Cast again','go',()=>{c.remove();active=null;removeEventListener('keydown',key);removeEventListener('keyup',key);removeEventListener('pointerup',up);setBusy('');startFishing({kind,target,from,onCatch,onEnd});});
    c.insertBefore(again,quit);
  }
  function finish(){
    cancelAnimationFrame(raf);removeEventListener('keydown',key);removeEventListener('keyup',key);removeEventListener('pointerup',up);
    bobberApi.hide();bobberApi.bite(false);c.remove();active=null;setBusy('');onEnd?.();
  }
  function frame(now){
    const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;
    if(phase==='wait'&&t>=biteAt){phase='bite';t=0;bobberApi.bite(true);title.textContent='A bite!';msg.textContent='Tap Reel now!';act.textContent='Reel!';act.hidden=false;}
    else if(phase==='bite'&&t>1.3){phase='wait';t=0;biteAt=1.8+Math.random()*3;bobberApi.bite(false);act.hidden=true;title.textContent='Fishing';msg.textContent='Too slow. Waiting for another bite…';}
    else if(phase==='reel'){
      reelT+=dt;
      // the fish drifts to random targets; harder fish move faster
      fnext-=dt;if(fnext<=0){ftarget=.1+Math.random()*.8;fnext=.7+Math.random()*(1.4-fish.diff);}
      fpos+=(ftarget-fpos)*Math.min(1,dt*(1.5+fish.diff*3));
      zv+=(held?1.9:-1.5)*dt*1.4;zv*=.93;zone=Math.max(.1,Math.min(.9,zone+zv*dt));if(zone<=.1||zone>=.9)zv=0;
      const half=.14+fishBarBonus(),inside=Math.abs(fpos-zone)<half;
      progress+=(inside?.28:-.16-fish.diff*.08)*dt;
      g.clearRect(0,0,96,230);g.fillStyle='#d9ecf7';g.beginPath();g.roundRect(28,6,40,218,12);g.fill();
      g.fillStyle=inside?'#6fcf9a':'#8ad3ab';g.beginPath();g.roundRect(28,6+(1-(zone+half+.01))*218,40,(half*2+.02)*218,10);g.fill();
      g.font='26px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('🐟',48,6+(1-fpos)*218);
      g.fillStyle='#ffd3e0';g.fillRect(74,6,8,218);g.fillStyle='#ff6f9e';g.fillRect(74,6+(1-Math.max(0,Math.min(1,progress)))*218,8,Math.max(0,Math.min(1,progress))*218);
      if(progress>=1)return end(true),undefined;
      if(progress<=0||reelT>22)return end(false),undefined;
    }
    raf=requestAnimationFrame(frame);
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
