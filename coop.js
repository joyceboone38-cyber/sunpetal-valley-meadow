// Sunpetal Valley co-op (Phase 1): two best friends in the same world.
//
// How a player gets in: Joyce opens her private link once (…/index.html?coop=<her key>). The key is kept on this device
// and taken out of the address bar. No key, no co-op: the game plays solo exactly as before.
// The server address comes from COOP_SERVER below (set once the Cloudflare Worker is deployed), or ?coopServer=wss://…
// for testing.
//
// What it does: sends her own position, heading, speed, animation and outfit about ten times a second while she moves
// (once a second when she stands still), and shows her friend's character, smoothed: the friend is drawn 120 ms in the
// past and blended between the two updates around that moment, so she glides instead of jumping. If the line drops it
// reconnects on its own, backing off 1, 2, 4, 8 then 15 seconds, and straight away when the device comes back online.
export const COOP_SERVER='';      // e.g. 'wss://sunpetal-coop.<account>.workers.dev/ws' after deploying coop-server

const KEY_STORE='svcoop-key',SERVER_STORE='svcoop-server';   // not 'sunpetal-' so the key never goes into save backups
const SEND_MOVING_MS=100,SEND_IDLE_MS=1000,DELAY_MS=120,MAX_EXTRAPOLATE_MS=300;

