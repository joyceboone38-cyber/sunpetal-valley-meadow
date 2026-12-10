// The village guide: a round, golden pufferfish that floats beside you, puffs up when excited and naps when left alone.
// Same interface as the old jellyfish guide: {creature, animate, emote}, so the scene needs no other changes.
import * as T from './vendor/three.module.min.js';
import { createMood } from './reef-motion.js';

const TAU=2*Math.PI;

export function buildLuma() {
  const creature=new T.Group();
  creature.name='Luma';
  const mood=createMood();
  const mat=(c,e=0)=>new T.MeshStandardMaterial({color:c,roughness:.55,metalness:0,emissive:c,emissiveIntensity:e});
  const gold=mat('#ffcf5e',.16),belly=mat('#fff1c9',.2),spike=mat('#f3a93c',.1),fin=mat('#ffb86b',.14),blush=mat('#ff9fb4',.3);
  const ink=new T.MeshStandardMaterial({color:'#2a1f3d',roughness:.3}),white=new T.MeshStandardMaterial({color:'#ffffff',roughness:.3,emissive:'#ffffff',emissiveIntensity:.25});

  const mantle=new T.Group();creature.add(mantle);
  const R=.43;
  const sph=new T.SphereGeometry(1,28,20);
  const body=new T.Mesh(sph,gold);body.scale.set(R,R*.92,R*1.04);mantle.add(body);
  const tum=new T.Mesh(sph,belly);tum.scale.set(R*.82,R*.62,R*.86);tum.position.set(0,-R*.34,R*.18);mantle.add(tum);

  // little spikes over the back and sides, none on the face or belly so it stays friendly
  const cone=new T.ConeGeometry(.035,.12,6);
  const golden=Math.PI*(3-Math.sqrt(5));
  for(let i=0;i<46;i++){
    const y=1-(i+.5)/46*1.7+.1,r=Math.sqrt(Math.max(0,1-y*y)),a=i*golden;
    const d=new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r);
    if(d.z>.45&&d.y>-.5)continue;
    if(d.y<-.35)continue;
    const s=new T.Mesh(cone,spike);
    s.position.copy(d).multiply(new T.Vector3(R,R*.92,R*1.04)).multiplyScalar(.98);
    s.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());
    mantle.add(s);
  }

  const eyes=[];
  for(const side of[-1,1]){
    const eye=new T.Group();eye.position.set(side*.26,.1,R*.9);eye.rotation.y=side*.3;mantle.add(eye);eyes.push(eye);
    const w=new T.Mesh(sph,white);w.scale.set(.17,.19,.1);eye.add(w);
    const pu=new T.Mesh(sph,ink);pu.scale.set(.1,.12,.06);pu.position.set(0,-.005,.05);eye.add(pu);
    const sh=new T.Mesh(sph,white);sh.scale.set(.032,.036,.02);sh.position.set(-.03,.04,.092);eye.add(sh);
    const cheek=new T.Mesh(sph,blush);cheek.scale.set(.09,.055,.03);cheek.position.set(side*.34,-.16,R*.86);cheek.rotation.y=side*.5;mantle.add(cheek);
  }
  const mouth=new T.Mesh(sph,ink);mouth.scale.set(.05,.032,.025);mouth.position.set(0,-.14,R*1.02);mantle.add(mouth);

  const finShape=new T.SphereGeometry(1,14,10);
  const sideFins=[];
  for(const side of[-1,1]){
    const pivot=new T.Group();pivot.position.set(side*R*.92,-.05,.08);mantle.add(pivot);
    const f=new T.Mesh(finShape,fin);f.scale.set(.26,.04,.17);f.position.set(side*.2,0,0);pivot.add(f);sideFins.push({pivot,side});
  }
  const dorsal=new T.Mesh(finShape,fin);dorsal.scale.set(.03,.15,.18);dorsal.position.set(0,R*.92,-.12);mantle.add(dorsal);
  const tail=new T.Group();tail.position.set(0,0,-R*.95);mantle.add(tail);
  const t1=new T.Mesh(finShape,fin);t1.scale.set(.05,.2,.2);t1.position.set(0,0,-.16);tail.add(t1);
  const t2=new T.Mesh(finShape,fin);t2.scale.set(.04,.14,.14);t2.position.set(0,.05,-.3);t2.rotation.x=.4;tail.add(t2);

  const light=new T.PointLight('#ffc27a',7,6,2);creature.add(light);
  const baseLight=light.intensity;

  function animate(time,travel,context={}) {
    const {beat,excite,sleepy,curious,spin}=mood.step(time,{travel,speed:context.speed,dist:context.dist});
    const puff=1+beat*.05+excite*.2-sleepy*.06;
    mantle.scale.set(puff,puff*(1-sleepy*.05),puff);
    mantle.rotation.y=Math.sin(spin)*.35;
    const rate=travel?9:5;
    for(const {pivot,side} of sideFins)pivot.rotation.z=side*(.25+Math.sin(time*rate)*.35*(1-sleepy*.6));
    tail.rotation.y=Math.sin(time*(travel?5:3))*.4*(1-sleepy*.6);
    const blink=(time+2.7)%5.8;
    const open=Math.max(.08,1+curious*.3-sleepy*.65);
    for(const eye of eyes){eye.scale.y=(1-.94*Math.max(0,1-Math.abs(blink-5.55)/.12))*open;eye.scale.x=1+curious*.15;}
    creature.rotation.z=Math.sin(time*1.4)*.06*(travel?1.7:1)+curious*.12;
    creature.position.y=0;
    light.intensity=baseLight*(1+excite*.6-sleepy*.45);
  }
  return {creature,animate,emote:name=>mood.emote(name)};
}
