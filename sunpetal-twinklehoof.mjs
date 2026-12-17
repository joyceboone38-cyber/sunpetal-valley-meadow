import {loadReefModel} from './reef-model-loader.js';
import {COOKOUTS,localBlocked} from './biome-cookout-data.mjs';

const asset='./environment/animals/Twinklehoof_Rigged_Blink.glb?v=1';
const site=COOKOUTS.find(s=>s.id==='forest');
const x=site.local[0]+4.60,z0=site.local[1]+2.95,z1=z0+.84;
const scale=.70, stride=.137*scale;
const loadRadius=29,showRadius=23,releaseRadius=45;
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

function releaseModel(root){
  const owned=new Set();
  root?.traverse(o=>{
    if(o.isSkinnedMesh&&o.skeleton)owned.add(o.skeleton);
    if(!o.isMesh)return;
    owned.add(o.geometry);
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      owned.add(m);
      for(const tex of Object.values(m))if(tex?.isTexture)owned.add(tex);
    }
  });
  for(const r of owned)r?.dispose?.();
}

/** One ambient, non-interactive fairy fawn; no changes to NPCs, quests, or save data. */
export function createTwinklehoof(T,scene,frame,{enabled=true,floorAt,treeBlocked=()=>false,load=loadReefModel}={}){
  if(!enabled)return {update(){},dispose(){}};
  let tracked=null,pending=null,disposed=false,retryAt=0,far=false;
  let heading=-2.36,z=z0,goal=z1,state='Idle',clock=0,stepStart=z0,stepGoal=z0,cooldown=0;
  const wx=frame.x+x;
  const clear=(a,b)=>{
    for(let i=0;i<=8;i++){
      const cz=a+(b-a)*i/8;
      if(localBlocked(site,x-site.local[0],cz-site.local[1],.43)||treeBlocked(x,cz,.55))return false;
    }
    return true;
  };
  const unload=()=>{
    pending=null;
    if(!tracked)return;
    const {root,model,mixer,puffs,shade}=tracked;
    mixer.stopAllAction();mixer.uncacheRoot(model);
    root.removeFromParent();releaseModel(model);
    puffs.geometry.dispose();puffs.material.dispose();
    shade.geometry.dispose();shade.material.map.dispose();shade.material.dispose();
    tracked=null;
  };
  function contactShadow(){
    const s=32,bytes=new Uint8Array(s*s*4);
    for(let i=0;i<s*s;i++){
      const a=Math.hypot(((i%s)+.5)/s*2-1,(Math.floor(i/s)+.5)/s*2-1);
      bytes.set([56,39,36,Math.round(93*Math.max(0,1-a)**1.75)],i*4);
    }
    const tex=new T.DataTexture(bytes,s,s,T.RGBAFormat);tex.needsUpdate=true;tex.magFilter=T.LinearFilter;
    const mesh=new T.Mesh(new T.PlaneGeometry(1.05,.82),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}));
    mesh.rotation.x=-Math.PI/2;mesh.position.y=.014;return mesh;
  }
  function petals(){
    const g=new T.IcosahedronGeometry(1,0);g.scale(.037,.017,.024);
    const m=new T.MeshBasicMaterial({color:'#ffd491',transparent:true,opacity:.78,depthWrite:false});
    const p=new T.InstancedMesh(g,m,7);p.frustumCulled=false;p.visible=false;return p;
  }
  const dummy=new T.Object3D();
  function play(name,fade=.16){
    const {actions}=tracked;
    if(state!==name){actions[state].fadeOut(fade);}
    const a=actions[name];a.reset();a.setEffectiveTimeScale(1);a.setEffectiveWeight(1);a.fadeIn(fade).play();
    state=name;clock=0;tracked.root.userData.motion=name;
  }
  async function ensure(){
    if(tracked||pending||disposed||Date.now()<retryAt)return;
    const token={};pending=token;
    let model=null,puffs=null,shade=null;
    try{
      const gltf=await load(asset);model=gltf.scene;
      if(disposed||far||pending!==token){releaseModel(model);return;}
      const clips=Object.fromEntries(gltf.animations.map(c=>[c.name,c]));
      if(!clips.Idle||!clips.Walk||!clips.Bound)throw new Error('Twinklehoof is missing an approved animation.');
      const root=new T.Group();root.name='Twinklehoof';root.visible=false;
      model.name='Twinklehoof model';model.scale.setScalar(scale);
      model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}if(o.isSkinnedMesh)o.frustumCulled=false;});
      shade=contactShadow();puffs=petals();root.add(shade,puffs,model);
      const mixer=new T.AnimationMixer(model);
      const actions={Idle:mixer.clipAction(clips.Idle),Walk:mixer.clipAction(clips.Walk),Bound:mixer.clipAction(clips.Bound)};
      actions.Bound.setLoop(T.LoopOnce,1);actions.Bound.clampWhenFinished=true;
      z=z0;goal=z1;heading=-2.36;cooldown=0;
      tracked={root,model,mixer,actions,puffs,shade};scene.add(root);
      play('Idle',.001);mixer.update(.001);
    }catch(e){
      if(!disposed&&pending===token){console.warn('Twinklehoof could not load:',e);retryAt=Date.now()+20000;}
      if(model&&!tracked)releaseModel(model);
    }finally{if(pending===token)pending=null;}
  }
  function update(player,dt,{reduce=false}={}){
    if(disposed)return;
    const d=Math.hypot(player.x-wx,player.z-(frame.z+z0));
    far=player.space!=='outdoor'||d>releaseRadius;
    if(far){unload();return;}
    if(d<loadRadius&&!tracked)ensure();
    if(!tracked)return;
    const {root,mixer,actions,puffs,shade}=tracked;
    root.visible=d<showRadius;
    if(!root.visible)return;
    const elapsed=Math.max(0,Math.min(dt,.07));
    if(!reduce){
      clock+=elapsed;cooldown=Math.max(0,cooldown-elapsed);
      const near=Math.hypot(player.x-wx,player.z-(frame.z+z));
      if(state!=='Bound'&&near<1.18&&cooldown<=0){
        const escape=player.z<z+frame.z?z1:z0;
        const dist=Math.abs(escape-z);
        if(dist>.19&&clear(z,escape)){stepStart=z;stepGoal=escape;cooldown=9;play('Bound');}
      }
      if(state==='Idle'&&clock>4.4&&near>1.5&&clear(z,goal))play('Walk');
      if(state==='Walk'){
        const dz=goal-z,sgn=Math.sign(dz);
        if(Math.abs(dz)<.009){goal=goal===z0?z1:z0;play('Idle');}
        else{
          const h=sgn>0?0:Math.PI;
          heading+=angleDelta(heading,h)*Math.min(1,elapsed*5.7);
          if(Math.abs(angleDelta(heading,h))<.33)z+=sgn*Math.min(Math.abs(dz),elapsed*stride);
        }
      }
      if(state==='Bound'){
        const q=Math.min(1,clock/actions.Bound.getClip().duration);
        const u=Math.max(0,Math.min(1,(q-.21)/.56));
        z=stepStart+(stepGoal-stepStart)*u*u*(3-2*u);
        heading+=angleDelta(heading,stepGoal>stepStart?0:Math.PI)*Math.min(1,elapsed*8);
        if(q>=1){goal=stepGoal===z0?z1:z0;play('Idle');}
      }
      mixer.update(elapsed);
    }
    root.position.set(wx,floorAt(wx,frame.z+z)+.024,frame.z+z);
    // glTF forward is +Z.
    root.rotation.y=heading;
    shade.position.z=-.095;
    puffs.visible=state==='Bound'&&!reduce&&clock>.24;
    if(puffs.visible){
      const k=Math.min(1,(clock-.24)/1.25);
      puffs.material.opacity=.74*(1-k);
      for(let i=0;i<puffs.count;i++){
        const a=i*2.39996,rad=.10+i*.045;
        dummy.position.set(Math.sin(a)*rad*(1+k),.30+.45*k+i*.052, -.15+Math.cos(a)*rad-k*.4);
        dummy.rotation.set(a,k*2+a, a+k*3);
        dummy.scale.setScalar(.7+(i%3)*.22);
        dummy.updateMatrix();puffs.setMatrixAt(i,dummy.matrix);
      }
      puffs.instanceMatrix.needsUpdate=true;
    }
  }
  return {update,dispose(){disposed=true;unload();}};
}
