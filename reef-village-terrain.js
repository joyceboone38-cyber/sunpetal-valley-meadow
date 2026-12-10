// Gentle village terrain, local metres (hub at the origin).
// Rolling ground between the roads, low hills behind the homes, forests sitting on rises or in hollows.
// Everything that people use stays flat: the hub, the farm, the events meadow, the bus stops, the coast.
// The caller also multiplies this by its own "keep flat near paths, pads and water" factor.
import {FARM} from './reef-farm-plan.js';
import {worldPlan} from './reef-world-plan.js';
import {FORESTS} from './reef-forests.js';

const smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
const noise=(x,z)=>{
  const n=Math.sin(x*.131+1.7)*Math.cos(z*.117-.4)+.6*Math.sin(x*.29-z*.23+2.1)+.35*Math.sin(x*.61+z*.57);
  return n/1.95;
};

// Rise (+) or hollow (-) a forest park gets, so it reads as a rise, a bowl or flat ground.
const FOREST_BIAS={'mushroom-hollow':-1.5,'herb-glen':-1,'chestnut-grove':2.1,'bramble-thicket':1.6,'hazel-copse':1.9,'lavender-fields':1.3,'strawberry-meadow':.5,'cranberry-bog':0};

export function villageRise(x,z){
  const r=Math.hypot(x,z);
  // rolling ground, wide soft swells; none at all inside the old town hub
  let h=(noise(x*.42+11,z*.42-7)*.8+noise(x*.9,z*.9+3)*.25)*2.3*smooth(46,72,r);
  // low hills behind the homes, growing outward
  h+=smooth(80,135,r)*(1.8+4.2*(noise(x*.3+5,z*.3)*.5+.5)); // rolling hills close around the village, as in the video
  // forests: raised mounds and hollows
  for(const f of FORESTS){
    const b=FOREST_BIAS[f.id]||0;if(!b)continue;
    const d=Math.hypot(x-f.center[0],z-f.center[1]);
    h+=b*(1-smooth(f.radius*.5,f.radius*1.7,d));
  }
  // flat ground where people work: farm, events meadow, bus stops, south coast
  const dx=Math.max(FARM.x0-6-x,0,x-(FARM.x1+10)),dz=Math.max(-58-z,0,z+22);
  let flat=smooth(0,22,Math.hypot(dx,dz));
  const ev=worldPlan.events;
  flat=Math.min(flat,smooth(0,22,Math.hypot(x-(ev.center.x+6),z-(ev.plaza.z))-40));
  for(const [bx,bz] of worldPlan.busStops)flat=Math.min(flat,smooth(3,12,Math.hypot(x-bx,z-bz)));
  flat=Math.min(flat,1-smooth(92,120,z));
  return h*flat;
}

// The rocky ledge the village waterfall drops from: a steep-sided rise north-east of town, flat on top.
export function ledgeRise(x,z){
  const L=worldPlan.stream?.ledge;if(!L)return 0;
  const d=Math.hypot(x-L.x,(z-L.z)*1.15);
  const lip=1-smooth(L.r*.62,L.r,d);           // steep sides
  const shoulder=(1-smooth(L.r,L.r*2.4,d))*.35; // a soft grassy skirt so it sits in the land
  const bumps=.18*Math.sin(x*1.7)*Math.cos(z*1.3);
  return L.h*Math.max(lip,shoulder)+lip*bumps;
}
