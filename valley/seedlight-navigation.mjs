// Seedlight never moves the player or writes quests. All destinations are supplied by the live scene.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const point=p=>({x:p.x,z:p.z});
export function clearGuideLeg(a,b,walk){
 if(!finite(a)||!finite(b))return false;
 const count=Math.max(1,Math.ceil(dist(a,b)/.24));let prev=a;
 for(let i=1;i<=count;i++){const q={x:a.x+(b.x-a.x)*i/count,z:a.z+(b.z-a.z)*i/count};if(!walk(q.x,q.z,prev.x,prev.z))return false;prev=q}
 return true;
}
// Stand within the actual interact radius, not on the mesh, water, tree or doorway.
export function approachPoint(center,from,walk,reach=1.6){
 if(!finite(center)||!finite(from))return null;
 if(dist(center,from)<=reach&&walk(from.x,from.z,from.x,from.z))return point(from);
 const angle=Math.atan2(from.z-center.z,from.x-center.x);
 const candidates=[];for(const r of [reach*.84,reach*.54,reach*.24,0])for(let n=0;n<(r?12:1);n++){
  const a=angle+n*Math.PI/6,c={x:center.x+Math.cos(a)*r,z:center.z+Math.sin(a)*r};if(walk(c.x,c.z,c.x,c.z))candidates.push(c)
 }
 return candidates.sort((a,b)=>dist(a,from)-dist(b,from))[0]||null;
}
function heapPush(h,v){let i=h.length;h.push(v);while(i){const p=(i-1)>>1;if(h[p].f<=v.f)break;h[i]=h[p];i=p}h[i]=v}
function heapPop(h){const first=h[0],v=h.pop();if(h.length){let i=0;while(i*2+1<h.length){let j=i*2+1;if(j+1<h.length&&h[j+1].f<h[j].f)j++;if(h[j].f>=v.f)break;h[i]=h[j];i=j}h[i]=v}return first}
// Bounded real collision-aware A*: direct routes are cheap; blocked paths use a
// coarse local lattice. The returned route can be partial, but never crosses a wall.
export function guideRoute(start,goal,walk,{budget=1300,step=dist(start,goal)>24?1.05:.65}={}){
 if(!finite(start)||!finite(goal))return [];
 if(dist(start,goal)<.12)return [point(start)];
 if(clearGuideLeg(start,goal,walk))return [point(start),point(goal)];
 const nodes=new Map(),queue=[],dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 const root={...point(start),i:0,j:0,g:0,f:dist(start,goal),parent:null};nodes.set('0,0',root);heapPush(queue,root);
 let best=root,end=null,expanded=0;
 while(queue.length&&expanded<budget){
  const a=heapPop(queue),key=a.i+','+a.j;if(nodes.get(key)!==a||a.closed)continue;a.closed=true;expanded++;
  if(dist(a,goal)<dist(best,goal))best=a;
  if(dist(a,goal)<2.5&&clearGuideLeg(a,goal,walk)){end={...point(goal),parent:a};break}
  for(const [di,dj] of dirs){const i=a.i+di,j=a.j+dj,k=i+','+j,x=start.x+i*step,z=start.z+j*step,g=a.g+Math.hypot(di,dj)*step,old=nodes.get(k);
   if(old&&old.g<=g)continue;const b={x,z,i,j,g,parent:a};if(!clearGuideLeg(a,b,walk))continue;
   b.f=g+dist(b,goal)*1.24;nodes.set(k,b);heapPush(queue,b)
  }
 }
 if(!end&&dist(best,goal)>=dist(start,goal)-.35)return [];
 const route=[];for(let n=end||best;n;n=n.parent)route.push(point(n));route.reverse();
 // Smooth corners only if the real player collision predicate permits the shortcut.
 const smooth=[route[0]];for(let i=0;i<route.length-1;){let j=route.length-1;while(j>i+1&&!clearGuideLeg(route[i],route[j],walk))j--;smooth.push(route[j]);i=j}
 return smooth;
}
export function guidePointAlong(route,meters){
 if(!route?.length)return null;let remaining=Math.max(0,meters);
 for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],d=dist(a,b);if(remaining<=d&&d>0)return {x:a.x+(b.x-a.x)*remaining/d,z:a.z+(b.z-a.z)*remaining/d};remaining-=d}
 return point(route.at(-1));
}
export function resolveGuideGoal({quest,finale,region,actor,gate,regionName,points}){
 const make=(key,label,arrive,p,reach=1.6)=>({key,label,arrive,point:finite(p)?point(p):null,reach});
 const travel=(to,what)=>make('travel:'+to,region==='village'?'Waygate · '+regionName(to):'Return to Sunpetal Village',region==='village'?'Travel to '+regionName(to)+' for '+what+'.':to==='village'?'Travel through the gate to Sunpetal Village.':'Return through the gate, then travel to '+regionName(to)+'.',gate,1.0);
 const to=(dest,what,build)=>dest!==region?travel(dest,what):build();
 if(finale==='ready')return to('village','the Everlasting Bloom',()=>make('finale','Restore the Everlasting Bloom','Awaken the Everlasting Bloom!',points.bloom,1.5));
 if(!quest)return null;
 const q=quest;
 if(q.stage==='available'||q.stage==='return')return to(q.npcRegion,q.npcName,()=>make('npc:'+q.npc,'Meet '+q.npcName,q.stage==='return'?'Finish the request with '+q.npcName+'.':'Talk to '+q.npcName+' to begin the quest.',points.npc(q.npc),2.2));
 if(q.stage==='clue')return to(q.clueRegion,q.relic,()=>make('relic:'+q.id,'Search for '+q.relic,'Look for the glow and discover '+q.relic+'.',points.relic(q.id),.25));
 if(q.stage==='relic')return to('village',q.relic,()=>make('gate:'+q.id,'Awaken '+q.destinationName,'Use the waygate to awaken '+q.destinationName+'.',gate,1.0));
 if(q.stage!=='accepted')return null;
 const missing=q.objectives.filter(o=>(q.progress[o.id]||0)<o.count);
 const o=missing.find(o=>[].concat(o.region).includes(region))||missing[0];if(!o)return null;
 const dest=[].concat(o.region).includes(region)?region:[].concat(o.region)[0];
 return to(dest,o.label.toLowerCase(),()=>{
  const key=q.id+':'+o.id;
  if(o.action==='home')return make(key,'Your personal home','Walk inside your home.',points.home,1.0);
  if(o.action==='gather'){const p=points.find(o.items);return make(key,p?'Gather '+p.label:o.label,p?'Gather '+p.label+' here.':'Explore for '+o.label.toLowerCase()+'.',p?.point,p?.reach??1.6)}
  if(o.action==='cook'){const p=points.cook;return make(key,p?.label||o.label,p?.hint||'Use the cooking station to make a meal.',p?.point,p?.reach??1.2)}
  if(['plant','water','harvest'].includes(o.action)){const p=points.farm(o.action);return make(key,p?.label||o.label,p?.hint||o.label+'.',p?.point,p?.reach??.8)}
  return make(key,o.label,o.label+'.',null)
 });
}
export function guideStatus(goal,actor,walk,options={}){
 if(!goal)return {mode:'companion',label:'Explore together',route:[]};
 if(!goal.point)return {mode:'waiting',label:goal.label,hint:goal.arrive,route:[]};
 const target=approachPoint(goal.point,actor,walk,goal.reach);
 if(target&&dist(actor,target)<.16)return {mode:'arrived',label:goal.label,hint:goal.arrive,route:[]};
 let routeTarget=target;if(target&&options.maxDistance&&dist(actor,target)>options.maxDistance){const t=options.maxDistance/dist(actor,target);routeTarget={x:actor.x+(target.x-actor.x)*t,z:actor.z+(target.z-actor.z)*t}}
 const route=routeTarget?guideRoute(actor,routeTarget,walk,{budget:options.budget??1300}):[];
 return {mode:route.length>1?'leading':'waiting',label:goal.label,hint:route.length>1?'Follow my golden trail.':goal.arrive,route,target};
}
