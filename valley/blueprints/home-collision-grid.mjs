// Broad phase for downward rays and horizontal wall sweeps. It never changes
// physical collision tests; only excludes roots whose x/z bounds miss the query.
// Preserve original order for deterministic ray outcomes. Dynamic door bounding
// boxes refresh only that root's cells, not the entire home.
export function createHomeCollisionGrid(groups,{cellSize=1.5,epsilon=.003}={}){
 const grids=new Map(), memberships=new Map(),range=(lo,hi)=>[Math.floor((lo-epsilon)/cellSize),Math.floor((hi+epsilon)/cellSize)];
 const keys=(x0,z0,x1,z1)=>{const out=[];const [a,b]=range(x0,x1),[c,d]=range(z0,z1);for(let i=a;i<=b;i++)for(let j=c;j<=d;j++)out.push(i+','+j);return out};
 const insert=(g,r)=>{const b=r.box;if(!b||![b.min.x,b.min.z,b.max.x,b.max.z].every(Number.isFinite)||b.max.x<b.min.x||b.max.z<b.min.z){g.global.add(r);return []}const used=keys(b.min.x,b.min.z,b.max.x,b.max.z);for(const k of used){let set=g.cells.get(k);if(!set)g.cells.set(k,set=new Set());set.add(r)}return used};
 for(const roots of groups){const g={cells:new Map(),order:new Map(),global:new Set()};grids.set(roots,g);for(const [i,r] of roots.entries()){g.order.set(r,i);let list=memberships.get(r);if(!list)memberships.set(r,list=[]);list.push({g,used:insert(g,r)})}}
 function refresh(r){for(const rec of memberships.get(r)??[]){const {g,used}=rec;for(const k of used){const s=g.cells.get(k);s?.delete(r);if(!s?.size)g.cells.delete(k)}g.global.delete(r);rec.used=insert(g,r)}}
 function candidates(roots,x,z,r=0){const g=grids.get(roots);if(!g||!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(r)||r<0||roots.length!==g.order.size)return roots;const ks=keys(x-r,z-r,x+r,z+r);if(ks.length===1&&!g.global.size){const set=g.cells.get(ks[0]);return set?[...set].sort((a,b)=>g.order.get(a)-g.order.get(b)):[]}const out=new Set(g.global);for(const k of ks)for(const root of g.cells.get(k)??[])out.add(root);return [...out].sort((a,b)=>g.order.get(a)-g.order.get(b))}
 return {refresh,candidates,dispose(){grids.clear();memberships.clear()}};
}
