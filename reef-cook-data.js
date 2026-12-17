// Everything about food: ingredients (foraged, fished, hunted, farmed or bought), the cookbook, and cooking skill.
// Pure data and small helpers, so the world, the market, the stove and the saves all read the same numbers.
export const KINDS={treasure:'Treasures',fruit:'Fruit',berry:'Berries',herb:'Herbs',mushroom:'Mushrooms',nut:'Nuts',fish:'Fish',prizefish:'Prize fish',shellfish:'Shellfish',game:'Game',hunt:'Hunt goods',veg:'Vegetables',dairy:'Dairy and eggs',pantry:'Pantry',sweet:'Sweet things',spice:'Spices',holiday:'Holiday'};
const I=(id,name,icon,kind,sell,buy=0,extra={})=>({id,name,icon,kind,sell,buy,...extra});
export const INGREDIENTS=[
  // foraged in the woods
  I('strawberry','Wild strawberries','🍓','berry',9),I('blueberry','Blueberries','🫐','berry',10),I('blackberry','Blackberries','🍇','berry',10),
  I('raspberry','Raspberries','🍒','berry',11),I('cranberry','Cranberries','🍒','berry',12,10),
  I('mint','Mint','🌿','herb',7),I('basil','Basil','🌿','herb',7),I('thyme','Thyme','🌿','herb',7),I('rosemary','Rosemary','🌿','herb',8),
  I('chives','Chives','🌱','herb',6),I('lavender','Lavender','💜','herb',9),I('wildgarlic','Wild garlic','🧄','herb',8),
  I('chanterelle','Chanterelles','🍄','mushroom',16),I('porcini','Porcini','🍄','mushroom',20),I('truffle','Black truffle','🍄','mushroom',120),
  I('hazelnut','Hazelnuts','🌰','nut',8),I('chestnut','Chestnuts','🌰','nut',9),
  // Wild Foraging V2: new finds in the valley. Redcaps and mooncaps are fantasy collectibles, never food; treasures sell or keep.
  I('chamomile','Chamomile','🌼','herb',8),I('oyster','Oyster mushrooms','🍄','mushroom',14),
  I('redcap','Redcap (not for eating)','🍄','treasure',12),I('mooncap','Mooncap','🍄','treasure',60),
  // Orchard V4 fruit trees
  I('apple','Apples','🍎','fruit',12),I('peach','Peaches','🍑','fruit',14),I('pear','Pears','🍐','fruit',14),I('orange','Oranges','🍊','fruit',16),I('cherry','Cherries','🍒','fruit',18),
  I('acorn','Acorns','🌰','treasure',3),I('pinecone','Pinecones','🌲','treasure',3),I('clover','Four leaf clover','🍀','treasure',45),I('autumnleaf','Autumn leaf','🍂','treasure',2),
  // fished
  I('perch','Perch','🐟','fish',18),I('trout','River trout','🐟','fish',26),I('carp','Carp','🐟','fish',22),I('catfish','Catfish','🐟','fish',34),I('goldkoi','Golden koi','🎏','fish',240),
  // Fish Pack V2 (40 animated fish). Perch, trout, carp, catfish, golden koi and sardines are the pack's yellow perch, rainbow trout,
  // common carp, catfish, koi and sardine, so saves and recipes keep working. Prize fish are for the collection and the market, not the stove.
  I('salmon','Salmon','🐟','fish',44),I('pike','Northern pike','🐟','fish',58),I('bluegill','Bluegill','🐟','fish',16),I('bass','Largemouth bass','🐟','fish',38),
  I('tilapia','Tilapia','🐟','fish',20),I('sturgeon','Sturgeon','🐟','fish',320),I('arapaima','Arapaima','🐟','fish',380),
  I('mackerel','Mackerel','🐟','fish',20),I('cod','Cod','🐟','fish',36),I('snapper','Red snapper','🐟','fish',46),I('flounder','Flounder','🐟','fish',30),
  I('goldflounder','Golden flounder','🐟','fish',260),I('mahimahi','Mahi-mahi','🐟','fish',90),I('barracuda','Barracuda','🐟','fish',110),
  I('tuna','Bluefin tuna','🐟','fish',420),I('marlin','Blue marlin','🐟','fish',480),I('eel','Spotted eel','🐟','fish',70),
  I('goldfish','Fancy goldfish','🐠','prizefish',30),I('guppy','Guppy','🐠','prizefish',26),I('betta','Betta','🐠','prizefish',60),I('discus','Discus','🐠','prizefish',90),
  I('clownfish','Clownfish','🐠','prizefish',55),I('angelfish','Marine angelfish','🐠','prizefish',70),I('butterflyfish','Butterflyfish','🐠','prizefish',50),
  I('seahorse','Seahorse','🐠','prizefish',110),I('pufferfish','Pufferfish','🐡','prizefish',80),I('parrotfish','Parrotfish','🐠','prizefish',95),I('bluetang','Blue tang','🐠','prizefish',65),
  I('triggerfish','Clown triggerfish','🐠','prizefish',120),I('lionfish','Lionfish','🐠','prizefish',140),I('damselfish','Blue damselfish','🐠','prizefish',28),
  I('goby','Spotted goby','🐠','prizefish',24),I('sunfish','Ocean sunfish','🐟','prizefish',400),I('anglerfish','Anglerfish','🐟','prizefish',360),
  I('sardine','Sardines','🐟','fish',14),I('seabass','Sea bass','🐟','fish',40),I('shrimp','Shrimp','🦐','shellfish',22),I('crab','Crab','🦀','shellfish',48),I('squid','Squid','🦑','shellfish',36),I('lobster','Lobster','🦞','shellfish',210),
  // hunted
  I('rabbitmeat','Rabbit meat','🍗','game',40),I('haremeat','Hare meat','🍗','game',48),I('venison','Venison','🥩','game',90),I('duckbreast','Duck breast','🍗','game',70),
  // what the animal leaves besides meat: sold at the market for shells
  I('downfeather','Downy feathers','🪶','hunt',18),I('rabbitfur','Soft rabbit fur','🐇','hunt',16),I('harefur','Snow hare fur','❄️','hunt',22),I('deerpelt','Deer pelt','🦌','hunt',55),I('antler','Shed antler','🦴','hunt',120),
  // bought at the market
  I('flour','Flour','🌾','pantry',3,6),I('sugar','Sugar','🍬','sweet',3,6),I('butter','Butter','🧈','dairy',5,10),I('milk','Milk','🥛','dairy',4,8),I('eggs','Eggs','🥚','dairy',3,7),
  I('cheese','Cheese','🧀','dairy',7,14),I('rice','Rice','🍚','pantry',4,8),I('oil','Olive oil','🫒','pantry',4,9),I('bread','Bread','🍞','pantry',5,10),I('pasta','Pasta','🍝','pantry',4,9),
  // tomatoes, potatoes and carrots are grown on the farm now (CROP_ING), not bought
  I('onion','Onions','🧅','veg',2,5),I('garlic','Garlic','🧄','veg',3,6),
  I('lettuce','Lettuce','🥬','veg',3,6),I('lemon','Lemons','🍋','veg',4,8),
  I('salt','Salt','🧂','spice',1,3),I('pepper','Pepper','🌶️','spice',3,7),I('honey','Honey','🍯','sweet',11,22),I('cocoa','Cocoa','🍫','sweet',7,14),
  I('nutmeg','Nutmeg','🟤','holiday',6,12),I('gingerspice','Gingerbread spice','🫚','holiday',6,12),I('peppermint','Peppermint','🍬','holiday',5,10)
];
export const ING=Object.fromEntries(INGREDIENTS.map(i=>[i.id,i]));
// Crops from the Sanctuary garden also cook. They already live in state.pantry.
export const CROP_ING=[
  {id:'tomato',name:'Tomatoes',icon:'🍅',kind:'veg',sell:10,buy:0,crop:true},
  {id:'potato',name:'Potatoes',icon:'🥔',kind:'veg',sell:16,buy:0,crop:true},
  {id:'carrot',name:'Carrots',icon:'🥕',kind:'veg',sell:30,buy:0,crop:true},
  {id:'wheat',name:'Wheat',icon:'🌾',kind:'veg',sell:70,buy:0,crop:true},
  {id:'corn',name:'Corn',icon:'🌽',kind:'veg',sell:160,buy:0,crop:true},
  {id:'pumpkin',name:'Pumpkins',icon:'🎃',kind:'veg',sell:400,buy:0,crop:true}
];
for(const c of CROP_ING)ING[c.id]=c;
export const GROUPS={'g:berry':{label:'any berry or fruit',kinds:['berry','fruit'],icon:'🫐'},'g:herb':{label:'any herb',kinds:['herb'],icon:'🌿'},'g:mushroom':{label:'any mushroom',kinds:['mushroom'],icon:'🍄'},
  'g:fish':{label:'any fish',kinds:['fish','shellfish'],icon:'🐟'}};
