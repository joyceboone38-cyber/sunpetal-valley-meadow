// Plain data for the park south of the plaza, shared by the builder, collisions and scatter rules.
export const PARK={x:-6,z:31,r:13.8};
export const PARK_FOUNTAIN_SOLID={id:'park-fountain',x:PARK.x,z:PARK.z,r:2.7};
export const inPark=(x,z,margin=0)=>Math.hypot(x-PARK.x,z-PARK.z)<PARK.r+margin;
