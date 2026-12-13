// Wooden boardwalks on the long roads out of town: planks of uneven width laid crosswise with small gaps,
// rope-and-post rails, and a lantern every so often. The reference look is Heartopia's lakeside boardwalk.
// Routes come from reef-paths.js (south, north, west and east spokes); the town kit keeps its own streets inside radius 46.
import {ROUTES} from './reef-paths.js';
import {blockedByWater,bridgeTopAt,waterY,pierAt} from './reef-world-water.js';
import {loadReefModel} from './reef-model-loader.js';
import {worldPlan} from './reef-world-plan.js';

const rngFrom=seed=>{let s=seed>>>0;return()=>((s=Math.imul(s^s>>>15,2246822519)+1013904223>>>0)/4294967296);};
export const BOARDWALK_FROM=46;          // the town kit owns everything closer to the hub than this
export const BOARDWALK_HALF=1.25;        // half width of the deck
// The north and south boardwalks carry on over the water as fishing piers (see worldPlan.piers).
const EXTRA={1:[[0,140],[0,147]],2:[[0,-96],[0,-101]]};
export const BOARDWALK_ROUTES=[1,2,3,4].map(i=>EXTRA[i]?{...ROUTES[i],pts:[...ROUTES[i].pts,...EXTRA[i]]}:ROUTES[i]);

