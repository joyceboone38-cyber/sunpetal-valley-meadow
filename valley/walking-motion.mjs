// Player rigs are authored facing +Z. Yaw is measured from +Z; never flip
// the model for an indoor camera. Convert joystick screen direction using the
// same horizontal right/back basis as the orbit camera.
export function screenWalk(x,z,yaw){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 return {x:x*c+z*s,z:-x*s+z*c};
}
export function faceTraveled(actor,beforeX,beforeZ){
 const dx=actor.position.x-beforeX,dz=actor.position.z-beforeZ,dist=Math.hypot(dx,dz);
 if(dist>.001){
  // In narrow rooms the collision step may accept just one of two requested
  // axes. Face the actual movement, not the blocked joystick diagonal.
  actor.rotation.set(0,Math.atan2(dx,dz),0);
 }
 return dist;
}
// The 15 current wardrobe rigs use native walk clips with measured contact
// velocities of roughly .74–1.2 m/s at the in-game avatar height (1.31 m).
// Match speed and cadence indoors; retain the existing outdoors cadence.
// Values are deliberately approximate to avoid overstating exact foot IK.
const nativePace={
 'Plaza wardrobe Joy Hibiscus (original)':1.11,
 'Plaza wardrobe Taylor Lilybell (original)':.90,
 'Plaza wardrobe Joy Starlight Gala':.84,
 'Plaza wardrobe Joy Coral Cove':1.11,
 'Plaza wardrobe Joy Apricot Harvest':1.11,
 'Plaza wardrobe Joy Peony Festival':.83,
 'Plaza wardrobe Joy Starling Rider':1.17,
 'Plaza wardrobe Joy Velvet Eclipse':.88,
 'Plaza wardrobe Joy Aurora Glace · Skating':.88,
 'Plaza wardrobe Joy Porcelain Bloom':.92,
 'Plaza wardrobe Taylor Midnight Lotus':1.19,
 'Plaza wardrobe Joy Marigold Trail':1.09,
 'Plaza wardrobe Taylor Morpho Cavalier':1.19,
 'Plaza wardrobe Joy Tideglass':.84,
 'Plaza wardrobe Joy Sunburst':.88
};
export function indoorWalkRate(avatar,dist,dt){
 if(!Number.isFinite(dist)||!Number.isFinite(dt)||dt<=0)return 1;
 const pace=nativePace[avatar?.pivot?.name]??1;
 return Math.min(1.7,Math.max(.22,(dist/dt)/pace));
}
export function indoorSpeed(worldSpeed){
 // Preserve the existing smooth entry taper while lowering the final
 // indoor walk speed to a natural step cadence. Outside stays 3.2 m/s.
 return 1.2+(3.2-1.2)*Math.max(0,Math.min(1,(worldSpeed-1.65)/(3.2-1.65)));
}
