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
const riverLines=[...worldPlan.rivers,...(worldPlan.stream?[worldPlan.stream]:[])].map(r=>({id:r.id,pts:smoothPoints(r.pts),half:r.half||2.6}));
export const riverPaths=riverLines;
const lakeRadius=(l,x,z)=>Math.hypot((x-l.x)/l.rx,(z-l.z)/l.rz);
// Distance from a point to the nearest river centre line. Narrower water (the village stream) counts as
// proportionally further away, so every rule below written for the 2.6 m rivers scales to its width.
export const riverDistance=(x,z)=>{
  let best=1e9;
  for(const r of riverLines){
    const k=2.6/r.half;
    const p=r.pts;
    for(let i=0;i<p.length-1;i++){
      const ax=p[i][0],az=p[i][1],bx=p[i+1][0],bz=p[i+1][1],dx=bx-ax,dz=bz-az;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
      const d=Math.hypot(x-(ax+dx*t),z-(az+dz*t))*k;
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
  if(d<7)cut=Math.max(cut,1.25*(1-smooth(1.2,5.2,d))*(1-smooth(seaStart-14,seaStart,z)));
  cut=Math.max(cut,3.2*smooth(seaStart,seaStart+22,z));
  return cut;
}
// Pull the ground toward the bed of whatever water is here, so water never floats above or hides under the land.
export function carveTo(base,x,z){
  let h=base;
  for(const l of worldPlan.lakes){
    const r=lakeRadius(l,x,z);
    if(r<1.5){const w=1-smooth(.5,1.15,r);h=h*(1-w)+(waterY-1.15)*w;}
  }
  const d=riverDistance(x,z);
  if(d<7){const w=(1-smooth(1.2,3.6,d))*(1-smooth(seaStart-14,seaStart,z));h=h*(1-w)+(waterY-1.3)*w;}
  const ws=smooth(seaStart,seaStart+22,z);
  return h*(1-ws)+(waterY-3.2)*ws;
}
// Frozen meadow lake: the ice is a walkable sheet a hair above the old water line.
export const iceY=waterY+.05;
export function iceAt(x,z){
  if(worldPlan.events.season!=='winter')return false;
  const l=worldPlan.lakes.find(k=>k.id==='meadow');
  return lakeRadius(l,x,z)<.97;
}
// 1 right at the water line, fading to 0 a few metres inland: used to tint banks and to keep props out.
export function waterEdge(x,z){
  let e=0;
  for(const l of worldPlan.lakes){const r=lakeRadius(l,x,z);if(r<1.35)e=Math.max(e,1-smooth(.92,1.3,r));}
  const d=riverDistance(x,z);
  if(d<5)e=Math.max(e,1-smooth(2.3,4.4,d));
  e=Math.max(e,smooth(seaStart-8,seaStart+4,z));
  return e;
}
export const nearWater=(x,z,margin=0)=>{
  for(const l of worldPlan.lakes)if(lakeRadius(l,x,z)<1.12+margin/Math.min(l.rx,l.rz))return true;
  return riverDistance(x,z)<3.6+margin||z>seaStart+2-margin;
};
// True where a walker would be standing in water: deep lake, river channel or the sea. Bridges are the gaps.
export const pierAt=(x,z)=>(worldPlan.piers||[]).some(p=>Math.abs(x-p.x)<p.half&&z<=Math.max(p.za,p.zb)&&z>=Math.min(p.za,p.zb));
// A point in a bridge's own frame: u along the deck, v across it.
const bridgeLocal=(b,x,z)=>{const c=Math.cos(b.yaw||0),s=Math.sin(b.yaw||0),dx=x-b.x,dz=z-b.z;return [dx*c-dz*s,dx*s+dz*c];};
export function blockedByWater(x,z){
  if(pierAt(x,z))return false;
  for(const b of worldPlan.bridges||[]){const [u,v]=bridgeLocal(b,x,z);if(Math.abs(v)<(b.width||3.2)/2+.4&&Math.abs(u)<b.len/2)return false;}
  if(iceAt(x,z))return false;
  for(const l of worldPlan.lakes)if(lakeRadius(l,x,z)<.96)return true;
  return riverDistance(x,z)<2.3||z>seaStart;
}
// Deck height when the point is on one of the island bridges, else null.
// An arched deck's ends sit on the bank on each side (measured when the water is built), so stepping on or off is level, never a step.
const deckBase=(b,u)=>{const a=b.endA??b.base??.05,c=b.endB??b.base??.05,t=Math.min(1,Math.max(0,u/b.len+.5));return a+(c-a)*t;};
export function bridgeTopAt(x,z){
  for(const b of worldPlan.bridges||[]){const [u,v]=bridgeLocal(b,x,z);if(Math.abs(v)<(b.width||3.2)/2+.1&&Math.abs(u)<b.len/2)return (b.arch?deckBase(b,u):.24)+(b.arch||0)*(1-(2*u/b.len)**2);}
  if(pierAt(x,z))return .24;
  if(iceAt(x,z))return iceY;
  return null;
}
export function buildWorldWater(T,group,hex,groundHeight=()=>waterY-1){
  const depthAt=(x,z)=>Math.max(0,waterY-groundHeight(x,z));
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:0,transparent:true,depthWrite:false,opacity:1,side:T.DoubleSide});
  const uTime={value:0};
  mat.onBeforeCompile=sh=>{
    sh.uniforms.uTime=uTime;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float depth;attribute float flow;varying float vFlow;varying float vDepth;varying vec3 vWP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;vDepth=depth;vFlow=flow;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uTime;varying float vFlow;varying float vDepth;varying vec3 vWP;')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec2 q=vWP.xz;float tt=uTime;
       float nx=cos(q.x*1.1+tt*1.4+sin(q.y*.7+tt*.4)*1.5)*.55+cos((q.x+q.y)*2.3-tt*1.3)*.3;
       float nz=cos(q.y*1.0-tt*1.2+sin(q.x*.6-tt*.3)*1.4)*.55+cos((q.x-q.y)*2.1+tt*1.1)*.3;
       vec3 wn=(viewMatrix*vec4(nx*.16,0.,nz*.16,0.)).xyz;
       normal=normalize(normal+wn);}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
      float t=uTime;vec2 p=vWP.xz;
      float a=sin(p.x*1.3+t*.9+sin(p.y*.8+t*.5)*1.8);
      float b=sin(p.y*1.1-t*.7+sin(p.x*.7-t*.4)*1.6);
      float c=sin((p.x+p.y)*.55+t*.6);
      float rip=a*b;
      float fl=vFlow;float sea=step(.2,fl)*step(fl,.4);
      float spk=sin(p.x*2.9+t*1.5+sin(p.y*2.1+t))*sin(p.y*2.7-t*1.2+sin(p.x*1.9-t*.8));
      float glint=smoothstep(.9,.99,spk)*.55+smoothstep(.85,1.,c*a)*.06;
      float streak=smoothstep(.55,.95,sin(p.x*2.3+sin(p.y*.45+t*.2)*1.6)*sin((p.y-t*fl*2.6)*1.5+sin(p.x*.8)*1.2));
      float drift=smoothstep(.6,1.,sin((p.y-t*fl*1.7)*.9+p.x*.35)*sin(p.x*1.1-t*.25));
      diffuseColor.rgb+=vec3(.55,.8,.85)*(streak*.2+drift*.1)*(.25+.75*fl)*(1.-.9*sea);
      float dk=smoothstep(0.,1.15,vDepth);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.8,smoothstep(-.2,-1.,rip)*.8)+vec3(glint)*(.5+.5*dk);
      // moving swells: soft bands of light rolling toward the shore on the sea, gentle drifting rings on ponds
      float swell=sin(p.y*.42-t*1.1+sin(p.x*.13+t*.2)*1.6)*sin(p.y*.21-t*.5+p.x*.05);
      diffuseColor.rgb+=vec3(.09,.17,.19)*smoothstep(.25,.95,swell)*mix(.5,1.,sea);
      diffuseColor.rgb*=1.-.07*smoothstep(.2,.95,-swell)*mix(.5,1.,sea);
      float shal=1.-smoothstep(.0,mix(1.1,2.2,sea),vDepth);
      // caustics: bright net of light dancing on the sand under shallow water
      float c1=sin(p.x*3.1+t*.8+sin(p.y*2.3+t*.6)*1.7),c2=sin(p.y*3.4-t*.7+sin(p.x*2.1-t*.5)*1.6);
      float caus=smoothstep(.55,1.,1.-abs(c1*c2));
      diffuseColor.rgb+=vec3(.55,.95,.9)*caus*shal*.26*(1.-.6*vFlow);
      // a soft sky sheen where the water gets deeper
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.92,1.02,1.1)+vec3(.02,.05,.08),dk*.5);
      diffuseColor.a=mix(.06,.93,smoothstep(.0,mix(1.5,3.0,sea),vDepth));`);
  };
  const foamMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:1,side:T.DoubleSide,depthWrite:false});
  const lakeFoamMat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.5,side:T.DoubleSide,depthWrite:false});
  const deep=new T.Color('#1f6fa6'),shallow=new T.Color('#7ee3d4'),white=new T.Color('#ffffff');
  const holder=new T.Group();holder.name='World water';
  const fan=(l,rIn,rOut,colorAt,y,material,name,seaLike=false)=>{
    const seg=l.rx>20?120:72,pos=[],col=[],idx=[],dep=[],c=new T.Color();
    // rings from the centre out to rOut so each vertex can be coloured by how close it is to the shore
    const rings=rIn>0?[rIn,rOut]:[0,.25,.45,.6,.72,.82,.9,.96,1].map(k=>k*rOut);
    for(let r=0;r<rings.length;r++)for(let k=0;k<=seg;k++){
      const a=k/seg*Math.PI*2,rr=rings[r];
      const vx=l.x+Math.cos(a)*l.rx*rr,vz=l.z+Math.sin(a)*l.rz*rr,dd=seaLike?3.2*smooth(1.02,.45,rr)+.05:depthAt(vx,vz);
      pos.push(vx,y,vz);dep.push(dd);
      colorAt(rr/rOut,c,dd);col.push(c.r,c.g,c.b);
    }
    for(let r=0;r<rings.length-1;r++)for(let k=0;k<seg;k++){const i=r*(seg+1)+k,j=(r+1)*(seg+1)+k;idx.push(i,j,i+1,i+1,j,j+1);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('depth',new T.Float32BufferAttribute(dep,1));g.setAttribute('flow',new T.Float32BufferAttribute(dep.map(()=>seaLike?.3:.12),1));g.setIndex(idx);g.computeVertexNormals();
    const m=new T.Mesh(g,material);m.name=name;m.renderOrder=material===mat?1:2;return m;
  };
  const winter=worldPlan.events.season==='winter';
  for(const l of worldPlan.lakes){
    if(winter&&l.id==='meadow'){
      const ice=new T.MeshStandardMaterial({vertexColors:true,roughness:.12,metalness:.05,side:T.DoubleSide});
      const sheet=fan(l,0,.99,(t,c)=>c.set('#b9ecf7').lerp(new T.Color('#eaf9ff'),smooth(.55,1,t)),iceY,ice,'Ice meadow');
      sheet.renderOrder=1;holder.add(sheet);
      // snowy rim where the bank meets the ice
      holder.add(fan(l,.93,1.1,(t,c)=>c.set('#ffffff'),iceY+.01,foamMat,'Snow rim meadow'));
      continue;
    }
    // same treatment as the start of the sea: a long soft turquoise shallow zone along the shore, deepening toward the middle
    holder.add(fan(l,0,1.1,(t,c,d)=>c.copy(shallow).lerp(deep,smooth(.05,3.2,d)),waterY,mat,'Lake '+l.id,true));
    // no foam ring on still water: the edge fades from shallow turquoise to sand by itself (foam belongs to the sea's waves)
  }
  for(const r of riverLines){
    const pos=[],col=[],idx=[],dep=[],p=r.pts,c=new T.Color(),COLS=[-1,-.78,-.55,-.3,0,.3,.55,.78,1],N=COLS.length;
    for(let i=0;i<p.length;i++){
      const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)];
      let dx=b[0]-a[0],dz=b[1]-a[1];const n=Math.hypot(dx,dz)||1;dx/=n;dz/=n;
      const w=r.half*1.25;
      for(const side of COLS){
        const x=p[i][0]-dz*w*side,z=p[i][1]+dx*w*side,d=depthAt(x,z);
        pos.push(x,waterY,z);dep.push(d*(1-smooth(seaStart-20,seaStart+1,z)));
        c.copy(shallow).lerp(deep,smooth(.05,1.3,d)*(1-smooth(seaStart-20,seaStart,z)));col.push(c.r,c.g,c.b);
      }
      if(i<p.length-1&&p[i+1][1]<seaStart+3){for(let k=0;k<N-1;k++){const q=i*N+k;idx.push(q,q+1,q+N,q+1,q+N+1,q+N);}}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('depth',new T.Float32BufferAttribute(dep,1));g.setAttribute('flow',new T.Float32BufferAttribute(dep.map(()=>1),1));g.setIndex(idx);g.computeVertexNormals();
    const m=new T.Mesh(g,mat);m.name='River '+r.id;m.renderOrder=1;holder.add(m);
  }
  const seaMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.35,transparent:true,depthWrite:false,opacity:1,side:T.DoubleSide});
  seaMat.onBeforeCompile=mat.onBeforeCompile;
  const seaGeo=new T.PlaneGeometry(1400,520,2,260).rotateX(-Math.PI/2).translate(0,waterY,seaStart-4+260);
  {
    const sp=seaGeo.attributes.position,sd=[],sc=[],cc=new T.Color();
    for(let i=0;i<sp.count;i++){const d=Math.max(.05,3.2*smooth(seaStart,seaStart+40,sp.getZ(i))+.05);sd.push(d);cc.copy(shallow).lerp(deep,smooth(.05,3.2,d));sc.push(cc.r,cc.g,cc.b);}
    seaGeo.setAttribute('depth',new T.Float32BufferAttribute(sd,1));seaGeo.setAttribute('flow',new T.Float32BufferAttribute(sd.map(()=>.3),1));seaGeo.setAttribute('color',new T.Float32BufferAttribute(sc,3));
  }
  const sea=new T.Mesh(seaGeo,seaMat);sea.renderOrder=1;
  sea.name='South sea';holder.add(sea);
  // foam that rolls up the sand and slides back, along the whole south shore
  const foamU={value:0};
  const waveFoam=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:foamU},
    vertexShader:'attribute float shore;varying vec3 vL;varying float vShore;void main(){vL=position;vShore=shore;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float uTime;varying float vShore;varying vec3 vL;
      void main(){
        float cyc=fract(uTime*.11+sin(vL.x*.045)*.12);
        float run=sin(cyc*3.14159);
        float off=vShore+.1+run*1.3+sin(vL.x*.7+uTime*.9)*.12;
        float s=vL.z-off;
        float edge=smoothstep(-.3,0.,s)*(1.-smoothstep(0.,.22,s));
        float trail=smoothstep(-1.6,-.2,s)*(1.-smoothstep(-.2,0.,s))*.5;
        float lace=.65+.35*sin(vL.x*3.1+sin(vL.z*2.3)*2.);
        float edge2=smoothstep(-1.1,-.85,s)*(1.-smoothstep(-.85,-.6,s))*.45*lace;   // a second, fainter line of foam behind the first
        float a=(edge*.95+edge2+trail*lace)*smoothstep(0.,.2,run);
        gl_FragColor=vec4(1.,1.,1.,clamp(a,0.,1.));}`});
  // the strip sits along the waterline: the beach slopes below the water about 9 m past seaStart
  const SHORE=5,fp=[],fs=[],fi=[],X0=-420,X1=420,NX=210;
  for(let i=0;i<=NX;i++){
    const x=X0+(X1-X0)*i/NX;const z=seaStart+SHORE;
    for(const dz of[-3.5,3.5]){fp.push(x,waterY+.035,z+dz);fs.push(z);}
    if(i<NX){const q=i*2;fi.push(q,q+1,q+2,q+1,q+3,q+2);}
  }
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(fp,3));fg.setAttribute('shore',new T.Float32BufferAttribute(fs,1));fg.setIndex(fi);
  const foamStrip=new T.Mesh(fg,waveFoam);
  foamStrip.renderOrder=3;foamStrip.name='Shore foam';holder.add(foamStrip);
  const wood=new T.MeshStandardMaterial({color:0xc99a62,roughness:.8}),rail=new T.MeshStandardMaterial({color:0x8a5a34,roughness:.85});
  for(const b of worldPlan.bridges||[]){
    if(b.arch){const ends=[-1,1].map(sg=>{const u=sg*b.len/2,x=b.x+u*Math.cos(-b.yaw),z=b.z+u*Math.sin(-b.yaw);return groundHeight(x,z)+.03;});b.endA=ends[0];b.endB=ends[1];holder.add(archedBridge(T,b,wood,rail));continue;}
    const g=new T.Group();g.name='Bridge '+b.id;
    const deck=new T.Mesh(new T.BoxGeometry(b.len,.2,3.2),wood);deck.position.y=.14;g.add(deck);
    for(const side of [-1,1]){
      const r=new T.Mesh(new T.BoxGeometry(b.len,.1,.12),rail);r.position.set(0,.95,side*1.55);g.add(r);
      for(let i=0;i<=6;i++){const p=new T.Mesh(new T.BoxGeometry(.14,.85,.14),rail);p.position.set(-b.len/2+.2+i*(b.len-.4)/6,.55,side*1.55);g.add(p);}
    }
    g.position.set(b.x,0,b.z);g.rotation.y=b.yaw||0;holder.add(g);
  }
  group.add(holder);
  holder.userData.update=t=>{uTime.value=t;foamU.value=t;};
  return holder;
}

