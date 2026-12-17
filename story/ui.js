// Story interface: the full-screen prologue, the magical journal and the small tracked-objective pill.
// Plain DOM in the same cream and pink style as the Save and Life panels.
import {NARRATION,LETTER} from './prologue-text.js';
import {levelInfo,mermaidOpen,mermaidLevel} from './levels.js';
import {story,flag,setFlag,subscribe} from './state.js';
import {HOBBIES,hobbyInfo,collectionData} from './hobbies.js';
import {NEIGHBORS,friendInfo,TIERS} from './friends.js?v=compact-coast-1';
import {keepsakeSummary,mysteryStatus} from './keepsakes.js';
import {ING} from '../reef-cook-data.js';
import {allQuests,questStatus,trackQuest,trackedSummary} from './quests.js';

const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
function css(){
  if(document.getElementById('story-css'))return;
  const s=el('style');s.id='story-css';
  s.textContent=`
  .sv-pro{position:fixed;inset:0;z-index:80;display:grid;place-items:center;background:radial-gradient(circle at 50% 38%,#3c2150,#1a0f2b 70%);color:#fff3f8;font-family:Georgia,serif;opacity:0;transition:opacity .9s}
  .sv-pro.on{opacity:1}
  .sv-pro .stage{width:min(640px,calc(100vw - 36px));text-align:center}
  .sv-pro .txt{font-size:clamp(1.05rem,2.6vw,1.45rem);line-height:1.65;white-space:pre-line;min-height:9.5em;display:flex;align-items:center;justify-content:center}
  .sv-pro .bar{position:absolute;left:0;right:0;bottom:22px;display:flex;gap:10px;justify-content:center;align-items:center;flex-wrap:wrap;font-family:system-ui,sans-serif}
  .sv-pro button,.sv-j button{font:inherit;font-weight:700;font-size:.86rem;padding:9px 18px;border-radius:999px;border:0;background:#fff;color:#5b3a46;box-shadow:0 3px 0 #f0cdd6;cursor:pointer}
  .sv-pro button.main,.sv-j button.main{background:linear-gradient(#ffb36b,#ff8f5a);color:#fff;box-shadow:0 3px 0 #d96e3e}
  .sv-pro .skip{position:absolute;top:16px;right:18px;background:#ffffff22;color:#ffe9f1;box-shadow:none}
  .sv-pro .speed{color:#e9cfe0;font-size:.8rem}
  .sv-pro video.film{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#120a1d}
  .sv-pro .sound{position:absolute;left:50%;bottom:22px;transform:translateX(-50%);background:#ffffff26;color:#fff3f8;box-shadow:none}
  .sv-pro .skip{z-index:2}
  .sv-pro .speed button{padding:5px 11px;font-size:.78rem;background:#ffffff1c;color:#ffe9f1;box-shadow:none}
  .sv-pro .speed button.sel{background:#ffd9e8;color:#5b3a46}
  .sv-env{width:220px;height:150px;margin:0 auto 18px;background:#fff3dc;border-radius:12px;position:relative;box-shadow:0 12px 30px #0006;cursor:pointer;transition:transform .5s}
  .sv-env:hover{transform:scale(1.04) rotate(-1deg)}
  .sv-env:before{content:"";position:absolute;inset:0;background:linear-gradient(160deg,transparent 49%,#f1d9b0 50%) top/100% 60% no-repeat;border-radius:12px}
  .sv-seal{position:absolute;left:50%;top:44%;width:46px;height:46px;margin:-23px;border-radius:50%;background:radial-gradient(#ffd45a,#e0a21c);box-shadow:0 2px 6px #0005;display:grid;place-items:center;font-size:24px}
  .sv-letter{background:#fffaf0;color:#5b3a46;border-radius:22px;padding:22px 26px;text-align:left;box-shadow:0 18px 40px #0007;max-height:calc(100dvh - 120px);overflow:auto;font-family:Georgia,serif}
  .sv-letter h2{margin:0 0 10px;color:#d86a8f;font-size:1.3rem;text-align:center}
  .sv-letter p{margin:0 0 .8em;line-height:1.55;font-size:.98rem}
  .sv-letter .sig{text-align:right;font-style:italic}
  .sv-letter .enc{font-size:.84rem;color:#9a6b7c;border-top:1px dashed #e6c5cf;padding-top:8px}
  .sv-j{position:fixed;inset:0;z-index:70;display:grid;place-items:center;background:#3a1b2c55;backdrop-filter:blur(3px);font-family:system-ui,sans-serif}
  .sv-j[hidden]{display:none}
  .sv-j .card{width:min(520px,calc(100vw - 20px));max-height:calc(100dvh - 24px);display:flex;flex-direction:column;background:#fffaf0;color:#5b3a46;border:3px solid #fff;border-radius:26px;box-shadow:0 5px 0 #f3d3d6,0 18px 40px #b98a9a55;padding:14px 16px}
  .sv-j h2{margin:0;font:700 1.3rem Georgia,serif;color:#d86a8f}
  .sv-j .tabs{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
  .sv-j .tabs button{padding:6px 12px;font-size:.78rem;background:#fff0f4}
  .sv-j .tabs button.sel{background:#d86a8f;color:#fff;box-shadow:0 3px 0 #b04870}
  .sv-j .body{overflow:auto;flex:1;padding-right:4px}
  .sv-j .q{background:#fff;border-radius:16px;padding:9px 12px;margin:0 0 8px;box-shadow:0 2px 0 #f3d3d6}
  .sv-j .q b{font-weight:700}.sv-j .q .st{float:right;font-size:.74rem;color:#9a6b7c}
  .sv-j .q p{margin:3px 0 5px;font-size:.84rem;line-height:1.35}
  .sv-j .ob{font-size:.82rem;margin:2px 0}.sv-j .ob.done{color:#2f8f68;text-decoration:line-through}
  .sv-j .note{font-size:.82rem;color:#9a6b7c;margin:4px 0 8px}
  .sv-j .row{display:flex;gap:8px;justify-content:flex-end;margin-top:8px}
  #sv-track{position:fixed;top:14px;right:16px;z-index:5;max-width:min(300px,46vw);background:#fffaf0ee;color:#5b3a46;border:2px solid #fff;border-radius:18px;padding:7px 12px;font:600 .8rem/1.3 system-ui,sans-serif;box-shadow:0 3px 0 #f3d3d6;cursor:pointer}
  #sv-track small{display:block;font-weight:500;color:#9a6b7c}
  #sv-track[hidden]{display:none}
  body.sv-cine #sv-track{display:none}
  .sv-banner{position:fixed;inset:0;z-index:75;display:grid;place-content:center;text-align:center;background:radial-gradient(circle,#2a145088,#12081fcc);color:#fff3f8;pointer-events:none;opacity:0;transition:opacity 1.1s}
  .sv-banner.on{opacity:1}
  .sv-banner .kicker{font:700 clamp(.8rem,2vw,1.1rem) system-ui,sans-serif;letter-spacing:.35em;color:#ffd9e8}
  .sv-banner .big{font:italic 700 clamp(1.8rem,6vw,3.6rem) Georgia,serif;margin-top:10px;color:#ffe9a8;text-shadow:0 0 24px #ffcf4acc,0 3px 0 #7a3b00}
  @media(max-height:520px){.sv-pro .txt{min-height:6em}.sv-j .card{padding:10px 12px}}
  `;
  document.head.appendChild(s);
}

