export const BP_KEY='sunpetal-blueprint-homes-v1';
const clone=x=>JSON.parse(JSON.stringify(x)), owner=x=>x==='tay'||x==='taylor'?'tay':'joy';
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
  const q=this.state,slot=(((q.edits[owner(who)]??={})[m.id]??={})[m.version]??={});
  const ids=new Set(),records=[];
  for(const c of changes){if(ids.has(c.id)||!m.placements.some(p=>p.id===c.id)||c.next&&(!finite(c.next.matrix)||typeof c.next.deleted!=='boolean'))throw Error('Invalid independent edit');ids.add(c.id);records.push({id:c.id,old:slot[c.id]?clone(slot[c.id]):null,next:c.next?clone(c.next):null});}
  for(const c of records){if(c.next)slot[c.id]=c.next;else delete slot[c.id]}
  try{this.storage.setItem(BP_KEY,JSON.stringify(q))}catch{throw Error('Save unavailable; no changes applied')}
  if(history){this.undoStack.push({who,m,records});this.redoStack.length=0}return records;
 }
 restoreHistory(src,dst,back){const q=src.at(-1);if(!q)return null;this.transact(q.who,q.m,q.records.map(r=>({id:r.id,next:back?r.old:r.next})),false);src.pop();dst.push(q);return q.records.map(r=>r.id)}
 undo(){return this.restoreHistory(this.undoStack,this.redoStack,true)}
 redo(){return this.restoreHistory(this.redoStack,this.undoStack,false)}
 move(who,m,p,matrix){return this.transact(who,m,[{id:p.id,next:{matrix,deleted:false}}])}
}
