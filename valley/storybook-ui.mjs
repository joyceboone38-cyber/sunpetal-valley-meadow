// Presentation helpers only. The field journal records actual discoveries, never awards items.
const NS='http://www.w3.org/2000/svg';
export function installStorybookTheme(doc=document){
 if(doc.querySelector('link[data-storybook-theme]'))return;
 const link=doc.createElement('link');link.rel='stylesheet';link.href=new URL('./storybook-ui.css?v=storybook-1',import.meta.url).href;link.dataset.storybookTheme='true';doc.head.append(link);
}
// Exact watercolor dish matches; the sprite is used for remaining recipe-specific artwork.
const watercolors={
 'dish-garlicBread':'food-garlic-bread','dish-pastaPomodoro':'food-tomato-pasta','dish-potatoGratin':'food-potato-gratin','dish-roastRabbit':'food-roast-rabbit',
 'dish-risotto':'food-mushroom-risotto','dish-crabCakes':'food-crab-cakes','dish-harePie':'food-hare-pie','dish-venisonStew':'food-venison-stew',
 'dish-paella':'food-seafood-paella','dish-yuleLog':'food-yule-log','dish-honeyDuck':'food-honey-duck','dish-truffleBigoli':'food-truffle-pasta',
 'dish-sunCake':'food-cornbread','dish-christmasDuck':'food-christmas-duck','dish-lobsterBisque':'food-lobster-bisque','dish-melonSorbet':'food-pumpkin-pie',
 'dish-troutPan':'food-grilled-fish',

 'dish-scrambledEggs':'food-scrambled-eggs','dish-jamToast':'food-jam-toast','dish-tomatoSoup':'food-tomato-soup','dish-hotCocoa':'food-hot-cocoa',
 'dish-lavenderLemonade':'food-lavender-lemonade','dish-moonlaceTea':'food-tomato-juice','dish-kelpChowder':'food-potato-chowder','dish-chestnutSoup':'food-chestnut-soup',
 'dish-hazelnutBrownies':'food-brownies','dish-berryCrumble':'food-berry-crumble','dish-coralTart':'food-carrot-cake','dish-garlicShrimp':'food-garlic-shrimp',
 'dish-fishChips':'food-fish-chips','dish-bassPapillote':'food-sea-bass','dish-gingerCookies':'food-gingerbread','dish-eggnog':'food-eggnog',
 'icon-book':'ornament-book',

 'dish-berryPancakes':'food-pancakes','dish-strawberryShortcake':'food-cake','dish-blueberryMuffins':'food-muffin','dish-pearlCurry':'food-bread',
 'dish-gardenSalad':'food-salad','dish-perchGrill':'food-grilled-fish','dish-herbOmelette':'food-omelette','dish-mushroomSoup':'food-mushroom-soup','dish-mintBerryTea':'food-berry-tea',
 'item-morpho':'specimen-butterfly','item-dragonfly':'specimen-dragonfly','item-bumblebee':'specimen-bee','item-lavender':'specimen-lavender',
 'item-redcap':'specimen-mushroom','item-chamomile':'specimen-daisies','item-strawberry':'specimen-strawberry','item-apple':'specimen-apple',
 'item-carrot':'specimen-carrot','item-wheat':'specimen-wheat','item-autumnleaf':'specimen-leaf','item-goldfish':'specimen-fish'
};
export function storyArt(doc,id,cls='storybook-art'){
 if(watercolors[id]){
  const img=doc.createElement('img');img.className=cls+' storybook-watercolor';img.alt='';img.setAttribute('aria-hidden','true');img.draggable=false;img.loading='lazy';img.decoding='async';
  img.dataset.artId=id;img.src=new URL('./storybook-art/'+watercolors[id]+'.webp',import.meta.url).href;
  img.onerror=()=>{if(img.parentNode)img.replaceWith(vectorArt(doc,id,cls))};return img;
 }
 return vectorArt(doc,id,cls);
}
function vectorArt(doc,id,cls){
 const svg=doc.createElementNS(NS,'svg');svg.setAttribute('class',cls);svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox','0 0 160 120');svg.setAttribute('focusable','false');
 const use=doc.createElementNS(NS,'use');use.setAttribute('width','160');use.setAttribute('height','120');use.setAttribute('href',new URL('./storybook-art.svg',import.meta.url).href+'#'+id);svg.append(use);return svg;
}
export const ingredientArt=id=>({'g:berry':'strawberry','g:herb':'mint','g:mushroom':'chanterelle','g:fish':'perch'}[id]||id);
export const navigationArt=Object.freeze({'Bag':'bag','Map':'map','Menu':'book','Close':null,'Wardrobe':'flower','Quests':'book','Magic':'magic','Save':'save','Together':'heart','Premade homes':'home','Custom workshop':'home','Full screen':'camera','Waygate':'magic','Bus stop':'map','Camera':'camera','Guide':'flower','Collections':'forage','Cookbook':'cook'});
