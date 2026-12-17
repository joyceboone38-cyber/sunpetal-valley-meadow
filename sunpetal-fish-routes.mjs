// Real water circuits, independent of the fishing encounter and save state.
import {fishWaterAt} from './world-fishing.js?v=compact-coast-1';
import {RIVERS,PONDS} from './world-terrain.js';

const PI2=Math.PI*2;
const HUB=[[-76,28],[-69,29],[-60,30.375],[-49,29.375],[-36,26.75],[-27,26.75],[-17,26.25],[-6,26.5],[4,29],[14,30],[24,29.375],[32,29.375],[42,28.375],[52,26],[64,26.25],[72,27.25],[76,28]];
const riverWalk=[...RIVERS.find(r=>r.id==='mountain').pts.slice(0,-1),...HUB,...RIVERS.find(r=>r.id==='east').pts.slice(1)];
const salt=[['clownfish',.59],['sardine',.51],['blue_tang',.64]];
const fresh=[['yellow_perch',.55],['rainbow_trout',.62],['bluegill',.51]];
const still=[['koi',.64],['fancy_goldfish',.51],['common_carp',.61]];
const lengths=[.61,.78,.97,1.14,1.34];
const ran=(n)=>{const q=Math.sin((n+.99)*127.13)*43758.5453;return q-Math.floor(q);};
const mod=(n,m)=>((n%m)+m)%m;

