// Custom layouts are separate from installed premade homes. Archive only the
// chosen player's workshop placements, movement edits and terrain, never the
// active blueprint, village decorations, wardrobe or other player's data.
const KEYS=['sunpetal-build-catalog-placements-v1','sunpetal-connected-decor-v1','sunpetal-personal-terrain-v1'];
const ARCHIVE='sunpetal-workshop-recovery-v1';
const SOURCE='sunpetal-player-lot-source-v1';
const own=v=>v==='tay'||v==='taylor'?'tay':'joy';
const region=v=>'home-lot-'+own(v);
function readMap(s,k){const text=s.getItem(k);const data=JSON.parse(text??'{}');if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid saved '+k);return {text,data}}
function restore(s,k,text){if(text===null)s.removeItem(k);else s.setItem(k,text)}
export function hasWorkshopArchive(owner,s=globalThis.localStorage){try{const a=readMap(s,ARCHIVE).data[own(owner)];return !!a?.values&&KEYS.every(k=>Object.hasOwn(a.values,k))}catch{return false}}
export function workshopDraftExists(owner,s=globalThis.localStorage){try{return KEYS.some(k=>Object.hasOwn(readMap(s,k).data,region(owner)))}catch{return false}}
export function resetWorkshop(owner,s=globalThis.localStorage,restorePrevious=false){
 const who=own(owner),key=region(owner);let old=[];
 try{
  const entries=KEYS.map(k=>[k,readMap(s,k)]), archive=readMap(s,ARCHIVE), previous=archive.data[who];
  if(restorePrevious&&(!previous?.values||KEYS.some(k=>!Object.hasOwn(previous.values,k))))return false;
  const snapshot=Object.fromEntries(entries.map(([k,{data}])=>[k,Object.hasOwn(data,key)?{present:true,value:data[key]}:{present:false}]));
  if(!restorePrevious&&!Object.values(snapshot).some(v=>v.present))return true;
  // If replacing an archive, retain it inside the current snapshot. Keep
  // the last two versions bounded; never silently discard the last draft.
  const last=restorePrevious?null:previous??null;
  archive.data[who]={values:snapshot,savedAt:new Date().toISOString(),prior:last?{values:last.values,savedAt:last.savedAt}:undefined};
  old=[[ARCHIVE,archive.text],...entries.map(([k,v])=>[k,v.text])];
  // Commit recoverable backup before touching any current layout data.
  s.setItem(ARCHIVE,JSON.stringify(archive.data));
  for(const [k,{data}] of entries){const replacement=restorePrevious?previous.values[k]:null;if(replacement?.present)data[key]=replacement.value;else delete data[key];s.setItem(k,JSON.stringify(data))}
  return true;
 }catch{for(const [k,text] of old.reverse())try{restore(s,k,text)}catch{}return false}
}
export function activateWorkshop(owner,s=globalThis.localStorage){
 const who=own(owner);
 try{const {data}=readMap(s,SOURCE);if(data[who]==='workshop')return true;data[who]='workshop';s.setItem(SOURCE,JSON.stringify(data));return readMap(s,SOURCE).data[who]==='workshop'}catch{return false}
}
