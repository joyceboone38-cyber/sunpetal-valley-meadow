// Optional edge fill: only two exact audited sites, not the central plaza.
// No new GLBs; clone successfully loaded decorative shells, share geometry/materials.
// Mount AFTER existing decor restore AND after progressivelyUpgradeShells resolves.
import {SHELL_SITES,SHELL_MODELS} from './plaza-shell-sites.mjs?v=decorative-shells-1';
export const INFILL_SITES=Object.freeze([
 {id:'north-edge-ivy',name:'Ivy Edge Cottage',style:'ivyannex',x:-38,z:-36,yaw:Math.PI/2,w:5.2,d:4.4,h:3.80,stories:1,roof:'slate',shop:false,frontGable:false},
 {id:'north-edge-blossom',name:'Blossom Edge Cottage',style:'quietcottage',x:38,z:-36,yaw:-Math.PI/2,w:5.2,d:4.4,h:3.74,stories:1,roof:'slate',shop:false,frontGable:false}
]);
const local=(b,x,z)=>{const c=Math.cos(b.yaw),s=Math.sin(b.yaw),dx=x-b.x,dz=z-b.z;return [dx*c-dz*s,dx*s+dz*c]};
const world=(b,u,v)=>{const c=Math.cos(b.yaw),s=Math.sin(b.yaw);return [b.x+u*c+v*s,b.z-u*s+v*c]};
const inside=(b,x,z,margin=0)=>{const[u,v]=local(b,x,z);return Math.abs(u)<b.w/2+margin&&Math.abs(v)<b.d/2+margin};
export function inspectInfillSite(site,{registry,walkable,canDecorate,position}){
 if(!Array.isArray(registry?.entries)||typeof walkable!=='function'||typeof canDecorate!=='function')return 'Live decor/collision guard unavailable';
 const p=position?.();if(p&&inside(site,p.x,p.z,1.8))return 'Player currently near the site';
 // Use conservative rendered extents, not only tiny collision radius; also respects
 // restored non-solid or layered decorations. This is skip-only, never moves/deletes.
 for(const e of registry.entries){if(e.scope!=='outdoors')continue;const q=e.current;if(!Number.isFinite(q?.x)||!Number.isFinite(q?.z))continue;
  const r=Math.max(.30,Number(e.r)||0,Math.hypot(Number(e.w)||0,Number(e.d)||0)*.55);
  if(inside(site,q.x,q.z,r+.45))return 'Existing decoration occupies the site';
 }
 // Sample the complete footprint and .55m safety margin including corners,
 // current collision, and existing decor placement rules (plants, paths, homes, relics).
 const nx=Math.ceil((site.w+1.1)/.25),nz=Math.ceil((site.d+1.1)/.25);
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
  const [x,z]=world(site,-site.w/2-.55+(site.w+1.1)*i/nx,-site.d/2-.55+(site.d+1.1)*j/nz);
  if(!walkable(x,z)||!canDecorate(x,z,.18))return 'Current collision or protected scenery occupies the site';
 }
 return null;
}
export function mountOptionalShellInfill({T,root,buildings,shells,upgraded=[],registry,walkable,canDecorate,position,closed=()=>false,canMount=()=>true,onStatus=()=>{}}){
 const placed=[],skipped=[];
 for(const site of INFILL_SITES){
  if(closed()||!canMount())break;
  if(buildings.some(b=>b.id===site.id)){skipped.push({id:site.id,reason:'Already placed'});continue;}
  const old=upgraded.find(u=>SHELL_SITES.some(s=>s.id===u.id&&s.style===site.style));
  if(!old?.group?.children?.[0]){skipped.push({id:site.id,reason:'Shared style unavailable; no additional decode'});continue;}
  const reason=inspectInfillSite(site,{registry,walkable,canDecorate,position});
  if(reason){skipped.push({id:site.id,reason});continue;}
  const source=old.group.children[0],bounds=SHELL_MODELS[site.style].bounds;
  const size=bounds[1].map((v,i)=>v-bounds[0][i]);const visual=source.clone(true);
  visual.position.set(0,0,0);visual.quaternion.identity();visual.scale.set((site.w-.08)/size[0],site.h/size[1],(site.d-.08)/size[2]);
  const g=new T.Group();g.name=site.name+' · decorative shell';g.position.set(site.x,.025,site.z);g.rotation.y=site.yaw;g.add(visual);
  root.add(g);g.updateMatrixWorld(true);
  const b={...site,groups:{g},decorativeInfill:true};buildings.push(b);if(Array.isArray(shells))shells.push(g);placed.push({site:b,group:g});
 }
 onStatus({attached:placed.length,skipped});
 return {placed,skipped,dispose(){for(const {site,group}of placed){group.removeFromParent();let i=buildings.indexOf(site);if(i>=0)buildings.splice(i,1);if(Array.isArray(shells)){i=shells.indexOf(group);if(i>=0)shells.splice(i,1)}}}};
}
