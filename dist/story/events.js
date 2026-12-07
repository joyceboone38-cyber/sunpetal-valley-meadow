// Gameplay event bus. Game systems emit facts ("crop-planted"); quests and dialogue listen. Nothing polls.
const listeners=new Map();
export function on(type,fn){
  if(!listeners.has(type))listeners.set(type,new Set());
  listeners.get(type).add(fn);
  return ()=>listeners.get(type)?.delete(fn);
}
export function emit(type,payload={}){
  const evt={type,...payload,at:Date.now()};
  for(const fn of [...(listeners.get(type)||[]),...(listeners.get('*')||[])]){
    try{fn(evt);}catch(error){console.error('story event',type,error);}
  }
  return evt;
}
// Event names the game emits. Each carries the fields noted.
export const EVENTS=Object.freeze({
  ENTER_LOCATION:'enter-location',     // {place}
  TALK_NPC:'talk-npc',                 // {npc}
  CLEAR_RESOURCE:'clear-resource',     // {kind,count}
  PLANT_CROP:'plant-crop',             // {crop,plotId}
  WATER_CROP:'water-crop',             // {crop,plotId}
  HARVEST_CROP:'harvest-crop',         // {crop,count}
  CRAFT_ITEM:'craft-item',             // {item,count,station}
  COOK_MEAL:'cook-meal',               // {recipe}
  CATCH_FISH:'catch-fish',             // {fish}
  COLLECT_ITEM:'collect-item',         // {item,count}
  PLACE_FURNITURE:'place-furniture',   // {item}
  TRADE_ITEM:'trade-item',             // {item,with}
  GIVE_GIFT:'give-gift',               // {item,to}
  DISCOVER_CREATURE:'discover-creature',// {creature}
  QUEST_COMPLETED:'quest-completed',   // {quest}
  REACH_LEVEL:'reach-level',           // {level}
  NIGHT_FALL:'night-fall',             // {}
  MEET_PLAYER:'meet-player'            // {with}
});
