// The village stream's scenery: the waterfall off the rocky ledge, its plunge pool foam and mist, rocks along the
// banks, reeds and lily pads. The water itself, the carving and the bridges come from the world plan (reef-world-water).
// Local metres, hub at the origin, inside the seabed group.
import {worldPlan,streamLine} from './reef-world-plan.js';
import {loadReefModel} from './reef-model-loader.js';
import {waterY} from './reef-world-water.js';

const rng=seed=>{let s=seed>>>0;return()=>((s=Math.imul(s^s>>>15,2246822519)+1013904223>>>0)/4294967296);};

export function buildVillageStream(T,group,groundHeight){
  const holder=new T.Group();holder.name='Village stream scenery';group.add(holder);
  const S=worldPlan.stream,L=S.ledge,P=worldPlan.lakes.find(l=>l.id==='falls-pool');
  const rand=rng(1234);
  const uTime={value:0};

  // ---- waterfall: a curtain of falling water from the ledge lip into the pool ----
  {
    // walk from the ledge toward the pool and put the lip where the ground starts to fall away steeply
    const dir=new T.Vector2(P.x-L.x,P.z-L.z).normalize(),full=Math.hypot(P.x-L.x,P.z-L.z);
    const h0=groundHeight(L.x,L.z);let lipT=0;
    for(let t=0;t<full;t+=.1){const h=groundHeight(L.x+dir.x*t,L.z+dir.y*t);if(h<h0-.35){lipT=Math.max(0,t-.25);break;}}
    const lipX=L.x+dir.x*lipT,lipZ=L.z+dir.y*lipT;
    const top=groundHeight(lipX,lipZ)+.05,bottom=waterY+.02,run=Math.max(.6,full-lipT-P.rx*.55); // horizontal distance from lip to the pool
    const W=2.6,H=Math.max(1.5,top-bottom),NU=10,NV=20,pos=[],uv=[],idx=[];
    for(let j=0;j<=NV;j++){const v=j/NV,drop=v*v*.35*H+v*.65*H,out=run*Math.sqrt(v);   // pours over the lip and arcs down into the pool
      for(let i=0;i<=NU;i++){const u=i/NU-.5,w=W*(1+.25*v);
        pos.push(lipX+(-dir.y)*u*w+dir.x*out,top-drop,lipZ+dir.x*u*w+dir.y*out);uv.push(i/NU,v);}}
    for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const a=j*(NU+1)+i,b=a+NU+1;idx.push(a,b,a+1,a+1,b,b+1);}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uTime},
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform float uTime;varying vec2 vUv;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
        void main(){
          float x=vUv.x,y=vUv.y;
          float streak=.5+.5*sin(x*46.+sin(x*13.)*2.);
          float flow=fract(y*3.2-uTime*1.7+h(vec2(floor(x*28.),0.))*.7);
          float foam=smoothstep(.55,1.,streak)*smoothstep(.15,.0,abs(flow-.5)-.25);
          vec3 c=mix(vec3(.55,.83,.95),vec3(.97,.99,1.),foam*.8+smoothstep(.75,1.,y)*.6);
          float edge=smoothstep(0.,.08,x)*smoothstep(1.,.92,x);
          gl_FragColor=vec4(c,(.62+.33*foam)*edge);}`});
    const fall=new T.Mesh(geo,mat);fall.name='Village waterfall';fall.renderOrder=3;holder.add(fall);
    // foam and mist where it lands
    const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d');const gr=g.createRadialGradient(32,32,2,32,32,32);
    gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(.5,'rgba(240,250,255,.45)');gr.addColorStop(1,'rgba(240,250,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
    const puff=new T.CanvasTexture(cv);
    const foot=new T.Vector3(lipX+dir.x*run,bottom+.15,lipZ+dir.y*run);holder.userData.falls={lipX,lipZ,top,run};
    const mists=[];for(let i=0;i<14;i++){const sp=new T.Sprite(new T.SpriteMaterial({map:puff,transparent:true,depthWrite:false,opacity:.5}));sp.userData.seed=rand()*6.28;holder.add(sp);mists.push(sp);}
    holder.userData.mist={mists,foot,dir};
    // rocks heaped on the ledge face and along its top so it reads as a rocky cliff, as in the video
    const rockFiles=['Rock_Medium_1','Rock_Medium_2','Rock_Medium_3'].map(n=>'./environment/nature/'+n+'.glb');
    Promise.all(rockFiles.map(f=>loadReefModel(f).then(r=>r.scene).catch(()=>null))).then(rocks=>{
      rocks=rocks.filter(Boolean);if(!rocks.length)return;
      const place=(x,z,size,yOff=0)=>{const r=rocks[Math.floor(rand()*rocks.length)].clone(true);const bb=new T.Box3().setFromObject(r),sz=bb.getSize(new T.Vector3());
        r.scale.setScalar(size/Math.max(sz.x,sz.y,sz.z));r.position.set(x,groundHeight(x,z)-size*.25+yOff,z);r.rotation.set(rand()*.4,rand()*6.28,rand()*.4);holder.add(r);};
      // the cliff ring: big rocks around the ledge edge, leaving the waterfall notch open
      for(let k=0;k<22;k++){const a=k/22*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);
        const towardPool=ca*dir.x+sa*dir.y;if(towardPool>.93)continue;
        const rr=L.r*(.72+rand()*.18);place(L.x+ca*rr,L.z+sa*rr/1.15,1.6+rand()*1.3,-.4);}
      for(let k=0;k<12;k++){const side=k%2?1:-1,t=lipT+run*(.15+.7*rand()),off=1.7+rand()*1.6;   // the cliff face either side of the falls
        place(L.x+dir.x*t-dir.y*off*side,L.z+dir.y*t+dir.x*off*side,1.3+rand()*1.2,-.2);}
      for(let k=0;k<7;k++){const a=rand()*6.28,rr=rand()*L.r*.45;place(L.x+Math.cos(a)*rr,L.z+Math.sin(a)*rr,.9+rand()*.8);}
      // pool rim and stream banks: a scatter of stones, more where the water turns
      for(let k=0;k<10;k++){const a=k/10*Math.PI*2,px=P.x+Math.cos(a)*P.rx*1.2,pz=P.z+Math.sin(a)*P.rz*1.2;if(nearStream(px,pz,S.half+.8))continue;place(px,pz,.5+rand()*.6);}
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
    const m=holder.userData.mist;if(!m)return;
    m.mists.forEach((sp,i)=>{const life=(t*.35+sp.userData.seed)%1;const a=sp.userData.seed+i;
      sp.position.set(m.foot.x+Math.cos(a)*life*1.2,m.foot.y+life*1.4,m.foot.z+Math.sin(a)*life*1.2);
      const s=.8+life*1.8;sp.scale.set(s,s,1);sp.material.opacity=.45*(1-life);});
  };
  return holder;
}
function nearBridge(x,z){
  for(const b of worldPlan.bridges)if(b.stream&&Math.hypot(x-b.x,z-b.z)<b.len*.65)return true;
  return false;
}
function nearStream(x,z,d){for(const [a,b] of streamLine)if(Math.hypot(x-a,z-b)<d)return true;return false;}
