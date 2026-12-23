// Shared world decoration data. All coordinates are canonical seabed-local units,
// never camera/compact-map coordinates. The homes, inventory, and story are owned
// by their existing systems. This module has no DOM or multiplayer dependency.
export const WORLD_BUILD_SAVE_KEY = 'sunpetal-world-build-v1';
const VERSION = 1, MAX_LIVE = 2400, MAX_RECORDS = 12000, MAX_OPS = 192, MAX_HISTORY = 80;
const MAX_SETS = 64, MAX_SET_ITEMS = 120, MAX_CLOCK = 2 ** 48;
const SAFE_ID = /^[a-zA-Z0-9_.:-]{1,96}$/;
const isId = x => typeof x === 'string' && SAFE_ID.test(x);
const coord = x => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= 4096;
const optionalId = x => x == null || isId(x);
const round = x => Number(x.toFixed(5));
const wrapped = a => round(Math.atan2(Math.sin(a), Math.cos(a)));
const byId = (a,b) => a.id === b.id ? 0 : a.id < b.id ? -1 : 1;
const plain = x => x != null && typeof x === 'object' && !Array.isArray(x);
const random = () => {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID().replace(/-/g,'');
  if (globalThis.crypto?.getRandomValues) return Array.from(globalThis.crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(36)).join('');
  return Date.now().toString(36)+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2);
};
function fallbackStorage() { try { return globalThis.localStorage ?? null; } catch { return null; } }
function cleanEntity(input, id, assetExists, useRelative=false) {
  if (!plain(input) || !isId(id) || !isId(input.asset) || !coord(input.x) || !coord(input.z)
      || (input.yaw != null && !coord(input.yaw)) || (input.scale != null && (!coord(input.scale) || input.scale < .08 || input.scale > 6)) || !optionalId(input.parent)
      || !optionalId(input.group) || !optionalId(input.surface) || input.parent === id
      || (input.supportOffset != null && (!coord(input.supportOffset) || input.supportOffset < 0 || input.supportOffset > 32))
      || (assetExists && !assetExists(input.asset))) return null;
  const e = { id, asset: input.asset, x: round(input.x), z: round(input.z), yaw: wrapped(input.yaw ?? 0), scale:round(input.scale ?? 1) };
  if (input.parent) e.parent = input.parent;
  if (input.group && !useRelative) e.group = input.group;
  if (input.surface) e.surface = input.surface;
  if (input.supportOffset != null) e.supportOffset = round(input.supportOffset);
  return e;
}
const copyEntity = x => x == null ? null : { ...x };
const copyRecord = r => ({...r,value:copyEntity(r.value)});
function validRecord(r, assets) {
  if (!plain(r) || !isId(r.id) || !isId(r.actor) || !Number.isSafeInteger(r.clock)
      || r.clock < 1 || r.clock > MAX_CLOCK) return null;
  if (r.value === null) return {id:r.id,actor:r.actor,clock:r.clock,value:null};
  if (r.value?.id !== r.id) return null;
  const value = cleanEntity(r.value,r.id,assets);
  return value ? {id:r.id,actor:r.actor,clock:r.clock,value} : null;
}
function stampCompare(a,b) {
  if (!a || !b) return a ? 1 : b ? -1 : 0;
  return a.clock === b.clock ? (a.actor === b.actor ? 0 : a.actor > b.actor ? 1 : -1) : a.clock - b.clock;
}
function compare(a,b) {
  const order = stampCompare(a,b);
  if (order || !a || !b) return order;
  // Actor IDs are unique by default. Resolve impossible/tampered tied stamps
  // deterministically anyway, with a removal winning over resurrection.
  if (a.value === null || b.value === null) return a.value === b.value ? 0 : a.value === null ? 1 : -1;
  const A=JSON.stringify(a.value), B=JSON.stringify(b.value);
  return A === B ? 0 : A > B ? 1 : -1;
}
const labelOf = x => typeof x === 'string' ? x.trim().replace(/[\x00-\x1f\x7f]/g,'').slice(0,64) : '';
function cleanSet(input, assetExists) {
  if (!plain(input) || !isId(input.id) || !Array.isArray(input.items) || input.items.length === 0
      || input.items.length > MAX_SET_ITEMS) return null;
  const label = labelOf(input.label);
  if (!label) return null;
  const items = input.items.map((item,n)=>{
    if(!plain(item))return null;
    const k=item.parentIndex;
    if(k!=null && (!Number.isInteger(k)||k<0||k>=input.items.length||k===n))return null;
    const parent=k==null?item.parent:(input.items[k]?.id ?? 'p'+k);
    const clean=cleanEntity({...item,parent},item.id ?? 'p'+n,assetExists,true);
    if(clean&&k!=null)clean.parentIndex=k;
    return clean;
  });
  if (items.some(i=>!i) || new Set(items.map(o=>o.id)).size !== items.length) return null;
  const ids = new Set(items.map(o=>o.id));
  if (items.some(o=>o.parent && !ids.has(o.parent))) return null;
  const parents=new Map(items.map(o=>[o.id,o.parent]));
  return items.some(o=>cycleFrom(o.id,parents)) ? null : {id:input.id,label,items};
}
function cycleFrom(id,parents) {
  const seen=new Set();
  for(let p=id;p;p=parents.get(p)){
    if(seen.has(p))return true;
    seen.add(p);
  }
  return false;
}
const copySet = c => ({id:c.id,label:c.label,items:c.items.map(copyEntity)});

