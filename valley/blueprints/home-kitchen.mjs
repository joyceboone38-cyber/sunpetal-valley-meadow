// Physical props and live, mesh-derived approach anchors for the home pilot.
// Props are purely session visuals: the common kitchen core owns every bag
// mutation and recipe mastery award at the successful final step.
export const HOME_KITCHEN_RECIPES=Object.freeze(['tomatoSoup','berryPancakes','coralTart']);
const makeMat=(T,color,opt={})=>new T.MeshStandardMaterial({color,roughness:.66,...opt});
function mesh(T,g,parent,material,x=0,y=0,z=0){const o=new T.Mesh(g,material);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o}
function plate(T,g){const porcelain=makeMat(T,'#fff2db'),rim=makeMat(T,'#d2b999');mesh(T,new T.CylinderGeometry(.152,.122,.019,28),g,porcelain,0,.0095,0);mesh(T,new T.TorusGeometry(.13,.005,6,30),g,rim,0,.019,0).rotation.x=Math.PI/2}
function soupBowl(T,g){const ceramic=makeMat(T,'#e9e8d4'),trim=makeMat(T,'#7f9b73'),soup=makeMat(T,'#dc6547',{roughness:.38}),cream=makeMat(T,'#ffe5b5'),basil=makeMat(T,'#579451');
 const profile=[[0,.01],[.056,.01],[.083,.025],[.104,.057],[.115,.091],[.111,.098],[.100,.093],[.094,.063],[.075,.034],[.035,.022],[0,.022]].map(([x,y])=>new T.Vector2(x,y));
 mesh(T,new T.LatheGeometry(profile,30),g,ceramic);mesh(T,new T.TorusGeometry(.108,.0035,6,30),g,trim,0,.095,0).rotation.x=Math.PI/2;
 mesh(T,new T.CylinderGeometry(.101,.096,.004,30),g,soup,0,.082,0);
 const points=Array.from({length:26},(_,i)=>{const t=i/25*Math.PI*1.9,r=.008+.047*i/25;return new T.Vector3(Math.cos(t)*r,.085,Math.sin(t)*r)});mesh(T,new T.TubeGeometry(new T.CatmullRomCurve3(points),25,.003,5,false),g,cream);
 for(const [x,z,a] of [[-.031,.021,.5],[.029,-.031,-.6]]){const leaf=mesh(T,new T.SphereGeometry(.014,10,6),g,basil,x,.087,z);leaf.scale.set(.65,.13,1.3);leaf.rotation.y=a}
}
function pancakes(T,g){plate(T,g);const pancake=makeMat(T,'#d99b54'),browned=makeMat(T,'#b8793e'),gold=makeMat(T,'#f4c47a'),syrup=makeMat(T,'#ac6234',{roughness:.31}),blue=makeMat(T,'#3b497d'),red=makeMat(T,'#c44459'),melt=makeMat(T,'#f8d884');
 for(let i=0;i<4;i++){const x=[0,.004,-.003,.002][i],z=[0,-.005,.004,0][i],y=.033+i*.021;mesh(T,new T.CylinderGeometry(.092,.096,.021,28),g,pancake,x,y,z);mesh(T,new T.CylinderGeometry(.086,.086,.003,28),g,gold,x,y+.0105,z);mesh(T,new T.TorusGeometry(.091,.0026,5,28),g,browned,x,y+.007,z).rotation.x=Math.PI/2}
 mesh(T,new T.CylinderGeometry(.06,.067,.006,24),g,syrup,0,.111,0);for(let i=0;i<6;i++){const a=i*Math.PI/3,r=.042+.007*(i%2);mesh(T,new T.SphereGeometry(.013,10,7),g,i%3?blue:red,Math.cos(a)*r,.124,Math.sin(a)*r)}
 const butter=mesh(T,new T.BoxGeometry(.028,.011,.028),g,melt,-.006,.123,.004);butter.rotation.y=.4;
}
function wedge(T,g,mat,y,h){const s=new T.Shape();s.moveTo(-.075,-.055);s.lineTo(.075,-.055);s.lineTo(.003,.090);s.closePath();const geo=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:.0025,bevelThickness:.0018,bevelSegments:1,steps:1});geo.rotateX(-Math.PI/2);return mesh(T,geo,g,mat,0,y,0)}
function carrotCake(T,g){plate(T,g);const cake=makeMat(T,'#bd8045'),frost=makeMat(T,'#fff0da'),nuts=makeMat(T,'#7d5132'),carrot=makeMat(T,'#df823b'),leaf=makeMat(T,'#73a35c');
 for(let i=0;i<3;i++){wedge(T,g,cake,.021+i*.028,.019);wedge(T,g,frost,.039+i*.028,.007)}
 const icon=mesh(T,new T.ConeGeometry(.013,.043,8),g,carrot,-.006,.111,-.014);icon.rotation.z=Math.PI/2;icon.rotation.y=.2;
 const top=mesh(T,new T.SphereGeometry(.011,8,5),g,leaf,.015,.111,-.011);top.scale.set(1.45,.25,.8);
 for(let i=0;i<5;i++)mesh(T,new T.SphereGeometry(.0045,6,4),g,nuts,-.044+.022*i,.1065,.038);
}
export function makePilotDish(T,id){if(!HOME_KITCHEN_RECIPES.includes(id))return null;const g=new T.Group();g.name=id==='tomatoSoup'?'Tomato soup in ceramic bowl':id==='berryPancakes'?'Berry pancake stack':'Three-layer carrot cake slice';if(id==='tomatoSoup')soupBowl(T,g);else if(id==='berryPancakes')pancakes(T,g);else carrotCake(T,g);return g}
function disposeGroup(g){if(!g)return;g.removeFromParent();const geos=new Set(),mats=new Set();g.traverse(o=>{if(o.isMesh){geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m)}});for(const a of geos)a.dispose();for(const a of mats)a.dispose()}
function produce(T,group,id,small=false){const red=makeMat(T,'#e46548'),green=makeMat(T,'#668c4b'),orange=makeMat(T,'#e98d38'),brown=makeMat(T,'#cda678'),cream=makeMat(T,'#f3e6cc'),violet=makeMat(T,'#7f4f86'),blue=makeMat(T,'#415380');const r=small?.033:.044;
 if(id==='tomatoSoup'){for(let i=0;i<3;i++){const x=(i-1)*r*1.65,z=(i%2)*r;mesh(T,new T.SphereGeometry(r,10,7),group,red,x,r,z);const stem=mesh(T,new T.SphereGeometry(r*.42,8,5),group,green,x,1.82*r,z);stem.scale.set(1,.21,1)}mesh(T,new T.SphereGeometry(r*.9,10,7),group,cream,r*.7,r,-r*1.7)}
 else if(id==='berryPancakes'){for(let i=0;i<5;i++){const a=i*2.38;mesh(T,new T.SphereGeometry(r*.63,9,6),group,i%3?blue:violet,Math.cos(a)*r*1.2,r*.6,Math.sin(a)*r*1.2)}const jar=mesh(T,new T.CylinderGeometry(r*.62,r*.8,r*1.5,10),group,cream,-r*1.55,r*.75,-r);jar.rotation.z=.12;mesh(T,new T.SphereGeometry(r*.67,9,6),group,brown,r*1.6,r*.62,r*.4)}
 else {for(let i=0;i<3;i++){const c=mesh(T,new T.ConeGeometry(r*.48,r*2.4,10),group,orange,(i-1)*r*1.3,r*.4,0);c.rotation.x=-Math.PI*.5;c.rotation.y=.28*i;const top=mesh(T,new T.SphereGeometry(r*.40,8,5),group,green,(i-1)*r*1.3,r*.45,-r*1.2);top.scale.set(1,.5,1.2)}mesh(T,new T.CylinderGeometry(r*.73,r*.87,r,12),group,brown,-r*.4,r*.5,r*1.4)}
}
function boardProp(T,id){const g=new T.Group(),wood=makeMat(T,'#c28c59'),edge=makeMat(T,'#936c49'),blade=makeMat(T,'#aeb8bc',{metalness:.5,roughness:.4});
 mesh(T,new T.BoxGeometry(.29,.022,.21),g,wood,0,.011,0);mesh(T,new T.BoxGeometry(.05,.018,.07),g,wood,.17,.011,0);
 const food=new T.Group();food.position.set(-.025,.023,.012);g.add(food);produce(T,food,id);
 if(id==='tomatoSoup'){const knife=mesh(T,new T.BoxGeometry(.10,.006,.024),g,blade,.063,.039,-.070);knife.rotation.y=.18;mesh(T,new T.BoxGeometry(.046,.013,.016),g,edge,.129,.040,-.058)}
 else{const bowl=new T.Group();bowl.position.set(.08,.024,-.035);g.add(bowl);mesh(T,new T.CylinderGeometry(.052,.038,.037,16),bowl,makeMat(T,'#eec4aa'),0,.018,0)}
 return g;
}
function cookerProp(T,id){const g=new T.Group(),metal=makeMat(T,'#577369',{metalness:.2}),brass=makeMat(T,'#946c4d',{metalness:.35}),liquid=makeMat(T,id==='tomatoSoup'?'#c95239':'#e1b776',{roughness:.4});
 if(id==='tomatoSoup'){const p=[[0,0],[.09,0],[.102,.014],[.105,.096],[.104,.103],[.096,.098],[.096,.020],[.06,.012],[0,.012]].map(q=>new T.Vector2(...q));mesh(T,new T.LatheGeometry(p,24),g,metal);mesh(T,new T.CylinderGeometry(.094,.094,.005,24),g,liquid,0,.081,0);for(const a of [-1,1]){const h=mesh(T,new T.TorusGeometry(.029,.008,6,12),g,brass,a*.119,.079,0);h.rotation.x=Math.PI/2}}
 else if(id==='berryPancakes'){mesh(T,new T.CylinderGeometry(.115,.09,.023,24),g,metal,0,.014,0);mesh(T,new T.CylinderGeometry(.096,.095,.009,24),g,liquid,0,.030,0);mesh(T,new T.BoxGeometry(.04,.019,.126),g,brass,0,.024,.17)}
 // Oven recipe uses the actual oven heat effect; no pot pretending to bake.
 return g}
