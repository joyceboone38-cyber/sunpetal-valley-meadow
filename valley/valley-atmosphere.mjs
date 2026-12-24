// Outdoor atmosphere for the connected Christmas valley. The original approved
// storybook shader and four independently painted cloud rings are shared with
// the legacy Sunpetal sky; we do not stretch a panorama across the view.
import {LAYERED_SKY_GLSL,createPaintedCloudField} from '../layered-sky.mjs?v=2';

export function createValleyAtmosphere(T,scene,{onReady=()=>{},reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false}={}){
 const root=new T.Group();root.name='Sunpetal approved outdoor atmosphere';
 const weights=new T.Vector4(0,1,0,0),target=new T.Vector4(0,1,0,0);let ready=false,disposed=false,last=null;
 const clouds=createPaintedCloudField(T,weights,ok=>{if(disposed)return;ready=ok;clouds.group.visible=ok;onReady(ok)});
 const domeMat=new T.ShaderMaterial({
  name:'Sunpetal layered atmospheric sky',
  side:T.BackSide,depthTest:false,depthWrite:false,fog:false,toneMapped:false,
  uniforms:{paintWeights:{value:weights},paintTime:{value:0}},
  vertexShader:'varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vDir;uniform vec4 paintWeights;uniform float paintTime;
  ${LAYERED_SKY_GLSL}
  void main(){vec3 d=normalize(vDir),c=vec3(0.);
    if(paintWeights.x>.001)c+=skyPhase(d,0.,paintTime)*paintWeights.x;
    if(paintWeights.y>.001)c+=skyPhase(d,1.,paintTime)*paintWeights.y;
    if(paintWeights.z>.001)c+=skyPhase(d,2.,paintTime)*paintWeights.z;
    if(paintWeights.w>.001)c+=skyPhase(d,3.,paintTime)*paintWeights.w;
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`
 });
 const dome=new T.Mesh(new T.SphereGeometry(104,32,16),domeMat);
 dome.name='Seam-free sky dome';dome.frustumCulled=false;dome.renderOrder=-10;
 root.add(dome,clouds.group);scene.add(root);
 return {
  root,weights,get ready(){return ready;},get transitioning(){return Math.abs(weights.y-target.y)+Math.abs(weights.w-target.w)>.002;},
  update(camera,night,now=performance.now(),visible=true){
   if(disposed)return;
   root.position.copy(camera.position);
   root.visible=visible;clouds.group.visible=ready;
   const dt=last===null?0:Math.min(1.5,Math.max(0,(now-last)/1000));last=now;
   target.set(0,night?0:1,0,night?1:0);
   weights.lerp(target,reducedMotion?1:1-Math.exp(-dt*2.7));
   if(Math.abs(weights.y-target.y)+Math.abs(weights.w-target.w)<.002)weights.copy(target);
   const t=reducedMotion?0:now/1000;
   domeMat.uniforms.paintTime.value=t;
   clouds.update(t,reducedMotion);
  },
  dispose(){if(disposed)return;disposed=true;scene.remove(root);dome.geometry.dispose();domeMat.dispose();clouds.dispose();}
 };
}
