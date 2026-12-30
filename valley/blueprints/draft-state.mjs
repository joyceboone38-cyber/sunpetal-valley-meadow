import {ProductionStore,BP_KEY,readBlueprintState} from './production-state.mjs?v=actual-edit-1';
export const DRAFT_KEY='sunpetal-blueprint-workshop-drafts-v1';
const READY_KEY=DRAFT_KEY+'-ready';
const owner=x=>x==='tay'||x==='taylor'?'tay':'joy';
const key=(who,m)=>owner(who)+'/'+m.id+'/'+m.version;
const storageOrNull=()=>{try{return globalThis.localStorage}catch{return null}};
const read=(storage,k)=>{try{return JSON.parse(storage?.getItem(k)||'{}')}catch{return {}}};
export class DraftStore extends ProductionStore{
 constructor(storage=storageOrNull()){
  const adapter={getItem:k=>storage?.getItem(k===BP_KEY?DRAFT_KEY:k)??null,setItem:(k,v)=>{if(!storage)throw Error('Local storage unavailable');storage.setItem(k===BP_KEY?DRAFT_KEY:k,v)}};
  super(adapter);this.raw=storage;this.workshop=true;
 }
 selected(){return null}
 select(){throw Error('Workshop drafts cannot activate a home')}
 // Prior previews stay intact. Seed their furniture edits into the draft only once.
 seed(who,m){if(!this.raw)return;const k=key(who,m),marks=read(this.raw,DRAFT_KEY+'-seeded');if(marks[k])return;
  const state=readBlueprintState(this.raw),active=state.selected?.[owner(who)];
  const old=active?.home===m.id&&active?.version===m.version?{}:state.edits?.[owner(who)]?.[m.id]?.[m.version]??{};
  const here=this.state.edits?.[owner(who)]?.[m.id]?.[m.version]??{};
  const changes=m.placements.filter(p=>p.role==='furniture'&&old[p.id]&&!here[p.id]).map(p=>({id:p.id,next:old[p.id]}));
  try{if(changes.length)super.transact(who,m,changes,false);marks[k]=true;this.raw.setItem(DRAFT_KEY+'-seeded',JSON.stringify(marks))}catch{}
 }
 transact(who,m,changes,history=true){if(changes.some(c=>m.placements.find(p=>p.id===c.id)?.role!=='furniture'))throw Error('Architecture is protected');const result=super.transact(who,m,changes,history);try{const q=read(this.raw,READY_KEY);delete q[key(who,m)];this.raw?.setItem(READY_KEY,JSON.stringify(q))}catch{}return result}
 changes(who,m){const slot=this.state.edits?.[owner(who)]?.[m.id]?.[m.version]??{};return m.placements.filter(p=>p.role==='furniture'&&slot[p.id]).map(p=>({id:p.id,assetName:p.assetName,room:p.room,matrix:this.get(who,m,p),deleted:this.isDeleted(who,m,p)}))}
 ready(who,m){return !!read(this.raw,READY_KEY)[key(who,m)]}
 exportDraft(who,m,ready=false){const packet={schema:'sunpetal.workshop-draft.v1',home:m.id,version:m.version,name:m.name,owner:owner(who),reviewRequested:!!ready,records:this.changes(who,m)};
 if(ready){if(!this.raw)throw Error('Unable to mark ready: browser storage unavailable');const q=read(this.raw,READY_KEY);q[key(who,m)]={at:new Date().toISOString(),count:packet.records.length};this.raw.setItem(READY_KEY,JSON.stringify(q))}return packet}
 reset(who,m,ids){return this.transact(who,m,ids.map(id=>({id,next:null})))}
}
export const draftSummary=(who,h,storage=storageOrNull())=>{
 const q=read(storage,DRAFT_KEY),edits=q.edits?.[owner(who)]?.[h.id]?.[h.version]??{};
 return {count:Object.keys(edits).length,ready:!!read(storage,READY_KEY)[owner(who)+'/'+h.id+'/'+h.version]};
};
