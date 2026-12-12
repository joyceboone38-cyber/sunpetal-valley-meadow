// The east farm zone: six crop beds, a fence, a scarecrow, a well and three villagers who tend the beds.
// Each farmer has a personality that changes where they work, how long they stay and how they move.
import {FARM,FARM_BEDS} from './reef-farm-plan.js';
import {loadReefModel} from './reef-model-loader.js';
import {prepareCharacterFinish} from './character-finish.js';

// Marigold is the Farm NPC model. The other farmers are still simple figures, drawn at the avatar's size.
const NPC_FILE='./characters/Cow_Farmer_Caramel.glb';   // Marigold, the cow farmer (Caramel V2 skin). Clips are NPC_* and are renamed to the game's names below.
const CLIP_ALIAS={Idle_Talk:'Talk',Idle_Look_Around:'Idle',Big_Wave_Hello:'Wave',Wave_One_Hand:'Wave',Farm_Dig_Trowel_V2:'Collect_Object',Farm_Water_Can_V1:'Collect_Object',Farm_Plant_Seed_V1:'Collect_Object',Farm_Harvest_Pull_V1:'Collect_Object'};   // the V2 file has no farm clips (the Experimental ones distort the shoulders), so work uses her pick-up clip
const FARM_WORK=['Farm_Dig_Trowel_V2','Farm_Water_Can_V1','Farm_Plant_Seed_V1','Farm_Harvest_Pull_V1'];
const SIMPLE_SCALE=.55;

const rnd=(i,k=0)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x);};
let zone=null;

const PEOPLE=[
  {id:'marigold',name:'Marigold',hat:'#f4d35e',shirt:'#e86f8a',skin:'#c68a64',hair:'#4a2f22',speed:1.6,dwell:[5,9],liking:[1,0,5,3],
    lines:['The pumpkins love a morning drink. Slow and steady, that is my motto.','If you bring me a bean seed I will plant it by the corn. Deal?','Come to the Winter Festival! I am knitting something for the big tree.']},
  {id:'bram',name:'Bram',hat:'#8d6e4c',shirt:'#5d8aa8',skin:'#e0b08a',hair:'#8b8b8b',speed:1.05,dwell:[9,15],liking:[0,3,2,4],
    lines:['Hmph. Pumpkins do not grow faster because you stare at them.','Back in my day the river was a trickle. Now look at it, swimming and everything.','Fine, fine. Pull up a crate and rest your feet. Everyone needs a sit.']},
  {id:'pip',name:'Pip',hat:'#7fb069',shirt:'#f08a2a',skin:'#8d5a3b',hair:'#1f1a17',speed:2.7,dwell:[2,4],liking:[4,5,0,1],
    lines:['Race you to the barn! No, wait, I have sunflowers to check first!','I counted every cabbage. Forty one! Or forty two. Do not tell Bram.','Did you see the snow by the lake? I made a snowman and he already has a name!']}
];

