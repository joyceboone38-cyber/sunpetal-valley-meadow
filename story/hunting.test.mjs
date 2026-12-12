const store={};globalThis.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}};
const H=await import('./hunting.js');
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m);}};
ok(H.huntLevel()===1&&H.currentBow().name==='Makeshift bow','starts at level 1 with the makeshift bow');
ok(H.currentBow().arrows===3,'three arrows at the start');
let r=H.recordHunt('rabbit',false);
ok(r.gain===1&&H.huntXp()===1,'a missed hunt still gives one point');
r=H.recordHunt('deer',true);ok(r.gain===3&&H.huntXp()===4,'deer give three');
r=H.recordHunt('duck',true);ok(r.leveled&&r.level===2&&r.newBow&&r.bow.name==='Willow bow','level 2 brings the willow bow');
ok(H.currentBow().arrows===4&&H.currentBow().sweet>.26,'willow bow is kinder');
for(let i=0;i<30;i++)H.recordHunt('deer',true);
ok(H.huntLevel()===H.HUNT_MAX_LEVEL&&H.currentBow().name==='Moonlit bow','tops out with the moonlit bow');
ok(H.huntProgress()===1,'progress is full at the top');
ok(H.bowFor(3).name==='Willow bow'&&H.bowFor(4).name==='Heartwood bow','bow tiers by level');
ok(BOWS_OK(),'bows only get better');
function BOWS_OK(){for(let i=1;i<H.BOWS.length;i++){if(H.BOWS[i].sweet<=H.BOWS[i-1].sweet||H.BOWS[i].arrows<H.BOWS[i-1].arrows)return false;}return true;}
ok(!/[—–]/.test(JSON.stringify(H.BOWS)),'no em or en dashes');
console.log('pass',pass,'fail',fail);
