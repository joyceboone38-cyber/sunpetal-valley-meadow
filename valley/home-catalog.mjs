import {HOME_OPTIONS,currentHome,selectReadyHome} from './home-selection.mjs?v=unified-homes-1';
import {homeLotPlayer,homeLotName,homeBuildURL,villageHomeURL} from './home-navigation.mjs?v=unified-homes-1';
const $=id=>document.getElementById(id);
let owner=homeLotPlayer(new URLSearchParams(location.search).get('player')??undefined),pending=null;
$('owner').value=owner;
function cancel(){$('confirm').hidden=true;pending=null;}
function render(){
 cancel();const active=currentHome(owner);
 $('current').textContent=homeLotName(owner)+'’s active home: '+(active?.name||'Empty lot');
 $('return').href=villageHomeURL(owner);$('custom').href=homeBuildURL(owner);
 $('cards').replaceChildren();
 for(const h of HOME_OPTIONS){
  const card=document.createElement('article');card.className='card'+(active?.id===h.id?' current':'');card.dataset.home=h.id;
  if(h.thumb){const img=document.createElement('img');img.className='picture';img.src=h.thumb;img.alt=h.name+' exterior';img.loading='lazy';card.append(img)}
  else{const art=document.createElement('div');art.className='swatches';art.setAttribute('aria-label','House palette preview');for(const k of ['body','trim','roof'])art.style.setProperty('--'+k,h[k]);art.innerHTML='<div class="house"><div class="windows"><i></i><i></i></div></div>';card.append(art)}
  const title=document.createElement('h2');title.textContent=h.name;const desc=document.createElement('p');desc.textContent=h.description;
  const details=document.createElement('small');details.textContent=h.floors+' floor'+(h.floors===1?'':'s')+' · '+h.width+' × '+h.depth+' m';
  const actions=document.createElement('div');actions.className='actions';
  const use=document.createElement('button');use.className='primary';use.type='button';use.textContent=active?.id===h.id?'Current house':'Use this house';use.disabled=active?.id===h.id;
  use.onclick=()=>{pending=h;$('confirm-text').textContent='Use '+h.name+' on '+homeLotName(owner)+'’s lot? This replaces the active house, not the other player’s home or the saved custom design.';$('confirm').hidden=false;$('confirm').scrollIntoView({behavior:'smooth',block:'nearest'});$('confirm-use').focus()};
  if(h.kind==='classic'){const preview=document.createElement('a');preview.className='nav';preview.textContent='3D preview';preview.href='./player-homes.html?player='+owner+'&home='+encodeURIComponent(h.id)+'&mode=preview&v=unified-homes-1';actions.append(preview)}
  actions.append(use);card.append(title,desc,details,actions);$('cards').append(card)
 }
 document.body.dataset.homeCatalogCount=String(HOME_OPTIONS.length)
}
$('owner').onchange=()=>{owner=homeLotPlayer($('owner').value);$('status').textContent='';render()};
$('cancel').onclick=cancel;
$('confirm-use').onclick=()=>{if(!pending)return;const h=pending;if(!selectReadyHome(owner,h.id)){$('status').textContent='Could not save the house choice. Please try again.';return}render();$('status').textContent=h.name+' is now saved for '+homeLotName(owner)+'. Return to the village to see it.';};
render();
