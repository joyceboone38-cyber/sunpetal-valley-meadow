import * as T from './vendor/three.module.min.js';

const profiles={
  'Green_Leaf_Cottage.glb':[1.4606,1.2857,'#779b47'],
  'Pink_Mushroom_Cottage.glb':[1.1197,1.0964,'#c55576'],
  'Purple_Flower_Cottage.glb':[1.107,1.1216,'#8d58ae'],
  'Farmhouse.glb':[1.0288,1.2847,'#a65137'],
  'Rosewood_Boutique.glb':[1.1935,1.0647,'#884e75'],
  'Mosslight_Tavern.glb':[1.0,1.0,'#3f4f78'],
  'Market_Stall.glb':[1.0,.9,'#7a4a3a'],
  'violet-tower.glb':[.6317,.5855,'#8658aa'],
  'creek-bakery.glb':[1.0241,.9608,'#b5693e'],
  'teal-roof-cottage.glb':[1.0032,.8344,'#488379']
};

export function createSettlementStream(group,assets){
  const waiting=[];
  const materials=new Map();
  const walls=new T.MeshLambertMaterial({color:'#cab698'});
  const block=new T.BoxGeometry();
  const roof=new T.CylinderGeometry(0,.5,1,4);
  roof.rotateY(Math.PI/4);
  roof.scale(Math.SQRT2,1,Math.SQRT2);
  let active=0,playerX,playerZ;
  const direction=new T.Vector2();

  function loadNearby(){
    if(playerX===undefined)return;
    const ranked=waiting.filter(entry=>!entry.loading)
      .map(entry=>{
        const x=entry.holder.position.x-playerX,z=entry.holder.position.z-playerZ;
        return {entry,priority:Math.hypot(x,z)-Math.max(0,direction.x*x+direction.y*z)*.26};
      })
      .filter(({priority})=>priority<=72).sort((a,b)=>a.priority-b.priority);
    while(active<4&&ranked.length){
      const {entry}=ranked.shift();
      entry.loading=true;
      active++;
      assets.load('./environment/props/'+entry.file).then(({scene})=>{
        const model=scene.clone(true);
        const bounds=new T.Box3().setFromObject(model);
        const size=bounds.getSize(new T.Vector3());
        if(!(size.y>0))throw Error('Model has no height');
        const scale=entry.height/size.y;
        model.scale.setScalar(scale);
        model.position.set(-(bounds.min.x+bounds.max.x)*scale/2,-bounds.min.y*scale,-(bounds.min.z+bounds.max.z)*scale/2);
        entry.holder.add(model);
        entry.proxy?.removeFromParent();
        entry.holder.userData.detailLoaded=true;
        entry.onReady?.();
      }).catch(error=>console.warn('Settlement detail unavailable',entry.file,error))
        .finally(()=>{
          waiting.splice(waiting.indexOf(entry),1);
          active--;
          loadNearby();
        });
    }
  }

  function add(file,placement){
    const {x,z,y=0,yaw=0,height,name=file,onReady}=placement;
    const holder=new T.Group();
    holder.name=name;
    holder.position.set(x,y,z);
    holder.rotation.y=yaw;
    group.add(holder);
    const profile=profiles[file];
    let proxy;
    if(profile){
      const [width,depth,color]=profile;
      if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color}));
      proxy=new T.Group();
      const base=new T.Mesh(block,walls);
      base.scale.set(width*height*.86,height*.64,depth*height*.88);
      base.position.y=height*.32;
      const top=new T.Mesh(roof,materials.get(color));
      top.scale.set(width*height,.36*height,depth*height);
      top.position.y=height*.82;
      proxy.add(base,top);
      holder.add(proxy);
    }
    if(/^(Green_Leaf_Cottage|Pink_Mushroom_Cottage|Purple_Flower_Cottage|Farmhouse|teal-roof-cottage|violet-tower|tt-house)\.glb$/i.test(file)){
      holder.removeFromParent();
      return holder;
    }
    waiting.push({file,holder,proxy,height,onReady});
    return holder;
  }

  function update(worldX,worldZ){
    if(!Number.isFinite(worldX)||!Number.isFinite(worldZ))return;
    const x=worldX-group.position.x,z=worldZ-group.position.z;
    if(playerX!==undefined){
      const dx=x-playerX,dz=z-playerZ;
      if(Math.hypot(dx,dz)>.03)direction.set(dx,dz).normalize();
    }
    playerX=x;playerZ=z;
    loadNearby();
  }

  return {add,update};
}
