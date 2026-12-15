// The crops you grow, from Joyce's Crop Collection V2 (Farm Mobile V1): tomato, potato, carrot, wheat, corn and pumpkin.
// Every crop has five models: seedling, growing, unripe, ripe and harvest (the picked crop). The plot shows the one for
// its stage; the models are drawn at their real size (metres), so a ripe corn stalk stands about half her height.
// Each plant gets its own material copy so a thirsty plot can droop and fade on its own.
import * as T from './vendor/three.module.min.js';
import { loadReefModel } from './reef-model-loader.js';

const BASE='./environment/farm-v2/crops/';
export const CROP_STAGES=['seedling','growing','unripe','ripe','harvest'];
// Field plot units per metre on the Sanctuary farm (field scale 0.29 x 28 / 16 = 0.5075 m per unit).
export const PLOT_UNITS_PER_METRE=1/.5075;
export const CROP_LOOKS={tomato:{},potato:{},carrot:{},wheat:{},corn:{},pumpkin:{}};

const cache=new Map();
function proto(file){
  if(!cache.has(file))cache.set(file,loadReefModel(BASE+file).then(g=>g.scene).catch(()=>null));
  return cache.get(file);
}
export const cropModelsReady=()=>Promise.all([proto('dug_planting_hole.glb'),...Object.keys(CROP_LOOKS).flatMap(id=>CROP_STAGES.map(s=>proto(id+'_'+s+'.glb')))]);

function tuned(material,uniforms){
  const m=material.clone();
  m.onBeforeCompile=sh=>{
    sh.uniforms.cmWilt=uniforms.cmWilt;sh.uniforms.cmGlow=uniforms.cmGlow;
    sh.fragmentShader=sh.fragmentShader.replace('void main() {','uniform float cmWilt;uniform float cmGlow;\nvoid main() {')
      .replace('#include <color_fragment>',`#include <color_fragment>
      {vec3 c=diffuseColor.rgb;c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(.92,.82,.42),cmWilt*.55);c+=cmGlow*vec3(.16,.13,.05);diffuseColor.rgb=c;}`);
  };
  m.customProgramCacheKey=()=>'cropmodel2';
  return m;
}

// kind is 'tomato_ripe' style: crop id and stage. Returns a Group standing on y=0 in plot units.
export async function makePlant(kind){
  const src=await proto(kind+'.glb');
  if(!src)return null;
  const uniforms={cmWilt:{value:0},cmGlow:{value:0}};
  const model=src.clone(true);
  model.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=false;
    o.material=Array.isArray(o.material)?o.material.map(m=>tuned(m,uniforms)):tuned(o.material,uniforms);
  });
  const holder=new T.Group();holder.add(model);holder.scale.setScalar(PLOT_UNITS_PER_METRE);
  const root=new T.Group();root.add(holder);root.userData.uniforms=uniforms;
  return root;
}
// The dug planting hole from the same pack: what a plot shows once she has dug it, ready for a seed.
export async function makeHole(){
  const src=await proto('dug_planting_hole.glb');
  if(!src)return null;
  const model=src.clone(true);
  model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
  const holder=new T.Group();holder.add(model);holder.scale.setScalar(PLOT_UNITS_PER_METRE);
  return holder;
}
// Which model a plot shows: stage 2 is planted (thirsty), 3 growing with progress p, 4 ripe.
export function stageModel(crop,s,p){
  if(s===4)return crop+'_ripe';
  if(p<.34)return crop+'_seedling';
  if(p<.7)return crop+'_growing';
  return crop+'_unripe';
}
