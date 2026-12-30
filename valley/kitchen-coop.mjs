// Scoped real peer messages for cooperative café practice. There is no inventory
// or currency in this protocol; one leader's clock and state are authoritative.
const ids=new Set(['tomatoSoup','berryPancakes','coralTart']);
const validStep=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
const runId=x=>typeof x==='string'&&/^[a-z0-9]{8,50}$/.test(x);
export function validateKitchenMessage(m){
 if(!m||!runId(m.run)||!['invite','join','request','leave','state','end'].includes(m.kind))return null;
 const v={kind:m.kind,run:m.run};
 if(m.kind==='join'||m.kind==='leave')return v;
 if(m.kind==='invite')return ids.has(m.first)?{...v,first:m.first}:null;
 if(m.kind==='request')return validStep(m.index,2)&&validStep(m.step,7)&&typeof m.station==='string'&&/^[a-zA-Z0-9:_-]{1,80}$/.test(m.station)?{...v,index:m.index,step:m.step,station:m.station}:null;
 if(m.kind==='end')return validStep(m.score,450)&&validStep(m.served,3)&&['complete','timeout','cancel'].includes(m.reason)?{...v,score:m.score,served:m.served,reason:m.reason,shared:m.shared===true}:null;
 if(!Array.isArray(m.orders)||m.orders.length!==3||new Set(m.orders).size!==3||!m.orders.every(x=>ids.has(x))||!validStep(m.index,2)||!validStep(m.step,7)||!validStep(m.time,120)||!validStep(m.score,450)||!validStep(m.served,3)||typeof m.working!=='boolean'||!['leader','guest','none'].includes(m.worker)||!Number.isFinite(m.progress)||m.progress<0||m.progress>1||typeof m.station!=='string'||m.station.length>80)return null;
 return {...v,orders:[...m.orders],index:m.index,step:m.step,time:m.time,score:m.score,served:m.served,working:m.working,worker:m.worker,progress:m.progress,station:m.station};
}
export function kitchenTransport(){try{const t=window.parent!==window?window.parent.sunpetalCoopShell?.transport:null;return t?.sendKitchen&&t?.subscribeKitchen?t:null}catch{return null}}
