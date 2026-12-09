// The spread-out island plan, as data. Local metres, hub at the origin, x east, z south.
// Every later stage (terrain, roads, lots, events, farm, coast) reads these numbers so the world stays consistent.
// Nothing here is drawn yet: stage 1 starts consuming it.
export const worldPlan={
  // Ground and terrain cover this square, centred on the hub.
  half:170,
  island:{radius:160},
  hub:{x:0,z:0,radius:40},
  // Loop road around the hub. Eight lots sit on it, spaced evenly, 45 degrees apart.
  ring:{radius:66,lotRadius:80,width:4,lotSize:12,lotCount:8,firstAngle:22.5},
  // Two player lots flank the south entrance. The other six are NPC homes.
  playerLotAngles:[67.5,112.5],
  entrance:{x:0,z:56},
  // West side Events area: flower field plus the meadow lake. Hosts the Christmas event.
  events:{
    center:{x:-112,z:52},
    flowerField:{x:-108,z:82,rx:22,rz:14},
    meadowLake:{x:-122,z:22,rx:11,rz:22},
    tree:{x:-100,z:58},
    season:'winter',          // the Christmas event: snow, ice on the meadow lake, the big tree
    plaza:{x:-100,z:58,r:11},
    snowRadius:46,
    snowmen:[[-90,67],[-104,77],[-94,45]],
    skateSign:{x:-104,z:43}
  },
  // East farm zone beyond the loop.
  farm:{radius:100,angles:[-36,-12,12,36]},
  // South coast: fishing village, pier and lighthouse.
  coast:{y:150,village:{x:0,z:132},pier:{x:0,z:150,length:22},lighthouse:{x:30,z:142}},
  // North expansion: mountains and onsen, built after Christmas.
  mountains:{z:-118},
  lakes:[
    {id:'suburban',x:0,z:-96,rx:30,rz:12},
    {id:'south',x:52,z:108,rx:24,rz:11},
    {id:'meadow',x:-122,z:22,rx:11,rz:22},
    {id:'forest',x:112,z:-96,rx:14,rz:10},
    {id:'pond-ne',x:60,z:-104,rx:8,rz:5},
    {id:'pond-sw',x:-44,z:100,rx:8,rz:5},
    {id:'pond-se',x:104,z:96,rx:8,rz:6}
  ],
  rivers:[
    {id:'west',pts:[[-66,-150],[-84,-85],[-88,-38],[-86,8],[-78,56],[-70,100],[-62,150]]},
    {id:'east',pts:[[110,-150],[124,-90],[130,-40],[128,10],[130,60],[118,110],[100,150]]}
  ],
  // Fishing piers: the north and south boardwalks end on one. N-S rectangles, x is the centre line.
  piers:[{id:'north',x:0,za:-83,zb:-101,half:1.7},{id:'south',x:0,za:131,zb:147,half:1.7}],
  bridges:[{id:'events',x:-86,z:2,len:13,yaw:0},{id:'north-west',x:-87,z:-60,len:13,yaw:0},{id:'east',x:129,z:35,len:13,yaw:0}],
  busStops:[[0,0],[0,-72],[-72,0],[72,0],[0,72],[0,132],[108,0],[-112,52]]
};

export const lotPosition=(index)=>{
  const {lotRadius,firstAngle}=worldPlan.ring,deg=firstAngle+45*index,a=deg*Math.PI/180;
  const x=+(lotRadius*Math.cos(a)).toFixed(2),z=+(lotRadius*Math.sin(a)).toFixed(2);
  // Lots are axis aligned, so each one faces the town centre along z: north lots face south, south lots face north.
  return {x,z,angle:deg,player:worldPlan.playerLotAngles.includes(deg),yaw:z<0?0:Math.PI};
};
// The loop road as a closed polyline of points.
export const ringRoute=(n=48)=>{
  const out=[];for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;out.push([+(worldPlan.ring.radius*Math.cos(a)).toFixed(2),+(worldPlan.ring.radius*Math.sin(a)).toFixed(2)]);}
  return out;
};
