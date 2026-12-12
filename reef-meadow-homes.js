// In reef-build-presets.js import { meadowHomes } from './meadow-homes.mjs'
// and spread ...meadowHomes into PRESET_HOMES. The existing picker mirrors the lot.
const designs = [
  {
    id:'willowbend', name:'Willow Bend', blurb:'An open studio with a writing nook and a little orchard.',
    width:7, depth:6, colors:['#fff2da','#bd783e','#659986'],
    partitions:[], furnishings:[
      [1,0,'doubleBed'],[0,0,'nightstand'],[1,4,'writingDesk'],[1,3,'deskChair'],
      [5,3,'armchair'],[6,4,'bookcase'],[0,5,'plantOne']
    ], garden:[[-4,3,'parkTree'],[4,2,'parkTree'],[3,4,'planter']]
  },
  {
    id:'lilac-letter', name:'Lilac Letter', blurb:'A private bedroom, a sunny sitting room and a flower walk.',
    width:9, depth:7, colors:['#f5eaf4','#916bb2','#794f91'],
    partitions:[['v',4,0,4,2],['h',4,0,4,2]], furnishings:[
      [1,0,'doubleBed'],[0,0,'nightstand'],[3,0,'dresser'],[1,5,'sunnySofa'],
      [2,6,'tableLamp'],[6,3,'roundTable'],[7,3,'woodChair'],[8,6,'plantTwo']
    ], garden:[[-3,2,'flowerA'],[3,2,'flowerA'],[-3,3,'flowerB'],[3,3,'flowerB'],[5,3,'parkTree']]
  },
  {
    id:'honeyhill', name:'Honey Hill', blurb:'Two bedrooms, a shared dining room and a kitchen garden.',
    width:11, depth:8, colors:['#fff0c9','#60848e','#b95c3f'],
    partitions:[['v',4,0,4,2],['h',4,0,4,2],['v',7,0,4,2],['h',4,7,11,8]],
    furnishings:[[1,0,'doubleBed'],[0,0,'nightstand'],[3,0,'dresser'],[9,0,'singleBed'],
      [10,0,'nightstand'],[8,0,'bookcase'],[1,6,'sunnySofa'],[3,6,'tableLamp'],
      [8,6,'roundTable'],[7,6,'woodChair'],[9,6,'woodChair'],[10,7,'plantOne']],
    garden:[[-4,2,'p:vegbed'],[4,2,'p:vegbed'],[-6,3,'parkTree']]
  }
];

function furnish(plan, size = 16) {
  const {width,depth,colors} = plan;
  const left = Math.floor((size-width)/2);
  const top = 2;
  const middle = Math.floor(width/2);
  const [wallColor,roofColor,doorColor] = colors;
  const lot = {grid:size,roof:true,tiles:{},edges:{},items:{},wallColor,roofColor,doorColor,
    trimColor:'#fff5dc',shutterColor:doorColor};
  function cell(x,z) { return [left+x,top+z].join(','); }
  function edge(axis,x,z,value) { lot.edges[axis+','+cell(x,z)] = value; }
  function place(x,z,kind) { lot.items[cell(x,z)] = {kind,rotation:0}; }
  for(let x=0;x<width;x++) {
    for(let z=0;z<depth;z++) lot.tiles[cell(x,z)]='planks';
    const sideWindow = x===1 || x===width-2;
    edge('h',x,0,sideWindow?'window':'wall');
    edge('h',x,depth,x===middle?'door':sideWindow?'window':'wall');
  }
  for(const x of [0,width]) {
    for(let z=0;z<depth;z++) edge('v',x,z,z===2||z===depth-2?'window':'wall');
  }
  for(const [axis,fixed,start,end,opening] of plan.partitions) {
    for(let i=start;i<end;i++) {
      edge(axis,axis==='h'?i:fixed,axis==='v'?i:fixed,i===opening?'door':'wall');
    }
  }
  ['stove','kitchenSink','fridge'].forEach((kind,i)=>place(middle+i-1,0,kind));
  for(const piece of plan.furnishings) place(...piece);
  for(let z=depth;z<size-top;z++) lot.tiles[cell(middle,z)]='path';
  for(const sign of [-1,1]) {
    place(middle+sign*2,depth+1,'flowerA');
    place(middle+sign*2,depth+2,'flowerB');
    place(middle+sign*2,size-top-2,'streetLantern');
  }
  for(const [dx,dz,kind] of plan.garden) place(middle+dx,depth+dz,kind);
  return lot;
}

export const meadowHomes = designs.map(plan=>({
  id:plan.id, name:plan.name, blurb:plan.blurb, build:size=>furnish(plan,size)
}));
