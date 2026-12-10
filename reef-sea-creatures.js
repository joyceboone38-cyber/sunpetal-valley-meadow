// Sea creatures for the south coast: dolphins, turtles, a shark, manta rays and two whales.
// The dolphin, turtle, shark and manta are built here from simple shapes (no model files). The whales are Joyce's Meshy models.
// Everything lives in the sea (z beyond seaStart), drawn only when the player is within sight, and swims in slow loops.
import {loadReefModel} from './reef-model-loader.js';
import {waterY,seaStart} from './reef-world-water.js';

const rnd=(i,k=0)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x);};

export async function buildSeaCreatures(T,group){
  const root=new T.Group();root.name='Sea creatures';group.add(root);
  const mats={};
  const mat=c=>mats[c]??=new T.MeshStandardMaterial({color:c,roughness:.7,metalness:0});
  // An ellipsoid: radii along x (side), y (up), z (forward).
  const ell=(parent,c,rx,ry,rz,x=0,y=0,z=0)=>{const m=new T.Mesh(new T.SphereGeometry(1,14,10),mat(c));m.scale.set(rx,ry,rz);m.position.set(x,y,z);m.castShadow=false;parent.add(m);return m;};
  const cone=(parent,c,r,h,x,y,z,rx=0,rz=0)=>{const m=new T.Mesh(new T.ConeGeometry(r,h,10),mat(c));m.position.set(x,y,z);m.rotation.set(rx,0,rz);parent.add(m);return m;};

  // Dolphin, about 2.2 m long, nose along +z.
  const makeDolphin=()=>{
    const g=new T.Group(),body=new T.Group();g.add(body);
    ell(body,'#7f9fb8',.3,.32,1.05,0,0,0);
    ell(body,'#e9eef2',.24,.2,.95,0,-.1,.05);
    ell(body,'#7f9fb8',.11,.1,.4,0,-.02,1.1);
    cone(body,'#6d8aa3',.12,.4,0,.4,-.1,-.5,0);
    const tail=new T.Group();tail.position.set(0,0,-1);body.add(tail);
    ell(tail,'#6d8aa3',.12,.1,.4,0,0,-.3);
    ell(tail,'#6d8aa3',.5,.04,.17,0,0,-.62);
    for(const s of[-1,1]){ell(body,'#6d8aa3',.2,.04,.1,s*.32,-.14,.5).rotation.z=s*.5;}
    for(const s of[-1,1])ell(body,'#1c2733',.035,.035,.035,s*.22,.1,.72);
    g.userData={tail,body};return g;
  };
  // Sea turtle, about 1.1 m long, paddles near the surface.
  const makeTurtle=()=>{
    const g=new T.Group(),body=new T.Group();g.add(body);
    ell(body,'#6f9a55',.46,.24,.58,0,.05,0);
    ell(body,'#8bb36b',.3,.1,.38,0,.2,0);
    ell(body,'#efe3c0',.4,.12,.5,0,-.08,0);
    ell(body,'#9ab87a',.15,.14,.2,0,.06,.68);
    for(const s of[-1,1])ell(body,'#1c2733',.03,.03,.03,s*.09,.12,.8);
    const fl=[];
    for(const s of[-1,1]){
      const f=new T.Group();f.position.set(s*.42,0,.28);const m=ell(f,'#7fa563',.3,.04,.14,s*.26,0,0);m.rotation.y=s*.4;body.add(f);fl.push({f,s});
      const r=new T.Group();r.position.set(s*.3,0,-.34);ell(r,'#7fa563',.16,.035,.1,s*.1,0,-.04);body.add(r);
    }
    g.userData={fl,body};return g;
  };
  // Shark: only the fin and top of the back show above the water. About 3 m long.
  const makeShark=()=>{
    const g=new T.Group(),body=new T.Group();g.add(body);
    ell(body,'#8c9ba8',.34,.34,1.45,0,0,0);
    ell(body,'#eef1f3',.28,.2,1.3,0,-.15,.05);
    cone(body,'#7a8996',.2,.7,0,.5,-.1,-.45,0);
    const tail=new T.Group();tail.position.set(0,0,-1.4);body.add(tail);
    cone(tail,'#7a8996',.16,.7,0,.12,-.35,-1.1,0);
    for(const s of[-1,1])ell(body,'#7a8996',.45,.04,.16,s*.45,-.18,.4).rotation.z=-s*.35;
    ell(body,'#1c2733',.04,.04,.04,.24,.08,1.05);ell(body,'#1c2733',.04,.04,.04,-.24,.08,1.05);
    g.userData={tail,body};return g;
  };
  // Manta ray: flat, wide, wings flap slowly. About 3 m across.
  const makeManta=()=>{
    const g=new T.Group(),body=new T.Group();g.add(body);
    ell(body,'#394a63',.45,.1,.8,0,0,0);
    ell(body,'#f1f3f6',.35,.05,.65,0,-.07,.05);
    for(const s of[-1,1])ell(body,'#1c2733',.05,.04,.04,s*.14,.02,.72);
    const wings=[];
    for(const s of[-1,1]){const w=new T.Group();w.position.set(s*.3,0,.05);ell(w,'#394a63',.8,.05,.5,s*.75,0,0);ell(w,'#f1f3f6',.7,.03,.4,s*.75,-.04,.02);body.add(w);wings.push({w,s});}
    const t=cone(body,'#394a63',.05,1.2,0,0,-1.3,-Math.PI/2,0);
    for(const s of[-1,1])ell(body,'#394a63',.12,.05,.3,s*.22,0,.95);
    g.userData={wings,body};return g;
  };

  // Where each creature loops. Sea runs from z=seaStart south; the pier reaches about z=172.
  const S=seaStart;
  const items=[];
  const add=(obj,o)=>{root.add(obj);items.push({g:obj,i:items.length,phase:rnd(items.length,3)*6.28,...o});};
  for(let k=0;k<3;k++)add(makeDolphin(),{kind:'dolphin',cx:-26+k*20,cz:S+58+k*6,rx:20+k*3,rz:11,speed:.16+k*.02,period:9+k*2.5});
  for(let k=0;k<3;k++)add(makeTurtle(),{kind:'turtle',cx:-50+k*45,cz:S+30+k*9,rx:9,rz:6,speed:.07+k*.01});
  add(makeShark(),{kind:'shark',cx:35,cz:S+66,rx:24,rz:14,speed:.09});
  for(let k=0;k<2;k++)add(makeManta(),{kind:'manta',cx:-45+k*70,cz:S+80,rx:17,rz:9,speed:.07+k*.015});

  // The whales are loaded afterwards; the others are already in the water.
  const placeWhale=async(file,len,o)=>{
    try{
      const gltf=await loadReefModel('./environment/sea/'+file);
      const m=gltf.scene;const box=new T.Box3().setFromObject(m),size=box.getSize(new T.Vector3());
      const s=len/Math.max(size.x,size.y,size.z);m.scale.setScalar(s);
      const c=box.getCenter(new T.Vector3());m.position.set(-c.x*s,-c.y*s,-c.z*s);
      const wrap=new T.Group();wrap.add(m);
      if(size.x>size.z)m.rotation.y=Math.PI/2;
      m.traverse(n=>{if(n.isMesh)n.castShadow=false;});
      add(wrap,{kind:'whale',...o});
    }catch{}
  };
  placeWhale('humpback-whale.glb',11,{cx:-18,cz:S+98,rx:26,rz:12,speed:.035});
  placeWhale('sperm-whale.glb',8,{cx:42,cz:S+110,rx:22,rz:10,speed:.03});

  const surface=waterY;
  return {
    root,
    update(time,lx,lz){
      for(const o of items){
        const d=Math.hypot(o.cx-lx,o.cz-lz);
        if(d>170){o.g.visible=false;continue;}
        o.g.visible=true;
        const a=time*o.speed+o.phase,x=o.cx+Math.cos(a)*o.rx,z=o.cz+Math.sin(a)*o.rz;
        const dx=-Math.sin(a)*o.rx,dz=Math.cos(a)*o.rz;
        let y=surface,pitch=0,roll=0;
        const ud=o.g.userData;
        if(o.kind==='dolphin'){
          const u=((time+o.phase*3)%o.period)/o.period;
          if(u<.2){const k=u/.2;y=surface-.35+Math.sin(k*Math.PI)*1.7;pitch=Math.cos(k*Math.PI)*-.7;}
          else{y=surface-.75;}
          ud.tail.rotation.x=Math.sin(time*9+o.phase)*.35;
        }else if(o.kind==='turtle'){
          y=surface-.12+Math.sin(time*1.1+o.phase)*.04;roll=Math.sin(time*1.1+o.phase)*.06;
          for(const {f,s} of ud.fl)f.rotation.z=s*Math.sin(time*1.8+o.phase)*.45;
        }else if(o.kind==='shark'){
          y=surface-.32;ud.tail.rotation.y=Math.sin(time*2.2)*.3;roll=Math.sin(time*.9)*.05;
        }else if(o.kind==='manta'){
          y=surface-.14+Math.sin(time*.5+o.phase)*.05;
          for(const {w,s} of ud.wings)w.rotation.z=s*Math.sin(time*1.4+o.phase)*.32;
        }else if(o.kind==='whale'){
          const u=Math.sin(time*.22+o.phase);y=surface-.2+u*.35;pitch=Math.cos(time*.22+o.phase)*.06;
        }
        o.g.position.set(x,y,z);
        const hd=Math.atan2(dx,dz);let dh=hd-o.g.rotation.y;dh=Math.atan2(Math.sin(dh),Math.cos(dh));
        o.g.rotation.y+=dh*.08;o.g.rotation.x=pitch;o.g.rotation.z=roll;
      }
    }
  };
}
