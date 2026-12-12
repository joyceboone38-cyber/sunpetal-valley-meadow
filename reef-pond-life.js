// Life on the lakes and ponds: lily pads with pink blossoms, floating plants, cattails along the shore, frogs that sit on the pads
// and hop to the next one when she swims close, and dragonflies that hover and dart over the water.
// Models: Asset Quest Pond Kit (CC0), converted to GLB in environment/pond. Everything is placed from the world plan, in seabed-local metres.
// A lake's group is shown only while the player is within reach of it, so the far lakes cost nothing.
import {loadReefModel} from './reef-model-loader.js';
import {worldPlan} from './reef-world-plan.js';
import {waterY,pierAt} from './reef-world-water.js';
const WINTER=worldPlan.events?.season==='winter'; // the meadow lake is ice then, and the dragonflies are gone

const rng=seed=>{let s=seed>>>0;return()=>((s=Math.imul(s^s>>>15,2246822519)+1013904223>>>0)/4294967296);};
const DIR='./environment/pond/';
// Real sizes of the converted models are about a quarter of what reads well next to a 1.42 m mermaid, so each gets a scale.
const SCALE={pad:3.2,blossom:2.3,lettuce:2.0,hyacinth:.75,cattail:.85,frog:1.7,fly:2.2};
const FROG_YAW=Math.PI/2,FLY_YAW=-Math.PI/2; // the models themselves face +z (frog) and -z (dragonfly); these turn them to the +x the code steers by
const SHOW_RANGE=70;

const lakeR=(l,x,z)=>Math.hypot((x-l.x)/l.rx,(z-l.z)/l.rz);

