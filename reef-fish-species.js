// One distinct caught-fish model and one matching shadow silhouette for every species the game can hook, so a perch, a carp,
// a catfish and a crab never look alike. Models face +X, about one unit long (the game scales them by catch size).
// makeCatch(id) is the colourful thing you reel out; makeShadow(id) is the dark shape you see under the water first.
import * as T from './vendor/three.module.min.js';
import {makeKoi} from './reef-water-critters.js';

const std=(color,rough=.55,extra={})=>new T.MeshStandardMaterial({color,roughness:rough,...extra});
const smooth=x=>x*x*(3-2*x);
const SPH=new T.SphereGeometry(.5,16,12);
const mesh=(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);return m;};
const eye=(r,x,y,z,iris)=>{const g=new T.Group();g.position.set(x,y,z);
  if(iris)g.add(mesh(SPH,std(iris,.3),-.002,0,0,r*2.5,r*2.5,r*2.5));
  g.add(new T.Mesh(new T.SphereGeometry(r,12,10),std('#2b1d1a',.2)));
  const h=new T.Mesh(new T.SphereGeometry(r*.4,8,6),new T.MeshBasicMaterial({color:0xffffff}));h.position.set(r*.42,r*.5,r*.5);g.add(h);return g;};

// ---- body shape shared by the true fish: blunt head, long taper to the tail stalk ----
const FISH={
  perch:  {R:.2, hd:.3, p:.9, stalk:.045,depth:1.4, wid:.7, bell:.4, headW:0, size:.9,  fin:'#f07a38',tail:'#ee8a40',tailL:.34,tailS:.24,tailN:.62},
  carp:   {R:.2, hd:.32,p:.8, stalk:.05, depth:1.3, wid:.8, bell:.3, headW:0, size:1.05,fin:'#b58a48',tail:'#a8783a',tailL:.36,tailS:.26,tailN:.6},
  trout:  {R:.15,hd:.3, p:.85,stalk:.04, depth:1.15,wid:.75,bell:.2, headW:0, size:1,   fin:'#98a070',tail:'#8d956a',tailL:.3, tailS:.22,tailN:.78},
  catfish:{R:.17,hd:.28,p:.85,stalk:.045,depth:.75, wid:.95,bell:0,  headW:.45,size:1,  fin:'#5d5144',tail:'#54483c',tailL:.3, tailS:.2, tailN:1},
  sardine:{R:.1, hd:.28,p:.9, stalk:.03, depth:1.1, wid:.75,bell:.1, headW:0, size:.7,  fin:'#8fb0c8',tail:'#7fa4c0',tailL:.3, tailS:.22,tailN:.55},
  seabass:{R:.17,hd:.3, p:.85,stalk:.04, depth:1.2, wid:.7, bell:.3, headW:0, size:1.1, fin:'#7a9ab8',tail:'#6c8eae',tailL:.32,tailS:.24,tailN:.6},
};
const prof=(t,P)=>{let r;if(t<P.hd){const u=1-t/P.hd;r=P.R*Math.sqrt(Math.max(0,1-u*u))*(.9+.1*t/P.hd);}else{const u=(t-P.hd)/(1-P.hd);r=P.R*Math.pow(1-u,P.p)+P.stalk*u;}return Math.max(t>.5?P.stalk*.9:.01,r);};
const yMul=(x,P)=>P.depth*(1+P.bell*Math.exp(-Math.pow((x-.08)/.3,2)));
const zMul=(x,P)=>P.wid*(1+P.headW*Math.exp(-Math.pow((x-.3)/.2,2)));
const halfW=(x,P)=>prof(.5-x,P)*zMul(x,P);

