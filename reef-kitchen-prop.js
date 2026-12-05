// The Sunpetal Market Kitchen, built from simple pieces: a striped canopy on four posts, a teal stove with a pot and a pan,
// a market counter with crates, hanging herbs, bunting and string lights. Its stove puffs steam while you cook.
import * as T from './vendor/three.module.min.js';
import {KITCHEN,KITCHEN_SCALE} from './reef-kitchen-plan.js';
import {busy,cookFx} from './reef-busy.js';

const hex=c=>new T.Color(c);
const mat=(color,extra={})=>new T.MeshStandardMaterial({color:hex(color),roughness:.85,...extra});
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t;}

export function buildKitchen(group,groundHeight){
  const root=new T.Group();root.name='Sunpetal Market Kitchen';
  const gy=groundHeight(KITCHEN.x,KITCHEN.z);root.position.set(KITCHEN.x,gy,KITCHEN.z);root.rotation.y=KITCHEN.yaw;root.scale.setScalar(KITCHEN_SCALE);group.add(root);
  const box=(w,h,d,color,x,y,z,parent=root,extra)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(color,extra));m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;};
  const cyl=(rt,rb,h,color,x,y,z,parent=root,seg=14)=>{const m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg),mat(color));m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;};
  const ball=(r,color,x,y,z,parent=root,sy=1)=>{const m=new T.Mesh(new T.SphereGeometry(r,10,8),mat(color));m.position.set(x,y,z);m.scale.y=sy;parent.add(m);return m;};
  // floor deck: wooden boards with a stone apron, sunk slightly so it follows the ground
  box(6.6,.3,5.2,'#e0be90',0,-.08,0);
  box(7.0,.16,5.6,'#cfc4b4',0,-.14,0);
  const plank=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#e8c99a';g.fillRect(0,0,w,h);for(let i=0;i<8;i++){g.fillStyle=i%2?'rgba(120,80,40,.12)':'rgba(255,255,255,.1)';g.fillRect(0,i*16,w,15);g.fillStyle='rgba(90,60,30,.25)';g.fillRect(0,i*16,w,1.5);}});
  const floor=new T.Mesh(new T.PlaneGeometry(6.3,4.9),new T.MeshStandardMaterial({map:plank,roughness:.9}));floor.rotation.x=-Math.PI/2;floor.position.y=.08;root.add(floor);
  // posts and beams
  for(const [x,z] of [[-3.1,-2.3],[3.1,-2.3],[-3.1,2.3],[3.1,2.3]])cyl(.1,.12,2.7,'#a8764a',x,1.45,z);
  box(6.5,.16,.2,'#8f6038',0,2.8,2.3);box(6.5,.16,.2,'#8f6038',0,2.8,-2.3);
  // striped canopy: two sloping slabs, a ridge and a scalloped front valance
  const stripes=canvasTex(128,128,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?'#fff4ee':'#f58ca9';g.fillRect(i*16,0,16,h);}});stripes.repeat.set(3,1);
  const roofMat=new T.MeshStandardMaterial({map:stripes,roughness:.8,side:T.DoubleSide});
  for(const sgn of [-1,1]){const r=new T.Mesh(new T.BoxGeometry(7.3,.1,2.9),roofMat);r.position.set(0,3.2,sgn*1.28);r.rotation.x=-sgn*.4;r.castShadow=true;root.add(r);}
  box(7.4,.14,.2,'#f58ca9',0,3.62,0);
  const val=canvasTex(256,64,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?'#fff4ee':'#f58ca9';g.beginPath();g.arc(i*32+16,26,16,0,Math.PI);g.fillRect(i*32,0,32,26);g.fill();}});
  const valM=new T.Mesh(new T.PlaneGeometry(7.0,.5),new T.MeshStandardMaterial({map:val,transparent:true,roughness:.8,side:T.DoubleSide}));valM.position.set(0,2.62,2.62);valM.rotation.x=-.4;root.add(valM);
  // sign
  const signTex=canvasTex(512,128,(g,w,h)=>{g.fillStyle='#fff6e8';g.fillRect(0,0,w,h);g.strokeStyle='#d8567e';g.lineWidth=8;g.strokeRect(6,6,w-12,h-12);g.fillStyle='#d8567e';g.font='900 54px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('Market Kitchen',w/2,h/2+4);});
  const sign=new T.Mesh(new T.PlaneGeometry(2.6,.65),new T.MeshStandardMaterial({map:signTex,roughness:.9}));sign.position.set(0,2.15,2.34);root.add(sign);
  for(const sx of [-1,1])box(.04,.5,.04,'#8f6038',sx*1.1,2.55,2.33);
  // back counter
  box(6.2,.9,.8,'#c9976a',0,.45,-1.9);box(6.3,.08,.9,'#f1d6ae',0,.94,-1.9);
  // stove
  const stove=new T.Group();stove.position.set(-1.6,0,-1.3);root.add(stove);
  box(1.35,.95,.9,'#5fb5ae',0,.5,0,stove);box(1.4,.08,.95,'#3e8f89',0,1.0,0,stove);
  box(1.0,.5,.04,'#fff4ee',0,.45,.46,stove);box(.8,.26,.05,'#2a2a33',0,.5,.47,stove,{emissive:hex('#ff8a3d'),emissiveIntensity:.15});
  for(let i=0;i<3;i++){const k=cyl(.05,.05,.04,'#fff',-.4+i*.4,.84,.47,stove);k.rotation.x=Math.PI/2;}
  const flames=[];
  for(const [bx,bz] of [[-.32,-.05],[.32,-.05]]){
    cyl(.24,.24,.03,'#2a2a33',bx,1.06,bz,stove);
    const f=new T.Mesh(new T.ConeGeometry(.15,.2,8),new T.MeshStandardMaterial({color:hex('#ffb347'),emissive:hex('#ff7a2f'),emissiveIntensity:1.1,transparent:true,opacity:.85}));f.position.set(bx,1.1,bz);stove.add(f);flames.push(f);
  }
  const pot=cyl(.2,.2,.28,'#aab7c6',-.32,1.26,-.05,stove);cyl(.21,.21,.04,'#d7e0ea',-.32,1.42,-.05,stove);
  const pan=cyl(.24,.2,.07,'#3a3a48',.32,1.14,-.05,stove);box(.34,.03,.06,'#2f2f3a',.62,1.16,-.05,stove);
  cyl(.07,.07,1.8,'#7a8794',.5,1.9,-.34,stove,10);cyl(.12,.12,.06,'#7a8794',.5,2.84,-.34,stove,10);
  // prep area: board, knife, bowls and baskets on the counter
  box(.7,.05,.45,'#e8b985',.35,.99,-1.9);
  for(const [x,c] of [[.12,'#e83e5f'],[.3,'#4a5fd8'],[.48,'#7fe0a0']])ball(.07,c,x,1.06,-1.9);
  cyl(.16,.12,.14,'#f4a0b8',1.3,1.01,-1.9);for(let i=0;i<5;i++)ball(.045,['#e83e5f','#d93a72','#4a5fd8'][i%3],1.3+(i-2)*.05,1.1,-1.9+(i%2)*.04);
  // market counter with crates
  const shop=new T.Group();shop.position.set(1.7,0,-1.3);root.add(shop);
  box(1.5,.1,.9,'#f1d6ae',0,1.0,0,shop);box(1.5,.9,.8,'#c9976a',0,.5,0,shop);
  for(const [x,col,kind] of [[-.45,'#e8964a','veg'],[0,'#6fbf6a','veg'],[.45,'#9fb8d0','fish']]){
    box(.4,.16,.5,'#a8764a',x,1.14,.02,shop);
    for(let i=0;i<4;i++){if(kind==='fish'){const f=ball(.1,col,x-.1+i*.07,1.26,.0+(i%2)*.1,shop,.45);f.scale.z=2.2;}else ball(.09,col,x-.12+(i%2)*.14,1.28,-.08+(i>>1)*.14,shop);}
  }
  for(const sx of [-.6,.6])cyl(.2,.22,.5,'#f5ead8',sx*1.2+(sx>0?.25:-.25),.28,.9,shop);
  box(1.3,.04,.5,'#f58ca9',0,.36,.62,shop);
  // hanging herbs, string lights and bunting
  for(let i=0;i<7;i++){const x=-2.8+i*.95;cyl(.01,.01,.3,'#8a6a4a',x,2.55,-2.15,root,4);const h=new T.Mesh(new T.ConeGeometry(.1,.4,6),mat(i%3?'#6bbf6a':'#a98bf0'));h.position.set(x,2.2,-2.15);h.rotation.x=Math.PI;root.add(h);}
  const bulbs=[];
  for(let i=0;i<13;i++){const x=-3.2+i*.53,y=2.62-Math.sin(i/12*Math.PI)*.1-.18;const b=new T.Mesh(new T.SphereGeometry(.06,8,6),new T.MeshStandardMaterial({color:hex('#fff3c8'),emissive:hex(['#ffd98a','#ff9fb4','#9fe0b4','#b9a4ff'][i%4]),emissiveIntensity:1.0}));b.position.set(x,y,2.4);root.add(b);bulbs.push(b);}
  const flags=[];
  for(let i=0;i<10;i++){const f=new T.Mesh(new T.ConeGeometry(.12,.28,3),new T.MeshStandardMaterial({color:hex(['#ff8fb1','#ffd36e','#9fe0b4','#b9a4ff'][i%4]),roughness:.9,side:T.DoubleSide}));f.rotation.x=Math.PI;f.position.set(-2.9+i*.65,2.45,2.38);root.add(f);flags.push(f);}
  // steam puffs over the pot
  const puffTex=canvasTex(64,64,(g)=>{const gr=g.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);});
  const puffs=Array.from({length:12},(_,i)=>{const s=new T.Sprite(new T.SpriteMaterial({map:puffTex,transparent:true,depthWrite:false,opacity:0}));s.scale.setScalar(.3);stove.add(s);return {s,ph:i/12};});
  return {
    root,
    update(time){
      const cooking=(busy.active&&busy.why==='cooking')||(cookFx.station==='pavilion'&&time<cookFx.until);
      flames.forEach((f,i)=>{const k=cooking?1.2:.55;f.scale.set(1,(.7+Math.sin(time*11+i*2)*.2+Math.sin(time*23+i)*.1)*k,1);f.material.opacity=.5+k*.3;});
      puffs.forEach((p,i)=>{
        const t=(time*(cooking?.55:.22)+p.ph)%1;
        p.s.position.set(-.32+Math.sin(t*5+i)*.1,1.45+t*1.0,-.05);p.s.scale.setScalar(cooking?.34+t*.75:.22+t*.5);p.s.material.opacity=(cooking?1:.16)*(1-t*.9)*Math.min(1,t*5);
      });
      flags.forEach((f,i)=>{f.rotation.z=Math.sin(time*2+i)*.12;});
      bulbs.forEach((b,i)=>{b.material.emissiveIntensity=.8+Math.sin(time*2.4+i*.7)*.25;});
    }
  };
}
