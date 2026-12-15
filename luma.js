// Luma, the village guide: a little fox-eared fairy with petal wings who floats beside you and teaches the tutorial.
// Model: environment/characters/luma/Luma.glb (its own clip flaps the wings and bobs her).
// Same interface as the old pufferfish guide: {creature, animate, emote}, so the scene needs no other changes.
import * as T from './vendor/three.module.min.js';
import { createMood } from './reef-motion.js';
import { loadReefModel } from './reef-model-loader.js';

// The model is 1.05 m tall; she should read as a small companion next to the player, about a third of her height.
export const LUMA_HEIGHT=.6;

export function buildLuma() {
  const creature=new T.Group();
  creature.name='Luma';
  const mood=createMood();
  const mantle=new T.Group();creature.add(mantle);   // mood squash, sway and tilt go here, the clip plays inside
  let mixer=null,model=null;

  loadReefModel('./environment/characters/luma/Luma.glb').then(gltf=>{
    model=gltf.scene;
    const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3()),centre=box.getCenter(new T.Vector3());
    const k=LUMA_HEIGHT/size.y;
    model.scale.setScalar(k);
    model.position.set(-centre.x*k,-centre.y*k,-centre.z*k);   // her middle sits where the old guide's body was
    model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;}});
    mantle.add(model);
    if(gltf.animations.length){mixer=new T.AnimationMixer(model);mixer.clipAction(gltf.animations[0]).play();}
  }).catch(error=>console.error('Luma model',error));

  const light=new T.PointLight('#ffd0e6',2.2,4,2);light.position.set(0,-.35,-.2);   // glows on the ground and around her, not in her face
 creature.add(light);
  const baseLight=light.intensity;
  let last=null;

  function animate(time,travel,context={}) {
    const dt=last===null?0:Math.min(.1,Math.max(0,time-last));last=time;
    const {beat,excite,sleepy,curious,spin}=mood.step(time,{travel,speed:context.speed,dist:context.dist});
    // wings flap faster while she travels, slow and lazy when she gets sleepy
    if(mixer)mixer.update(dt*(travel?1.6:1)*(1-sleepy*.55));
    const puff=1+beat*.03+excite*.12-sleepy*.04;
    mantle.scale.set(puff,puff*(1-sleepy*.05),puff);
    mantle.rotation.y=Math.sin(spin)*.35;
    mantle.rotation.x=sleepy*.18;                       // a drowsy nod
    creature.rotation.z=Math.sin(time*1.4)*.06*(travel?1.7:1)+curious*.12;
    creature.position.y=0;
    light.intensity=baseLight*(1+excite*.6-sleepy*.45);
  }
  return {creature,animate,emote:name=>mood.emote(name)};
}
