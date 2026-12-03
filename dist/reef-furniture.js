// Furniture for the cottage. Every piece is a real 3D model from the KayKit Furniture Bits
// pack by Kay Lousberg (CC0, free for any use), tinted to match the cottage palette.
// Pieces are bought at the Pearl Boutique and then placed anywhere in the room.
import * as T from './vendor/three.module.min.js';
import { loadReefModel, hasReefModel } from './reef-model-loader.js';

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
  {id:'treasureShelf',name:'Treasure Shelf',price:520,daily:true,about:'A shelf full of keepsakes.',...wood('shelf_B_large_decorated','#ffd9ec',{width:1.8})},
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
  {id:'shelfSmall',name:'Little Shelf',price:200,about:'A small shelf for knickknacks.',parts:[{file:'shelf_A_small',tint:'#fff1e2',height:1.0}]},
  {id:'shelfTall',name:'Tall Shelf',price:350,about:'A tall shelf for books and treasures.',parts:[{file:'shelf_A_big',tint:'#fff1e2',width:2.0}]},
  {id:'decoShelf',name:'Decorated Shelf',price:280,about:'A shelf already dressed with keepsakes.',parts:[{file:'shelf_B_small_decorated',tint:'#fff1e2',height:1.1}]},
  {id:'plainShelf',name:'Open Shelf',price:400,about:'A big open shelf.',parts:[{file:'shelf_B_large',tint:'#fff1e2',width:2.0}]},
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
  {id:'washer',name:'Washing Machine',price:380,about:'Keeps outfits fresh.',parts:[{file:'kn:washer',tint:'#fff1e2',height:1.0}]}
];
export const furnitureById=Object.fromEntries(furnitureCatalog.map(item=>[item.id,item]));
// Roughly how much floor a piece covers, used to find a free spot for new purchases.
export const furnitureRadius=item=>Math.max(...item.parts.map(part=>part.width?part.width/2:.35));

// The part of the cottage floor where furniture can go. Local to the room, clear of the
// kitchen, the wardrobe and the doorway.
export const roomFloor={left:-3.7,right:3.7,back:-.7,front:3.0};

const cache=new Map();
function loadModel(file) {
  // 'kn:name' is the Kenney Furniture Kit (CC0), plain names are KayKit Furniture Bits (CC0).
  const path=file.startsWith('kn:')?'./environment/props/kn-'+file.slice(3)+'.glb':dir+file+'.glb';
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
          piece={group:build(item),id:entry.id};
          parent.add(piece.group);
          pieces.set(entry.uid,piece);
          piece.group.userData.uid=entry.uid;
          if(started)pops.set(entry.uid,0);
        }
        piece.group.position.set(entry.x,0,entry.z);
        piece.group.rotation.y=entry.rot*Math.PI/2;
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
