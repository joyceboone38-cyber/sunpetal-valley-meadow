// Ready-made homes for Build Mode. Each preset is a plain lot layout (floor tiles, wall edges, items) that the
// player can drop onto the lot, then keep editing. Edge keys: 'h,i,j' is the wall along the top of tile (i,j),
// 'v,i,j' the wall along its left side. The front door always faces the bottom (south) edge.
import {furnitureById} from './reef-furniture.js';
import {meadowHomes} from './reef-meadow-homes.js';
const item=(kind,rotation=0)=>({kind,rotation});

function start(size){return {tiles:{},edges:{},items:{},roof:true,grid:size};}

// A rectangular room: floor, four walls, optional door and windows on named sides.
function room(l,x,z,w,d,{floor='planks',door,windows=[]}={}){
  for(let i=x;i<x+w;i++)for(let j=z;j<z+d;j++)l.tiles[i+','+j]=floor;
  for(let i=x;i<x+w;i++){l.edges['h,'+i+','+z]='wall';l.edges['h,'+i+','+(z+d)]='wall';}
  for(let j=z;j<z+d;j++){l.edges['v,'+x+','+j]='wall';l.edges['v,'+(x+w)+','+j]='wall';}
  if(door)l.edges['h,'+door+','+(z+d)]='door';
  for(const [side,at] of windows){
    if(side==='n')l.edges['h,'+at+','+z]='window';
    else if(side==='s')l.edges['h,'+at+','+(z+d)]='window';
    else if(side==='w')l.edges['v,'+x+','+at]='window';
    else l.edges['v,'+(x+w)+','+at]='window';
  }
}
const put=(l,i,j,kind,rotation=0)=>{l.items[i+','+j]=item(kind,rotation);};
const wallV=(l,i,j0,j1,doorAt)=>{for(let j=j0;j<j1;j++)l.edges['v,'+i+','+j]=j===doorAt?'door':'wall';};
const wallH=(l,j,i0,i1,doorAt)=>{for(let i=i0;i<i1;i++)l.edges['h,'+i+','+j]=i===doorAt?'door':'wall';};
const tiles=(l,x,z,w,d,floor)=>{for(let i=x;i<x+w;i++)for(let j=z;j<z+d;j++)l.tiles[i+','+j]=floor;};


// A front yard: a path from the door, flowers either side of it, bushes at the corners, lanterns and a hedge along the lot edge.
function frontYard(l,size,doorX,frontZ,x0,x1){
  const edgeZ=size-1;
  for(let j=frontZ;j<=edgeZ;j++)l.tiles[doorX+','+j]='path';
  const row=frontZ+2;
  if(row<edgeZ){
    for(const d of[-3,-2,2,3]){const i=doorX+d;if(i>=0&&i<size)put(l,i,row,d%2?'flowerA':'flowerB');}
    for(const d of[-5,5]){const i=doorX+d;if(i>=0&&i<size)put(l,i,row,'streetLantern');}
    for(const i of[x0-1,x1]){if(i>=0&&i<size)put(l,i,frontZ-1,'bush');}
  }
  for(let i=Math.max(0,x0-1);i<=Math.min(size-1,x1);i++){if(Math.abs(i-doorX)<=1)continue;if(edgeZ>row)put(l,i,edgeZ,'hedge');}
}

