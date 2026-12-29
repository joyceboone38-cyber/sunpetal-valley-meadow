// Personal workshop terrain. Pure deterministic heightfield transactions; no imports
// from the live world or furniture stores, no mutation of existing saves.
export const TERRAIN_STORE='sunpetal-personal-terrain-v1';
export const LOT_HALF=12, CELL=.5, SEGMENTS=48, SIDE=SEGMENTS+1, VERTICES=SIDE*SIDE;
const CELLS=SEGMENTS*SEGMENTS, MIN_CM=-160, MAX_CM=180, MIN_WATER=.28, MAX_FEATURES=18, MAX_HISTORY=8;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const index=(i,j)=>j*SIDE+i, cellIndex=(i,j)=>j*SEGMENTS+i;
const coord=i=>i*CELL-LOT_HALF;
const inside=(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=LOT_HALF&&Math.abs(z)<=LOT_HALF;
const cloneFeature=f=>({...f,cells:f.cells.slice(),indices:f.indices.slice(),before:f.before.slice(),rect:f.rect?.slice()??null});
export function flatTerrain(){return {heights:new Int16Array(VERTICES),water:[],nextId:1}}
export function cloneTerrain(s){return {heights:new Int16Array(s.heights),water:s.water.map(cloneFeature),nextId:s.nextId}}
export function terrainChanged(s){return s.water.length>0||s.heights.some(h=>h!==0)}
const point=x=>Math.round((x+LOT_HALF)/CELL);
function quad(i,j){return [index(i,j),index(i+1,j),index(i,j+1),index(i+1,j+1)]}
function cellXY(n){return [n%SEGMENTS,Math.floor(n/SEGMENTS)]}
function vertexXY(n){return [n%SIDE,Math.floor(n/SIDE)]}
function sample(s,x,z){
 if(!inside(x,z))return {i:0,j:0,u:0,v:0,out:true};
 const X=(x+LOT_HALF)/CELL,Z=(z+LOT_HALF)/CELL,i=Math.min(SEGMENTS-1,Math.floor(X)),j=Math.min(SEGMENTS-1,Math.floor(Z));
 return {i,j,u:clamp(X-i,0,1),v:clamp(Z-j,0,1),out:false}
}
const cellLookup=new WeakMap();
function featureAtCell(s,i,j){let map=cellLookup.get(s);if(!map){map=new Map();for(const f of s.water)for(const n of f.cells)map.set(n,f);cellLookup.set(s,map)}return map.get(cellIndex(i,j))??null}
export function terrainHeight(s,x,z){
 const q=sample(s,x,z);if(q.out)return 0;
 const {i,j,u,v}=q,f=featureAtCell(s,i,j);
 // A pool is an actual topological hole with a vertical liner and flat bottom,
 // rather than a stretched terrain ramp that would visually spill water.
 if(f?.kind==='pool'&&x>coord(f.rect[0])+1e-5&&x<coord(f.rect[2])-1e-5&&z>coord(f.rect[1])+1e-5&&z<coord(f.rect[3])-1e-5)return f.bottomCm/100;
 const [a,b,c,d]=quad(i,j).map(k=>s.heights[k]/100);
 return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)
}
export function waterAt(s,x,z,{includeDry=false}={}){
 const q=sample(s,x,z);if(q.out)return null;const f=featureAtCell(s,q.i,q.j);if(!f)return null;
 const h=terrainHeight(s,x,z),level=f.levelCm/100,depth=Math.max(0,level-h);
 if(!includeDry&&f.kind!=='pool'&&depth<.006)return null;
 return {id:f.id,kind:f.kind,level,depth,feature:f}
}
export function terrainWalkable(s,x,z,r=.22){
 if(!inside(x,z))return true;
 const h=terrainHeight(s,x,z);for(const [dx,dz] of [[0,0],[r,0],[-r,0],[0,r],[0,-r]]){
  const a=x+dx,b=z+dz;if(!inside(a,b))continue;
  const w=waterAt(s,a,b);
  // Natural shallow pond margins can be waded. Pools have vertical walls and
  // no ladder/swim system yet, so every pool interior is a deliberate obstacle.
  if(w&&(w.kind==='pool'||w.depth>MIN_WATER))return false;
  if(Math.abs(terrainHeight(s,a,b)-h)>.25)return false;
 }return true
}
function finiteRect(r){return r&&[r.x,r.z,r.hx,r.hz].every(Number.isFinite)&&r.hx>=0&&r.hz>=0}
export function inProtectedRect(x,z,r,pad=0){const a=r.yaw||0,c=Math.cos(a),s=Math.sin(a),dx=x-r.x,dz=z-r.z;return Math.abs(dx*c-dz*s)<=r.hx+pad&&Math.abs(dx*s+dz*c)<=r.hz+pad}
// Keep the authored town path and lot sign on flat ground; lock a narrow seam
// on all sides so sculpted terrain cannot tear the village's surrounding lawn.
export const FIXED_TERRAIN_RECTS=Object.freeze([{x:0,z:10,hx:12,hz:2.25,yaw:0,label:'Front access path and lot sign'}]);
function fixedVertex(i,j){return i<=1||i>=SEGMENTS-1||j<=1||j>=SEGMENTS-1||coord(j)>=7.5}
function blockVertex(n,rects){
 const [i,j]=vertexXY(n),x=coord(i),z=coord(j);
 if(fixedVertex(i,j))return 'Keep the lot boundary and front access path flat.';
 for(const r of rects)if(finiteRect(r)&&inProtectedRect(x,z,r,.32))return 'Keep '+(r.label||'placed furniture and foundations')+' clear. Move the item first.';
 return null
}
function footprintFor(e,t=e.current,prefabFootprints){
 if(!t||![t.x,t.z].every(Number.isFinite))return [];
 if((e.homePrefab||e.asset?.homePrefab||String(e.raw||'').startsWith('npchome_'))&&prefabFootprints){
  const p=prefabFootprints(e,t);if(p?.length)return p.map(r=>({...r,label:e.name||'the existing house'}))
 }
 const w=Math.max(.12,Number.isFinite(e.w)?e.w:2*(e.r||.5)),d=Math.max(.12,Number.isFinite(e.d)?e.d:2*(e.r||.5));
 return [{x:t.x,z:t.z,hx:w/2,hz:d/2,yaw:t.yaw||0,label:e.name||'the placed item'}]
}
export function protectedFootprints(entries=[],prefabFootprints=null,extra=[]){
 return [...extra,...entries.filter(e=>e.scope==='home-lot'&&e.current&&!e.isNew).flatMap(e=>footprintFor(e,e.current,prefabFootprints))]
}
function pathSamples(path){
 const out=[];let previous=null;
 for(const p of path||[]){if(!p||![p.x,p.z].every(Number.isFinite))continue;
  if(!previous){out.push(p);previous=p;continue;}
  const n=Math.max(1,Math.ceil(Math.hypot(p.x-previous.x,p.z-previous.z)/(CELL*.6)));
  for(let i=1;i<=n;i++){const t=i/n;out.push({x:previous.x+(p.x-previous.x)*t,z:previous.z+(p.z-previous.z)*t})}
  previous=p
 }return out
}
function boundsOfCells(cells){let i0=SEGMENTS,j0=SEGMENTS,i1=0,j1=0;for(const c of cells){const [i,j]=cellXY(c);i0=Math.min(i0,i);j0=Math.min(j0,j);i1=Math.max(i1,i+1);j1=Math.max(j1,j+1)}return [i0,j0,i1,j1]}
function affectedFromCells(cells){const next=new Set;for(const c of cells){const [i,j]=cellXY(c);for(const n of quad(i,j))next.add(n)}return [...next].sort((a,b)=>a-b)}
function radiusCells(path,r){
 const cells=[];for(let j=0;j<SEGMENTS;j++)for(let i=0;i<SEGMENTS;i++){
  const x=coord(i)+CELL/2,z=coord(j)+CELL/2;
  if(path.some(p=>Math.hypot(x-p.x,z-p.z)<=r))cells.push(cellIndex(i,j))
 }return cells
}
function rectangleCells(a,b){
 const i0=clamp(Math.floor((Math.min(a.x,b.x)+LOT_HALF)/CELL),0,SEGMENTS),j0=clamp(Math.floor((Math.min(a.z,b.z)+LOT_HALF)/CELL),0,SEGMENTS),i1=clamp(Math.ceil((Math.max(a.x,b.x)+LOT_HALF)/CELL),0,SEGMENTS),j1=clamp(Math.ceil((Math.max(a.z,b.z)+LOT_HALF)/CELL),0,SEGMENTS);
 const cells=[];for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++)cells.push(cellIndex(i,j));return {rect:[i0,j0,i1,j1],cells}
}
function touchedCells(indices){const set=new Set;for(const n of indices){const [i,j]=vertexXY(n);for(let dz=-1;dz<=0;dz++)for(let dx=-1;dx<=0;dx++){const a=i+dx,b=j+dz;if(a>=0&&a<SEGMENTS&&b>=0&&b<SEGMENTS)set.add(cellIndex(a,b))}}return [...set]}
function lockedWater(s){return new Set(s.water.flatMap(f=>f.indices))}
function boundaryVertices(cells,indices){
 const set=new Set(cells);return indices.filter(n=>{const [i,j]=vertexXY(n);for(let dz=-1;dz<=0;dz++)for(let dx=-1;dx<=0;dx++){const a=i+dx,b=j+dz;if(a<0||b<0||a>=SEGMENTS||b>=SEGMENTS||!set.has(cellIndex(a,b)))return true}return false})
}
const failure=(reason,cells=[],indices=[])=>({ok:false,reason,cells,indices});
const ok=(state,cells,indices,summary)=>({ok:true,state,cells,indices,summary})
export function planTerrainStroke(state,{tool,path,radius=1.8,strength=.30,depth=.75}={},protectedRects=[]){
 if(!['raise','lower','smooth','flatten','pond','pool','erase'].includes(tool))return failure('Choose a terrain tool.');
 const sampled=pathSamples(path);if(!sampled.length)return failure('Tap or drag on the lot.');
 const a=sampled[0],b=sampled.at(-1);
 if(!inside(a.x,a.z)||!inside(b.x,b.z))return failure('Keep the brush within your 24 × 24m lot.');
 const next=cloneTerrain(state);
 if(tool==='erase'){
  // Tap a wet surface or its carved bank; erase fills the excavation back to its original terrain.
  const f=waterAt(state,b.x,b.z,{includeDry:true})?.feature;
  if(!f)return failure('Tap a pond or pool to remove it and restore the original ground.');
  for(const n of f.indices){const err=blockVertex(n,protectedRects);if(err)return failure(err,f.cells,f.indices)}
  f.indices.forEach((n,i)=>next.heights[n]=f.before[i]);next.water=next.water.filter(x=>x.id!==f.id);
  return ok(next,f.cells,f.indices,(f.kind==='pool'?'Pool':'Pond')+' removed; original ground restored.')
 }
 radius=clamp(Number(radius)||1.8,.5,4.5);strength=clamp(Number(strength)||.30,.08,.70);depth=clamp(Number(depth)||.75,.30,1.30);
 const locked=lockedWater(state);
 if(tool==='pond'||tool==='pool'){
  if(state.water.length>=MAX_FEATURES)return failure('This lot already has '+MAX_FEATURES+' water features.');
  let cells,rect=null;
  if(tool==='pool'){({rect,cells}=rectangleCells(a,b));const w=(rect[2]-rect[0])*CELL,d=(rect[3]-rect[1])*CELL;if(w<2||d<2||w>9||d>9)return failure('Drag a pool between 2 × 2m and 9 × 9m.',cells)}
  else{cells=radiusCells(sampled,Math.max(1.25,radius));if(cells.length<8||cells.length>360)return failure('Use a smaller organic pond brush (maximum 90m²).',cells)}
  const indices=affectedFromCells(cells);for(const n of indices){const err=blockVertex(n,protectedRects);if(err)return failure(err,cells,indices);if(locked.has(n))return failure('Water features cannot touch or overlap. Remove the existing water first.',cells,indices)}
  const rim=boundaryVertices(cells,indices),rimSet=new Set(rim),rimHeights=rim.map(n=>state.heights[n]);if(!rim.length)return failure('This water feature needs a bank.',cells,indices);
  const min=Math.min(...rimHeights),max=Math.max(...rimHeights),rimCm=tool==='pool'?Math.round(rimHeights.reduce((a,b)=>a+b,0)/rim.length):min;
  if(tool==='pool'&&max-min>22)return failure('Flatten the pool site first so the rim is level.',cells,indices);
  if(tool==='pond'&&max-min>65)return failure('Smooth or flatten the pond bank before filling.',cells,indices);
  const levelCm=rimCm-(tool==='pool'?9:5),bottomCm=rimCm-Math.round(depth*100);
  if(bottomCm<MIN_CM)return failure('This excavation is too deep. Raise the site or reduce Depth.',cells,indices);
  const inner=indices.filter(n=>!rimSet.has(n));if(!inner.length)return failure('Make a wider water feature.',cells,indices);
  if(tool==='pool'){for(const n of indices)next.heights[n]=rimSet.has(n)?rimCm:bottomCm;}
  else{
   // Natural shoreline: leave existing bank vertices intact, slope the next
   // ring to shallow water, and carve the deeper interior using rim distance.
   const reach=Math.max(1.25,radius)-.20;
   for(const n of inner){const [i,j]=vertexXY(n),x=coord(i),z=coord(j);let distance=Infinity;for(const p of sampled)distance=Math.min(distance,Math.hypot(x-p.x,z-p.z));const t=clamp((reach-distance)/Math.max(.70,reach*.72),0,1),blend=t*t*(3-2*t),target=Math.round(rimCm-(rimCm-bottomCm)*blend);next.heights[n]=Math.min(state.heights[n],Math.max(bottomCm,target))}
  }
  const f={id:tool+'-'+next.nextId++,kind:tool,cells,indices,before:indices.map(n=>state.heights[n]),rect,levelCm,bottomCm,rimCm};next.water.push(f);
  return ok(next,cells,indices,tool==='pool'?'Pool placed · '+((rect[2]-rect[0])*CELL)+' × '+((rect[3]-rect[1])*CELL)+'m.': 'Organic pond placed.')
 }
 const flatten=terrainHeight(state,a.x,a.z)*100,targetIndices=[],heightChanges=[];
 for(let j=0;j<SIDE;j++)for(let i=0;i<SIDE;i++){
  const x=coord(i),z=coord(j);let d=Infinity;
  for(const p of sampled)d=Math.min(d,Math.hypot(x-p.x,z-p.z));
  if(d>=radius)continue;const t=1-d/radius,w=t*t*(3-2*t),n=index(i,j);let target=state.heights[n];
  if(tool==='raise'||tool==='lower')target+=(tool==='raise'?1:-1)*strength*100*w;
  else if(tool==='flatten')target+=(flatten-target)*clamp(strength/.45,0,1)*w;
  else{
   let total=0,c=0;for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const a=i+dx,b=j+dz;if(a>=0&&b>=0&&a<SIDE&&b<SIDE){total+=state.heights[index(a,b)];c++}}
   target+=(total/c-target)*clamp(strength/.45,0,1)*w;
  }
  const cm=clamp(Math.round(target),MIN_CM,MAX_CM);if(cm===state.heights[n])continue;targetIndices.push(n);heightChanges.push(cm)
 }
 const cells=touchedCells(targetIndices);if(!targetIndices.length)return failure('No height change. Widen the brush or choose a new area.',cells);
 for(const n of targetIndices){const err=blockVertex(n,protectedRects);if(err)return failure(err,cells,targetIndices);if(locked.has(n))return failure('Erase this pond or pool before changing its bank.',cells,targetIndices)}
 targetIndices.forEach((n,i)=>next.heights[n]=heightChanges[i]);
 return ok(next,cells,targetIndices,({raise:'Raised',lower:'Lowered',smooth:'Smoothed',flatten:'Flattened'})[tool]+' '+targetIndices.length+' terrain points.')
}
// Object placement safety. Existing structures are never automatically sunk,
// lifted, or nudged by terrain changes. New foundations require a level pad;
// other items require a stable footprint and cannot be placed on water banks.
const STRUCTURE=new Set(['floor','stonefloor','porch','wall','door','window','glasswall','partition','arch','post','roof','glassroof','rail','beam','step','stairs','chimney']);
export function validateTerrainPlacement(state,e,t,entries=[],prefabFootprints=null){
 if(!t||![t.x,t.z].every(Number.isFinite))return null;
 const rects=footprintFor(e,t,prefabFootprints),struct=!!(e.homePrefab||e.asset?.homePrefab||STRUCTURE.has(e.part)),locked=lockedWater(state);
 for(const r of rects){
  let low=Infinity,high=-Infinity;const c=Math.cos(r.yaw||0),s=Math.sin(r.yaw||0);
  const nx=Math.max(2,Math.ceil(r.hx*2/.28)),nz=Math.max(2,Math.ceil(r.hz*2/.28));
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
   const dx=-r.hx+(2*r.hx*i/nx),dz=-r.hz+(2*r.hz*j/nz),x=r.x+dx*c+dz*s,z=r.z-dx*s+dz*c;
   if(!inside(x,z))continue;
   const v=terrainHeight(state,x,z);low=Math.min(low,v);high=Math.max(high,v);
   if(waterAt(state,x,z,{includeDry:true})||locked.has(index(clamp(point(x),0,SEGMENTS),clamp(point(z),0,SEGMENTS))))return 'Keep ponds, pools and their banks clear of building pieces and furniture.';
  }
  if(Number.isFinite(low)&&high-low>(struct ? .065 : .22))return struct?'Flatten a level terrain pad before placing the foundation or structure.':'Smooth or flatten this uneven area before placing furniture.';
 }
 if(struct){
  // Neighboring wall/foundation cells must agree in elevation, not create floating seams.
  const h=terrainHeight(state,t.x,t.z);
  for(const x of entries){if(x===e||x.id===e.id||!x.current||!STRUCTURE.has(x.part))continue;
   const d=Math.hypot(x.current.x-t.x,x.current.z-t.z);if(d<2.12&&Math.abs(terrainHeight(state,x.current.x,x.current.z)-h)>.075)return 'Flatten adjoining construction cells to the same elevation.';
  }
 }
 return null
}
function encodeState(s){return {h:Array.from(s.heights),w:s.water.map(cloneFeature),n:s.nextId}}
const validCell=n=>Number.isInteger(n)&&n>=0&&n<CELLS,validVertex=n=>Number.isInteger(n)&&n>=0&&n<VERTICES,validHeight=n=>Number.isInteger(n)&&n>=MIN_CM&&n<=MAX_CM;
function decodeState(raw){
 if(!raw||!Array.isArray(raw.h)||raw.h.length!==VERTICES||!raw.h.every(validHeight)||!Array.isArray(raw.w)||raw.w.length>MAX_FEATURES)return null;
 const water=[],keys=new Set(),occupied=new Set();
 for(const f of raw.w){
  if(!f||typeof f.id!=='string'||keys.has(f.id)||!['pond','pool'].includes(f.kind)||!Array.isArray(f.cells)||!f.cells.length||f.cells.length>400||!f.cells.every(validCell)||!Array.isArray(f.indices)||!f.indices.every(validVertex)||!Array.isArray(f.before)||f.before.length!==f.indices.length||!f.before.every(validHeight)||![f.levelCm,f.bottomCm,f.rimCm].every(validHeight)||f.bottomCm>=f.levelCm)return null;
  if(f.kind==='pool'&&(!Array.isArray(f.rect)||f.rect.length!==4||!f.rect.every(n=>Number.isInteger(n)&&n>=0&&n<=SEGMENTS)||f.rect[0]>=f.rect[2]||f.rect[1]>=f.rect[3]))return null;
  if(new Set(f.cells).size!==f.cells.length||new Set(f.indices).size!==f.indices.length||f.indices.some(n=>occupied.has(n)||fixedVertex(...vertexXY(n))))return null;
  const affected=affectedFromCells(f.cells);if(affected.length!==f.indices.length||affected.some(n=>!f.indices.includes(n)))return null;
  if(f.kind==='pool'){const [a,b,c,d]=f.rect,expected=[];for(let j=b;j<d;j++)for(let i=a;i<c;i++)expected.push(cellIndex(i,j));if(expected.length!==f.cells.length||expected.some(n=>!f.cells.includes(n)))return null;}
  keys.add(f.id);for(const n of f.indices)occupied.add(n);water.push(cloneFeature(f))
 }
 const heights=new Int16Array(raw.h);for(let j=0;j<SIDE;j++)for(let i=0;i<SIDE;i++)if(fixedVertex(i,j)&&heights[index(i,j)]!==0)return null;
 return {heights,water,nextId:Number.isInteger(raw.n)&&raw.n>0?raw.n:water.length+1}
}
const isRegion=r=>/^home-lot-(joy|tay)$/.test(String(r));
export function readTerrain(region,storage=globalThis.localStorage){
 if(!isRegion(region))return {state:flatTerrain(),past:[],future:[],warning:'Terrain editing is available only on personal lots.'};
 try{const raw=JSON.parse(storage?.getItem(TERRAIN_STORE)||'{}')[region];if(!raw)return {state:flatTerrain(),past:[],future:[],warning:null};
  if(raw.version!==1||!decodeState(raw.state))return {state:flatTerrain(),past:[],future:[],warning:'Saved terrain could not be read; original furniture saves are untouched.'};
  const states=a=>Array.isArray(a)?a.slice(-MAX_HISTORY).map(x=>decodeState(x)).filter(Boolean):[];
  return {state:decodeState(raw.state),past:states(raw.past),future:states(raw.future),warning:null}
 }catch{return {state:flatTerrain(),past:[],future:[],warning:'Saved terrain could not be read; original furniture saves are untouched.'}}
}
function saveTerrain(region,state,past,future,storage){
 if(!isRegion(region))return false;
 try{let all=JSON.parse(storage?.getItem(TERRAIN_STORE)||'{}');if(!all||typeof all!=='object'||Array.isArray(all))return false;
  all[region]={version:1,state:encodeState(state),past:past.slice(-MAX_HISTORY).map(encodeState),future:future.slice(-MAX_HISTORY).map(encodeState)};storage.setItem(TERRAIN_STORE,JSON.stringify(all));return true
 }catch{return false}
}
function changedVertices(a,b){const out=new Set;for(let i=0;i<VERTICES;i++)if(a.heights[i]!==b.heights[i])out.add(i);
 const A=new Map(a.water.map(f=>[f.id,f])),B=new Map(b.water.map(f=>[f.id,f]));for(const f of a.water)if(!B.has(f.id))f.indices.forEach(n=>out.add(n));for(const f of b.water)if(!A.has(f.id))f.indices.forEach(n=>out.add(n));return [...out]}