export function boardwalkSamples(T,route,step=.42){
  const curve=new T.CatmullRomCurve3(route.pts.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal');
  const n=Math.max(2,Math.round(curve.getLength()/step));
  const pts=curve.getSpacedPoints(n),out=[];
  for(let i=0;i<pts.length;i++){
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
    const tx=b.x-a.x,tz=b.z-a.z,l=Math.hypot(tx,tz)||1;
    if(Math.hypot(pts[i].x,pts[i].z)<BOARDWALK_FROM)continue;
    out.push({x:pts[i].x,z:pts[i].z,tx:tx/l,tz:tz/l});
  }
  return out;
}

export function buildBoardwalks(T,group,groundHeight){
  const root=new T.Group();root.name='Wooden boardwalks';group.add(root);
  const rand=rngFrom(515);
  const woods=['#b48858','#ad8254','#ba8e5e'].map(c=>new T.Color(c));   // one close family of tones so the deck reads as a single surface, not separate treads
  const deck=[],postAt=[];let segId=0;
  for(const route of BOARDWALK_ROUTES){
    const samples=boardwalkSamples(T,route);
    // one smooth ramp: average the ground height over about 2.5 m and tilt every plank to match, so a slope never turns into a staircase of flat boards
    const raw=samples.map(s=>groundHeight(s.x,s.z)),W=3;
    const smooth=raw.map((_,i)=>{let t=0,c=0;for(let k=Math.max(0,i-W);k<=Math.min(raw.length-1,i+W);k++){t+=raw[k];c++;}return t/c;});
    let prevIdx=-9;
    samples.forEach((s,i)=>{
      const pier=pierAt(s.x,s.z);
      const wet=blockedByWater(s.x,s.z)||bridgeTopAt(s.x,s.z)!==null;
      if(!pier&&wet)return;
      // on the low sand just before a pier the ground sits at sea level: keep the deck going just above the wet sand so the walkway meets the pier
      const gh=pier?.12-.075+.075:Math.max(smooth[i]+.03,waterY+.12);
      const i0=Math.max(0,i-3),i1=Math.min(samples.length-1,i+3);
      const pitch=pier?0:Math.atan2(smooth[i1]-smooth[i0],Math.hypot(samples[i1].x-samples[i0].x,samples[i1].z-samples[i0].z)||1);
      if(i!==prevIdx+1)segId++;prevIdx=i;
      deck.push({...s,pitch,y:gh,seg:segId,len:.375+rand()*.02,wid:BOARDWALK_HALF*2+(rand()-.5)*.1,off:(rand()-.5)*.03,yaw:(rand()-.5)*.012,tone:Math.floor(rand()*woods.length),tilt:0});
      if(i%6===0)postAt.push({...s,y:gh,pier});
    });
  }
  if(!deck.length)return root;
  const plankMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.88,flatShading:true});
  const planks=new T.InstancedMesh(new T.BoxGeometry(1,1,1),plankMat,deck.length);planks.name='Boardwalk planks';
  const qp=new T.Quaternion(),zAxis=new T.Vector3(0,0,1);
  const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),sc=new T.Vector3();
  deck.forEach((d,i)=>{
    const yaw=Math.atan2(-d.tz,d.tx)+d.yaw;
    e.set(d.tilt,yaw,0);q.setFromEuler(e);
    q.multiply(qp.setFromAxisAngle(zAxis,d.pitch));
    // slide the plank sideways a little so the edge is not a ruler line
    p.set(d.x-d.tz*d.off,d.y+.085,d.z+d.tx*d.off);sc.set(d.len,.07,d.wid);
    m.compose(p,q,sc);planks.setMatrixAt(i,m);planks.setColorAt(i,woods[d.tone]);
  });
  planks.instanceMatrix.needsUpdate=true;if(planks.instanceColor)planks.instanceColor.needsUpdate=true;
  planks.receiveShadow=true;planks.frustumCulled=false;root.add(planks);
  // A continuous dark deck under the boards: gaps show wood instead of dirt, so a slope reads as one ramp and not a staircase.
  {
    const pos=[],idx=[];let prev=null,base=0;
    for(const d of deck){
      const nx=-d.tz,nz=d.tx,hw=d.wid/2-.02,rise=Math.tan(d.pitch);void rise;
      const y=d.y+.05;
      if(prev&&prev.seg!==d.seg)prev=null;
      pos.push(d.x+nx*hw,y,d.z+nz*hw,d.x-nx*hw,y,d.z-nz*hw);
      const k=base;base+=2;
      if(prev){idx.push(prev.k,prev.k+1,k,prev.k+1,k+1,k,prev.k,k,prev.k+1,prev.k+1,k,k+1);}
      prev={seg:d.seg,k};
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
    const rib=new T.Mesh(g,new T.MeshStandardMaterial({color:'#5f4429',roughness:1,side:T.DoubleSide}));rib.name='Boardwalk deck base';rib.receiveShadow=true;rib.frustumCulled=false;root.add(rib);
  }


  // stringers under the deck so the sides look solid, and rope-and-post rails
  const postGeo=new T.CylinderGeometry(.065,.08,.78,6),postMat=new T.MeshStandardMaterial({color:'#7d5736',roughness:.9,flatShading:true});
  const ropeMat=new T.MeshStandardMaterial({color:'#d9c298',roughness:1});
  const sides=[-1,1];
  const posts=new T.InstancedMesh(postGeo,postMat,postAt.length*2);posts.name='Boardwalk posts';
  const rails=[];let pi=0;
  const last=new Map();
  postAt.forEach((s,k)=>{
    for(const side of sides){
      const x=s.x-s.tz*side*(BOARDWALK_HALF+.12),z=s.z+s.tx*side*(BOARDWALK_HALF+.12),y=(s.pier?.24:groundHeight(x,z))+.4;
      m.compose(p.set(x,y,z),q.identity(),sc.set(1,1,1));posts.setMatrixAt(pi++,m);
      const prev=last.get(side);
      if(prev&&Math.hypot(x-prev.x,z-prev.z)<3.6)rails.push([prev,{x,y,z}]);
      last.set(side,{x,y,z});
    }
  });
  posts.count=pi;posts.instanceMatrix.needsUpdate=true;posts.frustumCulled=false;root.add(posts);
  // piles under the pier, standing in the water
  const pierPosts=postAt.filter(s=>s.pier);
  if(pierPosts.length){
    const piles=new T.InstancedMesh(new T.CylinderGeometry(.11,.14,2.6,7),postMat,pierPosts.length*2);piles.name='Pier piles';let k=0;
    for(const s of pierPosts)for(const side of sides){m.compose(p.set(s.x-s.tz*side*(BOARDWALK_HALF-.1),-.9,s.z+s.tx*side*(BOARDWALK_HALF-.1)),q.identity(),sc.set(1,1,1));piles.setMatrixAt(k++,m);}
    piles.instanceMatrix.needsUpdate=true;piles.frustumCulled=false;root.add(piles);
  }
  if(rails.length){
    const rope=new T.InstancedMesh(new T.CylinderGeometry(.028,.028,1,5),ropeMat,rails.length);rope.name='Boardwalk rope';
    const up=new T.Vector3(0,1,0),dir=new T.Vector3(),mid=new T.Vector3();
    rails.forEach(([a,b],i)=>{
      dir.set(b.x-a.x,b.y-a.y,b.z-a.z);const len=dir.length();dir.normalize();
      mid.set((a.x+b.x)/2,(a.y+b.y)/2+.2-.06,(a.z+b.z)/2);
      q.setFromUnitVectors(up,dir);m.compose(mid,q,sc.set(1,len,1));rope.setMatrixAt(i,m);
    });
    rope.instanceMatrix.needsUpdate=true;rope.frustumCulled=false;root.add(rope);
  }

  // A lantern every so often, on the left edge, from the pack's street lantern.
  loadReefModel('./environment/props/tp-street_lantern.glb').then(({scene:src})=>{
    const box=new T.Box3().setFromObject(src),size=box.getSize(new T.Vector3()),mid=box.getCenter(new T.Vector3()),k=2.2/size.y;
    postAt.forEach((s,i)=>{
      if(i%7!==3)return;
      const x=s.x+s.tz*(BOARDWALK_HALF+.55),z=s.z-s.tx*(BOARDWALK_HALF+.55);
      if(blockedByWater(x,z))return;
      if(Math.hypot(x-worldPlan.entrance.x,z-worldPlan.entrance.z)<4)return; // keep the Grand Entrance clear
      const lamp=src.clone(true),holder=new T.Group();
      lamp.position.set(-mid.x,-box.min.y,-mid.z);holder.add(lamp);holder.scale.setScalar(k);
      holder.position.set(x,s.pier?.24:groundHeight(x,z),z);root.add(holder);
    });
  }).catch(()=>{});
  return root;
}