export const isGroup=id=>id in GROUPS;
// group members that are really edible ingredients (crops count as berries and herbs too, but never the truffle for plain dishes)
export const groupMembers=id=>Object.values(ING).filter(i=>GROUPS[id].kinds.includes(i.kind)&&!RARE_CATCH.has(i.id)&&i.id!=='lavender');
// rare catches are never used up by an "any fish" recipe slot; she picks them on purpose
const RARE_CATCH=new Set(['truffle','goldkoi','lobster','sturgeon','arapaima','goldflounder','tuna','marlin']);

export const CATEGORIES=['Breakfast','Soups and stews','Fish and shellfish','Game','Sides and salads','Baking and sweets','Drinks','Holiday'];
// method: how the stove scene plays (pan, pot, oven, board, kettle). lvl: cooking level needed. secs: scene length.
const R=(id,name,icon,cat,method,lvl,price,secs,needs,desc)=>({id,name,icon,cat,method,lvl,price,secs,needs,desc});
export const RECIPES=[
  R('scrambledEggs','Buttery scrambled eggs','🍳','Breakfast','pan',1,30,8,{eggs:2,butter:1,salt:1},'Soft, golden and quick. The first dish every cook learns.'),
  R('herbOmelette','Herb omelette','🍳','Breakfast','pan',1,58,9,{eggs:2,'g:herb':1,butter:1,cheese:1},'A folded omelette with whatever herbs you picked this morning.'),
  R('berryPancakes','Berry pancakes','🥞','Breakfast','pan',1,84,10,{flour:2,eggs:1,milk:1,'g:berry':2,butter:1},'Fluffy stacks with warm berries on top.'),
  R('jamToast','Wild berry jam toast','🍞','Breakfast','pot',1,52,9,{'g:berry':3,sugar:1,bread:1},'Berries simmered down into jam, spread thick.'),
  R('gardenSalad','Garden salad','🥗','Sides and salads','board',1,50,8,{lettuce:1,tomato:1,carrot:1,'g:herb':1,oil:1},'Crisp and bright. Chopped fresh at the board.'),
  R('garlicBread','Garlic bread','🥖','Sides and salads','oven',1,46,8,{bread:1,garlic:1,butter:1},'Golden and a little too easy to eat.'),
  R('tomatoSoup','Tomato soup','🍅','Soups and stews','pot',1,72,10,{tomato:3,onion:1,'g:herb':1,butter:1},'Slow and silky with a swirl of herbs.'),
  R('moonlaceTea','Fresh tomato juice','🍅','Drinks','kettle',1,60,8,{tomato:2},'Straight from the garden, with a pinch of salt.'),
  R('hotCocoa','Hot cocoa','☕','Drinks','kettle',1,55,7,{cocoa:1,milk:1,sugar:1},'Warm hands, warm heart.'),
  R('lavenderLemonade','Lavender lemonade','🍋','Drinks','kettle',1,64,7,{lavender:1,lemon:2,sugar:1},'Pale purple and very refreshing.'),
  R('mintBerryTea','Mint berry tea','🫖','Drinks','kettle',1,58,7,{mint:1,'g:berry':1,honey:1},'Cool mint with a berry blush.'),
  R('mushroomSoup','Mushroom soup','🍲','Soups and stews','pot',2,96,11,{'g:mushroom':2,onion:1,butter:1,milk:1},'Earthy, creamy forest comfort.'),
  R('pastaPomodoro','Tomato pasta','🍝','Sides and salads','pan',2,112,10,{pasta:1,tomato:2,'g:herb':1,oil:1},'Fresh sauce, a handful of basil, done.'),
  R('potatoGratin','Cheesy potato gratin','🥘','Sides and salads','oven',2,124,11,{potato:3,cheese:1,milk:1,butter:1},'Bubbling cheese over tender potato slices.'),
  R('blueberryMuffins','Blueberry muffins','🧁','Baking and sweets','oven',2,126,11,{blueberry:3,flour:2,eggs:1,sugar:1,butter:1},'Domed tops and purple-streaked crumb.'),
  R('perchGrill','Lemon grilled perch','🐟','Fish and shellfish','pan',2,104,10,{perch:1,lemon:1,oil:1},'Crispy skin, lemon, nothing else needed.'),
  R('troutPan','Butter-fried trout','🐟','Fish and shellfish','pan',2,146,11,{trout:1,butter:1,lemon:1,'g:herb':1},'A river classic: butter, lemon and a herb sprig.'),
  R('kelpChowder','Potato chowder','🥣','Soups and stews','pot',2,134,11,{potato:3,milk:1,butter:1},'A creamy chowder for a chilly evening.'),
  R('chestnutSoup','Roasted chestnut soup','🥣','Soups and stews','pot',2,118,11,{chestnut:3,onion:1,milk:1,butter:1},'Smoky, sweet and velvety. Best on a cold day.'),
  R('hazelnutBrownies','Hazelnut brownies','🍫','Baking and sweets','oven',3,176,12,{hazelnut:3,cocoa:1,flour:1,eggs:2,sugar:1,butter:1},'Fudgy squares with crunchy toasted nuts.'),
  R('berryCrumble','Berry crumble','🥧','Baking and sweets','oven',3,152,12,{'g:berry':4,flour:1,butter:1,sugar:1},'Whatever berries you have, under a golden crumble.'),
  R('coralTart','Carrot cake','🍰','Baking and sweets','oven',3,196,12,{carrot:3,flour:2,butter:1,sugar:1},'Moist and spiced, with a little frosting.'),
  R('garlicShrimp','Garlic butter shrimp','🍤','Fish and shellfish','pan',3,204,10,{shrimp:3,garlic:1,butter:1,lemon:1},'Sizzling and fragrant. Serve with bread.'),
  R('fishChips','Fish and chips','🍟','Fish and shellfish','pan',3,168,12,{'g:fish':1,potato:2,flour:1,oil:1},'Battered fish and crunchy chips.'),
  R('bassPapillote','Sea bass en papillote','🐠','Fish and shellfish','oven',3,196,12,{seabass:1,lemon:1,'g:herb':1,butter:1},'Steamed in paper with lemon and herbs.'),
  R('gingerCookies','Gingerbread cookies','🍪','Holiday','oven',3,164,11,{flour:2,sugar:1,butter:1,gingerspice:1,eggs:1},'Cut into stars, hearts and little houses.'),
  R('eggnog','Eggnog','🥛','Holiday','kettle',3,144,8,{milk:2,eggs:2,sugar:1,nutmeg:1},'Thick and spiced. A winter treat.'),
  R('pepperminCocoa','Peppermint hot chocolate','☕','Holiday','kettle',3,116,8,{cocoa:1,milk:1,peppermint:1,sugar:1},'Cocoa with a cool candy-cane swirl.'),
  R('roastRabbit','Herb roast rabbit','🍗','Game','oven',4,262,13,{rabbitmeat:1,potato:2,carrot:1,'g:herb':1,butter:1},'Roasted with root vegetables and thyme.'),
  R('risotto','Wild mushroom risotto','🍚','Sides and salads','pan',4,286,13,{rice:2,'g:mushroom':2,butter:1,cheese:1},'Stirred slowly until it turns creamy.'),
  R('crabCakes','Crab cakes','🦀','Fish and shellfish','pan',4,216,11,{crab:1,eggs:1,flour:1,butter:1},'Sweet crab, crisp edges.'),
  R('pearlCurry','Farmhouse bread','🍞','Baking and sweets','oven',4,268,13,{wheat:2,butter:1,salt:1},'Wheat from your own field, baked golden.'),
  R('strawberryShortcake','Strawberry shortcake','🍰','Baking and sweets','oven',4,236,13,{strawberry:3,flour:2,eggs:2,sugar:1,milk:1},'Layers of cream and ripe wild strawberries.'),
  R('harePie','Hare and onion pie','🥧','Game','oven',5,308,14,{haremeat:1,flour:2,butter:1,onion:1},'A flaky pie, the sort the village bakes in winter.'),
  R('venisonStew','Venison stew','🍲','Game','pot',5,430,15,{venison:1,potato:2,carrot:1,onion:1,'g:herb':1},'Slow cooked until it falls apart.'),
  R('paella','Seafood paella','🥘','Fish and shellfish','pan',5,388,14,{rice:2,shrimp:2,squid:1,tomato:1,pepper:1},'A wide golden pan of rice and the sea.'),
  R('yuleLog','Yule log cake','🎂','Holiday','oven',5,346,14,{flour:2,eggs:2,cocoa:2,sugar:1,butter:1},'A chocolate roll with a sugar-dusted bark.'),
  R('honeyDuck','Honey glazed duck','🍗','Game','oven',6,486,15,{duckbreast:1,honey:1,'g:berry':2,pepper:1},'Sticky, sweet, a little tart.'),
  R('truffleBigoli','Truffle pasta','🍝','Sides and salads','pan',6,610,13,{pasta:1,truffle:1,butter:1,cheese:1},'Shaved black truffle over buttered pasta.'),
  R('sunCake','Honey cornbread','🌽','Baking and sweets','oven',6,528,15,{corn:2,flour:2,eggs:2,honey:1,sugar:1},'Sunny, soft and glazed with honey.'),
  R('christmasDuck','Christmas roast duck','🦆','Holiday','oven',6,566,16,{duckbreast:1,cranberry:2,potato:2,'g:herb':1},'The centrepiece of a Sunpetal winter table.'),
  R('lobsterBisque','Lobster bisque','🦞','Fish and shellfish','pot',7,640,16,{lobster:1,milk:1,butter:1,onion:1,tomato:1},'Silky, rich and worth the wait.'),
  R('melonSorbet','Pumpkin pie','🥧','Baking and sweets','oven',7,660,13,{pumpkin:1,flour:2,sugar:1,eggs:1},'A whole pumpkin from the field, spiced and baked.'),
  R('koiHotpot','Golden koi hot pot','🍲','Fish and shellfish','pot',8,760,17,{goldkoi:1,'g:mushroom':2,carrot:1,onion:1},'The rarest catch in the valley, cooked gently.')
];
export const RECIPE_BY_ID=Object.fromEntries(RECIPES.map(r=>[r.id,r]));

