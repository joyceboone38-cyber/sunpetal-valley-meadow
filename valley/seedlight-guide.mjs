// User-approved Seedlight GLB: authored hover/blink/wave/sprout loop, not the old Luma fox.
export async function createSeedlight({T,scene,loader}){
 const gltf=await loader.loadAsync('./characters/guide/Seedlight.glb'),model=gltf.scene;
 model.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(model),height=bounds.max.y-bounds.min.y,center=bounds.getCenter(new T.Vector3());
 if(!Number.isFinite(height)||height<.1)throw Error('Seedlight model bounds invalid');
 const pivot=new T.Group();pivot.name='Seedlight • tutorial guide';
 model.position.set(-center.x,-bounds.min.y,-center.z);pivot.add(model);pivot.scale.setScalar(.60/height);
 const anchor=new T.Group();anchor.name='Seedlight companion';anchor.add(pivot);scene.add(anchor);anchor.visible=false;
 const mixer=new T.AnimationMixer(model);const clip=gltf.animations[0];if(clip)mixer.clipAction(clip).play();
 const glow=new T.PointLight('#ffd46c',.8,2.2,2);glow.position.y=.36;anchor.add(glow);
 let previous=false;
 function update(dt,actor,camera,show){
  anchor.visible=!!actor&&!!show;if(!anchor.visible){previous=false;return;}
  // Keep the guide just in front and to the side of the player, at a fixed hover height.
  const heading=actor.rotation.y,dx=Math.cos(heading)*.95+Math.sin(heading)*1.05,dz=-Math.sin(heading)*.95+Math.cos(heading)*1.05;
  const target=new T.Vector3(actor.position.x+dx,actor.position.y+.44,actor.position.z+dz);
  if(!previous||anchor.position.distanceTo(target)>5)anchor.position.copy(target);
  else anchor.position.lerp(target,1-Math.exp(-Math.max(.001,dt)*8));
  previous=true;if(camera)anchor.rotation.y=Math.atan2(camera.position.x-anchor.position.x,camera.position.z-anchor.position.z);
  mixer.update(Math.min(.08,Math.max(0,dt)));
 }
 return {anchor,update,clipDuration:clip?.duration??0};
}
