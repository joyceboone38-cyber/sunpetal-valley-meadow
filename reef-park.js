// The Sunpetal park: a flower-covered tiered fountain in the middle of a cross-shaped garden, the way
// the Heartopia garden layouts are drawn. Four stepping-stone arms lead out from the fountain, the
// four corners alternate between flower beds and little fenced garden plots, a low hedge rings the
// whole thing with gaps where the arms leave, and lamp posts and benches sit around the water.
// Everything is sized for a 1.3 unit tall player and sits on the real ground height.
import * as T from './vendor/three.module.min.js';

import {PARK} from './reef-park-plan.js';
export {PARK};

const rngFrom=seed=>{let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};};
const hex=c=>new T.Color(c);
const BED_MIN=3.6,BED_MAX=9.0;           // each corner bed spans this range on both axes
const ARM_HALF=.7;                       // half width of a stepping stone arm

export function buildPark(group,groundHeight){
  const rand=rngFrom(4242);
  const root=new T.Group();root.name='Sunpetal Park';root.position.set(PARK.x,0,PARK.z);group.add(root);
  const gy=(lx,lz)=>groundHeight(PARK.x+lx,PARK.z+lz);

  // ---- shared materials -------------------------------------------------------------------
  const stoneMat=new T.MeshStandardMaterial({color:hex('#b4c4bc'),roughness:.8,side:T.DoubleSide});
  const stoneDark=new T.MeshStandardMaterial({color:hex('#8fa39c'),roughness:.85,side:T.DoubleSide});
  const mossMat=new T.MeshStandardMaterial({color:hex('#6fa05c'),roughness:.9});
  const waterMat=new T.MeshStandardMaterial({color:hex('#5fd3da'),emissive:hex('#2aa9bc'),emissiveIntensity:.45,roughness:.12,transparent:true,opacity:.9});
  const sheetMat=new T.MeshStandardMaterial({color:hex('#bff4f6'),emissive:hex('#7fdde6'),emissiveIntensity:.35,roughness:.1,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false});
  const whiteMat=new T.MeshStandardMaterial({color:hex('#fbf7ee'),roughness:.7});
  const woodMat=new T.MeshStandardMaterial({color:hex('#b78552'),roughness:.8});
  const ironMat=new T.MeshStandardMaterial({color:hex('#34504f'),roughness:.55,metalness:.25});
  const glowMat=new T.MeshStandardMaterial({color:hex('#fff3c8'),emissive:hex('#ffd98a'),emissiveIntensity:.9,roughness:.3});
  const soilMat=new T.MeshStandardMaterial({color:hex('#8d6542'),roughness:1});
  const soilEdge=new T.MeshStandardMaterial({color:hex('#a77b52'),roughness:1});
  const bedSoil=new T.MeshStandardMaterial({color:hex('#5d7a3a'),roughness:1});

  // ---- instanced collectors ---------------------------------------------------------------
  const blooms=[],leaves=[],bushes=[],pickets=[],stones=[],sprouts=[];
  const palette=['#ff7ea6','#ffb3cf','#ffffff','#fff0a8','#b9a2ff','#7fb4ff','#ff9a62','#e85a7c','#c8b4ff','#9fd8ff'];
  const addBloom=(x,y,z,s,color)=>blooms.push({x,y,z,s,color});
  const addLeaf=(x,y,z,s,color='#4f9a45')=>leaves.push({x,y,z,s,color});
  const addBush=(x,y,z,s,color)=>bushes.push({x,y,z,s,color:color||['#3f8a3e','#4b9a45','#5aa84e','#367a39'][Math.floor(rand()*4)]});
  const flowerClump=(lx,lz,y,color,scale=1,n=3)=>{
    addLeaf(lx,y+.07*scale,lz,.17*scale);
    for(let i=0;i<n;i++){
      const a=rand()*Math.PI*2,d=rand()*.14*scale;
      addBloom(lx+Math.cos(a)*d,y+.2*scale+rand()*.1*scale,lz+Math.sin(a)*d,.085*scale*(.8+rand()*.5),color);
    }
  };
  // ground-hugging flat patch: a subdivided plane whose vertices follow the terrain
  const patch=(cx,cz,w,d,material,lift,segs=6)=>{
    const g=new T.PlaneGeometry(w,d,segs,segs);g.rotateX(-Math.PI/2);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,gy(cx+p.getX(i),cz+p.getZ(i))+lift);
    g.translate(cx,0,cz);g.computeVertexNormals();
    const m=new T.Mesh(g,material);m.receiveShadow=true;root.add(m);return m;
  };

  // ============================ the fountain ================================================
  const fountain=new T.Group();fountain.name='Flower Fountain';
  const fy=gy(0,0);fountain.position.set(0,fy,0);root.add(fountain);
  const lathe=(pts,mat,seg=48)=>new T.Mesh(new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r,y)),seg),mat);
  // stone step ring and the big basin
  const stepRing=new T.Mesh(new T.CylinderGeometry(2.75,2.9,.12,48),stoneDark);stepRing.position.y=.06;fountain.add(stepRing);
  fountain.add(lathe([[1.8,.12],[2.2,.12],[2.3,.34],[2.26,.6],[2.04,.64],[1.98,.52],[1.8,.4],[1.8,.12]],stoneMat,56));
  const rimTrim=new T.Mesh(new T.TorusGeometry(2.17,.07,8,64),stoneDark);rimTrim.rotation.x=Math.PI/2;rimTrim.position.y=.64;fountain.add(rimTrim);
  const basinWater=new T.Mesh(new T.CircleGeometry(1.98,48),waterMat);basinWater.rotation.x=-Math.PI/2;basinWater.position.y=.5;fountain.add(basinWater);
  // pedestal and the middle bowl
  const ped=new T.Mesh(new T.CylinderGeometry(.34,.5,.9,20),stoneMat);ped.position.y=.55;fountain.add(ped);
  fountain.add(Object.assign(lathe([[0,.98],[.5,1.0],[.95,1.18],[1.18,1.36],[1.1,1.38],[.9,1.3],[.4,1.14],[0,1.12]],stoneMat),{}));
  const bowl2Water=new T.Mesh(new T.CircleGeometry(1.0,36),waterMat);bowl2Water.rotation.x=-Math.PI/2;bowl2Water.position.y=1.3;fountain.add(bowl2Water);
  // upper stem and small bowl
  const stem2=new T.Mesh(new T.CylinderGeometry(.16,.24,.55,16),stoneMat);stem2.position.y=1.62;fountain.add(stem2);
  fountain.add(lathe([[0,1.82],[.3,1.84],[.55,1.98],[.66,2.12],[.6,2.14],[.5,2.08],[.2,1.96],[0,1.95]],stoneMat,36));
  const bowl3Water=new T.Mesh(new T.CircleGeometry(.54,28),waterMat);bowl3Water.rotation.x=-Math.PI/2;bowl3Water.position.y=2.07;fountain.add(bowl3Water);
  const finial=new T.Mesh(new T.SphereGeometry(.15,16,12),stoneMat);finial.position.y=2.3;fountain.add(finial);
  const spire=new T.Mesh(new T.ConeGeometry(.08,.28,10),stoneMat);spire.position.y=2.5;fountain.add(spire);
  // thin water sheets spilling from each bowl to the next
  const sheet1=new T.Mesh(new T.CylinderGeometry(.66,1.05,.6,32,1,true),sheetMat);sheet1.position.y=1.7;fountain.add(sheet1);
  const sheet2=new T.Mesh(new T.CylinderGeometry(1.15,1.4,.7,40,1,true),sheetMat);sheet2.position.y=.95;sheet2.scale.set(1,1,1);fountain.add(sheet2);
  // droplets that arc out of the top bowl and the middle bowl
  const dropMesh=new T.InstancedMesh(new T.SphereGeometry(.045,6,5),new T.MeshStandardMaterial({color:hex('#e6fdff'),emissive:hex('#9be8f2'),emissiveIntensity:.6,transparent:true,opacity:.85}),44);
  dropMesh.frustumCulled=false;fountain.add(dropMesh);
  const drops=Array.from({length:44},(_,i)=>({a:(i%11)/11*Math.PI*2+rand()*.4,ph:rand(),big:i<22}));

  // flowers and moss overgrowing the fountain: around the basin rim, on each bowl, and a ring of beds at its foot
  const fx=(a,r,y,color,s=1,n=3)=>flowerClump(Math.cos(a)*r,Math.sin(a)*r,fy+y,color,s,n);
  for(let i=0;i<34;i++){const a=i/34*Math.PI*2+rand()*.1;fx(a,2.16+rand()*.12,.63,palette[Math.floor(rand()*palette.length)],1.1,3);}
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2+rand()*.2;fx(a,1.1,1.35,palette[Math.floor(rand()*palette.length)],.95,3);}
  for(let i=0;i<7;i++){const a=i/7*Math.PI*2+rand()*.3;fx(a,.58,2.12,palette[Math.floor(rand()*palette.length)],.8,2);}
  // moss and ivy blobs hugging the stone
  for(let i=0;i<46;i++){
    const a=rand()*Math.PI*2,r=2.28+rand()*.08,y=.12+rand()*.45;
    const m=new T.Mesh(new T.SphereGeometry(.16+rand()*.1,8,6),mossMat);m.scale.set(1,.7,1);m.position.set(Math.cos(a)*r,y,Math.sin(a)*r);fountain.add(m);
  }
  for(let i=0;i<14;i++){
    const a=rand()*Math.PI*2,m=new T.Mesh(new T.SphereGeometry(.2,8,6),mossMat);m.scale.set(1,.8,1);m.position.set(Math.cos(a)*1.15,1.3,Math.sin(a)*1.15);fountain.add(m);
  }
  // foot ring: trimmed round bushes with flowers and wild flower drifts
  for(let i=0;i<12;i++){
    const a=i/12*Math.PI*2+Math.PI/12,r=3.25,x=Math.cos(a)*r,z=Math.sin(a)*r;
    addBush(x,gy(x,z)+.28,z,.42);
  }
  for(let i=0;i<64;i++){
    const a=rand()*Math.PI*2,r=2.95+rand()*.9,x=Math.cos(a)*r,z=Math.sin(a)*r;
    if(Math.abs(Math.cos(a))>.93||Math.abs(Math.sin(a))>.93)continue; // keep the arms clear
    flowerClump(x,z,gy(x,z),palette[Math.floor(rand()*palette.length)],1.05,3);
  }

  // ============================ stepping stone arms ========================================
  const stoneGeo=new T.CylinderGeometry(.5,.55,.1,10);
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    for(let d=3.55,k=0;d<PARK.r+.8;d+=.78,k++){
      const jitter=(rand()-.5)*.14,x=dx*d+(dx?0:jitter),z=dz*d+(dz?0:jitter);
      stones.push({x,y:gy(x,z)+.04,z,sx:.9+rand()*.2,sz:.9+rand()*.2,rot:rand()*3,color:rand()<.5?'#f3efe4':'#e4dfd0'});
    }
  }
  // the diagonal stones close to the fountain, like the drawn layout
  for(const sx of [-1,1])for(const sz of [-1,1])for(let k=0;k<2;k++){
    const d=3.05+k*.62,x=sx*d*.72,z=sz*d*.72;
    stones.push({x,y:gy(x,z)+.04,z,sx:.7,sz:.7,rot:Math.atan2(sz*sx,1)+rand()*.2,color:'#f3efe4'});
  }

  // ============================ the four corner beds ======================================
  const hedgeLine=(x1,z1,x2,z2,spacing=.46,s=.3)=>{
    const len=Math.hypot(x2-x1,z2-z1),n=Math.max(2,Math.round(len/spacing));
    for(let i=0;i<=n;i++){const t=i/n,x=x1+(x2-x1)*t,z=z1+(z2-z1)*t;addBush(x,gy(x,z)+s*.8,z,s*(.9+rand()*.25));}
  };
  const fenceLine=(x1,z1,x2,z2)=>{
    const len=Math.hypot(x2-x1,z2-z1),n=Math.max(2,Math.round(len/.24));
    for(let i=0;i<=n;i++){const t=i/n,x=x1+(x2-x1)*t,z=z1+(z2-z1)*t;pickets.push({x,y:gy(x,z)+.15,z,rot:Math.atan2(x2-x1,z2-z1)});}
  };
  const flowerRows=[
    ['#ff5d6c','#fff09a','#b8a4ff','#ffb3cf','#ffffff'],
    ['#ffb12e','#ff9fc4','#5f7cff','#9a5cff','#ff8a3d'],
    ['#fff09a','#ffd0e2','#a9d3ff','#d8c4ff','#ff7ea6'],
  ];
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const cx=sx*(BED_MIN+BED_MAX)/2,cz=sz*(BED_MIN+BED_MAX)/2,w=BED_MAX-BED_MIN;
    const flowerBed=sx*sz>0;
    if(flowerBed){
      patch(cx,cz,w,w,bedSoil,.03);
      const rows=7,cols=7,pal=flowerRows[(sx>0?0:1)];
      for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
        const x=cx-w/2+.55+c*(w-1.1)/(cols-1),z=cz-w/2+.55+r*(w-1.1)/(rows-1);
        // colour blocks in columns, like the drawn layout
        const color=pal[Math.min(pal.length-1,Math.floor(c/cols*pal.length))];
        flowerClump(x+(rand()-.5)*.1,z+(rand()-.5)*.1,gy(x,z),color,1.0+rand()*.15,3);
      }
      // hedge border
      const x0=cx-w/2,x1=cx+w/2,z0=cz-w/2,z1=cz+w/2;
      hedgeLine(x0,z0,x1,z0);hedgeLine(x0,z1,x1,z1);hedgeLine(x0,z0,x0,z1);hedgeLine(x1,z0,x1,z1);
    }else{
      // two by two fenced garden plots of tilled soil
      const gap=.45,pw=(w-gap-.5)/2;
      for(const a of [-1,1])for(const b of [-1,1]){
        const px=cx+a*(pw/2+gap/2),pz=cz+b*(pw/2+gap/2);
        patch(px,pz,pw+.14,pw+.14,soilEdge,.035);
        patch(px,pz,pw-.12,pw-.12,soilMat,.05);
        // tilled furrows
        for(let f=-2;f<=2;f++){
          const x=px+f*pw*.2;
          for(let k=-3;k<=3;k++){const z=pz+k*pw*.14;sprouts.push({x,y:gy(x,z)+.06,z,s:.07+rand()*.03,color:rand()<.7?'#6bbf4f':'#8fd25c'});}
        }
        const x0=px-pw/2-.1,x1=px+pw/2+.1,z0=pz-pw/2-.1,z1=pz+pw/2+.1;
        fenceLine(x0,z0,x1,z0);fenceLine(x0,z1,x1,z1);fenceLine(x0,z0,x0,z1);fenceLine(x1,z0,x1,z1);
      }
      // grass colour under the plots so they read as a bed
      patch(cx,cz,w,w,new T.MeshStandardMaterial({color:hex('#7fb25a'),roughness:1}),.02);
    }
  }

  // ============================ park rim: hedge with gaps for the arms =====================
  const rimR=PARK.r-.4;
  for(let i=0;i<120;i++){
    const a=i/120*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
    if(Math.abs(c)>.95||Math.abs(s)>.95)continue;
    const x=c*rimR,z=s*rimR;
    addBush(x,gy(x,z)+.3,z,.38+rand()*.15);
    if(rand()<.55){const o=.28;flowerClump(x+c*o,z+s*o,gy(x,z),palette[Math.floor(rand()*palette.length)],.95,3);}
  }
  // arch posts where each arm leaves the park
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    for(const side of [-1,1]){
      const x=dx*(rimR+.1)+(dx?0:side*1.25),z=dz*(rimR+.1)+(dz?0:side*1.25);
      const post=new T.Mesh(new T.CylinderGeometry(.09,.11,1.3,10),ironMat);post.position.set(x,gy(x,z)+.65,z);root.add(post);
      const orb=new T.Mesh(new T.SphereGeometry(.13,10,8),glowMat);orb.position.set(x,gy(x,z)+1.38,z);root.add(orb);
      for(let k=0;k<3;k++)flowerClump(x+(rand()-.5)*.4,z+(rand()-.5)*.4,gy(x,z),palette[Math.floor(rand()*palette.length)],.9,3);
    }
  }

  // ============================ lamp posts and benches ====================================
  const lamp=(x,z)=>{
    const g=new T.Group();g.position.set(x,gy(x,z),z);
    const base=new T.Mesh(new T.CylinderGeometry(.16,.2,.2,10),ironMat);base.position.y=.1;g.add(base);
    const pole=new T.Mesh(new T.CylinderGeometry(.045,.07,1.7,10),ironMat);pole.position.y=1.0;g.add(pole);
    const bar=new T.Mesh(new T.CylinderGeometry(.03,.03,.7,8),ironMat);bar.rotation.z=Math.PI/2;bar.position.y=1.8;g.add(bar);
    for(const dx of [-.35,0,.35]){
      const o=new T.Mesh(new T.SphereGeometry(.1,10,8),glowMat);o.position.set(dx,dx===0?1.98:1.88,0);g.add(o);
      const cap=new T.Mesh(new T.ConeGeometry(.12,.1,10),ironMat);cap.position.set(dx,(dx===0?1.98:1.88)+.12,0);g.add(cap);
    }
    root.add(g);return g;
  };
  const lamps=[];
  for(const sx of [-1,1])for(const sz of [-1,1]){const l=lamp(sx*3.05,sz*3.05);l.rotation.y=Math.atan2(sx,sz)+Math.PI/2;lamps.push(l);}
  const bench=(x,z,rot)=>{
    const g=new T.Group();g.position.set(x,gy(x,z),z);g.rotation.y=rot;
    const seat=new T.Mesh(new T.BoxGeometry(1.35,.07,.42),woodMat);seat.position.y=.44;g.add(seat);
    const back=new T.Mesh(new T.BoxGeometry(1.35,.34,.05),woodMat);back.position.set(0,.68,-.2);back.rotation.x=-.12;g.add(back);
    for(const lx of [-.58,.58]){const leg=new T.Mesh(new T.BoxGeometry(.07,.44,.4),ironMat);leg.position.set(lx,.22,0);g.add(leg);}
    root.add(g);
  };
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    for(const side of [-1,1]){
      // benches flank every arm halfway down, turned to face it
      const d=7.0,px=-dz*side*1.5,pz=dx*side*1.5;
      const x=dx*d+px,z=dz*d+pz;
      bench(x,z,Math.atan2(-px,-pz));
    }
  }

  // ============================ build the instanced meshes ================================
  const dummy=new T.Object3D(),col=new T.Color();
  const instanced=(geo,mat,list,place,name)=>{
    if(!list.length)return null;
    const m=new T.InstancedMesh(geo,mat,list.length);m.name=name;
    list.forEach((it,i)=>{place(dummy,it);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);col.set(it.color||'#ffffff');m.setColorAt(i,col);});
    m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.frustumCulled=false;root.add(m);return m;
  };
  instanced(new T.SphereGeometry(1,8,6),new T.MeshStandardMaterial({color:0xffffff,roughness:.55,emissive:hex('#ffffff'),emissiveIntensity:.08}),blooms,(d,it)=>{d.position.set(it.x,it.y,it.z);d.scale.setScalar(it.s);d.rotation.set(0,0,0);},'park blooms');
  instanced(new T.SphereGeometry(1,8,6),new T.MeshStandardMaterial({color:0xffffff,roughness:.9}),leaves,(d,it)=>{d.position.set(it.x,it.y,it.z);d.scale.set(it.s,it.s*.6,it.s);d.rotation.set(0,rand()*3,0);},'park leaves');
  instanced(new T.SphereGeometry(1,10,8),new T.MeshStandardMaterial({color:0xffffff,roughness:.95}),bushes,(d,it)=>{d.position.set(it.x,it.y,it.z);d.scale.set(it.s,it.s*.85,it.s);d.rotation.set(0,rand()*3,0);},'park bushes');
  instanced(new T.BoxGeometry(.06,.3,.04),new T.MeshStandardMaterial({color:hex('#fbf7ee'),roughness:.7}),pickets,(d,it)=>{d.position.set(it.x,it.y,it.z);d.scale.set(1,1,1);d.rotation.set(0,it.rot,0);},'park fence');
  instanced(stoneGeo,new T.MeshStandardMaterial({color:0xffffff,roughness:.85}),stones,(d,it)=>{d.position.set(it.x,it.y,it.z);d.scale.set(it.sx,1,it.sz);d.rotation.set(0,it.rot,0);},'park stepping stones');
  instanced(new T.ConeGeometry(1,2.2,6),new T.MeshStandardMaterial({color:0xffffff,roughness:.9}),sprouts,(d,it)=>{d.position.set(it.x,it.y+it.s*1.1,it.z);d.scale.set(it.s,it.s,it.s);d.rotation.set(0,rand()*3,0);},'park sprouts');

  // ============================ animation =================================================
  const tmp=new T.Object3D();
  function update(time){
    for(let i=0;i<drops.length;i++){
      const d=drops[i],t=(time*.55+d.ph)%1;
      // arc: up from the bowl, out, and back down into the next water
      const r0=d.big?.5:.2,r1=d.big?1.55:.78,y0=d.big?2.14:2.3,yEnd=d.big?.52:1.32;
      const rr=r0+(r1-r0)*t,yy=y0+Math.sin(t*Math.PI)*(d.big?.36:.3)-(y0-yEnd)*t*t;
      tmp.position.set(Math.cos(d.a)*rr,yy,Math.sin(d.a)*rr);tmp.scale.setScalar(.7+Math.sin(t*Math.PI)*.5);tmp.updateMatrix();
      dropMesh.setMatrixAt(i,tmp.matrix);
    }
    dropMesh.instanceMatrix.needsUpdate=true;
    sheetMat.opacity=.38+Math.sin(time*2.1)*.06;
    waterMat.emissiveIntensity=.45+Math.sin(time*1.6)*.1;
    bowl3Water.position.y=2.07+Math.sin(time*2.4)*.012;
  }
  return {root,fountain,update,lamps};
}
