// Caretaker conversations. The caretaker's name and look are not final, so the display name lives in story-config.js.
export const CARETAKER=[
  {id:'care-arrive',npc:'caretaker',entry:true,requires:{notFlag:'caretakerMet'},speaker:'Caretaker',
   text:"Oh! You've finally arrived! We were beginning to wonder whether those letters had reached you.",next:'care-letters',actions:[{setFlag:'caretakerMet'}]},
  {id:'care-letters',npc:'caretaker',speaker:'You',text:'You know about the letters?',next:'care-letters2'},
  {id:'care-letters2',npc:'caretaker',speaker:'Caretaker',
   text:"Of course! Although who sent them is another matter entirely. Come along, dear. You've had quite the journey. Let me show you where you'll be staying.",next:'care-plaza'},
  {id:'care-plaza',npc:'caretaker',speaker:'Caretaker',
   text:"Look at this plaza. It was built for market day, when the boats came in. We still trade in shells, the same as we always have.",next:'care-plaza2'},
  {id:'care-plaza2',npc:'caretaker',speaker:'Caretaker',
   text:"Fishing built this village and magic kept it warm. Now it is up to the two of you to make Sunpetal magical again.",next:'care-cottage'},
  {id:'care-cottage',npc:'caretaker',speaker:'Caretaker',
   text:"They may not look like much right now, but a home is what you make of it. And here in Sunpetal, a little magic goes a surprisingly long way.",
   actions:[{assignCottage:true},{acceptQuest:'home-sweet-home'},{setFlag:'cottageIntroDone'}]},
  // evening return: first-time dialogue for the golden seed morning scene
  {id:'care-seed',npc:'caretaker',entry:true,requires:[{quest:{id:'the-forgotten-bloom',status:'active'}}],speaker:'Caretaker',
   text:'Where did you find this?',next:'care-seed2'},
  {id:'care-seed2',npc:'caretaker',speaker:'You',text:'Near our garden. A little creature left it behind.',next:'care-seed3'},
  {id:'care-seed3',npc:'caretaker',speaker:'Caretaker',text:"That's impossible. These haven't bloomed in decades...",next:'care-seed4'},
  {id:'care-seed4',npc:'caretaker',speaker:'Caretaker',
   text:"Perhaps those letters weren't sent by chance after all.",actions:[{emit:{type:'talk-npc',npc:'caretaker',topic:'golden-seed'}},{turnIn:'the-forgotten-bloom'}]},
  // shopkeepers: one repeatable greeting each. Names are configurable placeholders until the cast is approved.
  ...[['bakery','Baker','Fresh bread at dawn, always. Come by whenever you are hungry.'],
      ['cafe','Cafe Keeper','The fishermen used to line up here at dawn. Sit anywhere you like. The kettle is always on.'],
      ['flower_shop','Florist','Welcome to Sunpetal! Your garden will bloom again, you will see.'],
      ['general_store','Shopkeeper','Seeds, tools and a little of everything. Shells have been the coin here since the first boats.'],
      ['boutique','Fisherman','For a cookout catch, try the long pier just down the sand. Want a quieter cast? Follow the dune path to the little pier by the tide pools.'],
      ['craft_workshop','Crafter','Bring me a good idea and I will help you make it real.']
     ].map(([id,speaker,text])=>({id:'shop-'+id,npc:id,speaker,text,repeatable:true})),
  // everyday chatter, repeatable
  {id:'care-hello',npc:'caretaker',entry:true,speaker:'Caretaker',repeatable:true,text:'Take your time, dear. The valley will still be here tomorrow.'}
];
