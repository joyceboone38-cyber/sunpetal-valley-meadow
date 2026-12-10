// The village stream's scenery: rocks along the banks, reeds and lily pads. The water itself, the carving and the bridges come from the world plan (reef-world-water).
// Local metres, hub at the origin, inside the seabed group.
import {worldPlan,streamLine} from './reef-world-plan.js';
import {loadReefModel} from './reef-model-loader.js';
import {waterY} from './reef-world-water.js';

const rng=seed=>{let s=seed>>>0;return()=>((s=Math.imul(s^s>>>15,2246822519)+1013904223>>>0)/4294967296);};

export function buildVillageStream(T,group,groundHeight){
  const holder=new T.Group();holder.name='Village stream scenery';group.add(holder);
  const S=worldPlan.stream;
  const rand=rng(1234);
  const uTime={value:0};

  // ---- stones along the banks, more where the water turns ----
  {
    const rockFiles=['Rock_Medium_1','Rock_Medium_2','Rock_Medium_3'].map(n=>'./environment/nature/'+n+'.glb');
    Promise.all(rockFiles.map(f=>loadReefModel(f).then(r=>r.scene).catch(()=>null))).then(rocks=>{
      rocks=rocks.filter(Boolean);if(!rocks.length)return;
      const place=(x,z,size)=>{const r=rocks[Math.floor(rand()*rocks.length)].clone(true);const bb=new T.Box3().setFromObject(r),sz=bb.getSize(new T.Vector3());
        r.scale.setScalar(size/Math.max(sz.x,sz.y,sz.z));r.position.set(x,groundHeight(x,z)-size*.25,z);r.rotation.set(rand()*.4,rand()*6.28,rand()*.4);holder.add(r);};
      const line=streamLine;for(let i=4;i<line.length-6;i+=3){if(rand()<.45)continue;
        const [x,z]=line[i],[x2,z2]=line[i+1],dx=x2-x,dz=z2-z,l=Math.hypot(dx,dz)||1,side=rand()<.5?-1:1,off=S.half+.6+rand()*.5;
        const px=x-dz/l*off*side,pz=z+dx/l*off*side;if(nearBridge(px,pz))continue;place(px,pz,.35+rand()*.55);}
    });
  }
  // ---- reeds and lily pads along the stream ----
  {
    const reedMat=new T.MeshStandardMaterial({color:'#6e9a4a',roughness:.9,side:T.DoubleSide});
    const tipMat=new T.MeshStandardMaterial({color:'#7a5536',roughness:.8});
    const blade=new T.ConeGeometry(.035,1,4,1,true).translate(0,.5,0),tip=new T.CylinderGeometry(.045,.045,.22,6).translate(0,1.02,0);
    const N=360,reeds=new T.InstancedMesh(blade,reedMat,N),tips=new T.InstancedMesh(tip,tipMat,N/3|0);const o=new T.Object3D();let n=0,t=0;
    const line=streamLine;
    for(let i=2;i<line.length-4&&n<N;i++){
      if(rand()<.55)continue;
      const [x,z]=line[i],[x2,z2]=line[i+1],dx=x2-x,dz=z2-z,l=Math.hypot(dx,dz)||1,side=rand()<.5?-1:1;
      const cx=x-dz/l*(S.half+.15)*side,cz=z+dx/l*(S.half+.15)*side;if(nearBridge(cx,cz))continue;
      const k=5+Math.floor(rand()*6);
      for(let j=0;j<k&&n<N;j++){const px=cx+(rand()-.5)*.8,pz=cz+(rand()-.5)*.8,h=.7+rand()*.6;
        o.position.set(px,Math.max(groundHeight(px,pz),waterY)-.05,pz);o.rotation.set((rand()-.5)*.25,rand()*6,(rand()-.5)*.25);o.scale.set(1,h,1);o.updateMatrix();reeds.setMatrixAt(n++,o.matrix);
        if(j%3===0&&t<tips.count){tips.setMatrixAt(t++,o.matrix);}}
    }
    reeds.count=n;tips.count=t;holder.add(reeds,tips);
    const padMat=new T.MeshStandardMaterial({color:'#5f9a4c',roughness:.7,side:T.DoubleSide}),flowerMat=new T.MeshStandardMaterial({color:'#ffd3e6',emissive:'#ffb0d0',emissiveIntensity:.15});
    const pad=new T.CircleGeometry(.32,14,.35,5.6).rotateX(-Math.PI/2);
    const pads=new T.InstancedMesh(pad,padMat,60),fl=new T.InstancedMesh(new T.IcosahedronGeometry(.09,0),flowerMat,20);let np=0,nf=0;
    for(let i=6;i<line.length-8&&np<60;i+=2){if(rand()<.5)continue;const [x,z]=line[i];const m=1+Math.floor(rand()*3);
      for(let j=0;j<m&&np<60;j++){const px=x+(rand()-.5)*S.half,pz=z+(rand()-.5)*S.half;if(nearBridge(px,pz))continue;
        o.position.set(px,waterY+.03,pz);o.rotation.set(0,rand()*6,0);const sc=.7+rand()*.6;o.scale.set(sc,1,sc);o.updateMatrix();pads.setMatrixAt(np++,o.matrix);
        if(rand()<.3&&nf<20){o.position.y+=.06;o.updateMatrix();fl.setMatrixAt(nf++,o.matrix);}}}
    pads.count=np;fl.count=nf;pads.renderOrder=2;holder.add(pads,fl);
  }
  holder.userData.update=t=>{
    uTime.value=t;
  };
  return holder;
}
function nearBridge(x,z){
  for(const b of worldPlan.bridges)if(b.stream&&Math.hypot(x-b.x,z-b.z)<b.len*.65)return true;
  return false;
}
