// The Everlasting Bloom: the old tree in the plaza. It sleeps until the golden seed is planted, then wakes in stages.
// Stage 0 dormant, 1 sprouting (seed planted), 2 leafing (level gate), 3 in full bloom (level gate). Saved in story().world.bloomStage.
// Stages only ever go up, and every step is saved, so reloading never undoes or repeats one. Solo play is never blocked.
import * as T from '../vendor/three.module.min.js';
import {story,flag,grantOnce,saveStory} from './state.js';
import {on,emit,EVENTS} from './events.js';
import {STORY_CONFIG} from './story-config.js';
import {loadReefModel} from '../reef-model-loader.js';

const cfg=()=>STORY_CONFIG.bloom;
const mat=(c,e=0)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:e,roughness:.75,flatShading:true});
function glowSprite(color,size){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,color+'cc');r.addColorStop(.4,color+'55');r.addColorStop(1,color+'00');g.fillStyle=r;g.fillRect(0,0,64,64);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
  const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));s.scale.set(size,size,1);return s;
}
export const bloomStage=()=>story().world.bloomStage||0;
// The stage the player has earned. Planting is a deliberate act, so stage 1 only comes from planting; later stages follow level.
export function earnedStage(){
  const s=bloomStage();if(s<1)return 0;
  const lv=story().level,g=cfg().stageLevels;let st=1;
  if(lv>=g[2])st=2;if(st===2&&lv>=g[3])st=3;
  return Math.max(s,st);
}
export const STAGE_TEXT=[
  'The old tree stands silent, its branches bare. It feels like it is waiting.',
  'Tiny golden buds glow along the branches. Something is waking up.',
  'Soft green leaves are unfurling. The tree hums when you stand near it.',
  'The Everlasting Bloom is in full flower, and petals drift on the air.'];

