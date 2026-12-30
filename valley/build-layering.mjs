// Physical, opt-in layered decorating: floor coverings beneath furnishings,
// small props on measured tops, safe parent/child movement, and explicit
// manual vertical offsets for player-placed decorative items only.
const text=e=>[e?.raw,e?.asset?.id,e?.asset?.label,e?.name].filter(Boolean).join(' ').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]/g,' ').toLowerCase();
const size=e=>({w:Number(e?.w)||Math.max(.1,Number(e?.r)*2||.1),d:Number(e?.d)||Math.max(.1,Number(e?.r)*2||.1),h:Number(e?.height)||0});
const rules=e=>{const n=text(e),s=size(e),blocked=!!(e?.part||e?.homePrefab||e?.asset?.homePrefab||['structures','paths','transportation','construction','homes'].includes(e?.asset?.category));
 const flat=!blocked&&s.h<=.19&&/\brug\b|\bdoormat\b|\bblanket\b(?!.*folded)|\bfloor mat\b/.test(n);
 const round=/\bround\b|\bdaisy\b|\bbistro\b|\boyster\b/.test(n);
 const surface=!blocked&&s.h>=.18&&s.h<=2.1&&!/\blamp\b|\bchair\b|\bsofa\b|\bbench\b|\bset\b|\bdecorated\b|\bsink\b|\bbookcase\b|\bopen crate\b|\bcrate open\b/.test(n)&&(/\btable\b|\bdesk\b|\bcounter(?:top)?\b|\bcabinet\b|\bcrate\b|\bstool\b/.test(n)||Number.isFinite(e?.asset?.support)&&!/lamp/.test(n));
 const small=!blocked&&!flat&&Math.max(s.w,s.d)<=1.12&&s.h<=.82&&(/\bmug\b|\bbowl\b|\bplate\b|\btea\s*pot\b|\bteapot\b|\bpitcher\b|\bvase\b|\bbook[s]?\b|\btray\b|\bbread\b|\bcookie\b|\bcake\b|\bfruit\b|\bjar\b|\bcandle\b|\bbasket\b|\bcrate\b|\bsmall\s*potted\b|\bplant\s*pot\s*small\b|\bplant\s*small\s*potted\b|\btable\s*lamp\b|\bpots?\b|\bgingerbread house\b/.test(n)||e?.asset?.category==='decorations'&&Math.max(s.w,s.d)<=.62&&s.h<=.55)&&!/floor lamp|standing lamp|large pot|flowerbed|flower bed|planter trough|\bchair\b/.test(n);
 const furniture=!blocked&&(e?.asset?.category==='furniture'||/\btable\b|\bdesk\b|\bchair\b|\bsofa\b|\bbench\b|\bstool\b|\bcabinet\b|\bbed\b|\bshelf\b|\bbookcase\b/.test(n))&&!/\bplanter\b|\bflower\s*bed\b/.test(n);
 const soft=!blocked&&s.h<=.65&&Math.max(s.w,s.d)<=1.25&&(/\bgrass\b|\bflower[s]?\b|\bfern\b|\bclover\b|\blavender\b|\btulip\b|\bchamomile\b|\bsmall shrub\b/.test(n))&&!/\btrunk\b|\btree\b|\bplanter\b|\bflowerbed\b|\bflower bed\b|\bpot\b|\bhedge\b/.test(n)&&e?.solid!==true;
 const lowGarden=!blocked&&s.h<=.28&&Math.max(s.w,s.d)<=.9&&e?.solid!==true&&(e?.asset?.category==='decorations'||/\bsmall stone\b|\bpebble\b|\bpetal\b|\bground decor\b/.test(n));
 const ratio=Number.isFinite(e?.asset?.support)&&e.asset.dimensions?.[1]>0?Math.min(1,Math.max(.12,e.asset.support/e.asset.dimensions[1])):1;
 return {flat,surface,small,furniture,round,soft,lowGarden,top:s.h*ratio,w:s.w,d:s.d,h:s.h,blocked};
};
export const layerProfile=rules;
export const canLayer=e=>!e?.choice?.items&&!(e?.items?.length>1)&&rules(e).small;
export function bareGroundAllowed(e){const a=rules(e);return !a.blocked&&(e?.asset?.category==='landscaping'||a.flat||e?.asset?.zones?.includes('ground')&&(a.furniture||a.small||e.asset.category==='decorations'));}
export function layerGroundOffset(e){return Number.isFinite(e?.groundOffset)?e.groundOffset:Number.isFinite(e?.offset)?e.offset:0}
const p2=(x,z,yaw)=>[x*Math.cos(yaw)+z*Math.sin(yaw),-x*Math.sin(yaw)+z*Math.cos(yaw)];
export function localToParent(x,z,yaw,parent){const [dx,dz]=p2(x-parent.x,z-parent.z,-parent.yaw);return {relX:dx,relZ:dz,relYaw:yaw-parent.yaw}}
const floorOf=(e,x,z)=>(e.layerFloorAt??e.floorAt)?.(x,z)||0;
function supportY(p){const t=p.current;return floorOf(p,t.x,t.z)+(Number.isFinite(t.offset)?t.offset:Number(p.offset)||0)+rules(p).top}
function measuredTop(child,t,parent){
 const c=rules(child),y=supportY(parent);if(!parent.surfaceMeasure)return y;
 const samples=[];for(const [u,v] of [[0,0],[-c.w*.43,-c.d*.43],[-c.w*.43,c.d*.43],[c.w*.43,-c.d*.43],[c.w*.43,c.d*.43]]){const [x,z]=p2(u,v,t.yaw||0),h=parent.surfaceMeasure(t.x+x,t.z+z,y);if(!Number.isFinite(h))return null;samples.push(h)}
 return Math.max(...samples)-Math.min(...samples)<=.035?Math.max(...samples):null;
}
export function supportFits(child,t,parent,{measure=true}={}){
 const c=rules(child),s=rules(parent),p=parent?.current;if(!c.small||!s.surface||!p||child.id===parent.id||child.scope!==parent.scope)return false;
 // Distinct home floors may share X/Z but are not the same placement surface.
 if(child.scope==='home-lot'&&Math.floor((layerGroundOffset(child)+.03)/3)!==Math.floor((layerGroundOffset(parent)+.03)/3))return false;
 const y=supportY(parent),r=p.yaw||0,margin=.035,wx=Math.max(.02,s.w*.5-margin),dz=Math.max(.02,s.d*.5-margin);
 const points=[[0,0],[-c.w*.5,-c.d*.5],[-c.w*.5,c.d*.5],[c.w*.5,-c.d*.5],[c.w*.5,c.d*.5]];
 for(const [u,v] of points){const [x,z]=p2(u,v,t.yaw||0),[lx,lz]=p2(t.x+x-p.x,t.z+z-p.z,-r);if(s.round?Math.hypot(lx/wx,lz/dz)>1:Math.abs(lx)>wx||Math.abs(lz)>dz)return false;
 }
 return !measure||measuredTop(child,t,parent)!==null;
}
function usableParent(child,p,entries){let current=p;const seen=new Set([child.id]);let depth=0;while(current){if(seen.has(current.id)||depth++>2)return false;seen.add(current.id);current=entries.find(e=>e.id===current.current?.supportId)}return true}
// Manual height is metres above the legitimate floor/terrain surface, not an
// unrestricted world Y. Keep the level anchored and disallow structural pieces.
function groundHeight(child,t,entries){
 let offset=layerGroundOffset(child);
 if(child.scope==='home-lot'&&offset<.25&&bareGroundAllowed(child)){const floor=entries.some(p=>['floor','stonefloor','porch'].includes(p.part)&&Math.abs(p.offset||0)<.05&&Math.abs(p.current.x-t.x)<1.01&&Math.abs(p.current.z-t.z)<1.01);offset=floor?.2:0;}
 return offset;
}
export const heightStep=snap=>snap?.25:.05;
const isPlayerPiece=e=>!!(e?.isNew||e?.customRecord||e?.authoredLot||/^custom\||^pending\|/.test(String(e?.id||'')));
function editableHeightAsset(e){
 const p=rules(e),n=text(e);
 return isPlayerPiece(e)&&!p.blocked&&!p.flat&&!e?.protected&&!e?.authoredLocked&&Number.isFinite(e?.height)&&e.height>0&&!/gate|bus stop|bridge|pier|stairs|road|pathway|fence|wall panel|foundation|roof|building shell|tree trunk|large tree/.test(n);
}
export function canAdjustHeight(e){
 if(!e)return false;
 if(e.choice?.items)return !!e.isNew&&e.tests?.length>0&&e.tests.every(editableHeightAsset);
 return editableHeightAsset(e);
}
export function manualHeightBase(e,t,entries){
 return e?.choice?.items&&e.tests?.length?groundHeight(e.tests[0],t,entries):groundHeight(e,t,entries);
}
export function manualHeightLimit(e,t,entries){
 const one=(a,v)=>{
  const base=groundHeight(a,v,entries);
  if(a.scope==='home-lot'){
   const story=Math.floor((layerGroundOffset(a)+.03)/3)*3;
   return Math.max(0,Math.min(3,story+3-.03-base-(Number(a.height)||0)));
  }
  return 3;
 };
 if(e?.choice?.items&&e.tests?.length){
  const limits=e.tests.map((a,i)=>{
   const p=e.items[i], [dx,dz]=p2(p.x||0,p.z||0,t.yaw||0);
   return Math.max(0,one(a,{...t,x:t.x+dx,z:t.z+dz})-(p.y||0));
  });return Math.min(...limits);
 }
 return one(e,t);
}
export function manualHeightValue(e,t,entries){
 return Math.max(0,Number.isFinite(t?.manualHeight)&&t.layerMode==='manual'?t.manualHeight:(Number(t?.offset)||0)-manualHeightBase(e,t,entries));
}
export function heightTarget(e,t,entries,requested,{snap=false}={}){
 if(!canAdjustHeight(e))return null;
 if(!Number.isFinite(requested))return null;
 const limit=manualHeightLimit(e,t,entries),h=Math.round(Math.max(0,Math.min(limit,snap?Math.round(requested/.25)*.25:requested))*1000)/1000;
 return {...t,manualHeight:h,offset:manualHeightBase(e,t,entries)+h,supportId:null,relX:undefined,relZ:undefined,relYaw:undefined,layerMode:'manual'};
}
export function validateManualHeight(e,t,entries){
 if(t.layerMode!=='manual'){
  // Preserve authored intrinsic levels and ordinary surface snapping, but
  // never let a direct transform bypass the explicit protected-height lock.
  const restricted=!isPlayerPiece(e)||rules(e).blocked||rules(e).flat||e?.protected||e?.authoredLocked;
  const intrinsic=Number.isFinite(e?.original?.offset)?e.original.offset:Number.isFinite(e?.offset)?e.offset:groundHeight(e,t,entries);
  if(restricted&&!t.supportId&&Number.isFinite(t.offset)&&Math.abs(t.offset-groundHeight(e,t,entries))>.065&&Math.abs(t.offset-intrinsic)>.065)return 'This structural or authored piece has a fixed height.';
  return null;
 }
 if(!canAdjustHeight(e))return 'Only player-placed decorative objects can be raised or lowered.';
 const h=t.manualHeight,base=manualHeightBase(e,t,entries),lim=manualHeightLimit(e,t,entries);
 if(!Number.isFinite(h)||h<-.001||h>lim+.001||!Number.isFinite(t.offset)||Math.abs(t.offset-(base+h))>.012||t.supportId)return 'Keep height above this floor and within the current story.';
 return null;
}
export function resolveLayer(child,t,entries,mode=t.layerMode??'auto'){
 const offset=groundHeight(child,t,entries);
 if(mode==='manual')return {...t,supportId:null,relX:undefined,relZ:undefined,relYaw:undefined,layerMode:'manual',offset:offset+(Number.isFinite(t.manualHeight)?t.manualHeight:NaN)};
 const base={...t,offset,supportId:null,relX:undefined,relZ:undefined,relYaw:undefined,manualHeight:undefined,layerMode:mode};
 if(!canLayer(child)||mode==='ground')return base;
 const parents=entries.filter(p=>usableParent(child,p,entries)&&supportFits(child,t,p,{measure:false})).sort((a,b)=>supportY(b)-supportY(a));
 for(const p of parents){if(!supportFits(child,t,p))continue;const y=measuredTop(child,t,p),floor=floorOf(child,t.x,t.z);if(y-floor>3.2+layerGroundOffset(child))continue;
  return {...base,offset:y-floor+.002,supportId:p.id,...localToParent(t.x,t.z,t.yaw,p.current)};
 }return base;
}
export function attachedTransform(child,parent,rel=child.current){
 const p=parent.current,[dx,dz]=p2(rel.relX,rel.relZ,p.yaw),x=p.x+dx,z=p.z+dz,yaw=p.yaw+rel.relYaw;
 return {...rel,x,z,yaw,offset:(measuredTop(child,{x,z,yaw},parent)??supportY(parent))-floorOf(child,x,z)+.002,supportId:parent.id,manualHeight:undefined,layerMode:'auto'};
}
export function validateLayer(child,t,entries){const manual=validateManualHeight(child,t,entries);if(manual)return manual;if(!t.supportId)return null;const p=entries.find(o=>o.id===t.supportId);if(!p||!usableParent(child,p,entries)||!supportFits(child,t,p))return 'Place it fully on a clear, stable tabletop.';const expected=measuredTop(child,t,p)-floorOf(child,t.x,t.z)+.002;return Math.abs(expected-t.offset)>.065?'Keep the item touching its supporting surface.':null;}
export function layerRayPoint(child,ray,entries){if(!canLayer(child)||Math.abs(ray.direction.y)<1e-5)return null;let best=null;for(const p of entries){if(!rules(p).surface||p.scope!==child.scope||!usableParent(child,p,entries))continue;const y=supportY(p),d=(y-ray.origin.y)/ray.direction.y;if(d<=0||best&&d>=best.d)continue;const x=ray.origin.x+ray.direction.x*d,z=ray.origin.z+ray.direction.z*d;if(supportFits(child,{x,z,yaw:child.current?.yaw||0},p,{measure:false}))best={d,x,y,z};}return best;}
function sameHeightOverlap(a,t,b){const d=size(a),f=size(b),p=b.current;const ax=Math.cos(t.yaw||0),az=-Math.sin(t.yaw||0),bx=Math.cos(p.yaw||0),bz=-Math.sin(p.yaw||0);
 const axes=[[ax,az],[-az,ax],[bx,bz],[-bz,bx]],dx=p.x-t.x,dz=p.z-t.z;
 return axes.every(([x,z])=>Math.abs(dx*x+dz*z)<Math.abs(ax*x+az*z)*d.w*.5+Math.abs(-az*x+ax*z)*d.d*.5+Math.abs(bx*x+bz*z)*f.w*.5+Math.abs(-bz*x+bx*z)*f.d*.5+.012);
}
export function layerAllowsOverlap(e,t,o){
 if(!o||o===e||e.scope!==o.scope||!o.current)return false;
 const a=rules(e),b=rules(o);if(a.blocked||b.blocked)return false;
 if(t.supportId===o.id||o.current.supportId===e.id)return true;
 if((t.layerMode==='manual'||o.current.layerMode==='manual')&&canAdjustHeight(e)&&canAdjustHeight(o)){const y=floorOf(e,t.x,t.z)+(Number(t.offset)||0),oy=floorOf(o,o.current.x,o.current.z)+(Number(o.current.offset)||0);if(y>=oy+b.h+.012||oy>=y+a.h+.012)return true;}
 // Separate props on one surface can sit side by side without the old circular
 // ground collision radius falsely reserving the entire tabletop.
 if(t.supportId&&t.supportId===o.current.supportId)return !sameHeightOverlap(e,t,o);
 // Rugs/blankets remain floor coverings; they may sit beneath the feet of
 // furniture (not buildings, walls, trees, fixed fixtures or other rugs).
 if(a.flat&&(b.furniture||b.small||b.soft)||b.flat&&(a.furniture||a.small||a.soft))return true;
 if(a.soft&&(b.soft||b.lowGarden)||b.soft&&a.lowGarden)return true;
 return false;
}
export function layerExemptions(e,t,entries){const a=rules(e),canOverlap=a.flat||a.furniture||a.small||a.soft||a.lowGarden||a.surface||t.supportId||t.layerMode==='manual'||entries.some(o=>o.current?.layerMode==='manual');const allowed=canOverlap?entries.filter(o=>o.current&&o.scope===e.scope&&(t.supportId===o.id||o.current.supportId===e.id||Math.hypot(t.x-o.current.x,t.z-o.current.z)<(e.r||1)+(o.r||1)+2)&&layerAllowsOverlap(e,t,o)):[];return {allowed:new Set(allowed),obstacles:new Set(allowed.map(o=>o.obstacle).filter(Boolean)),blocks:new Set(allowed.map(o=>o.block).filter(Boolean))};}
export function dependentEntries(registry,parent){return registry.entries.filter(e=>e.current?.supportId===parent.id)}
