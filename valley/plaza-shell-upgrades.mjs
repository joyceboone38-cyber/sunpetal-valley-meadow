// Optional decorative-only shell replacement. Existing buildings, collision footprints,
// shop groups, NPC replacements and legacy fallback remain untouched. Assets are shared
// by style and decoded at most two at a time.
import {SHELL_SITES,SHELL_MODELS} from './plaza-shell-sites.mjs?v=decorative-shells-1';
export async function progressivelyUpgradeShells({T,loader,buildings,position=()=>null,closed=()=>false,windowGlows=[],lampGlows=[],lightSprites=[],night=()=>false,onStatus=()=>{}}){
 const templates=new Map(),registeredMaterials=new Set(),upgraded=[],suppressed=new Map(),glowEntries=[];let attached=0,failed=0;
 const plan=SHELL_SITES.map(s=>({s,b:buildings.find(x=>x.id===s.id)})).filter(({s,b})=>b&&!b.shop&&b.groups?.g?.parent&&b.x===s.x&&b.z===s.z&&Math.abs(b.yaw-s.yaw)<1e-6&&Math.abs(b.w-s.w)<1e-6&&Math.abs(b.d-s.d)<1e-6);
 const p=position();if(p)plan.sort((a,b)=>Math.hypot(a.b.x-p.x,a.b.z-p.z)-Math.hypot(b.b.x-p.x,b.b.z-p.z));
 let index=0;
 const status=()=>onStatus({attached,failed,pending:plan.length-attached-failed,expected:SHELL_SITES.length});
 const template=style=>{
  if(!templates.has(style))templates.set(style,loader.loadAsync(SHELL_MODELS[style].url).then(file=>{
   const model=file.scene;model.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(model),expected=SHELL_MODELS[style].bounds;const values=[bb.min.toArray(),bb.max.toArray()];
   if(values.flat().some((v,i)=>!Number.isFinite(v)||Math.abs(v-expected.flat()[i])>.045))throw Error('Shell native bounds mismatch '+style);
   model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=true}});
   return model;
  }));
  return templates.get(style);
 };
 function glow(model){model.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m?.emissive||registeredMaterials.has(m)||!/Opaque shaded blue glazing|Shell lantern glass/i.test(m.name))continue;
   registeredMaterials.add(m);const entry={m,normal:m.color.clone()};windowGlows.push(entry);glowEntries.push(entry);m.emissive.set(night()?'#ffd17b':'#000000');m.emissiveIntensity=night()?.65:0;
  }});
 }
 function suppressPreviousLamp(old){for(let i=0;i<lampGlows.length;i++){
  let n=lampGlows[i].parent;while(n&&n!==old)n=n.parent;
  // Keep array indices stable for other real lamps and existing night toggle.
  if(n===old&&lightSprites[i]?.material){const m=lightSprites[i].material;suppressed.set(m,m.opacity);m.opacity=0;}
 }}
 async function worker(){while(index<plan.length&&!closed()){
   const {s,b}=plan[index++];const old=b.groups.g;let group=null;
   try{
    const source=await template(s.style);if(closed())return;
    group=new T.Group();group.name=b.name+' · decorative exterior';group.position.copy(old.position);group.quaternion.copy(old.quaternion);group.scale.copy(old.scale);
    const visual=source.clone(true);visual.scale.set(...s.scaleGame);group.add(visual);
    if(s.annex){const annex=(await template('rear_annex')).clone(true);annex.position.set(...s.annexLocal.position);annex.scale.set(...s.annexLocal.scaleGame);group.add(annex)}
    if(closed())return;
    old.parent.add(group);group.updateMatrixWorld(true);glow(group);suppressPreviousLamp(old);
    old.visible=false;upgraded.push({id:s.id,group,old});attached++;
   }catch(e){group?.removeFromParent();old.visible=true;failed++;console.warn('Decorative shell kept original fallback:',s.id,e)}
   status();
  }}
 status();await Promise.all([worker(),worker()]);status();
 return {attached,failed,upgraded,dispose(){for(const e of upgraded){e.group.removeFromParent();e.old.visible=true}for(const [m,opacity] of suppressed)m.opacity=opacity;for(const entry of glowEntries){const i=windowGlows.indexOf(entry);if(i>=0)windowGlows.splice(i,1)}}};
}
