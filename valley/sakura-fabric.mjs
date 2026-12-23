import * as T from './vendor/three.module.min.js';

// Only the approved Sakura mesh has the garment mask. Two relative blend shapes
// move the petals before the existing skeleton poses them; nothing touches the skin rig.
export function createSakuraFabric(root){
 const layers=[];
 root.traverse(mesh=>{
  const g=mesh.geometry, mask=g?.getAttribute('_fabric'),p=g?.getAttribute('position');
  if(!mesh.isSkinnedMesh||!p||!mask||mask.count!==p.count)return;
  const ripple=new Float32Array(p.count*3),trail=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
   const m=mask.getX(i),x=p.getX(i),z=p.getZ(i);
   if(m<=0)continue;
   const outer=T.MathUtils.clamp(Math.hypot(x,z+.025)/.2,.36,1);
   const turn=Math.atan2(x,z+.025), offset=i*3;
   ripple[offset]=.035*m*(.60+outer*.40);
   ripple[offset+1]=.018*m*Math.sin(turn);
   ripple[offset+2]=.024*m*Math.cos(turn);
   trail[offset]=.014*m*Math.sin(turn);
   trail[offset+1]=.026*m*outer;
   trail[offset+2]=-.051*m*(.52+outer*.48);
  }
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[new T.BufferAttribute(ripple,3),new T.BufferAttribute(trail,3)];
  mesh.updateMorphTargets();layers.push(mesh);
 });
 if(!layers.length)return null;
 let impulse=0,follow=0,velocity=0,phase=0,lastSpeed=0;
 const pose=(s,t)=>{for(const mesh of layers){mesh.morphTargetInfluences[0]=s;mesh.morphTargetInfluences[1]=t;}};
 return {
  update(dt,speed,allowed=true){
   if(!allowed){pose(0,0);impulse=follow=velocity=lastSpeed=phase=0;return;}
   const s=Math.max(0,Math.min(.05,dt)),gait=T.MathUtils.smoothstep(speed,.18,5.6);
   impulse+=(gait-impulse)*(1-Math.exp(-s*(gait>impulse?11:4.8)));
   const brake=speed<.30&&lastSpeed>.30?Math.min(.8,lastSpeed*.14):0;
   velocity+=(12*(gait-follow)-7*velocity)*s+brake*2.1;
   follow=T.MathUtils.clamp(follow+velocity*s,-.20,1.10);
   phase+=s*(6.7+gait*3.5);lastSpeed=speed;
   pose(Math.sin(phase)*impulse*.83,follow*.71+Math.cos(phase*2)*impulse*.13);
  }
 };
}
