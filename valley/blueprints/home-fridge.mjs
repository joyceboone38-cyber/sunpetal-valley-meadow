// Actual authored refrigerator hinge parts. Door transformations affect both
// the existing instanced draw matrix and corresponding collision mesh.
const FRIDGE=/Blossom_Kitchen_Refrigerator/i,LEAF1=/^Cube120(?:_|$)/,LEAF2=/^Cube123(?:_|$)/,MAX_ANGLE=Math.PI*.46;
// Only this verified sealed front face is removed. Every bevel, side, back,
// existing trim and all twelve movable door pieces remain original geometry.
function cavityGeometry(T,source){
 const p=source.attributes.position,ix=source.index;if(!p||!ix||ix.count%3)return null;
 const face=[],kept=[],box=new T.Box3(),v=new T.Vector3();
 for(let i=0;i<ix.count;i+=3){
  const ids=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)],verts=ids.map(k=>new T.Vector3().fromBufferAttribute(p,k));
  if(verts.every(v=>Math.abs(v.z-.32)<.00015&&Math.abs(Math.abs(v.x)-.348)<.0002&&(Math.abs(v.y-.1343)<.00025||Math.abs(v.y-1.3257)<.00025))){
    face.push(...ids);for(const q of verts)box.expandByPoint(q);
  }else kept.push(...ids);
 }
 if(face.length!==6||Math.abs(box.min.x+.348)>.0002||Math.abs(box.max.x-.348)>.0002||Math.abs(box.max.y-1.3257)>.00025||Math.abs(box.min.y-.1343)>.00025)return null;
 const g=source.clone();g.setIndex(kept);g.computeBoundingBox();g.computeBoundingSphere();g.name='Fridge shell with verified open cavity';return g;
}
function disposal(o){o.traverse(x=>{if(x.isMesh)x.geometry.dispose()})}

