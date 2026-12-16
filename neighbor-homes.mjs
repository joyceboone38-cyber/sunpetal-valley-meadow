import * as T from './vendor/three.module.min.js';
import { usePathMaterial,worldUVs } from './reef-path-materials.js';

// Hub-local metres, x east / z south. Fronts face the North Loop, not the player pads.
export const NEIGHBOR_HOMES=[
  {id:'Rose_Mushroom',name:'Rose Mushroom Cottage',x:-28,z:-53,yaw:.08,scale:.87,
    walls:[[-2.65,2.65,-2.39,2.34],[-4.73,-2.46,-1.45,1.43]],
    path:[[0,3.55],[-.10,6],[-.13,9.25]]},
  {id:'Moss_Hollow',name:'Moss Hollow Cottage',x:-41.5,z:-43.0,yaw:1.36,scale:.82,
    walls:[[-3.0,3.0,-3.04,2.99]],path:[[0,3.88],[.42,6],[1.24,12.0]]},
  {id:'Lakeside_Cottage',name:'Lakeside Cottage',x:30.2,z:-53.0,yaw:-.20,scale:.92,
    walls:[[-2.44,2.44,-2.30,2.49]],path:[[0,3.91],[.15,6],[.15,11.65]]},
  {id:'Lilac_Tower',name:'Lilac Tower Cottage',x:41.8,z:-41.0,yaw:-1.26,scale:.70,
    walls:[[-2.92,2.92,-2.55,2.34]],path:[[0,3.54],[.08,6],[-.46,11.30]]}
];

const active=new WeakSet();
export const neighborsReady=scene=>!!scene&&active.has(scene);
export function neighborSolids(frame){
  return NEIGHBOR_HOMES.flatMap(h=>h.walls.map(([x0,x1,z0,z1])=>({
    id:h.id,x:frame.x+h.x,z:frame.z+h.z,c:Math.cos(h.yaw),s:Math.sin(h.yaw),
    x0:x0*h.scale,x1:x1*h.scale,z0:z0*h.scale,z1:z1*h.scale,top:2.9
  })));
}
export function neighborPoint(h,x,z){
  const c=Math.cos(h.yaw),s=Math.sin(h.yaw);
  return [h.x+(x*c+z*s)*h.scale,h.z+(-x*s+z*c)*h.scale];
}
function buildWalks(height){
  const position=[],index=[];
  for(const h of NEIGHBOR_HOMES){
    const points=h.path.map(([x,z])=>{const p=neighborPoint(h,x,z);return new T.Vector3(p[0],0,p[1]);});
    const curve=new T.CatmullRomCurve3(points),n=Math.ceil(curve.getLength()/.27);
    const edge=position.length/3;
    for(let i=0;i<=n;i++){
      const t=i/n,p=curve.getPointAt(t),v=curve.getTangentAt(t);
      const w=.76+.12*Math.sin(t*Math.PI)+.32*t*t*t;
      for(const sign of [-1,0,1]){
        const x=p.x+v.z*w*sign,z=p.z-v.x*w*sign;
        // Lower the final samples under existing paving rather than layering competing surfaces.
        const y=height(x,z)+.037-.063*Math.pow(t,12);
        position.push(x,y,z);
      }
      if(i){const a=edge+(i-1)*3;for(let k=a;k<a+2;k++)index.push(k,k+3,k+1,k+1,k+3,k+4);}
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));geometry.setIndex(index);
  geometry.computeVertexNormals();worldUVs(geometry);
  const material=new T.MeshStandardMaterial({color:'#d4b991',roughness:.86,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  usePathMaterial(material,'sandstone');
  const mesh=new T.Mesh(geometry,material);mesh.name='Cottage paths to the North Loop';mesh.receiveShadow=true;return mesh;
}

function footingGeometry(h,y,height){
  const position=[],index=[];
  for(const [x0,x1,z0,z1] of h.walls){
    const corners=[[x0+.05,z0+.05],[x1-.05,z0+.05],[x1-.05,z1-.05],[x0+.05,z1-.05]];
    for(let k=0;k<4;k++){
      const [ax,az]=corners[k],[bx,bz]=corners[(k+1)%4],steps=Math.ceil(Math.hypot(bx-ax,bz-az)/.45);
      const start=position.length/3;
      for(let i=0;i<=steps;i++){
        const p=neighborPoint(h,ax+(bx-ax)*i/steps,az+(bz-az)*i/steps);
        const top=y+.065,base=Math.min(top-.01,height(...p)-.05);
        position.push(p[0],base,p[1],p[0],top,p[1]);
        if(i){const a=start+2*(i-1);index.push(a,a+1,a+2,a+1,a+3,a+2);}
      }
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setIndex(index);geo.computeVertexNormals();return geo;
}
export async function addNeighborHomes(scene,hub,load,height){
  const {scene:assets}=await load('./environment/homes/neighbors/Neighbors_North_Loop.glb');
  const root=new T.Group();root.name='North Loop Neighbor Cottages';
  const foundations=new T.MeshStandardMaterial({color:'#ac916f',roughness:.94,side:T.DoubleSide});
  for(const h of NEIGHBOR_HOMES){
    const source=assets.getObjectByName(h.id);
    if(!source)throw new Error('Missing North Loop cottage '+h.id);
    const home=new T.Group();home.add(source.clone(true));
    const front=neighborPoint(h,0,h.path[0][1]);
    const y=.47*height(h.x,h.z)+.53*height(...front);
    home.name=h.name;home.userData.cottageId=h.id;
    home.position.set(h.x,y,h.z);home.rotation.y=h.yaw;
    home.scale.setScalar(h.scale);
    home.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    const footing=new T.Mesh(footingGeometry(h,y,height),foundations);
    footing.name=h.name+' fitted foundation';footing.receiveShadow=true;
    root.add(footing,home);
  }
  root.add(buildWalks(height));
  hub.add(root);
  active.add(scene);
  return root;
}
