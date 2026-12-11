// Koi, ducks and swans for the lakes, built from smooth shapes (the old ones were tinted copies of blocky models and a
// panda). Every creature faces +X, is about 1 unit long (scale it where it is placed), and has a tail or flipper group that
// animateCritter() wags so they swim instead of sliding.
import * as T from './vendor/three.module.min.js';

const std=(color,rough=.55,extra={})=>new T.MeshStandardMaterial({color,roughness:rough,...extra});
const smooth=x=>x*x*(3-2*x);
// soft-edged blob with a wobbly outline so koi patches look painted on, not like perfect ovals
const blobStrength=(p,b)=>{
  const wob=1+.12*Math.sin(p.x*23+p.z*17+b[0]*9)+.06*Math.sin(p.x*41-p.y*29);
  const d=Math.hypot(p.x-b[0],(p.y-b[1])*1.4,(p.z-b[2])*.9)/wob;
  return smooth(Math.max(0,Math.min(1,(b[3]-d)/(b[3]*.2))));
};
const mesh=(geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);return m;};
const SPH=new T.SphereGeometry(.5,20,14);
const eye=(r,x,y,z,hl=true)=>{const g=new T.Group();g.position.set(x,y,z);g.add(new T.Mesh(new T.SphereGeometry(r,16,12),std('#2b1d1a',.18)));
  if(hl){const w=new T.MeshBasicMaterial({color:0xffffff});
    const h=new T.Mesh(new T.SphereGeometry(r*.4,8,6),w);h.position.set(r*.42,r*.5,r*.5);g.add(h);          // big glint
    const h2=new T.Mesh(new T.SphereGeometry(r*.18,6,5),w);h2.position.set(r*.3,-r*.4,r*.62);g.add(h2);}   // small glint
  return g;};
// gradient-coloured flat fin from a Shape: colour runs from a to b along x (b at the tip), soft see-through edge
const finGeo=(shape,a,b,xMin,xMax)=>{
  const geo=new T.ShapeGeometry(shape,14),pos=geo.attributes.position,col=new Float32Array(pos.count*3),ca=new T.Color(a),cb=new T.Color(b),c=new T.Color();
  for(let i=0;i<pos.count;i++){const t=Math.max(0,Math.min(1,(pos.getX(i)-xMin)/(xMax-xMin)));c.copy(ca).lerp(cb,t);{const ang=Math.atan2(pos.getY(i),-pos.getX(i)+.001);c.multiplyScalar(.86+.14*Math.cos(ang*16)*Math.min(1,t*4+.2));}col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;}
  geo.setAttribute('color',new T.BufferAttribute(col,3));return geo;
};

