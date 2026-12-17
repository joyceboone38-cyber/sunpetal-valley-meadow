// Furniture for the cottage. Every piece is a real 3D model from the KayKit Furniture Bits
// pack by Kay Lousberg (CC0, free for any use), tinted to match the cottage palette.
// Pieces are bought at the Pearl Boutique and then placed anywhere in the room.
import * as T from './vendor/three.module.min.js';
import { loadReefModel, hasReefModel } from './reef-model-loader.js';
import { packFurniture } from './reef-furniture-packs.js';

const dir='./environment/props/kk-';
const pink=(file,tint,width,extra={})=>({parts:[{file,tint,solid:true,width,...extra}]});
const wood=(file,tint,size,extra={})=>({parts:[{file,tint,...size,...extra}]});

// daily:true pieces only appear on the boutique's rotating daily shelf.
export const furnitureCatalog=[
  {id:'starfishRug',name:'Plush Rug',price:150,about:'A soft pink oval rug.',...pink('rug_oval_A','#ff74b6',2.3)},
  {id:'pearlLamp',name:'Standing Lamp',price:200,about:'A tall lamp that warms up a corner.',...wood('lamp_standing','#ffd9ec',{height:1.6})},
  {id:'coralPlanter',name:'Potted Cactus',price:300,about:'A cheerful cactus in a pot.',...wood('cactus_medium_A','#ffffff',{height:.95})},
  {id:'shellSofa',name:'Pillow Sofa',price:650,about:'A cozy pink sofa piled with pillows.',...pink('couch_pillows','#ff8fcb',1.9)},
  {id:'glamVanity',name:'Vanity Table',price:900,about:'A little table with a framed mirror.',parts:[
    {file:'table_small',tint:'#f6d6e8',solid:true,width:.95},
    {file:'pictureframe_standing_A',tint:'#ffffff',width:.5,y:.72,z:-.12}
  ]},
  {id:'lowTable',name:'Low Table',price:180,about:'A low table for tea with friends.',...pink('table_low','#f6d6e8',1.1)},
  {id:'floorPillow',name:'Floor Pillow',price:60,about:'A squishy pillow for the floor.',...pink('pillow_A','#ffb0dd',.6)},
  {id:'armchair',name:'Pillow Armchair',price:420,daily:true,about:'A plush chair with a pillow.',...pink('armchair_pillows','#ff9fd2',1.05)},
  {id:'singleBed',name:'Dream Bed',price:800,daily:true,about:'A bed made for sweet dreams.',...pink('bed_single_A','#ffb3de',2.1)},
  {id:'doubleBed',name:'Royal Bed',price:1400,daily:true,about:'A big bed for a big sleepover.',...pink('bed_double_A','#e98fd0',2.4)},
  {id:'treasureShelf',name:'Treasure Shelf',price:520,daily:true,about:'A shelf full of keepsakes.',...wood('shelf_B_large_decorated','#ffd9ec',{height:1.5})},
  {id:'tableLamp',name:'Table Lamp',price:110,daily:true,about:'A small glowing lamp.',...wood('lamp_table','#ffd9ec',{height:.55})},
  {id:'stripedRug',name:'Striped Rug',price:240,daily:true,about:'A long striped rug.',...wood('rug_rectangle_stripes_A','#ffb0dd',{width:2.2})},
  {id:'smallCactus',name:'Little Cactus',price:90,daily:true,about:'A tiny cactus for a tiny corner.',...wood('cactus_small_A','#ffffff',{height:.5})},
  {id:'cabinet',name:'Keepsake Cabinet',price:380,daily:true,about:'A cabinet with a pretty display.',...wood('cabinet_small_decorated','#ffc7e4',{width:1.1})},
  {id:'coffeeTable',name:'Coffee Table',price:260,daily:true,about:'A table for snacks and magazines.',...pink('table_medium','#f6d6e8',1.3)},
  {id:'chair',name:'Cozy Chair',price:140,daily:true,about:'A simple, comfy chair.',...pink('chair_A','#ff9fd2',.7)},
  {id:'bookStack',name:'Book Stack',price:70,daily:true,about:'A little stack of storybooks.',...wood('book_set','#ffffff',{width:.5})},
  {id:'mirrorFrame',name:'Mirror Frame',price:160,daily:true,about:'A standing frame for your favorite picture.',...wood('pictureframe_standing_B','#ffffff',{height:.8})},
  // Added from KayKit Furniture Bits and the Kenney Furniture Kit (both CC0).
  {id:'sunnySofa',name:'Sunny Sofa',price:600,about:'A golden sofa for movie nights.',parts:[{file:'couch',tint:'#fff1e2',width:1.9}]},
  {id:'sunnyArmchair',name:'Sunny Armchair',price:380,about:'A deep armchair with a cushion.',parts:[{file:'armchair',tint:'#fff1e2',width:1.0}]},
  {id:'longSofa',name:'Long Lounge Sofa',price:820,about:'Room for the whole friend group.',parts:[{file:'kn:loungeSofaLong',tint:'#fff1e2',width:2.5}]},
  {id:'cornerSofa',name:'Corner Sofa',price:1100,about:'A big corner sofa for sleepovers.',parts:[{file:'kn:loungeSofaCorner',tint:'#fff1e2',width:2.4}]},
  {id:'relaxChair',name:'Relax Chair',price:460,about:'A reclining chair that hugs you back.',parts:[{file:'kn:loungeChairRelax',tint:'#fff1e2',width:1.1}]},
  {id:'ottoman',name:'Soft Ottoman',price:160,about:'A cushy footrest.',parts:[{file:'kn:loungeSofaOttoman',tint:'#fff1e2',width:0.9}]},
  {id:'guestBed',name:'Guest Bed',price:750,about:'A cozy bed for a friend who stays over.',parts:[{file:'bed_single_B',tint:'#fff1e2',width:2.1}]},
  {id:'grandBed',name:'Grand Bed',price:1300,about:'A big bed with plenty of pillows.',parts:[{file:'bed_double_B',tint:'#fff1e2',width:2.4}]},
  {id:'bunkBed',name:'Bunk Beds',price:1000,about:'Two beds in one, perfect for sleepovers.',parts:[{file:'kn:bedBunk',tint:'#fff1e2',width:2.2}]},
  {id:'nightstand',name:'Bedside Table',price:220,about:'A little table with a drawer.',parts:[{file:'kn:cabinetBedDrawerTable',tint:'#fff1e2',height:0.7}]},
  {id:'dresser',name:'Dresser',price:420,about:'Plenty of room for outfits.',parts:[{file:'kn:cabinetBedDrawer',tint:'#fff1e2',width:1.2}]},
  {id:'diningTable',name:'Dining Table',price:340,about:'A long table for dinner with friends.',parts:[{file:'table_medium_long',tint:'#fff1e2',width:1.9}]},
  {id:'roundTable',name:'Round Table',price:280,about:'A round table for tea and games.',parts:[{file:'kn:tableRound',tint:'#fff1e2',width:1.3}]},
  {id:'sideTable',name:'Side Table',price:150,about:'A handy table next to the sofa.',parts:[{file:'kn:sideTable',tint:'#fff1e2',height:0.55}]},
  {id:'diningChair',name:'Dining Chair',price:130,about:'A sturdy wooden chair.',parts:[{file:'chair_B_wood',tint:'#fff1e2',width:0.65}]},
  {id:'paintedChair',name:'Painted Chair',price:130,about:'A chair with a soft blue seat.',parts:[{file:'chair_C',tint:'#fff1e2',width:0.65}]},
  {id:'woodChair',name:'Wood Chair',price:120,about:'A classic wooden chair.',parts:[{file:'chair_A_wood',tint:'#fff1e2',width:0.65}]},
  {id:'stool',name:'Wood Stool',price:80,about:'A small stool for anywhere.',parts:[{file:'chair_stool_wood',tint:'#fff1e2',width:0.5}]},
  {id:'cushionStool',name:'Cushion Stool',price:90,about:'A stool with a soft seat.',parts:[{file:'chair_stool',tint:'#fff1e2',width:0.5}]},
  {id:'barStool',name:'Bar Stool',price:110,about:'A tall stool for the kitchen bar.',parts:[{file:'kn:stoolBar',tint:'#fff1e2',height:0.8}]},
  {id:'deskChair',name:'Desk Chair',price:150,about:'A comfy chair for writing letters.',parts:[{file:'kn:chairDesk',tint:'#fff1e2',height:0.95}]},
  {id:'writingDesk',name:'Writing Desk',price:380,about:'A desk for journals and plans.',parts:[{file:'kn:desk',tint:'#fff1e2',width:1.4}]},
  {id:'smallCabinet',name:'Small Cabinet',price:250,about:'A tidy little cabinet.',parts:[{file:'cabinet_small',tint:'#fff1e2',width:0.9}]},
  {id:'mediumCabinet',name:'Medium Cabinet',price:330,about:'Cabinet with space for everything.',parts:[{file:'cabinet_medium',tint:'#fff1e2',width:1.2}]},
  {id:'displayCabinet',name:'Display Cabinet',price:420,about:'A cabinet with a pretty display on top.',parts:[{file:'cabinet_medium_decorated',tint:'#fff1e2',width:1.2}]},
  {id:'tvCabinet',name:'Cozy TV Stand',price:480,about:'A low cabinet for the television.',parts:[{file:'kn:cabinetTelevision',tint:'#fff1e2',width:1.5}]},
  {id:'television',name:'Television',price:350,about:'For movie nights at home.',parts:[{file:'kn:televisionModern',tint:'#fff1e2',width:1.2}]},
  {id:'bookcase',name:'Bookcase',price:460,about:'A bookcase for your whole library.',parts:[{file:'kn:bookcaseOpen',tint:'#fff1e2',height:1.7}]},
  {id:'closedBookcase',name:'Closed Bookcase',price:520,about:'A bookcase with doors for secrets.',parts:[{file:'kn:bookcaseClosedDoors',tint:'#fff1e2',height:1.7}]},
  {id:'coatRack',name:'Coat Rack',price:140,about:'Hang up hats and cloaks.',parts:[{file:'kn:coatRackStanding',tint:'#fff1e2',height:1.6}]},
  {id:'ovalRugBlue',name:'Blue Oval Rug',price:160,about:'A soft oval rug.',parts:[{file:'rug_oval_B',tint:'#fff1e2',width:2.2}]},
  {id:'rectRug',name:'Rectangle Rug',price:200,about:'A big rectangle rug.',parts:[{file:'rug_rectangle_A',tint:'#fff1e2',width:2.4}]},
  {id:'rectRugB',name:'Garden Rug',price:200,about:'A rug that ties the room together.',parts:[{file:'rug_rectangle_B',tint:'#fff1e2',width:2.4}]},
  {id:'stripedRugB',name:'Stripe Rug',price:240,about:'A stripe rug with a pop of color.',parts:[{file:'rug_rectangle_stripes_B',tint:'#fff1e2',width:2.2}]},
  {id:'roundRug',name:'Round Rug',price:170,about:'A round rug.',parts:[{file:'kn:rugRound',tint:'#fff1e2',width:1.8}]},
  {id:'welcomeMat',name:'Welcome Mat',price:70,about:'A mat for the doorway.',parts:[{file:'kn:rugDoormat',tint:'#fff1e2',width:0.9}]},
  {id:'blueCushion',name:'Blue Cushion',price:60,about:'A squishy cushion.',parts:[{file:'pillow_B',tint:'#fff1e2',width:0.5}]},
  {id:'bigPlant',name:'Potted Plant',price:200,about:'A leafy plant in a pot.',parts:[{file:'kn:pottedPlant',tint:'#fff1e2',height:1.1}]},
  {id:'plantOne',name:'Little Plant',price:90,about:'A small leafy friend.',parts:[{file:'kn:plantSmall1',tint:'#fff1e2',height:0.55}]},
  {id:'plantTwo',name:'Fern Pot',price:90,about:'A fern for a bright corner.',parts:[{file:'kn:plantSmall2',tint:'#fff1e2',height:0.55}]},
  {id:'plantThree',name:'Herb Pot',price:90,about:'Fresh herbs for the kitchen.',parts:[{file:'kn:plantSmall3',tint:'#fff1e2',height:0.5}]},
  {id:'bigCactus',name:'Cactus Pair',price:120,about:'A prickly pair.',parts:[{file:'cactus_medium_B',tint:'#fff1e2',height:0.9}]},
  {id:'tinyCactus',name:'Tiny Cactus',price:60,about:'A very small cactus.',parts:[{file:'cactus_small_B',tint:'#fff1e2',height:0.45}]},
  {id:'roundLamp',name:'Round Floor Lamp',price:210,about:'A lamp with a soft round shade.',parts:[{file:'kn:lampRoundFloor',tint:'#fff1e2',height:1.5}]},
  {id:'squareLamp',name:'Square Table Lamp',price:120,about:'A tidy little lamp.',parts:[{file:'kn:lampSquareTable',tint:'#fff1e2',height:0.5}]},
  {id:'radio',name:'Old Radio',price:130,about:'Plays cozy tunes in your imagination.',parts:[{file:'kn:radio',tint:'#fff1e2',width:0.5}]},
  {id:'booksPile',name:'Pile of Books',price:50,about:'A pile for later.',parts:[{file:'kn:books',tint:'#fff1e2',width:0.5}]},
  {id:'oneBook',name:'Storybook',price:30,about:'One favorite book.',parts:[{file:'book_single',tint:'#fff1e2',width:0.25}]},
  {id:'stove',name:'Stove',price:560,about:'A stove for baking and bubbling.',parts:[{file:'kn:kitchenStove',tint:'#fff1e2',height:1.0}]},
  {id:'fridge',name:'Tall Fridge',price:640,about:'A big fridge for the harvest.',parts:[{file:'kn:kitchenFridgeLarge',tint:'#fff1e2',height:1.8}]},
  {id:'kitchenSink',name:'Kitchen Sink',price:420,about:'A sink with a window view.',parts:[{file:'kn:kitchenSink',tint:'#fff1e2',height:1.0}]},
  {id:'kitchenCounter',name:'Kitchen Counter',price:300,about:'Counter space for baking.',parts:[{file:'kn:kitchenCabinet',tint:'#fff1e2',height:1.0}]},
  {id:'upperCupboard',name:'Upper Cupboard',price:260,about:'A cupboard for dishes.',parts:[{file:'kn:kitchenCabinetUpper',tint:'#fff1e2',height:0.8}]},
  {id:'kitchenBar',name:'Kitchen Bar',price:520,about:'A breakfast bar for friends.',parts:[{file:'kn:kitchenBar',tint:'#fff1e2',height:1.0}]},
  {id:'coffeeMachine',name:'Coffee Machine',price:150,about:'Morning magic.',parts:[{file:'kn:kitchenCoffeeMachine',tint:'#fff1e2',height:0.45}]},
  {id:'microwave',name:'Microwave',price:140,about:'For quick snacks.',parts:[{file:'kn:kitchenMicrowave',tint:'#fff1e2',height:0.4}]},
  {id:'bathtub',name:'Bathtub',price:700,about:'A deep tub for bubble baths.',parts:[{file:'kn:bathtub',tint:'#fff1e2',width:1.8}]},
  {id:'washBasin',name:'Wash Basin',price:340,about:'A sink for the bathroom.',parts:[{file:'kn:bathroomSink',tint:'#fff1e2',height:0.95}]},
  {id:'toilet',name:'Toilet',price:240,about:'Every home needs one.',parts:[{file:'kn:toilet',tint:'#fff1e2',height:0.8}]},
  {id:'shower',name:'Round Shower',price:640,about:'A round shower stall.',parts:[{file:'kn:showerRound',tint:'#fff1e2',height:2.1}]},
  {id:'washer',name:'Washing Machine',price:380,about:'Keeps outfits fresh.',parts:[{file:'kn:washer',tint:'#fff1e2',height:1.0}]},
  // Tiny Treats (kitchen, bath, baked goods, park) and KayKit Restaurant Bits, all CC0.
  {id:'tkFridge',name:'Pastel Fridge',price:520,about:'A cute fridge for the harvest.',parts:[{file:'tk:fridge',tint:'#ffffff',height:1.7}]},
  {id:'tkStove',name:'Pastel Stove',price:460,about:'A little stove for baking.',parts:[{file:'tk:stove',tint:'#ffffff',height:1.0}]},
  {id:'tkCounterA',name:'Counter',price:260,about:'Counter space for baking.',parts:[{file:'tk:countertop_straight_A',tint:'#ffffff',width:1.0}]},
  {id:'tkCounterB',name:'Counter with Drawers',price:270,about:'Counter with extra drawers.',parts:[{file:'tk:countertop_straight_B',tint:'#ffffff',width:1.0}]},
  {id:'tkSink',name:'Counter Sink',price:380,about:'A sink set into the counter.',parts:[{file:'tk:countertop_sink',tint:'#ffffff',width:1.0}]},
  {id:'tkCorner',name:'Corner Counter',price:280,about:'Wraps the corner of your kitchen.',parts:[{file:'tk:countertop_corner_inner',tint:'#ffffff',width:1.0}]},
  {id:'tkSingle',name:'Single Counter',price:220,about:'A small counter block.',parts:[{file:'tk:countertop_single',tint:'#ffffff',width:0.7}]},
  {id:'kettle',name:'Tea Kettle',price:60,about:'For afternoon tea.',parts:[{file:'tk:kettle',tint:'#ffffff',height:0.3}]},
  {id:'cookPot',name:'Cooking Pot',price:70,about:'A pot for soups and stews.',parts:[{file:'tk:pot',tint:'#ffffff',height:0.3}]},
  {id:'fryPan',name:'Frying Pan',price:60,about:'A pan for pancakes.',parts:[{file:'tk:pan',tint:'#ffffff',width:0.45}]},
  {id:'toaster',name:'Toaster',price:60,about:'Perfect golden toast.',parts:[{file:'tk:toaster',tint:'#ffffff',width:0.3}]},
  {id:'mugBlue',name:'Blue Mug',price:25,about:'A cozy blue mug.',parts:[{file:'tk:mug_blue',tint:'#ffffff',height:0.15}]},
  {id:'mugRed',name:'Red Mug',price:25,about:'A cozy red mug.',parts:[{file:'tk:mug_red',tint:'#ffffff',height:0.15}]},
  {id:'mugYellow',name:'Yellow Mug',price:25,about:'A cozy yellow mug.',parts:[{file:'tk:mug_yellow',tint:'#ffffff',height:0.15}]},
  {id:'plate',name:'Plate',price:25,about:'A plain plate.',parts:[{file:'tk:plate',tint:'#ffffff',width:0.25}]},
  {id:'cuttingBoard',name:'Cutting Board',price:40,about:'For chopping vegetables.',parts:[{file:'tk:cuttingboard',tint:'#ffffff',width:0.4}]},
  {id:'dishRack',name:'Dish Rack',price:90,about:'A rack full of clean plates.',parts:[{file:'tk:dishrack_plates',tint:'#ffffff',width:0.5}]},
  {id:'utensils',name:'Utensil Cup',price:45,about:'Spoons and spatulas.',parts:[{file:'tk:utensils_cup',tint:'#ffffff',height:0.25}]},
  {id:'redJar',name:'Red Container',price:55,about:'A tidy storage container.',parts:[{file:'tk:container_kitchen_A_red',tint:'#ffffff',height:0.35}]},
  {id:'blueJar',name:'Blue Container',price:55,about:'A tidy storage container.',parts:[{file:'tk:container_kitchen_A_blue',tint:'#ffffff',height:0.35}]},
  {id:'ovenGlove',name:'Oven Glove',price:30,about:'For hot trays.',parts:[{file:'tk:oven_glove',tint:'#ffffff',width:0.25}]},
  {id:'tbBath',name:'Bubble Bath',price:650,about:'A deep tub for bubble baths.',parts:[{file:'tb:bath',tint:'#ffffff',width:1.8}]},
  {id:'tbCabinet',name:'Bathroom Cabinet',price:300,about:'A cabinet for towels and soaps.',parts:[{file:'tb:cabinet_bathroom',tint:'#ffffff',height:1.0}]},
  {id:'candle',name:'Candle',price:30,about:'A calm little candle.',parts:[{file:'tb:candle',tint:'#ffffff',height:0.2}]},
  {id:'ducky',name:'Rubber Ducky',price:25,about:'Quack.',parts:[{file:'tb:ducky',tint:'#ffffff',width:0.2}]},
  {id:'bathMat',name:'Bath Mat',price:60,about:'A soft bath mat.',parts:[{file:'tb:mat',tint:'#ffffff',width:0.8}]},
  {id:'bathPlant',name:'Bathroom Plant',price:80,about:'A fern for steamy mornings.',parts:[{file:'tb:plant',tint:'#ffffff',height:0.6}]},
  {id:'slippers',name:'Slippers',price:30,about:'Warm slippers.',parts:[{file:'tb:slippers',tint:'#ffffff',width:0.3}]},
  {id:'towelStack',name:'Towel Stack',price:50,about:'Fluffy stacked towels.',parts:[{file:'tb:towel_stacked',tint:'#ffffff',height:0.4}]},
  {id:'pinkTowel',name:'Pink Towel',price:40,about:'A soft pink towel.',parts:[{file:'tb:towel_pink',tint:'#ffffff',height:0.4}]},
  {id:'soapJar',name:'Pink Soap Jar',price:45,about:'Bubble bath in a pink jar.',parts:[{file:'tb:container_bathroom_A_pink',tint:'#ffffff',height:0.35}]},
  {id:'brushCup',name:'Toothbrush Cup',price:30,about:'A cup of toothbrushes.',parts:[{file:'tb:toothbrush_cup_decorated',tint:'#ffffff',height:0.2}]},
  {id:'cakeBirthday',name:'Birthday Cake',price:180,about:'For a very special day.',parts:[{file:'tg:cake_birthday',tint:'#ffffff',height:0.35}]},
  {id:'cakeChoc',name:'Chocolate Cake',price:160,about:'Rich and fudgy.',parts:[{file:'tg:cake_chocolate',tint:'#ffffff',height:0.3}]},
  {id:'cakeStraw',name:'Strawberry Cake',price:160,about:'Sweet and pink.',parts:[{file:'tg:cake_strawberry',tint:'#ffffff',height:0.3}]},
  {id:'pieApple',name:'Apple Pie',price:120,about:'Made with your own apples.',parts:[{file:'tg:pie_apple',tint:'#ffffff',height:0.2}]},
  {id:'pieCherry',name:'Cherry Pie',price:120,about:'Sweet cherry pie.',parts:[{file:'tg:pie_cherry',tint:'#ffffff',height:0.2}]},
  {id:'cupcake',name:'Cupcake',price:40,about:'A frosted cupcake.',parts:[{file:'tg:cupcake',tint:'#ffffff',height:0.15}]},
  {id:'muffin',name:'Muffin',price:35,about:'A fresh muffin.',parts:[{file:'tg:muffin',tint:'#ffffff',height:0.15}]},
  {id:'cookie',name:'Cookie',price:25,about:'A warm cookie.',parts:[{file:'tg:cookie',tint:'#ffffff',width:0.15}]},
  {id:'croissant',name:'Croissant',price:30,about:'Flaky and buttery.',parts:[{file:'tg:croissant',tint:'#ffffff',width:0.2}]},
  {id:'cinnamonRoll',name:'Cinnamon Roll',price:35,about:'Sticky and sweet.',parts:[{file:'tg:cinnamon_roll',tint:'#ffffff',width:0.2}]},
  {id:'donutPink',name:'Pink Donut',price:30,about:'Pink frosted.',parts:[{file:'tg:donut_pink',tint:'#ffffff',width:0.18}]},
  {id:'donutChoc',name:'Chocolate Donut',price:30,about:'Chocolate glazed.',parts:[{file:'tg:donut_chocolate',tint:'#ffffff',width:0.18}]},
  {id:'waffles',name:'Waffle Stack',price:50,about:'A tall waffle stack.',parts:[{file:'tg:waffle_stacked',tint:'#ffffff',height:0.2}]},
  {id:'baguette',name:'Baguette',price:30,about:'Crusty bread.',parts:[{file:'tg:baguette',tint:'#ffffff',width:0.5}]},
  {id:'bread',name:'Fresh Bread',price:40,about:'A fresh loaf.',parts:[{file:'tg:bread',tint:'#ffffff',width:0.35}]},
  {id:'breadRoll',name:'Bread Roll',price:20,about:'A warm roll.',parts:[{file:'tg:bread_roll',tint:'#ffffff',width:0.15}]},
  {id:'parkBench',name:'Park Bench',price:260,about:'A bench for watching the sunset.',parts:[{file:'tp:bench',tint:'#ffffff',width:1.6}]},
  {id:'parkFountain',name:'Park Fountain',price:900,about:'A fountain for the garden.',parts:[{file:'tp:fountain',tint:'#ffffff',width:2.5}]},
  {id:'streetLantern',name:'Street Lantern',price:220,about:'A glowing lantern post.',parts:[{file:'tp:street_lantern',tint:'#ffffff',height:2.2}]},
  {id:'parkTree',name:'Garden Tree',price:300,about:'A round leafy tree.',parts:[{file:'tp:tree',tint:'#ffffff',height:3}]},
  {id:'bigTree',name:'Great Tree',price:500,about:'A big shady tree.',parts:[{file:'tp:tree_large',tint:'#ffffff',height:4.5}]},
  {id:'bush',name:'Bush',price:90,about:'A round bush.',parts:[{file:'tp:bush',tint:'#ffffff',height:0.8}]},
  {id:'bigBush',name:'Large Bush',price:160,about:'A big bush for a hedge.',parts:[{file:'tp:bush_large',tint:'#ffffff',height:1.2}]},
  {id:'flowerA',name:'Flower Patch',price:40,about:'A patch of flowers.',parts:[{file:'tp:flower_A',tint:'#ffffff',height:0.3}]},
  {id:'flowerB',name:'Wildflowers',price:40,about:'Colorful wildflowers.',parts:[{file:'tp:flower_B',tint:'#ffffff',height:0.3}]},
  {id:'grassA',name:'Grass Tuft',price:30,about:'A soft tuft of grass.',parts:[{file:'tp:grass_A',tint:'#ffffff',height:0.4}]},
  {id:'hedge',name:'Hedge',price:120,about:'A neat hedge.',parts:[{file:'tp:hedge_straight',tint:'#ffffff',width:1.5}]},
  {id:'hedgeLong',name:'Long Hedge',price:180,about:'A long hedge wall.',parts:[{file:'tp:hedge_straight_long',tint:'#ffffff',width:3}]},
  {id:'hedgeCorner',name:'Hedge Corner',price:140,about:'A hedge corner.',parts:[{file:'tp:hedge_corner',tint:'#ffffff',width:1.5}]},
  {id:'bird',name:'Little Bird',price:40,about:'A friendly bird.',parts:[{file:'tp:bird',tint:'#ffffff',height:0.3}]},
  {id:'trashcan',name:'Trash Can',price:40,about:'Keeps the garden tidy.',parts:[{file:'tp:trashcan',tint:'#ffffff',height:0.7}]},
  {id:'cobbles',name:'Cobblestones',price:80,about:'Stepping stones.',parts:[{file:'tp:cobble_stones',tint:'#ffffff',width:2}]},
  {id:'farmTable',name:'Farmhouse Table',price:520,about:'A big table set for a feast.',parts:[{file:'kr:kitchentable_A_large_decorated',tint:'#ffffff',width:2.0}]},
  {id:'woodTable',name:'Wood Table',price:300,about:'A sturdy kitchen table.',parts:[{file:'kr:kitchentable_B',tint:'#ffffff',width:1.4}]},
  {id:'roundTableSet',name:'Set Round Table',price:340,about:'A round table with a tablecloth.',parts:[{file:'kr:table_round_A_decorated',tint:'#ffffff',width:1.4}]},
  {id:'roundTableB',name:'Round Table',price:260,about:'A simple round table.',parts:[{file:'kr:table_round_B',tint:'#ffffff',width:1.2}]},
  {id:'krChairA',name:'Kitchen Chair',price:150,about:'A sturdy kitchen chair.',parts:[{file:'kr:chair_A',tint:'#ffffff',width:0.65}]},
  {id:'krChairB',name:'Kitchen Chair B',price:150,about:'Another kitchen chair.',parts:[{file:'kr:chair_B',tint:'#ffffff',width:0.65}]},
  {id:'krStool',name:'Kitchen Stool',price:90,about:'A stool for the counter.',parts:[{file:'kr:chair_stool',tint:'#ffffff',width:0.5}]},
  {id:'bigStove',name:'Chef Stove',price:620,about:'A big stove for big recipes.',parts:[{file:'kr:stove_multi_decorated',tint:'#ffffff',width:1.2}]},
  {id:'smallStove',name:'Small Stove',price:420,about:'A simple stove.',parts:[{file:'kr:stove_single',tint:'#ffffff',width:0.9}]},
  {id:'decoFridge',name:'Decorated Fridge',price:700,about:'A fridge covered in magnets.',parts:[{file:'kr:fridge_A_decorated',tint:'#ffffff',height:1.9}]},
  {id:'krFridge',name:'Tall Fridge B',price:560,about:'A big fridge.',parts:[{file:'kr:fridge_B',tint:'#ffffff',height:1.7}]},
  {id:'krCabinet',name:'Kitchen Cabinet',price:280,about:'A cabinet with space for everything.',parts:[{file:'kr:kitchencabinet',tint:'#ffffff',width:1.0}]},
  {id:'decoCounter',name:'Decorated Counter',price:340,about:'A counter with a little arrangement.',parts:[{file:'kr:kitchencounter_straight_decorated',tint:'#ffffff',width:1.5}]},
  {id:'krSink',name:'Counter with Sink',price:420,about:'A counter with a deep sink.',parts:[{file:'kr:kitchencounter_sink',tint:'#ffffff',width:1.5}]},
  {id:'krOven',name:'Big Oven',price:560,about:'A wood-fired oven.',parts:[{file:'kr:oven',tint:'#ffffff',height:1.0}]},
  {id:'crateCarrots',name:'Carrot Crate',price:110,about:'A crate of fresh carrots.',parts:[{file:'kr:crate_carrots',tint:'#ffffff',width:0.7}]},
  {id:'crateTomatoes',name:'Tomato Crate',price:110,about:'A crate of ripe tomatoes.',parts:[{file:'kr:crate_tomatoes',tint:'#ffffff',width:0.7}]},
  {id:'cratePotatoes',name:'Potato Crate',price:110,about:'A crate of potatoes.',parts:[{file:'kr:crate_potatoes',tint:'#ffffff',width:0.7}]},
  {id:'crateLettuce',name:'Lettuce Crate',price:110,about:'A crate of crisp lettuce.',parts:[{file:'kr:crate_lettuce',tint:'#ffffff',width:0.7}]},
  {id:'jarLarge',name:'Big Jar',price:70,about:'A jar for dried goods.',parts:[{file:'kr:jar_A_large',tint:'#ffffff',height:0.5}]},
  {id:'jarMedium',name:'Jar',price:55,about:'A medium jar.',parts:[{file:'kr:jar_B_medium',tint:'#ffffff',height:0.4}]},
  {id:'jarSmall',name:'Little Jar',price:40,about:'A tiny jar.',parts:[{file:'kr:jar_C_small',tint:'#ffffff',height:0.3}]},
  {id:'bowl',name:'Bowl',price:30,about:'A deep bowl.',parts:[{file:'kr:bowl',tint:'#ffffff',width:0.3}]},
  {id:'stewPot',name:'Stew Pot',price:90,about:'A pot of bubbling stew.',parts:[{file:'kr:pot_A_stew',tint:'#ffffff',height:0.4}]},
  {id:'dinnerPlate',name:'Dinner Plate',price:120,about:'A full dinner, ready to eat.',parts:[{file:'kr:food_dinner',tint:'#ffffff',width:0.35}]},
  // Build pieces: walls, doorways, windows and floors you can place to shape your own rooms. Kenney Furniture Kit (CC0).
  {id:'wallCream',name:'Cream Wall',price:60,about:'A plaster wall. Rotate it to run either way.',parts:[{file:'kn:wall',tint:'#f4e6cc',width:1.5}]},
  {id:'wallPink',name:'Rose Wall',price:60,about:'A soft rose plaster wall.',parts:[{file:'kn:wall',tint:'#f2c6c0',width:1.5}]},
  {id:'wallMint',name:'Mint Wall',price:60,about:'A fresh mint plaster wall.',parts:[{file:'kn:wall',tint:'#cfe8d4',width:1.5}]},
  {id:'wallWood',name:'Timber Wall',price:80,about:'A warm timber wall.',parts:[{file:'kn:wall',tint:'#d9a56e',width:1.5}]},
  {id:'wallWindow',name:'Window Wall',price:140,about:'A wall with a window to let the sun in.',parts:[{file:'kn:wallWindow',tint:'#f4e6cc',width:1.5}]},
  {id:'wallDoor',name:'Doorway Wall',price:120,about:'A wall with a doorway to walk through.',parts:[{file:'kn:wallDoorway',tint:'#f4e6cc',width:1.5}]},
  {id:'wallHalf',name:'Half Wall',price:40,about:'A short wall piece.',parts:[{file:'kn:wallHalf',tint:'#f4e6cc',width:.75}]},
  {id:'wallCorner',name:'Corner Post',price:50,about:'Joins two walls at a corner.',parts:[{file:'kn:wallCorner',tint:'#e6c99a',width:.8}]},
  {id:'floorWood',name:'Wood Floor',price:30,about:'A warm wood floor tile.',parts:[{file:'kn:floorFull',tint:'#b88a5e',width:1.5}]},
  {id:'floorCream',name:'Cream Floor',price:30,about:'A soft cream floor tile.',parts:[{file:'kn:floorFull',tint:'#efe0c4',width:1.5}]},
  {id:'floorRose',name:'Rose Floor',price:30,about:'A rose-pink floor tile.',parts:[{file:'kn:floorFull',tint:'#f0b9b4',width:1.5}]},
  {id:'floorMint',name:'Mint Floor',price:30,about:'A mint green floor tile.',parts:[{file:'kn:floorFull',tint:'#bfe0c8',width:1.5}]},
  // Sunpetal Market holiday pieces (December to Lunar New Year). Sold at the market stalls only, kept all year.
  {id:'hdCocoa',name:'Hot Cocoa Mug',price:60,stall:'cocoa',about:'A mug of cocoa with a marshmallow.',parts:[{file: "hd:hot_chocolate_decorated", tint: "#ffffff", height: 0.26}]},
  {id:'hdCocoaPlain',name:'Cocoa Cup',price:40,stall:'cocoa',about:'Plain cocoa, still warm.',parts:[{file: "hd:hot_chocolate", tint: "#ffffff", height: 0.22}]},
  {id:'hdMilk',name:'Milk Bottle',price:40,stall:'cocoa',about:'Fresh milk for the cocoa.',parts:[{file: "hd:milk", tint: "#ffffff", height: 0.3}]},
  {id:'hdCookiePlate',name:'Cookie Plate',price:90,stall:'cocoa',about:'A plate of holiday cookies.',parts:[{file: "hd:plate_decorated_A", tint: "#ffffff", width: 0.4}]},
  {id:'hdArmchair',name:'Fireside Armchair',price:420,stall:'cocoa',about:'A big red armchair for snowy evenings.',parts:[{file: "hd:chair_large_red", tint: "#ffffff", width: 0.95, solid: true}]},
  {id:'hdFootstool',name:'Fireside Footstool',price:160,stall:'cocoa',about:'Put your feet up.',parts:[{file: "hd:footstool_red", tint: "#ffffff", width: 0.55}]},
  {id:'hdGingerHouse',name:'Gingerbread House',price:220,stall:'gingerbread',about:'Iced and sprinkled.',parts:[{file: "hd:gingerbread_house_decorated", tint: "#ffffff", width: 0.6}]},
  {id:'hdGingerHousePlain',name:'Plain Gingerbread House',price:150,stall:'gingerbread',about:'Ready for your own icing.',parts:[{file: "hd:gingerbread_house", tint: "#ffffff", width: 0.6}]},
  {id:'hdGingerMan',name:'Gingerbread Friend',price:70,stall:'gingerbread',about:'He will not run away.',parts:[{file: "hd:gingerbread_man", tint: "#ffffff", height: 0.38}]},
  {id:'hdCookie',name:'Big Cookie',price:50,stall:'gingerbread',about:'One very big cookie.',parts:[{file: "hd:cookie", tint: "#ffffff", width: 0.3}]},
  {id:'hdCandyCane',name:'Candy Cane',price:60,stall:'gingerbread',about:'Red and white stripes.',parts:[{file: "hd:candycane_small", tint: "#ffffff", height: 0.5}]},
  {id:'hdSnowman',name:'Snowman',price:280,stall:'gingerbread',about:'A cheerful snowman. He never melts indoors.',parts:[{file: "hd:snowman_A", tint: "#ffffff", height: 1.25, solid: true}]},
  {id:'hdSnowmanB',name:'Little Snowman',price:220,stall:'gingerbread',about:'A smaller snowman friend.',parts:[{file: "hd:snowman_B", tint: "#ffffff", height: 1.0, solid: true}]},
  {id:'hdTree',name:'Holiday Tree',price:650,stall:'gift',about:'A decorated tree with lights.',parts:[{file: "hd:christmas_tree_decorated", tint: "#ffffff", height: 2.1, solid: true}]},
  {id:'hdWreath',name:'Wreath',price:180,stall:'gift',about:'Evergreen with a red bow.',parts:[{file: "hd:wreath", tint: "#ffffff", width: 0.6}]},
  {id:'hdGiftRed',name:'Red Gift',price:90,stall:'gift',about:'Wrapped with care.',parts:[{file: "hd:present_A_red", tint: "#ffffff", width: 0.45}]},
  {id:'hdGiftBlue',name:'Blue Gift',price:90,stall:'gift',about:'A tall blue gift.',parts:[{file: "hd:present_B_blue", tint: "#ffffff", width: 0.45}]},
  {id:'hdGiftGreen',name:'Green Gift',price:90,stall:'gift',about:'A green gift with a bow.',parts:[{file: "hd:present_C_green", tint: "#ffffff", width: 0.45}]},
  {id:'hdGiftRound',name:'Round Gift',price:110,stall:'gift',about:'A round yellow gift.',parts:[{file: "hd:present_sphere_A_yellow", tint: "#ffffff", width: 0.4}]},
  {id:'hdBell',name:'Holiday Bell',price:120,stall:'gift',about:'Rings softly.',parts:[{file: "hd:bell_decorated", tint: "#ffffff", height: 0.32}]},
  {id:'hdLantern',name:'Holiday Lantern',price:160,stall:'gift',about:'A warm little lantern.',parts:[{file: "hd:lantern_decorated", tint: "#ffffff", height: 0.5}]},
  {id:'hdMistletoe',name:'Mistletoe',price:100,stall:'gift',about:'Hang it up high.',parts:[{file: "hd:mistletoe_A", tint: "#ffffff", height: 0.4}]},
  {id:'hdTrain',name:'Toy Train',price:300,stall:'gift',about:'A shiny toy locomotive.',parts:[{file: "hd:train_locomotive", tint: "#ffffff", width: 0.7}]},
];
furnitureCatalog.push(...packFurniture);   // plants, bath and cafe pieces from the optimized asset packs
export const furnitureCategories=['Build','Living','Bedroom','Kitchen','Bath','Treats','Decor','Garden','Holiday'];
export function furnitureCategory(item){
  const file=item.parts[0].file,pre=/^([a-z]{2}):/.exec(file)?.[1],name=file.replace(/^[a-z]{2}:/,'');
  if(/^(wall|floor)/.test(name)&&pre==='kn')return 'Build';
  if(pre==='hd')return 'Holiday';
  if(pre==='tg')return 'Treats';
  if(pre==='tp')return 'Garden';
  if(pre==='gb')return 'Bath';
  if(pre==='gc'&&/sidewalk|awning|chalkboard|bistro-table|chair-bentwood/.test(name))return 'Garden';
  if(pre==='gc')return /cake|croissant|cookie|cupcake|donut|baguette|bread|cinnamon|milkshake|latte|tea|coffee-cup|pour-over|pastry|layer/.test(name)?'Treats':'Kitchen';
  if(pre==='tn')return /^(pot_|pots_|saucer|watering|shovel)/.test(name)?'Garden':'Decor';
  if(pre==='tb'||/bath|toilet|shower|washer/i.test(name))return 'Bath';
  if(pre==='tk'||pre==='kr'||/kitchen|stool_bar|stoolBar/i.test(name)||/^(table_medium_long|tableRound|chair_B_wood|chair_A_wood|chair_C|chair_stool|chair_stool_wood|chair_B)$/.test(name))return 'Kitchen';
  if(/bed|nightstand|cabinetBedDrawer/i.test(name))return 'Bedroom';
  if(/rug|lamp|plant|cactus|book|radio|pillow|frame|coat|television/i.test(name))return 'Decor';
  return 'Living';
}
export const furnitureById=Object.fromEntries(furnitureCatalog.map(item=>[item.id,item]));
// Roughly how much floor a piece covers, used to find a free spot for new purchases.
export const furnitureRadius=item=>Math.max(...item.parts.map(part=>part.width?part.width/2:.35));

