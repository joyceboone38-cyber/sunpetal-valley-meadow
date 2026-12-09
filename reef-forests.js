// Forest parks, dirt trails and signs. Every walkway here has a start and a destination:
//  - boardwalks run from the town out to a pier, the east station or the events meadow, and carry a sign saying where they go
//  - dirt trails leave the ring road and wind into four forest parks, each with a clearing and a sign
//  - each park is where one kind of forage lives: mushrooms in the hollow, chestnuts in the grove, berries in the thicket, herbs in the glen
// Local metres, hub at the origin (the same frame as reef-world-plan).
import * as T from './vendor/three.module.min.js';
import {BOARDWALK_ROUTES,BOARDWALK_HALF,boardwalkSamples,BOARDWALK_FROM} from './reef-boardwalk.js';
import {blockedByWater,bridgeTopAt} from './reef-world-water.js';

const ringPt=(deg,r)=>{const a=deg*Math.PI/180;return [Math.cos(a)*r,Math.sin(a)*r];};
// kind is what grows in the park. The trail starts on the ring road in the gap between two home lots.
export const FORESTS=[
  {id:'mushroom-hollow',name:'Mushroom Hollow',kind:'mushroom',variants:['chanterelle','porcini','truffle'],blurb:'Mushrooms grow here',center:[-62,-92],radius:17,trees:'round_canopy_tree_lod',start:225,via:[[-48,-78],[-56,-86]]},
  {id:'chestnut-grove',name:'Chestnut Grove',kind:'nut',variants:['chestnut'],blurb:'Chestnuts fall here',center:[80,-80],radius:20,trees:'round_canopy_tree_lod',start:315,via:[[58,-58],[70,-70]]},
  {id:'bramble-thicket',name:'Bramble Thicket',kind:'berry',variants:['blackberry','blueberry'],blurb:'Blackberries and blueberries',center:[80,80],radius:17,trees:'apple-tree',start:45,via:[[58,58],[70,70]]},
  {id:'herb-glen',name:'Herb Glen',kind:'herb',variants:['mint','basil','thyme','rosemary','chives','wildgarlic'],blurb:'Kitchen herbs grow here',center:[-58,84],radius:12,trees:'round_canopy_tree_lod',start:135,via:[[-47,47],[-50,66]]},
  {id:'hazel-copse',name:'Hazel Copse',kind:'nut',variants:['hazelnut'],blurb:'Hazelnuts fall here',center:[100,46],radius:13,trees:'apple-tree',from:[78,1],via:[[84,12],[94,30]]},
  {id:'lavender-fields',name:'Lavender Fields',kind:'herb',variants:['lavender'],blurb:'Lavender and blue blooms',center:[-50,-125],radius:13,trees:null,open:true,from:[0,-70],via:[[-18,-74],[-38,-88],[-46,-106]]},
  {id:'strawberry-meadow',name:'Strawberry Meadow',kind:'berry',variants:['strawberry','raspberry'],blurb:'Strawberries and raspberries',center:[-30,114],radius:13,trees:null,open:true,from:[0,98],via:[[-12,104],[-22,110]]},
  {id:'cranberry-bog',name:'Cranberry Bog',kind:'berry',variants:['cranberry'],blurb:'Cranberries in the snow',center:[-110,94],radius:10,trees:null,open:true,from:[-100,70],via:[[-104,78],[-108,86]]}
];
const rngFrom=seed=>{let s=seed>>>0;return()=>((s=Math.imul(s^s>>>15,2246822519)+1013904223>>>0)/4294967296);};

