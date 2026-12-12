// Living animals for the island: farm animals in the east pasture, woodland and meadow wildlife, pets, water birds,
// pollinators, and a winter crew on the frozen lake. They wander, graze, flutter and swim in code (the models are static),
// and can be petted. All of them are drawn only near the player.
import {loadReefModel} from './reef-model-loader.js';
import {worldPlan} from './reef-world-plan.js';
import {nearWater,iceAt,iceY,waterY} from './reef-world-water.js';
import {inFarmField} from './reef-farm-plan.js';
import {makeDuck,makeSwan,animateCritter} from './reef-water-critters.js';
import {makeShadow,animateSpecies} from './reef-fish-species.js';

const rnd=(i,k=0)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x);};
const AVOID=[{x:102,z:22,r:6.5},{x:96,z:-18,r:7},{x:110,z:-24,r:5},{x:104,z:9,r:3.8},{x:5,z:9,r:3.8},{x:-100,z:58,r:3},{x:-66,z:-14,r:6}];
const lakeOf=id=>worldPlan.lakes.find(l=>l.id===id);

// name, model, label, zone, count, speed, kind ('walk' | 'fly' | 'swim' | 'perch'), extras
const P=worldPlan.events.plaza;
const SPEC=[
  // farm
  {model:'cp-chick',s:.38,label:'chicken',at:[90,-10,4.5],n:4,speed:.9,kind:'walk',peck:true},
  {model:'cp-cow',s:.72,label:'cow',tint:'#d9a67c',at:[94,29,8],n:1,speed:.55,kind:'walk',graze:true},
  {model:'cp-cow',s:.72,label:'cow',at:[94,29,8],n:1,speed:.55,kind:'walk',graze:true},
  {model:'cp-polar',s:.5,label:'sheep',tint:'#f6efe2',at:[94,29,8],n:3,speed:.65,kind:'walk',graze:true},
  {model:'cp-koala',s:.46,label:'goat',tint:'#c9b79b',at:[94,29,8],n:1,speed:1.0,kind:'walk',graze:true},
  {model:'cp-pig',s:.5,label:'pig',at:[94,29,8],n:1,speed:.7,kind:'walk',graze:true},
  {model:'cp-giraffe',s:.5,label:'alpaca',tint:'#f3e3c6',at:[94,29,8],n:1,speed:.7,kind:'walk',graze:true},
  {model:'cp-hog',s:.5,label:'donkey',tint:'#b9b2ad',at:[110,16,4],n:1,speed:.6,kind:'walk',graze:true},
  {model:'cp-lion',s:.46,label:'horse',tint:'#d79a68',at:[110,16,4],n:1,speed:.9,kind:'walk',graze:true},
  // woodland and meadow
  {model:'cp-deer',s:.55,label:'deer',at:[-100,-66,10],n:3,speed:.9,kind:'walk',graze:true,shy:true},
  {model:'cp-fox',s:.42,label:'fox',at:[100,-70,8],n:1,speed:1.2,kind:'walk'},
  {model:'cp-monkey',s:.4,label:'raccoon',tint:'#a7a7b2',at:[-30,-112,6],n:1,speed:.8,kind:'walk'},
  {model:'cp-bunny',s:.3,label:'rabbit',at:[-40,50,12],n:4,speed:1.5,kind:'walk',graze:true,hop:true,shy:true},
  {model:'cp-bunny',s:.3,label:'rabbit',at:[60,-40,10],n:3,speed:1.5,kind:'walk',graze:true,hop:true,shy:true},
  {model:'cp-beaver',s:.4,label:'hedgehog',tint:'#b8a58c',at:[-60,-30,6],n:2,speed:.5,kind:'walk',graze:true},
  {model:'cp-monkey',s:.34,label:'squirrel',tint:'#e08a58',at:[110,-60,7],n:2,speed:1.6,kind:'walk',hop:true},
  // pets around town
  {model:'cp-cat',s:.38,label:'cat',at:[7,14,2.6],n:1,speed:.7,kind:'walk'},
  {model:'cp-dog',s:.42,label:'puppy',at:[12,58,6],n:1,speed:1.6,kind:'walk'},
  {model:'cp-dog',s:.4,label:'poodle',tint:'#f4e4cf',at:[-30,12,3],n:1,speed:1.2,kind:'walk'},
  // water birds: built from smooth shapes in reef-water-critters.js (custom lists the creature for each animal in the group)
  {custom:['mallard','mallard','duckling'],s:.5,label:'duck',lake:'south',n:3,speed:.45,kind:'swim'},
  {custom:['swan'],s:1.1,label:'swan',lake:'south',n:2,speed:.35,kind:'swim'},
  {custom:['mallard','duckling','mallard'],s:.5,label:'duck',lake:'suburban',n:3,speed:.45,kind:'swim'},
  {custom:['swan'],s:1.1,label:'swan',lake:'forest',n:1,speed:.35,kind:'swim'},
  // ponds: you only ever see dark fish shadows in the water, the real fish appears when you reel it out
  {shadows:['carp','perch','trout'],s:.6,label:'fish shadow',lake:'pond-ne',n:3,speed:.4,kind:'swim'},
  {shadows:['perch','catfish','perch'],s:.6,label:'fish shadow',lake:'pond-sw',n:3,speed:.4,kind:'swim'},
  {shadows:['carp','trout','goldkoi'],s:.6,label:'fish shadow',lake:'pond-se',n:3,speed:.4,kind:'swim'},
  {shadows:['carp','perch','goldkoi'],s:.6,label:'fish shadow',lake:'suburban',n:3,speed:.4,kind:'swim'},
  // the south sea: shadows of what lives out there, drifting around the pier (the real fish appears when you reel it in)
  {shadows:['sardine','seabass','sardine','squid','sardine','seabass'],s:.9,label:'fish shadow',sea:[0,158,36,12],n:6,speed:.5,kind:'swim'},
  {shadows:['seabass','squid','sardine'],s:.9,label:'fish shadow',sea:[42,164,26,10],n:3,speed:.45,kind:'swim'},
  {shadows:['lobster','crab','shrimp','shrimp'],s:.9,label:'fish shadow',sea:[-34,160,22,9],n:4,speed:.22,kind:'swim'},
  {model:'cp-crab',s:.22,label:'beach crab',at:[-46,132.6,1.6],n:3,speed:.5,kind:'walk'},
  {model:'cp-crab',s:.22,label:'beach crab',at:[56,132.6,1.6],n:3,speed:.5,kind:'walk'},
  {model:'cp-crab',s:.22,label:'beach crab',at:[-92,132.6,1.6],n:2,speed:.5,kind:'walk'},
  // pollinators and birds in the air
  {model:'cp-bee',s:.2,label:'bee',at:[-108,82,14],n:5,speed:2.2,kind:'fly',alt:[1.1,2.6],jitter:true},
  {model:'cp-bee',s:.24,label:'butterfly',tint:'#ffb36b',at:[-108,82,18],n:3,speed:1.1,kind:'fly',alt:[1.2,3.2]},
  {model:'cp-bee',s:.24,label:'butterfly',tint:'#8fc4ff',at:[-50,40,18],n:3,speed:1.1,kind:'fly',alt:[1.2,3.2]},
  {model:'cp-bee',s:.24,label:'butterfly',tint:'#ff9fd0',at:[60,40,14],n:2,speed:1.1,kind:'fly',alt:[1.2,3.2]},
  {model:'cp-parrot',s:.3,label:'hummingbird',at:[-108,82,12],n:1,speed:2.6,kind:'fly',alt:[1.4,2.4],jitter:true},
  {model:'cp-parrot',s:.36,label:'dove',tint:'#f4f4f8',at:[0,0,20],n:4,speed:3.2,kind:'fly',alt:[9,13],circle:true},
  // winter crew
  {model:'cp-penguin',s:.45,label:'penguin',lake:'meadow',n:3,speed:.7,kind:'walk',ice:true,waddle:true},
  {model:'cp-penguin',s:.28,label:'baby penguin',lake:'meadow',n:2,speed:.8,kind:'walk',ice:true,waddle:true},
  {model:'cp-fox',s:.42,label:'arctic fox',tint:'#eaf1fa',at:[-92,50,5],n:1,speed:1.1,kind:'walk'},
  {model:'cp-bunny',s:.3,label:'arctic hare',tint:'#f2f5fa',at:[-125,75,6],n:2,speed:1.5,kind:'walk',hop:true,graze:true,shy:true},
  {model:'cp-parrot',s:.42,label:'snowy owl',tint:'#fafafa',pole:true,n:1,kind:'perch'},
  {model:'cp-elephant',s:.5,label:'unicorn',tint:'#f6c9e8',at:[-118,92,3],n:1,speed:.5,kind:'walk',graze:true}
];

