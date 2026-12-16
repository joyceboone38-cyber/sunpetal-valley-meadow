import * as T from './vendor/three.module.min.js';
// Keep the reflective pane coating opaque. Only named light and glazing materials get emissive color.
const colors={
 window:new T.Color().setRGB(.78,.32,.083),
 pane:new T.Color().setRGB(.39,.154,.036),
 lantern:new T.Color().setRGB(1.40,.55,.13),
 accent:new T.Color().setRGB(1.77,.82,.18),
};
const category=(part,n)=>
 part==='bus'&&n==='Lantern glass glow'?'lantern':
 part==='festival'&&/^Lantern amber(?:\.\d+)?$/i.test(n)?'lantern':
 part==='festival'&&/^(Gold|Pink|Mint|Vanilla)$/.test(n)?'festival':
 part==='buildings'&&n==='Sunpetal luminous inlay'?'accent':
 part==='buildings'?(/^warm_glass(?:\.\d+)?$/i.test(n)?'window':/^Sunpetal reflective shell glass(?:\.\d+)?$/i.test(n)?'pane':n==='Amber lantern glass'?'lantern':null):
 part==='decor'&&n==='Amber glass'?'lantern':null;
export function createPlazaGlow(root,floorAt=null){
 const lighting=new Map(),lamps=new Map(),setup=new Map(),recorded=new Set(),added=new Set(),paneNodes=new Set(),windowNodes=new Set();
 const p=new T.Vector3();
 const haloRoot=new T.Group();haloRoot.name='Sunpetal warm lamp glows';root.add(haloRoot);
 const softness=new T.PlaneGeometry(1,1);softness.rotateX(-Math.PI/2);
 let t=-1,haze,poolMat;
 function prepareTexture(){
   if(haze)return;
   const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');
   const g=ctx.createRadialGradient(32,32,0,32,32,32);
   g.addColorStop(0,'rgba(255,221,144,.83)');g.addColorStop(.23,'rgba(255,190,112,.24)');g.addColorStop(.59,'rgba(255,163,82,.06)');g.addColorStop(1,'rgba(255,163,82,0)');
   ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   haze=new T.SpriteMaterial({map,opacity:0,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
   poolMat=new T.MeshBasicMaterial({map,opacity:0,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1});
 }
 function apply(entry,q){
   const {light,kind,base}=entry;
   if(kind==='festival')light.emissive.copy(base).multiplyScalar(1+.48*q);
   else light.emissive.copy(base).lerp(entry.night,q);
 }
 const result={
  attach(o,part){
   if(recorded.has(o))return;
   recorded.add(o);
   const visit=m=>{
    const pick=m?.emissive&&category(part,m.name);
    if(!pick)return m;
    let entry=setup.get(m);
    if(!entry){
      const light=m.clone(),base=m.emissive.clone().multiplyScalar(m.emissiveIntensity);
      const night=colors[pick]?.clone();
      if(pick==='lantern')night.multiplyScalar(Math.max(1,base.r*1.30/night.r));
      entry={light,base,night,kind:pick};light.emissiveIntensity=1;
      setup.set(m,entry);lighting.set(light,entry);apply(entry,Math.max(0,t));
    }
    if(pick==='lantern')lamps.set(o,part);
    if(pick==='pane')paneNodes.add(o.id);
    if(pick==='window')windowNodes.add(o.id);
    return entry.light;
   };
   o.material=Array.isArray(o.material)?o.material.map(visit):visit(o.material);
  },
  subtree(group,part){group.traverse(o=>{if(o.isMesh)result.attach(o,part);});result.prepare();},
  prepare(){
   if(!lamps.size)return;
   prepareTexture();
   root.updateWorldMatrix(true,true);
   for(const [o,part] of lamps){
    if(added.has(o))continue;added.add(o);
    o.updateWorldMatrix(true,false);o.geometry.computeBoundingBox();
    o.geometry.boundingBox.getCenter(p);o.localToWorld(p);
    const ground=floorAt?floorAt(p.x,p.z):null;root.worldToLocal(p);
    const b=new T.Box3().setFromObject(o);
    const boxSize=b.getSize(new T.Vector3());
    // Combined winter strings keep their tinted emissive material; never place one huge sprite on a batch.
    if(boxSize.x>2||boxSize.z>2)continue;
    const size=Math.min(1.16,Math.max(.55,boxSize.y+.48));
    const s=new T.Sprite(haze);s.position.copy(p);s.scale.setScalar(size);s.userData.lamp=o;
    s.onBeforeRender=()=>{s.material.opacity=o.visible?Math.max(0,t)*.70:0;};
    haloRoot.add(s);
    if(ground!==null&&part!=='festival'){
      const d=new T.Mesh(softness,poolMat);d.position.set(p.x,ground+.014,p.z);d.scale.setScalar(part==='bus'?2.0:2.8);
      d.onBeforeRender=()=>{d.material.opacity=o.visible?Math.max(0,t)*.28:0;};haloRoot.add(d);
    }
   }
   haloRoot.visible=t>.035;
  },
  setNight(q){
   if(t===q||(Math.abs(q-t)<.003&&q!==0&&q!==1))return;t=q;
   for(const m of lighting.values())apply(m,q);
   haloRoot.visible=q>.035;
  },
  inspect:()=>({night:t,materials:[...lighting.values()].map(m=>[m.kind,m.light.emissive.toArray()]),lamps:lamps.size,
   byPart:Object.fromEntries(['buildings','decor','bus','festival'].map(k=>[k,[...lamps.values()].filter(p=>p===k).length])),
   shellGlazing:{outer: paneNodes.size,inner:windowNodes.size}}),
 };
 return result;
}
