const icons={
  door:'<path d="M6 21V4l11-2v19M3 21h18m-7-9h.01"/>',
  shop:'<path d="M4 9h16l-1 12H5L4 9Zm4 0V7a4 4 0 118 0v2"/>',
  cook:'<path d="M4 13h16v4a3 3 0 01-3 3H7a3 3 0 01-3-3v-4Zm0 2H2m18 0h2M8 9c-3-3 3-4 0-7m4 7c-3-3 3-4 0-7m4 7c-3-3 3-4 0-7"/>',
  talk:'<path d="M20 11a7 7 0 01-7 7H8l-4 3v-5a7 7 0 014-12h5a7 7 0 017 7ZM8 11h.01m4 0h.01m4 0h.01"/>',
  fishing:'<path d="M3 20 12 5a4 4 0 017 2v6m0 0v4a3 3 0 11-6 0m3-4h5"/>',
  travel:'<path d="M4 18V7a4 4 0 014-4h8a4 4 0 014 4v11H4Zm0-7h16M7 21v-3m10 3v-3M8 15h.01m8 0h.01"/>',
  sit:'<path d="M6 3v11h12v7M6 14v7M18 14v-3h-6M3 21h19"/>',
  sleep:'<path d="M19.5 15.5A8 8 0 018.5 4.5a8 8 0 1011 11Z"/>',
  read:'<path d="M4 5h13a3 3 0 013 3v13H7a3 3 0 01-3-3V5Zm0 12h16M8 9h7m-7 4h5"/>',
  collect:'<path d="M12 20V9m-7 3c0-4 3-6 7-6 0 4-2 7-7 7m14-1c0-4-3-6-7-6 0 4 2 7 7 7m-9 7h4"/>',
  build:'<path d="m4 12 8-8 8 8v8h-6v-5h-4v5H4v-8Z"/>',
  default:'<path d="M11 3v18m-9-9h18M5 6l12 12m0-12L5 18"/>',
};
const rules=[
  [/^Browse the (.+)$/i,'shop','Browse'],
  [/^Shop at (?:the )?(.+)$/i,'shop','Shop'],
  [/^Cook at the sunflower hearth$/i,'cook','Cook','Hearth'],
  [/^Cook at (?:the )?(.+)$/i,'cook','Cook'],
  [/^Cook · (.+)$/i,'cook','Cook'],
  [/^Sit at picnic table$/i,'sit','Sit','Picnic table'],
  [/^Stand up$/i,'sit','Stand up'],
  [/^Talk to (?:the )?(.+)$/i,'talk','Talk'],
  [/^Chat with (.+)$/i,'talk','Chat'],
  [/^Pick up (?:the )?(.+)$/i,'collect','Pick up'],
  [/^Pet (?:the )?(.+)$/i,'collect','Pet'],
  [/^(?:Go outside|Leave cottage)$/i,'door','Go outside'],
  [/^Enter (.+)$/i,'door','Enter'],
  [/^(Open|Close) the door$/i,'door',null],
  [/^Knock on the door$/i,'door','Knock','Door'],
  [/^Take the bus$/i,'travel','Ride','Bus'],
  [/^Travel to (.+)$/i,'travel','Travel'],
  [/^Swim to (.+)$/i,'travel','Swim'],
  [/^Fish(?:ing)?(?: at (.+))?$/i,'fishing','Fish'],
  [/^Cast(?: a| the)? line$/i,'fishing','Cast'],
  [/^Reel in(?: (.+))?$/i,'fishing','Reel in'],
  [/^Sleep$/i,'sleep','Sleep'],
  [/^Read (?:the )?(.+)$/i,'read','Read'],
  [/^Build your home$/i,'build','Build','Your home'],
  [/^Buy this lot · (.+)$/i,'build','Buy lot'],
  [/^Claim this lot · (.+)$/i,'build','Claim lot'],
  [/^Open the fridge$/i,'cook','Open','Fridge'],
  [/^Unlock (.+)$/i,'door','Unlock'],
  [/^Ask (.+)$/i,'talk','Ask'],
];
export function presentation(label){
  for(const [re,icon,verb,fixed] of rules){
    const m=label.match(re);
    if(!m)continue;
    const detail=fixed??(m[1]==='free'?'free':verb&&m[1]?m[1][0].toUpperCase()+m[1].slice(1):'');
    return {icon,verb:verb??label,detail};
  }
  return {icon:'default',verb:label,detail:''};
}
const state=new WeakMap();
export function showActionPrompt(button,label,townieTalk=false){
  const previous=state.get(button);
  if(previous?.label===label&&previous.townieTalk===townieTalk)return;
  state.set(button,{label,townieTalk});
  if(townieTalk)button.dataset.townieTalk="";else delete button.dataset.townieTalk;
  if(!label){button.removeAttribute('aria-label');button.replaceChildren();return;}
  const p=townieTalk?{icon:'talk',verb:label,detail:''}:presentation(label);
  button.setAttribute('aria-label',label);
  button.dataset.promptKind=p.icon;
  const badge=document.createElement('span');
  badge.className='action-prompt-badge';
  badge.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[p.icon]+'</svg>';
  const copy=document.createElement('span');
  copy.className='action-prompt-copy';
  const verb=document.createElement('span');verb.className='action-prompt-verb';verb.textContent=p.verb;copy.append(verb);
  if(p.detail){const detail=document.createElement('span');detail.className='action-prompt-detail';detail.textContent=p.detail;copy.append(detail);}
  button.replaceChildren(badge,copy);
}

