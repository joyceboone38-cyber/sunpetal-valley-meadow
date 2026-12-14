// Forest parks, dirt trails and signs. Every walkway here has a start and a destination:
//  - boardwalks run from the town out to a pier, the east station or the events meadow, and carry a sign saying where they go
//  - dirt trails leave the ring road and wind into four forest parks, each with a clearing and a sign
//  - each park is where one kind of forage lives: mushrooms in the hollow, chestnuts in the grove, berries in the thicket, herbs in the glen
// Local metres, hub at the origin (the same frame as reef-world-plan).
import * as T from './vendor/three.module.min.js';
import {BOARDWALK_ROUTES,BOARDWALK_HALF,boardwalkSamples,BOARDWALK_FROM} from './reef-boardwalk.js';
import {blockedByWater,bridgeTopAt,nearWater} from './reef-world-water.js';
import {villageBuildings,playerLotIds} from './reef-seabed-layout.js';
import {HOUSE_DOOR_Z} from './reef-house-kit.js';
import {seabedFrame} from './reef-seabed-layout.js';
import {loadReefModel} from './reef-model-loader.js';
import {townSolids} from './reef-town-solids.js';
import {usePathMaterial,worldUVs} from './reef-path-materials.js';

const ringPt=(deg,r)=>{const a=deg*Math.PI/180;return [Math.cos(a)*r,Math.sin(a)*r];};
// kind is what grows in the park. The trail starts on the ring road in the gap between two home lots.
export const FORESTS=[
  {id:'mushroom-hollow',name:'Mushroom Hollow',kind:'mushroom',variants:['chanterelle','porcini','truffle'],blurb:'Mushrooms grow here',center:[-62,-92],radius:26,trees:'round_canopy_tree_lod',start:225,via:[[-48,-78],[-56,-86]]},
  {id:'chestnut-grove',name:'Chestnut Grove',kind:'nut',variants:['chestnut'],blurb:'Chestnuts fall here',center:[80,-80],radius:28,trees:'round_canopy_tree_lod',start:315,via:[[58,-58],[70,-70]]},
  {id:'bramble-thicket',name:'Bramble Thicket',kind:'berry',variants:['blackberry','blueberry'],blurb:'Blackberries and blueberries',center:[80,80],radius:24,trees:'apple-tree',start:45,via:[[58,58],[70,70]]},
  {id:'herb-glen',name:'Herb Glen',kind:'herb',variants:['mint','basil','thyme','rosemary','chives','wildgarlic'],blurb:'Kitchen herbs grow here',center:[-58,84],radius:17,trees:'round_canopy_tree_lod',start:135,via:[[-47,47],[-50,66]]},
  {id:'hazel-copse',name:'Hazel Copse',kind:'nut',variants:['hazelnut'],blurb:'Hazelnuts fall here',center:[100,46],radius:18,trees:'apple-tree',from:[78,1],via:[[84,12],[94,30]]},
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
// Homes tucked into the woods (plan metres; the model's front is +Z, turned by yaw). Trees, logs, leaves and forage keep off them.
// Perla, the fairy teacher, lives in the Pink Manor on the west side of Herb Glen, its door facing the clearing.
export const FOREST_HOMES=[{id:'perla-home',name:"Perla's cottage",file:'./environment/props/Pink_Manor.glb',x:-67,z:84,yaw:Math.PI/2,r:6.4}];
export function trailNear(x,z,pad=0){
  for(const h of FOREST_HOMES)if(Math.hypot(x-h.x,z-h.z)<h.r+pad)return true;
  const lim=1.2+pad;
  for(const t of TRAILS)for(const p of t.pts)if(Math.abs(p.x-x)<lim&&Math.abs(p.z-z)<lim&&Math.hypot(p.x-x,p.z-z)<lim)return true;
  return false;
}

// ---- the home ring: a dirt path from every front door to the loop road, and a stone garden walk joining each home to the next
const RING_R=66,LOT_R=80;
export const doorLine=(b)=>{
  const toward=Math.sign(Math.cos(b.yaw))||1,ax=b.x+(playerLotIds.includes(b.id)?.375:0),az=b.z+toward*(HOUSE_DOOR_Z+.1);   // player homes have their door in grid cell 8, half a cell off the lot axis
  const d=Math.hypot(ax,az)||1;return {a:[ax,az],b:[ax/d*(RING_R+1.2),az/d*(RING_R+1.2)]};
};
const sampleLine=(a,b,step=1)=>{const n=Math.max(2,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/step)),out=[];for(let i=0;i<=n;i++)out.push({x:a[0]+(b[0]-a[0])*i/n,z:a[1]+(b[1]-a[1])*i/n});return out;};
export const DOOR_PATHS=villageBuildings.map(b=>{
  const l=doorLine(b);
  // A player lot has a straight stone walk down to its gate, so the dirt path meets the lot edge head-on and then bends toward the ring road.
  if(playerLotIds.includes(b.id)){const toward=Math.sign(Math.cos(b.yaw))||1,w=[l.a[0],b.z+toward*7.6];return {id:b.id,pts:[...sampleLine(l.a,w,1),...sampleLine(w,l.b,1).slice(1)]};}
  return {id:b.id,pts:sampleLine(l.a,l.b,1)};
});
export const HOME_WALKS=[];
for(let i=0;i<8;i++){
  const a0=(22.5+45*i+5.8)*Math.PI/180,a1=(22.5+45*(i+1)-5.8)*Math.PI/180,pts=[];
  for(let k=0;k<=44;k++){const a=a0+(a1-a0)*k/44;pts.push({x:Math.cos(a)*LOT_R,z:Math.sin(a)*LOT_R});}
  if(pts.some(p=>blockedByWater(p.x,p.z)||nearWater(p.x,p.z,2.5)))continue;   // a walk never runs into a river or lake
  HOME_WALKS.push({i,pts});
}
const nearPts=(lists,x,z,r)=>lists.some(l=>l.pts.some(p=>Math.abs(p.x-x)<r&&Math.abs(p.z-z)<r&&Math.hypot(p.x-x,p.z-z)<r));
export const homePathNear=(x,z,pad=0)=>nearPts(DOOR_PATHS,x,z,.8+pad)||nearPts(HOME_WALKS,x,z,.9+pad);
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
  worldUVs(g);usePathMaterial(m.material,'woodland'); // Joyce's Woodland Trail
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
  worldUVs(g);usePathMaterial(m.material,'woodland');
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
  for(const h of FOREST_HOMES){
    // a short dirt walk from the front door into the clearing
    const dx=Math.sin(h.yaw),dz=Math.cos(h.yaw),door=[h.x+dx*3.6,h.z+dz*3.6],f=FORESTS.find(f=>Math.hypot(f.center[0]-h.x,f.center[1]-h.z)<f.radius);
    if(f){const pts=[];for(let i=0;i<=8;i++){const t=i/8;pts.push(new T.Vector3(door[0]+(f.center[0]-door[0])*t*.7,0,door[1]+(f.center[1]-door[1])*t*.7));}const r=ribbon(pts,1.6,groundHeight,{seed:77});if(r)root.add(r);}
    loadReefModel(h.file).then(({scene})=>{
      const home=scene;home.name=h.name;home.position.set(h.x,groundHeight(h.x,h.z)-.05,h.z);home.rotation.y=h.yaw;
      home.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});root.add(home);
      // solid along its walls
      const b=new T.Box3(),v=new T.Vector3();home.updateMatrixWorld(true);const inv=new T.Matrix4().copy(home.matrixWorld).invert();
      home.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.attributes.position,m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);for(let i=0;i<pos.count;i+=3){v.fromBufferAttribute(pos,i).applyMatrix4(m);if(v.y>.6&&v.y<2.2)b.expandByPoint(v);}});
      if(!b.isEmpty())townSolids.boxes.push({x:seabedFrame.x+h.x,z:seabedFrame.z+h.z,c:Math.cos(h.yaw),s:Math.sin(h.yaw),x0:b.min.x+.1,x1:b.max.x-.1,z0:b.min.z+.1,z1:b.max.z-.1,id:h.id});
    }).catch(e=>console.warn('forest home unavailable',e));
  }
  // dirt trails, a clearing floor in each park, and a trail head sign where the trail leaves the ring road
  TRAILS.forEach((t,k)=>{
    const f=t.forest,r=ribbon(t.pts,2.0,groundHeight,{seed:100+k,skipIf:blockedByWater});if(r)root.add(r);
    const edge=ribbon(t.pts,3.3,groundHeight,{seed:200+k,y:.03,jitter:.35,colors:['#a89466','#9b8a5e'],opacity:.5,skipIf:blockedByWater});if(edge)root.add(edge);
    root.add(patch(f.center[0],f.center[1],5.2,groundHeight,300+k));
    // forest floor: mossy and leaf-brown patches under the trees so the ground is not one flat lawn
    if(!f.open){const rr=rngFrom(700+k);for(let i=0;i<Math.round(f.radius*1.6);i++){const a=rr()*6.28,d=Math.sqrt(rr())*f.radius*.95,x=f.center[0]+Math.cos(a)*d,z=f.center[1]+Math.sin(a)*d;
      if(blockedByWater(x,z)||inClearing(x,z,.5)||trailNear(x,z,-.2))continue;
      root.add(patch(x,z,1.8+rr()*2.6,groundHeight,800+k*100+i,[['#5f7a3e','#6d8a48','#7a7040'],['#566f38','#667f42','#6f6638'],['#6b6a3a','#7a7a44','#8a7a48']][i%3]));}}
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
    return; // Joyce asked for the boardwalk destination signs to go: none are placed
    const sm=boardwalkSamples(T,route,1.1)[2];if(!sm)return;
    const sign=makeSign(WHERE[k][0],{sub:WHERE[k][1]});
    const x=sm.x-sm.tz*2.3,z=sm.z+sm.tx*2.3;
    sign.position.set(x,groundHeight(x,z),z);sign.rotation.y=Math.atan2(-sm.tx,-sm.tz);root.add(sign);
  });
  // home ring: door paths (dirt) and stone garden walks between neighbours, with lamps along the walks
  {
    for(const [k,dp] of DOOR_PATHS.entries()){const r=ribbon(dp.pts,1.6,groundHeight,{seed:700+k,y:.04,jitter:.12});if(r)root.add(r);}
    const stone=['#b9b3a6','#c6c0b2','#aca698'];
    const lampPost=new T.MeshStandardMaterial({color:'#4b4a52',roughness:.8}),lampGlow=new T.MeshStandardMaterial({color:'#fff2c4',emissive:'#ffd98a',emissiveIntensity:1});
    const lamps=[];
    for(const w of HOME_WALKS){
      const edge=ribbon(w.pts,2.5,groundHeight,{seed:800+w.i,y:.03,jitter:.2,colors:['#a89466','#9b8a5e'],opacity:.4});if(edge)root.add(edge);
      const r=ribbon(w.pts,1.7,groundHeight,{seed:900+w.i,y:.045,jitter:.08,colors:stone});if(r)root.add(r);
      for(const f of [.27,.73]){const p=w.pts[Math.round(f*(w.pts.length-1))],d=Math.hypot(p.x,p.z)||1;lamps.push([p.x+p.x/d*1.5,p.z+p.z/d*1.5]);}
    }
    for(const [x,z] of lamps){const y=groundHeight(x,z);const post=new T.Mesh(new T.CylinderGeometry(.05,.07,1.6,6),lampPost);post.position.set(x,y+.8,z);const glow=new T.Mesh(new T.SphereGeometry(.15,8,6),lampGlow);glow.position.set(x,y+1.7,z);root.add(post,glow);}
  }

  return root;
}
export {BOARDWALK_FROM};

