// Storybook houses built from pieces, not downloaded models: bowed honeycomb roofs with flicked eaves, timber frames,
// stone plinths and chimneys, shuttered windows with flower boxes, a lean-to porch roof, climbing vines and little mushrooms.
// Every house is generated from a style card, so a new lot can be added with one more entry. Front of a house is +z.
import * as T from './vendor/three.module.min.js';
import {mergeGeometries} from './vendor/three-addons/utils/BufferGeometryUtils.js';

export const HOUSE_DOOR_Z=3.5; // where the front path ends, measured from the house centre toward the front

const rnd=(i,k=0)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x);};
function canvasTex(draw,size=256,repeat=1){
  const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function awningTex(color){
  return canvasTex((g,sz)=>{const n=4,w=sz/n;for(let i=0;i<n;i++){g.fillStyle=i%2?'#fff8f2':color;g.fillRect(i*w,0,w,sz);}},128);
}
let textures=null;
function getTextures(){
  if(textures)return textures;
  textures={
    shingle:canvasTex((g,s)=>{ // honeycomb scallops
      g.fillStyle='#d8d8d8';g.fillRect(0,0,s,s);
      const cols=4,rows=8,w=s/cols,h=s/rows;
      for(let r=-1;r<rows+1;r++)for(let c=-1;c<cols+1;c++){
        const x=c*w+(r%2?w/2:0),y=r*h,v=185+Math.floor(rnd(r*9+c,1)*60);
        g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y);g.lineTo(x+w,y+h*.55);g.quadraticCurveTo(x+w/2,y+h*1.5,x,y+h*.55);g.closePath();g.fill();
        g.strokeStyle='rgba(60,60,60,.35)';g.lineWidth=2;g.stroke();
      }
    }),
    plaster:canvasTex((g,s)=>{
      g.fillStyle='#f4f4f4';g.fillRect(0,0,s,s);
      for(let i=0;i<900;i++){const v=225+Math.floor(rnd(i,2)*30);g.fillStyle=`rgba(${v},${v},${v},.5)`;g.beginPath();g.arc(rnd(i,3)*s,rnd(i,4)*s,2+rnd(i,5)*9,0,7);g.fill();}
    }),
    wood:canvasTex((g,s)=>{
      g.fillStyle='#e6e6e6';g.fillRect(0,0,s,s);
      for(let i=0;i<46;i++){const v=170+Math.floor(rnd(i,6)*60);g.fillStyle=`rgba(${v},${v},${v},.7)`;g.fillRect(0,rnd(i,7)*s,s,1+rnd(i,8)*3);}
    }),
    stone:canvasTex((g,s)=>{
      g.fillStyle='#bdbdbd';g.fillRect(0,0,s,s);
      for(let r=0;r<6;r++){let x=(r%2)*18;while(x<s){const w=34+rnd(r*17+x,9)*40,v=205+Math.floor(rnd(r*7+x,10)*50);g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.roundRect(x+2,r*s/6+2,w-4,s/6-4,9);g.fill();x+=w;}}
    })
  };
  return textures;
}

// geometry helpers: boxes whose UVs follow world size, so textures keep a constant density
function boxG(w,h,d,tile=1.1){
  const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv,dims=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
  for(let f=0;f<6;f++)for(let i=0;i<4;i++){const k=f*4+i;uv.setXY(k,uv.getX(k)*dims[f][0]/tile,uv.getY(k)*dims[f][1]/tile);}
  return g;
}
const place=(g,x,y,z,ry=0,rx=0,rz=0)=>{const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1));g.applyMatrix4(m);return g;};

