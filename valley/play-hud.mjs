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
 const wardrobe=button('Wardrobe','✿','Open shared wardrobe',quick);wardrobe.onclick=()=>{const page=new URL(location.href),biome=page.searchParams.get('biome');location.assign('../index.html?return='+(biome?'biome&biome='+encodeURIComponent(biome):'village'))};
 const save=button('Save','✓','Save your progress',quick);save.id='sunpetal-save';
 const together=button('Together','♡','Play together with your friend',quick);together.id='sunpetal-together';const syncTogether=()=>{const connected=body.dataset.coopStatus==='connected';together.querySelector('.hud-label').textContent=connected?'Together ✓':'Together';together.setAttribute('aria-label',connected?'Connected with your friend':'Play together with your friend')};new MutationObserver(syncTogether).observe(body,{attributes:true,attributeFilter:['data-coop-status']});syncTogether();together.onclick=()=>{setMenu(false);if(typeof window.sunpetalCoop?.open==='function')window.sunpetalCoop.open();else notify('Together is not available in this scene. Return to the valley.');};
 const home=button('Homes','⌂','Visit your home options',quick);home.onclick=()=>location.assign('./player-homes.html');if(!isVillage)home.hidden=true;
 const full=button('Full screen','⛶','Toggle browser full screen',quick);if(!document.documentElement.requestFullscreen)full.hidden=true;
 if(switcher){switcher.className='sunpetal-player-switch';quick.append(switcher)}
 const returnLink=document.createElement('a');returnLink.className='sunpetal-player-switch';returnLink.textContent='Title screen';returnLink.href='../index.html';quick.append(returnLink);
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
 function setMenu(on){if(on)setMap(false);body.dataset.hudMenu=String(on);menu.setAttribute('aria-expanded',String(on));menuBackdrop.hidden=!on&&body.dataset.hudMap!=='true';if(on)aside.scrollTop=0}
 function setMap(on){if(on)setMenu(false);body.dataset.hudMap=String(on);map.setAttribute('aria-expanded',String(on));menuBackdrop.hidden=!on&&body.dataset.hudMenu!=='true'}
 menu.onclick=()=>setMenu(body.dataset.hudMenu!=='true');map.onclick=()=>setMap(body.dataset.hudMap!=='true');close.onclick=()=>setMenu(false);mapClose.onclick=()=>setMap(false);menuBackdrop.onclick=()=>{setMenu(false);setMap(false)};
 const camera=button('Camera','◉','Show camera controls',toolstrip);camera.classList.add('sunpetal-camera-toggle');camera.setAttribute('aria-expanded','false');
 camera.onclick=()=>{const on=body.dataset.hudTools!=='true';body.dataset.hudTools=String(on);camera.setAttribute('aria-expanded',String(on))};
 for(const [id,label] of Object.entries({walk:'Explore',regionWalk:'Explore',overview:'Overview',focus:'Landmarks',top:'Overhead',pins:'Landmark names',night:'Night',skyView:'Look up',exteriors:'Exteriors',interiors:'Interiors',treeView:'Tree view',buildMode:'Decorate'})){const b=document.getElementById(id);if(b&&id!=='night')b.textContent=label}
 // Existing controls stay reachable via the camera tray. Debug/story preview
 // controls are deliberately not in normal gameplay.
 const decorate=document.getElementById('buildMode');if(decorate){decorate.classList.add('sunpetal-decorate-button');decorate.textContent='✿ Decorate';decorate.addEventListener('click',()=>{setMap(false);setMenu(false);body.dataset.hudTools='false'})}
 const guide=document.querySelector('.sunpetal-tutorial');if(guide){guideAnchor.append(guide);const hide=guide.querySelector('[data-tutorial-hide]');hide?.addEventListener('click',()=>{guideAnchor.classList.toggle('guide-collapsed',guide.querySelector('[data-tutorial-body]')?.hidden)});guideAnchor.classList.toggle('guide-collapsed',!!guide.querySelector('[data-tutorial-body]')?.hidden)}
 // Let scrolling drawers receive taps without walking; close them when a travel
 // shortcut is used or a shop/menu action takes the player back into the world.
 aside.addEventListener('click',e=>{if(e.target.closest('.waygate-approach,.bus-stops button,#shops button,#poi button,#arrival,#enterVillage,#homes,.reset-finds'))setMenu(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){setMenu(false);setMap(false);body.dataset.hudTools='false';camera.setAttribute('aria-expanded','false')}});
 setMenu(false);setMap(false);fullscreen();body.dataset.hudTools='false';body.dataset.hudReady='true';
 return{setMenu,setMap,notify};
}
