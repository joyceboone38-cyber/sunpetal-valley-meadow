// Rear of the player-home district: fixed decorative cottage shells, shared
// green and garden lanes. Does not alter player lots, residents or save data.
export const REAR_COTTAGES=Object.freeze([
 {id:'rear-rose-bower',name:'Rose Bower Cottage',styleId:'west01',x:-28,z:-82.5,yaw:Math.PI/2,w:7.2,d:6.4,stories:1,roof:'rose',frontGable:true},
 {id:'rear-amber-gable',name:'Amber Gable Cottage',styleId:'eastlane01',x:28,z:-82.7,yaw:-Math.PI/2,w:7.3,d:6.7,stories:2,roof:'terra',frontGable:true},
 {id:'rear-honey-slope',name:'Honey Slope Cottage',styleId:'west02',x:-35,z:-100.1,yaw:0,w:7.6,d:6.4,stories:1,roof:'terra',frontGable:false},
 {id:'rear-petal-gable',name:'Petal Gable Cottage',styleId:'westlane04',x:-15,z:-100.3,yaw:0,w:7.6,d:6.5,stories:2,roof:'rose',frontGable:true},
 {id:'rear-sage-eaves',name:'Sage Eaves Cottage',styleId:'eastlane03',x:15.5,z:-100.3,yaw:0,w:8.0,d:6.5,stories:1,roof:'sage',frontGable:true},
 {id:'rear-silver-bower',name:'Silver Bower Cottage',styleId:'westlane01',x:35,z:-100.1,yaw:0,w:7.4,d:6.4,stories:1,roof:'slate',frontGable:true}
].map(b=>Object.freeze({...b,shop:false,rearNeighborhood:true})));
const point=(b,x,z)=>[b.x+Math.cos(b.yaw)*x+Math.sin(b.yaw)*z,b.z-Math.sin(b.yaw)*x+Math.cos(b.yaw)*z];
export const REAR_DOORS=Object.freeze(REAR_COTTAGES.map(b=>{const [x,z]=point(b,0,b.d/2+.87);return {id:b.id,name:b.name,x,z,decorative:true}}));
export const REAR_GARDEN={x:0,z:-91.3,rx:6.15,rz:5.0};
const ellipse=Array.from({length:25},(_,i)=>{let a=i*Math.PI*2/24;return [REAR_GARDEN.x+Math.sin(a)*REAR_GARDEN.rx,REAR_GARDEN.z+Math.cos(a)*REAR_GARDEN.rz]});
export const REAR_PATHS=Object.freeze([
 {id:'arrival-lane',width:1.65,points:[[0,-74.15],[.25,-77.7],[-.7,-81.4],[-.15,-86.3]]},
 {id:'garden-loop',width:1.52,points:ellipse,closed:true},
 {id:'west-terrace',width:1.5,points:[[-6.15,-91.3],[-11.2,-91.5],[-19.2,-92.7],[-27.4,-92.1],[-35,-94.2]]},
 {id:'east-terrace',width:1.5,points:[[6.15,-91.3],[12.3,-91.5],[19.7,-92.7],[27.5,-92.3],[35,-94.2]]},
 {id:'west-bower',width:1.2,points:[[-19.2,-92.7],[-21.1,-88.8],[-22.2,-85.1],[REAR_DOORS[0].x,REAR_DOORS[0].z]]},
 {id:'east-gable',width:1.2,points:[[19.7,-92.7],[22,-88.8],[22.4,-85.2],[REAR_DOORS[1].x,REAR_DOORS[1].z]]},
 {id:'honey-slope',width:1.20,points:[[-35,-94.2],[REAR_DOORS[2].x,REAR_DOORS[2].z]]},
 {id:'petal-gable',width:1.20,points:[[-19.2,-92.7],[-16.5,-93.6],[REAR_DOORS[3].x,REAR_DOORS[3].z]]},
 {id:'sage-eaves',width:1.20,points:[[19.7,-92.7],[17,-93.6],[REAR_DOORS[4].x,REAR_DOORS[4].z]]},
 {id:'silver-bower',width:1.20,points:[[35,-94.2],[REAR_DOORS[5].x,REAR_DOORS[5].z]]},
 {id:'north-seat-path',width:1.10,points:[[0,-96.3],[-.1,-98.4],[0,-100.9]]}
]);
export function curveRear(points,closed=false,spacing=.28){
 const out=[],n=points.length,at=i=>closed?points[(i+n-1)%(n-1)]:points[Math.max(0,Math.min(n-1,i))];
 for(let i=0;i<n-1;i++){const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2),steps=Math.max(1,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/spacing));for(let j=0;j<steps;j++){const t=j/steps,t2=t*t,t3=t2*t;out.push([0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(-a[k]+3*b[k]-3*c[k]+d[k])*t3)))}}
 out.push(points.at(-1).slice());return out;
}
const pathLines=REAR_PATHS.map(p=>({...p,pts:curveRear(p.points,p.closed)}));
const seg=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)};
export const rearPathClearance=(x,z)=>Math.min(...pathLines.flatMap(p=>p.pts.slice(1).map((b,i)=>seg(x,z,p.pts[i],b)-p.width)));
function rect(x,z,w,d,yaw=0,id=''){const a=(Math.abs(Math.cos(yaw))*w+Math.abs(Math.sin(yaw))*d)/2,b=(Math.abs(Math.sin(yaw))*w+Math.abs(Math.cos(yaw))*d)/2;return {minX:x-a,maxX:x+a,minZ:z-b,maxZ:z+b,id}}
// Measured actual modular shell geometry below player height: rear/side
// walls extend .083m and the front window/door fittings reach .401m.
function cottageFootprint(b){const [x,z]=point(b,0,.16);return rect(x,z,b.w+.22,b.d+.54,b.yaw,b.id)}
export const REAR_COTTAGE_FOOTPRINTS=Object.freeze(REAR_COTTAGES.map(cottageFootprint));
const inside=(r,x,z,margin=0)=>x>r.minX-margin&&x<r.maxX+margin&&z>r.minZ-margin&&z<r.maxZ+margin;
const ASSETS={
 flowerA:['Flower_3_Group','./layout-assets/Flower_3_Group.glb'],flowerB:['Flower_4_Group','./layout-assets/Flower_4_Group.glb'],
 flowering:['Forest_Blooming_Shrub','./layout-assets/Forest_Blooming_Shrub.glb'],hedge:['Forest_Soft_Shrub','./layout-assets/Forest_Soft_Shrub.glb'],
 lavender:['Lavender_Ready','./layout-assets/Lavender_Ready.glb'],chamomile:['Chamomile_Ready','./layout-assets/Chamomile_Ready.glb'],
 pink:['blossom','./layout-assets/petal-pink-v2.glb'],cream:['rear-cream-blossom','./layout-assets/cream-blossom-v2.glb'],
 oak:['rear-oak','./layout-assets/Oak_Far.glb'],stone:['rear-rock','./layout-assets/Rock_Medium_1.glb'],
 fence:['rear-fence','../environment/props/picket-fence-brown.glb'],lantern:['rear-lantern','./layout-assets/tp-street_lantern.glb'],
 bench:['parkbench','./layout-assets/Sunpetal_Picnic_Bench_SeatFit.glb']
};
function layout(){
 const a=[];
 function put(kind,x,z,w,h,d,yaw=0,solid=0,stretch=false,allowPath=false){
  const box=rect(x,z,w,d,yaw);if(box.minZ<-108||box.maxZ>-74.0||box.minX<-47||box.maxX>47)return;
  if(REAR_COTTAGE_FOOTPRINTS.some(b=>box.minX<b.maxX+.10&&box.maxX>b.minX-.10&&box.minZ<b.maxZ+.10&&box.maxZ>b.minZ-.10))return;
  if(!allowPath&&rearPathClearance(x,z)<(solid>0?Math.max(.12,solid):.25)+.25)return;
  a.push({kind,x,z,w,h,d,yaw,solid,stretch});
 }
 const flower=(x,z,i,scale=1)=>put((Math.abs(Math.round(x*17+z*31+i*7))%17===0)?'lavender':(Math.abs(Math.round(x*13-z*19+i))%5===0)?'flowerB':'flowerA',x,z,.78*scale,.52*scale,.72*scale,i*1.61,0);
 // Individual cottage front yards with a split fence, leafy borders and lamps.
 for(const [i,b] of REAR_COTTAGES.entries()){
  for(const side of [-1,1]){
   for(let j=0;j<3;j++){let [x,z]=point(b,side*(1.65+j*.69),b.d/2+.50+.12*Math.sin(i+j));flower(x,z,i*3+j,1+(.14*(j%2)));}
   let [x,z]=point(b,side*(b.w/2-.28),b.d/2+1.05);put('flowering',x,z,.83,.48,.72,i*.84+side,0);
   [x,z]=point(b,side*(b.w/2+.68),b.d/2+.18);put('hedge',x,z,.93,.46,.76,side*.78,0);
   [x,z]=point(b,side*2.60,b.d/2+1.78);put('fence',x,z,1.55,.66,.14,b.yaw,.14,true);
   [x,z]=point(b,side*1.83,b.d/2+1.80);flower(x,z,i*3+side+4,.78);
  }
 }
 // Garden's central pink blossom tree, perennial beds and two seats
 // inside the ring, facing towards the tree. Ring itself never blocked.
 put('pink',0,-91.3,5.7,5.8,5.6,.44,.48,false,true);
 for(let i=0;i<18;i++){const t=i/18*Math.PI*2,x=Math.cos(t)*2.05,z=-91.3+Math.sin(t)*1.8;if(Math.abs(x)>1.65&&Math.abs(z+91.3)<.75)continue;flower(x,z,i,1.05)}
 for(const side of [-1,1]){
  put('bench',side*3.12,-91.3,1.82,1.04,.82,side<0?Math.PI/2:-Math.PI/2,.47,false,true);
  for(const z of [-89.05,-93.55])put('flowering',side*3.35,z,.75,.42,.68,z*.8,0,false,true);
 }
 // North side garden seating and trees, behind the loop rather than a dead-end.
 put('bench',-2.7,-100.5,1.85,1.08,.86,0,.52);
 put('bench',2.7,-100.5,1.85,1.08,.86,0,.52);
 put('cream',-5.4,-102.5,4.5,4.5,4.4,1.1,.45);
 put('pink',5.4,-102.5,4.5,4.5,4.4,-.6,.45);
 for(let i=0;i<7;i++)for(const side of [-1,1])flower(side*(3.8+i*.38),-104+.28*Math.cos(i),i+3,.95);
 // Warm lanterns make the central avenue and west/east crossroads easy to find.
 for(const [i,[x,z]] of [[-3.05,-78.1],[3.05,-79.5],[-4,-84.2],[4.3,-84.5],[-10.6,-89.25],[10.6,-89.0],[-26,-89.3],[26,-89.3],[-37.8,-91.3],[38,-91.3],[-10,-96.4],[10,-96.4],[-1.95,-99.1],[1.95,-99.1]].entries()){
  put('lantern',x,z,.42,1.87,.42,0,.2);flower(x+.45*Math.sin(i),z+.5*Math.cos(i),i,.71);
 }
 // Soft tree-lined edges and broken borders, keeping back corners navigable.
 for(const side of [-1,1]){
  for(const [i,[x,z,h]] of [[42.8,-78,4.6],[39.4,-86.2,5.6],[44,-93,5.5],[44,-104.5,4.8],[24.3,-105.7,5.0],[8,-106.1,4.4],[11.9,-80.3,4.9],[18.7,-78.6,4.6]].entries()){
   put(i===0&&side>0?'cream':'oak',side*x,z,h*.86,h,h*.86,i+side,.48);
   for(let j=0;j<3;j++)flower(side*x+(j-1)*.65,z+1.2+.15*Math.sin(i+j),i+j,.9);
  }
  for(let i=0;i<9;i++){const x=side*(8.4+i*1.20),z=-77.0+.24*Math.sin(i*1.2+side);flower(x,z,i,.98);if(i%3===0)put('hedge',x,z-.72,.90,.43,.68,i*.8,0)}
  for(let i=0;i<7;i++){const x=side*(8.2+i*1.96),z=-86.3+.28*Math.sin(i+side);flower(x,z,i+3,.85);if(i%3===0)put('flowering',x,z-.48,.84,.4,.72,i*.5,0)}
  for(let i=0;i<10;i++){const x=side*(37+i*.85),z=-87.6+.3*Math.sin(i*.88);flower(x,z,i,.85)}
  for(let i=0;i<8;i++){const x=side*(8.5+i*1.7),z=-106.5+.12*Math.sin(i);flower(x,z,i,.85)}
  for(let i=0;i<5;i++){const x=side*45.5,z=-79.7-i*5.2;put('hedge',x,z,1.14,.5,.87,i*.8,0);put('stone',x-side*.6,z+.65,.52,.30,.50,i,.15)}
 }
 return a;
}
export const REAR_LAYOUT=Object.freeze(layout());
export function rearFootprints(rows=REAR_LAYOUT,cottages=REAR_COTTAGES){return [...cottages.map(cottageFootprint),...rows.filter(a=>a.kind==='fence'||a.kind==='bench').map(a=>rect(a.x,a.z,a.w,a.d,a.yaw,a.kind))]}
export function rearCircles(rows=REAR_LAYOUT){return rows.filter(a=>a.solid>0&&a.kind!=='fence'&&a.kind!=='bench').map(a=>({x:a.x,z:a.z,r:a.solid,name:'Rear garden '+a.kind}))}
export function rearDecorBlock(x,z,r=.2,rows=REAR_LAYOUT,footprints=rearFootprints(rows)){
 if(z>-73.9)return null;
 return rearPathClearance(x,z)<r+.12||footprints.some(f=>inside(f,x,z,r))||rows.some(a=>inside(rect(a.x,a.z,a.w,a.d,a.yaw),x,z,r+.04))?'Keep the neighborhood houses and garden fixtures clear.':null
}
function pathMesh(T,path,material){
 const points=curveRear(path.points,path.closed),positions=[],uv=[],index=[];
 for(let i=0;i<points.length;i++){const p=points[i],a=points[i?i-1:path.closed?points.length-2:0],b=points[i===points.length-1?path.closed?1:i:i+1],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,edge=path.width*(1+.028*Math.sin(i*.82)+.017*Math.sin(i*1.81));for(const s of [-1,1]){const x=p[0]-s*dz/l*edge,z=p[1]+s*dx/l*edge;positions.push(x,.030,z);uv.push(x/3.2,-z/3.2)}if(i){const j=i*2;index.push(j-2,j-1,j,j-1,j+1,j)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();const m=new T.Mesh(g,material);m.name='Rear village path '+path.id;m.receiveShadow=true;m.userData.noCastShadow=true;return m;
}
function instances(T,source,rows){
 source.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(source),size=bounds.getSize(new T.Vector3()),mid=bounds.getCenter(new T.Vector3()),inv=source.matrixWorld.clone().invert(),group=new T.Group();
 source.traverse(mesh=>{if(!mesh.isMesh||!mesh.geometry)return;const material=Array.isArray(mesh.material)?mesh.material:mesh.material,inst=new T.InstancedMesh(mesh.geometry,material,rows.length),local=inv.clone().multiply(mesh.matrixWorld);inst.name='Rear garden '+rows[0].kind;inst.receiveShadow=true;inst.castShadow=['pink','cream','oak','bench','lantern','fence'].includes(rows[0].kind);if(!inst.castShadow)inst.userData.noCastShadow=true;
  for(const [i,r] of rows.entries()){const scale=r.stretch?new T.Vector3(r.w/Math.max(.001,size.x),r.h/Math.max(.001,size.y),r.d/Math.max(.001,size.z)):new T.Vector3().setScalar(Math.min(r.w/Math.max(.001,size.x),r.h/Math.max(.001,size.y),r.d/Math.max(.001,size.z)));const transform=new T.Matrix4().compose(new T.Vector3(r.x,.032,r.z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),r.yaw),scale).multiply(new T.Matrix4().makeTranslation(-mid.x,-bounds.min.y,-mid.z)).multiply(local);inst.setMatrixAt(i,transform)}
  inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();group.add(inst);
 });return group;
}
export async function mountResidentialNeighborhood({T,root,assets,loadAsset,loader,buildHouse,lampGlows=[],pathMaterial,stoneMat}){
 const garden=new T.Group();garden.name='Sunpetal rear cottage neighborhood';root.add(garden);
 const mat=pathMaterial??stoneMat;if(!mat)throw Error('Shared cobblestone material required');
 for(const [i,p] of REAR_PATHS.entries()){const mesh=pathMesh(T,p,mat);mesh.position.y=.0025*(i+1);garden.add(mesh);} // no coplanar overlap artefacts at path junctions
 const bedMat=new T.MeshStandardMaterial({color:'#8f7650',roughness:1});
 const centerBed=new T.Mesh(new T.CircleGeometry(1,48),bedMat);centerBed.rotation.x=-Math.PI/2;centerBed.position.set(0,.026,-91.3);centerBed.scale.set(2.67,2.28,1);centerBed.name='Shared blossom garden bed';centerBed.receiveShadow=true;centerBed.userData.noCastShadow=true;garden.add(centerBed);
 const built=[],failed=[];
 // The live plaza's established modular-building assembler is intentionally
 // reused: identical cream plaster, timber frames, door and actual glass, no new paid assets.
 for(const spec of REAR_COTTAGES){try{const b={...spec};buildHouse(b);built.push(b)}catch(e){failed.push(spec.id);console.warn('Rear cottage import failed',spec.id,e)}}
 const byKind=new Map();for(const a of REAR_LAYOUT){if(!byKind.has(a.kind))byKind.set(a.kind,[]);byKind.get(a.kind).push(a)}
 const loaded=[];
 await Promise.all([...byKind].map(async([kind,rows])=>{
  try{const [key,url]=ASSETS[kind];let source=assets?.get(key);if(!source)source=loadAsset?await loadAsset(key,url):(await loader.loadAsync(url)).scene;const obj=await source;// Spatially cull the denser flowers and tree crowns in normal player view.
   const chunks=['flowerA','flowerB','lavender','pink','cream','oak'].includes(kind)?[rows.filter(r=>r.x< -12),rows.filter(r=>r.x>=-12&&r.x<=12),rows.filter(r=>r.x>12)]:[rows];
   for(const chunk of chunks)if(chunk.length)garden.add(instances(T,obj,chunk));loaded.push(...rows);if(kind==='lantern')for(const r of rows)lampGlows.push({parent:garden,x:r.x,y:1.55,z:r.z,kind:'garden'});}
  catch(e){failed.push(kind);console.warn('Rear garden asset unavailable',kind,e)}
 }));
 garden.updateMatrixWorld(true);
 const footprints=rearFootprints(loaded,built),circles=rearCircles(loaded);
 return {root:garden,built,loaded,failed,footprints,circles,doorStands:REAR_DOORS.filter(d=>built.some(b=>b.id===d.id)),decorateBlock:(x,z,r)=>rearDecorBlock(x,z,r,loaded,footprints)};
}
