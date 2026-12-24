// One in-world interface across desktop and touch devices. Keep game systems and
// their controls intact; the HUD only reorganizes them.
export function mountPlayHud({getVisit=()=>({})}={}){
 const body=document.body,header=document.querySelector('body>header'),aside=document.querySelector('main>aside'),nav=document.querySelector('#zones'),stage=document.querySelector('#view,#stage'),toolstrip=stage?.querySelector('.controls,.overlay');
 if(!header||!aside||!stage)return;
 body.classList.add('sunpetal-play');
 const title=header.querySelector('h1'),isVillage=stage.id==='view',region=isVillage?'Sunpetal Village':(aside.querySelector('#title')?.textContent||'Sunpetal Valley');
 const brand=header.firstElementChild;brand.className='sunpetal-location';
 const crest=document.createElement('span');crest.className='sunpetal-seal';crest.textContent='✿';crest.setAttribute('aria-hidden','true');brand.prepend(crest);
 const name=document.createElement('div');name.className='sunpetal-location-name';name.innerHTML='<small>SUNPETAL VALLEY</small>';if(title){title.textContent=region;name.append(title)}brand.append(name);brand.querySelector('p')?.remove();
 const headTools=header.lastElementChild;headTools.className='sunpetal-header-tools';
 const wallet=header.querySelector('#wallet'),bag=header.querySelector('#bag'),switcher=header.querySelector('#player-switch');
 if(wallet){const syncWallet=()=>wallet.dataset.short=wallet.textContent.replace(/ shells?$/,'');syncWallet();new MutationObserver(syncWallet).observe(wallet,{childList:true,characterData:true,subtree:true})}
 const oldLinks=[...headTools.querySelectorAll('a')].filter(a=>a!==switcher);for(const link of oldLinks)link.remove();for(const node of [...headTools.childNodes])if(node.nodeType===Node.TEXT_NODE)node.remove();
 const buttons=document.createElement('div');buttons.className='sunpetal-header-buttons';headTools.append(buttons);
 function button(label,icon,aria,parent=buttons){const b=document.createElement('button');b.type='button';b.className='sunpetal-hud-button';b.innerHTML='<span class="hud-symbol" aria-hidden="true">'+icon+'</span><span class="hud-label">'+label+'</span>';b.setAttribute('aria-label',aria||label);parent.append(b);return b}
 if(bag){bag.classList.add('sunpetal-hud-button');bag.innerHTML='<span class="hud-symbol" aria-hidden="true">▧</span><span class="hud-label">Bag</span>';bag.setAttribute('aria-label','Open bag');buttons.append(bag)}
 const map=button('Map','✧','Open valley map');const menu=button('Menu','☰','Open game menu');
 const menuHead=document.createElement('div');menuHead.className='sunpetal-drawer-head';const h=document.createElement('div');h.innerHTML='<small>YOUR VALLEY</small><strong>Adventure journal</strong>';menuHead.append(h);
 const close=button('Close','×','Close game menu',menuHead);aside.prepend(menuHead);aside.classList.add('sunpetal-drawer');
 const quick=document.createElement('section');quick.className='sunpetal-quick-menu';quick.setAttribute('aria-label','Game options');menuHead.after(quick);
 const wardrobe=button('Wardrobe','✿','Open shared wardrobe',quick);wardrobe.onclick=()=>{const page=new URL(location.href),biome=page.searchParams.get('biome');location.assign('../index.html?return='+(biome?'biome&biome='+encodeURIComponent(biome):'village')+'&v=compact-hud-1')};
 const save=button('Save','✓','Save your progress',quick);save.id='sunpetal-save';
 const together=button('Together','♡','Play together with your friend',quick);together.id='sunpetal-together';const syncTogether=()=>{const connected=body.dataset.coopStatus==='connected';together.querySelector('.hud-label').textContent=connected?'Together ✓':'Together';together.setAttribute('aria-label',connected?'Connected with your friend':'Play together with your friend')};new MutationObserver(syncTogether).observe(body,{attributes:true,attributeFilter:['data-coop-status']});syncTogether();together.onclick=()=>{setMenu(false);if(typeof window.sunpetalCoop?.open==='function')window.sunpetalCoop.open();else notify('Together is not available in this scene. Return to the valley.');};
 const home=button('Homes','⌂','Visit your home options',quick);home.onclick=()=>location.assign('./player-homes.html');if(!isVillage)home.hidden=true;
 const full=button('Full screen','⛶','Toggle browser full screen',quick);if(!document.documentElement.requestFullscreen)full.hidden=true;
 if(switcher){switcher.className='sunpetal-player-switch';quick.append(switcher)}
 const returnLink=document.createElement('a');returnLink.className='sunpetal-player-switch';returnLink.textContent='Title screen';returnLink.href='../index.html?v=compact-hud-1';quick.append(returnLink);
 const toast=document.createElement('div');toast.className='sunpetal-toast';toast.hidden=true;toast.setAttribute('role','status');stage.append(toast);
 let toastTimer;function notify(text){toast.textContent=text;toast.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,2200)}
 let saveDialog;save.onclick=async()=>{try{const {mountSaveDialog}=await import('./save-system.mjs?v=coop-1');saveDialog??=mountSaveDialog({getVisit});saveDialog.show()}catch(e){console.warn('Save unavailable',e);notify('Saving is unavailable right now.')}};
 const fullscreen=()=>{full.querySelector('.hud-label').textContent=document.fullscreenElement?'Exit full screen':'Full screen';full.setAttribute('aria-pressed',String(!!document.fullscreenElement))};full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){notify('Full screen is not available in this browser.')}fullscreen()};
 document.addEventListener('fullscreenchange',fullscreen);
 const guideAnchor=document.createElement('div');guideAnchor.className='sunpetal-guide-anchor';body.append(guideAnchor);
 const menuBackdrop=document.createElement('button');menuBackdrop.className='sunpetal-menu-backdrop';menuBackdrop.hidden=true;menuBackdrop.setAttribute('aria-label','Close menu or map');body.append(menuBackdrop);
 let mapPanel=nav;if(!mapPanel){mapPanel=document.createElement('nav');mapPanel.id='zones';mapPanel.setAttribute('aria-label','Valley map');body.insertBefore(mapPanel,document.querySelector('main'));const label=document.createElement('div');label.className='sunpetal-map-note';label.innerHTML='<strong>Explore the Valley</strong><span>Travel by the waygate or catch a bus at the village stop.</span>';mapPanel.append(label);const go=button('Waygate','✧','Approach the waygate',mapPanel),bus=button('Bus stop','↝','Approach the bus stop',mapPanel);go.onclick=()=>{setMap(false);document.querySelector('.waygate-approach')?.click()};bus.onclick=()=>{setMap(false);document.querySelector('.bus-stops button')?.click()};}
 else{const note=document.createElement('div');note.className='sunpetal-map-note';note.innerHTML='<strong>Explore the Valley</strong><span>Choose a region.</span>';mapPanel.prepend(note)}
 const mapClose=button('Close','×','Close valley map',mapPanel);mapClose.classList.add('sunpetal-map-close');
 function setMenu(on){if(on){setMap(false);setCamera(false);setGuide(false)}body.dataset.hudMenu=String(on);menu.setAttribute('aria-expanded',String(on));menuBackdrop.hidden=!on&&body.dataset.hudMap!=='true';if(on)aside.scrollTop=0}
 function setMap(on){if(on){setMenu(false);setCamera(false);setGuide(false)}body.dataset.hudMap=String(on);map.setAttribute('aria-expanded',String(on));menuBackdrop.hidden=!on&&body.dataset.hudMenu!=='true'}
 menu.onclick=()=>setMenu(body.dataset.hudMenu!=='true');map.onclick=()=>setMap(body.dataset.hudMap!=='true');close.onclick=()=>setMenu(false);mapClose.onclick=()=>setMap(false);menuBackdrop.onclick=()=>{setMenu(false);setMap(false)};
 const camera=button('Camera','◉','Show camera controls',toolstrip);camera.classList.add('sunpetal-camera-toggle');camera.setAttribute('aria-expanded','false');
 const cameraTray=document.createElement('section');cameraTray.className='sunpetal-camera-tray';cameraTray.id='sunpetal-camera-tray';cameraTray.hidden=true;cameraTray.setAttribute('aria-label','Camera and view controls');body.append(cameraTray);camera.setAttribute('aria-controls',cameraTray.id);
 const trayHead=document.createElement('div');trayHead.className='camera-tray-head';trayHead.innerHTML='<strong>Camera & view</strong>';cameraTray.append(trayHead);
 const trayClose=document.createElement('button');trayClose.type='button';trayClose.className='camera-tray-close';trayClose.textContent='×';trayClose.setAttribute('aria-label','Close camera controls');trayHead.append(trayClose);
 const trayGrid=document.createElement('div');trayGrid.className='camera-tray-grid';cameraTray.append(trayGrid);
 function setCamera(on){body.dataset.hudTools=String(on);camera.setAttribute('aria-expanded',String(on));camera.setAttribute('aria-label',on?'Hide camera controls':'Show camera controls');cameraTray.hidden=!on;if(on)setGuide(false)}
 camera.onclick=()=>setCamera(body.dataset.hudTools!=='true');trayClose.onclick=()=>setCamera(false);
 for(const [id,label] of Object.entries({walk:'Explore',regionWalk:'Explore',overview:'Overview',focus:'Landmarks',top:'Overhead',pins:'Landmark names',night:'Night',skyView:'Look up',exteriors:'Exteriors',interiors:'Interiors',treeView:'Tree view',buildMode:'Decorate'})){const b=document.getElementById(id);if(b&&id!=='night')b.textContent=label}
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
 if(guide){guideAnchor.append(guide);guide.id='sunpetal-guide-popover';guideChip.setAttribute('aria-controls',guide.id);guideBody=guide.querySelector('[data-tutorial-body]');guideHide=guide.querySelector('[data-tutorial-hide]');guideHide?.addEventListener('click',()=>{if(guideBody?.hidden)setGuide(false)});const progress=guide.querySelector('[data-tutorial-progress]');const syncProgress=()=>{guideChip.querySelector('.hud-label').textContent='Guide · '+(progress?.textContent||'0/7').replace(/\s/g,'')};if(progress)new MutationObserver(syncProgress).observe(progress,{childList:true,characterData:true,subtree:true});syncProgress();guideChip.onclick=()=>{const on=guide.hidden;setCamera(false);setGuide(on)};setGuide(false)}else guideAnchor.hidden=true;
 stage.addEventListener('pointerdown',e=>{if(e.target?.tagName==='CANVAS'){setCamera(false);setGuide(false)}},{passive:true});
 // Let scrolling drawers receive taps without walking; close them when a travel
 // shortcut is used or a shop/menu action takes the player back into the world.
 aside.addEventListener('click',e=>{if(e.target.closest('.waygate-approach,.bus-stops button,#shops button,#poi button,#arrival,#enterVillage,#homes,.reset-finds'))setMenu(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){setMenu(false);setMap(false);setCamera(false);setGuide(false)}});
 setMenu(false);setMap(false);fullscreen();setCamera(false);setGuide(false);body.dataset.hudReady='true';
 return{setMenu,setMap,notify};
}