function paint(id,P,x,y,z,c,tmp){
  const ny=Math.max(-1,Math.min(1,y/(P.R*P.depth*.85)));
  let back,side,belly;
  ({perch:()=>{back='#5a8a45';side='#a4c45f';belly='#f6edb0';},carp:()=>{back='#9c7a38';side='#d6a85a';belly='#f0e2b8';},trout:()=>{back='#7d8d5c';side='#a9b383';belly='#f7f1e8';},
    catfish:()=>{back='#6a5c4c';side='#85766a';belly='#d6c8a8';},sardine:()=>{back='#35689a';side='#d4e4ee';belly='#f4f8fa';},seabass:()=>{back='#52708f';side='#b9ccd9';belly='#f1f4f6';}})[id]();
  c.set(side);
  if(ny>.15)c.lerp(tmp.set(back),smooth(Math.min(1,(ny-.15)/.5)));
  if(ny<-.2)c.lerp(tmp.set(belly),smooth(Math.min(1,(-.2-ny)/.45)));
  const sc=Math.max(0,Math.sin(x*80+Math.sin(y*60+z*60)*2)*Math.sin(x*80+y*70+z*70));
  c.multiplyScalar(1-(id==='carp'?.16:id==='sardine'?.04:.07)*sc);
  if(id==='perch'&&ny>-.35&&x>-.3&&x<.27&&Math.sin((x+.3)*Math.PI*2*5.5)>.3)c.lerp(tmp.set('#2f4a28'),.75);
  if(id==='trout'){
    if(Math.abs(ny-.0)<.16&&x>-.38&&x<.32)c.lerp(tmp.set('#e2819b'),.8);
    if(ny>-.25&&Math.sin(x*75+z*45)*Math.sin(y*80+x*35)>.82)c.lerp(tmp.set('#1e1b1a'),.9);
  }
  if(id==='catfish'&&Math.sin(x*14+y*22)*Math.sin(z*19+x*10)>.15)c.lerp(tmp.set('#3f342a'),.65);
  if(id==='sardine'&&Math.abs(ny-.12)<.2&&Math.sin(x*48)>.88)c.lerp(tmp.set('#27456a'),.8);
  if(id==='seabass'&&Math.abs(ny-.12)<.06)c.multiplyScalar(.78);
  if(x>.44)c.lerp(tmp.set(belly),.25);
  if(x>.46&&Math.abs(y+.012)<.006)c.multiplyScalar(.55);
  if(Math.abs(x-.26)<.007&&ny>-.3)c.multiplyScalar(.75);
}
const finMat=(c,o=.92)=>std(c,.6,{transparent:true,opacity:o,side:T.DoubleSide,emissive:c,emissiveIntensity:.4});
function tailShape(P,round){const L=P.tailL,S=P.tailS,n=P.tailN,s=new T.Shape();
  if(round){s.moveTo(0,.035);s.bezierCurveTo(-L*.3,S*.9,-L*1.05,S*.85,-L*1.05,0);s.bezierCurveTo(-L*1.05,-S*.85,-L*.3,-S*.9,0,-.035);s.lineTo(0,.035);}
  else{s.moveTo(0,.04);s.bezierCurveTo(-L*.3,S*.4,-L*.7,S,-L,S*1.05);s.bezierCurveTo(-L*.95,S*.45,-L*n*.9,S*.1,-L*n,0);s.bezierCurveTo(-L*n*.9,-S*.1,-L*.95,-S*.45,-L,-S*1.05);s.bezierCurveTo(-L*.7,-S,-L*.3,-S*.4,0,-.04);s.lineTo(0,.04);}
  return s;}
function dorsal(x0,x1,h,spiky){const s=new T.Shape(),n=7;s.moveTo(x0,0);
  if(spiky){for(let i=0;i<n;i++){const xa=x0+(x1-x0)*(i+.5)/n,xb=x0+(x1-x0)*(i+1)/n;s.lineTo(xa,h*(1-.3*i/n));s.lineTo(xb,h*.4*(1-.3*i/n));}s.lineTo(x1,0);}
  else{s.bezierCurveTo(x0+(x1-x0)*.1,h,x0+(x1-x0)*.7,h*.95,x1,0);}
  s.lineTo(x0,0);return s;}

