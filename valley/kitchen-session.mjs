// Sunpetal's kitchen workbench. Each stage is an actual nearby interaction;
// relaxed recipes use the existing transactional economy, rush orders use practice stock.
import {RECIPE_BY_ID} from '../reef-cook-data.js';
import {installStorybookTheme,storyArt,ingredientArt} from './storybook-ui.mjs?v=storybook-1';
import {completeRecipe,planRecipe,readCookingInventory} from './cooking-gameplay.mjs?v=kitchen-1';
import {kitchenTransport,validateKitchenMessage} from './kitchen-coop.mjs?v=awards-1';
import {awardCafeRound} from './cafe-awards.mjs?v=awards-1';
import {readTravelState} from './world-travel.mjs?v=friendship-wings-1';
export const PILOT_RECIPES=Object.freeze(['tomatoSoup','berryPancakes','coralTart']);
const S=(kind,label,verb,duration)=>Object.freeze({kind,label,verb,duration});
const pantry=S('pantry','Gather ingredients','Collect ingredients',.75);
const plate=S('plate','Plate the dish','Plate',1.1);
const serve=S('serve','Serve the guest','Serve order',.85);
const sink=S('sink','Wash the dishes','Wash dishes',1.6);
const sequences=Object.freeze({
 tomatoSoup:[pantry,S('prep','Slice tomatoes and onion','Chop vegetables',2.1),S('stove','Simmer and stir the soup','Stir the pot',4.2),plate],
 berryPancakes:[pantry,S('prep','Whisk the pancake batter','Whisk batter',2.2),S('stove','Fry the first side','Fry pancakes',2.6),S('stove','Flip the pancakes','Flip pancakes',1.7),plate],
 coralTart:[pantry,S('prep','Grate carrots','Grate carrots',1.8),S('prep','Mix the cake batter','Mix batter',1.9),S('stove','Bake your cake','Bake cake',4.5),S('plate','Frost and plate the cake','Decorate cake',1.4)]
});
export const stepsFor=(id,mode)=>sequences[id]?[...sequences[id],...(mode==='cafe'?[serve,sink]:[])]:[];
const profile=()=>readTravelState().player==='taylor'?'taylor':'joy';
const num=(v)=>Number.isFinite(v)?Math.max(0,v):0;
const key='sunpetal-kitchen-rush-record-v1';
const orderList=ids=>[...ids].filter(i=>PILOT_RECIPES.includes(i));
export class KitchenRun {
 constructor(mode,ids,{seconds=120}={}){this.mode=mode==='cafe'?'cafe':'home';this.orders=orderList(ids);if(this.mode==='home')this.orders=this.orders.slice(0,1);this.index=0;this.stepIndex=0;this.timeLeft=this.mode==='cafe'?Math.max(1,num(seconds)):Infinity;this.score=0;this.served=0;this.elapsed=0;this.working=false;this.outcome=this.orders.length?'active':'cancelled';this.actions=0;}
 get id(){return this.orders[this.index]}
 get step(){return stepsFor(this.id,this.mode)[this.stepIndex]??null}
 get progress(){return this.working&&this.step?Math.min(1,this.elapsed/this.step.duration):0}
 startAction(kind){if(this.outcome!=='active'||this.working||this.step?.kind!==kind)return false;this.elapsed=0;this.working=true;return true}
 cancelAction(){this.working=false;this.elapsed=0}
 cancel(){this.cancelAction();if(this.outcome==='active')this.outcome='cancelled'}
 tick(dt,valid=true){
  if(this.outcome!=='active')return null;dt=num(dt);
  if(this.mode==='cafe'){this.timeLeft=Math.max(0,this.timeLeft-dt);if(!this.timeLeft){this.cancelAction();this.outcome='timeout';return {timeout:true}}}
  if(!this.working)return null;
  if(!valid){this.cancelAction();return {interrupted:true}}
  this.elapsed+=dt;if(this.elapsed+1e-6<this.step.duration)return null;
  const finished=this.step,id=this.id;this.cancelAction();this.actions++;
  let served=false,completedOrder=false;
  if(finished.kind==='serve'){this.served++;this.score+=100;served=true}
  this.stepIndex++;
  if(this.stepIndex>=stepsFor(id,this.mode).length){completedOrder=true;this.index++;this.stepIndex=0;if(this.index>=this.orders.length){this.outcome='complete';if(this.mode==='cafe')this.score+=Math.floor(this.timeLeft)}}
  return {finished,id,served,completedOrder,done:this.outcome==='complete'};
 }
}
export function mountKitchenSession({stage,mode='home',recipes=PILOT_RECIPES,stations=()=>[],position,space=()=>null,isWalking=()=>true,canInteract=()=>true,canStart=canInteract,onAction,onFinish,onBagChanged,region='village',storage=globalThis.localStorage,clock=()=>globalThis.performance?.now?.()??Date.now()}){
 const doc=stage.ownerDocument??document,win=doc.defaultView??window;installStorybookTheme(doc);
 const element=(tag,cls,txt='')=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e};
 const css=element('link');css.rel='stylesheet';css.href='./kitchen-session.css?v=kitchen-1';doc.head.append(css);
 const ids=orderList(recipes),start=element('button','kitchen-start',mode==='cafe'?'Café rush':'Cook a meal');start.type='button';start.dataset.kitchenMode=mode;start.hidden=true;stage.append(start);
 const menu=element('section','kitchen-picker');menu.dataset.kitchenMode=mode;menu.setAttribute('role','dialog');menu.setAttribute('aria-modal','true');menu.hidden=true;stage.append(menu);
 const card=element('div','kitchen-picker-card');menu.append(card);
 const hud=element('section','kitchen-hud');hud.dataset.kitchenMode=mode;hud.hidden=true;hud.setAttribute('aria-label','Kitchen activity');stage.append(hud);
 const top=element('div','kitchen-top'),artBox=element('div','kitchen-art'),details=element('div','kitchen-details'),title=element('strong','kitchen-title'),subtitle=element('span','kitchen-subtitle'),timer=element('span','kitchen-clock');
 details.append(title,subtitle);top.append(artBox,details,timer);
 const tools=element('div','kitchen-tools'),cancel=element('button','kitchen-exit','End cooking');cancel.type='button';tools.append(cancel);
 const instruction=element('p','kitchen-instruction');instruction.setAttribute('role','status');instruction.setAttribute('aria-live','polite');
 const crumb=element('div','kitchen-stages'),meter=element('progress','kitchen-meter');meter.max=1;meter.value=0;meter.hidden=true;
 const action=element('button','kitchen-step','Walk to station');action.type='button';action.disabled=true;
 hud.append(top,crumb,instruction,meter,action,tools);
 const result=element('section','kitchen-result');result.hidden=true;result.setAttribute('role','status');stage.append(result);
 let transport=mode==='cafe'?kitchenTransport():null,role=null,roundId=null,peerJoined=false,remoteWorker=false,invite=null,awaiting=null,lastSync=0,guestLast=0;
 let myCompleted=0,peerCompleted=0;
 let run=null,workingStation=null,workingStep=null,workingRecipe=null,chosenProfile=null,previousFocus=null,lastRender='',lastTick=null,lastRecipe='',disposed=false,homeResult=null,resultUntil=0;
 const all=()=>{try{return (typeof stations==='function'?stations():stations).filter(s=>s&&s.enabled!==false&&Number.isFinite(s.x)&&Number.isFinite(s.z))}catch{return []}};
 const inSpace=s=>s.space==null||space()==null||s.space===space();
 const range=(s,p)=>Math.hypot(p.x-s.x,p.z-s.z);
 const near=(kind=null,reach=1.33)=>{const p=position();if(!p)return null;return all().filter(s=>(!kind||s.kind===kind)&&inSpace(s)&&Math.abs((p.y??0)-(s.y??0))<.55&&range(s,p)<=Math.min(reach,Number.isFinite(s.reach)?s.reach:reach)&&s.reachable?.()!==false).sort((a,b)=>range(a,p)-range(b,p))[0]??null};
 const required=()=>['pantry','prep','stove','plate',...(mode==='cafe'?['serve','sink']:[])];
 const available=()=>required().every(k=>all().some(s=>s.kind===k&&inSpace(s)));
 const peerHere=()=>{const t=transport?.state,p=t?.partner?.pose;return t?.status==='connected'&&p?.visible&&p.region===region&&p.space===space()&&Date.now()-t.partner.seen<6000};
 const wire=m=>transport?.sendKitchen(m);
 const sync=(force=false)=>{if(!run||role!=='leader'||!peerJoined||(!force&&clock()-lastSync<160))return;lastSync=clock();wire({kind:'state',run:roundId,orders:run.orders,index:run.index,step:run.stepIndex,time:Math.ceil(run.timeLeft),score:run.score,served:run.served,working:run.working,worker:run.working?(remoteWorker?'guest':'leader'):'none',station:workingStation?.id??'',progress:run.progress})};
 const permitted=()=>isWalking()&&canInteract()&&doc.body.dataset.hudMenu!=='true'&&doc.body.dataset.hudMap!=='true';
 const startable=()=>!disposed&&!run&&isWalking()&&canStart()&&doc.body.dataset.hudMenu!=='true'&&doc.body.dataset.hudMap!=='true'&&available()&&near();
 const best=()=>{try{return Number(JSON.parse(storage?.getItem(key)??'{}')?.[chosenProfile??profile()]??0)||0}catch{return 0}};
 const record=score=>{try{const data=JSON.parse(storage?.getItem(key)??'{}');const v=chosenProfile??profile();if(score>(Number(data[v])||0)){data[v]=score;storage.setItem(key,JSON.stringify(data))}}catch{}};
 function announce(message){result.replaceChildren();result.append(element('strong','',message));result.hidden=false;resultUntil=clock()+5500;}
 function closePicker(){if(menu.hidden)return;menu.hidden=true;previousFocus?.focus?.();previousFocus=null;}
 function setRecipeArt(id){if(lastRecipe===id)return;lastRecipe=id;artBox.replaceChildren(storyArt(doc,'dish-'+id,'kitchen-dish-art'))}
 function stopAction(){const s=workingStation,step=workingStep,r=workingRecipe,remote=remoteWorker;if(!s){remoteWorker=false;return}workingStation=null;workingStep=null;workingRecipe=null;remoteWorker=false;try{s.animation?.stop?.()}catch{}if(!remote)try{onAction?.(false,step,s,r)}catch(e){console.warn('Kitchen action cleanup',e)}}
 function activateVisual(s,step,r,remote=false){workingStation=s;workingStep=step;workingRecipe=r;remoteWorker=remote;try{if(step.kind==='stove')s.animation?.start?.(r.method);if(!remote)onAction?.(true,step,s,r);return true}catch(e){console.warn('Kitchen visual action',e);stopAction();return false}}
 function end(kind,fromPeer=false,peerShared=false){const old=run;if(!old){closePicker();return}const shared=role==='guest'?peerShared:peerJoined&&myCompleted>0&&peerCompleted>0;if(role==='leader'&&peerJoined)wire({kind:'end',run:roundId,score:old.score,served:old.served,reason:kind==='cancel'?'cancel':kind,shared});else if(role==='guest'&&!fromPeer)wire({kind:'leave',run:roundId});stopAction();if(kind==='cancel')old.cancel();run=null;hud.hidden=true;lastTick=null;lastRender='';homeResult=null;
  if(mode==='cafe'){record(old.score);announce(kind==='cancel'?'Café rush ended · '+old.served+' served, '+old.score+' points.':(kind==='timeout'?'Time is up! ':'Great work! ')+old.served+'/'+old.orders.length+' orders · '+old.score+' points · Best '+best());
   if(kind!=='cancel'&&(role!=='guest'||peerShared)){const awards=awardCafeRound(chosenProfile,{id:roundId,reason:kind,served:old.served,score:old.score,together:shared},{storage});if(awards.ok&&awards.unlocked.length){result.append(element('span','kitchen-award-unlock','Award collected: '+awards.unlocked.map(x=>x.name).join(' · ')));resultUntil=clock()+8500;doc.dispatchEvent(new win.CustomEvent('sunpetal-cafe-awards-earned',{detail:{profile:chosenProfile,ids:awards.unlocked.map(x=>x.id)}}))}else if(!awards.ok)result.append(element('span','kitchen-award-unlock','Could not save this award progress on this device.'));}
  }
  else if(kind==='cancel')announce('Cooking cancelled. Your ingredients are safe.');
  chosenProfile=null;role=null;roundId=null;peerJoined=false;remoteWorker=false;invite=null;awaiting=null;myCompleted=peerCompleted=0;
 }
 function begin(id){
  if(!startable()||!ids.includes(id)){announce('Walk near a complete kitchen with pantry, prep, stove and plating stations.');return false;}
  if(mode==='home'&&!planRecipe(RECIPE_BY_ID[id],readCookingInventory()).ok){announce('You are missing ingredients. Check your cookbook.');return false}
  chosenProfile=profile();const queue=mode==='cafe'?[id,...ids.filter(i=>i!==id)]:[id];run=new KitchenRun(mode,queue);if(mode==='cafe')roundId=Date.now().toString(36)+Math.random().toString(36).slice(2,13);myCompleted=peerCompleted=0;if(mode==='cafe'&&peerHere()){role='leader';peerJoined=false;wire({kind:'invite',run:roundId,first:id})}closePicker();hud.hidden=false;result.hidden=true;lastRecipe='';lastTick=clock();lastRender='';start.hidden=true;render(true);return true;
 }
 function picker(){
  if(!startable())return false;previousFocus=doc.activeElement;card.replaceChildren();
  const head=element('div','kitchen-picker-head');head.append(element('div','kitchen-eyebrow',mode==='cafe'?'SUNPETAL CAFÉ':'SUNPETAL HOME'));head.append(element('h2','',mode==='cafe'?'Café rush':'The cozy kitchen'));const x=element('button','kitchen-picker-close','Close');x.onclick=closePicker;head.append(x);card.append(head);
  card.append(element('p','kitchen-copy',mode==='cafe'?'Serve three orders in two minutes! Gather, prep, cook, plate, serve and wash. Café practice stock is free; no personal ingredients are used.':'Walk between your fridge, prep counter, stove and plating station. Take your time. Ingredients are used only when the dish is finished.'));
  const list=element('div','kitchen-choices');
  for(const id of ids){const r=RECIPE_BY_ID[id],b=element('button','kitchen-choice');b.type='button';b.append(storyArt(doc,'dish-'+id,'kitchen-choice-art'),element('strong','',r.name));
   if(mode==='home'){const plan=planRecipe(r,readCookingInventory()),desc=element('span','kitchen-needs',plan.ok?'Ingredients ready':plan.requirements.filter(x=>x.missing).map(x=>x.label+' '+x.missing+' needed').join(' · '));b.append(desc);b.disabled=!plan.ok;}
   else b.append(element('span','kitchen-needs','Start with this order'));
   b.onclick=()=>begin(id);list.append(b);
  }card.append(list);if(mode==='cafe'){const awards=element('button','kitchen-awards-button','View the Chef’s Cabinet');awards.onclick=()=>{closePicker();doc.dispatchEvent(new win.CustomEvent('sunpetal-open-cafe-awards'))};card.append(awards)}menu.hidden=false;start.hidden=true;x.focus();return true;
 }
 function render(force=false){if(!run)return;const step=run.step,r=RECIPE_BY_ID[run.id],s=near(step?.kind),possible=all().filter(t=>t.kind===step?.kind&&inSpace(t)),nearest=position()?possible.sort((a,b)=>range(a,position())-range(b,position()))[0]:null;
  const direction=nearest&&position()?Math.round(range(nearest,position())*10)/10:null;
  const msg=run.working?(remoteWorker?'Your friend: ':'')+step.label+'…':s?'Ready at '+s.label:nearest?'Walk to '+nearest.label+(direction!==null?' · '+direction+' m':''):'No accessible '+step.kind+' station on this floor.';
  const status=mode==='cafe'?('Order '+(run.index+1)+'/'+run.orders.length+' · '+run.score+' pts'+(peerJoined?' · Together':'')):'Step '+(run.stepIndex+1)+'/'+stepsFor(run.id,mode).length+' · No timer';
  const sig=[run.id,run.stepIndex,msg,run.working,status,s?.id].join('|');setRecipeArt(run.id);
  if(force||lastRender!==sig){lastRender=sig;title.textContent=r.name;subtitle.textContent=status;instruction.textContent=msg;action.textContent=run.working?step.verb+'…':s?step.verb:'Walk to station';action.disabled=run.working||!s;crumb.replaceChildren();for(let i=0;i<stepsFor(run.id,mode).length;i++){const q=stepsFor(run.id,mode)[i],dot=element('span',i<run.stepIndex?'done':i===run.stepIndex?'current':'',i<run.stepIndex?'✓':q.kind==='pantry'?'Pick':q.kind==='prep'?'Prep':q.kind==='stove'?'Cook':q.kind==='plate'?'Plate':q.kind==='serve'?'Serve':'Wash');crumb.append(dot)}}
  timer.hidden=mode!=='cafe';if(mode==='cafe'){const left=Math.ceil(run.timeLeft);timer.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');timer.dataset.urgent=String(left<21)}
  meter.hidden=!run.working;meter.value=run.progress;
 }
 function perform(){if(!run||run.working||!permitted())return;const step=run.step,s=near(step?.kind);if(!s)return;
  if(role==='guest'){if(!wire({kind:'request',run:roundId,index:run.index,step:run.stepIndex,station:s.id}))announce('Your friend is no longer connected.');return}
  if(!run.startAction(s.kind))return;if(!activateVisual(s,step,RECIPE_BY_ID[run.id])){run.cancelAction();announce('Station is blocked. Try approaching it again.')}sync(true);render(true);
 }
 function finishHome(id){const res=completeRecipe(id,{profile:chosenProfile});if(res.ok){try{onBagChanged?.(res.bag)}catch{}win.dispatchEvent(new win.CustomEvent('sunpetal-economy-changed',{detail:{bag:res.bag}}));doc.dispatchEvent(new win.CustomEvent('sunpetal-gameplay',{detail:{action:'cook',item:id,count:1,region}}));try{onFinish?.(RECIPE_BY_ID[id],res)}catch(e){console.warn(e)}announce(RECIPE_BY_ID[id].name+' plated and added to your bag. '+(res.mastery.starUp?res.mastery.stars+'-star mastery!':res.mastery.mastered?'Four-star mastery.':('+'+res.mastery.gainedXP+' recipe XP')));}else announce(res.reason);}
 function receive(raw){const m=validateKitchenMessage(raw);if(!m||!peerHere()||disposed)return;
  if(m.kind==='invite'&&!run&&!awaiting&&isWalking()&&available()){invite={id:m.run,first:m.first,expires:clock()+18000};closePicker();return}
  if(m.kind==='join'&&role==='leader'&&run&&m.run===roundId){peerJoined=true;sync(true);return}
  if(m.kind==='leave'&&role==='leader'&&run&&m.run===roundId){if(remoteWorker){stopAction();run.cancelAction()}peerJoined=false;return}
  if(m.kind==='state'&&(role==='guest'&&m.run===roundId||awaiting?.id===m.run)){
    if(!run){role='guest';roundId=m.run;peerJoined=true;chosenProfile=profile();run=new KitchenRun('cafe',m.orders);lastRecipe='';hud.hidden=false;result.hidden=true;awaiting=null;start.hidden=true}
    guestLast=clock();const same=run.id===m.orders[m.index]&&run.stepIndex===m.step&&m.working&&workingStation?.id===m.station&&remoteWorker===(m.worker!=='guest');
    if(!same)stopAction();run.orders=m.orders;run.index=m.index;run.stepIndex=m.step;run.timeLeft=m.time;run.served=m.served;run.score=m.score;run.working=m.working;run.elapsed=m.working?(run.step?.duration||1)*m.progress:0;
    if(!run.step){end('cancel',true);return}
    if(m.working&&!same){const station=all().find(s=>s.id===m.station&&s.kind===run.step.kind);if(station&&!activateVisual(station,run.step,RECIPE_BY_ID[run.id],m.worker!=='guest')&&m.worker==='guest'){end('cancel');return}}
    render(true);return
  }
  if(m.kind==='end'&&role==='guest'&&run&&m.run===roundId){run.score=m.score;run.served=m.served;end(m.reason,true,m.shared===true);return}
  if(m.kind==='request'&&role==='leader'&&peerJoined&&run&&m.run===roundId&&m.index===run.index&&m.step===run.stepIndex&&!run.working){
    const p=transport.state.partner.pose,step=run.step,s=all().find(s=>s.id===m.station&&s.kind===step.kind&&inSpace(s)&&Math.abs((p.y??0)-(s.y??0))<.7&&range(s,p)<=Math.min(1.45,Number.isFinite(s.reach)?s.reach+.22:1.45));
    if(s&&run.startAction(s.kind)){if(!activateVisual(s,step,RECIPE_BY_ID[run.id],true))run.cancelAction();sync(true);render(true)}
  }
 }
 const unsub=transport?.subscribeKitchen(receive);
 function join(){if(!invite||!peerHere())return;awaiting={id:invite.id,expires:clock()+6500};wire({kind:'join',run:invite.id});invite=null;start.hidden=true;announce('Joining your friend’s café rush…')}
 function update(dt=0){
  if(disposed)return;
  if(!result.hidden&&clock()>=resultUntil)result.hidden=true;
  if(!run){if(!menu.hidden&&(!isWalking()||!available()))closePicker();if(awaiting&&clock()>awaiting.expires){awaiting=null;announce('That rush is no longer available. Start a new round.')}if(invite&&(!peerHere()||clock()>invite.expires))invite=null;start.textContent=invite?'Join friend’s rush':mode==='cafe'?'Café rush':'Cook a meal';start.hidden=!!awaiting||!(menu.hidden&&(invite?isWalking()&&available():startable()));return}
  if(chosenProfile!==profile()||!isWalking()){end('cancel');return}
  if(role==='guest'){if(!peerHere()||clock()-guestLast>6500){end('cancel',true);announce('Friend disconnected. You can start a solo café rush.');return}try{workingStation?.animation?.update?.(Math.min(.15,num(dt)))}catch{}render();return}
  if(role==='leader'&&peerJoined&&!peerHere()){peerJoined=false;if(remoteWorker){stopAction();run.cancelAction()}}

  // Use wall-clock time for the café clock, including background/tab suspension; 
  // cap only station work so tab suspension never auto-finishes a dish.
  const now=clock(),wall=Math.max(0,(now-(lastTick??now))/1000);lastTick=now;
  const workDt=Math.min(.20,num(dt));if(mode==='cafe'&&wall>workDt){const skip=wall-workDt;run.timeLeft=Math.max(0,run.timeLeft-skip)}
  const s=workingStation,p=remoteWorker?transport?.state?.partner?.pose:position(),cur=s?all().find(t=>t.id===s.id):null,ok=!s||((remoteWorker?peerHere():permitted())&&p&&cur&&inSpace(cur)&&Math.abs((p.y??0)-(cur.y??0))<.65&&range(cur,p)<=Math.min(1.45,Number.isFinite(cur.reach)?cur.reach+.22:1.45)&&(remoteWorker||cur.reachable?.()!==false));
  if(s)try{s.animation?.update?.(Math.min(.15,num(dt)))}catch{}
  const event=run.tick(workDt,ok);
  if(event?.timeout){end('timeout');return}
  if(event){const wasRemote=remoteWorker;stopAction();if(event.interrupted){announce('Action interrupted. You can try again.');render(true);return}
    if(mode==='cafe'&&event.finished){if(wasRemote)peerCompleted++;else myCompleted++}
    if(event.completedOrder&&mode==='home'){const id=event.id;run=null;hud.hidden=true;lastTick=null;lastRender='';finishHome(id);chosenProfile=null;return}
    if(event.served&&mode==='cafe'){try{onFinish?.(RECIPE_BY_ID[event.id],{ok:true,practice:true,score:run.score})}catch{}}
    if(event.done){end('complete');return}
    sync(true);
  }
  sync();render();
 }
 start.onclick=()=>invite?join():picker();action.onclick=perform;cancel.onclick=()=>end('cancel');
 const keyboard=e=>{if(e.key==='Escape'&&(!menu.hidden||run)){e.preventDefault();if(!menu.hidden)closePicker();else end('cancel')}};
 win.addEventListener('keydown',keyboard);
 return {update,open(id){return id?begin(id):picker()},close(){closePicker();if(run)end('cancel')},get visible(){return !menu.hidden},get active(){return !!run},get working(){return !!run?.working&&!remoteWorker},get state(){return run},dispose(){if(disposed)return;this.close();disposed=true;unsub?.();[start,menu,hud,result,css].forEach(e=>e.remove());win.removeEventListener('keydown',keyboard)}};
}
