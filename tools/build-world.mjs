// Bakes the biome map's ground (height in cm, colour) on a 2.5 m grid for the game: node tools/build-world.mjs
import fs from 'fs';
import { worldGround, worldColor, WORLD_HALF } from '../world-terrain.js';
const STEP=2.5,N=Math.round(WORLD_HALF*2/STEP)+1;
const h=new Float32Array(N*N);
for(let j=0;j<N;j++)for(let i=0;i<N;i++)h[j*N+i]=worldGround(-WORLD_HALF+i*STEP,-WORLD_HALF+j*STEP);
const out=Buffer.alloc(16+N*N*5);out.write('SPW1',0);out.writeUInt32LE(N,4);out.writeFloatLE(STEP,8);out.writeFloatLE(-WORLD_HALF,12);
for(let k=0;k<N*N;k++)out.writeInt16LE(Math.max(-32000,Math.min(32000,Math.round(h[k]*100))),16+k*2);
const co=16+N*N*2;
for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const k=j*N+i,g=(a,b)=>h[Math.min(N-1,Math.max(0,b))*N+Math.min(N-1,Math.max(0,a))];
  const slope=Math.hypot(g(i+1,j)-g(i-1,j),g(i,j+1)-g(i,j-1))/(2*STEP);
  const c=worldColor(-WORLD_HALF+i*STEP,-WORLD_HALF+j*STEP,h[k],slope);
  for(let q=0;q<3;q++)out.writeUInt8(Math.max(0,Math.min(255,Math.round(c[q]*255))),co+k*3+q);
}
fs.writeFileSync('environment/world/world-ground.bin',out);
let mn=1e9,mx=-1e9;for(const v of h){mn=Math.min(mn,v);mx=Math.max(mx,v);}
console.log('grid',N,'x',N,'height',mn.toFixed(1),'to',mx.toFixed(1),'m,',(out.length/1024|0),'KB');
