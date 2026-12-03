import * as T from './vendor/three.module.min.js';

// Layered flower borders and lantern posts, the way builders dress a village: tall plants at the back, soft blooms in the middle,
// low daisies and round shrubs at the front, lanterns marking the path. All instanced, so it stays cheap.
function rng(seed){let s=seed>>>0;return()=>((s=Math.imul(s^s>>>15,2246822519)+1013904223>>>0)/4294967296);}

export function buildGardenBorders(parent,{lane,houses,obstacles=[],heightAt=()=>0,seed=29}){
  const rand=rng(seed);
  const root=new T.Group();root.name='Flower borders and lanterns';parent.add(root);
  const blocked=(x,z,pad=.9)=>obstacles.some(([ox,oz,r=1.6])=>Math.hypot(ox-x,oz-z)<r+pad);
  const laneAt=x=>{
    for(let i=0;i<lane.length-1;i++){
      const [ax,az]=lane[i],[bx,bz]=lane[i+1];
      if((x<=ax&&x>=bx)||(x>=ax&&x<=bx))return az+(bz-az)*((x-ax)/(bx-ax||1));
    }
    return lane[lane.length-1][1];
  };
  const inLane=(x,z)=>Math.abs(z-laneAt(x))<1.5;
  const lavender=[],hydrangea=[],daisy=[],shrub=[],stem=[];
  const purples=['#9a7bd8','#b392e8','#8a6fcf'],pinks=['#ff9fc4','#ff86b3','#ffb8d2','#ffd0e0'],hydra=['#c9a6ff','#ff9fc4','#ffb8d2','#ffd36e'];
  const add=(list,x,z,s,color,y=0,sy=1)=>list.push({x,z,s,color,y,sy});

  for(const h of houses){
    const toward=Math.sign(Math.cos(h.yaw))||1;
    const front=h.z+toward*3.9;
    for(const side of [-1,1]){
      for(let i=0;i<14;i++){
        const dx=side*(1.1+rand()*3.6);
        const x=h.x+dx;
        const depth=rand();           // 0 = back of the bed (toward the house), 1 = front (toward the path)
        const z=front-toward*(1.1-depth*2.1)+(rand()-.5)*.4;
        if(blocked(x,z,.4)||inLane(x,z))continue;
        if(depth<.38){ // back row: tall lavender spikes in clumps
          for(let k=0;k<4;k++)add(lavender,x+(rand()-.5)*.4,z+(rand()-.5)*.3,.04+rand()*.02,purples[(rand()*3)|0],0,1.1+rand()*.6);
        }else if(depth<.72){ // middle: hydrangea and rose puffs
          add(hydrangea,x,z,.15+rand()*.08,hydra[(rand()*4)|0],.14,.8);
          for(let k=0;k<3;k++)add(hydrangea,x+(rand()-.5)*.5,z+(rand()-.5)*.5,.1+rand()*.07,pinks[(rand()*4)|0],.1,.8);
          add(shrub,x,z,.2,'#5f9447',.06,.7);
        }else{ // front: low daisies and the odd round shrub
          for(let k=0;k<5;k++)add(daisy,x+(rand()-.5)*.5,z+(rand()-.5)*.5,.07+rand()*.03,rand()<.6?'#fff6f8':'#ffe38a',.05,.5);
          if(rand()<.35)add(shrub,x,z,.3+rand()*.15,['#5f9447','#6fa14e','#7db65a'][(rand()*3)|0],.18,.9);
        }
      }
    }
  }
  // Path edges: bursts of blooms spilling out of the stones.
  for(let x=lane[0][0];x>lane[lane.length-1][0];x-=.95){
    for(const side of [-1,1]){
      if(rand()<.45)continue;
      const z=laneAt(x)+side*(1.65+rand()*.55),px=x+(rand()-.5)*.6;
      if(blocked(px,z,.3))continue;
      const tone=pinks[(rand()*4)|0];
      for(let k=0;k<3;k++)add(hydrangea,px+(rand()-.5)*.3,z+(rand()-.5)*.3,.1+rand()*.06,rand()<.5?tone:hydra[(rand()*4)|0],.1,.8);
      if(rand()<.5)add(lavender,px,z,.06,purples[(rand()*3)|0],0,1.5);
    }
  }

  const make=(list,geo,mat,rotate)=>{
    if(!list.length)return;
    const mesh=new T.InstancedMesh(geo,mat,list.length);
    const o=new T.Object3D(),c=new T.Color();
    list.forEach((it,i)=>{
      o.position.set(it.x,heightAt(it.x,it.z)+it.y,it.z);
      o.rotation.set(0,rotate?rand()*6.28:0,0);
      o.scale.set(it.s,it.s*it.sy,it.s);o.updateMatrix();
      mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,c.set(it.color));
    });
    mesh.castShadow=false;mesh.receiveShadow=true;root.add(mesh);
  };
  const spike=new T.ConeGeometry(1,4.2,5);spike.translate(0,2.1,0);
  const puff=new T.IcosahedronGeometry(1,1);
  const disc=new T.CylinderGeometry(1,1,.4,7);
  make(lavender,spike,new T.MeshStandardMaterial({roughness:.7}),true);
  make(hydrangea,puff,new T.MeshStandardMaterial({roughness:.55,emissive:'#ff9fc4',emissiveIntensity:.06}),true);
  make(daisy,disc,new T.MeshStandardMaterial({roughness:.6}),true);
  make(shrub,puff,new T.MeshStandardMaterial({roughness:.9}),true);

  // Lantern posts alternate sides along the lane: stone foot, timber post, glowing glass, little roof.
  const foot=[],post=[],glass=[],cap=[];
  let flip=1;
  for(let x=lane[0][0]-4;x>lane[lane.length-1][0]+2;x-=7.4){
    const z=laneAt(x)+flip*2.15;flip*=-1;
    if(blocked(x,z,.5))continue;
    foot.push({x,z,s:.3,color:'#b9ad99',y:.12,sy:.9});
    post.push({x,z,s:.1,color:'#7a4f33',y:.95,sy:11});
    glass.push({x,z,s:.24,color:'#ffd27a',y:1.74,sy:1.35});
    cap.push({x,z,s:.32,color:'#5b3a2a',y:2.05,sy:.7});
  }
  make(foot,new T.CylinderGeometry(1,1.25,1,8),new T.MeshStandardMaterial({roughness:.9}),false);
  make(post,new T.CylinderGeometry(1,1,.2,6),new T.MeshStandardMaterial({roughness:.8}),false);
  make(glass,new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:'#fff1c2',emissive:'#ffb347',emissiveIntensity:2.2,roughness:.3}),false);
  make(cap,new T.ConeGeometry(1,1.1,6),new T.MeshStandardMaterial({roughness:.8}),false);
  return root;
}