function readSetup(){
  const url=new URL(location.href);
  let changed=false;
  const key=url.searchParams.get('coop');
  if(key&&/^[A-Za-z0-9_-]{30,64}$/.test(key)){try{localStorage.setItem(KEY_STORE,key);}catch{}url.searchParams.delete('coop');changed=true;}
  const server=url.searchParams.get('coopServer');
  if(server&&/^wss?:\/\//.test(server)){try{localStorage.setItem(SERVER_STORE,server);}catch{}url.searchParams.delete('coopServer');changed=true;}
  if(url.searchParams.get('coop')==='off'){try{localStorage.removeItem(KEY_STORE);}catch{}url.searchParams.delete('coop');changed=true;}
  if(changed)history.replaceState(null,'',url.pathname+(url.search?url.search:'')+url.hash);
  let k=null,s=null;try{k=localStorage.getItem(KEY_STORE);s=localStorage.getItem(SERVER_STORE);}catch{}
  return {key:k,server:s||COOP_SERVER};
}

export function startCoop({player,view,frame}){
  const {key,server}=readSetup();
  const status={on:Boolean(key&&server),connected:false,friend:null,you:null,note:''};
  window.__coop=status;
  if(!status.on)return status;

  // presence chip: who is here
  const chip=document.createElement('div');
  chip.id='coop-chip';
  Object.assign(chip.style,{position:'fixed',left:'max(10px,env(safe-area-inset-left))',top:'calc(max(8px,env(safe-area-inset-top)) + 58px)',zIndex:'30',
    padding:'4px 11px',borderRadius:'999px',background:'rgba(255,248,243,.94)',boxShadow:'0 2px 0 #e9b3cb',font:'700 12px system-ui,sans-serif',color:'#8a4a6a',pointerEvents:'none'});
  document.body.append(chip);
  const showChip=()=>{
    chip.textContent=!status.connected?'🌙 Co-op: reconnecting…':status.friend?.online?'🌸 '+status.friend.name+' is here':'🌙 '+(status.friend?.name||'Your friend')+' is away';
    if(status.note)chip.textContent=status.note;
  };
  showChip();

  // ---- the friend's movement, kept as timed snapshots ----
  let clockOffset=0;              // server time minus local time
  const snaps=[];                 // {at (server ms), s}
  const lerp=(a,b,k)=>a+(b-a)*k;
  const lerpAngle=(a,b,k)=>{let d=b-a;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return a+d*k;};
  view.setFriendSource(()=>{
    const f=status.friend;
    if(!f?.online||!snaps.length)return null;
    const t=Date.now()+clockOffset-DELAY_MS;
    while(snaps.length>2&&snaps[1].at<=t)snaps.shift();
    const a=snaps[0],b=snaps[1];
    let s;
    if(b&&t>=a.at){
      const k=Math.min(1,(t-a.at)/Math.max(1,b.at-a.at));
      s={...b.s,x:lerp(a.s.x,b.s.x,k),z:lerp(a.s.z,b.s.z,k),h:lerpAngle(a.s.h,b.s.h,k),jh:lerp(a.s.jh,b.s.jh,k)};
    }else{
      // no newer update yet: carry on her last speed for a moment, then stand
      const last=b||a,ahead=Math.min(MAX_EXTRAPOLATE_MS,Math.max(0,t-last.at))/1000;
      s={...last.s,x:last.s.x+last.s.vx*ahead,z:last.s.z+last.s.vz*ahead};
    }
    // she is only seen where both of them are: outdoors together (homes are each player's own)
    const visible=s.sp==='outdoor'&&player.space==='outdoor';
    return {...s,visible,name:f.name};
  });

  // ---- connection ----
  let ws=null,retry=0,timer=0,stopped=false,lastSent=0,lastSig='';
  function connect(){
    clearTimeout(timer);
    try{ws=new WebSocket(server);}catch{schedule();return;}
    ws.onopen=()=>{ws.send(JSON.stringify({t:'hello',key}));};
    ws.onmessage=e=>{
      let m;try{m=JSON.parse(e.data);}catch{return;}
      if(m.t==='welcome'){
        retry=0;status.connected=true;status.note='';status.you=m.you;status.friend={...m.friend};
        clockOffset=m.server-Date.now();snaps.length=0;
        if(m.friend.state)snaps.push({at:m.server,s:m.friend.state});
        lastSig='';showChip();
      }else if(m.t==='state'&&m.pid===status.friend?.pid){
        status.friend.online=true;
        if(snaps.length&&m.at<=snaps[snaps.length-1].at)return;
        snaps.push({at:m.at,s:m.s});if(snaps.length>30)snaps.shift();
      }else if(m.t==='join'&&m.pid===status.friend?.pid){status.friend.online=true;status.friend.name=m.name||status.friend.name;showChip();}
      else if(m.t==='leave'&&m.pid===status.friend?.pid){status.friend.online=false;snaps.length=0;showChip();}
    };
    ws.onclose=e=>{
      status.connected=false;ws=null;
      if(e.code===4002||e.code===4003){status.note='🔒 Co-op link no longer works';stopped=true;showChip();return;}
      if(e.code===4004){status.note='🌙 Co-op is open in another window';stopped=true;showChip();return;}
      showChip();schedule();
    };
    ws.onerror=()=>{};
  }
  function schedule(){if(stopped)return;const wait=[1000,2000,4000,8000,15000][Math.min(retry++,4)];timer=setTimeout(connect,wait);}
  addEventListener('online',()=>{if(!ws&&!stopped){retry=0;connect();}});
  // coming back to the tab after a long sleep: check the line straight away
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!ws&&!stopped){retry=0;connect();}});
  connect();

  // ---- sending her own state ----
  setInterval(()=>{
    if(!ws||ws.readyState!==1||!status.connected)return;
    const p=view.selfPose?.()||{};
    const moving=Math.hypot(player.vx||0,player.vz||0)>.05||Boolean(player.jump);
    const now=Date.now();
    const s={x:+player.x.toFixed(3),z:+player.z.toFixed(3),h:+(player.heading||0).toFixed(3),y:+(p.y||0).toFixed(3),
      vx:+(player.vx||0).toFixed(2),vz:+(player.vz||0).toFixed(2),jh:+(player.jump?.height||0).toFixed(2),
      sp:player.space||'outdoor',a:p.anim||'Idle',o:p.outfit||'',w:Boolean(p.inWater)};
    const sig=s.x+','+s.z+','+s.h+','+s.a+','+s.sp+','+s.o+','+s.jh;
    if(now-lastSent<(moving?SEND_MOVING_MS:SEND_IDLE_MS)&&!(sig!==lastSig&&now-lastSent>=SEND_MOVING_MS))return;
    if(sig===lastSig&&now-lastSent<SEND_IDLE_MS)return;
    lastSent=now;lastSig=sig;
    ws.send(JSON.stringify({t:'state',s}));
  },50);
  // keep the line warm (answered by the server without waking the world)
  setInterval(()=>{if(ws?.readyState===1)ws.send('{"t":"ping"}');},25000);
  return status;
}
