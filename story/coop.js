// Two-player co-op with no server. Players pair once by swapping a short code over text message (a WebRTC data channel),
// then see each other in the village, share the tree's growth, and send gifts. Everything here is optional:
// solo play never waits on it, and every message that grants something carries an id so a retry cannot grant twice.
import {story,flag,setFlag,grantOnce,saveStory} from './state.js';
import {emit} from './events.js';
import {bloomStage} from './bloom.js';
import {myOfferings,setPartnerOfferings} from './festival.js';

const ICE=[{urls:'stun:stun.l.google.com:19302'}];
const MEET_DISTANCE=5,GIVE_AMOUNTS=[10,25,50];
const uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);

// ---- pairing codes: the session description, deflated and made URL-safe ----
async function squeeze(text){
  let bytes=new TextEncoder().encode(text),tag='0';
  if(typeof CompressionStream==='function'){
    const cs=new CompressionStream('deflate-raw'),w=cs.writable.getWriter();w.write(bytes);w.close();
    bytes=new Uint8Array(await new Response(cs.readable).arrayBuffer());tag='1';
  }
  let bin='';for(const b of bytes)bin+=String.fromCharCode(b);
  return 'SV1'+tag+btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
async function unsqueeze(code){
  code=String(code||'').replace(/\s+/g,'');
  if(!code.startsWith('SV1'))throw new Error('That is not a Sunpetal pairing code.');
  const tag=code[3],b64=code.slice(4).replace(/-/g,'+').replace(/_/g,'/');
  const bin=atob(b64+'='.repeat((4-b64.length%4)%4));let bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));
  if(tag==='1'){const ds=new DecompressionStream('deflate-raw'),w=ds.writable.getWriter();w.write(bytes);w.close();bytes=new Uint8Array(await new Response(ds.readable).arrayBuffer());}
  return JSON.parse(new TextDecoder().decode(bytes));
}
const iceDone=pc=>new Promise(res=>{
  if(pc.iceGatheringState==='complete')return res();
  const done=()=>{pc.removeEventListener('icegatheringstatechange',on);res();};
  const on=()=>{if(pc.iceGatheringState==='complete')done();};
  pc.addEventListener('icegatheringstatechange',on);setTimeout(done,4000);
});

