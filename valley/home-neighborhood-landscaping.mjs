// Sunpetal Valley: shared gardens in front of and between the two player lots.
// Only new common-ground scenery + ground-level paths. Never edits saved lot layouts.
export const HOME_GARDEN_PATHS=Object.freeze([
 {id:'central',width:1.58,points:[[0,-45.4],[0,-48.4],[.16,-51.1],[-.24,-55.7],[.30,-60.8],[-.32,-65.2],[.22,-69.4],[0,-74.2]]},
 {id:'joy-frontage',width:1.20,points:[[0,-49.25],[-2.1,-49.65],[-5.3,-50.85],[-9.1,-51.25],[-13.1,-51.05],[-16.0,-51.6]]},
 {id:'taylor-frontage',width:1.20,points:[[0,-49.25],[2.15,-49.7],[5.4,-50.85],[9.2,-51.3],[13.0,-51.00],[16.0,-51.6]]}
]);
export const HOME_GARDEN_ASSETS=Object.freeze({
 flowerA:'./layout-assets/Flower_3_Group.glb',
 flowerB:'./layout-assets/Flower_4_Group.glb',
 flowering:'./layout-assets/Forest_Blooming_Shrub.glb',
 hedge:'./layout-assets/Forest_Soft_Shrub.glb',
 lavender:'./layout-assets/Lavender_Ready.glb',
 chamomile:'./layout-assets/Chamomile_Ready.glb',
 stone:'./layout-assets/Rock_Medium_1.glb',
 blossomPink:'./layout-assets/petal-pink-v2.glb',
 blossomCream:'./layout-assets/cream-blossom-v2.glb',
 oak:'./layout-assets/Oak_Far.glb',
 fence:'../environment/props/picket-fence-brown.glb',
 lantern:'./layout-assets/tp-street_lantern.glb'
});
const LOTS=Object.freeze([{x:-16,z:-62,w:25,d:24},{x:16,z:-62,w:25,d:24}]);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const segment=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],u=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a[0]-u*dx,z-a[1]-u*dz)};
export function curvePoints(points,spacing=.30){
 const result=[];
 for(let i=0;i<points.length-1;i++){
  const p=points[Math.max(0,i-1)],a=points[i],b=points[i+1],q=points[Math.min(points.length-1,i+2)],n=Math.max(2,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/spacing));
  for(let j=0;j<n;j++){const t=j/n,t2=t*t,t3=t2*t;result.push([0,1].map(k=>.5*((2*a[k])+(-p[k]+b[k])*t+(2*p[k]-5*a[k]+4*b[k]-q[k])*t2+(-p[k]+3*a[k]-3*b[k]+q[k])*t3)))}
 }
 result.push(points.at(-1).slice());return result;
}
export function pathStrip(path){
 const points=curvePoints(path.points),positions=[],uv=[],indices=[];
 for(let i=0;i<points.length;i++){const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;
  const edge=path.width*(1+.035*Math.sin(i*.87)+.023*Math.sin(i*1.81)),nx=-dz/l,nz=dx/l;
  for(const s of [-1,1]){const x=p[0]+s*nx*edge,z=p[1]+s*nz*edge;positions.push(x,path.y??(path.id==='central'?.030:path.id==='joy-frontage'?.037:.044),z);uv.push(x/3.2,-z/3.2)}
  if(i){const j=i*2;indices.push(j-2,j-1,j,j-1,j+1,j)}
 }
 return {positions,uv,indices,points};
}
const pathLines=HOME_GARDEN_PATHS.map(p=>({width:p.width,pts:curvePoints(p.points)}));
export function homeGardenPathClearance(x,z){return Math.min(...pathLines.flatMap(p=>p.pts.slice(1).map((b,i)=>segment(x,z,p.pts[i],b)-p.width*1.065)))}
export function withinPrivateLot(x,z,r=0){return LOTS.some(l=>Math.abs(x-l.x)<l.w/2+r&&Math.abs(z-l.z)<l.d/2+r)}
// All solid scenery has explicit conservative collision radii. The curving cobbles themselves are decorative, walkable ground.
function gardenLayout(){
 const out=[];let nr=0;
 const put=(kind,x,z,w,h,d,yaw=0,solid=0,extra={})=>{const foot=Math.max(w,d)*.5;
  // A fence runs parallel to the central/property edge: its long dimension isn't its cross-lot width.
  const hx=(Math.abs(Math.cos(yaw))*w+Math.abs(Math.sin(yaw))*d)/2,
  hz=(Math.abs(Math.sin(yaw))*w+Math.abs(Math.cos(yaw))*d)/2;
  if(LOTS.some(l=>Math.abs(x-l.x)<l.w/2+hx+.03&&Math.abs(z-l.z)<l.d/2+hz+.03))throw Error('Garden scenery encroaches: '+kind+' '+x+','+z);
  if(z-hz<-74.01||z+hz>-45.12)throw Error('Garden scenery beyond front garden: '+kind);
  if(!extra.ignorePath&&homeGardenPathClearance(x,z)<Math.min(foot,.38)+.13)return false;
  out.push({id:'garden-'+(++nr),kind,x,z,w,h,d,yaw,solid,stretch:!!extra.stretch,shadow:!!extra.shadow});return true};
 const flower=(x,z,i,s=1)=>put(i%5===0?'flowerB':'flowerA',x,z,.58*s,.47*s,.55*s,(i*1.77)%6.28,0);
 for(const side of [-1,1]){
  // Narrow common frontage between plaza boundary and private lot line.
  // Scalloped, uneven ribbons leave the two broad branch approaches open.
  const front=[5.7,7.3,9.0,11.0,12.7,14.8,17.7,19.65,21.45,23.25,25.10,27.0];
  for(let i=0;i<front.length;i++){
   const x=side*front[i],z=-49.03+.13*Math.sin(i*1.9+side);
   if(i%4===0){put('flowering',x,z,.80,.42,.66,i*.8,0)}
   else if(i%4===2){flower(x,z,i,1.12)}
   else{flower(x,z,i,.92);if(i%3===1)flower(x+side*.47,z-.22,i+1,.68)}
  }
  // Low, lush entrance drifts flank the path beyond the gate footprint.
  // Broad shrubs underneath bloom groups read as contiguous garden beds.
  for(const [i,z] of [-45.90,-46.65,-47.38].entries()){
   const x=side*(2.76+.22*Math.sin(i*1.7));
   put(i===1?'hedge':'flowering',x,z,.98,.49,.74,0,0,{stretch:true});
   put('flowerB',x-side*.17,z-.16,.84,.58,.78,side*.2,0);
   if(i===1)put('flowerA',x+side*.24,z+.12,.59,.72,.56,0,0);
  }
  // Along the slim common frontage keep flowers gathered into sweeps, not tiny dots.
  for(const [i,x0] of [6.5,8.1,10.1,11.9,13.7,15.3,18.6,20.4,22.3,24.2,26.1].entries()){
   const x=side*x0,z=-49.18+.10*Math.sin(i*2.2);
   if(i%5===0)put('flowerA',x,z,1.01,.40,.63,0,0,{stretch:true});
   put('flowerA',x+side*.16,z+.04,.81,.54,.70,0,0);
  }
  // Small groups of upright plants, paired with stone and flowers rather than a wall of shrubs.
  for(const [i,z] of [-55.2,-57.0,-59.75,-62.1,-64.6,-67.1,-69.7,-72.0].entries()){
   const x=side*(2.86-.07*Math.sin(i*1.7));
   if(i===1||i===5)put('flowering',x,z,.82,.44,.78,i*.9,0);
   else if(i===3){put('lavender',x,z,.38,.49,.38,i*.7,0);flower(x-side*.20,z-.43,i,.72)}
   else flower(x,z,i,1.04);
  }
  // Fuller mixed-height flower ribbons on the inner edge of the shared corridor.
  // Gaps at the doors/branches and lanterns remain intentionally open.
  for(const [i,z] of [-55.95,-58.55,-61.1,-63.35,-66.1,-68.2,-71.1,-72.7].entries()){
   const x=side*(2.44+.13*Math.sin(i*2.4));flower(x,z,i+3,.94);
   if(i===2||i===5)put('flowering',side*2.86,z+.48,.72,.43,.72,i*.7,0);
  }
  // Layer broad irregular green drifts behind pink/cream blooms and taller accents.
  // A little edge clearance is retained; lantern baselines and fences are unchanged.
  for(const [i,z] of [-55.0,-56.0,-56.9,-58.4,-59.3,-60.5,-61.8,-62.65,-63.5,-65.0,-65.9,-68.35,-69.25,-70.25,-71.2,-72.0,-72.85].entries()){
   const x=side*(2.84+.04*Math.sin(i*2.05));
   if(i%4===0)put('hedge',x,z,.88,.39,.91,side*.12,0,{stretch:true});
   const fx=side*(2.52+.08*Math.sin(i*1.7));
   put('flowerA',fx,z+.08,.82,.59,.74,side*.22,0);
   if(i===9)put('flowerA',side*2.77,z-.19,.70,.60,.67,0,0);
  }
  // Thin short fence segments only along the central lot edge, with gaps for access.
  for(const z of [-57.75,-64.1,-70.7])put('fence',side*3.12,z,1.75,.67,.13,Math.PI/2,.12,{stretch:true,shadow:true});
  // Warm wayfinding lanterns in the common garden, not duplicate gate lanterns.
  for(const z of [-54.4,-67.4])put('lantern',side*2.83,z,.42,1.86,.42,0,.19,{shadow:true});
  // Outside of each private lot: shaded garden shoulder without occupying build soil.
  for(const [i,z] of [-52.0,-55.1,-58.2,-61.9,-65.2,-68.6,-71.7].entries()){
   const x=side*(29.43+(i%2)*.24);
   if(i%3!==1)put(i%3===0?'flowering':'hedge',x,z,.98,.46,.82,(i*1.2)%6.28,0);
   flower(x+side*.72,z+.45,i+1,1.08);if(i%2===0)flower(x+side*.44,z-.57,i,.72);
   if(i===1||i===4)put('stone',x+side*.81,z-.84,.61,.30,.49,i*.42,.12);
  }
  // Two broader flowering crowns match the approved photo; lower-poly oaks fill the outer skyline.
  put(side<0?'blossomPink':'blossomCream',side*34.5,-56.8,5.6,5.2,5.5,side*.6,.55,{shadow:true,ignorePath:true});
  for(const [i,[x,z,h]] of [[37.6,-51.9,4.5],[35.2,-64.1,5.7],[42.3,-59.2,5.9],[38.1,-70.7,5.1],[45.2,-70.0,6.1]].entries()){
   put('oak',side*x,z,h*.81,h,h*.84,i*1.67+side,.42,{shadow:i<2,ignorePath:true});
  }
 }
 return out;
}
export const HOME_GARDEN_LAYOUT=Object.freeze(gardenLayout());
export function homeGardenObstacles(layout=HOME_GARDEN_LAYOUT){
 const out=[];
 for(const a of layout){if(!(a.solid>0))continue;
  if(a.kind==='fence'){for(let t=-a.w*.5+.10;t<=a.w*.5-.08;t+=.31)out.push({x:a.x+Math.cos(a.yaw)*t,z:a.z-Math.sin(a.yaw)*t,r:a.solid,name:'Home garden fence'})}
  else out.push({x:a.x,z:a.z,r:a.solid,name:'Home garden '+a.kind});
 }return out;
}
// For town's existing Decorate validation; unlike the physical obstruction, low flowers are protected scenery.
export function homeGardenDecorBlock(x,z,r=.2,layout=HOME_GARDEN_LAYOUT){
 return layout.some(a=>{
  const c=Math.cos(a.yaw),s=Math.sin(a.yaw),dx=x-a.x,dz=z-a.z,u=dx*c-dz*s,v=dx*s+dz*c;
  // Only reserve the actual common-area footprint; do not prevent saved/private lot edits.
  if(withinPrivateLot(x,z,0))return false;
  return Math.abs(u)<a.w/2+r+.08&&Math.abs(v)<a.d/2+r+.08;
 })?'Keep the shared home garden scenery clear.':null;
}
export function createHomeCobbleTexture(T){
 const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d'),N=512,cols=8,rows=8,w=N/cols,h=N/rows;
 ctx.fillStyle='#c3a48b';ctx.fillRect(0,0,N,N);
 const rand=(a,b,c=0)=>{const f=Math.sin(a*81.731+b*31.34+c*19.71+11.29)*43758.5453;return f-Math.floor(f)};
 const wrap=(i,n)=>((i%n)+n)%n,pal=['#e9c7a8','#edcfb5','#dbb79b','#e9c2a4','#dcb99c','#ecd5bb','#d8af93','#efd2ad'];
 // Irregular periodic Voronoi cobbles fit together like hand-set stones rather
 // than a pattern of circular dots. Narrow mortar joints and rounded corners.
 const seed=(i,j)=>{const u=wrap(i,cols),v=wrap(j,rows);return [(i+.50+(v%2)*.39)*w+(rand(u,v,1)-.5)*w*.43,(j+.50)*h+(rand(u,v,2)-.5)*h*.43]};
 function clip(poly,px,py,nx,ny){const a=[];for(let k=0;k<poly.length;k++){const p=poly[k],q=poly[(k+1)%poly.length],dp=(p[0]-px)*nx+(p[1]-py)*ny,dq=(q[0]-px)*nx+(q[1]-py)*ny;if(dp<=0)a.push(p);if((dp<0)!==(dq<0)){const t=dp/(dp-dq);a.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return a}
 for(let j=-1;j<=rows;j++)for(let i=-1;i<=cols;i++){
  const u=wrap(i,cols),v=wrap(j,rows),[cx,cy]=seed(i,j);
  let poly=[[cx-w*1.6,cy-h*1.6],[cx+w*1.6,cy-h*1.6],[cx+w*1.6,cy+h*1.6],[cx-w*1.6,cy+h*1.6]];
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){if(!a&&!b)continue;const p=seed(i+a,j+b);poly=clip(poly,(cx+p[0])/2,(cy+p[1])/2,p[0]-cx,p[1]-cy)}
  if(poly.length<3)continue;const points=poly.map(p=>[cx+(p[0]-cx)*.933,cy+(p[1]-cy)*.933]);
  const shape=()=>{ctx.beginPath();for(let k=0;k<points.length;k++){const n=points.length,a=points[k],b=points[(k+1)%n],p=points[(k+n-1)%n],s=[a[0]*.79+p[0]*.21,a[1]*.79+p[1]*.21],e=[a[0]*.79+b[0]*.21,a[1]*.79+b[1]*.21];if(k===0)ctx.moveTo(...s);else ctx.lineTo(...s);ctx.quadraticCurveTo(...a,...e)}ctx.closePath()};
  ctx.save();ctx.translate(0,2);shape();ctx.fillStyle='#947b69';ctx.fill();ctx.restore();
  shape();ctx.fillStyle=pal[Math.floor(rand(u,v,1)*pal.length)];ctx.fill();
  ctx.save();ctx.clip();const shade=ctx.createLinearGradient(cx-20,cy-27,cx+18,cy+35);shade.addColorStop(0,'#fff1d270');shade.addColorStop(.55,'#fff7e200');shade.addColorStop(1,'#92705b28');ctx.fillStyle=shade;ctx.fillRect(cx-w,cy-h,w*2,h*2);
  for(let k=0;k<16;k++){ctx.fillStyle=k%2?'#ba987522':'#fff3d936';const xx=cx+(rand(u,v,k*3+22)-.5)*w,yy=cy+(rand(u,v,k*3+24)-.5)*h;ctx.beginPath();ctx.ellipse(xx,yy,1+rand(u,v,k+29)*1.8,.8,0,0,6.28);ctx.fill()}ctx.restore();
  shape();ctx.strokeStyle='#ead0b87a';ctx.lineWidth=1.1;ctx.stroke();
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex;
}
function pathMesh(T,path,material){
 const p=pathStrip(path),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(p.uv,2));g.setIndex(p.indices);g.computeVertexNormals();const m=new T.Mesh(g,material);m.name='Home garden path '+path.id;m.receiveShadow=true;m.castShadow=false;m.userData.noCastShadow=true;return m;
}
// Existing approved GLBs, one load and one instanced draw per primitive/material.
// Every transform uses the real source bounds, not guessed coordinates.
function instanceAsset(T,source,rows,treeBreeze){
 source.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(source),size=bounds.getSize(new T.Vector3()),mid=bounds.getCenter(new T.Vector3()),inv=new T.Matrix4().copy(source.matrixWorld).invert(),group=new T.Group(),meshes=[];
 source.traverse(o=>{if(o.isMesh&&o.geometry)meshes.push(o)});
 const windSource=treeBreeze&&/^(blossomPink|blossomCream|oak)$/.test(rows[0].kind)?treeBreeze.describe(source):null;
 for(const mesh of meshes){const i=new T.InstancedMesh(mesh.geometry,mesh.material,rows.length),local=new T.Matrix4().multiplyMatrices(inv,mesh.matrixWorld);i.name='Garden '+rows[0].kind;const shadow=rows.some(r=>r.shadow);if(windSource)treeBreeze.applyPart(i,treeBreeze.preparePart(mesh.geometry,mesh.material,windSource.bounds,windSource.relative(mesh),{shadows:shadow}));i.castShadow=shadow;i.receiveShadow=true;
  if(!shadow)i.userData.noCastShadow=true; // keep receiving terrain/tree shadows, but skip extra shadow passes
  for(let j=0;j<rows.length;j++){
   const r=rows[j],scale=r.stretch?new T.Vector3(r.w/Math.max(.001,size.x),r.h/Math.max(.001,size.y),r.d/Math.max(.001,size.z)):new T.Vector3().setScalar(Math.min(r.w/Math.max(.001,size.x),r.h/Math.max(.001,size.y),r.d/Math.max(.001,size.z)));
   const pivot=new T.Matrix4().compose(new T.Vector3(r.x,.031,r.z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),r.yaw),scale),offset=new T.Matrix4().makeTranslation(-mid.x,-bounds.min.y,-mid.z);
   i.setMatrixAt(j,pivot.multiply(offset).multiply(local));
  }
  i.instanceMatrix.needsUpdate=true;i.computeBoundingSphere();group.add(i);
 }return group;
}
export async function mountHomeNeighborhood({T,root,loader,extraObstacles=[],lampGlows=[],playerHomes=null,treeBreeze=null}){
 const garden=new T.Group();garden.name='Sunpetal shared home neighborhood gardens';root.add(garden);
 const mat=new T.MeshStandardMaterial({map:createHomeCobbleTexture(T),roughness:.94,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 for(const p of HOME_GARDEN_PATHS)garden.add(pathMesh(T,p,mat));
 // Ready-made home entry connections only. Custom-built lots retain their existing saved layout.
 // Never pave crop soil (farm system's permitted z<-55.5), and stop at any actual structure.
 for(const h of playerHomes?.residences??[]){if(h.prefab||!h.q||!h.entry||!h.lot)continue;
  const x0=h.lot.x,z0=-51.6,x1=h.entry.x,z1=Math.max(-55.38,Math.min(-51.62,h.entry.z+.15));if(Math.abs(z1-z0)<.12&&Math.abs(x1-x0)<.12)continue;
  const points=[[x0,z0],[(x0+x1)/2,z0+(z1-z0)*.45],[x1,z1]],p={id:h.lot.player+'-ready-home',width:.95,points,y:.051};
  if(curvePoints(points,.25).some(([x,z])=>playerHomes.decorateBlock(x,z,.96)))continue;
  garden.add(pathMesh(T,p,mat));
 }
 const byKind=new Map();for(const a of HOME_GARDEN_LAYOUT){if(!byKind.has(a.kind))byKind.set(a.kind,[]);byKind.get(a.kind).push(a)}
 const loaded=[],failed=[];await Promise.all([...byKind].map(async([kind,rows])=>{
  try{const gltf=await loader.loadAsync(HOME_GARDEN_ASSETS[kind]),g=instanceAsset(T,gltf.scene,rows,treeBreeze);garden.add(g);loaded.push(...rows);
   if(kind==='lantern')for(const r of rows)lampGlows.push({parent:garden,x:r.x,y:1.55,z:r.z,kind:'garden'});
  }catch(e){failed.push(kind);console.warn('Home garden asset unavailable:',kind,e)}
 }));
 const obstacles=homeGardenObstacles(loaded);extraObstacles.push(...obstacles);
 if(typeof document!=='undefined'){document.body.dataset.homeGardenAssets=String(loaded.length);document.body.dataset.homeGardenMissing=failed.join(',');document.body.dataset.homeGardenPaths=String(HOME_GARDEN_PATHS.length)}
 garden.updateMatrixWorld(true);
 return {root:garden,pathMaterial:mat,loaded,failed,obstacles,decorateBlock:(x,z,r)=>homeGardenDecorBlock(x,z,r,loaded)};
}