function resample(points,step=1.05){
 const out=[points[0]];
 for(let j=1;j<points.length;j++){
  const a=points[j-1],b=points[j],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/step);
  for(let k=1;k<=n;k++)out.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);
 }
 return out;
}
function getTrack(points){
 const p=points.concat([points[0]]);const s=[0];
 for(let i=1;i<p.length;i++)s.push(s.at(-1)+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
 const minX=Math.min(...p.map(q=>q[0])),maxX=Math.max(...p.map(q=>q[0])),minZ=Math.min(...p.map(q=>q[1])),maxZ=Math.max(...p.map(q=>q[1]));
 return {p,s,total:s.at(-1),minX,maxX,minZ,maxZ};
}
function at(path,d){
 d=mod(d,path.total);let a=0,b=path.s.length-1;
 while(b-a>1){let i=(a+b)>>1;if(path.s[i]>d)b=i;else a=i;}
 const p=path.p[a],q=path.p[b],f=(d-path.s[a])/(path.s[b]-path.s[a]||1);
 return [p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];
}
function spaces(total,minGap,seed){
 const count=Math.max(1,Math.floor(total/minGap)),w=Array.from({length:count},(_,i)=>{
  const q=ran(seed*3001+i*13.1);
  return q<.22?.49+.7*q:q>.80?1.70+2.1*(q-.8):.78+1.05*(q-.22);
 });
 const sum=w.reduce((a,v)=>a+v,0);let pos=0;
 return w.map(g=>{const q=pos;pos+=g*total/sum;return q;});
}
function turn(point,width,reverse){
 const {x,z,dx,dz}=point,k=reverse?1:-1,points=[];
 // Join the two lanes in an underwater U-turn, not a stack or a teleport.
 for(let i=1;i<6;i++){
  const a=Math.PI*i/6;
  points.push([x+width*(-dz*k*Math.cos(a)-dx*k*Math.sin(a)),z+width*(dx*k*Math.cos(a)-dz*k*Math.sin(a))]);
 }
 return points;
}
export function makeWaterTraffic(ground){
 const routes=[];
 function atWater(kind,x,z){
  const w=fishWaterAt(x,z);if(w?.kind!==kind)return null;
  const deepest=ground(x,z),depth=w.y-deepest;
  return Number.isFinite(depth)&&depth>.38?{surface:w.y,depth}:null;
 }
 function add(kind,label,points,minGap,speed){
  const path=getTrack(points);if(path.total<8)return;
  const seed=routes.length;
  const species=kind==='sea'?salt:kind==='river'?fresh:still;
  const fleet=spaces(path.total,minGap,seed).map((d,i)=>{
   const k=seed*228.63+i*3.63,variant=species[Math.floor(ran(k+6)*species.length)];
   return {d,seed:ran(k),species:variant[0],size:variant[1]*lengths[Math.floor(ran(k+3)*lengths.length)],
    phase:ran(k+1)*PI2,drift:ran(k+4)*PI2,tempo:.19+ran(k+5)*.25,span:.8+ran(k+2)*1.25,amp:.63+ran(k+8)*.87};
  
  });
  routes.push({kind,label,path,speed,fleet,seed});
 }
 function corridor(kind,label,line,width,minGap,speed){
  const p=resample(line);let run=[];
  const flush=()=>{
   if(run.length<12){run=[];return;}
   const bank=(p,w)=>[p.x-p.dz*w,p.z+p.dx*w];
   const right=run.map(p=>bank(p,-p.width)),left=run.map(p=>bank(p,p.width)).reverse();
   const end=run.at(-1),start=run[0];const candidate=[...right,...turn(end,end.width,false),...left,...turn(start,start.width,true)];
   const loop=resample(candidate.concat([candidate[0]])).slice(0,-1);
   // The channel may have a real break, dock, or river mouth. Route the fish around it.
   if(loop.every(([x,z])=>atWater(kind,x,z)))add(kind,label,candidate,minGap,speed);
   else {
    const clean=[...right,...left], sample=resample(clean.concat([clean[0]])).slice(0,-1);
    if(sample.every(([x,z])=>atWater(kind,x,z)))add(kind,label,clean,minGap,speed);
   }
   run=[];
  };
  for(let i=0;i<p.length;i++){
   const [x,z]=p[i],a=p[Math.max(0,i-2)],b=p[Math.min(p.length-1,i+2)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L;
   let lane=0;
   for(const w of [width,width*.80,width*.62,width*.48]){
    if(w<.61||!atWater(kind,x,z))continue;
    if(atWater(kind,x-dz*w,z+dx*w)&&atWater(kind,x+dz*w,z-dx*w)){lane=w;break;}
   }
   if(!lane){flush();continue;}
   run.push({x,z,dx,dz,width:lane});
  }
  flush();
 }
 corridor('river','Village river and its two branches',riverWalk,1.12,4.85,1.32);
 corridor('river','Ridge stream',RIVERS.find(r=>r.id==='ridge').pts,.99,4.55,1.21);
 corridor('sea','Shallow coast',[[ -112,299],[-83,299],[-58,298],[-34,300],[-9,299],[15,300],[38,300],[61,298],[86,299],[111,300],[146,300]],2.08,5.5,1.86);
 corridor('sea','Outer swim loop',[[-105,319],[-81,321],[-44,323],[-6,325],[31,321],[63,323],[100,325],[145,321]],3.0,7.2,2.17);
 for(let i=0;i<PONDS.length;i++){
  const [x,z,rx,rz]=PONDS[i];
  let fitted=null;
  for(const scale of [1,.77,.57,.40]){
   for(const [ox,oz] of [[0,0],[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]]){
    const points=[];
    for(let j=0;j<52;j++){
     const a=j/52*PI2,rr=scale*(.45+.09*Math.sin(a*3+i)+.05*Math.sin(2*a+i));
     points.push([x+ox+Math.cos(a)*rx*rr,z+oz+Math.sin(a)*rz*rr]);
    }
    if(points.every(([x,z])=>atWater('pond',x,z))){fitted=points;break;}
   }
   if(fitted)break;
  }
  if(fitted)add('pond','Willowfen pond '+(i+1),fitted,3.6,1.07+i*.085);
 }
 // The circuit maintains habitat coverage, not a lane: each fish independently
 // investigates the near side, dips, slows, then glides on. Keep all side
 // excursions connected to valid water rather than skipping across a bank.
 function wander(r,f,d,t){
  const pt=at(r.path,d),a=at(r.path,d-.58),b=at(r.path,d+.58);
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,gain=r.kind==='sea'?1.62:r.kind==='pond'?1.21:1;
  const mask=.76+.24*Math.sin(d*.105+f.drift),side=gain*mask*f.amp*(.72*Math.sin(d*.087+t*.093+f.phase)+.32*Math.sin(t*.39+d*.047+f.drift));
  const ux=-dz/len,uz=dx/len,water=atWater(r.kind,pt[0],pt[1]);
  if(!water)return null;
  let q=1,w1=atWater(r.kind,pt[0]+ux*side,pt[1]+uz*side);
  if(!w1){
   let low=0,high=1;
   for(let i=0;i<4;i++){const mid=(low+high)*.5;if(atWater(r.kind,pt[0]+ux*side*mid,pt[1]+uz*side*mid))low=mid;else high=mid;}
   q=low*.85;w1=atWater(r.kind,pt[0]+ux*side*q,pt[1]+uz*side*q)??water;
  }
  return {x:pt[0]+ux*side*q,z:pt[1]+uz*side*q,water:w1,dx,dz};
 }
 function nearest(t,px,pz,max=18){
  const found=[];
  for(const r of routes){
   const p=r.path;
   if(px<p.minX-46||px>p.maxX+46||pz<p.minZ-46||pz>p.maxZ+46)continue;
   const d=t*r.speed+r.seed*11.37;
   for(let i=0;i<r.fleet.length;i++){
    const f=r.fleet[i],w=f.tempo*t+f.phase,w2=t*.118+f.drift;
    const dist=f.d+d+f.span*Math.sin(w)+1.18*Math.sin(w2),pt=at(p,dist);
    if((pt[0]-px)**2+(pt[1]-pz)**2>48*48)continue;
    const q=wander(r,f,dist,t);if(!q)continue;
    const dx=q.x-px,dz=q.z-pz,L=dx*dx+dz*dz;if(L>46*46)continue;
    const pace=r.speed+f.span*f.tempo*Math.cos(w)+.139*Math.cos(w2),far=wander(r,f,dist+pace*.39,t+.39);
    const vx=far?far.x-q.x:q.dx,vz=far?far.z-q.z:q.dz;
    const {depth,surface}=q.water,size=f.size;
    const sub=Math.min(depth-.120, Math.max(.13+size*.11,.16+f.seed*.23+Math.sin(t*.78+f.phase)*.07+Math.cos(dist*.51+f.drift)*.032));
    found.push({x:q.x,y:surface-sub,z:q.z,yaw:Math.atan2(vz,-vx),length:size,depth,kind:r.kind,species:f.species,seed:f.seed,route:r.label,L});
   }
  }
  found.sort((a,b)=>a.L-b.L);
  const output=[];
  for(const p of found){
   // Keep opposite lanes and neighboring routes from covering the same silhouette.
   const stop=output.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<Math.max(1.08,(p.length+q.length)*.78));
   if(!stop)output.push(p);
   if(output.length>=max)break;
  }
  return output;
 }
 return {near:nearest,describe:()=>routes.map(r=>({label:r.label,kind:r.kind,fish:r.fleet.length,length:r.path.total,minX:r.path.minX,maxX:r.path.maxX,minZ:r.path.minZ,maxZ:r.path.maxZ}))};
}