export function createCoop(game={}){
  // game: {addShells(n), getShells(), notice(text), name()}
  const api={addShells:()=>{},getShells:()=>0,notice:()=>{},name:()=>'Friend',...game};
  let pc=null,dc=null,role=null,pending={},sentBloom=-1,sendTimer=0,avatar=null,world=null;
  const listeners=new Set();
  const st={status:'off',error:'',partner:null};     // status: off | hosting | joining | connected
  const changed=()=>{for(const f of listeners)f(st);};
  const notify=t=>{try{api.notice(t);}catch{}};
  const send=o=>{try{if(dc?.readyState==='open')dc.send(JSON.stringify(o));}catch{}};

  function wire(ch){
    dc=ch;
    ch.onopen=()=>{st.status='connected';st.error='';send({t:'hello',name:api.name(),slot:role==='guest'?1:0,level:story().level,bloom:bloomStage(),tree:myOfferings()});sentBloom=bloomStage();changed();api.onBuildConnected?.(send);};
    ch.onclose=()=>{api.onBuildDisconnected?.();if(st.status==='connected')notify('Your friend has left the village.');st.status='off';st.partner=null;removeAvatar();changed();};
    ch.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch{return;}receive(m);};
  }
  function receive(m){
    if(!m||typeof m!=='object')return;
    if(m.t==='world-build-v1'){api.onBuildMessage?.(m);return;}
    if(m.t==='hello'){
      st.partner={name:String(m.name||'Friend').slice(0,20),slot:m.slot,level:m.level||1,x:0,z:0,h:0,space:'',seen:Date.now(),moved:false};
      setFlag('coopPartner',st.partner.name);
      mergeBloom(m.bloom);setPartnerOfferings(m.tree);notify(st.partner.name+' joined your village!');changed();
    }else if(m.t==='pos'&&st.partner){
      const station=typeof m.cookoutStation==='string'&&/^(meadow|forest|coast|marsh|lakeside|snow)$/.test(m.cookoutStation)?m.cookoutStation:null;
      const seat=typeof m.cookoutSeat==='string'&&/^(?:(?:meadow|forest|coast|marsh|lakeside|snow):Anchor_[A-Za-z0-9_]{1,90}|build:[A-Za-z0-9_:\-]{1,96})$/.test(m.cookoutSeat)?m.cookoutSeat:null;
      const method=station&&typeof m.cookoutMethod==='string'&&/^(pan|pot|kettle|board|oven|grill)$/.test(m.cookoutMethod)?m.cookoutMethod:null;
      Object.assign(st.partner,{x:m.x,z:m.z,h:m.h,space:m.space,seen:Date.now(),moved:true,cookoutStation:station,cookoutSeat:seat,cookoutMethod:method});
    }else if(m.t==='bloom'){mergeBloom(m.stage);}
    else if(m.t==='tree'){setPartnerOfferings(m.mine);}
    else if(m.t==='gift'&&Number.isFinite(m.amount)&&m.amount>0&&m.amount<=100){
      grantOnce('gift:'+m.id,()=>{api.addShells(m.amount);notify((st.partner?.name||'A friend')+' sent you '+m.amount+' shells!');emit('give-gift',{item:'shells',count:m.amount,from:st.partner?.name||'friend',received:true});});
      send({t:'ack',id:m.id});                          // always ack, even a repeat, so the sender stops retrying
    }else if(m.t==='ack'&&pending[m.id]){
      const g=pending[m.id];delete pending[m.id];
      api.addShells(-g.amount);notify('You sent '+g.amount+' shells to '+(st.partner?.name||'your friend')+'.');
      emit('give-gift',{item:'shells',count:g.amount,to:st.partner?.name||'friend'});changed();
    }
  }
  // The tree is shared: the higher stage wins, and stages never go back down.
  function mergeBloom(stage){
    if(!Number.isInteger(stage)||stage<=bloomStage())return;
    story().world.bloomStage=Math.min(stage,3);saveStory();sentBloom=Math.max(sentBloom,stage);
  }
  const newPc=()=>{pc=new RTCPeerConnection({iceServers:ICE});pc.onconnectionstatechange=()=>{if(['failed','disconnected'].includes(pc.connectionState)&&st.status!=='connected'){st.error='Could not connect. Check both codes and try again.';changed();}};return pc;};

  async function host(){
    close();role='host';setFlag('coopSlot',0);newPc();wire(pc.createDataChannel('sv'));
    await pc.setLocalDescription(await pc.createOffer());await iceDone(pc);
    st.status='hosting';st.error='';changed();
    return squeeze(JSON.stringify(pc.localDescription));
  }
  async function acceptAnswer(code){
    try{await pc.setRemoteDescription(JSON.parse(JSON.stringify(await unsqueeze(code))));st.error='';}
    catch(e){st.error=e.message||'That code did not work.';changed();}
  }
  async function join(code){
    try{
      const offer=await unsqueeze(code);close();role='guest';setFlag('coopSlot',1);newPc();
      pc.ondatachannel=e=>wire(e.channel);
      await pc.setRemoteDescription(offer);await pc.setLocalDescription(await pc.createAnswer());await iceDone(pc);
      st.status='joining';st.error='';changed();
      return squeeze(JSON.stringify(pc.localDescription));
    }catch(e){st.error=e.message||'That code did not work.';changed();return '';}
  }
  function close(){api.onBuildDisconnected?.();try{dc?.close();pc?.close();}catch{}dc=pc=null;st.status='off';st.partner=null;pending={};removeAvatar();changed();}

  // Gifts: shells leave the sender only once the friend confirms, and the id makes a repeated message harmless.
  function sendGift(amount){
    if(st.status!=='connected'||!GIVE_AMOUNTS.includes(amount)||api.getShells()<amount)return false;
    const id=uid();pending[id]={amount,at:Date.now()};
    const go=()=>{if(pending[id]&&st.status==='connected')send({t:'gift',id,amount});};
    go();setTimeout(go,2500);setTimeout(()=>{if(pending[id]){delete pending[id];notify('The gift did not arrive. Nothing was taken.');}},9000);
    return true;
  }

  // The friend as a character in the village (the stand-in rig until a design is approved).
  function attachWorld(T,parent,{createCaretaker,model,y=.12,floorAt}){world={T,parent,createCaretaker,model,y,floorAt};}
  function removeAvatar(){if(avatar?.root)avatar.root.parent?.remove(avatar.root);avatar=null;}
  let building=false;
  function updateAvatar(dt,player){
    const p=st.partner;
    const show=world&&p?.moved&&p.space==='outdoor'&&player.space==='outdoor'&&Date.now()-p.seen<6000;
    if(!show){if(avatar)avatar.root.visible=false;return;}
    if(!avatar&&!building){building=true;
      world.createCaretaker(world.T,world.parent,{x:p.x,z:p.z,y:world.y,model:world.model,name:p.name,range:0}).then(a=>{avatar=a;}).catch(()=>{}).finally(()=>{building=false;});return;}
    if(!avatar)return;
    const r=avatar.root;r.visible=true;
    const k=Math.min(1,dt*8);r.position.x+=(p.x-r.position.x)*k;r.position.z+=(p.z-r.position.z)*k;r.position.y=(typeof world.floorAt==='function'?world.floorAt(r.position.x,r.position.z):0)+world.y;
    let d=p.h-r.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));r.rotation.y+=d*Math.min(1,dt*6);
    avatar.tick(dt);avatar.fadeTag(dt,Math.hypot(p.x-player.x,p.z-player.z));
  }
  // Called every frame by the game with its player object.
  function update(dt,player){
    if(st.status!=='connected')return;
    sendTimer+=dt;
    if(sendTimer>.2){sendTimer=0;send({t:'pos',x:+player.x.toFixed(2),z:+player.z.toFixed(2),h:+(player.heading||0).toFixed(2),space:player.space,cookoutSeat:player.cookoutSeat?.id??null,cookoutStation:player.cookoutStation??null,cookoutMethod:player.cookoutMethod??null});
      const b=bloomStage();if(b!==sentBloom){sentBloom=b;send({t:'bloom',stage:b});}}
    const p=st.partner;
    if(p?.moved&&p.space===player.space&&Math.hypot(p.x-player.x,p.z-player.z)<MEET_DISTANCE&&!flag('metPartner')){
      setFlag('metPartner',true);emit('meet-player',{with:p.name});notify('You met '+p.name+'!');
    }
    updateAvatar(dt,player);
  }
  return {state:st,host,acceptAnswer,join,close,sendGift,sendTree:n=>send({t:'tree',mine:n}),attachWorld,update,GIVE_AMOUNTS,
    subscribe:f=>{listeners.add(f);return()=>listeners.delete(f);},
    // test seam: feed a message as if it arrived from the friend
    _receive:receive,_setConnected(name){st.status='connected';st.partner={name,slot:1,level:1,x:0,z:0,h:0,space:'',seen:Date.now(),moved:false};},_pending:()=>pending,_attach:(f)=>{dc={readyState:'open',send:f,close(){}};}};
}