export class HomeFridge {
 constructor({T,runtime,actor,scene,notify=()=>{},food=null,storage=globalThis.localStorage}){Object.assign(this,{T,runtime,actor,scene,notify,food,storage});this.fridges=new Map();this.cavityGeometries=new Map();this.foodData={};this.orphans={};this.key='sunpetal-home-fridge-meals-v1:'+runtime.owner+':'+runtime.manifest.id+':'+runtime.manifest.version;for(const r of runtime.rootMap.values()){if(r.deleted||!FRIDGE.test(r.p.assetName))continue;const template=runtime.templates.get(r.p.assetId);if(!template||template.length!==r.parts.length)continue;const leaves=[];for(let i=0;i<template.length;i++){const name=template[i].name,pivot=LEAF1.test(name)?[.347,.49,.366]:LEAF2.test(name)?[.347,1.08,.366]:null;if(pivot)leaves.push({item:r.parts[i],base:r.parts[i].local.clone(),pivot})}if(leaves.length!==12)continue;const f={r,leaves,angle:0,target:0,moving:false,originalBox:r.box.clone(),limit:MAX_ANGLE};const bodyIndex=template.findIndex(q=>q.name==='Sphere092_1');if(bodyIndex<0||!this.installCavity(f,r.parts[bodyIndex]))continue;this.fridges.set(r.id,f)}this.restore();for(const f of this.fridges.values())this.refreshMeals(f)}
 installCavity(f,item){
  const T=this.T,original=item.geometry;let shell=this.cavityGeometries.get(original);if(!shell){shell=cavityGeometry(T,original);if(!shell)return false;this.cavityGeometries.set(original,shell)}
  // Instance rendering and collision both use the same open shell.
  const display=item.batch??item.mesh;if(!display)return false;
  const collision=f.r.collisionMeshes.find(c=>c.item===item);
  f.shell={item,original,display,collision};item.geometry=shell;display.geometry=shell;if(collision)collision.obj.geometry=shell;
  const group=new T.Group();group.name='Refrigerator cavity and fitted shelves';group.userData.layer=f.r.layer;group.userData.level=f.r.level;group.matrixAutoUpdate=false;group.matrix.copy(f.r.M.clone().multiply(f.r.L));this.runtime.group.add(group);f.interior=group;
  const mat=(c,e=null)=>{const m=new T.MeshStandardMaterial({color:c,roughness:.66,metalness:0,...(e?{emissive:e,emissiveIntensity:.35}:{})});return m};
  const cream=mat('#f5ebd4'),warmWhite=mat('#fff4e3','#c5aa83'),sage=mat('#a2bd9b'),shadow=mat('#d9cfb8'),lamp=mat('#fff7d5','#fff0ab');
  f.interiorMaterials=[cream,warmWhite,sage,shadow,lamp];
  const part=(name,w,h,d,x,y,z,m,parent=group)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.name=name;q.position.set(x,y,z);q.receiveShadow=true;parent.add(q);return q};
  // Replace the entire removed rectangle with narrow original-material jambs
  // only where a front frame belongs. These match the old hidden outline.
  const wood=item.material;
  part('Original oak left jamb',.048,1.1914,.02,-.324,.73,.310,wood);
  part('Original oak right jamb',.048,1.1914,.02,.324,.73,.310,wood);
  part('Original oak bottom rail',.60,.056,.02,0,.1623,.310,wood);
  part('Original oak divider',.60,.042,.02,0,.865,.310,wood);
  part('Original oak upper rail',.60,.038,.02,0,1.3067,.310,wood);
  // Full-depth pale cavity, not a painted front panel. Interior extends over
  // half a metre behind the opening, and all shelf tops are real solids.
  part('Refrigerator rear liner',.606,1.088,.035,0,.735,-.2925,warmWhite);
  part('Refrigerator left liner',.025,1.088,.592,-.3025,.735,-.003,cream);
  part('Refrigerator right liner',.025,1.088,.592,.3025,.735,-.003,cream);
  part('Refrigerator top liner',.58,.027,.592,0,1.264,-.003,cream);
  for(const y of [.210,.444,.675,.901,1.101]){
   part('Interior shelf',.58,.025,.554,0,y,-.014,warmWhite);
   part('Sage rounded shelf edging',.586,.031,.035,0,y,.264,sage);
   part('Left support rail',.023,.030,.51,-.275,y-.022,-.008,shadow);
   part('Right support rail',.023,.030,.51,.275,y-.022,-.008,shadow);
  }
  // Empty upper and lower cavities are divided by a physical insulated slab.
  part('Separate freezer divider',.58,.048,.56,0,.860,-.012,cream);
  part('Interior light panel',.17,.022,.075,0,1.235,-.182,lamp);
  const meals=new T.Group();meals.name='Actual stored cooked meals';group.add(meals);f.meals=meals;f.mealMaterials=[];this.runtime.updateBounds(f.r);return true;
 }
 refreshMeals(f){
  if(!f?.meals)return;disposal(f.meals);for(const m of f.mealMaterials)m.dispose();f.mealMaterials=[];f.meals.clear();
  const T=this.T,entries=this.foodData[f.r.id]??[];
  const mat=c=>{const m=new T.MeshStandardMaterial({color:c,roughness:.62});f.mealMaterials.push(m);return m};
  const plate=mat('#fef7df'),herb=mat('#7d9f58'),glaze=mat('#e5c58a');
  const add=(g,m,p,s=null,parent=f.meals)=>{const q=new T.Mesh(g,m);q.position.set(...p);if(s)q.scale.set(...s);parent.add(q);return q};
  entries.forEach((entry,i)=>{
    const x=i%2===0?-.145:.145,y=[.444,.675,.901][Math.floor(i/2)]+.0125,z=.087;
    const stored=new T.Group();stored.name='Cooked meal: '+entry.id+(entry.key&&entry.key!==entry.id?' ('+entry.key+')':'');stored.position.set(x,y,z);f.meals.add(stored);
    add(new T.CylinderGeometry(.099,.085,.018,18),plate,[0,.009,0],null,stored);
    const foodColor=this.food?.color?.(entry)??'#b78c55',meal=mat(foodColor);
    add(new T.SphereGeometry(.067,10,7),meal,[0,.038,0],[1,.55,.84],stored);
    for(let j=0;j<3;j++)add(new T.SphereGeometry(.015,7,5),j===1?glaze:herb,[Math.cos(j*2.1)*.044,.059,Math.sin(j*2.1)*.031],null,stored);
  });
 }

 v(x=0,y=0,z=0){return new this.T.Vector3(x,y,z)}
 floor(f){return this.runtime.elevations()[f.r.level]??this.runtime.elevations()[0]}
 at(f,x,y,z){return this.v(x,y,z).applyMatrix4(f.r.M.clone().multiply(f.r.L))}
 localTransform(f,leaf,angle){const T=this.T,[x,y,z]=leaf.pivot,L=f.r.L;return L.clone().multiply(new T.Matrix4().makeTranslation(x,y,z)).multiply(new T.Matrix4().makeRotationY(angle)).multiply(new T.Matrix4().makeTranslation(-x,-y,-z)).multiply(L.clone().invert()).multiply(leaf.base)}
 box(f,leaf,angle){return leaf.item.geometry.boundingBox.clone().applyMatrix4(f.r.M.clone().multiply(this.localTransform(f,leaf,angle)))}
 // Transparent obstruction check from actor waist to actual cabinet front.
 inReach(f){let p=this.actor.position;if(Math.abs(p.y-this.floor(f))>.32||f.r.deleted)return false;const front=this.at(f,0,.6,.43),delta=front.clone().sub(p);delta.y=0;const dist=delta.length();if(dist>1.42||dist<.001)return false;const ray=new this.T.Raycaster(p.clone().add(this.v(0,.65,0)),delta.multiplyScalar(1/dist),0,Math.max(0,dist-.075));return !ray.intersectObjects(this.runtime.collisionRoots.filter(q=>q!==f.r&&!q.deleted&&q.level===f.r.level&&q.p.role!=='furniture').flatMap(q=>q.collisionMeshes.map(c=>c.obj)),false).length}
 distance(f){const q=this.at(f,0,.5,.43),p=this.actor.position;return Math.hypot(q.x-p.x,q.z-p.z)}
 actorBlocked(f,angle){const p=this.actor.position,y=this.floor(f);if(Math.abs(p.y-y)>.33)return false;for(const leaf of f.leaves){const b=this.box(f,leaf,angle);if(b.max.y<y+.06||b.min.y>y+1.35)continue;const dx=Math.max(b.min.x-p.x,0,p.x-b.max.x),dz=Math.max(b.min.z-p.z,0,p.z-b.max.z);if(Math.hypot(dx,dz)<.20)return true}return false}
 intersects(a,b){const q=a.clone().intersect(b);if(q.isEmpty())return false;const d=q.getSize(this.v());return d.x>.025&&d.y>.035&&d.z>.025}
 // Existing closed authored overlaps are not invented obstacles, check only new
 // swing overlap. Nearby object part AABBs are conservative (refuse rather than clip).
 fixedBlocked(f,angle){const roots=this.runtime.collisionRoots.filter(q=>q!==f.r&&!q.deleted&&q.level===f.r.level);for(const leaf of f.leaves){const a=this.box(f,leaf,angle),prior=this.box(f,leaf,0);for(const q of roots){if(!a.intersectsBox(q.box))continue;for(const obj of q.collisionMeshes){const other=obj.obj.geometry.boundingBox.clone().applyMatrix4(obj.obj.matrixWorld);if(this.intersects(a,other)&&!this.intersects(prior,other))return true}}}return false}
 safeLimit(f){let last=0;for(let a=.12;a<=MAX_ANGLE+.001;a+=.12){if(this.fixedBlocked(f,a))break;last=a}return last}
 sync(f,angle){for(const leaf of f.leaves)leaf.item.local.copy(this.localTransform(f,leaf,angle));this.runtime.updateRoot(f.r.id,this.runtime.rows(f.r.M));f.angle=angle;if(f.interior){f.interior.matrix.copy(f.r.M.clone().multiply(f.r.L));f.interior.matrixWorldNeedsUpdate=true}}
 sweepActor(f,target){const span=target-f.angle,n=Math.max(1,Math.ceil(Math.abs(span)/.11));for(let i=1;i<=n;i++)if(this.actorBlocked(f,f.angle+span*i/n))return false;return true}
 toggle(f){if(f.moving)return false;const opening=f.angle<.16;let target=0;if(opening){target=this.safeLimit(f);if(target<.84){this.notify('The refrigerator door is blocked by nearby furniture. Move the blocker in Build Mode.');return false}}if(!this.sweepActor(f,target)){this.notify('Step to the side so the refrigerator doors can move safely.');return false}f.target=target;f.moving=true;this.notify(opening?'Opening refrigerator.':'Closing refrigerator.');return true}
 nearby(){let out=[];for(const f of this.fridges.values()){if(f.moving||!this.inReach(f))continue;const id=f.r.id,d=this.distance(f);out.push({id:'fridge:toggle:'+id,kind:'fridge',label:f.angle>.12?'Close refrigerator':'Open refrigerator',distance:.2*d+.20});if(f.angle>.8&&this.food){const entries=this.foodData[id]??[];if(entries.length<6)out.push({id:'fridge:store:'+id,kind:'fridge',label:'Store cooked meal ('+entries.length+'/6)',distance:.2*d+.22});if(entries.length)out.push({id:'fridge:take:'+id,kind:'fridge',label:'Retrieve cooked meal ('+entries.length+')',distance:.2*d+.24})}}return out.sort((a,b)=>a.distance-b.distance)}
 nearest(){return this.nearby()[0]??null}
 activate(id){if(!this.nearby().some(q=>q.id===id))return false;const [,op,...parts]=id.split(':'),rootId=parts.join(':'),f=this.fridges.get(rootId);if(!f)return false;if(op==='toggle')return this.toggle(f);if(op==='store')return this.storeMeal(rootId);if(op==='take')return this.takeMeal(rootId);return false}
 tick(dt){for(const f of this.fridges.values()){if(!f.moving)continue;const sign=Math.sign(f.target-f.angle),a=f.angle+sign*Math.min(Math.abs(f.target-f.angle),dt*3.6);if(this.actorBlocked(f,a)){f.target=f.angle;f.moving=false;this.notify('Refrigerator paused: step aside and use it again.');continue}if(this.fixedBlocked(f,a)){f.target=f.angle;f.moving=false;this.notify('Refrigerator paused: the door is blocked.');continue}this.sync(f,a);if(Math.abs(a-f.target)<.001){f.moving=false;this.notify(a>.12?'Refrigerator open.':'Refrigerator closed.')}}}
 save(){this.storage.setItem(this.key,JSON.stringify({...this.orphans,...this.foodData}))}
 restore(){if(!this.food)return;let state={};try{state=JSON.parse(this.storage?.getItem(this.key)??'{}')}catch{}for(const [id,entries]of Object.entries(state??{})){if(!Array.isArray(entries))continue;let good=entries.filter(e=>this.food.valid(e)).slice(0,6);if(this.fridges.has(id))this.foodData[id]=good;else this.orphans[id]=good}for(const [id,entries]of Object.entries(this.orphans)){while(entries.length){const e=entries[0];if(!this.food.give(e))break;entries.shift();try{this.save()}catch{entries.unshift(e);this.food.removeExact(e);break}}if(!entries.length)delete this.orphans[id]}}
 storeMeal(id){const entries=this.foodData[id]??=[];this.foodData[id]=entries;if(entries.length>=6)return false;const e=this.food.take();if(!e){this.notify('Cook a meal before storing it.');return false}entries.push(e);try{this.save()}catch{entries.pop();this.food.give(e);this.notify('Fridge could not save. Food returned to your bag.');return false}this.refreshMeals(this.fridges.get(id));this.notify('Cooked meal stored. '+entries.length+' of 6 servings stored.');return true}
 takeMeal(id){const entries=this.foodData[id]??[],e=entries[0];if(!e)return false;if(!this.food.give(e)){this.notify('There is no room in your bag.');return false}entries.shift();try{this.save()}catch{entries.unshift(e);this.food.removeExact(e);this.notify('Food stays in the fridge because save failed.');return false}this.refreshMeals(this.fridges.get(id));this.notify('Cooked meal returned to your bag.');return true}
 dispose(){for(const f of this.fridges.values()){if(f.angle!==0)this.sync(f,0);if(f.shell){const {item,original,display,collision}=f.shell;item.geometry=original;display.geometry=original;if(collision)collision.obj.geometry=original}if(f.interior){f.interior.removeFromParent();disposal(f.interior);for(const m of [...f.interiorMaterials,...f.mealMaterials])m.dispose()}}for(const g of this.cavityGeometries.values())g.dispose();this.cavityGeometries.clear();this.fridges.clear()}
}
