import {mountNPCQuestDialogue,npcNeedsQuest} from './waygate-ui.mjs?v=friendship-wings-1';
// Existing Meshy Smart Rig GLBs; original mesh, materials and finger chains.
import {readNPCFriendship,greetNPC,mountFriendshipGifts} from './npc-friendship.mjs?v=friendship-wings-1';
export {readNPCFriendship} from './npc-friendship.mjs?v=friendship-wings-1';
import {makeRelaxedIdle,idleStyleFor,idlePhaseFor} from './relaxed-idles.mjs';
import {RESIDENT_PATHS,kesiSchedule,KESI_REGION_NAMES,residentPace} from './npc-roam-paths.mjs?v=1';
import {stockForSlot,readKesiWallet,ownedThisSlot,buyKesiRare} from './kesi-merchant.mjs?v=1';
export const NPC_RELEASE=new Set(["kesi","anwen","eira","sorrel","isolde","iona","willa","thorn","daisy","farah","ava","nyx","clara","sunny","workshop","penny"]);
export const NPC_CAST=[
 {id:'kesi',name:'Kesi',role:'Traveling rare-item merchant',height:1.29,path:[[4,31],[4,24],[8,24],[8,31]],line:'I travel to every corner of Sunpetal in search of rare little treasures. Want to see what I found today?'},
 {id:'anwen',name:'Anwen',role:'Field healer',height:1.3,path:[[13,-8],[13,-6],[17,-6],[17,-8]],line:'The herbs along the forest trails are wonderful for teas and remedies. Bring a little nature back with you.'},
 {id:'eira',name:'Eira',role:'Forest explorer',height:1.33,path:[[-12,12],[-12,18],[-8,18],[-8,12]],line:'I love finding quiet places to explore. Have you seen the woodland picnic clearing yet?'},
 {id:'sorrel',name:'Sorrel',role:'Lamplighter',height:1.34,path:[[-6,22],[-6,26],[-8,26],[-8,22]],line:'When dusk arrives, I make sure the village paths glow. Have you watched the lamps come on tonight?'},
 {id:'iona',name:'Iona',role:'Apothecary',height:1.29,path:[[18,-17]],line:'Every little wildflower has its own story. I can always find something lovely in the meadow.'},
 {id:'willa',name:'Willa',role:'Café keeper',height:1.32,path:[[18,7]],line:'Nothing beats a cup of tea after a long walk. Stop by the café and make yourself at home.'},
 {id:'thorn',name:'Thorn',role:'Woodland ranger',region:'forest',height:1.38,path:[[-183.5,139.2],[-187.5,138.3]],line:'Follow the woodland trails and keep an eye out for herbs and mushrooms. The forest is full of little discoveries.'},
 {id:'isolde',name:'Isolde',role:'Mountain guide',region:'mountain',height:1.33,path:[[-256,31]],line:'Welcome to the snowy mountain! The trails can be chilly, but there is always a warm glow waiting in the winter village.'},
 {id:'farah',name:'Farah',role:'Desert guide',region:'desert',height:1.33,path:[[-91,-205]],line:'The desert comes alive with color if you know where to look. Follow the sandstone paths to find the golden herbs.'},
 {id:'nyx',name:'Nyx',role:'Boutique keeper',height:1.32,path:[[-11,-19]],line:'A little sparkle goes a long way! Come by the boutique to find a style that feels like you.'},
 {id:'ava',name:'Ava',role:'Baker',height:1.30,path:[[-18,6]],line:'The smell of fresh bread always makes this plaza feel like home.'},
 {id:'daisy',name:'Daisy',role:'Village elder',height:1.25,path:[[-9,-4]],line:'Take your time, dear. Even the tiniest flowers have something to teach us.'},
 {id:'clara',name:'Clara',role:'Storykeeper',height:1.31,path:[[-8,-30]],line:'The valley is full of stories, and the old tree holds the oldest of them all.'},
 {id:'harbor',name:'Harbor',role:'Fisherman',region:'beach',height:1.35,path:[[23.7,265.4]],line:'The tide brings all kinds of fish to these waters. A little patience is the best bait.'},
 {id:'penny',name:'Penny',role:'Postkeeper',height:1.30,path:[[4,-19]],line:'A letter is a little gift. I love knowing what the villagers are up to.'},
 {id:'sunny',name:'Sunny',role:'Meadow gardener',region:'meadow',height:1.28,path:[[5,86]],line:'There are wildflowers everywhere today. Come see what grows along the meadow walks.'},
 {id:'workshop',name:'Workshop keeper',role:'Craftsperson',height:1.34,path:[[-18,-17]],line:'With a few materials and a bit of imagination, you can make something wonderful.'}
];
// Validate entire routes, including intermediate terrain/wall samples, before spawning.
export function clearNPCLeg(a,b,canMove){
 const steps=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.12));let p=a;
 for(let i=0;i<=steps;i++){const t=i/steps,q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];if(!canMove(q[0],q[1],p[0],p[1]))return false;p=q}
 return true;
}
export function selectNPCRoute(path,canMove){
 if(path.every((p,i)=>clearNPCLeg(p,path[(i+1)%path.length],canMove)))return path;
 // Reuse the longest contiguous clear piece as an out-and-back route. Never
 // invent a diagonal shortcut if furniture has blocked one leg.
 let best=[];
 for(let start=0;start<path.length;start++){const run=[path[start]];if(!canMove(...path[start],...path[start]))continue;for(let j=1;j<path.length;j++){const b=path[(start+j)%path.length];if(!clearNPCLeg(run.at(-1),b,canMove))break;run.push(b)}if(run.length>best.length)best=run}
 if(best.length>1)return [...best,...best.slice(1,-1).reverse()];
 // Last resort: a safe stationary waypoint rather than a forced teleport.
 for(const p of path)if(canMove(p[0],p[1],p[0],p[1]))return [p];
 for(const p of path)for(let r=.6;r<=3;r+=.6)for(let i=0;i<12;i++){const q=[p[0]+r*Math.cos(i*Math.PI/6),p[1]+r*Math.sin(i*Math.PI/6)];if(canMove(q[0],q[1],q[0],q[1]))return [q]}
 return null;
}
export async function mountNPCs({T,scene,loader,stage,region='village',canMove=()=>true,ground=()=>.13,playerKey=()=> 'joy',merchantBag=null}){
 const questTex=(()=>{const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const c=canvas.getContext('2d');c.clearRect(0,0,128,128);c.shadowColor='#ffe49d';c.shadowBlur=15;c.fillStyle='#fff4b9';c.strokeStyle='#b28631';c.lineWidth=5;c.beginPath();c.moveTo(64,8);c.lineTo(106,64);c.lineTo(64,120);c.lineTo(22,64);c.closePath();c.fill();c.stroke();c.shadowBlur=0;c.fillStyle='#8a662b';c.font='bold 75px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText('!',64,66);return new T.CanvasTexture(canvas)})();
 const cast=[], panel=document.createElement('section'), button=document.createElement('button');
 button.type='button';button.textContent='Talk';button.hidden=true;button.style.cssText='position:absolute;bottom:122px;left:50%;transform:translateX(-50%);z-index:22;border:1px solid #c4a78b;border-radius:24px;min-height:44px;padding:10px 22px;background:#fff4df;color:#574631;font-weight:750;box-shadow:0 4px 15px #493a2c44';
 panel.hidden=true;panel.style.cssText='position:absolute;bottom:max(14px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:32;width:min(440px,90%);padding:17px;background:#fff9ed;color:#564739;border:2px solid #d2b99c;border-radius:20px;box-shadow:0 8px 30px #42392a55;max-height:min(68dvh,470px);overflow:auto;overscroll-behavior:contain;touch-action:pan-y;pointer-events:auto;box-sizing:border-box';
 stage.append(button,panel);
 const hint=document.createElement('section');hint.className='kesi-travel-hint';hint.style.cssText='padding:10px 12px;margin:8px 0;border:1px solid #d6c8aa;border-radius:12px;background:#fff8e6;color:#52634b;font-size:13px';
 const hintTitle=document.createElement('strong'),hintBody=document.createElement('div');hintTitle.textContent='Kesi · Traveling merchant';hint.append(hintTitle,hintBody);const aside=document.querySelector('main>aside');if(aside){const quick=aside.querySelector('.sunpetal-quick-menu');if(quick)quick.after(hint);else aside.prepend(hint)}

 let near=null,talking=null;
 function action(npc,name){if(npc.anim===name)return;const next=npc.actions.get(name);if(!next)return;const before=npc.actions.get(npc.anim);next.reset();if(name==='Idle'){next.time=idlePhaseFor(npc.id)*next.getClip().duration;next.setEffectiveTimeScale(.94+idlePhaseFor(npc.id)*.12);}if(name==='Wave'){next.setLoop(T.LoopOnce,1);next.clampWhenFinished=true;}next.fadeIn(.19).play();before?.fadeOut(.19);npc.anim=name}
 function close(){if(talking){action(talking,'Idle');talking.greeting=true;talking.waveLeft=0;talking.wait=2;talking=null}panel.hidden=true;panel.replaceChildren()}
 button.onclick=()=>{if(!near||talking)return;talking=near;button.hidden=true;action(talking,'Talking');document.dispatchEvent(new CustomEvent('sunpetal-gameplay',{detail:{action:'talk',item:talking.id,region,count:1}}));const profile=playerKey(),npcId=talking.id,greeting=greetNPC(localStorage,profile,npcId),points=greeting.state.points,gained=greeting.gained;
 const title=document.createElement('strong'),role=document.createElement('div'),body=document.createElement('p'),friend=document.createElement('div'),done=document.createElement('button');
 title.textContent=talking.name;title.style.font='bold 23px Georgia';role.textContent=talking.role;role.style.cssText='font-size:12px;color:#7f735e';body.textContent=talking.line;friend.textContent='♡ Friendship '+points+(gained?' · +1 today':greeting.ok?' · Already greeted today':' · Could not save greeting');friend.style.cssText='color:#927253;font-size:13px;margin-bottom:12px';done.type='button';done.textContent='See you later';done.style.cssText='min-height:44px;margin-top:9px';done.onclick=close;const header=document.createElement('div'),closeTop=document.createElement('button');header.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px';closeTop.type='button';closeTop.textContent='Close';closeTop.setAttribute('aria-label','Close conversation');closeTop.style.cssText='min-height:44px;padding:6px 12px';closeTop.onclick=close;header.append(title,closeTop);panel.replaceChildren(header,role,body,friend);
 if(talking.id==='kesi'){const npc=talking,balance=document.createElement('strong'),items=document.createElement('div'),receipt=document.createElement('p');receipt.setAttribute('role','status');items.style.cssText='display:grid;gap:5px;margin:10px 0';receipt.style.cssText='font-size:12px;margin:6px 0;color:#65794b';
 const renderTrade=()=>{const wallet=readKesiWallet(),bag=merchantBag?.get?.();balance.textContent='🐚 '+(wallet?wallet.shells.toLocaleString():'Unavailable')+' shells';items.replaceChildren();for(const item of stockForSlot(npc.kesiSlot)){const row=document.createElement('div'),name=document.createElement('span'),buy=document.createElement('button'),sold=ownedThisSlot(wallet,playerKey(),npc.kesiSlot,item.id);row.style.cssText='display:flex;justify-content:space-between;gap:8px;align-items:center';name.textContent=item.icon+' '+item.label+(bag?.[item.id]?' · Owned '+bag[item.id]:'');name.style.fontSize='13px';buy.type='button';buy.textContent=sold?'Sold out':item.price+' shells';buy.disabled=!wallet||sold||wallet.shells<item.price;buy.style.cssText='font-size:12px;min-height:44px;padding:6px 9px;white-space:nowrap';buy.onclick=()=>{if(talking!==npc)return;const r=buyKesiRare({id:item.id,slot:npc.kesiSlot,profile:playerKey(),bag:merchantBag?.get?.(),heldConversation:true});if(r.ok){merchantBag?.changed?.(r);globalThis.dispatchEvent?.(new Event('sunpetal-economy-changed'));receipt.textContent='Added '+r.item.label+' to your foraging satchel.'}else receipt.textContent=r.reason;renderTrade()};row.append(name,buy);items.append(row)}};
 panel.append(balance,items,receipt);renderTrade();
 }
 const current=()=>talking?.id===npcId&&playerKey()===profile;
 const showFriend=(state,message='')=>{friend.textContent='♡ Friendship '+state.points+(message?' · '+message:'')};
 mountNPCQuestDialogue(panel,npcId,region,profile,message=>{showFriend(readNPCFriendship(localStorage,profile,npcId),message);gifts.refresh()},current);
 const gifts=mountFriendshipGifts(panel,profile,npcId,showFriend,current);panel.append(done);panel.hidden=false;
 };
 const specs=NPC_CAST.filter(n=>n.id!=='kesi'&&NPC_RELEASE.has(n.id)&&(n.region??'village')===region).map(n=>({...n,path:RESIDENT_PATHS[n.id]??n.path}));
 const report=()=>{document.body.dataset.smartNpcs=String(cast.length);document.body.dataset.smartNpcIds=cast.map(n=>n.id).join(',');document.body.dataset.smartNpcRoutes=JSON.stringify(cast.map(n=>[n.id,n.path]));};
 async function loadNPC(spec){
  try{const path=selectNPCRoute(spec.path,canMove);if(!path)throw Error('No clear NPC station');let g=await loader.loadAsync('./characters/npcs/'+spec.id+'.glb');const bounds=new T.Box3().setFromObject(g.scene),height=bounds.max.y-bounds.min.y;if(!Number.isFinite(height)||height<1)throw Error('Bad NPC scale');const root=new T.Group();root.name='NPC: '+spec.name;root.scale.setScalar(spec.height/height);root.add(g.scene);g.scene.position.y-=bounds.min.y;const [x,z]=path[0];root.position.set(x,ground(x,z)+.018,z);root.rotation.y=Math.PI;
  g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}});
  const mixer=new T.AnimationMixer(g.scene),idle=g.animations.find(c=>c.name==='Idle'),walk=g.animations.find(c=>c.name==='Walking');
  const variant=makeRelaxedIdle(g.scene,idle,walk,{name:'Idle',style:idleStyleFor(spec.id),seed:spec.id,gesture:g.animations.find(c=>c.name==='Talking')});
  const actions=new Map(g.animations.map(c=>[c.name,mixer.clipAction(c.name==='Idle'&&variant?variant:c)]));
  if(!actions.has('Idle')||!actions.has('Walking'))throw Error('Missing NPC motion');if(spec.id==='kesi'&&kesiSchedule().slot!==spec.kesiSlot)return;
 const questMark=new T.Sprite(new T.SpriteMaterial({map:questTex,transparent:true,depthTest:false,depthWrite:false}));questMark.position.set(0,(spec.height+.34)/(spec.height/height),0);questMark.scale.set(.40/(spec.height/height),.40/(spec.height/height),1);questMark.visible=false;root.add(questMark);scene.add(root);const n={...spec,path,root,mixer,actions,questMark,anim:null,from:0,to:path.length>1?1:0,direction:1,blocked:0,visits:0,speed:residentPace[spec.id]??.9,wait:1.2+(cast.length*1.37)%5,greeting:false,waveLeft:0};actions.get('Walking')?.setEffectiveTimeScale(Math.max(.74,Math.min(1.17,n.speed/.93)));action(n,'Idle');mixer.update(.001);root.visible=false;cast.push(n);report();
  }catch(e){console.warn('NPC import failed',spec.id,e)}
 }
 // Show existing/imported NPCs as each one finishes loading. A missing optional
 // model cannot delay already-ready characters or prevent the region opening.
 let kesiLoading=false,lastHint='',lastScheduleCheck=0,kesiRetryAt=0;
 function removeNPC(n){n.mixer.stopAllAction();n.mixer.uncacheRoot(n.root.children[0]);n.root.removeFromParent();n.root.traverse(o=>{if(!o.isMesh)return;o.geometry?.dispose();for(const mat of Array.isArray(o.material)?o.material:[o.material])if(mat){for(const k of Object.keys(mat))if(mat[k]?.isTexture)mat[k].dispose();mat.dispose?.()}});cast.splice(cast.indexOf(n),1);report()}
 function syncKesi(force=false){
  const now=Date.now();if(!force&&now-lastScheduleCheck<1000)return;lastScheduleCheck=now;
  const scheduled=kesiSchedule(now),existing=cast.find(n=>n.id==='kesi'),held=existing&&existing===talking;
  if(existing&&existing.kesiSlot!==scheduled.slot&&!held)removeNPC(existing);
  const minutes=Math.max(1,Math.ceil((scheduled.until-now)/60000)),text=held&&existing.kesiSlot!==scheduled.slot?'Here until your conversation ends.':KESI_REGION_NAMES[scheduled.region]+' · next stop '+KESI_REGION_NAMES[scheduled.next]+' in '+minutes+' min';
  if(text!==lastHint){lastHint=text;hintBody.textContent=text;document.body.dataset.kesiRegion=scheduled.region;document.body.dataset.kesiNext=scheduled.next}
  if(scheduled.region===region&&!cast.some(n=>n.id==='kesi')&&!kesiLoading&&now>=kesiRetryAt){kesiLoading=true;kesiRetryAt=now+30000;const base=NPC_CAST.find(n=>n.id==='kesi');return loadNPC({...base,region,path:scheduled.path,kesiSlot:scheduled.slot}).finally(()=>kesiLoading=false)}
 }
 report();let index=0;const initialKesi=syncKesi(true);
 const worker=async()=>{while(index<specs.length)await loadNPC(specs[index++]);};
 Promise.all([...Array.from({length:Math.min(initialKesi?2:3,specs.length)},worker),initialKesi]).then(()=>{document.body.dataset.smartNpcLoading='done'});document.body.dataset.smartNpcLoading='pending';
 let questPoll=0,questFlags=new Map();return {get visible(){return Boolean(talking)},close,update(dt,actor,allowed){if(!actor)return;
  allowed=allowed&&actor.visible!==false&&document.body.dataset.hudMenu!=='true'&&document.body.dataset.hudMap!=='true'&&document.body.dataset.seedlightIntro!=='true';
  if(talking&&(!allowed||Math.hypot(talking.root.position.x-actor.position.x,talking.root.position.z-actor.position.z)>3.2))close();syncKesi();near=null;let best=2.8;questPoll-=dt;if(questPoll<=0){questPoll=.65;questFlags=new Map(cast.map(n=>[n.id,npcNeedsQuest(n.id,region,playerKey())]));}
  for(const n of cast){const p=n.root.position,dist=Math.hypot(p.x-actor.position.x,p.z-actor.position.z);
   n.root.visible=dist<40;if(n.questMark)n.questMark.visible=document.body.dataset.worldLabels==='true'&&!!questFlags.get(n.id)&&dist<30;if(dist>4.5)n.greeting=false;if(!n.root.visible)continue;
   if(allowed&&dist<best){best=dist;near=n}
   const turn=yaw=>{const d=Math.atan2(Math.sin(yaw-n.root.rotation.y),Math.cos(yaw-n.root.rotation.y));n.root.rotation.y+=d*Math.min(1,dt*6)};
   if(n===talking){turn(Math.atan2(actor.position.x-p.x,actor.position.z-p.z))}
   else if(actor.visible!==false&&dist<2.2){if(allowed){turn(Math.atan2(actor.position.x-p.x,actor.position.z-p.z));if(!n.greeting&&n.actions.has('Wave')){n.greeting=true;n.waveLeft=n.actions.get('Wave').getClip().duration;action(n,'Wave')}else if(n.anim==='Wave'&&n.waveLeft>0){n.waveLeft-=dt}else action(n,'Idle')}else action(n,'Idle');n.wait=Math.max(n.wait,.8)}
   else if(n.path.length===1){action(n,'Idle')}
   else if(n.wait>0){n.wait-=dt;action(n,'Idle')}
   else {
    const target=n.path[n.to],dx=target[0]-p.x,dz=target[1]-p.z,len=Math.hypot(dx,dz);
    if(len<.08){n.from=n.to;n.to=(n.to+n.direction+n.path.length)%n.path.length;n.blocked=0;n.visits++;const variation=(Math.sin((n.visits+1)*2.399+n.id.length*4.3)+1)*.5;n.wait=(n.id==='kesi'?2.3: .55)+variation*(n.id==='kesi'?3.2:2.1);action(n,'Idle')}
    else {
     const k=Math.min(len,Math.max(0,dt)*n.speed),x=p.x+dx/len*k,z=p.z+dz/len*k;
     const pathClear=clearNPCLeg([p.x,p.z],[x,z],canMove);
     const other=cast.some(o=>o!==n&&Math.hypot(x-o.root.position.x,z-o.root.position.z)<.9);
     if(pathClear&&!other){p.set(x,ground(x,z)+.018,z);turn(Math.atan2(dx,dz));n.blocked=0;action(n,'Walking')}
     else {
      // Yield, then retrace the last verified leg instead of cutting corners
      // through the obstruction. A short pause avoids stop/start twitching.
      n.blocked+=.9;n.wait=.85+(n.id.length%4)*.12;action(n,'Idle');
      if(n.blocked>3.4&&n.from!==n.to){const previous=n.from;n.from=n.to;n.to=previous;n.direction*=-1;n.blocked=0;n.wait=1.2}
     }
    }
   }
   if(dist<55)n.mixer.update(dt);
  }
  button.hidden=!(near&&allowed&&!talking);if(near)button.textContent='Talk to '+near.name;
 }};
}
