// Resolve seats from live furniture geometry, including moved and restored catalog roots.
export const isSeat=e=>/chair|bench|sofa|stool|loveseat|settee|ottoman|couch/i.test([e.raw,e.name,e.asset?.label].join(' '))&&!/table.?set|work.?bench|chair.?lift|chair.?cushion/i.test(e.raw);
function visible(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return !!o.parent}
export function measureSeats(T,root,e){
 if(!visible(root))return [];
 root.updateWorldMatrix(true,true);
 const authored=[];root.traverse(n=>{if(/^Anchor_Picnic_Bench_Seat_\d+$/i.test(n.name)){const f=new T.Vector3(0,0,1).applyQuaternion(n.getWorldQuaternion(new T.Quaternion()));f.y=0;f.normalize();authored.push({id:e.id+':'+n.name,contact:n.getWorldPosition(new T.Vector3()),forward:f,side:new T.Vector3(f.z,0,-f.x),yaw:Math.atan2(f.x,f.z),entry:e,root})}});if(authored.length)return authored;
 const yaw=e.current.yaw,o=root.getWorldPosition(new T.Vector3()),c=Math.cos(yaw),s=Math.sin(yaw);
 const inv=new T.Matrix4().makeRotationY(-yaw).multiply(new T.Matrix4().makeTranslation(-o.x,-o.y,-o.z)),b=new T.Box3(),tmp=new T.Box3(),mat=new T.Matrix4();
 root.traverse(n=>{if(!n.isMesh||!n.geometry||!visible(n))return;if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();b.union(tmp.copy(n.geometry.boundingBox).applyMatrix4(mat.multiplyMatrices(inv,n.matrixWorld)))});
 if(b.isEmpty())return [];
 const w=b.max.x-b.min.x,d=b.max.z-b.min.z,h=b.max.y-b.min.y,m=b.getCenter(new T.Vector3());
 if(Math.min(w,d)<.25||h<.22||w>5||d>5)return [];
 const point=(u,v,y)=>new T.Vector3(o.x+u*c+v*s,o.y+y,o.z-u*s+v*c),ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),nm=new T.Matrix3();
 function top(u,v){ray.set(point(u,v,b.max.y+.09),down);ray.far=h+.18;const hit=ray.intersectObject(root,true).find(a=>visible(a.object));if(!hit)return null;return {y:hit.point.y-o.y-b.min.y,flat:hit.face?.normal.clone().applyNormalMatrix(nm.getNormalMatrix(hit.object.matrixWorld)).y>.55}}
 const tall=(a,z)=>{let score=0;for(const t of [-.18,0,.18])for(const f of [.30,.39,.46]){const p=top(m.x+(a?a*f*w:t*w),m.z+(z?z*f*d:t*d));if(p&&p.y>h*.68)score+=p.y/h}return score};
 const dirs=[[0,1],[0,-1],[1,0],[-1,0]].map(([a,z])=>({a,z,v:tall(a,z)})).sort((a,b)=>b.v-a.v);
 const stool=/stool|ottoman/i.test(e.raw+' '+e.name),picnic=/parkbench|Picnic_Bench_SeatFit/i.test(e.raw);
 let back=picnic?{a:0,z:-1}:dirs[0];if(stool||back.v<1)back={a:0,z:-1};
 const du=-back.a,dv=-back.z,su=dv,sv=-du,wide=back.a?d:w,deep=back.a?w:d;
 const long=/bench|sofa|loveseat|settee|couch/i.test(e.raw+' '+e.name),count=long?Math.max(1,Math.min(3,Math.floor(wide/.62))):1,seats=[];
 for(let i=0;i<count;i++){const lateral=(i-(count-1)/2)*Math.min(.68,wide/count),candidates=[];
  for(const along of [.02,.12,.22,-.08,-.18])for(const shift of [0,-.055,.055]){
   const u=m.x+su*(lateral+shift)+du*deep*along,v=m.z+sv*(lateral+shift)+dv*deep*along,p=top(u,v);
   if(p?.flat&&p.y>=.22&&p.y<=1.1&&(stool||p.y<=h*.76))candidates.push({u,v,y:p.y,score:Math.abs(along-.08)+Math.abs(shift)*2});
  }
  if(!candidates.length)continue;candidates.sort((a,b)=>a.score-b.score);const q=candidates[0],contact=point(q.u,q.v,b.min.y+q.y),forward=new T.Vector3(du*c+dv*s,0,-du*s+dv*c);
  seats.push({id:e.id+':'+i,contact,forward,side:new T.Vector3(forward.z,0,-forward.x),yaw:Math.atan2(forward.x,forward.z),entry:e,root});
 }return seats;
}
export function seatApproach(seat,p,canStand,ground){
 const {contact,forward,side,entry}=seat,spots=[],radius=Math.max(.42,entry.r??.4);
 for(const [dir,k] of [[forward,1],[side,1],[side,-1]])for(const n of [.52,.72,.91,1.12,1.35,1.65,1.92,2.25,2.6]){
  if(n>Math.max(1.35,radius+.75))continue;const q=contact.clone().addScaledVector(dir,k*n);q.y=ground(q.x,q.z);
  if(Math.abs(contact.y-q.y)>.99||contact.y-q.y<.12||!canStand(q.x,q.z,p.x,p.z))continue;
  const dist=Math.hypot(q.x-p.x,q.z-p.z);if(dist>.91)continue;
  let ok=true,px=p.x,pz=p.z;for(let j=1,m=Math.max(1,Math.ceil(dist/.09));j<=m;j++){const x=p.x+(q.x-p.x)*j/m,z=p.z+(q.z-p.z)*j/m;if(!canStand(x,z,px,pz)){ok=false;break}px=x;pz=z}if(ok)spots.push({q,dist});
 }return spots.sort((a,b)=>a.dist-b.dist)[0]??null;
}
function idle(actor,av,p,rot){actor.position.copy(p);actor.quaternion.copy(rot);av.mixer.stopAllAction();const clip=av.clips.get('Idle');if(clip)av.mixer.clipAction(clip).reset().play();av.mixer.update(0);actor.updateMatrixWorld(true)}
export function sitOnSeat(T,actor,av,seat,ground){
 const name=av.outfitSit==='dress'&&av.clips.has('Sit_Cross_Legged')?'Sit_Cross_Legged':'Chair_Sit_Idle_F',clip=av.clips.get(name);if(!clip)return null;
 const prior=actor.position.clone(),rot=actor.quaternion.clone();actor.position.set(0,0,0);actor.rotation.set(0,seat.yaw,0);av.mixer.stopAllAction();
 const a=av.mixer.clipAction(clip).reset().play();a.time=Math.min(.65,clip.duration*.22);a.paused=true;av.mixer.update(0);actor.updateMatrixWorld(true);
 const hips=actor.getObjectByName('Hips');if(!hips){idle(actor,av,prior,rot);return null}
 const hip=hips.getWorldPosition(new T.Vector3());actor.position.copy(seat.contact).sub(hip);actor.position.y+=.108;actor.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(av.pivot,true),floor=ground(seat.stand.x,seat.stand.z);
 if(!Number.isFinite(b.min.y)||b.min.y<floor-.13||b.max.y>seat.contact.y+1.65){idle(actor,av,prior,rot);return null}
 return {...seat,pose:name,returnPos:prior,returnRot:rot};
}
export function mountWorldSeating({T,stage,registry,actor,getAvatar,enabled,scope=()=> 'outdoors',exclude=()=>false,ground,canStand,stopMotion=()=>{},redraw=()=>{},notify=()=>{},peer=()=>null,onPosition=()=>{},doc=document}){
 const overlay=doc.createElement('div');overlay.className='world-seat-action';overlay.hidden=true;
 overlay.style.cssText='position:absolute;z-index:19;right:12px;bottom:calc(max(12px,env(safe-area-inset-bottom)) + 180px);max-width:54%;pointer-events:auto';
 const button=doc.createElement('button');button.type='button';button.style.cssText='min-height:44px;max-width:100%;padding:10px 14px;border:1px solid #d4ba83;border-radius:14px;background:#527c5b;color:#fffdf1;font:700 13px system-ui;box-shadow:0 3px 12px #263e2d44;touch-action:manipulation';overlay.append(button);stage.append(overlay);
 let active=null,available=null,last=-Infinity,cache=new WeakMap(),closed=false;
 function nearest(only=null){const a=actor();if(!a||!enabled())return null;const pos=a.position,region=scope();let best=null;
  for(const root of registry.roots){const e=registry.rootMap.get(root);if(!e||only&&root!==only||exclude(e,root)||e.scope!==region||!isSeat(e)||!visible(root)||Math.hypot(pos.x-e.current.x,pos.z-e.current.z)>Math.max(3.2,e.r+1.9))continue;
   const t=e.current,key=[t.x,t.z,t.yaw,t.offset,root.position.y].join('|');let v=cache.get(root);if(v?.key!==key){v={key,seats:measureSeats(T,root,e)};cache.set(root,v)}
   for(const seat of v.seats){const r=peer();if(r&&['Chair_Sit_Idle_F','Sit_Cross_Legged'].includes(r.pose)&&Math.hypot(r.x-seat.contact.x,r.z-seat.contact.z)<.39)continue;const spot=seatApproach(seat,pos,canStand,ground);if(spot&&(!best||spot.dist<best.dist))best={...seat,stand:spot.q,dist:spot.dist}}
  }return best;
 }
 function refresh(now=performance.now(),force=false){if(closed)return;if(active){overlay.hidden=false;button.textContent='Stand up';return}if(!enabled()){available=null;overlay.hidden=true;return}if(!force&&now-last<210)return;last=now;available=nearest();overlay.hidden=!available;if(available)button.textContent='Sit · '+available.entry.name}
 function stand(){if(!active)return true;const a=actor(),av=getAvatar();if(!a||!av)return false;const p=[active.returnPos,active.stand].find(q=>canStand(q.x,q.z,q.x,q.z));if(!p){notify('Clear a little space to stand up.');return false}idle(a,av,p.clone().setY(ground(p.x,p.z)),active.returnRot);active=null;onPosition();refresh(performance.now(),true);redraw();return true}
 function act(only=null){if(active)return stand();const s=nearest(only),a=actor(),av=getAvatar();if(!s||!a||!av)return false;stopMotion();active=sitOnSeat(T,a,av,s,ground);if(!active){notify('This seat is too small or low for this outfit.');return false}onPosition();refresh(performance.now(),true);redraw();return true}
 button.onclick=()=>act();const key=e=>{if(e.repeat||e.target?.closest?.('input,textarea,select,button,[contenteditable=true]'))return;if((e.key.toLowerCase()==='e'&&(active||available&&enabled()))||(e.key==='Escape'&&active)){if(act()){e.preventDefault();e.stopImmediatePropagation()}}};globalThis.addEventListener?.('keydown',key,true);
 function tap(ray){if(active||!enabled())return false;const a=actor(),roots=registry.roots.filter(root=>{const e=registry.rootMap.get(root);return e&&isSeat(e)&&!exclude(e,root)&&e.scope===scope()&&visible(root)&&Math.hypot(a.position.x-e.current.x,a.position.z-e.current.z)<Math.max(3.2,e.r+1.9)});const hit=ray.intersectObjects(roots,true)[0];if(!hit)return false;let root=hit.object;while(root&&!roots.includes(root))root=root.parent;return root?act(root):false}
 return {refresh,act,stand,tap,get active(){return !!active},get pose(){return active?.pose??null},get safePosition(){return active?{x:active.returnPos.x,y:active.returnPos.y,z:active.returnPos.z,yaw:Math.atan2(2*(active.returnRot.w*active.returnRot.y),1-2*active.returnRot.y**2)}:null},dispose(){stand();closed=true;globalThis.removeEventListener?.('keydown',key,true);overlay.remove()}};
}
