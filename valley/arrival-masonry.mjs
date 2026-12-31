// Use the actual authored arch's sandstone and limestone, not unrelated wall colors.
const names=['Sandstone 0','Sandstone 1','Sandstone 2','Sandstone 3','Sandstone 4','Sandstone 5'];
export function arrivalMasonryMaterials(T,gate){
 const materialMap=new Map();gate.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.name)materialMap.set(m.name,m)});
 const fallback=['#b8a48c','#c4b096','#c7b69e','#ad9b84','#cdbba0','#b6a18a'].map(color=>new T.MeshStandardMaterial({color,roughness:.88}));
 const trim=materialMap.get('Honey limestone trim')??new T.MeshStandardMaterial({color:'#dac5a3',roughness:.86});
 return {stone:names.map((name,i)=>materialMap.get(name)??fallback[i]),trim,matched:names.every(name=>materialMap.has(name))&&materialMap.has('Honey limestone trim')};
}
export function arrivalAbutments(T,gate){
 gate.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(gate),v=new T.Vector3(),center=b.getCenter(new T.Vector3()),sides=[[],[]];
 gate.traverse(o=>{if(!o.isMesh||!(Array.isArray(o.material)?o.material:[o.material]).some(m=>/Sandstone|limestone/i.test(m?.name??'')))return;const p=o.geometry?.attributes?.position;if(!p)return;
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.y<b.min.y+.13||v.y>b.min.y+1.24)continue;sides[v.x<center.x?0:1].push([v.x,v.z]);}});
 return [-1,1].map((side,i)=>{const points=sides[i],edge=points.length?(side===1?Math.max(...points.map(p=>p[0])):Math.min(...points.map(p=>p[0]))):(side===1?b.max.x:b.min.x),near=points.filter(p=>Math.abs(p[0]-edge)<.23),z=near.length?(Math.min(...near.map(p=>p[1]))+Math.max(...near.map(p=>p[1])))/2:center.z;return {side,x:edge-side*.19,z,edge};});
}
// Rounded blocks with 0.02m softened corners, staggered bands and a broad limestone cap.
// Box UVs intentionally reuse the same textured PBR materials as the original arch.
function softened(T,w,h,d,r){
 const g=new T.BoxGeometry(w,h,d,2,2,2),p=g.attributes.position,inner=[w/2-r,h/2-r,d/2-r],v=new T.Vector3(),q=new T.Vector3(),normal=new T.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);q.set(T.MathUtils.clamp(v.x,-inner[0],inner[0]),T.MathUtils.clamp(v.y,-inner[1],inner[1]),T.MathUtils.clamp(v.z,-inner[2],inner[2]));normal.subVectors(v,q).normalize();v.copy(q).addScaledVector(normal,r);p.setXYZ(i,v.x,v.y,v.z);}
 p.needsUpdate=true;g.computeVertexNormals();return g;
}
export function buildArrivalMasonry({T,gate,root,extraObstacles,addLantern=()=>{}}){
 const materials=arrivalMasonryMaterials(T,gate),abutments=arrivalAbutments(T,gate),group=new T.Group(),segments=[],piers=[];
 group.name='Sunpetal arrival • continuous honey limestone and sandstone wall';root.add(group);
 const stone=(i)=>materials.stone[((i%6)+6)%6],cache=new Map();let count=0;
 const block=(w,h,d,x,y,z,m,yaw=0)=>{const key=[w,h,d].map(v=>v.toFixed(3)).join('|');if(!cache.has(key))cache.set(key,softened(T,w,h,d,Math.min(.027,h*.16,d*.1,w*.1)));const o=new T.Mesh(cache.get(key),m);o.position.set(x,y,z);o.rotation.y=yaw;o.castShadow=true;o.receiveShadow=true;group.add(o);count++;return o};
 function solid(ax,az,bx,bz,r=.29){const L=Math.hypot(bx-ax,bz-az),n=Math.ceil(L/.36);for(let j=0;j<=n;j++){const t=j/n;extraObstacles.push({x:ax+(bx-ax)*t,z:az+(bz-az)*t,r,name:'Arrival stone wall'});}}
 function section(ax,az,bx,bz,h,seed){const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),yaw=Math.atan2(-dz,dx),thick=.58;
  // continuous core avoids light-through gaps; visible courses alternate joint positions.
  block(L+.025,h-.132,thick-.065,(ax+bx)/2,(h-.132)/2,(az+bz)/2,stone(seed),yaw);
  const base=.13,cap=.12,course=(h-base-cap)/3;
  for(let row=0;row<3;row++){const cell=L/Math.max(2,Math.round(L/.74)),breaks=[0];for(let s=(row&1)?cell/2:cell;s<L-.18;s+=cell)breaks.push(s);breaks.push(L);for(let j=0;j<breaks.length-1;j++){const a=breaks[j],b=breaks[j+1],w=b-a,mid=(a+b)/2/L;block(w-.014,course-.012,thick,ax+dx*mid,base+(row+.5)*course,az+dz*mid,stone(seed+j*3+row*2),yaw);}}
  block(L+.055,base-.008,thick+.13,(ax+bx)/2,base/2,(az+bz)/2,materials.trim,yaw);
  block(L+.065,cap,thick+.16,(ax+bx)/2,h-cap/2,(az+bz)/2,materials.trim,yaw);
  segments.push({ax,az,bx,bz,h});solid(ax,az,bx,bz);
 }
 function pier(x,z,h,seed,lantern=false){const w=.81;block(w+.20,.16,w+.20,x,.08,z,materials.trim);const course=(h-.34)/3;for(let i=0;i<3;i++)block(w,course-.013,w,x,.16+(i+.5)*course,z,stone(seed+i*2),i%2*.02);block(w+.22,.105,w+.22,x,h-.14,z,materials.trim);block(w+.10,.095,w+.10,x,h-.045,z,materials.trim);extraObstacles.push({x,z,r:.53,name:'Arrival wall pier'});piers.push({x,z,h});if(lantern)addLantern(x,h+.018,z);}
 for(const a of abutments){const s=a.side,seed=s===1?2:5,A={x:a.x,z:a.z},B={x:s*6.05,z:44.0},C={x:s*9.7,z:47.8},D={x:s*36.9,z:47.8},E={x:s*47.8,z:36.9},F={x:s*48,z:32.4};section(A.x,A.z,B.x,B.z,1.22,seed);section(B.x,B.z,C.x,C.z,1.08,seed+1);pier(B.x,B.z,1.43,seed,true);pier(C.x,C.z,1.27,seed+3,true);
  // Continue the same wall into the existing side border rather than terminating at a mismatched slab.
  const n=Math.ceil(Math.abs(D.x-C.x)/6.8);for(let i=0;i<n;i++){const x=C.x+(D.x-C.x)*i/n,nx=C.x+(D.x-C.x)*(i+1)/n;section(x,C.z,nx,C.z,.87,seed+i);if(i>0)pier(x,C.z,1.04,seed+i);}
  pier(D.x,D.z,1.04,seed+2);section(D.x,D.z,E.x,E.z,.87,seed+2);pier(E.x,E.z,1.04,seed+3);section(E.x,E.z,F.x,F.z,.84,seed+4);
 }
 group.updateMatrixWorld(true);return {group,materials,abutments,segments,piers,count};
}
