// Sunpetal Valley private co-op server.
//
// One world, two permanent players, nothing public. There is no lobby, no list of worlds and no sign-up.
//   - The owner runs setup once with the SETUP_KEY secret; the server makes the two players and hands back one private
//     key for each. The keys are shown once and only their SHA-256 hashes are kept.
//   - The game opens a WebSocket and must say hello with its key within a few seconds; the server works out who it is.
//     Everything a socket sends afterwards is stamped with that player, so nobody can move the other's character.
//   - One live connection per player: opening the game somewhere else takes over and closes the older tab.
//
// Phase 1 carries presence and movement: position, heading, speed, the animation she is playing, her outfit and where
// she is (outdoors or inside). The last place each player stood is kept, so she comes back where she left.
//
// Cost: the Durable Object uses the WebSocket Hibernation API, so a quiet world sleeps and is not billed for idle time.

const PROFILES=['p1','p2'];
const HELLO_TIMEOUT_MS=5000;
const MAX_MSG=2048;                 // bytes; a movement update is about 150
const MIN_STATE_GAP_MS=40;          // at most 25 movement updates a second per player are relayed
const SAVE_EVERY_MS=15000;

export default {
  async fetch(request,env){
    const url=new URL(request.url);
    const origin=request.headers.get('Origin')||'';
    const allowed=(env.ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean);
    const cors=allowed.includes(origin)?{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}:{};
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...cors,'Access-Control-Allow-Methods':'GET,POST','Access-Control-Allow-Headers':'Authorization,Content-Type'}});
    const world=env.WORLD.get(env.WORLD.idFromName('sunpetal-world'));
    if(url.pathname==='/ws'){
      if(request.headers.get('Upgrade')!=='websocket')return new Response('Expected a WebSocket',{status:426});
      if(!allowed.includes(origin))return new Response('Not allowed',{status:403});
      return world.fetch(request);
    }
    if(url.pathname==='/setup'&&request.method==='POST'){
      // owner only: Authorization: Bearer <SETUP_KEY>
      const auth=request.headers.get('Authorization')||'';
      if(!env.SETUP_KEY||!(await sameText(auth,'Bearer '+env.SETUP_KEY)))return new Response('Not allowed',{status:403});
      return world.fetch(request);
    }
    if(url.pathname==='/health')return new Response('ok',{headers:cors});
    return new Response('Not found',{status:404});
  }
};

