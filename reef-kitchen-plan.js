// Plain data for the Sunpetal Market Kitchen: an open-air pavilion east of the park with a stove and a market counter.
// The pavilion is drawn at this scale so it fits the small avatars.
export const KITCHEN_SCALE=.68;
export const KITCHEN={x:16,z:12,yaw:-Math.PI/2,r:4.2};
const c=Math.cos(KITCHEN.yaw),s=Math.sin(KITCHEN.yaw);
// pavilion-local (x across, z toward the open front) to town-local
export const kitchenToTown=(lx,lz)=>{lx*=KITCHEN_SCALE;lz*=KITCHEN_SCALE;return {x:KITCHEN.x+lx*c+lz*s,z:KITCHEN.z-lx*s+lz*c};};
export const STOVE_AT=kitchenToTown(-1.6,-1.3),SHOP_AT=kitchenToTown(1.7,-1.3);
export const KITCHEN_SOLIDS=[{id:'kitchen-stove',x:STOVE_AT.x,z:STOVE_AT.z,r:.68},{id:'kitchen-shop',x:SHOP_AT.x,z:SHOP_AT.z,r:.68}];
export const inKitchen=(x,z,margin=0)=>Math.hypot(x-KITCHEN.x,z-KITCHEN.z)<KITCHEN.r+margin;