// ---- cooking skill ----
export const LEVEL_XP=[0,0,40,120,260,460,740,1120,1600,2200];
export const MAX_LEVEL=LEVEL_XP.length-1;
export const levelFor=xp=>{let l=1;for(let i=2;i<=MAX_LEVEL;i++)if(xp>=LEVEL_XP[i])l=i;return l;};
export const starMultiplier=stars=>stars>=3?1.6:stars===2?1.25:1;
export const recipeXp=(recipe,stars)=>Math.round((8+recipe.lvl*6)*(stars+1)/2);

// ---- fishing ----
// Where each fish lives on the biome map (river, pond, sea), how often it bites (w), how hard it pulls (diff) and,
// for the rare ones, the hours it bites on her own clock (from-to, 24 h; wrapping past midnight), the way Animal Crossing does.
const NIGHT=[19,4],EVENING=[16,9],MORNING=[4,9];
export const FISH={
  river:[{id:'trout',w:22,diff:.42},{id:'salmon',w:10,diff:.5},{id:'pike',w:7,diff:.6},{id:'perch',w:26,diff:.25},{id:'bluegill',w:24,diff:.2},
    {id:'bass',w:14,diff:.45},{id:'tilapia',w:16,diff:.3},{id:'guppy',w:10,diff:.18},{id:'betta',w:5,diff:.35},{id:'discus',w:3,diff:.5},
    {id:'sturgeon',w:2,diff:.85,hours:MORNING},{id:'arapaima',w:2,diff:.9,hours:EVENING}],
  pond:[{id:'carp',w:34,diff:.32},{id:'catfish',w:14,diff:.6},{id:'goldfish',w:20,diff:.22},{id:'bluegill',w:18,diff:.2},{id:'goldkoi',w:3,diff:.85,hours:EVENING}],
  sea:[{id:'sardine',w:30,diff:.25},{id:'mackerel',w:24,diff:.3},{id:'cod',w:14,diff:.45},{id:'snapper',w:10,diff:.5},{id:'flounder',w:12,diff:.35},
    {id:'seabass',w:14,diff:.45},{id:'shrimp',w:18,diff:.22},{id:'crab',w:9,diff:.4},{id:'squid',w:10,diff:.5},{id:'lobster',w:2,diff:.85},
    {id:'mahimahi',w:5,diff:.65},{id:'barracuda',w:4,diff:.7},{id:'eel',w:5,diff:.6},
    {id:'clownfish',w:8,diff:.25},{id:'angelfish',w:6,diff:.35},{id:'butterflyfish',w:7,diff:.3},{id:'seahorse',w:3,diff:.3},{id:'pufferfish',w:5,diff:.4},
    {id:'parrotfish',w:5,diff:.45},{id:'bluetang',w:6,diff:.3},{id:'triggerfish',w:3,diff:.55},{id:'lionfish',w:3,diff:.55},{id:'damselfish',w:9,diff:.2},{id:'goby',w:9,diff:.18},
    {id:'goldflounder',w:2,diff:.8,hours:NIGHT},{id:'anglerfish',w:2,diff:.8,hours:NIGHT},{id:'tuna',w:2,diff:.9,hours:EVENING},{id:'marlin',w:1,diff:.95,hours:MORNING},{id:'sunfish',w:2,diff:.8,hours:MORNING}]
};
FISH.fresh=FISH.river;   // the old map's rivers and lakes (and older saves) used 'fresh'
// every fish once, for the collection book
export const FISH_ALL=[...new Map([...FISH.river,...FISH.pond,...FISH.sea].map(f=>[f.id,f])).values()];
// Does this fish bite at this hour? Fish without hours bite all day.
export const bitesAt=(f,hour)=>!f.hours||(f.hours[0]<f.hours[1]?hour>=f.hours[0]&&hour<f.hours[1]:hour>=f.hours[0]||hour<f.hours[1]);
export const hoursText=f=>{if(!f.hours)return '';const h=n=>((n+11)%12+1)+(n<12?' am':' pm');return h(f.hours[0])+' to '+h(f.hours[1]);};
// The pack model for each catch (Fish Pack V2 file names); shrimp, crab, squid, lobster and sea bass keep their own models.
export const FISH_MODEL={trout:'rainbow_trout',perch:'yellow_perch',carp:'common_carp',catfish:'catfish',goldkoi:'koi',sardine:'sardine',
  salmon:'salmon',pike:'northern_pike',bluegill:'bluegill',bass:'largemouth_bass',tilapia:'tilapia',sturgeon:'sturgeon',arapaima:'arapaima',
  mackerel:'mackerel',cod:'cod',snapper:'red_snapper',flounder:'brown_flounder',goldflounder:'golden_flounder',mahimahi:'mahi_mahi',barracuda:'barracuda',
  tuna:'bluefin_tuna',marlin:'blue_marlin',eel:'spotted_eel',goldfish:'fancy_goldfish',guppy:'guppy',betta:'betta',discus:'discus',clownfish:'clownfish',
  angelfish:'marine_angelfish',butterflyfish:'butterflyfish',seahorse:'seahorse',pufferfish:'pufferfish',parrotfish:'parrotfish',bluetang:'blue_tang',
  triggerfish:'clown_triggerfish',lionfish:'lionfish',damselfish:'blue_damselfish',goby:'spotted_goby',sunfish:'ocean_sunfish',anglerfish:'anglerfish'};
