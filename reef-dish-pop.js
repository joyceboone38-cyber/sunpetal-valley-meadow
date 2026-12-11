// The dish she just cooked floats up above the stove for a few seconds, with its stars, so the food shows in the world and not only in a menu.
import * as T from './vendor/three.module.min.js';
import {cookFx} from './reef-busy.js';

export function createDishPop(parent){
  const cv=document.createElement('canvas');cv.width=256;cv.height=256;const g=cv.getContext('2d');
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
  const sprite=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,depthTest:false,opacity:0}));
  sprite.renderOrder=20;sprite.visible=false;parent.add(sprite);
  let drawn=null;
  const LIFE=4.2;
  function paint(s){
    g.clearRect(0,0,256,256);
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
      if(!s||!at){sprite.visible=false;return;}
      const age=(performance.now()-s.at)/1000;
      if(age>LIFE){sprite.visible=false;return;}
      if(drawn!==s){drawn=s;paint(s);}
      const grow=Math.min(1,age/.35),fade=Math.min(1,(LIFE-age)/.8);
      sprite.visible=true;
      sprite.position.set(at.x,at.y+.55+Math.min(age,1.2)*.35+Math.sin(age*3)*.03,at.z);
      sprite.scale.setScalar(.9*(.4+.6*grow*(2-grow)));
      sprite.material.opacity=Math.max(0,fade);
    }
  };
}