function makeTrueFish(id){
  const P=FISH[id],g=new T.Group();
  const pts=[];for(let i=0;i<=90;i++){const t=i/90;pts.push(new T.Vector2(prof(t,P),t-.5));}
  const geo=new T.LatheGeometry(pts,48);geo.rotateZ(Math.PI/2);
  const pos=geo.attributes.position,col=new Float32Array(pos.count*3),c=new T.Color(),tmp=new T.Color();
  for(let i=0;i<pos.count;i++){const x=pos.getX(i);pos.setY(i,pos.getY(i)*yMul(x,P)+.02*(P.depth-1));pos.setZ(i,pos.getZ(i)*zMul(x,P));}
  geo.computeVertexNormals();
  for(let i=0;i<pos.count;i++){paint(id,P,pos.getX(i),pos.getY(i),pos.getZ(i),c,tmp);col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}
  geo.setAttribute('color',new T.BufferAttribute(col,3));
  g.add(new T.Mesh(geo,std('#ffffff',.42,{vertexColors:true})));
  const fm=finMat(P.fin),topY=x=>prof(.5-x,P)*yMul(x,P)*.92;
  // tail on a pivot
  const tail=new T.Group();tail.position.set(-.5,0,0);
  const tm=new T.Mesh(new T.ShapeGeometry(tailShape(P,id==='catfish'),12),finMat(P.tail,.94));tm.rotation.x=.85;tm.scale.setScalar(1.25);tail.add(tm);g.add(tail);
  // dorsal fins
  const addDorsal=(x0,x1,h,spiky,col2)=>{const d=new T.Mesh(new T.ShapeGeometry(dorsal(x0,x1,h,spiky),8),col2?finMat(col2):fm);d.position.y=topY((x0+x1)/2)-.01;g.add(d);};
  if(id==='perch'){addDorsal(.22,-.02,.2,true);addDorsal(-.06,-.3,.14,false);}
  else if(id==='carp'){addDorsal(.2,-.34,.14,false);}
  else if(id==='trout'){addDorsal(.08,-.12,.11,false);addDorsal(-.32,-.38,.05,false,'#6f7a58');}
  else if(id==='catfish'){addDorsal(.18,.08,.1,false);addDorsal(-.2,-.4,.05,false);}
  else if(id==='sardine'){addDorsal(.05,-.14,.1,false);}
  else if(id==='seabass'){addDorsal(.2,-.08,.17,true);addDorsal(-.12,-.34,.12,false);}
  // pectoral fins and a belly fin
  for(const side of [-1,1]){
    const f=mesh(SPH,fm,.18-.1,-.03,side*(halfW(.18,P)+.03),.22*(id==='catfish'?1.1:1),.02,.12);f.rotation.x=side*.35;g.add(f);
    g.add(mesh(SPH,fm,-.12,-.07*P.depth,side*.05,.12,.014,.05));
    g.add(eye(id==='catfish'?.018:id==='sardine'?.02:.026,.33,.04,side*halfW(.33,P)*.96,id==='seabass'||id==='perch'?'#e8b44a':null));
  }
  g.add(mesh(SPH,fm,-.26,-.05*P.depth,0,.1,.012,.1));
  if(id==='carp'||id==='catfish'){const n=id==='carp'?2:6;for(let i=0;i<n;i++){const side=i%2?1:-1,k=Math.floor(i/2);const w=new T.Mesh(new T.CylinderGeometry(.007,.003,id==='carp'?.12:.22+.04*k,5),std(id==='carp'?'#c9a040':'#3c3128',.6));w.rotation.set(side*.3,0,Math.PI/2+(id==='carp'?.5:.25+k*.25));w.position.set(.5,-.03-k*.01,side*(.05+k*.04));g.add(w);}}
  if(id==='catfish'){for(const side of [-1,1]){const sp=mesh(SPH,std('#4b3f33',.6),.17,.0,side*(halfW(.17,P)+.01),.1,.1,.03);g.add(sp);}}
  g.userData.tail=tail;g.userData.size=P.size;return g;
}

