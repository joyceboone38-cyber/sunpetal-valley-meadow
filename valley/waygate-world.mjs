// The relics actually exist in the landscape after their clue has been earned.
// No invisible inventory grants or collision blockers. Coordinates follow the
// authored trails; search around the anchor only if existing decor is in the way.
import {WAYGATE_QUESTS,readGateState,collectRelic} from './waygate-quests.mjs?v=friendship-wings-1';
import {readTravelState} from './world-travel.mjs';
import {gateChanged} from './waygate-ui.mjs?v=friendship-wings-1';
export const RELIC_ANCHORS=Object.freeze({
 meadow:[[0,7.9],[5.75,5.75],[-5.75,5.75]],
 forest:[[53,105],[52,101],[57,103]],
 beach:[[-56,99],[-55,97],[-60,99]],
 marsh:[[-237,226],[-235,224],[-233,224]],
 hills:[[-40,175],[-37,176],[-40,177]],
 desert:[[235,67],[243,70],[239,57]],
 mountain:[[-117,-214],[-114,-213],[-113,-216]],
 festival:[[-286,-66],[-280,-60],[-292,-76]]
});
export function chooseRelicSite(anchors,canStand){
 // Reuse scene collision, not guessed terrain. Ensure the avatar has a full
 // meter of approach from at least one side, not just a point on a rock.
 for(const [x,z] of anchors){const spots=[[x,z]];for(let r=.8;r<=5;r+=.8)for(let i=0;i<12;i++)spots.push([x+r*Math.cos(i*Math.PI/6),z+r*Math.sin(i*Math.PI/6)]);
 for(const [a,b] of spots){if(!canStand(a,b,a,b))continue;for(let i=0;i<8;i++){const u=Math.cos(i*Math.PI/4),v=Math.sin(i*Math.PI/4);let px=a,pz=b,valid=true;
 for(let d=.25;d<=1.75;d+=.25){const nx=a+u*d,nz=b+v*d;if(!canStand(nx,nz,px,pz)){valid=false;break}px=nx;pz=nz}
 if(valid)return {x:a,z:b,approach:{x:px,z:pz}}
 }}
 }return null;
}
export function mountRelics({T,scene,loader,stage,region,ground,canStand,position,canInteract=()=>true,notify=()=>{},redraw=()=>{}}){
 const active=WAYGATE_QUESTS.filter(q=>q.clueRegion===region),items=new Map();let near=null,stamp=0,disposed=false,signature='';
 const button=document.createElement('button');button.type='button';button.className='relic-near';button.hidden=true;stage.append(button);
 for(const quest of active){const spot=chooseRelicSite(RELIC_ANCHORS[quest.id]||[],canStand);if(!spot){console.warn('No safe relic site',quest.id);continue;}
 const group=new T.Group();group.name='Waygate relic: '+quest.relic;group.position.set(spot.x,ground(spot.x,spot.z)+.03,spot.z);group.visible=false;scene.add(group);
 const ring=new T.Mesh(new T.RingGeometry(.30,.40,36),new T.MeshBasicMaterial({color:'#ffe289',transparent:true,opacity:.58,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.04;group.add(ring);
 const pivot=new T.Group();pivot.position.y=.22;group.add(pivot);let sparkles=[];for(let i=0;i<7;i++){const star=new T.Mesh(new T.OctahedronGeometry(.032),new T.MeshBasicMaterial({color:i%2?'#fff7bc':'#ffcf6b',transparent:true,opacity:.8,depthWrite:false}));group.add(star);sparkles.push(star)}
 const item={quest,spot,group,pivot,ring,sparkles,loaded:false,loading:false,failedAt:0};items.set(quest.id,item);
 }
 function load(item){if(item.loaded||item.loading||Date.now()-item.failedAt<4000)return;item.loading=true;loader.loadAsync('./waygate-relics/'+item.quest.id+'.glb?v=friendship-wings-1').then(g=>{if(disposed)return;const bounds=new T.Box3().setFromObject(g.scene),size=bounds.getSize(new T.Vector3());if(!Number.isFinite(size.y)||size.y<=0)throw Error('Bad relic bounds');const scale=.64/size.y,mid=bounds.getCenter(new T.Vector3());g.scene.scale.multiplyScalar(scale);g.scene.position.set(-mid.x*scale,-bounds.min.y*scale,-mid.z*scale);g.scene.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false}});item.pivot.add(g.scene);item.loaded=true;redraw()}).catch(e=>{console.warn('Relic model unavailable',item.quest.id,e);item.failedAt=Date.now()}).finally(()=>item.loading=false)}
 function sync(){const who=readTravelState().player,s=readGateState(who),next=JSON.stringify(s.quests);if(next!==signature){signature=next;for(const [id,item] of items)item.group.visible=s.quests[id]?.stage==='clue';document.body.dataset.waygateClues=[...items].filter(([,v])=>v.group.visible).map(([id])=>id).join(',')}
 for(const item of items.values())if(item.group.visible)load(item);
 }
 function update(dt=0){if(disposed)return;const now=performance.now();if(now-stamp>400){stamp=now;sync()}
 const p=position();near=null;let best=2.15;
 for(const item of items.values()){if(!item.group.visible)continue;const a=now/1000;item.pivot.position.y=.19+Math.sin(a*2.1)*.065;item.pivot.rotation.y=a*.55;item.ring.material.opacity=.37+Math.sin(a*2)*.14;for(let i=0;i<item.sparkles.length;i++){const star=item.sparkles[i],t=a*.86+i*Math.PI*2/item.sparkles.length;star.position.set(Math.cos(t)*(.46+.04*Math.sin(a+i)),.32+.18*Math.sin(a+i),Math.sin(t)*.46);star.rotation.y=a+i;}
 if(!p||!item.loaded||!canInteract())continue;const d=Math.hypot(p.x-item.spot.x,p.z-item.spot.z);if(d<best){best=d;near=item}}
 button.hidden=!near;if(near)button.textContent='✧ Discover '+near.quest.relic;
 }
 button.onclick=()=>{if(!near||!canInteract())return;const p=position(),i=near;if(!p||Math.hypot(p.x-i.spot.x,p.z-i.spot.z)>2.15)return;const r=collectRelic(i.quest.id,region,readTravelState().player);if(!r.ok){notify(r.reason);return}i.group.visible=false;button.hidden=true;near=null;notify(i.quest.relic+' discovered! Return to the village waygate.');gateChanged();sync();redraw()};
 document.addEventListener('sunpetal-waygate-changed',sync);sync();return {update,decorateBlock(x,z,r=0){for(const i of items.values())if(Math.hypot(x-i.spot.x,z-i.spot.z)<r+1.7)return 'Keep this magical discovery clear.';return null},dispose(){disposed=true;document.removeEventListener('sunpetal-waygate-changed',sync);button.remove();for(const {group} of items.values())scene.remove(group)},sites:[...items.values()].map(i=>({id:i.quest.id,spot:i.spot}))};
}
