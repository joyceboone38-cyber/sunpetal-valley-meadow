// Dirt roads and paths everywhere, a cobblestone plaza at the hub. Dirt is a soft ribbon laid on the ground
// (feathered edges, no stones), the plaza is a mortar floor with thousands of instanced cobbles.
import {worldPlan} from './reef-world-plan.js';
import {HOUSE_DOOR_Z} from './reef-house-kit.js';
import {villageLane,villageBuildings,seabedSolids} from './reef-seabed-layout.js';
import {blockedByWater,bridgeTopAt,waterY,nearWater} from './reef-world-water.js';
import {inPark} from './reef-park-plan.js';
import {inKitchen} from './reef-kitchen-plan.js';

export const PLAZA={x:-8,z:4,rx:17,rz:13};
const OLD_PLAZA=false;
const ringR=worldPlan.ring.radius;
const toRing=(x,z)=>{const d=Math.hypot(x,z)||1;return [x/d*ringR,z/d*ringR];};
export const ROUTES=[
  {pts:villageLane.map(([x,z])=>[x,z]),half:1.9},
  {pts:[[0,50],[0,66],[0,92],[0,126]],half:1.5},
  {pts:[[0,-46],[0,-66],[0,-90]],half:1.5},
  {pts:[[-46.8,4.4],[-50,4],[-66,0],[-86,2],[-100,10],[-108,30],[-112,52]],half:1.5},
  {pts:[[46.3,4.6],[52,3],[66,0],[90,2],[110,4]],half:1.5},
  ...villageBuildings.map(b=>{const toward=Math.sign(Math.cos(b.yaw))||1,door=[b.x,b.z+toward*HOUSE_DOOR_Z];return {pts:[toRing(door[0],door[1]),door],half:.55};})
];
const segDist=(x,z,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-(ax+dx*t),z-(az+dz*t));};
// How far inside a path the point is: 1 on the dirt, 0 beyond the feathered edge.
export function pathWeight(x,z){
  let w=0;
  for(const r of ROUTES){
    for(let i=0;i<r.pts.length-1;i++){
      const d=segDist(x,z,r.pts[i][0],r.pts[i][1],r.pts[i+1][0],r.pts[i+1][1]);
      if(d<r.half+.7)w=Math.max(w,Math.min(1,(r.half+.7-d)/.7));
    }
  }
  return w;
}
export function plazaWeight(x,z){
  const q=Math.hypot((x-PLAZA.x)/PLAZA.rx,(z-PLAZA.z)/PLAZA.rz);
  return Math.max(0,Math.min(1,(1.0-q)/.1));
}
// A house with its porch, wing and tower: a box 9 wide, reaching 3.6 behind and 5 in front of its centre.
export function nearHouse(x,z,pad=0){
  for(const b of villageBuildings){
    const f=Math.sign(Math.cos(b.yaw))||1,dx=Math.abs(x-b.x),dz=(z-b.z)*f;
    if(dx<4.6+pad&&dz>-3.8-pad&&dz<5+pad)return true;
  }
  return false;
}
export const onPathOrPlaza=(x,z,margin=0)=>nearHouse(x,z,margin)||inPark(x,z,margin)||inKitchen(x,z,margin)||plazaWeight(x,z)>0||pathWeight(x,z)>0||(margin>0&&(plazaWeight(x+margin,z)>0||plazaWeight(x-margin,z)>0||plazaWeight(x,z+margin)>0||plazaWeight(x,z-margin)>0));

const rng=seed=>{let s=seed>>>0;return()=>((s=Math.imul(s^s>>>15,2246822519)+1013904223>>>0)/4294967296);};
// Dirt runs over low meadow and down stream banks right to a bridge end; it only stops at open water and under a bridge.
const dirtOk=(x,z,gh)=>!blockedByWater(x,z)&&bridgeTopAt(x,z)===null&&!(nearWater(x,z,.8)&&gh(x,z)<waterY+.3);
const dry=(x,z,gh)=>!blockedByWater(x,z)&&bridgeTopAt(x,z)===null&&gh(x,z)>waterY+.06;

