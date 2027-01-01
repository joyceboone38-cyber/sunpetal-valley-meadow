import {ensureReadyBlueprint} from './ready-blueprints.mjs?v=interior-buy-1';
import {BlueprintCatalog} from './blueprints/blueprint-runtime.mjs?v=interior-buy-1';
import {mountBlueprintLot} from './blueprint-lot-exteriors.mjs?v=life-1';
import {splitLotDressing} from './authored-lot-decor.mjs?v=actual-edit-1';
// Player-owned home placement in the village. Existing NPC and shop buildings remain fixed.
import {HOMES,loadPlayerHomeChoices,createPlayerHomeExteriorFactory} from './player-home-exteriors.mjs?v=actual-edit-1';
import {homeLotPlayer,readyHomesURL,homeBuildURL,homeLotName} from './home-navigation.mjs?v=interior-buy-1';
import {readyPrefabRecord} from './home-selection.mjs?v=unified-homes-1';
import {workshopRecords,mountWorkshopLayout,insideLotRect} from './player-workshop-lots.mjs?v=build-v4';
export const PLAYER_HOME_LOTS=Object.freeze([
 {player:'joy',name:'Joy’s home lot',x:-16,z:-62,w:25,d:24},
 {player:'tay',name:'Taylor’s home lot',x:16,z:-62,w:25,d:24}
]);
export const PLAYER_HOME_BOUNDARY=-74;
export function houseRectangles(q,x,z){
 const rects=[{x,z,hx:q.w/2+.15,hz:q.d/2+.16}];
 if(q.form==='gothic')rects.push({x:x+q.w/2+2.1,z,hx:2.35,hz:1.55},{x:x+q.w/2+4.5,z,hx:2.7,hz:2.7});
 if(q.form==='green')rects.push({x:x+q.w/2+1.6,z,hx:1.65,hz:q.d*.39+.08});
 if(q.form==='tudor')rects.push({x:x-q.w*.27,z:z+q.d/2,hx:1.13,hz:1.13});
 if(q.form==='berry')rects.push({x:x+q.w*.29,z:z+q.d/2,hx:1.32,hz:1.32});
 if(q.form==='victorian')rects.push({x,z:z+q.d/2+1.1,hx:q.w/2+1.1,hz:.7});
 return rects;
}
export function selectedResidenceLayout(lot,q){
 // Use full-size houses; irregular glass wings are offset to center them on the lot.
 const extra=q.form==='gothic'?7.2:q.form==='green'?4.4:0;
 const x=lot.x-extra/2,z=lot.z-1.6;
 let entryZ=z+q.d/2+(q.form==='victorian'?2.30:q.form==='stone'?1.32:1.85);
 return {lot,q,x,z,entry:{x,z:entryZ},rects:houseRectangles(q,x,z)};
}
export function insideResidenceObstacle(residences,x,z,r=.2){return residences.some(h=>h.rects.some(b=>insideLotRect(b,x,z,r)));}
export function canDecorateNearResidence(residences,x,z,r=.3){return insideResidenceObstacle(residences,x,z,r)?'Leave the house structure clear.':null}
export async function mountPlayerHomeLots({T,root,loader,stage,position,isWalking=()=>true,isMenuOpen=()=>false,storage=globalThis.localStorage,batch=null,onLeave=()=>{},onReturn=()=>{},onEnterBlueprint=()=>false,terrainLots=new Map(),registry=null}){
 const choices=loadPlayerHomeChoices(storage),residences=[],workshops=[],blueprints=new Map(),catalog=new BlueprintCatalog(undefined,'./blueprints/'),layouts=new Map(PLAYER_HOME_LOTS.map(l=>[l.player,workshopRecords(l.player,storage)])),active=PLAYER_HOME_LOTS.filter(l=>choices[l.player]&&layouts.get(l.player)===null);
 for(const lot of PLAYER_HOME_LOTS){if(layouts.get(lot.player)!==null)continue;const choice=ensureReadyBlueprint(lot.player,storage);if(!choice||!/^H0[1-8]$/.test(choice.home))continue;try{const h=await mountBlueprintLot({T,root,loader,registry,lot,choice,catalog,storage});blueprints.set(lot.player,h);residences.push(h)}catch(e){console.warn('Blueprint exterior could not load; prior saved ready house retained.',e)}}
 if(active.some(l=>!blueprints.has(l.player)&&HOMES.some(h=>h.id===choices[l.player]))){
  const factory=await createPlayerHomeExteriorFactory(T,loader);
  for(const lot of active){if(blueprints.has(lot.player))continue;const q=HOMES.find(h=>h.id===choices[lot.player]);if(!q)continue;const h=selectedResidenceLayout(lot,q),g=factory(q);g.position.set(h.x,.025,h.z);g.name=lot.name+' • '+q.name;g.userData.fixedHome=true;root.add(g);g.updateMatrixWorld(true);h.node=g;if(registry)splitLotDressing(h,registry,T);if(batch)batch(g);residences.push(h);}
 }
 for(const lot of PLAYER_HOME_LOTS){if(blueprints.has(lot.player))continue;const draft=layouts.get(lot.player),ready=draft===null?readyPrefabRecord(choices[lot.player]):null,records=ready?[ready]:draft;if(records===null)continue;const layout=await mountWorkshopLayout({T,loader,root,lot,records,batch,terrainState:draft!==null?terrainLots.get(lot.player)?.state??null:null});workshops.push({...layout,lot});residences.push(...layout.houses);}
 const allBlocks=[...residences.filter(h=>!h.prefab),...workshops.map(w=>({rects:w.rects}))],allDecorBlocks=[...residences.filter(h=>!h.prefab),...workshops.map(w=>({rects:w.decorRects}))];
 const panel=document.createElement('div');panel.className='player-home-near';panel.hidden=true;panel.style.cssText='position:absolute;z-index:9;left:50%;transform:translateX(-50%);bottom:calc(max(15px,env(safe-area-inset-bottom)) + 10px);display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:center;max-width:calc(100% - 20px);padding:7px;background:#fffaeedf;border:1px solid #d0bb85;border-radius:17px;box-shadow:0 5px 18px #263e2d55;pointer-events:auto';
 const style=document.createElement('style');style.textContent=':is(#view,#stage):has(>.seamless-home-actions:not([hidden]))>.player-home-near{display:none!important}.player-home-near[hidden]{display:none!important}.player-home-near button{font:700 13px system-ui;color:#355747;background:#fff8e9;border:1px solid #cdbb8b;border-radius:12px;padding:10px 13px;min-height:44px;touch-action:manipulation}.player-home-near button:first-of-type{color:#fff;background:#527c5b}.player-home-near strong{font:700 15px Georgia;color:#355747;padding:0 8px} .player-home-near[hidden] button{pointer-events:none}@media(max-width:780px) and (orientation:portrait){:is(#view,#stage) > :is(.player-home-near,.seamless-home-actions){bottom:calc(var(--hud-bottom,max(15px,env(safe-area-inset-bottom))) + 172px)!important;max-width:calc(100% - 28px)!important;max-height:calc(100% - 310px);overflow:auto;overscroll-behavior:contain;touch-action:pan-y;align-content:start}}@media(orientation:landscape) and (max-height:540px){:is(#view,#stage) > :is(.player-home-near,.seamless-home-actions){bottom:calc(var(--hud-bottom,max(15px,env(safe-area-inset-bottom))) + 8px)!important;max-width:calc(100% - max(290px,40vw))!important;max-height:calc(100% - 150px);overflow:auto;overscroll-behavior:contain;touch-action:pan-y;align-content:start}}';document.head.append(style);
 const title=document.createElement('strong'),enter=document.createElement('button'),change=document.createElement('button'),build=document.createElement('button');enter.type=change.type=build.type='button';change.textContent='Change house';const edit=document.createElement('button');edit.type='button';edit.textContent='Edit current home';panel.append(title,enter,change,build,edit);stage.append(panel);
 let nearest=null;
 function openHome(owner,h){if(h?.blueprint){onEnterBlueprint(h);return;}onLeave();if(h?.prefab)location.assign('./npc-home-interior.html?home='+encodeURIComponent(h.home.id)+'&owner='+owner+'&v=friendship-wings-1');else if(h)location.assign('./player-homes.html?player='+owner+'&home='+encodeURIComponent(h.q.id)+'&mode=walk&return=plaza&v=unified-homes-1');else location.assign(workshops.some(w=>w.lot.player===owner)?homeBuildURL(owner):readyHomesURL(owner));}
 edit.onclick=()=>{if(nearest&&nearest.lot.player===homeLotPlayer()){onLeave();location.assign(homeBuildURL(nearest.lot.player))}};
 enter.onclick=()=>{if(nearest)openHome(nearest.lot.player,nearest.h)};
 change.onclick=()=>{if(nearest){onLeave();location.assign(readyHomesURL(nearest.lot.player));}};
 build.onclick=()=>{if(nearest&&nearest.lot.player===homeLotPlayer()){onLeave();location.assign(readyHomesURL(nearest.lot.player)+'#start-fresh');}};
 function update(){const p=position();if(!p||!isWalking()||isMenuOpen()||stage.querySelector('.seamless-home-actions:not([hidden])')){panel.hidden=true;return}nearest=null;for(const lot of PLAYER_HOME_LOTS){const homes=residences.filter(q=>q.lot.player===lot.player);for(const h of homes.length?homes:[null]){const e=h?.entry??{x:lot.x,z:lot.z+10};const distance=Math.hypot(p.x-e.x,p.z-e.z);if(distance<3.7&&(!nearest||distance<nearest.dist))nearest={lot,h,dist:distance}}}if(!nearest){panel.hidden=true;return}
 title.textContent=homeLotName(nearest.lot.player)+'’s home';enter.textContent=nearest.h?(nearest.h.blueprint?'Open doorway':'Enter home'):workshops.some(w=>w.lot.player===nearest.lot.player)?'Open lot editor':'Choose a house';change.textContent=nearest.h?'Change house':'Premade homes';build.textContent='Build from scratch';build.hidden=nearest.lot.player!==homeLotPlayer();edit.hidden=nearest.lot.player!==homeLotPlayer();panel.hidden=false;
 }
 return {residences,workshops,catalog,update,blockedExcept:(home,x,z,r=.2)=>insideResidenceObstacle(allBlocks.filter(h=>h!==home),x,z,r),blocked:(x,z,r=.2)=>insideResidenceObstacle(allBlocks,x,z,r),decorateBlock:(x,z,r=.3)=>canDecorateNearResidence(allDecorBlocks,x,z,r),entryDecorBlock:(x,z,r=.3)=>residences.some(h=>{if(!h.blueprint)return false;const a=h.entry,l=h.lot,[dx,dz]=a.direction??[0,1];return dx!==0?Math.abs(z-a.z)<r+.78&&dx*(x-a.x)+r>=-.45&&dx*(x-l.x)-r<=l.w/2:Math.abs(x-a.x)<r+.78&&dz*(z-a.z)+r>=-.45&&dz*(z-l.z)-r<=l.d/2})?'Keep the home doorway and walking path clear.':null,dispose(){panel.remove();style.remove();for(const h of residences){if(h.runtime)h.runtime.dispose();else h.node?.removeFromParent();}for(const w of workshops)w.group.removeFromParent();}};
}

