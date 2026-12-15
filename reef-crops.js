// Everything about the crops you can grow. Times are real minutes, like Dreamlight Valley:
// plant a seed in a dug tile, water it, wait, then harvest. Crops with two waterings get
// thirsty again halfway through and stop growing until you water them.
//
// Add ?farmspeed=30 to the address to make crops grow 30 times faster while testing.
const speed=Number(new URLSearchParams(globalThis.location?.search??'').get('farmspeed'))||1;

// Crop Collection V2. Ids match the cooking ingredients, so the tomatoes you grow go into tomato soup.
export const crops=[
  {id:'tomato',label:'Tomato',name:'Tomatoes',seconds:120,waters:1,seed:4,price:10,bloom:'#e8443a',leaf:'#4f9e48',shape:'berry'},
  {id:'potato',label:'Potato',name:'Potatoes',seconds:180,waters:1,seed:7,price:16,bloom:'#d9b27a',leaf:'#5aa253',shape:'berry'},
  {id:'carrot',label:'Carrot',name:'Carrots',seconds:300,waters:1,seed:12,price:30,bloom:'#f08a2a',leaf:'#5fb25a',shape:'frond'},
  {id:'wheat',label:'Wheat',name:'Wheat',seconds:600,waters:2,seed:26,price:70,bloom:'#e7c55e',leaf:'#a5b65a',shape:'frond'},
  {id:'corn',label:'Corn',name:'Corn',seconds:1200,waters:2,seed:55,price:160,bloom:'#f6d046',leaf:'#4f9e48',shape:'frond'},
  {id:'pumpkin',label:'Pumpkin',name:'Pumpkins',seconds:2700,waters:2,seed:120,price:400,bloom:'#f28c28',leaf:'#4c8f45',shape:'berry'}
];
// The sea crops they replaced, for older saves: each one becomes the new crop in the same place on the price ladder.
export const OLD_CROP_IDS={moonlace:'tomato',starkelp:'potato',coralberry:'carrot',pearlbean:'wheat',sunbloom:'corn',glimmermelon:'pumpkin'};
export const cropById=Object.fromEntries(crops.map(crop=>[crop.id,crop]));
let boost=1;
// Magic growth: the Market can switch every crop to grow this many times faster.
export const setGrowthBoost=value=>{boost=Math.max(1,Number(value)||1);};
export const legMs=crop=>crop.seconds*1000/crop.waters/speed/boost;

// Tile stages: 1 ready soil (plant straight in, like Heartopia's plant boxes), 2 planted and thirsty, 3 growing, 4 ready to harvest. Stage 0 (bare sand) no longer exists.
// 0 untouched ground (dig it), 1 a dug hole ready for a seed, 2 planted and thirsty, 3 growing, 4 ripe.
// Harvesting lifts the crop out and leaves the hole, so the next seed goes straight in.
export function tileStage(plot,now) {
  if(!plot)return 0;
  if(!plot.crop)return plot.dug||plot.last?1:0;
  const crop=cropById[plot.crop];
  if(!crop)return 1;
  if(plot.until>now)return 3;
  return plot.watered>=crop.waters?4:2;
}

// 0 to 1 across the whole life of the plant, used to size it on the tile.
export function tileProgress(plot,now) {
  const crop=plot?.crop&&cropById[plot.crop];
  if(!crop)return 0;
  const leg=legMs(crop);
  const done=Math.max(0,plot.watered-1)*leg+(plot.until>now?leg-(plot.until-now):plot.watered>=1?leg:0);
  return Math.max(0,Math.min(1,done/(leg*crop.waters)));
}

export function describeTime(ms) {
  const total=Math.max(1,Math.ceil(ms/1000));
  if(total<90)return total+'s';
  const minutes=Math.ceil(total/60);
  if(minutes<90)return minutes+' min';
  return Math.floor(minutes/60)+' h '+String(minutes%60).padStart(2,'0')+' min';
}
