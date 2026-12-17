// Neighbors notice what you have been up to. When you talk to someone and something has changed since they last
// commented (a hobby level, a new friendship tier, a bigger Collection), they say so once. Never repeats, never nags.
import {story,saveStory,flag} from './state.js';
import {hobbyLevel,HOBBIES} from './hobbies.js';
import {NEIGHBORS,tierOf} from './friends.js?v=compact-coast-1';

// What each neighbor cares about most, with a line for a beginner, a growing hand and a master.
const SPECIALTY={
  caretaker:{hobby:'gardening',lines:['I saw you tending your garden. The valley has not had a gardener in a long time.','Your garden is the prettiest I have seen here. The old gardeners would be proud.','Your harvests are the talk of the valley. You grow things the way the old gardeners did.']},
  elena:{hobby:'fishing',lines:['Someone told me you have been fishing. I deliver mail by the pond, so I would know.','You reel them in like you were born to it. I watched from the path.','Best angler in the valley, and I deliver mail to everyone. Do not tell the others I said so.']},
  marigold:{hobby:'gardening',lines:['I noticed your plot. Not bad for a beginner. Keep watering.','Your crops are coming in lovely. I may have to learn a thing or two from you.','You have a real green thumb now. I would trust you with my own seeds.']},
  bram:{hobby:'fishing',lines:['Heard you were fishing. Patience is the whole trick, you know.','You have got steady hands on the line. That is hard to teach.','You fish better than I do these days, and I have fished here for years.']},
  pip:{hobby:'foraging',lines:['You have been picking berries, I can tell. You have juice on your sleeve.','You always find the best patches. Tell me your secret!','You know every berry bush in the valley. Nobody forages like you.']},
  bakery:{hobby:'cooking',lines:['Word is you have been cooking. A kitchen is the best way to make friends.','Your dishes smell wonderful from the street. I might have to hire you.','You cook like a pro now. I would put your dishes in my window.']},
  cafe:{hobby:'cooking',lines:['I heard you have started cooking. What was your first dish?','Customers keep asking if you will cook for the cafe. I said you are far too busy.','Your cooking is better than half the menu here. Please do not tell my chef.']},
  flower_shop:{hobby:'gardening',lines:['Your flowers are blooming nicely. I can always spot a new gardener by how happy they look.','Your garden is something special. I get jealous of the colors.','If you ever want to sell flowers, my shop would be proud to stock yours.']},
  general_store:{hobby:'foraging',lines:['You have been bringing in all sorts of things from the woods. I like that.','You have got a great eye for what grows where. It saves everyone time.','Nobody knows the forests like you. I should put you on the map.']},
  boutique:{hobby:'fishing',lines:['Take your time with the line off the pier. The tide will tell you when to reel in.','You have steady hands on the water. Come cook your catch while it is fresh.','The fish must be lining up when they see you coming. I will save you a seat at the coastal grill.']},
  craft_workshop:{hobby:'foraging',lines:['I see you have been out foraging. Good mushrooms make good dyes.','You bring back the best materials. My workshop is better for it.','Honestly, I could not run this place without the things you find.']}
};
// What anyone says about a hobby that is not their own.
const OTHER={
  gardening:['Your garden is looking good. Everyone has noticed.','Your garden has really come along. Lovely work.','You are the best gardener in the valley by far.'],
  fishing:['I hear you have been fishing. Good for you.','Folks say you are a fine angler now.','They say the fish line up when they see you coming.'],
  foraging:['I hear you know the woods now. Handy.','You really know your way around the forests.','There is not a berry in the valley you cannot find.'],
  cooking:['Somebody said you can really cook now.','I hear your cooking is the best around.','Everyone talks about your cooking. I am still waiting for an invitation.']
};
const TIER_LINES={2:'You know, I think of you as a friend now. It is nice to have someone to talk to.',3:'You are one of my closest friends here. I mean that.',4:'I am so glad you came to the valley. You are my very best friend.'};
const COLLECTION_LINES={10:'I hear you have found quite a few things in the valley already.',25:'You have found so many things. You must have a full book by now.',50:'Your collection book is something else. Someone should put it in a museum.'};
const band=L=>L>=7?2:L>=4?1:0;

const rec=id=>{const s=story();if(!s.friends)s.friends={};const f=s.friends[id]||(s.friends[id]={talkDay:'',giftDay:'',known:[]});if(!f.seen)f.seen={};return f;};
const collectedCount=()=>{const c=story().collection||{};return Object.values(c).reduce((n,g)=>n+Object.keys(g||{}).length,0);};

// Returns a line the neighbor says now, or null when there is nothing new. Calling it marks the news as heard.
export function remarkFor(id){
  const n=NEIGHBORS[id];if(!n)return null;
  if(id==='caretaker'&&!flag('caretakerMet'))return null;   // she greets a brand-new arrival first
  const f=rec(id),seen=f.seen,sp=SPECIALTY[id];
  const say=(key,val,text)=>{seen[key]=val;saveStory();return text;};
  // 1. their own specialty
  if(sp){const L=hobbyLevel(sp.hobby);if(L>=2&&L>(seen[sp.hobby]||1))return say(sp.hobby,L,sp.lines[band(L)]);}
  // 2. friendship tier
  const t=tierOf(id);if(t>=2&&t>(seen.tier||1)&&TIER_LINES[t])return say('tier',t,TIER_LINES[t]);
  // 3. any other hobby that grew
  for(const h of Object.keys(HOBBIES)){if(sp&&h===sp.hobby)continue;const L=hobbyLevel(h);if(L>=3&&L>(seen[h]||2))return say(h,L,OTHER[h][band(L)]);}
  // 4. collection milestones
  const c=collectedCount();for(const m of [50,25,10]){if(c>=m&&(seen.collection||0)<m)return say('collection',m,COLLECTION_LINES[m]);}
  return null;
}