// ---------------------------------------------------------------- koi
const KOI={
  kohaku:{base:'#fff6ea',patches:[{c:'#ff4f2a',b:[[.38,.1,0,.2],[.1,.12,0,.22],[-.14,.1,.02,.16],[-.32,.08,0,.08]]}],fin:'#ffe7d6',tail:'#ff9a78',tip:'#ffe4d2'},
  sanke:{base:'#fff6ea',patches:[{c:'#ff7a34',b:[[.34,.1,0,.18],[-.05,.12,.03,.2],[-.3,.07,0,.07]]},{c:'#2c2a36',b:[[.14,.13,-.04,.07],[-.24,.1,.03,.08],[.5,.04,0,.05],[-.02,.13,.05,.05]]}],fin:'#ffeede',tail:'#ffb48a',tip:'#ffeedd'},
  ogon:{base:'#ffc43d',patches:[{c:'#ffe48f',b:[[0,-.14,0,.32],[.3,.1,0,.08]]},{c:'#f0a622',b:[[-.15,.12,0,.12]]}],fin:'#ffd770',tail:'#f5b52a',tip:'#ffe9a0'},
  orange:{base:'#ff8d3c',patches:[{c:'#fff1de',b:[[-.05,-.14,0,.34],[.3,.02,0,.1]]},{c:'#ff6f26',b:[[.15,.12,0,.14],[-.2,.12,0,.12]]}],fin:'#ffa862',tail:'#ff7f30',tip:'#ffc994'},
  gold:{base:'#fff2c8',patches:[{c:'#ffb03a',b:[[.3,.1,0,.22],[-.2,.1,0,.18]]}],fin:'#fff0d0',tail:'#ffd88a',tip:'#fff6e0'},
};
export function makeKoi(kind='kohaku'){
  const spec=KOI[kind]||KOI.kohaku,g=new T.Group();
  // body: blunt head, widest a third of the way back, long slim tail stalk
  const pts=[];for(let i=0;i<=90;i++){const t=i/90,R=.17,hd=.3;
    let r;if(t<hd){const u=1-t/hd;r=R*Math.sqrt(Math.max(0,1-u*u))*(.92+.08*(t/hd));}
    else{const u=(t-hd)/(1-hd);r=R*Math.pow(1-u,.85)+.04*u;}
    pts.push(new T.Vector2(Math.max(t>.5?.04:.012,r),t-.5));}
  const geo=new T.LatheGeometry(pts,52);geo.rotateZ(Math.PI/2);geo.scale(1,1,.9);{const gp=geo.attributes.position;for(let i=0;i<gp.count;i++){const x=gp.getX(i),bell=Math.exp(-Math.pow((x-.08)/.3,2));gp.setY(i,gp.getY(i)*(1.1+.45*bell)+.035*bell);}geo.computeVertexNormals();}
  const pos=geo.attributes.position,col=new Float32Array(pos.count*3),c=new T.Color(),tmp=new T.Color(),p=new T.Vector3();
  for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i);c.set(spec.base);
    if(p.y<-.07)c.lerp(tmp.set('#fffaf2'),.55);           // pale belly
    for(const patch of spec.patches){let s=0;for(const b of patch.b)s=Math.max(s,blobStrength(p,b));if(s>0)c.lerp(tmp.set(patch.c),s);}
    if(p.x>.43)c.lerp(tmp.set(spec.patches[0].c==='#ff4f2a'||kind==='sanke'?'#fff1e4':spec.base),.5); // pale snout
    {const sc=.5+.5*Math.sin(p.x*70+Math.sin(p.y*50+p.z*50)*2)*Math.sin(p.x*70+p.y*60+p.z*60);c.multiplyScalar(1-.1*Math.max(0,sc));}
    if(Math.abs(p.x-.26)<.007&&p.y>-.09)c.multiplyScalar(.72);                       // gill cover edge
    if(p.x>.47&&Math.abs(p.y+.012)<.006)c.multiplyScalar(.55);                       // mouth line
    col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;
  }
  geo.setAttribute('color',new T.BufferAttribute(col,3));
  const body=new T.Mesh(geo,std('#ffffff',.42,{vertexColors:true}));g.add(body);
  const finMat=std(spec.fin,.6,{transparent:true,opacity:.98,side:T.DoubleSide,emissive:spec.fin,emissiveIntensity:.55});
  // tail: a stalk pivot that sways, with a soft two-lobed fan on a second pivot that follows a beat later
  const tail=new T.Group();tail.position.set(-.5,0,0);
  const fan=new T.Group();fan.position.set(.01,0,0);tail.add(fan);
  const ts=new T.Shape();ts.moveTo(0,.04);ts.bezierCurveTo(-.08,.1,-.2,.3,-.36,.31);ts.bezierCurveTo(-.45,.3,-.43,.18,-.36,.1);ts.bezierCurveTo(-.31,.05,-.28,.02,-.27,0);ts.bezierCurveTo(-.28,-.02,-.31,-.05,-.36,-.1);ts.bezierCurveTo(-.43,-.18,-.45,-.3,-.36,-.31);ts.bezierCurveTo(-.2,-.3,-.08,-.1,0,-.04);ts.lineTo(0,.04);
  const tailMat=std('#ffffff',.65,{vertexColors:true,transparent:true,opacity:.93,side:T.DoubleSide,emissive:'#ffffff',emissiveIntensity:.1});
  const tg=finGeo(ts,spec.tail,spec.tip,-.45,0);{const tp2=tg.attributes.position;for(let i=0;i<tp2.count;i++)tp2.setZ(i,Math.abs(tp2.getY(i))*.22*Math.min(1,-tp2.getX(i)*6));}tg.computeVertexNormals();const tailMesh=new T.Mesh(tg,tailMat);tailMesh.rotation.x=.85;tailMesh.scale.setScalar(1.3);fan.add(tailMesh);
  // inner lobe so the fan has some body
  const ts2=new T.Shape();ts2.moveTo(0,0);ts2.bezierCurveTo(-.05,.06,-.12,.1,-.27,.13);ts2.bezierCurveTo(-.22,.04,-.2,.02,-.2,0);ts2.bezierCurveTo(-.2,-.02,-.22,-.04,-.27,-.13);ts2.bezierCurveTo(-.12,-.1,-.05,-.06,0,0);
  const inner=new T.Mesh(finGeo(ts2,spec.tail,spec.tail,-.27,0),std(spec.tail,.7,{transparent:true,opacity:.55,side:T.DoubleSide}));inner.visible=false;
  g.add(tail);
  // dorsal fin: long and low along the back, gently swept
  const ds=new T.Shape();ds.moveTo(.2,0);ds.bezierCurveTo(.14,.24,-.06,.27,-.34,.08);ds.lineTo(-.34,0);ds.lineTo(.2,0);
  const dgeo=finGeo(ds,spec.tail,spec.fin,-.34,.2);const dorsal=new T.Mesh(dgeo,std('#ffffff',.6,{vertexColors:true,transparent:true,opacity:.98,side:T.DoubleSide,emissive:spec.fin,emissiveIntensity:.35}));dorsal.position.set(0,.15,0);g.add(dorsal);
  // pectoral fins: round paddles that flap; small pelvic fins underneath
  const fins=[];
  for(const side of [-1,1]){
    const f=new T.Mesh(new T.SphereGeometry(.5,12,8),finMat);f.scale.set(.26,.02,.15);
    const pivot=new T.Group();pivot.position.set(.2,-.05,side*.12);f.position.set(-.1,0,side*.07);pivot.add(f);pivot.rotation.x=side*.5;g.add(pivot);fins.push({pivot,side});
    const pv=new T.Mesh(new T.SphereGeometry(.5,8,6),finMat);pv.scale.set(.1,.014,.05);pv.position.set(-.14,-.1,side*.07);pv.rotation.x=side*.5;g.add(pv);
    // barbels (whiskers) and eyes
    {const ey=eye(.026,.35,.045,side*.116);const ring=new T.Mesh(new T.SphereGeometry(.036,14,12),std('#e8b04a',.3));ring.position.set(-.004,0,side*-.004);ey.add(ring);ey.children.forEach(c2=>c2.position.x+=0);ring.renderOrder=0;ey.children[0].position.x=.012;g.add(ey);}
    g.add(mesh(SPH,std('#c98a72',.6),.5,.02,side*.025,.016,.012,.012));
  }
  g.userData.critter={kind:'koi',tail,fan,fins,body,phase:Math.random()*6.28};
  return g;
}

