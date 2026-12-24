// Reuse the canonical Meadow's original hand-painted grass, its exact color
// grade and 3.7-metre tile scale. All plaza lawn patches use world-space UVs
// so the home lots and story garden match the surrounding turf.
const TILE=3.7;
export async function createPlazaGrass(T){
 // The matching Meadow hue/saturation/brightness grade is baked from the
 // original texture, avoiding a runtime Canvas filter that can upload as
 // black on some mobile/virtual GPUs.
 const url=new URL('./layout-assets/plaza_meadow_grass.webp',import.meta.url).href;
 try{
  const map=await new T.TextureLoader().loadAsync(url);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  const material=new T.MeshLambertMaterial({map,color:'#fff7df'});
  material.name='Canonical painted meadow lawn';return material;
 }catch(e){console.warn('Canonical plaza grass unavailable',e);return new T.MeshLambertMaterial({color:'#a4bd72'});}
}
export function plazaGrassPatch(T,geometry,material,x=0,z=0,y=0){
 // PlaneGeometry/CircleGeometry is drawn in local XY; turn its +Y into
 // world -Z, and sample the same texture coordinates at every shared point.
 const p=geometry.attributes.position,uv=geometry.attributes.uv;
 for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+x)/TILE,(p.getY(i)-z)/TILE);
 uv.needsUpdate=true;
 const mesh=new T.Mesh(geometry,material);
 mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);mesh.receiveShadow=true;mesh.name='Continuous painted meadow lawn';
 return mesh;
}