// Life inside the parks: a few dozen drifting things around the player while they are in a forest park, so it moves and has depth.
// Leaves fall in the woods, spores glow in the Hollow, petals blow over the lavender. Nothing exists outside a park.
const softDot=(()=>{let t=null;return()=>{if(t)return t;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.55,'rgba(255,255,255,.75)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);t=new T.CanvasTexture(c);return t;};})();   // round and soft, so drifting specks never read as square boxes
export function createForestLife(scene,frame){
  const N=70,pos=new Float32Array(N*3),seed=new Float32Array(N*3);
  for(let i=0;i<N*3;i++)seed[i]=Math.random();
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));
  const mat=new T.PointsMaterial({map:softDot(),alphaTest:.02,size:.3,color:'#d9a441',transparent:true,opacity:.9,depthWrite:false,sizeAttenuation:true});
  const pts=new T.Points(geo,mat);pts.frustumCulled=false;pts.visible=false;pts.name='Forest life';scene.add(pts);
  let t=0;
  const LOOK={'mushroom':['#ffe9a0',.26],'nut':['#d9a441',.34],'berry':['#e68aa8',.3],'herb':['#c9a6ff',.28]};
  return {update(dt,wx,wz){
    const lx=wx-frame.x,lz=wz-frame.z,f=FORESTS.find(f=>Math.hypot(lx-f.center[0],lz-f.center[1])<f.radius+6);
    if(!f){pts.visible=false;return;}
    const [c,sz]=f.open?['#ffffff',.26]:LOOK[f.kind]||LOOK.nut;
    if(mat.userData.k!==f.id){mat.userData.k=f.id;mat.color.set(c);mat.size=sz;}
    pts.visible=true;t+=dt;
    for(let i=0;i<N;i++){
      const a=seed[i*3],b=seed[i*3+1],d=seed[i*3+2];
      const fall=(t*(.18+d*.22)+a*9)%1;                                   // 0 at the top, 1 on the ground
      pos[i*3]=wx+(a-.5)*22+Math.sin(t*.8+b*20)*.9;
      pos[i*3+1]=4.2-fall*4.1;
      pos[i*3+2]=wz+(b-.5)*22+Math.cos(t*.7+a*20)*.9;
    }
    geo.attributes.position.needsUpdate=true;
  }};
}

// ---- the small details that make a wood feel lived in: shade under every tree, bare earth and leaf litter round the trunks,
// fallen logs and stumps, and a few pools of sunlight where the canopy opens. Every piece is one instanced mesh.
export const NATURE_SOLIDS=[];   // trunks, rocks, stumps and logs the player cannot walk through: [x,z,r] in plan coordinates
export const TREE_SPOTS=[];   // filled by reef-world-nature as it plants: [x,z,scale,forestId]
const radialTexture=(stops)=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);for(const [o,col] of stops)r.addColorStop(o,col);g.fillStyle=r;g.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;};
const mottledTexture=()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=rngFrom(9);
  const base=g.createRadialGradient(64,64,6,64,64,64);base.addColorStop(0,'rgba(104,76,46,1)');base.addColorStop(.7,'rgba(104,76,46,.85)');base.addColorStop(1,'rgba(104,76,46,0)');g.fillStyle=base;g.fillRect(0,0,128,128);
  for(let i=0;i<90;i++){const a=r()*6.28,d=Math.sqrt(r())*52,x=64+Math.cos(a)*d,y=64+Math.sin(a)*d;g.fillStyle=['rgba(70,50,30,.45)','rgba(138,104,62,.4)','rgba(90,110,52,.35)'][i%3];g.beginPath();g.ellipse(x,y,3+r()*6,2+r()*4,r()*6,0,7);g.fill();}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;};