// ---------- Story banner ----------
export function showBanner(title,sub){
  css();
  const b=el('div','sv-banner');b.append(el('div','kicker',title),el('div','big',sub));document.body.append(b);
  requestAnimationFrame(()=>b.classList.add('on'));
  setTimeout(()=>{b.classList.remove('on');setTimeout(()=>b.remove(),1200);},5200);
}
// ---------- Prologue ----------
const SPEEDS={slow:60,normal:30,fast:12,instant:0};
export function runPrologue({onDone,replay=false}={}){
  css();
  const root=el('div','sv-pro');document.body.append(root);requestAnimationFrame(()=>root.classList.add('on'));
  const stage=el('div','stage'),bar=el('div','bar'),skip=el('button','skip','Skip');
  root.append(stage,bar,skip);
  let i=0,timer=0,typing=false,fullText='';
  const speedKey=()=>flag('textSpeed')||'normal';
  const finish=()=>{clearInterval(timer);root.classList.remove('on');setTimeout(()=>root.remove(),700);removeEventListener('keydown',key,true);
    if(!replay){setFlag('prologueDone');onDone?.();}};
  const speedBar=()=>{const w=el('span','speed','Text speed ');for(const k of Object.keys(SPEEDS)){const b=el('button',k===speedKey()?'sel':'',k);b.onclick=()=>{setFlag('textSpeed',k);for(const x of w.querySelectorAll('button'))x.classList.toggle('sel',x.textContent===k);};w.append(b);}return w;};
  function type(node,text){
    clearInterval(timer);fullText=text;const ms=SPEEDS[speedKey()];
    if(!ms){node.textContent=text;typing=false;return;}
    let n=0;typing=true;node.textContent='';
    timer=setInterval(()=>{n++;node.textContent=text.slice(0,n);if(n>=text.length){clearInterval(timer);typing=false;}},ms);
  }
  function slide(){
    stage.replaceChildren();bar.replaceChildren();
    const t=el('div','txt');stage.append(t);type(t,NARRATION[i]);
    const next=el('button','main',i===NARRATION.length-1?'Open the letter':'Continue');
    next.onclick=()=>{if(typing){clearInterval(timer);t.textContent=fullText;typing=false;return;}if(++i<NARRATION.length)slide();else envelope();};
    bar.append(speedBar(),next);
  }
  function envelope(){
    stage.replaceChildren();bar.replaceChildren();
    const env=el('div','sv-env');env.append(el('div','sv-seal','❀'));
    stage.append(env,el('div','txt','A letter sealed with a golden flower.'));
    stage.lastChild.style.minHeight='3em';
    env.onclick=letter;bar.append(el('span','speed','Tap the envelope to open it'));
  }
  function letter(){
    stage.replaceChildren();bar.replaceChildren();
    const card=el('div','sv-letter');card.append(el('h2','',LETTER.title),el('p','',LETTER.greeting));
    for(const p of LETTER.body)card.append(el('p','',p));
    card.append(el('p','sig','— '+LETTER.signoff),el('p','enc',LETTER.enclosed));
    stage.append(card);
    const go=el('button','main',replay?'Close':'Begin');go.onclick=finish;bar.append(go);
  }
  const key=e=>{if(e.key==='Escape'){e.stopPropagation();finish();}};
  addEventListener('keydown',key,true);
  // The opening film (Joyce's video) plays first: the two friends get their letters and arrive in the valley.
  // Skip or the end of the film goes on to the sealed letter. If it cannot play, the written narration is shown instead.
  function film(){
    const v=document.createElement('video');v.className='film';v.src='./assets/video/opening.mp4';v.poster='./assets/video/opening-poster.jpg';
    v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';
    root.insertBefore(v,stage);stage.hidden=true;bar.hidden=true;
    let done=false;
    const next=()=>{if(done)return;done=true;v.pause();v.remove();stage.hidden=false;bar.hidden=false;skip.onclick=finish;envelope();};
    v.onended=next;v.onerror=()=>{if(done)return;done=true;v.remove();stage.hidden=false;bar.hidden=false;skip.onclick=finish;slide();};
    skip.onclick=next;
    // Phones only allow sound after a tap. Try with sound; if the browser says no, play quietly and offer a Sound button.
    v.play().catch(()=>{v.muted=true;v.play().catch(()=>{});
      const s=el('button','sound','Tap for sound');s.onclick=()=>{v.muted=false;v.play().catch(()=>{});s.remove();};root.append(s);});
  }
  skip.onclick=finish;
  film();
}