function mkCrop(T,id,gy,beds,group){
  const std=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.8,flatShading:true,...o});
  const parts={
    wheat:[[new T.CylinderGeometry(.03,.05,.9,5),std('#c9b25a'),.45,1,3],[new T.ConeGeometry(.09,.38,6),std('#e2c35b'),.95,1,3]],
    carrot:[[new T.ConeGeometry(.15,.5,6),std('#6aaa4a'),.3,1,1],[new T.ConeGeometry(.1,.3,6),std('#f08a2a'),.06,1,1]],
    cabbage:[[new T.SphereGeometry(.36,9,7),std('#7fb86a'),.28,.85,1],[new T.SphereGeometry(.26,8,6),std('#a9d68c'),.42,.8,1]],
    pumpkin:[[new T.SphereGeometry(.38,10,8),std('#f08a2a'),.3,.75,1],[new T.CylinderGeometry(.05,.06,.18,5),std('#4d7a3a'),.62,1,1]],
    tomato:[[new T.SphereGeometry(.36,8,6),std('#4f8f45'),.4,1,1],[new T.SphereGeometry(.1,6,5),std('#e0334a'),.5,1,3]],
    sunflower:[[new T.CylinderGeometry(.04,.05,1.5,5),std('#4d7a3a'),.75,1,1],[new T.CylinderGeometry(.34,.34,.07,10),std('#f6c026'),1.55,1,1],[new T.CylinderGeometry(.18,.18,.09,8),std('#5a3a22'),1.56,1,1]]
  }[{corn:'wheat',onion:'carrot',bean:'tomato'}[id]||id];
  const items=[];
  for(const b of beds)for(let x=b.x0+.7;x<=b.x1-.4;x+=.85)for(const dz of (id==='wheat'||id==='tomato')?[-.6,0,.6]:[-.45,.45])items.push({x:x+(rnd(x*7+dz,1)-.5)*.2,z:b.z+dz+(rnd(x*3+dz,2)-.5)*.2,s:.85+rnd(x+dz*5,3)*.3,y:gy(x,b.z)});
  const meshes=parts.map(([geo,mat,oy,sy,per])=>{const m=new T.InstancedMesh(geo,mat,items.length*per);m.frustumCulled=false;group.add(m);return {m,oy,sy,per};});
  const dummy=new T.Object3D();
  const sway=id==='wheat'||id==='sunflower'||id==='tomato';
  return {items,hide(){meshes.forEach(({m})=>{m.visible=false;});},update(t){
    items.forEach((it,i)=>{
      const lean=sway?Math.sin(t*1.3+it.x*.8+it.z)*.06:0;
      meshes.forEach(({m,oy,sy,per})=>{
        for(let k=0;k<per;k++){
          const ox=per>1?(k-(per-1)/2)*.16:0,oz=per>1?Math.sin(k*2.1)*.12:0,yy=id==='tomato'&&per>1?oy+k*.08:oy;
          dummy.position.set(it.x+ox,it.y+yy*it.s,it.z+oz);dummy.rotation.set(lean,0,lean*.6);dummy.scale.set(it.s,it.s*sy,it.s);dummy.updateMatrix();
          m.setMatrixAt(i*per+k,dummy.matrix);
        }
      });
    });
    meshes.forEach(({m})=>{m.instanceMatrix.needsUpdate=true;});
  }};
}

// Real crop models from the Food Farm pack, drawn as instances over each bed. The simple shapes show until the models arrive.
const CROP_MODELS={
  corn:{file:'Corn_Plant',scale:1.7,step:.9,rows:[-.6,.6],sway:true},
  onion:{file:'Onion_Crop_Mature',scale:.5,step:.9,rows:[-.6,.6]},
  cabbage:{file:'Cabbage',scale:1.5,step:.85,rows:[-.6,.6]},
  pumpkin:{file:'Pumpkin',scale:1.6,step:1.1,rows:[-.55,.55]},
  bean:{file:'Bean_Crop_Mature',scale:.5,step:.9,rows:[-.6,.6],sway:true},
  sunflower:{file:'Sunflower',scale:1.7,step:.95,rows:[-.55,.55],sway:true}};
