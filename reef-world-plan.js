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
  // The village stream: flows out of the north lake, comes down past the east side of the cottages, curls around the south of the Everlasting Bloom
  // between the shops and the cottages, then runs west under the ring road into the west river. Arched footbridges
  // carry every town road over it (worked out below from where the roads cross the water).
  stream:{id:'village',half:1.7,source:{x:27,z:-93},
    pts:[[27,-93],[42,-86],[44,-72],[41,-58],[37,-46],[33,-34],[31,-24],[26.5,-13],[24.3,-2],[22.6,9],[14.5,19.6],[3,24.3],[-9,22.8],[-19,15.5],[-24.5,5.5],[-27,-5],[-31,-12],[-40,-13],[-52,-9],[-62,-6.5],[-72,-8.5],[-81,-10.5],[-88,-12]]},
  // Town roads inside the hub, as centre lines in local metres. The town kit draws them, the stream bridges them.
  townRoads:[
    {id:'south',half:2.1,pts:[[0,8.4],[0,24],[0,38],[0,50]]},
    {id:'east',half:2.1,pts:[[8.4,0],[24,0],[31,3],[38,7],[46.3,4.6]]},
    {id:'west',half:2.1,pts:[[-8.4,0],[-22,1.5],[-28,3.5],[-33,6],[-46.8,4.4]]},
    {id:'north',half:1.8,pts:[[-3,-8],[-6.5,-15],[-10,-22],[-9,-27],[-4,-30],[0,-34],[0,-47]]},
    {id:'brook-walk',half:1.4,pts:[[5.4,6.4],[9.6,11.6],[14.2,16.3],[19.3,23]]},
    {id:'lane',half:1.8,lane:true}
  ],
  lane:{radius:30,from:103,to:-257},   // a full circle around the village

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

// ---- village stream geometry, shared by the water, the bridges, the map and the town kit ----
const catmull=(pts,steps=6)=>{
  const out=[];
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];
    for(let s=0;s<steps;s++){const t=s/steps,t2=t*t,t3=t2*t;
      out.push([0,1].map(k=>.5*((2*p1[k])+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3)));}
  }
  out.push(pts[pts.length-1]);return out;
};
// The lane: a full ring outside the inner town joining every cottage (phi measured from +z toward +x, like the town kit).
export const lanePoints=()=>{const {radius,from,to}=worldPlan.lane,out=[];for(let d=from;d>=to;d-=5){const a=d*Math.PI/180;out.push([+(radius*Math.sin(a)).toFixed(2),+(radius*Math.cos(a)).toFixed(2)]);}return out;};
export const townRoadPoints=r=>r.lane?lanePoints():r.pts;
export const streamLine=catmull(worldPlan.stream.pts);
const segX=(a,b,c,d)=>{const r=[b[0]-a[0],b[1]-a[1]],s=[d[0]-c[0],d[1]-c[1]],den=r[0]*s[1]-r[1]*s[0];if(Math.abs(den)<1e-9)return null;
  const t=((c[0]-a[0])*s[1]-(c[1]-a[1])*s[0])/den,u=((c[0]-a[0])*r[1]-(c[1]-a[1])*r[0])/den;return t>=0&&t<=1&&u>=0&&u<=1?[a[0]+r[0]*t,a[1]+r[1]*t]:null;};
// Every place a town road or the ring road crosses the stream gets an arched footbridge, laid along the road.
// A road that meets the stream at a slant needs a longer bridge, so both ends land on dry bank past the carved channel.
const spanFor=(dx,dz,[ax,az],[bx,bz])=>{const sx=bx-ax,sz=bz-az,sin=Math.abs(dx*sz-dz*sx)/((Math.hypot(dx,dz)*Math.hypot(sx,sz))||1);return +Math.min(14,Math.max(7.6,5.8/Math.max(sin,.3)+1.2)).toFixed(2);};
{
  const roads=worldPlan.townRoads.map(r=>({id:r.id,pts:catmull(townRoadPoints(r),4)}));
  const ring=[];for(let i=0;i<=96;i++){const a=i/96*Math.PI*2;ring.push([worldPlan.ring.radius*Math.cos(a),worldPlan.ring.radius*Math.sin(a)]);}
  roads.push({id:'ring',pts:ring});
  for(const r of roads){
    for(let i=0;i<r.pts.length-1;i++)for(let j=0;j<streamLine.length-1;j++){
      const hit=segX(r.pts[i],r.pts[i+1],streamLine[j],streamLine[j+1]);if(!hit)continue;
      const dx=r.pts[i+1][0]-r.pts[i][0],dz=r.pts[i+1][1]-r.pts[i][1];
      const n=worldPlan.bridges.filter(b=>b.id.startsWith('stream-'+r.id)).length;
      worldPlan.bridges.push({id:'stream-'+r.id+(n?'-'+(n+1):''),x:+hit[0].toFixed(2),z:+hit[1].toFixed(2),len:spanFor(dx,dz,streamLine[j],streamLine[j+1]),yaw:-Math.atan2(dz,dx),arch:.5,base:.05,width:r.id==='brook-walk'?2.4:3.2,stream:true});
    }
  }
}