// Animals were drawn for a 1.7 tall person; the player here is about 1.3, and a cozy world keeps critters small.
const ANIMAL_SCALE=.6;
let zone=null;
import {HUNT} from './reef-cook-data.js';
export async function buildAnimals(T,group,groundHeight){
  const root=new T.Group();root.name='Animals';group.add(root);
  const cache=new Map();
  const load=async m=>{if(!cache.has(m))cache.set(m,loadReefModel('./environment/animals/'+m+'.glb').then(g=>g.scene).catch(()=>null));return cache.get(m);};
  await Promise.all([...new Set(SPEC.filter(x=>x.model).map(x=>x.model))].map(load));
  const animals=[];let idx=0;
  const okSpot=(x,z,a)=>{
    if(a.ice)return iceAt(x,z);
    if(a.kind==='swim')return true;
    if(nearWater(x,z,1.2)||inFarmField(x,z,1.5))return false;
    for(const c of AVOID)if(Math.hypot(x-c.x,z-c.z)<c.r)return false;
    return true;
  };
  for(const spec of SPEC){
    const proto=spec.model?await load(spec.model):null;if(spec.model&&!proto)continue;
    for(let k=0;k<spec.n;k++){
      const i=idx++;
      const g=new T.Group();let mesh,crit=null,shade=null;
      if(spec.custom||spec.shadows){
        // hand-built creatures face +x; animals here face +z, so they sit in a wrapper turned a quarter circle
        mesh=new T.Group();
        if(spec.custom){const id=spec.custom[k%spec.custom.length];crit=id==='swan'?makeSwan():makeDuck(id);crit.rotation.y=-Math.PI/2;crit.scale.setScalar((spec.s??.5)*(id==='duckling'?.62:1));mesh.add(crit);}
        else{const id=spec.shadows[k%spec.shadows.length];shade=makeShadow(id);shade.rotation.y=-Math.PI/2;shade.scale.setScalar((shade.userData.size||1)*(spec.s??.6)*1.7);mesh.add(shade);}
      }else{
        mesh=proto.clone(true);mesh.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.roughness=.85;m.castShadow=false;if(spec.tint)m.material.color.set(spec.tint);}});
        mesh.scale.setScalar(spec.s??ANIMAL_SCALE);
      }
      g.add(mesh);root.add(g);
      let home;
      if(spec.sea){home={x:spec.sea[0],z:spec.sea[1],rx:spec.sea[2],rz:spec.sea[3],ell:true};}
      else if(spec.lake){const l=lakeOf(spec.lake);home={x:l.x,z:l.z,rx:l.rx*(spec.ice?.55:.7),rz:l.rz*(spec.ice?.55:.7),ell:true};}
      else if(spec.pole){const x=P.x+Math.cos(.08)*(P.r+1.5),z=P.z+Math.sin(.08)*(P.r+1.5);home={x,z,r:0};}
      else home={x:spec.at[0],z:spec.at[1],r:spec.at[2]};
      const a={i,spec,g,mesh,crit,shade,home,x:home.x,z:home.z,heading:rnd(i,1)*6.28,state:'idle',until:rnd(i,2)*4,tx:0,tz:0,hop:0,phase:rnd(i,3)*6.28,hearts:[],scaleBase:1,
        alt:spec.alt?spec.alt[0]+rnd(i,4)*(spec.alt[1]-spec.alt[0]):0,ang:rnd(i,5)*6.28,rad:spec.kind==='fly'?(.35+rnd(i,6)*.65)*(home.r||8):0,pet:spec.kind==='walk'&&!spec.pole};
      // start at a valid spot
      for(let t=0;t<30;t++){
        const ang=rnd(i*7+t,7)*6.28,rr=Math.sqrt(rnd(i*7+t,8));
        const x=home.ell?home.x+Math.cos(ang)*home.rx*rr:home.x+Math.cos(ang)*(home.r||0)*rr,z=home.ell?home.z+Math.sin(ang)*home.rz*rr:home.z+Math.sin(ang)*(home.r||0)*rr;
        if(spec.kind==='fly'||okSpot(x,z,spec)){a.x=x;a.z=z;break;}
      }
      if(spec.pole){a.y0=groundHeight(home.x,home.z)+4.5;}
      animals.push(a);
    }
  }
  const heartTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#ff4f8b';g.font='bold 52px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('♥',32,36);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;})();
  const hearts=[];
  let last=0;
  zone={
    root,
    nearest(lx,lz,range=2.6){let best=null,bd=range;for(const a of animals){if(!a.pet||!a.g.visible)continue;const d=Math.hypot(a.x-lx,a.z-lz);if(d<bd){bd=d;best=a;}}return best;},
    nearestHunt(lx,lz,range=9){let best=null,bd=range;for(const a of animals){if(!HUNT[a.spec.label]||!a.g.visible||a.hiddenUntil>last||a.petUntil>0)continue;const d=Math.hypot(a.x-lx,a.z-lz);if(d<bd){bd=d;best=a;}}return best;},
    hunted(a){a.hiddenUntil=last+150;a.g.visible=false;return HUNT[a.spec.label];},
    scare(a,lx,lz){const aw=Math.atan2(a.x-lx,a.z-lz);if(a.spec.kind==='swim'){a.until=0;return;}a.state='walk';a.tx=a.x+Math.sin(aw)*16;a.tz=a.z+Math.cos(aw)*16;if(!okSpot(a.tx,a.tz,a.spec)){a.tx=a.home.x;a.tz=a.home.z;}a.hop=1;},
    pet(a,lx,lz){
      a.hop=1;a.state='idle';a.until=1e9;a.petUntil=2.2;a.faceX=lx;a.faceZ=lz;
      for(let k=0;k<3;k++){
        const s=new T.Sprite(new T.SpriteMaterial({map:heartTex,transparent:true,depthTest:false}));s.scale.set(.6,.6,1);s.renderOrder=6;
        s.position.set(a.x+(k-1)*.35,a.g.position.y+(a.spec.kind==='fly'?.4:.8),a.z);root.add(s);hearts.push({s,t:-k*.18,vy:1.1});
      }
      return a.spec.label;
    },
    update(time,lx,lz){
      const dt=Math.min(.1,Math.max(0,time-last));last=time;
      for(let h=hearts.length-1;h>=0;h--){const o=hearts[h];o.t+=dt;if(o.t<0){o.s.visible=false;continue;}o.s.visible=true;o.s.position.y+=o.vy*dt;o.s.material.opacity=Math.max(0,1-o.t/1.4);if(o.t>1.4){root.remove(o.s);hearts.splice(h,1);}}
      for(const a of animals){
        if(a.hiddenUntil){if(time<a.hiddenUntil){a.g.visible=false;continue;}a.hiddenUntil=0;a.x=a.home.x;a.z=a.home.z;a.state='idle';a.until=time+2;}
        const dx=a.x-lx,dz=a.z-lz,dist=Math.hypot(dx,dz);
        if(dist>95){a.g.visible=false;continue;}
        a.g.visible=true;
        const {spec}=a;let y,bob=0,pitch=0,roll=0,moving=false;
        if(spec.kind==='perch'){
          a.heading=Math.sin(time*.25+a.phase)*.9+1.2;y=a.y0;
        }else if(spec.kind==='fly'){
          const home=a.home;
          a.ang+=dt*spec.speed/Math.max(2,a.rad)*(spec.jitter?(1+.6*Math.sin(time*3+a.phase)):1);
          const wob=spec.circle?0:Math.sin(time*.6+a.phase)*2;
          const nx=home.x+Math.cos(a.ang)*(a.rad+wob),nz=home.z+Math.sin(a.ang*(spec.circle?1:1.3))*(a.rad+wob)*.8;
          a.heading=Math.atan2(nx-a.x,nz-a.z);a.x=nx;a.z=nz;
          y=groundHeight(a.x,a.z)+a.alt+Math.sin(time*(spec.jitter?9:2.2)+a.phase)*(spec.jitter?.12:.35);
          roll=Math.sin(time*(spec.jitter?40:7)+a.phase)*.18;pitch=-.1;moving=true;
        }else if(spec.kind==='swim'){
          if(time>a.until){const h=a.home,ang=rnd(time*3+a.i,11)*6.28,rr=Math.sqrt(rnd(time*3+a.i,12));a.tx=h.x+Math.cos(ang)*h.rx*rr;a.tz=h.z+Math.sin(ang)*h.rz*rr;a.until=time+8+rnd(a.i+time,13)*8;}
          const ddx=a.tx-a.x,ddz=a.tz-a.z,d=Math.hypot(ddx,ddz);
          if(d>.4){const sp=spec.speed*dt;a.x+=ddx/d*sp;a.z+=ddz/d*sp;a.heading=Math.atan2(ddx,ddz);moving=true;}
          if(a.shade){y=waterY+.16;}else{y=waterY-.03-(spec.label==='swan'?.22:.1)+Math.sin(time*1.4+a.phase)*.03;roll=Math.sin(time*1.4+a.phase)*.03;}
          if(a.crit)animateCritter(a.crit,time,moving?.8:.2);if(a.shade){a.shade.userData.ph=a.phase;animateSpecies(a.shade,time,moving?.7:.3);}
        }else{
          // walkers
          const talk=a.petUntil>0;
          if(talk){a.petUntil-=dt;a.heading=Math.atan2((a.faceX??lx)-a.x,(a.faceZ??lz)-a.z);if(a.petUntil<=0){a.until=time+1;}}
          else if(a.state==='idle'&&time>a.until){
            // pick a new spot inside the home area
            const h=a.home;let ok=false;
            for(let t=0;t<14&&!ok;t++){
              const ang=rnd(time*5+a.i+t,21)*6.28,rr=Math.sqrt(rnd(time*7+a.i+t,22));
              const tx=h.ell?h.x+Math.cos(ang)*h.rx*rr:h.x+Math.cos(ang)*h.r*rr,tz=h.ell?h.z+Math.sin(ang)*h.rz*rr:h.z+Math.sin(ang)*h.r*rr;
              if(okSpot(tx,tz,spec)){a.tx=tx;a.tz=tz;ok=true;}
            }
            if(ok)a.state='walk';else a.until=time+3;
          }
          if(spec.shy&&dist<5&&!talk&&a.state!=='flee'){a.state='walk';const aw=Math.atan2(dx,dz);a.tx=a.x+Math.sin(aw)*6;a.tz=a.z+Math.cos(aw)*6;if(!okSpot(a.tx,a.tz,spec)){a.tx=a.home.x;a.tz=a.home.z;}}
          if(!talk&&a.state==='walk'){
            const ddx=a.tx-a.x,ddz=a.tz-a.z,d=Math.hypot(ddx,ddz);
            if(d<.25){a.state='idle';a.until=time+2+rnd(a.i+time,23)*6;}
            else{
              const sp=spec.speed*(spec.shy&&dist<5?2.2:1)*dt,nx=a.x+ddx/d*sp,nz=a.z+ddz/d*sp;
              if(okSpot(nx,nz,spec)){a.x=nx;a.z=nz;}else{a.state='idle';a.until=time+1.5;}
              a.heading=Math.atan2(ddx,ddz);moving=true;
            }
          }
          y=spec.ice?iceY:groundHeight(a.x,a.z);
          const ph=time*spec.speed*(spec.hop?6:4.5)+a.phase;
          if(moving){
            if(spec.hop)bob=Math.abs(Math.sin(ph))*.22;else bob=Math.abs(Math.sin(ph))*.04;
            roll=spec.waddle?Math.sin(ph)*.22:Math.sin(ph)*.025;pitch=spec.hop?-Math.sin(ph)*.12:Math.sin(ph*2)*.02;
          }else if(spec.graze&&!talk&&a.state==='idle'){pitch=.22+Math.sin(time*1.8+a.phase)*.04;}
          else if(spec.peck&&!talk&&a.state==='idle'){pitch=.1+Math.max(0,Math.sin(time*5+a.phase))*.35;}
          if(a.hop>0){a.hop=Math.max(0,a.hop-dt*1.6);bob+=Math.sin((1-a.hop)*Math.PI)*.5;}
        }
        a.g.position.set(a.x,y+bob,a.z);
        let dh=a.heading-a.g.rotation.y;dh=Math.atan2(Math.sin(dh),Math.cos(dh));a.g.rotation.y+=dh*Math.min(1,dt*6);
        a.mesh.rotation.x=pitch;a.mesh.rotation.z=roll;
      }
    }
  };
  return zone;
}
export const nearestAnimal=(lx,lz,range)=>zone?.nearest(lx,lz,range)||null;
export const petAnimal=(a,lx,lz)=>zone.pet(a,lx,lz);

export const nearestHuntable=(lx,lz,range)=>zone?.nearestHunt(lx,lz,range)||null;
export const huntAnimal=a=>zone.hunted(a);
export const scareAnimal=(a,lx,lz)=>zone.scare(a,lx,lz);
