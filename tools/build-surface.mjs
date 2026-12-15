// Bakes the painted-ground weights (world-terrain.js surfaceWeights) for the whole biome map into two RGBA images,
// one texel per 2.5 m like world-ground.bin, in three opaque RGB images (no data in alpha: Safari on iPhone premultiplies
// image alpha, which wiped the weights and drew black seams): surface_a (meadow, shaded, worn), surface_b (flower, dry mud,
// wet mud), surface_c (moss, how much is painted, unused). Run: node tools/build-surface.mjs, then the python step it prints.
import fs from 'fs';
import { surfaceWeights, worldGround, WORLD_HALF } from '../world-terrain.js';
import { HUB } from '../hub-layout.js';
const N=321,STEP=2.5,O=-WORLD_HALF;
const A=new Uint8Array(N*N*3),B=new Uint8Array(N*N*3),Cc=new Uint8Array(N*N*3);
for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const x=O+i*STEP,z=O+j*STEP,h=worldGround(x,z);
  const sx=(worldGround(x+1,z)-worldGround(x-1,z))/2,sz=(worldGround(x,z+1)-worldGround(x,z-1))/2,slope=1-1/Math.sqrt(1+sx*sx+sz*sz);
  const inVillage=x>HUB.x0+1&&x<HUB.x0+HUB.nx-2&&z>HUB.z0+1&&z<HUB.z0+HUB.nz-2;
  const {paint,w}=surfaceWeights(x,z,h,slope*3,inVillage);
  const k=(j*N+i)*3,q=v=>Math.round(Math.max(0,Math.min(1,v))*255);
  A[k]=q(w[0]);A[k+1]=q(w[1]);A[k+2]=q(w[2]);B[k]=q(w[3]);B[k+1]=q(w[4]);B[k+2]=q(w[5]);Cc[k]=q(w[6]);Cc[k+1]=q(paint);
}
fs.writeFileSync('/tmp/surface_a.raw',A);fs.writeFileSync('/tmp/surface_b.raw',B);fs.writeFileSync('/tmp/surface_c.raw',Cc);
console.log('python3 -c "from PIL import Image;[Image.frombytes(\'RGB\',(321,321),open(\'/tmp/surface_\'+k+\'.raw\',\'rb\').read()).save(\'environment/world/surface_\'+k+\'.png\',optimize=True) for k in \'abc\']"');
