// Short hand-shaped grass rather than the former stiff tall blade models.
// Instanced, shaded, rooted patches; no textures, no extra requests or Meshy credits.
import {forestGrassSeatY} from './forest-layout-v2.mjs';
export function softGrassGeometry(T,variant=0){
 let seed=8377+variant*191;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const v=[],col=[],idx=[];
 const palette=['#70953d','#789b43','#829f47','#71923d','#91aa50'];
 const baseC=new T.Color('#65833e'),tipC=new T.Color();
 const add=(x,y,z,c)=>{v.push(x,y,z);col.push(c.r,c.g,c.b);return v.length/3-1};
 // Irregular multi-crown patches: broad, softly bent leaves with rounded shoulders.
 const crowns=variant===0?[[0,0,7],[-.12,.063,4],[.12,-.08,4]]:variant===1?[[.04,.05,6],[-.13,-.03,5],[.13,-.075,4]]:[[0,0,6],[-.11,-.10,4],[.12,.09,5]];
 const levels=[0,.24,.53,.79,.94,1],widths=[.52,1,.88,.55,.19,0];
 for(const [cx,cz,count] of crowns)for(let k=0;k<count;k++){
  const a=k*2.399+rand()*.85+variant*.64,dx=Math.cos(a),dz=Math.sin(a),w=.036+rand()*.027;
  const h=(.135+rand()*.14)*(cx===0&&cz===0?1.12:.86);
  const bend=.08+rand()*.09,r=.012+rand()*.04,bx=cx+dx*r,bz=cz+dz*r;
  tipC.set(palette[Math.floor(rand()*palette.length)]);let prev=null;
  for(let j=0;j<levels.length;j++){const t=levels[j],off=bend*t*t,y=-.026+h*(t-.18*t*t),X=bx+dx*off,Z=bz+dz*off;
   const c=baseC.clone().lerp(tipC,Math.min(1,t+.18));const ww=w*widths[j]*.5;
   // Slight longitudinal fold makes soft highlights instead of visible black cards.
   let row;if(j===levels.length-1)row=[add(X,y,Z,c)];else {const fold=w*.10*Math.sin(Math.PI*t);row=[add(X-dz*ww,y-fold,Z+dx*ww,c),add(X,y+fold,Z,c),add(X+dz*ww,y-fold,Z-dx*ww,c)]}
   if(prev){if(row.length===1){idx.push(prev[0],row[0],prev[1],prev[1],row[0],prev[2])}else for(let s=0;s<2;s++)idx.push(prev[s],row[s],prev[s+1],prev[s+1],row[s],row[s+1]);}prev=row;
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function addSoftGrass(T,root,rs,file,bounds,forestDetails,customGround=null){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});const geo=[0,1,2].map(v=>softGrassGeometry(T,v));const groups=new Map();
 for(const [i,r] of rs.entries()){const [x,z,s,yaw]=r,k=(i%3)+':'+Math.floor(x/20)+','+Math.floor(z/20);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
 for(const [k,chunk] of groups){const no=Number(k.split(':')[0]),m=new T.InstancedMesh(geo[no],mat,chunk.length),ob=new T.Object3D();m.name='Soft forest grass '+file;for(const [i,[x,z,s,yaw]] of chunk.entries()){
  // Previously seated grass matched this same triangulated surface. Restore
  // its actual surface reference; embed only the new much-shorter leaf bases.
  const surface=customGround?customGround(x,z):forestGrassSeatY(x,z,s,file,bounds)+(file==='Grass_Common_Tall'?.43:.33)*s;
  const factor=Math.min(1.21,Math.max(.73,s*1.85));ob.position.set(x,surface-.014,z);ob.rotation.y=yaw;ob.scale.set(factor,factor*(file==='Grass_Common_Tall'?1.08:.87),factor);ob.updateMatrix();m.setMatrixAt(i,ob.matrix);
 }m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();root.add(m);forestDetails.push({ins:m,x:chunk.reduce((a,r)=>a+r[0],0)/chunk.length,z:chunk.reduce((a,r)=>a+r[1],0)/chunk.length})}
}
