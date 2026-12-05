// One shared flag for full-screen activities (cooking, fishing, hunting): while it is on, the world stops reading walk keys and taps.
export const busy={active:false,why:''};
export const setBusy=(why)=>{busy.active=Boolean(why);busy.why=why||'';document.body.dataset.minigame=busy.active?busy.why:'';};

// Cooking leaves a stove simmering for a while after you close the cookbook, so the world shows it too.
export const cookFx={until:0,at:null,was:false,station:null};
export const markCooking=(now,at)=>{
  const cooking=busy.active&&busy.why==='cooking';
  if(cooking&&!cookFx.was)cookFx.at=at||null;
  if(!cooking&&cookFx.was)cookFx.until=now+16;
  cookFx.was=cooking;
  return cooking||now<cookFx.until;
};