// ---- trails as sampled polylines (also used to keep trees and forage off the dirt)
function trailCurve(f){
  const [sx,sz]=f.from||ringPt(f.start,68);
  const pts=[[sx,sz],...f.via,f.center].map(([x,z])=>new T.Vector3(x,0,z));
  return new T.CatmullRomCurve3(pts,false,'centripetal');
}
export const TRAILS=FORESTS.map(f=>{const c=trailCurve(f),n=Math.max(8,Math.round(c.getLength()/1.2));return {forest:f,curve:c,pts:c.getSpacedPoints(n)};});
export function trailNear(x,z,pad=0){
  const lim=1.2+pad;
  for(const t of TRAILS)for(const p of t.pts)if(Math.abs(p.x-x)<lim&&Math.abs(p.z-z)<lim&&Math.hypot(p.x-x,p.z-z)<lim)return true;
  return false;
}
export const forestAt=(x,z,pad=0)=>FORESTS.find(f=>Math.hypot(x-f.center[0],z-f.center[1])<f.radius+pad)||null;
export const inClearing=(x,z,pad=0)=>FORESTS.some(f=>Math.hypot(x-f.center[0],z-f.center[1])<4.6+pad);

// ---- a soft dirt ribbon along a polyline; the edge wanders a little so it never looks like a ruler line
function ribbon(pts,width,groundHeight,{y=.035,jitter=.22,seed=1,colors=['#8f6c47','#9a7750','#84623f'],opacity=1,skipIf=null}={}){
  const rand=rngFrom(seed),pos=[],col=[],idx=[],cs=colors.map(c=>new T.Color(c));
  let rows=0,prev=-1;
  for(let i=0;i<pts.length;i++){
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],tx=b.x-a.x,tz=b.z-a.z,l=Math.hypot(tx,tz)||1,nx=-tz/l,nz=tx/l;
    const p=pts[i];
    if(skipIf&&skipIf(p.x,p.z)){prev=-1;continue;}
    const wl=width/2+(rand()-.5)*jitter*2,wr=width/2+(rand()-.5)*jitter*2,c=cs[Math.floor(rand()*cs.length)];
    for(const [s,w] of [[-1,wl],[1,wr]]){const x=p.x+nx*s*w,z=p.z+nz*s*w;pos.push(x,groundHeight(x,z)+y,z);col.push(c.r,c.g,c.b);}
    if(prev>=0){const a0=prev*2,b0=rows*2;idx.push(a0,a0+1,b0,a0+1,b0+1,b0);}
    prev=rows;rows++;
  }
  if(rows<2)return null;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,transparent:opacity<1,opacity,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  m.receiveShadow=true;m.frustumCulled=false;return m;
}
// an irregular dirt patch (a clearing floor or a trail apron)
function patch(cx,cz,r,groundHeight,seed,colors){
  const rand=rngFrom(seed),n=22,pos=[cx,groundHeight(cx,cz)+.04,cz],col=[],idx=[],cs=(colors||['#8f6c47','#9a7750','#84623f']).map(c=>new T.Color(c));
  const c0=cs[0];col.push(c0.r,c0.g,c0.b);
  const ph=rand()*6;
  for(let i=0;i<n;i++){
    const a=i/n*Math.PI*2,rr=r*(.82+.18*Math.sin(a*3+ph)+(rand()-.5)*.14),x=cx+Math.cos(a)*rr,z=cz+Math.sin(a)*rr,c=cs[1+i%(cs.length-1)];
    pos.push(x,groundHeight(x,z)+.04,z);col.push(c.r,c.g,c.b);
    idx.push(0,1+i,1+(i+1)%n);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  m.receiveShadow=true;m.frustumCulled=false;return m;
}

// ---- a wooden sign with writing on both faces
export function makeSign(text,{sub='',width=1.5}={}){
  const g=new T.Group(),wood=new T.MeshStandardMaterial({color:'#8a5e3a',roughness:.9,flatShading:true});
  const post=new T.Mesh(new T.BoxGeometry(.13,1.5,.13),wood);post.position.y=.75;g.add(post);
  const cv=document.createElement('canvas');cv.width=512;cv.height=sub?200:150;const x=cv.getContext('2d');
  x.fillStyle='#d9b27c';x.fillRect(0,0,512,cv.height);x.strokeStyle='#8a5e3a';x.lineWidth=10;x.strokeRect(5,5,502,cv.height-10);
  x.fillStyle='#4a2b17';x.textAlign='center';x.textBaseline='middle';x.font='bold 54px Georgia,serif';x.fillText(text,256,sub?72:cv.height/2);
  if(sub){x.font='34px Georgia,serif';x.fillText(sub,256,140);}
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const h=width*cv.height/512,face=new T.MeshStandardMaterial({map:tex,roughness:.9});
  const board=new T.Mesh(new T.BoxGeometry(width,h,.06),wood);board.position.y=1.35;g.add(board);
  const front=new T.Mesh(new T.PlaneGeometry(width-.04,h-.04),face);front.position.set(0,1.35,.032);g.add(front);
  const back=front.clone();back.rotation.y=Math.PI;back.position.z=-.032;g.add(back);
  return g;
}

export function buildForests(group,groundHeight){
  const root=new T.Group();root.name='Forest trails and signs';group.add(root);
  // dirt trails, a clearing floor in each park, and a trail head sign where the trail leaves the ring road
  TRAILS.forEach((t,k)=>{
    const f=t.forest,r=ribbon(t.pts,2.0,groundHeight,{seed:100+k,skipIf:blockedByWater});if(r)root.add(r);
    const edge=ribbon(t.pts,3.3,groundHeight,{seed:200+k,y:.03,jitter:.35,colors:['#a89466','#9b8a5e'],opacity:.5,skipIf:blockedByWater});if(edge)root.add(edge);
    root.add(patch(f.center[0],f.center[1],5.2,groundHeight,300+k));
    const s0=t.pts[0],s1=t.pts[3],tx=s1.x-s0.x,tz=s1.z-s0.z,l=Math.hypot(tx,tz)||1;
    root.add(patch(s0.x,s0.z,2.6,groundHeight,400+k));
    // trail head: faces the ring road
    const head=makeSign(f.name,{sub:f.blurb});
    const hx=s0.x+(-tz/l)*2.1,hz=s0.z+(tx/l)*2.1;head.position.set(hx,groundHeight(hx,hz),hz);head.rotation.y=Math.atan2(-tx,-tz);root.add(head);
    // clearing sign, facing the incoming trail
    const end=t.pts[t.pts.length-1],bef=t.pts[t.pts.length-6],ex=bef.x-end.x,ez=bef.z-end.z,el=Math.hypot(ex,ez)||1;
    const cs=makeSign(f.name,{width:1.3});const cx=f.center[0]+(-ez/el)*2.4+ex/el*1.2,cz=f.center[1]+(ex/el)*2.4+ez/el*1.2;
    cs.position.set(cx,groundHeight(cx,cz),cz);cs.rotation.y=Math.atan2(ex,ez);root.add(cs);
  });
  // dirt under every boardwalk: a worn earth strip a little wider than the deck, so the planks sit on a path and not on bare grass
  BOARDWALK_ROUTES.forEach((route,k)=>{
    const pts=boardwalkSamples(T,route,1.1).map(s=>new T.Vector3(s.x,0,s.z));
    const wet=(x,z)=>blockedByWater(x,z)||bridgeTopAt(x,z)!==null;
    const under=ribbon(pts,BOARDWALK_HALF*2+1.0,groundHeight,{seed:500+k,y:.03,jitter:.18,skipIf:wet});if(under)root.add(under);
    const edge=ribbon(pts,BOARDWALK_HALF*2+2.2,groundHeight,{seed:600+k,y:.025,jitter:.3,colors:['#a89466','#9b8a5e'],opacity:.45,skipIf:wet});if(edge)root.add(edge);
  });
  // Where each boardwalk goes, written on a sign at the town end. The order matches BOARDWALK_ROUTES: south, north, west, east.
  const WHERE=[['Fishing Pier','South coast'],['Lake Pier','North lake'],['Events Meadow','West, past the river'],['East Station','Bus stop']];
  BOARDWALK_ROUTES.forEach((route,k)=>{
    const sm=boardwalkSamples(T,route,1.1)[2];if(!sm)return;
    const sign=makeSign(WHERE[k][0],{sub:WHERE[k][1]});
    const x=sm.x-sm.tz*2.3,z=sm.z+sm.tx*2.3;
    sign.position.set(x,groundHeight(x,z),z);sign.rotation.y=Math.atan2(-sm.tx,-sm.tz);root.add(sign);
  });
  return root;
}
export {BOARDWALK_FROM};
