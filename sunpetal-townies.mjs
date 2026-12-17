// Appearance/location swaps only: old IDs still back the story, requests, gifts and friendship.
export const TOWNIE_ROLES=Object.freeze({
  bakery:{name:'Baker',file:'Sunpetal_Baker_V1.glb',day:[-10,9.25],faceDay:[-9,6.4],via:[[-7.5,12],[-1,23],[-1,33.5]]},
  general_store:{name:'Shopkeeper',file:'Sunpetal_Shopkeeper_V1.glb',via:[[14,-13],[18,-14.5],[19,-23.5],[16,-29]]},
  cafe:{name:'Market Vendor',file:'Sunpetal_Market_Vendor_V1.glb',day:[20,17],via:[[29,24],[29,35],[14.5,35]]},
  flower_shop:{name:'Grandma',file:'Sunpetal_Grandma_V1.glb',day:[22,23]},
  craft_workshop:{name:'Librarian',file:'Sunpetal_Librarian_V1.glb',day:[-3.4,5.8],via:[[-15.5,-3.5],[-24,-5],[-29,-8.5]]},
  boutique:{name:'Fisherman',file:'Sunpetal_Fisherman_V1.glb',day:[21.6,267.2],faceDay:[24.4,261],via:[[16.5,260],[12.0,248],[6,232],[1,217],[-1,201],[-1,185],[-1,169],[-1,153],[-1,137],[-1.5,116.5],[-1.5,102],[-1,87.5],[-1,73],[-1,58.5],[-1,44],[-1,29.5],[-1.5,16],[-6,5.5],[-15.5,-9],[-16,-11.5],[-20,-15]]}
});
export const towniePhase=(shop,now)=>{const m=(now.getHours()*60+now.getMinutes())/60;return m>=23||m<6?'inside':m<shop.open||m>=shop.close?'porch':'day';};
const TOL=.08, dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]), snap=v=>Math.round(v*2)/2;
const offsets=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
const sweep=(a,b,clear)=>{
 const d=dist(a,b),n=Math.ceil(d/.28);for(let k=1;k<=n;k++){const t=k/n;if(!clear(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))return false;}return true;
};
export function safeSpot(a,clear){
 if(clear(...a))return [...a];
 let best=null,bd=Infinity;for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){const d=Math.hypot(i,j);if(d>=bd)continue;const p=[a[0]+i*.5,a[1]+j*.5];if(clear(...p)){best=p;bd=d;}}
 return best;
}
export function townieRoute(a,b,clear,via=[]){
 if(dist(a,b)<TOL)return [];
 if(sweep(a,b,clear))return [b];
 if(via.length&&[...via,b].every((p,i)=>sweep(i?via[i-1]:a,p,clear)))return [...via,b];
 const k=(x,z)=>x+','+z, start=[snap(a[0]),snap(a[1])], goal=[snap(b[0]),snap(b[1])],q=[],best=new Map();
 const add=(p,v,prev)=>{
  const id=k(...p);if((best.get(id)?.v??Infinity)<=v)return;
  const n={p,v,f:v+dist(p,goal),prev,id};best.set(id,n);
  let i=q.length;q.push(n);while(i>0){const j=(i-1)>>1;if(q[j].f<=n.f)break;q[i]=q[j];i=j;}q[i]=n;
 };
 const pop=()=>{const root=q[0],last=q.pop();if(q.length){let i=0;for(;;){const l=i*2+1;if(l>=q.length)break;const r=l+1,j=r<q.length&&q[r].f<q[l].f?r:l;if(q[j].f>=last.f)break;q[i]=q[j];i=j;}q[i]=last;}return root;};
 for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){const p=[start[0]+dx*.5,start[1]+dz*.5];if(sweep(a,p,clear))add(p,dist(a,p),null);}
 for(let i=0;q.length&&i<24000;i++){const n=pop();if(best.get(n.id)!==n)continue;
  if(dist(n.p,b)<1.35&&sweep(n.p,b,clear)){
   const pts=[b];for(let p=n;p;p=p.prev)pts.push(p.p);pts.reverse();
   const out=[];let cur=a,j=0;while(j<pts.length){let k=j;for(let p=Math.min(j+28,pts.length-1);p>j;p--)if(sweep(cur,pts[p],clear)){k=p;break;}out.push(pts[k]);cur=pts[k];j=k+1;}return out;
  }
  for(const [dx,dz] of offsets){const p=[n.p[0]+dx*.5,n.p[1]+dz*.5];if(p[0]<Math.min(a[0],b[0])-38||p[0]>Math.max(a[0],b[0])+38||p[1]<Math.min(a[1],b[1])-38||p[1]>Math.max(a[1],b[1])+38)continue;
   if(!clear(...p)||(dx&&dz&&(!clear(p[0],n.p[1])||!clear(n.p[0],p[1]))))continue;
   add(p,n.v+Math.hypot(dx,dz)*.5,n);
  }
 }
 return null; // Do not cut through walls or teleport when a route cannot be resolved.
}
function position(n){return [n.root.position.x,n.root.position.z];}
export function attachTownieSchedule(n,{shop,day,porch,door,faceDay,via=[],ground,clear,now=()=>new Date()}){
 let target=null,route=[],atHome=false, held=false,inside=false, blocked=false,planned=false,priorKey='',nextKey='',walk=false;
 const pos=n.root.position,phase=()=>towniePhase(shop,now()),baseUpdate=n.update.bind(n),baseNear=n.near.bind(n),oldHold=n.hold?.bind(n);
 const setWalk=v=>{if(v!==walk){walk=v;n.setTownieWalking?.(v);}};
 const setPos=p=>pos.set(p[0],ground(...p),p[1]);
 const enter=()=>{setPos(door);n.root.visible=false;inside=true;atHome=true;route=[];setWalk(false);};
 if(phase()==='inside')enter();
 else if(phase()==='day'&&faceDay)n.root.rotation.y=Math.atan2(faceDay[0]-pos.x,faceDay[1]-pos.z);
 n.hold=v=>{held=Boolean(v);oldHold?.(v);if(held){n.root.visible=true;setWalk(false);}else{priorKey='';if(inside)enter();}};
 n.near=(x,z)=>n.root.visible&&baseNear(x,z);
 n.update=(dt,x,z)=>{
  if(held){baseUpdate(dt,x,z);return;}
  const next=phase();if(next==='inside'&&inside)return;
  if(inside){inside=false;atHome=true;setPos(safeSpot(porch,clear)??porch);n.root.visible=true;}
  // Keep schedules based on the same local clock as shops; the sky toggle is visual-only.
  nextKey=next;
  if(nextKey!==priorKey){priorKey=nextKey;target=null;route=[];blocked=false;planned=false;}
  if(!planned){
   const want=next==='day'?day:porch,spot=safeSpot(want,clear);
   target=spot;const routeVia=next==='day'?[...via].reverse():via;
   route=spot?townieRoute(position(n),spot,clear,routeVia):null;blocked=route===null;planned=true;
   if(route&&next==='inside')route.push(door); // Last doorstep segment intentionally crosses the doorway threshold only.
  }
  const p=route?.[0];
  if(p){
   const dx=p[0]-pos.x,dz=p[1]-pos.z,L=Math.hypot(dx,dz),D=Math.min(Math.max(0,dt),.10)*1.60;setWalk(L>TOL);
   if(L<=Math.max(TOL,D)){setPos(p);route.shift();if(!route.length&&next==='inside'){enter();return;}}
   else{const X=pos.x+dx*D/L,Z=pos.z+dz*D/L;setPos([X,Z]);}
   n.face?.({x:p[0],z:p[1]});baseUpdate(dt,x,z);
  }else{setWalk(false);pos.y=ground(pos.x,pos.z);n.face?.(next==='day'&&faceDay&&Math.hypot(x-pos.x,z-pos.z)>2.4?{x:faceDay[0],z:faceDay[1]}:null);baseUpdate(dt,x,z);}
 };
 n.townieState=()=>({phase:phase(),inside,held,blocked,walking:walk,path:route?.length??0,door:[...door]});
 return n;
}