export const PRESET_HOMES=[
  ...meadowHomes,
  {id:'twostory',name:'Two-story home',blurb:'Kitchen and living room downstairs, a staircase up to a bedroom and a balcony over the front door.',build(size){
    const l=start(size),x=Math.floor((size-8)/2),z=2;
    room(l,x,z,8,7,{door:x+4,windows:[['n',x+3],['n',x+6],['w',z+3],['e',z+2],['e',z+5],['s',x+2],['s',x+6]]});
    // staircase against the west wall, climbing north to the landing at (x,z) upstairs
    put(l,x,z+5,'p:stairs',2);
    put(l,x+2,z,'stove');put(l,x+3,z,'kitchenCounter');put(l,x+4,z,'kitchenSink');put(l,x+5,z,'fridge');
    put(l,x+4,z+3,'roundTable');put(l,x+3,z+3,'woodChair');put(l,x+5,z+3,'woodChair');
    put(l,x+6,z+5,'sunnySofa');put(l,x+6,z+4,'rectRug');put(l,x+7,z+5,'tableLamp');put(l,x+2,z+5,'plantOne');
    // upstairs: bedroom with a balcony over the front door
    const up={tiles:{},edges:{},items:{}};
    for(let i=x+1;i<x+8;i++)for(let j=z;j<z+7;j++)up.tiles[i+','+j]='planks';
    up.tiles[x+','+z]='planks';
    for(let i=x+2;i<x+6;i++)up.tiles[i+','+(z+7)]='planks';
    for(let i=x;i<x+8;i++)up.edges['h,'+i+','+z]=(i===x+3||i===x+6)?'window':'wall';
    for(let j=z;j<z+7;j++)up.edges['v,'+(x+8)+','+j]=j===z+3?'window':'wall';
    up.edges['v,'+x+','+z]='wall';
    for(let j=z+1;j<z+6;j++)up.edges['v,'+x+','+j]='wall';
    for(let j=z+1;j<z+7;j++)up.edges['v,'+(x+1)+','+j]='fence';
    for(let i=x+1;i<x+8;i++)up.edges['h,'+i+','+(z+7)]=i===x+3?'door':(i===x+2||i===x+4||i===x+6)?'window':'wall';
    for(let i=x+2;i<x+6;i++)up.edges['h,'+i+','+(z+8)]='fence';
    up.edges['v,'+(x+2)+','+(z+7)]='fence';up.edges['v,'+(x+6)+','+(z+7)]='fence';
    const upPut=(i,j,kind,r=0)=>{up.items[i+','+j]=item(kind,r);};
    upPut(x+6,z+1,'doubleBed');upPut(x+7,z+1,'nightstand');upPut(x+5,z+1,'nightstand');
    upPut(x+5,z+3,'rectRug');upPut(x+7,z+4,'dresser');upPut(x+2,z+1,'bookcase');upPut(x+3,z+5,'armchair');upPut(x+7,z+6,'plantTwo');
    upPut(x+4,z+7,'gc_bistro-table');upPut(x+2,z+7,'plantThree');upPut(x+5,z+7,'gc_cafe-chair-bentwood',3);
    l.up=up;
    frontYard(l,size,x+4,z+7,x,x+8);
    return l;
  }},
  {id:'gardenhouse',name:'Garden house',blurb:'A two-story cottage with a balcony, arched windows, a glass greenhouse wing, a wishing well, a veggie bed and a lattice fence.',build(size){
    const l=PRESET_HOMES.find(p=>p.id==='twostory').build(size),x=Math.floor((size-8)/2),z=2;
    // greenhouse wing on the east side
    tiles(l,x+8,z+2,3,3,'path');
    put(l,x+9,z+4,'p:greenhouse');
    // lattice fence along both sides of the front gate
    for(let i=x-1;i<x+8;i++){if(Math.abs(i-(x+4))<=1)continue;delete l.items[i+','+(z+10)];}
    for(let i=x-1;i<=x+3;i++)if(i!==x+3)put(l,i,z+10,'p:lattice');
    for(let i=x+5;i<=x+8;i++)put(l,i,z+10,'p:lattice');
    // The greenhouse door must open onto a path: clear its doorstep, lay a path to the front walk, and flank it with veg beds.
    for(const k of [[x+9,z+7],[x+8,z+6],[x+9,z+8],[x+9,z+9],[x+5,z+9],[x+6,z+9],[x+7,z+9],[x+8,z+9],[x+9,z+9]])delete l.items[k[0]+','+k[1]];
    for(let j=z+6;j<=z+9;j++)l.tiles[(x+9)+','+j]='path';
    for(let i=x+5;i<=x+9;i++)l.tiles[i+','+(z+9)]='path';
    put(l,x+7,z+8,'p:well');
    for(const [i,j] of [[x+8,z+8],[x+8,z+7],[x+10,z+7],[x+10,z+8]])put(l,i,j,'p:vegbed');
    for(const [i,j] of [[x-1,z+7],[x-1,z+8],[x+1,z+9],[x+2,z+9]])put(l,i,j,'bush');
    for(const [i,j,k] of [[x,z+8,'flowerA'],[x+1,z+8,'flowerB'],[x+2,z+8,'flowerA'],[x,z+9,'flowerB'],[x+3,z+8,'flowerB'],[x+10,z+9,'flowerA'],[x+10,z+6,'flowerB']])put(l,i,j,k);
    return l;
  }},
  {id:'starter',name:'Starter cottage',blurb:'One small room with a table and a planter. A blank page.',build(size){
    const l=start(size),x=Math.floor((size-6)/2),z=Math.floor((size-5)/2);
    room(l,x,z,6,5,{door:x+2,windows:[['s',x+4]]});
    put(l,x+1,z+2,'table');put(l,x+4,z+4,'planter');
    frontYard(l,size,x+2,z+5,x,x+6);
    return l;
  }},
  {id:'studio',name:'Cozy studio',blurb:'One bright room: bed, sofa, a little kitchen and a rug.',build(size){
    const l=start(size),x=Math.floor((size-8)/2),z=Math.floor((size-6)/2);
    room(l,x,z,8,6,{door:x+3,windows:[['n',x+2],['n',x+5],['s',x+6],['w',z+2]]});
    put(l,x,z,'stove');put(l,x+1,z,'kitchenCounter');put(l,x+2,z,'kitchenSink');put(l,x+3,z,'fridge');
    put(l,x+1,z+2,'roundTable');put(l,x+1,z+1,'woodChair');
    put(l,x+6,z,'doubleBed');put(l,x+7,z,'nightstand');
    put(l,x+5,z+3,'rectRug');put(l,x+5,z+4,'sunnySofa');put(l,x+7,z+3,'tableLamp');
    put(l,x+7,z+5,'plantOne');put(l,x+1,z+5,'coatRack');
    frontYard(l,size,x+3,z+6,x,x+8);
    return l;
  }},
  {id:'oneBed',name:'One bedroom home',blurb:'Living room and kitchen on the left, bedroom and bath on the right.',build(size){
    const l=start(size),x=Math.floor((size-11)/2),z=Math.floor((size-7)/2);
    room(l,x,z,11,7,{door:x+3,windows:[['n',x+2],['n',x+8],['s',x+7],['s',x+9],['w',z+3]]});
    wallV(l,x+6,z,z+7,z+4);
    // kitchen and living
    put(l,x,z,'tkStove');put(l,x+1,z,'tkCounterA');put(l,x+2,z,'tkSink');put(l,x+3,z,'tkFridge');
    put(l,x+1,z+2,'diningTable');put(l,x+1,z+3,'diningChair');
    put(l,x+4,z+4,'rectRugB');put(l,x+3,z+5,'longSofa',1);put(l,x+4,z+2,'coffeeTable');put(l,x+5,z+1,'bigPlant');
    // bedroom and bath
    put(l,x+7,z,'grandBed');put(l,x+9,z,'nightstand');put(l,x+10,z,'dresser');
    tiles(l,x+7,z+4,4,3,'floor');
    put(l,x+7,z+5,'bathtub');put(l,x+9,z+5,'washBasin');put(l,x+10,z+5,'toilet');
    wallH(l,z+4,x+7,x+11,x+8);
    put(l,x+7,z+3,'roundRug');put(l,x+10,z+3,'tableLamp');
    frontYard(l,size,x+3,z+7,x,x+11);
    return l;
  }},
  {id:'family',name:'Family home',blurb:'A big kitchen and living room, two bedrooms and a bath.',build(size){
    const l=start(size),x=Math.floor((size-13)/2),z=Math.floor((size-9)/2);
    room(l,x,z,13,9,{door:x+4,windows:[['n',x+2],['n',x+6],['n',x+10],['s',x+7],['s',x+11],['e',z+3],['w',z+3]]});
    wallH(l,z+4,x+7,x+13,x+9);        // bedrooms sit above, a hall below
    wallV(l,x+10,z,z+4,z+2);          // split the two bedrooms
    wallV(l,x+7,z,z+4,z+2);           // wall to the living side
    tiles(l,x+7,z,6,4,'floor');
    // living, dining and kitchen
    put(l,x,z,'bigStove');put(l,x+1,z,'decoCounter');put(l,x+2,z,'krSink');put(l,x+3,z,'krFridge');put(l,x+5,z,'upperCupboard');
    put(l,x+1,z+2,'farmTable');put(l,x+1,z+3,'krChairA');put(l,x+3,z+2,'krChairB');
    put(l,x+3,z+6,'cornerSofa');put(l,x+4,z+6,'longSofa');put(l,x+4,z+5,'rectRug');put(l,x+5,z+5,'coffeeTable');put(l,x+6,z+6,'tvCabinet');put(l,x+6,z+4,'bookcase');
    put(l,x+1,z+7,'bigPlant');put(l,x,z+8,'coatRack');
    // bedrooms
    put(l,x+7,z,'doubleBed');put(l,x+9,z,'nightstand');put(l,x+7,z+3,'dresser');
    put(l,x+10,z,'singleBed');put(l,x+12,z+1,'nightstand');put(l,x+11,z+3,'roundRug');
    // bath
    tiles(l,x+9,z+5,4,4,'floor');wallV(l,x+9,z+5,z+9,z+6);
    put(l,x+10,z+5,'bathtub');put(l,x+12,z+6,'toilet');put(l,x+11,z+8,'washBasin');
    frontYard(l,size,x+4,z+9,x,x+13);
    return l;
  }},
  {id:'garden',name:'Garden cottage',blurb:'A snug cottage with a fenced garden and flowers.',build(size){
    const l=start(size),x=Math.floor((size-7)/2)+1,z=1;
    room(l,x,z,7,5,{door:x+3,windows:[['n',x+2],['n',x+5],['w',z+2],['e',z+2]]});
    put(l,x,z,'smallStove');put(l,x+1,z,'kitchenCounter');put(l,x+2,z,'kitchenSink');
    put(l,x+5,z,'singleBed');put(l,x+6,z,'nightstand');
    put(l,x+1,z+3,'roundTable');put(l,x+5,z+3,'armchair');put(l,x+3,z+3,'roundRug');put(l,x+6,z+4,'plantTwo');
    // garden below the door
    tiles(l,x-1,z+5,9,7,'path');
    for(let i=x-1;i<x+8;i++){l.edges['h,'+i+','+(z+12)]=(i===x+3)?undefined:'fence';if(l.edges['h,'+i+','+(z+12)]===undefined)delete l.edges['h,'+i+','+(z+12)];}
    for(let j=z+5;j<z+12;j++){l.edges['v,'+(x-1)+','+j]='fence';l.edges['v,'+(x+8)+','+j]='fence';}
    put(l,x,z+6,'flowerA');put(l,x+1,z+6,'flowerB');put(l,x+6,z+6,'flowerA');put(l,x+7,z+6,'flowerB');
    put(l,x,z+9,'bush');put(l,x+7,z+9,'bush');put(l,x+1,z+10,'parkTree');put(l,x+6,z+10,'parkTree');
    put(l,x+2,z+8,'streetLantern');
    // yard pieces: veggie beds, a wishing well, a fire pit, a flower arch at the gate and a mailbox
    put(l,x+1,z+8,'p:vegbed');put(l,x+1,z+9,'p:vegbed');put(l,x+5,z+7,'p:pergola');put(l,x+4,z+9,'p:firepit');put(l,x+3,z+11,'p:arch');put(l,x+7,z+11,'p:mailbox');
    return l;
  }},
  {id:'reading',name:'Reading cottage',blurb:'Bookshelves, a writing desk and a reading chair by the window.',build(size){
    const l=start(size),x=Math.floor((size-7)/2),z=Math.floor((size-5)/2);
    room(l,x,z,7,5,{door:x+3,windows:[['n',x+2],['n',x+5],['w',z+2],['e',z+2]]});
    put(l,x,z,'bookcase');put(l,x+1,z,'closedBookcase');put(l,x+3,z,'bookcase');put(l,x+4,z,'bookcase');put(l,x+6,z,'closedBookcase');
    put(l,x,z+3,'writingDesk');put(l,x+1,z+3,'deskChair');
    put(l,x+3,z+2,'roundRug');put(l,x+3,z+3,'coffeeTable');put(l,x+5,z+3,'sunnyArmchair');put(l,x+6,z+3,'tableLamp');
    put(l,x+6,z+4,'singleBed');put(l,x,z+4,'plantOne');put(l,x+2,z,'booksPile');
    frontYard(l,size,x+3,z+5,x,x+7);
    return l;
  }},
  {id:'kitchen',name:'Kitchen cottage',blurb:'A cook-first home: a long counter, a farm table for friends and a cozy corner.',build(size){
    const l=start(size),x=Math.floor((size-8)/2),z=Math.floor((size-6)/2);
    room(l,x,z,8,6,{door:x+4,windows:[['n',x+6],['s',x+1],['s',x+7],['w',z+3]]});
    put(l,x,z,'tkStove');put(l,x+1,z,'tkCounterA');put(l,x+2,z,'tkSink');put(l,x+3,z,'tkCounterB');put(l,x+4,z,'tkFridge');
    put(l,x+2,z+3,'farmTable');put(l,x+1,z+3,'woodChair');put(l,x+4,z+3,'woodChair');
    put(l,x+7,z,'bigPlant');put(l,x+7,z+3,'singleBed');put(l,x+7,z+2,'nightstand');
    put(l,x+5,z+4,'roundRug');put(l,x,z+5,'coatRack');
    frontYard(l,size,x+4,z+6,x,x+8);
    return l;
  }},
  {id:'bakery',name:'Bakery shop',blurb:'A shopfront with a counter, a display of treats and tables for guests.',build(size){
    const l=start(size),x=Math.floor((size-10)/2),z=Math.floor((size-7)/2);
    room(l,x,z,10,7,{door:x+4,windows:[['s',x+2],['s',x+6],['s',x+8],['n',x+3],['n',x+6]]});
    // kitchen at the back, counter across the middle
    wallH(l,z+2,x,x+10,x+1);
    tiles(l,x,z,10,2,'floor');
    put(l,x+1,z,'bigStove');put(l,x+2,z,'decoCounter');put(l,x+3,z,'krSink');put(l,x+7,z,'krFridge');put(l,x+8,z,'krOven');
    for(let i=x+3;i<x+9;i++)put(l,i,z+3,'kitchenBar');
    put(l,x+4,z+3,'cakeStraw');put(l,x+5,z+3,'pieApple');put(l,x+6,z+3,'croissant');put(l,x+7,z+3,'cupcake');
    put(l,x+8,z+3,'displayCabinet');
    // dining side
    put(l,x+1,z+5,'roundTableB');put(l,x+2,z+5,'woodChair');put(l,x,z+5,'woodChair');
    put(l,x+7,z+5,'roundTableB');put(l,x+8,z+5,'woodChair');put(l,x+6,z+5,'woodChair');
    put(l,x+4,z+5,'welcomeMat');put(l,x+9,z+6,'plantThree');
    frontYard(l,size,x+4,z+7,x,x+10);
    // sidewalk seating and a chalkboard sign
    put(l,x+1,z+7,'gc_cafe-sidewalk-table-set');put(l,x+7,z+7,'gc_cafe-sidewalk-table-set');put(l,x+5,z+7,'gc_cafe-menu-chalkboard-blank');
    return l;
  }}
];

