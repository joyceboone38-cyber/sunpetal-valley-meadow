import test from 'node:test';
import assert from 'node:assert/strict';
import {walkable,extraObstacles,setResidentialGateFootprints,setResidentialFenceEnabled,setRearNeighborhood,setPlayerHomeObstacle,homeLots} from './town-square-plan.mjs';
import {HOME_GARDEN_LAYOUT,HOME_GARDEN_PATHS,homeGardenObstacles,curvePoints,withinPrivateLot,homeGardenDecorBlock} from './home-neighborhood-landscaping.mjs';
import {courtyardObstacles} from './home-gate-courtyard.mjs';
import {REAR_COTTAGES,REAR_LAYOUT,REAR_PATHS,REAR_DOORS,rearFootprints,rearCircles,curveRear,rearDecorBlock} from './residential-neighborhood.mjs';
const gate=[{minX:-3.58,maxX:-1.4103,minZ:-42.47,maxZ:-41.53},{minX:1.4103,maxX:3.58,minZ:-42.47,maxZ:-41.53}];
function setup(){setResidentialGateFootprints(gate);setResidentialFenceEnabled(true);setRearNeighborhood(rearFootprints(),-108);extraObstacles.splice(0,extraObstacles.length,...homeGardenObstacles(),...rearCircles(),...courtyardObstacles())}
const assertWalk=(points,label)=>{let last=points[0];for(const p of points){const n=Math.max(1,Math.ceil(Math.hypot(p[0]-last[0],p[1]-last[1])/.1));for(let i=1;i<=n;i++){const x=last[0]+(p[0]-last[0])*i/n,z=last[1]+(p[1]-last[1])*i/n;assert.ok(walkable(x,z),label+' blocked '+x.toFixed(2)+', '+z.toFixed(2))}last=p}}
test('gate, both player lot approaches, and all rear routes share actual collision',()=>{setup();assertWalk([[0,-37],[0,-45.4]],'gate');for(const p of HOME_GARDEN_PATHS)assertWalk(curvePoints(p.points),p.id);assertWalk([[0,-74.2],[0,-74.15]],'seam');for(const p of REAR_PATHS)assertWalk(curveRear(p.points,p.closed),p.id);for(const p of REAR_DOORS)assert.ok(walkable(p.x,p.z),p.name);assert.equal(REAR_COTTAGES.length,6);assert.ok(REAR_LAYOUT.length>100);assert.ok(HOME_GARDEN_LAYOUT.length>150)});
test('shared garden preserves private lot editing and fixed rear buildings',()=>{setup();for(const p of HOME_GARDEN_LAYOUT){const dx=(Math.abs(Math.cos(p.yaw))*p.w+Math.abs(Math.sin(p.yaw))*p.d)/2,dz=(Math.abs(Math.sin(p.yaw))*p.w+Math.abs(Math.cos(p.yaw))*p.d)/2;for(const lot of homeLots)assert.ok(Math.abs(p.x-lot.x)>=lot.w/2+dx-.02||Math.abs(p.z-lot.z)>=lot.d/2+dz-.02,JSON.stringify(p));}for(const h of REAR_COTTAGES){assert.equal(walkable(h.x,h.z),false);assert.ok(rearDecorBlock(h.x,h.z,.5))}for(const lot of homeLots)assert.equal(homeGardenDecorBlock(lot.x,lot.z,.8),null);assert.ok(walkable(0,-75));assert.equal(walkable(0,-109),false);});
test('every authored rear route stays connected by actual player-sized walk steps from gate',()=>{setup();
 const minX=-47,maxX=47,minZ=-107,maxZ=-38,step=.5,nx=Math.round((maxX-minX)/step)+1,nz=Math.round((maxZ-minZ)/step)+1;
 const seen=new Uint8Array(nx*nz),queue=new Int32Array(nx*nz),idx=(x,z)=>Math.round((z-minZ)/step)*nx+Math.round((x-minX)/step);
 let read=0,write=0;const start=idx(0,-39);seen[start]=1;queue[write++]=start;
 while(read<write){const i=queue[read++],a=i%nx,b=Math.floor(i/nx);for(const [da,db] of [[0,1],[0,-1],[1,0],[-1,0]]){const x=a+da,z=b+db,j=z*nx+x;if(x<0||x>=nx||z<0||z>=nz||seen[j])continue;const wx=minX+x*step,wz=minZ+z*step;if(!walkable(wx,wz)||!walkable(wx-da*step*.5,wz-db*step*.5))continue;seen[j]=1;queue[write++]=j;}}
 for(const p of [{x:-16,z:-51.6},{x:16,z:-51.6},...REAR_DOORS,...REAR_PATHS.map(p=>({x:p.points.at(-1)[0],z:p.points.at(-1)[1]}))])assert.ok(seen[idx(p.x,p.z)],JSON.stringify(p));
 assert.ok(write>10000);console.log('Connected actual walking grid',write);
});
