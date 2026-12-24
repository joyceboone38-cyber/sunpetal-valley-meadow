// Shared touch movement control. Same circular thumb/dead zone as the approved
// mobile Lantern Rink, with capture isolation and explicit blocked-state reset.
export function stickVector(px,pz,r){
 const len=Math.max(r,Math.hypot(px,pz)),x=px/len,z=pz/len;
 return Math.hypot(x,z)<.11?{x:0,z:0}:{x,z};
}
export function mountMobileJoystick({stage,legacyControls,enabled=()=>true}){
 const stick=document.createElement('div'),knob=document.createElement('div');
 stick.className='sunpetal-joystick';stick.setAttribute('role','group');stick.setAttribute('aria-label','Movement joystick. Drag to walk.');
 stick.style.cssText='position:absolute;left:max(16px,calc(env(safe-area-inset-left,0px) + 12px));bottom:max(16px,calc(env(safe-area-inset-bottom,0px) + 12px));width:clamp(108px,23vw,128px);aspect-ratio:1;box-sizing:border-box;border-radius:50%;border:2px solid #fff0cacc;background:radial-gradient(circle,#52796236 0 32%,#e9e5d66b 33% 35%,#60846aa6 36% 100%);box-shadow:0 3px 14px #213f3850,inset 0 0 11px #fff7df55;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;z-index:9;display:none;pointer-events:auto;';
 const marker=document.createElement('span');marker.textContent='✦';marker.setAttribute('aria-hidden','true');marker.style.cssText='position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:24px Georgia;color:#fff5c3a0;pointer-events:none;';
 knob.className='sunpetal-joystick-knob';knob.setAttribute('aria-hidden','true');
 knob.style.cssText='position:absolute;left:50%;top:50%;width:44%;aspect-ratio:1;transform:translate(-50%,-50%);background:linear-gradient(150deg,#ffffefed,#e5d7a8da);border:2px solid #aa9256a8;border-radius:50%;box-sizing:border-box;box-shadow:0 3px 9px #344d3c85;pointer-events:none;';
 stick.append(marker,knob);stage.append(stick);
 const media=matchMedia('(pointer: coarse), (any-pointer: coarse), (max-width: 780px)');
 const legacyDisplay=legacyControls?.style.getPropertyValue('display')??'',legacyPriority=legacyControls?.style.getPropertyPriority('display')??'';
 let pointer=null,x=0,z=0,visible=false,suppressed=null;
 const allowed=()=>enabled()&&!document.hidden&&!['hudMenu','hudMap','buildMode'].some(k=>document.body.dataset[k]==='true');
 function reset(){const id=pointer;pointer=null;x=z=0;knob.style.transform='translate(-50%,-50%)';stick.dataset.active='false';if(id!==null&&stick.hasPointerCapture?.(id))try{stick.releasePointerCapture(id)}catch{}}
 function sync(){
   const mobile=media.matches;
   if(suppressed!==mobile){suppressed=mobile;if(legacyControls){if(mobile)legacyControls.style.setProperty('display','none','important');else if(legacyDisplay)legacyControls.style.setProperty('display',legacyDisplay,legacyPriority);else legacyControls.style.removeProperty('display')}}
   const show=mobile&&allowed();if(!show&&pointer!==null)reset();if(show!==visible){visible=show;stick.style.display=show?'block':'none'}
   return show;
 }
 function read(e){const b=stick.getBoundingClientRect(),r=Math.max(16,b.width*.40),p=stickVector(e.clientX-b.left-b.width*.5,e.clientY-b.top-b.height*.5,r);x=p.x;z=p.z;knob.style.transform='translate(calc(-50% + '+x*r*.75+'px),calc(-50% + '+z*r*.75+'px))';stick.dataset.active='true'}
 stick.addEventListener('pointerdown',e=>{if(pointer!==null||!sync()||e.button!==0)return;e.preventDefault();e.stopPropagation();pointer=e.pointerId;try{stick.setPointerCapture(pointer)}catch{}read(e)});
 stick.addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;e.preventDefault();e.stopPropagation();if(sync()&&pointer!==null)read(e)});
 function release(e){if(e.pointerId!==pointer)return;e.preventDefault();e.stopPropagation();reset()}
 for(const event of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(event,release);
 stick.addEventListener('contextmenu',e=>e.preventDefault());
 // Window listeners cover browsers or synthetic input that could not capture.
 window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);window.addEventListener('pagehide',reset);
 return {sample(){sync();return {x,z,active:pointer!==null}},reset,dispose(){reset();stick.remove();if(legacyControls){if(legacyDisplay)legacyControls.style.setProperty('display',legacyDisplay,legacyPriority);else legacyControls.style.removeProperty('display')}window.removeEventListener('pointerup',release);window.removeEventListener('pointercancel',release);window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);window.removeEventListener('pagehide',reset)}};
}
