import * as T from './vendor/three.module.min.js';

// Hub-local metres, outside paved roads, marked lots, bridge approaches and the central garden.
export const BLOSSOMS=[
  {kind:'pink',x:-41.4,z:-26.8,yaw:.30,scale:1},
  {kind:'cream',x:-46.5,z:-16.8,yaw:-.86,scale:.95},
  {kind:'pink',x:-45.1,z:-5.1,yaw:1.77,scale:.91},
  {kind:'cream',x:38.7,z:-27.0,yaw:-.30,scale:1.02},
  {kind:'pink',x:46.5,z:-16.0,yaw:-1.00,scale:.96},
  {kind:'cream',x:45.8,z:-4.6,yaw:.92,scale:.90},
];
const kinds={
  pink:'petal-pink-v2.glb',
  cream:'cream-blossom-v2.glb'
};
const active=new WeakMap();
export function blossomBlock(scene,x,z){
  const trees=scene&&active.get(scene);
  if(!trees)return null;
  for(const t of trees){
    const dx=x-t.x,dz=z-t.z,r=t.r;
    if(dx*dx+dz*dz>=r*r)continue;
    const d=Math.hypot(dx,dz);
    return d>1e-6?{x:t.x+dx*r/d,z:t.z+dz*r/d}:{x:t.x+r,z:t.z};
  }
  return null;
}

export async function addBlossomTrees(scene,hub,load,height){
  const root=new T.Group();root.name='Sunpetal Orchard Blossoms';
  const loaded=await Promise.all(Object.entries(kinds).map(async ([kind,file])=>{
    const model=await load('./environment/orchard/'+file);
    return [kind,model.scene];
  }));
  for(const [kind,template] of loaded){
    const placements=BLOSSOMS.filter(p=>p.kind===kind);
    const datum=new T.Object3D();
    template.updateMatrixWorld(true);
    template.traverse(src=>{
      if(!src.isMesh)return;
      const mesh=new T.InstancedMesh(src.geometry,src.material,placements.length);
      mesh.name='Orchard '+kind+' '+src.name;
      mesh.receiveShadow=true;
      // Keep the same mobile shadow budget as other small orchard scenery.
      mesh.castShadow=false;
      placements.forEach((t,i)=>{
        datum.position.set(t.x,height(t.x,t.z)-.035,t.z);
        datum.rotation.y=t.yaw;
        datum.scale.setScalar(t.scale);
        datum.updateMatrix();
        mesh.setMatrixAt(i,new T.Matrix4().multiplyMatrices(datum.matrix,src.matrixWorld));
      });
      mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingSphere();
      root.add(mesh);
    });
  }
  if(!root.children.length)return;
  hub.add(root);
  active.set(scene,BLOSSOMS.map(t=>({x:t.x+hub.position.x,z:t.z+hub.position.z,r:t.scale*.53+.30})));
  return root;
}
