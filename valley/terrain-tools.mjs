import {protectedFootprints,terrainChanged} from './terrain-model.mjs';
const TOOL_LABELS={raise:'Raise',lower:'Lower',smooth:'Smooth',flatten:'Flatten',pond:'Pond',pool:'Pool',erase:'Erase water'};
const INSTRUCTIONS={raise:'Drag a brush over unoccupied ground to raise a hill.',lower:'Drag to lower unoccupied terrain.',smooth:'Paint sharp slopes to soften them.',flatten:'Start on the desired height, then drag to level a pad.',pond:'Drag an organic pond shape. Keep a clear bank around it.',pool:'Drag a rectangle 2–9m across. Flatten the site first.',erase:'Tap a pond or pool to restore its original ground.'};
export function mountTerrainTools({T,stage,canvas,scene,camera,decorator,registry,session,view,draw,getLevel,setLevel,closeRoomTools,collectExtraProtection=()=>[],prefabFootprints=null}){
 const ui=stage.querySelector('.decor-ui'),top=ui.querySelector('.decor-top-actions'),button=document.createElement('button');button.type='button';button.id='terrain-build-tools';button.textContent='Terrain';button.setAttribute('aria-pressed','false');button.setAttribute('aria-controls','terrain-tool-panel');top.insertBefore(button,top.firstChild);
 const panel=document.createElement('section');panel.className='terrain-brush-panel';panel.id='terrain-tool-panel';panel.hidden=true;panel.innerHTML=`
 <div class="terrain-title"><strong>Terrain & water</strong><button type="button" class="terrain-close" aria-label="Close terrain tools">×</button></div>
 <div class="terrain-tools"><button data-terrain="raise">↟ Raise</button><button data-terrain="lower">↡ Lower</button><button data-terrain="smooth">≈ Smooth</button><button data-terrain="flatten">▬ Flatten</button><button data-terrain="pond">◉ Pond</button><button data-terrain="pool">▣ Pool</button><button data-terrain="erase">× Erase water</button></div>
 <div class="terrain-slider" data-option="radius"><label for="terrain-radius">Radius</label><output id="terrain-radius-value"></output><input type="range" id="terrain-radius" min=".5" max="4.5" step=".25" value="1.75"></div>
 <div class="terrain-slider" data-option="strength"><label for="terrain-strength">Strength</label><output id="terrain-strength-value"></output><input type="range" id="terrain-strength" min=".08" max=".70" step=".02" value=".30"></div>
 <div class="terrain-slider" data-option="depth"><label for="terrain-depth">Depth</label><output id="terrain-depth-value"></output><input type="range" id="terrain-depth" min=".30" max="1.30" step=".05" value=".75"></div>
 <div class="terrain-history"><button type="button" id="terrain-undo">↶ Terrain undo</button><button type="button" id="terrain-redo">↷ Terrain redo</button></div>
 <p class="terrain-rules">Leave the front path and lot edges flat. Existing furniture and foundations stay protected. Shallow pond banks are walkable; deep water and pools are blocked until swim support is added.</p>
 <p class="terrain-feedback" role="status" aria-live="polite"></p>
 <p class="terrain-save">Saved separately for this custom lot.</p>`;
 ui.append(panel);
 const style=document.createElement('style');style.textContent=`
 .terrain-brush-panel{position:absolute;right:var(--right,12px);top:var(--panel-top,68px);z-index:12;width:310px;max-width:calc(100% - 20px);max-height:calc(100dvh - 170px);overflow:auto;overscroll-behavior:contain;padding:10px;background:#fffaf0f7;border:1px solid #d8c6a0;border-radius:15px;box-shadow:0 5px 22px #263c2d42;pointer-events:auto;color:#42674b}
 .terrain-brush-panel[hidden],.terrain-slider[hidden]{display:none!important}.terrain-title{display:flex;align-items:center;justify-content:space-between}.terrain-title strong{font:700 17px Georgia;color:#426a49}.terrain-title button{min-height:34px;min-width:34px;padding:4px}.terrain-tools{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:7px 0}.terrain-tools button,.terrain-history button{font-size:12px!important;padding:6px!important;min-height:40px;white-space:normal}.terrain-tools button[aria-pressed=true]{background:#587f60!important;color:white!important}.terrain-tools button[data-terrain=erase]{grid-column:span 2}.terrain-slider{display:grid;grid-template-columns:1fr auto;gap:2px 4px;margin:5px 0;color:#4d694e;font-size:12px;font-weight:700}.terrain-slider input{grid-column:span 2;width:100%;margin:0;accent-color:#638c62;min-height:25px;touch-action:pan-x}.terrain-slider output{font:600 12px system-ui}.terrain-history{display:flex;gap:6px;margin-top:7px}.terrain-history button{flex:1}.terrain-rules{font-size:11px;line-height:1.35;color:#6d765e;margin:6px 0}.terrain-feedback{font-size:12px;min-height:26px;line-height:1.35;color:#476b4f;margin:6px 0}.terrain-feedback[data-invalid=true]{color:#af343a}.terrain-save{font-size:11px;margin:4px 0 0;color:#61896a}
 @media(max-width:650px){.terrain-brush-panel{right:9px;width:min(300px,calc(100% - 18px));padding:7px;max-height:calc(100dvh - 145px)}.terrain-tools button,.terrain-history button{min-height:36px}.terrain-title strong{font-size:15px}.terrain-rules{font-size:10px}.terrain-feedback{font-size:11px}}
 `;document.head.append(style);
 const q=s=>panel.querySelector(s),feedback=q('.terrain-feedback'),radius=q('#terrain-radius'),strength=q('#terrain-strength'),depth=q('#terrain-depth'),undo=q('#terrain-undo'),redo=q('#terrain-redo'),save=q('.terrain-save');
 const ray=new T.Raycaster(),ndc=new T.Vector2();let tool='raise',active=false,pointer=null,path=[],plan=null,frame=0,last=null;
 function protectedRects(){return protectedFootprints(registry.entries,prefabFootprints,collectExtraProtection())}
 function message(text,invalid=false){feedback.textContent=text;feedback.dataset.invalid=String(invalid)}
 function refresh(){for(const b of panel.querySelectorAll('[data-terrain]'))b.setAttribute('aria-pressed',String(b.dataset.terrain===tool));q('#terrain-radius-value').textContent=Number(radius.value).toFixed(2)+' m';q('#terrain-strength-value').textContent=Number(strength.value).toFixed(2)+' m';q('#terrain-depth-value').textContent=Number(depth.value).toFixed(2)+' m';q('[data-option=radius]').hidden=['pool','erase'].includes(tool);q('[data-option=strength]').hidden=['pond','pool','erase'].includes(tool);q('[data-option=depth]').hidden=!['pond','pool'].includes(tool);undo.disabled=!session.canUndo()||pointer!==null;redo.disabled=!session.canRedo()||pointer!==null;save.textContent=terrainChanged(session.state)?'Custom lot terrain saved on this device.':'Flat terrain · changes saved separately.'}
 function clear(){if(frame)cancelAnimationFrame(frame);frame=0;pointer=null;path=[];plan=null;last=null;view.clearPreview();refresh()}
 function close(){clear();active=false;panel.hidden=true;button.setAttribute('aria-pressed','false');canvas.style.cursor='';draw()}
 function open(){closeRoomTools?.();if(getLevel()!==0)setLevel(0);if(!decorator.activateBrush())return;active=true;panel.hidden=false;button.setAttribute('aria-pressed','true');canvas.style.cursor='crosshair';message(session.warning||INSTRUCTIONS[tool],!!session.warning);refresh();draw()}
 button.onclick=()=>active?close():open();q('.terrain-close').onclick=close;
 for(const b of panel.querySelectorAll('[data-terrain]'))b.onclick=()=>{if(pointer!==null)return;tool=b.dataset.terrain;view.clearPreview();message(INSTRUCTIONS[tool]);canvas.style.cursor='crosshair';refresh();draw()};
 for(const s of [radius,strength,depth])s.oninput=()=>{refresh();if(pointer!==null)queuePlan()};
 function point(e){const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return null;ndc.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(ndc,camera);return view.raycast(ray)}
 function cmd(){return {tool,path,radius:Number(radius.value),strength:Number(strength.value),depth:Number(depth.value)}}
 function compute(){frame=0;if(!pointer&&pointer!==0)return;plan=session.plan(cmd(),protectedRects());view.preview(plan,tool);message(plan.ok?plan.summary+' · release to save.':plan.reason,!plan.ok);draw()}
 function queuePlan(){if(!frame)frame=requestAnimationFrame(compute)}
 function capture(e){return active&&decorator.active&&e.target===canvas}
 stage.addEventListener('pointerdown',e=>{
  if(!capture(e)||e.button!==0)return;e.stopImmediatePropagation();e.preventDefault();
  if(pointer!==null)return;const p=point(e);if(!p){message('Tap inside your personal terrain lot.',true);return}
  pointer=e.pointerId;path=[{x:p.x,z:p.z}];last=path[0];canvas.setPointerCapture?.(pointer);refresh();compute()
 },true);
 stage.addEventListener('pointermove',e=>{
  if(!capture(e)||pointer!==e.pointerId)return;e.stopImmediatePropagation();e.preventDefault();const p=point(e);if(!p){message('Keep the brush inside the lot. Release outside cancels.',true);return;}
  if(tool==='pool'){path=[path[0],{x:p.x,z:p.z}];last=path.at(-1);}
  else if(tool==='erase'){path=[{x:p.x,z:p.z}];last=path[0]}
  else if(Math.hypot(p.x-last.x,p.z-last.z)>.16&&path.length<300){last={x:p.x,z:p.z};path.push(last)}
  queuePlan()
 },true);
 stage.addEventListener('pointerup',e=>{
  if(!capture(e)||pointer!==e.pointerId)return;e.stopImmediatePropagation();e.preventDefault();const p=point(e);
  if(!p){try{canvas.releasePointerCapture?.(e.pointerId)}catch{}clear();message('Stroke cancelled outside the lot.',true);draw();return;}
  if(p){if(tool==='pool')path=[path[0],{x:p.x,z:p.z}];else if(tool==='erase')path=[{x:p.x,z:p.z}];else if(Math.hypot(p.x-last.x,p.z-last.z)>.08&&path.length<300)path.push({x:p.x,z:p.z})}
  if(frame)cancelAnimationFrame(frame);frame=0;const protection=protectedRects();const proposed=session.plan(cmd(),protection),err=proposed.ok?session.commitPlan(proposed,protection):proposed.reason;
  try{canvas.releasePointerCapture?.(e.pointerId)}catch{}clear();if(err)message(err,true);else{view.update();message(proposed.summary+' Saved.')};refresh();draw()
 },true);
 stage.addEventListener('pointercancel',e=>{if(pointer!==e.pointerId)return;e.stopImmediatePropagation();e.preventDefault();clear();message('Terrain stroke cancelled.');draw()},true);
 function hist(back){if(pointer!==null)return;const err=session[back?'undo':'redo'](protectedRects());if(err)message(err,true);else{view.update();message(back?'Terrain stroke undone.':'Terrain stroke restored.')}refresh();draw()}
 undo.onclick=()=>hist(true);redo.onclick=()=>hist(false);
 ui.addEventListener('click',e=>{if(active&&e.target.closest('[data-act="catalog"],[data-act="cameraTools"],[data-act="hand"],[data-act="multi"],#room-build-tools,.decor-exit'))close()},true);
 new MutationObserver(()=>{if(active&&!decorator.active)close()}).observe(document.body,{attributes:true,attributeFilter:['data-build-mode']});
 refresh();return {close,open,syncFloor:()=>{if(getLevel()!==0&&active)close()},get active(){return active},get tool(){return tool}}
}
