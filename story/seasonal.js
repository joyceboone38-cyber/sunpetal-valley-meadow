// Seasonal events. The Winter Festival runs from December 15 to January 1 (local time). For testing, set
// localStorage 'sunpetal-force-event' to 'winter' (always on) or 'off' (always off).
export const WINTER={name:'Winter Festival',startMonth:11,startDay:15,endMonth:0,endDay:1,dishBonus:.5,boardDishReward:160};
const forced=()=>{try{return localStorage.getItem('sunpetal-force-event');}catch{return null;}};
export function winterFestival(now=new Date()){
  const f=forced();if(f==='winter')return {active:true,daysLeft:9};if(f==='off')return {active:false,daysLeft:0};
  const y=now.getFullYear(),m=now.getMonth();
  // Dec 15 through Jan 1 of the following year
  const startYear=m===0?y-1:y;
  const start=new Date(startYear,WINTER.startMonth,WINTER.startDay),end=new Date(startYear+1,WINTER.endMonth,WINTER.endDay+1);
  const active=now>=start&&now<end;
  return {active,daysLeft:active?Math.ceil((end-now)/864e5):0};
}
// Holiday dishes sell for more during the festival.
export const festivalDishFactor=recipe=>winterFestival().active&&recipe?.cat==='Holiday'?1+WINTER.dishBonus:1;
