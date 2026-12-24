// Walking-only gathering and fishing persistence. Item totals remain in the
// connected valley's existing bag; only renewable resource timers are stored here.
export const RESOURCE_KEY='sunpetal-region-resource-cooldowns-v1';
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const finite=(v,otherwise=0)=>Number.isFinite(v)?v:otherwise;
const profileOk=p=>p==='joy'||p==='taylor';
export function uniqueFinds(nodes){const seen=new Set();return nodes.filter(n=>{if(!n?.id||!Number.isFinite(n.x)||!Number.isFinite(n.z)||seen.has(n.id))return false;seen.add(n.id);return true})}
export function gatherCooldown(spec){return spec.night?5*60_000:spec.verb==='Catch'?75_000:150_000;}
export function gatherReach(node,spec){return node.type==='waterlily'?2.5:Math.max(1.6,Math.min(2.25,finite(spec?.r,.5)+.85));}
export function canGather(node,spec,actor,night){return !!(node&&spec&&actor&&(!spec.night||night)&&(!spec.day||!night)&&Math.hypot(actor.x-node.x,actor.z-node.z)<=gatherReach(node,spec));}
export function createResourceCooldowns({region,profile,storage=globalThis.localStorage,now=()=>Date.now()}){
 if(!profileOk(profile))profile='joy';const key=profile+':'+region;
 let cache={nodes:{},docks:{}};
 function load(){try{const all=obj(JSON.parse(storage?.getItem(RESOURCE_KEY)||'{}')),row=obj(all[key]);cache={nodes:obj(row.nodes),docks:obj(row.docks)};return all}catch{return {}}}
 load();
 function write(all){all[key]=cache;try{storage?.setItem(RESOURCE_KEY,JSON.stringify(all));return true}catch{return false}}
 function ready(node){return finite(cache.nodes[node.id])<=now()}
 function dockReady(name){return finite(cache.docks[name]?.until)<=now()}
 function peekFish(name,queue,night){if(!queue?.length||!dockReady(name))return null;const r=obj(cache.docks[name]);if(name==='Evening koi pond'&&night&&finite(r.rareUntil)<=now())return 'goldkoi';return queue[(Math.max(0,Math.floor(finite(r.index)))%queue.length)]??null}
 return {ready,dockReady,peekFish,refresh:()=>{load()},take(node,spec,position,night,grant){
   const all=load();if(!canGather(node,spec,position,night)||!ready(node))return null;
   cache.nodes[node.id]=now()+gatherCooldown(spec);if(!write(all))return null;
   const count=Math.max(1,Math.floor(spec.count||1));if(grant(node.type,count)===false){delete cache.nodes[node.id];write(all);return null}return {item:node.type,count};
  },catchFish(name,queue,night,grant){
   const all=load(),type=peekFish(name,queue,night);if(!type)return null;const old=obj(cache.docks[name]),row={...old,until:now()+18_000};
   if(type==='goldkoi')row.rareUntil=now()+6*60_000;else row.index=(Math.max(0,Math.floor(finite(old.index)))+1)%queue.length;
   cache.docks[name]=row;if(!write(all))return null;if(grant(type,1)===false){cache.docks[name]=old;write(all);return null}return {item:type,count:1};
  }};
}
// The same dimensions as the already-authored deck meshes. For rotated beach
// piers interpolate in local pier space, not world X/Z approximations.
export function fishingDeckTop(d,x,z,ground){
 if(d.pier){const p=d.pier,dx=x-p.x,dz=z-p.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw),u=(dx*c-dz*s)/p.sx,v=(dx*s+dz*c)/p.sz;
  if(v>1.4||v< -4.35||Math.abs(u)>(v< -2.57?1.07:v<0?.83:.72))return null;
  const h=v>=0?.045+(.65-.045)*(1-Math.min(1,v/1.4)):.65;return p.base+h*p.sy;
 }
 if(Math.abs(x-d.x)>.85&&!(Math.abs(z-d.end)<.6&&Math.abs(x-d.x)<1.1))return null;
 if(z<Math.min(d.start,d.end)-.56||z>Math.max(d.start,d.end)+.56)return null;
 const t=Math.max(0,Math.min(1,(z-d.start)/(d.end-d.start))),dy=ground(d.x,d.start)+.065,deckY=Math.max(.04,dy-.06);return dy+(deckY-dy)*Math.min(1,t*3)+.06;
}
export function fishingSpot(d,actor,ground){
 if(!actor)return false;const top=fishingDeckTop(d,actor.x,actor.z,ground);if(top===null||Math.abs((actor.y??top)-top)>.65)return false;
 return Math.hypot(actor.x-d.x,actor.z-d.end)<=1.85;
}
export function nearestActivity({nodes,docks,actor,specs,night,state,ground}){
 if(!actor)return null;let best=null;
 for(const n of nodes){const s=specs[n.type];if(!n.ripe||!state.ready(n)||!canGather(n,s,actor,night))continue;const distance=Math.hypot(actor.x-n.x,actor.z-n.z);if(!best||distance<best.distance)best={kind:'find',node:n,spec:s,distance}}
 for(const d of docks){if(!fishingSpot(d,actor,ground))continue;const distance=Math.hypot(actor.x-d.x,actor.z-d.end);if(!best||distance<best.distance)best={kind:'fish',dock:d,distance};}
 return best;
}