// ---- the odd ones: squid, shrimp, crab, lobster ----
function makeSquid(){
  const g=new T.Group(),skin=std('#d9a0c8',.5),dark=std('#b070a8',.5),frill=std('#e8c2da',.6,{transparent:true,opacity:.95,side:T.DoubleSide});
  const mantle=mesh(new T.ConeGeometry(.2,.8,22),skin,-.15,0,0);mantle.rotation.z=Math.PI/2;g.add(mantle);      // tip points back (-x)
  for(let i=0;i<10;i++)g.add(mesh(SPH,dark,.08-i*.07,.12+(i%2)*.03,(i%3-1)*.07,.07,.05,.06));
  const head=mesh(SPH,skin,.3,0,0,.3,.3,.34);g.add(head);
  for(const s of [-1,1]){g.add(eye(.055,.36,.04,s*.16,'#e8c050'));
    const fn=new T.Mesh(new T.ShapeGeometry((()=>{const q=new T.Shape();q.moveTo(0,0);q.bezierCurveTo(.1,.1,.22,.2,.28,0);q.bezierCurveTo(.22,-.1,.1,-.08,0,0);return q;})(),8),frill);fn.rotation.set(s*Math.PI/2,0,Math.PI);fn.position.set(-.52,0,s*.01);fn.scale.setScalar(1);g.add(fn);}
  const arms=[];for(let i=0;i<8;i++){const a=(i/8-.5)*2.2,t=new T.Mesh(new T.CylinderGeometry(.012,.03,.4,7),i%2?dark:skin);t.rotation.z=-Math.PI/2+a*.12;t.position.set(.62,Math.sin(a)*.04-.03,Math.sin(a*1.9)*.1);g.add(t);arms.push(t);}
  for(const s of [-1,1]){const l=new T.Mesh(new T.CylinderGeometry(.01,.02,.55,6),dark);l.rotation.z=-Math.PI/2;l.position.set(.72,.04,s*.045);g.add(l);}
  g.userData.size=.9;return g;
}
function makeShrimp(){
  const g=new T.Group(),sh=std('#ff9a7a',.5),lt=std('#ffd0b8',.5);
  for(let i=0;i<8;i++){const t=i/7,ang=-.7+t*1.7,x=.38-t*.62,y=Math.sin(t*Math.PI)*.18-.02;const r=.11*(1-.35*t)+.01;g.add(mesh(SPH,i%2?lt:sh,x,y,0,r*2.4,r*2.1,r*1.9));}
  const fan=new T.Mesh(new T.ShapeGeometry((()=>{const q=new T.Shape();q.moveTo(0,0);q.lineTo(-.14,.1);q.lineTo(-.18,0);q.lineTo(-.14,-.1);q.lineTo(0,0);return q;})(),4),std('#ff8a68',.6,{side:T.DoubleSide}));fan.position.set(-.26,.0,0);fan.rotation.x=Math.PI/2;g.add(fan);
  g.add(mesh(SPH,sh,.44,.03,0,.18,.15,.14));for(const s of [-1,1]){g.add(eye(.025,.5,.08,s*.05));
    const an=new T.Mesh(new T.CylinderGeometry(.004,.002,.5,5),lt);an.rotation.set(s*.2,0,-Math.PI/2+.12);an.position.set(.72,.06,s*.07);g.add(an);
    for(let k=0;k<3;k++){const lg=new T.Mesh(new T.CylinderGeometry(.006,.004,.12,5),sh);lg.position.set(.28-k*.1,-.1,s*.05);lg.rotation.x=s*.5;g.add(lg);}}
  g.add(mesh(new T.ConeGeometry(.02,.1,6),sh,.58,.09,0)).rotation.z=-Math.PI/2+.5;g.userData.size=.9;return g;
}
function claw(m,s,len){const gr=new T.Group();gr.add(mesh(new T.CylinderGeometry(.03,.04,len,8),m,len*.5,0,0)).rotation.z=Math.PI/2;
  gr.children[0].position.x=len*.5;gr.children[0].rotation.z=Math.PI/2;
  const a=mesh(SPH,m,len+.07,0,.025,.2,.07,.09);const b=mesh(SPH,m,len+.07,0,-.035,.18,.06,.07);gr.add(a,b);gr.rotation.y=s*.35;return gr;}