// One bowed roof slope: eave at z=side*(half+oh), ridge at z=0. Thickness is real, edges are closed.
function slopeG(len,half,H,R,oh,side,thick=.13){
  const n=10,top=[],bot=[];
  for(let i=0;i<=n;i++){
    const t=i/n,z=(half+oh)*(1-t)*side;
    const y=H-.12+(R+.12)*t-.22*Math.sin(Math.PI*t)*.55+.24*Math.pow(1-t,5);
    top.push([z,y]);bot.push([z,y-thick]);
  }
  const pos=[],uv=[],idx=[];
  const v=(x,y,z,u,w)=>{pos.push(x,y,z);uv.push(u,w);return pos.length/3-1;};
  const slopeLen=Math.hypot(half+oh,R)+.2;
  const rows=(arr,k)=>arr.map(([z,y],i)=>[v(-len/2,y,z,0,i/n*slopeLen/.9),v(len/2,y,z,len/.9,i/n*slopeLen/.9)]);
  const A=rows(top),B=rows(bot);
  const quad=(a,b,c,d,flip)=>flip?idx.push(a,c,b,b,c,d):idx.push(a,b,c,b,d,c);
  for(let i=0;i<n;i++){
    quad(A[i][0],A[i][1],A[i+1][0],A[i+1][1],side<0); // top
    quad(B[i][1],B[i][0],B[i+1][1],B[i+1][0],side<0); // underside
  }
  // eave edge and the two gable-end caps
  quad(A[0][1],A[0][0],B[0][1],B[0][0],side<0);
  for(let i=0;i<n;i++){
    quad(A[i][0],A[i+1][0],B[i][0],B[i+1][0],side<0);
    quad(A[i+1][1],A[i][1],B[i+1][1],B[i][1],side<0);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();return g;
}

export const HOUSE_STYLES=[
  {name:'Pink manor',w:6.0,d:4.6,plaster:'#fde7ec',roof:'#ee8fa6',timber:'#a8666c',shutter:'#f7c1cf',door:'#c06a80',flowers:['#ff9fc4','#ffffff'],chimney:'left',porch:false,floors:2,balcony:true,bay:true,vines:true,roofFlowers:true,seed:7},
  {name:'Lakeside A-frame',aframe:true,w:5.2,d:4.8,plaster:'#f6eedc',roof:'#e0a24c',timber:'#8b5a36',shutter:'#8cc1a0',door:'#6e9a86',flowers:['#ff9fc4','#fff2f6'],chimney:'right',roofFlowers:true,seed:8},
  {name:'Rose mushroom',w:5.2,d:4.6,plaster:'#f8e6e0',roof:'#d0607b',timber:'#9a6652',shutter:'#e88fa5',door:'#b0626b',flowers:['#ffd36e','#ffffff'],chimney:'right',porch:true,vines:false,wing:{side:-1,w:2.0,d:2.6},mushrooms:true,roofFlowers:true,seed:2},
  {name:'Lilac cottage',w:5.6,d:4.4,plaster:'#f0e6f4',roof:'#8e62b4',timber:'#7d5a70',shutter:'#b898d8',door:'#7a5aa0',flowers:['#c9a6ff','#ffffff'],chimney:'left',porch:true,vines:true,turret:{x:-3.0,z:-.6},halfTimber:true,roofFlowers:true,seed:3},
  {name:'Butter house',w:6.0,d:4.4,plaster:'#fbf0cc',roof:'#cc8c4e',timber:'#8f6040',shutter:'#5b97b8',door:'#4f7f9c',flowers:['#ff8fa8','#ffd36e'],chimney:'right',porch:true,vines:false,wing:{side:-1,w:2.4,d:2.4},halfTimber:true,awning:'#5b97b8',seed:4},
  {name:'Sage cottage',w:5.6,d:4.4,plaster:'#f3e8d0',roof:'#6f9d58',timber:'#8a5a3c',shutter:'#7fae6d',door:'#8d5b3a',flowers:['#ff9fc4','#fff2f6'],chimney:'left',porch:true,vines:true,roofFlowers:true,wing:null,seed:1},
  {name:'Mint house',w:5.8,d:4.6,plaster:'#e6f4e6',roof:'#da9460',timber:'#86644a',shutter:'#6eaaa2',door:'#58908a',flowers:['#ff9fc4','#ffd36e'],chimney:'right',porch:true,vines:true,turret:{x:3.1,z:-.5},awning:'#58a89a',seed:6},
  {name:'Round hobbit house',round:true,w:5.8,d:5.8,plaster:'#efe3c6',roof:'#6f9d58',timber:'#7a5a3c',shutter:'#8cc1a0',door:'#d58a3c',flowers:['#ffd36e','#ff9fc4'],mushrooms:true,seed:11},
  {name:'Tower house',tower:true,w:4.4,d:4.4,plaster:'#f0e6f4',roof:'#8e62b4',timber:'#6e4f66',shutter:'#b898d8',door:'#7a5aa0',flowers:['#c9a6ff','#ffffff'],seed:12},
  {name:'Bakehouse',w:7.0,d:4.4,plaster:'#fbf0cc',roof:'#cc8c4e',timber:'#8f6040',shutter:'#d86f4d',door:'#a8462f',flowers:['#ffd36e','#ff8fa8'],chimney:'left',porch:true,vines:false,halfTimber:true,awning:'#d86f4d',bakery:true,seed:13},
  {name:'Long farmhouse',w:8.6,d:4.6,plaster:'#eef3f7',roof:'#5483b2',timber:'#7a6048',shutter:'#f3c56f',door:'#c98a4a',flowers:['#ffffff','#ffd36e'],chimney:'left',twinChimney:true,porch:true,longPorch:true,vines:true,wing:{side:1,w:2.2,d:2.4},seed:14},
  {name:'Sky cottage',w:5.4,d:4.4,plaster:'#e4f0f6',roof:'#5483b2',timber:'#7a6048',shutter:'#f3c56f',door:'#c98a4a',flowers:['#ffffff','#c9e6ff'],chimney:'left',porch:true,vines:true,mushrooms:true,bay:true,roofFlowers:true,seed:5}
];

// The six neighbour homes, in lot order. Every one has its own shape: a cottage with a wing, an A-frame, a round hobbit house,
// a three storey tower, a bakehouse with an oven, and a long farmhouse with a deep porch.
export const NPC_HOME_STYLES=['Rose mushroom','Lakeside A-frame','Round hobbit house','Tower house','Bakehouse','Long farmhouse'].map(n=>HOUSE_STYLES.find(h=>h.name===n));

export function buildHouse(style){
  const tx=getTextures(),H=2.35,plinth=.4,seed=style.seed;
  const lists={};const add=(key,g)=>{(lists[key]||(lists[key]=[])).push(g);};
  const {w,d}=style;const custom=!!(style.round||style.tower);
  const oh=.42,Rmain=d/2*.82,Hm=style.floors===2?H+2.05:H;
  // --- one body (walls, gable, roof) in its own frame: ridge along x, front is +z ---
  function body(bw,bd,cx,cz,ry,withDoor,Hb=H){
    const g=[];const wallBoxes=(len,openings,thickness=.26)=>{
      // columns and strips around openings along a wall of length len, centred; openings in one column may be stacked
      const cols=new Map();
      for(const o of openings){const k=o.x.toFixed(3)+'|'+o.w;if(!cols.has(k))cols.set(k,[]);cols.get(k).push(o);}
      let cursor=-len/2;
      for(const col of [...cols.values()].sort((p,q)=>p[0].x-q[0].x)){
        const x=col[0].x,ow=col[0].w,x0=x-ow/2,x1=x+ow/2;
        if(x0>cursor+.001)add2('plaster',boxG(x0-cursor,Hb,thickness),(cursor+x0)/2,Hb/2,0);
        col.sort((p,q)=>p.y0-q.y0);let y=0;
        for(const o of col){if(o.y0>y+.001)add2('plaster',boxG(ow,o.y0-y,thickness),x,(y+o.y0)/2,0);y=o.y0+o.h;}
        if(Hb>y+.001)add2('plaster',boxG(ow,Hb-y,thickness),x,(y+Hb)/2,0);
        cursor=x1;
      }
      if(len/2>cursor+.001)add2('plaster',boxG(len/2-cursor,Hb,thickness),(cursor+len/2)/2,Hb/2,0);
    };
    const upper=Hb>H*1.5&&withDoor;
    let ctx=null;const add2=(key,geo,x,y,z)=>{place(geo,x,y,z);ctx.push([key,geo]);};
    const R=bd/2*.82;
    const sides=[
      {len:bw,px:0,pz:bd/2,ry:0,front:true},{len:bw,px:0,pz:-bd/2,ry:Math.PI,front:false},
      {len:bd,px:bw/2,pz:0,ry:Math.PI/2,front:false,end:true},{len:bd,px:-bw/2,pz:0,ry:-Math.PI/2,front:false,end:true}
    ];
    for(const s of sides){
      ctx=[];
      const ops=[];
      if(s.front&&withDoor){ops.push({x:bw*.12,w:1.0,y0:0,h:1.6,kind:'door'});ops.push({x:-bw*.3,w:.95,y0:.8,h:1.0,kind:'win',bayed:!!style.bay});if(bw>5.7)ops.push({x:bw*.38,w:.8,y0:.8,h:1.0,kind:'win'});
        if(upper){ops.push({x:bw*.12,w:1.0,y0:H+.1,h:1.8,kind:'win',french:true});ops.push({x:-bw*.3,w:.95,y0:H+.6,h:1.0,kind:'win'});if(bw>5.7)ops.push({x:bw*.38,w:.8,y0:H+.6,h:1.0,kind:'win'});}}
      else if(s.front)ops.push({x:0,w:1.0,y0:.8,h:1.0,kind:'win'});
      else if(!s.end){ops.push({x:-bw*.22,w:.9,y0:.8,h:1.0,kind:'win'},{x:bw*.22,w:.9,y0:.8,h:1.0,kind:'win'});if(upper)ops.push({x:-bw*.22,w:.9,y0:H+.6,h:1.0,kind:'win'},{x:bw*.22,w:.9,y0:H+.6,h:1.0,kind:'win'});}
      else{ops.push({x:0,w:.8,y0:.8,h:1.0,kind:'win'});if(upper)ops.push({x:0,w:.8,y0:H+.6,h:1.0,kind:'win'});}
      wallBoxes(s.len,ops);
      if(style.halfTimber&&s.front&&withDoor){
        for(let x=-s.len/2+.9;x<s.len/2-.5;x+=1.15)if(!ops.some(o=>Math.abs(x-o.x)<o.w/2+.24))add2('timber',boxG(.1,Hb-.05,.06),x,Hb/2,.15);
        add2('timber',boxG(s.len-.1,.09,.06),0,2.12,.15);
        for(const o of ops)if(o.kind==='win'&&o.y0<1&&!o.bayed&&!style.awning){add2('timber',boxG(.07,.3,.06),o.x-o.w/2-.25,2.0,.15);}
      }
      // furniture of the openings
      for(const o of ops){
        if(o.kind==='win'){
          const cy=o.y0+o.h/2;
          for(const sx of [-1,1])add2('trim',boxG(.07,o.h+.12,.34),o.x+sx*(o.w/2+.01),cy,0);
          add2('trim',boxG(o.w+.2,.08,.34),o.x,o.y0+o.h+.04,0);
          add2('trim',boxG(o.w+.3,.09,.46),o.x,o.y0-.02,.06);
          add2('glass',boxG(o.w,o.h,.05),o.x,cy,0);
          add2('trim',boxG(.04,o.h,.07),o.x,cy,0);add2('trim',boxG(o.w,.04,.07),o.x,cy,0);
          if(o.bayed){/* the bay window stands in front of this opening */}
          else if(s.front||!s.end){
            for(const sx of [-1,1])add2('shutter',boxG(o.w*.42,o.h+.04,.07),o.x+sx*(o.w/2+o.w*.23),cy,.17);
            add2('timber',boxG(o.w+.1,.2,.2),o.x,o.y0-.2,.2);
            for(let k=0;k<5;k++){const gx=o.x+(k-2)*o.w*.22;add2(k%2?'bloomA':'bloomB',new T.IcosahedronGeometry(.075+rnd(k+o.x,11)*.03,0),gx,o.y0-.04+rnd(k,12)*.04,.2);}
            for(let k=0;k<3;k++)add2('leaf',new T.IcosahedronGeometry(.11,0),o.x+(k-1)*o.w*.3,o.y0-.14,.2);
            if(style.awning&&s.front&&o.y0<1&&withDoor){
              const aw=boxG(o.w+.55,.05,.75);aw.applyMatrix4(new T.Matrix4().makeRotationX(.5));add2('awning',aw,o.x,o.y0+o.h+.45,.5);
              const val=boxG(o.w+.55,.15,.03);add2('awning',val,o.x,o.y0+o.h+.45-.36*Math.sin(.5)-.07,.5+.36*Math.cos(.5)+.01);
            }
          }
        }else{
          add2('trim',boxG(.1,o.h,.34),o.x-o.w/2-.03,o.h/2,0);add2('trim',boxG(.1,o.h,.34),o.x+o.w/2+.03,o.h/2,0);
          // rounded top: a half disc of door and a trim arch laid on the wall above the opening
          const fan=new T.CircleGeometry(o.w/2+.01,16,0,Math.PI);add2('door',fan,o.x,o.h,.145);
          const arch=new T.TorusGeometry(o.w/2+.06,.055,6,16,Math.PI);add2('trim',arch,o.x,o.h,.15);
          add2('door',boxG(o.w,o.h,.1),o.x,o.h/2,-.04);
          for(let k=-1;k<=1;k++)add2('timber',boxG(.035,o.h*.94,.12),o.x+k*o.w*.3,o.h/2,-.0);
          add2('timber',boxG(o.w*.94,.07,.12),o.x,o.h*.35,0);add2('timber',boxG(o.w*.94,.07,.12),o.x,o.h*.72,0);
          add2('knob',new T.SphereGeometry(.045,6,5),o.x+o.w*.34,o.h*.48,.07);
          add2('stone',boxG(o.w+.9,.16,.8),o.x,.08,.5); // doorstep
        }
      }
      // corner posts and the stone plinth
      for(const [key,geo] of ctx){
        geo.applyMatrix4(new T.Matrix4().makeRotationY(s.ry));place(geo,s.px,0,s.pz,0);
        g.push([key,geo]);
      }
    }
    for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]])g.push(['timber',place(boxG(.32,Hb+.1,.32),sx*bw/2,Hb/2,sz*bd/2)]);
    g.push(['stone',place(boxG(bw+.42,plinth+.4,bd+.42,.9),0,(plinth-.4)/2+.2-.0,0)]);
    if(upper){g.push(['timber',place(boxG(bw+.3,.14,.34),0,H,bd/2-.02)]);g.push(['timber',place(boxG(bw+.3,.14,.34),0,H,-bd/2+.02)]);}
    if(style.bay&&withDoor){
      const bx=-bw*.3,bz=.13;
      g.push(['stone',place(boxG(1.9,.62,.8,.9),bx,.31,bz+.36)]);
      g.push(['glass',place(boxG(1.55,1.05,.05),bx,1.32,bz+.74)]);
      for(const sx of [-1,1]){g.push(['glass',place(boxG(.05,1.05,.5),bx+sx*.78,1.32,bz+.42)]);}
      for(const sx of [-1,1])for(const zz of [.12,.74])g.push(['trim',place(boxG(.09,1.2,.09),bx+sx*.8,1.28,bz+zz)]);
      g.push(['trim',place(boxG(1.95,.07,.85),bx,.65,bz+.36)]);g.push(['trim',place(boxG(1.95,.09,.85),bx,1.9,bz+.36)]);
      g.push(['trim',place(boxG(.05,1.05,.05),bx,1.32,bz+.77)]);
      const cap=boxG(2.1,.08,1.0);cap.applyMatrix4(new T.Matrix4().makeRotationX(.14));g.push(['roof',place(cap,bx,2.0,bz+.4)]);
      for(let k=0;k<6;k++)g.push([k%2?'bloomA':'bloomB',place(new T.IcosahedronGeometry(.07,0),bx-.7+k*.28,.72,bz+.76)]);
    }
    if(style.balcony&&withDoor){
      const bxc=bw*.12,bwid=3.4,bdep=1.3,zf=bd/2+.13+bdep;
      g.push(['timber',place(boxG(bwid,.14,bdep+.02),bxc,H-.07,bd/2+.13+bdep/2)]);
      for(let k=0;k<=13;k++)g.push(['trim',place(boxG(.04,.62,.04),bxc-bwid/2+.05+k*(bwid-.1)/13,H+.38,zf-.03)]);
      g.push(['trim',place(boxG(bwid,.06,.08),bxc,H+.72,zf-.03)]);
      for(const sx of [-1,1]){
        g.push(['trim',place(boxG(.08,.06,bdep),bxc+sx*(bwid/2-.05),H+.72,bd/2+.13+bdep/2)]);
        for(let k=0;k<5;k++)g.push(['trim',place(boxG(.04,.62,.04),bxc+sx*(bwid/2-.05),H+.38,bd/2+.2+k*(bdep-.15)/4)]);
        g.push(['timber',place(boxG(.14,H-.14,.14),bxc+sx*(bwid/2-.12),(H-.14)/2,zf-.1)]);
      }
      for(let k=0;k<9;k++)g.push([k%2?'bloomA':'bloomB',place(new T.IcosahedronGeometry(.08,0),bxc-bwid/2+.3+k*(bwid-.6)/8,H+.78,zf+.02)]);
      for(let k=0;k<5;k++)g.push(['leaf',place(new T.IcosahedronGeometry(.12,0),bxc-bwid/2+.4+k*(bwid-.8)/4,H+.74,zf+.02)]);
    }
    // timber frame band under the eaves and gable triangles with a round window
    g.push(['timber',place(boxG(bw+.3,.16,.34),0,Hb+.02,bd/2-.02)]);g.push(['timber',place(boxG(bw+.3,.16,.34),0,Hb+.02,-bd/2+.02)]);
    for(const sx of [-1,1]){
      const sh=new T.Shape();sh.moveTo(-bd/2,0);sh.lineTo(bd/2,0);sh.lineTo(0,R*.9);sh.closePath();
      const tri=new T.ExtrudeGeometry(sh,{depth:.2,bevelEnabled:false});tri.translate(0,0,-.1);
      tri.applyMatrix4(new T.Matrix4().makeRotationY(Math.PI/2));place(tri,sx*bw/2,Hb,0);
      uvFix(tri);g.push(['plaster',tri]);
      if(style.halfTimber)for(const zz of [-1,1]){
        const ph=R*.9*(1-bd*.3/(bd/2))-.06;
        g.push(['timber',place(boxG(.07,ph,.1),sx*(bw/2+.1),Hb+ph/2,zz*bd*.3)]);
        const dl=Math.hypot(bd*.3,R*.5),ang=Math.atan2(bd*.3,R*.5);
        g.push(['timber',place(boxG(.07,dl,.09),sx*(bw/2+.1),Hb+R*.25,zz*bd*.15,0,zz*0+(-zz)*ang)]);
      }
      const ring=new T.TorusGeometry(.28,.05,6,14);ring.applyMatrix4(new T.Matrix4().makeRotationY(Math.PI/2));place(ring,sx*(bw/2+.1),Hb+R*.38,0);g.push(['trim',ring]);
      const gl=new T.CircleGeometry(.26,12);gl.applyMatrix4(new T.Matrix4().makeRotationY(sx*Math.PI/2));place(gl,sx*(bw/2+.1),Hb+R*.38,0);g.push(['glass',gl]);
    }
    // roof: two bowed slopes, a ridge cap and little barge boards
    for(const side of [-1,1])g.push(['roof',slopeG(bw+oh*2,bd/2,Hb,R,oh,side)]);
    g.push(['ridge',place(boxG(bw+oh*2+.05,.12,.2),0,Hb+R+.0,0)]);
    // push the body into the house frame
    const m=new T.Matrix4().compose(new T.Vector3(cx,0,cz),new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)),new T.Vector3(1,1,1));
    for(const [k,geo] of g){geo.applyMatrix4(m);add(k,geo);}
  }
  function aFrame(){
    const Ra=3.5,H0=.3,ad=d,aw=w,zf=ad/2;
    add('stone',place(boxG(aw+.7,.3,ad+.7,.9),0,.15,0));
    for(const side of [-1,1])add('roof',place(slopeG(ad+oh*2,aw/2,H0,Ra,.3,side,.16),0,0,0,Math.PI/2));
    add('ridge',place(boxG(.2,.12,ad+oh*2+.05),0,H0+Ra+.02,0));
    for(const zs of [-1,1]){
      const sh=new T.Shape();sh.moveTo(-aw/2*.97,.3);sh.lineTo(aw/2*.97,.3);sh.lineTo(0,3.45);sh.closePath();
      const tri=new T.ExtrudeGeometry(sh,{depth:.22,bevelEnabled:false});tri.translate(0,0,-.11);uvFix(tri);place(tri,0,0,zs*(zf-.1));add('plaster',tri);
      const z0=zs*(zf+.03);
      const tg=new T.Shape();tg.moveTo(-.62,2.35);tg.lineTo(.62,2.35);tg.lineTo(0,3.12);tg.closePath();
      const gl=new T.ShapeGeometry(tg);if(zs<0)gl.applyMatrix4(new T.Matrix4().makeRotationY(Math.PI));place(gl,0,0,z0+zs*.02);add('glass',gl);
      for(const [x1,y1,x2,y2] of [[-.62,2.35,.62,2.35],[-.62,2.35,0,3.12],[.62,2.35,0,3.12],[0,2.35,0,3.1]]){
        const len=Math.hypot(x2-x1,y2-y1),bm=boxG(.07,len,.08);bm.applyMatrix4(new T.Matrix4().makeRotationZ(-Math.atan2(x2-x1,y2-y1)));place(bm,(x1+x2)/2,(y1+y2)/2,z0+zs*.04);add('timber',bm);
      }
      for(const sx of [-1,1]){
        const wx=sx*1.05;
        add('glass',place(boxG(.7,.8,.05),wx,1.45,z0+zs*.02));
        add('trim',place(boxG(.82,.07,.1),wx,1.88,z0+zs*.03));add('trim',place(boxG(.86,.08,.16),wx,1.02,z0+zs*.06));
        add('trim',place(boxG(.05,.8,.09),wx,1.45,z0+zs*.04));add('trim',place(boxG(.7,.05,.09),wx,1.45,z0+zs*.04));
        for(let k=0;k<5;k++)add(k%2?'bloomA':'bloomB',place(new T.IcosahedronGeometry(.07,0),wx-.28+k*.14,1.0,z0+zs*.14));
      }
      if(zs>0){
        add('door',place(boxG(1.0,1.55,.1),0,1.075,z0+.03));
        const fan=new T.CircleGeometry(.5,16,0,Math.PI);place(fan,0,1.85,z0+.085);add('door',fan);
        const arch=new T.TorusGeometry(.56,.055,6,16,Math.PI);place(arch,0,1.85,z0+.09);add('trim',arch);
        for(const sx of [-1,1])add('trim',place(boxG(.09,1.6,.12),sx*.57,1.1,z0+.07));
        for(let k=-1;k<=1;k++)add('timber',place(boxG(.035,1.45,.12),k*.3,1.075,z0+.1));
        add('knob',place(new T.SphereGeometry(.045,6,5),.34,1.05,z0+.13));
        add('stone',place(boxG(2.4,.16,1.1),0,.08,z0+.65));
      }
    }
    const cx=(style.chimney==='left'?-1:1)*1.15;
    add('stone',place(boxG(.7,4.5,.7,.8),cx,2.25,-.6));add('stone',place(boxG(.88,.16,.88,.8),cx,4.55,-.6));add('timber',place(boxG(.46,.3,.46),cx,4.8,-.6));
  }

  // ---- round hobbit house: a drum of plaster under a turf-green cone roof, a round door, round windows, a stone chimney
  function roundHouse(){
    const Rr=w/2,Wh=2.5,y0=.55,rim=y0+Wh;
    add('stone',place(new T.CylinderGeometry(Rr+.28,Rr+.34,y0,20),0,y0/2,0));
    add('plaster',place(new T.CylinderGeometry(Rr,Rr,Wh,20),0,y0+Wh/2,0));
    for(const yy of [y0+.02,rim-.05])add('timber',place(new T.TorusGeometry(Rr+.03,.09,5,28),0,yy,0,0,Math.PI/2));
    add('roof',place(new T.ConeGeometry(Rr+.8,2.7,20,1,true),0,rim+1.35,0));
    add('ridge',place(new T.SphereGeometry(.2,8,6),0,rim+2.75,0));
    add('timber',place(new T.CylinderGeometry(.04,.04,.7,5),0,rim+3.0,0));
    // round door and step on the +z side
    const dz=Rr+.04,dy=y0+.62;
    add('door',place(new T.CircleGeometry(.62,20),0,dy,dz));
    add('trim',place(new T.TorusGeometry(.66,.07,6,22),0,dy,dz+.01));
    for(const k of [-1,0,1])add('timber',place(boxG(.04,1.15,.04),k*.3,dy,dz+.03));
    add('timber',place(boxG(1.1,.05,.04),0,dy,dz+.03));
    add('knob',place(new T.SphereGeometry(.05,6,5),.32,dy,dz+.06));
    add('stone',place(boxG(1.7,.18,.9,.9),0,.09,dz+.4));
    add('stone',place(boxG(1.3,.12,.6,.9),0,.06,dz+.95));
    // round windows with shutters and flower boxes, set round the drum
    for(const a of [-.95,.95,Math.PI-.7,Math.PI+.7,Math.PI/2*0+Math.PI]){
      const sx=Math.sin(a),sz=Math.cos(a),wy=y0+1.35,wr=.36;
      add('glass',place(new T.CircleGeometry(wr,14),sx*(Rr+.03),wy,sz*(Rr+.03),a));
      add('trim',place(new T.TorusGeometry(wr+.05,.05,6,16),sx*(Rr+.04),wy,sz*(Rr+.04),a));
      add('trim',place(boxG(.04,wr*2,.05),sx*(Rr+.05),wy,sz*(Rr+.05),a));add('trim',place(boxG(wr*2,.04,.05),sx*(Rr+.05),wy,sz*(Rr+.05),a));
      for(const o of [-1,1]){const lx=Math.cos(a)*o*(wr+.3),lz=-Math.sin(a)*o*(wr+.3);add('shutter',place(boxG(.3,.7,.06),sx*(Rr+.06)+lx,wy,sz*(Rr+.06)+lz,a));}
      add('timber',place(boxG(.8,.14,.24),sx*(Rr+.15),wy-wr-.18,sz*(Rr+.15),a));
      for(let k=0;k<4;k++){const o=(k-1.5)*.2;add(k%2?'bloomA':'bloomB',place(new T.IcosahedronGeometry(.07,0),sx*(Rr+.17)+Math.cos(a)*o,wy-wr-.07,sz*(Rr+.17)-Math.sin(a)*o));}
    }
    // a stone chimney through the roof and a ring of flowers along the eave
    add('stone',place(boxG(.62,5.4,.62,.8),1.35,2.7,-.9));add('stone',place(boxG(.8,.16,.8,.8),1.35,5.45,-.9));add('timber',place(boxG(.4,.3,.4),1.35,5.7,-.9));
    for(let k=0;k<18;k++){const a=k/18*Math.PI*2,r=Rr+.62;add(k%2?'leaf':(k%4?'bloomA':'bloomB'),place(new T.IcosahedronGeometry(.11,0),Math.sin(a)*r,rim+.2,Math.cos(a)*r));}
    // lantern by the door
    add('timber',place(boxG(.05,.05,.28),1.05,1.75,Rr+.18));add('glow',place(new T.SphereGeometry(.09,8,6),1.05,1.65,Rr+.3));
  }
  // ---- three storey tower house: a tall plaster shaft, a French window balcony, a round attic window and a pyramid roof
  function towerHouse(){
    const Wt=w,Ht=6.7,y0=.7;
    add('stone',place(boxG(Wt+.5,y0+.3,Wt+.5,.9),0,(y0-.3)/2,0));
    add('plaster',place(boxG(Wt,Ht,Wt),0,y0+Ht/2-.3,0));
    for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]])add('timber',place(boxG(.3,Ht+.1,.3),sx*Wt/2,y0+Ht/2-.3,sz*Wt/2));
    const top=y0+Ht-.3;
    for(const yy of [y0+2.25,y0+4.3,top])add('timber',place(boxG(Wt+.32,.16,Wt+.32),0,yy,0));
    add('roof',place(new T.ConeGeometry((Wt/2)*1.4142+.75,3.1,4,1,true),0,top+1.55,0,Math.PI/4));
    add('ridge',place(new T.SphereGeometry(.18,8,6),0,top+3.2,0));add('timber',place(new T.CylinderGeometry(.04,.04,.9,5),0,top+3.6,0));
    const face=(key,geo,lx,ly,lz,f)=>{place(geo,lx,ly,lz);geo.applyMatrix4(new T.Matrix4().makeRotationY(f));place(geo,Math.sin(f)*Wt/2,0,Math.cos(f)*Wt/2);add(key,geo);};
    const win=(f,lx,ly,ww=.8,hh=1.05,shutters=true)=>{
      face('glass',boxG(ww,hh,.06),lx,ly,.02,f);
      for(const sx of [-1,1])face('trim',boxG(.07,hh+.12,.12),lx+sx*(ww/2+.01),ly,.03,f);
      face('trim',boxG(ww+.2,.08,.14),lx,ly+hh/2+.05,.03,f);face('trim',boxG(ww+.3,.09,.3),lx,ly-hh/2-.04,.08,f);
      face('trim',boxG(.04,hh,.08),lx,ly,.04,f);face('trim',boxG(ww,.04,.08),lx,ly,.04,f);
      if(shutters)for(const sx of [-1,1])face('shutter',boxG(ww*.42,hh+.04,.07),lx+sx*(ww/2+ww*.23),ly,.14,f);
      face('timber',boxG(ww+.1,.18,.2),lx,ly-hh/2-.16,.14,f);
      for(let k=0;k<4;k++)face(k%2?'bloomA':'bloomB',new T.IcosahedronGeometry(.07,0),lx+(k-1.5)*ww*.25,ly-hh/2-.05,.16,f);
    };
    // front door
    const dh=1.75,dw=1.05;
    face('door',boxG(dw,dh,.1),0,y0+dh/2,.04,0);
    face('door',new T.CircleGeometry(dw/2,16,0,Math.PI),0,y0+dh,.1,0);
    face('trim',new T.TorusGeometry(dw/2+.06,.055,6,16,Math.PI),0,y0+dh,.11,0);
    for(const sx of [-1,1])face('trim',boxG(.09,dh,.12),sx*(dw/2+.05),y0+dh/2,.05,0);
    face('knob',new T.SphereGeometry(.045,6,5),dw*.34,y0+dh*.5,.12,0);
    face('stone',boxG(2.2,.16,.9,.9),0,.08,.5,0);
    // windows on every floor and every side
    win(0,-1.3,y0+2.2);win(0,1.3,y0+2.2);                  // first floor, either side of the door
    win(0,-1.35,y0+3.85);win(0,1.35,y0+3.85);              // second floor
    face('glass',new T.CircleGeometry(.4,14),0,y0+5.5,.03,0);face('trim',new T.TorusGeometry(.45,.06,6,16),0,y0+5.5,.05,0);   // round attic window
    for(const f of [Math.PI/2,-Math.PI/2,Math.PI]){win(f,0,y0+1.5);win(f,0,y0+3.2);win(f,0,y0+5.0,.7,.9);}
    // a small balcony in front of the second floor French window
    const by=y0+2.9,bz=Wt/2+.55;
    add('timber',place(boxG(2.4,.14,1.1),0,by-.4,bz));
    for(let k=0;k<=9;k++)add('trim',place(boxG(.04,.62,.04),-1.15+k*.255,by,bz+.5));
    add('trim',place(boxG(2.4,.06,.08),0,by+.32,bz+.52));
    for(const sx of [-1,1]){add('trim',place(boxG(.08,.06,1.1),sx*1.18,by+.32,bz));add('timber',place(boxG(.12,.9,.12),sx*1.15,by-.8,bz+.45));}
    for(let k=0;k<7;k++)add(k%2?'bloomA':'bloomB',place(new T.IcosahedronGeometry(.08,0),-1.0+k*.33,by+.4,bz+.5));
    for(const sx of [-1,1]){add('glow',place(new T.SphereGeometry(.09,8,6),sx*.95,y0+1.6,Wt/2+.28));add('timber',place(boxG(.05,.05,.28),sx*.95,y0+1.7,Wt/2+.15));}
  }
  function uvFix(geo){const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*1.5,uv.getY(i)*1.5);}
  if(style.aframe)aFrame();else if(style.round)roundHouse();else if(style.tower)towerHouse();else body(w,d,0,0,0,true,Hm);
  if(style.wing&&!style.aframe&&!custom){
    const ww=style.wing,wing=ww.w,wd=ww.d;
    // cross gable: ridge pointing to the front, set against the main front wall
    body(wd+1.1,wing+.4,ww.side*(w/2-wing/2-.2-.07),d/2+(wd+1.1)/2-1.1,-Math.PI/2,false);
  }
  // chimney (stone) against a gable end, rising through the roof
  if(!style.aframe&&!custom){
    const cxp=(style.chimney==='left'?-1:1)*(w/2-.1),h=Rmain+Hm+.9;
    add('stone',place(boxG(.62,h,.62,.8),cxp+(style.chimney==='left'?-.18:.18),h/2,-.2));
    add('stone',place(boxG(.78,.16,.78,.8),cxp+(style.chimney==='left'?-.18:.18),h+.08,-.2));
    add('timber',place(boxG(.4,.3,.4),cxp+(style.chimney==='left'?-.18:.18),h+.26,-.2));
  }
  // lean-to porch roof over the door, two posts
  if(style.porch&&!style.aframe&&!custom&&style.floors!==2&&!style.longPorch){
    const px=w*.12;
    const lean=slopeG(2.5,.9,2.0,.5,.25,1);lean.translate(px,0,d/2+.05);
    add('roof',lean);
    for(const sx of [-1,1])add('timber',place(boxG(.14,2.1,.14),px+sx*1.0,1.05,d/2+1.0));
    add('timber',place(boxG(2.3,.14,.18),px,2.14,d/2+1.0));
    add('timber',place(boxG(2.5,.1,.1),px,2.25,d/2+1.0));
  }
  // long farmhouse porch across the whole front
  if(style.longPorch&&!custom){
    const lean=slopeG(w+.4,.95,2.05,.5,.25,1);lean.translate(0,0,d/2+.05);add('roof',lean);
    for(const px of [-w/2+.25,-w/6,w/6,w/2-.25])add('timber',place(boxG(.14,2.15,.14),px,1.07,d/2+1.05));
    add('timber',place(boxG(w+.1,.14,.18),0,2.2,d/2+1.05));
    add('stone',place(boxG(w-.2,.14,1.5,.9),0,.07,d/2+.85));
    for(let k=0;k<6;k++)add(k%2?'bloomA':'bloomB',place(new T.IcosahedronGeometry(.08,0),-w/2+.8+k*(w-1.6)/5,.28,d/2+1.65));
  }
  if(style.twinChimney&&!custom){
    const cxp=(style.chimney==='left'?1:-1)*(w/2-.1),h=Rmain+Hm+.9;
    add('stone',place(boxG(.62,h,.62,.8),cxp+(style.chimney==='left'?.18:-.18),h/2,-.2));add('stone',place(boxG(.78,.16,.78,.8),cxp+(style.chimney==='left'?.18:-.18),h+.08,-.2));add('timber',place(boxG(.4,.3,.4),cxp+(style.chimney==='left'?.18:-.18),h+.26,-.2));
  }
  // bakehouse: a domed brick oven with a tall chimney, a hanging sign and crates of loaves by the door
  if(style.bakery){
    const ox=w/2+1.2,oz=-.3;
    add('stone',place(boxG(2.3,.55,2.3,.9),ox,.27,oz));
    add('stone',place(new T.SphereGeometry(1.1,14,8,0,Math.PI*2,0,Math.PI/2),ox,.55,oz));
    add('timber',place(boxG(.9,.7,.1),ox,.62,oz+1.07));add('glow',place(new T.SphereGeometry(.22,8,6),ox,.62,oz+1.1));
    add('stone',place(boxG(.5,3.4,.5,.8),ox,1.7,oz-.8));add('stone',place(boxG(.66,.14,.66,.8),ox,3.45,oz-.8));
    add('timber',place(boxG(.06,.06,1.1),-w/2+.45,2.45,d/2+.55));add('timber',place(boxG(.04,.4,.04),-w/2+.45,2.25,d/2+1.05));
    add('door',place(boxG(.8,.5,.06),-w/2+.45,1.9,d/2+1.05));add('bloomB',place(new T.IcosahedronGeometry(.1,0),-w/2+.45,1.9,d/2+1.09));
    for(const [cx,cz] of [[w*.12+2.3,d/2+.6],[w*.12+2.9,d/2+.95]]){add('timber',place(boxG(.7,.35,.5),cx,.18,cz));for(let k=0;k<4;k++)add('bloomB',place(new T.IcosahedronGeometry(.11,0),cx-.25+k*.17,.42,cz));}
  }
  // turret: a round tower with a pointed roof tucked on the back corner
  if(style.turret){
    const {x,z}=style.turret,tr=1.0,th=Hm+1.3;
    add('plaster',place(new T.CylinderGeometry(tr,tr,th,10),x,th/2,z));
    add('stone',place(new T.CylinderGeometry(tr+.1,tr+.1,.8,10),x,.4-.15,z));
    add('roof',place(new T.ConeGeometry(tr+.5,1.9,10),x,th+.95-.05,z));
    add('trim',place(new T.TorusGeometry(tr+.02,.06,5,12),x,th-.05,z,0,Math.PI/2));
    const win=new T.CircleGeometry(.24,10);place(win,x+(x<0?-.0:0),th*.55,z+tr+.01);add('glass',win);
    add('trim',place(new T.TorusGeometry(.24,.05,5,10),x,th*.55,z+tr+.01));
  }
  // flower-topped eaves, like the thatched cottages in the pictures
  if(style.roofFlowers){
    const roofY=(t,Hh,Rr)=>Hh-.12+(Rr+.12)*t-.22*Math.sin(Math.PI*t)*.55+.24*Math.pow(1-t,5);
    if(style.aframe){
      for(let k=0;k<9;k++){const zz=-d/2+.3+k*(d-.6)/8;for(const sx of [-1,1]){const x=sx*(w/2*.93);
        add('leaf',place(new T.IcosahedronGeometry(.13,0),x,.78,zz));add(k%2?'bloomA':'bloomB',place(new T.IcosahedronGeometry(.085,0),x,.9,zz+.05));}}
    }else{
      for(const side of [-1,1]){
        const zz=side*(d/2+oh)*.9,y=roofY(.1,Hm,Rmain);
        for(let x=-w/2-.1,k=0;x<=w/2+.1;x+=.46,k++){
          add('leaf',place(new T.IcosahedronGeometry(.13,0),x,y+.07,zz));
          add(k%2?'bloomA':'bloomB',place(new T.IcosahedronGeometry(.085,0),x+.04,y+.2,zz+.03));
          if(k%3===0)add(k%2?'bloomB':'bloomA',place(new T.IcosahedronGeometry(.07,0),x-.1,y+.16,zz-.05));
        }
      }
    }
  }
  // lanterns by the door, a mailbox on the path
  if(!style.aframe&&!custom){
    const dx=w*.12+.78;
    add('timber',place(boxG(.05,.05,.28),dx,1.55,d/2+.26));
    add('glow',place(new T.SphereGeometry(.09,8,6),dx,1.45,d/2+.38));
  }
  {
    const mx=(style.aframe?1.9:w*.12+1.9),mz=d/2+2.6;
    add('timber',place(boxG(.08,.9,.08),mx,.45,mz));
    add('door',place(boxG(.3,.2,.46),mx,.98,mz));
  }
  // climbing vines and mushrooms
  if(style.vines&&!style.aframe&&!custom)for(let k=0;k<26;k++){
    const side=rnd(seed*9+k,20)<.5?-1:1,y=.5+rnd(seed*9+k,21)*Hm*.9;
    const zz=d/2+.17,xx=side*(w/2-.1-rnd(seed*9+k,22)*1.1);
    add('vine',place(new T.IcosahedronGeometry(.07+rnd(k,23)*.06,0),xx,y,zz));
    if(k%5===0)add('bloomA',place(new T.IcosahedronGeometry(.07,0),xx+.07,y+.05,zz+.07));
  }
  if(style.mushrooms)for(const [mx,mz,s] of [[-w/2-.5,d/2+.5,1],[w/2+.45,d/2+.2,.8],[-w/2-.2,-d/2+.8,.7]]){
    add('trim',place(new T.CylinderGeometry(.08*s,.1*s,.3*s,6),mx,.15*s,mz));
    add('capR',place(new T.SphereGeometry(.28*s,8,5,0,Math.PI*2,0,Math.PI/2),mx,.3*s,mz));
  }
  // materials
  const std=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.9,...extra});
  const mats={
    plaster:std(new T.Color(style.plaster).multiplyScalar(1.12),{map:tx.plaster,emissive:style.plaster,emissiveIntensity:.08}),roof:std(style.roof,{map:tx.shingle,side:T.DoubleSide}),ridge:std(new T.Color(style.roof).multiplyScalar(.8)),
    timber:std(style.timber,{map:tx.wood}),trim:std('#fff8ec'),stone:std('#b9b1a2',{map:tx.stone}),door:std(style.door,{map:tx.wood}),
    glass:std('#bfe3f5',{transparent:true,opacity:.6,roughness:.15,side:T.DoubleSide,emissive:'#ffdc9a',emissiveIntensity:.2}),shutter:std(style.shutter),knob:std('#f0c75a'),
    bloomA:std(style.flowers[0],{emissive:style.flowers[0],emissiveIntensity:.12}),bloomB:std(style.flowers[1],{emissive:style.flowers[1],emissiveIntensity:.1}),
    awning:std('#ffffff',{map:style.awning?awningTex(style.awning):null,side:T.DoubleSide}),glow:std('#fff2c4',{emissive:'#ffd98a',emissiveIntensity:1}),
    leaf:std('#6fa656'),vine:std('#5f9a4e'),capR:std('#d9506a')
  };
  const group=new T.Group();group.name='House: '+style.name;
  for(const [key,geos] of Object.entries(lists)){
    const clean=geos.map(g=>{const c=g.index?g.toNonIndexed():g;if(!c.attributes.uv){const u=new Float32Array(c.attributes.position.count*2);c.setAttribute('uv',new T.BufferAttribute(u,2));}for(const a of Object.keys(c.attributes))if(!['position','normal','uv'].includes(a))c.deleteAttribute(a);return c;});
    const merged=mergeGeometries(clean,false);if(!merged)continue;
    const mesh=new T.Mesh(merged,mats[key]);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  }
  return group;
}
