// User-approved Seedlight GLB: authored hover/blink/wave/sprout loop, not the old Luma fox.
// The extra magic is deliberately local: two small soft glows, one batched mote/petal
// mesh, and the existing single light. No textures downloaded or postprocessing.
function haloTexture(T){
 const side=64,data=new Uint8Array(side*side*4);
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const r=Math.hypot((x+.5)/side*2-1,(y+.5)/side*2-1),i=(y*side+x)*4;
  data[i]=255;data[i+1]=Math.round(218-30*Math.min(1,r));data[i+2]=Math.round(125-55*Math.min(1,r));
  data[i+3]=Math.round(255*Math.exp(-r*r*5)*(1-Math.min(1,r)**3));
 }
 const tex=new T.DataTexture(data,side,side,T.RGBAFormat);
 tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;return tex;
}
function sparkField(T,anchor){
 const orbitCount=9,trailCount=7,count=orbitCount+trailCount;
 const positions=new Float32Array(count*4*3),corners=new Float32Array(count*4*2),appearance=new Float32Array(count*4*4),indices=[];
 for(let i=0;i<count;i++){
  corners.set([-1,-1,1,-1,1,1,-1,1],i*8);
  const n=4*i;indices.push(n,n+1,n+2,n,n+2,n+3);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
 g.setAttribute('corner',new T.BufferAttribute(corners,2));g.setAttribute('appearance',new T.BufferAttribute(appearance,4).setUsage(T.DynamicDrawUsage));g.setIndex(indices);
 // Each quad is view-facing, with size in actual world units, independent of device pixel ratio.
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,side:T.DoubleSide,
  vertexShader:`attribute vec2 corner;attribute vec4 appearance;varying vec2 vUv;varying vec3 vStyle;
   void main(){vUv=corner;vStyle=appearance.yzw;float r=appearance.w;vec2 q=mat2(cos(r),-sin(r),sin(r),cos(r))*corner;vec4 p=modelViewMatrix*vec4(position,1.);p.xy+=q*appearance.x;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec2 vUv;varying vec3 vStyle;
   void main(){
    float r=length(vUv);float a=0.;vec3 c=vec3(1.,.79,.29);
    if(vStyle.y<.5){
     float halo=exp(-r*r*5.4)*(1.-smoothstep(.8,1.,r));
     float h=exp(-abs(vUv.y)*18.)*exp(-abs(vUv.x)*3.8);
     float v=exp(-abs(vUv.x)*18.)*exp(-abs(vUv.y)*3.8);
     float center=exp(-r*r*25.);
     a=max(.42*halo,max(h,v))*(1.-smoothstep(.83,1.,r));
     c=mix(vec3(1.,.53,.09),vec3(1.,.97,.75),clamp(center+.4*max(h,v),0.,1.));
    }else{
     // Small drifting petal, not a disc. Delicate golden-pink edge and cream heart.
     vec2 p=vec2(vUv.x*1.6,vUv.y);float shape=length(p+vec2(.12*vUv.y*vUv.y,0.));
     a=(1.-smoothstep(.68,1.,shape))*.88;
     c=mix(vec3(1.,.46,.32),vec3(1.,.88,.57),1.-smoothstep(.0,.8,shape));
    }
    gl_FragColor=vec4(c,a*vStyle.x);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
 const mesh=new T.Mesh(g,m);mesh.name='Seedlight • gold motes & drifting petals';mesh.frustumCulled=false;anchor.add(mesh);
 const trail=Array.from({length:trailCount},()=>({x:0,y:0,z:0,age:100,phase:0}));let cursor=0,emit=0;
 const clear=()=>{for(const p of trail)p.age=100;emit=0;cursor=0;};
 function put(i,x,y,z,size,alpha,kind,rot){
  // Keep the cheek/eye/mouth silhouette clear when sparkles pass the front.
  if(z>.015&&y>.13&&y<.46)alpha*=Math.max(0,Math.min(1,(Math.abs(x)-.13)/.10));
  for(let k=0;k<4;k++){const p=(i*4+k)*3,a=(i*4+k)*4;positions[p]=x;positions[p+1]=y;positions[p+2]=z;appearance[a]=size;appearance[a+1]=alpha;appearance[a+2]=kind;appearance[a+3]=rot;}
 }
 function update(t,dt,velocity,reset,hover){
  if(reset)clear();
  const yaw=anchor.rotation.y,cos=Math.cos(yaw),sin=Math.sin(yaw);
  for(let i=0;i<orbitCount;i++){
   const p=(i*.61803399+t*(.11+(i%3)*.012))%1,a=t*(.60+i%3*.16)+i*2.39996;
   const radius=.24+.18*Math.sin(p*Math.PI)+.034*Math.sin(t*1.4+i),height=.04+p*.69+hover;
   const visible=Math.sin(p*Math.PI)**.7,twinkle=.58+.42*Math.sin(t*3.3+i*1.5)**2;
   put(i,Math.cos(a)*radius,height,Math.sin(a)*radius,.025+(i%3)*.008,visible*twinkle*(i%4===0?.78:.91),i%4===0?1:0,a*.6);
  }
  emit+=dt;
  if(emit>=.13){emit%=.13;const p=trail[cursor++%trailCount];
   p.x=anchor.position.x-velocity.x*.10;p.y=anchor.position.y+.20+hover;p.z=anchor.position.z-velocity.z*.10;
   p.age=0;p.phase=cursor*2.39996;
  }
  for(let i=0;i<trailCount;i++){
   const p=trail[i];p.age+=dt;const life=.68;
   if(p.age>=life){put(orbitCount+i,0,0,0,0,0,0,0);continue;}
   const u=p.age/life,dx=p.x-anchor.position.x+.12*Math.sin(p.phase+u*2)*u,dz=p.z-anchor.position.z+.12*Math.cos(p.phase+u*2)*u;
   const a=Math.sin(u*Math.PI)*(.7+.3*Math.sin(p.phase+u*5)**2)*(1-Math.min(1,Math.max(0,(Math.hypot(dx,dz)-.9)/.6)));
   put(orbitCount+i,cos*dx-sin*dz,p.y-anchor.position.y+.18*u, sin*dx+cos*dz,.024+.016*(1-u),a,i%3===0?1:0,p.phase+u*3);
  }
  g.attributes.position.needsUpdate=true;g.attributes.appearance.needsUpdate=true;
 }
 return {update,clear};
}
export async function createSeedlight({T,scene,loader}){
 const gltf=await loader.loadAsync('./characters/guide/Seedlight.glb'),model=gltf.scene;
 model.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(model),height=bounds.max.y-bounds.min.y,center=bounds.getCenter(new T.Vector3());
 if(!Number.isFinite(height)||height<.1)throw Error('Seedlight model bounds invalid');
 const pivot=new T.Group();pivot.name='Seedlight • tutorial guide';
 model.position.set(-center.x,-bounds.min.y,-center.z);pivot.add(model);pivot.scale.setScalar(.60/height);
 const anchor=new T.Group();anchor.name='Seedlight companion';anchor.add(pivot);scene.add(anchor);anchor.visible=false;
 const mixer=new T.AnimationMixer(model);const clip=gltf.animations[0];if(clip)mixer.clipAction(clip).play();
 // Keep the eyes, face, and terracotta husk untouched; existing luminous seed details
 // receive a warm breathing glow (rather than changing the character's base color).
 const glowMaterials=new Set();
 model.traverse(o=>{if(!o.isMesh)return;for(const mat of Array.isArray(o.material)?o.material:[o.material]){
  if(mat?.emissive&&/Amber seed|Subtle seed ridges|Tiny seed freckles|husk engraving/i.test(mat.name))glowMaterials.add(mat);
 }});
 for(const mat of glowMaterials){mat.emissive.set('#ffca6a');}
 const texture=haloTexture(T);
 function halo(name,size,opacity){
  const s=new T.Sprite(new T.SpriteMaterial({map:texture,color:'#ffdb91',opacity,transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,toneMapped:false}));
  s.name=name;s.scale.set(size,size,1);anchor.add(s);return s;
 }
 const coreHalo=halo('Seedlight • golden aura',.96,.27),sproutHalo=halo('Seedlight • sprout gleam',.31,.17);
 const glow=new T.PointLight('#ffd487',1.0,2.2,2);glow.position.y=.36;anchor.add(glow);
 const sparks=sparkField(T,anchor),target=new T.Vector3(),old=new T.Vector3(),velocity=new T.Vector3(),view=new T.Vector3(),invYaw=new T.Quaternion();
 let previous=false,time=0;
 function update(dt,actor,camera,show){
  anchor.visible=!!actor&&!!show;if(!anchor.visible){previous=false;sparks.clear();return;}
  dt=Math.min(.08,Math.max(0,Number.isFinite(dt)?dt:0));time+=dt;
  // Soft figure-eight and breathing motion supplement the original authored hover.
  const hover=.035*Math.sin(time*2.25),sway=.06*Math.sin(time*1.2),lift=.05*Math.sin(time*1.7+.5);
  const heading=actor.rotation.y,dx=Math.cos(heading)*(.95+sway)+Math.sin(heading)*1.05,dz=-Math.sin(heading)*(.95+sway)+Math.cos(heading)*1.05;
  target.set(actor.position.x+dx,actor.position.y+.50+lift,actor.position.z+dz);
  old.copy(anchor.position);const reset=!previous||anchor.position.distanceTo(target)>5;
  if(reset)anchor.position.copy(target);else anchor.position.lerp(target,1-Math.exp(-Math.max(.001,dt)*7.5));
  if(reset||dt===0)velocity.set(0,0,0);else velocity.copy(anchor.position).sub(old).multiplyScalar(1/Math.max(.001,dt)).clampLength(0,3.5);
  previous=true;if(camera)anchor.rotation.y=Math.atan2(camera.position.x-anchor.position.x,camera.position.z-anchor.position.z);
  pivot.position.y=hover;
  const pulse=.5+.5*Math.sin(time*2.65);
  for(const mat of glowMaterials){mat.emissiveIntensity=/husk engraving/i.test(mat.name)?.11+.09*pulse:/freckles|ridges/i.test(mat.name)?.40+.27*pulse:.21+.17*pulse;}
  glow.intensity=.88+.43*pulse;
  // Place the glows behind the silhouette relative to the viewer so the face stays crisp.
  if(camera){view.copy(camera.position).sub(anchor.position).normalize();view.applyQuaternion(invYaw.copy(anchor.quaternion).invert());}else view.set(0,0,1);
  coreHalo.position.set(0,.30+hover,0).addScaledVector(view,-.24);
  coreHalo.material.opacity=.22+.13*pulse;coreHalo.scale.setScalar(.86+.12*pulse);
  sproutHalo.position.set(0,.57+hover,0).addScaledVector(view,-.13);
  sproutHalo.material.opacity=.12+.11*pulse;sproutHalo.scale.setScalar(.26+.07*pulse);
  glow.position.y=.36+hover;
  sparks.update(time,dt,velocity,reset,hover);
  mixer.update(dt);
 }
 return {anchor,update,clipDuration:clip?.duration??0};
}
