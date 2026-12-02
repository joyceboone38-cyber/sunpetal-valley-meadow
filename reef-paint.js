import * as T from './vendor/three.module.min.js';
import { toCreasedNormals } from './vendor/three-addons/utils/BufferGeometryUtils.js';

// The painted look: the world props are flat low-poly kit pieces, the characters are painted clay-toy figures.
// This pass brings the props toward the characters: softer faceting, lifted pastel colour, a glossy pink rim glow.
const painted=new WeakSet();

export function paintProp(root,{crease=.9,desaturate=.2,lift=.07,rim=.18,tint='#ffd9a0',top=.16}={}){
  const rimColor=new T.Color(tint);
  root.traverse(object=>{
    if(!object.isMesh||painted.has(object))return;
    painted.add(object);
    if(crease&&object.geometry&&!object.isSkinnedMesh){
      try{object.geometry=toCreasedNormals(object.geometry.clone(),crease);}catch{/* keep the original facets */}
    }
    const materials=Array.isArray(object.material)?object.material:[object.material];
    object.material=Array.isArray(object.material)?materials.map(m=>soften(m)):soften(materials[0]);
  });
  function soften(source){
    const material=source.clone();
    if('flatShading' in material)material.flatShading=false;
    if('roughness' in material)material.roughness=Math.min(material.roughness??1,.78);
    const previous=material.onBeforeCompile;
    material.customProgramCacheKey=()=>'painted-prop';
    material.onBeforeCompile=(shader,renderer)=>{
      previous?.call(material,shader,renderer);
      shader.uniforms.paintRim={value:rimColor};
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>','#include <common>\nuniform vec3 paintRim;')
        .replace('#include <color_fragment>',
          '#include <color_fragment>\n'+
          `float paintLuma=dot(diffuseColor.rgb,vec3(.299,.587,.114));\n`+
          `diffuseColor.rgb=mix(vec3(paintLuma),diffuseColor.rgb,${(1-desaturate).toFixed(3)})+vec3(${lift.toFixed(3)},${(lift*.85).toFixed(3)},${(lift*1.1).toFixed(3)});`)
        .replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n'+
          'float paintFacing=clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.);\n'+
          `totalEmissiveRadiance+=paintRim*pow(1.-paintFacing,2.6)*${rim.toFixed(3)};`);
    };
    return material;
  }
}
