// The names here are existing cookbook IDs. Nothing adds a new recipe.
import * as T from './vendor/three.module.min.js';
import {loadReefModel} from './reef-model-loader.js';
export const TABLE_FOOD=Object.freeze({
  perchGrill:{file:'./environment/cooking/seafood/Lemon_Grilled_Perch.glb',plate:true},
  fishChips:{file:'./environment/cooking/seafood/Fish_and_Chips.glb',plate:true},
  garlicBread:{file:'./environment/treats/baguette.glb'},
  blueberryMuffins:{file:'./environment/treats/muffin.glb'},
  strawberryShortcake:{file:'./environment/treats/cake_strawberry_slice.glb'},
});
const models=new Map();
function loadEntry(path){
 if(!models.has(path))models.set(path,loadReefModel(path).then(g=>{
  if(new T.Box3().setFromObject(g.scene).isEmpty())throw Error('No mesh in dish');
  return g.scene;
 }).catch(e=>{models.delete(path);throw e;}));
 return models.get(path);
}
export const prepareTableFood=key=>loadEntry(TABLE_FOOD[key.split(':')[0]].file);
const slotID=({uid,slot})=>uid+':'+slot;
export function cleanTableDishes(saved,recipes){
 const entries=Array.isArray(saved)?saved:[];
 const result=[],seen=new Set();
 for(const e of entries){
  if(result.length>=120)break;
  if(!e||typeof e.uid!=='string'||!e.uid.length||e.uid.length>40||!Number.isInteger(e.slot)||e.slot<0||e.slot>2||typeof e.key!=='string')continue;
  const m=/^([A-Za-z]+):([123])$/.exec(e.key);
  if(!m||!Object.hasOwn(recipes,m[1])||seen.has(slotID(e)))continue;
  seen.add(slotID(e));result.push({uid:e.uid,slot:e.slot,key:e.key});
 }
 return result;
}
export function makeTableFoodView(parent,furniture) {
 const ext=new T.Group();
 ext.name='Cottage table meals';parent.add(ext);
 const parts=new Map(),positions=new Map();
 const plateGeo=new T.CylinderGeometry(.5,.425,.052,28);
 const plateMat=new T.MeshStandardMaterial({color:'#fff2d8',roughness:.48});
 let length=0;
 function update(rows,active) {
  ext.visible=active;
  if(!active||(!rows?.length&&!parts.size))return;
  const surfaces=furniture.tableSurfaces();
  positions.clear();
  for(const s of surfaces)positions.set(slotID(s),s);
  const visible=new Set();
  for(const row of rows??[]){
   const k=slotID(row),point=positions.get(k),style=TABLE_FOOD[row.key.split(':')[0]];
   if(!point||!style)continue;
   visible.add(k);
   let p=parts.get(k);
   if(p&&p.key!==row.key){ext.remove(p.group);parts.delete(k);p=null;}
   if(!p){
    const group=new T.Group();group.name='Plated '+row.key;ext.add(group);
    p={group,key:row.key};parts.set(k,p);
    const which=p;
    loadEntry(style.file).then(src=>{
     if(parts.get(k)!==which)return;
     const m=src.clone(true), b=new T.Box3().setFromObject(m),d=b.getSize(new T.Vector3()),max=Math.max(d.x,d.z,.01);
     const s=style.plate?1/max:.77/max;
     m.scale.multiplyScalar(s);b.setFromObject(m);
     m.position.set(-(b.min.x+b.max.x)/2,-b.min.y+(style.plate?0:.052),-(b.min.z+b.max.z)/2);
     m.traverse(f=>{if(f.isMesh){f.castShadow=true;f.receiveShadow=true;}});
     group.add(m);
     if(!style.plate){const plate=new T.Mesh(plateGeo,plateMat);plate.position.y=.026;plate.receiveShadow=true;group.add(plate);}
    }).catch(()=>{if(parts.get(k)===which){ext.remove(group);parts.delete(k);}});
   }
   p.group.position.set(point.x,point.y+.007,point.z);p.group.rotation.y=point.rot;p.group.scale.setScalar(point.size);
  }
  for(const [k,p] of parts)if(!visible.has(k)){ext.remove(p.group);parts.delete(k);}
  length=parts.size;
 }
 return {update,dispose(){ext.removeFromParent();parts.clear();plateGeo.dispose();plateMat.dispose();}};
}
