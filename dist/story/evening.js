// The first magical discovery (spec sections 14 and 15): at dusk near your homestead a small visitor appears, hops away
// into the garden and leaves a glowing golden seed. Every stage is saved, so leaving, reloading or skipping never loses it:
// the trigger is only spent when the seed is actually in your pouch.
import * as T from '../vendor/three.module.min.js';
import {story,flag,setFlag,grantOnce,saveStory} from './state.js';
import {questStatus,acceptQuest} from './quests.js';
import {emit} from './events.js';
import {STORY_CONFIG} from './story-config.js';

const qs=new URLSearchParams(globalThis.location?.search??'');
const hour=()=>new Date().getHours();
export const isEvening=()=>qs.get('evening')==='1'||hour()>=18||hour()<6;
export const isMorning=seedAt=>qs.get('morning')==='1'||(hour()>=6&&hour()<12&&Date.now()-seedAt>4*3600e3);
const REQUIRED=['home-sweet-home','a-little-tlc','planting-new-roots','something-homemade','a-taste-of-sunpetal','meet-the-neighbors']; // Better Together is NOT required

function glowSprite(color,size){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,color+'cc');r.addColorStop(.4,color+'55');r.addColorStop(1,color+'00');g.fillStyle=r;g.fillRect(0,0,64,64);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
  const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));s.scale.set(size,size,1);return s;
}
const mat=(c,e=0)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:e,roughness:.7,flatShading:true});
// Placeholder visitor (design not approved): a round, glowing little fluff with ears. Swap via STORY_CONFIG.gardenVisitor.model later.
function visitorMesh(){
  const g=new T.Group(),body=new T.Mesh(new T.SphereGeometry(.26,14,10),mat('#ffe3f1',.25));body.position.y=.3;body.scale.set(1,.92,1.05);g.add(body);
  for(const s of [-1,1]){const ear=new T.Mesh(new T.ConeGeometry(.08,.26,8),mat('#ffc2dd',.25));ear.position.set(s*.14,.62,0);ear.rotation.z=-s*.25;g.add(ear);
    const eye=new T.Mesh(new T.SphereGeometry(.035,8,6),mat('#3a2347'));eye.position.set(s*.09,.36,.23);g.add(eye);}
  const tail=new T.Mesh(new T.SphereGeometry(.09,10,8),mat('#ffd45a',.9));tail.position.set(0,.2,-.27);g.add(tail);
  const glow=glowSprite('#ffd9a8',1.5);glow.position.y=.35;g.add(glow);g.userData.glow=glow;return g;
}
function seedMesh(){
  const g=new T.Group(),s=new T.Mesh(new T.SphereGeometry(.11,12,10),mat('#ffd24a',.9));s.scale.set(.8,1.25,.8);s.position.y=.55;g.add(s);
  const glow=glowSprite('#ffd24a',1.3);glow.position.y=.55;g.add(glow);g.userData.glow=glow;return g;
}

export function createEvening(parent,lot,frame,{notice=()=>{}}={}){
  const cx=frame.x+lot.x,cz=frame.z+lot.z;
  const out=Math.hypot(lot.x,lot.z)||1,ox=lot.x/out,oz=lot.z/out;           // away from the town centre
  const spawn={x:cx+1.4,z:cz-3.0},exit={x:cx+ox*9.5,z:cz+oz*9.5};
  const ev=(story().world.event=story().world.event||{stage:'idle'});
  const root=new T.Group();root.name='Evening event';parent.add(root);
  let visitor=null,seed=null,fleeT=0,t=0,dusk=0;
  // dusk wash over the whole view while the scene plays
  const wash=document.createElement('div');Object.assign(wash.style,{position:'fixed',inset:'0',pointerEvents:'none',zIndex:'0',opacity:'0',transition:'opacity 2s',background:'radial-gradient(circle at 50% 55%,#5a2d7a11,#2a145088)',mixBlendMode:'multiply'});document.body.append(wash);
  const spawnVisitor=()=>{visitor=visitorMesh();visitor.position.set(spawn.x,.12,spawn.z);root.add(visitor);};
  const spawnSeed=()=>{seed=seedMesh();seed.position.set(spawn.x,.12,spawn.z);root.add(seed);};
  const save=()=>saveStory();
  function eligible(player){
    if(ev.stage==='done'||flag('goldenSeedFound'))return false;
    if(!REQUIRED.every(id=>questStatus(id)==='completed'))return false;
    if(player.space!=='outdoor')return false;
    return Math.hypot(player.x-cx,player.z-cz)<14;
  }
  function morningCheck(){
    if(ev.stage!=='done'||!ev.seedAt)return;
    if(questStatus('the-forgotten-bloom')==='available'&&isMorning(ev.seedAt)){acceptQuest('the-forgotten-bloom');notice('A new morning. Show the golden seed to the caretaker.');}
  }
  let tick=0;
  // Restore after a reload: stage tells us what to show.
  ev.fleeing=false;
  if(ev.stage==='visitor')spawnVisitor();
  if(ev.stage==='seed')spawnSeed();
  return {
    exit,spawn,
    get stage(){return ev.stage;},
    nearSeed:(x,z)=>!!seed&&Math.hypot(x-seed.position.x,z-seed.position.z)<1.8,
    pickSeed(){
      if(!seed)return false;
      root.remove(seed);seed=null;
      grantOnce('golden-seed',()=>{story().items['golden-seed']=1;});
      ev.stage='done';ev.seedAt=Date.now();save();
      emit('collect-item',{item:'golden-seed',count:1});
      notice('You picked up a glowing golden seed.');return true;
    },
    update(dt,player){
      t+=dt;morningCheck();
      const active=ev.stage==='visitor'||ev.stage==='seed';
      const want=active&&player.space==='outdoor'?1:0;if(want!==dusk){dusk=want;wash.style.opacity=String(dusk);}
      if(ev.stage==='idle'&&(tick+=dt)>1){tick=0;
        if(isEvening()&&eligible(player)){
          ev.stage='visitor';save();acceptQuest('something-unexpected');spawnVisitor();notice('Something is rustling in the garden...');
        }
      }
      if(visitor){
        if(!ev.fleeing){
          visitor.position.y=.12+Math.abs(Math.sin(t*2.4))*.06;visitor.rotation.y=Math.atan2(player.x-visitor.position.x,player.z-visitor.position.z);
          visitor.userData.glow.material.opacity=.75+.25*Math.sin(t*3);
          if(Math.hypot(player.x-visitor.position.x,player.z-visitor.position.z)<3.2){
            ev.fleeing=true;fleeT=0;emit('discover-creature',{creature:STORY_CONFIG.gardenVisitor.id});
          }
        }else{
          // hop toward the exit, then fade and vanish into the greenery
          fleeT+=dt;const dx=exit.x-visitor.position.x,dz=exit.z-visitor.position.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*3.4);
          visitor.position.x+=dx/(d||1)*step;visitor.position.z+=dz/(d||1)*step;
          visitor.position.y=.12+Math.abs(Math.sin(fleeT*9))*.28;visitor.rotation.y=Math.atan2(dx,dz);
          const fade=Math.max(0,Math.min(1,d/3));visitor.scale.setScalar(.35+.65*fade);
          if(d<.15||fleeT>6){
            root.remove(visitor);visitor=null;ev.fleeing=false;
            ev.stage='seed';save();spawnSeed();notice('It left something behind.');
          }
        }
      }
      if(seed){seed.position.y=.12+Math.sin(t*2)*.05;seed.rotation.y+=dt;seed.userData.glow.material.opacity=.8+.2*Math.sin(t*3.5);}
    }
  };
}
