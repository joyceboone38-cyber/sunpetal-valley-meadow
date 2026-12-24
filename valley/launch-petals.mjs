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
export function runPetals(cv){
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

