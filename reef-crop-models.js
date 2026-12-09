// The plants you grow, built from the food_farm asset pack. Each crop picks a model and a recolor so it matches
// the pack's soft toon look: moonlace is the sunflower in lavender, starkelp is the corn plant in sea green,
// coralberry is the blueberry bush with coral fruit, glimmermelon is the watermelon in glass blue.
// The pack's own dirt mounds are cut away in the shader, so the plants sit in the game's soil patch.
import * as T from './vendor/three.module.min.js';
import { loadReefModel } from './reef-model-loader.js';

const BASE='./environment/food_farm/';
// h: finished height in plot units (one plot is 1.42 wide). hue: recolor from -> shift. mound: the file has a dirt mound to cut off.
export const CROP_LOOKS={
  moonlace:{file:'Sunflower.glb',h:.95,recolor:{from:.145,range:.05,shift:.62,sat:.9,val:1.1}},
  starkelp:{file:'Corn_Plant.glb',h:1.12,recolor:{from:.25,range:.13,shift:.17,sat:1.35,val:.88}},
  coralberry:{file:'Blueberry_Bush.glb',h:.78,recolor:{from:.64,range:.09,shift:.33,sat:1,val:1.35}},
  pearlbean:{file:'Bean_Crop_Mature.glb',h:1.05,mound:true,recolor:{from:.165,range:.05,shift:0,sat:.35,val:1.25}},
  sunbloom:{file:'Sunflower.glb',h:1.25},
  glimmermelon:{file:'Watermelon.glb',h:.62,recolor:{from:.34,range:.12,shift:.19,sat:.85,val:1.45},vine:true}
};
export const SPROUT={file:'Vine_Crop_Stage_1.glb',h:.55,mound:true};

const cache=new Map();
function proto(file){
  if(!cache.has(file))cache.set(file,loadReefModel(BASE+file).then(g=>g.scene).catch(()=>null));
  return cache.get(file);
}
export const cropModelsReady=()=>Promise.all([...new Set([...Object.values(CROP_LOOKS).map(l=>l.file),SPROUT.file])].map(proto));

const GLSL=`
vec3 cmRgb2Hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);float e=1e-10;return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)),d/(q.x+e),q.x);}
vec3 cmHsv2Rgb(vec3 c){vec4 K=vec4(1.,2./3.,1./3.,3.);vec3 p=abs(fract(c.xxx+K.xyz)*6.-K.www);return c.z*mix(K.xxx,clamp(p-K.xxx,0.,1.),c.y);}
`;

// One material per plant, so each plot can wilt or glow on its own.
function tuned(material,look,uniforms){
  const m=material.clone();
  const r=look.recolor;
  m.onBeforeCompile=sh=>{
    sh.uniforms.cmWilt=uniforms.cmWilt;
    sh.uniforms.cmGlow=uniforms.cmGlow;
    sh.uniforms.cmRecolor=uniforms.cmRecolor;   // from, range, shift, enabled
    sh.uniforms.cmTone=uniforms.cmTone;         // sat, val, cut mound
    sh.fragmentShader=sh.fragmentShader.replace('void main() {','uniform float cmWilt;uniform float cmGlow;uniform vec4 cmRecolor;uniform vec3 cmTone;\n'+GLSL+'void main() {')
      .replace('#include <map_fragment>',`#include <map_fragment>
      {
        vec3 c=diffuseColor.rgb;
        float lum=dot(c,vec3(.3,.59,.11));
        if(cmTone.z>.5&&c.r>c.g*1.05&&c.g>c.b*1.08&&lum<.26)discard;
        if(cmRecolor.w>.5){
          vec3 hsv=cmRgb2Hsv(c);
          float dh=abs(hsv.x-cmRecolor.x);dh=min(dh,1.-dh);
          if(dh<cmRecolor.y&&hsv.y>.22&&hsv.z>.18){
            hsv.x=fract(hsv.x+cmRecolor.z);hsv.y=clamp(hsv.y*cmTone.x,0.,1.);hsv.z=clamp(hsv.z*cmTone.y,0.,1.);
            c=cmHsv2Rgb(hsv);
          }
        }
        c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(.92,.82,.42),cmWilt*.55);
        c+=cmGlow*vec3(.16,.13,.05);
        diffuseColor.rgb=c;
      }`);
  };
  m.customProgramCacheKey=()=>'cropmodel1';
  return m;
}

// A fresh plant for one plot: a Group standing on y=0, centred on x and z, whose height is `h` plot units at scale 1.
export async function makePlant(kind){
  const look=kind==='sprout'?SPROUT:CROP_LOOKS[kind];
  const src=await proto(look.file);
  if(!src)return null;
  const uniforms={
    cmWilt:{value:0},cmGlow:{value:0},
    cmRecolor:{value:look.recolor?new T.Vector4(look.recolor.from,look.recolor.range,look.recolor.shift,1):new T.Vector4(0,0,0,0)},
    cmTone:{value:new T.Vector3(look.recolor?.sat??1,look.recolor?.val??1,look.mound?1:0)}
  };
  const model=src.clone(true);
  model.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=false;
    o.material=Array.isArray(o.material)?o.material.map(m=>tuned(m,look,uniforms)):tuned(o.material,look,uniforms);
  });
  const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3()),mid=box.getCenter(new T.Vector3());
  // The dirt mound is cut away, so stand the plant where the mound's top was (about a quarter of the file's height).
  const baseY=box.min.y+(look.mound?size.y*.3:0);
  const finishedH=size.y-(look.mound?size.y*.3:0);
  const k=look.h/Math.max(finishedH,1e-4);
  model.position.set(-mid.x,-baseY,-mid.z);
  const holder=new T.Group();
  holder.add(model);
  holder.scale.setScalar(k);
  const root=new T.Group();
  root.add(holder);
  root.userData.uniforms=uniforms;
  return root;
}
