// Events area, Christmas edition: a snowy plaza with the big decorated tree, string lights, presents, snowmen,
// snowy firs, a skating pond (the ice sheet itself lives in reef-world-water.js) and falling snow near the player.
import {worldPlan} from './reef-world-plan.js';
import {loadReefModel} from './reef-model-loader.js';
import {treeStage} from './story/festival.js';

const E=worldPlan.events;
const smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
const n2=(x,z)=>Math.sin(x*.37+1.7)*Math.cos(z*.41-.6)*.5+Math.sin(x*.11-z*.17)*.5;

// 0..1 snow cover. Used by the ground colouring so the whole events area reads as winter.
export function snowAt(x,z){
  if(E.season!=='winter')return 0;
  const d=Math.hypot(x-E.center.x,(z-E.center.z)*.82);
  return smooth(E.snowRadius,E.snowRadius*.55,d)*(.8+.2*n2(x,z));
}
export const inEventsArea=(x,z)=>Math.hypot(x-E.center.x,z-E.center.z)<E.snowRadius+8;

const ROAD=[[-86,2],[-100,10],[-108,30],[-112,52],[-106,56]];
export function roadDistance(x,z){
  let best=1e9;
  for(let i=0;i<ROAD.length-1;i++){
    const [ax,az]=ROAD[i],[bx,bz]=ROAD[i+1],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
    best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t));
  }
  return best;
}

function labelSprite(T,text,w=5,h=1.4){
  const c=document.createElement('canvas');c.width=512;c.height=140;const g=c.getContext('2d');
  g.fillStyle='#fff8ec';g.beginPath();g.roundRect(4,4,504,132,34);g.fill();
  g.strokeStyle='#c0394f';g.lineWidth=8;g.stroke();
  g.fillStyle='#8a2236';g.font='bold 62px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,74);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true}));s.scale.set(w,h,1);return s;
}

