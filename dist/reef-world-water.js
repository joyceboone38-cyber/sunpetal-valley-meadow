// Lakes, ponds, two rivers and the south sea, all read from the world plan so the land and the water always agree.
import {worldPlan} from './reef-world-plan.js';
const smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
export const waterY=-.24;
export const seaStart=132;
const smoothPoints=(pts,steps=6)=>{
  const out=[];
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];
    for(let s=0;s<steps;s++){
      const t=s/steps,t2=t*t,t3=t2*t;
      out.push([0,1].map(k=>.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3)));
    }
  }
  out.push(pts[pts.length-1]);
  return out;
};
const riverLines=worldPlan.rivers.map(r=>({id:r.id,pts:smoothPoints(r.pts),half:r.half||2.6}));
const lakeRadius=(l,x,z)=>Math.hypot((x-l.x)/l.rx,(z-l.z)/l.rz);
// Distance from a point to the nearest river centre line.
export const riverDistance=(x,z)=>{
  let best=1e9;
  for(const r of riverLines){
    const p=r.pts;
    for(let i=0;i<p.length-1;i++){
      const ax=p[i][0],az=p[i][1],bx=p[i+1][0],bz=p[i+1][1],dx=bx-ax,dz=bz-az;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
      const d=Math.hypot(x-(ax+dx*t),z-(az+dz*t));
      if(d<best)best=d;
    }
  }
  return best;
};
// How far to cut the ground down at a point (positive metres).
export function waterCarve(x,z){
  let cut=0;
  for(const l of worldPlan.lakes){
    const r=lakeRadius(l,x,z);
    if(r<1.5)cut=Math.max(cut,1.6*(1-smooth(.5,1.35,r)));
  }
  const d=riverDistance(x,z);
  if(d<7)cut=Math.max(cut,1.25*(1-smooth(1.2,5.2,d)));
  cut=Math.max(cut,3.2*smooth(seaStart,seaStart+22,z));
  return cut;
}
// 1 right at the water line, fading to 0 a few metres inland: used to tint banks and to keep props out.
export function waterEdge(x,z){
  let e=0;
  for(const l of worldPlan.lakes){const r=lakeRadius(l,x,z);if(r<1.6)e=Math.max(e,1-smooth(.95,1.6,r));}
  const d=riverDistance(x,z);
  if(d<8)e=Math.max(e,1-smooth(2.4,6,d));
  e=Math.max(e,smooth(seaStart-8,seaStart+4,z));
  return e;
}
export const nearWater=(x,z,margin=0)=>{
  for(const l of worldPlan.lakes)if(lakeRadius(l,x,z)<1.12+margin/Math.min(l.rx,l.rz))return true;
  return riverDistance(x,z)<3.6+margin||z>seaStart+2-margin;
};
// True where a walker would be standing in water: deep lake, river channel or the sea. Bridges are the gaps.
export function blockedByWater(x,z){
  for(const b of worldPlan.bridges||[])if(Math.abs(z-b.z)<2&&Math.abs(x-b.x)<b.len/2)return false;
  for(const l of worldPlan.lakes)if(lakeRadius(l,x,z)<.96)return true;
  return riverDistance(x,z)<2.3||z>seaStart;
}
export function buildWorldWater(T,group,hex){
  const mat=new T.MeshStandardMaterial({color:hex?hex('#72bbd0'):0x72bbd0,roughness:.45,metalness:0,transparent:true,opacity:.86,side:T.DoubleSide});
  const holder=new T.Group();holder.name='World water';
  for(const l of worldPlan.lakes){
    const seg=40,pos=[0,waterY,0],idx=[];
    pos[0]=l.x;pos[2]=l.z;
    for(let k=0;k<=seg;k++){const a=k/seg*Math.PI*2;pos.push(l.x+Math.cos(a)*l.rx*1.02,waterY,l.z+Math.sin(a)*l.rz*1.02);}
    for(let k=1;k<=seg;k++)idx.push(0,k+1,k);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
    const m=new T.Mesh(g,mat);m.name='Lake '+l.id;m.userData.lakeId=l.id;holder.add(m);
  }
  for(const r of riverLines){
    const pos=[],idx=[],p=r.pts;
    for(let i=0;i<p.length;i++){
      const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)];
      let dx=b[0]-a[0],dz=b[1]-a[1];const n=Math.hypot(dx,dz)||1;dx/=n;dz/=n;
      const w=r.half*1.05;
      pos.push(p[i][0]-dz*w,waterY,p[i][1]+dx*w,p[i][0]+dz*w,waterY,p[i][1]-dx*w);
      if(i<p.length-1){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
    const m=new T.Mesh(g,mat);m.name='River '+r.id;holder.add(m);
  }
  const sea=new T.Mesh(new T.PlaneGeometry(1400,520).rotateX(-Math.PI/2).translate(0,waterY,seaStart-4+260),mat);
  sea.name='South sea';holder.add(sea);
  const wood=new T.MeshStandardMaterial({color:0xc99a62,roughness:.8}),rail=new T.MeshStandardMaterial({color:0x8a5a34,roughness:.85});
  for(const b of worldPlan.bridges||[]){
    const g=new T.Group();g.name='Bridge '+b.id;
    const deck=new T.Mesh(new T.BoxGeometry(b.len,.2,3.2),wood);deck.position.y=.14;g.add(deck);
    for(const side of [-1,1]){
      const r=new T.Mesh(new T.BoxGeometry(b.len,.1,.12),rail);r.position.set(0,.95,side*1.55);g.add(r);
      for(let i=0;i<=6;i++){const p=new T.Mesh(new T.BoxGeometry(.14,.85,.14),rail);p.position.set(-b.len/2+.2+i*(b.len-.4)/6,.55,side*1.55);g.add(p);}
    }
    g.position.set(b.x,0,b.z);g.rotation.y=b.yaw||0;holder.add(g);
  }
  group.add(holder);
  return holder;
}