export function createTerrainSession(region,storage=globalThis.localStorage){
 const loaded=readTerrain(region,storage);let state=loaded.state,past=loaded.past,future=loaded.future,revision=0;
 function commitPlan(plan,protect=[]){if(!plan?.ok)return plan?.reason||'Invalid terrain stroke.';const diff=changedVertices(state,plan.state);
  for(const n of diff){const err=blockVertex(n,protect);if(err)return err}
  const nextPast=[...past,cloneTerrain(state)].slice(-MAX_HISTORY);if(!saveTerrain(region,plan.state,nextPast,[],storage))return 'Could not save terrain. Your lot was not changed.';
  state=cloneTerrain(plan.state);past=nextPast;future=[];revision++;return null
 }
 function history(back,protect=[]){const src=back?past:future;if(!src.length)return 'No terrain '+(back?'undo':'redo')+' yet.';const target=src.at(-1),diff=changedVertices(state,target);
  for(const n of diff){const err=blockVertex(n,protect);if(err)return 'Cannot '+(back?'undo':'redo')+' while this area contains a placed item. '+err}
  const P=back?past.slice(0,-1):[...past,cloneTerrain(state)].slice(-MAX_HISTORY),F=back?[...future,cloneTerrain(state)].slice(-MAX_HISTORY):future.slice(0,-1);
  if(!saveTerrain(region,target,P,F,storage))return 'Could not save terrain. Your lot was not changed.';
  state=cloneTerrain(target);past=P;future=F;revision++;return null
 }
 return {get state(){return state},get warning(){return loaded.warning},get revision(){return revision},heightAt:(x,z)=>terrainHeight(state,x,z),waterAt:(x,z,opt)=>waterAt(state,x,z,opt),plan:(cmd,protect)=>planTerrainStroke(state,cmd,protect),commitPlan,undo:protect=>history(true,protect),redo:protect=>history(false,protect),canUndo:()=>past.length>0,canRedo:()=>future.length>0}
}
export const terrainInternals={index,cellIndex,coord,cellXY,vertexXY,quad,featureAtCell,MIN_WATER,boundsOfCells};