import {usePathMaterial,worldUVs} from './reef-path-materials.js';
export function buildPaths(T,group,groundHeight){
  const root=new T.Group();root.name='Dirt paths and plaza cobbles';group.add(root);
  const rand=rng(77);
  const dirtA=new T.Color('#ad8a60'),dirtB=new T.Color('#98764f'),tmp=new T.Color();
  // dirt ribbons
  const pos=[],col=[],idx=[];
  const cols=7;
  for(const r of ROUTES){
    const pts=[];
    for(let i=0;i<r.pts.length-1;i++){
      const [ax,az]=r.pts[i],[bx,bz]=r.pts[i+1],len=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(len/.8));
      for(let k=0;k<n;k++)pts.push([ax+(bx-ax)*k/n,az+(bz-az)*k/n,(bx-ax)/len,(bz-az)/len]);
    }
    const last=r.pts[r.pts.length-1],pl=r.pts[r.pts.length-2],ll=Math.hypot(last[0]-pl[0],last[1]-pl[1])||1;
    pts.push([last[0],last[1],(last[0]-pl[0])/ll,(last[1]-pl[1])/ll]);
    const base=pos.length/3;
    pts.forEach(([x,z,tx,tz],i)=>{
      const nx=-tz,nz=tx;
      for(let c=0;c<cols;c++){
        const u=c/(cols-1)*2-1,off=u*(r.half+.55);
        const px=x+nx*off,pz=z+nz*off,wob=(Math.sin(px*.9+pz*.7)+Math.sin(px*.31-pz*.53))*.04;
        const gh=groundHeight(px,pz);
        pos.push(px,gh+.06,pz);
        const edge=Math.abs(u)*(r.half+.55);
        const a=edge<r.half-.1?1:Math.max(0,1-(edge-(r.half-.1))/.65);
        tmp.copy(dirtA).lerp(dirtB,Math.min(1,Math.max(0,.5+(Math.sin(px*1.7)+Math.sin(pz*1.3+px*.4))*.25)));
        col.push(tmp.r,tmp.g,tmp.b,dirtOk(px,pz,groundHeight)?a:0);
      }
    });
    for(let i=0;i<pts.length-1;i++)for(let c=0;c<cols-1;c++){
      const a=base+i*cols+c,b=a+1,d=a+cols,e=d+1;
      idx.push(a,d,b,b,d,e);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,4));
  geo.setIndex(idx);geo.computeVertexNormals();
  const dirtMat=new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,roughness:1,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  // Joyce's Residential Sand on the dirt lanes (feathered edges kept)
  worldUVs(geo);usePathMaterial(dirtMat,'sand');
  const dirt=new T.Mesh(geo,dirtMat);dirt.name='Dirt ribbons';dirt.receiveShadow=true;dirt.renderOrder=1;root.add(dirt);

  // The old plaza floor and its cobbles were retired when the town kit took over the centre, so they are not built at all
  // (building them and hiding them later only slowed the load).
  if(!OLD_PLAZA)return root;
  // plaza mortar floor: a polar ellipse with a feathered rim
  const rings=8,segs=72,ppos=[],pcol=[],pidx=[];
  const mortarA=new T.Color('#a49a88'),mortarB=new T.Color('#c0b39c'),mortar=new T.Color();
  mortar.copy(mortarA);ppos.push(PLAZA.x,groundHeight(PLAZA.x,PLAZA.z)+.06,PLAZA.z);pcol.push(mortar.r,mortar.g,mortar.b,1);
  for(let r=1;r<=rings;r++){
    const q=r/rings*1.04;
    for(let s=0;s<segs;s++){
      const a=s/segs*Math.PI*2,x=PLAZA.x+Math.cos(a)*PLAZA.rx*q,z=PLAZA.z+Math.sin(a)*PLAZA.rz*q;
      ppos.push(x,groundHeight(x,z)+.06,z);
      mortar.copy(mortarA).lerp(mortarB,Math.min(1,Math.max(0,.5+(Math.sin(x*.6)+Math.sin(z*.8+x*.3))*.3)));
      pcol.push(mortar.r,mortar.g,mortar.b,(q<=.97?1:Math.max(0,1-(q-.97)/.07))*(dry(x,z,groundHeight)?1:0));
    }
  }
  for(let s=0;s<segs;s++)pidx.push(0,1+s,1+(s+1)%segs);
  for(let r=1;r<rings;r++)for(let s=0;s<segs;s++){
    const a=1+(r-1)*segs+s,b=1+(r-1)*segs+(s+1)%segs,c=a+segs,d=b+segs;
    pidx.push(a,c,b,b,c,d);
  }
  const pg=new T.BufferGeometry();
  pg.setAttribute('position',new T.Float32BufferAttribute(ppos,3));
  pg.setAttribute('color',new T.Float32BufferAttribute(pcol,4));
  pg.setIndex(pidx);pg.computeVertexNormals();
  const floor=new T.Mesh(pg,new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,roughness:1,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}));
  floor.receiveShadow=true;floor.renderOrder=2;root.add(floor);

  // cobbles: staggered rows, jittered, skipping water and anything solid standing on the plaza
  const solids=seabedSolids.filter(s=>plazaWeight(s.x,s.z)>0||Math.hypot(s.x-PLAZA.x,s.z-PLAZA.z)<PLAZA.rx+6);
  const list=[],step=.44;
  for(let z=PLAZA.z-PLAZA.rz*1.05,row=0;z<PLAZA.z+PLAZA.rz*1.05;z+=step*.9,row++){
    for(let x=PLAZA.x-PLAZA.rx*1.05+(row%2?step*.5:0);x<PLAZA.x+PLAZA.rx*1.05;x+=step){
      const jx=x+(rand()-.5)*.1,jz=z+(rand()-.5)*.1;
      if(plazaWeight(jx,jz)<.35||!dry(jx,jz,groundHeight))continue;
      if(solids.some(s=>Math.hypot(jx-s.x,jz-s.z)<(s.id==='fountain'?3.4:s.r*.8)))continue;
      list.push([jx,jz,.18+rand()*.06,rand()*Math.PI]);
    }
  }
  const edgeN=Math.round(2*Math.PI*Math.sqrt((PLAZA.rx**2+PLAZA.rz**2)/2)/.5);
  const edges=[];
  for(let i=0;i<edgeN;i++){
    const a=i/edgeN*Math.PI*2,j=(rand()-.5)*.12,x=PLAZA.x+Math.cos(a)*(PLAZA.rx*(1.0+j*.15)),z=PLAZA.z+Math.sin(a)*(PLAZA.rz*(1.0+j*.15));
    if(!dry(x,z,groundHeight)||pathWeight(x,z)>.15)continue;
    edges.push([x,z,.26+rand()*.09,rand()*Math.PI]);
  }
  const palette=['#cfc6b6','#bdb3a3','#d8cfc0','#aea697','#c9bca8','#b7aea2','#d3c4b0'].map(v=>new T.Color(v));
  const geoS=new T.SphereGeometry(1,7,4);
  const stones=new T.InstancedMesh(geoS,new T.MeshStandardMaterial({roughness:.85,flatShading:true}),list.length);
  const o=new T.Object3D();
  list.forEach(([x,z,s,yaw],i)=>{
    o.position.set(x,groundHeight(x,z)+.075,z);o.rotation.set(0,yaw,0);o.scale.set(s*(1+rand()*.3),s*.34,s*(.95+rand()*.25));o.updateMatrix();
    stones.setMatrixAt(i,o.matrix);stones.setColorAt(i,palette[(rand()*palette.length)|0]);
  });
  stones.receiveShadow=true;root.add(stones);
  const edgeStones=new T.InstancedMesh(geoS,new T.MeshStandardMaterial({roughness:.9,flatShading:true}),edges.length);
  const edgeCols=['#8f877a','#9b9183','#857d70'].map(v=>new T.Color(v));
  edges.forEach(([x,z,sc,yaw],i)=>{o.position.set(x,groundHeight(x,z)+.09,z);o.rotation.set(0,yaw,0);o.scale.set(sc*1.3,sc*.7,sc);o.updateMatrix();edgeStones.setMatrixAt(i,o.matrix);edgeStones.setColorAt(i,edgeCols[(rand()*3)|0]);});
  edgeStones.receiveShadow=true;root.add(edgeStones);
  return root;
}