export class World{
  constructor(ctx,env){
    this.ctx=ctx;this.env=env;
    this.last=new Map();        // pid -> last movement state (memory)
    this.lastRelay=new Map();
    this.dirty=false;
    // keep connections answering pings without waking the object
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}','{"t":"pong"}'));
  }

  async fetch(request){
    const url=new URL(request.url);
    if(url.pathname==='/setup')return this.setup(request);
    const pair=new WebSocketPair();
    const [client,server]=Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({pid:null,opened:Date.now()});
    // a socket that does not say hello in time is closed (checked on the next alarm)
    await this.ensureAlarm(HELLO_TIMEOUT_MS);
    return new Response(null,{status:101,webSocket:client});
  }

  async setup(request){
    let body={};try{body=await request.json();}catch{}
    const names=Array.isArray(body.names)?body.names.slice(0,2).map(n=>String(n).slice(0,24)):['Player 1','Player 2'];
    const existing=await this.ctx.storage.get('profiles');
    if(existing&&!body.rotate)return json({error:'Already set up. Send {"rotate":true} to make new keys (the old links stop working).'},409);
    const profiles={},keys={};
    for(const [i,pid] of PROFILES.entries()){
      const key=randomKey();
      keys[pid]=key;
      profiles[pid]={pid,name:names[i]||existing?.[pid]?.name||('Player '+(i+1)),hash:await sha256(key)};
    }
    await this.ctx.storage.put('profiles',profiles);
    // rotating keys signs everybody out
    for(const ws of this.ctx.getWebSockets())try{ws.close(4003,'Keys changed');}catch{}
    return json({ok:true,players:PROFILES.map(pid=>({pid,name:profiles[pid].name,key:keys[pid]}))});
  }

  async webSocketMessage(ws,raw){
    if(typeof raw!=='string'||raw.length>MAX_MSG){ws.close(1009,'Too big');return;}
    let msg;try{msg=JSON.parse(raw);}catch{ws.close(1003,'Bad message');return;}
    const att=ws.deserializeAttachment()||{};
    if(!att.pid){
      if(msg.t!=='hello'||typeof msg.key!=='string'){ws.close(4001,'Say hello first');return;}
      const pid=await this.who(msg.key);
      if(!pid){ws.close(4002,'Unknown key');return;}
      // one live connection per player: the newest one wins
      for(const other of this.ctx.getWebSockets()){
        if(other===ws)continue;
        const a=other.deserializeAttachment();
        if(a?.pid===pid)try{other.close(4004,'Opened somewhere else');}catch{}
      }
      ws.serializeAttachment({pid,opened:att.opened,joined:Date.now()});
      const profiles=await this.ctx.storage.get('profiles');
      const saved=await this.ctx.storage.get('last')||{};
      const friendPid=PROFILES.find(p=>p!==pid);
      const friendOnline=this.online(friendPid);
      ws.send(JSON.stringify({t:'welcome',you:{pid,name:profiles[pid].name,last:saved[pid]||null},
        friend:{pid:friendPid,name:profiles[friendPid].name,online:friendOnline,state:friendOnline?(this.last.get(friendPid)||saved[friendPid]||null):null},
        server:Date.now()}));
      this.broadcast(pid,{t:'join',pid,name:profiles[pid].name});
      return;
    }
    const pid=att.pid;
    if(msg.t==='state'){
      const s=cleanState(msg.s);
      if(!s)return;
      const now=Date.now();
      this.last.set(pid,s);this.dirty=true;
      // keep the latest state with the socket too, so it survives the object sleeping
      ws.serializeAttachment({...att,s});
      if(now-(this.lastRelay.get(pid)||0)<MIN_STATE_GAP_MS)return;
      this.lastRelay.set(pid,now);
      this.broadcast(pid,{t:'state',pid,s,at:now});
      await this.ensureAlarm(SAVE_EVERY_MS);
      return;
    }
    // Phase 2 and 3 messages (inventory, farming, gifts...) will be handled here.
  }

  async webSocketClose(ws,code){
    const att=ws.deserializeAttachment()||{};
    if(!att.pid)return;
    // a newer connection for the same player means she has not left
    if(this.online(att.pid,ws))return;
    if(att.s){this.last.set(att.pid,att.s);this.dirty=true;}
    await this.save();
    this.broadcast(att.pid,{t:'leave',pid:att.pid});
  }
  async webSocketError(ws){return this.webSocketClose(ws,1011);}

  async alarm(){
    const now=Date.now();let waiting=false;
    for(const ws of this.ctx.getWebSockets()){
      const a=ws.deserializeAttachment()||{};
      if(!a.pid){if(now-(a.opened||0)>=HELLO_TIMEOUT_MS-250){try{ws.close(4001,'Say hello first');}catch{}}else waiting=true;}
      if(a.pid&&a.s&&!this.last.has(a.pid))this.last.set(a.pid,a.s);
    }
    await this.save();
    // look again soon for sockets still owing a hello, otherwise only while somebody is playing
    if(waiting)await this.ctx.storage.setAlarm(now+1000);
    else if(this.ctx.getWebSockets().some(ws=>ws.deserializeAttachment()?.pid))await this.ensureAlarm(SAVE_EVERY_MS);
  }

  // ---- helpers ----
  async who(key){
    const profiles=await this.ctx.storage.get('profiles');
    if(!profiles)return null;
    const h=await sha256(key);
    for(const pid of PROFILES)if(profiles[pid]&&await sameText(h,profiles[pid].hash))return pid;
    return null;
  }
  online(pid,except=null){
    return this.ctx.getWebSockets().some(ws=>ws!==except&&ws.deserializeAttachment()?.pid===pid&&ws.readyState===1);
  }
  broadcast(fromPid,msg){
    const text=JSON.stringify(msg);
    for(const ws of this.ctx.getWebSockets()){
      const a=ws.deserializeAttachment();
      if(!a?.pid||a.pid===fromPid)continue;
      try{ws.send(text);}catch{}
    }
  }
  async save(){
    if(!this.dirty)return;
    this.dirty=false;
    const saved=await this.ctx.storage.get('last')||{};
    for(const [pid,s] of this.last)saved[pid]={...s,savedAt:Date.now()};
    await this.ctx.storage.put('last',saved);
  }
  // make sure an alarm rings within ms (an earlier one is kept)
  async ensureAlarm(ms){
    const at=await this.ctx.storage.getAlarm(),want=Date.now()+ms;
    if(!at||at>want)await this.ctx.storage.setAlarm(want);
  }
}

// Only the fields the game uses, each checked, so a bad client cannot put junk in the other player's game.
const SPACES=new Set(['outdoor','cottage','farm','boutique']);
const NAME=/^[A-Za-z0-9 _.\-]{1,48}$/;
function cleanState(s){
  if(!s||typeof s!=='object')return null;
  const n=(v,lim)=>Number.isFinite(v)&&Math.abs(v)<=lim?Math.round(v*1000)/1000:null;
  const x=n(s.x,2000),z=n(s.z,2000),h=n(s.h,100);
  if(x===null||z===null||h===null)return null;
  return {x,z,h,y:n(s.y,500)??0,vx:n(s.vx,60)??0,vz:n(s.vz,60)??0,jh:n(s.jh,20)??0,
    sp:SPACES.has(s.sp)?s.sp:'outdoor',a:typeof s.a==='string'&&NAME.test(s.a)?s.a:'Idle',
    o:typeof s.o==='string'&&NAME.test(s.o)?s.o:'',w:s.w===true};
}
function randomKey(){const b=new Uint8Array(32);crypto.getRandomValues(b);return btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
async function sha256(text){const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return [...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,'0')).join('');}
// compare without leaking where two strings differ
async function sameText(a,b){
  const [ha,hb]=await Promise.all([sha256(String(a)),sha256(String(b))]);
  let diff=0;for(let i=0;i<ha.length;i++)diff|=ha.charCodeAt(i)^hb.charCodeAt(i);return diff===0;
}
const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'Content-Type':'application/json'}});
