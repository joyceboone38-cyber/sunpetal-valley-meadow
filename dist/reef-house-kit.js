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
  {name:'Sage cottage',w:5.6,d:4.4,plaster:'#f3e8d0',roof:'#6f9d58',timber:'#8a5a3c',shutter:'#7fae6d',door:'#8d5b3a',flowers:['#ff9fc4','#fff2f6'],chimney:'left',porch:true,vines:true,wing:null,seed:1},
  {name:'Rose mushroom',w:5.2,d:4.6,plaster:'#f8e6e0',roof:'#d0607b',timber:'#9a6652',shutter:'#e88fa5',door:'#b0626b',flowers:['#ffd36e','#ffffff'],chimney:'right',porch:true,vines:false,wing:{side:1,w:2.6,d:2.6},mushrooms:true,seed:2},
  {name:'Lilac cottage',w:5.6,d:4.4,plaster:'#f0e6f4',roof:'#8e62b4',timber:'#7d5a70',shutter:'#b898d8',door:'#7a5aa0',flowers:['#c9a6ff','#ffffff'],chimney:'left',porch:true,vines:true,turret:{x:-3.0,z:-.6},seed:3},
  {name:'Butter house',w:6.0,d:4.4,plaster:'#fbf0cc',roof:'#cc8c4e',timber:'#8f6040',shutter:'#5b97b8',door:'#4f7f9c',flowers:['#ff8fa8','#ffd36e'],chimney:'right',porch:true,vines:false,wing:{side:-1,w:2.4,d:2.4},seed:4},
  {name:'Sky cottage',w:5.4,d:4.4,plaster:'#e4f0f6',roof:'#5483b2',timber:'#7a6048',shutter:'#f3c56f',door:'#c98a4a',flowers:['#ffffff','#c9e6ff'],chimney:'left',porch:true,vines:true,mushrooms:true,seed:5},
  {name:'Mint house',w:5.8,d:4.6,plaster:'#e6f4e6',roof:'#da9460',timber:'#86644a',shutter:'#6eaaa2',door:'#58908a',flowers:['#ff9fc4','#ffd36e'],chimney:'right',porch:true,vines:true,turret:{x:3.1,z:-.5},seed:6}
];

