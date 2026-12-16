import {HUB_SHOPS,shopHours,shopOpen} from './hub-shops.js';
const PLACES=[
  {id:'boutique',name:'Pearl Boutique',tag:'FURNISHINGS & FINDS',desc:'Browse furniture and little finds for your cottage.',at:[30,26],tone:'#b9a0cd'},
  {id:'general_store',name:'General Store',tag:'PANTRY & SUPPLIES',desc:'Find everyday supplies around the village square.',at:[69,26],tone:'#daa56f'},
  {id:'craft_workshop',name:'Craft Workshop',tag:'TOOLS & HANDCRAFTS',desc:'Visit the workshop for handmade goods and supplies.',at:[21,43],tone:'#a4ad70'},
  {id:'flower_shop',name:'Florist',tag:'FLOWERS & GARDEN',desc:'Look for seasonal flowers, potted plants, and the florist beside the square.',at:[79,43],tone:'#8fad8b'},
  {id:'bakery',name:'Bakery',tag:'FRESH FROM THE OVEN',desc:'Follow the smell of fresh bread to the southwest side of the plaza.',at:[31,65],tone:'#db9a7e'},
  {id:'cafe',name:'Café',tag:'DRINKS & A QUIET SEAT',desc:'A cozy stop for a drink on the southeast side of the plaza.',at:[69,65],tone:'#8db0bb'}
];
const details={
 boutique:'<path d="M7 18h28l-3 6h-6l-2-3-4 3h-6l-2-3-3 2Z" fill="#e8c0d5" stroke="#775647"/><path d="m16 15 5 2 5-2-5-3Z" fill="#ffe7bb"/>',
 general_store:'<path d="M7 18H3v9h8v-8M4 21h6m-6 3h6" fill="#c29363" stroke="#775647" stroke-width="1.3"/><path d="M34 16h6v4h-6Z" fill="#ffe6ac"/>',
 craft_workshop:'<path d="M32 5h5v11h-5Z" fill="#b88c65" stroke="#775647" stroke-width="1.2"/><path d="M25 18h8v7h-8Z" fill="#b47e57"/><path d="m30 19-4 5m1-5 4 2" stroke="#fff4d7" stroke-width="1.2"/>',
 flower_shop:'<path d="M6 28h9l-2 4H8Zm24 0h8l-2 4h-4Z" fill="#a77252" stroke="#775647"/><path d="M7 28q2-7 6-2m17 2q3-7 7-2" fill="none" stroke="#6f8b61" stroke-width="2.5"/><circle cx="9" cy="24" r="2" fill="#f3a8af"/><circle cx="34" cy="24" r="2" fill="#f7c17c"/>',
 bakery:'<path d="M19 18q7-6 12 0v4H19Z" fill="#d19057" stroke="#775647" stroke-width="1.2"/><path d="m23 17 1 2m3-2 1 2" stroke="#fae9c3" stroke-width="1.1"/>',
 cafe:'<path d="M32 15h8v12h-8Z" fill="#b8d0cb" stroke="#775647" stroke-width="1.4"/><path d="M34 18h4v4q-2 2-4 0Z" fill="#fff1cf"/><path d="M4 28h9m-7 0v5m5-5v5" stroke="#775647" stroke-width="1.4"/>'
};
const icon=id=>'<svg viewBox="0 0 42 34" aria-hidden="true"><path d="M7 12h28v17l-14 4L7 28Z" fill="#f7dfad" stroke="#795549" stroke-width="1.55"/><path d="M21 16v16l14-4V13Z" fill="#d9ac84"/><path d="M3 14 13 3l16-1 10 12-19 2Z" fill="currentColor" stroke="#795549" stroke-width="1.55" stroke-linejoin="round"/><path d="M13 6h13M8 10h22" fill="none" stroke="#fff8dc" opacity=".66" stroke-linecap="round"/><path d="M13 28v-7h6v8M25 20h6v5h-6Z" fill="#779a84" stroke="#795549" stroke-width="1.1"/>'+details[id]+'</svg>';
export function createPlazaAtlas(doc=document,playerLocal=()=>null){
 const el=(tag,cls,text)=>{const x=doc.createElement(tag);if(cls)x.className=cls;if(text)x.textContent=text;return x;};
 const root=el('section','book-atlas'),map=el('div','atlas-picture'),detail=el('aside','atlas-detail');
 root.setAttribute('aria-label','Illustrated plaza map');
 const art=el('img','atlas-bg');art.alt='';art.src='./assets/ui/book/town-atlas.svg';map.append(art);
 const markers=[];
 const print=el('figure','atlas-postcard'),img=el('img','atlas-shop-photo');img.alt='';
 const post=el('span','atlas-postmark','✿');post.setAttribute('aria-hidden','true');print.append(img,post);
 const tag=el('p','atlas-label'),title=el('h3','atlas-name'),status=el('p','atlas-hours'),desc=el('p','atlas-copy'),pin=el('button','atlas-pin');
 pin.type='button';
 const hint=el('p','atlas-note','Your pin stays on this map while you play.');
 detail.append(print,tag,title,desc,status,pin,hint);
 const near=el('span','atlas-you');near.hidden=true;map.append(near);
 root.append(map,detail);
 let selected='flower_shop',pinned=null;
 function paint(){
   const p=PLACES.find(x=>x.id===selected);
   if(img.dataset.place!==p.id){img.src='./assets/ui/book/'+p.id+'.webp';img.dataset.place=p.id;}
   tag.textContent=p.tag;title.textContent=p.name;desc.textContent=p.desc;
   const open=shopOpen(p.id);status.replaceChildren(el('b','atlas-open'+(open?' is-open':''),open?'Open now':'Closed now'),el('span','atlas-shop-hours',shopHours(p.id)));
   const pl=playerLocal();const close=pl&&PLACES.find(x=>{const [a,b]=HUB_SHOPS[x.id].door;return Math.hypot(pl.x-a,pl.z-b)<5.5;});
   const nearBloom=pl&&Math.hypot(pl.x,pl.z)<8;near.hidden=!close&&!nearBloom;
   if(!near.hidden)near.textContent='Near '+(nearBloom?'the Bloom':close.name);
   pin.textContent=pinned===selected?'Remove pin':'Pin '+p.name;
   hint.textContent=pinned?'Pinned: '+PLACES.find(x=>x.id===pinned).name:'Tap a shop to see its details.';
   for(const [b,x] of markers){
     b.setAttribute('aria-pressed',String(x.id===selected));
     b.classList.toggle('is-pinned',x.id===pinned);
   }
 }
 for(const p of PLACES){
    const b=el('button','atlas-marker');b.type='button';b.style.left=p.at[0]+'%';b.style.top=p.at[1]+'%';b.style.color=p.tone;
    b.innerHTML=icon(p.id);
    b.append(el('span','',p.name));
    b.addEventListener('click',()=>{selected=p.id;paint();});
    map.append(b);markers.push([b,p]);
 }
 pin.addEventListener('click',()=>{pinned=pinned===selected?null:selected;paint();});
 // The illustrated map is intentionally schematic. Real shop hours and relative shop positions come from the live hub.
 if(!PLACES.every(p=>HUB_SHOPS[p.id]))throw Error('Plaza references must match the current shops');
 paint();
 return {root,refresh:paint};
}
