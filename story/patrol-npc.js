// A walking NPC: loops along a route in the village with her own Walk clip, slows to a stop when the player comes close and turns to face them.
// Used for Elena the Park Ranger. The route is in scene (world) coordinates and the model sits at ground level y.
import {STORY_CONFIG} from './story-config.js';
import {loadReefModel} from '../reef-model-loader.js';

export async function createPatrolNpc(T,parent,{model,name,title='',route,speed=.8,height=1.42,y=.12,clip='Walk',range=2.6,sweepName}){
  const root=new T.Group();root.name=sweepName||name;parent.add(root);
  let mixer=null,action=null,idleAction=null,pivot=null;const bones={};let breathe=Math.random()*6;
  // distance along the closed route
  const pts=route.map(([x,z])=>new T.Vector2(x,z)),seg=[];let total=0;
  for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],l=a.distanceTo(b);seg.push(l);total+=l;}
  let dist=0,stride=1,facing=0,held=null; // held: {x,z,yaw} keeps her standing there (the finale gathers everyone)
  const at=d=>{d=((d%total)+total)%total;let i=0;while(d>seg[i]){d-=seg[i];i++;}const a=pts[i],b=pts[(i+1)%pts.length],k=d/seg[i];return {x:a.x+(b.x-a.x)*k,z:a.y+(b.y-a.y)*k,yaw:Math.atan2(b.x-a.x,b.y-a.y)};};
  try{
    // A one-off network error (like a 503) should not leave the village without its mail carrier, so try again a few times.
    let loaded=null;
    for(let attempt=0;attempt<4&&!loaded;attempt++){
      try{loaded=await loadReefModel(model);}
      catch(error){if(attempt===3)throw error;console.warn('patrol npc model retry',attempt+1,error?.message||error);await new Promise(r=>setTimeout(r,1500*(attempt+1)));}
    }
    const {scene:m,animations}=loaded;
    m.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(m,true),h=box.max.y-box.min.y;
    pivot=new T.Group();m.position.y=-box.min.y;pivot.add(m);pivot.scale.setScalar(height/h);
    // the walk clip carries its own forward travel: keep her on the spot and let the route move her
    const hips=m.getObjectByName('Hips');
    const c=animations.find(a=>a.name===clip)||animations[0];
    if(c&&hips){const t=c.tracks.find(t=>t.name===hips.name+'.position');if(t)for(let i=0;i<t.values.length;i+=3){t.values[i]=t.values[0];t.values[i+2]=t.values[2];}}
    mixer=new T.AnimationMixer(pivot);
    if(c){action=mixer.clipAction(c);action.play();
      // Idle: she has only a walk clip, so hold the walk pose where her feet are together and add a gentle breathing sway on top.
      pivot.updateMatrixWorld(true);
      const lf=m.getObjectByName('LeftFoot'),rf=m.getObjectByName('RightFoot'),tmp=new T.Vector3(),tmp2=new T.Vector3();
      let best=0,bestD=1e9;
      if(lf&&rf)for(let i=0;i<32;i++){const t=c.duration*i/32;mixer.setTime(t);pivot.updateMatrixWorld(true);lf.getWorldPosition(tmp);rf.getWorldPosition(tmp2);const dd=Math.abs(tmp.z-tmp2.z)+Math.abs(tmp.y-tmp2.y);if(dd<bestD){bestD=dd;best=t;}}
      mixer.setTime(0);
      idleAction=mixer.clipAction(c.clone());idleAction.play();idleAction.timeScale=0;idleAction.time=best;idleAction.setEffectiveWeight(0);
      for(const n of ['Spine','Spine01','Spine02','neck','Head','LeftArm','RightArm','LeftForeArm','RightForeArm'])bones[n]=m.getObjectByName(n);
    }
    root.add(pivot);
  }catch(error){console.warn('patrol npc model unavailable',error);}
  const cv=document.createElement('canvas');cv.width=300;cv.height=title?100:76;const g=cv.getContext('2d');
  g.fillStyle='#fffaf0';g.beginPath();g.roundRect(4,4,292,cv.height-8,28);g.fill();g.strokeStyle='#e0668f';g.lineWidth=5;g.stroke();
  g.fillStyle='#9a3157';g.font='bold 34px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(name,150,title?36:40);
  if(title){g.fillStyle='#7a6a60';g.font='22px Georgia,serif';g.fillText(title,150,72);}
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
  const tag=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,opacity:0}));tag.scale.set(1.35,title?.45:.34,1);tag.position.y=height+.3;tag.renderOrder=5;tag.visible=false;root.add(tag);
  // Quest marker over the head: a pink "!" when she has an errand to give, a gold "?" when you can collect your pay.
  const mk=(ch,fill)=>{const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d');x.fillStyle='#fffaf0';x.beginPath();x.arc(48,48,42,0,7);x.fill();x.lineWidth=6;x.strokeStyle=fill;x.stroke();x.fillStyle=fill;x.font='bold 64px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText(ch,48,52);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;};
  const markTex={give:mk('!','#e0668f'),pay:mk('?','#e0a020')};
  const marker=new T.Sprite(new T.SpriteMaterial({map:markTex.give,transparent:true,depthTest:false}));marker.scale.set(.42,.42,1);marker.renderOrder=6;marker.visible=false;root.add(marker);
  let markKind=null,bob=0;
  const place=()=>{if(held){root.position.set(held.x,y,held.z);return {x:held.x,z:held.z,yaw:held.yaw};}const p=at(dist);root.position.set(p.x,y,p.z);return p;};
  const p0=place();root.rotation.y=p0.yaw;facing=p0.yaw;
  return {
    root,name,
    get x(){return root.position.x;},get z(){return root.position.z;},
    setMarker(k){markKind=k;},
    hold(h){held=h||null;},
    near:(px,pz)=>Math.hypot(px-root.position.x,pz-root.position.z)<range,
    update(dt,px,pz){
      const d=Math.hypot(px-root.position.x,pz-root.position.z);
      bob+=dt;marker.visible=!!markKind&&d<30;if(markKind){marker.material.map=markTex[markKind];marker.position.set(0,height+.75+Math.sin(bob*3)*.06,0);}
      const {full,gone}=STORY_CONFIG.labels,k=Math.max(0,Math.min(1,(gone-d)/(gone-full)));
      tag.material.opacity+=(k-tag.material.opacity)*Math.min(1,dt*6);tag.visible=tag.material.opacity>.03;
      if(d>40)return;                               // far away: no animation, no walking
      const stop=d<range||!!held;stride+=((stop?0:1)-stride)*Math.min(1,dt*4);
      if(stride>.02&&!held){dist+=speed*stride*dt;}
      const p=place();
      let want=p.yaw;if(stop&&!held)want=Math.atan2(px-root.position.x,pz-root.position.z);
      let dy=want-facing;dy=Math.atan2(Math.sin(dy),Math.cos(dy));facing+=dy*Math.min(1,dt*(stop?4:6));root.rotation.y=facing;
      if(mixer){
        if(action){action.timeScale=Math.max(.001,stride);action.setEffectiveWeight(Math.max(.001,stride));}
        if(idleAction)idleAction.setEffectiveWeight(1-stride);
        mixer.update(dt);
        // breathing and a slow look-around, strongest when she is standing still
        const k=1-stride;breathe+=dt;const br=Math.sin(breathe*1.9),sw=Math.sin(breathe*.7);
        const rot=(n,x,y,z)=>{const b=bones[n];if(b)b.rotation.set(b.rotation.x+x*k,b.rotation.y+y*k,b.rotation.z+z*k);};
        rot('Spine',br*.018,sw*.02,0);rot('Spine02',br*.014,0,0);rot('neck',-br*.01,sw*.05,0);rot('Head',0,Math.sin(breathe*.45)*.14,sw*.025);
        rot('LeftArm',0,0,.04+br*.012);rot('RightArm',0,0,-.04-br*.012);rot('LeftForeArm',br*.02,0,0);rot('RightForeArm',br*.02,0,0);
      }
    }
  };
}
