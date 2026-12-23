// Same logical rink geometry and coefficients as the full festival renderer.
export const rink=Object.freeze({rx:11,rz:22,edge:.97,speed:5.1,arrival:22*.86,gate:23.9});
export const isIce=(x,z)=>Math.hypot(x/rink.rx,z/rink.rz)<rink.edge;
export const acceleration=(input,braking)=>braking?11.5:input?2.7:.56;
export const createSkater=()=>({x:0,z:rink.gate,vx:0,vz:0,facing:Math.PI,active:false,brake:0});
export function enterIce(skater){Object.assign(skater,{x:0,z:rink.arrival,vx:0,vz:0,facing:Math.PI,active:true,brake:0});}
export function exitIce(skater){Object.assign(skater,{x:0,z:rink.gate,vx:0,vz:0,active:false,brake:0});}
export function advance(skater,dx,dz,dt){
 dt=Math.max(0,Math.min(dt,.05));
 let skating=skater.active&&isIce(skater.x,skater.z);
 let braking=skating&&skater.brake>0;
 skater.brake=Math.max(0,skater.brake-dt);
 if(braking)dx=dz=0;
 const amount=Math.hypot(dx,dz),len=Math.max(amount,1),response=1-Math.exp(-dt*(skating?acceleration(amount,braking):amount>0?9:6));
 const speed=skating?rink.speed:4.2;
 skater.vx+=(dx/len*speed-skater.vx)*response;
 skater.vz+=(dz/len*speed-skater.vz)*response;
 const x=Math.max(-14.2,Math.min(14.2,skater.x+skater.vx*dt)),z=Math.max(-25.7,Math.min(26.9,skater.z+skater.vz*dt));
 // Walking may approach the gate before they explicitly join the session.
 if(!skater.active&&isIce(x,z)){skater.vx=skater.vz=0;}else{skater.x=x;skater.z=z;}
 if(Math.hypot(skater.vx,skater.vz)>.13){
  const f=Math.atan2(skater.vx,skater.vz),d=Math.atan2(Math.sin(f-skater.facing),Math.cos(f-skater.facing));
  skater.facing+=d*(1-Math.exp(-dt*12));
 }
 skating=skater.active&&isIce(skater.x,skater.z);
 if(skater.active&&!skating){skater.active=false;skater.vx=skater.vz=0;skater.brake=0;}
 return skating;
}
export function renderDimensions(width,height){
 // Never follow high iPhone DPR; at most 310k pixels total on each canvas.
 const scale=Math.min(1,Math.sqrt(310000/(Math.max(1,width)*Math.max(1,height))),780/Math.max(1,width,height));
 return {width:Math.max(1,Math.floor(width*scale)),height:Math.max(1,Math.floor(height*scale)),scale};
}
