// Sunpetal private two-player direct WebRTC link. Invite and response codes are
// exchanged manually; no lobby, matchmaking, signaling server or inventory sync.
import {validDiningPose,validateDiningMessage} from './cozy-dining-core.mjs?v=dining-1';
import {validateKitchenMessage} from './kitchen-coop.mjs?v=awards-1';
import {SHARED_LOOKS} from './player-look-data.mjs';
const ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}]; // existing STUN; no TURN relay
const REGIONS=new Set(['village','meadow','forest','marsh','hills','desert','mountain','festival','beach']);
const POSES=new Set(['Idle','Walk','Run','Big_Wave_Hello','Wave_One_Hand','Sit_Cross_Legged','Chair_Sit_Idle_F','Dining_Sip','Dining_Bite','Cooking','Outdoor Cooking','Collect_Object','Chop','Wash_Hands','Dig','Plant','Water','Harvest','Channel Swim','Water Idle','JumpStart','JumpAir','JumpLand']);
const validProfile=p=>p==='joy'||p==='taylor',profileName=p=>p==='joy'?'Joy':'Taylor';
const validLook=l=>typeof l==='string'&&Object.hasOwn(SHARED_LOOKS,l);
const safeNumber=(n,max)=>Number.isFinite(n)&&Math.abs(n)<=max;
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(18)),b=>b.toString(16).padStart(2,'0')).join('');
const encoder=new TextEncoder(),decoder=new TextDecoder();
const MAX_CODE=180000,MAX_SDP=125000;
const b64=bytes=>{let s='';for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
function unb64(s){s=s.replace(/-/g,'+').replace(/_/g,'/');return Uint8Array.from(atob(s+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0))}
async function through(bytes,stream,max){const writer=stream.writable.getWriter(),reader=stream.readable.getReader();
 const writes=(async()=>{try{await writer.write(bytes);await writer.close()}catch(e){await writer.abort().catch(()=>{});throw e}})();
 const parts=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>max){await reader.cancel();throw Error('Pairing code is too large.')}parts.push(value)}await writes}
 catch(e){writes.catch(()=>{});throw e}
 const result=new Uint8Array(total);let offset=0;for(const part of parts){result.set(part,offset);offset+=part.length}return result
}
// Uncompressed by design: both desktop Chromium and mobile Safari can read it.
export async function encodePairingCode(packet){return 'SV20'+b64(encoder.encode(JSON.stringify(packet)))}
export async function decodePairingCode(code,type){
 code=String(code||'').replace(/\s+/g,'');
 if(!/^SV2[01][A-Za-z0-9_-]+$/.test(code)||code.length>MAX_CODE)throw Error('Paste a current Sunpetal invitation or reply code.');
 let bytes=unb64(code.slice(4));
 if(code[3]==='1'){if(typeof DecompressionStream!=='function')throw Error('This browser cannot read the compressed reply. Try another browser.');bytes=await through(bytes,new DecompressionStream('deflate-raw'),MAX_SDP+1000)}
 let p;try{p=JSON.parse(decoder.decode(bytes))}catch{throw Error('The pairing code is damaged. Copy it again.')}
 if(!p||p.v!==2||p.type!==type||!validProfile(p.profile)||!/^([0-9a-f]{36})$/.test(p.id)||p.sdp?.type!==type||typeof p.sdp.sdp!=='string'||p.sdp.sdp.length>MAX_SDP||!p.sdp.sdp.startsWith('v=0'))throw Error('That is not the expected '+(type==='offer'?'invitation':'reply')+' code.');
 return p
}
export function validatePose(p){
 if(!p||p.t!=='pose'||!REGIONS.has(p.region)||!validLook(p.look)||typeof p.visible!=='boolean'||!POSES.has(p.pose)||!safeNumber(p.x,500)||!safeNumber(p.y,150)||!safeNumber(p.z,500)||!safeNumber(p.yaw,10000))return null;
 if(typeof p.space!=='string'||!/^(outdoor|boutique|general|workshop|bakery|flower|cafe|home:(joy|tay):H0[1-8]:[01])$/.test(p.space)||p.region!=='village'&&p.space!=='outdoor')return null;
 return {t:'pose',region:p.region,space:p.space,look:p.look,visible:p.visible,pose:p.pose,ride:p.space==='outdoor'&&['scooter','buggy','boat'].includes(p.ride)?p.ride:null,x:p.x,y:p.y,z:p.z,yaw:Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw)),dining:p.space==='cafe'?validDiningPose(p.dining):null}
}
export const hasIceRoute=sdp=>typeof sdp==='string'&&/^a=candidate:/m.test(sdp);
const noRoute='No direct network route was found. Try another browser or Wi-Fi; some networks need a relay that Sunpetal does not currently have.';
function requireRoute(description){if(!hasIceRoute(description?.sdp))throw Error(noRoute)}
const iceDone=(pc,timeout=12000)=>new Promise(resolve=>{
 if(pc.iceGatheringState==='complete'){resolve();return}
 let timer;const done=()=>{pc.removeEventListener('icegatheringstatechange',change);clearTimeout(timer);resolve()};const change=()=>{if(pc.iceGatheringState==='complete')done()};pc.addEventListener('icegatheringstatechange',change);timer=setTimeout(done,timeout)
});
export function createCoopTransport({identity,PeerConnection=globalThis.RTCPeerConnection,iceServers=ICE,iceTimeout=12000,connectTimeout=35000,replyTimeout=180000,now=()=>Date.now(),makeId=uid}={}){
 if(!validProfile(identity?.player)||!validLook(identity?.look))throw Error('Choose Joy or Taylor before pairing.');
 let who={...identity},pc=null,dc=null,generation=0,id=null,remoteProfile=null,lastSend=0,latest=null,timer=null,disconnectTimer=null;
 const state={status:'off',error:'',partner:null,code:'',codeType:''};
 const kitchenListeners=new Set(),diningListeners=new Set();
 const listeners=new Set(),changed=()=>{for(const fn of listeners)try{fn({...state,partner:state.partner&&{...state.partner}})}catch{}};
 const send=p=>{try{if(dc?.readyState==='open'&&dc.bufferedAmount<32768){dc.send(JSON.stringify(p));return true}}catch{}return false};
 function clearTimers(){clearTimeout(timer);clearTimeout(disconnectTimer);timer=disconnectTimer=null}
 function close(reason='',status='off'){
   const oldDc=dc,oldPc=pc;generation++;clearTimers();pc=dc=null;id=remoteProfile=null;latest=null;lastSend=0;state.status=status;state.error=reason;state.partner=null;state.code=state.codeType='';
   try{oldDc?.close()}catch{}try{oldPc?.close()}catch{}changed();
 }
 function fail(message){close(message,'error')}
 function setStatus(status,error=''){state.status=status;state.error=error;changed()}
 function ensure(){if(typeof PeerConnection!=='function')throw Error('This browser does not support direct multiplayer. Open Sunpetal in a browser with WebRTC.')}
 function beginTimeout(g,timeout=connectTimeout){clearTimeout(timer);timer=setTimeout(()=>{if(g===generation&&state.status!=='connected')fail('Could not connect directly. Confirm both codes, keep both games open, and try on the same Wi-Fi. Some networks require a relay that Sunpetal does not currently have.')},timeout)}
 function wire(ch,g){
   dc=ch;ch.onopen=()=>{if(g!==generation)return;send({t:'hello',v:2,id,profile:who.player});};
   ch.onclose=()=>{if(g===generation)close('Your friend disconnected.','disconnected')};
   ch.onerror=()=>{if(g===generation)fail('The direct connection ended. Try a fresh invitation.')};
   ch.onmessage=e=>{if(g!==generation||typeof e.data!=='string'||e.data.length>4096)return;let m;try{m=JSON.parse(e.data)}catch{return}
     if(m?.t==='hello'){
       if(m.v!==2||m.id!==id||!validProfile(m.profile)||m.profile===who.player||m.profile!==remoteProfile){fail('The other player must use the matching invite and the other profile, Joy or Taylor.');return}
       if(state.status==='connected'){if(!m.ack)send({t:'hello',v:2,id,profile:who.player,ack:true});return}clearTimers();state.partner={profile:m.profile,name:profileName(m.profile),pose:null,seen:now()};setStatus('connected');
       if(latest)send(latest);
     }else if(state.status==='connected'&&m?.t==='pose'){
       const p=validatePose(m);if(!p||!state.partner)return;state.partner.pose=p;state.partner.seen=now();
     }else if(state.status==='connected'&&m?.t==='kitchen'&&state.partner){const payload=validateKitchenMessage(m.payload);if(payload)for(const fn of kitchenListeners)try{fn(payload)}catch{}}else if(state.status==='connected'&&m?.t==='dining'&&state.partner){const payload=validateDiningMessage(m.payload);if(payload)for(const fn of diningListeners)try{fn(payload)}catch{}}else if(m?.t==='bye'){close('Your friend disconnected.','disconnected')}
   };
 }
 function newPeer(g){
   ensure();pc=new PeerConnection({iceServers});
   pc.onconnectionstatechange=()=>{if(g!==generation)return;
     const s=pc.connectionState;if(s==='failed')fail('Direct connection failed. Try a fresh invite on the same Wi-Fi; some networks require a relay.');
     else if(s==='closed')close('The connection closed.','disconnected');
     else if(s==='disconnected'){state.partner=null;setStatus('reconnecting','Waiting for a network recovery…');clearTimeout(disconnectTimer);disconnectTimer=setTimeout(()=>{if(g===generation&&state.status==='reconnecting')fail('Connection lost. Pair again.');},12000)}
     else if(s==='connected'&&state.status==='reconnecting'&&dc?.readyState==='open'){send({t:'hello',v:2,id,profile:who.player})}
   };
   return pc
 }
 async function host(){
   close();const g=generation;id=makeId();remoteProfile=who.player==='joy'?'taylor':'joy';setStatus('preparing','Gathering direct connection details…');
   try{const p=newPeer(g);wire(p.createDataChannel('sunpetal-private-v2',{ordered:true}),g);await p.setLocalDescription(await p.createOffer());await iceDone(p,iceTimeout);if(g!==generation)throw Error('Invitation cancelled.');requireRoute(p.localDescription);const code=await encodePairingCode({v:2,type:'offer',id,profile:who.player,sdp:{type:p.localDescription.type,sdp:p.localDescription.sdp}});if(g===generation){state.code=code;state.codeType='invite';setStatus('hosting')}return code}
   catch(e){if(g===generation)fail(e.message||'Could not make an invitation.');throw e}
 }
 async function join(code){
   const offer=await decodePairingCode(code,'offer');requireRoute(offer.sdp);if(offer.profile===who.player)throw Error('Choose the other player profile first. Both players cannot use '+profileName(who.player)+'.');
   close();const g=generation;id=offer.id;remoteProfile=offer.profile;setStatus('preparing','Gathering your reply…');
   try{const p=newPeer(g);p.ondatachannel=e=>{if(g===generation&&e.channel.label==='sunpetal-private-v2'&&!dc)wire(e.channel,g);else e.channel.close()};await p.setRemoteDescription(offer.sdp);await p.setLocalDescription(await p.createAnswer());await iceDone(p,iceTimeout);if(g!==generation)throw Error('Reply cancelled.');requireRoute(p.localDescription);const reply=await encodePairingCode({v:2,type:'answer',id,profile:who.player,sdp:{type:p.localDescription.type,sdp:p.localDescription.sdp}});if(g===generation&&state.status!=='connected'){state.code=reply;state.codeType='reply';setStatus('joining');beginTimeout(g,replyTimeout)}return reply}
   catch(e){if(g===generation)fail(e.message||'Could not create reply.');throw e}
 }
 async function acceptAnswer(code){
   const answer=await decodePairingCode(code,'answer');requireRoute(answer.sdp);
   if(!pc||state.status!=='hosting'||answer.id!==id||answer.profile!==remoteProfile)throw Error('This reply does not match your current invitation.');
   const p=pc,g=generation;setStatus('connecting');beginTimeout(g);
   try{await p.setRemoteDescription(answer.sdp)}catch(e){if(g===generation)fail(e.message||'Reply could not connect.');throw e}
 }
 function updatePose(p){
   const valid=validatePose({...p,t:'pose',look:who.look});if(!valid)return false;latest=valid;
   if(state.status!=='connected'||now()-lastSend<90)return false;lastSend=now();return send(valid)
 }
 function hide(){if(latest){latest={...latest,visible:false,pose:'Idle'};send(latest)}}
 function setIdentity(value){
   if(!validProfile(value?.player)||!validLook(value?.look))return false;
   if(value.player!==who.player){close('Player changed. Pair again if you want to play together.');latest=null}
   who={player:value.player,look:value.look};if(latest){latest={...latest,look:who.look};send(latest)}changed();return true
 }
 return {state,sendDining(m){const payload=validateDiningMessage(m);return !!payload&&state.status==='connected'&&send({t:'dining',payload});},subscribeDining(fn){diningListeners.add(fn);return()=>diningListeners.delete(fn)},sendKitchen(m){const payload=validateKitchenMessage(m);return !!payload&&state.status==='connected'&&send({t:'kitchen',payload});},subscribeKitchen(fn){kitchenListeners.add(fn);return()=>kitchenListeners.delete(fn)},get identity(){return {...who}},setIdentity,host,join,acceptAnswer,updatePose,hide,disconnect(){send({t:'bye'});close()},subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)}}
}