// A gently arched wooden footbridge: plank deck following the arch (no steps), curved handrails on posts.
function archedBridge(T,b,wood,rail){
  const g=new T.Group();g.name='Bridge '+b.id;
  const L=b.len,W=b.width||3.2,N=14,top=u=>deckBase(b,u)+b.arch*(1-(2*u/L)**2);
  // one smooth curved deck (no steps): plank bands are painted into the vertex colours
  {const NU=48,pos=[],col=[],idx=[],cA=new T.Color(0xcfa16a),cB=new T.Color(0xb98a52),cGap=new T.Color(0x7d5634);
   for(let i=0;i<=NU;i++){const u=-L/2+i*L/NU,y=top(u),band=Math.floor((u+L/2)/.42),edge=((u+L/2)/.42)%1;
     const c=edge<.08?cGap:(band%2?cA:cB);
     for(const v of [-W/2,W/2]){pos.push(u,y,v);col.push(c.r,c.g,c.b);}
     for(const v of [-W/2,W/2]){pos.push(u,y-.16,v);col.push(cGap.r,cGap.g,cGap.b);}}
   for(let i=0;i<NU;i++){const a=i*4,b=a+4;idx.push(a,a+1,b, a+1,b+1,b);   // top
     idx.push(a,b,a+2, b,b+2,a+2); idx.push(a+1,a+3,b+1, b+1,a+3,b+3);}      // two edge skirts
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();
   g.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide})));}
  // side beams under the deck edge
  for(const side of [-1,1]){
    const pts=[];for(let i=0;i<=24;i++){const u=-L/2+i*L/24;pts.push(new T.Vector3(u,top(u)-.16,side*(W/2-.05)));}
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.09,6),wood));
    const rp=[];for(let i=0;i<=24;i++){const u=-L/2+.25+i*(L-.5)/24;rp.push(new T.Vector3(u,top(u)+.82,side*(W/2-.08)));}
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rp),24,.055,6),rail));
    for(let i=0;i<=6;i++){const u=-L/2+.25+i*(L-.5)/6;const post=new T.Mesh(new T.BoxGeometry(.12,.86,.12),rail);post.position.set(u,top(u)+.4,side*(W/2-.08));g.add(post);}
  }
  g.position.set(b.x,0,b.z);g.rotation.y=b.yaw||0;
  return g;
}
