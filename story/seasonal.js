// Seasonal events. The Winter Festival runs from December 15 until two weeks before Chinese New Year (local time). For testing, set
// localStorage 'sunpetal-force-event' to 'winter' (always on) or 'off' (always off).
// The festival ends two weeks before Chinese New Year (2027: Feb 6, so it ends Jan 23).
const CHINESE_NEW_YEAR={2027:[1,6],2028:[0,26],2029:[1,13],2030:[1,3],2031:[0,23],2032:[1,11]};
export const WINTER={name:'Winter Festival',startMonth:11,startDay:15,dishBonus:.5,boardDishReward:160};
const festivalEnd=startYear=>{const c=CHINESE_NEW_YEAR[startYear+1]||[1,6];const d=new Date(startYear+1,c[0],c[1]);d.setDate(d.getDate()-14);return d;};
const forced=()=>{try{return localStorage.getItem('sunpetal-force-event');}catch{return null;}};
export function winterFestival(now=new Date()){
  const f=forced();if(f==='winter')return {active:true,daysLeft:9};if(f==='off')return {active:false,daysLeft:0};
  const y=now.getFullYear(),m=now.getMonth();
  // Dec 15 through Jan 1 of the following year
  const startYear=m===0?y-1:y;
  const start=new Date(startYear,WINTER.startMonth,WINTER.startDay),end=festivalEnd(startYear);
  const active=now>=start&&now<end;
  return {active,daysLeft:active?Math.ceil((end-now)/864e5):0};
}
// Holiday dishes sell for more during the festival.
export const festivalDishFactor=recipe=>winterFestival().active&&recipe?.cat==='Holiday'?1+WINTER.dishBonus:1;