export function createWorldBuildStore({storage=fallbackStorage(),key=WORLD_BUILD_SAVE_KEY,peerId,assetExists,worldId='sunpetal-main'}={}) {
  if (!isId(worldId)) throw new TypeError('Invalid build world id');
  const actor=isId(peerId) ? peerId : 'build-'+random();
  const setsKey=key+'-collections';
  let records=new Map(), clock=0, identity=0, sets=[], past=[], future=[];
  const listeners=new Set(), activeOrigins=new Map();
  const orderId=r=>r ? r.actor+':'+r.clock : null;
  const origin=(id,r)=>{const active=activeOrigins.get(id);return active?.stamp===orderId(r)?active.origin:orderId(r);};
  const newId=()=> ('b:'+actor.slice(0,48)+':'+(++identity).toString(36)+':'+random()).slice(0,96);
  const data=()=> ({v:VERSION,world:worldId,records:Array.from(records.values()).sort(byId).map(copyRecord)});
  const notify=(source,changed=[])=>{
    const evt={source,records:changed.map(copyRecord)};
    for(const listener of [...listeners]) { try { listener(evt); } catch {} }
  };
  const validEnvelope = s => plain(s) && s.v===VERSION && s.world===worldId
      && Array.isArray(s.records) && s.records.length<=MAX_RECORDS;
  function prepareMerge(s, current) {
    if (!validEnvelope(s)) return null;
    const incoming=s.records.map(r=>validRecord(r,assetExists));
    if (incoming.some(r=>!r)) return null;
    const next=new Map(current);
    let high=clock;
    for(const r of incoming){
      high=Math.max(high,r.clock);
      if(compare(r,next.get(r.id))>0)next.set(r.id,r);
    }
    if(next.size>MAX_RECORDS || [...next.values()].filter(r=>r.value!==null).length>MAX_LIVE) return null;
    const changed=Array.from(next.values()).filter(r=>r!==current.get(r.id));
    return {next,high,changed};
  }
  const read = k => { try { const val=storage?.getItem(k); return val==null?null:JSON.parse(val); } catch { return null; } };
  const write=(k,v)=>{try { storage?.setItem(k,JSON.stringify(v)); return true; } catch { return false; } };
  function storeMap(next){
    if(!write(key,{v:VERSION,world:worldId,records:[...next.values()].sort(byId)}))return false;
    records=next;return true;
  }
  function reconcileDisk(emit=true) {
    const disk=read(key);
    if(!disk)return;
    const candidate=prepareMerge(disk,records);
    if(!candidate)return;
    records=candidate.next;clock=candidate.high;
    if(emit&&candidate.changed.length)notify('storage',candidate.changed);
  }
  reconcileDisk(false);
  const saved=read(setsKey);
  if(Array.isArray(saved)&&saved.length<=MAX_SETS)sets=saved.map(x=>cleanSet(x,assetExists)).filter(Boolean);
  function merge(snapshot){
    reconcileDisk();
    const candidate=prepareMerge(snapshot,records);
    if(!candidate)return {ok:false,reason:'invalid'};
    if(candidate.changed.length&&!storeMap(candidate.next))return {ok:false,reason:'storage'};
    clock=candidate.high;
    if(candidate.changed.length)notify('remote',candidate.changed);
    return {ok:true,changed:candidate.changed.length};
  }
  function putValues(values,source) {
    const next=new Map(records), changed=[];
    let at=clock;
    if(at+values.size>MAX_CLOCK)return {ok:false,reason:'capacity'};
    for(const [id,value] of values) {
      const rec={id,value,actor,clock:++at};
      next.set(id,rec);changed.push(rec);
    }
    if(next.size>MAX_RECORDS||[...next.values()].filter(e=>e.value!==null).length>MAX_LIVE)
      return {ok:false,reason:'capacity'};
    if(!storeMap(next))return {ok:false,reason:'storage'};
    clock=at;
    return {ok:true,ids:[...values.keys()],changed};
  }
  function preservesKnownSupports(values) {
    const removed=new Set([...values].filter(([,v])=>v===null).map(([id])=>id));
    if(!removed.size)return true;
    for(const [id,r] of records){
      const child=values.has(id)?values.get(id):r.value;
      if(child?.parent&&removed.has(child.parent))return false;
    }
    return true;
  }
  function transact(ops) {
    reconcileDisk();
    if(!Array.isArray(ops)||ops.length===0||ops.length>MAX_OPS)return {ok:false,reason:'invalid'};
    const values=new Map(), before=new Map(), beforeOrigins=new Map();
    for(const op of ops){
      if(!plain(op))return {ok:false,reason:'invalid'};
      const id=op.type==='put'?(op.entity?.id ?? newId()):op.id;
      if(!isId(id)||values.has(id))return {ok:false,reason:'invalid'};
      const rec=records.get(id);
      if(op.expected && (op.expected.actor!==rec?.actor||op.expected.clock!==rec?.clock))return {ok:false,reason:'conflict'};
      if(op.type==='put'){
        const value=cleanEntity(op.entity,id,assetExists);
        if(!value)return {ok:false,reason:'invalid'};
        values.set(id,value);
      }else if(op.type==='delete'){
        if(!rec?.value)return {ok:false,reason:'missing'};
        values.set(id,null);
      }else return {ok:false,reason:'invalid'};
      before.set(id,rec?.value??null);beforeOrigins.set(id,origin(id,rec));
    }
    const parents=new Map();
    for(const [id,r] of records)if(r.value)parents.set(id,r.value.parent);
    for(const [id,v] of values){
      if(!v)parents.delete(id);else parents.set(id,v.parent);
    }
    for(const v of values.values()){
      if(v?.parent&&(!parents.has(v.parent)||cycleFrom(v.id,parents)))return {ok:false,reason:'support'};
    }
    if(!preservesKnownSupports(values))return {ok:false,reason:'support'};
    const r=putValues(values,'local');
    if(!r.ok)return r;
    const afterOrigins=new Map(r.changed.map(t=>[t.id,orderId(t)]));
    for(const rec of r.changed)activeOrigins.delete(rec.id);
    past.push({before,after:values,beforeOrigins,afterOrigins,guard:new Map(r.changed.map(t=>[t.id,t]))});
    if(past.length>MAX_HISTORY)past.shift();
    future=[];
    notify('local',r.changed);
    return {ok:true,ids:r.ids};
  }
  function history(from,to,field,source) {
    reconcileDisk();
    if(!from.length)return {ok:false,reason:'empty'};
    const entry=from.at(-1);
    for(const [id,expected] of entry.guard){
      if(compare(expected,records.get(id))!==0)return {ok:false,reason:'conflict'};
    }
    if(!preservesKnownSupports(entry[field]))return {ok:false,reason:'support'};
    const r=putValues(entry[field],source);
    if(!r.ok)return r;
    from.pop();
    // Rebase guard stamps for older compatible actions on the same object.
    // Only an object this invocation itself wrote can be rebased; remote
    // modifications never get adopted as an undo/redo guard.
    for(const rec of r.changed){
      activeOrigins.set(rec.id,{stamp:orderId(rec),origin:entry[field+'Origins'].get(rec.id)});
      for(let i=from.length-1;i>=0;i--){
        if(!from[i].guard.has(rec.id))continue;
        const reference=(field==='before'?from[i].afterOrigins:from[i].beforeOrigins).get(rec.id);
        if(reference===entry[field+'Origins'].get(rec.id))from[i].guard.set(rec.id,rec);
        break;
      }
    }
    to.push({...entry,guard:new Map(r.changed.map(t=>[t.id,t]))});
    notify(source,r.changed);
    return {ok:true,ids:r.ids};
  }
  function visible() {
    const parents=new Map();
    for(const [id,r] of records)if(r.value)parents.set(id,r.value.parent);
    const displayable=id=>{
      const seen=new Set();
      for(let link=id;link;link=parents.get(link)){
        if(seen.has(link)||!parents.has(link))return false;
        seen.add(link);
      }
      return true;
    };
    return [...records.values()].filter(r=>r.value&&displayable(r.id)).map(r=>copyEntity(r.value)).sort(byId);
  }
  function saveCollection(label,items) {
    const set=cleanSet({id:newId(),label,items},assetExists);
    if(!set)return {ok:false,reason:'invalid'};
    if(sets.length>=MAX_SETS)return {ok:false,reason:'capacity'};
    if(!write(setsKey,[...sets,set]))return {ok:false,reason:'storage'};
    sets=[...sets,set];notify('collection');
    return {ok:true,id:set.id};
  }
  function deleteCollection(id) {
    const next=sets.filter(s=>s.id!==id);
    if(next.length===sets.length)return {ok:false,reason:'missing'};
    if(!write(setsKey,next))return {ok:false,reason:'storage'};
    sets=next;notify('collection');return {ok:true};
  }
  function discardConflictedHistory(dir='undo'){
    const stack=dir==='redo'?future:past,last=stack.at(-1);
    if(!last||[...last.guard].every(([id,r])=>compare(r,records.get(id))===0))return false;
    stack.pop();notify('history');return true;
  }
  return {worldId,actor,newId,entities:visible,get:id=>copyEntity(records.get(id)?.value),
    stamp:id=>{const r=records.get(id);return r?{actor:r.actor,clock:r.clock}:null;},
    transact,undo:()=>history(past,future,'before','undo'),redo:()=>history(future,past,'after','redo'),
    canUndo:()=>past.length>0,canRedo:()=>future.length>0,discardConflictedHistory,
    snapshot:data,merge,saveCollection,deleteCollection,lists:()=>sets.map(copySet),
    refresh:()=>reconcileDisk(),subscribe:fn=>{listeners.add(fn);return()=>listeners.delete(fn);}
  };
}

