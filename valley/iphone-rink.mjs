import {rink,createSkater,enterIce,exitIce,advance,renderDimensions} from './iphone-rink-physics.mjs';
const $=id=>document.getElementById(id);
const canvas=$('rink'), main=canvas.getContext('2d',{alpha:false}), back=document.createElement('canvas'), bg=back.getContext('2d',{alpha:false});
const skater=createSkater(),status=$('status'),stick=$('stick'),knob=$('knob'),start=$('enter'),stop=$('exit'),brake=$('brake'),light=$('light'),tip=$('tip');
const keys=new Set(), palm={id:null,x:0,z:0};
const lights=[[-11.8,-7],[-11.9,7],[11.9,-7],[11.8,7],[-5.4,20.7],[5.4,20.7],[-5.9,-21.7],[5.9,-21.7],[10.1,-16]];
let night=true,frame=0,last=0,shown='',metrics={scale:1,sy:.71,ox:0,oy:0};
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function setStage(next){
 if(next===shown)return;shown=next;
 status.textContent=next;status.classList.toggle('ice',skater.active);
}
function updateUI(force=false){
 start.hidden=skater.active;brake.hidden=stop.hidden=!skater.active;
 const speed=Math.hypot(skater.vx,skater.vz);
 setStage(skater.active?(skater.brake>0?'Braking':speed>.16?'On the ice':'Ready to glide'):'At the gate');
 const hint=skater.active?'Release to glide. Tap Brake to stop.':'Drag the joystick to move.';
 if(tip.textContent!==hint)tip.textContent=hint;
 const paused=skater.brake>0?'true':'false';
 if(force||brake.getAttribute('aria-pressed')!==paused)brake.setAttribute('aria-pressed',paused);
 // Narrow test telemetry: no save, network, identifiers or user data.
 document.body.dataset.stage=skater.active?'ice':'shore';
 document.body.dataset.speed=speed.toFixed(3);document.body.dataset.x=skater.x.toFixed(3);document.body.dataset.z=skater.z.toFixed(3);
}
function ellipse(ctx,x,z,rx,rz,fill,stroke=null,weight=.16){
 ctx.beginPath();ctx.ellipse(x,z,rx,rz,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
 if(stroke){ctx.lineWidth=weight;ctx.strokeStyle=stroke;ctx.stroke();}
}
function poly(ctx,pts,fill){
 ctx.beginPath();for(const [i,[x,y]] of pts.entries()){if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.fillStyle=fill;ctx.fill();
}
function soft(ctx,x,y,r,center,edge='rgba(0,0,0,0)'){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,center);g.addColorStop(1,edge);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function pine(ctx,x,z,s){
 ctx.save();ctx.translate(x,z);ctx.scale(s,s/.82);
 ellipse(ctx,.10,.51,1.26,.33,night?'#13243c70':'#69839143');
 ctx.fillStyle='#705767';ctx.fillRect(-.12,-.18,.24,.78);
 const p=night?['#29485a','#49687b','#b1c5d3']:['#4d7980','#78a0a1','#e4f2f5'];
 for(const [layer,size] of [[0,1.13],[1,.9],[2,.73]]){const y=.08-layer*.68;poly(ctx,[[-size,y],[0,y-1.25],[size,y],[.76*size,y+.14],[-.76*size,y+.14]],p[0]);poly(ctx,[[-size*.84,y-.09],[0,y-1.23],[size*.83,y-.09],[.39*size,y-.23],[0,y-.16],[-.36*size,y-.27]],p[2]);}
 ctx.restore();
}
function lantern(ctx,x,z){
 ctx.save();ctx.translate(x,z);ctx.scale(1,1/.76);
 ellipse(ctx,.12,.07,.55,.19,night?'#1f304c85':'#7996ab75');
 if(night)soft(ctx,0,-.63,2.36,'rgba(255,185,100,.56)');
 ctx.fillStyle='#533e4a';ctx.fillRect(-.09,-1.02,.18,1.25);ctx.fillRect(-.25,.11,.50,.12);
 ctx.fillStyle='#674755';ctx.fillRect(-.34,-1.46,.68,.60);
 ctx.fillStyle=night?'#ffe0a5':'#d6b783';ctx.fillRect(-.26,-1.39,.52,.42);
 poly(ctx,[[-.47,-1.46],[0,-1.77],[.47,-1.46]],'#544557');ctx.restore();
}
function hut(ctx,x,z){
 ctx.save();ctx.translate(x,z);ctx.scale(1,1/.81);
 ellipse(ctx,.34,.55,2.52,.68,night?'#14294070':'#8ba4b874');
 ctx.fillStyle=night?'#805956':'#ac775f';ctx.fillRect(-2.02,-2.10,4.04,2.65);
 ctx.fillStyle='#584654';for(let i=0;i<4;i++)ctx.fillRect(-2,-1.82+i*.59,4,.065);
 if(night)soft(ctx,-.78,-.88,2.44,'rgba(251,177,93,.55)');
 ctx.fillStyle='#544354';ctx.fillRect(.60,-1.46,1.01,2.01);ctx.fillStyle='#a47469';ctx.fillRect(.75,-1.31,.71,1.86);
 ctx.fillStyle='#eec382';ctx.fillRect(-1.62,-1.62,1.5,1.06);
 ctx.fillStyle='#624a57';ctx.fillRect(-.94,-1.62,.11,1.06);ctx.fillRect(-1.62,-1.15,1.5,.10);
 poly(ctx,[[-2.58,-1.92],[-.12,-3.64],[2.48,-2.0],[1.92,-1.72],[0,-2.18],[-1.88,-1.65]],night?'#4f6b81':'#6d9299');
 poly(ctx,[[-2.56,-2.0],[-.12,-3.64],[2.47,-2.06],[1.9,-2.13],[.39,-2.81],[.0,-2.54],[-.72,-2.29],[-1.35,-2.39],[-1.92,-2.06]],night?'#becfe1':'#f4f5ef');
 ctx.fillStyle='#e9ae74';ctx.fillRect(.36,-1.78,.24,.20);
 ctx.restore();
}
function drawBackground(){
 const w=back.width,h=back.height;
 const far=bg.createLinearGradient(0,0,0,h);
 far.addColorStop(0,night?'#314963':'#b7d5dd');far.addColorStop(1,night?'#596b83':'#e6ece9');
 bg.setTransform(1,0,0,1,0,0);bg.fillStyle=far;bg.fillRect(0,0,w,h);
 const {scale,sy,ox,oy}=metrics;
 bg.setTransform(scale,0,0,scale*sy,ox,oy);
 const c=night?{bank:'#8295ac',rim:'#a8bfce',inside:'#a5c2d6',shade:'#415c7b',blue:'#618ca9',etch:'#a9cce03c',trail:'#b3bdca',track:'#879bae'}:
 {bank:'#cddce5',rim:'#eff5f7',inside:'#c6eced',shade:'#5d929f',blue:'#9acecf',etch:'#effcff92',trail:'#e2e7e7',track:'#adbfc6'};
 ellipse(bg,.6,1.2,13.15,24.9,'#263d5488');
 ellipse(bg,0,0,13.0,24.6,c.bank);
 ellipse(bg,0,0,12.5,23.8,c.rim);
 ellipse(bg,0,0,11.35,22.5,c.shade);
 const glass=bg.createRadialGradient(-2,-4,.2,0,0,22);
 glass.addColorStop(0,c.blue);glass.addColorStop(.78,c.inside);glass.addColorStop(1,c.rim);
 ellipse(bg,0,0,11,22,glass);
 bg.save();bg.beginPath();bg.ellipse(0,0,10.82,21.82,0,0,Math.PI*2);bg.clip();
 for(let i=0;i<17;i++){
  const z=-20+i*2.63,x=-8.6+i%5*.68;
  bg.strokeStyle=c.etch;bg.lineWidth=i%5?.10:.24;bg.beginPath();bg.moveTo(x,z);bg.bezierCurveTo(x+4.5,z-2.45,x+11.6,z+2.3,x+17,z-.3);bg.stroke();
 }
 if(night)for(const [x,z] of lights)soft(bg,x*.93,z*.92,4.5,'rgba(255,196,117,.40)');
 bg.restore();
 const padGradient=bg.createLinearGradient(0,21,0,29);padGradient.addColorStop(0,c.trail);padGradient.addColorStop(1,'rgba(142,158,184,0)');
 poly(bg,[[-1.9,20.7],[1.9,20.7],[2.32,28.7],[-2.4,28.7]],padGradient);
 for(let i=0;i<8;i++){const z=22.3+i*.67;ellipse(bg,.19*Math.sin(i*1.3),z,1.12,.25,c.track);}
 const woods=[[-14.2,-22,1.1],[-13,-14,.91],[-15.1,-7,1.32],[-14.5,8,1.14],[-13.9,15,.86],[-12,22,1.15],[-8,-24,.68],[-2.5,-24.6,1.08],[2.2,-25.3,.80],[9.8,-25,1.15],[13.1,-18,1.42],[14.7,-9,.99],[14.8,-1,1.35],[14.5,9,1.1],[12.9,25,1.22],[-10,26,1.1]];
 woods.sort((a,b)=>a[1]-b[1]).forEach(([x,z,s])=>pine(bg,x,z,s));
 for(const [x,z] of lights)lantern(bg,x,z);
 hut(bg,13.9,18.2);
 for(let n=0;n<2;n++){const x=n?-4.4:4.4,z=24.2;ellipse(bg,x,z+.51,1.27,.32,'#4f60745c');poly(bg,[[x-1.15,z+.1],[x+1.1,z+.1],[x+1.1,z+.51],[x-1.15,z+.51]],'#876267');poly(bg,[[x-1.17,z-.20],[x+1.02,z-.20],[x+1.14,z+.12],[x-1.12,z+.12]],'#ba9588');}
}
function drawSkater(){
 const {scale,sy,ox,oy}=metrics;
 main.setTransform(1,0,0,1,0,0);main.drawImage(back,0,0);
 main.setTransform(scale,0,0,scale*sy,ox,oy);
 const speed=Math.hypot(skater.vx,skater.vz);
 if(skater.active&&speed>.42&&!reduced){
  const k=Math.min(.27,speed/20);main.lineCap='round';
  for(const off of [-.17,.17]){main.strokeStyle='rgba(239,249,255,.67)';main.lineWidth=.071;
   main.beginPath();main.moveTo(skater.x+off,skater.z+.04);main.quadraticCurveTo(skater.x-skater.vx*k*.55+off,skater.z-skater.vz*k*.50,skater.x-skater.vx*k+off,skater.z-skater.vz*k);main.stroke();}
 }
 main.save();main.translate(skater.x,skater.z);
 const f=skater.facing;ellipse(main,.23,.22,.79,.45,'#25344983');
 main.rotate(-f);
 ellipse(main,-.26,.36,.16,.47,'#d9eaf3','#73a0b5',.09);
 ellipse(main,.27,.38,.16,.47,'#d9eaf3','#73a0b5',.09);
 ellipse(main,0,0,.58,.62,'#c87e83','#6c4f68',.10);
 ellipse(main,-.53,.09,.17,.32,'#f8d3b1');ellipse(main,.53,.09,.17,.32,'#f8d3b1');
 ellipse(main,0,-.30,.42,.37,'#453740','#6c4b5d',.10);ellipse(main,.20,-.18,.11,.09,'#ffd0ae');
 poly(main,[[-.35,-.03],[.34,-.05],[.22,.10],[-.03,.32],[-.32,.22]],'#f3c780');
 main.restore();
}
function size(){
 const b=canvas.getBoundingClientRect(), d=renderDimensions(b.width,b.height);
 canvas.width=back.width=d.width;canvas.height=back.height=d.height;
 const sy=d.width/d.height>1.40?.60:.78,scale=Math.min(d.width/34.9,d.height/(57.5*sy));
 metrics={scale,sy,ox:d.width*.5,oy:d.height*.47};
 drawBackground();drawSkater();
}
function tick(now){
 frame=0;
 const dt=last?(now-last)/1000:.016;
 if(dt<.030&&last){frame=requestAnimationFrame(tick);return;}
 last=now;
 let dx=palm.x+Number(keys.has('arrowright')||keys.has('d'))-Number(keys.has('arrowleft')||keys.has('a'));
 let dz=palm.z+Number(keys.has('arrowdown')||keys.has('s'))-Number(keys.has('arrowup')||keys.has('w'));
 if(skater.active&&(keys.has('b')||keys.has(' ')))skater.brake=Math.max(skater.brake,.067);
 advance(skater,dx,dz,dt);updateUI();drawSkater();
 if(dx||dz||skater.brake>0||Math.hypot(skater.vx,skater.vz)>.02)frame=requestAnimationFrame(tick);
 else {skater.vx=skater.vz=0;last=0;updateUI();}
}
function wake(){if(!frame)frame=requestAnimationFrame(tick);}
function readStick(e){
 const b=stick.getBoundingClientRect(),px=e.clientX-b.x-b.width*.5,py=e.clientY-b.y-b.height*.5,r=Math.max(16,b.width*.40),len=Math.max(r,Math.hypot(px,py));
 palm.x=px/len;palm.z=py/len;
 if(Math.hypot(palm.x,palm.z)<.11)palm.x=palm.z=0;
 knob.style.transform='translate('+palm.x*r*.75+'px,'+palm.z*r*.75+'px)';wake();
}
function cancelStick(e){
 if(e&&e.pointerId!==palm.id)return;
 palm.x=palm.z=0;palm.id=null;knob.style.transform='';wake();
}
stick.addEventListener('pointerdown',e=>{if(palm.id!==null)return;palm.id=e.pointerId;stick.setPointerCapture(e.pointerId);readStick(e);});
stick.addEventListener('pointermove',e=>{if(palm.id===e.pointerId)readStick(e);});
for(const event of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(event,cancelStick);
start.onclick=()=>{enterIce(skater);updateUI(true);drawSkater();wake();};
stop.onclick=()=>{exitIce(skater);updateUI(true);drawSkater();wake();};
brake.onclick=()=>{skater.brake=.4;updateUI(true);wake();};
light.onclick=()=>{night=!night;light.textContent=night?'☾ Night':'☀ Day';light.setAttribute('aria-pressed',String(night));drawBackground();drawSkater();};
const controlKeys=new Set(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','b',' ']);
window.addEventListener('keydown',e=>{let key=e.key.toLowerCase();
 if(!controlKeys.has(key)||e.metaKey||e.ctrlKey||e.altKey||((e.target instanceof HTMLButtonElement||e.target instanceof HTMLAnchorElement)&&key===' '))return;
 e.preventDefault();keys.add(key);wake();
});
window.addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());wake();});
window.addEventListener('blur',()=>{keys.clear();cancelStick();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();cancelStick();last=0;}});
new ResizeObserver(size).observe(canvas);size();updateUI(true);
