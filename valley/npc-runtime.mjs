// Existing Meshy Smart Rig GLBs; original mesh, materials and finger chains.
export const NPC_CAST=[
 {id:'kesi',name:'Kesi',role:'Village traveler',height:1.29,path:[[4,31],[4,24],[8,24],[8,31]],line:'Welcome to Sunpetal! The plaza is the perfect place to meet a friend and plan your next adventure.'},
 {id:'anwen',name:'Anwen',role:'Field healer',height:1.3,path:[[13,-8],[13,-12],[18,-12],[18,-8]],line:'The herbs along the forest trails are wonderful for teas and remedies. Bring a little nature back with you.'},
 {id:'eira',name:'Eira',role:'Forest explorer',height:1.33,path:[[-12,12],[-12,18],[-8,18],[-8,12]],line:'I love finding quiet places to explore. Have you seen the woodland picnic clearing yet?'}
];
export async function mountNPCs({T,scene,loader,stage,canMove=()=>true,ground=()=>.13,playerKey=()=> 'joy'}){
 const cast=[], panel=document.createElement('section'), button=document.createElement('button');
 button.textContent='Talk';button.hidden=true;button.style.cssText='position:absolute;bottom:122px;left:50%;transform:translateX(-50%);z-index:22;border:1px solid #c4a78b;border-radius:24px;padding:10px 22px;background:#fff4df;color:#574631;font-weight:750;box-shadow:0 4px 15px #493a2c44';
 panel.hidden=true;panel.style.cssText='position:absolute;bottom:20px;left:50%;transform:translateX(-50%);z-index:32;width:min(440px,90%);padding:17px;background:#fff9ed;color:#564739;border:2px solid #d2b99c;border-radius:20px;box-shadow:0 8px 30px #42392a55';
 stage.append(button,panel);
 let near=null,talking=null;const read=(npc)=>{try{return JSON.parse(localStorage.getItem('sunpetal-npc:'+playerKey()+':'+npc.id)||'{}')}catch{return {}}};
 function action(npc,name){if(npc.anim===name)return;const next=npc.actions.get(name);if(!next)return;const before=npc.actions.get(npc.anim);next.reset().fadeIn(.19).play();before?.fadeOut(.19);npc.anim=name}
 function close(){if(talking){action(talking,'Idle');talking.wait=2;talking=null}panel.hidden=true;panel.replaceChildren()}
 button.onclick=()=>{if(!near||talking)return;talking=near;button.hidden=true;action(talking,'Talking');const saved=read(talking),today=new Date().toLocaleDateString('en-CA'),gained=saved.day!==today;let points=(saved.points||0)+(gained?1:0);try{localStorage.setItem('sunpetal-npc:'+playerKey()+':'+talking.id,JSON.stringify({points,day:today}))}catch{}
 const title=document.createElement('strong'),role=document.createElement('div'),body=document.createElement('p'),friend=document.createElement('div'),done=document.createElement('button');
 title.textContent=talking.name;title.style.font='bold 23px Georgia';role.textContent=talking.role;role.style.cssText='font-size:12px;color:#7f735e';body.textContent=talking.line;friend.textContent='♡ Friendship '+points+(gained?' · +1 today':' · Already greeted today');friend.style.cssText='color:#927253;font-size:13px;margin-bottom:12px';done.textContent='See you later';done.onclick=close;panel.replaceChildren(title,role,body,friend,done);panel.hidden=false;
 };
 for(const spec of NPC_CAST){
  try{let g=await loader.loadAsync('./characters/npcs/'+spec.id+'.glb');const bounds=new T.Box3().setFromObject(g.scene),height=bounds.max.y-bounds.min.y;if(!Number.isFinite(height)||height<1)throw Error('Bad NPC scale');const root=new T.Group();root.name='NPC: '+spec.name;root.scale.setScalar(spec.height/height);root.add(g.scene);const [x,z]=spec.path[0];root.position.set(x,ground(x,z)+.018,z);root.rotation.y=Math.PI;scene.add(root);
  g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}});
  const mixer=new T.AnimationMixer(g.scene),actions=new Map(g.animations.map(c=>[c.name,mixer.clipAction(c)]));
  if(!actions.has('Idle')||!actions.has('Walking'))throw Error('Missing NPC motion');const n={...spec,root,mixer,actions,anim:null,to:1,wait:2+cast.length*1.3};action(n,'Idle');mixer.update(.001);cast.push(n);
  }catch(e){console.warn('NPC import failed',spec.id,e)}
 }
 document.body.dataset.smartNpcs=String(cast.length);
 return {get visible(){return Boolean(talking)},close,update(dt,actor,allowed){if(!actor)return;
  if(!allowed&&talking)close();near=null;let best=2.8;
  for(const n of cast){const p=n.root.position,dist=Math.hypot(p.x-actor.position.x,p.z-actor.position.z);
   if(allowed&&dist<best){best=dist;near=n}
   if(n===talking){n.root.rotation.y=Math.atan2(actor.position.x-p.x,actor.position.z-p.z)}
   else if(allowed&&dist<2.2){action(n,'Idle');n.wait=Math.max(n.wait,.7)}
   else if(n.wait>0){n.wait-=dt;action(n,'Idle')}
   else {const target=n.path[n.to],dx=target[0]-p.x,dz=target[1]-p.z,len=Math.hypot(dx,dz);if(len<.08){n.to=(n.to+1)%n.path.length;n.wait=1.6;action(n,'Idle')}else{const k=Math.min(len,dt*.93),x=p.x+dx/len*k,z=p.z+dz/len*k;if(canMove(x,z)){p.set(x,ground(x,z)+.018,z);const targetYaw=Math.atan2(dx,dz),diff=Math.atan2(Math.sin(targetYaw-n.root.rotation.y),Math.cos(targetYaw-n.root.rotation.y));n.root.rotation.y+=diff*Math.min(1,dt*6);action(n,'Walking')}else{n.to=(n.to+1)%n.path.length;n.wait=1;action(n,'Idle')}}}
   if(dist<55)n.mixer.update(dt);
  }
  button.hidden=!(near&&allowed&&!talking);if(near)button.textContent='Talk to '+near.name;
 }};
}
