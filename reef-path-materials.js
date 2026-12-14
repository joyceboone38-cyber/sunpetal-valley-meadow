// Joyce's Pathways V2 ground materials: village sandstone (town streets), residential sand (dirt lanes by the homes),
// woodland trail (forest paths). Each is a 2 m repeat with a normal map; meshes use world-aligned UVs so joins line up.
import * as T from './vendor/three.module.min.js';

const NORMAL={sandstone:.82,sand:.28,woodland:.28};
const ROUGH={sandstone:.82,sand:.93,woodland:.93};
const cache=new Map();
const loader=new T.TextureLoader();
function textures(kind){
  if(!cache.has(kind))cache.set(kind,Promise.all([
    loader.loadAsync(`./environment/paths/${kind}.webp`),
    loader.loadAsync(`./environment/paths/${kind}-normal.webp`)
  ]).then(([map,normal])=>{
    map.colorSpace=T.SRGBColorSpace;
    for(const t of [map,normal]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;}
    return {map,normal};
  }));
  return cache.get(kind);
}

// Give a material her texture once it loads (the old flat colour stays until then).
export function usePathMaterial(material,kind){
  textures(kind).then(({map,normal})=>{
    material.map=map;material.normalMap=normal;material.normalScale.set(NORMAL[kind],NORMAL[kind]);
    material.roughness=ROUGH[kind];material.color.set('#ffffff');material.needsUpdate=true;
  }).catch(()=>{});
}

// World-aligned UVs (metres / 2) for a ground ribbon built in plan metres, and white vertex colours (alpha kept) so the texture shows true.
export function worldUVs(geometry,metresPerUnit=1){
  const p=geometry.attributes.position,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){uv[i*2]=p.getX(i)*metresPerUnit/2;uv[i*2+1]=p.getZ(i)*metresPerUnit/2;}
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
  const c=geometry.attributes.color;
  if(c){for(let i=0;i<c.count;i++){c.setX(i,1);c.setY(i,1);c.setZ(i,1);}c.needsUpdate=true;}
}
