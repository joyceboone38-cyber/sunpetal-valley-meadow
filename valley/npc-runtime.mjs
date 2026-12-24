// Existing Meshy Smart Rig GLBs; original mesh, materials and finger chains.
import {SHARED_LOOKS} from "./player-look-data.mjs";
export const NPC_RELEASE=new Set(["kesi","anwen","eira","sorrel","isolde","iona","willa","thorn","daisy","farah","ava","nyx","clara","sunny","workshop","penny"]);
export const NPC_CAST=[
 {id:'kesi',name:'Kesi',role:'Village traveler',height:1.29,path:[[4,31],[4,24],[8,24],[8,31]],line:'Welcome to Sunpetal! The plaza is the perfect place to meet a friend and plan your next adventure.'},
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
 // Furniture may have changed since the scene was authored. Prefer a safe stationary
 // waypoint rather than forcing a patrol around obstacles or snapping mid-walk.
 for(const p of path)if(canMove(p[0],p[1],p[0],p[1]))return [p];
 for(const p of path)for(let r=.6;r<=3;r+=.6)for(let i=0;i<12;i++){const q=[p[0]+r*Math.cos(i*Math.PI/6),p[1]+r*Math.sin(i*Math.PI/6)];if(canMove(q[0],q[1],q[0],q[1]))return [q]}
 return null;
}
export function readNPCFriendship(storage,profile,id){
 const key='sunpetal-npc:'+profile+':'+id;
 const keys=[key,...Object.entries(SHARED_LOOKS).filter(([,v])=>v.person===profile).map(([look])=>'sunpetal-npc:'+look+':'+id)];
 const merged={points:0,day:''};
 for(const k of keys)try{const v=JSON.parse(storage.getItem(k)||'{}');merged.points=Math.max(merged.points,Number(v.points)||0);if(typeof v.day==='string'&&v.day>merged.day)merged.day=v.day}catch{}
 return merged;
}
export async function mountNPCs({T,scene,loader,stage,region='village',canMove=()=>true,ground=()=>.13,playerKey=()=> 'joy'}){
 const cast=[], panel=document.createElement('section'), button=document.createElement('button');
 button.textContent='Talk';button.hidden=true;button.style.cssText='position:absolute;bottom:122px;left:50%;transform:translateX(-50%);z-index:22;border:1px solid #c4a78b;border-radius:24px;padding:10px 22px;background:#fff4df;color:#574631;font-weight:750;box-shadow:0 4px 15px #493a2c44';
 panel.hidden=true;panel.style.cssText='position:absolute;bottom:20px;left:50%;transform:translateX(-50%);z-index:32;width:min(440px,90%);padding:17px;background:#fff9ed;color:#564739;border:2px solid #d2b99c;border-radius:20px;box-shadow:0 8px 30px #42392a55';
 stage.append(button,panel);
 let near=null,talking=null;const read=(npc)=>{try{return readNPCFriendship(localStorage,playerKey(),npc.id)}catch{return {}}};
 function action(npc,name){if(npc.anim===name)return;const next=npc.actions.get(name);if(!next)return;const before=npc.actions.get(npc.anim);next.reset();if(name==='Wave'){next.setLoop(T.LoopOnce,1);next.clampWhenFinished=true;}next.fadeIn(.19).play();before?.fadeOut(.19);npc.anim=name}
 function close(){if(talking){action(talking,'Idle');talking.greeting=true;talking.waveLeft=0;talking.wait=2;talking=null}panel.hidden=true;panel.replaceChildren()}
 button.onclick=()=>{if(!near||talking)return;talking=near;button.hidden=true;action(talking,'Talking');const saved=read(talking),today=new Date().toLocaleDateString('en-CA'),gained=saved.day!==today;let points=(saved.points||0)+(gained?1:0);try{localStorage.setItem('sunpetal-npc:'+playerKey()+':'+talking.id,JSON.stringify({points,day:today}))}catch{}
 const title=document.createElement('strong'),role=document.createElement('div'),body=document.createElement('p'),friend=document.createElement('div'),done=document.createElement('button');
 title.textContent=talking.name;title.style.font='bold 23px Georgia';role.textContent=talking.role;role.style.cssText='font-size:12px;color:#7f735e';body.textContent=talking.line;friend.textContent='♡ Friendship '+points+(gained?' · +1 today':' · Already greeted today');friend.style.cssText='color:#927253;font-size:13px;margin-bottom:12px';done.textContent='See you later';done.onclick=close;panel.replaceChildren(title,role,body,friend,done);panel.hidden=false;
 };
 const specs=NPC_CAST.filter(n=>NPC_RELEASE.has(n.id)&&(n.region??'village')===region);
 const report=()=>{document.body.dataset.smartNpcs=String(cast.length);document.body.dataset.smartNpcIds=cast.map(n=>n.id).join(',');document.body.dataset.smartNpcRoutes=JSON.stringify(cast.map(n=>[n.id,n.path]));};
 async function loadNPC(spec){
  try{const path=selectNPCRoute(spec.path,canMove);if(!path)throw Error('No clear NPC station');let g=await loader.loadAsync('./characters/npcs/'+spec.id+'.glb');const bounds=new T.Box3().setFromObject(g.scene),height=bounds.max.y-bounds.min.y;if(!Number.isFinite(height)||height<1)throw Error('Bad NPC scale');const root=new T.Group();root.name='NPC: '+spec.name;root.scale.setScalar(spec.height/height);root.add(g.scene);g.scene.position.y-=bounds.min.y;const [x,z]=path[0];root.position.set(x,ground(x,z)+.018,z);root.rotation.y=Math.PI;
  g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}});
  const mixer=new T.AnimationMixer(g.scene),actions=new Map(g.animations.map(c=>[c.name,mixer.clipAction(c)]));
  if(!actions.has('Idle')||!actions.has('Walking'))throw Error('Missing NPC motion');scene.add(root);const n={...spec,path,root,mixer,actions,anim:null,to:path.length>1?1:0,wait:2+cast.length*1.3,greeting:false,waveLeft:0};action(n,'Idle');mixer.update(.001);root.visible=false;cast.push(n);report();
  }catch(e){console.warn('NPC import failed',spec.id,e)}
 }
 // Show existing/imported NPCs as each one finishes loading. A missing optional
 // model cannot delay already-ready characters or prevent the region opening.
 report();let index=0;
 const worker=async()=>{while(index<specs.length)await loadNPC(specs[index++]);};
 Promise.all(Array.from({length:Math.min(3,specs.length)},worker)).then(()=>{document.body.dataset.smartNpcLoading='done'});document.body.dataset.smartNpcLoading='pending';
 return {get visible(){return Boolean(talking)},close,update(dt,actor,allowed){if(!actor)return;
  if(!allowed&&talking)close();near=null;let best=2.8;
  for(const n of cast){const p=n.root.position,dist=Math.hypot(p.x-actor.position.x,p.z-actor.position.z);
   n.root.visible=dist<40;if(dist>4.5)n.greeting=false;if(!n.root.visible)continue;
   if(allowed&&dist<best){best=dist;near=n}
   if(n===talking){n.root.rotation.y=Math.atan2(actor.position.x-p.x,actor.position.z-p.z)}
   else if(allowed&&dist<2.2){if(!n.greeting&&n.actions.has('Wave')){n.greeting=true;n.waveLeft=n.actions.get('Wave').getClip().duration;action(n,'Wave');}else if(n.anim==='Wave'&&n.waveLeft>0){n.waveLeft-=dt;}else action(n,'Idle');n.wait=Math.max(n.wait,.7)}
   else if(n.path.length===1){action(n,'Idle')}
   else if(n.wait>0){n.wait-=dt;action(n,'Idle')}
   else {const target=n.path[n.to],dx=target[0]-p.x,dz=target[1]-p.z,len=Math.hypot(dx,dz);if(len<.08){n.to=(n.to+1)%n.path.length;n.wait=1.6;action(n,'Idle')}else{const k=Math.min(len,dt*.93),x=p.x+dx/len*k,z=p.z+dz/len*k;if(canMove(x,z,p.x,p.z)&&clearNPCLeg([p.x,p.z],[x,z],canMove)){p.set(x,ground(x,z)+.018,z);const targetYaw=Math.atan2(dx,dz),diff=Math.atan2(Math.sin(targetYaw-n.root.rotation.y),Math.cos(targetYaw-n.root.rotation.y));n.root.rotation.y+=diff*Math.min(1,dt*6);action(n,'Walking')}else{n.wait=1;action(n,'Idle')}}}
   if(dist<55)n.mixer.update(dt);
  }
  button.hidden=!(near&&allowed&&!talking);if(near)button.textContent='Talk to '+near.name;
 }};
}
