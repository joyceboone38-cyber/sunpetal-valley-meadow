// The east farm zone, as plain data shared by the world builder, the collision list and the map.
// Six beds in three rows of two, with walking aisles between them. Local (town group) coordinates.
export const FARM={
  cx:99,cz:-38,
  x0:88,x1:110,                 // field edges
  rows:[-44,-38,-32],           // bed row centres (z)
  bedX:[[91,99],[101,109]],     // bed spans (x) for the two columns
  bedW:2.4,
  aisleZ:[-47,-41,-35,-29],     // walking lines between and around the rows
  aisleX:[88,100,110],          // walking columns
  well:{x:113,z:-36},
  scarecrow:{x:99,z:-51},
  crops:['wheat','carrot','cabbage','pumpkin','tomato','sunflower']
};
export const FARM_BEDS=[];
FARM.rows.forEach((z,r)=>FARM.bedX.forEach(([a,b],c)=>FARM_BEDS.push({id:r*2+c,crop:FARM.crops[r*2+c],x0:a,x1:b,z,w:FARM.bedW})));
export const farmSolids=[
  ...FARM_BEDS.flatMap(b=>{const out=[];for(let x=b.x0+1;x<=b.x1-1;x+=2)out.push({id:'bed-'+b.id+'-'+x,x,z:b.z,r:1.55});return out;}),
  {id:'farm-well',x:FARM.well.x,z:FARM.well.z,r:1.4},
  {id:'farm-scarecrow',x:FARM.scarecrow.x,z:FARM.scarecrow.z,r:.7}
];
export const inFarmField=(x,z,pad=0)=>x>FARM.x0-3-pad&&x<FARM.x1+7+pad&&z>-56-pad&&z<-24+pad;
