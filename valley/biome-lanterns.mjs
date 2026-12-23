// Preview-only lighting pass. Uses the existing Sunpetal park lantern model and
// existing bus/cookout fixtures. Light count is bounded; all original routes stay clear.
import {paintedPaths} from './forest-layout-v2.mjs';
import {marshPaintPaths} from './marsh-layout.mjs';
import {HILLS_ROUTES} from './hills-layout.mjs';
import {PATHS,BUS_ROUTE,worldWaterBlocks} from './world-terrain.js';
import {COOKOUTS} from './biome-cookout-data.mjs';
import {winterLightingRoutes} from './winter-christmas.mjs';
const dist=(x,z,a,b)=>{let dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)};
const routesFor=(id,p)=>id==='forest'?paintedPaths:id==='marsh'?marshPaintPaths:id==='hills'?[...HILLS_ROUTES,...PATHS.filter(p=>p.id==='east').map(p=>({...p,width:1.35}))]:['mountain','festival'].includes(id)?winterLightingRoutes(id):p.routes.map(pts=>({pts,width:id==='beach'?.93:1.15}));
const limits={forest:29,marsh:26,hills:24,meadow:18,desert:24,beach:10,mountain:16,festival:12};
const spacing={forest:17,marsh:19,hills:19,meadow:13,desert:20,beach:11,mountain:17,festival:10};
function haloTexture(T){const c=document.createElement('canvas');c.width=c.height=96;const x=c.getContext('2d'),g=x.createRadialGradient(48,48,1,48,48,48);g.addColorStop(0,'#ffedb9db');g.addColorStop(.18,'#ffc76e92');g.addColorStop(.48,'#f8b44b38');g.addColorStop(1,'#f8b44b00');x.fillStyle=g;x.fillRect(0,0,96,96);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
export async function buildBiomeLights(ctx){
 const {T,root,scene,id,p,ground,asset,mount,wildNodes,scatterObstacles}=ctx;const routes=routesFor(id,p),glow=haloTexture(T),lamps=[],litMeshes=[],newPositions=[],occupied=[];
 const glass=new T.MeshBasicMaterial({color:'#ffd785',toneMapped:false});const bulbGeo=new T.CylinderGeometry(.287,.249,.38,8);const nightGroup=new T.Group();nightGroup.name='Night-only lantern glows';nightGroup.visible=false;root.add(nightGroup);
 root.updateMatrixWorld(true);
 // Existing actual scenery footprints; foliage/large rocks are also captured by scatter telemetry.
 for(const o of root.children){if(o===nightGroup||o.isInstancedMesh||!o.name||o.name.startsWith('hub_')||!o.isGroup)continue;const box=new T.Box3().setFromObject(o);if(box.isEmpty())continue;const sz=box.getSize(new T.Vector3());if(sz.x>40||sz.z>40)continue;occupied.push({x:o.position.x,z:o.position.z,r:Math.max(.45,Math.max(sz.x,sz.z)*.46),name:o.name});}
 for(const n of wildNodes??[])occupied.push({x:n.x,z:n.z,r:.65,name:'collectible'});
 for(const v of scatterObstacles??[])occupied.push(v);
 const pointLights=Array.from({length:3},()=>{const l=new T.PointLight('#ffd493',0,6,2);l.visible=false;scene.add(l);return l});
 function register(x,y,z,scale,kind='lantern',owner=null){
   if(lamps.some(a=>Math.hypot(x-a.x,z-a.z)<.8&&Math.abs(y-a.y)<1.2))return;
   const s=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,opacity:.65,blending:T.AdditiveBlending,toneMapped:false}));s.position.set(x,y,z);s.scale.setScalar(.85+scale*1.35);nightGroup.add(s);
   const R=kind==='window'?1.7:3.4,grid=12,ps=[],uv=[],ix=[];
   for(let j=0;j<=grid;j++)for(let i=0;i<=grid;i++){const X=x+(i/grid*2-1)*R,Z=z+(j/grid*2-1)*R;ps.push(X,ground(X,Z)+.037,Z);uv.push(i/grid,j/grid);if(i&&j){const k=j*(grid+1)+i;ix.push(k-grid-2,k-1,k-grid-1,k-grid-1,k-1,k)}}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(ps,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();
   const pool=new T.Mesh(geo,new T.MeshBasicMaterial({map:glow,transparent:true,depthWrite:false,opacity:.24,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1}));pool.renderOrder=2;nightGroup.add(pool);lamps.push({x,y,z,s,pool,owner,R,grid});
 }
 function existingParkLantern(o){const s=o.scale.x||1;const bulb=new T.Mesh(bulbGeo,glass);bulb.position.set(0,3.46,0);bulb.scale.setScalar(1);o.add(bulb);bulb.visible=false;litMeshes.push({mesh:bulb});const v=o.localToWorld(new T.Vector3(0,3.46,0));register(v.x,v.y,v.z,s,'lantern',o);}
 for(const o of root.children.slice())if(o.name==='tp-street_lantern')existingParkLantern(o);
 // Preserve vintage plaza fixture geometry and use its measured bulb height.
 if(id==='village'){const hub=root.getObjectByName('hub_decor');if(hub){hub.traverse(o=>{if(!/Vintage_Street_Lantern$/.test(o.name)||!o.children.length)return;const b=new T.Box3().setFromObject(o);if(b.isEmpty())return;const c=b.getCenter(new T.Vector3()),h=b.max.y-b.min.y;register(c.x,b.min.y+h*.76,c.z,.65)});}}
 // Existing distinct lantern / window material nodes in approved bus stops and stations.
 root.traverse(o=>{if(!o.isMesh||!/(lantern|window)/i.test(o.name)||!o.material||Array.isArray(o.material))return;const m=o.material;if(!m.emissive||m.emissive.r+m.emissive.g+m.emissive.b<.01)return;const b=new T.Box3().setFromObject(o),c=b.getCenter(new T.Vector3());if(b.isEmpty())return;o.material=m.clone();const intensity=m.emissiveIntensity??1;o.material.emissiveIntensity=.05;litMeshes.push({material:o.material,intensity:Math.max(.8,intensity)});register(c.x,c.y,c.z,.6,/window/i.test(o.name)?'window':'lantern');});
 const safe=(x,z)=>{
   const [a,b,c,d]=p.bounds;if(x<a+3||x>b-3||z<c+3||z>d-3)return false;
   const y=ground(x,z);if(!Number.isFinite(y)||worldWaterBlocks(x,z,y)||id==='beach'&&y<-.12||mount&&!mount.walkable(x,z))return false;
   if(id==='hills'&&y<-.2)return false;
   if(Math.max(...[[.4,0],[-.4,0],[0,.4],[0,-.4]].map(([dx,dz])=>Math.abs(ground(x+dx,z+dz)-y)))>.29)return false;
   if(BUS_ROUTE.some(v=>Math.hypot(x-v.x,z-v.z)<4.1)||COOKOUTS.some(v=>Math.hypot(x-v.local[0],z-v.local[1])<v.padRadius+1.2))return false;
   if(p.gate&&Math.hypot(x-p.gate[1],z-p.gate[2])<4.7)return false;
   if(occupied.some(v=>Math.hypot(x-v.x,z-v.z)<v.r+.49)||lamps.some(v=>Math.hypot(x-v.x,z-v.z)<5.5)||newPositions.some(v=>Math.hypot(x-v.x,z-v.z)<(spacing[id]??12)*.65))return false;
   return !routes.some(r=>r.pts.slice(1).some((b,i)=>dist(x,z,r.pts[i],b)<r.width+.65));
 };
 // Sample evenly along every route, prioritizing its interior and alternating sides.
 const steps=spacing[id]??14;
 const candidates=[];for(const [ri,r] of routes.entries()){let acc=0,next=steps*.65;for(let j=1;j<r.pts.length;j++){const a=r.pts[j-1],b=r.pts[j],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(!l)continue;
   while(next<=acc+l){const t=(next-acc)/l,x=a[0]+t*dx,z=a[1]+t*dz;candidates.push({x,z,nx:-dz/l,nz:dx/l,w:r.width,ri});next+=steps;}acc+=l;
 }}
 // Round robin across routes, rather than filling the first path and leaving other destinations dark.
 const by=new Map();candidates.forEach(c=>{if(!by.has(c.ri))by.set(c.ri,[]);by.get(c.ri).push(c)});
 let advancing=true;while(advancing&&newPositions.length<(limits[id]??0)){advancing=false;for(const list of by.values()){const c=list.shift();if(!c)continue;advancing=true;const side=(newPositions.length+c.ri)%2?-1:1;let chosen=null;
    for(const sign of [side,-side]){for(const off of [c.w+1.05,c.w+1.7,c.w+2.35]){const x=c.x+c.nx*off*sign,z=c.z+c.nz*off*sign;if(safe(x,z)){chosen={x,z};break}}if(chosen)break}
    if(chosen)newPositions.push(chosen);if(newPositions.length>=(limits[id]??0))break;
 }}
 for(const [i,v] of newPositions.entries()){const lamp=await asset('tp-street_lantern',v.x,v.z,(i%4)*Math.PI/2,id==='beach'?.47:id==='festival'?.53:.54);if(lamp){lamp.updateMatrixWorld(true);existingParkLantern(lamp)}}
 function update(night,center){nightGroup.visible=night;for(const e of lamps){if(!e.owner)continue;const v=e.owner.localToWorld(new T.Vector3(0,3.46,0));if(Math.hypot(v.x-e.x,v.y-e.y,v.z-e.z)<.001)continue;e.x=v.x;e.y=v.y;e.z=v.z;e.s.position.copy(v);const pos=e.pool.geometry.getAttribute('position');for(let j=0;j<=e.grid;j++)for(let i=0;i<=e.grid;i++){const X=v.x+(i/e.grid*2-1)*e.R,Z=v.z+(j/e.grid*2-1)*e.R;pos.setXYZ(j*(e.grid+1)+i,X,ground(X,Z)+.037,Z);}pos.needsUpdate=true;e.pool.geometry.computeBoundingSphere();}for(const e of litMeshes){if(e.mesh)e.mesh.visible=night;else e.material.emissiveIntensity=night?e.intensity:.05;}let nearest=night?lamps.slice().sort((a,b)=>Math.hypot(a.x-center.x,a.z-center.z)-Math.hypot(b.x-center.x,b.z-center.z)).slice(0,pointLights.length):[];for(const [i,l] of pointLights.entries()){const v=nearest[i];l.visible=!!v;l.intensity=v?5.1:0;if(v)l.position.set(v.x,v.y-.16,v.z);}document.body.dataset.lightsOn=night?String(lamps.length):'0';}
 document.body.dataset.lanterns=String(lamps.length);document.body.dataset.newLanterns=String(newPositions.length);update(false,new T.Vector3());return {update};
}
