// Player-owned home placement in the village. Existing NPC and shop buildings remain fixed.
import {HOMES,loadPlayerHomeChoices,createPlayerHomeExteriorFactory} from './player-home-exteriors.mjs?v=unified-homes-1';
import {homeLotPlayer,readyHomesURL,homeBuildURL,homeLotName} from './home-navigation.mjs?v=build-v4';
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
export async function mountPlayerHomeLots({T,root,loader,stage,position,isWalking=()=>true,isMenuOpen=()=>false,storage=globalThis.localStorage,batch=null,onLeave=()=>{},onReturn=()=>{},terrainLots=new Map()}){
 const choices=loadPlayerHomeChoices(storage),residences=[],workshops=[],layouts=new Map(PLAYER_HOME_LOTS.map(l=>[l.player,workshopRecords(l.player,storage)])),active=PLAYER_HOME_LOTS.filter(l=>choices[l.player]&&layouts.get(l.player)===null);
 if(active.some(l=>HOMES.some(h=>h.id===choices[l.player]))){
  const factory=await createPlayerHomeExteriorFactory(T,loader);
  for(const lot of active){const q=HOMES.find(h=>h.id===choices[lot.player]);if(!q)continue;const h=selectedResidenceLayout(lot,q),g=factory(q);g.position.set(h.x,.025,h.z);g.name=lot.name+' • '+q.name;g.userData.fixedHome=true;root.add(g);g.updateMatrixWorld(true);if(batch)batch(g);h.node=g;residences.push(h);}
 }
 for(const lot of PLAYER_HOME_LOTS){const draft=layouts.get(lot.player),ready=draft===null?readyPrefabRecord(choices[lot.player]):null,records=ready?[ready]:draft;if(records===null)continue;const layout=await mountWorkshopLayout({T,loader,root,lot,records,batch,terrainState:draft!==null?terrainLots.get(lot.player)?.state??null:null});workshops.push({...layout,lot});residences.push(...layout.houses);}
 const allBlocks=[...residences.filter(h=>!h.prefab),...workshops.map(w=>({rects:w.rects}))],allDecorBlocks=[...residences.filter(h=>!h.prefab),...workshops.map(w=>({rects:w.decorRects}))];
 const panel=document.createElement('div');panel.className='player-home-near';panel.hidden=true;panel.style.cssText='position:absolute;z-index:9;left:50%;transform:translateX(-50%);bottom:calc(max(15px,env(safe-area-inset-bottom)) + 10px);display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:center;max-width:calc(100% - 20px);padding:7px;background:#fffaeedf;border:1px solid #d0bb85;border-radius:17px;box-shadow:0 5px 18px #263e2d55;pointer-events:auto';
 const style=document.createElement('style');style.textContent='.player-home-near[hidden]{display:none!important}.player-home-near button{font:700 13px system-ui;color:#355747;background:#fff8e9;border:1px solid #cdbb8b;border-radius:12px;padding:10px 13px;min-height:44px;touch-action:manipulation}.player-home-near button:first-of-type{color:#fff;background:#527c5b}.player-home-near strong{font:700 15px Georgia;color:#355747;padding:0 8px}';document.head.append(style);
 const title=document.createElement('strong'),enter=document.createElement('button'),change=document.createElement('button'),build=document.createElement('button');enter.type=change.type=build.type='button';change.textContent='Change house';panel.append(title,enter,change,build);stage.append(panel);
 let nearest=null;
 function openHome(owner,h){onLeave();if(h?.prefab)location.assign('./npc-home-interior.html?home='+encodeURIComponent(h.home.id)+'&owner='+owner+'&v=friendship-wings-1');else if(h)location.assign('./player-homes.html?player='+owner+'&home='+encodeURIComponent(h.q.id)+'&mode=walk&return=plaza&v=unified-homes-1');else location.assign(workshops.some(w=>w.lot.player===owner)?homeBuildURL(owner):readyHomesURL(owner));}
 enter.onclick=()=>{if(nearest)openHome(nearest.lot.player,nearest.h)};
 change.onclick=()=>{if(nearest){onLeave();location.assign(readyHomesURL(nearest.lot.player));}};
 build.onclick=()=>{if(nearest){onLeave();location.assign(homeBuildURL(nearest.lot.player));}};
 function update(){const p=position();if(!p||!isWalking()||isMenuOpen()){panel.hidden=true;return}nearest=null;for(const lot of PLAYER_HOME_LOTS){const homes=residences.filter(q=>q.lot.player===lot.player);for(const h of homes.length?homes:[null]){const e=h?.entry??{x:lot.x,z:lot.z+10};const distance=Math.hypot(p.x-e.x,p.z-e.z);if(distance<3.7&&(!nearest||distance<nearest.dist))nearest={lot,h,dist:distance}}}if(!nearest){panel.hidden=true;return}
 title.textContent=homeLotName(nearest.lot.player)+'’s home';enter.textContent=nearest.h?'Enter home':workshops.some(w=>w.lot.player===nearest.lot.player)?'Open lot editor':'Choose a house';change.textContent=nearest.h?'Change house':'Premade homes';build.textContent='Custom workshop';panel.hidden=false;
 }
 return {residences,workshops,update,blocked:(x,z,r=.2)=>insideResidenceObstacle(allBlocks,x,z,r),decorateBlock:(x,z,r=.3)=>canDecorateNearResidence(allDecorBlocks,x,z,r),dispose(){panel.remove();style.remove();for(const h of residences)h.node?.removeFromParent();for(const w of workshops)w.group.removeFromParent();}};
}