async function upgradeCrop(T,id,gy,beds,group,crop){
  const spec=CROP_MODELS[id];if(!spec)return;
  try{
    const {scene:model}=await loadReefModel('./environment/food_farm/'+spec.file+'.glb');
    model.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(model,true),lift=-bounds.min.y;
    const items=[];
    for(const b of beds)for(let x=b.x0+.8;x<=b.x1-.5;x+=spec.step)for(const dz of spec.rows)items.push({x:x+(rnd(x*7+dz,1)-.5)*.18,z:b.z+dz+(rnd(x*3+dz,2)-.5)*.15,s:.88+rnd(x*5+dz,3)*.26,r:rnd(x+dz*9,4)*Math.PI*2});
    for(const it of items)it.y=gy(it.x,it.z);
    const parts=[];
    model.traverse(o=>{
      if(!o.isMesh)return;
      const m=new T.InstancedMesh(o.geometry,o.material,items.length);m.frustumCulled=false;group.add(m);
      parts.push({m,base:o.matrixWorld.clone()});
    });
    const dummy=new T.Object3D(),mat=new T.Matrix4(),lifted=new T.Matrix4().makeTranslation(0,lift,0);
    crop.hide();crop.update=t=>{
      items.forEach((it,i)=>{
        const lean=spec.sway?Math.sin(t*1.3+it.x*.8+it.z)*.05:0;
        dummy.position.set(it.x,it.y,it.z);dummy.rotation.set(lean,it.r,lean*.6);dummy.scale.setScalar(it.s*spec.scale);dummy.updateMatrix();
        for(const {m,base} of parts){mat.copy(dummy.matrix).multiply(lifted).multiply(base);m.setMatrixAt(i,mat);}
      });
      for(const {m} of parts)m.instanceMatrix.needsUpdate=true;
    };
  }catch(error){console.warn('Crop model unavailable',id,error);}
}

function mkPerson(T,p){
  const g=new T.Group(),std=(c)=>new T.MeshStandardMaterial({color:c,roughness:.7,flatShading:true});
  const skin=std(p.skin),shirt=std(p.shirt),pants=std('#5a4a6a');
  const body=new T.Group();g.add(body);
  const torso=new T.Mesh(new T.CapsuleGeometry(.34,.45,4,10),shirt);torso.position.y=1.05;body.add(torso);
  const head=new T.Mesh(new T.SphereGeometry(.34,14,12),skin);head.position.y=1.82;body.add(head);
  const hair=new T.Mesh(new T.SphereGeometry(.36,12,10,0,Math.PI*2,0,Math.PI*.55),std(p.hair));hair.position.y=1.86;hair.rotation.x=-.25;body.add(hair);
  const brim=new T.Mesh(new T.CylinderGeometry(.62,.62,.05,16),std(p.hat));brim.position.y=2.0;body.add(brim);
  const crown=new T.Mesh(new T.CylinderGeometry(.28,.34,.28,12),std(p.hat));crown.position.y=2.15;body.add(crown);
  for(const sx of [-.12,.12]){const e=new T.Mesh(new T.SphereGeometry(.04,6,5),std('#222'));e.position.set(sx,1.84,.31);body.add(e);}
  const mkLimb=(x,y,len,mat)=>{const pv=new T.Group();pv.position.set(x,y,0);const m=new T.Mesh(new T.CapsuleGeometry(.1,len,3,6),mat);m.position.y=-len/2-.05;pv.add(m);g.add(pv);return pv;};
  const armL=mkLimb(-.44,1.3,.45,shirt),armR=mkLimb(.44,1.3,.45,shirt),legL=mkLimb(-.17,.72,.55,pants),legR=mkLimb(.17,.72,.55,pants);
  body.add(armL,armR);armL.parent;
  // tool in the right hand: a watering can, a basket or a trowel
  const tool=new T.Group();tool.position.set(0,-.55,.1);armR.add(tool);
  if(p.id==='marigold'){const can=new T.Mesh(new T.CylinderGeometry(.16,.2,.26,10),std('#6aa7c9'));tool.add(can);const sp=new T.Mesh(new T.CylinderGeometry(.03,.03,.3,5),std('#6aa7c9'));sp.rotation.z=-1;sp.position.set(.2,.08,0);tool.add(sp);}
  else if(p.id==='bram'){const bk=new T.Mesh(new T.CylinderGeometry(.24,.18,.2,10),std('#b5824f'));tool.add(bk);}
  else{const tr=new T.Mesh(new T.BoxGeometry(.06,.3,.1),std('#aaa'));tool.add(tr);}
  const label=document.createElement('canvas');label.width=256;label.height=72;const lg=label.getContext('2d');
  lg.fillStyle='#fffaf0';lg.beginPath();lg.roundRect(4,4,248,64,26);lg.fill();lg.strokeStyle='#e0668f';lg.lineWidth=5;lg.stroke();
  lg.fillStyle='#9a3157';lg.font='bold 38px Georgia,serif';lg.textAlign='center';lg.textBaseline='middle';lg.fillText(p.name,128,38);
  const tex=new T.CanvasTexture(label);tex.colorSpace=T.SRGBColorSpace;
  const tag=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthTest:false}));tag.scale.set(2.2,.62,1);tag.position.y=2.9;tag.renderOrder=5;g.add(tag);
  return {g,body,armL,armR,legL,legR,tag,tool};
}

