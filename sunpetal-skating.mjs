export function skateMotion({input,brake=false,pace=1,analog=1,dt}){
  return {speed:brake?0:5.6*pace*Math.max(0,Math.min(1,analog)),response:1-Math.exp(-Math.max(0,Math.min(.05,dt))*(brake?8:input?2.7:.72))};
}