// ---------------------------------------------------------------- ducks
export function makeDuck(kind='mallard'){
  const g=new T.Group(),duckling=kind==='duckling';
  const body=new T.Group();g.add(body);
  if(duckling){
    const Y='#ffd84a',Y2='#ffe98a';
    body.add(mesh(SPH,std(Y,.8),-.02,.04,0,1,.7,.78));                 // fluffy round body
    body.add(mesh(SPH,std(Y2,.8),.05,-.02,0,.7,.4,.6));                // pale tummy
    for(const s of [-1,1]){const w=mesh(SPH,std('#ffcc33',.8),-.04,.12,s*.36,.42,.2,.12);w.rotation.set(s*.2,s*.1,.15);body.add(w);}
    body.add(mesh(SPH,std(Y,.8),.46,.3,0,.62,.6,.56));                  // big round head
    body.add(mesh(new T.ConeGeometry(.04,.12,6),std(Y,.8),.45,.6,0));  // head tuft
    body.add(mesh(SPH,std('#ff9a3a',.5),.77,.26,0,.2,.06,.14));        // bill
    for(const s of [-1,1]){body.add(eye(.055,.67,.35,s*.165));body.add(mesh(SPH,std('#ffb27a',.8),.64,.26,s*.2,.12,.08,.04));}
    for(const s2 of [-1,1])body.add(mesh(SPH,std('#ff9a3a',.6),.12,-.1,s2*.22,.16,.03,.16));      // little webbed feet
    const tail=new T.Group();tail.position.set(-.45,.12,0);tail.add(mesh(new T.ConeGeometry(.08,.2,6),std('#ffcc33',.8),-.04,.04,0));tail.children[0].rotation.z=Math.PI/2+.7;body.add(tail);
    g.userData.critter={kind:'duck',tail,head:body.children[3],body,phase:Math.random()*6.28};
    return g;
  }
  // drake mallard
  const grey='#c4bcb0',grey2='#a89d8f',chest='#8a4a30',green='#1f7a55';
  // one smooth lathe body (round chest, long back, pointed lifted stern) coloured by position, no seams
  const dp=[];for(let i=0;i<=30;i++){const t=i/30;dp.push(new T.Vector2(Math.max(.012,.5*Math.pow(Math.sin(Math.PI*Math.pow(t,.8)),.7)*(1-.3*smooth(Math.max(0,(t-.6)/.4)))),t-.5));}
  const dg=new T.LatheGeometry(dp,28);dg.rotateZ(Math.PI/2);dg.scale(1.12,.62,.74);
  const dpos=dg.attributes.position,dcol=new Float32Array(dpos.count*3),dc=new T.Color(),dt=new T.Color(),dv=new T.Vector3();
  for(let i=0;i<dpos.count;i++){
    dv.fromBufferAttribute(dpos,i);const lift=.2*smooth(Math.max(0,(-dv.x-.12)/.45));dpos.setY(i,dv.y+lift);
    dc.set(grey);
    if(dv.y<-.02)dc.lerp(dt.set('#ece6da'),smooth(Math.min(1,(-.02-dv.y)/.12)));       // pale belly
    if(dv.x>.2)dc.lerp(dt.set(chest),smooth(Math.min(1,(dv.x-.2)/.14))*(dv.y>-.1?1:.5)); // brown chest
    if(dv.x<-.4)dc.lerp(dt.set('#27262d'),smooth(Math.min(1,(-dv.x-.4)/.1)));          // black rump
    dcol[i*3]=dc.r;dcol[i*3+1]=dc.g;dcol[i*3+2]=dc.b;
  }
  dg.setAttribute('color',new T.BufferAttribute(dcol,3));dg.computeVertexNormals();
  body.add(new T.Mesh(dg,std('#ffffff',.6,{vertexColors:true})));
  for(const s of [-1,1]){
    // folded wing: pointed teardrop lying along the flank with the tip lifted at the back, blue speculum with white edges
    const wing=new T.Group();wing.position.set(-.04,.16,s*.235);wing.rotation.set(s*.2,s*.03,-.08);
    wing.add(mesh(SPH,std(grey2,.65),0,0,0,.72,.17,.22));
    wing.add(mesh(SPH,std('#8f8274',.65),-.2,.02,0,.42,.17,.22));
    wing.add(mesh(SPH,std('#fffaf0',.55),-.3,.035,0,.1,.08,.17));
    wing.add(mesh(SPH,std('#3f74c8',.4),-.22,.045,0,.14,.08,.16));
    for(let k=0;k<3;k++)wing.add(mesh(SPH,std('#7d7163',.7),.08-k*.16,.075,0,.34,.03,.17));      // feather bands
    body.add(wing);
  }
  const tail=new T.Group();tail.position.set(-.55,.16,0);
  const curl=new T.Mesh(new T.TorusGeometry(.05,.016,6,12,Math.PI*1.2),std('#25242b',.5));curl.rotation.y=Math.PI/2;curl.position.set(-.02,.04,0);tail.add(curl);
  const tuft=mesh(new T.ConeGeometry(.09,.22,8),std('#f1ece3',.6),-.1,0,0);tuft.rotation.z=Math.PI/2+.45;tail.add(tuft);body.add(tail);
  // head: glossy green, white neck ring, flat yellow bill with a dark nail
  const head=new T.Group();head.position.set(.5,.34,0);body.add(head);
  head.add(mesh(SPH,std(green,.35),0,0,0,.52,.5,.48));
  head.add(mesh(SPH,std('#fffaf0',.6),-.07,-.15,0,.38,.07,.34));                // collar ring
  head.add(mesh(SPH,std('#f0c630',.45),.25,-.04,0,.3,.07,.2));                    // spatulate bill
  head.add(mesh(SPH,std('#2a2a30',.5),.38,-.04,0,.05,.05,.08));
  for(const s2 of [-1,1])head.add(mesh(SPH,std('#8a7420',.6),.25,.0,s2*.045,.03,.02,.02));   // nostrils
  for(const s of [-1,1])head.add(eye(.046,.14,.06,s*.145));
  g.userData.critter={kind:'duck',tail,head,body,phase:Math.random()*6.28,headY:.34};
  return g;
}

