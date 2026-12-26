import test from 'node:test';
import assert from 'node:assert/strict';
import {guideRoute,clearGuideLeg,guidePointAlong,guideStatus,resolveGuideGoal} from './seedlight-navigation.mjs';
import {walkable} from './town-square-plan.mjs';
import {WAYGATE_QUESTS} from './waygate-quests.mjs';
const p=(x,z)=>({x,z});
test('actual plaza plan: arrival to Daisy detours around tree; lead stays close',()=>{
 const start=p(0,47),goal=p(-9,0),r=guideRoute(start,goal,walkable);
 assert.ok(r.length>=2);assert.ok(Math.hypot(r.at(-1).x-goal.x,r.at(-1).z-goal.z)<.1);
 for(let i=1;i<r.length;i++)assert.ok(clearGuideLeg(r[i-1],r[i],walkable));
 const detour=guideRoute(p(0,8),p(0,-8),walkable);assert.ok(detour.length>2);for(let i=1;i<detour.length;i++)assert.ok(clearGuideLeg(detour[i-1],detour[i],walkable));
 const lead=guidePointAlong(r,2.65);assert.ok(Math.hypot(lead.x-start.x,lead.z-start.z)<=2.651);
});
test('real plaza plan from Daisy to home entrance, then relic and gate',()=>{
 const targets=[p(-16,-57),p(0,7.9),p(0,41.3)];
 let start=p(-9,0);for(const target of targets){const r=guideRoute(start,target,walkable);assert.ok(r.length>1);assert.ok(Math.hypot(r.at(-1).x-target.x,r.at(-1).z-target.z)<.15,JSON.stringify(r));for(let i=1;i<r.length;i++)assert.ok(clearGuideLeg(r[i-1],r[i],walkable));start=target}
});
test('cannot cross water barrier, and reaches legal interaction radius',()=>{
 const wall=(x,z)=>Math.abs(x)<10&&Math.abs(z)<10&&!(x>0&&x<2);
 const r=guideRoute(p(-2,0),p(3,0),wall,{budget:300});assert.ok(!r.length||r.at(-1).x<=0);
 const s=guideStatus({label:'Daisy',point:p(-9,0),reach:2.2,arrive:'Talk'},p(-9,1),walkable);assert.equal(s.mode,'arrived');
});
test('all real quest stages resolve without advancing quest or inventing new destinations',()=>{
 const points={npc:()=>p(3,4),home:p(2,3),relic:()=>p(4,5),bloom:p(0,6),find:()=>({point:p(5,6),label:'Herb'}),cook:{point:p(7,8),label:'Hearth'},farm:()=>({point:p(9,10),label:'Crop',hint:'Water it'})};
 for(const q of WAYGATE_QUESTS){
  for(const st of ['available','return','accepted','clue','relic']){
   const region=st==='accepted'?[].concat(q.objectives[0].region)[0]:st==='clue'?q.clueRegion:st==='relic'?'village':q.npcRegion;
   const g=resolveGuideGoal({quest:{...q,stage:st,progress:{}},finale:'locked',region,actor:p(0,0),gate:p(1,1),regionName:x=>x,points});
   assert.ok(g?.point,q.id+' '+st);assert.ok(g.label&&g.arrive);
  }
 }
 const q={...WAYGATE_QUESTS[1],stage:'return',progress:{plant:1,water:1,harvest:1}};
 const g=resolveGuideGoal({quest:q,finale:'locked',region:'village',actor:p(0,0),gate:p(1,1),regionName:x=>x,points});assert.equal(g.key,'travel:meadow');
 assert.equal(resolveGuideGoal({quest:null,finale:'complete',region:'village',points}),null);
});
