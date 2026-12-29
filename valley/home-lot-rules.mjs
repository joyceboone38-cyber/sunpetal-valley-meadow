import {storyHeight} from './home-parts-catalog.mjs?v=room-tools-1';
import {NPC_HOME_PLACEMENT_SHAPES} from './npc-home-placement-shapes.mjs';
import {bareGroundAllowed,layerAllowsOverlap,validateLayer} from './build-layering.mjs';
const FLOOR=new Set(['floor','stonefloor','porch']),EDGE=new Set(['wall','window','door','glasswall','partition','arch','rail','beam']),STRUCT=new Set(['wall','window','door','glasswall','partition','arch','post']),ROOF=new Set(['roof','glassroof']);
const abs=Math.abs;
const prefab=e=>e?.homePrefab===true||e?.asset?.homePrefab===true||String(e?.raw||"").startsWith("npchome_");
function rect(e,t=e.current){
 const c=abs(Math.cos(t.yaw)),s=abs(Math.sin(t.yaw));let w=e.w,d=e.d;
 if(EDGE.has(e.part)){w=2;d=e.part==='arch'?.34:.26}
 if(FLOOR.has(e.part)||ROOF.has(e.part)){w=d=2}
 return {x:t.x,z:t.z,hx:(w*c+d*s)/2,hz:(w*s+d*c)/2,y:Number.isFinite(t.offset)?t.offset:e.offset||0,top:(Number.isFinite(t.offset)?t.offset:e.offset||0)+e.height};
}
function overlaps(a,b,pad=0){return abs(a.x-b.x)<a.hx+b.hx-pad&&abs(a.z-b.z)<a.hz+b.hz-pad}
function sameCell(a,b){return abs(a.x-b.x)<.3&&abs(a.z-b.z)<.3}
function oriented(e,t=e.current){let w=e.w,d=e.d;if(EDGE.has(e.part)){w=2;d=e.part==='arch'?.34:.26}if(FLOOR.has(e.part)||ROOF.has(e.part))w=d=2;return {x:t.x,z:t.z,hx:w/2,hz:d/2,yaw:t.yaw||0};}
const rotate=(x,z,yaw)=>[x*Math.cos(yaw)+z*Math.sin(yaw),-x*Math.sin(yaw)+z*Math.cos(yaw)];
export function prefabFootprints(e,t=e.current){
 const id=e?.asset?.npcHomeId??String(e?.raw||'').replace(/^npchome_/,'');const shapes=NPC_HOME_PLACEMENT_SHAPES[id];
 if(!shapes)return [{...oriented(e,t),kind:'body'}];
 return shapes.map(([kind,x0,z0,x1,z1])=>{const [x,z]=rotate((x0+x1)/2,(z0+z1)/2,t.yaw||0);return {kind,x:t.x+x,z:t.z+z,hx:(x1-x0)/2,hz:(z1-z0)/2,yaw:t.yaw||0};});
}
function orientedOverlap(a,b,margin=.065){
 const ac=Math.cos(a.yaw),as=-Math.sin(a.yaw),bc=Math.cos(b.yaw),bs=-Math.sin(b.yaw),dx=b.x-a.x,dz=b.z-a.z;
 return [[ac,as],[-as,ac],[bc,bs],[-bs,bc]].every(([x,z])=>abs(dx*x+dz*z)<abs(ac*x+as*z)*a.hx+abs(-as*x+ac*z)*a.hz+abs(bc*x+bs*z)*b.hx+abs(-bs*x+bc*z)*b.hz+margin);
}
function prefabClash(a,t,b,u=b.current){
 const aa=prefabFootprints(a,t),bb=prefab(b)?prefabFootprints(b,u):[oriented(b,u)];
 return aa.some(x=>bb.some(z=>orientedOverlap(x,z,x.kind==='approach'||z.kind==='approach'?.12:.06)));
}
export function validateHomeLot(e,t,entries){
 const a=rect(e,t),list=entries.filter(q=>q!==e&&q.id!==e.id),level=Math.floor((a.y+.02)/storyHeight),p=e.part;
 if(abs(a.x)+a.hx>12.01||abs(a.z)+a.hz>12.01)return 'Keep the piece within your 24 × 24m lot.';
 if(![a.x,a.z,a.hx,a.hz,a.y,a.top].every(Number.isFinite)||a.hx<=0||a.hz<=0)return 'Invalid placement dimensions.';
 // Complete prefabs sit on bare ground, not on a modular floor tile. Reserve
 // the entire building including its porch and landscaped entry at all heights.
 if(prefab(e)){
  if(Math.abs(a.y)>.05)return 'A complete house belongs on the ground floor.';
  if(list.some(q=>prefabClash(e,t,q)))return 'Keep the walls, porch, steps and door approach clear.';
  return null;
 }
 if(list.some(q=>prefab(q)&&prefabClash(q,q.current,e,t)))return 'Keep the house walls, porch, steps and door approach clear.';
 const layerError=validateLayer(e,t,entries);if(layerError)return layerError;

 const floors=list.filter(q=>FLOOR.has(q.part)),supports=list.filter(q=>STRUCT.has(q.part));
 const sameFloor=floors.filter(q=>abs((q.offset||0)-Math.floor((a.y+.02)/3)*3)<.05);
 const beneath=(q)=>{const b=rect(q);return overlaps(a,b,-.03)};
 if(FLOOR.has(p)&&level>0&&!floors.some(q=>abs((q.offset||0)-(level-1)*3)<.05&&sameCell(a,rect(q))))return 'Place a foundation or floor tile directly below first.';
 if(ROOF.has(p)){
  const roofLevel=Math.round(a.y/3)-1;
  if(!floors.some(q=>abs((q.offset||0)-roofLevel*3)<.05&&sameCell(a,rect(q))))return 'Put a matching floor tile below this roof section.';
  if(!supports.some(q=>abs((q.offset||0)-(roofLevel*3+.2))<.1&&beneath(q)))return 'Place at least one supporting wall or column along this roof tile.';
 }else if(!FLOOR.has(p)&&p!=='step'&&p!=='chimney'){
  if(!t.supportId&&!(level===0&&bareGroundAllowed(e))&&!sameFloor.some(beneath))return 'Start with a floor or foundation tile below this piece.';
 }
 for(const q of list){if(prefab(q)||layerAllowsOverlap(e,t,q))continue;const b=rect(q);
  if(a.top<=b.y+.025||b.top<=a.y+.025)continue;
  if(!overlaps(a,b,.025))continue;
  if(EDGE.has(p)&&EDGE.has(q.part)){
   // Neighboring wall ends can share their trim at a right-angle corner.
   const perpendicular=(a.hx>a.hz)!==(b.hx>b.hz);
   if(perpendicular&&abs(a.x-b.x)>=.85&&abs(a.z-b.z)>=.85)continue;
  }
  if((p==='windowbox'||q.part==='windowbox')&&(EDGE.has(p)||EDGE.has(q.part)))continue;
  if(p==='post'&&EDGE.has(q.part)||q.part==='post'&&EDGE.has(p))continue;
  if(FLOOR.has(p)&&!FLOOR.has(q.part)&&b.y>=a.y+.19)continue;
  if(FLOOR.has(q.part)&&!FLOOR.has(p)&&a.y>=b.y+.19)continue;
  if(!t.supportId&&!q.current?.supportId&&!p&&!q.part&&(!e.solid||!q.solid)&&(e.height<.08||q.height<.08))continue;
  return 'Another piece occupies this space. Move or remove it first.';
 }
 return null;
}
// Protect supports from being moved/deleted while other pieces still need them.
export function canRemoveHomePiece(e,entries,replacement=null){
 if(!FLOOR.has(e.part)&&!STRUCT.has(e.part))return null;
 const rest=entries.filter(q=>q!==e);const next=replacement?[...rest,{...e,current:replacement}]:rest;
 for(const q of rest){if(validateHomeLot(q,q.current,entries))continue;
  const err=validateHomeLot(q,q.current,next);
  if(err&&/below|supporting/.test(err))return 'Remove or move the supported pieces first.';
 }
 return null;
}
