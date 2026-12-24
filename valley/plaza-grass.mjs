// Reuse the canonical Meadow's original hand-painted grass, its exact color
// grade and 3.7-metre tile scale. All plaza lawn patches use world-space UVs
// so the home lots and story garden match the surrounding turf.
const TILE=3.7;
export async function createPlazaGrass(T){
 const url=new URL('./layout-assets/meadow_grass.webp',import.meta.url).href;
 try{
  const im=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=url;});
  const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');
  ctx.filter='hue-rotate(21deg) saturate(.95) brightness(1.15)';ctx.drawImage(im,0,0,512,512);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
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
