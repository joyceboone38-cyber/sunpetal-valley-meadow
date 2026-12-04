// Distance levels of detail for scattered nature. Near the player trees keep their full model; farther away each tree
// becomes a tiny proxy (about 100 triangles) in the same colours, and distant grass is simply not drawn.
// All instance matrices stay in one array, so a refresh is a single pass over a few thousand entries.
import * as T from './vendor/three.module.min.js';

function leafColor(material){
  try{
    const img=material.map?.image;if(!img)return material.color?.clone()||new T.Color('#4a8a3c');
    const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');g.drawImage(img,0,0,16,16);
    const d=g.getImageData(0,0,16,16).data;let r=0,gg=0,b=0,n=0;
    for(let i=0;i<d.length;i+=4){if(d[i+3]>40&&d[i+1]>d[i]*1.02&&d[i+1]>d[i+2]*1.02){r+=d[i];gg+=d[i+1];b+=d[i+2];n++;}}
    if(!n)return new T.Color('#4a8a3c');
    return new T.Color(r/n/255,gg/n/255,b/n/255).convertSRGBToLinear();
  }catch(err){return new T.Color('#4a8a3c');}
}

// A few primitives merged into one coloured, non-indexed geometry.
function merge(parts){
  const pos=[],nor=[],col=[];
  for(const {geo,color,matrix} of parts){
    const g=geo.index?geo.toNonIndexed():geo.clone();g.applyMatrix4(matrix);g.computeVertexNormals();
    const p=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));col.push(color.r,color.g,color.b);}
  }
  const out=new T.BufferGeometry();
  out.setAttribute('position',new T.Float32BufferAttribute(pos,3));out.setAttribute('normal',new T.Float32BufferAttribute(nor,3));out.setAttribute('color',new T.Float32BufferAttribute(col,3));
  return out;
}

export function proxyTree(name,box,material){
  const w=Math.max(box.max.x-box.min.x,box.max.z-box.min.z),h=box.max.y-box.min.y;
  const leaf=leafColor(material).lerp(new T.Color('#7fae5c').convertSRGBToLinear(),.6),bark=new T.Color('#6b4a35').convertSRGBToLinear();
  const m=new T.Matrix4(),parts=[];
  const at=(x,y,z,sx=1,sy=1,sz=1)=>m.clone().makeScale(sx,sy,sz).setPosition(x,y,z);
  const shade=k=>leaf.clone().multiplyScalar(k);
  if(name.startsWith('Pine')){
    parts.push({geo:new T.CylinderGeometry(w*.05,w*.07,h*.2,5),color:bark,matrix:at(0,h*.1,0)});
    [[.18,.4,.55],[.4,.35,.42],[.6,.3,.3]].forEach(([y,hh,rr],i)=>parts.push({geo:new T.ConeGeometry(w*rr,h*hh*1.25,7),color:shade(1-i*.06),matrix:at(0,h*(y+hh*.5),0)}));
  }else{
    parts.push({geo:new T.CylinderGeometry(w*.04,w*.07,h*.55,5),color:bark,matrix:at(0,h*.27,0)});
    [[0,.66,0,.3],[-.2,.55,.1,.22],[.2,.58,-.1,.22],[.05,.8,.05,.22]].forEach(([x,y,z,r],i)=>parts.push({geo:new T.IcosahedronGeometry(w*r*1.5,0),color:shade(1-i*.05),matrix:at(x*w,y*h,z*w,1,.85,1)}));
  }
  return merge(parts);
}

export function createLod(){
  const sets=[];let lastX=1e9,lastZ=1e9,lastT=-9;
  return {
    // meshes: the full detail InstancedMeshes (one per sub-mesh), mats: Float32Array of 16 floats per instance.
    addTree({name,meshes,mats,box,parent,range=58}){
      const n=mats.length/16,proxyGeo=proxyTree(name,box,meshes[0].material);
      const lo=new T.InstancedMesh(proxyGeo,new T.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true}),n);
      lo.name=name+' (far)';lo.frustumCulled=false;lo.count=0;parent.add(lo);
      sets.push({kind:'tree',meshes,lo,mats,n,range2:range*range});
    },
    addCull({meshes,mats,parent,range=85}){
      sets.push({kind:'cull',meshes,mats,n:mats.length/16,range2:range*range});
    },
    update(x,z,time){
      if(Math.hypot(x-lastX,z-lastZ)<4&&time-lastT<2)return;
      lastX=x;lastZ=z;lastT=time;
      for(const s of sets){
        let hi=0,lo=0;const {mats,n,range2}=s;
        const loArr=s.lo?.instanceMatrix.array;
        for(let i=0;i<n;i++){
          const o=i*16,dx=mats[o+12]-x,dz=mats[o+14]-z,d2=dx*dx+dz*dz;
          if(d2<range2){for(const m of s.meshes)m.instanceMatrix.array.set(mats.subarray(o,o+16),hi*16);hi++;}
          else if(s.kind==='tree'){loArr.set(mats.subarray(o,o+16),lo*16);lo++;}
        }
        for(const m of s.meshes){m.count=hi;m.instanceMatrix.needsUpdate=true;}
        if(s.lo){s.lo.count=lo;s.lo.instanceMatrix.needsUpdate=true;}
      }
    }
  };
}
