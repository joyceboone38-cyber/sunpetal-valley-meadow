import {isAddedFurniture,validFurniturePlacement} from './interior-catalog.mjs?v=interior-buy-1';
import {readBlueprintExteriorEdit} from '../authored-lot-decor.mjs?v=actual-edit-1';
export const BP_KEY='sunpetal-blueprint-homes-v1';
const clone=x=>JSON.parse(JSON.stringify(x)), owner=x=>x==='tay'||x==='taylor'?'tay':'joy';
// Interior roots are always selected by their authored stable IDs, never by
// render-batch IDs. A handful of exterior porch furnishings are adjusted in
// the village Build & Buy overlay instead; keep that editor the sole owner.
export const interiorFurnishing=p=>isAddedFurniture(p)?validFurniturePlacement(p):!!p&&((p.role==='furniture'&&!/^\d+_/.test(p.assetName??''))||/Blossom_Lighting_Floor_Lamp\.glb$/i.test(p.assetName??''))&&!/porch|courtyard|terrace|patio|balcony|outdoor|outside|exterior/i.test(p.room??'');
export const blueprintFurnishing=p=>!!p&&(p.role==='furniture'||/Blossom_Lighting_Floor_Lamp\.glb$/i.test(p.assetName??''));
const finite=m=>Array.isArray(m)&&m.length===4&&m.every(r=>Array.isArray(r)&&r.length===4&&r.every(Number.isFinite))&&m[3].every((v,i)=>Math.abs(v-(i===3?1:0))<1e-8);
export function readBlueprintState(storage=globalThis.localStorage){try{const q=JSON.parse(storage.getItem(BP_KEY)||'{}');return {selected:q.selected||{},edits:q.edits||{}}}catch{return {selected:{},edits:{}}}}
export function activeBlueprint(ownerName,storage=globalThis.localStorage){return readBlueprintState(storage).selected[owner(ownerName)]||null}
export function setActiveBlueprint(ownerName,choice,storage=globalThis.localStorage){const q=readBlueprintState(storage);if(choice)q.selected[owner(ownerName)]=choice;else delete q.selected[owner(ownerName)];try{storage.setItem(BP_KEY,JSON.stringify(q));return true}catch{return false}}
export class ProductionStore{
 constructor(storage=globalThis.localStorage){this.storage=storage;this.undoStack=[];this.redoStack=[]}
 get state(){return readBlueprintState(this.storage)}
 selected(who){return activeBlueprint(who,this.storage)}
 select(who,manifest){return setActiveBlueprint(who,{home:manifest.id,version:manifest.version,name:manifest.name},this.storage)}
 record(who,m,p){return this.state.edits[owner(who)]?.[m.id]?.[m.version]?.[p.id]||null}
 get(who,m,p){const r=this.record(who,m,p);return finite(r?.matrix)?clone(r.matrix):clone(p.matrixGameRowMajor)}
 isDeleted(who,m,p){return this.record(who,m,p)?.deleted===true}
 transact(who,m,changes,history=true){
  if(changes.some(c=>!blueprintFurnishing(m.placements.find(p=>p.id===c.id))))throw Error('Architecture is protected');
  const q=this.state,slot=(((q.edits[owner(who)]??={})[m.id]??={})[m.version]??={});
  const ids=new Set(),records=[];
  for(const c of changes){if(ids.has(c.id)||!m.placements.some(p=>p.id===c.id)||c.next&&(!finite(c.next.matrix)||typeof c.next.deleted!=='boolean'))throw Error('Invalid independent edit');ids.add(c.id);records.push({id:c.id,old:slot[c.id]?clone(slot[c.id]):null,next:c.next?clone(c.next):null});}
  for(const c of records){if(c.next)slot[c.id]=c.next;else delete slot[c.id]}
  try{this.storage.setItem(BP_KEY,JSON.stringify(q));if(JSON.stringify(readBlueprintState(this.storage))!==JSON.stringify(q))throw Error('Save verification failed')}catch{throw Error('Save unavailable; no changes applied')}
  if(history){this.undoStack.push({who,m,records});this.redoStack.length=0}return records;
 }
 restoreHistory(src,dst,back){const q=src.at(-1);if(!q)return null;this.transact(q.who,q.m,q.records.map(r=>({id:r.id,next:back?r.old:r.next})),false);src.pop();dst.push(q);return q.records.map(r=>r.id)}
 undo(){return this.restoreHistory(this.undoStack,this.redoStack,true)}
 redo(){return this.restoreHistory(this.redoStack,this.undoStack,false)}
 move(who,m,p,matrix){return this.transact(who,m,[{id:p.id,next:{matrix,deleted:false}}])}
}

