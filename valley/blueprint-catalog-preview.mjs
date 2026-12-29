import {currentHome} from './home-selection.mjs?v=unified-homes-1';
import {homeLotPlayer,homeLotName,homeBuildURL,villageHomeURL} from './home-navigation.mjs?v=build-v3';
import {ACTIVATION_ENABLED} from './blueprints/release.mjs';
import {activeBlueprint,setActiveBlueprint} from './blueprints/production-state.mjs';
import {draftSummary} from './blueprints/draft-state.mjs?v=finish-workshop-1';
const $=id=>document.getElementById(id),ownerSel=$('owner'),status=$('status');
let owner=homeLotPlayer(new URLSearchParams(location.search).get('player')??undefined),index=[],pending;
ownerSel.value=owner;
const link=(text,url)=>{const a=document.createElement('a');a.className='nav';a.textContent=text;a.href=url;return a};
const url=(h,mode)=>'./blueprint-home.html?player='+owner+'&home='+h.id+'&mode='+mode+'&v=finish-workshop-1';
function cancel(){$('confirm').hidden=true;pending=null}
function render(){
 cancel();const bp=activeBlueprint(owner),legacy=currentHome(owner),active=bp?{id:bp.home,name:bp.name}:legacy;
 $('current').textContent=homeLotName(owner)+'’s active home: '+(active?.name||'Empty lot');
 $('return').href=villageHomeURL(owner);$('custom').href=homeBuildURL(owner);$('cards').replaceChildren();
 if(bp){const restore=document.createElement('button');restore.textContent='Restore previous saved home';restore.onclick=()=>{if(confirm('Restore your previous house or workshop? Blueprint edits will remain saved.')){if(setActiveBlueprint(owner,null))render();else status.textContent='Could not restore saved home'}};$('cards').append(restore)}
 for(const h of index){const card=document.createElement('article');card.className='card'+(active?.id===h.id?' current':'');card.dataset.home=h.id;const im=document.createElement('img');im.className='picture';im.src='./blueprints/thumbs/'+h.id+'.webp';im.alt=h.name;im.loading='lazy';const title=document.createElement('h2');title.textContent=h.name;const p=document.createElement('p');p.textContent='Approved modular cottage · individually placed furnishings';const details=document.createElement('small');details.textContent=(Array.isArray(h.authoredFloorElevations)?h.authoredFloorElevations.length:1)+' floor(s) · '+h.sizeGame[0].toFixed(1)+' × '+h.sizeGame[2].toFixed(1)+' m';const controls=document.createElement('div');controls.className='actions';controls.append(link('3D preview',url(h,'preview')));const draft=draftSummary(owner,h),finish=link(draft.count?'Continue draft · '+draft.count:'Finish home',url(h,'edit'));finish.style.background='#e1edd9';controls.append(finish);if(draft.ready){const ready=document.createElement('small');ready.textContent='✓ Draft marked ready for review';controls.append(ready)}
 if(h.id==='H01'){controls.append(link('Walk through',url(h,'walk')));const use=document.createElement('button');use.textContent=active?.id===h.id?'Current home':ACTIVATION_ENABLED?'Use this home':'Activation after phone test';use.className='primary';use.disabled=!ACTIVATION_ENABLED||active?.id===h.id;use.onclick=()=>{pending=h;$('confirm-text').textContent='Use '+h.name+' on '+homeLotName(owner)+'’s lot? Your previous home and workshop stay saved. Activate only after you verify this home opens in 3D.';$('confirm').hidden=false;$('confirm').scrollIntoView({block:'nearest'});};controls.append(use);}else{const v=document.createElement('small');v.textContent='Furniture workshop available · walking tests pending.';controls.append(v)}
 card.append(im,title,p,details,controls);$('cards').append(card)}
 document.body.dataset.homeCatalogCount=String(index.length)
}
$('owner').onchange=()=>{owner=homeLotPlayer(ownerSel.value);render()};
$('cancel').onclick=cancel;
$('confirm-use').onclick=()=>{if(!pending)return;location.assign(url(pending,'activate'))};
try{const r=await fetch('./blueprints/catalog/index.json');if(!r.ok)throw Error('Catalog unavailable');index=await r.json();render()}catch(e){status.textContent='New catalog could not load: '+e.message;render()}