// ---- hunting ----
export const HUNT={rabbit:'rabbitmeat','arctic hare':'haremeat',deer:'venison',duck:'duckbreast'};
// each animal also leaves one thing besides meat. Deer sometimes drop a shed antler as well (only from a better bow).
export const HUNT_GOODS={rabbit:'rabbitfur','arctic hare':'harefur',deer:'deerpelt',duck:'downfeather'};
// ---- foraging ----
export const FORAGE={
  berry:{label:'wild berry bush',verb:'Pick',variants:[{id:'strawberry',color:'#e83e5f'},{id:'blueberry',color:'#4a5fd8'},{id:'blackberry',color:'#3b2a66'},{id:'raspberry',color:'#d93a72'},{id:'cranberry',color:'#c0192f'}],yield:[2,4],respawn:80},
  herb:{label:'herbs',verb:'Pick',variants:[{id:'mint',color:'#7fe0a0'},{id:'basil',color:'#4fa24c'},{id:'thyme',color:'#8cae5a'},{id:'rosemary',color:'#6c9c78'},{id:'chives',color:'#a9d86a'},{id:'lavender',color:'#a98bf0'},{id:'wildgarlic',color:'#f4f0e0'}],yield:[2,3],respawn:70},
  mushroom:{label:'mushrooms',verb:'Gather',variants:[{id:'chanterelle',color:'#f4a93a'},{id:'porcini',color:'#9a6a3c'},{id:'truffle',color:'#3a2a24'}],yield:[1,2],respawn:100},
  nut:{label:'fallen nuts',verb:'Gather',variants:[{id:'hazelnut',color:'#c08a4c'},{id:'chestnut',color:'#7a4a2a'}],yield:[2,4],respawn:90}
};

