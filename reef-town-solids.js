// World-space solids for the new town kit (filled in once the kit has loaded).
// boxes are oriented rectangles: {x,z,c,s,x0,x1,z0,z1}; circles are {x,z,r}.
export const townSolids={boxes:[],circles:[]};
export function setTownSolids(kit,frame,k){
  townSolids.boxes=[...townSolids.boxes.filter(b=>b.id),...kit.OBX.map(b=>({x:frame.x+b.x*k,z:frame.z+b.z*k,c:b.c,s:b.s,x0:b.x0*k,x1:b.x1*k,z0:b.z0*k,z1:b.z1*k}))]; // keep the neighbour homes added by the village
  townSolids.circles=[[0,0,6.4],...kit.CIR_X].map(([x,z,r])=>({x:frame.x+x*k,z:frame.z+z*k,r:r*k}));
}
