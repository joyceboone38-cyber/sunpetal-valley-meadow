// Only individually named, non-structural dressing roots inside a selected personal lot.
export const LOT_DRESSING_NAMES=Object.freeze({windowbox:'Window flower box',flowers:'Flower cluster',hedge:'Garden hedge',flowerbed:'Flower planter',lavender:'Lavender plant',rose:'Rose plant',flowerpot:'Flower pot',bench:'Garden bench',plant:'Potted plant',fence:'Garden fence',soilbed:'Flower garden bed'});
export function markLotDressing(o,key){if(o&&LOT_DRESSING_NAMES[key])o.userData.lotDressing=key;return o}
export function splitLotDressing(h,registry,T){
 const g=h.node,roots=[];g.updateMatrixWorld(true);g.traverse(o=>{if(o.userData.lotDressing)roots.push(o)});
 for(const o of roots){const local=g.worldToLocal(o.getWorldPosition(new T.Vector3()));const k=o.userData.lotDressing;g.attach(o);o.userData.decor={name:LOT_DRESSING_NAMES[k]};const id=['authored-lot',h.lot.player,h.q.id,k,local.x.toFixed(3),local.y.toFixed(3),local.z.toFixed(3)].join('|');
  const e=registry.addObject(o,LOT_DRESSING_NAMES[k],{force:true,customId:id});if(!e)continue;e.authoredLot={owner:h.lot.player,home:h.q.id,kind:k,lot:{...h.lot},entry:{...h.entry},rects:h.rects.map(r=>({...r}))};e.authoredRoot=o;e.groundOffset=e.offset;
  // Retain exact authored height at first pick, but elevated flower boxes can be lowered.
  if(e.offset>.06){e.groundOffset=0;e.original={...e.original,layerMode:'manual',manualHeight:e.offset};e.current={...e.original};}
 }
 return roots.length;
}
const close=(a,b)=>Math.abs(a-b)<.002;
export function validateAuthoredLotDecoration(e,t,items,layers={allowed:new Set(),obstacles:new Set()}){
 const a=e.authoredLot;if(!a)return null;const l=a.lot,co=Math.abs(Math.cos(t.yaw)),si=Math.abs(Math.sin(t.yaw)),hx=(co*e.w+si*e.d)/2,hz=(si*e.w+co*e.d)/2;
 // Existing accepted dressing intentionally overlaps planters, porch and walls; never
 // invalidate/reposition the baseline on select or reload. New positions use boundaries.
 const baseline=close(t.x,e.original.x)&&close(t.z,e.original.z),bc=Math.abs(Math.cos(e.original.yaw)),bs=Math.abs(Math.sin(e.original.yaw)),bhx=(bc*e.w+bs*e.d)/2,bhz=(bs*e.w+bc*e.d)/2;
 if(baseline&&close(t.yaw,e.original.yaw))return null;
 if(Math.abs(t.x-l.x)+hx>l.w/2-.05||Math.abs(t.z-l.z)+hz>l.d/2-.05)return 'Keep this decoration on its own home lot.';
 const intersects=(r)=>Math.abs(t.x-r.x)<hx+r.hx+.03&&Math.abs(t.z-r.z)<hz+r.hz+.03;
 if(a.rects.some(r=>intersects(r)&&!(baseline&&Math.abs(e.original.x-r.x)<bhx+r.hx+.03&&Math.abs(e.original.z-r.z)<bhz+r.hz+.03)))return 'Keep the house structure and porch clear.';
 // Reserve a straight walking corridor from the front door toward the lot front.
 const [dx,dz]=a.entry.direction??[0,1];const path=(x,z,hx,hz)=>dx!==0?Math.abs(z-a.entry.z)<hz+.78&&dx*(x-a.entry.x)+hx>=-.45&&dx*(x-l.x)-hx<=l.w/2:Math.abs(x-a.entry.x)<hx+.78&&dz*(z-a.entry.z)+hz>=-.45&&dz*(z-l.z)-hz<=l.d/2;
 if(path(t.x,t.z,hx,hz)&&!(baseline&&path(e.original.x,e.original.z,bhx,bhz)))return 'Keep the doorway and walking path clear.';
 if(!baseline&&items.some(o=>o.id!==e.id&&o.scope===e.scope&&!layers.allowed?.has(o)&&Math.hypot(t.x-o.current.x,t.z-o.current.z)<e.r+o.r+.035))return 'Another decoration is in that spot.';
 return null;
}

// Shared read-only view of village-authored outdoor edits. It does not write either store.
export function outdoorBlueprintPlacement(p){return !!p&&(/53_Floral_Window_Box|55_Climbing_Blossom_Vines/i.test(p.assetName)||p.role==='furniture'&&/porch|courtyard|patio|terrace|balcony|outdoor|outside|exterior/i.test(p.room??''));}
export function readBlueprintExteriorEdit(storage,who,m,p){if(!outdoorBlueprintPlacement(p))return null;try{const owner=who==='tay'||who==='taylor'?'tay':'joy',id=['authored-lot',owner,m.id,m.version,p.id].join('|'),v=JSON.parse(storage.getItem('sunpetal-connected-decor-v1')||'{}').village?.[id];if(!v)return null;const matrix=v.blueprintMatrix,valid=Array.isArray(matrix)&&matrix.length===4&&matrix.every(r=>Array.isArray(r)&&r.length===4&&r.every(Number.isFinite))&&matrix[3].every((x,i)=>Math.abs(x-(i===3?1:0))<1e-8);return valid||v.deleted===true?{matrix:valid?matrix:p.matrixGameRowMajor,deleted:v.deleted===true}:null}catch{return null}}
