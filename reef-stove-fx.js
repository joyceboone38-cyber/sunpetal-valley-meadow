// Home stove effects: while you cook (and for a few seconds after), the stove you stood at shows a pan, flames, steam and sparkles.
import * as T from './vendor/three.module.min.js';
import {homeKitchen} from './reef-build-lot.js';
import {markCooking,cookFx} from './reef-busy.js';
import {createDishPop} from './reef-dish-pop.js';

const hex=c=>new T.Color(c);
function soft(color){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const gr=g.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,color);gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
export function buildStoveFx(group,seabedFrame){
  const root=new T.Group();root.name='Home stove effects';root.visible=false;group.add(root);
  const TOP=.7;
  const pan=new T.Group();pan.position.y=TOP+.05;root.add(pan);
  const body=new T.Mesh(new T.CylinderGeometry(.2,.17,.07,20),new T.MeshStandardMaterial({color:hex('#4b4350'),roughness:.5,metalness:.3}));pan.add(body);
  const handle=new T.Mesh(new T.CylinderGeometry(.025,.025,.26,8),new T.MeshStandardMaterial({color:hex('#c88b5a'),roughness:.8}));handle.rotation.z=Math.PI/2;handle.position.x=.3;pan.add(handle);
  const food=new T.Mesh(new T.CylinderGeometry(.16,.16,.02,18),new T.MeshStandardMaterial({color:hex('#ffd98a'),roughness:.7}));food.position.y=.03;pan.add(food);
  const flames=[];
  for(let i=0;i<6;i++){
    const a=i/6*Math.PI*2;
    const f=new T.Mesh(new T.ConeGeometry(.045,.13,6),new T.MeshStandardMaterial({color:hex('#ffb347'),emissive:hex('#ff7a2f'),emissiveIntensity:1.2,transparent:true,opacity:.85}));
    f.position.set(Math.cos(a)*.13,TOP+.045,Math.sin(a)*.13);root.add(f);flames.push(f);
  }
  const glow=new T.PointLight(0xffa24a,0,2.4);glow.position.y=TOP+.2;root.add(glow);
  const steamTex=soft('rgba(255,255,255,.9)'),sparkTex=soft('rgba(255,225,140,1)'),heartTex=soft('rgba(255,150,190,1)');
  const mk=(tex,n)=>Array.from({length:n},(_,i)=>{const s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,opacity:0}));root.add(s);return {s,ph:i/n,seed:Math.random()*6};});
  const steam=mk(steamTex,12),sparks=mk(sparkTex,8),hearts=mk(heartTex,3);
  const dishPop=createDishPop(root);
  let strength=0,spot=null;
  return {
    update(time,px,pz){
      const on=markCooking(time,null)&&cookFx.station==='home';
      if(on&&!spot){
        // pick the stove closest to the player when cooking starts
        let best=null,bd=1e9;
        for(const o of homeKitchen.stoves){const d=Math.hypot(px-(o.x-seabedFrame.x),pz-(o.z-seabedFrame.z));if(d<bd){bd=d;best=o;}}
        if(best&&bd<3.5)spot=best;
      }
      if(!on&&strength<.01){root.visible=false;spot=null;return;}
      if(!spot){return;}
      root.visible=true;root.position.set(spot.x-seabedFrame.x,groundAt(spot),spot.z-seabedFrame.z);
      strength+=((on?1:0)-strength)*.06;
      const k=strength;
      dishPop.update({x:0,y:TOP+.2,z:0});
      pan.visible=k>.05;pan.position.y=TOP+.05+Math.sin(time*18)*.004*k;pan.rotation.z=Math.sin(time*9)*.03*k;
      flames.forEach((f,i)=>{f.scale.set(1,(.7+Math.sin(time*11+i*2)*.25+Math.sin(time*23+i)*.1)*k+.05,1);f.material.opacity=.25+k*.6;});
      glow.intensity=.9*k*(.85+Math.sin(time*13)*.12);
      steam.forEach((p,i)=>{const t=(time*.5+p.ph)%1;p.s.position.set(Math.sin(t*5+p.seed)*.09,TOP+.15+t*.8,Math.cos(t*4+p.seed)*.06);p.s.scale.setScalar(.16+t*.4);p.s.material.opacity=.55*k*(1-t)*Math.min(1,t*6);});
      sparks.forEach((p,i)=>{const t=(time*.9+p.ph)%1;p.s.position.set(Math.sin(p.seed*3+t*7)*.22*t,TOP+.1+t*.5,Math.cos(p.seed*2+t*6)*.22*t);p.s.scale.setScalar(.06+.05*(1-t));p.s.material.opacity=.9*k*(1-t);});
      hearts.forEach((p,i)=>{const t=(time*.35+p.ph)%1;p.s.position.set((i-1)*.18+Math.sin(t*6)*.05,TOP+.5+t*.7,0);p.s.scale.setScalar(.1+t*.1);p.s.material.opacity=.8*k*(1-t)*Math.min(1,t*5);});
    }
  };
  function groundAt(){return .08;}
}