// ---------- Journal ----------
const ICON={locked:'locked',available:'new',active:'in progress',ready:'ready to turn in',completed:'done'};
export function createJournal({onReplay,onReplayArrival,onReplayFinale,coop}={}){
  css();
  const box=el('div','sv-j book-journal');box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-label','Magical Journal');
  const card=el('div','card');box.append(card);
  const head=el('header','book-head'),titleBlock=el('div','book-title-block');
  const heading=el('h2','book-journal-title','Magical Journal'),tabs=el('div','tabs'),body=el('div','body');
  const close=el('button','book-close','Close');close.type='button';
  const lvl=el('div','book-level','');
  titleBlock.append(el('div','book-kicker','Sunpetal Valley • Field notes'),heading,lvl);
  head.append(titleBlock,close);card.append(head,tabs,body);document.body.append(box);
  const TABS=['Story','Active','Completed','Hobbies','Collection','Keepsakes','Together','Letters','People'];
  let tab='Story',selectedEntry=null;
  const firstSteps=()=>!flag('caretakerMet')?{id:'petal-first-care',title:'Say hello to the Caretaker',
    description:'Follow Luma to the Everlasting Bloom in the town plaza and introduce yourself to the Caretaker.'}:null;
  function spread(qs,chapter){
    if(!qs.length&&tab!=='Completed'){
      const first=firstSteps();if(first)qs=[first];
    }
    if(!qs.some(q=>q.id===selectedEntry))selectedEntry=qs.find(q=>q.id===story().tracked)?.id??qs[0]?.id??null;
    const book=el('div','storybook-spread'),index=el('aside','folio-index'),page=el('article','folio-page'),list=el('div','folio-list');
    index.append(el('p','book-kicker','Contents'),el('h3','',chapter),el('p','',qs.length===1?'1 entry':qs.length+' entries'),list);
    for(const q of qs){
      const b=el('button','folio-link');b.type='button';b.setAttribute('aria-pressed',String(q.id===selectedEntry));
      const num=el('small','folio-number',String(list.children.length+1).padStart(2,'0'));num.setAttribute('aria-hidden','true');b.append(num);
      b.append(el('strong','',q.title),el('span','',questStatus(q.id)==='completed'?'✓':'›'));
      b.onclick=()=>{selectedEntry=q.id;render();};
      list.append(b);
    }
    const active=qs.find(q=>q.id===selectedEntry);
    const label=active?.title||'';
    const scene=/home|cottage/i.test(label)?['home-postcard.webp','Cottage country']:/plant|garden|roots|tlc/i.test(label)?['garden-postcard.webp','The kitchen garden']:['bloom-stamp.svg','The Everlasting Bloom'];
    const side=el('aside','folio-side'),postcard=el('figure','folio-postcard'),img=el('img','folio-art');img.alt='';img.src='./assets/ui/book/'+scene[0];
    postcard.append(img,el('figcaption','',scene[1]));side.append(postcard);page.append(side,el('p','book-kicker','ADVENTURE NOTES'));
    if(active?.id==='petal-first-care'){
      const q=el('div','q');q.append(el('span','st','First steps'),el('b','',active.title),el('p','',active.description));page.append(q);
    }else if(active){
      page.append(questCard(active,{track:true}));
      const status=questStatus(active.id),record=story().quests[active.id],items=active.objectives??[];
      const done=items.filter(o=>status==='completed'||(record?.progress?.[o.id]||0)>=(o.count||1)).length;
      const rewards=(active.rewards??[]).flatMap(r=>r.type==='shells'?[r.amount+' shells']:r.type==='xp'?[r.amount+' XP']:[]);
      if(rewards.length)side.append(el('p','folio-rewards',(status==='completed'?'Earned: ':'Reward: ')+rewards.join('  ·  ')));
      if(items.length){
        const panel=el('div','folio-progress');const text=el('span','',done+' of '+items.length+' steps done');
        const bar=el('progress');bar.max=items.length;bar.value=done;bar.setAttribute('aria-label','Quest steps completed');
        panel.append(text,bar);side.append(panel);
      }
    }
    else{
      const q=el('div','q');q.append(el('b','',tab==='Completed'?'A fresh page':'Nothing to track yet'),el('p','',tab==='Completed'?'Finished quests will be written here as you explore.':'When an adventure opens up, it’ll appear here.'));page.append(q);
    }
    page.append(el('p','folio-credit','Chapter One  ·  '+String(Math.max(1,qs.findIndex(q=>q.id===selectedEntry)+1)).padStart(2,'0')));
    book.append(index,page);body.append(book);
  }

  const questCard=(q,{track}={})=>{
    const r=story().quests[q.id]||{status:'locked',progress:{}},c=el('div','q');
    const st=el('span','st',ICON[r.status]||r.status);const b=el('b','',q.title);c.append(st,b,el('p','',q.description));
    if(r.status==='active'||r.status==='ready'||r.status==='completed')for(const o of q.objectives){
      const have=r.status==='completed'?(o.count||1):(r.progress?.[o.id]||0),need=o.count||1;
      c.append(el('div','ob'+(have>=need?' done':''),o.label+(need>1?`  (${have}/${need})`:'')));
    }
    if(track&&r.status==='active'){const t=el('button','main',story().tracked===q.id?'Tracking':'Track this');t.style.marginTop='6px';t.disabled=story().tracked===q.id;t.onclick=()=>{trackQuest(q.id);render();};c.append(t);}
    return c;
  };
  const list=(filter,opts)=>{const qs=allQuests().filter(filter);if(!qs.length)body.append(el('div','note','Nothing here yet.'));for(const q of qs)body.append(questCard(q,opts));};

  // ----- Together tab: pair with a friend by swapping codes, then gift and play side by side -----
  let drafts={host:'',answer:'',offer:'',reply:'',mode:''};
  const field=(key,ro,ph)=>{const t=document.createElement('textarea');t.rows=3;t.readOnly=!!ro;t.placeholder=ph||'';t.value=drafts[key]||'';t.style.cssText='width:100%;font-size:.7rem;border-radius:10px;border:1px solid #e6bfd0;padding:6px;box-sizing:border-box';t.oninput=()=>{drafts[key]=t.value;};if(ro)t.onfocus=()=>t.select();return t;};
  const cbtn=(label,fn,cls='main')=>{const b=el('button',cls,label);b.onclick=fn;b.style.margin='4px 6px 4px 0';return b;};
  const copy=text=>{try{navigator.clipboard?.writeText(text);}catch{}};
  function coopPanel(){
    const c=el('div','q'),s=coop.state;c.append(el('b','','Play together'));
    if(s.status==='connected'){
      c.append(el('p','','Connected with '+(s.partner?.name||'your friend')+'. You can see each other in the village, and the tree grows for both of you.'));
      for(const n of coop.GIVE_AMOUNTS)c.append(cbtn('Send '+n+' shells',()=>coop.sendGift(n)));
      c.append(cbtn('Disconnect',()=>coop.close(),''));
    }else{
      c.append(el('p','','Pair once by sending each other a short code in a text message. No account needed. Only two players, and the main story never waits on this.'));
      const nm=document.createElement('input');nm.value=flag('coopName')||'';nm.placeholder='Your name (shown to your friend)';nm.maxLength=20;nm.style.cssText='width:100%;box-sizing:border-box;padding:6px;border-radius:10px;border:1px solid #e6bfd0;margin:4px 0';nm.oninput=()=>setFlag('coopName',nm.value.trim().slice(0,20));c.append(nm);
      if(s.error)c.append(el('p','',s.error));
      if(!drafts.mode){
        c.append(cbtn('Host a game',async()=>{drafts.mode='host';drafts.host='Making your code...';render();drafts.host=await coop.host();render();}));
        c.append(cbtn('Join a friend',()=>{drafts.mode='join';render();},''));
      }else if(drafts.mode==='host'){
        c.append(el('p','','1. Send this code to your friend:'));c.append(field('host',true));c.append(cbtn('Copy code',()=>copy(drafts.host),''));
        c.append(el('p','','2. Paste the code they send back, then connect:'));c.append(field('answer',false,'Paste your friend\'s code here'));
        c.append(cbtn('Connect',()=>coop.acceptAnswer(drafts.answer)));
      }else{
        c.append(el('p','','1. Paste the code your friend sent you:'));c.append(field('offer',false,'Paste the host\'s code here'));
        c.append(cbtn('Make my reply code',async()=>{drafts.reply='Making your code...';render();drafts.reply=await coop.join(drafts.offer);render();}));
        if(drafts.reply){c.append(el('p','','2. Send this reply code back to your friend. You connect as soon as they paste it:'));c.append(field('reply',true));c.append(cbtn('Copy code',()=>copy(drafts.reply),''));}
      }
      if(drafts.mode)c.append(cbtn('Start over',()=>{coop.close();drafts={host:'',answer:'',offer:'',reply:'',mode:''};render();},''));
    }
    body.append(c);
  }
  coop?.subscribe(()=>{if(!box.hidden&&tab==='Together')render();});
  function render(){
    {const li=levelInfo(),ml=mermaidLevel();lvl.textContent='Level '+li.level+(li.max?' (max)':'  ·  '+li.into+' / '+li.span+' xp')+(mermaidOpen()?'  ·  Moonlace Reef is open':'  ·  Moonlace Reef opens at level '+ml);}
    const lastTabScroll=tabs.scrollLeft;
    tabs.replaceChildren();body.replaceChildren();
    for(const t of TABS){const b=el('button',t===tab?'sel':'',t);b.onclick=()=>{tab=t;render();};tabs.append(b);}
    tabs.scrollLeft=lastTabScroll;
    const vis=q=>questStatus(q.id)!=='locked';
    const registered=allQuests(),quests=Array.isArray(registered)?registered:[];
    if(tab==='Story')spread(quests.filter(q=>q.category==='main'&&vis(q)),flag('chapterOneComplete')?'The Forgotten Bloom':'A New Beginning');
    if(tab==='Active')spread(quests.filter(q=>['active','ready'].includes(questStatus(q.id))),'In progress');
    if(tab==='Completed')spread(quests.filter(q=>questStatus(q.id)==='completed'),'Completed adventures');
    if(tab==='Hobbies'){
      body.append(el('div','note','Every hobby levels on its own as you play. Each level makes that hobby a little better.'));
      const COLORS={gardening:'#6fbf73',fishing:'#5aa9e6',foraging:'#e0a43a',cooking:'#c77dd6'};
      for(const id of Object.keys(HOBBIES)){
        const h=HOBBIES[id],i=hobbyInfo(id),c=el('div','q');
        const head=el('b','',h.icon+'  '+h.label+'  ·  Level '+i.level+(i.max?' (max)':''));
        const bar=el('div');bar.style.cssText='height:8px;background:#f3dfe6;border-radius:4px;margin:8px 0 4px';
        const fill=el('div');fill.style.cssText='height:8px;border-radius:4px;background:'+COLORS[id]+';width:'+(i.max?100:Math.round(i.into/Math.max(1,i.span)*100))+'%';bar.append(fill);
        c.append(head,bar,el('p','',i.max?'You have mastered this hobby.':i.into+' / '+i.span+' xp. Level '+(i.level+1)+': '+i.next));
        if(i.now){const nw=el('p','','Now: '+i.now);nw.style.cssText='color:#3b8f5a;font-weight:600;margin:4px 0 0';c.append(nw);}
        body.append(c);
      }
    }
    if(tab==='Collection'){
      body.append(el('div','note','Everything you catch, grow, pick and cook is logged here. Question marks are still waiting to be found.'));
      for(const sec of collectionData()){
        const have=sec.items.filter(x=>x.got).length,c=el('div','q');
        c.append(el('b','',sec.title+'  ·  '+have+' of '+sec.items.length));
        const grid=el('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:6px;margin-top:8px';
        for(const x of sec.items){
          const cell=el('div');
          cell.style.cssText='border-radius:10px;padding:6px 4px;text-align:center;font-size:.7rem;line-height:1.25;min-height:58px;'+(x.got?'background:#fff0f4;border:1px solid #f0c9d6':'border:1px dashed #e0c3cd;color:#c9a9b6');
          if(x.got){
            const ic=el('div','',x.icon);ic.style.cssText='font-size:1.3rem'+(x.color?';color:'+x.color:'');
            cell.append(ic,el('div','',x.name),el('div','',(x.got.stars?'★'.repeat(x.got.stars)+' ':'')+'x'+x.got.n));cell.title=x.name;
          }else{const q=el('div','','?');q.style.cssText='font-size:1.3rem;margin-top:8px';cell.append(q);}
          grid.append(cell);
        }
        c.append(grid);body.append(c);
      }
    }
    if(tab==='Keepsakes'){
      body.append(el('div','note','Small things neighbors left around the valley. Nothing is timed. Piece together who they really are.'));
      const my=mysteryStatus();{const c=el('div','q');c.append(el('b','',my.title+(my.solved?'  ·  Solved':'')));c.append(el('p','',my.text));body.append(c);}
      for(const o of keepsakeSummary()){
        const c=el('div','q');c.append(el('b','',o.name+'  ·  '+o.found+' of '+o.total+'  ·  '+o.verdict));
        for(const it of o.items)c.append(el('p','',it?it.name+': '+it.hint:'?'));
        body.append(c);
      }
    }
    if(tab==='Together'){
      if(coop)coopPanel();
      body.append(el('div','note','Optional. These are for the two of you, and the main story never waits on them.'));
      list(q=>q.category==='cooperative'&&vis(q),{track:true});
    }
    if(tab==='Letters'){
      const c=el('div','q');c.append(el('b','',LETTER.title),el('p','',LETTER.greeting+' '+LETTER.body[0]+' ...'));
      const b=el('button','main','Read the invitation again');b.onclick=()=>{hide();onReplay?.();};c.append(b);
      if(onReplayArrival){const a=el('button','main','Watch the arrival again');a.style.marginLeft='6px';a.onclick=()=>{hide();onReplayArrival();};c.append(a);}
      if(onReplayFinale&&flag('finaleSeen')){const a=el('button','main','Watch the ending again');a.style.marginLeft='6px';a.onclick=()=>{hide();onReplayFinale();};c.append(a);}
      body.append(c);
    }
    if(tab==='People'){
      const c=el('div','q');c.append(el('b','','The Village Caretaker'),el('p','',flag('caretakerMet')?'Welcomed you to Sunpetal Valley and showed you to your cottage.':'You have not met yet.'));body.append(c);
      body.append(el('div','note','Talk to a neighbor once a day and give one gift a day. Favorites mean more. Friendship never fades.'));
      for(const id of Object.keys(NEIGHBORS)){
        const f=friendInfo(id),c=el('div','q');
        c.append(el('b','',NEIGHBORS[id].name+'  ·  '+'♥'.repeat(f.tier)+'♡'.repeat(TIERS.length-1-f.tier)+'  '+f.tierName));
        const bar=el('div');bar.style.cssText='height:6px;background:#f3dfe6;border-radius:3px;margin:6px 0 4px';
        const fill=el('div');fill.style.cssText='height:6px;border-radius:3px;background:#e9799b;width:'+(f.max?100:Math.round(f.into/Math.max(1,f.span)*100))+'%';bar.append(fill);
        const fav=f.known.map(k=>ING[k]?.name).filter(Boolean);
        c.append(bar,el('p','',(f.max?'Best friends.':f.into+' / '+f.span+' to '+TIERS[f.tier+1].name.toLowerCase()+'.')+(fav.length?' Loves: '+fav.join(', ')+'.':' Favorite gift not discovered yet.')+(f.canGift?'':' Gift given today.')));
        body.append(c);
      }
      if(flag('goldenSeedFound')){const d=el('div','q');d.append(el('b','','Discovery: the Golden Seed'),el('p','','A glowing seed left behind by a small, shy visitor.'));body.append(d);}
    }
  }
  const show=()=>{render();box.hidden=false;};
  const hide=()=>{box.hidden=true;};
  close.onclick=hide;box.addEventListener('click',e=>{if(e.target===box)hide();});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!box.hidden){hide();e.stopPropagation();}},true);
  // Journal button next to Save and Life, and the tracked-objective pill
  const open=document.querySelector('#life-open'),btn=el('button','','Journal');btn.type='button';btn.id='journal-open';
  open?.parentElement?.insertBefore(btn,open);btn.onclick=show;
  const pill=el('div');pill.id='sv-track';pill.hidden=true;document.body.append(pill);pill.onclick=show;
  const refresh=()=>{let t=trackedSummary();if(!t&&flag('prologueDone')&&!flag('caretakerMet'))t={title:'Say hello to the Caretaker',hint:'Follow Luma to the big tree in the town plaza.',progress:0,count:1};  // the very first goal, before any quest exists
    if(!t){pill.hidden=true;return;}pill.hidden=false;pill.replaceChildren(document.createTextNode(t.title),Object.assign(el('small'),{textContent:t.hint+(t.count>1?`  (${t.progress}/${t.count})`:'')}));};
  subscribe(()=>{refresh();if(!box.hidden&&!box.contains(document.activeElement))render();});refresh();setInterval(refresh,1500);
  return {show,hide};
}