export function buildEventsArea(T,group,groundHeight){
  if(E.season!=='winter')return null;
  const root=new T.Group();root.name='Events area (Christmas)';group.add(root);
  const P=E.plaza,gy=(x,z)=>groundHeight(x,z);
  const std=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.7,flatShading:true,...o});
  const snowMat=std('#fbfdff',{roughness:.9});
  const lights=[];                                 // {mesh,phase}

  // Plaza floor: a cobbled disc that follows the ground.
  {
    const rings=8,seg=48,pos=[],col=[],idx=[],c=new T.Color();
    for(let r=0;r<=rings;r++)for(let k=0;k<=seg;k++){
      const a=k/seg*Math.PI*2,rr=r/rings*P.r*.82,x=P.x+Math.cos(a)*rr,z=P.z+Math.sin(a)*rr;
      pos.push(x,gy(x,z)+.045,z);
      c.set('#efe9e4').lerp(new T.Color('#ffffff'),smooth(.3,1,r/rings)*.6+.2*n2(x*2,z*2));col.push(c.r,c.g,c.b);
    }
    for(let r=0;r<rings;r++)for(let k=0;k<seg;k++){const i=r*(seg+1)+k,j=(r+1)*(seg+1)+k;idx.push(i,i+1,j,i+1,j+1,j);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
    root.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide})));
  }

  // The tree.
  const tree=new T.Group();tree.position.set(E.tree.x,gy(E.tree.x,E.tree.z),E.tree.z);root.add(tree);
  const trunk=new T.Mesh(new T.CylinderGeometry(.5,.7,1.6,10),std('#7a4a2c'));trunk.position.y=.8;tree.add(trunk);
  const tiers=[[4.7,3.4,1.1],[4.0,3.2,3.2],[3.3,3.0,5.2],[2.6,2.8,7.0],[1.8,2.6,8.7]];   // radius, height, base y
  const green=std('#256a42'),greenLight=std('#31845a');
  tiers.forEach(([r,h,y],i)=>{
    const cone=new T.Mesh(new T.ConeGeometry(r,h,16),i%2?greenLight:green);cone.position.y=y+h/2;tree.add(cone);
    const cap=new T.Mesh(new T.ConeGeometry(r*.8,h*.52,16),snowMat);cap.position.y=y+h*.74;tree.add(cap);
    const skirt=new T.Mesh(new T.TorusGeometry(r*.93,.18,6,22),snowMat);skirt.rotation.x=Math.PI/2;skirt.position.y=y+.12;tree.add(skirt);
  });
  const topY=tiers[4][2]+tiers[4][1];
  // star
  {
    const sh=new T.Shape();for(let i=0;i<10;i++){const a=i/10*Math.PI*2+Math.PI/2,r=i%2?.55:1.2;i?sh.lineTo(Math.cos(a)*r,Math.sin(a)*r):sh.moveTo(Math.cos(a)*r,Math.sin(a)*r);}
    const sg=new T.ExtrudeGeometry(sh,{depth:.35,bevelEnabled:true,bevelSize:.08,bevelThickness:.08,bevelSegments:1});sg.translate(0,0,-.17);
    const star=new T.Mesh(sg,new T.MeshStandardMaterial({color:'#ffd95a',emissive:'#ffb830',emissiveIntensity:1.6,roughness:.3}));
    star.position.y=topY+.7;star.name='tree star';tree.add(star);tree.userData.star=star;
  }
  // string lights spiralling down, and glass ornaments
  const bulbGeo=new T.SphereGeometry(.22,8,6),bulbMat=new T.MeshBasicMaterial({color:'#ffffff'});
  const bulbs=new T.InstancedMesh(bulbGeo,bulbMat,170);
  const bulbColors=['#ff5a6e','#ffd24a','#5ad6ff','#9dff7a','#ff9be0'].map(c=>new T.Color(c));
  const coneR=y=>{for(const [r,h,by] of tiers)if(y>=by&&y<=by+h)return r*(1-(y-by)/h)*.96+.05;return 0;};
  const m4=new T.Matrix4(),tmpC=new T.Color();
  for(let i=0;i<170;i++){
    const u=i/169,y=1.8+u*(topY-2.6),a=u*Math.PI*2*7.5,r=coneR(y)+.12;
    m4.setPosition(Math.cos(a)*r,y,Math.sin(a)*r);bulbs.setMatrixAt(i,m4);bulbs.setColorAt(i,bulbColors[i%5]);
  }
  bulbs.instanceMatrix.needsUpdate=true;tree.add(bulbs);
  const orbGeo=new T.SphereGeometry(.34,12,10),orbs=new T.InstancedMesh(orbGeo,new T.MeshStandardMaterial({roughness:.18,metalness:.65}),44);
  const orbColors=['#d8344d','#f2c14e','#4a9fe0','#fff3dc','#b84fd1'].map(c=>new T.Color(c));
  for(let i=0;i<44;i++){
    const u=(i+.5)/44,y=2.2+u*(topY-3.2),a=i*2.399,r=coneR(y)+.28;
    m4.setPosition(Math.cos(a)*r,y,Math.sin(a)*r);orbs.setMatrixAt(i,m4);orbs.setColorAt(i,orbColors[i%5]);
  }
  tree.add(orbs);
  const glow=new T.PointLight('#ffcf8a',22,26,1.6);glow.position.set(0,5.5,0);tree.add(glow);

  // presents around the base
  {
    const boxColors=['#d8344d','#2f8f5b','#3d7fd1','#e8b53a','#a44fc9'],ribbon=std('#fff1c9',{roughness:.5});
    for(let i=0;i<10;i++){
      const a=i/10*Math.PI*2+.3,d=5.6+((i*37)%7)*.18,x=Math.cos(a)*d,z=Math.sin(a)*d,s=.7+((i*13)%5)*.16;
      const g=new T.Group();g.position.set(x,gy(E.tree.x+x,E.tree.z+z)-tree.position.y+s/2,z);g.rotation.y=a*3;
      g.add(new T.Mesh(new T.BoxGeometry(s,s,s),std(boxColors[i%5])));
      const rb1=new T.Mesh(new T.BoxGeometry(s*1.04,s*1.04,s*.16),ribbon),rb2=new T.Mesh(new T.BoxGeometry(s*.16,s*1.04,s*1.04),ribbon);
      g.add(rb1,rb2);
      const bow=new T.Mesh(new T.SphereGeometry(s*.17,8,6),ribbon);bow.position.y=s*.58;g.add(bow);
      tree.add(g);
    }
  }

  // lamp poles with a swag of string lights round the plaza
  const poleMat=std('#6b4a35'),polePts=[];
  const poleCount=8,poleR=P.r+1.5;
  for(let i=0;i<poleCount;i++){
    const a=i/poleCount*Math.PI*2+.08,x=P.x+Math.cos(a)*poleR,z=P.z+Math.sin(a)*poleR,y=gy(x,z);
    const pole=new T.Mesh(new T.CylinderGeometry(.08,.11,3.2,8),poleMat);pole.position.set(x,y+1.6,z);root.add(pole);
    const cap=new T.Mesh(new T.ConeGeometry(.26,.28,8),snowMat);cap.position.set(x,y+3.3,z);root.add(cap);
    polePts.push(new T.Vector3(x,y+3,z));
  }
  const swagN=14,swag=new T.InstancedMesh(new T.SphereGeometry(.07,8,6),new T.MeshBasicMaterial({color:'#ffffff'}),poleCount*swagN);
  for(let i=0;i<poleCount;i++){
    const A=polePts[i],B=polePts[(i+1)%poleCount];
    for(let k=0;k<swagN;k++){
      const t=(k+.5)/swagN,p=A.clone().lerp(B,t);p.y-=Math.sin(t*Math.PI)*.8;
      m4.setPosition(p);swag.setMatrixAt(i*swagN+k,m4);swag.setColorAt(i*swagN+k,bulbColors[(i+k)%5]);
    }
  }
  root.add(swag);

  // snowy firs around the clearing
  const fir=(x,z,s)=>{
    const g=new T.Group();g.position.set(x,gy(x,z),z);g.scale.setScalar(s);
    const tr=new T.Mesh(new T.CylinderGeometry(.22,.3,1,6),std('#6f4a30'));tr.position.y=.5;g.add(tr);
    [[1.7,2.4,.8],[1.35,2.2,2],[.95,2,3.2]].forEach(([r,h,y])=>{
      const c=new T.Mesh(new T.ConeGeometry(r,h,9),std('#2f7a55'));c.position.y=y+h/2;g.add(c);
      const cap=new T.Mesh(new T.ConeGeometry(r*.78,h*.5,9),snowMat);cap.position.y=y+h*.76;g.add(cap);
    });
    root.add(g);
  };
  for(let i=0;i<26;i++){
    const a=i*2.399,d=P.r+4+((i*53)%17)*1.1,x=P.x+Math.cos(a)*d,z=P.z+Math.sin(a)*d*.9;
    const lx=(x-worldPlan.lakes[2].x)/worldPlan.lakes[2].rx,lz=(z-worldPlan.lakes[2].z)/worldPlan.lakes[2].rz;
    if(roadDistance(x,z)<4||Math.hypot(lx,lz)<1.5||Math.hypot(x-P.x,z-P.z)<P.r+2.5||x>-92)continue;
    fir(x,z,.9+((i*7)%5)*.14);
  }

  // snowmen
  const snowmanShapes=[];
  E.snowmen.forEach(([x,z],i)=>{
    const g=new T.Group();snowmanShapes.push(g);g.position.set(x,gy(x,z),z);g.rotation.y=Math.atan2(P.x-x,P.z-z);
    const mk=(r,y)=>{const m=new T.Mesh(new T.SphereGeometry(r,14,10),snowMat);m.position.y=y;g.add(m);};
    mk(.78,.7);mk(.58,1.75);mk(.4,2.55);
    const coal=std('#222');for(const sx of [-.14,.14]){const e=new T.Mesh(new T.SphereGeometry(.05,6,5),coal);e.position.set(sx,2.62,.36);g.add(e);}
    const nose=new T.Mesh(new T.ConeGeometry(.07,.42,6),std('#f08a2a'));nose.rotation.x=Math.PI/2;nose.position.set(0,2.54,.5);g.add(nose);
    const scarf=new T.Mesh(new T.TorusGeometry(.42,.1,6,14),std(['#d8344d','#2f8f5b','#3d7fd1'][i%3]));scarf.rotation.x=Math.PI/2;scarf.position.y=2.2;g.add(scarf);
    const hat=new T.Mesh(new T.CylinderGeometry(.26,.3,.34,10),coal);hat.position.y=2.98;g.add(hat);
    const brim=new T.Mesh(new T.CylinderGeometry(.44,.44,.05,12),coal);brim.position.y=2.82;g.add(brim);
    root.add(g);
  });


  let applyTreeStage=null,wantStage=-1,stagePoll=0;
  // The Holiday Pack models dress the plaza. The simple shapes stay until the models arrive, then step aside.
  {
    const cache=new Map(),base='./environment/holiday/';
    const get=async file=>{
      if(!cache.has(file))cache.set(file,loadReefModel(base+file+'.glb').then(g=>g.scene).catch(()=>null));
      const scene=await cache.get(file);
      return scene?scene.clone(true):null;
    };
    const put=async(parent,file,x,z,{s=1,ry=0,y=0,ground=true}={})=>{
      const m=await get(file);if(!m)return null;
      m.scale.setScalar(s);m.rotation.y=ry;
      m.position.set(x,ground?gy(x,z)+y:y,z);
      parent.add(m);return m;
    };
    const free=(x,z,r=2)=>roadDistance(x,z)>4&&Math.hypot(x-P.x,z-P.z)>5.5&&(()=>{const l=worldPlan.lakes[2];return Math.hypot((x-l.x)/l.rx,(z-l.z)/l.rz)>1.5;})();
    (async()=>{
      // the tree: bare, ornaments, lights, full glow (the Festival Tree stages)
      const STAGE_MODEL=['christmas_tree_base','christmas_tree_withoutLights','christmas_tree','christmas_tree_decorated'];
      let current=null,shownStage=-1;
      const glowLight=tree.children.find(c=>c.isLight);
      applyTreeStage=async stage=>{
        const model=await get(STAGE_MODEL[stage]);
        if(!model||stage!==wantStage)return;
        model.scale.setScalar(1.5);
        for(const child of [...tree.children])if(!child.isLight&&child!==current)child.visible=false;
        if(current)tree.remove(current);
        tree.add(model);current=model;shownStage=stage;
        if(glowLight)glowLight.intensity=[4,10,22,45][stage];
      };
      if(wantStage>=0)applyTreeStage(wantStage);
      // presents around the base
      const kinds=['A','B','C','D','E','F'],colors=['red','green','blue','yellow','white'];
      for(let i=0;i<15;i++){
        const a=i/15*Math.PI*2+.2,d=3.5+((i*37)%7)*.22,k=kinds[i%6],c=colors[(i*2+(i>>2))%5];
        const x=E.tree.x+Math.cos(a)*d,z=E.tree.z+Math.sin(a)*d;
        put(root,'present_'+k+'_'+c,x,z,{s:.65,ry:a*2.7});
      }
      for(let i=0;i<5;i++){
        const a=i/5*Math.PI*2+.9,d=5.4,x=E.tree.x+Math.cos(a)*d,z=E.tree.z+Math.sin(a)*d;
        put(root,'present_sphere_'+(i%2?'A':'B')+'_'+colors[i],x,z,{s:.8,ry:a,y:.2});
      }
      // snowmen
      let any=false;
      E.snowmen.forEach(async([x,z],i)=>{
        const m=await put(root,i%2?'snowman_B':'snowman_A',x,z,{s:.95,ry:Math.atan2(P.x-x,P.z-z)});
        if(m&&!any){any=true;}
        if(m)snowmanShapes[i].visible=false;
      });
      // lanterns, gingerbread houses, candy canes, a snowball fight corner
      for(let i=0;i<6;i++){
        const a=(i+.5)/6*Math.PI*2+.4,x=P.x+Math.cos(a)*(P.r-1),z=P.z+Math.sin(a)*(P.r-1);
        if(roadDistance(x,z)>3)put(root,i%2?'lantern_decorated':'lantern',x,z,{s:.7});
      }
      [[-8,9,.5],[7,10,-.6]].forEach(([dx,dz,r],i)=>{const x=P.x+dx,z=P.z+dz;if(free(x,z))put(root,i?'gingerbread_house':'gingerbread_house_decorated',x,z,{s:1.7,ry:r});});
      for(let i=0;i<12;i++){
        const a=i/12*Math.PI*2+.1,x=P.x+Math.cos(a)*7.6,z=P.z+Math.sin(a)*7.6;
        if(roadDistance(x,z)>3.5)put(root,'candycane_small',x,z,{s:2.2,ry:a+1.2});
      }
      const sx=P.x-10,sz=P.z-8;
      if(free(sx,sz)){put(root,'snowball_pile',sx,sz,{s:1.2,ry:.6});put(root,'snowball_cannon',sx+2,sz-1,{s:1.3,ry:2.4});}
      // a cosy corner: carpet, three armchairs, footstool and a mug of hot chocolate
      const cx=P.x+9,cz=P.z-8;
      if(free(cx,cz)){
        const rug=await put(root,'carpet_round_large',cx,cz,{s:1.1,y:.04});
        ['red','green','blue'].forEach((c,i)=>{const a=i/3*Math.PI*2+.5;put(root,'chair_large_'+c,cx+Math.cos(a)*1.5,cz+Math.sin(a)*1.5,{s:.62,ry:-a-Math.PI/2+Math.PI,y:.04});});
        put(root,'stool',cx,cz,{s:.55,y:.04});
        put(root,'hot_chocolate_decorated',cx,cz,{s:.9,y:.04+.7*.55});
      }
    })();
  }

  // signs
  const signAt=(x,z,text,w)=>{
    const y=gy(x,z);
    const post=new T.Mesh(new T.CylinderGeometry(.1,.12,2.3,6),poleMat);post.position.set(x,y+1.15,z);root.add(post);
    const s=labelSprite(T,text,w,w*.27);s.position.set(x,y+2.8,z);root.add(s);
  };
  signAt(P.x+P.r+2.5,P.z-6,'Winter Festival',5.2);
  signAt(E.skateSign.x,E.skateSign.z,'Skating Pond',4.6);

  // falling snow, drawn around the player only while they are in the events area
  const FLAKES=900,box=[56,28,56];
  const fpos=new Float32Array(FLAKES*3),fvel=new Float32Array(FLAKES*2),rnd=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x);};
  for(let i=0;i<FLAKES;i++){fpos[i*3]=(rnd(i,1)-.5)*box[0];fpos[i*3+1]=rnd(i,2)*box[1];fpos[i*3+2]=(rnd(i,3)-.5)*box[2];fvel[i*2]=.5+rnd(i,4)*1.1;fvel[i*2+1]=rnd(i,5)*6.28;}
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.BufferAttribute(fpos,3));
  const dot=document.createElement('canvas');dot.width=dot.height=32;{const g=dot.getContext('2d'),gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'#fff');gr.addColorStop(.5,'#ffffffcc');gr.addColorStop(1,'#fff0');g.fillStyle=gr;g.fillRect(0,0,32,32);}
  const flakeMat=new T.PointsMaterial({size:.34,map:new T.CanvasTexture(dot),transparent:true,depthWrite:false,opacity:0,sizeAttenuation:true});
  const flakes=new T.Points(fg,flakeMat);flakes.frustumCulled=false;flakes.name='Snowfall';root.add(flakes);
  let last=0,cx=E.center.x,cz=E.center.z;

  return {
    root,
    update(time,lx,lz){
      const dt=Math.min(.1,Math.max(0,time-last));last=time;
      const inside=inEventsArea(lx,lz);
      stagePoll-=dt;if(stagePoll<=0){stagePoll=1.2;const w=treeStage();if(w!==wantStage){wantStage=w;applyTreeStage?.(w);}}
      flakeMat.opacity+=((inside?.9:0)-flakeMat.opacity)*Math.min(1,dt*2.5);
      flakes.visible=flakeMat.opacity>.02;
      if(flakes.visible){
        cx+=(lx-cx)*Math.min(1,dt*8);cz+=(lz-cz)*Math.min(1,dt*8);
        const arr=fg.attributes.position.array,baseY=gy(lx,lz);
        for(let i=0;i<FLAKES;i++){
          arr[i*3+1]-=fvel[i*2]*dt*1.6;
          if(arr[i*3+1]<0)arr[i*3+1]+=box[1];
          arr[i*3]+=Math.sin(time*.7+fvel[i*2+1])*dt*.5;
        }
        fg.attributes.position.needsUpdate=true;
        flakes.position.set(lx,baseY,lz);
        // wrap flakes into the box around the player (they live in the box's local frame, which follows the player)
        for(let i=0;i<FLAKES;i++){
          if(arr[i*3]>box[0]/2)arr[i*3]-=box[0];else if(arr[i*3]<-box[0]/2)arr[i*3]+=box[0];
        }
      }
      // twinkle
      const t=time*2.2;
      for(let i=0;i<bulbs.count;i++){tmpC.copy(bulbColors[i%5]).multiplyScalar(.55+.45*Math.sin(t+i*1.7));bulbs.setColorAt(i,tmpC);}
      bulbs.instanceColor.needsUpdate=true;
      for(let i=0;i<swag.count;i++){tmpC.copy(bulbColors[((i/swagN|0)+i)%5]).multiplyScalar(.6+.4*Math.sin(t*.8+i*2.1));swag.setColorAt(i,tmpC);}
      swag.instanceColor.needsUpdate=true;
      const star=tree.userData.star;star.rotation.y=time*.7;star.material.emissiveIntensity=1.4+.5*Math.sin(time*2.4);
      glow.intensity=20+3*Math.sin(time*3.1);
    }
  };
}
