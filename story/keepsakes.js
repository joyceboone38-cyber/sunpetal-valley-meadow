// Keepsakes: lore you piece together by exploring. Five neighbors each left three small things around the valley.
// Nothing here is timed or missed. Each find gets a short description that only hints at who the owner really is
// (a fairy, a sea witch, or an ordinary fisherman who knows the old tales). Find all three, bring the news to the
// neighbor, and they tell you the truth once. Same idea as Dreamlight Valley memories: found by exploring, no effect on progress.
import * as T from '../vendor/three.module.min.js';
import {story,saveStory,grantOnce} from './state.js';
import {emit} from './events.js';

// kind is what the keepsakes hint at. reveal is the one-time quiet scene when the third one is found and the neighbor is talked to.
export const OWNERS={
  caretaker:{name:'Village Caretaker',kind:'fairy',lean:'Fairy?',truth:'A fairy',
    reveal:"You found my moonpetal, my little lantern and my glove. I suppose you have guessed. I am one of the old fairies, the ones who lit the harbor lamps when the boats came home. I never told anyone. Thank you for keeping my things safe."},
  flower_shop:{name:'Florist',kind:'fairy',lean:'Fairy?',truth:'A fairy',
    reveal:"Those were mine! A fairy always keeps a little dew in her ribbons. I have tended flowers here since the harbor lamps first glowed. Please keep it between us for now."},
  elena:{name:'Elena',kind:'sea',lean:'Sea witch?',truth:'A sea witch',
    reveal:"My bottle, my shell and my net. You have sharp eyes. Before I carried the mail I carried the tides in my pocket. The sea witches never left, dear. We only got quiet."},
  craft_workshop:{name:'Crafter',kind:'sea',lean:'Sea witch?',truth:'A sea witch',
    reveal:"My ink pot, my dye jar and my thread. Hm. The old dye recipes came from the tide, you know. I am a sea witch, and the sea has been waiting for someone to ask."},
  bram:{name:'Bram',kind:'human',lean:'Just a fisherman?',truth:'A fisherman who keeps the old tales',
    reveal:"My bell, my book and my hat! No magic in me, I am afraid, only salt and stories. But I know the old tales. The fairies and the sea witches are still around. You just have to look where the boats used to land."}
};

// x,z are plan metres (the game adds the seabed frame). Each sits about 1.5 m beside a road or pier so it is always reachable.
export const KEEPSAKES=[
  {id:'k-caretaker-1',owner:'caretaker',x:1.8,z:-48,name:'Pressed moonpetal',hint:'A moonpetal pressed flat between two pages, still faintly glowing. The corner is signed with a tiny C.'},
  {id:'k-caretaker-2',owner:'caretaker',x:-68,z:-1.6,name:'Thimble lantern',hint:'A lantern small enough for a fairy, its glass a silver thimble. It is warm, though no flame burns.'},
  {id:'k-caretaker-3',owner:'caretaker',x:68,z:1.6,name:'Glittering glove',hint:'A glove dusted in glitter that will not rub off. It smells of rain on flowers.'},
  {id:'k-florist-1',owner:'flower_shop',x:-1.6,z:-70,name:'Dewdrop ribbon',hint:'A ribbon with a dewdrop that never dries. Whoever wore it must have loved the morning.'},
  {id:'k-florist-2',owner:'flower_shop',x:1.6,z:-86,name:'Star seed packet',hint:'A seed packet marked with a star. The seeds hum very softly when you hold them.'},
  {id:'k-florist-3',owner:'flower_shop',x:-103,z:9,name:'Petal wing clip',hint:'A hair clip shaped like two petal wings. It is much lighter than it looks.'},
  {id:'k-elena-1',owner:'elena',x:.9,z:138,name:'Tide bottle',hint:'A green glass bottle holding a tiny tide that rises and falls on its own. A name is scratched on the cork.'},
  {id:'k-elena-2',owner:'elena',x:1.6,z:118,name:'Singing conch',hint:'A conch that hums a half remembered song when you lift it. It sounds like a lullaby for the sea.'},
  {id:'k-elena-3',owner:'elena',x:-109.6,z:33,name:'Silver knotted net',hint:'A small net knotted with silver hair. It is dry, but it smells like a storm that has not happened yet.'},
  {id:'k-crafter-1',owner:'craft_workshop',x:52,z:4.8,name:'Pearl ink pot',hint:'An ink pot filled with something that shimmers like the inside of a shell. The brush is already wet.'},
  {id:'k-crafter-2',owner:'craft_workshop',x:88,z:.4,name:'Sea violet dye jar',hint:'A jar of deep violet dye. Held to the light, the color moves like water.'},
  {id:'k-crafter-3',owner:'craft_workshop',x:108,z:5.8,name:'Moon shell thread',hint:'A spool of thread spun from something pale and glowing. It is very strong for how thin it is.'},
  {id:'k-bram-1',owner:'bram',x:-.9,z:142,name:'Brass ship bell',hint:'A dented brass bell, tarnished by honest salt. Someone has polished the handle with their thumb for years.'},
  {id:'k-bram-2',owner:'bram',x:-1.6,z:100,name:'Book of old tides',hint:'A swollen little book of harbor stories. The margins are full of notes about fairies and singing in the water.'},
  {id:'k-bram-3',owner:'bram',x:-1.6,z:60,name:'Patched fisherman hat',hint:'A hat patched so many times it is more patch than hat. Inside the brim is a pressed sea violet.'}
];

