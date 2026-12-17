// Draws the baked biome map (environment/world/world-ground.bin, made by tools/build-world.mjs from world-terrain.js)
// and answers "how high is the ground here" for walking. Also the rivers' and sea's water, wooden bridges and dirt paths.
import * as T from './vendor/three.module.min.js';
import { riverLevel, RIVERS, PATHS, PATH_HALF, BRIDGES, PONDS, bridgeTop, deckHeight, worldWaterBlocks, onFestivalPond, FESTIVAL_POND } from './world-terrain.js';
import { COMPACT,coastWalkSamples } from './sunpetal-compact-map.mjs';
import { marketOpen } from './market.js';
import { usePathMaterial, worldUVs } from './reef-path-materials.js';
import { HUB } from './hub-layout.js';
import { heightTexture, makeWaterMaterial, stillFlow } from './world-surfaces.js?v=compact-coast-1';

export async function loadWorldGround(url='./environment/world/world-ground.bin?v=picnic-bus-access-2'){
  const buf=await (await fetch(url)).arrayBuffer(),dv=new DataView(buf);
  const N=dv.getUint32(4,true),STEP=dv.getFloat32(8,true),O=dv.getFloat32(12,true);
  const H=new Float32Array(N*N);for(let k=0;k<N*N;k++)H[k]=dv.getInt16(16+k*2,true)/100;
  const col=new Uint8Array(buf,16+N*N*2,N*N*3);
  const at=(i,j)=>H[Math.min(N-1,Math.max(0,j))*N+Math.min(N-1,Math.max(0,i))];
  // same triangles as the PlaneGeometry mesh (diagonal from (i,j+1) to (i+1,j))
  function ground(x,z){
    const gx=(x-O)/STEP,gz=(z-O)/STEP,i=Math.floor(gx),j=Math.floor(gz),fx=gx-i,fz=gz-j;
    const h00=at(i,j),h10=at(i+1,j),h01=at(i,j+1),h11=at(i+1,j+1);
    return fx+fz<=1?h00+(h10-h00)*fx+(h01-h00)*fz:h11+(h01-h11)*(1-fx)+(h10-h11)*(1-fz);
  }
  const height=(x,z)=>{const b=bridgeTop(x,z),g=ground(x,z);if(b!==null)return Math.max(b,g);if(marketOpen()&&onFestivalPond(x,z))return FESTIVAL_POND.ice;return g;};
  return {N,STEP,O,H,col,ground,height,blocks:(x,z)=>worldWaterBlocks(x,z,ground(x,z))};
}

// The ground mesh, with the game's grass tucked under the hub (meshHeight already does that).
export function buildWorldMesh(world,meshHeight){
  const {N,STEP,O,col}=world,size=(N-1)*STEP;
  const geo=new T.PlaneGeometry(size,size,N-1,N-1);geo.rotateX(-Math.PI/2);geo.translate(O+size/2,0,O+size/2);
  const pos=geo.attributes.position,colors=new Float32Array(pos.count*3);
  for(let k=0;k<pos.count;k++){
    pos.setY(k,meshHeight(pos.getX(k),pos.getZ(k)));
    colors[k*3]=col[k*3]/255;colors[k*3+1]=col[k*3+1]/255;colors[k*3+2]=col[k*3+2]/255;
  }
  // the baked colours are sRGB: convert, or the whole map looks washed out
  for(let k=0;k<colors.length;k++){const c=colors[k];colors[k]=c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);}
  geo.setAttribute('color',new T.BufferAttribute(colors,3));geo.computeVertexNormals();
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.95}));
  m.name='Biome ground';m.receiveShadow=true;return m;
}