// The part of the cottage floor where furniture can go. Local to the room, clear of the
// kitchen, the wardrobe and the doorway.
export const roomFloor={left:-3.8,right:3.8,back:-2.5,front:3.1};

const cache=new Map();
function loadModel(file) {
  // 'kn:' Kenney Furniture Kit, 'tk:' 'tb:' 'tg:' 'tp:' Tiny Treats kitchen, bath, baked goods and park (Isa Lousberg), 'kr:' KayKit Restaurant Bits. All CC0. Plain names are KayKit Furniture Bits.
  const m=/^([a-z]{2}):(.+)$/.exec(file);
  const path=m?'./environment/props/'+m[1]+'-'+m[2]+'.glb':dir+file+'.glb';
  if(!hasReefModel(path))return Promise.reject(new Error('missing '+file));
  if(!cache.has(path))cache.set(path,loadReefModel(path).catch(error=>{cache.delete(path);throw error;}));
  return cache.get(path);
}

function fit(model,{width,height}) {
  const box=new T.Box3().setFromObject(model);
  const size=box.getSize(new T.Vector3());
  model.scale.multiplyScalar(height?height/size.y:width/Math.max(size.x,size.z));
  box.setFromObject(model);
  const center=box.getCenter(new T.Vector3());
  model.position.set(-center.x,-box.min.y,-center.z);
}