// ---------------------------------------------------------------- swan
export function makeSwan(){
  const g=new T.Group(),white=std('#fffaf5',.5),shade=std('#e6edf2',.55);
  const body=new T.Group();g.add(body);
  // smooth hull-shaped body with a lifted stern (one lathe, no seams)
  const sp=[];for(let i=0;i<=40;i++){const t=i/40;sp.push(new T.Vector2(Math.max(.03,.5*Math.pow(Math.sin(Math.PI*Math.pow(t,.85)),.65)*(1-.25*smooth(Math.max(0,(t-.6)/.4)))),t-.5));}
  const sg=new T.LatheGeometry(sp,32);sg.rotateZ(Math.PI/2);sg.scale(1.1,.58,.66);
  {const q=sg.attributes.position,cc=new Float32Array(q.count*3),c=new T.Color(),w=new T.Color('#fffaf5'),sh=new T.Color('#dfe8ee');
   for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i);q.setY(i,y+.15*smooth(Math.max(0,(-x-.1)/.45)));c.copy(w).lerp(sh,smooth(Math.max(0,Math.min(1,(-.05-y)/.2)))*.7);cc[i*3]=c.r;cc[i*3+1]=c.g;cc[i*3+2]=c.b;}
   sg.setAttribute('color',new T.BufferAttribute(cc,3));sg.computeVertexNormals();}
  body.add(new T.Mesh(sg,std('#ffffff',.5,{vertexColors:true})));
  // folded wings: smooth leaf shapes with rows of scalloped feathers pressed into the surface and long tip feathers
  for(const s2 of [-1,1]){
    const wg=new T.SphereGeometry(.5,40,24),wp=wg.attributes.position,wc=new Float32Array(wp.count*3),c=new T.Color(),w=new T.Color('#fffdf8'),sh=new T.Color('#dbe5ec'),n=new T.Vector3();
    for(let i=0;i<wp.count;i++){
      n.fromBufferAttribute(wp,i);const u=n.x,v=n.z;                       // u along the wing (front +), v across it
      const row=Math.floor((.5-u)*7),fx=((.5-u)*7)%1;                       // 7 rows of feathers
      const scallop=Math.pow(Math.abs(Math.sin(v*Math.PI*9+row*1.3)),.6)*.5+.5;   // each feather is a rounded tab
      const ridge=-(fx)*.03*scallop+.008*Math.sin(v*70);
      const k=1+ridge/.5;wp.setXYZ(i,n.x*k,n.y*k,n.z*k);
      c.copy(w).lerp(sh,Math.max(0,fx-.4)*1.1*scallop+Math.max(0,-u)*.4);wc[i*3]=c.r;wc[i*3+1]=c.g;wc[i*3+2]=c.b;
    }
    wg.setAttribute('color',new T.BufferAttribute(wc,3));wg.computeVertexNormals();
    const wing=new T.Group();wing.position.set(-.08,.17,s2*.22);wing.rotation.set(s2*.22,s2*-.05,.16);
    wing.add(mesh(wg,std('#ffffff',.5,{vertexColors:true}),0,0,0,.95,.3,.24));
    for(let k=0;k<5;k++){const f=mesh(SPH,k%2?shade:white,-.34-k*.045,.07+k*.012,s2*(k*.02),.3,.04,.09);f.rotation.set(0,s2*(.05+k*.05),.18);wing.add(f);}   // long tip feathers
    body.add(wing);
  }
  // fanned tail feathers
  for(let k=-2;k<=2;k++){const f=mesh(SPH,k%2?shade:white,-.6,.2,k*.04,.3,.035,.07);f.rotation.set(0,k*-.22,.22);body.add(f);}
  // graceful S-curved neck (tapered tube): thick at the chest, slim at the head, head tipped forward and down
  const curve=new T.CatmullRomCurve3([new T.Vector3(.3,.12,0),new T.Vector3(.5,.2,0),new T.Vector3(.68,.42,0),new T.Vector3(.68,.74,0),new T.Vector3(.52,.98,0),new T.Vector3(.5,1.14,0),new T.Vector3(.58,1.22,0)]);
  const tube=new T.TubeGeometry(curve,70,.1,16,false),tp=tube.attributes.position,tn=new T.Vector3(),cp=new T.Vector3();
  for(let i=0;i<tp.count;i++){const ring=Math.floor(i/17),t=ring/70;curve.getPoint(t,cp);tn.fromBufferAttribute(tp,i).sub(cp).multiplyScalar((.108-.056*smooth(t)+.01*Math.sin(t*3.14))/.1).add(cp);tp.setXYZ(i,tn.x,tn.y,tn.z);}
  tube.computeVertexNormals();
  const neck=new T.Group();g.add(neck);neck.add(new T.Mesh(tube,white));
  for(const s2 of [-1,1])neck.add(mesh(SPH,white,.34,.16,s2*.045,.22,.2,.15));                 // fluffy ruff where the neck meets the chest
  const head=new T.Group();head.position.set(.6,1.22,0);head.rotation.z=-.32;neck.add(head);
  head.add(mesh(SPH,white,0,0,0,.21,.17,.17));
  head.add(mesh(SPH,std('#2b2830',.5),.095,-.002,0,.12,.045,.1));                          // black lores from bill to eye
  head.add(mesh(SPH,std('#2b2830',.5),.145,.032,0,.05,.025,.045));                           // knob on the bill base
  const bill=mesh(new T.ConeGeometry(.052,.22,12),std('#ff8a2e',.45),.2,-.015,0,1,1,1.35);bill.rotation.z=-Math.PI/2-.08;head.add(bill);
    for(const s2 of [-1,1]){head.add(eye(.032,.05,.015,s2*.054));}
  const tail=new T.Group();tail.position.set(-.52,.16,0);
  const tc=mesh(new T.ConeGeometry(.12,.3,10),white,-.1,.07,0,1,1,1.3);tc.visible=false;tail.add(tc);body.add(tail);
  g.userData.critter={kind:'swan',tail,neck,head,body,phase:Math.random()*6.28};
  return g;
}

// wag the tail and fins, bob a little; t is seconds, speed 0..1 is how hard it is swimming
export function animateCritter(g,t,speed=.5){
  const c=g.userData.critter;if(!c)return;
  const ph=c.phase+t;
  if(c.kind==='koi'){
    const w=ph*(4+speed*5),a=.28+speed*.3;
    c.tail.rotation.y=Math.sin(w)*a;
    if(c.fan)c.fan.rotation.y=Math.sin(w-.9)*a*.9;
    for(const f of c.fins)f.pivot.rotation.x=f.side*(.5+Math.sin(ph*3+f.side)*.2);
    c.body.rotation.y=Math.sin(w+.8)*.05;
  }else{
    c.tail.rotation.z=Math.sin(ph*1.6)*.06;
    c.body.rotation.z=Math.sin(ph*1.1)*.025;
    if(c.kind==='swan'&&c.neck){c.neck.rotation.z=Math.sin(ph*.8)*.025;c.head.rotation.z=Math.sin(ph*.8+.6)*.05;}
    if(c.kind==='duck'&&c.head)c.head.position.y=(c.headY||.33)+Math.sin(ph*1.4)*.012;
  }
}
