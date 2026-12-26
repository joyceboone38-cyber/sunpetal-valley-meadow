// Connect the guide to the existing profile-scoped journal and actual scene objects.
import {trackedWaygate} from './waygate-ui.mjs?v=friendship-wings-1';
import {readGateState} from './waygate-quests.mjs?v=friendship-wings-1';
import {readTravelState,approach,REGIONS} from './world-travel.mjs?v=friendship-wings-1';
import {readFarmState,farmStage,farmSoilAllowed} from './farming-gameplay.mjs?v=friendship-wings-1';
import {resolveGuideGoal,approachPoint} from './seedlight-navigation.mjs?v=seedlight-guide-1';
const d=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const nearest=(rows,p)=>rows.filter(r=>Number.isFinite(r?.x)&&Number.isFinite(r?.z)).sort((a,b)=>d(a,p)-d(b,p))[0]||null;
export function makeStoryGuide({region,scene,walk,sites=()=>[],home=()=>null,stations=()=>[],finds=()=>[],canPlant=()=>true}){
 let soil=null,soilOwner='',soilAt=null;
 return actor=>{
  const profile=readTravelState().player,quest=trackedWaygate(localStorage,profile,region),gateState=readGateState(profile);
  const points={
   npc:npcId=>{if(quest?.npc!==npcId)return null;const obj=scene.getObjectByName('NPC: '+quest.npcName);return obj?.position??null},
   relic:id=>sites().find(s=>s.id===id)?.spot?.approach??null,
   home:home(profile),bloom:{x:0,z:6},
   get cook(){const p=nearest(stations().filter(s=>s.enabled!==false),actor);return p?{point:p,label:p.label,reach:p.reach??1.05,hint:p.hint}:null},
   find(items){
    const rows=finds().filter(n=>n.ready&&(!items||items.includes(n.type))).sort((a,b)=>d(a,actor)-d(b,actor));
    for(const n of rows.slice(0,20)){const p=approachPoint(n,actor,walk,n.reach||1.6);if(p)return {point:n,label:n.label||n.type,reach:n.reach||1.6}}
    return null
   },
   farm(action){
    const holes=readFarmState().profiles[profile]?.regions?.[region]||[];
    const stages=holes.map(h=>({...h,stage:farmStage(h)}));
    const desired=action==='plant'?'dug':action==='water'?'thirsty':'ripe';
    const h=nearest(stages.filter(h=>h.stage===desired),actor);
    if(h)return {point:h,label:action==='plant'?'Plant in the garden hole':action==='water'?'Water your '+h.crop:'Harvest your '+h.crop,hint:action==='plant'?'Open Garden and plant a seed.':action==='water'?'Water the crop with Garden.':'Harvest the ripe crop!',reach:.9};
    const growing=nearest(stages.filter(h=>h.stage==='growing'),actor),thirsty=nearest(stages.filter(h=>h.stage==='thirsty'),actor);
    if(action!=='plant'&&(thirsty||growing)){const p=thirsty||growing;return {point:p,label:thirsty?'Your crop needs water':'Your crop is growing',hint:thirsty?'Water your crop again.':'Let your seed grow, then harvest it.',reach:.9}}
    if(action!=='plant')return {label:'Grow a crop first',hint:'Open Garden and plant a seed, then water and harvest it.'};
    const legal=p=>walk(p.x,p.z,p.x,p.z)&&farmSoilAllowed(region,profile,p.x,p.z,.46)&&canPlant(p.x,p.z,.46)&&!holes.some(h=>d(h,p)<.92);
    if(!soil||soilOwner!==profile||!soilAt||d(soilAt,actor)>12||!legal(soil)){
     soil=null;soilOwner=profile;soilAt={x:actor.x,z:actor.z};
     for(let radius=1;radius<=23&&!soil;radius+=1.4)for(let i=0;i<12;i++){const a=i*Math.PI/6,p={x:actor.x+radius*Math.cos(a),z:actor.z+radius*Math.sin(a)};if(legal(p)){soil=p;break}}
    }
    return {point:soil,label:soil?'A spot to plant a seed':'Find clear meadow soil',hint:soil?'Open Garden, dig a little hole and plant a seed.':'Try open grass away from paths, buildings and trees.',reach:.65}
   }
  };
  return resolveGuideGoal({quest,finale:gateState.finale,region,actor,gate:approach(region),regionName:id=>REGIONS[id]?.label??id,points});
 };
}