export function buildHouse(style){
  const tx=getTextures(),H=2.35,plinth=.4,seed=style.seed;
  const lists={};const add=(key,g)=>{(lists[key]||(lists[key]=[])).push(g);};
  const {w,d}=style;
  const oh=.42,Rmain=d/2*.82;
  // --- one body (walls, gable, roof) in its own frame: ridge along x, front is +z ---
  function body(bw,bd,cx,cz,ry,withDoor){
    const g=[];const wallBoxes=(len,openings,thickness=.26)=>{
      // columns and strips around openings along a wall of length len, centred; y from 0 to H
      let cursor=-len/2;const list=[...openings].sort((a,b)=>a.x-b.x);
      for(const o of list){
        const x0=o.x-o.w/2,x1=o.x+o.w/2;
        if(x0>cursor+.001)add2('plaster',boxG(x0-cursor,H,thickness),(cursor+x0)/2,H/2,0);
        if(o.y0>0)add2('plaster',boxG(o.w,o.y0,thickness),o.x,o.y0/2,0);
        add2('plaster',boxG(o.w,H-(o.y0+o.h),thickness),o.x,(o.y0+o.h+H)/2,0);
        cursor=x1;
      }
      if(len/2>cursor+.001)add2('plaster',boxG(len/2-cursor,H,thickness),(cursor+len/2)/2,H/2,0);
    };
    let ctx=null;const add2=(key,geo,x,y,z)=>{place(geo,x,y,z);ctx.push([key,geo]);};
    const R=bd/2*.82;
    const sides=[
      {len:bw,px:0,pz:bd/2,ry:0,front:true},{len:bw,px:0,pz:-bd/2,ry:Math.PI,front:false},
      {len:bd,px:bw/2,pz:0,ry:Math.PI/2,front:false,end:true},{len:bd,px:-bw/2,pz:0,ry:-Math.PI/2,front:false,end:true}
    ];
    for(const s of sides){
      ctx=[];
      const ops=[];
      if(s.front&&withDoor){ops.push({x:bw*.12,w:1.0,y0:0,h:1.85,kind:'door'});ops.push({x:-bw*.3,w:.95,y0:.8,h:1.0,kind:'win'});if(bw>5.7)ops.push({x:bw*.38,w:.8,y0:.8,h:1.0,kind:'win'});}
      else if(s.front)ops.push({x:0,w:1.0,y0:.8,h:1.0,kind:'win'});
      else if(!s.end)ops.push({x:-bw*.22,w:.9,y0:.8,h:1.0,kind:'win'},{x:bw*.22,w:.9,y0:.8,h:1.0,kind:'win'});
      else ops.push({x:0,w:.8,y0:.8,h:1.0,kind:'win'});
      wallBoxes(s.len,ops);
      // furniture of the openings
      for(const o of ops){
        if(o.kind==='win'){
          const cy=o.y0+o.h/2;
          for(const sx of [-1,1])add2('trim',boxG(.07,o.h+.12,.34),o.x+sx*(o.w/2+.01),cy,0);
          add2('trim',boxG(o.w+.2,.08,.34),o.x,o.y0+o.h+.04,0);
          add2('trim',boxG(o.w+.3,.09,.46),o.x,o.y0-.02,.06);
          add2('glass',boxG(o.w,o.h,.05),o.x,cy,0);
          add2('trim',boxG(.04,o.h,.07),o.x,cy,0);add2('trim',boxG(o.w,.04,.07),o.x,cy,0);
          if(s.front||!s.end){
            for(const sx of [-1,1])add2('shutter',boxG(o.w*.42,o.h+.04,.07),o.x+sx*(o.w/2+o.w*.23),cy,.17);
            add2('timber',boxG(o.w+.1,.2,.2),o.x,o.y0-.2,.2);
            for(let k=0;k<5;k++){const gx=o.x+(k-2)*o.w*.22;add2(k%2?'bloomA':'bloomB',new T.IcosahedronGeometry(.075+rnd(k+o.x,11)*.03,0),gx,o.y0-.04+rnd(k,12)*.04,.2);}
            for(let k=0;k<3;k++)add2('leaf',new T.IcosahedronGeometry(.11,0),o.x+(k-1)*o.w*.3,o.y0-.14,.2);
          }
        }else{
          add2('trim',boxG(.1,o.h+.1,.34),o.x-o.w/2-.03,o.h/2,0);add2('trim',boxG(.1,o.h+.1,.34),o.x+o.w/2+.03,o.h/2,0);
          add2('trim',boxG(o.w+.3,.12,.36),o.x,o.h+.06,0);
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
    for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]])g.push(['timber',place(boxG(.32,H+.1,.32),sx*bw/2,H/2,sz*bd/2)]);
    g.push(['stone',place(boxG(bw+.42,plinth+.4,bd+.42,.9),0,(plinth-.4)/2+.2-.0,0)]);
    // timber frame band under the eaves and gable triangles with a round window
    g.push(['timber',place(boxG(bw+.3,.16,.34),0,H+.02,bd/2-.02)]);g.push(['timber',place(boxG(bw+.3,.16,.34),0,H+.02,-bd/2+.02)]);
    for(const sx of [-1,1]){
      const sh=new T.Shape();sh.moveTo(-bd/2,0);sh.lineTo(bd/2,0);sh.lineTo(0,R*.9);sh.closePath();
      const tri=new T.ExtrudeGeometry(sh,{depth:.2,bevelEnabled:false});tri.translate(0,0,-.1);
      tri.applyMatrix4(new T.Matrix4().makeRotationY(Math.PI/2));place(tri,sx*bw/2,H,0);
      uvFix(tri);g.push(['plaster',tri]);
      const ring=new T.TorusGeometry(.28,.05,6,14);ring.applyMatrix4(new T.Matrix4().makeRotationY(Math.PI/2));place(ring,sx*(bw/2+.1),H+R*.38,0);g.push(['trim',ring]);
      const gl=new T.CircleGeometry(.26,12);gl.applyMatrix4(new T.Matrix4().makeRotationY(sx*Math.PI/2));place(gl,sx*(bw/2+.1),H+R*.38,0);g.push(['glass',gl]);
    }
    // roof: two bowed slopes, a ridge cap and little barge boards
    for(const side of [-1,1])g.push(['roof',slopeG(bw+oh*2,bd/2,H,R,oh,side)]);
    g.push(['ridge',place(boxG(bw+oh*2+.05,.12,.2),0,H+R+.0,0)]);
    // push the body into the house frame
    const m=new T.Matrix4().compose(new T.Vector3(cx,0,cz),new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)),new T.Vector3(1,1,1));
    for(const [k,geo] of g){geo.applyMatrix4(m);add(k,geo);}
  }
  function uvFix(geo){const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*1.5,uv.getY(i)*1.5);}
  body(w,d,0,0,0,true);
  if(style.wing){
    const ww=style.wing,wing=ww.w,wd=ww.d;
    // cross gable: ridge pointing to the front, set against the main front wall
    body(wd+1.1,wing+.4,ww.side*(w/2-wing/2-.2-.07),d/2+(wd+1.1)/2-1.1,-Math.PI/2,false);
  }
  // chimney (stone) against a gable end, rising through the roof
  {
    const cxp=(style.chimney==='left'?-1:1)*(w/2-.1),h=Rmain+H+.9;
    add('stone',place(boxG(.62,h,.62,.8),cxp+(style.chimney==='left'?-.18:.18),h/2,-.2));
    add('stone',place(boxG(.78,.16,.78,.8),cxp+(style.chimney==='left'?-.18:.18),h+.08,-.2));
    add('timber',place(boxG(.4,.3,.4),cxp+(style.chimney==='left'?-.18:.18),h+.26,-.2));
  }
  // lean-to porch roof over the door, two posts
  if(style.porch){
    const px=w*.12;
    const lean=slopeG(2.5,.9,2.0,.5,.25,1);lean.translate(px,0,d/2+.05);
    add('roof',lean);
    for(const sx of [-1,1])add('timber',place(boxG(.14,2.1,.14),px+sx*1.0,1.05,d/2+1.0));
    add('timber',place(boxG(2.3,.14,.18),px,2.14,d/2+1.0));
    add('timber',place(boxG(2.5,.1,.1),px,2.25,d/2+1.0));
  }
  // turret: a round tower with a pointed roof tucked on the back corner
  if(style.turret){
    const {x,z}=style.turret,tr=1.0,th=H+1.3;
    add('plaster',place(new T.CylinderGeometry(tr,tr,th,10),x,th/2,z));
    add('stone',place(new T.CylinderGeometry(tr+.1,tr+.1,.8,10),x,.4-.15,z));
    add('roof',place(new T.ConeGeometry(tr+.5,1.9,10),x,th+.95-.05,z));
    add('trim',place(new T.TorusGeometry(tr+.02,.06,5,12),x,th-.05,z,0,Math.PI/2));
    const win=new T.CircleGeometry(.24,10);place(win,x+(x<0?-.0:0),th*.55,z+tr+.01);add('glass',win);
    add('trim',place(new T.TorusGeometry(.24,.05,5,10),x,th*.55,z+tr+.01));
  }
  // climbing vines and mushrooms
  if(style.vines)for(let k=0;k<26;k++){
    const side=rnd(seed*9+k,20)<.5?-1:1,y=.5+rnd(seed*9+k,21)*H*.9;
    const zz=d/2+.17,xx=side*(w/2-.1-rnd(seed*9+k,22)*1.1);
    add('vine',place(new T.IcosahedronGeometry(.1+rnd(k,23)*.09,0),xx,y,zz));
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
    glass:std('#bfe3f5',{transparent:true,opacity:.6,roughness:.15,side:T.DoubleSide}),shutter:std(style.shutter),knob:std('#f0c75a'),
    bloomA:std(style.flowers[0],{emissive:style.flowers[0],emissiveIntensity:.12}),bloomB:std(style.flowers[1],{emissive:style.flowers[1],emissiveIntensity:.1}),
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
