import {guideStatus,guidePointAlong,clearGuideLeg} from './seedlight-navigation.mjs?v=seedlight-guide-1';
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
function sparkField(T,anchor,scale=1){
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
  if(z>.015*scale&&y>.13*scale&&y<.46*scale)alpha*=Math.max(0,Math.min(1,(Math.abs(x)-.13*scale)/(.10*scale)));
  for(let k=0;k<4;k++){const p=(i*4+k)*3,a=(i*4+k)*4;positions[p]=x;positions[p+1]=y;positions[p+2]=z;appearance[a]=size;appearance[a+1]=alpha;appearance[a+2]=kind;appearance[a+3]=rot;}
 }
 function update(t,dt,velocity,reset,hover){
  if(reset)clear();
  const yaw=anchor.rotation.y,cos=Math.cos(yaw),sin=Math.sin(yaw);
  for(let i=0;i<orbitCount;i++){
   const p=(i*.61803399+t*(.11+(i%3)*.012))%1,a=t*(.60+i%3*.16)+i*2.39996;
   const radius=(.24+.18*Math.sin(p*Math.PI)+.034*Math.sin(t*1.4+i))*scale,height=(.04+p*.69)*scale+hover;
   const visible=Math.sin(p*Math.PI)**.7,twinkle=.58+.42*Math.sin(t*3.3+i*1.5)**2;
   put(i,Math.cos(a)*radius,height,Math.sin(a)*radius,(.025+(i%3)*.008)*scale,visible*twinkle*(i%4===0?.78:.91),i%4===0?1:0,a*.6);
  }
  emit+=dt;
  if(emit>=.13){emit%=.13;const p=trail[cursor++%trailCount];
   p.x=anchor.position.x-velocity.x*.10;p.y=anchor.position.y+.20*scale+hover;p.z=anchor.position.z-velocity.z*.10;
   p.age=0;p.phase=cursor*2.39996;
  }
  for(let i=0;i<trailCount;i++){
   const p=trail[i];p.age+=dt;const life=.68;
   if(p.age>=life){put(orbitCount+i,0,0,0,0,0,0,0);continue;}
   const u=p.age/life,dx=p.x-anchor.position.x+.12*Math.sin(p.phase+u*2)*u,dz=p.z-anchor.position.z+.12*Math.cos(p.phase+u*2)*u;
   const a=Math.sin(u*Math.PI)*(.7+.3*Math.sin(p.phase+u*5)**2)*(1-Math.min(1,Math.max(0,(Math.hypot(dx,dz)-.9)/.6)));
   put(orbitCount+i,cos*dx-sin*dz,p.y-anchor.position.y+.18*u*scale, sin*dx+cos*dz,(.024+.016*(1-u))*Math.sqrt(scale),a,i%3===0?1:0,p.phase+u*3);
  }
  g.attributes.position.needsUpdate=true;g.attributes.appearance.needsUpdate=true;
 }
 return {update,clear};
}
// Small luminous swept petals make the seed spirit's silhouette read as magical,
// without regenerating the approved face, sprout, husk or animation.
function petalWings(T,parent){
 const wings=[];
 for(const side of [-1,1])for(const lower of [false,true]){
  const hinge=new T.Group();hinge.position.set(side*(lower?.090:.075),lower?.20:.275,-.065);parent.add(hinge);
  const g=new T.BufferGeometry(),positions=[],colors=[],indices=[],length=lower?.18:.225,width=lower?.048:.060;
  const cream=new T.Color('#fff0bb'),mint=new T.Color(lower?'#ceefcf':'#ffd58a');
  for(let i=0;i<=16;i++){const u=i/16,span=width*Math.sin(Math.PI*u)**.9;for(let j=0;j<=6;j++){const v=j/3-1;positions.push(side*(length*u+.014),u*(lower?-.09:.11)+v*span,-.035*Math.sin(Math.PI*u)+.016*v*v);const c=cream.clone().lerp(mint,u*.65+Math.abs(v)*.22);colors.push(c.r,c.g,c.b);if(i<16&&j<6){const k=i*7+j;indices.push(k,k+1,k+7,k+1,k+8,k+7)}}}
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.75,depthWrite:false,roughness:.38,metalness:.12,emissive:'#e9bd71',emissiveIntensity:.18});
  const leaf=new T.Mesh(g,m);leaf.name='Seedlight • luminous petal wing';hinge.add(leaf);
  const vein=[];for(let i=0;i<=12;i++){const u=i/12;vein.push(new T.Vector3(side*(length*u+.014),u*(lower?-.09:.11),-.035*Math.sin(Math.PI*u)+.008))}
  const line=new T.Line(new T.BufferGeometry().setFromPoints(vein),new T.LineBasicMaterial({color:'#fff3c2',transparent:true,opacity:.8,depthWrite:false}));hinge.add(line);
  wings.push({hinge,side,lower,m});
 }
 return wings;
}
function guideTrail(T,scene,texture){
 const group=new T.Group();group.name='Seedlight • golden trail';scene.add(group);const hints=[];
 for(let i=0;i<5;i++){const s=new T.Sprite(new T.SpriteMaterial({map:texture,color:'#ffe6a0',transparent:true,opacity:.65,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,toneMapped:false}));s.scale.set(.25,.25,1);group.add(s);hints.push(s)}
 return{update(route,ground,time){group.visible=route.length>1;for(let i=0;i<hints.length;i++){const t=.73+i*.47,p=guidePointAlong(route,t),last=route.at(-1),s=hints[i];s.visible=!!p&&Math.hypot(p.x-route[0].x,p.z-route[0].z)>.4&&(i===0||Math.hypot(last.x-p.x,last.z-p.z)>.08);if(!s.visible)continue;s.position.set(p.x,ground(p.x,p.z)+.13+.035*Math.sin(time*4-i*.6),p.z);s.material.opacity=.45+.35*(.5+.5*Math.sin(time*4-i*.8));s.scale.setScalar(.22+.055*Math.sin(time*4-i*.6));}},hide(){group.visible=false}};
}
export async function createSeedlight({T,scene,loader,stage=null,goalProvider=null,walk=()=>true,ground=()=>.13,paused=()=>false}){
 let redesigned=true,gltf;try{gltf=await loader.loadAsync('./characters/guide/Seedlight_Blossom_V2.glb?v=enchanted-homes-1')}catch(e){redesigned=false;gltf=await loader.loadAsync('./characters/guide/Seedlight.glb')}const model=gltf.scene;
 model.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(model),height=bounds.max.y-bounds.min.y,center=bounds.getCenter(new T.Vector3());
 if(!Number.isFinite(height)||height<.1)throw Error('Seedlight model bounds invalid');
 const sizeFactor=redesigned?.70:1;const pivot=new T.Group();pivot.name='Seedlight • tutorial guide';
 model.position.set(-center.x,-bounds.min.y,-center.z);pivot.add(model);pivot.scale.setScalar(.60*sizeFactor/height);
 const anchor=new T.Group();anchor.name='Seedlight companion';anchor.add(pivot);scene.add(anchor);anchor.visible=false;
 const mixer=new T.AnimationMixer(model);const clip=gltf.animations[0];if(clip)mixer.clipAction(clip).play();
 // Keep the eyes, face, and terracotta husk untouched; existing luminous seed details
 // receive a warm breathing glow (rather than changing the character's base color).
 const glowMaterials=new Set();
 model.traverse(o=>{if(!o.isMesh)return;for(const mat of Array.isArray(o.material)?o.material:[o.material]){
  if(mat?.emissive&&(redesigned?/Glow|Luminous|Golden freckles|Inner light/i.test(mat.name):/Amber seed|Subtle seed ridges|Tiny seed freckles|husk engraving/i.test(mat.name)))glowMaterials.add(mat);
 }});
 const glowBase=new Map([...glowMaterials].map(mat=>[mat,Number(mat.emissiveIntensity)||.25]));if(!redesigned)for(const mat of glowMaterials){mat.emissive.set('#ffca6a');}
 const texture=haloTexture(T);
 function halo(name,size,opacity){
  const s=new T.Sprite(new T.SpriteMaterial({map:texture,color:'#ffdb91',opacity,transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,toneMapped:false}));
  s.name=name;s.scale.set(size,size,1);anchor.add(s);return s;
 }
 const coreHalo=halo('Seedlight • golden aura',.96,.27),sproutHalo=halo('Seedlight • sprout gleam',.31,.17);
 const glow=new T.PointLight('#ffd487',1.0*sizeFactor,2.2*sizeFactor,2);glow.position.y=.36*sizeFactor;anchor.add(glow);
 const wings=redesigned?[]:petalWings(T,anchor),trail=guideTrail(T,scene,texture);
 let bubble=null;if(stage){bubble=stage.ownerDocument.createElement('div');bubble.className='seedlight-world-label';bubble.setAttribute('aria-hidden','true');bubble.style.cssText='position:absolute;left:0;top:0;transform:translate(-50%,-100%);z-index:5;pointer-events:none;max-width:175px;text-align:center;padding:5px 9px;border:1px solid #dbbc82;border-radius:13px;background:#fff9e9ed;box-shadow:0 2px 8px #684a2e30;color:#634d29;font:600 12px/1.25 system-ui,sans-serif;white-space:normal;';bubble.hidden=true;stage.append(bubble)}
 const sparks=sparkField(T,anchor,sizeFactor),target=new T.Vector3(),old=new T.Vector3(),velocity=new T.Vector3(),view=new T.Vector3(),invYaw=new T.Quaternion();
 let previous=false,time=0,lastPoll=-100,lastActor=null,lastGoal=null,reportedGuideError=false,status={mode:'companion',route:[]};
 const projected=new T.Vector3();
 function refresh(actor){
  const pos=actor.position,goal=goalProvider?.(pos)??null;
  const moved=!lastActor||Math.hypot(pos.x-lastActor.x,pos.z-lastActor.z)>.82;
  const changed=goal?.key!==lastGoal?.key||goal?.label!==lastGoal?.label||goal?.arrive!==lastGoal?.arrive||!!goal?.point!==!!lastGoal?.point||(goal?.point&&lastGoal?.point&&Math.hypot(goal.point.x-lastGoal.point.x,goal.point.z-lastGoal.point.z)>.65);
  if(moved||changed||lastPoll<0||status.mode==='waiting'){status=guideStatus(goal,pos,walk,{budget:500,maxDistance:28});lastActor={x:pos.x,z:pos.z};}
  lastGoal=goal;lastPoll=time;
  if(stage){stage.dataset.seedlightMode=status.mode;stage.dataset.seedlightObjective=status.label||'';stage.dataset.seedlightRoute=JSON.stringify(status.route.map(p=>[p.x,p.z]));const tip=stage.ownerDocument.querySelector('.sunpetal-tutorial [data-tutorial-copy]');if(tip){let note=tip.parentElement.querySelector('.seedlight-destination');if(!note){note=stage.ownerDocument.createElement('p');note.className='seedlight-destination';note.style.cssText='color:#765b31;background:#fbeac6;border-radius:10px;padding:8px;font-size:12px;line-height:1.35;margin:8px 0';tip.before(note)}note.hidden=!goal;if(goal&&note.textContent!==goal.label+' · '+(status.hint||goal.arrive))note.textContent=goal.label+' · '+(status.hint||goal.arrive);}}
 }
 function label(camera,goal,blocked){
  if(!bubble)return;const mode=status.mode;
  if(!camera||blocked||!goal||mode==='companion'){bubble.hidden=true;return}
  projected.copy(anchor.position);projected.y+=.79*sizeFactor;projected.project(camera);
  const x=(projected.x*.5+.5)*stage.clientWidth,y=(.5-projected.y*.5)*stage.clientHeight;
  if(projected.z>1||projected.z< -1||x<68||x>stage.clientWidth-68||y<100||y>stage.clientHeight-58){bubble.hidden=true;return}
  const message=mode==='leading'?'✧ Follow me · '+goal.label:mode==='arrived'?'✧ '+goal.arrive:'✧ '+goal.label;
  if(bubble.textContent!==message)bubble.textContent=message;bubble.style.left=x+'px';bubble.style.top=y+'px';bubble.hidden=false;
 }
 function update(dt,actor,camera,show){
  anchor.visible=!!actor&&!!show;if(!anchor.visible){previous=false;sparks.clear();trail.hide();if(bubble)bubble.hidden=true;lastPoll=-100;return;}
  dt=Math.min(.08,Math.max(0,Number.isFinite(dt)?dt:0));time+=dt;
  // Soft figure-eight and breathing motion supplement the original authored hover.
  const hover=.035*Math.sin(time*2.25),sway=.06*Math.sin(time*1.2),lift=.05*Math.sin(time*1.7+.5);
  const heading=actor.rotation.y,dx=Math.cos(heading)*(.95+sway)+Math.sin(heading)*1.05,dz=-Math.sin(heading)*(.95+sway)+Math.cos(heading)*1.05;
  const blocked=paused();
  if(!blocked&&(time-lastPoll>.85||!lastActor||Math.hypot(actor.position.x-lastActor.x,actor.position.z-lastActor.z)>1.25)){try{refresh(actor)}catch(e){if(!reportedGuideError){console.warn('Seedlight route unavailable',e);reportedGuideError=true}status={mode:'companion',route:[]};lastGoal=null;lastActor={x:actor.position.x,z:actor.position.z};lastPoll=time}}
  if(blocked){status={mode:'companion',route:[]};lastPoll=-100}
  const lead=!blocked&&status.mode==='leading'?guidePointAlong(status.route,2.65):null;
  const sidePoint={x:actor.position.x+dx,z:actor.position.z+dz};
  const safeSide=walk(sidePoint.x,sidePoint.z,actor.position.x,actor.position.z)&&clearGuideLeg(actor.position,sidePoint,walk);
  if(lead&&clearGuideLeg(actor.position,guidePointAlong(status.route,.6)||lead,walk))target.set(lead.x,ground(lead.x,lead.z)+.66+lift,lead.z);
  else if(safeSide)target.set(sidePoint.x,ground(sidePoint.x,sidePoint.z)+.61+lift,sidePoint.z);
  else target.set(actor.position.x,actor.position.y+.82+lift,actor.position.z);
  trail.update(!blocked&&status.mode==='leading'?status.route:[],ground,time);
  old.copy(anchor.position);const reset=!previous||anchor.position.distanceTo(target)>5;
  if(reset)anchor.position.copy(target);else {
   const next=anchor.position.clone().lerp(target,1-Math.exp(-Math.max(.001,dt)*5.4));
   if(clearGuideLeg(anchor.position,next,walk))anchor.position.copy(next);
   else if(clearGuideLeg(actor.position,target,walk)){anchor.position.copy(target);sparks.clear();}
  }
  if(reset||dt===0)velocity.set(0,0,0);else velocity.copy(anchor.position).sub(old).multiplyScalar(1/Math.max(.001,dt)).clampLength(0,3.5);
  previous=true;if(camera)anchor.rotation.y=Math.atan2(camera.position.x-anchor.position.x,camera.position.z-anchor.position.z);
  pivot.position.y=hover;
  pivot.rotation.z=lead?Math.sin(time*3)*.045:Math.sin(time*1.7)*.025;
  for(const {hinge,side,lower,m} of wings){hinge.rotation.y=side*(.28+Math.sin(time*(lead?11:7)+(lower?.55:0))*.31);hinge.rotation.z=side*(lower?-.15:.11);m.opacity=.65+.12*Math.sin(time*2.4+(lower?.5:0));}
  label(camera,lastGoal,blocked);
  const pulse=.5+.5*Math.sin(time*2.65);
  for(const mat of glowMaterials){mat.emissiveIntensity=redesigned?glowBase.get(mat)*(.84+.32*pulse):/husk engraving/i.test(mat.name)?.11+.09*pulse:/freckles|ridges/i.test(mat.name)?.40+.27*pulse:.21+.17*pulse;}
  glow.intensity=(.98+.5*pulse)*sizeFactor;
  // Place the glows behind the silhouette relative to the viewer so the face stays crisp.
  if(camera){view.copy(camera.position).sub(anchor.position).normalize();view.applyQuaternion(invYaw.copy(anchor.quaternion).invert());}else view.set(0,0,1);
  coreHalo.position.set(0,.30*sizeFactor+hover,0).addScaledVector(view,-.24*sizeFactor);
  coreHalo.material.opacity=.27+.15*pulse;coreHalo.scale.setScalar((.93+.12*pulse)*sizeFactor);
  sproutHalo.position.set(0,.57*sizeFactor+hover,0).addScaledVector(view,-.13*sizeFactor);
  sproutHalo.material.opacity=.17+.12*pulse;sproutHalo.scale.setScalar((.31+.08*pulse)*sizeFactor);
  glow.position.y=.36*sizeFactor+hover;
  sparks.update(time,dt,velocity,reset,hover);
  mixer.update(dt);
 }
 return {anchor,update,redesigned,visualHeight:.60*sizeFactor,get status(){return status},clipDuration:clip?.duration??0};
}