// ---------- Arrival cutscene overlay: letterbox bars, a caption and a Skip button. The game hides its own HUD meanwhile. ----------
export function showArrivalUi({onSkip}={}){
  if(!document.getElementById('sv-cine-css')){
    const s=document.createElement('style');s.id='sv-cine-css';
    s.textContent=`body.sv-cine #game-ui{visibility:hidden!important}
    .sv-cine-ui{position:fixed;inset:0;z-index:9000;pointer-events:none;font-family:Georgia,serif}
    .sv-cine-ui .bar{position:absolute;left:0;right:0;height:11vh;background:#1b0f1a;transition:transform .8s ease}
    .sv-cine-ui .top{top:0;transform:translateY(-100%)}.sv-cine-ui .bot{bottom:0;transform:translateY(100%)}
    .sv-cine-ui.on .top,.sv-cine-ui.on .bot{transform:none}
    .sv-cine-ui .cap{position:absolute;left:0;right:0;bottom:15vh;text-align:center;color:#fff7ec;font-size:clamp(1.1rem,3.6vw,1.9rem);text-shadow:0 2px 12px #5a2145;opacity:0;transition:opacity .9s ease;padding:0 8vw;white-space:pre-line}
    .sv-cine-ui .cap.on{opacity:1}
    .sv-cine-ui .skip{position:absolute;right:16px;bottom:calc(11vh + 14px);pointer-events:auto;padding:8px 16px;border-radius:999px;border:0;background:#fff3f7;color:#9a3157;font:600 .9rem system-ui,sans-serif;cursor:pointer;box-shadow:0 3px 0 #d8a0b8}`;
    document.head.append(s);
  }
  const root=el('div','sv-cine-ui'),top=el('div','bar top'),bot=el('div','bar bot'),cap=el('div','cap'),skip=el('button','skip','Skip');
  skip.onclick=()=>onSkip?.();root.append(top,bot,cap,skip);document.body.append(root);document.body.classList.add('sv-cine');
  requestAnimationFrame(()=>root.classList.add('on'));
  let last='';
  return {
    caption(text){if(text===last)return;last=text;cap.classList.remove('on');setTimeout(()=>{cap.textContent=text;if(text)cap.classList.add('on');},text?350:0);},
    close(){root.classList.remove('on');document.body.classList.remove('sv-cine');setTimeout(()=>root.remove(),900);}
  };
}
