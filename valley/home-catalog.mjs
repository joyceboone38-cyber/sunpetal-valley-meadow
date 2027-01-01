import {homeLotPlayer,homeLotName,homeBuildURL,customWorkshopURL,villageHomeURL} from './home-navigation.mjs?v=interior-buy-1';
import {ensureReadyBlueprint,activateReadyBlueprint,readyInteriorURL,READY_BLUEPRINTS,isWorkshopLot} from './ready-blueprints.mjs?v=interior-buy-1';
import {workshopDraftExists,hasWorkshopArchive} from './workshop-choice.mjs?v=home-choice-1';
const $=id=>document.getElementById(id),ownerSelect=$('owner'),status=$('status');
let owner=homeLotPlayer(new URLSearchParams(location.search).get('player')??undefined),index=[],pending=null;
ownerSelect.value=owner;
const link=(text,url,primary=false)=>{const a=document.createElement('a');a.className='nav'+(primary?' interior-edit':'');a.textContent=text;a.href=url;return a};
function cancel(){$('confirm').hidden=true;pending=null}
function render(){
 cancel();const active=ensureReadyBlueprint(owner),workshop=isWorkshopLot(owner);
 $('current').textContent=homeLotName(owner)+'’s active home: '+(active?.name||(workshop?'Custom workshop layout':'Choose a house'));
 $('return').href=villageHomeURL(owner);$('custom').href=customWorkshopURL(owner);$('start-fresh').href=customWorkshopURL(owner,true);$('custom').textContent=workshop?'Edit custom layout':workshopDraftExists(owner)?'Continue custom draft':'Open custom workshop';$('custom').hidden=!workshop&&!workshopDraftExists(owner)&&!hasWorkshopArchive(owner);$('cards').replaceChildren();
 const editLink=$('edit-current');editLink.hidden=!active&&!workshop;editLink.href=homeBuildURL(owner);editLink.textContent=workshop?'Edit current layout':'Edit current home';
 for(const h of index){
  const isActive=active?.home===h.id,card=document.createElement('article');card.className='card'+(isActive?' current':'');card.dataset.home=h.id;
  const im=document.createElement('img');im.className='picture';im.src='./blueprints/thumbs/'+h.id+'.webp';im.alt=h.name;im.loading='lazy';
  const title=document.createElement('h2');title.textContent=h.name;const desc=document.createElement('p');desc.textContent='Fully furnished · editable interior and working kitchen.';
  const details=document.createElement('small');details.textContent=(Array.isArray(h.authoredFloorElevations)?h.authoredFloorElevations.length:1)+' floor(s) · '+h.sizeGame[0].toFixed(1)+' × '+h.sizeGame[2].toFixed(1)+' m';
  const controls=document.createElement('div');controls.className='actions';
  if(isActive){controls.append(link('Edit current home',readyInteriorURL(owner,h,'edit',true),true),link('Enter home',readyInteriorURL(owner,h,'walk',true)));const label=document.createElement('span');label.textContent='✓ Current house';label.className='active-home-label';controls.append(label)}
  else{controls.append(link('3D preview',readyInteriorURL(owner,h,'preview',false)),link('Walk through',readyInteriorURL(owner,h,'walk',false)));const use=document.createElement('button');use.type='button';use.className='primary';use.textContent='Use this house';use.onclick=()=>{pending=h;$('confirm-text').textContent='Put '+h.name+' on '+homeLotName(owner)+'’s lot? Their previous ready selection, furniture edits and custom workshop are kept. You can switch houses again anytime.';$('confirm').hidden=false;$('confirm').scrollIntoView({block:'nearest'});$('confirm-use').focus()};controls.append(use)}
  card.append(im,title,desc,details,controls);$('cards').append(card)
 }
 document.body.dataset.homeCatalogCount=String(index.length)
}
ownerSelect.onchange=()=>{owner=homeLotPlayer(ownerSelect.value);status.textContent='';render()};
$('cancel').onclick=cancel;
$('confirm-use').onclick=()=>{if(!pending)return;const h=pending,chosen=activateReadyBlueprint(owner,h);if(!chosen){status.textContent='Could not save the house choice. Your previous selection is unchanged.';return}render();status.textContent=h.name+' is now on '+homeLotName(owner)+'’s lot. Enter or edit it from the current card.';document.querySelector('.card.current')?.scrollIntoView({block:'nearest'})};
try{const response=await fetch('./blueprints/catalog/index.json?v=actual-edit-1');if(!response.ok)throw Error('Catalog unavailable');const actual=await response.json();index=actual.filter(h=>READY_BLUEPRINTS.some(s=>s.home===h.id&&s.version===h.version));if(index.length!==8)throw Error('Some approved homes could not be loaded.');render()}catch(e){status.textContent='Premade catalog could not load: '+e.message;render()}
