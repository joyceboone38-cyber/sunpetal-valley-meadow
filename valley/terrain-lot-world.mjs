// Optional village projection of previously saved PERSONAL terrain only.
// No shared plaza/biome edit, no mutation of catalog/placement saves.
import {LOT_HALF,readTerrain,terrainChanged,terrainHeight,terrainWalkable,waterAt} from './terrain-model.mjs?v=terrain-1';
import {createTerrainView} from './terrain-view.mjs?v=terrain-1';
const LOT_SOURCE='sunpetal-player-lot-source-v1',CAT='sunpetal-build-catalog-placements-v1',EDITS='sunpetal-connected-decor-v1';
const centers={joy:{x:-16,z:-62},tay:{x:16,z:-62}};
function readJSON(storage,key,empty){try{return JSON.parse(storage?.getItem(key)||'null')??empty}catch{return empty}}
export function savedVillageProtection(owner,storage=globalThis.localStorage){
 const center=centers[owner];if(!center)return [];
 const edits=readJSON(storage,EDITS,{}).village||{},records=readJSON(storage,CAT,{}).village||[],out=[],ids=new Set();
 function add(t,label,r){if(!t||![t.x,t.z].every(Number.isFinite))return;const x=t.x-center.x,z=t.z-center.z;if(Math.abs(x)>LOT_HALF+r||Math.abs(z)>LOT_HALF+r)return;out.push({x,z,hx:r,hz:r,yaw:0,label})}
 for(const rec of Array.isArray(records)?records:[]){
  if(rec?.scope!=='outdoors')continue;ids.add(rec.id);const t=edits[rec.id]||rec;
  const large=/tree|wall|bench|shelter|house|fence|path|rock/i.test(rec.asset||'');
  // Catalog raw dimensions are not present in this save; conservatively keep
  // its support neighborhood clear, including attached collection children.
  let r=large?2.1:1.35;for(const c of rec.children||[])if([c.dx,c.dz].every(Number.isFinite))r=Math.max(r,Math.hypot(c.dx,c.dz)+1.25);
  add(t,'a saved village decoration',Math.min(5,r))
 }
 for(const [id,t] of Object.entries(edits))if(!ids.has(id)&&id.startsWith('outdoors|'))add(t,'a moved original village decoration',1.65);
 return out
}
export function activeWorkshopTerrains(lots,storage=globalThis.localStorage){
 const source=readJSON(storage,LOT_SOURCE,{}),out=new Map();
 for(const lot of lots||[]){const owner=lot.player;if(source[owner]!=='workshop')continue;const r=readTerrain('home-lot-'+owner,storage);
  if(r.warning||!terrainChanged(r.state))continue;out.set(owner,{lot,state:r.state})}
 return out
}
export function terrainLotAt(active,x,z){
 for(const row of active.values()){const dx=x-row.lot.x,dz=z-row.lot.z;if(Math.abs(dx)<=LOT_HALF&&Math.abs(dz)<=LOT_HALF)return {...row,localX:dx,localZ:dz}}
 return null
}
export function villageTerrainGround(active,x,z,fallback=.025){const row=terrainLotAt(active,x,z);return row?.state?.heights?.length?(.025+terrainHeight(row.state,row.localX,row.localZ)):fallback}
export function villageTerrainBlocked(active,x,z,r=.22){const row=terrainLotAt(active,x,z);return !!row&&!terrainWalkable(row.state,row.localX,row.localZ,r)}
export function villageTerrainDecorBlock(active,x,z,r=.25){
 const row=terrainLotAt(active,x,z);if(!row)return null;const h=terrainHeight(row.state,row.localX,row.localZ);
 for(const [dx,dz] of [[0,0],[r,0],[-r,0],[0,r],[0,-r],[r*.7,r*.7],[-r*.7,-r*.7]]){
  const a=row.localX+dx,b=row.localZ+dz;
  if(waterAt(row.state,a,b,{includeDry:true}))return 'Leave the pond, pool and bank clear. Use the custom workshop for terrain.';
  if(Math.abs(terrainHeight(row.state,a,b)-h)>.22)return 'Flatten an area in the custom workshop before placing a decoration.'
 }return null
}
// The original plaza lawn is a flat XY plane rotated into XZ. Punch holes
// ONLY below active edited player-lot patches to reveal excavated terrain.
export function villageLandGeometry(T,active,width=106,depth=168,centerX=0,centerZ=-25){
 if(!active.size)return new T.PlaneGeometry(width,depth);
 const shape=new T.Shape();shape.moveTo(-width/2,-depth/2);shape.lineTo(width/2,-depth/2);shape.lineTo(width/2,depth/2);shape.lineTo(-width/2,depth/2);shape.closePath();
 for(const {lot} of active.values()){
  const x=lot.x-centerX,y=-(lot.z-centerZ),p=new T.Path();
  p.moveTo(x-LOT_HALF,y-LOT_HALF);p.lineTo(x-LOT_HALF,y+LOT_HALF);p.lineTo(x+LOT_HALF,y+LOT_HALF);p.lineTo(x+LOT_HALF,y-LOT_HALF);p.closePath();shape.holes.push(p)
 }return new T.ShapeGeometry(shape)
}
export function mountActiveLotTerrain({T,root,active,lot,grassMap=null}){
 const item=active.get(lot.player);if(!item)return null;
 return createTerrainView({T,scene:root,session:{state:item.state},worldX:lot.x,worldZ:lot.z,worldY:.025,grassMap,grid:false})
}
