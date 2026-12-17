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
const gaps=[.78,.89,1.14,.82,1.37]; // visibly separated individuals, then a break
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
function spaces(total,minGap){
 const count=Math.max(1,Math.floor(total/minGap)),w=Array.from({length:count},(_,i)=>gaps[i%gaps.length]);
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
  const fleet=spaces(path.total,minGap).map((d,i)=>{
   const variant=species[(i+seed)%species.length];
   return {d,seed:ran(i+seed*63),species:variant[0],size:variant[1]*lengths[(i*3+seed)%lengths.length]};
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
 corridor('river','Village river and its two branches',riverWalk,1.16,4.45,1.48);
 corridor('river','Ridge stream',RIVERS.find(r=>r.id==='ridge').pts,1.04,4.20,1.36);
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
 function nearest(t,px,pz,max=18){
  const found=[];
  for(const r of routes){
   const p=r.path;
   if(px<p.minX-46||px>p.maxX+46||pz<p.minZ-46||pz>p.maxZ+46)continue;
   const d=t*r.speed+r.seed*11.37;
   for(let i=0;i<r.fleet.length;i++){
    const f=r.fleet[i],dist=f.d+d,pt=at(p,dist),dx=pt[0]-px,dz=pt[1]-pz,L=dx*dx+dz*dz;
    if(L>46*46)continue;
    const water=atWater(r.kind,pt[0],pt[1]);if(!water)continue;
    const [ax,az]=at(p,dist-.74),[bx,bz]=at(p,dist+.74);
    const {depth,surface}=water,size=f.size;
    const sub=Math.min(depth-.120, Math.max(.14+size*.19,.19+f.seed*.16+Math.sin(t*.63+i*1.1)*.048));
    found.push({x:pt[0],y:surface-sub,z:pt[1],yaw:Math.atan2(bz-az,ax-bx),length:size,depth,kind:r.kind,species:f.species,seed:f.seed,route:r.label,L});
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