function makeCrab(){
  const g=new T.Group(),sh=std('#e8603c',.45),dk=std('#c44a2c',.5);
  g.add(mesh(SPH,sh,0,0,0,.56,.22,.74));g.add(mesh(SPH,dk,0,.04,0,.4,.12,.55));
  for(const s of [-1,1]){const c=claw(sh,s,.2);c.position.set(.2,.0,s*.3);c.rotation.y=-s*.5+(s>0?.3:-.3);g.add(c);
    g.add(eye(.03,.27,.12,s*.1));
    for(let k=0;k<3;k++){const lg=new T.Mesh(new T.CylinderGeometry(.012,.008,.3,6),dk);lg.position.set(.1-k*.12,-.02,s*.4);lg.rotation.set(s*(1.1),0,-.2+k*.15);g.add(lg);}}
  g.userData.size=.75;return g;
}
function makeLobster(){
  const g=new T.Group(),sh=std('#b83a2a',.45),lt=std('#d9604a',.5);
  for(let i=0;i<7;i++){const t=i/6,x=.28-t*.58,r=.12*(1-.45*t);g.add(mesh(SPH,i%2?lt:sh,x,0,0,.2,r*1.9,r*2.2));}
  g.add(mesh(SPH,sh,.3,.02,0,.42,.2,.22));
  const fan=new T.Mesh(new T.ShapeGeometry((()=>{const q=new T.Shape();q.moveTo(0,0);q.lineTo(-.2,.14);q.lineTo(-.26,0);q.lineTo(-.2,-.14);q.lineTo(0,0);return q;})(),4),std('#a93020',.6,{side:T.DoubleSide}));fan.position.set(-.3,0,0);fan.rotation.x=Math.PI/2;g.add(fan);
  for(const s of [-1,1]){const c=claw(sh,s,.34);c.position.set(.42,0,s*.1);c.rotation.y=s*.28;c.scale.setScalar(1.15);g.add(c);
    g.add(eye(.025,.5,.07,s*.07));
    const an=new T.Mesh(new T.CylinderGeometry(.005,.002,.7,5),lt);an.rotation.set(s*.18,0,-Math.PI/2+.1);an.position.set(.7,.05,s*.1);g.add(an);
    for(let k=0;k<4;k++){const lg=new T.Mesh(new T.CylinderGeometry(.01,.006,.22,5),sh);lg.position.set(.28-k*.1,-.08,s*.14);lg.rotation.x=s*.8;g.add(lg);}}
  g.userData.size=.9;return g;
}

export const SPECIES=['perch','carp','trout','catfish','goldkoi','sardine','shrimp','seabass','squid','crab','lobster'];
export function makeCatch(id){
  let g;
  if(FISH[id])g=makeTrueFish(id);
  else if(id==='goldkoi'){g=makeKoi('ogon');g.userData.size=1.05;}
  else if(id==='squid')g=makeSquid();else if(id==='shrimp')g=makeShrimp();else if(id==='crab')g=makeCrab();else if(id==='lobster')g=makeLobster();
  else g=makeTrueFish('perch');
  g.userData.species=id;return g;
}

