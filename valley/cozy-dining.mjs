import {DINING_KEY,MENU_IDS,DRINK_IDS,MODEL_IDS,diningOwned,purchaseDiningServing,validDiningPose,validateDiningMessage} from './cozy-dining-core.mjs?v=dining-1';
import {prepareDiningMotion} from './dining-motion.mjs?v=dining-1';
import {createHomeFoodInventory} from './blueprints/home-interactions.mjs?v=dining-1';
import {CATALOG} from './town-shop-catalog.mjs';
import {RECIPE_BY_ID} from '../reef-cook-data.js';
import {storyArt} from './storybook-ui.mjs?v=storybook-1';
const menu=MENU_IDS.map(id=>[...(CATALOG.cafe??[]),...(CATALOG.bakery??[])].find(i=>i.id===id&&i.type==='dishes')??(id==='tomatoSoup'?{id,name:'Tomato soup',type:'dishes',price:80}:null)).filter(Boolean);
const title=id=>menu.find(i=>i.id===id)?.name??RECIPE_BY_ID[id]?.name??'Homemade meal';
const transport=()=>{try{return parent!==window?parent.sunpetalCoopShell?.transport:null}catch{return null}};
const token=()=>globalThis.crypto?.randomUUID?.()??('meal-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12));

export function chairContact(T,chair){
 if(!chair?.parent||!chair.visible)return null;chair.updateWorldMatrix(true,true);
 const root=chair.children[0]??chair,b=new T.Box3().setFromObject(root),center=b.getCenter(new T.Vector3());
 const dy=b.max.y-b.min.y,q=new T.Raycaster();let best=null;
 for(const [dx,dz] of [[0,0],[0,.035],[0,-.035],[.035,0],[-.035,0]]){
  const p=new T.Vector3(center.x+dx,b.max.y+.08,center.z+dz);q.set(p,new T.Vector3(0,-1,0));q.far=dy+.1;
  const hit=q.intersectObject(root,true).find(h=>h.point.y>b.min.y+dy*.26&&h.point.y<b.min.y+dy*.78);
  if(hit){best=hit.point.clone();break;}
 }return best;
}
export function tableContact(T,table,seat){
 if(!table?.parent||!table.visible||!seat)return null;table.updateWorldMatrix(true,true);
 const root=table.children[0]??table,b=new T.Box3().setFromObject(root),c=b.getCenter(new T.Vector3()),dir=seat.clone().sub(c);dir.y=0;if(dir.length()<.3||dir.length()>1.45)return null;dir.normalize();const r=Math.min(b.max.x-b.min.x,b.max.z-b.min.z)*.28;
 const q=new T.Vector3(c.x+dir.x*r,b.max.y+.08,c.z+dir.z*r),ray=new T.Raycaster(q,new T.Vector3(0,-1,0),0,.22);return ray.intersectObject(root,true)[0]?.point?.clone()??null
}
export function availableSeat(T,row,i,walkable,position,peer){
 if(peer?.table===row.id&&peer.seat===i)return null;
 const chair=row.chairs[i],contact=chairContact(T,chair),table=tableContact(T,row.table,contact);if(!contact||!table)return null;
 // Reachable from actual open floor; never teleport through a wall/furniture.
 const b=new T.Box3().setFromObject(chair.children[0]??chair),d=new T.Vector3(table.x-contact.x,0,table.z-contact.z).normalize();
 const yaw=Math.atan2(d.x,d.z),side=new T.Vector3(d.z,0,-d.x);
 const approaches=[...[-1,1].flatMap(sign=>[.46,.60,.75].map(n=>contact.clone().addScaledVector(side,n*sign))),contact.clone().addScaledVector(d,-.67)]
 .filter(q=>walkable(q.x,q.z)).sort((a,b)=>Math.hypot(a.x-position.x,a.z-position.z)-Math.hypot(b.x-position.x,b.z-position.z));
 const stand=approaches.find(q=>Math.hypot(q.x-position.x,q.z-position.z)<.82);
 if(!stand)return null;return {row,i,chair,contact,table,stand,yaw,distance:Math.hypot(stand.x-position.x,stand.z-position.z)};
}
function seatPose(T,actor,avatar,seat){
 const name=avatar.outfitSit==='dress'&&avatar.clips.has('Sit_Cross_Legged')?'Sit_Cross_Legged':'Chair_Sit_Idle_F';
 const clip=avatar.clips.get(name);if(!clip)return null;
 const returnPos=actor.position.clone(),returnRot=actor.quaternion.clone();
 actor.position.set(0,0,0);actor.rotation.set(0,seat.yaw,0);avatar.mixer.stopAllAction();
 const a=avatar.mixer.clipAction(clip).reset().play();a.time=Math.min(.65,clip.duration*.22);a.paused=true;avatar.mixer.update(0);actor.updateMatrixWorld(true);
 const hip=actor.getObjectByName('Hips')?.getWorldPosition(new T.Vector3());if(!hip){actor.position.copy(returnPos);actor.quaternion.copy(returnRot);avatar.mixer.stopAllAction();avatar.mixer.clipAction(avatar.clips.get('Idle')).play();return null;}
 actor.position.copy(seat.contact).sub(hip);actor.position.y+=.108;actor.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(avatar.pivot,true);
 if(bounds.min.y<.085||bounds.max.y>2.1){actor.position.copy(returnPos);actor.quaternion.copy(returnRot);avatar.mixer.stopAllAction();avatar.mixer.clipAction(avatar.clips.get('Idle')).play();return null;}
 return {...seat,returnPos,returnRot,pose:name,position:actor.position.clone()};
}
function mealFallback(T,id){
 const g=new T.Group(),mat=c=>new T.MeshStandardMaterial({color:c,roughness:.75});
 const m=(geo,color,x,y,z)=>{const o=new T.Mesh(geo,mat(color));o.position.set(x,y,z);g.add(o);return o};
 if(DRINK_IDS.has(id)){m(new T.CylinderGeometry(.061,.045,.12,20),'#e4d4b6',0,.06,0);m(new T.CylinderGeometry(.054,.054,.003,20),id==='hotCocoa'?'#79462e':'#bd8855',0,.12,0);m(new T.TorusGeometry(.044,.009,8,18),'#e4d4b6',.062,.07,0);}
 else {m(new T.CylinderGeometry(.14,.12,.022,24),'#f5e4d0',0,.012,0);m(new T.SphereGeometry(.085,16,10),'#cc9660',0,.047,0).scale.set(1,.45,.8);}
 return g;
}
export function makeDiningVisual(T,loader,id){
 const g=mealFallback(T,id),initial=[...g.children];g.name='Dining serving '+id;
 // Use the user's own floral cup and bowl for an actual liquid serving.
 const soup=/Soup$|Chowder$|Bisque$/.test(id),drink=DRINK_IDS.has(id);
 if(soup||drink){
  const name=soup?'Blossom_Serving_Bowl':'Blossom_Cup_Saucer';
  loader.loadAsync('./dining-assets/'+name+'.glb?v=dining-1').then(({scene})=>{
   if(!g.parent){disposeVisual(scene);return;}
   const size=soup?.91:.77;scene.scale.setScalar(size);
   const fluid=new T.Mesh(new T.CylinderGeometry(soup?.080:.046,soup?.080:.046,.002,28),new T.MeshStandardMaterial({color:soup?(id==='tomatoSoup'?'#c96e43':'#b9955e'):id==='hotCocoa'||id==='pepperminCocoa'?'#76513b':id==='mintBerryTea'?'#b45d71':'#d6a162',roughness:.4}));
   fluid.position.set(drink?-.018:0,soup?.113:.094,0);for(const o of initial){o.removeFromParent();o.geometry.dispose();o.material.dispose()}g.add(scene,fluid);
  }).catch(()=>{});return g;
 }
 if(MODEL_IDS.has(id))loader.loadAsync('./dining-assets/'+id+'.glb?v=dining-1').then(({scene})=>{
  if(!g.parent){disposeVisual(scene);return;}scene.updateMatrixWorld(true);let b=new T.Box3().setFromObject(scene),s=b.getSize(new T.Vector3()),max=Math.max(s.x,s.z);
  if(!Number.isFinite(max)||max<.001)return;scene.scale.multiplyScalar((DRINK_IDS.has(id)?.16:.27)/max);scene.updateMatrixWorld(true);b=new T.Box3().setFromObject(scene);
  scene.position.add(new T.Vector3(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2));
  for(const o of initial){o.removeFromParent();o.geometry.dispose();o.material.dispose()}g.add(scene);
 }).catch(()=>{});
 return g
}
// The three separated Supavoxel pieces are the user's existing floral tableware.
function addTableware(T,loader,g,name){
 loader.loadAsync('./dining-assets/'+name+'.glb?v=dining-1').then(({scene})=>{
  if(!g.parent){disposeVisual(scene);return;}scene.updateMatrixWorld(true);const b=new T.Box3().setFromObject(scene),size=b.getSize(new T.Vector3());
  if(!Number.isFinite(size.x)||size.x<.001)return;
  scene.name=name;g.add(scene);
 }).catch(()=>{});
}
const disposeVisual=g=>{if(!g)return;g.removeFromParent();g.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m?.dispose()}})};
export function mountCozyDining({T,stage,scene,loader,actor,getAvatar,rows,walkable,enabled,read,save,redraw=()=>{},stopMotion=()=>{},notify=()=>{},storage=localStorage,getTransport=transport}){
 const doc=stage.ownerDocument,notifyEconomy=()=>doc.defaultView.dispatchEvent(new doc.defaultView.Event('sunpetal-economy-changed')),food=createHomeFoodInventory({read,save,recipeById:RECIPE_BY_ID,storage});
 const overlay=doc.createElement('section');overlay.className='cozy-dining';overlay.hidden=true;stage.append(overlay);
 const panel=doc.createElement('section');panel.className='cozy-dining-panel';panel.hidden=true;panel.innerHTML='<div class="cozy-dining-card" role="dialog" aria-modal="true" aria-label="Café menu"><div class="head"><h2>✿ The café table</h2><button data-close>Close</button></div><p data-note></p><div data-rows></div></div>';doc.body.append(panel);
 const note=panel.querySelector('[data-note]'),list=panel.querySelector('[data-rows]');let active=null,serving=null,offer=null,peerVisual=null,peerKey='',visual=null,hand=null,offerTray=null,eat=null,lastSig='',pending=null,responded=new Map(),disposed=false,unsubscribe=null,refreshElapsed=.25;
 const remote=()=>{const p=getTransport()?.state.partner;return getTransport()?.state.status==='connected'&&p?.pose?.visible&&p.pose.space==='cafe'&&Date.now()-p.seen<6000?validDiningPose(p.pose.dining):null};
 function peerAtTable(){const p=remote();return p&&active&&p.table===active.row.id&&p.seat!==active.i?p:null;}
 function removeVisual(){disposeVisual(visual);visual=null;disposeVisual(hand);hand=null;}
 function setServing(entry){serving=entry;removeVisual();if(entry&&active){visual=makeDiningVisual(T,loader,entry.id);visual.position.copy(active.table).add(new T.Vector3(0,.003,0));scene.add(visual)}}
 function updateOfferTray(){disposeVisual(offerTray);offerTray=null;if(!active||!offer||serving)return;offerTray=new T.Group();offerTray.name='Shared serving tray';offerTray.position.copy(active.table);scene.add(offerTray);addTableware(T,loader,offerTray,'Blossom_Serving_Tray');}
 function close(){panel.hidden=true;list.replaceChildren();lastSig=''}
 function renderMenu(kind){if(!active||eat)return;panel.hidden=false;note.textContent=kind==='order'?'Order a real serving using your shells. Anything you do not finish stays in your bag.':kind==='offer'?'Offer one serving to your friend. It leaves your bag only if they accept.':'Choose a meal you already own. No charge.';list.replaceChildren();
  const items=kind==='order'?menu:diningOwned(read,storage,RECIPE_BY_ID).filter(i=>kind!=='offer'||!serving||i.key!==serving.key||i.source!==serving.source||i.qty>1);
  for(const item of items){
   const r=doc.createElement('div');r.className='row';r.append(storyArt(doc,'dish-'+item.id,'storybook-stock-art'));const label=doc.createElement('span');label.textContent=(item.name??title(item.id))+(kind==='order'?'':' · ×'+item.qty);const b=doc.createElement('button');b.textContent=kind==='order'?item.price+' shells':kind==='offer'?'Offer':'Serve';r.append(label,b);list.append(r);
   b.onclick=()=>{if(!active||eat)return;if(kind==='order'){const result=purchaseDiningServing(storage,item);if(!result.ok){note.textContent=result.reason;return}setServing(result.entry);updateOfferTray();notifyEconomy();notify(title(item.id)+' is ready!');}
   else if(kind==='offer'){if(!peerAtTable())return;offer={id:item.id,key:item.key,source:item.source,token:token()};updateOfferTray();notify('Serving offered to your friend.');}
   else {setServing({id:item.id,key:item.key,source:item.source});updateOfferTray();}
   close();renderOverlay();redraw();};
  }
  if(!items.length)note.textContent='Your bag has no prepared meals. Cook something or order from the café.';
 }
 panel.querySelector('[data-close]').onclick=close;panel.addEventListener('click',e=>{if(e.target===panel)close()});panel.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')close()});panel.addEventListener('keyup',e=>e.stopPropagation());
 function guests(){const p=remote(),pos=actor.position;return rows().flatMap(row=>row.chairs.map((_,i)=>availableSeat(T,row,i,walkable,pos,p)).filter(Boolean)).sort((a,b)=>a.distance-b.distance);}
 function sit(){if(!enabled()||active)return false;const seat=guests()[0],avatar=getAvatar();if(!seat||!avatar)return false;stopMotion();const result=seatPose(T,actor,avatar,seat);if(!result){notify('This outfit needs more room at that chair.');return false;}active=result;lastSig='';renderOverlay();redraw();return true}
 function stand(force=false){if(!active)return true;if(eat&&!force)return false;const p=active.returnPos,stand=active.stand;const dest=[p,stand].find(v=>walkable(v.x,v.z));if(!dest&&!force){notify('No clear space to stand.');return false;}const avatar=getAvatar();actor.position.copy(dest??p);actor.position.y=.165;actor.quaternion.copy(active.returnRot);avatar?.mixer.stopAllAction();avatar?.mixer.clipAction(avatar.clips.get('Idle')).reset().play();active=null;serving=offer=eat=pending=null;disposeVisual(offerTray);offerTray=null;removeVisual();close();lastSig='';renderOverlay();redraw();return true}
 function startTaste(id,entry,shared=false){
  if(!active||eat||!id)return false;const avatar=getAvatar();if(!avatar)return false;
  const clipName=DRINK_IDS.has(id)?'Dining_Sip':'Dining_Bite',clip=avatar.clips.get(clipName);
  if(!clip){notify('The seated animation is unavailable for this outfit.');return false;}
  if(!shared&&(!entry||!food.removeExact(entry))){notify('That serving is no longer in your bag.');setServing(null);return false;}
  if(!shared)notifyEconomy();const a=avatar.mixer.clipAction(clip);avatar.mixer.stopAllAction();a.reset().setLoop(T.LoopOnce,1).play();a.clampWhenFinished=true;
  eat={id,clip:clipName,duration:clip.duration,elapsed:0,shared};
  if(!serving||shared)setServing({id,key:'',source:'shared'});
  disposeVisual(hand);hand=DRINK_IDS.has(id)?mealFallback(T,id):new T.Group();if(!DRINK_IDS.has(id)){const bite=new T.Mesh(new T.SphereGeometry(.024,10,8),new T.MeshStandardMaterial({color:'#d7a56c'}));bite.position.set(0,.018,0);hand.add(bite);}
  hand.name=DRINK_IDS.has(id)?'Held teacup':'Small bite';hand.visible=false;scene.add(hand);renderOverlay();redraw();return true
 }
 function receive(raw){const m=validateDiningMessage(raw),p=peerAtTable();if(!m||!p||!active||m.table!==active.row.id||m.seat!==p.seat)return;
  if(m.type==='taste'){
   const prior=responded.get(m.token);if(prior){getTransport()?.sendDining?.(prior);return}
   if(!offer||m.token!==offer.token||m.dish!==offer.id||eat)return;
   const ok=food.removeExact(offer);const result={type:'result',table:m.table,seat:active.i,dish:m.dish,token:m.token,ok};responded.set(m.token,result);if(responded.size>30)responded.delete(responded.keys().next().value);
   if(ok){offer=null;updateOfferTray();notifyEconomy();notify('Your friend accepted your serving.');}
   getTransport()?.sendDining?.(result);renderOverlay();
  }else if(m.type==='result'&&pending?.token===m.token&&m.dish===pending.dish){pending=null;if(m.ok){if(!startTaste(m.dish,null,true))notify('Your friend shared '+title(m.dish)+'.');}else notify('The shared serving is unavailable.');renderOverlay();}
 }
 function askTaste(p){if(!p?.offered||!p.token||eat||pending||serving||!getAvatar()?.clips.has(DRINK_IDS.has(p.offered)?'Dining_Sip':'Dining_Bite'))return;const msg={type:'taste',table:active.row.id,seat:active.i,dish:p.offered,token:p.token};pending={...msg,sent:Date.now()};if(!getTransport()?.sendDining?.(msg))pending=null;renderOverlay();}
 function renderOverlay(){if(disposed)return;const available=!active&&enabled()?guests()[0]:null,p=peerAtTable(),sig=JSON.stringify([active?.row.id,active?.i,available?.row.id,available?.i,serving?.id,offer?.id,eat?.id,!!p,p?.offered,p?.token,!!pending]);if(sig===lastSig)return;lastSig=sig;overlay.replaceChildren();overlay.hidden=!(active||available);if(overlay.hidden)return;
  const cap=doc.createElement('div');cap.className='dining-caption';cap.textContent=active?(eat?'Enjoying '+title(eat.id):p?'A table for two ✿':'A quiet café moment ✿'):'A seat at the café';overlay.append(cap);
  const b=(label,fn,primary=false)=>{const n=doc.createElement('button');n.textContent=label;if(primary)n.className='primary';n.onclick=fn;overlay.append(n);};
  if(!active){b('Sit at the table',sit,true);return;}
  if(eat)return;
  if(serving)b((DRINK_IDS.has(serving.id)?'Drink ':'Eat ')+title(serving.id),()=>startTaste(serving.id,serving),true);
  if(!serving){b('Order a meal',()=>renderMenu('order'),true);b('Set out my food',()=>renderMenu('bag'));}
  if(serving)b('Put food away',()=>{setServing(null);updateOfferTray();renderOverlay();redraw()});
  if(p&&!offer)b('Offer food to friend',()=>renderMenu('offer'));
  if(offer)b('Cancel offered serving',()=>{offer=null;updateOfferTray();renderOverlay()});
  if(p?.offered&&!serving&&!pending)b('Enjoy '+title(p.offered)+' from friend',()=>askTaste(p),true);
  if(pending)b('Waiting for your friend…',()=>{if(Date.now()-pending.sent>4500){pending=null;renderOverlay()}});
  b('Stand up',()=>stand());
 }
 function tick(dt){if(disposed)return;const t=getTransport();if(!unsubscribe&&t?.subscribeDining)unsubscribe=t.subscribeDining(receive);
  if(active&&(!active.chair.parent||!active.chair.visible))stand(true);
  const occupied=remote();if(active&&occupied?.table===active.row.id&&occupied.seat===active.i&&read().player==='taylor'){stand(true);notify('Joy is using that chair. Choose the other one.');}
  const p=remote(),r=p&&rows().find(row=>row.id===p.table),key=p?.dish&&r?p.table+':'+p.seat+':'+p.dish:'';
  if(key!==peerKey){disposeVisual(peerVisual);peerVisual=null;peerKey=key;if(key){const spot=tableContact(T,r.table,chairContact(T,r.chairs[p.seat]));if(spot){peerVisual=makeDiningVisual(T,loader,p.dish);peerVisual.position.copy(spot).add(new T.Vector3(0,.003,0));scene.add(peerVisual)}}}
  if(eat){eat.elapsed+=dt;const av=getAvatar(),f=eat.elapsed/eat.duration;if(hand){const bone=actor.getObjectByName('RightHand');if(bone){bone.getWorldPosition(hand.position);hand.position.y+=.035;hand.visible=f>.13&&f<.87;hand.rotation.set(0,actor.rotation.y,0);}if(visual)visual.visible=!hand.visible||!DRINK_IDS.has(eat.id);}
   if(f>=1){eat=null;setServing(null);const clip=av.clips.get(active.pose),a=av.mixer.clipAction(clip).reset();av.mixer.stopAllAction();a.play();a.time=Math.min(.65,clip.duration*.22);a.paused=true;av.mixer.update(0);notify('Lovely! Take your time.');lastSig='';}}
  if(pending&&Date.now()-pending.sent>6000){pending=null;lastSig='';}
  refreshElapsed+=dt;if(refreshElapsed>.20){refreshElapsed=0;renderOverlay();}
 }
 function pose(){return active?{table:active.row.id,seat:active.i,dish:serving?.id??null,offered:offer?.id??null,token:offer?.token??null,eating:!!eat}:null}
 return {tick,sit,stand,close,get active(){return !!active},get safePosition(){return active?{x:active.returnPos.x,y:active.returnPos.y,z:active.returnPos.z,yaw:Math.atan2(2*(active.returnRot.w*active.returnRot.y),1-2*active.returnRot.y**2)}:null},get visible(){return !panel.hidden},get pose(){return eat?.clip??active?.pose??null},get data(){return pose()},dispose(){stand(true);disposed=true;unsubscribe?.();overlay.remove();panel.remove();disposeVisual(peerVisual);}}
}
