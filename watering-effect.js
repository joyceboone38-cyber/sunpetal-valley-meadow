// Sunpetal Valley: bounded world-space sprinkler particles. No network or game edits.
export const SPRAY = Object.freeze({startY:-0.18, stopY:-0.07, rate:92, gravity:9.81, capacity:64, maxLife:0.65});
export function sprayGate(active, downY, previous=false) {
  return !!active && downY < (previous ? SPRAY.stopY : SPRAY.startY);
}
export function makeSpraySimulation(random=Math.random) {
  const drops=Array.from({length:SPRAY.capacity},()=>({life:0,p:[0,0,0],v:[0,0,0],radius:0}));
  let emitting=false,carry=0;
  function update(dt, {active, origin, axis, right, up, floorAt=()=>-Infinity}) {
    dt=Math.max(0,Math.min(0.1,Number.isFinite(dt)?dt:0));
    for(const d of drops) if(d.life>0){
      d.life-=dt; d.p[0]+=d.v[0]*dt; d.p[1]+=d.v[1]*dt-0.5*SPRAY.gravity*dt*dt; d.p[2]+=d.v[2]*dt; d.v[1]-=SPRAY.gravity*dt;
      if(d.p[1]<=floorAt(d.p[0],d.p[2]))d.life=0;
    }
    emitting=sprayGate(active,axis[1],emitting);
    if(!emitting){carry=0;return drops;}
    carry+=SPRAY.rate*dt;
    while(carry>=1){
      carry--;const d=drops.find(d=>d.life<=0); if(!d)continue;
      // Match the 19 modeled sprinkler holes: center, six inner, twelve outer.
      const h=Math.min(18,Math.floor(random()*19)), r=h===0?0:h<=6?0.012:0.025, a=h===0?0:h<=6?(h-1)*Math.PI/3:(h-7)*Math.PI/6;
      const spreadR=r*Math.cos(a),spreadU=r*Math.sin(a),speed=0.65+random()*0.45;
      for(let k=0;k<3;k++){
        d.p[k]=origin[k]+axis[k]*0.004+right[k]*spreadR+up[k]*spreadU;
        d.v[k]=axis[k]*speed+right[k]*(spreadR*5+(random()-.5)*.06)+up[k]*(spreadU*5+(random()-.5)*.06);
      }
      d.life=SPRAY.maxLife;d.radius=0.0026+random()*0.0018;
    }
    return drops;
  }
  return {drops,update,reset(){for(const d of drops)d.life=0;carry=0;emitting=false;},get emitting(){return emitting;}};
}
// Pass the existing Three.js namespace, attached GLB root, and WORLD scene/group.
// Call after updating character animation/matrices. Active is the actual watering action flag.
export function createWateringEffect(T, canRoot, scene, {groundHeight=()=>-Infinity, random=Math.random}={}) {
  const nozzle=canRoot.getObjectByName('ACTION_POINT_Watering_Can');
  const direction=canRoot.getObjectByName('SPRAY_DIRECTION');
  if(!nozzle||!direction)throw new Error('Missing Sunpetal watering-can spray markers');
  const sim=makeSpraySimulation(random), geometry=new T.SphereGeometry(1,8,5);
  const material=new T.MeshStandardMaterial({color:0x83d4e6,roughness:.24,metalness:.02,emissive:0x1d6c83,emissiveIntensity:.12});
  const mesh=new T.InstancedMesh(geometry,material,SPRAY.capacity);mesh.name='Sunpetal Watering Droplets';mesh.frustumCulled=false;mesh.count=0;scene.add(mesh);
  const p=new T.Vector3(),q=new T.Vector3(),axis=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),localZ=new T.Vector3(0,0,1),origin=new T.Vector3(),velocity=new T.Vector3(),obj=new T.Object3D(),localWorld=new T.Matrix4(),mat=new T.Matrix4(),Y=new T.Vector3(0,1,0);
  const arr=v=>[v.x,v.y,v.z];
  return {
    mesh,
    update(dt,active){
      canRoot.updateWorldMatrix(true,true);scene.updateWorldMatrix(true,false);
      nozzle.getWorldPosition(p);direction.getWorldPosition(q);axis.subVectors(q,p).normalize();
      // V4 holes use local Blender +Y, i.e. glTF -Z, as the first basis axis.
      right.copy(localZ).negate().transformDirection(canRoot.matrixWorld);right.addScaledVector(axis,-right.dot(axis)).normalize();up.crossVectors(axis,right).normalize();
      const drops=sim.update(dt,{active,origin:arr(p),axis:arr(axis),right:arr(right),up:arr(up),floorAt:groundHeight});
      localWorld.copy(scene.matrixWorld).invert();let n=0;
      for(const d of drops)if(d.life>0){
        origin.fromArray(d.p);velocity.fromArray(d.v);obj.position.copy(origin);obj.quaternion.setFromUnitVectors(Y,velocity.clone().normalize());obj.scale.set(d.radius,Math.min(.018,.005+velocity.length()*.003),d.radius);obj.updateMatrix();mat.multiplyMatrices(localWorld,obj.matrix);mesh.setMatrixAt(n++,mat);
      }
      mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
    },
    reset(){sim.reset();mesh.count=0;},
    dispose(){mesh.removeFromParent();geometry.dispose();material.dispose();},
    get emitting(){return sim.emitting;}
  };
}
