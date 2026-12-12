import {finaleAt,TOTAL,GUESTS,guestSpot,TREE,SHOTS} from './finale.js';
import {FINALE_CAPTIONS,FINALE_LINES,FINALE_LETTER} from './finale-text.js';
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m);}};
ok(SHOTS.reduce((a,s)=>a+s.s,0)===TOTAL,'total is the sum of the shots');
ok(FINALE_LINES.length===GUESTS.length,'one line per neighbor');
let prev={dusk:0,lamps:0,tide:0,boats:0,glow:0};
for(let t=0;t<=TOTAL+2;t+=.5){
  const f=finaleAt(t,{pos:[0,3,0],look:[0,1,0]});
  ok(f.cam.pos.every(Number.isFinite)&&f.cam.look.every(Number.isFinite),'camera finite at '+t);
  for(const k of ['dusk','lamps','tide','boats','glow']){ok(f[k]>=prev[k]-1e-9&&f[k]>=0&&f[k]<=1,k+' rises 0..1 at '+t);prev[k]=f[k];}
  if(t<TOTAL)ok(!!f.caption,'caption at '+t);
}
ok(finaleAt(TOTAL+2,{pos:[0,3,0],look:[0,1,0]}).done,'done after the blend back');
ok(!finaleAt(TOTAL-1).done,'not done early');
GUESTS.forEach((g,i)=>{const p=guestSpot(i);ok(Math.abs(Math.hypot(p.x-TREE.x,p.z-TREE.z)-3.6)<1e-6,'guest '+g.id+' stands on the ring');});
ok(FINALE_LETTER.body.length>0&&FINALE_CAPTIONS.length===5,'text present');
console.log('finale','pass',pass,'fail',fail);process.exit(fail?1:0);