// A tiny top-down picture of a preset for its card.
export function drawPresetThumb(canvas,layout){
  const size=layout.grid,px=canvas.width/size,ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#cfe8c6';ctx.fillRect(0,0,canvas.width,canvas.height);
  const col={planks:'#c79a6c',floor:'#f1e3c8',path:'#c7ae86'};
  for(const [key,kind] of Object.entries(layout.tiles)){
    const [i,j]=key.split(',').map(Number);ctx.fillStyle=col[kind]||'#e6d5b8';ctx.fillRect(i*px,j*px,px+.5,px+.5);
  }
  for(const [key,kind] of Object.entries(layout.items)){
    const [i,j]=key.split(',').map(Number);
    ctx.fillStyle=/Tree|tree|bush|Bush|flower|plant|Plant/.test(kind.kind)?'#5f9a55':'#8a5f43';
    ctx.fillRect(i*px+px*.2,j*px+px*.2,px*.6,px*.6);
  }
  ctx.lineCap='round';
  for(const [key,kind] of Object.entries(layout.edges)){
    const [axis,i,j]=key.split(',');const a=+i,b=+j;
    ctx.strokeStyle=kind==='door'?'#e8864a':kind==='window'?'#7fb7e6':kind==='fence'?'#a77852':'#5b4033';
    ctx.lineWidth=kind==='fence'?1:Math.max(2,px*.28);
    ctx.beginPath();
    if(axis==='h'){ctx.moveTo(a*px,b*px);ctx.lineTo((a+1)*px,b*px);}else{ctx.moveTo(a*px,b*px);ctx.lineTo(a*px,(b+1)*px);}
    ctx.stroke();
  }
}

