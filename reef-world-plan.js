// The spread-out island plan, as data. Local metres, hub at the origin, x east, z south.
// Every later stage (terrain, roads, lots, events, farm, coast) reads these numbers so the world stays consistent.
// Nothing here is drawn yet: stage 1 starts consuming it.
export const worldPlan={
  // Ground and terrain cover this square, centred on the hub.
  half:170,
  island:{radius:160},
  hub:{x:0,z:0,radius:40},
  // Loop road around the hub. Eight lots sit on it, spaced evenly, 45 degrees apart.
  ring:{radius:72,width:4,lotSize:12,lotCount:8,firstAngle:22.5},
  // Two player lots flank the south entrance. The other six are NPC homes.
  playerLotAngles:[67.5,112.5],
  entrance:{x:0,z:56},
  // West side Events area: flower field plus the meadow lake. Hosts the Christmas event.
  events:{
    center:{x:-112,z:52},
    flowerField:{x:-108,z:82,rx:22,rz:14},
    meadowLake:{x:-118,z:22,rx:11,rz:22},
    tree:{x:-100,z:58}
  },
  // East farm zone beyond the loop.
  farm:{radius:108,angles:[-36,-12,12,36]},
  // South coast: fishing village, pier and lighthouse.
  coast:{y:150,village:{x:0,z:132},pier:{x:0,z:150,length:22},lighthouse:{x:30,z:142}},
  // North expansion: mountains and onsen, built after Christmas.
  mountains:{z:-118},
  lakes:[
    {id:'suburban',x:0,z:-47,rx:26,rz:11},
    {id:'south',x:12,z:52,rx:26,rz:12},
    {id:'meadow',x:-118,z:22,rx:11,rz:22},
    {id:'forest',x:112,z:-30,rx:10,rz:26},
    {id:'pond-ne',x:54,z:-86,rx:8,rz:5},
    {id:'pond-sw',x:-38,z:96,rx:8,rz:5},
    {id:'pond-se',x:88,z:72,rx:8,rz:6}
  ],
  rivers:[
    {id:'west',pts:[[-52,-104],[-65,-60],[-52,-17],[-74,34],[-60,86],[-78,138]]},
    {id:'east',pts:[[70,-104],[82,-52],[64,0],[86,52],[76,104],[90,144]]}
  ],
  busStops:[[0,0],[0,-72],[-72,0],[72,0],[0,72],[0,132],[108,0],[-112,52]]
};

export const lotPosition=(index)=>{
  const {radius,firstAngle}=worldPlan.ring,deg=firstAngle+45*index,a=deg*Math.PI/180;
  return {x:+(radius*Math.cos(a)).toFixed(2),z:+(radius*Math.sin(a)).toFixed(2),angle:deg,
    player:worldPlan.playerLotAngles.includes(deg),yaw:Math.atan2(-radius*Math.cos(a),-radius*Math.sin(a))};
};
