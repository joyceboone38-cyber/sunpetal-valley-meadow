// Common free build view; deliberately independent of avatar/world play movement.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function buildCameraSnapshot({target,angle,elev,distance}){return{target:[target.x,target.y,target.z],angle,elev,distance}}
export function cameraPanDelta({dx,dy,distance,elev,angle,fov=42,height}){const k=2*distance*Math.tan(fov*Math.PI/360)/Math.max(1,height),c=Math.cos(angle),s=Math.sin(angle),depth=k/Math.max(.42,Math.sin(elev));return {x:-dx*k*c-dy*depth*s,z:dx*k*s-dy*depth*c}}
export function fitBuildDistance({bounds,angle,elev,fov=42,aspect=1,padding=1.25}){const [lo,hi]=bounds,w=(hi[0]-lo[0])/2,h=(hi[1]-lo[1])/2,d=(hi[2]-lo[2])/2,c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle)),vertical=(w*s+d*c)*Math.sin(elev)+h*Math.cos(elev),horizontal=w*c+d*s,t=Math.tan(fov*Math.PI/360);return padding*Math.max(vertical/t,horizontal/(t*Math.max(.28,aspect)))+Math.max(0,h*Math.sin(elev)+(w*s+d*c)*Math.cos(elev))*.45}
export function createBuildCameraRig({read,write,draw,viewport,fov=42,limits=()=>({x:[-20,20],z:[-20,20],distance:[3,55]}),schedule=fn=>globalThis.requestAnimationFrame(fn),cancel=id=>globalThis.cancelAnimationFrame(id)}){
 let overhead=null,frame=0,revision=0;
 function stop(){revision++;if(frame)cancel(frame);frame=0}
 function apply(q,render=true){const l=limits(),p=q.target;const current=read();const next={target:{x:clamp(p?.x??current.target.x,...l.x),y:Number.isFinite(p?.y)?p.y:current.target.y,z:clamp(p?.z??current.target.z,...l.z)},angle:Number.isFinite(q.angle)?q.angle:current.angle,elev:clamp(q.elev??current.elev,.33,1.555),distance:clamp(q.distance??current.distance,...l.distance)};write(next);if(render)draw();return next}
 function snapshot(){return {...buildCameraSnapshot(read()),overhead:overhead?.elev??null}}
 function restore(s,render=true){if(!s)return false;stop();overhead=Number.isFinite(s.overhead)?{elev:s.overhead}:null;apply({...s,target:{x:s.target[0],y:s.target[1],z:s.target[2]}},render);return true}
 function orbit(dx,dy){stop();const s=read();if(dy)overhead=null;apply({...s,angle:s.angle-dx*.0075,elev:s.elev+dy*.006})}
 function pan(dx,dy){stop();const s=read(),v=cameraPanDelta({...s,dx,dy,fov,height:viewport().height});apply({...s,target:{x:s.target.x+v.x,y:s.target.y,z:s.target.z+v.z}})}
 function zoom(f){if(!Number.isFinite(f)||f<=0)return;stop();const s=read();apply({...s,distance:s.distance*clamp(f,.65,1.55)})}
 function top(on){stop();const s=read();if(on){if(s.elev<1.5)overhead={elev:s.elev};apply({...s,elev:1.555})}else{apply({...s,elev:overhead?.elev??.93});overhead=null}}
 function fit(bounds,{elev=.93,angle=.72,y=null,padding=1.23,render=true}={}){stop();overhead=null;const [lo,hi]=bounds,v=viewport(),target={x:(lo[0]+hi[0])/2,y:y??(lo[1]+hi[1])/2,z:(lo[2]+hi[2])/2};apply({target,angle,elev,distance:fitBuildDistance({bounds,angle,elev,fov,aspect:v.width/Math.max(1,v.height),padding})},render)}
 function focus(target,{render=true}={}){stop();const s=read();apply({...s,target:{x:target.x??s.target.x,y:target.y??s.target.y,z:target.z??s.target.z}},render)}
 // Vertical floor focus eases only Y. It never changes angle, zoom, or a player's item.
 function floor(y,{smooth=true}={}){stop();const start=read().target.y;if(!smooth||Math.abs(start-y)<.01){focus({y});return}const rev=revision;let tick=0;function step(){if(revision!==rev)return;const t=Math.min(1,++tick/10),s=read();apply({...s,target:{x:s.target.x,y:start+(y-start)*(1-(1-t)**3),z:s.target.z}});if(t<1)frame=schedule(step);else frame=0}frame=schedule(step)}
 return{snapshot,restore,orbit,pan,zoom,top,fit,focus,floor,stop,isTop:()=>read().elev>=1.5};
}
// Explicit pointer-session arbitration. A pinch consumes all remaining contacts;
// single-finger dragging never resumes until every finger is lifted.
export function createBuildGestureState(){const points=new Map();let multi=false,previous=null;const measure=()=>{const [a,b]=[...points.values()];return a&&b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}:null};return{down(id,x,y){if(points.has(id))return 'ignored';points.set(id,{x,y});if(points.size>1){multi=true;previous=measure();return 'pinch'}return 'single'},move(id,x,y){if(!points.has(id))return null;const p=points.get(id);points.set(id,{x,y});if(multi){const n=measure(),old=previous;previous=n;if(!n||!old)return {kind:'consumed'};return{kind:'pinch',dx:n.x-old.x,dy:n.y-old.y,zoom:n.d>5&&old.d>5?old.d/n.d:1}}return {kind:'single',dx:x-p.x,dy:y-p.y}},end(id){const consumed=multi;points.delete(id);if(!points.size){multi=false;previous=null}else previous=measure();return consumed},reset(){points.clear();multi=false;previous=null},get count(){return points.size}}}
