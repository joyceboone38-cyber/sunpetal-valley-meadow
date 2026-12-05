// One shared flag for full-screen activities (cooking, fishing, hunting): while it is on, the world stops reading walk keys and taps.
export const busy={active:false,why:''};
export const setBusy=(why)=>{busy.active=Boolean(why);busy.why=why||'';document.body.dataset.minigame=busy.active?busy.why:'';};