function dress(model,tint,solid) {
  const color=new T.Color(tint);
  model.traverse(object=>{
    if(!object.isMesh)return;
    object.castShadow=true;
    object.receiveShadow=true;
    object.material=object.material.clone();
    if(solid){object.material.map=null;object.material.color.copy(color);}
    else object.material.color.multiply(color);
    object.material.roughness=.55;
  });
}

export function buildFurniturePiece(item){return build(item);}
function build(item) {
  const group=new T.Group();
  for(const part of item.parts){
    loadModel(part.file).then(({scene})=>{
      const model=scene.clone(true);
      const holder=new T.Group();
      holder.add(model);
      fit(model,part);
      dress(model,part.tint,part.solid);
      holder.position.set(0,part.y??0,part.z??0);
      group.add(holder);
    }).catch(()=>{});
  }
  return group;
}

export function createFurniture(parent) {
  const pieces=new Map();
  const plainTables=new Set(['lowTable','coffeeTable','diningTable','roundTable','sideTable','woodTable','roundTableB']);
  const pops=new Map();
  const ring=new T.Mesh(new T.TorusGeometry(.62,.035,8,40),new T.MeshBasicMaterial({color:'#fff3a8'}));
  ring.rotation.x=-Math.PI/2;
  ring.position.y=.03;
  ring.visible=false;
  parent.add(ring);
  let started=false;
  return {
    // Show exactly the pieces in `items`: {uid,id,x,z,rot}. New pieces spring in.
    setLayout(items,selected='') {
      const present=new Set();
      for(const entry of items){
        const item=furnitureById[entry.id];
        if(!item)continue;
        present.add(entry.uid);
        let piece=pieces.get(entry.uid);
        if(!piece){
          piece={group:build(item),id:entry.id,wall:/^wall/.test(entry.id),rot:entry.rot};
          parent.add(piece.group);
          pieces.set(entry.uid,piece);
          piece.group.userData.uid=entry.uid;
          if(started)pops.set(entry.uid,0);
        }
        piece.group.position.set(entry.x,0,entry.z);
        piece.group.rotation.y=entry.rot*Math.PI/2;
        piece.rot=entry.rot;
        if(!pops.has(entry.uid))piece.group.scale.setScalar(1);
      }
      for(const [uid,piece] of pieces){
        if(present.has(uid))continue;
        parent.remove(piece.group);
        pieces.delete(uid);
        pops.delete(uid);
      }
      const chosen=pieces.get(selected);
      ring.visible=Boolean(chosen);
      if(chosen)ring.position.set(chosen.group.position.x,.03,chosen.group.position.z);
      started=true;
    },
    // Tabletop points in cottage-local meters; use only bare, flat verified furniture types.
    tableSurfaces(){
      const out=[],count={};
      for(const [uid,piece] of pieces){
        if(!plainTables.has(piece.id)||!piece.group.children.length||pops.has(uid))continue;
        const g=piece.group;
        if(!piece.tableBounds){
          g.updateWorldMatrix(true,true);
          const inv=g.matrixWorld.clone().invert(),b=new T.Box3(),v=new T.Vector3();
          g.traverse(o=>{
            if(!o.isMesh)return;
            if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
            const z=o.geometry.boundingBox;
            for(const x of [z.min.x,z.max.x])for(const y of [z.min.y,z.max.y])for(const d of [z.min.z,z.max.z])
              b.expandByPoint(v.set(x,y,d).applyMatrix4(o.matrixWorld).applyMatrix4(inv));
          });
          const d=b.getSize(new T.Vector3());
          if(b.isEmpty()||d.y<.2||d.x<.27||d.z<.27)continue;
          const c=b.getCenter(new T.Vector3());
          piece.tableBounds={center:c,y:b.max.y,width:d.x,depth:d.z};
        }
        const b=piece.tableBounds,wide=b.width>=1.26&&b.width>=b.depth*1.4&&piece.id!=='roundTableB';
        const amount=wide?2:1, idx=(count[piece.id]??0)+1;
        count[piece.id]=idx;
        for(let slot=0;slot<amount;slot++){
          const v=new T.Vector3(b.center.x+(wide?(slot===0?-.25:.25)*b.width:0),b.y,b.center.z)
            .applyAxisAngle(new T.Vector3(0,1,0),g.rotation.y).add(g.position);
          out.push({uid,slot,label:furnitureById[piece.id].name+' '+idx+(wide?(slot===0?' · left':' · right'):''),x:v.x,y:v.y,z:v.z,rot:g.rotation.y,size:Math.min(.37,b.depth*.66,b.width*.66/amount)});
        }
      }
      return out;
    },
    // Boxes (world space) for pieces tall enough to walk around, so the player can't stroll through walls and sofas.
    solids() {
      const out=[];
      for(const [,piece] of pieces){
        const box=new T.Box3().setFromObject(piece.group);
        if(box.isEmpty()||box.max.y<.45)continue;
        out.push({minX:box.min.x,maxX:box.max.x,minZ:box.min.z,maxZ:box.max.z});
      }
      return out;
    },
    // The uid of the piece under the ray, if any.
    pick(ray) {
      let found='',nearest=Infinity;
      const hit=new T.Vector3();
      for(const [uid,piece] of pieces){
        const box=new T.Box3().setFromObject(piece.group);
        if(box.isEmpty())continue;
        if(!ray.intersectBox(box,hit))continue;
        const distance=ray.origin.distanceToSquared(hit);
        if(distance<nearest){nearest=distance;found=uid;}
      }
      return found;
    },
    // Walls between the camera and the player melt away so you can always see yourself, like in a dollhouse.
    fadeWalls(px,pz,dt) {
      for(const [,piece] of pieces){
        if(!piece.wall)continue;
        const p=piece.group.position;
        const along=piece.rot%2===0;
        const half=.8;
        const inFront=p.z>pz-.4&&(along?Math.abs(p.x-px)<half+1.1:Math.abs(p.z-pz)<half+1.1&&p.x>px-3&&p.x<px+3);
        const target=inFront?.22:1;
        piece.fade=(piece.fade??1)+(target-(piece.fade??1))*Math.min(1,dt*8);
        piece.group.traverse(o=>{
          if(!o.isMesh)return;
          o.material.transparent=piece.fade<.99;
          o.material.opacity=piece.fade;
          o.material.depthWrite=piece.fade>.6;
        });
      }
    },
    tick(dt) {
      for(const [uid,time] of pops){
        const piece=pieces.get(uid);
        if(!piece){pops.delete(uid);continue;}
        const u=Math.min(1,time+dt/.6);
        const spring=u>=1?1:1-Math.exp(-6*u)*Math.cos(u*Math.PI*3.4);
        piece.group.scale.setScalar(Math.max(.01,spring));
        if(u>=1)pops.delete(uid);
        else pops.set(uid,u);
      }
      ring.rotation.z+=dt*.8;
    }
  };
}