// Transport for Sunpetal's existing ordered, reliable WebRTC data channel.
// Control/delta frames are small enough for older browser data channels. Both
// replicas send their snapshots on open; there is no authoritative host.
const CHUNK = 24, TTL = 30000, MAX_INFLIGHT = 5;
export const WORLD_BUILD_MSG_TYPE='world-build-v1';
export function createWorldBuildSync(store, send) {
  let ready=false;
  const pending=new Map();
  function transmit(records) {
    const seq='sync-'+random(), count=Math.max(1,Math.ceil(records.length/CHUNK));
    for(let i=0;i<count;i++){
      try {
        send({t:WORLD_BUILD_MSG_TYPE,world:store.worldId,seq,i,count,records:records.slice(i*CHUNK,(i+1)*CHUNK)});
      } catch { return false; }
    }
    return true;
  }
  const detach=store.subscribe(e=>{
    if(ready&&['local','undo','redo','storage'].includes(e.source)&&e.records.length)transmit(e.records);
  });
  return {
    connected(){ready=true;pending.clear();return transmit(store.snapshot().records);},
    disconnected(){ready=false;pending.clear();},
    receive(m){
      if(m?.t!==WORLD_BUILD_MSG_TYPE)return false;
      if(m.world!==store.worldId||!isId(m.seq)||!Number.isInteger(m.count)||m.count<1
          ||m.count>Math.ceil(MAX_RECORDS/CHUNK)||!Number.isInteger(m.i)||m.i<0||m.i>=m.count
          ||!Array.isArray(m.records)||m.records.length>CHUNK)return {ok:false,reason:'invalid'};
      const now=Date.now();for(const [id,p] of pending)if(now-p.at>TTL)pending.delete(id);
      let batch=pending.get(m.seq);
      if(!batch){
        if(pending.size>=MAX_INFLIGHT)return {ok:false,reason:'capacity'};
        batch={at:now,count:m.count,parts:new Map()};pending.set(m.seq,batch);
      }
      if(batch.count!==m.count){pending.delete(m.seq);return {ok:false,reason:'invalid'};}
      if(!batch.parts.has(m.i))batch.parts.set(m.i,m.records);
      if(batch.parts.size!==m.count)return {ok:true,pending:true};
      pending.delete(m.seq);
      const records=Array.from({length:m.count},(_,i)=>batch.parts.get(i)).flat();
      return store.merge({v:VERSION,world:store.worldId,records});
    },
    dispose(){ready=false;pending.clear();detach();}
  };
}
