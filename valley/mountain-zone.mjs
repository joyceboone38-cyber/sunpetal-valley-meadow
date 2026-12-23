// Private lite renderer for the existing Snowy Mountain. Logical coordinates, not the full game's seabed offset.
import {areaName,worldWaterBlocks,bridgeTop,deckHeight,BRIDGES,PATHS,riverLevel,RIVERS,onFestivalPond,FESTIVAL_POND} from './world-terrain.js';
const DIR='./mountain-data/';
export const mountainBounds=Object.freeze({minX:-391.99,maxX:-159.99,minZ:-269.99,maxZ:144.99});
export const mountainLandmarks=Object.freeze({
 arrival:{x:-261.75,z:26.65},festivalBus:{x:-224,z:52},solsticeTree:{x:-245,z:35},cocoaChalet:{x:-261,z:36},giftStall:{x:-244,z:51},gingerbreadStall:{x:-256,z:47},winterRink:{x:FESTIVAL_POND.x,z:FESTIVAL_POND.z},roamingPeak:{x:-345,z:-162.5},mountainRiverBank:{x:-327,z:-140},snowHearthPavilion:{x:-221,z:-20},
});
const inside=(x,z)=>x>=mountainBounds.minX&&x<=mountainBounds.maxX&&z>=mountainBounds.minZ&&z<=mountainBounds.maxZ;
export const inSnowyMountain=(x,z)=>inside(x,z)&&['Snowy Mountain','Winter Festival'].includes(areaName(x,z));
function magic(v,s){for(let i=0;i<s.length;i++)if(v.getUint8(i)!==s.charCodeAt(i))throw Error('Mountain binary header mismatch');}
export function readTerrain(data){
 const v=new DataView(data);magic(v,'SVM1');
 const nx=v.getUint16(4,true),nz=v.getUint16(6,true),s=v.getFloat32(8,true),ox=v.getFloat32(12,true),oz=v.getFloat32(16,true),len=nx*nz;
 if(data.byteLength!==24+len*5||nx<2||nz<2)throw Error('Mountain ground crop corrupt');
 const at=(x,z)=>v.getInt16(24+2*(Math.max(0,Math.min(nz-1,z))*nx+Math.max(0,Math.min(nx-1,x))),true)/100;
 const color=i=>[v.getUint8(24+len*2+i*3),v.getUint8(25+len*2+i*3),v.getUint8(26+len*2+i*3)];
 function ground(x,z){const gx=(x-ox)/s,gz=(z-oz)/s,i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j,a=at(i,j),b=at(i+1,j),c=at(i,j+1),d=at(i+1,j+1);
 return fx+fz<=1?a+(b-a)*fx+(c-a)*fz:d+(c-d)*(1-fx)+(b-d)*(1-fz);}
 return {nx,nz,s,ox,oz,at,color,ground};
}
function decode(T,data){
 const v=new DataView(data);magic(v,'SVD1');const n=v.getUint32(4,true),ni=v.getUint32(8,true),head=28;
 if(n>=65535||data.byteLength!==head+n*12+ni*2)throw Error('Mountain object batch corrupt');
 const p=new Float32Array(n*3),nn=new Int8Array(n*3),cl=new Uint8Array(n*3),ind=new Uint16Array(ni),base=[12,16,20].map(i=>v.getFloat32(i,true));
 for(let i=0;i<n*3;i++){p[i]=base[i%3]+v.getInt16(head+i*2,true)*.001;nn[i]=v.getInt8(head+n*6+i);cl[i]=v.getUint8(head+n*9+i);}
 for(let i=0;i<ni;i++)ind[i]=v.getUint16(head+n*12+2*i,true);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(nn,3,true));g.setAttribute('color',new T.BufferAttribute(cl,3,true));
 g.setIndex(new T.BufferAttribute(ind,1));g.computeBoundingSphere();return g;
}
export async function createMountainZone(T,scene,{isNight=false,signal,fetchImpl=globalThis.fetch,low=true,travelGates=false}={}){
 const root=new T.Group();root.name='Whole Snowy Mountain · original land and village';
 let disposed=false;const G=new Set(),M=new Set(),cull=[];
 const use=g=>{G.add(g);return g;};const mat=(C,o)=>{const m=new C(o);M.add(m);return m;};
 async function get(file,json=false){const r=await fetchImpl(new URL(DIR+file,import.meta.url),{signal});if(!r.ok)throw Error('Mountain data unavailable: '+file);return json?r.json():r.arrayBuffer();}
 const [gb,meta,solid,glow,fir,pine]=await Promise.all([
  get('mountain-ground.bin'),get('mountain-scene.json',true),get('mountain-solid.bin'),get('mountain-glow.bin'),get('mountain-festivalFir.bin'),get('mountain-pine.bin')
 ]);
 if(signal?.aborted)throw new DOMException('Mountain load cancelled','AbortError');
 const terrain=readTerrain(gb),{nx,nz,s,ox,oz}=terrain;
 const groundAt=(x,z)=>{const h=terrain.ground(x,z),b=bridgeTop(x,z);return b!==null?Math.max(b,h):onFestivalPond(x,z)?FESTIVAL_POND.ice:h;};
 const tint=new T.Color();
 const scenery=mat(T.MeshLambertMaterial,{vertexColors:true,side:T.DoubleSide}),lit=mat(T.MeshBasicMaterial,{vertexColors:true,side:T.DoubleSide});
 const water=mat(T.MeshPhongMaterial,{color:'#5faab6',emissive:'#1a4e58',emissiveIntensity:.15,shininess:30,specular:'#b0efed',side:T.DoubleSide});
 function mesh(g,m,name){const p=new T.Mesh(g,m);p.name=name;root.add(p);return p;}
 function plane(ps,is,m,name,cs=null){const g=use(new T.BufferGeometry());
   g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(is);g.computeVertexNormals();g.computeBoundingSphere();
   if(cs)g.setAttribute('color',new T.Float32BufferAttribute(cs,3));return mesh(g,m,name);
 }
 let ps=[],is=[],cs=[];
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
   const k=j*nx+i;ps.push(ox+i*s,terrain.at(i,j),oz+j*s);const c=terrain.color(k);tint.setRGB(c[0]/255,c[1]/255,c[2]/255,T.SRGBColorSpace);cs.push(tint.r,tint.g,tint.b);
   if(i&&j){const a=k-nx-1;is.push(a,k-1,k-nx,k-nx,k-1,k);}
 }
 plane(ps,is,mat(T.MeshLambertMaterial,{vertexColors:true}),'Original baked snowy terrain',cs);
 const winterSolid=use(decode(T,solid));
 if(travelGates){ // Relocate only the authored red gate sign and its wooden support, not the festival stalls.
  const pos=winterSolid.getAttribute('position'),color=winterSolid.getAttribute('color');
  let signVertices=0;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),red=color.array[i*3],green=color.array[i*3+1],blue=color.array[i*3+2];
   const sign=red===143&&green===3&&blue===16&&x>=-250.91&&x<=-247.09&&y>=17.69&&y<=18.45&&Math.abs(z-20)<.10;
   const pole=red===43&&green===11&&blue===7&&Math.abs(x+249)<.10&&y>=16.06&&y<=18.08&&Math.abs(z-20)<.10;
   if(sign||pole){pos.setX(i,x-4.8);signVertices++}
  }
  if(signVertices!==48)throw Error('Festival sign relocation count mismatch: '+signVertices);
  pos.needsUpdate=true;winterSolid.computeBoundingSphere();
 }
 mesh(winterSolid,scenery,'Original Winter District architecture and props');
 const winterGlow=use(decode(T,glow));
 if(travelGates){
  const pos=winterGlow.getAttribute('position'),color=winterGlow.getAttribute('color');let letters=0;
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
   if(color.array[i*3]===255&&color.array[i*3+1]===229&&color.array[i*3+2]===140&&x>-250.91&&x<-247.09&&y>17.69&&y<18.45&&z>19.88&&z<20.18){pos.setX(i,x-4.8);letters++}}
  if(letters!==1016)throw Error('Festival sign text relocation count mismatch: '+letters);
  pos.needsUpdate=true;winterGlow.computeBoundingSphere();
 }
 mesh(winterGlow,lit,'Original Winter District lanterns, festoons and ornaments');
 const tmp=new T.Object3D();
 function trees(raw,placements,authored){
   const geometry=use(decode(T,raw)),tiles=new Map();
   for(const p of placements){const x=p[0],z=p[authored?2:1],key=Math.floor(x/35)+','+Math.floor(z/35);
    if(!tiles.has(key))tiles.set(key,[]);tiles.get(key).push(p);}
   for(const points of tiles.values()){
      const o=new T.InstancedMesh(geometry,scenery,points.length);o.name=authored?'Original Festival firs':'Original Mountain pine LOD';let xx=0,zz=0;
      points.forEach((t,i)=>{const x=t[0],z=t[authored?2:1],height=authored?t[1]:terrain.ground(x,z),scale=t[authored?3:2],yaw=authored?0:t[3];
       tmp.position.set(x,height,z);tmp.rotation.set(0,yaw,0);tmp.scale.setScalar(scale);tmp.updateMatrix();o.setMatrixAt(i,tmp.matrix);xx+=x;zz+=z;});
      o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();root.add(o);cull.push([o,xx/points.length,zz/points.length,authored?78:(low?65:100)]);
   }
 }
 // The prior approved rink-side spawn intersects one fir in the full source; move that single trunk sideways.
 const safeFirs=meta.firs.map(t=>{
  if(travelGates){
   if(Math.hypot(t[0]+261.26083,t[2]-26.48877)<.1)return [-255.3,terrain.ground(-255.3,26.5),26.5,t[3]];
   if(Math.hypot(t[0]+264.43785,t[2]-24.73060)<.1)return [-268.1,terrain.ground(-268.1,22.8),22.8,t[3]];
   return t;
  }
  return Math.hypot(t[0]-mountainLandmarks.arrival.x,t[2]-mountainLandmarks.arrival.z)<.95?[t[0]+1.15,t[1],t[2],t[3]]:t;
 });
 trees(fir,safeFirs,true);trees(pine,meta.wild,false);
 const onDrawLand=(x,z)=>x>ox+1&&x<ox+(nx-1)*s-1&&z>oz+1&&z<oz+(nz-1)*s-1;
 function strip(ps,is,pts,w,height,step){
   let prev=-1,acc=0;
   for(let i=0;i<pts.length-1;i++){const [ax,az]=pts[i],[bx,bz]=pts[i+1],l=Math.hypot(bx-ax,bz-az),count=Math.ceil(l/step);
      for(let k=0;k<=count;k++){if(k===count&&i<pts.length-2)continue;
       const t=k/count,x=ax+(bx-ax)*t,z=az+(bz-az)*t;if(!onDrawLand(x,z)){prev=-1;continue;}
       const j=ps.length/3;
       for(const side of [-1,1]){const X=x-(bz-az)/l*w*side,Z=z+(bx-ax)/l*w*side;ps.push(X,height(X,Z,acc+t*l),Z);}
       if(prev>=0)is.push(prev,j,prev+1,prev+1,j,j+1);prev=j;
      }acc+=l;
   }
 }
 ps=[];is=[];for(const path of PATHS)strip(ps,is,path.pts,1.31,(x,z)=>groundAt(x,z)+.035,1.14);
 plane(ps,is,mat(T.MeshLambertMaterial,{color:'#c8b9aa',side:T.DoubleSide}),'Original authored festival and picnic routes');
 ps=[];is=[];const river=RIVERS.find(r=>r.id==='mountain');
 strip(ps,is,river.pts,river.hw+.68,(x,z,d)=>riverLevel(river,d),1.5);
 plane(ps,is,water,'Original mountain river route and water levels');
 for(const b of BRIDGES.filter(a=>onDrawLand(a.x,a.z))){
   ps=[];is=[];const sn=Math.sin(b.yaw),co=Math.cos(b.yaw);
   for(let j=0;j<=24;j++){const d=(j/24*2-1)*b.half;for(const side of [-1,1])ps.push(b.x+sn*d+co*b.width*side,deckHeight(b,d)+.015,b.z+co*d-sn*b.width*side);
    if(j){const k=j*2;is.push(k-2,k,k-1,k-1,k,k+1);}}
   plane(ps,is,mat(T.MeshLambertMaterial,{color:'#906d53',side:T.DoubleSide}),'Original hillside footbridge');
 }
 // Static fixtures; this prototype does not initialize shops, cooking, animation or the live save.
 const stops=[[-224,52,0],[-221,-7,Math.PI]],store=[[-263.8,-258.1,33.8,37.8],[-245.8,-241.8,49.7,52.5],[-257.7,-254.3,45.8,48.7]];
 const pavilionBoxes=[[-1.39,-.11,-1.855,-.826],[-2.66,-1.51,-1.895,-1.005],[-.015,1.475,-1.895,-1.045],[.478,1.783,.724,3.196],[-.13,.37,.95,2.97],[1.89,2.39,.95,2.97]];
 const busBoxes=[[-2.02,2.02,-1.1,-.85],[-2.02,-1.8,-1.1,.1],[1.8,2.02,-1.1,.1],[-2.26,-1.45,.1,.95],[1.45,2.08,.1,.95],[-1,1,-.67,.1],[2.6,2.82,.55,.8]];
 const grid=new Map();
 const treeRecords=new Map();
 function obstacle(x,z,r){const k=Math.floor(x/8)+','+Math.floor(z/8);if(!grid.has(k))grid.set(k,[]);const o=[x,z,r];grid.get(k).push(o);return o;}
 const treeKey=(x,z)=>x.toFixed(3)+'|'+z.toFixed(3);
 function moveTreeObstacle(rec,x,z){if(!rec)return;const old=Math.floor(rec[0]/8)+','+Math.floor(rec[1]/8),arr=grid.get(old),i=arr?.indexOf(rec)??-1;if(i>=0)arr.splice(i,1);rec[0]=x;rec[1]=z;const k=Math.floor(x/8)+','+Math.floor(z/8);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(rec);}
 for(const a of [[-245,35,4],[-235,44,.6],[-249,54,.6],[-239,22,.6],[-258.71,38.09,.75]])obstacle(...a);
 if(travelGates)obstacle(-253.8,20,.2);
 for(const [x,y,z,s] of safeFirs)treeRecords.set(treeKey(x,z),obstacle(x,z,.45*s));
 for(const [x,z,s] of meta.wild)treeRecords.set(treeKey(x,z),obstacle(x,z,.32*s));
 function clear(x,z,ignore=null){
  const gx=Math.floor(x/8),gz=Math.floor(z/8);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const rec of grid.get((gx+i)+','+(gz+j))??[]){const [cx,cz,r]=rec;if(rec===ignore)continue;
    if((x-cx)**2+(z-cz)**2<(r+.26)**2)return false;
  }
  const hit=(rx,rz,bb)=>bb.some(([l,r,b,f])=>rx>l-.21&&rx<r+.21&&rz>b-.21&&rz<f+.21);
  if(hit(x,z,store)||hit(x+221,z+20,pavilionBoxes))return false;
  for(const [bx,bz,yaw] of stops){const c=Math.cos(yaw),sn=Math.sin(yaw),rx=(x-bx)*c-(z-bz)*sn,rz=(x-bx)*sn+(z-bz)*c;if(hit(rx,rz,busBoxes))return false;}
  return true;
 }
 const walkable=(x,z,ignore=null)=>inSnowyMountain(x,z)&&!worldWaterBlocks(x,z,terrain.ground(x,z))&&clear(x,z,ignore);
 let busLoad,pavilionLoad,x0=Infinity,z0=Infinity;
 let nx0=Infinity,nz0=Infinity;
 function refresh(only=null){for(const [o,x,z,d] of only??cull)o.visible=o.userData.decorChanged||Math.hypot(x-nx0,z-nz0)<d;}
 function updatePlayer(x,z){
   nx0=x;nz0=z;if(disposed||Math.hypot(x-x0,z-z0)<2.4)return;x0=x;z0=z;refresh();
   if(!busLoad&&stops.some(([X,Z])=>Math.hypot(x-X,z-Z)<43)){
     busLoad=get('mountain-bus.bin').then(raw=>{if(disposed||signal?.aborted)return;const g=use(decode(T,raw)),fresh=[];
       for(const [x,z,yaw] of stops){const o=mesh(g,scenery,'Original winter route bus shelter');o.position.set(x,terrain.ground(x,z)-.14,z);o.rotation.y=yaw;fresh.push([o,x,z,50]);}cull.push(...fresh);refresh(fresh);
     }).catch(e=>{if(!disposed&&!signal?.aborted) console.warn('Winter shelter detail unavailable',e);});
   }
   if(!pavilionLoad&&Math.hypot(x+221,z+20)<42){
     pavilionLoad=Promise.all([get('mountain-pavilion.bin'),get('mountain-pavilionGlow.bin')]).then(parts=>{if(disposed||signal?.aborted)return;
       const y=terrain.ground(-221,-20),fresh=[];
       for(const [index,raw] of parts.entries()){const o=mesh(use(decode(T,raw)),index?lit:scenery,'Original Snow Hearth Pavilion · palette LOD');o.position.set(-221,y,-20);fresh.push([o,-221,-20,48]);}
       cull.push(...fresh);refresh(fresh);
     }).catch(e=>{if(!disposed&&!signal?.aborted) console.warn('Snow pavilion detail unavailable',e);});
   }
 }
 function setNight(n){lit.color.set(n?'#ffe1a1':'#cba985');water.emissiveIntensity=n?.36:.15;}
 setNight(isNight);updatePlayer(mountainLandmarks.arrival.x,mountainLandmarks.arrival.z);scene.add(root);
 function dispose(){disposed=true;root.removeFromParent();for(const g of G)g.dispose();for(const m of M)m.dispose();}
 return {root,groundAt,terrainHeight:terrain.ground,walkable,updatePlayer,setNight,dispose,landmarks:mountainLandmarks,treeObstacle:(x,z)=>treeRecords.get(treeKey(x,z)),moveTreeObstacle};
}