// ---- saving ----
const whole=v=>Number.isSafeInteger(v)&&v>=0;
import {cleanTableDishes} from './reef-table-food.js?v=cottage-table-food-1';
export function sanitizeCooking(saved,start){
  start.tableDishes=cleanTableDishes(saved?.tableDishes,RECIPE_BY_ID);
  start.larder={};start.dishes={};start.cookXp=0;start.dex=[];start.cooked=0;start.favs=[];start.variants=[];
  if(!saved||typeof saved!=='object')return;
  if(saved.larder&&typeof saved.larder==='object')for(const [id,n] of Object.entries(saved.larder))if(ING[id]&&!ING[id].crop&&whole(n)&&n>0)start.larder[id]=Math.min(9999,n);
  if(saved.dishes&&typeof saved.dishes==='object')for(const [key,n] of Object.entries(saved.dishes)){
    const m=/^([A-Za-z]+):([123])$/.exec(key);if(m&&RECIPE_BY_ID[m[1]]&&whole(n)&&n>0)start.dishes[key]=Math.min(999,n);
  }
  if(whole(saved.cookXp))start.cookXp=Math.min(1e7,saved.cookXp);
  if(whole(saved.cooked))start.cooked=Math.min(1e7,saved.cooked);
  if(Array.isArray(saved.variants))start.variants=saved.variants.filter(k=>typeof k==='string'&&/^[A-Za-z]+:[a-z]+$/.test(k)).slice(0,400);
  if(Array.isArray(saved.favs))start.favs=saved.favs.filter(id=>typeof id==='string'&&RECIPE_BY_ID[id]).slice(0,60);
  if(Array.isArray(saved.dex))start.dex=saved.dex.filter(id=>typeof id==='string'&&ING[id]).slice(0,200);
}

// A recipe's variant is named by the ingredient she put in its first 'any ...' slot: berry pancakes with strawberries, with blueberries...
export const variantSlot=recipe=>Object.keys(recipe.needs).find(isGroup)||null;
export const variantKey=(recipe,memberId)=>recipe.id+':'+memberId;
export const variantsOf=recipe=>{const slot=variantSlot(recipe);return slot?groupMembers(slot):[];};
export const variantName=(recipe,member)=>recipe.name+' with '+member.name.toLowerCase();
