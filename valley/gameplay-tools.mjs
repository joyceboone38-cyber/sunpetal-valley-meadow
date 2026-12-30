// One-tap tool shortcuts never grant resources. The walking scene supplies its own
// existing validated actions; unsupported actions are absent rather than fake.
const ids=['garden','dig','water','gather','net','fish','harvest'];
const info={
 garden:['Garden','Open garden and choose seeds','M11 19V10M11 13Q5 13 4 7Q10 5 12 12M12 11Q15 5 20 6Q20 12 12 13'],
 dig:['Shovel','Dig a planting hole','M14 4l6 6M16 2l6 6-2 2-6-6zM15 8L8 15m-3-2 8 8-4 2-7-7 3-3z'],
 water:['Water','Water a thirsty crop','M6 10h11v10H6zM17 12l5-6 2 2-7 9M6 12Q1 10 1 15t5 4M9 10V6h5v4'],
 gather:['Gather','Gather a nearby plant or ground critter','M3 11h18l-3 10H6zm4 0 5-7 5 7M9 15v3m6-3v3'],
 net:['Net','Catch a nearby flying insect','M5 21l6-10M11 11l4 7 6-7M11 11a6 5 0 1 1 10 0a6 5 0 0 1-10 0M13 12l5 4M20 12l-6 4'],
 fish:['Fish','Cast or reel in your fishing rod','M4 21Q5 2 18 3l1 10m-1-10 2 1M19 13v3q0 3 3 2'],
 harvest:['Harvest','Pick a ripe garden crop','M12 21V7M12 16Q4 16 4 10Q10 9 12 16M12 12Q13 5 20 5Q20 12 12 12M12 19Q16 13 20 15Q20 20 12 19']
};
export const WORLD_LABEL_KEY='sunpetal-world-labels-enabled-v1';
export function readWorldLabels(storage=globalThis.localStorage){try{return storage?.getItem(WORLD_LABEL_KEY)==='true'}catch{return false}}
export function setWorldLabels(on,doc=document,storage=globalThis.localStorage){doc.body.dataset.worldLabels=String(!!on);try{storage?.setItem(WORLD_LABEL_KEY,String(!!on))}catch{}doc.dispatchEvent(new Event('sunpetal-world-labels'));return !!on}
export function initWorldLabels(doc=document){doc.body.dataset.worldLabels=String(readWorldLabels());return doc.body.dataset.worldLabels==='true'}
const art=(doc,id)=>{const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');const p=doc.createElementNS(ns,'path');p.setAttribute('d',info[id][2]);p.setAttribute('fill','none');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','1.7');p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');svg.append(p);return svg};
export function mountQuickTools({stage,notify=()=>{}}){
 const doc=stage.ownerDocument,bar=doc.createElement('div');bar.className='sunpetal-quick-tools';bar.hidden=true;bar.setAttribute('role','group');bar.setAttribute('aria-label','Gameplay tools');stage.append(bar);
 let provider=null,signature='',last=0;
 function use(id){const fn=provider?.actions?.[id];if(typeof fn!=='function'){notify('This tool is not available in this area.');return false}if(provider?.canShow?.()===false){notify('Finish the current activity first.');return false}try{const result=fn();if(result&&typeof result.then==='function')result.then(show).catch(()=>notify('Could not use that tool. Try again.'));else show(result);return result!==false}catch(e){console.warn('Tool shortcut',e);notify('Could not use that tool. Try again.');return false}}
 function show(result){if(typeof result==='string')notify(result);else if(result?.reason)notify(result.reason)}
 function build(){bar.replaceChildren();for(const id of ids){if(typeof provider?.actions?.[id]!=='function')continue;const b=doc.createElement('button');b.type='button';b.dataset.tool=id;b.setAttribute('aria-label',info[id][1]);b.append(art(doc,id));const label=doc.createElement('span');label.textContent=info[id][0];b.append(label);b.onclick=()=>use(id);bar.append(b)}}
 function update(force=false){const now=Date.now();if(!force&&now-last<180)return;last=now;const state=!!provider&&provider.canShow?.()!==false;bar.hidden=!state;const fish=bar.querySelector('[data-tool="fish"] span');const wording=provider?.fishLabel?.()||'Fish';if(fish&&wording!==signature){fish.textContent=wording;signature=wording}}
 function configure(config){provider=config;build();update(true)}
 return {configure,use,update,available:id=>typeof provider?.actions?.[id]==='function',info,dispose(){bar.remove()}};
}
