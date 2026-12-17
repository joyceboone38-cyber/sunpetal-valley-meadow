import * as T from './vendor/three.module.min.js';

const shades={
  middle:new T.Color('#347e85'),
  edge:new T.Color('#6fb3a5'),
  glint:new T.Color('#add4c7')
};
export function createTideWaterClock(){return {value:0};}

// One continuous, softly colored water surface across the authored water material slots.
// All of the original stones, starfish, foliage, and sand keep their own materials.
export function styleTidePool(model,{x,z,yaw,round,clock}){
 const uniforms={
  sunpetalPoolTime:clock,
  sunpetalPoolOrigin:{value:new T.Vector2(x,z)},
  sunpetalPoolRotation:{value:new T.Vector2(Math.cos(yaw),Math.sin(yaw))},
  sunpetalPoolRadii:{value:new T.Vector2(round?1.48:1.96,round?1.36:1.30)},
  sunpetalPoolPhase:{value:round?.0:1.65},
  sunpetalPoolDeep:{value:shades.middle},sunpetalPoolEdge:{value:shades.edge},sunpetalPoolGlint:{value:shades.glint}
 };
 const replacements=new Map();let surfaces=0;
 function localWater(m){
  if(!m||!/^Pool [1-4]$/.test(m.name))return m;
  if(replacements.has(m))return replacements.get(m);
  const fresh=m.clone();
  fresh.color.set('#ffffff');fresh.vertexColors=false;fresh.roughness=.66;fresh.metalness=0;fresh.envMapIntensity=.52;
  fresh.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms);
   shader.vertexShader='varying vec2 vSunpetalPool;\n'+shader.vertexShader.replace('#include <project_vertex>',
     '#include <project_vertex>\nvSunpetalPool=(modelMatrix*vec4(transformed,1.0)).xz;');
   shader.fragmentShader=[
    'varying vec2 vSunpetalPool;',
    'uniform float sunpetalPoolTime,sunpetalPoolPhase;',
    'uniform vec2 sunpetalPoolOrigin,sunpetalPoolRotation,sunpetalPoolRadii;',
    'uniform vec3 sunpetalPoolDeep,sunpetalPoolEdge,sunpetalPoolGlint;',
   ].join('\n')+'\n'+shader.fragmentShader.replace('#include <color_fragment>',[
    '#include <color_fragment>',
    'vec2 d=vSunpetalPool-sunpetalPoolOrigin;',
    'vec2 w=vec2(dot(d,vec2(sunpetalPoolRotation.x,-sunpetalPoolRotation.y)),dot(d,vec2(sunpetalPoolRotation.y,sunpetalPoolRotation.x)));',
    'vec2 shape=w/sunpetalPoolRadii;',
    'float timePhase=sunpetalPoolTime*1.122+sunpetalPoolPhase;',
    'float rim=smoothstep(.24,1.09,length(shape));',
    'float waveA=sin(dot(w,vec2(7.3,9.7))+sin(w.x*3.0+timePhase)*.48-timePhase*2.0);',
    'float waveB=sin(dot(w,vec2(-6.4,11.1))+timePhase+sin(w.y*6.4)*.3);',
    'float current=(.54+.28*waveA+.18*waveB);',
    'float threads=pow(max(waveA,0.0),10.0)*(.38+.62*max(waveB,0.0));',
    'float contrast=1.0-smoothstep(.88,1.3,length(shape));',
    'vec3 base=mix(sunpetalPoolDeep,sunpetalPoolEdge,clamp(rim*.8+current*.12,0.0,1.0));',
    'diffuseColor.rgb=mix(base,sunpetalPoolGlint,threads*contrast*.14);'
   ].join('\n')).replace('#include <normal_fragment_begin>',
     '#include <normal_fragment_begin>\nnormal=normalize(mat3(viewMatrix)*vec3(0.0,1.0,0.0));');
  };
  fresh.customProgramCacheKey=()=> 'sunpetal-tidewater-slow-v1';
  fresh.needsUpdate=true;replacements.set(m,fresh);return fresh;
 }
 model.traverse(node=>{
  if(!node.isMesh)return;
  if(Array.isArray(node.material))node.material=node.material.map(m=>{const q=localWater(m);if(q!==m)surfaces++;return q;});
  else {const before=node.material;node.material=localWater(before);if(node.material!==before)surfaces++;}
 });
 return surfaces;
}
