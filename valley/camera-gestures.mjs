// Camera-only input. Touch gestures begin on the scene canvas, so the joystick,
// dialogs and build controls keep their own independent pointer ownership.
export function avatarZoomMin(fov,aspect,height=1.31,width=1.12){
 const tan=Math.tan(fov*Math.PI/360);
 return Math.max(2.25,1.23*height/(2*tan),1.18*width/(2*tan*Math.max(.34,aspect)));
}
export function wheelZoomFactor(delta,mode=0){
 const pixels=delta*(mode===1?16:mode===2?300:1);
 return Math.exp(Math.max(-1.05,Math.min(1.05,pixels*.00135)));
}
export function createSmoothZoom({read,write,limits,redraw=()=>{},schedule=requestAnimationFrame,cancel=cancelAnimationFrame,enabled=()=>true}){
 let target=null,last=null,frame=0;
 const clamp=v=>{const [lo,hi]=limits();return Math.max(lo,Math.min(hi,v))};
 function reset(){if(frame)cancel(frame);frame=0;target=last=null}
 function tick(){frame=0;if(!enabled()||target===null){reset();return}const current=read();
   // A mode switch, preset or build camera may have changed the distance.
   if(!Number.isFinite(current)||Math.abs(current-last)>.002){reset();return}
   target=clamp(target);const gap=target-current,next=Math.abs(gap)<.028?target:current+gap*.38;
   write(next);last=next;redraw();if(next===target)reset();else frame=schedule(tick)
 }
 function scale(factor){if(!enabled()||!Number.isFinite(factor)||factor<=0)return;const current=read();if(!Number.isFinite(current))return;
   if(target===null||Math.abs(current-last)>.002){reset();target=current}
   target=clamp(target*factor);last=current;if(!frame)frame=schedule(tick)
 }
 return {scale,reset,get target(){return target}}
}
export function bindCameraGestures(canvas,{enabled=()=>true,orbit=()=>{},zoom=()=>{},tap=()=>{},onReset=()=>{}}={}){
 const points=new Map();let pinch=null,multiple=false,origin=null,moved=false,disposed=false;
 canvas.style.touchAction='none';
 function release(id){if(canvas.hasPointerCapture?.(id))try{canvas.releasePointerCapture(id)}catch{}}
 function reset(){const ids=[...points.keys()];points.clear();pinch=origin=null;multiple=moved=false;for(const id of ids)release(id);onReset()}
 function enabledNow(){if(disposed||!enabled()){if(points.size)reset();return false}return true}
 function distance(){const [a,b]=[...points.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0}
 function down(e){
   if(!enabledNow()||e.button!==0||points.has(e.pointerId))return;e.preventDefault();
   const p={x:e.clientX,y:e.clientY};if(!points.size){origin=p;multiple=moved=false}
   points.set(e.pointerId,p);try{canvas.setPointerCapture(e.pointerId)}catch{}
   if(points.size>=2){multiple=moved=true;pinch=distance()}
 }
 function move(e){
   if(!enabledNow()||!points.has(e.pointerId))return;e.preventDefault();
   const previous=points.get(e.pointerId),p={x:e.clientX,y:e.clientY};points.set(e.pointerId,p);
   if(points.size>=2){const d=distance();if(pinch>5&&d>5)zoom(pinch/d);pinch=d;return}
   const dx=p.x-previous.x,dy=p.y-previous.y;
   if(!multiple&&origin&&Math.hypot(p.x-origin.x,p.y-origin.y)>=5)moved=true;
   if(dx||dy)orbit(dx,dy);
 }
 function end(e,mayTap){
   if(!points.has(e.pointerId))return;const can=enabledNow();if(!can)return;e.preventDefault();
   const isTap=mayTap&&points.size===1&&!multiple&&!moved&&origin&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)<5;
   points.delete(e.pointerId);release(e.pointerId);
   if(!points.size){pinch=origin=null;multiple=moved=false;if(isTap)tap(e)}
   else {pinch=points.size>=2?distance():null;multiple=moved=true}
 }
 function up(e){end(e,true)}
 function cancelled(e){end(e,false)}
 function wheel(e){if(!enabledNow())return;e.preventDefault();zoom(wheelZoomFactor(e.deltaY,e.deltaMode))}
 const handlers={pointerdown:down,pointermove:move,pointerup:up,pointercancel:cancelled,lostpointercapture:cancelled,wheel};
 for(const [type,fn] of Object.entries(handlers))canvas.addEventListener(type,fn,{passive:false});
 window.addEventListener('blur',reset);window.addEventListener('pagehide',reset);
 return {reset,dispose(){if(disposed)return;disposed=true;reset();for(const [type,fn] of Object.entries(handlers))canvas.removeEventListener(type,fn);window.removeEventListener('blur',reset);window.removeEventListener('pagehide',reset)}}
}
