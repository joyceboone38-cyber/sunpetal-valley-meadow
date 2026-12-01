import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/three-addons/utils/BufferGeometryUtils.js';

export function createBerryBush(){
  const bush=new T.Group();
  const leafShape=new T.SphereGeometry(1,10,7);
  const berryShape=new T.SphereGeometry(1,10,8);
  const foliage=[];
  const fruit=[];
  const point=new T.Vector3();
  const transform=new T.Matrix4();
  const orientation=new T.Quaternion();
  const rotation=new T.Euler();
  const stretch=new T.Vector3();

  function piece(target,shape,position,scale,color,tilt=[0,0,0]){
    const geometry=shape.clone();
    const attribute=geometry.getAttribute('position');
    const colors=new Float32Array(attribute.count*3);
    const tint=new T.Color(color);
    const shade=new T.Color();
    for(let i=0;i<attribute.count;i++){
      shade.copy(tint).multiplyScalar(.84+.16*(attribute.getY(i)+1)/2).toArray(colors,i*3);
    }
    geometry.setAttribute('color',new T.BufferAttribute(colors,3));
    orientation.setFromEuler(rotation.set(...tilt));
    transform.compose(point.set(...position),orientation,stretch.set(...scale));
    geometry.applyMatrix4(transform);
    target.push(geometry);
  }

  // The center masses establish the silhouette. Smaller leaves overlap their edges.
  const clusters=[
    [-.42,.31,.12,.40,.30,.39,'#3d6537'],
    [.39,.32,.13,.40,.30,.39,'#507b38'],
    [-.30,.35,-.31,.42,.30,.37,'#416c3a'],
    [.29,.38,-.29,.41,.33,.40,'#54833d'],
    [0,.52,.03,.46,.39,.42,'#608e43']
  ];
  for(const [x,y,z,sx,sy,sz,tint] of clusters){
    piece(foliage,leafShape,[x,y,z],[sx,sy,sz],tint);
  }
  const leafTones=['#4f823e','#699b4c','#568845','#7ba355','#396e3b'];
  for(let i=0;i<21;i++){
    const angle=i*2.39996;
    const high=i%3===0;
    const radius=high?.36:.61;
    const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius*.83;
    const y=high?.76:.36+.10*Math.sin(i*1.6);
    piece(foliage,leafShape,[x,y,z],[.19+(i%3)*.021,.080,.132],
      leafTones[i%leafTones.length],[.33*Math.sin(angle),-angle,.39*Math.cos(angle)]);
  }

  const bunches=[
    [-.43,.52,.47],[.41,.48,.48],[-.62,.43,-.16],[.62,.48,-.17],
    [-.24,.76,.33],[.26,.72,-.33],[.13,.83,.12],[-.34,.57,-.43]
  ];
  const berryTones=['#a73c4e','#c95158','#bf414d'];
  bunches.forEach(([x,y,z],i)=>{
    for(let n=0;n<3;n++){
      const angle=n*2.094+i;
      const size=.060+(i+n)%3*.007;
      piece(fruit,berryShape,[x+Math.cos(angle)*.056,y+(n===1?.045:0),z+Math.sin(angle)*.056],
        [size,size*.95,size],berryTones[(i+n)%3]);
    }
  });

  const leaves=new T.Mesh(mergeGeometries(foliage),new T.MeshStandardMaterial({
    vertexColors:true,roughness:.83
  }));
  const berries=new T.Mesh(mergeGeometries(fruit),new T.MeshStandardMaterial({
    vertexColors:true,roughness:.53
  }));
  leaves.name='Berry bush foliage';
  berries.name='Modeled berries';
  bush.add(leaves,berries);
  for(const geometry of [...foliage,...fruit,leafShape,berryShape])geometry.dispose();
  return bush;
}
