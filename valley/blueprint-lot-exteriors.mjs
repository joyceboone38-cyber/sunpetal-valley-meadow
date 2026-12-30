import {outdoorBlueprintPlacement} from './authored-lot-decor.mjs?v=actual-edit-1';
// Exact approved blueprint modules, not a scaled procedural house substitute.
import {BlueprintCatalog,BlueprintScene} from './blueprints/blueprint-runtime.mjs?v=life-1';
import {repairDoorLandings} from './blueprints/functional-doors.mjs?v=life-1';
import {ProductionStore} from './blueprints/production-state.mjs?v=actual-edit-1';
const HOME_ENTRY=Object.freeze({H01:[1,5.2,0,1],H02:[0,5.2,0,1],H03:[2,4.8,0,1],H04:[-7.7,-1,-1,0],H05:[-2,5.4,0,1],H06:[-1,3.8,0,1],H07:[-3,6.3,0,1],H08:[-1,8,0,1]});
const layer=p=>(p.layer||'').toLowerCase(),room=p=>(p.room||'').toLowerCase();
export const blueprintOutdoorDressing=outdoorBlueprintPlacement;
export function blueprintExteriorRoot(p){const l=layer(p),r=room(p);return p.role==='roof'||l.includes('roof')||l.startsWith('exterior')||l.startsWith('door exterior')||l.startsWith('foundation')||l.startsWith('porch')||l.startsWith('balcony')||l.startsWith('patio')||l.startsWith('terrace')||blueprintOutdoorDressing(p)||p.role==='door'&&/entry|porch|courtyard|terrace|patio|exterior|balcony/i.test(r)||/21_Exterior_Steps/.test(p.assetName)}
export function blueprintResidenceLayout(lot,m){
 const b=m.boundsGame,x=lot.x-(b[0][0]+b[1][0])/2,z=lot.z-1.2-(b[0][2]+b[1][2])/2;
 if(b[1][0]-b[0][0]>lot.w-.2||b[1][2]-b[0][2]>lot.d-2.7)throw Error('Selected blueprint does not fit the home lot.');
 const F=Array.isArray(m.floorElevations)?m.floorElevations[0]:m.floorElevations,rects=[];
 // Interior ground tiles only: preserve actual courtyard, wrap-around porch and open terrace.
 for(const p of m.placements){if(p.role!=='floor'||layer(p)!=='floor'||p.actualBoundsGame[1][1]>F+.22||!/(?:Oak_Floor_Tile|Floor_Tile)/i.test(p.assetName))continue;const [a,c]=p.actualBoundsGame;rects.push({x:x+(a[0]+c[0])/2,z:z+(a[2]+c[2])/2,hx:(c[0]-a[0])/2,hz:(c[2]-a[2])/2});}
 if(!rects.length)throw Error('No approved ground-floor collision footprint');
 const [ex,ez,dx,dz]=HOME_ENTRY[m.id]||[0,b[1][2]+.6,0,1];let entry={x:x+ex,z:z+ez};
 const blocked=(p)=>rects.some(r=>Math.abs(p.x-r.x)<r.hx+.30&&Math.abs(p.z-r.z)<r.hz+.30);
 for(let i=0;i<24&&blocked(entry);i++)entry={x:entry.x+dx*.32,z:entry.z+dz*.32};
 if(blocked(entry)||Math.abs(entry.x-lot.x)>lot.w/2-.15||Math.abs(entry.z-lot.z)>lot.d/2-.15)throw Error('Exterior entry outside walkable lot');
 entry.direction=[dx,dz];return{lot,q:{id:m.id,name:m.name},x,z,entry,rects,blueprint:true,manifest:m,bounds:{min:[x+b[0][0],b[0][1],z+b[0][2]],max:[x+b[1][0],b[1][1],z+b[1][2]]}};
}
const name=p=>/53_Floral_Window_Box/i.test(p.assetName)?'Window flower box':/55_Climbing_Blossom_Vines/i.test(p.assetName)?'Climbing blossom vines':p.assetName.replace(/^Blossom_|_V\d+\.glb$|\.glb$/gi,'').replace(/_/g,' ');
function editableBlueprintRoot(T,runtime,h,r,registry){
 if(!blueprintOutdoorDressing(r.p)||r.deleted)return;
 const g=new T.Group();g.name=name(r.p);g.userData.decor={name:g.name};r.M.decompose(g.position,g.quaternion,g.scale);for(const item of r.parts){const mesh=new T.Mesh(item.geometry,item.material);mesh.matrixAutoUpdate=false;mesh.matrix.copy(item.local);mesh.castShadow=false;mesh.receiveShadow=true;g.add(mesh)}
 runtime.group.add(g);runtime.group.updateMatrixWorld(true);r.deleted=true;runtime.applyDeleted(r);
 const entry=registry.addObject(g,g.name,{force:true,customId:['authored-lot',h.lot.player,h.q.id,h.manifest.version,r.p.id].join('|'),onMove:(t,e,o)=>{o.updateMatrix();t.blueprintMatrix=Array.from({length:4},(_,i)=>Array.from({length:4},(_,j)=>o.matrix.elements[j*4+i]));}});if(!entry){r.deleted=false;runtime.applyDeleted(r);g.removeFromParent();return}
 entry.authoredLot={owner:h.lot.player,home:h.q.id,kind:r.p.assetName,lot:{...h.lot},entry:{...h.entry},rects:h.rects.map(x=>({...x}))};entry.authoredRoot=g;entry.groundOffset=entry.offset;
 if(entry.offset>.06){entry.groundOffset=0;entry.original={...entry.original,layerMode:'manual',manualHeight:entry.offset};entry.current={...entry.original}}
}
export async function mountBlueprintLot({T,root,loader,registry,lot,choice,catalog=new BlueprintCatalog(undefined,'./blueprints/'),storage=globalThis.localStorage}){
 const full=await catalog.select(choice.home);if(choice.version&&choice.version!==full.version)throw Error('Saved blueprint version unavailable');
 const h=blueprintResidenceLayout(lot,full),placements=full.placements.filter(blueprintExteriorRoot),m={...full,placements};
 const runtime=new BlueprintScene({T,loader,scene:root,catalog,manifest:m,owner:lot.player,store:new ProductionStore(storage),maxWorkers:2,mode:'full'});
 try{await runtime.start();repairDoorLandings(runtime);runtime.group.position.set(h.x,.025,h.z);runtime.group.name=lot.name+' • '+full.name;runtime.group.userData.fixedHome=true;runtime.group.updateMatrixWorld(true);h.node=runtime.group;h.runtime=runtime;if(registry)for(const r of runtime.rootMap.values())editableBlueprintRoot(T,runtime,h,r,registry);return h}catch(e){runtime.dispose();throw e}
}