export function buildForestDetail(group,groundHeight){
  const root=new T.Group();root.name='Forest details';group.add(root);
  const rand=rngFrom(31337),m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),sc=new T.Vector3();
  const flat=-Math.PI/2;
  const decals=(tex,list,{opacity=1,blending=T.NormalBlending,color='#ffffff',y=.05,order=1,name})=>{
    if(!list.length)return;
    const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,transparent:true,opacity,blending,color,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,fog:true}),list.length);
    list.forEach(([x,z,rx,rz,yaw],i)=>{e.set(flat,0,yaw||0,'YXZ');q.setFromEuler(e);p.set(x,groundHeight(x,z)+y,z);sc.set(rx*2,rz*2,1);m4.compose(p,q,sc);mesh.setMatrixAt(i,m4);});
    mesh.instanceMatrix.needsUpdate=true;mesh.frustumCulled=false;mesh.renderOrder=order;mesh.name=name;root.add(mesh);
  };
  // 1. a soft dark pool of shade under every tree, sized to its canopy, and a patch of bare mottled earth round its trunk
  const shade=[],earth=[];
  for(const [x,z,k] of TREE_SPOTS){
    const cr=1.25*k+.55;
    shade.push([x+(rand()-.5)*.3,z+(rand()-.5)*.3,cr*1.25,cr*1.25,0]);
    if(k>.55)earth.push([x+(rand()-.5)*.2,z+(rand()-.5)*.2,(.5+k*.55),(.5+k*.5)*(.85+rand()*.3),rand()*6.28]);
  }
  decals(radialTexture([[0,'rgba(20,34,18,.62)'],[.55,'rgba(24,40,20,.36)'],[1,'rgba(28,44,22,0)']]),shade,{y:.045,name:'Tree shade'});
  decals(mottledTexture(),earth,{y:.055,order:2,name:'Trunk earth'});
  // 2. leaf litter round the trunks, in the colours of that forest
  const PAL={'mushroom-hollow':['#b9852f','#8c5e2a','#c9a24a','#6e7a3a'],'chestnut-grove':['#c9822f','#a8602a','#d9a441','#8a5a2a'],'bramble-thicket':['#c46a3a','#d98a3a','#9a5a2a','#7a8a3a'],'herb-glen':['#9aa84a','#c9b04a','#7a8a3a','#b9852f'],'hazel-copse':['#d9a441','#c9822f','#9a6a2a','#8a9a3a']};
  const forestById=Object.fromEntries(FORESTS.map(f=>[f.id,f]));
  const leafGeo=new T.PlaneGeometry(.26,.16);leafGeo.rotateX(-Math.PI/2);
  const leaves=[];
  for(const [x,z,k,id] of TREE_SPOTS){if(k<.55)continue;for(let i=0;i<9;i++){const a=rand()*6.28,d=.5+rand()*(1.5*k+.6);leaves.push([x+Math.cos(a)*d,z+Math.sin(a)*d,id]);}}
  if(leaves.length){
    const mesh=new T.InstancedMesh(leafGeo,new T.MeshStandardMaterial({roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),leaves.length);
    const col=new T.Color();
    leaves.forEach(([x,z,id],i)=>{
      if(blockedByWater(x,z)||trailNear(x,z,-.4)||inClearing(x,z,0)){m4.makeScale(0,0,0);mesh.setMatrixAt(i,m4);return;}
      e.set(0,rand()*6.28,0);q.setFromEuler(e);p.set(x,groundHeight(x,z)+.07,z);sc.setScalar(.5+rand()*.55);m4.compose(p,q,sc);mesh.setMatrixAt(i,m4);
      const pal=PAL[id]||PAL['chestnut-grove'];mesh.setColorAt(i,col.set(pal[Math.floor(rand()*pal.length)]));
    });
    mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.frustumCulled=false;mesh.name='Leaf litter';root.add(mesh);
  }
  // 3. fallen logs (with a mossy top and a bracket mushroom) and cut stumps, near the trail and the clearing
  const bark=new T.MeshStandardMaterial({color:'#6b4a33',roughness:1,flatShading:true}),moss=new T.MeshStandardMaterial({color:'#5f8a3e',roughness:1,flatShading:true}),ring=new T.MeshStandardMaterial({color:'#c9a374',roughness:.9});
  const logs=[],stumps=[];
  for(const f of FORESTS){
    if(f.open)continue;
    for(let i=0,tries=0;i<6&&tries<80;tries++){const a=rand()*6.28,d=5.5+rand()*(f.radius-7),x=f.center[0]+Math.cos(a)*d,z=f.center[1]+Math.sin(a)*d;
      if(blockedByWater(x,z)||trailNear(x,z,.6)||inClearing(x,z,1))continue;
      if(TREE_SPOTS.some(t=>t[3]===f.id&&Math.hypot(t[0]-x,t[1]-z)<1.4))continue;
      {const yaw=rand()*3.14,len=1.6+rand()*1.4,r=.2+rand()*.1;logs.push([x,z,yaw,len,r]);for(const u of [-.35,0,.35])NATURE_SOLIDS.push([x+Math.sin(yaw)*len*u,z+Math.cos(yaw)*len*u,r+.05]);}i++;}
    for(let i=0,tries=0;i<5&&tries<80;tries++){const a=rand()*6.28,d=3.8+rand()*(f.radius-5),x=f.center[0]+Math.cos(a)*d,z=f.center[1]+Math.sin(a)*d;
      if(blockedByWater(x,z)||trailNear(x,z,.8)||inClearing(x,z,.4))continue;
      if(TREE_SPOTS.some(t=>t[3]===f.id&&Math.hypot(t[0]-x,t[1]-z)<1.2))continue;
      {const sr=.18+rand()*.1;stumps.push([x,z,sr,.24+rand()*.16]);NATURE_SOLIDS.push([x,z,sr+.04]);}i++;}
  }
  if(logs.length){
    const body=new T.InstancedMesh(new T.CylinderGeometry(1,1.06,1,7),bark,logs.length),top=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,7,1,false,0,Math.PI),moss,logs.length);
    logs.forEach(([x,z,yaw,len,r],i)=>{
      e.set(0,yaw,Math.PI/2,'YXZ');q.setFromEuler(e);p.set(x,groundHeight(x,z)+r*.9,z);sc.set(r,len,r);m4.compose(p,q,sc);body.setMatrixAt(i,m4);
      sc.set(r*1.04,len*.98,r*1.04);m4.compose(p.set(x,groundHeight(x,z)+r*.95,z),q,sc);top.setMatrixAt(i,m4);
    });
    for(const m of [body,top]){m.instanceMatrix.needsUpdate=true;m.frustumCulled=false;root.add(m);}body.name='Fallen logs';top.name='Log moss';
  }
  if(stumps.length){
    const body=new T.InstancedMesh(new T.CylinderGeometry(.85,1,1,8),bark,stumps.length),cap=new T.InstancedMesh(new T.CylinderGeometry(.84,.84,.04,8),ring,stumps.length);
    stumps.forEach(([x,z,r,h],i)=>{const y=groundHeight(x,z);e.set(0,rand()*6,0);q.setFromEuler(e);sc.set(r,h,r);m4.compose(p.set(x,y+h/2,z),q,sc);body.setMatrixAt(i,m4);sc.set(r,1,r);m4.compose(p.set(x,y+h+.01,z),q,sc);cap.setMatrixAt(i,m4);});
    for(const m of [body,cap]){m.instanceMatrix.needsUpdate=true;m.frustumCulled=false;root.add(m);}body.name='Stumps';cap.name='Stump tops';
  }
  // 4. pools of sunlight where the canopy opens: along the trail and in the clearing
  const light=[];
  for(const t of TRAILS){
    for(let i=4;i<t.pts.length;i+=7){const pt=t.pts[i];if(blockedByWater(pt.x,pt.z))continue;const lx=pt.x+(rand()-.5)*1.6,lz=pt.z+(rand()-.5)*1.6,sa=1.1+rand()*1.0,sb=.8+rand()*.9,sp=rand()*3;if(TREE_SPOTS.some(q=>Math.hypot(q[0]-lx,q[1]-lz)<4.5))light.push([lx,lz,sa*.8,sb*.8,sp]);}
    const f=t.forest;for(let i=0;i<4;i++){const a=rand()*6.28;light.push([f.center[0]+Math.cos(a)*(1.5+rand()*3),f.center[1]+Math.sin(a)*(1.5+rand()*3),1.6+rand()*1.2,1.2+rand()*.8,rand()*3]);}
  }
  decals(radialTexture([[0,'rgba(255,244,180,.3)'],[.6,'rgba(255,240,170,.1)'],[1,'rgba(255,240,170,0)']]),light,{y:.06,blending:T.AdditiveBlending,order:3,name:'Sun pools'});
  return root;
}
