// One station near the southwest walk of Sunpetal Plaza. Imported from the
// original Sunflower Hearth V2, not a player-owned prop or save entity.
export function outdoorHearth(layout){
  const land=layout.travelLandings.home, x=land.x-6.5,z=land.z+1;
  return {x,z,scale:.74,hx:1.03,hz:.63,stand:{x:x-.23,z:z+1.2,space:'outdoor',precise:true}};
}
export const atOutdoorHearth=(p,s,r=2.35)=>p.space==='outdoor'&&Math.hypot(p.x-s.stand.x,p.z-s.stand.z)<r;
export function hearthBlocked(p,s){
  if(p.space!=='outdoor')return null;
  const dx=p.x-s.x,dz=p.z-s.z,hx=s.hx+.29,hz=s.hz+.29;
  if(Math.abs(dx)>=hx||Math.abs(dz)>=hz)return null;
  return hx-Math.abs(dx)<hz-Math.abs(dz)
    ?{x:s.x+Math.sign(dx||1)*hx,z:p.z,axis:'x'}
    :{x:p.x,z:s.z+Math.sign(dz||1)*hz,axis:'z'};
}

export function buildOutdoorHearth(T,scene,site,floorAt,load){
  const holder=new T.Group();
  holder.name='Sunflower Hearth · Outdoor Kitchen';
  holder.scale.setScalar(site.scale);
  holder.position.set(site.x,0,site.z);
  holder.visible=false;
  scene.add(holder);
  let dead=false,model=null,mixer=null,fire=null,pan=null,pot=null,lid=null;
  let lidRest=0,wasLit=false;
  const flameCenter=new T.Vector3(),target=new T.Vector3(),aabb=new T.Box3();
  const ready=load('./environment/cooking/Sunflower_Hearth.glb').then(g=>{
    if(dead)return false;
    model=g.scene;
    holder.add(model);
    const clip=g.animations?.find(x=>x.name==='Hearth_Fire_Loop');
    fire=model.getObjectByName('VFX_Fire_And_Embers');
    pan=model.getObjectByName('Optional_Skillet');
    pot=model.getObjectByName('Optional_Stockpot');
    lid=model.getObjectByName('Optional_Stockpot_Lid');
    if(pan)pan.position.x+=.45;
    if(lid)lidRest=lid.position.y;
    for(const obj of [fire,pan,pot,lid])if(obj)obj.visible=false;
    model.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=!o.material?.emissive?.getHex();}});
    if(clip){mixer=new T.AnimationMixer(model);mixer.clipAction(clip).play();}
    return true;
  }).catch(e=>{console.warn('Outdoor hearth did not load',e);return false;});
  function update(outside,lit,method,time,dt,reduceMotion){
    holder.visible=Boolean(outside&&model);
    if(!holder.visible)return;
    holder.position.y=floorAt(site.x,site.z)+.014;
    const usePan=lit&&method==='pan',usePot=lit&&(method==='pot'||method==='kettle');
    if(pan)pan.visible=usePan;
    if(pot)pot.visible=usePot;
    if(lid){lid.visible=usePot;lid.position.y=lidRest+(usePot&&!reduceMotion?Math.max(0,Math.sin(time*3.1))*.035:0);}
    if(fire)fire.visible=lit&&method!=='board';
    if(lit&&!wasLit)mixer?.setTime(0);
    if(lit&&!reduceMotion)mixer?.update(Math.min(.1,Math.max(0,dt)));
    wasLit=lit;
  }
  function hit(ray){
    if(!holder.visible)return false;
    const y=holder.position.y;
    aabb.min.set(site.x-site.hx,y,site.z-site.hz);
    aabb.max.set(site.x+site.hx,y+1.72,site.z+site.hz);
    return !!ray.intersectBox(aabb,target);
  }
  function effect(method){
    flameCenter.set(site.x-.18,holder.position.y+(method==='oven'?.56:1.22),site.z+.27);
    return flameCenter;
  }
  return {ready,hit,effect,update,get loaded(){return Boolean(model);},dispose(){dead=true;mixer?.stopAllAction();holder.removeFromParent();}};
}