function basketProp(T,id){const g=new T.Group();const wicker=makeMat(T,'#bb8b54'),cream=makeMat(T,'#f0d8aa');mesh(T,new T.CylinderGeometry(.079,.061,.056,18),g,wicker,0,.028,0);mesh(T,new T.TorusGeometry(.073,.005,6,18),g,cream,0,.056,0).rotation.x=Math.PI/2;const handle=new T.TorusGeometry(.068,.006,6,12,Math.PI);mesh(T,handle,g,wicker,0,.055,0);const inside=new T.Group();inside.position.y=.055;g.add(inside);produce(T,inside,id,true);inside.scale.setScalar(.62);return g}
const kindDefs=[['pantry',/Kitchen_Refrigerator/i,'Refrigerator'],['prep',/Kitchen_Counter|Kitchen_Island/i,'Prep counter'],['stove',/Floral_Stove/i,'Stove'],['plate',/Kitchen_Dining_Table/i,'Dining table'],['sink',/Kitchen_Sink/i,'Kitchen sink']];
export class HomeKitchen {
 constructor({T,scene,runtime,actor,avatar,furnishings,fridges,doors,legacyStations=[],notify=()=>{}}){Object.assign(this,{T,scene,runtime,actor,avatar,furnishings,fridges,doors,legacyStations,notify});this.preview=new T.Group();this.preview.name='Relaxed physical kitchen';scene.add(this.preview);this.defs=[];this.hand=actor.getObjectByName('RightHand')??actor.getObjectByName('mixamorig:RightHand');this.carry=null;this.prop=null;this.steam=null;this.ovenGlow=null;this.openedFridge=null;this.step=null;this.age=0;this.cacheKey='';this.cacheStations=[];this.buildDefinitions()}
 v(x=0,y=0,z=0){return new this.T.Vector3(x,y,z)}
 buildDefinitions(){const f=this.furnishings,roots=[...this.runtime.rootMap.values()].filter(r=>!r.deleted),hasCounter=roots.some(r=>/Kitchen_Counter|Kitchen_Island/i.test(r.p.assetName));
  for(const [kind,matcher,label] of kindDefs){let matched=roots.filter(r=>matcher.test(r.p.assetName));if(kind==='prep'&&!hasCounter)matched=roots.filter(r=>/Kitchen_Dining_Table/i.test(r.p.assetName));
   for(const r of matched){const fallback=kind==='prep'&&!hasCounter;const localX=fallback?-.34:kind==='plate'&&!hasCounter?.32:kind==='stove'?.2:0,localZ=kind==='stove'?.11:0;
    const target=f.world(r,localX,0,localZ),floor=f.level(r),surface=['prep','plate','stove'].includes(kind)?f.surface(r,localX,localZ):null;if(['prep','plate','stove'].includes(kind)&&(!surface||surface.y-floor<.22||surface.y-floor>1.32))continue;
    // Some stove bounds include an upper flue; the actual burner at x=.2,z=.11 is a separate low cooktop surface.
    let candidates=f.candidates(r).filter(q=>f.lineClear(q,target,r)&&Math.abs(q.y-floor)<.19);
    if(kind==='pantry'){const fr=this.fridges?.fridges?.get(r.id);if(!fr)continue;const limit=this.fridges.safeLimit(fr);if(limit<.84)continue;candidates=candidates.filter(p=>this.fridgeSweepAt(fr,p,limit))}
    if(kind==='stove'){const legacy=this.legacyStations.find(q=>q.rootId===r.id);if(legacy){const q=this.v(legacy.x,legacy.y,legacy.z);if(!candidates.some(p=>p.distanceTo(q)<.05))candidates.push(q)}}
    if(!candidates.length)continue;
    // Prefer real approach on the asset's forward side (the avatar faces the
    // work surface), but keep all mesh-tested alternatives for narrow layouts.
    const front=f.world(r,localX,0,.75),frontXZ=this.v(front.x,floor,front.z);
    candidates.sort((a,b)=>a.distanceTo(frontXZ)-b.distanceTo(frontXZ));
    if(kind==='prep'&&!fallback||kind==='stove'&&hasCounter||kind==='sink'){
     const axis=f.quarter(r),frontOnly=candidates.filter(q=>(q.x-target.x)*axis.x+(q.z-target.z)*axis.z>.12&&Math.hypot(q.x-target.x,q.z-target.z)<1.07);
     if(frontOnly.length>=2)candidates=frontOnly;
    }
    if(kind==='plate'&&hasCounter){const stove=roots.find(x=>/Floral_Stove/i.test(x.p.assetName)),origin=stove?f.world(stove,0,0,0):null;if(origin){let far=candidates.filter(q=>Math.hypot(q.x-target.x,q.z-target.z)<1.05).sort((a,b)=>Math.hypot(b.x-origin.x,b.z-origin.z)-Math.hypot(a.x-origin.x,a.z-origin.z));if(far.length>=3)candidates=far.slice(0,Math.max(3,Math.ceil(far.length*.6)))}}

    if(fallback||kind==='plate'&&!hasCounter){const preferred=candidates.slice().sort((a,b)=>Math.hypot(a.x-target.x,a.z-target.z)-Math.hypot(b.x-target.x,b.z-target.z));candidates=preferred.slice(0,Math.max(4,Math.ceil(preferred.length*.55)))}
    this.defs.push({id:'home-kitchen:'+kind+':'+r.id,kind,root:r,label:fallback?'Prep at dining table':label,floor,target,surface,candidates,preferred:candidates[0]})
   }
  }
 }
 fridgeSweepAt(fr,p,limit){for(let a=0;a<=limit+.001;a+=.11)for(const leaf of fr.leaves){const b=this.fridges.box(fr,leaf,a);if(Math.hypot(Math.max(b.min.x-p.x,0,p.x-b.max.x),Math.max(b.min.z-p.z,0,p.z-b.max.z))<.205)return false}return true}
 pathTo(q){const p=this.actor.position,d=Math.hypot(p.x-q.x,p.z-q.z);if(d>1.42||Math.abs(q.y-p.y)>.3)return false;let y=p.y;for(let i=1,n=Math.max(1,Math.ceil(d/.08));i<=n;i++){const x=this.T.MathUtils.lerp(p.x,q.x,i/n),z=this.T.MathUtils.lerp(p.z,q.z,i/n),h=this.runtime.walkStep(x,z,y);if(h==null||Math.abs(h-y)>.18)return false;y=h;}return true}
 stations(){const p=this.actor.position,dist=q=>Math.hypot(q.x-p.x,q.z-p.z),key=[Math.round(p.x*12),Math.round(p.y*12),Math.round(p.z*12),...[...(this.doors?.doors?.values?.()??[])].map(d=>Math.round((d.fraction??0)*12)),...[...(this.fridges?.fridges?.values?.()??[])].map(f=>Math.round(f.angle*12))].join('|');if(key===this.cacheKey)return this.cacheStations;this.cacheKey=key;this.cacheStations=this.defs.map(d=>{
  // Pick a valid nearby anchor along a collision-tested direct approach; keep
  // the preferred anchor when distant so the core always knows the given kind.
  let near=d.candidates.filter(q=>Math.abs(q.y-p.y)<.3&&dist(q)<.78).sort((a,b)=>dist(a)-dist(b));
  const reachable=near.find(q=>this.pathTo(q)),best=reachable??d.preferred;const heading=Math.atan2(d.target.x-best.x,d.target.z-best.z);
  return {id:d.id,rootId:d.root.id,kind:d.kind,label:d.label,x:best.x,y:best.y,z:best.z,space:String(d.root.level),heading,reach:.57,enabled:!d.root.deleted,reachable:()=>!!reachable,surface:d.surface,definition:d}
 });return this.cacheStations}
 findStation(id){return this.defs.find(d=>d.id===id)}
 moveTo(s){const q=this.v(s.x,s.y,s.z);if(!this.pathTo(q))return false;this.actor.position.copy(q);if(Number.isFinite(s.heading))this.actor.rotation.y=s.heading;this.actor.updateMatrixWorld(true);this.cacheKey='';return true}
 action(active,step,station,recipe){if(active){this.age=0;this.step=step;this.disposeProp();this.clearCarry();const def=station.definition??this.findStation(station.id),r=def?.root;const id=recipe.id;
   if(step.kind==='pantry'){const fr=this.fridges?.fridges?.get(r?.id);if(fr&&!fr.moving&&fr.angle<.16&&this.fridges.toggle(fr))this.openedFridge=fr}
   else if(step.kind==='prep'||step.kind==='plate'||step.kind==='stove'){
    if(step.kind==='prep')this.prop=boardProp(this.T,id);else if(step.kind==='plate')this.prop=makePilotDish(this.T,id);else if(id!=='coralTart')this.prop=cookerProp(this.T,id);
    if(this.prop&&def?.surface){this.prop.position.copy(def.surface);this.prop.position.y+=.006;this.prop.rotation.y=this.furnishings.heading(r);this.preview.add(this.prop)}
    if(step.kind==='stove'){
      const legacy=this.legacyStations.find(q=>q.rootId===r?.id);
      if(id!=='coralTart'){this.currentBurner=legacy?.animation;this.currentBurner?.start?.(recipe.method);if(this.prop){this.steam=new this.T.Group();const material=new this.T.MeshBasicMaterial({color:'#f8ead2',transparent:true,opacity:.30,depthWrite:false});for(let i=0;i<5;i++){const o=mesh(this.T,new this.T.SphereGeometry(.014,8,6),this.steam,material,0,.1,0);o.scale.set(.8,1.45,.8)}this.prop.add(this.steam)}}
      else if(r){this.ovenGlow=new this.T.Group();const glow=mesh(this.T,new this.T.PlaneGeometry(.17,.12),this.ovenGlow,new this.T.MeshBasicMaterial({color:'#ef9a48',transparent:true,opacity:.28,depthWrite:false}),0,0,0);const at=this.furnishings.world(r,0,.53,.370);this.ovenGlow.position.copy(at);this.ovenGlow.rotation.y=this.furnishings.heading(r);this.preview.add(this.ovenGlow)}
    }
   }
  }else{
   const kind=step.kind;this.disposeProp();if(this.openedFridge&&!this.openedFridge.moving&&this.openedFridge.angle>.12)this.fridges?.toggle(this.openedFridge);this.openedFridge=null;
   this.step=null;if(kind!=='plate'&&recipe?.id&&this.hand){this.carry=kind==='stove'?makePilotDish(this.T,recipe.id):basketProp(this.T,recipe.id);this.carry.name='Hand-carried cooking prop';this.preview.add(this.carry);this.carry.scale.setScalar(kind==='stove'?.65:.8)}
  }}
 update(dt,active){this.age+=dt;if(!active){if(this.prop||this.currentBurner||this.ovenGlow)this.disposeProp();if(this.carry)this.clearCarry();this.step=null;return}
  if(this.currentBurner)this.currentBurner.update?.(dt);
  if(this.steam)for(let i=0;i<this.steam.children.length;i++){const o=this.steam.children[i],t=(this.age*.8+i/this.steam.children.length)%1;o.position.set(Math.sin(i*1.7+t*3)*.023,.104+t*.15,Math.cos(i*2+t*2)*.023);o.scale.setScalar(.65+t*.75)}
  if(this.carry&&this.hand){this.actor.updateMatrixWorld(true);const p=this.hand.getWorldPosition(this.v()),forward=this.v(0,0,1).transformDirection(this.actor.matrixWorld);this.carry.position.copy(p).addScaledVector(forward,.035);this.carry.position.y-=.048;this.carry.rotation.y=this.actor.rotation.y;}
 }
 clearCarry(){if(this.carry)disposeGroup(this.carry);this.carry=null}
 disposeProp(){this.currentBurner?.stop?.();this.currentBurner=null;if(this.prop)disposeGroup(this.prop);this.prop=null;this.steam=null;if(this.ovenGlow)disposeGroup(this.ovenGlow);this.ovenGlow=null}
 dispose(){this.disposeProp();this.clearCarry();this.preview.removeFromParent()}
}
