import {LOT_HALF,CELL,SIDE,SEGMENTS,terrainHeight,waterAt,terrainInternals} from './terrain-model.mjs';
const {index,coord,cellXY,quad,featureAtCell}=terrainInternals;
const surfaceTriangles=(i,j)=>{const [a,b,c,d]=quad(i,j);return [[a,c,b],[b,c,d]]};
function rawVertex(s,n){return [coord(n%SIDE),s.heights[n]/100,coord(Math.floor(n/SIDE))]}
function geometry(T,positions,indices=null,colors=null,uvs=null){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));if(indices)g.setIndex(indices);if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));if(uvs)g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));if(positions.length){g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()}return g
}
export function createHeightGeometry(T,s,{texture=false,worldX=0,worldZ=0}={}){
 const pos=[],cols=[],uv=[],inds=[],color=new T.Color(),wet=new T.Color(texture?'#bdab83':'#a88b64'),grass=new T.Color(texture?'#fff8ed':'#a5bd7b'),shade=new T.Color(texture?'#cad1ac':'#819c61');
 for(let j=0;j<SIDE;j++)for(let i=0;i<SIDE;i++){
  const x=coord(i),z=coord(j),y=s.heights[index(i,j)]/100;pos.push(x,y,z);uv.push((x+worldX)/3.7,-(z+worldZ)/3.7);
  const h=Math.abs(y),grain=.93+.07*Math.sin(i*1.73+j*.89)*Math.cos(j*.71),near=waterAt(s,x+.001,z+.001,{includeDry:true});
  color.copy(grass).lerp(shade,Math.min(.32,h*.13));if(near)color.lerp(wet,.36+Math.min(.34,near.depth*.6));color.multiplyScalar(grain);cols.push(color.r,color.g,color.b)
 }
 for(let j=0;j<SEGMENTS;j++)for(let i=0;i<SEGMENTS;i++)if(featureAtCell(s,i,j)?.kind!=='pool')for(const tri of surfaceTriangles(i,j))inds.push(...tri)
 return geometry(T,pos,inds,cols,uv)
}
function clipBelow(points,level){
 let out=[];for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],ina=a[1]<=level-.002,inb=b[1]<=level-.002;
  if(ina)out.push(a);
  if(ina!==inb){const t=(level-.002-a[1])/(b[1]-a[1]);out.push([a[0]+(b[0]-a[0])*t,level-.002,a[2]+(b[2]-a[2])*t])}
 }return out
}
export function createPondWaterGeometry(T,s,f){
 const pos=[],level=f.levelCm/100;
 for(const cell of f.cells){const [i,j]=cellXY(cell);for(const tri of surfaceTriangles(i,j)){
  const poly=clipBelow(tri.map(n=>rawVertex(s,n)),level);if(poly.length<3)continue;
  for(let k=1;k<poly.length-1;k++)for(const v of [poly[0],poly[k],poly[k+1]])pos.push(v[0],level+.004,v[2])
 }}return geometry(T,pos)
}
function plane(T,w,d,y,mat,x,z){const o=new T.Mesh(new T.PlaneGeometry(w,d),mat);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);return o}
function box(T,w,h,d,x,y,z,mat){const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);return o}
function makePool(T,f,materials){
 const [i0,j0,i1,j1]=f.rect,x0=coord(i0),x1=coord(i1),z0=coord(j0),z1=coord(j1),x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0,rim=f.rimCm/100,bottom=f.bottomCm/100,level=f.levelCm/100;
 const g=new T.Group();g.name='Rectangular tiled pool · '+f.id;const pickables=[],water=plane(T,w-.025,d-.025,level+.006,materials.poolWater,x,z);water.name='Pool water';water.renderOrder=12;water.userData.noCastShadow=true;g.add(water);pickables.push(water);
 const liner=plane(T,w,d,bottom,materials.liner,x,z);liner.name='Pool basin bottom';liner.receiveShadow=true;g.add(liner);pickables.push(liner);
 // The opaque vertical liner sides join the surrounding heightfield at rim y.
 const h=rim-bottom,cy=(rim+bottom)/2,t=.055,cap=.17;
 for(const side of [-1,1]){
  const xx=side<0?x0:x1,zz=side<0?z0:z1;
  g.add(box(T,t,h,d+t,xx,cy,z,materials.liner),box(T,w-t,h,t,x,cy,zz,materials.liner));
  g.add(box(T,cap,.09,d+cap,xx,rim+.025,z,materials.coping),box(T,w-cap,.09,cap,x,rim+.025,zz,materials.coping))
 }
 g.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=o!==water&&o!==liner}});return {group:g,pickables,water}
}
function disposeGeometry(o){o.traverse(n=>{if(n.isMesh||n.isLineSegments)n.geometry?.dispose()})}
export function createTerrainView({T,scene,session,worldX=0,worldZ=0,worldY=0,grassMap=null,grid=true}){
 const group=new T.Group();group.name='Personal terrain heightfield';group.position.set(worldX,worldY,worldZ);scene.add(group);
 const mats={
  land:new T.MeshStandardMaterial({vertexColors:true,map:grassMap||null,roughness:1}),
  pondWater:new T.MeshStandardMaterial({color:'#4cbdc5',transparent:true,opacity:.79,roughness:.21,metalness:.02,depthWrite:false,side:T.DoubleSide}),
  poolWater:new T.MeshStandardMaterial({color:'#53cddb',transparent:true,opacity:.76,roughness:.14,metalness:.02,depthWrite:false,side:T.DoubleSide}),
  liner:new T.MeshStandardMaterial({color:'#c4e5d7',roughness:.64,side:T.DoubleSide}),
  coping:new T.MeshStandardMaterial({color:'#e8dec0',roughness:.78}),
  grid:new T.LineBasicMaterial({color:'#718867',transparent:true,opacity:.30}),
  valid:new T.MeshBasicMaterial({color:'#65db99',transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide}),
  waterPreview:new T.MeshBasicMaterial({color:'#5bd7f0',transparent:true,opacity:.43,depthWrite:false,side:T.DoubleSide}),
  invalid:new T.MeshBasicMaterial({color:'#f35d66',transparent:true,opacity:.46,depthWrite:false,side:T.DoubleSide})
 };
 let groundMesh=null,waterGroup=null,gridMesh=null,pickables=[],ghost=null,shownGrid=grid;
 function showGrid(on){shownGrid=!!on;if(gridMesh)gridMesh.visible=shownGrid}
 function update(){
  for(const o of [groundMesh,waterGroup,gridMesh])if(o){o.removeFromParent();disposeGeometry(o)}
  const state=session.state;groundMesh=new T.Mesh(createHeightGeometry(T,state,{texture:!!grassMap,worldX,worldZ}),mats.land);groundMesh.name='Sculptable game terrain';groundMesh.receiveShadow=true;group.add(groundMesh);pickables=[groundMesh];
  waterGroup=new T.Group();waterGroup.name='Personal lot water features';
  for(const f of state.water){
   if(f.kind==='pool'){const {group:pool,pickables:ps}=makePool(T,f,mats);waterGroup.add(pool);pickables.push(...ps)}
   else{const g=createPondWaterGeometry(T,state,f);if(g.attributes.position.count){const water=new T.Mesh(g,mats.pondWater);water.name='Pond water · '+f.id;water.renderOrder=12;water.userData.noCastShadow=true;waterGroup.add(water);pickables.push(water)}else g.dispose()}
  }
  group.add(waterGroup);gridMesh=null;
  if(grid){const lines=[];for(let i=0;i<=SEGMENTS;i+=2)for(let j=0;j<SEGMENTS;j++){
    for(const [a,b] of [[[coord(i),coord(j)],[coord(i),coord(j+1)]],[[coord(j),coord(i)],[coord(j+1),coord(i)]]]){
     if(waterAt(state,(a[0]+b[0])/2,(a[1]+b[1])/2))continue;
     lines.push(a[0],terrainHeight(state,a[0],a[1])+.018,a[1],b[0],terrainHeight(state,b[0],b[1])+.018,b[1])
    }
   }const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(lines,3));gridMesh=new T.LineSegments(g,mats.grid);gridMesh.name='Terrain-following grid';group.add(gridMesh);gridMesh.visible=shownGrid
  }
  group.updateMatrixWorld(true)
 }
 function clearPreview(){if(ghost){ghost.removeFromParent();ghost.geometry.dispose();ghost=null}}
 function preview(plan,tool='raise'){
  clearPreview();if(!plan?.cells?.length)return;
  const state=session.state,pos=[];
  for(const n of plan.cells){const [i,j]=cellXY(n);for(const tri of surfaceTriangles(i,j))for(const k of tri){const v=rawVertex(state,k);const water=waterAt(state,v[0]+.001,v[2]+.001);pos.push(v[0],Math.max(v[1],water?.level??v[1])+.045,v[2])}}
  ghost=new T.Mesh(geometry(T,pos),plan.ok?(tool==='pond'||tool==='pool'?mats.waterPreview:mats.valid):mats.invalid);ghost.name=plan.ok?'Valid terrain footprint':'Blocked terrain footprint';ghost.renderOrder=30;group.add(ghost)
 }
 // Raycast actual triangle mesh and visible water; not a flat Y=0 plane.
 // Return local XZ and real surface height; pool bottom is available to furniture
 // placement, whose independent validator rejects wet or uneven footprints.
 function raycast(raycaster,{includeWater=true}={}){
  group.updateMatrixWorld(true);
  const list=includeWater?pickables:pickables.filter(o=>!/^Pool water|^Pond water/.test(o.name));
  const hit=raycaster.intersectObjects(list,false).find(h=>Math.abs(h.point.x-worldX)<=LOT_HALF+.001&&Math.abs(h.point.z-worldZ)<=LOT_HALF+.001);
  if(!hit)return null;return {x:hit.point.x-worldX,z:hit.point.z-worldZ,y:hit.point.y-worldY,point:hit.point}
 }
 function dispose(){clearPreview();group.removeFromParent();disposeGeometry(group);for(const m of Object.values(mats))m.dispose()}
 update();
 return {group,update,preview,clearPreview,showGrid,raycast,dispose,get groundMesh(){return groundMesh},get waterGroup(){return waterGroup}}
}
