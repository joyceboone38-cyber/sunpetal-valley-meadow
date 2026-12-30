// Plaza-side entrance gardens, separate from editable private lots and gate fence.
// Uses existing canonical grass material and approved garden assets.
const TAU=Math.PI*2;
export const COURTYARD_ASSETS=Object.freeze({flowerA:'./layout-assets/Flower_3_Group.glb',flowerB:'./layout-assets/Flower_4_Group.glb',flowering:'./layout-assets/Forest_Blooming_Shrub.glb',hedge:'./layout-assets/Forest_Soft_Shrub.glb',lavender:'./layout-assets/Lavender_Ready.glb',blossomPink:'./layout-assets/petal-pink-v2.glb',lantern:'./layout-assets/tp-street_lantern.glb'});
export const COURTYARD_BEDS=Object.freeze([{x:-7.85,z:-37.65,rx:3.76,rz:2.48,phase:.35},{x:7.85,z:-37.65,rx:3.75,rz:2.50,phase:2.15}]);
export function bedOutline(b,n=52){return Array.from({length:n},(_,i)=>{const t=TAU*i/n,k=1+.056*Math.cos(3*t+b.phase)+.035*Math.sin(2*t-b.phase);return [b.x+b.rx*Math.cos(t)*k,b.z+b.rz*Math.sin(t)*k]})}
export function pointInBed(x,z,b){const q=bedOutline(b);let inside=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const [a,c]=q[i],[d,e]=q[j];if((c>z)!=(e>z)&&x<(d-a)*(z-c)/(e-c)+a)inside=!inside}return inside}
const distance=(x,z,p,q)=>{const dx=q[0]-p[0],dz=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(x-p[0]-dx*t,z-p[1]-dz*t)};
export function courtyardBlocked(x,z,r=.2){return COURTYARD_BEDS.some(b=>pointInBed(x,z,b)||bedOutline(b).some((p,i,a)=>distance(x,z,p,a[(i+1)%a.length])<r+.14))}
export function courtyardObstacles(){const out=[];for(const b of COURTYARD_BEDS){const q=bedOutline(b);for(let i=0;i<q.length;i+=2){const [x,z]=q[i];out.push({x,z,r:.42,name:'Stone-edged entrance garden'})}for(const d of [-1.8,0,1.8])out.push({x:b.x+d,z:b.z,r:1.24,name:'Raised entrance garden'})}return out}
export function courtyardLayout(){const out=[];for(const [bi,b] of COURTYARD_BEDS.entries()){
 const put=(kind,x,z,w,h,d,yaw=0,shadow=false)=>out.push({kind,x,z,w,h,d,yaw,shadow});
 put('blossomPink',b.x+(bi?.24:-.22),b.z-.37,4.7,4.55,4.7,bi*1.1+.4,true);
 // Soft, interleaved drifts on the grass islands, not random isolated decoration.
 for(let i=0;i<14;i++){const t=TAU*i/14+.13*bi,rr=.74+.035*Math.sin(i*2.1),x=b.x+b.rx*Math.cos(t)*rr,z=b.z+b.rz*Math.sin(t)*rr;
  put(i%4===0?'flowerB':'flowerA',x,z,1.13,.67,1.08,i*1.4);
  if(i%3===0)put('flowering',b.x+b.rx*Math.cos(t+.14)*.52,b.z+b.rz*Math.sin(t+.14)*.52,1.26,.62,1.09,i*.7);
  else if(i%3===1)put('hedge',b.x+b.rx*Math.cos(t+.18)*.46,b.z+b.rz*Math.sin(t+.18)*.46,1.25,.53,1.08,i*.9);
 }
 for(const t of [1.0,3.35])put('lavender',b.x+b.rx*Math.cos(t)*.53,b.z+b.rz*Math.sin(t)*.53,.69,.81,.69,t);
 // Lamp sits within raised bed on the outward-south corner, beside clear cobbled approach.
 put('lantern',b.x+(bi?1:-1)*1.82,b.z+1.16,.44,1.94,.44,0,true);
}return out}
export const COURTYARD_LAYOUT=Object.freeze(courtyardLayout());
// Shared ground meshes: top grass + tiled, chamfered limestone perimeter.
export function courtyardBedGeometry(b){const pts=bedOutline(b),n=pts.length,positions=[b.x,.14,b.z],uv=[b.x/3.7,-b.z/3.7],indices=[];
 for(const [x,z] of pts){positions.push(x,.14,z);uv.push(x/3.7,-z/3.7)}
 for(let i=0;i<n;i++)indices.push(0,(i+1)%n+1,i+1);
 const curb={positions:[],indices:[],colors:[]},palette=[[.73,.63,.48],[.82,.72,.56],[.78,.67,.52],[.71,.60,.47]];
 for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n],a=[p[0]*.975+q[0]*.025,p[1]*.975+q[1]*.025],c=[p[0]*.025+q[0]*.975,p[1]*.025+q[1]*.975],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz),nx=dz/l,nz=-dx/l,o=curb.positions.length/3;
  // Each block is a short trapezoid with beveled upper shoulders and fine stone joints.
  for(const k of [a,c])for(const [w,y] of [[-.12,.025],[.12,.025],[.12,.17],[.085,.225],[-.085,.225],[-.12,.17]]){curb.positions.push(k[0]+w*nx,y,k[1]+w*nz);curb.colors.push(...palette[(i*7+(i%3))%palette.length])}
  for(let j=0;j<6;j++){const k=(j+1)%6;curb.indices.push(o+j,o+k,o+j+6,o+k,o+k+6,o+j+6)}
  for(let j=1;j<5;j++)curb.indices.push(o,o+j+1,o+j,o+6,o+j+6,o+j+7);
 }
 return {grass:{positions,uv,indices},curb};
}
function mesh(T,d,mat,name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(d.positions,3));if(d.uv)g.setAttribute('uv',new T.Float32BufferAttribute(d.uv,2));if(d.colors)g.setAttribute('color',new T.Float32BufferAttribute(d.colors,3));g.setIndex(d.indices);g.computeVertexNormals();const m=new T.Mesh(g,mat);m.name=name;m.receiveShadow=true;m.castShadow=false;m.userData.noCastShadow=true;return m}
function instance(T,source,rows,treeBreeze){
 source.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(source),size=bounds.getSize(new T.Vector3()),mid=bounds.getCenter(new T.Vector3()),inv=new T.Matrix4().copy(source.matrixWorld).invert(),g=new T.Group();
 const windSource=treeBreeze&&/^(blossomPink|blossomCream|oak)$/.test(rows[0].kind)?treeBreeze.describe(source):null;
 source.traverse(m=>{if(!m.isMesh||!m.geometry)return;const mesh=new T.InstancedMesh(m.geometry,m.material,rows.length),L=new T.Matrix4().multiplyMatrices(inv,m.matrixWorld),shadow=rows.some(r=>r.shadow);
 mesh.name='Entrance garden '+rows[0].kind;if(windSource)treeBreeze.applyPart(mesh,treeBreeze.preparePart(m.geometry,m.material,windSource.bounds,windSource.relative(m),{shadows:shadow}));mesh.castShadow=shadow;mesh.receiveShadow=true;if(!shadow)mesh.userData.noCastShadow=true;
 for(let j=0;j<rows.length;j++){const r=rows[j],s=Math.min(r.w/Math.max(.001,size.x),r.h/Math.max(.001,size.y),r.d/Math.max(.001,size.z)),M=new T.Matrix4().compose(new T.Vector3(r.x,.142,r.z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),r.yaw),new T.Vector3(s,s,s));M.multiply(new T.Matrix4().makeTranslation(-mid.x,-bounds.min.y,-mid.z)).multiply(L);mesh.setMatrixAt(j,M)}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();g.add(mesh);
 });return g;
}
export async function mountHomeGateCourtyard({T,root,loader,grass,extraObstacles=[],lampGlows=[],treeBreeze=null}){const g=new T.Group();g.name='Residential entrance plaza courtyard';root.add(g);
 const stone=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide});const lawn=grass??new T.MeshLambertMaterial({color:'#a4bd72'});
 for(const b of COURTYARD_BEDS){const p=courtyardBedGeometry(b);g.add(mesh(T,p.grass,lawn,'Raised meadow lawn'),mesh(T,p.curb,stone,'Curved warm stone edging'))}
 const byKind=new Map();for(const r of COURTYARD_LAYOUT){if(!byKind.has(r.kind))byKind.set(r.kind,[]);byKind.get(r.kind).push(r)}
 const failed=[];await Promise.all([...byKind].map(async([kind,rows])=>{try{const a=await loader.loadAsync(COURTYARD_ASSETS[kind]);g.add(instance(T,a.scene,rows,treeBreeze));if(kind==='lantern')for(const r of rows)lampGlows.push({parent:g,x:r.x,y:1.72,z:r.z,kind:'courtyard'})}catch(e){failed.push(kind);console.warn('Entrance garden asset missing',kind,e)}}));
 const obstacles=courtyardObstacles();extraObstacles.push(...obstacles);g.updateMatrixWorld(true);return {root:g,failed,obstacles,decorateBlock:(x,z,r)=>courtyardBlocked(x,z,r)?'Keep the entrance garden clear.':null};
}