// ---------------------------------------------------------------- shadows (flat, dark, drawn on the water)
const shadowMat=()=>new T.MeshBasicMaterial({color:0x0a2236,transparent:true,opacity:.72,depthWrite:false,toneMapped:false,side:T.DoubleSide});
const flatShape=(shape,m)=>{const mm=new T.Mesh(new T.ShapeGeometry(shape,12).rotateX(-Math.PI/2),m);mm.renderOrder=5;return mm;};
const ellipse=(m,x,z,rx,rz,rot=0)=>{const mm=new T.Mesh(new T.CircleGeometry(1,20).rotateX(-Math.PI/2),m);mm.scale.set(rx,1,rz);mm.position.set(x,0,z);mm.rotation.y=rot;mm.renderOrder=5;return mm;};
export function makeShadow(id){
  const g=new T.Group(),m=shadowMat();g.userData.mats=[m];g.userData.species=id;
  const P=FISH[id]||FISH.carp;
  if(FISH[id]||id==='goldkoi'){
    const Q=id==='goldkoi'?{R:.17,hd:.3,p:.85,stalk:.04,wid:.9,headW:0,tailL:.45,tailS:.31,tailN:.6,size:1.05}:P;
    const s=new T.Shape(),N=40;
    for(let i=0;i<=N;i++){const x=.5-i/N,w=prof(.5-x,Q)*(Q.wid*(1+(Q.headW||0)*Math.exp(-Math.pow((x-.3)/.2,2))));i?s.lineTo(x,w):s.moveTo(x,w);}
    for(let i=N;i>=0;i--){const x=.5-i/N,w=prof(.5-x,Q)*(Q.wid*(1+(Q.headW||0)*Math.exp(-Math.pow((x-.3)/.2,2))));s.lineTo(x,-w);}
    g.add(flatShape(s,m));
    for(const side of [-1,1]){g.add(ellipse(m,.1,side*(halfW(.18,Q)+.05),.13,.045,side*.5));}
    const tail=new T.Group();tail.position.set(-.5,0,0);const tm=flatShape(tailShape(Q,id==='catfish'),m);tm.scale.setScalar(.95);tail.add(tm);g.add(tail);g.userData.tail=tail;
    if(id==='catfish')for(let i=0;i<6;i++){const sd=i%2?1:-1,k=Math.floor(i/2);const w=ellipse(m,.6+k*.02,sd*(.06+k*.045),.14,.008,sd*(.3+k*.2));g.add(w);}
    if(id==='carp')for(const sd of [-1,1])g.add(ellipse(m,.56,sd*.04,.06,.006,sd*.6));
    g.userData.size=Q.size;
  }else if(id==='squid'){
    const s=new T.Shape();s.moveTo(.35,.12);s.bezierCurveTo(.1,.2,-.2,.1,-.55,0);s.bezierCurveTo(-.2,-.1,.1,-.2,.35,-.12);s.lineTo(.35,.12);g.add(flatShape(s,m));
    const fn=new T.Shape();fn.moveTo(-.2,.05);fn.lineTo(-.45,.26);fn.lineTo(-.58,0);fn.lineTo(-.45,-.26);fn.lineTo(-.2,-.05);fn.lineTo(-.2,.05);const fm=flatShape(fn,m);fm.position.y=0;g.add(fm);
    for(let i=0;i<8;i++){const z=(i-3.5)*.04;g.add(ellipse(m,.55,z,.22,.012,z*.9));}
    for(const sd of [-1,1])g.add(ellipse(m,.72,sd*.04,.34,.008,sd*.05));
    g.userData.size=.9;
  }else if(id==='shrimp'){
    for(let i=0;i<8;i++){const t=i/7;g.add(ellipse(m,.38-t*.6,Math.sin(t*Math.PI)*.12-.03,.11*(1-.3*t)+.02,.075*(1-.3*t)+.01,0));}
    for(const sd of [-1,1]){g.add(ellipse(m,.7,sd*.07,.28,.006,sd*.18));for(let k=0;k<4;k++)g.add(ellipse(m,.3-k*.1,sd*.09,.01,.07,0));}
    const f=new T.Shape();f.moveTo(-.28,0);f.lineTo(-.46,.1);f.lineTo(-.5,0);f.lineTo(-.46,-.1);f.lineTo(-.28,0);g.add(flatShape(f,m));g.userData.size=.9;
  }else if(id==='crab'){
    g.add(ellipse(m,0,0,.3,.38,0));
    for(const sd of [-1,1]){g.add(ellipse(m,.28,sd*.3,.17,.04,-sd*.5));g.add(ellipse(m,.42,sd*.38,.09,.07,0));
      for(let k=0;k<4;k++)g.add(ellipse(m,.1-k*.1,sd*.52,.03,.17,sd*.3));}
    g.userData.size=.75;
  }else if(id==='lobster'){
    for(let i=0;i<7;i++){const t=i/6;g.add(ellipse(m,.28-t*.58,0,.11,.1*(1-.4*t)+.02,0));}
    g.add(ellipse(m,.32,0,.2,.1,0));
    const f=new T.Shape();f.moveTo(-.3,0);f.lineTo(-.52,.15);f.lineTo(-.58,0);f.lineTo(-.52,-.15);f.lineTo(-.3,0);g.add(flatShape(f,m));
    for(const sd of [-1,1]){g.add(ellipse(m,.55,sd*.13,.19,.03,sd*.3));g.add(ellipse(m,.78,sd*.2,.1,.07,sd*.5));g.add(ellipse(m,.9,sd*.1,.3,.006,sd*.2));
      for(let k=0;k<4;k++)g.add(ellipse(m,.28-k*.1,sd*.17,.02,.1,sd*.5));}
    g.userData.size=.9;
  }
  return g;
}
export function animateSpecies(g,t,speed=.5){
  const tl=g.userData.tail;if(tl)tl.rotation.y=Math.sin(t*(4+speed*5)+(g.userData.ph||0))*(.25+speed*.25);
}
