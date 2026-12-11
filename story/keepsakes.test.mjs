const store={};globalThis.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}};
const st=await import('./state.js'),K=await import('./keepsakes.js');
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m);}};
let shells=0;const hooks={addShells:n=>shells+=n};
ok(K.KEEPSAKES.length===15&&Object.keys(K.OWNERS).length===5,'5 owners x 3 keepsakes');
ok(Object.keys(K.OWNERS).every(o=>K.ownerSpots(o).length===3),'three each');
ok(new Set(K.KEEPSAKES.map(k=>k.id)).size===15,'unique ids');
ok(!/[—–]/.test(JSON.stringify([K.OWNERS,K.KEEPSAKES])),'no em or en dashes');
ok(K.revealFor('caretaker',hooks)===null,'no reveal with nothing found');
const rec=st.story();rec.keepsakes={found:{},revealed:{}};
K.ownerSpots('caretaker').slice(0,2).forEach(k=>rec.keepsakes.found[k.id]=true);
ok(K.revealFor('caretaker',hooks)===null,'no reveal with two of three');
ok(K.keepsakeSummary().find(o=>o.id==='caretaker').verdict==='Fairy?','leans after two finds');
rec.keepsakes.found[K.ownerSpots('caretaker')[2].id]=true;
const t=K.revealFor('caretaker',hooks);
ok(typeof t==='string'&&/fairies/.test(t),'reveal text after three');ok(shells===50,'50 shells once');
ok(K.revealFor('caretaker',hooks)===null,'reveal is one time');ok(shells===50,'no second payout');
ok(K.keepsakeSummary().find(o=>o.id==='caretaker').verdict==='A fairy','journal confirms after reveal');
ok(K.revealFor('nobody',hooks)===null,'unknown owner safe');
console.log('pass',pass,'fail',fail);
// letters mystery
{
  const K2=await import('./keepsakes.js');let sh=0;const h={addShells:n=>sh+=n};let p2=0,f2=0;const ok2=(c,m)=>{if(c)p2++;else{f2++;console.log('FAIL',m);}};
  const r=st.story().keepsakes;
  ok2(K2.takeLetter(h)===null,'no letter before the four are uncovered');
  for(const o of ['flower_shop','elena']){K2.ownerSpots(o).forEach(k=>r.found[k.id]=true);K2.revealFor(o,h);}
  ok2(K2.magicRevealedCount()===3&&K2.takeLetter(h)===null,'no letter with three of four');
  ok2(K2.mysteryStatus().solved===false,'not solved yet');
  K2.ownerSpots('craft_workshop').forEach(k=>r.found[k.id]=true);K2.revealFor('craft_workshop',h);
  const before=sh;const L=K2.takeLetter(h);
  ok2(typeof L==='string'&&/We sent the letters/.test(L),'letter after the fourth');ok2(sh-before===150,'150 shells once');
  ok2(K2.takeLetter(h)===null&&sh-before===150,'letter is one time');ok2(K2.mysteryStatus().solved===true,'journal says solved');
  ok2(!/[—–]/.test(K2.LETTER_TEXT),'letter has no em or en dashes');
  console.log('letters pass',p2,'fail',f2);
}
