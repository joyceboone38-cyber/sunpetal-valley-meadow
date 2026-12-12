// Effects for the ending and the evenings after it: lamplight on every street lantern, glowing shallows by the pier, the boats
// that sail in, fireflies round the tree, and the tree's own glow. All are soft additive sprites or small models, drawn only
// while a level above zero asks for them, so the rest of the game pays nothing for them.
import {loadReefModel} from './reef-model-loader.js';
import {waterY} from './reef-world-water.js';
import {TREE,BOAT_SLOTS} from './story/finale.js';

const rng=seed=>{let s=seed>>>0;return()=>((s=Math.imul(s^s>>>15,2246822519)+1013904223>>>0)/4294967296);};
function glowTexture(T,color){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,color+'ff');r.addColorStop(.35,color+'88');r.addColorStop(1,color+'00');g.fillStyle=r;g.fillRect(0,0,64,64);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}

export function createFinaleFx(T,scene){
  const root=new T.Group();root.name='Finale effects';scene.add(root);
  const warm=glowTexture(T,'#ffcf86'),teal=glowTexture(T,'#7fe8e0'),violet=glowTexture(T,'#c9a8ff'),gold=glowTexture(T,'#ffe6a8');
  const mat=(map,o=0)=>new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:o,fog:false});

  // ---- lamplight on every street lantern in the world, lit in a wave outward from the tree ----
  let lamps=[],lampCount=-1,maxD=1;
  const collect=()=>{
    const found=[];scene.traverse(o=>{if(o.isMesh&&/street_lantern/i.test(o.name))found.push(o);});
    if(found.length===lampCount)return;lampCount=found.length;
    for(const l of lamps){root.remove(l.s);l.s.material.dispose();}
    lamps=[];
    const box=new T.Box3(),v=new T.Vector3();
    for(const m of found){
      box.setFromObject(m);box.getCenter(v);const top=box.max.y,size=Math.max(.9,(box.max.y-box.min.y)*1.1);
      const s=new T.Sprite(mat(warm,0));s.position.set(v.x,top-(box.max.y-box.min.y)*.22,v.z);s.scale.set(size*2.6,size*2.6,1);s.renderOrder=4;s.visible=false;root.add(s);
      lamps.push({s,d:Math.hypot(v.x-TREE.x,v.z-TREE.z),base:size*2.6,ph:Math.random()*6});
    }
    maxD=Math.max(1,...lamps.map(l=>l.d));
  };

  // ---- glowing shallows south of the pier ----
  const rand=rng(777);
  const shimmer=[];
  for(let i=0;i<70;i++){
    const s=new T.Sprite(mat(i%3?teal:violet,0));const x=TREE.x+(rand()-.5)*50,z=137+rand()*38;
    s.position.set(x,waterY+.06,z);const sz=.5+rand()*.9;s.scale.set(sz,sz,1);s.visible=false;s.renderOrder=3;root.add(s);
    shimmer.push({s,x,z,sz,ph:rand()*6,sp:.4+rand()*.8});
  }

  // ---- fireflies round the tree (evenings after the ending) ----
  const flies=[];
  for(let i=0;i<46;i++){
    const s=new T.Sprite(mat(gold,0));s.scale.set(.28,.28,1);s.visible=false;s.renderOrder=5;root.add(s);
    const a=rand()*6.283,r=2.5+rand()*13;flies.push({s,a,r,y:.6+rand()*2.8,sp:.15+rand()*.3,ph:rand()*6,drift:.4+rand()*.7});
  }

  // ---- the tree's glow ----
  const treeGlow=new T.Sprite(mat(gold,0));treeGlow.position.set(TREE.x,8,TREE.z);treeGlow.scale.set(26,26,1);treeGlow.renderOrder=2;treeGlow.visible=false;root.add(treeGlow);

  // ---- boats ----
  const boats=[];let boatsLoaded=false;
  const loadBoats=async()=>{
    if(boatsLoaded)return;boatsLoaded=true;
    const protos={};
    for(const k of ['boat-row-small','boat-row-large','ship-small']){try{protos[k]=(await loadReefModel('./environment/finale/'+k+'.glb')).scene;}catch{}}
    BOAT_SLOTS.forEach((slot,i)=>{
      const p=protos[slot.kind];if(!p)return;
      const m=p.clone(true);const bb=new T.Box3().setFromObject(m);
      const sc=slot.kind==='ship-small'?.62:1.25;m.scale.setScalar(sc);
      const holder=new T.Group();holder.add(m);m.position.y=-bb.min.y*sc+.02;
      holder.visible=false;root.add(holder);
      const side=slot.x<TREE.x?-1:1;
      boats.push({holder,slot,from:{x:slot.x+side*(10+i*3),z:slot.z+62+i*9},ph:i*1.7,sc});
    });
  };

  const ease=t=>1-Math.pow(1-t,3);
  return {
    root,
    preload:loadBoats,
    // levels are all 0..1. time is seconds, used for twinkling and bobbing.
    update(time,{lamps:lampK=0,tide=0,boats:boatK=0,glow=0,fireflies=0,lampFade=1}={}){
      if(lampK>0&&lampK<=1){if(Math.abs(time-collect.last)>2||collect.last===undefined){collect();collect.last=time;}}
      for(const l of lamps){
        const on=lampK>=1?1:Math.max(0,Math.min(1,(lampK*1.25*maxD-l.d)/(maxD*.12)));
        l.s.visible=on*lampFade>.01;if(!l.s.visible)continue;
        l.s.material.opacity=on*lampFade*(.82+Math.sin(time*2.1+l.ph)*.08);
        const k=l.base*(.9+on*.15);l.s.scale.set(k,k,1);
      }
      for(const m of shimmer){
        const o=tide*(.35+.55*Math.max(0,Math.sin(time*m.sp+m.ph)));
        m.s.visible=o>.02;if(m.s.visible){m.s.material.opacity=o;m.s.position.y=waterY+.06+Math.sin(time*.9+m.ph)*.03;}
      }
      for(const f of flies){
        f.s.visible=fireflies>.02;if(!f.s.visible)continue;
        const a=f.a+time*f.sp*.2,x=TREE.x+Math.cos(a)*f.r+Math.sin(time*f.drift+f.ph)*.8,z=TREE.z+Math.sin(a)*f.r+Math.cos(time*f.drift*.8+f.ph)*.8;
        f.s.position.set(x,f.y+Math.sin(time*.7+f.ph)*.5,z);
        f.s.material.opacity=fireflies*(.25+.75*Math.max(0,Math.sin(time*1.4+f.ph)));
      }
      treeGlow.visible=glow>.01;if(treeGlow.visible){treeGlow.material.opacity=glow*.55;const k=24+Math.sin(time*1.1)*1.2;treeGlow.scale.set(k,k,1);}
      for(const b of boats){
        const k=Math.max(0,Math.min(1,boatK*1.25-b.ph*.06));
        b.holder.visible=boatK>0;
        if(!b.holder.visible)continue;
        const e=ease(k),x=b.from.x+(b.slot.x-b.from.x)*e,z=b.from.z+(b.slot.z-b.from.z)*e;
        b.holder.position.set(x,waterY+Math.sin(time*1.3+b.ph)*.05,z);
        // head into the pier while sailing, then swing round alongside it
        const sail=Math.atan2(b.slot.x-b.from.x,b.slot.z-b.from.z);
        b.holder.rotation.y=sail+(b.slot.yaw-sail)*Math.max(0,(k-.7)/.3);
        b.holder.rotation.z=Math.sin(time*1.1+b.ph)*.025;b.holder.rotation.x=Math.sin(time*.9+b.ph)*.02;
      }
    },
    hideBoats(){for(const b of boats)b.holder.visible=false;}
  };
}
