// Sunpetal Winter Festival V4: the new event area west of Joyce's hub, replacing the old one. The Solstice Tree plaza
// (tree at -100,58, plaza radius 11 m), the Sunpetal Market stalls with the crackling hearth, 45 snowy firs, three snow
// friends and the skating pond at (-122,22). Same season as the market: December 1 until Lunar New Year.
// The district model is in seabed-local metres (x east, z south) and sits at the seabed frame with no turn.
// A paved walk in her hub's ivory paving joins the festival plaza to the hub's south loop road.
import * as T from './vendor/three.module.min.js';
import { marketOpen } from './market.js';
import { worldUVs } from './reef-path-materials.js';
import { HUB } from './hub-layout.js';
import { FESTIVAL_OFFSET as OFF, onFestivalPond } from './world-terrain.js';
export { onFestivalPond };

export const festivalOn=(now=new Date())=>marketOpen(now);
// The V4 district was built around the tree at (-100,58); on the biome map it sits on the mountain plateau (FESTIVAL_OFFSET).
export const FESTIVAL_TREE={x:-100+OFF.x,z:58+OFF.z};
// From the west end of the south loop road (-34,46) out of the hub's west side to the edge of the festival plaza.
const WALK=[[-34,46],[-40,46.6],[-58,47.2],[-76,47.6],[-83,49.8],[-90.2,53.1]];
const WALK_WIDTH=2.7;

const fir=(x,z,s)=>[x,z,.45*s];
// Round blockers [x,z,r]: the Solstice Tree, the firs (from placements.json) and the snow friends.
let circles=null;
export function festivalCircles(){
  if(circles)return circles;
  circles=[[FESTIVAL_TREE.x,FESTIVAL_TREE.z,4.0],...[[-90,67],[-104,77],[-94,45]].map(([x,z])=>[x+OFF.x,z+OFF.z,.6])];
  return circles;
}
export function addFirs(list){for(const [x,z,s] of list)festivalCircles().push(fir(x+OFF.x,z+OFF.z,s));}

function walkRibbon(frame,floorAt,material){
  const pos=[],idx=[];const pts=[];
  for(let i=0;i<WALK.length-1;i++){const [ax,az]=WALK[i],[bx,bz]=WALK[i+1],n=Math.ceil(Math.hypot(bx-ax,bz-az)/.5);for(let k=0;k<n;k++)pts.push([ax+(bx-ax)*k/n,az+(bz-az)*k/n]);}
  pts.push(WALK[WALK.length-1]);
  pts.forEach(([x,z],i)=>{
    const [px,pz]=pts[Math.max(0,i-1)],[nx,nz]=pts[Math.min(pts.length-1,i+1)];
    let dx=nx-px,dz=nz-pz;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
    for(const s of [-1,-.5,0,.5,1]){const wx=frame.x+x-dz*s*WALK_WIDTH/2,wz=frame.z+z+dx*s*WALK_WIDTH/2;pos.push(wx,floorAt(wx,wz)+(x<HUB.x0?.08:.03),wz); /* a touch higher where it crosses the snow */}
    if(i)for(let j=0;j<4;j++){const a=(i-1)*5+j,b=i*5+j;idx.push(a,b,a+1,a+1,b,b+1);}
  });
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  worldUVs(g,2);   // her 2 m paving tile
  const m=new T.Mesh(g,material);m.name='Festival walk';m.receiveShadow=true;return m;
}

export function loadFestival(scene,frame,load,floorAt,worldReady,onReady=null){
  if(!festivalOn())return null;
  const root=new T.Group();root.name='Sunpetal Winter Festival';scene.add(root);
  let mixer=null;
  Promise.resolve(worldReady).then(()=>load('./environment/festival/Winter-District.glb')).then(gltf=>{
    const d=gltf.scene;d.position.set(frame.x+OFF.x,OFF.y,frame.z+OFF.z);root.add(d);d.updateMatrixWorld(true);
    d.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=!/Terrain/.test(o.name);}});
    // Her snow ground was shaped to the old map's ground; the game's ground differs by a few centimetres (and eases into
    // the hub near it), so grass showed through. Every snow vertex is refitted to today's ground plus 5 cm,
    // except around the skating pond (ellipse at -122,22, radii 11 x 22), which keeps her shaping and the ice.
    const snow=d.getObjectByName('Terrain_preview');
    if(snow){
      const p=snow.geometry.attributes.position,v=new T.Vector3();
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i);
        if(((v.x+122)/11)**2+((v.z-22)/22)**2<1.35)continue;
        p.setY(i,floorAt(frame.x+OFF.x+v.x,frame.z+OFF.z+v.z)+.05-OFF.y);
      }
      p.needsUpdate=true;snow.geometry.computeVertexNormals();snow.geometry.computeBoundingSphere();
    }
    const firs=[];d.traverse(o=>{if(/^Fir/.test(o.name)&&o.parent===d)firs.push([o.position.x,o.position.z,o.scale.x]);});
    addFirs(firs);onReady?.(d);
    if(gltf.animations?.length){mixer=new T.AnimationMixer(d);for(const c of gltf.animations)mixer.clipAction(c).play();}
  }).catch(e=>console.warn('winter festival',e));
  // the old paved walk is replaced by the biome map's dirt path up the mountain
  return {root,update(dt){mixer?.update(dt);}};
}
