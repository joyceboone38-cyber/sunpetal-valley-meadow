import {sitesInWorld,standFor,worldAnchor,worldBlocked} from './biome-cookout-data.mjs';

// Gzip transport is lossless: the original approved GLBs are recovered byte-for-byte.
// Keep only nearby models resident; loaded resources are owned and disposed here.
let loaderPromise;
async function loadGzip(path,signal){
  const r=await fetch(new URL(path,document.baseURI),{signal});if(!r.ok)throw new Error('Cookout fetch: '+r.status);
  if(typeof DecompressionStream!=='function')throw new Error('This browser does not support gzip model decoding.');
  const b=await r.arrayBuffer(),glb=new Uint8Array(b);
  const raw=(glb[0]===0x67&&glb[1]===0x6c)?b:await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  loaderPromise??=import('./vendor/three-addons/loaders/GLTFLoader.js').then(({GLTFLoader})=>new GLTFLoader());
  return (await loaderPromise).parseAsync(raw,'');
}
const namedMeshResourceDispose=root=>{
  const resources=new Set();root?.traverse(o=>{if(!o.isMesh)return;resources.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){resources.add(m);for(const v of Object.values(m))if(v?.isTexture)resources.add(v);}});
  for(const r of resources)r.dispose?.();
};
const lanternNames={forest:['Forest_Leaf_Lantern'],marsh:['Marsh_Lantern_Left','Marsh_Lantern_Right'],lakeside:['Lakeside_Ground_Lantern'],snow:['Snow_Lantern_Glow_Left','Snow_Lantern_Glow_Right']};
export function createBiomeCookouts(T,scene,frame,{enabled=true,load=loadGzip,loadRadius=46,unloadRadius=71}={}){
  const sites=enabled?sitesInWorld(frame):[],records=new Map(sites.map(s=>[s.id,{s,model:null,pending:null,retryAt:0}]));
  let disposed=false;
  const clearRecord=r=>{
    r.cancel?.abort();r.cancel=null;r.pending=null;
    if(!r.model)return;
    r.mixer?.stopAllAction();r.mixer?.uncacheRoot(r.model);
    r.holder.removeFromParent();namedMeshResourceDispose(r.model);r.model=null;r.holder=null;r.mixer=null;r.lights=[];r.actions={};
  };
  async function ensure(r){
    if(r.model||r.pending||disposed||Date.now()<r.retryAt)return;
    const token=new AbortController();r.cancel=token;r.pending=token;
    try{
      const g=await load('./environment/cooking/biomes/'+r.s.asset,token.signal);
      if(disposed||token.signal.aborted||r.pending!==token){namedMeshResourceDispose(g.scene);return;}
      const holder=new T.Group();holder.name=r.s.label;holder.position.set(r.s.x,r.s.padY,r.s.z);holder.add(g.scene);scene.add(holder);
      r.model=g.scene;r.holder=holder;r.mixer=new T.AnimationMixer(g.scene);r.actions={};
      const node=name=>name?g.scene.getObjectByName(name):null;
      r.burner=node(r.s.burner);r.hearth=node(r.s.hearth);r.canopy=node(r.s.canopy);
      for(const o of [r.burner,r.hearth])if(o)o.visible=false;
      const action=(name,loop)=>{
        const clip=g.animations.find(c=>c.name===name);if(!clip)return null;
        const a=r.mixer.clipAction(clip);a.setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1);a.clampWhenFinished=!loop;return a;
      };
      r.actions.burner=action(r.s.burnerClip,true);r.actions.hearth=action(r.s.hearthClip,true);r.actions.oven=action(r.s.ovenClip,false);
      if(r.actions.oven){r.actions.oven.play();r.actions.oven.paused=true;r.actions.oven.time=0;}
      r.ovenTime=0;r.on=false;r.lights=[];
      g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
      holder.updateMatrixWorld(true);
      for(const name of lanternNames[r.s.id]||[]){
        const n=node(name);if(!n)continue;const p=new T.Box3().setFromObject(n).getCenter(new T.Vector3());holder.worldToLocal(p);
        const l=new T.PointLight(0xffb56b,0,4.2,2);l.position.copy(p);holder.add(l);r.lights.push(l);
      }
    }catch(e){if(!token.signal.aborted){console.warn(r.s.label+' load failed',e);clearRecord(r);r.retryAt=Date.now()+20000;}}
    finally{if(r.pending===token){r.pending=null;r.cancel=null;}}
  }
  function update(player,dt,{activeId,lit=false,method,peerId=null,peerMethod=null,night=0,reduce=false}={}){
    if(disposed)return;
    for(const r of records.values()){
      const outside=player.space==='outdoor',d=Math.hypot(player.x-r.s.x,player.z-r.s.z),own=outside&&r.s.id===activeId&&lit,remote=outside&&r.s.id===peerId,active=own||remote,mode=own?method:peerMethod;
      if(outside&&d<loadRadius)ensure(r);
      if(!outside||d>unloadRadius){clearRecord(r);continue;}
      if(!r.model)continue;
      r.holder.visible=outside;
      if(active!==r.on){
        for(const name of ['burner','hearth']){const a=r.actions[name];if(active)a?.reset().play();else a?.stop();}
        r.on=active;
      }
      if(r.burner)r.burner.visible=active&&mode!=='board'&&mode!=='oven';
      if(r.hearth)r.hearth.visible=active;
      if(r.canopy)r.canopy.visible=!own; // cutaway avoids hiding the player or stove during cooking
      const oven=r.actions.oven;if(oven){const wanted=active&&(mode==='oven'||mode==='grill')?oven.getClip().duration:0;
        r.ovenTime+=Math.sign(wanted-r.ovenTime)*Math.min(Math.abs(wanted-r.ovenTime),reduce?Infinity:dt*1.2);
        oven.enabled=true;oven.paused=true;oven.time=r.ovenTime;}
      r.mixer.update(reduce?0:Math.min(.10,dt));
      for(const l of r.lights)l.intensity=night*9;
    }
  }
  const get=id=>records.get(id)?.model?records.get(id).s:null;
  const nearby=(player,reservedSeat)=>{
    if(player.space!=='outdoor')return null;
    let best=null;
    for(const {s,model} of records.values()){
      if(!model)continue;const a=standFor(s),d=Math.hypot(player.x-a.x,player.z-a.z);
      if(d<1.9&&(!best||d<best.d))best={s,d,kind:'cook'};
      for(const seat of s.seats){
        if(reservedSeat===s.id+':'+seat.name)continue;
        const approachDistance=Math.hypot(player.x-(s.x+seat.approach[0]),player.z-(s.z+seat.approach[2]));
        const d=approachDistance+.08*Math.hypot(player.x-s.x-seat.position[0],player.z-s.z-seat.position[2]);
        if(approachDistance<1.25&&(!best||d<best.d))best={s,d,kind:'seat',seat};
      }
    }
    return best;
  };
  const hit=(ray,player)=>{
    if(player.space!=='outdoor')return null;let best=null;
    for(const r of records.values()){
      if(!r.model||Math.hypot(player.x-r.s.x,player.z-r.s.z)>12)continue;
      const s=r.s,[lo,hi]=s.stoveBounds,box=new T.Box3(new T.Vector3(s.x+lo[0],s.padY+lo[1],s.z+lo[2]),new T.Vector3(s.x+hi[0],s.padY+hi[1],s.z+hi[2]));
      const p=ray.intersectBox(box,new T.Vector3());if(p){const d=p.distanceTo(ray.origin);if(!best||d<best.d)best={s,d,kind:'cook'};}
    }
    return best;
  };
  return {sites,get,nearby,hit,update,blocked:(x,z,margin=.23)=>Array.from(records.values()).some(r=>r.model&&worldBlocked(r.s,x,z,margin)),
    closestDistance:p=>Math.min(Infinity,...sites.map(s=>Math.hypot(p.x-s.x,p.z-s.z))),
    dispose(){disposed=true;for(const r of records.values())clearRecord(r);}
  };
}