async function attachNpc(T,f){
  try{
    const {scene:model,animations}=await loadReefModel(NPC_FILE);
    model.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(model,true);
    const head=model.getObjectByName('Head');
    const eye=(head?head.getWorldPosition(new T.Vector3()).y+(bounds.max.y-bounds.min.y)*.035:bounds.min.y+(bounds.max.y-bounds.min.y)*.86)-bounds.min.y;
    const pivot=new T.Group();model.position.y=-bounds.min.y;pivot.add(model);pivot.scale.setScalar(1.12/eye);
    prepareCharacterFinish(pivot)(true);
    const hips=model.getObjectByName('Hips')?.name,clips=new Map();
    for(const clip of animations){
      const travel=clip.tracks.find(t=>t.name===hips+'.position');
      if(travel)for(let i=0;i<travel.values.length;i+=3){travel.values[i]=travel.values[0];travel.values[i+2]=travel.values[2];}
      const base=clip.name.replace(/^NPC_/,'');clip.name=base;clips.set(base,clip);
    }
    for(const [game,own] of Object.entries(CLIP_ALIAS))if(!clips.has(game)&&clips.has(own))clips.set(game,clips.get(own));
    f.rig={pivot,mixer:new T.AnimationMixer(pivot),clips,active:null,name:''};
    f.g.add(pivot);f.g.userData.rigged=true;
    for(const part of [f.body,f.legL,f.legR,f.armL,f.armR])part.visible=false;
    f.tag.position.y=1.6;f.tag.scale.set(1.15,.33,1);
  }catch(error){console.warn('Farm NPC model unavailable',error);}
}
function playRig(f,name,fade=.3){
  const r=f.rig;if(!r||r.name===name||!r.clips.has(name))return;
  const next=r.mixer.clipAction(r.clips.get(name));
  next.reset().setEffectiveWeight(1).play();
  if(r.active)next.crossFadeFrom(r.active,fade,false);
  r.active=next;r.name=name;
}