// Each ready-made home gets its own look, so a new lot never starts as a plain beige box.
const PRESET_LOOKS={
  gardenhouse:{chimney:true,porch:false,arch:true,siding:true,roofColor:'#9c6b57',wallColor:'#e6d3a8',trimColor:'#fff6e8',boxes:true,shutters:true,stoneBase:true,lights:true,shutterColor:'#7aa88a',doorColor:'#9a6b4b'},
  twostory:{chimney:true,porch:false,roofColor:'#8d8a6e',wallColor:'#e2d8ee',trimColor:'#fff6e8',boxes:true,shutters:true,stoneBase:true,lights:true,shutterColor:'#7aa37a',doorColor:'#7fa07a'},
  starter:{porch:true,roofColor:'#a05d55',wallColor:'#f6dcc4',trimColor:'#fff6e8',boxes:true,shutters:true,stoneBase:true,lights:true,shutterColor:'#7aa37a',doorColor:'#8a5a44'},
  studio:{porch:true,stoneBase:true,roofStyle:'hip',roofColor:'#5f7fa8',wallColor:'#c9dff0',boxes:true,lights:true,shutterColor:'#fff6e8'},
  oneBed:{porch:true,dormers:true,roofColor:'#5f9a58',wallColor:'#f6ead2',boxes:true,shutters:true,stoneBase:true,shutterColor:'#3f6b45'},
  family:{chimney:true,porch:true,dormers:true,roofColor:'#8e62b4',wallColor:'#f4c9cf',boxes:true,shutters:true,stoneBase:true,lights:true,shutterColor:'#fff6e8'},
  garden:{chimney:true,porch:true,stoneBase:true,roofColor:'#d9a640',wallColor:'#cfe8d6',trimColor:'#fff6e8',boxes:true,shutters:true,lights:true,shutterColor:'#e79ab1',doorColor:'#f0a3b9'},
  bakery:{chimney:true,porch:false,roofStyle:'hip',roofColor:'#d8738f',wallColor:'#f7e3a1',trimColor:'#3d4f78',awning:true,boxes:true,lights:true,awningColor:'#d8738f',doorColor:'#3d4f78'},
  reading:{porch:true,dormers:true,roofColor:'#8e62b4',wallColor:'#d9cdee',boxes:true,shutters:true,shutterColor:'#7aa37a',doorColor:'#7fa07a'},
  kitchen:{porch:true,stoneBase:true,roofColor:'#d9a640',wallColor:'#f7e3a1',trimColor:'#82563f',boxes:true,awning:true,awningColor:'#d65a4a'}
};
for(const preset of PRESET_HOMES){
  const build=preset.build,look=PRESET_LOOKS[preset.id];
  preset.build=size=>{
    const l=Object.assign(build(size),look||{});
    // Furnishings are stored as 'f:<id>' in a saved lot.
    for(const story of [l,l.up])if(story)for(const it of Object.values(story.items))if(furnitureById[it.kind])it.kind='f:'+it.kind;
    return l;
  };
}

// Presets are drawn with the front door on the south edge. A lot on the south side of the loop road faces north, so its preset is
// flipped front to back, otherwise the door would face away from the street and the path.
export function mirrorForLot(layout,size){
  const flip=story=>{
    const o={tiles:{},edges:{},items:{}};
    for(const [k,v] of Object.entries(story.tiles||{})){const [i,j]=k.split(',').map(Number);o.tiles[i+','+(size-1-j)]=v;}
    for(const [k,v] of Object.entries(story.edges||{})){const [a,i,j]=k.split(',');o.edges[a+','+i+','+(a==='h'?size-(+j):size-1-(+j))]=v;}
    for(const [k,v] of Object.entries(story.items||{})){const [i,j]=k.split(',').map(Number),r=v.rotation|0;o.items[i+','+(size-1-j)]={...v,rotation:r%2===0?(r+2)%4:r};}
    return o;
  };
  const out={...layout,...flip(layout)};
  if(layout.up)out.up={...layout.up,...flip(layout.up)};
  return out;
}
