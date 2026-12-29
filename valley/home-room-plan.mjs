// Original Sunpetal snap-grid construction planner. No scene or storage mutations.
export const GRID=2,LOT_MIN=-12,LOT_MAX=12,STORY=3;
const clamp=v=>Math.max(LOT_MIN,Math.min(LOT_MAX,v));
export function snapCorner(p){return {x:clamp(Math.round(p.x/GRID)*GRID),z:clamp(Math.round(p.z/GRID)*GRID)}}
function bounds(a,b,limit=LOT_MAX){a=snapCorner(a);b=snapCorner(b);let x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),z0=Math.min(a.z,b.z),z1=Math.max(a.z,b.z);if(x0===x1){if(x1===limit)x0-=GRID;else x1+=GRID}if(z0===z1){if(z1===limit)z0-=GRID;else z1+=GRID}return {x0,x1,z0,z1}}
const tile=(type,x,z,level,theme)=>({asset:type==='roof'?'homepart_'+theme+'_roof':'homepart_floor',x,z,yaw:0,offset:level*STORY+(type==='roof'?STORY:0),kind:type});
const edge=(type,x,z,yaw,level,theme)=>({asset:'homepart_'+theme+'_'+type,x,z,yaw,offset:level*STORY+.2,kind:type});
export function planConstruction(type,a,b,{level=0,theme='blossom'}={}){
 if(!['room','floor','wall','roof'].includes(type)||![0,1].includes(level))throw Error('Unknown build tool');
 if(type==='room'||type==='wall'){const safe=p=>({x:Math.max(-10,Math.min(10,p.x)),z:Math.max(-10,Math.min(10,p.z))});a=safe(a);b=safe(b)}
 if(type==='wall'){a=snapCorner(a);b=snapCorner(b);let dx=b.x-a.x,dz=b.z-a.z;if(Math.abs(dx)>=Math.abs(dz)){if(!dx)dx=a.x===10?-GRID:GRID;let lo=Math.min(a.x,a.x+dx),hi=Math.max(a.x,a.x+dx);return {width:hi-lo,depth:0,items:Array.from({length:(hi-lo)/GRID},(_,i)=>edge('wall',lo+i*GRID+1,a.z,0,level,theme))}}
  if(!dz)dz=a.z===10?-GRID:GRID;let lo=Math.min(a.z,a.z+dz),hi=Math.max(a.z,a.z+dz);return {width:0,depth:hi-lo,items:Array.from({length:(hi-lo)/GRID},(_,i)=>edge('wall',a.x,lo+i*GRID+1,Math.PI/2,level,theme))}}
 const {x0,x1,z0,z1}=bounds(a,b,type==='room'?10:LOT_MAX),items=[];
 for(let x=x0+1;x<x1;x+=GRID)for(let z=z0+1;z<z1;z+=GRID)items.push(tile(type==='roof'?'roof':'floor',x,z,level,theme));
 if(type==='room'){
  const doorX=x0+1+GRID*Math.floor(((x1-x0)/GRID-1)/2);
  for(let x=x0+1;x<x1;x+=GRID){items.push(edge('wall',x,z0,0,level,theme));items.push(edge(x===doorX?'door':'wall',x,z1,0,level,theme))}
  for(let z=z0+1;z<z1;z+=GRID){items.push(edge('wall',x0,z,Math.PI/2,level,theme));items.push(edge('wall',x1,z,Math.PI/2,level,theme))}
 }
 return {kind:type,level,theme,bounds:{x0,x1,z0,z1},width:x1-x0,depth:z1-z0,items};
}
export function samePlanPiece(item,e){
 if(!e.current||Math.abs((e.offset||0)-item.offset)>.035||Math.hypot(e.current.x-item.x,e.current.z-item.z)>.035)return false;
 if(item.kind==='floor')return ['floor','stonefloor','porch'].includes(e.part);
 if(item.kind==='roof')return ['roof','glassroof'].includes(e.part);
 if(!['wall','window','door','partition','arch','glasswall'].includes(e.part))return false;
 return Math.abs(Math.sin(e.current.yaw-item.yaw))<.03;
}
