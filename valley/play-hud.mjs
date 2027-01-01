import {mountQuickTools,initWorldLabels,setWorldLabels} from './gameplay-tools.mjs?v=mobile-tools-1';
import {mountCafeAwardBook,awardArt} from './cafe-awards.mjs?v=awards-1';
import {installStorybookTheme,storyArt,navigationArt} from './storybook-ui.mjs?v=storybook-1';
import {mountFieldJournal} from './storybook-discoveries.mjs?v=hobbies-1';
import {mountMysticGifts} from './player-magic.mjs?v=friendship-wings-1';
import {readTravelState,REGIONS,BUS_STOPS} from './world-travel.mjs?v=transport-1';
import {readGateState,questView} from './waygate-quests.mjs?v=friendship-wings-1';
import {mountWaygateJournal,mountSeedlightWelcome} from './waygate-ui.mjs?v=friendship-wings-1';
import {mountJourney} from './adventure-journey.mjs?v=friendship-wings-1';
import {mountConnectedBag,connectedInventory} from './connected-bag.mjs?v=storybook-1';
import {homeBuildURL,readyHomesURL,homeLotName} from './home-navigation.mjs?v=interior-buy-1';
// One in-world interface across desktop and touch devices. Keep game systems and
// their controls intact; the HUD only reorganizes them.
export function mountPlayHud({getVisit=()=>({})}={}){
 const body=document.body,header=document.querySelector('body>header'),aside=document.querySelector('main>aside'),nav=document.querySelector('#zones'),stage=document.querySelector('#view,#stage'),toolstrip=stage?.querySelector('.controls,.overlay');
 if(!header||!aside||!stage)return;
 body.classList.add('sunpetal-play');installStorybookTheme(document);initWorldLabels(document);const toolbelt=mountQuickTools({stage,notify:t=>notify(t),onOpen:()=>showOverlay('section-tools')});
 function fitVisibleWorld(){
  const vv=window.visualViewport,w=Math.max(window.innerWidth||1,(vv?.width||0)+(vv?.offsetLeft||0)),h=Math.max(window.innerHeight||1,(vv?.height||0)+(vv?.offsetTop||0));
  body.style.setProperty('--hud-stage-width',Math.ceil(w)+'px');body.style.setProperty('--hud-stage-height',Math.ceil(h)+'px');
  const phone=/iPhone|iPod/i.test(navigator.userAgent||''),landscape=window.innerWidth>window.innerHeight;
  for(const [side,n] of Object.entries({top:phone?(landscape?20:59):0,bottom:phone?(landscape?22:34):0,left:phone&&landscape?59:0,right:phone&&landscape?59:0}))body.style.setProperty('--hud-fallback-'+side,n+'px');
 }
 fitVisibleWorld();window.addEventListener('resize',fitVisibleWorld);window.visualViewport?.addEventListener('resize',fitVisibleWorld);window.visualViewport?.addEventListener('scroll',fitVisibleWorld);window.addEventListener('pagehide',()=>{window.removeEventListener('resize',fitVisibleWorld);window.visualViewport?.removeEventListener('resize',fitVisibleWorld);window.visualViewport?.removeEventListener('scroll',fitVisibleWorld)},{once:true});
 const title=header.querySelector('h1'),isVillage=stage.id==='view',region=isVillage?'Sunpetal Village':(aside.querySelector('#title')?.textContent||'Sunpetal Valley');
 const brand=header.firstElementChild;brand.className='sunpetal-location';
 const crest=document.createElement('span');crest.className='sunpetal-seal';crest.append(storyArt(document,'icon-flower'));crest.setAttribute('aria-hidden','true');brand.prepend(crest);
 const name=document.createElement('div');name.className='sunpetal-location-name';name.innerHTML='<small>SUNPETAL VALLEY</small>';if(title){title.textContent=region;name.append(title)}brand.append(name);brand.querySelector('p')?.remove();
 const headTools=header.lastElementChild;headTools.className='sunpetal-header-tools';
 let wallet=header.querySelector('#wallet'),bag=header.querySelector('#bag');const switcher=header.querySelector('#player-switch'),regionalBag=!bag;
 if(regionalBag){wallet=document.createElement('span');wallet.id='wallet';wallet.setAttribute('aria-live','polite');headTools.prepend(wallet);const updateWallet=()=>{wallet.textContent='🐚 '+connectedInventory().shells.toLocaleString()+' shells'};updateWallet();window.addEventListener('sunpetal-economy-changed',updateWallet)}
 if(wallet){const syncWallet=()=>wallet.dataset.short=wallet.textContent.replace(/ shells?$/,'');syncWallet();new MutationObserver(syncWallet).observe(wallet,{childList:true,characterData:true,subtree:true})}
 const oldLinks=[...headTools.querySelectorAll('a')].filter(a=>a!==switcher);for(const link of oldLinks)link.remove();for(const node of [...headTools.childNodes])if(node.nodeType===Node.TEXT_NODE)node.remove();
 const buttons=document.createElement('div');buttons.className='sunpetal-header-buttons';headTools.append(buttons);
 function button(label,icon,aria,parent=buttons){const b=document.createElement('button');b.type='button';b.className='sunpetal-hud-button';b.innerHTML='<span class="hud-symbol" aria-hidden="true">'+icon+'</span><span class="hud-label">'+label+'</span>';if(navigationArt[label]){const symbol=b.querySelector('.hud-symbol');symbol.replaceChildren(storyArt(document,'icon-'+navigationArt[label]))}b.setAttribute('aria-label',aria||label);parent.append(b);return b}
 if(regionalBag){bag=button('Bag','▧','Open bag');}else if(bag){bag.classList.add('sunpetal-hud-button');bag.innerHTML='<span class="hud-symbol" aria-hidden="true">▧</span><span class="hud-label">Bag</span>';bag.setAttribute('aria-label','Open bag');bag.querySelector('.hud-symbol').replaceChildren(storyArt(document,'icon-bag'));buttons.append(bag)}
 const map=button('Map','✧','Open valley map');const menu=button('Menu','☰','Open game menu');
 const menuHead=document.createElement('div');menuHead.className='sunpetal-drawer-head';const h=document.createElement('div');h.innerHTML='<small>YOUR VALLEY</small><strong>Adventure journal</strong>';menuHead.append(h);
 const back=button('Back','‹','Back to main menu',menuHead);back.classList.add('menu-hub-back');back.hidden=true;back.onclick=()=>showOverlay('menu');const close=button('Close','×','Close game menu',menuHead);aside.prepend(menuHead);aside.classList.add('sunpetal-drawer');
 const hero=document.createElement('figure');hero.className='storybook-menu-hero';hero.setAttribute('aria-hidden','true');
 const landscape=document.createElement('img');landscape.src=new URL('./storybook-art/menu-landscape.webp',import.meta.url).href;landscape.alt='';landscape.loading='lazy';landscape.decoding='async';landscape.draggable=false;landscape.onerror=()=>{hero.hidden=true};hero.append(landscape);menuHead.after(hero);
 const quick=document.createElement('section');quick.className='sunpetal-quick-menu';quick.setAttribute('aria-label','Game options');hero.after(quick);const hub=document.createElement('section');hub.className='sunpetal-menu-hub';hub.setAttribute('aria-label','Main menu categories');hero.after(hub);const sectionDescription=document.createElement('p');sectionDescription.className='menu-section-description';sectionDescription.hidden=true;hub.after(sectionDescription);
 const collections=button('Collections','✿','Open illustrated field journal',quick);collections.onclick=()=>showOverlay('field');
 const awards=button('Café awards','✦','Open your café award collection',quick);awards.querySelector('.hud-symbol').replaceChildren(awardArt(document,'golden-sunflower','storybook-art'));awards.onclick=()=>showOverlay('awards');
 const cookbook=button('Cookbook','♨','Browse the illustrated cookbook',quick);cookbook.onclick=()=>{showOverlay(null);document.dispatchEvent(new Event('sunpetal-cookbook-browse'))};
 const wardrobe=button('Wardrobe','✿','Open shared wardrobe',quick);wardrobe.onclick=()=>{const page=new URL(location.href),biome=page.searchParams.get('biome');location.assign('../index.html?return='+(biome?'biome&biome='+encodeURIComponent(biome):'village')+'&v=friendship-wings-1')};
 const quests=button('Quests','✦','Open adventure quests',quick);const magic=button('Magic','✧','Open mystic gifts',quick);const save=button('Save','✓','Save your progress',quick);save.id='sunpetal-save';
 const together=button('Together','♡','Play together with your friend',quick);together.id='sunpetal-together';const syncTogether=()=>{const connected=body.dataset.coopStatus==='connected';together.querySelector('.hud-label').textContent=connected?'Together ✓':'Together';together.setAttribute('aria-label',connected?'Connected with your friend':'Play together with your friend')};new MutationObserver(syncTogether).observe(body,{attributes:true,attributeFilter:['data-coop-status']});syncTogether();together.onclick=()=>{setMenu(false);if(typeof window.sunpetalCoop?.open==='function')window.sunpetalCoop.open();else notify('Together is not available in this scene. Return to the valley.');};
 const home=button('Change house','⌂','Browse premade houses and manage your home',quick);home.id='sunpetal-ready-homes';home.onclick=()=>{setMenu(false);location.assign(readyHomesURL())};
 const editInterior=button('Edit my home','⌂','Edit the currently installed home or active custom layout',quick);editInterior.querySelector('.hud-symbol').replaceChildren(storyArt(document,'icon-home'));editInterior.onclick=()=>{setMenu(false);location.assign(homeBuildURL())};
 const buildHome=button('Build from scratch','▧','Choose an empty custom lot or continue a custom draft',quick);buildHome.id='sunpetal-build-home';buildHome.onclick=()=>{setMenu(false);location.assign(readyHomesURL()+'#start-fresh')};
 const full=button('Full screen','⛶','Toggle browser full screen',quick);if(!document.documentElement.requestFullscreen)full.hidden=true;
 if(switcher){switcher.className='sunpetal-player-switch';quick.append(switcher)}
 const returnLink=document.createElement('a');returnLink.className='sunpetal-player-switch';returnLink.textContent='Title screen';returnLink.href='../index.html?v=friendship-wings-1';quick.append(returnLink);
 // Preserve the original bag and map buttons and their bound mechanics, but place
 // them under the appropriate category rather than splitting the header.
 bag.dataset.menuGroup='collections';quick.prepend(bag);map.dataset.menuGroup='adventures';quick.append(map);
 if(!regionalBag)bag.addEventListener('click',()=>showOverlay(null),{capture:true});
 const groups={home:[editInterior,home,buildHome],tools:[],collections:[collections,awards,bag],cookbook:[cookbook],adventures:[quests,magic,map],wardrobe:[wardrobe,switcher],together:[together],settings:[save,full,returnLink]};
 const specs=[
  ['home','Home & Building','home','Choose a home, edit your interior or build a custom home.'],
  ['tools','Tools & Hobbies','bag','Use your garden, shovel, watering can, nearby finds and fishing rod wherever supported.'],
  ['collections','Collections','forage','Open your illustrated field journal, café awards or satchel.'],
  ['cookbook','Cookbook','cook','Browse your illustrated recipe book. Visit a stove to prepare a meal.'],
  ['adventures','Adventures','map','Explore the valley, meet neighbors, follow quests and visit waygates.'],
  ['wardrobe','Wardrobe','flower','Choose your outfit or change player.'],
  ['together','Together','heart','Connect with your friend and explore together.'],
  ['settings','Settings','save','Save progress, adjust the view and set floating labels.']
 ];
 for(const [id,title,icon] of specs){const b=button(title,'✦','Open '+title,hub);b.querySelector('.hud-symbol').replaceChildren(storyArt(document,'icon-'+icon));b.onclick=()=>showOverlay('section-'+id)}
 for(const [group,nodes] of Object.entries(groups))for(const el of nodes)if(el)el.dataset.menuGroup=group;
 const decorateShortcut=button('Decorate world','✿','Open world build mode',quick);decorateShortcut.dataset.menuGroup='home';decorateShortcut.onclick=()=>{showOverlay(null);document.getElementById('buildMode')?.click()};
 const toolLinks=new Map();
 for(const [id,label] of [['garden','Garden'],['dig','Shovel'],['water','Watering can'],['gather','Gather nearby'],['net','Butterfly net'],['fish','Fishing rod'],['harvest','Harvest crop']]){
  const b=button(label,'✿','Use '+label,quick);b.dataset.menuGroup='tools';b.querySelector('.hud-symbol').replaceChildren(storyArt(document,'icon-'+(id==='fish'?'fish':id==='garden'||id==='harvest'?'crop':'forage')));b.hidden=true;b.onclick=()=>{showOverlay(null);toolbelt.use(id)};toolLinks.set(id,b);
 }
 const labelToggle=button('Floating labels','✧','Toggle floating world labels',quick);labelToggle.dataset.menuGroup='settings';
 const updateLabelToggle=()=>{const on=body.dataset.worldLabels==='true';labelToggle.querySelector('.hud-label').textContent='Floating labels: '+(on?'On':'Off');labelToggle.setAttribute('aria-pressed',String(on));const old=document.getElementById('pins');if(old)old.setAttribute('aria-pressed',String(on))};
 labelToggle.onclick=()=>setWorldLabels(body.dataset.worldLabels!=='true',document);document.addEventListener('sunpetal-world-labels',updateLabelToggle);updateLabelToggle();
 const toast=document.createElement('div');toast.className='sunpetal-toast';toast.hidden=true;toast.setAttribute('role','status');stage.append(toast);
 let toastTimer;function notify(text){toast.textContent=text;toast.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,2200)}
 const journeyStyle=document.createElement('link');journeyStyle.rel='stylesheet';journeyStyle.href='./adventure-journey.css?v=friendship-wings-1';document.head.append(journeyStyle);
 const journey=mountJourney({aside,stage,notify,region:isVillage?'village':new URL(location.href).searchParams.get('biome')||'meadow'});
 const worldRegion=isVillage?'village':new URL(location.href).searchParams.get('biome')||'meadow';
 const gateJournal=mountWaygateJournal({aside,stage,notify,region:worldRegion,onOpen:()=>showOverlay('section-adventures')});
 quests.onclick=()=>gateJournal.show();const gifts=mountMysticGifts({aside,profile:()=>readTravelState().player,notify});magic.onclick=()=>gifts.show();
 const connectedBag=regionalBag?mountConnectedBag(aside):null;const fieldJournal=mountFieldJournal(aside,{onBack:()=>showOverlay('menu')});const awardBook=mountCafeAwardBook(aside,{profile:()=>readTravelState().player,onBack:()=>showOverlay('menu')});document.addEventListener('sunpetal-open-cafe-awards',()=>showOverlay('awards'));
 let saveDialog;save.onclick=async()=>{try{const {mountSaveDialog}=await import('./save-system.mjs?v=coop-1');saveDialog??=mountSaveDialog({getVisit});saveDialog.show()}catch(e){console.warn('Save unavailable',e);notify('Saving is unavailable right now.')}};
 const fullscreen=()=>{full.querySelector('.hud-label').textContent=document.fullscreenElement?'Exit full screen':'Full screen';full.setAttribute('aria-pressed',String(!!document.fullscreenElement))};full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){notify('Full screen is not available in this browser.')}fullscreen()};
 document.addEventListener('fullscreenchange',fullscreen);
 const guideAnchor=document.createElement('div');guideAnchor.className='sunpetal-guide-anchor';body.append(guideAnchor);
 const menuBackdrop=document.createElement('button');menuBackdrop.className='sunpetal-menu-backdrop';menuBackdrop.hidden=true;menuBackdrop.setAttribute('aria-label','Close menu or map');document.querySelector('main').append(menuBackdrop);
 let mapPanel=nav;if(!mapPanel){mapPanel=document.createElement('nav');mapPanel.id='zones';mapPanel.setAttribute('aria-label','Valley map');body.insertBefore(mapPanel,document.querySelector('main'))}mapPanel.replaceChildren();
 const label=document.createElement('div');label.className='sunpetal-map-note';label.innerHTML='<strong>Explore the Valley</strong><span>Choose Waygate or Bus to move to its stop and select an unlocked destination.</span>';mapPanel.append(label);
 const go=button('Waygate','✧','Choose a waygate destination',mapPanel);go.onclick=()=>{setMap(false);document.querySelector('.waygate-approach')?.click()};for(const [i,stop] of (BUS_STOPS[worldRegion]??[]).entries()){const bus=button(BUS_STOPS[worldRegion].length>1?stop.label:'Bus','↝','Choose a bus destination from '+stop.label,mapPanel);bus.onclick=()=>{setMap(false);document.querySelectorAll('.bus-stops button')[i]?.click()}}
 const regionList=document.createElement('div');regionList.className='waygate-map-regions';mapPanel.append(regionList);
 function renderRegionMap(){regionList.replaceChildren();const profile=readTravelState().player,s=readGateState(profile);for(const [id,reg] of Object.entries(REGIONS)){const row=document.createElement('div'),name=document.createElement('strong'),status=document.createElement('span');row.className='waygate-map-region';name.textContent=reg.label;const isOpen=s.unlocked.includes(id);status.textContent=id===worldRegion?'You are here':isOpen?'✦ Open':'🔒 Sealed';row.append(name,status);if(!isOpen){const hint=document.createElement('small');hint.textContent=questView(id,profile)?.nextObjective||'Find its relic';row.append(hint)}regionList.append(row)}}renderRegionMap();document.addEventListener('sunpetal-waygate-changed',renderRegionMap);
 const mapBack=button('Back','‹','Back to main menu',mapPanel);mapBack.onclick=()=>showOverlay('menu');const mapClose=button('Close','×','Close valley map',mapPanel);mapClose.classList.add('sunpetal-map-close');
 // Keep both panels and the dimmer in a single, explicit hit-test state.
 // The dimmer belongs inside main: a fixed main is its own stacking context,
 // so a body-level dimmer would sit above a descendant drawer even at z-index 14.
 let overlay=null;
 function showOverlay(next){
  overlay=next;
  if(next){setCamera(false);setGuide(false)}
  const onlyBag=next==='bag',field=next==='field',awardsMode=next==='awards',section=typeof next==='string'&&next.startsWith('section-')?next.slice(8):null,journal=next==='menu'||onlyBag||field||awardsMode||!!section,valleyMap=next==='map';if(valleyMap)renderRegionMap();
  const sectionData=specs.find(v=>v[0]===section);aside.dataset.menuSection=onlyBag?'bag':field?'field':awardsMode?'awards':section||'hub';hub.hidden=next!=='menu';back.hidden=!(onlyBag||field||awardsMode||section);sectionDescription.hidden=!sectionData;sectionDescription.textContent=sectionData?.[3]||'';
  if(section==='tools'){for(const [id,el] of toolLinks){el.hidden=!toolbelt.available(id);const label=toolbelt.label(id);if(label)el.querySelector('.hud-label').textContent=label}}
  aside.classList.toggle('bag-only',onlyBag);aside.classList.toggle('field-only',field);aside.classList.toggle('awards-only',awardsMode);fieldJournal.show(field);awardBook.show(awardsMode);if(connectedBag){connectedBag.section.hidden=!onlyBag;if(onlyBag)connectedBag.render()}
  h.querySelector('strong').textContent=onlyBag?'Your satchel':field?'Your collections':awardsMode?'Your café awards':sectionData?.[1]||'Sunpetal Valley';
  body.dataset.hudMenu=String(journal);body.dataset.hudMap=String(valleyMap);
  menu.setAttribute('aria-expanded',String(journal));map.setAttribute('aria-expanded',String(valleyMap));
  aside.inert=!journal;aside.setAttribute('aria-hidden',String(!journal));
  mapPanel.inert=!valleyMap;mapPanel.setAttribute('aria-hidden',String(!valleyMap));
  menuBackdrop.hidden=!next;menuBackdrop.inert=!next;
  if(journal)aside.scrollTop=0;
 }
 function setMenu(on){if(on)showOverlay('menu');else if(overlay==='menu'||overlay==='bag'||overlay==='field'||overlay==='awards'||overlay?.startsWith('section-'))showOverlay(null)}
 function setMap(on){if(on)showOverlay('map');else if(overlay==='map')showOverlay(null)}
 if(regionalBag)bag.onclick=()=>showOverlay(overlay==='bag'?null:'bag');menu.onclick=()=>showOverlay(overlay==='menu'?null:'menu');map.onclick=()=>showOverlay(overlay==='map'?null:'map');close.onclick=()=>showOverlay(null);mapClose.onclick=()=>showOverlay(null);menuBackdrop.onclick=()=>showOverlay(null);
 const camera=button('Camera','◉','Show camera controls',toolstrip);camera.classList.add('sunpetal-camera-toggle');camera.setAttribute('aria-expanded','false');
 const cameraTray=document.createElement('section');cameraTray.className='sunpetal-camera-tray';cameraTray.id='sunpetal-camera-tray';cameraTray.hidden=true;cameraTray.setAttribute('aria-label','Camera and view controls');body.append(cameraTray);camera.setAttribute('aria-controls',cameraTray.id);
 const trayHead=document.createElement('div');trayHead.className='camera-tray-head';trayHead.innerHTML='<strong>Camera & view</strong>';cameraTray.append(trayHead);
 const trayClose=document.createElement('button');trayClose.type='button';trayClose.className='camera-tray-close';trayClose.textContent='×';trayClose.setAttribute('aria-label','Close camera controls');trayHead.append(trayClose);
 const trayGrid=document.createElement('div');trayGrid.className='camera-tray-grid';cameraTray.append(trayGrid);
 function setCamera(on){body.dataset.hudTools=String(on);camera.setAttribute('aria-expanded',String(on));camera.setAttribute('aria-label',on?'Hide camera controls':'Show camera controls');cameraTray.hidden=!on;if(on)setGuide(false)}
 camera.onclick=()=>setCamera(body.dataset.hudTools!=='true');trayClose.onclick=()=>setCamera(false);
 for(const [id,label] of Object.entries({walk:'Explore',regionWalk:'Explore',overview:'Overview',focus:'Landmarks',top:'Overhead',pins:'Landmark names',night:'Night',skyView:'Look up',exteriors:'Exteriors',interiors:'Interiors',treeView:'Tree view',buildMode:'Decorate'})){const b=document.getElementById(id);if(b&&id!=='night')b.textContent=label}
 const pins=document.getElementById('pins');if(pins){pins.onclick=()=>setWorldLabels(body.dataset.worldLabels!=='true',document);pins.textContent='Floating labels';pins.setAttribute('aria-pressed',String(body.dataset.worldLabels==='true'))}
 // Primary movement controls stay on-screen. Less common camera settings live
 // in a bounded popover instead of competing with the world and guide.
 const decorate=document.getElementById('buildMode');if(decorate){decorate.classList.add('sunpetal-decorate-button');decorate.textContent='✿ Decorate';decorate.addEventListener('click',()=>{setMap(false);setMenu(false);setCamera(false);setGuide(false)})}
 const zoomGroup=document.createElement('div');zoomGroup.className='sunpetal-zoom';zoomGroup.setAttribute('role','group');zoomGroup.setAttribute('aria-label','Camera zoom');
 const zoomIn=stage.querySelector('#zoomIn,#plus'),zoomOut=stage.querySelector('#zoomOut,#minus');
 if(zoomIn&&zoomOut){zoomIn.setAttribute('aria-label','Zoom in');zoomOut.setAttribute('aria-label','Zoom out');zoomGroup.append(zoomOut,zoomIn);toolstrip.append(zoomGroup)}
 for(const b of [...toolstrip.querySelectorAll(':scope > button')]){if(b===camera||b===decorate)continue;if(b.id==='bloom'){b.hidden=true;continue}trayGrid.append(b)}
 const guide=document.querySelector('.sunpetal-tutorial');
 const guideChip=button('Guide','✦','Open Seedlight guide',guideAnchor);guideChip.classList.add('sunpetal-guide-chip');guideChip.setAttribute('aria-expanded','false');
 let guideBody=null,guideHide=null;
 function setGuide(on){if(!guide)return;guide.hidden=!on;guideChip.setAttribute('aria-expanded',String(on));guideChip.setAttribute('aria-label',on?'Close Seedlight guide':'Open Seedlight guide');body.dataset.hudGuide=String(on);if(on){if(guideBody?.hidden)guideHide?.click();}}
 if(guide){guideAnchor.append(guide);guide.id='sunpetal-guide-popover';guideChip.setAttribute('aria-controls',guide.id);guideBody=guide.querySelector('[data-tutorial-body]');guideHide=guide.querySelector('[data-tutorial-hide]');guideHide?.addEventListener('click',()=>{if(guideBody?.hidden)setGuide(false)});const progress=guide.querySelector('[data-tutorial-progress]');const syncProgress=()=>{guideChip.querySelector('.hud-label').textContent='Guide'};if(progress)new MutationObserver(syncProgress).observe(progress,{childList:true,characterData:true,subtree:true});syncProgress();guideChip.onclick=()=>{const on=guide.hidden;setCamera(false);setGuide(on)};setGuide(false)}else guideAnchor.hidden=true;
 stage.addEventListener('pointerdown',e=>{if(e.target?.tagName==='CANVAS'){setCamera(false);setGuide(false)}},{passive:true});
 // Let scrolling drawers receive taps without walking; close them when a travel
 // shortcut is used or a shop/menu action takes the player back into the world.
 aside.addEventListener('click',e=>{if(e.target.closest('.waygate-approach,.waygate-open,.bus-open,.bus-stops button,#shops button,#poi button,#arrival,#enterVillage,#homes,.reset-finds'))setMenu(false)},{capture:true});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){setMenu(false);setMap(false);setCamera(false);setGuide(false)}});
 showOverlay(null);fullscreen();setCamera(false);setGuide(false);body.dataset.hudReady='true';window.addEventListener('sunpetal-economy-changed',()=>{if(overlay==='bag')connectedBag?.render();journey.render()});
 mountSeedlightWelcome({stage,region:worldRegion,notify});
 return{setMenu,setMap,notify,tools:toolbelt};
}