export async function buildPondLife(T,group,groundHeight){
  const root=new T.Group();root.name='Pond life';group.add(root);
  const get=async n=>{try{return (await loadReefModel(DIR+n+'.glb')).scene;}catch{return null;}};
  const names=['Water_Lily_Leaf_1','Water_Lily_Leaf_2','Water_Lily_Leaf_3','Water_Lily_Leaf_4','Water_Lily_Blossom_1','Water_Lily_Blossom_2','Water_Lily_Blossom_3','CatTail_1','CatTail_2','Water_Lettuce_1','Water_Hyacinth_1','Water_Hyacinth_2','Frog_1','Frog_2','Frog_3','Dragonfly_1','Dragonfly_2'];
  const proto={};await Promise.all(names.map(async n=>{proto[n]=await get(n);}));
  const firstMesh=o=>{let m=null;o?.traverse(c=>{if(!m&&c.isMesh)m=c;});return m;};
  const mesh=n=>firstMesh(proto[n]);
  if(!mesh('Frog_1')||!mesh('Water_Lily_Leaf_1'))return null;

  const lakes=[];
  worldPlan.lakes.forEach((l,li)=>{
    if(WINTER&&l.id==='meadow')return;
    const rand=rng(9000+li*131);
    const area=Math.PI*l.rx*l.rz,k=Math.sqrt(area/150); // the small ponds are about 150 square metres
    const g=new T.Group();g.name='Pond life '+l.id;root.add(g);
    const ctr=new T.Vector3(l.x,0,l.z);
    const o=new T.Object3D();
    const inst=(names,count,place)=>{ // several model variants share one instanced mesh each
      const meshes=names.map(n=>mesh(n)).filter(Boolean);if(!meshes.length)return [];
      const per=meshes.map(()=>[]);
      for(let i=0;i<count;i++){const p=place(i);if(!p)continue;per[i%meshes.length].push(p);}
      const out=[];
      meshes.forEach((m,j)=>{
        const list=per[j];if(!list.length)return;
        const im=new T.InstancedMesh(m.geometry,m.material,list.length);
        list.forEach((p,i)=>{o.position.set(p.x,p.y,p.z);o.rotation.set(0,p.yaw,0);o.scale.setScalar(p.s);o.updateMatrix();im.setMatrixAt(i,o.matrix);out.push(p);});
        im.frustumCulled=false;g.add(im);
      });
      return out;
    };
    const free=(x,z)=>!pierAt(x,z)&&!pierAt(x+2.2,z)&&!pierAt(x-2.2,z);
    // ---- lily pads in clusters, a few with a blossom ----
    const pads=[];
    const clusters=Math.max(3,Math.round(5*k));
    const centres=[];
    for(let c=0;c<clusters;c++){
      for(let t=0;t<20;t++){const a=rand()*6.283,r=.4+rand()*.45,x=l.x+Math.cos(a)*r*l.rx,z=l.z+Math.sin(a)*r*l.rz;
        if(!free(x,z)||centres.some(q=>Math.hypot(q.x-x,q.z-z)<4.5))continue;centres.push({x,z});break;}
    }
    const padList=[];
    for(const c of centres){const n=6+Math.floor(rand()*6);
      for(let i=0;i<n;i++){const a=rand()*6.283,d=.5+rand()*2.4,x=c.x+Math.cos(a)*d,z=c.z+Math.sin(a)*d;
        if(lakeR(l,x,z)>.92||!free(x,z)||padList.some(p=>Math.hypot(p.x-x,p.z-z)<.95))continue;
        padList.push({x,y:waterY+.025,z,yaw:rand()*6.283,s:SCALE.pad*(.85+rand()*.5)});}}
    inst(['Water_Lily_Leaf_1','Water_Lily_Leaf_2','Water_Lily_Leaf_3','Water_Lily_Leaf_4'],padList.length,i=>padList[i]);
    const frogPads=[];for(let i=0;i<4&&padList.length>2;i++){const pi=Math.floor(rand()*padList.length);if(!frogPads.includes(padList[pi]))frogPads.push(padList[pi]);}
    const blooms=padList.filter(p=>!frogPads.includes(p)&&rand()<.28).map(p=>({x:p.x+(rand()-.5)*.2,y:p.y+.01,z:p.z+(rand()-.5)*.2,yaw:rand()*6.283,s:SCALE.blossom*(.9+rand()*.4)}));
    inst(['Water_Lily_Blossom_1','Water_Lily_Blossom_2','Water_Lily_Blossom_3'],blooms.length,i=>blooms[i]);
    // ---- floating plants out on open water ----
    const floaters=[];
    for(let i=0;i<Math.round(8*k);i++){const a=rand()*6.283,r=.25+rand()*.6,x=l.x+Math.cos(a)*r*l.rx,z=l.z+Math.sin(a)*r*l.rz;
      if(!free(x,z)||padList.some(p=>Math.hypot(p.x-x,p.z-z)<1.1))continue;floaters.push({x,y:waterY+.02,z,yaw:rand()*6.283,s:rand()<.5?SCALE.lettuce:SCALE.hyacinth,kind:rand()<.5?0:1});}
    inst(['Water_Lettuce_1'],floaters.filter(f=>f.kind===0).length,i=>floaters.filter(f=>f.kind===0)[i]);
    inst(['Water_Hyacinth_1','Water_Hyacinth_2'],floaters.filter(f=>f.kind===1).length,i=>floaters.filter(f=>f.kind===1)[i]);
    // ---- cattails along the shore, in clumps; never in the gap the fishing pier crosses ----
    const tails=[];
    const clumps=Math.round(10*k);
    for(let c=0;c<clumps;c++){
      const a=rand()*6.283,r=1.01+rand()*.06,cx=l.x+Math.cos(a)*r*l.rx,cz=l.z+Math.sin(a)*r*l.rz;
      if(!free(cx,cz)||worldPlan.piers?.some(p=>Math.abs(cx-p.x)<p.half+3&&cz>Math.min(p.za,p.zb)-3&&cz<Math.max(p.za,p.zb)+3))continue;
      const n=3+Math.floor(rand()*4);
      for(let i=0;i<n;i++){const x=cx+(rand()-.5)*1.6,z=cz+(rand()-.5)*1.6;const gh=groundHeight(x,z);
        if(gh>1.2||gh<waterY-.7||lakeR(l,x,z)<.97)continue;
        tails.push({x,y:Math.max(gh,waterY-.35)-.08,z,yaw:rand()*6.283,s:SCALE.cattail*(.8+rand()*.4)});}
    }
    inst(['CatTail_1','CatTail_2'],tails.length,i=>tails[i]);
    // ---- frogs: one per few pads, never more than 4 on a big lake ----
    const frogs=[];
    const want=Math.min(4,Math.max(2,Math.round(2*k)));
    const fn=['Frog_1','Frog_2','Frog_3'];
    for(let i=0;i<want&&i<frogPads.length;i++){
      const p=frogPads[i];
      const m=mesh(fn[i%3]);if(!m)continue;
      const f=new T.Mesh(m.geometry,m.material);f.scale.setScalar(SCALE.frog);f.rotation.y=FROG_YAW;
      const holder=new T.Group();holder.add(f);holder.position.set(p.x,p.y+.012,p.z);holder.rotation.y=rand()*6.283;g.add(holder);
      frogs.push({holder,body:f,at:padList.indexOf(p),from:null,to:null,t:0,wait:3+rand()*10,yaw:holder.rotation.y,phase:rand()*6});
    }
    // ---- dragonflies ----
    const flies=[];
    const nf=WINTER?0:Math.min(4,Math.max(1,Math.round(1.6*k)));
    for(let i=0;i<nf;i++){
      const m=mesh(i%2?'Dragonfly_2':'Dragonfly_1');if(!m)continue;
      const d=new T.Mesh(m.geometry,m.material);d.scale.setScalar(SCALE.fly);d.rotation.y=FLY_YAW;
      const h=new T.Group();h.add(d);g.add(h);
      const a=rand()*6.283,r=.2+rand()*.6;
      const fl={holder:h,body:d,x:l.x+Math.cos(a)*r*l.rx,z:l.z+Math.sin(a)*r*l.rz,y:1.0+rand()*.7,tx:0,tz:0,ty:1.1,pause:rand()*2,yaw:0,seed:rand()*100};
      fl.tx=fl.x;fl.tz=fl.z;flies.push(fl);
    }
    lakes.push({l,g,ctr,padList,frogs,flies,reach:Math.max(l.rx,l.rz)+SHOW_RANGE,rand});
    g.visible=false;
  });

  let last=0;
  const wrapPi=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a;};
  const turn=(from,to,k)=>from+wrapPi(to-from)*k;
  return {
    group:root,
    update(time,px,pz){
      const dt=Math.min(.1,Math.max(0,time-last));last=time;if(!dt)return;
      for(const L of lakes){
        const near=Math.hypot(px-L.l.x,pz-L.l.z)<L.reach;
        if(L.g.visible!==near)L.g.visible=near;
        if(!near)continue;
        // frogs: sit, breathe, and hop to a nearby pad when startled or bored
        for(const f of L.frogs){
          const h=f.holder;
          if(f.to){
            const a=L.padList[f.from],b=L.padList[f.to],hd=Math.hypot(b.x-a.x,b.z-a.z);f.t+=dt/(.45+.05*hd);const u=Math.min(1,f.t);
            h.position.x=a.x+(b.x-a.x)*u;h.position.z=a.z+(b.z-a.z)*u;h.position.y=a.y+.012+Math.sin(u*Math.PI)*(.3+.07*hd);
            f.body.scale.set(SCALE.frog*(1-.1*Math.sin(u*Math.PI)),SCALE.frog*(1+.18*Math.sin(u*Math.PI)),SCALE.frog*(1-.1*Math.sin(u*Math.PI)));
            if(u>=1){f.at=f.to;f.to=null;f.wait=4+L.rand()*12;f.body.scale.setScalar(SCALE.frog);h.position.set(b.x,b.y+.012,b.z);}
            continue;
          }
          const here=L.padList[f.at];
          f.body.scale.y=SCALE.frog*(1+.03*Math.sin(time*2+f.phase));
          f.wait-=dt;
          const pd=Math.hypot(px-here.x,pz-here.z),scared=pd<2.6;
          if(scared||f.wait<=0){
            let best=-1,bd=-1;
            L.padList.forEach((p,i)=>{if(i===f.at)return;const d=Math.hypot(p.x-here.x,p.z-here.z);if(d<1||d>6)return;
              if(L.frogs.some(o=>o!==f&&(o.at===i||o.to===i)))return;
              const away=Math.hypot(px-p.x,pz-p.z);if(scared&&away<pd+.4)return;
              const score=scared?away:L.rand()*10;if(score>bd){bd=score;best=i;}});
            if(best>=0){f.from=f.at;f.to=best;f.t=0;f.yaw=Math.atan2(-(L.padList[best].z-here.z),L.padList[best].x-here.x);}
            else f.wait=scared?2.5:5; // nowhere to go, so it sits tight
          }
          h.rotation.y=turn(h.rotation.y,f.yaw,Math.min(1,dt*8));
        }
        // dragonflies: hover with a tiny wing shiver, then dart to a new spot over the water
        for(const d of L.flies){
          const h=d.holder;
          if(d.pause>0){d.pause-=dt;h.position.set(d.x+Math.sin(time*2+d.seed)*.04,d.y+Math.sin(time*3.1+d.seed)*.05,d.z);}
          else{
            const dx=d.tx-d.x,dz=d.tz-d.z,dist=Math.hypot(dx,dz);
            if(dist<.15){d.pause=.6+L.rand()*2.2;const a=L.rand()*6.283,r=.15+L.rand()*.7;d.tx=L.l.x+Math.cos(a)*r*L.l.rx;d.tz=L.l.z+Math.sin(a)*r*L.l.rz;d.ty=.9+L.rand()*.9;}
            else{const sp=Math.min(dist,2.4*dt);d.x+=dx/dist*sp;d.z+=dz/dist*sp;d.y+=(d.ty-d.y)*Math.min(1,dt*2);d.yaw=Math.atan2(-dz,dx);}
            h.position.set(d.x,d.y,d.z);
          }
          h.rotation.y=turn(h.rotation.y,d.yaw,Math.min(1,dt*6));
          d.body.rotation.x=Math.sin(time*38+d.seed)*.06;
        }
      }
    }
  };
}
