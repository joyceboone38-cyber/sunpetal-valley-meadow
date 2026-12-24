// Desktop play surface and accessible overlay controls; mobile layout stays unchanged.
export function mountPlayHud(){
 const body=document.body,header=document.querySelector('body>header'),aside=document.querySelector('main>aside'),nav=document.querySelector('#zones'),stage=document.querySelector('#view,#stage'),toolstrip=stage?.querySelector('.controls,.overlay');
 if(!header||!aside||!stage)return;
 const wardrobe=document.createElement('button');wardrobe.type='button';wardrobe.textContent='✿ Wardrobe · choose any outfit';wardrobe.setAttribute('aria-label','Open shared wardrobe');wardrobe.style.cssText='width:100%;margin:5px 0;padding:10px';wardrobe.onclick=()=>{const page=new URL(location.href),biome=page.searchParams.get('biome');location.assign('../index.html?return='+(biome?'biome&biome='+encodeURIComponent(biome):'village'))};aside.prepend(wardrobe);
 const media=matchMedia('(min-width:781px)'),tools=document.createElement('span');tools.className='desktop-hud-controls';header.lastElementChild.append(tools);
 const btn=(label,aria)=>{const b=document.createElement('button');b.type='button';b.textContent=label;if(aria)b.setAttribute('aria-label',aria);tools.append(b);return b};
 const menu=btn('Menu','Toggle game menu'),map=nav?btn('Map','Toggle biome map'):null,fullscreen=btn('⛶ Full screen','Enter browser full screen');
 const view=document.createElement('button');view.className='desktop-view-toggle';view.type='button';view.textContent='View';view.setAttribute('aria-expanded','false');view.title='More camera and view controls';toolstrip?.append(view);
 const guideAnchor=document.createElement('div');guideAnchor.className='desktop-guide-anchor';body.append(guideAnchor);
 const setMenu=on=>{body.dataset.hudMenu=String(on);menu.setAttribute('aria-expanded',String(on));menu.textContent=on?'Close menu':'Menu';syncGuide()};
 const setMap=on=>{body.dataset.hudMap=String(on);map?.setAttribute('aria-expanded',String(on));if(map)map.textContent=on?'Close map':'Map';if(on)setMenu(false)};
 const syncGuide=()=>{let guide=document.querySelector('.sunpetal-tutorial');if(!guide)return;const target=media.matches&&body.dataset.hudMenu!=='true'?guideAnchor:aside;if(guide.parentElement!==target)target.prepend(guide)};
 menu.onclick=()=>{const on=body.dataset.hudMenu!=='true';setMap(false);setMenu(on)};
 if(map)map.onclick=()=>setMap(body.dataset.hudMap!=='true');
 view.onclick=()=>{const on=body.dataset.hudTools!=='true';body.dataset.hudTools=String(on);view.setAttribute('aria-expanded',String(on));view.textContent=on?'Less view':'View'};
 const syncFullscreen=()=>{const on=!!document.fullscreenElement;fullscreen.textContent=on?'⛶ Exit full screen':'⛶ Full screen';fullscreen.setAttribute('aria-label',on?'Exit browser full screen':'Enter browser full screen');fullscreen.setAttribute('aria-pressed',String(on))};
 fullscreen.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(e){console.warn('Fullscreen unavailable',e.message)}syncFullscreen()};
 document.addEventListener('fullscreenchange',syncFullscreen);
 media.addEventListener('change',syncGuide);
 // Tutorial mounts after assets load, then its actual panel moves with the drawer.
 new MutationObserver(syncGuide).observe(aside,{childList:true});setMenu(false);setMap(false);syncFullscreen();
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&body.dataset.hudMenu==='true')setMenu(false);if(e.key==='Escape'&&body.dataset.hudMap==='true')setMap(false)});
 return {setMenu,setMap,syncGuide};
}
