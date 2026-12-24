import {paintOnTerrain} from './natural-paths.mjs';
// Beach & Sea Christmas layout pass. Geometry and positions are in existing
// Sunpetal map-local metres. No production save/state changes.
import {worldGround,worldWaterBlocks,PATHS,BUS_ROUTE,biomeAt} from './world-terrain.js';
import {cookoutReserved} from './biome-cookout-data.mjs';

const SEA=-.6;
const PIER=[{name:'Cookout pier',x:23,z:285.5,yaw:Math.PI,sx:1.34,sy:1.22,sz:2.06},
 {name:'Cove pier',x:52,z:284,yaw:Math.PI+.13,sx:1.1,sy:1.03,sz:1.58}];
const POOL=[{x:58.3,z:276.25,yaw:.32,rx:1.80,rz:1.55},{x:62.9,z:278.05,yaw:1.25,rx:2.10,rz:1.43}];
const shoreWalks=[
 [[34.2,258],[31,261.5],[24,261.5]],
 [[37,264],[35,267],[35,271.33]],
 [[24,261.5],[23.7,265.4],[23.15,269.9],[23,274.4],[23,278.1]],
 [[24.6,266.95],[28.2,269.25],[35,271.33],[42.2,272.7],[47.5,274.65],[51.4,277.2]],
 [[46.5,274.3],[52.4,274.15],[57.2,273.7],[60.9,274.9]],
 [[24,261.5],[17.8,263.1],[14.1,262],[11.3,261.1]],
 [[11.3,261.1],[13.5,265.7],[10.7,269.2],[8.8,271.5]],
 [[57.2,273.7],[61.1,269.5],[66.1,265.6],[72,262.4]]
];
export const planPatch={
 focus:[35,272,86],
 desc:'Beach & Sea · Follow a clean, softly wet shoreline from the coastal grill to two fishing piers, tide pools, a sunset picnic, the palm overlook and a tucked-away rowboat. Find driftwood, sea stars, shore herbs and crabs. Cast from either pier; gather and fish to fill your satchel.',
 points:[['Beach arrival',37,264],['Bus stop',37,258],['Coast cookout',24,255],['Sunset picnic',8,262.7],['Boat cove',5.4,272],['Cookout pier',23,288.7],['Cove pier',52.5,286.9],['Tide pools',60,277],['Palm lookout',75.1,263],['Sea loop',44,305]],
 routes:shoreWalks
};
export const findTypes={
 shorecrab:{label:'Beach crabs',model:'beach-crab',count:1,scale:.22,r:.30,fit:.50,verb:'Catch',previewOnly:true},
 seastar:{label:'Sea stars',model:'beach-seastar',count:1,scale:1,r:.20,verb:'Gather',previewOnly:true},
 driftwood:{label:'Driftwood',model:'Twig_Bundle',count:1,scale:1,r:.45,verb:'Gather',previewOnly:true},
 sardine:{label:'Sardine',model:'beach-sardine',count:1,fish:true},
 mackerel:{label:'Mackerel',model:'beach-mackerel',count:1,fish:true},
 redsnapper:{label:'Red snapper',model:'beach-red_snapper',count:1,fish:true}
};
export const destinations={
 'Beach arrival':{info:'Follow the sandy trail toward the coastal grill, or turn east for the cove.',types:[]},
 'Bus stop':{info:'The original beach bus shelter stays on its existing level transit pad.',types:[]},
 'Coast cookout':{info:'Original coastal cookout: grill seafood, visit with a friend and then follow the short shore path to the longer pier.',types:[]},
 'Sunset picnic':{info:'A soft blue picnic rug in the palms with bread, baskets and a compact bench, set away from the busiest path. Rosemary grows a little farther uphill.',types:['rosemary','chamomile'],rest:true},
 'Boat cove':{info:'Explore this quiet stretch of sand, collect weathered driftwood and sea stars near the water. The CC0 rowboat is a decorative model, not a rideable craft.',types:['driftwood','seastar']},
 'Cookout pier':{info:'Cast from the long original fishing pier for sardine, mackerel and red snapper. Only the fish shadow is visible before the catch.',types:['sardine','mackerel','redsnapper']},
 'Cove pier':{info:'A second fishing spot on the quieter cove pier. Cast beside the deck, not into it.',types:['mackerel','sardine','redsnapper']},
 'Tide pools':{info:'Look around the rock shelves for beach crabs and tiny sea stars. Catch them and gather shoreside finds for your satchel.',types:['shorecrab','seastar']},
 'Palm lookout':{info:'Rest under the palms at the far east of the beach, with scattered rosemary and chamomile along the approach.',types:['rosemary','chamomile'],rest:true},
 'Sea loop':{info:'The existing offshore swim route remains clear. This is a view of the water, not a swim-controller test.',types:[]},
 'Trail finds':{info:'Find a few weathered driftwood pieces and shore herbs off the main trail, leaving both pier approaches clear.',types:['driftwood','rosemary']}
};
const world=(p,u,v)=>[p.x+u*p.sx*Math.cos(p.yaw)+v*p.sz*Math.sin(p.yaw),p.z-u*p.sx*Math.sin(p.yaw)+v*p.sz*Math.cos(p.yaw)];
const pierBase=p=>{let [x,z]=world(p,0,1.42);return worldGround(x,z)-.045*p.sy};
export const fishingDocks=PIER.map((p,i)=>{const [x,start]=world(p,0,1.42),[ex,end]=world(p,0,-3.78),[bx,bz]=world(p,-1.55,-3.85);return {name:p.name,x:ex,z:p.z,start,end,sign:-1,waterY:SEA+.026,bobberX:bx,bobberZ:bz,revealY:pierBase(p)+p.sy*.65+.84,deckX:x,pier:{...p,base:pierBase(p)}};});
export const fishQueues={'Cookout pier':['sardine','mackerel','redsnapper'],'Cove pier':['mackerel','redsnapper','sardine']};
const placements=[
 ['beach-palm-a',-.5,253.7,.25,1,2.0],['beach-palm-b',9.6,251.6,-.9,1,2.0],['beach-palm-c',14.6,254.1,1.7,1,1.8],
 ['beach-palm-b',70.1,252.3,.6,1.0,2],['beach-palm-a',81.4,255.8,2.4,1.0,2],['beach-palm-c',85,249.8,-.4,1.08,2],
 ['Sunpetal_Picnic_Bench_SeatFit',7.7,259.3,0,1,1.1],['Sunpetal_Picnic_Bench_SeatFit',75.2,260.4,0,1,1.1],
 ['09_Picnic_Basket',9.1,262.4,.3,.75,.65],['tp-street_lantern',6.3,258.6,0,.8,.45],['tp-street_lantern',76.6,259.8,0,.8,.45],
 ['beach-rowboat',4.9,272.2,-.42,1,1.55],['beach-oars',6.6,273.1,1.2,1,.85],
 ['Rock_Medium_2',82,258.2,.8,.24,.48],['Rock_Medium_2',1.1,256.6,.6,.3,.6]
];
const picnic=[8,262.7,1.6];
const segdist=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);};
export function shorePathClearance(x,z){return Math.min(...[...shoreWalks,...PATHS.map(r=>r.pts)].flatMap(r=>r.slice(1).map((b,i)=>segdist(x,z,r[i],b))))}
function clear(x,z,r=.3){const y=worldGround(x,z);if(y<SEA+.10||worldWaterBlocks(x,z,y)||biomeAt(x,z)!=='beach'||cookoutReserved(x,z,r)||shorePathClearance(x,z)<r+1.20)return false;
 if(BUS_ROUTE.some(b=>Math.hypot(b.x-x,b.z-z)<4+r)||Math.hypot(x-37,z-264)<5+r||Math.hypot(x-49,z-273)<1.9+r)return false;
 if(POOL.some(p=>Math.hypot(x-p.x,z-p.z)<2.2+r)||placements.some(([,a,b,,,s])=>Math.hypot(x-a,z-b)<s+r)||Math.hypot(x-picnic[0],z-picnic[1])<picnic[2]+r)return false;
 for(const p of PIER){let X=x-p.x,Z=z-p.z,u=(X*Math.cos(p.yaw)-Z*Math.sin(p.yaw))/p.sx,v=(X*Math.sin(p.yaw)+Z*Math.cos(p.yaw))/p.sz;if(v>=-4.6&&v<=1.9&&Math.abs(u)<1.25+r)return false}
 return true;
}
export function createFinds(){
 const nodes=[];let seed=126141;const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const areas=[
  ['Sunset picnic',6.2,255.8,8,3.4,[['rosemary',4],['chamomile',3]]],
  ['Boat cove',3.8,272.6,9,5,[['driftwood',5],['seastar',4]]],
  ['Tide pools',61,278.2,8,5,[['shorecrab',4],['seastar',4]]],
  ['Palm lookout',80.7,259.7,7,5.8,[['rosemary',5],['chamomile',4]]],
  ['Trail finds',46,263,6,4.5,[['rosemary',2],['driftwood',2]]],
  ['Trail finds',29,273.5,5,3.8,[['driftwood',2]]]
 ];
 for(const [area,cx,cz,rx,rz,types] of areas)for(const [type,target] of types){
   const spec=findTypes[type]||{scale:type==='rosemary'?.8:.75,r:.55}; let made=0;
   for(let tries=0;tries<600&&made<target;tries++){
    const a=rnd()*Math.PI*2,s=Math.sqrt(rnd()),x=cx+Math.cos(a)*s*rx,z=cz+Math.sin(a)*s*rz,y=worldGround(x,z);
    if(!clear(x,z,spec.r)||nodes.some(n=>Math.hypot(n.x-x,n.z-z)<n.r+spec.r+.6))continue;
    if(type==='seastar'&&y>-.18)continue;if(type==='shorecrab'&&(y>-.18||z>281.9))continue;
    if(['rosemary','chamomile'].includes(type)&&y<.18)continue;
    nodes.push({id:'beach-'+type+'-'+nodes.length,type,area,x,z,y:y+(type==='shorecrab'?.015:.018),scale:spec.scale*(.88+.18*rnd()),yaw:rnd()*6.283,r:spec.r,ready:true});made++;
   }
 }
 return nodes;
}

