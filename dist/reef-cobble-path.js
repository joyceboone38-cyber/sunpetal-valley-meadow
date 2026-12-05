import * as T from './vendor/three.module.min.js';

// Layered storybook path: dirt bed (shader) + flagstones + edge stones + moss + pebbles + flower borders.
// Everything is instanced so the whole path costs a handful of draw calls.
function rng(seed){let s=seed>>>0;return()=>((s=Math.imul(s^s>>>15,2246822519)+1013904223>>>0)/4294967296);}

function pathFrames(points,step){
  const out=[];
  for(let i=0;i<points.length-1;i++){
    const [ax,az]=points[i],[bx,bz]=points[i+1];
    const len=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/len,dz=(bz-az)/len;
    for(let d=(i?step*.5:0);d<len;d+=step)out.push({x:ax+dx*d,z:az+dz*d,tx:dx,tz:dz});
  }
  return out;
}

export function buildCobblePath(parent,{stones=true,lane,doors=[],roads=[],laneHalf=1.05,avoid=()=>false,seed=11,heightAt=()=>0}){
  const rand=rng(seed);
  const root=new T.Group();root.name='Layered cobble path';parent.add(root);
  const stoneGeo=new T.SphereGeometry(1,9,5);stoneGeo.scale(1,.2,1);
  const mat=new T.MeshStandardMaterial({roughness:.7,metalness:0,flatShading:false});
  const flag=[],edge=[],moss=[],pebble=[],bloom=[],leaf=[];
  const stone=['#cdbf a8','#c4b69f','#d6c6b0','#bfb29d','#d0bca4','#d8c9bc'].map(v=>v.replace(' ',''));
  const place=(list,x,z,sx,sz,yaw,y,color)=>list.push({x,z,sx,sz,yaw,y,color});

  function lay(points,half,stepAlong){
    for(const f of pathFrames(points,stepAlong)){
      const nx=-f.tz,nz=f.tx;
      // flagstones: staggered rows across the path, irregular size, never a perfect grid
      const rows=Math.max(2,Math.round(half*2/.62));
      for(let r=0;r<rows;r++){
        const across=-half+.34+r*(2*half-.68)/(rows-1)+(rand()-.5)*.1;
        const along=(r%2?.3:0)+(rand()-.5)*.14;
        const x=f.x+nx*across+f.tx*along,z=f.z+nz*across+f.tz*along;
        if(avoid(x,z))continue;
        const s=.27+rand()*.1;
        place(flag,x,z,s*(1+rand()*.35),s*(.9+rand()*.3),rand()*Math.PI,-.06,stone[(rand()*stone.length)|0]);
      }
      // edge stones: chunkier, set into the dirt, a little uneven
      for(const side of [-1,1]){
        const across=side*(half+.12+(rand()-.5)*.12);
        const x=f.x+nx*across+f.tx*(rand()-.5)*.3,z=f.z+nz*across+f.tz*(rand()-.5)*.3;
        if(avoid(x,z))continue;
        const s=.17+rand()*.08;
        place(edge,x,z,s*1.25,s,rand()*Math.PI,-.08,['#bdb3a2','#c9bba6','#b5ab9c'][(rand()*3)|0]);
        // moss tucked against the edge stones
        if(rand()<.7)place(moss,x+nx*side*.22,z+nz*side*.22,.1+rand()*.1,.07+rand()*.07,rand()*Math.PI,.004,['#7fa95a','#8bb561','#6f9a52'][(rand()*3)|0]);
        // pebbles and tiny flowers just outside, like a builder's scatter pass
        if(rand()<.55)place(pebble,x+nx*side*(.55+rand()*.5),z+nz*side*(.55+rand()*.5),.05+rand()*.04,.05+rand()*.04,rand()*6,-.05,['#e6dccb','#cfc5b5','#e8d3cf'][(rand()*3)|0]);
        if(rand()<.4){
          const bx=x+nx*side*(.55+rand()*.8),bz=z+nz*side*(.55+rand()*.8);
          place(leaf,bx,bz,.11+rand()*.07,.11+rand()*.06,rand()*6,.02,['#6fa14e','#86b85a','#5f9447'][(rand()*3)|0]);
          const tone=['#ff9fc4','#ffd36e','#c9a6ff','#fff2f6','#ff8fa8'][(rand()*5)|0];
          for(let k=0;k<3;k++)place(bloom,bx+(rand()-.5)*.26,bz+(rand()-.5)*.26,.06+rand()*.03,.06+rand()*.03,rand()*6,.1+rand()*.05,tone);
        }
      }
    }
  }
  lay(lane,laneHalf,.62);
  for(const r of roads)lay(r.pts,r.half||1.4,.62);
  for(const d of doors)lay(d,.5,.62);

  function mesh(list,geo,material,scaleY){
    if(!list.length)return;
    const m=new T.InstancedMesh(geo,material,list.length);
    const o=new T.Object3D(),c=new T.Color();
    list.forEach((it,i)=>{
      o.position.set(it.x,heightAt(it.x,it.z)+it.y,it.z);o.rotation.set(0,it.yaw,0);o.scale.set(it.sx,scaleY??1,it.sz);o.updateMatrix();
      m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.set(it.color));
    });
    m.receiveShadow=true;root.add(m);
  }
  if(stones){mesh(flag,stoneGeo,mat,.55);mesh(edge,stoneGeo,mat,.8);}
  mesh(moss,stoneGeo,new T.MeshStandardMaterial({roughness:.95}),.35);
  mesh(pebble,stoneGeo,mat,.5);
  const petal=new T.IcosahedronGeometry(1,0);
  mesh(leaf,stoneGeo,new T.MeshStandardMaterial({roughness:.9}),1.2);
  mesh(bloom,petal,new T.MeshStandardMaterial({roughness:.5,emissive:'#ffb7d6',emissiveIntensity:.15}),.09);
  return root;
}
