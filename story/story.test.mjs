const mem={};globalThis.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=String(v);},removeItem:k=>{delete mem[k];}};
const D=new URL('./',import.meta.url).href;
const ev=await import(D+'events.js'),st=await import(D+'state.js'),q=await import(D+'quests.js'),dl=await import(D+'dialogue.js'),qd=await import(D+'quest-data.js'),dd=await import(D+'dialogue-data.js');
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m));};
const granted=[];
st.loadStory();q.registerQuests(qd.CHAPTER_ONE,{grant:r=>granted.push(r)});q.startQuestEngine();dl.registerDialogue(dd.CARETAKER,{grant:r=>granted.push(r)});
ok(q.questStatus('home-sweet-home')==='available','001 available at start');
ok(q.questStatus('a-little-tlc')==='locked','002 locked');
// events before accept do nothing
ev.emit('enter-location',{place:'cottage-yard'});ok(q.questStatus('home-sweet-home')==='available','events do not progress unaccepted quest');
// caretaker intro
let s=dl.startDialogue('caretaker',{byNpc:true});ok(s.current().id==='care-arrive','intro entry');
s.advance();s.advance();s.advance();ok(q.questStatus('home-sweet-home')==='active','dialogue accepts 001');
ok(dl.startDialogue('caretaker',{byNpc:true}).current().id==='care-hello','intro does not repeat');
// 001
ev.emit('enter-location',{place:'cottage-yard'});ev.emit('enter-location',{place:'cottage-inside'});
ev.emit('enter-location',{place:'cottage-kitchen'});ev.emit('enter-location',{place:'cottage-kitchen'});
ok(q.questStatus('home-sweet-home')==='active','same room twice does not count twice');
ev.emit('enter-location',{place:'cottage-wardrobe'});
ok(q.questStatus('home-sweet-home')==='completed'&&q.questStatus('a-little-tlc')==='active','001 done, 002 auto active');
ok(granted.filter(g=>g.type==='shells').length===1,'one reward');
for(let i=0;i<5;i++)ev.emit('clear-resource',{kind:'weed',source:'yard'});
ok(q.questStatus('planting-new-roots')==='active','002 done by 5 clears');
// 003: planting same plot twice must not count
for(const p of ['a','a','b','c'])ev.emit('plant-crop',{crop:'moonlace',plotId:p});
ev.emit('water-crop',{plotId:'a'});ev.emit('water-crop',{plotId:'a'});ev.emit('water-crop',{plotId:'b'});
ok(q.questStatus('planting-new-roots')==='active','needs 3 distinct watered');
ev.emit('water-crop',{plotId:'c'});ok(q.questStatus('something-homemade')==='active','003 done');
ev.emit('craft-item',{item:'lantern',station:'crafting'});ok(q.questStatus('something-homemade')==='active','craft before visiting station not enough');
ev.emit('enter-location',{place:'crafting-station'});ok(q.questStatus('something-homemade')==='completed','objectives are order-free: craft plus visit completes');
ok(q.questStatus('a-taste-of-sunpetal')==='active','004 done');
ev.emit('enter-location',{place:'cottage-kitchen'});ev.emit('cook-meal',{recipe:'x'});ok(q.questStatus('meet-the-neighbors')==='active','005 done');
for(const n of ['bakery','bakery','market'])ev.emit('talk-npc',{npc:n,kind:'shopkeeper'});ev.emit('talk-npc',{npc:'farmer'});for(let i=0;i<3;i++)ev.emit('clear-resource',{kind:'weed'});
ok(q.questStatus('meet-the-neighbors')==='active','non-shopkeepers and repeats ignored');
ev.emit('talk-npc',{npc:'tavern',kind:'shopkeeper'});
ok(q.questStatus('meet-the-neighbors')==='completed','006 done');
ok(q.questStatus('better-together')==='available'&&q.questStatus('something-unexpected')==='available','007 and event both available');
// solo path without 007
q.acceptQuest('something-unexpected');
ev.emit('discover-creature',{creature:'garden-visitor'});ev.emit('collect-item',{item:'golden-seed',count:1});
ok(q.questStatus('something-unexpected')==='completed','event quest completes while 007 untouched');
ok(q.questStatus('better-together')==='available','007 still open');
ok(q.questStatus('the-forgotten-bloom')==='available','forgotten bloom available');
q.acceptQuest('the-forgotten-bloom');
s=dl.startDialogue('caretaker',{byNpc:true});ok(s.current().id==='care-seed','seed scene is entry when quest active');
s.advance();s.advance();s.advance();s.advance();
ok(q.questStatus('the-forgotten-bloom')==='completed','final line turns the quest in');ok(granted.some(g=>g.type==='flag'&&g.flag==='chapterOneComplete'),'chapter complete reward granted once');
q.turnInQuest('the-forgotten-bloom');q.turnInQuest('the-forgotten-bloom');
ok(st.flag('chapterOneComplete')===undefined,'flag reward needs hook (not wired here)');
// idempotence: reload state, re-register, rewards not re-granted
const before=granted.length;const pick=o=>JSON.stringify([o.quests,o.granted]);const snap=pick(JSON.parse(localStorage.getItem(st.STORY_KEY)));
st.loadStory();q.registerQuests(qd.CHAPTER_ONE,{grant:r=>granted.push(r)});
ev.emit('collect-item',{item:'golden-seed'});for(const id of ['home-sweet-home','a-little-tlc'])q.turnInQuest(id);
ok(granted.length===before,'no duplicate rewards after reload');
ok(pick(JSON.parse(localStorage.getItem(st.STORY_KEY)))===snap,'quests and rewards stable after reload');
ok(qd.itemLocked('golden-seed','sell')&&qd.itemLocked('golden-seed','trade')&&!qd.itemLocked('moonlace-seed','sell'),'golden seed locks');
// out-of-order progress: cooking and visiting the kitchen BEFORE the cooking quest opens still counts, once
st.resetStoryForTests();granted.length=0;q.registerQuests(qd.CHAPTER_ONE,{grant:r=>granted.push(r)});
for(const id of ['home-sweet-home','a-little-tlc','planting-new-roots','something-homemade'])st.story().quests[id].status='completed';
q.refreshAvailability();
ok(q.questStatus('a-taste-of-sunpetal')==='available','taste quest available once homemade is done');
ev.emit('enter-location',{place:'cottage-kitchen'});ev.emit('cook-meal',{recipe:'soup'});ev.emit('cook-meal',{recipe:'soup'});
ok(q.questStatus('a-taste-of-sunpetal')==='available','not active yet, so not completed by live events');
q.acceptQuest('a-taste-of-sunpetal');
ok(q.questStatus('a-taste-of-sunpetal')==='completed'||q.questStatus('a-taste-of-sunpetal')==='ready','earlier kitchen visit and meal count when it opens');
ok(granted.filter(g=>g.type==='shells').length<=1,'reward granted once');
// a counted objective is not double counted by the live event that opens a quest
st.resetStoryForTests();granted.length=0;q.registerQuests(qd.CHAPTER_ONE,{grant:r=>granted.push(r)});
for(const id of ['home-sweet-home','a-little-tlc','planting-new-roots'])st.story().quests[id].status='completed';
q.refreshAvailability();q.acceptQuest('something-homemade');
ev.emit('enter-location',{place:'crafting-station'});ev.emit('craft-item',{item:'garden-marker'});
ok(q.questStatus('a-taste-of-sunpetal')==='active','autoAccept after live completion starts clean (kitchen and cook still needed)');
ok((st.story().history||[]).length>0&&st.story().history.length<=300,'history is recorded and capped');
// levels
const lv=await import(D+'levels.js');
st.resetStoryForTests();q.registerQuests(qd.CHAPTER_ONE,{grant:r=>{if(r.type==='xp')lv.addXp(r.amount,'quest',{capped:false});}});lv.startLeveling({notify:n=>levelUps.push(n.level)});
var levelUps=[];
ok(lv.xpForLevel(2)===30&&lv.xpForLevel(10)===1350,'curve: level 2 at 30 xp, level 10 at 1350');
ok(lv.levelInfo().level===1&&!lv.mermaidOpen(),'starts at level 1 with the mermaid lock closed');
lv.addXp(30,'quest',{capped:false});ok(st.story().level===2&&levelUps.at(-1)===2,'30 xp reaches level 2 and notifies');
lv.addXp(5000,'quest',{capped:false});ok(st.story().level>=10&&lv.mermaidOpen(),'level 10 opens the mermaid lock');
ok(levelUps.length===st.story().level-1,'one level-up notice per level, none skipped');
st.resetStoryForTests();
ev.emit('talk-npc',{npc:'bakery'});ev.emit('talk-npc',{npc:'bakery'});
ok(st.story().xp===8,'talking to the same person pays xp once');
ev.emit('enter-location',{place:'cottage-kitchen'});ev.emit('enter-location',{place:'cottage-kitchen'});ok(st.story().xp===13,'a place pays xp once');
for(let i=0;i<400;i++)ev.emit('harvest-crop',{crop:'moonlace',count:1});
ok(st.story().xpDay.total<=500&&st.story().xp<=13+500,'daily xp cap holds');
st.resetStoryForTests();st.story().level=1;
ok(!lv.mermaidOpen(),'lock closed again for a fresh save');
// everlasting bloom stages
const bl=await import(D+'bloom.js');
st.resetStoryForTests();
ok(bl.earnedStage()===0,'tree dormant at the start');
st.story().level=9;ok(bl.earnedStage()===0,'level alone never wakes the tree (the seed must be planted)');
st.story().world.bloomStage=1;st.story().level=1;ok(bl.earnedStage()===1,'seed planted: sprouting');
st.story().level=3;ok(bl.earnedStage()===2,'level 3: leafing');
st.story().level=6;ok(bl.earnedStage()===3,'level 6: full bloom');
st.story().world.bloomStage=3;st.story().level=1;ok(bl.earnedStage()===3,'stages never go back down');
// co-op messages (no network: a fake channel)
const cp=await import(D+'coop.js');
st.resetStoryForTests();q.registerQuests(qd.CHAPTER_ONE,{grant:()=>{}});
let shells=100;const sent=[];const notes=[];
const co=cp.createCoop({addShells:n=>{shells+=n;},getShells:()=>shells,notice:t=>notes.push(t),name:()=>'Joyce'});
co._setConnected('Sam');co._attach(m=>sent.push(JSON.parse(m)));
co._receive({t:'gift',id:'g1',amount:25});co._receive({t:'gift',id:'g1',amount:25});
ok(shells===125,'a repeated gift message pays once');ok(sent.filter(m=>m.t==='ack'&&m.id==='g1').length===2,'every copy is acknowledged');
co._receive({t:'gift',id:'g2',amount:100000});co._receive({t:'gift',id:'g3',amount:-5});ok(shells===125,'absurd or negative gifts are ignored');
ok(co.sendGift(25)&&!co.sendGift(7),'only the preset gift sizes can be sent');
const gid=sent.find(m=>m.t==='gift').id;ok(shells===125,'sender keeps the shells until the friend confirms');
co._receive({t:'ack',id:gid});ok(shells===100,'shells leave the sender once, on the ack');co._receive({t:'ack',id:gid});ok(shells===100,'a repeated ack does nothing');
ok(!co.sendGift(50)||shells>=50,'cannot send more than you have');
st.story().world.bloomStage=1;co._receive({t:'bloom',stage:3});ok(st.story().world.bloomStage===3,'friend\'s higher tree stage is adopted');
co._receive({t:'bloom',stage:2});ok(st.story().world.bloomStage===3,'a lower stage never lowers the tree');co._receive({t:'bloom',stage:99});ok(st.story().world.bloomStage===3,'out of range stage ignored');
st.story().flags={};const metEvents=[];ev.on('meet-player',e=>metEvents.push(e));
co._receive({t:'hello',name:'Sam',slot:1,level:2,bloom:0});co._receive({t:'pos',x:100,z:100,h:0,space:'outdoor'});
co.update(.3,{x:0,z:0,heading:0,space:'outdoor'});ok(metEvents.length===0,'far apart: not met');
co._receive({t:'pos',x:2,z:1,h:0,space:'outdoor'});co.update(.3,{x:0,z:0,heading:0,space:'outdoor'});co.update(.3,{x:0,z:0,heading:0,space:'outdoor'});
ok(metEvents.length===1&&st.flag('metPartner'),'meeting fires once when close in the same place');
// arrival cutscene camera
const cs=await import(D+'cutscene.js');
const nrm={pos:[-80,5,20],look:[-81,1,8]};
ok(cs.arrivalLength()>15&&cs.arrivalLength()<40,'cutscene is a sensible length');
ok(!cs.arrivalCamera(0,nrm).done&&cs.arrivalCamera(0,nrm).caption.length>0,'starts with a caption');
ok(cs.arrivalCamera(cs.arrivalLength()+60,nrm).done,'ends');
const endPose=cs.arrivalCamera(cs.arrivalLength()+9,nrm),blend=cs.arrivalCamera(cs.arrivalLength()+.9,nrm);
ok(blend.pos.some((v,i)=>v!==endPose.pos[i])&&!blend.done,'glides back toward the gameplay camera at the end');
let bad=0;for(let t=0;t<cs.arrivalLength()+3;t+=.25){const c=cs.arrivalCamera(t,nrm);if([...c.pos,...c.look].some(v=>!Number.isFinite(v)))bad++;}
ok(bad===0,'every camera pose is a real number');
console.log('pass',pass,'fail',fail);
