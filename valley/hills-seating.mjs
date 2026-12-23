// Actual canonical wooden bench: measured top of horizontal seat is .500 m.
// The original model is reshaped for the shorter avatars: the seat is .43 m above its terrain anchor.
// Seats use the same +Z-facing player hip alignment as reef-avatar.js.
export const BENCH_SCALE=[1,1,1],SEAT_LOCAL_Y=.43;
export const HILLS_BENCH_TESTS={
 'Orchard picnic':{x:130.6,z:-25,yaw:-Math.PI/2},
 'Riverside picnic':{x:175,z:76,yaw:-Math.PI/2},
 'Lakeview picnic':{x:245.6,z:73,yaw:-Math.PI/2}
};
export function anchorsForBench(x,z,yaw,ground){
 const y=ground(x,z)+SEAT_LOCAL_Y,cs=Math.cos(yaw),sn=Math.sin(yaw);
 return [-.33,.33].map((u,index)=>{const v=.235;return {id:'bench-seat-'+index,x:x+u*cs+v*sn,y,z:z-u*sn+v*cs,heading:yaw,approach:{x:x+u*cs+.95*sn,z:z-u*sn+.95*cs}}});
}