// Water: river ribbons (outside the hub; the hub has its own), marsh ponds, and the sea along the south.
// Each gets its own animated material (world-surfaces.js). Meshes reach a little under the banks: the shoreline is where the
// ground meets the water, and the shader finds depth (foam, clear shallows) from the ground height under each pixel.
export function buildWorldWater(world,S,frame){
  const g=new T.Group();g.name='Biome water';
  const heights=heightTexture('world',world);
  const mats={sea:makeWaterMaterial('sea',S,heights,frame),river:makeWaterMaterial('river',S,heights,frame),pond:makeWaterMaterial('pond',S,heights,frame)};
  const inHub=(x,z)=>x>HUB.x0+.5&&x<HUB.x0+HUB.nx-1.5&&z>HUB.z0+.5&&z<HUB.z0+HUB.nz-1.5;
  for(const r of RIVERS){
    const pos=[],idx=[],flow=[];let prev=-1,acc=0;
    for(let i=0;i<r.pts.length-1;i++){
      const [ax,az]=r.pts[i],[bx,bz]=r.pts[i+1],n=Math.ceil(Math.hypot(bx-ax,bz-az)/1.5);
      let dx=bx-ax,dz=bz-az;const l=Math.hypot(dx,dz);dx/=l;dz/=l;
      for(let k=0;k<=n;k++){
        if(i<r.pts.length-2&&k===n)continue;
        const t=k/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t,y=riverLevel(r,acc+t*l),w=r.hw+1.2;
        if(inHub(x,z)){prev=-1;continue;}
        const v=pos.length/3;pos.push(x-dz*w,y,z+dx*w,x+dz*w,y,z-dx*w);flow.push(dx,dz,dx,dz);
        if(prev>=0)idx.push(prev,v,prev+1,prev+1,v,v+1);   // facing up (the old order faced down, so most of the river was culled)
        prev=v;
      }
      acc+=l;
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('flow',new T.Float32BufferAttribute(flow,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    const m=new T.Mesh(geo,mats.river);m.name='River '+r.id;g.add(m);
  }
  // pond discs reach past the carved bowl so the bank, not the disc's rim, makes the shoreline
  for(const [x,z,rx,rz] of PONDS){
    const geo=new T.CircleGeometry(1,48);geo.rotateX(-Math.PI/2);const P=geo.attributes.position;
    for(let k=0;k<P.count;k++)P.setXYZ(k,x+P.getX(k)*rx*1.25,-.3,z+P.getZ(k)*rz*1.25);
    stillFlow(geo);const m=new T.Mesh(geo,mats.pond);m.name='Marsh pond';g.add(m);
  }
  const sg=new T.PlaneGeometry(1600,700,1,1);sg.rotateX(-Math.PI/2);sg.translate(0,-.6,620);stillFlow(sg);
  const sea=new T.Mesh(sg,mats.sea);sea.name='Sea';g.add(sea);
  return g;
}

// Wooden footbridges where the dirt paths cross the rivers.
export function buildBridges(){
  const g=new T.Group();g.name='Biome bridges';
  const wood=new T.MeshStandardMaterial({color:'#8a6240',roughness:.85}),woodB=new T.MeshStandardMaterial({color:'#7d5838',roughness:.85}),dark=new T.MeshStandardMaterial({color:'#5e4029',roughness:.9});
  for(const b of BRIDGES){
    // planks follow the arch (deckHeight), posts and rails ride on top of them
    const br=new T.Group();br.position.set(b.x,0,b.z);br.rotation.y=b.yaw;
    const n=Math.ceil(b.half*2/.32),L=b.half*2/n;
    for(let k=0;k<n;k++){const a=-b.half+(k+.5)*L,y=deckHeight(b,a),slope=(deckHeight(b,a+.05)-deckHeight(b,a-.05))/.1;
      const plank=new T.Mesh(new T.BoxGeometry(b.width*2,.12,L*1.02),k%2?wood:woodB);plank.position.set(0,y-.06,a);plank.rotation.x=-Math.atan(slope);
      plank.castShadow=plank.receiveShadow=true;br.add(plank);}
    for(const s of [-1,1]){
      for(let k=0;k<=6;k++){const a=-b.half+.3+k*(b.half*2-.6)/6,y=deckHeight(b,a);
        const post=new T.Mesh(new T.BoxGeometry(.12,.95,.12),dark);post.position.set(s*(b.width-.06),y+.42,a);br.add(post);
        if(k<6){const a2=-b.half+.3+(k+1)*(b.half*2-.6)/6,y2=deckHeight(b,a2),len=Math.hypot(a2-a,y2-y);
          const rail=new T.Mesh(new T.BoxGeometry(.09,.09,len),dark);rail.position.set(s*(b.width-.06),(y+y2)/2+.85,(a+a2)/2);rail.rotation.x=-Math.atan2(y2-y,a2-a);br.add(rail);}}
    }
    g.add(br);
  }
  return g;
}

// Dirt paths: a ribbon just above the ground, in the game's sand (low ground) or woodland (forest and snow) dirt.
export function buildDirtPaths(height,frameToWorld){
  const g=new T.Group();g.name='Biome dirt paths';
  const mat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.95});usePathMaterial(mat,'sand');
  for(const p of PATHS){
    const pts=[];for(let i=0;i<p.pts.length-1;i++){const [ax,az]=p.pts[i],[bx,bz]=p.pts[i+1],n=Math.ceil(Math.hypot(bx-ax,bz-az)/.75);for(let k=0;k<n;k++)pts.push([ax+(bx-ax)*k/n,az+(bz-az)*k/n]);}
    pts.push(p.pts[p.pts.length-1]);
    const pos=[],idx=[];
    pts.forEach(([x,z],i)=>{
      const [px,pz]=pts[Math.max(0,i-1)],[nx,nz]=pts[Math.min(pts.length-1,i+1)];let dx=nx-px,dz=nz-pz;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
      for(const s of [-1,-.5,0,.5,1]){const x2=x-dz*s*PATH_HALF,z2=z+dx*s*PATH_HALF;pos.push(x2,height(x2,z2)+.05,z2);}
      if(i)for(let j=0;j<4;j++){const a=(i-1)*5+j,b=i*5+j;idx.push(a,b,a+1,a+1,b,b+1);}
    });
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
    worldUVs(geo,2.2);
    const m=new T.Mesh(geo,mat);m.name='Dirt path '+p.id;m.receiveShadow=true;g.add(m);
  }
  if(COMPACT){
    const pts=coastWalkSamples(),pos=[],colors=[],idx=[],SECTION=7;
    pts.forEach(([x,z],i)=>{
      const [a,b]=pts[Math.max(0,i-1)],[c,d]=pts[Math.min(pts.length-1,i+1)],dx=c-a,dz=d-b,L=Math.hypot(dx,dz)||1;
      const w=1.27+.19*Math.sin(i*.11)+.10*Math.cos(i*.37),fade=Math.min(1,i/8,(pts.length-1-i)/6);
      for(let j=0;j<SECTION;j++){
        const u=(j-3)/3,r=w*u,X=x-dz/L*r,Z=z+dx/L*r;
        pos.push(X,height(X,Z)+.06,Z);
        colors.push(1,1,1,fade*(Math.abs(u)>.95?0:Math.abs(u)>.6?.42:.87));
        if(i&&j){const q=i*SECTION+j;idx.push(q-SECTION-1,q-1,q-SECTION,q-SECTION,q-1,q);}
      }
    });
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,4));
    geometry.setIndex(idx);geometry.computeVertexNormals();worldUVs(geometry,2.2);
    const trail=new T.MeshStandardMaterial({color:'#dabc91',roughness:.95,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
    usePathMaterial(trail,'sand');
    const mesh=new T.Mesh(geometry,trail);mesh.name='Coastal route • village to beach';mesh.receiveShadow=true;g.add(mesh);
  }
  return g;
}

// Give the biome ground the hub's own meadow texture, at the hub's tiling, so the village edge has no seam.
// Grassy ground shows the texture (tinted toward its biome colour further out); snow, sand and rock keep their colours.
export function dressWithMeadow(ground,hubRoot,frame){
  let src=null;hubRoot.traverse(o=>{if(o.isMesh&&o.material?.map&&/Meadow/.test(o.material.name)&&o.geometry.attributes.uv&&(!src||o.geometry.attributes.position.count>src.geometry.attributes.position.count))src=o;});
  if(!src||!src.material.map)return false;
  src.updateWorldMatrix(true,false);
  const P=src.geometry.attributes.position,U=src.geometry.attributes.uv,v=new T.Vector3();
  // least-squares fit u,v = a*x + b*z + c over the hub terrain's vertices (world x,z)
  const S=[[0,0,0],[0,0,0],[0,0,0]],ru=[0,0,0],rv=[0,0,0],step=Math.max(1,Math.floor(P.count/4000));
  for(let i=0;i<P.count;i+=step){v.fromBufferAttribute(P,i).applyMatrix4(src.matrixWorld);const r=[v.x,v.z,1],u=U.getX(i),w=U.getY(i);
    for(let a=0;a<3;a++){for(let b=0;b<3;b++)S[a][b]+=r[a]*r[b];ru[a]+=r[a]*u;rv[a]+=r[a]*w;}}
  const solve=(A,y)=>{const M=A.map((r,i)=>[...r,y[i]]);for(let i=0;i<3;i++){let p=i;for(let k=i+1;k<3;k++)if(Math.abs(M[k][i])>Math.abs(M[p][i]))p=k;[M[i],M[p]]=[M[p],M[i]];
      for(let k=0;k<3;k++)if(k!==i){const f=M[k][i]/M[i][i];for(let j=i;j<4;j++)M[k][j]-=f*M[i][j];}}return M.map((r,i)=>r[3]/r[i]);};
  const fu=solve(S,ru),fv=solve(S,rv);
  const geo=ground.geometry,G=geo.attributes.position,C=geo.attributes.color,N=geo.attributes.normal,n=G.count;
  const uv=new Float32Array(n*2),tint=new Float32Array(n*3),mask=new Float32Array(n);
  const avg=[.27,.46,.14];   // the meadow texture's average colour, linear
  const hx0=HUB.x0+frame.x,hx1=HUB.x0+HUB.nx-1+frame.x,hz0=HUB.z0+frame.z,hz1=HUB.z0+HUB.nz-1+frame.z;
  ground.updateWorldMatrix(true,false);
  for(let i=0;i<n;i++){v.fromBufferAttribute(G,i).applyMatrix4(ground.matrixWorld);
    uv[i*2]=fu[0]*v.x+fu[1]*v.z+fu[2];uv[i*2+1]=fv[0]*v.x+fv[1]*v.z+fv[2];
    const r=C.getX(i),g=C.getY(i),b=C.getZ(i),green=Math.max(0,Math.min(1,(g-Math.max(r,b))/(g+.02)*2.2));
    const out=Math.max(hx0-v.x,v.x-hx1,hz0-v.z,v.z-hz1,0),near=1-Math.min(1,Math.max(0,(out-6)/40));
    // steep slopes (the mountain cliffs) keep their own colours: the flat texture would stretch into stripes there
    const flat=Math.min(1,Math.max(0,(N.getY(i)-.72)/.16));
    mask[i]=Math.max(green,near*.999)*flat;
    const k=1-near;tint[i*3]=1+(r/avg[0]-1)*k;tint[i*3+1]=1+(g/avg[1]-1)*k;tint[i*3+2]=1+(b/avg[2]-1)*k;}
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setAttribute('tint',new T.BufferAttribute(tint,3));geo.setAttribute('meadow',new T.BufferAttribute(mask,1));
  const map=src.material.map;map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true;
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,map});
  mat.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 tint;attribute float meadow;varying vec3 vTint;varying float vMeadow;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvTint=tint;vMeadow=meadow;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vTint;varying float vMeadow;')
      .replace('#include <map_fragment>','vec4 meadowTex=texture2D(map,vMapUv);')
      .replace('#include <color_fragment>','diffuseColor.rgb=mix(vColor.rgb,meadowTex.rgb*vTint,vMeadow);');
  };
  ground.material.dispose();ground.material=mat;return true;
}