// A live view never activates or switches houses. Exact owner/home/version
// is checked on each transaction, so an older open tab cannot edit a house
// that is no longer on that lot. Workshop storage remains entirely separate.
export function isActiveBlueprint(who,m,storage=globalThis.localStorage){
 const sel=activeBlueprint(who,storage);
 if(!sel||sel.home!==m?.id||sel.version!==m?.version)return false;
 try{const source=JSON.parse(storage.getItem('sunpetal-player-lot-source-v1')||'{}')[owner(who)];return source!=='workshop'}catch{return false}
}
export class ActiveHomeStore extends ProductionStore{
 constructor(who,storage=globalThis.localStorage){super(storage);this.live=true;this.who=owner(who);this.knownAdded=new Map()}
 assertActive(who,m){if(owner(who)!==this.who||!isActiveBlueprint(who,m,this.storage))throw Error('This home is no longer active on this lot. Return to the village.')}
 select(){throw Error('Choose an active home from the premade catalog')}
 editable(p){return interiorFurnishing(p)}
 record(who,m,p){return interiorFurnishing(p)?super.record(who,m,p):readBlueprintExteriorEdit(this.storage,who,m,p)}
 placements(who,m){const slot=this.state.edits?.[owner(who)]?.[m.id]?.[m.version]??{},prior=new Set(m.placements.map(p=>p.id));const added=Object.entries(slot).filter(([id,r])=>r?.created?.id===id&&validFurniturePlacement(r.created)&&finite(r.created.matrixGameRowMajor)&&finite(r.created.localAssetMatrixGameRowMajor)&&finite(r.matrix)&&!prior.has(id)).slice(0,150).map(([,r])=>clone(r.created));const key=m.id+'|'+m.version;const known=this.knownAdded.get(key)??new Map();for(const p of added)known.set(p.id,clone(p));this.knownAdded.set(key,known);const all=new Map(added.map(p=>[p.id,p]));for(const p of known.values())if(!prior.has(p.id)&&!all.has(p.id))all.set(p.id,clone(p));return [...m.placements,...all.values()]}
 isDeleted(who,m,p){const r=this.record(who,m,p);return isAddedFurniture(p)?!r?.created||r.deleted===true:super.isDeleted(who,m,p)}
 add(who,m,p){this.assertActive(who,m);if(!validFurniturePlacement(p)||!finite(p.matrixGameRowMajor)||!finite(p.localAssetMatrixGameRowMajor)||m.placements.some(q=>q.id===p.id))throw Error('Invalid catalog furnishing');if(this.placements(who,m).filter(isAddedFurniture).length>=150)throw Error('This home has reached its added furniture limit. Remove some items first.');const expanded={...m,placements:[...m.placements,p]};this.transact(who,expanded,[{id:p.id,next:{matrix:clone(p.matrixGameRowMajor),deleted:false,created:clone(p)}}]);m.placements.push(p);const key=m.id+'|'+m.version,known=this.knownAdded.get(key)??new Map();known.set(p.id,clone(p));this.knownAdded.set(key,known);return p.id}
 transact(who,m,changes,history=true){this.assertActive(who,m);if(changes.some(c=>!interiorFurnishing(m.placements.find(p=>p.id===c.id))))throw Error('Walls, stairs and outdoor decorations are edited separately');const safe=changes.map(c=>{const p=m.placements.find(p=>p.id===c.id),old=this.record(who,m,p);if(!isAddedFurniture(p)||!c.next)return c;const created=c.next.created??old?.created??p;if(!validFurniturePlacement(created)||created.id!==c.id||!finite(created.matrixGameRowMajor)||!finite(created.localAssetMatrixGameRowMajor))throw Error('Invalid catalog furnishing');return {...c,next:{...c.next,created:clone(created)}}});return super.transact(who,m,safe,history)}
 reset(who,m,ids){return this.transact(who,m,ids.map(id=>{const p=m.placements.find(p=>p.id===id),r=this.record(who,m,p);return {id,next:isAddedFurniture(p)&&r?.created?{matrix:clone(r.created.matrixGameRowMajor),deleted:false,created:clone(r.created)}:null}}))}
 changes(who,m){const slot=this.state.edits?.[owner(who)]?.[m.id]?.[m.version]??{};return this.placements(who,m).filter(p=>interiorFurnishing(p)&&slot[p.id]).map(p=>({id:p.id,matrix:this.get(who,m,p),deleted:this.isDeleted(who,m,p)}))}
}