const rec=()=>{const s=story();if(!s.keepsakes)s.keepsakes={found:{},revealed:{}};return s.keepsakes;};
export const ownerSpots=id=>KEEPSAKES.filter(k=>k.owner===id);
export const foundCount=id=>ownerSpots(id).filter(k=>rec().found[k.id]).length;
export const isRevealed=id=>Boolean(rec().revealed[id]);
export const allFound=id=>foundCount(id)>=ownerSpots(id).length;

// What the journal shows: found pieces with their hints, question marks for the rest, and a lean after two finds.
export function mysteryStatus(){
  return lettersSolved()
    ?{solved:true,title:'Who sent the letters?',text:'The fairies and sea witches of Sunpetal sent them, hoping two friends would make the valley magical again.'}
    :{solved:false,title:'Who sent the letters?',text:magicRevealedCount()+' of '+MAGIC.length+' magical neighbors uncovered. Someone wanted two friends here.'};
}
export function keepsakeSummary(){
  return Object.keys(OWNERS).map(id=>{
    const o=OWNERS[id],spots=ownerSpots(id),found=spots.filter(k=>rec().found[k.id]),revealed=isRevealed(id);
    return {id,name:o.name,found:found.length,total:spots.length,revealed,
      verdict:revealed?o.truth:found.length>=2?o.lean:'Still a mystery',
      items:spots.map(k=>rec().found[k.id]?{name:k.name,hint:k.hint}:null)};
  });
}

// The letters mystery: the four magical neighbors sent the golden flower letters together. When the fourth is uncovered, a short letter arrives once.
export const MAGIC=['caretaker','flower_shop','elena','craft_workshop'];
export const LETTER_TEXT="Dear friends, we hoped you would find your way here. The harbor lamps have dimmed and the tides have grown quiet, and a valley cannot be made magical again by anyone who has forgotten how to wonder. It needs two friends who still do. We sent the letters. We have watched over you since your first morning, and we are so glad you came. With love, the fairies and the sea witches of Sunpetal.";
export const lettersSolved=()=>Boolean(rec().lettersSolved);
export const magicRevealedCount=()=>MAGIC.filter(isRevealed).length;
export function takeLetter(hooks={}){
  if(rec().lettersSolved||magicRevealedCount()<MAGIC.length)return null;
  rec().lettersSolved=true;saveStory();
  grantOnce('letters-solved',()=>hooks.addShells?.(150));
  emit('discover-creature',{creature:'letters-solved'});
  return LETTER_TEXT;
}

// One-time news when the neighbor is talked to after all three are found. Returns the line, or null.
export function revealFor(id,hooks={}){
  const o=OWNERS[id];if(!o||isRevealed(id)||!allFound(id))return null;
  rec().revealed[id]=true;saveStory();
  grantOnce('keepsake-reveal-'+id,()=>hooks.addShells?.(50));
  emit('discover-creature',{creature:'keepsake-'+id});
  return o.reveal;
}

// The twinkles. Always safe to build before the world has loaded (it only needs a scene).
export function createKeepsakes(scene,frame,{addShells=()=>{},notice=()=>{}}={}){
  const root=new T.Group();root.name='Keepsakes';scene.add(root);
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,240,190,.85)');gr.addColorStop(1,'rgba(255,230,160,0)');
  g.fillStyle=gr;g.fillRect(0,0,64,64);g.fillStyle='rgba(255,255,255,.95)';g.fillRect(30,6,4,52);g.fillRect(6,30,52,4);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const sprites=new Map();
  for(const k of KEEPSAKES){
    const m=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.9}));
    m.scale.setScalar(1);m.position.set(frame.x+k.x,.7,frame.z+k.z);m.userData.k=k;m.visible=!rec().found[k.id];
    root.add(m);sprites.set(k.id,m);
  }
  let t=0;
  const nearest=(x,z,r=1.8)=>{let best=null,bd=r;for(const [id,m] of sprites){if(!m.visible)continue;const d=Math.hypot(x-m.position.x,z-m.position.z);if(d<bd){bd=d;best=m.userData.k;}}return best;};
  return {
    near:(x,z)=>nearest(x,z),
    pick(k){
      const m=sprites.get(k.id);if(!m||!m.visible)return null;
      m.visible=false;rec().found[k.id]=true;saveStory();
      grantOnce('keepsake-'+k.id,()=>addShells(10));
      emit('collect-item',{item:'keepsake',count:1});
      return k;
    },
    update(dt,player){
      t+=dt;
      for(const [id,m] of sprites){
        if(!m.visible)continue;
        const d=Math.hypot(player.x-m.position.x,player.z-m.position.z);
        m.material.opacity=d>26?0:Math.min(.95,(26-d)/10)*(.75+.25*Math.sin(t*3+m.position.x));
        m.position.y=.7+Math.sin(t*1.6+m.position.z)*.08;
      }
    },
    spots:()=>[...sprites.values()].filter(m=>m.visible).map(m=>m.userData.k)
  };
}
