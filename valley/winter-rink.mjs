import * as T from './vendor/three.module.min.js';
import {FESTIVAL_POND as P,onFestivalPond} from './world-terrain.js';

export const rinkEntry=Object.freeze({x:P.x,z:P.z+P.rz+1.9});
export const onRink=onFestivalPond;
export const nearRinkEntry=(x,z)=>Math.hypot(x-rinkEntry.x,z-rinkEntry.z)<3.6;
export const rinkArrival=Object.freeze({x:P.x,z:P.z+P.rz*.86});
const lights=[[-11.8,-7],[-11.9,7],[11.9,-7],[11.8,7],[-5.4,20.7],[5.4,20.7],[-5.9,-21.7],[5.9,-21.7],[10.1,-16]];
export const rinkFixtures=[...lights.map(([x,z])=>[P.x+x,P.z+z,.3]),[P.x+14.3,P.z+17.8,2.3]];
export const iceAcceleration=(input,braking)=>braking?11.5:input?2.7:.56;
const tau=Math.PI*2;

export function makeFestivalRink(scene,frame,floorAt){
 const root=new T.Group();root.name='Lantern Ice Rink';root.position.set(frame.x+P.x,0,frame.z+P.z);scene.add(root);
 const floor=(x,z)=>floorAt(root.position.x+x,root.position.z+z);
 const shader=new T.ShaderMaterial({
  uniforms:{night:{value:0},lights:{value:lights.slice(0,8).map(([x,z])=>new T.Vector2(x*.87,z*.88))}},
  side:T.DoubleSide,
  vertexShader:`varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float night;uniform vec2 lights[8];varying vec2 p;
    void main(){vec2 q=p/vec2(11.,22.);float r=length(q);float rib=sin(13.*q.x+18.*q.y+1.8*sin(q.y*8.));
    vec3 base=mix(vec3(.21,.55,.72),vec3(.65,.85,.93),smoothstep(.06,1.06,r));base+=.024*rib;
    vec3 dark=mix(vec3(.085,.174,.34),vec3(.23,.39,.58),smoothstep(.05,1.,r));
    vec3 light=vec3(0.);for(int i=0;i<8;i++){vec2 d=(p-lights[i])*vec2(.93,.56);float g=max(0.,1.-length(d)*.36);light+=vec3(.68,.33,.085)*g*g;}
    base=mix(base,dark+light,night);gl_FragColor=vec4(base,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
 });
 const rings=(rows,material,name)=>{const pos=[],idx=[],N=80;
 for(const row of rows)for(let i=0;i<N;i++){let a=tau*i/N;let x=Math.cos(a)*P.rx*row[0],z=Math.sin(a)*P.rz*row[0];pos.push(x,row[1](x,z,a),z);}
 for(let j=1;j<rows.length;j++)for(let i=0;i<N;i++){const a=(j-1)*N+i,b=(j-1)*N+(i+1)%N,c=j*N+i,d=j*N+(i+1)%N;idx.push(a,b,c,b,d,c);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const m=new T.Mesh(g,material);m.name=name;root.add(m);return m;};
 rings([[.001,()=>P.ice+.013],[1.005,()=>P.ice+.013]],shader,'Layered pond ice');
 const basic=(color)=>new T.MeshBasicMaterial({color});
 const matte=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.92,...extra});
 const snow=matte('#e4eff9',{side:T.DoubleSide});
 // Open trail heads at both tips, feathered into the real bank rather than a raised curb.
 rings([[1.002,()=>P.ice+.016],[1.095,(x,z)=>Math.max(P.ice+.026,floor(x,z)+.055)],[1.175,(x,z)=>floor(x,z)+.035]],snow,'Snow-feathered rink edge');
 const box=new T.BoxGeometry(1,1,1), tmp=new T.Object3D(), batches=new Map();
 const add=(mat,x,y,z,sx,sy,sz,ry=0,rz=0)=>{let a=batches.get(mat);if(!a)batches.set(mat,a=[]);tmp.position.set(x,y,z);tmp.rotation.set(0,ry,rz);tmp.scale.set(sx,sy,sz);tmp.updateMatrix();a.push(tmp.matrix.clone());};
 let trail;
 const trim=matte('#4c2830'), wood=matte('#965534'), roofs=matte('#3b6966'), frosted=matte('#edf4fa'), brass=matte('#c88b4e');
 const lamp=matte('#e9ad62',{emissive:'#ff891d',emissiveIntensity:.16});
 const hx=14.3,hz=17.8,u=floor(hx,hz);
 add(trim,hx,u+.19,hz,4.7,.38,3.95);
 add(wood,hx,u+1.34,hz,4.45,2.55,3.65);
 for(const off of [-1.82,1.82])for(const az of [-1.86,1.86])add(trim,hx+off,u+1.31,hz+az,.15,2.64,.18);
 for(const sg of [-1,1]){add(roofs,hx+sg*1.14,u+2.83,hz,2.65,.22,4.25,0,-sg*.37);add(frosted,hx+sg*1.11,u+2.97,hz,2.7,.10,4.31,0,-sg*.37);}
 add(trim,hx+1.38,u+1.23,hz+1.84,1.2,2.15,.16);
 add(lamp,hx-.74,u+1.49,hz+1.86,1.57,.89,.055);
 add(trim,hx-.74,u+1.49,hz+1.91,.075,.91,.07);add(trim,hx-.74,u+1.49,hz+1.91,1.61,.07,.07);
 add(trim,hx+2.24,u+1.45,hz,.07,.92,1.12);add(lamp,hx+2.29,u+1.45,hz,.07,.79,.99);
 for(const [x,z] of lights){const y=floor(x,z);
   add(trim,x,y+1,z,.17,2,.17);add(brass,x,y+.13,z,.36,.24,.36);
   add(lamp,x,y+2.12,z,.29,.39,.29);add(trim,x,y+2.34,z,.39,.10,.39);add(trim,x,y+1.89,z,.34,.09,.34);
 }
 for(const x of [-3.55,3.55]){let y=floor(x,24.5);
   add(wood,x,y+.44,24.5,2.35,.18,.61);add(wood,x,y+.88,24.23,2.35,.43,.13);
   for(const d of [-.76,.76])add(trim,x+d,y+.23,24.5,.18,.46,.47);
 }
 for(let k=0;k<7;k++){const z=23+k*.6,x=.19*Math.sin(k*1.3);add(matteStone(),x,floor(x,z)+.035,z,1.73,.10,.45,.08*Math.sin(k));}
 function matteStone(){return trail??=matte('#b7aeb2');}
 function meshBatches(){for(const [m,mats] of batches){const g=new T.InstancedMesh(box,m,mats.length);mats.forEach((v,i)=>g.setMatrixAt(i,v));g.instanceMatrix.needsUpdate=true;g.computeBoundingSphere();g.receiveShadow=true;root.add(g);}}
 meshBatches();
 let current=-1;
 return {root,setNight(v){v=T.MathUtils.clamp(v,0,1);if(Math.abs(v-current)<.01)return;current=v;shader.uniforms.night.value=v;lamp.emissiveIntensity=.22+v*2.5;}};
}
