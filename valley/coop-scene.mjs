import {mountRideVehicles} from './ride-vehicles.mjs?v=transport-1';
// Scene adapter: the transport belongs to the same-origin persistent frame
// shell; each region renders the friend's actual equipped player GLB.
const label=p=>p==='joy'?'Joy':'Taylor';
const prettyRegion={village:'Village square',meadow:'Sunpetal Meadow',forest:'Forest Path',marsh:'Willowfen Marsh',hills:'East Hills',desert:'Sunstone Desert',mountain:'Snowy Mountain',festival:'Winter Festival',beach:'Beach & Sea'};
function shell(){try{return parent!==window&&parent.sunpetalCoopShell?.transport?parent.sunpetalCoopShell:null}catch{return null}}
function wrap(){
 const here=new URL(location.href),url=new URL('./coop-session.html',here);
 url.searchParams.set('scene',here.pathname.split('/').pop());url.searchParams.set('open','1');url.searchParams.set('v','dining-1');
 const query=new URLSearchParams();for(const [k,v] of here.searchParams)if(['biome','mine','v'].includes(k))query.set(k,v);url.searchParams.set('query',query.toString());
 location.replace(url.href)
}
export function makeCoopPanel(transport,{onHide=()=>{}}={}){
 const overlay=document.createElement('section');overlay.className='sunpetal-coop-panel';overlay.style.cssText='position:fixed;inset:0;z-index:1200;display:none;align-items:center;justify-content:center;padding:max(12px,env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) max(12px,env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px));background:#263e3290;box-sizing:border-box';
 const card=document.createElement('div');card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label','Play together');card.style.cssText='width:min(100%,520px);max-height:94dvh;overflow:auto;overscroll-behavior:contain;background:#fff9ed;color:#465a43;border:2px solid #cdbb93;border-radius:20px;padding:19px;box-shadow:0 10px 50px #223e3755;box-sizing:border-box;font:15px system-ui,sans-serif;';
 card.innerHTML='<div style="display:flex;gap:12px;align-items:center;justify-content:space-between"><h2 style="font:700 26px Georgia;margin:0">✿ Play together</h2><button data-action="close" type="button">Close</button></div><p data-profile style="font-weight:700"></p><p data-status role="status" aria-live="polite"></p><div data-pair><p>Only exchange these codes with your best friend. Keep both games open; no one else can join without your invitation and reply.</p><p><b>Host:</b> make an invite, send it to your friend, then paste their reply here. <b>Join:</b> paste your friend’s invite, make a reply and send it back.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button data-action="host" type="button">Make invitation</button><button data-action="join" type="button">Make reply</button></div><label style="display:block;margin-top:10px" for="coop-input">Paste invitation or reply</label><textarea id="coop-input" rows="3" spellcheck="false" autocapitalize="none" autocomplete="off" aria-label="Paste invitation or reply" placeholder="Paste a Sunpetal pairing code"></textarea><button data-action="accept" type="button">Connect with reply</button><div data-output-box hidden><label for="coop-output" data-output-label>Your code</label><textarea id="coop-output" rows="3" readonly aria-label="Your Sunpetal code"></textarea><button data-action="copy" type="button">Copy code</button></div><p style="font-size:12px;color:#775c43">A direct connection can fail on some mobile or home networks. Start on the same Wi-Fi if needed. Your bags and save files remain separate.</p></div><div data-connected hidden><p data-location></p><p>Travel through the gates or buses just as before. If you’re in different regions, meet in the same one to see each other.</p><button data-action="play" type="button">Return to game</button></div><button data-action="disconnect" type="button" style="margin-top:12px">Disconnect / cancel pairing</button><p data-error role="alert" style="color:#9c503c"></p>';
 overlay.append(card);document.body.append(overlay);
 const $=s=>card.querySelector(s),b=n=>$('[data-action="'+n+'"]'),input=$('#coop-input'),output=$('#coop-output'),status=$('[data-status]'),errors=$('[data-error]');
 for(const a of card.querySelectorAll('button'))a.style.cssText+=';border:1px solid #cdbb93;background:#e9efd9;color:#425b45;border-radius:10px;padding:9px 13px;font:600 14px system-ui;cursor:pointer;margin:3px 0;';
 for(const a of card.querySelectorAll('textarea'))a.style.cssText='box-sizing:border-box;width:100%;font:13px monospace;padding:9px;border:1px solid #cdbb93;border-radius:9px;background:#fffef8;color:#48554c;resize:vertical;min-height:65px;';
 let open=false,busy=false,kind='';
 function refresh(){
   const s=transport.state,p=transport.identity;const conn=s.status==='connected';
   $('[data-profile]').textContent='You are playing as '+label(p.player);
   status.textContent=conn?'Connected with '+s.partner.name:s.status==='hosting'?'Invitation ready. Send it, then paste the reply.':s.status==='joining'?'Reply ready. Send it back and wait for your friend.':s.status==='connecting'?'Connecting directly…':s.status==='preparing'?s.error||'Preparing…':s.status==='reconnecting'?'Reconnecting…':s.status==='disconnected'?'Friend disconnected.':s.status==='error'?'Not connected.':'Not paired yet';
   if(s.status==='error'||s.status==='disconnected')errors.textContent=s.error;
   $('[data-pair]').hidden=conn;$('[data-connected]').hidden=!conn;
   b('host').disabled=busy||conn;b('join').disabled=busy||conn;b('accept').disabled=busy||s.status!=='hosting';b('disconnect').disabled=s.status==='off'&&!busy;
   if(s.code&&output.value!==s.code)showCode(s.code,s.codeType);
   if(conn)$('[data-location]').textContent=s.partner.pose?.visible?s.partner.name+' · '+prettyRegion[s.partner.pose.region]:s.partner.name+' · moving between views or regions';
 }
 function show(){open=true;document.body.dataset.coopPanel='true';overlay.style.display='flex';refresh();card.querySelector('h2')?.scrollIntoView({block:'nearest'})}
 function hide(){open=false;document.body.dataset.coopPanel='false';overlay.style.display='none';onHide()}
 async function run(fn){if(busy)return;busy=true;errors.textContent='';refresh();try{await fn()}catch(e){errors.textContent=e.message||'Could not pair.'}finally{busy=false;refresh()}}
 function showCode(code,type){kind=type;output.value=code;$('[data-output-label]').textContent=type==='invite'?'Your invitation — copy and send to your friend':'Your reply — send back to your friend';$('[data-output-box]').hidden=false}
 b('host').onclick=()=>run(async()=>{output.value='';$('[data-output-box]').hidden=true;showCode(await transport.host(),'invite')});
 b('join').onclick=()=>run(async()=>{output.value='';$('[data-output-box]').hidden=true;showCode(await transport.join(input.value),'reply')});
 b('accept').onclick=()=>run(async()=>{await transport.acceptAnswer(input.value)});
 b('copy').onclick=async()=>{try{await navigator.clipboard.writeText(output.value);b('copy').textContent='Copied!';setTimeout(()=>b('copy').textContent='Copy code',1500)}catch{output.focus();output.select();errors.textContent='Select and copy the code with your device’s copy menu.'}};
 b('disconnect').onclick=()=>{transport.disconnect();input.value=output.value='';kind='';$('[data-output-box]').hidden=true;errors.textContent='';refresh()};
 b('close').onclick=b('play').onclick=hide;
 overlay.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')hide()});
 overlay.addEventListener('keyup',e=>e.stopPropagation());
 let last=0;const unsubscribe=transport.subscribe(refresh);
 refresh();
 return {show,hide,get visible(){return open},tick(){if(open&&Date.now()-last>900){last=Date.now();refresh()}},dispose(){unsubscribe();overlay.remove();document.body.dataset.coopPanel='false'}};
}
export function mountCoopScene({T,scene,loader,prepareAvatar,region,onError=console.warn}){
 const host=shell();
 if(!host){const api={open:wrap,update(){},dispose(){},get visible(){return false}};window.sunpetalCoop=api;return api}
 const transport=host.transport,panel=makeCoopPanel(transport);let remoteRide=null,avatar=null,root=null,look=null,loadedLook=null,loading=false,attempted=null,anim=null,generation=0,disposed=false;
 function discard(){remoteRide?.dispose();remoteRide=null;generation++;loading=false;attempted=null;look=null;loadedLook=null;anim=null;if(avatar){avatar.mixer.stopAllAction();avatar.mixer.uncacheRoot(avatar.pivot);avatar.pivot.removeFromParent();avatar.pivot.traverse(o=>{if(o.isMesh||o.isSkinnedMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){if(m){for(const k of Object.keys(m))if(m[k]?.isTexture)m[k].dispose();m.dispose?.()}}}})}root?.removeFromParent();avatar=root=null;}
 function loadAvatar(p){
   if(loading||attempted===p.look)return;discard();look=attempted=p.look;loading=true;const g=generation;
   prepareAvatar(url=>loader.loadAsync(url),p.look).then(actual=>{
     if(disposed||g!==generation||transport.state.partner?.pose?.look!==p.look){actual.mixer.stopAllAction();return}
     avatar=actual;root=new T.Group();root.name='Co-op '+transport.state.partner.name;root.add(actual.pivot);root.position.set(p.x,p.y,p.z);root.rotation.y=p.yaw;root.visible=false;scene.add(root);remoteRide=mountRideVehicles({T,scene,loader,region,stage:document.body,actor:()=>root,getAvatar:()=>avatar,ground:()=>root.position.y-.025,land:()=>true,water:()=>root.position.y-.025,enabled:()=>false,remote:true});loadedLook=p.look;document.body.dataset.coopPeerLook=p.look;document.body.dataset.coopAvatarLoaded='true'
   }).catch(e=>{onError('Could not display friend’s actual outfit',e);document.body.dataset.coopAvatarLoaded='false'}).finally(()=>{if(g===generation)loading=false});
 }
 function update(dt,{actor,active,space='outdoor',moving=false,pose=null,ride=null,dining=null}={}){
   if(disposed)return;panel.tick();const p=actor?.position;
   if(p)transport.updatePose({region,space,visible:!!active&&!panel.visible,x:p.x,y:p.y,z:p.z,yaw:actor.rotation.y,dining,pose:pose||(ride?'Chair_Sit_Idle_F':moving?'Walk':'Idle'),ride});
   if(document.body.dataset.coopStatus!==transport.state.status)document.body.dataset.coopStatus=transport.state.status;
   const partner=transport.state.partner,remote=partner?.pose;
   const show=transport.state.status==='connected'&&remote?.visible&&active&&p&&Date.now()-partner.seen<6000&&remote.region===region&&remote.space===space&&Math.hypot(remote.x-p.x,remote.z-p.z)<55;
   if(!show){remoteRide?.syncRemote(null);if(root)root.visible=false;document.body.dataset.coopPeerVisible='false';if(transport.state.status!=='connected'&&(avatar||loading))discard();return}
   if(look!==remote.look){discard();look=remote.look}
   if(!avatar||loadedLook!==remote.look){loadAvatar(remote);return}
   root.visible=true;document.body.dataset.coopPeerVisible='true';document.body.dataset.coopPeerProfile=partner.profile;
   const beforeX=root.position.x,beforeZ=root.position.z,k=Math.min(1,Math.max(0,dt)*11),gap=Math.hypot(remote.x-root.position.x,remote.z-root.position.z);
   if(gap>8)root.position.set(remote.x,remote.y,remote.z);else{root.position.x+=(remote.x-root.position.x)*k;root.position.y+=(remote.y-root.position.y)*k;root.position.z+=(remote.z-root.position.z)*k}
   const turn=Math.atan2(Math.sin(remote.yaw-root.rotation.y),Math.cos(remote.yaw-root.rotation.y));root.rotation.y+=turn*k;
   if(remoteRide?.syncRemote(remote.ride,dt,Math.hypot(root.position.x-beforeX,root.position.z-beforeZ))){anim=null;return;}
   const next=avatar.clips.has(remote.pose)?remote.pose:'Idle';
   if(next!==anim){if(anim)avatar.mixer.clipAction(avatar.clips.get(anim)).fadeOut(.12);const a=avatar.mixer.clipAction(avatar.clips.get(next)).reset().fadeIn(.12).play();if(remote.dining&&['Chair_Sit_Idle_F','Sit_Cross_Legged'].includes(next)){a.time=Math.min(.65,a.getClip().duration*.22);a.paused=true;}else if(remote.dining&&next.startsWith('Dining_')){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;}anim=next}
   avatar.mixer.update(dt);
 }
 const api={open:panel.show,update,get visible(){return panel.visible},dispose(){if(disposed)return;disposed=true;transport.hide();panel.dispose();discard()}};
 window.sunpetalCoop=api;window.addEventListener('pagehide',api.dispose,{once:true});
 if(host.consumeOpen())panel.show();return api
}