export function createBloom(parent,frame,{notice=()=>{},banner=()=>{}}={}){
  const p=cfg().position,x=frame.x+p.x,z=frame.z+p.z;
  const root=new T.Group();root.name='Everlasting Bloom';root.position.set(x,.12,z);root.scale.setScalar(cfg().scale??.6);parent.add(root);
  const barkDormant=new T.Color('#8c7768'),barkAlive=new T.Color('#8a6250');
  const trunkMat=mat('#8c7768');
  const trunk=new T.Mesh(new T.CylinderGeometry(.26,.52,2.5,10),trunkMat);trunk.position.y=1.25;root.add(trunk);
  const crown=new T.Group();crown.position.y=2.35;root.add(crown);
  const branchGeo=new T.CylinderGeometry(.06,.14,1.5,6);
  const tips=[],branchMeshes=[];
  for(let i=0;i<7;i++){
    const a=i/7*Math.PI*2,b=new T.Mesh(branchGeo,trunkMat);
    b.position.set(Math.cos(a)*.55,.5,Math.sin(a)*.55);b.rotation.set(Math.sin(a)*.75,0,-Math.cos(a)*.75);crown.add(b);branchMeshes.push(b);
    tips.push(new T.Vector3(Math.cos(a)*1.25,1.05,Math.sin(a)*1.25));
  }
  // foliage puffs: first half appear at stage 2, the rest at stage 3
  const puffs=[];
  for(let i=0;i<28;i++){
    const a=i*2.399,r=.5+((i*37)%10)/10*1.25,y=.9+((i*53)%10)/10*1.1;
    const m=new T.Mesh(new T.IcosahedronGeometry(.42+((i*17)%5)*.07,0),mat(i%3?'#7fc88a':'#9ad79a'));
    m.position.set(Math.cos(a)*r,y,Math.sin(a)*r);m.userData.stage=i<14?2:3;m.visible=false;crown.add(m);puffs.push(m);
  }
  const blossoms=[];
  for(let i=0;i<34;i++){
    const a=i*2.1+1,r=.7+((i*29)%10)/10*1.3,y=1.0+((i*41)%10)/10*1.2;
    const m=new T.Mesh(new T.SphereGeometry(.11,8,6),mat(i%2?'#ffc6de':'#fff3f8',.35));
    m.position.set(Math.cos(a)*r,y,Math.sin(a)*r);m.visible=false;crown.add(m);blossoms.push(m);
  }
  const buds=tips.map(t=>{const m=new T.Mesh(new T.SphereGeometry(.09,8,6),mat('#ffd24a',.95));m.position.copy(t);m.visible=false;crown.add(m);return m;});
  // Great roots spreading over the plaza, with glowing blue veins like the valley tree in the video. They glow faintly
  // while the tree sleeps and brighter as it wakes.
  const rootBark=mat('#7b5a44'),veinMat=new T.MeshStandardMaterial({color:'#7fd7ff',emissive:'#4fb8ff',emissiveIntensity:.5,roughness:.4});
  for(let i=0;i<9;i++){
    const a=i/9*Math.PI*2+((i*37)%10)/40,len=1.05+((i*53)%10)/10*.55,bend=((i*29)%10)/10*.9-.45;
    const pts=[];for(let k=0;k<=8;k++){const t=k/8,r=.35+t*len,aa=a+bend*t*t;pts.push(new T.Vector3(Math.cos(aa)*r,.32*(1-t)**1.6+.02,Math.sin(aa)*r));}
    const curve=new T.CatmullRomCurve3(pts);
    const tube=new T.TubeGeometry(curve,24,1,7);const p=tube.attributes.position,c=new T.Vector3();
    // taper: thick at the trunk, thin at the tip
    for(let v=0;v<p.count;v++){const seg=Math.floor(v/8)/24;curve.getPoint(Math.min(1,seg),c);const k=.26*(1-seg)+.04;p.setXYZ(v,c.x+(p.getX(v)-c.x)*k,c.y+(p.getY(v)-c.y)*k,c.z+(p.getZ(v)-c.z)*k);}
    tube.computeVertexNormals();root.add(new T.Mesh(tube,rootBark));
    const vp=pts.map(q=>q.clone().add(new T.Vector3(0,.1*(1-q.length()/(len+.4))+.05,0)));
    root.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(vp),24,.03,5),veinMat));
  }
  const aura=glowSprite('#cbb8ff',4.5);aura.position.y=2.4;root.add(aura);
  const warm=glowSprite('#ffd9a8',5.5);warm.position.y=3.2;warm.visible=false;root.add(warm);
  const light=new T.PointLight('#ffd9b8',0,9,2);light.position.y=3;root.add(light);
  // drifting petals (stage 3)
  const N=70,pos=new Float32Array(N*3),seedv=[];for(let i=0;i<N;i++){seedv.push([Math.random()*6.28,.5+Math.random()*2,Math.random()]);}
  const petalGeo=new T.BufferGeometry();petalGeo.setAttribute('position',new T.BufferAttribute(pos,3));
  const petals=new T.Points(petalGeo,new T.PointsMaterial({color:'#ffd0e4',size:.12,transparent:true,opacity:.9,depthWrite:false}));petals.visible=false;petals.frustumCulled=false;root.add(petals);

  let shown=-1,t=0,tick=0,popT=0;
  // The special tree: bare grey branches while it sleeps (the code-built tree above), and the owner's tree model once the quest is done.
  const tm={holder:null,loading:false};
  const ensureModel=()=>{
    if(tm.holder||tm.loading)return;tm.loading=true;
    loadReefModel(cfg().model).then(({scene:src})=>{
      const box=new T.Box3().setFromObject(src),size=box.getSize(new T.Vector3()),mid=box.getCenter(new T.Vector3());
      const m=src.clone(true);m.position.set(-mid.x,-box.min.y,-mid.z);
      const holder=new T.Group();holder.add(m);holder.userData.native=size.y;root.add(holder);tm.holder=holder;shown=-1;show(bloomStage());
    }).catch(()=>{tm.loading=false;});
  };
  const stageHeight=st=>(cfg().stageHeights?.[Math.min(3,st)]??4)/(cfg().scale??.6);
  const show=st=>{
    if(st===shown)return;shown=st;
    if(st>=1)ensureModel();
    const useModel=st>=1&&!!tm.holder;
    trunkMat.color.copy(st>=1?barkAlive:barkDormant);
    trunk.visible=!useModel;branchMeshes.forEach(b=>{b.visible=!useModel;});
    buds.forEach(m=>m.visible=!useModel&&st===1);
    puffs.forEach(m=>m.visible=!useModel&&st>=m.userData.stage);
    blossoms.forEach(m=>m.visible=!useModel&&st>=3);
    if(tm.holder){tm.holder.visible=useModel;tm.holder.scale.setScalar(stageHeight(st)/tm.holder.userData.native);}
    petals.visible=st>=3;warm.visible=st>=3;light.intensity=st>=3?1.4:st>=2?.5:0;
    veinMat.emissiveIntensity=st>=3?1.6:st>=1?1.0:.5;
    aura.material.color.set(st===0?'#bfb0e8':'#ffe6a8');aura.material.opacity=st===0?.45:.8;
  };
  const advance=()=>{
    const want=earnedStage(),have=bloomStage();
    if(want>have){story().world.bloomStage=want;saveStory();popT=1.2;
      emit('bloom-stage',{stage:want});
      if(want>=2)banner('THE EVERLASTING BLOOM',want===2?'IS LEAFING':'IS IN FULL BLOOM');
      notice(STAGE_TEXT[want]);}
    show(bloomStage());
  };
  on(EVENTS.REACH_LEVEL,advance);
  show(bloomStage());
  setTimeout(advance,600);   // a returning player's tree catches up to the level they have
  const near=(px,pz)=>Math.hypot(px-x,pz-z)<cfg().range;
  return {
    root,x,z,near,
    // The prompt shown when the player stands close, or null.
    action(px,pz){
      if(!near(px,pz))return null;
      const st=bloomStage();
      if(st===0&&flag('chapterOneComplete')&&(story().items[cfg().seedItem]||0)>0)return {label:'Plant the golden seed',run:()=>this.plant()};
      return {label:st===0?'Look at the old tree':'Admire the Everlasting Bloom',run:()=>notice(STAGE_TEXT[st])};
    },
    plant(){
      if(bloomStage()!==0||(story().items[cfg().seedItem]||0)<1)return false;
      grantOnce('bloom:planted',()=>{story().items[cfg().seedItem]=Math.max(0,(story().items[cfg().seedItem]||0)-1);});
      story().world.bloomStage=1;saveStory();popT=1.6;show(1);
      emit('bloom-stage',{stage:1});notice('You plant the golden seed. The old tree glows softly.');
      advance();   // a high-level player can skip straight to the stage their level has earned
      return true;
    },
    update(dt){
      t+=dt;
      if((tick+=dt)>.5){tick=0;advance();}
      const st=shown;
      crown.rotation.z=Math.sin(t*.5)*.012*(st+1);crown.rotation.x=Math.cos(t*.4)*.01*(st+1);
      aura.scale.setScalar((st===0?4:4.8)*(1+Math.sin(t*(st?1.6:.8))*.05));
      if(popT>0){popT-=dt;aura.scale.setScalar(4.5+popT*3);}
      if(petals.visible){const a=petalGeo.attributes.position;
        for(let i=0;i<N;i++){const [ph,r,s]=seedv[i],k=(t*.12+s)%1;
          a.setXYZ(i,Math.cos(ph+t*.15)*(r+k*.6),4.3-k*4.1,Math.sin(ph+t*.15)*(r+k*.6));}
        a.needsUpdate=true;}
    }
  };
}