export function buildFarmZone(T,group,groundHeight){
  const root=new T.Group();root.name='Farm zone';group.add(root);
  const gy=groundHeight,std=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.85,flatShading:true,...o});
  const soil=std('#6b4a34'),wood=std('#a0714a'),darkWood=std('#7a5236');
  // beds: a low soil mound with a plank frame
  for(const b of FARM_BEDS){
    const len=b.x1-b.x0,cx=(b.x0+b.x1)/2,base=Math.min(gy(b.x0,b.z),gy(b.x1,b.z),gy(cx,b.z))+.02;
    const mound=new T.Mesh(new T.BoxGeometry(len+.3,.45,b.w+.2),soil);mound.position.set(cx,base+.1,b.z);root.add(mound);
    for(const s of [-1,1]){const p=new T.Mesh(new T.BoxGeometry(len+.5,.3,.14),wood);p.position.set(cx,base+.26,b.z+s*(b.w/2+.12));root.add(p);}
    for(const s of [-1,1]){const p=new T.Mesh(new T.BoxGeometry(.14,.3,b.w+.4),wood);p.position.set(cx+s*(len/2+.2),base+.26,b.z);root.add(p);}
  }
  const crops=FARM.crops.map((id,i)=>{
    const crop=mkCrop(T,id,(x,z)=>Math.min(gy(x,z),gy(x,z))+.28,[FARM_BEDS[i]],root);
    upgradeCrop(T,id,(x,z)=>gy(x,z)+.3,[FARM_BEDS[i]],root,crop);
    return crop;
  });
  // low fence on three sides, open toward the road on the south
  {
    const post=new T.BoxGeometry(.14,.9,.14),rail=new T.BoxGeometry(1,.1,.08);
    const fx0=FARM.x0-2.2,fx1=FARM.x1+2.2,fz0=-52.5,fz1=-26.5;
    const run=(ax,az,bx,bz)=>{
      const n=Math.max(1,Math.round(Math.hypot(bx-ax,bz-az)/2));
      for(let i=0;i<=n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n,p=new T.Mesh(post,darkWood);p.position.set(x,gy(x,z)+.45,z);root.add(p);
        if(i<n){const x2=ax+(bx-ax)*(i+1)/n,z2=az+(bz-az)*(i+1)/n;for(const h of [.35,.7]){const r=new T.Mesh(rail,wood);r.scale.x=Math.hypot(x2-x,z2-z);r.position.set((x+x2)/2,gy(x,z)+h,(z+z2)/2);r.rotation.y=-Math.atan2(z2-z,x2-x);root.add(r);}}}
    };
    run(fx0,fz1,fx0,fz0);run(fx0,fz0,fx1,fz0);run(fx1,fz0,fx1,fz1);
    run(fx0,fz1,fx0+7,fz1);run(fx1-7,fz1,fx1,fz1);
  }
  // scarecrow
  {
    const s=new T.Group();s.position.set(FARM.scarecrow.x,gy(FARM.scarecrow.x,FARM.scarecrow.z),FARM.scarecrow.z);
    const pole=new T.Mesh(new T.CylinderGeometry(.07,.09,2.4,6),darkWood);pole.position.y=1.2;s.add(pole);
    const arms=new T.Mesh(new T.CylinderGeometry(.06,.06,1.9,6),darkWood);arms.rotation.z=Math.PI/2;arms.position.y=1.7;s.add(arms);
    const shirt=new T.Mesh(new T.BoxGeometry(.8,.9,.35),std('#c0394f'));shirt.position.y=1.5;s.add(shirt);
    const head=new T.Mesh(new T.SphereGeometry(.3,10,8),std('#e9d3a2'));head.position.y=2.3;s.add(head);
    const hat=new T.Mesh(new T.ConeGeometry(.42,.5,10),std('#7a5236'));hat.position.y=2.75;s.add(hat);
    const brim=new T.Mesh(new T.CylinderGeometry(.5,.5,.05,12),std('#7a5236'));brim.position.y=2.52;s.add(brim);
    root.add(s);
  }
  // sign
  {
    const c=document.createElement('canvas');c.width=512;c.height=140;const g=c.getContext('2d');
    g.fillStyle='#fff8ec';g.beginPath();g.roundRect(4,4,504,132,34);g.fill();g.strokeStyle='#6f9a43';g.lineWidth=8;g.stroke();
    g.fillStyle='#4d6f2e';g.font='bold 62px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText('Sunpetal Farm',256,74);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    const s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true}));s.scale.set(5,1.37,1);
    const x=FARM.x0-1.5,z=-24.5;const post=new T.Mesh(new T.CylinderGeometry(.1,.12,2.4,6),darkWood);post.position.set(x,gy(x,z)+1.2,z);root.add(post);
    s.position.set(x,gy(x,z)+3,z);root.add(s);
  }

  // farmers walk a grid of aisles: pick a neighbouring node, walk there, work for a while
  const nodes=[];FARM.aisleX.forEach((x,i)=>FARM.aisleZ.forEach((z,j)=>nodes.push({x,z,i,j})));
  const nodeAt=(i,j)=>nodes.find(n=>n.i===i&&n.j===j);
  const folks=PEOPLE.map((p,k)=>{
    const m=mkPerson(T,p),start=nodes[(k*5+2)%nodes.length];
    m.g.position.set(start.x,gy(start.x,start.z),start.z);root.add(m.g);
    if(p.id!=='marigold'){m.g.scale.setScalar(SIMPLE_SCALE);}
    const out={p,...m,node:start,target:null,state:'work',until:k*1.5,face:0,x:start.x,z:start.z,talkLeft:0,phase:k*2};
    if(p.id==='marigold')attachNpc(T,out);
    return out;
  });
  const bedFacing=n=>{let best=Math.PI/2,bd=9;for(const b of FARM_BEDS){const dz=b.z-n.z;if(Math.abs(dz)<bd&&n.x>=b.x0-3&&n.x<=b.x1+3){bd=Math.abs(dz);best=dz>0?0:Math.PI;}}return best;};
  let last=0,tNow=0;
  zone={
    root,
    nearestFarmer(lx,lz,range=3.4){let best=null,bd=range;for(const f of folks){const d=Math.hypot(f.x-lx,f.z-lz);if(d<bd){bd=d;best=f;}}return best;},
    talk(f){f.talkLeft=6;const line=f.p.lines[f.said=((f.said??-1)+1)%f.p.lines.length];return {name:f.p.name,line};},
    update(time,lx,lz){
      const dt=Math.min(.1,Math.max(0,time-last));last=time;tNow=time;
      crops.forEach(c=>c.update(time));
      for(const f of folks){
        const near=Math.hypot(f.x-lx,f.z-lz);f.tag.visible=near<10;
        f.talkLeft=Math.max(0,(f.talkLeft||0)-dt);const talking=f.talkLeft>0;
        let walking=false;
        if(talking){f.face=Math.atan2(lx-f.x,lz-f.z);}
        else if(f.state==='work'){
          if(time>f.until){
            const opts=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>nodeAt(f.node.i+a,f.node.j+b)).filter(Boolean);
            f.target=opts[Math.floor(rnd(time*3+f.phase,9)*opts.length)];f.state='walk';
          }else f.face=bedFacing(f.node);
        }
        if(!talking&&f.state==='walk'&&f.target){
          const dx=f.target.x-f.x,dz=f.target.z-f.z,d=Math.hypot(dx,dz);
          if(d<.15){f.node=f.target;f.state='work';f.until=time+f.p.dwell[0]+rnd(time+f.phase,4)*(f.p.dwell[1]-f.p.dwell[0]);f.target=null;}
          else{const sp=f.p.speed*dt;f.x+=dx/d*Math.min(sp,d);f.z+=dz/d*Math.min(sp,d);f.face=Math.atan2(dx,dz);walking=true;}
        }
        let h=f.g.rotation.y;let dh=f.face-h;dh=Math.atan2(Math.sin(dh),Math.cos(dh));f.g.rotation.y=h+dh*Math.min(1,dt*7);
        f.g.position.set(f.x,gy(f.x,f.z),f.z);
        const ph=time*f.p.speed*5.2+f.phase,sw=walking?Math.sin(ph)*.7:0;
        f.legL.rotation.x=sw;f.legR.rotation.x=-sw;f.armL.rotation.x=-sw*.8;
        const working=f.state==='work'&&!talking;
        f.armR.rotation.x=walking?sw*.8:working?-.6+Math.sin(time*2.4+f.phase)*.5:-.1;
        f.body.rotation.x=working?.45+Math.sin(time*2.4+f.phase)*.08:0;
        f.body.position.y=walking?Math.abs(Math.sin(ph))*.06:0;
        if(f.rig){playRig(f,talking?'Idle_Talk':walking?'Walk':working?FARM_WORK[(f.node.i*3+f.node.j)%FARM_WORK.length]:'Idle');f.rig.mixer.update(dt);}
        f.tool.rotation.z=working&&f.p.id==='marigold'?.7+Math.sin(time*2.4)*.15:0;
      }
    }
  };
  return zone;
}
export const nearestFarmer=(lx,lz,range)=>zone?.nearestFarmer(lx,lz,range)||null;
export const talkToFarmer=f=>zone.talk(f);
