// The dish she just cooked floats up above the stove for a few seconds, with its stars, so the food shows in the world and not only in a menu.
import * as T from './vendor/three.module.min.js';
import {cookFx} from './reef-busy.js';
import {loadReefModel} from './reef-model-loader.js';
import {dishModelPath} from './reef-dish-models.js';

const modelCache=new Map(); // path -> Promise of a loaded scene
const SIZE=.6; // the longest side of a 3D dish, in metres (the cottage stove is about 1.3 m tall)

// Start loading a dish's model when she starts cooking, so it is ready the moment the dish is done.
export function preloadDish(id){const path=dishModelPath(id);if(path&&!modelCache.has(path))modelCache.set(path,loadReefModel(path).then(g=>g.scene).catch(()=>null));}

export function createDishPop(parent){
  const cv=document.createElement('canvas');cv.width=256;cv.height=256;const g=cv.getContext('2d');
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
  const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,depthTest:false,opacity:0}));
  sprite.renderOrder=20;sprite.visible=false;parent.add(sprite);
  const holder=new T.Group();holder.visible=false;parent.add(holder);
  const plate=new T.Mesh(new T.CylinderGeometry(.36,.33,.04,28),new T.MeshStandardMaterial({color:'#fff8f3',roughness:.5}));plate.position.y=-.015;holder.add(plate);
  let dish=null,drawn=null,loadingFor=null;
  const LIFE=4.2;
  function paint(s,withModel){
    g.clearRect(0,0,256,256);
    if(withModel){g.font='60px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffb21e';g.strokeStyle='#fff';g.lineWidth=8;const t='★'.repeat(s.stars)+'☆'.repeat(3-s.stars);g.strokeText(t,128,128);g.fillText(t,128,128);tex.needsUpdate=true;return;}
    g.fillStyle='rgba(255,248,243,.92)';g.beginPath();g.ellipse(128,150,104,92,0,0,7);g.fill();
    g.lineWidth=6;g.strokeStyle='#ffd3e0';g.stroke();
    g.font='110px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s.icon,128,138);
    g.font='38px sans-serif';g.fillStyle='#ffb21e';g.fillText('★'.repeat(s.stars)+'☆'.repeat(3-s.stars),128,218);
    tex.needsUpdate=true;
  }
  return {
    sprite,
    // at: where the stove top is, in the same frame as the parent
    update(at){
      const s=cookFx.serve;
      if(!s||!at){sprite.visible=false;holder.visible=false;return;}
      const age=(performance.now()-s.at)/1000;
      if(age>LIFE){sprite.visible=false;holder.visible=false;return;}
      const path=dishModelPath(s.id);
      if(drawn!==s){
        drawn=s;
        if(dish){holder.remove(dish);dish=null;}
        paint(s,Boolean(path));
        if(path){
          loadingFor=s;
          if(!modelCache.has(path))modelCache.set(path,loadReefModel(path).then(g=>g.scene).catch(()=>null));
          modelCache.get(path).then(src=>{
            if(loadingFor!==s||!src)return;
            const m=src.clone(true),box=new T.Box3().setFromObject(m),size=box.getSize(new T.Vector3());
            const k=SIZE/Math.max(size.x,size.y,size.z,.01);m.scale.setScalar(k);
            box.setFromObject(m);m.position.set(-(box.min.x+box.max.x)/2,-box.min.y,-(box.min.z+box.max.z)/2);
            const wrap=new T.Group();wrap.add(m);dish=wrap;holder.add(wrap);
          });
        }
      }
      const grow=Math.min(1,age/.35),fade=Math.min(1,(LIFE-age)/.8),rise=Math.min(age,1.2)*.3;
      sprite.visible=true;
      if(path){
        holder.visible=true;holder.position.set(at.x,at.y+.5+rise+Math.sin(age*3)*.02,at.z);
        holder.rotation.y=age*1.1;holder.scale.setScalar(.4+.6*grow*(2-grow));
        holder.traverse(o=>{if(o.material&&o!==plate){o.material.transparent=true;o.material.opacity=Math.max(0,fade);}});plate.material.transparent=true;plate.material.opacity=Math.max(0,fade);
        sprite.position.set(at.x,at.y+.5+rise+.62,at.z);sprite.scale.setScalar(.85*(.4+.6*grow*(2-grow)));
      }else{
        holder.visible=false;
        sprite.position.set(at.x,at.y+.55+Math.min(age,1.2)*.35+Math.sin(age*3)*.03,at.z);
        sprite.scale.setScalar(.9*(.4+.6*grow*(2-grow)));
      }
      sprite.material.opacity=Math.max(0,fade);
    }
  };
}
