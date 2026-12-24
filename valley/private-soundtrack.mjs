// Local-only soundtrack pack reader. Licensed audio never goes to the public
// repository, network, game backup or server. Only the owner's chosen ZIP is read.
export const SOUNDTRACK_REGIONS=Object.freeze(['village','meadow','forest','marsh','hills','desert','mountain','festival','beach']);
const MAX_PACK=72*1024*1024,MAX_FILE=12*1024*1024;
const table=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;table[i]=c>>>0}
export function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=table[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0}
const decoder=new TextDecoder('utf-8',{fatal:true});
function validateManifest(m,entries){
 if(!m||m.format!=='sunpetal-private-soundtrack'||m.version!==1||m.title!=='Fantasy RPG Music Vol. 2'||m.artist!=='AlkaKrab'||!m.tracks||typeof m.tracks!=='object'||!m.cues||typeof m.cues!=='object')throw Error('This is not the Sunpetal private soundtrack install pack.');
 const tracks=Object.entries(m.tracks);if(tracks.length<5||tracks.length>24)throw Error('Soundtrack track list is invalid.');
 for(const [id,t] of tracks){if(!/^[a-z0-9_-]{1,32}$/.test(id)||!t||t.file!=='tracks/'+id+'.mp3'||typeof t.title!=='string'||t.title.length>90||!Number.isFinite(t.duration)||t.duration<5||t.duration>900||!entries.has(t.file))throw Error('A soundtrack cue is missing or invalid.');
   const b=entries.get(t.file);if(b.length<1000||!(b[0]===0x49&&b[1]===0x44&&b[2]===0x33||b[0]===0xff&&(b[1]&0xe0)===0xe0))throw Error('A soundtrack recording is not a compatible MP3.');
 }
 for(const region of SOUNDTRACK_REGIONS){const c=m.cues[region];if(!c||!Object.hasOwn(m.tracks,c.day)||!Object.hasOwn(m.tracks,c.night))throw Error('The day/night cue map is incomplete.')}
 return m;
}
export function parsePrivateSoundtrack(bytes){
 bytes=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
 if(bytes.byteLength<64||bytes.byteLength>MAX_PACK)throw Error('Choose the compact Sunpetal private install ZIP, not the full original archive.');
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),entries=new Map();let offset=0,central=false;
 while(offset+4<=bytes.length){
   const sig=v.getUint32(offset,true);if(sig===0x02014b50){central=true;break}
   if(sig!==0x04034b50||offset+30>bytes.length||entries.size>=30)throw Error('Invalid soundtrack ZIP.');
   const flags=v.getUint16(offset+6,true),method=v.getUint16(offset+8,true),crc=v.getUint32(offset+14,true),packed=v.getUint32(offset+18,true),size=v.getUint32(offset+22,true),nl=v.getUint16(offset+26,true),xl=v.getUint16(offset+28,true);
   if((flags&~0x800)!==0||method!==0||packed!==size||size>MAX_FILE||nl>140||!nl)throw Error('Choose the prepared Sunpetal install ZIP (uncompressed ZIP container).');
   const begin=offset+30+nl+xl,end=begin+packed;if(end>bytes.length)throw Error('The soundtrack ZIP is incomplete.');
   const name=decoder.decode(bytes.subarray(offset+30,offset+30+nl));
   if(!/^(manifest\.json|LICENSE\.pdf|README\.txt|tracks\/[a-z0-9_-]{1,32}\.mp3)$/.test(name)||entries.has(name))throw Error('Unexpected file in soundtrack ZIP.');
   const data=bytes.subarray(begin,end);if(crc32(data)!==crc)throw Error('A soundtrack file is corrupted. Download it again.');
   entries.set(name,data);offset=end;
 }
 if(!central||!entries.has('manifest.json')||!entries.has('LICENSE.pdf'))throw Error('The soundtrack ZIP or license is incomplete.');
 let raw;try{raw=JSON.parse(decoder.decode(entries.get('manifest.json')))}catch{throw Error('The soundtrack manifest could not be read.')}
 const manifest=validateManifest(raw,entries),tracks=new Map();
 for(const [id,t] of Object.entries(manifest.tracks))tracks.set(id,new Blob([entries.get(t.file)],{type:'audio/mpeg'}));
 return {manifest,tracks}
}
export const soundtrackCue=(manifest,region,night)=>manifest?.cues?.[region]?.[night?'night':'day']??null;
const DB='sunpetal-private-soundtrack-v1',STORE='soundtrack';
function requestResult(req){return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||Error('Soundtrack storage unavailable.'))})}
export async function openSoundtrackDB(indexed=globalThis.indexedDB){
 if(!indexed)throw Error('This browser does not support offline soundtrack storage.');
 const req=indexed.open(DB,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};
 return requestResult(req)
}
function completed(tx){return new Promise((resolve,reject)=>{tx.oncomplete=()=>resolve(true);tx.onabort=tx.onerror=()=>reject(tx.error||Error('The soundtrack could not be stored.'))})}
export async function readInstalledManifest(indexed=globalThis.indexedDB){const db=await openSoundtrackDB(indexed);try{return await requestResult(db.transaction(STORE).objectStore(STORE).get('manifest'))??null}finally{db.close()}}
export async function readInstalledTrack(id,indexed=globalThis.indexedDB){if(!/^[a-z0-9_-]{1,32}$/.test(id))return null;const db=await openSoundtrackDB(indexed);try{return await requestResult(db.transaction(STORE).objectStore(STORE).get('track:'+id))??null}finally{db.close()}}
export async function installPrivateSoundtrack(file,indexed=globalThis.indexedDB){
 if(!file||file.size>MAX_PACK)throw Error('Choose the compact Sunpetal private soundtrack ZIP.');
 const decoded=parsePrivateSoundtrack(await file.arrayBuffer()),db=await openSoundtrackDB(indexed);
 try{const tx=db.transaction(STORE,'readwrite'),done=completed(tx),store=tx.objectStore(STORE);try{store.clear();store.put(decoded.manifest,'manifest');for(const [id,blob] of decoded.tracks)store.put(blob,'track:'+id);await done;return decoded.manifest}catch(e){try{tx.abort()}catch{}await done.catch(()=>{});throw e}}
 finally{db.close()}
}
export async function removePrivateSoundtrack(indexed=globalThis.indexedDB){const db=await openSoundtrackDB(indexed);try{const tx=db.transaction(STORE,'readwrite'),done=completed(tx);tx.objectStore(STORE).clear();await done}finally{db.close()}}