// Use feathered contact shadows and coastline-appropriate colours. No separate
// floating sand slab. Preserve actual terrain height and original geometry.
const mix=(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t));
function shoreMaterial(T,terrain){
 const col=terrain.geometry.attributes.color,pos=terrain.geometry.attributes.position;
 if(!col)return;
 const dry=new T.Color('#f0dcae'),damp=new T.Color('#cfaa7d'),wet=new T.Color('#b6946e'),seabed=new T.Color('#c8c49d');
 const c=new T.Color();
 for(let i=0;i<pos.count;i++){
  const z=pos.getZ(i),h=pos.getY(i);
  if(z<249)continue;
  const shade=.96+.04*Math.sin(pos.getX(i)*.31+z*.49);
  if(h>=.2)c.copy(dry);
  else if(h>=-.29)c.copy(damp).lerp(dry,(h+.29)/.49);
  else if(h>=SEA)c.copy(wet).lerp(damp,(h-SEA)/(-.29-SEA));
  else c.copy(wet).lerp(seabed,Math.min(1,(SEA-h)/.7));
  const blend=Math.max(0,Math.min(1,(z-249)/5));
  col.setXYZ(i,mix(col.getX(i),c.r*shade,blend),mix(col.getY(i),c.g*shade,blend),mix(col.getZ(i),c.b*shade,blend));
 }
 col.needsUpdate=true;
}
function water(T,root,p,ground){
 // Replace the generic flat teal review plane at its established coordinates.
 const old=root.children.find(o=>o.isMesh&&o.geometry?.type==='PlaneGeometry'&&Math.abs(o.position.z-(245+p.bounds[3])/2)<.01&&Math.abs(o.position.y+.32)<.01);
 if(old){root.remove(old);old.geometry.dispose();}
 const [x0,x1,z0,z1]=p.bounds;const width=x1-x0,depth=z1-260;
 const g=new T.PlaneGeometry(width,depth,90,48);g.rotateX(-Math.PI/2);g.translate((x0+x1)/2,SEA,(z1+260)/2);
 const v=g.attributes.position,colors=[],near=new T.Color('#80c9bb'),mid=new T.Color('#45a6ae'),deep=new T.Color('#2c7191');
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),z=v.getZ(i),d=Math.max(0,SEA-ground(x,z));
  const t=Math.max(0,Math.min(1,d/1.65));let c=near.clone().lerp(mid,t);c.lerp(deep,Math.max(0,Math.min(1,(d-1.35)/2.25)));
  c.multiplyScalar(.98+.022*Math.sin(x*.8+z*.45));colors.push(c.r,c.g,c.b);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const m=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,transparent:true,opacity:.77,shininess:52,side:T.DoubleSide,depthWrite:false}));
 m.name='Aquamarine coastal depth gradient';m.renderOrder=3;root.add(m);
 // Feathered thin irregular foam edges follow the actual sea-level crossing, not a straight white border.
 const vp=[],cp=[],ix=[];const color=new T.Color('#eafaf0');const n=140;
 for(let i=0;i<=n;i++){
  const x=x0+(x1-x0)*i/n;let lo=266,hi=293;
  for(let k=0;k<18;k++){let z=(lo+hi)/2;if(ground(x,z)>SEA)lo=z;else hi=z;}
  const z=(lo+hi)/2,w=.16+.06*Math.sin(x*.65)+.03*Math.sin(x*1.47);
  const gap=.25+.75*Math.max(0,Math.sin(x*.21+.66));
  for(const [a,b] of [[-.15,0],[.22,.43],[.22+w,.16],[.62+w,0]]){vp.push(x,SEA+.016,z+a);cp.push(color.r,color.g,color.b,b*gap);}
  if(i)for(let j=0;j<3;j++){let q=(i-1)*4+j;ix.push(q,q+4,q+1,q+1,q+4,q+5);}
 }
 const foam=new T.BufferGeometry();foam.setAttribute('position',new T.Float32BufferAttribute(vp,3));foam.setAttribute('color',new T.Float32BufferAttribute(cp,4));foam.setIndex(ix);
 const surf=new T.Mesh(foam,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));surf.name='Soft broken wave edge';surf.renderOrder=4;root.add(surf);
}
async function paintWalks(ctx){await paintOnTerrain(ctx.T,ctx.terrain,shoreWalks.map(pts=>({pts,width:.93})),'beach');}
function shadowsAndFootings(T,root,ground){
 // The original model's ramp profile and pitch are preserved; support extends from the
 // original deck to real seabed. Only submerged/post-footprint rocks are used here.
 const rows=[],stones=[];
 for(const p of PIER){const base=pierBase(p);for(const [u,v] of [[-.87,-3.96],[.87,-3.96],[-.73,-2.55],[.73,-2.55]]){
   const [x,z]=world(p,u,v),y=ground(x,z)-.10,top=base-.10*p.sy;
   if(top>y+.05)rows.push([x,z,(y+top)/2,.105*p.sx,top-y]);
   stones.push([x-.27,z+.12,.43,.27,.34,u],[x+.27,z-.08,.37,.21,.30,v]);
 }}
 const ledges=[[65.2,277.1,.9,.29,.68,.3],[66.64,278.1,1.04,.39,.79,1.9],[64.74,281,.78,.23,.51,.24],[61.13,281.5,.48,.19,.36,.44]];
 stones.push(...ledges);
 const obj=new T.Object3D();
 if(rows.length){
  const mesh=new T.InstancedMesh(new T.CylinderGeometry(1,1.13,1,8),new T.MeshLambertMaterial({color:'#76583b'}),rows.length);
  rows.forEach(([x,z,y,r,h],i)=>{obj.position.set(x,y,z);obj.rotation.set(0,0,0);obj.scale.set(r,h,r);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);});
  mesh.name='Pier timber footings';mesh.computeBoundingSphere();root.add(mesh);
 }
 const stoneMesh=new T.InstancedMesh(new T.SphereGeometry(1,9,6),new T.MeshLambertMaterial({color:'#ffffff'}),stones.length);
 const palette=['#918675','#b9a98c','#a49b88','#9d967e'];
 stones.forEach(([x,z,rx,ry,rz,r],i)=>{obj.position.set(x,ground(x,z)+ry*.26,z);obj.rotation.set(0,r,0);obj.scale.set(rx,ry,rz);obj.updateMatrix();stoneMesh.setMatrixAt(i,obj.matrix);stoneMesh.setColorAt(i,new T.Color(palette[i%palette.length]));});
 stoneMesh.name='Weathered low coastal rock shelves and pier footing stones';stoneMesh.computeBoundingSphere();root.add(stoneMesh);
 const pos=[],col=[],idx=[],N=36;const ink=new T.Color('#63503c');
 for(const p of POOL){const first=pos.length/3,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  for(const [j,r] of [.82,1,1.16,1.45].entries())for(let k=0;k<N;k++){
   const a=k*Math.PI*2/N,d=r*(1+.04*Math.sin(a*3+.4)),u=p.rx*d*Math.cos(a),v=p.rz*d*Math.sin(a),x=p.x+c*u+s*v,z=p.z-s*u+c*v;
   pos.push(x,ground(x,z)+.018,z);col.push(ink.r,ink.g,ink.b,[0,.22,.09,0][j]);
   if(j){const q=first+(j-1)*N+k,l=first+(j-1)*N+(k+1)%N;idx.push(q,l,q+N,l,l+N,q+N);}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,4));g.setIndex(idx);
 const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));m.name='Tide pool contact shadows';m.renderOrder=1;root.add(m);
}
function shadowSchools(T,root,ground){
 // Anonymous fish silhouettes beneath the surface (never reveal actual fish until reeled).
 const points=[[20.1,293.6],[25.8,295.2],[52.2,291.8],[56.2,298.3],[39,306]];
 const pos=[],idx=[];
 for(const [i,[cx,cz]] of points.entries())for(let j=0;j<3;j++){
  const x=cx+Math.sin(j*2.4+i)*1.2,z=cz+Math.cos(j*2.4+i)*.8;if(ground(x,z)>SEA-.3)continue;
  const yaw=.3+i*.48+j*.26,cs=Math.cos(yaw),sn=Math.sin(yaw),size=.34+j*.11;
  const add=(u,v)=>{pos.push(x+(u*cs-v*sn)*size,SEA-.035,z+(u*sn+v*cs)*size);return pos.length/3-1;};
  const c=add(0,0),first=c+1,N=12;for(let k=0;k<N;k++){const a=k*2*Math.PI/N;add(Math.cos(a),Math.sin(a)*.36);}
  for(let k=0;k<N;k++)idx.push(c,first+k,first+(k+1)%N);
  const tail=add(-.74,0),t1=add(-1.47,.38),t2=add(-1.47,-.38);idx.push(tail,t1,t2);
 }
 if(pos.length){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:'#1b5b69',transparent:true,opacity:.47,depthWrite:false,side:T.DoubleSide}));m.name='Underwater fish shadows';m.renderOrder=2;root.add(m);}
}
export async function buildRegion(ctx){
 const {T,root,p,terrain,ground,asset,picnicCloth}=ctx;
 shoreMaterial(T,terrain);water(T,root,p,ground);await paintWalks(ctx);
 // Existing previews are positioned at fixed Y. Match their original production approach logic.
 for(const q of PIER){
   const holder=root.children.find(o=>o.name==='Sunpetal_Fishing_Pier'&&Math.hypot(o.position.x-q.x,o.position.z-q.z)<.01);
   if(holder)holder.position.y=pierBase(q);
 }
 for(const q of POOL){const holder=root.children.find(o=>/^Tide_Pool_/.test(o.name)&&Math.hypot(o.position.x-q.x,o.position.z-q.z)<.01);if(holder){holder.scale.y=1.08;holder.position.y=ground(q.x,q.z)-.025;holder.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.name?.startsWith('Pool ')){m.color?.lerp(new T.Color('#58a5ad'),.48);m.roughness=.72;}});}}
 shadowsAndFootings(T,root,ground);shadowSchools(T,root,ground);
 // Independent, small shoreline scene sets made of existing assets.
 picnicCloth(8,262.7,'#91bfc3','#c5a877',2.8,2.15);
 const tasks=placements.map(([f,x,z,yaw,scale])=>asset(f,x,z,yaw,scale));
 for(const [f,x,z,yaw,s] of [['tg-bread_roll',7.4,262.55,.2,.67],['tg-cookie',8.1,262.85,0,.6],['kr-bowl',8.6,262.65,0,.4]])tasks.push(asset(f,x,z,yaw,s,ground(x,z)+.07));
 await Promise.all(tasks);
 document.body.dataset.beachPilots=JSON.stringify({piers:2,pools:2,palms:6,picnics:1,lookouts:1,fishShadowSchools:5,waterY:SEA});
}
