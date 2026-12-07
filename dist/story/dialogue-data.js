// Caretaker conversations. The caretaker's name and look are not final, so the display name lives in story-config.js.
export const CARETAKER=[
  {id:'care-arrive',npc:'caretaker',entry:true,requires:{notFlag:'caretakerMet'},speaker:'Caretaker',
   text:"Oh! You've finally arrived! We were beginning to wonder whether those letters had reached you.",next:'care-letters',actions:[{setFlag:'caretakerMet'}]},
  {id:'care-letters',npc:'caretaker',speaker:'You',text:'You know about the letters?',next:'care-letters2'},
  {id:'care-letters2',npc:'caretaker',speaker:'Caretaker',
   text:"Of course! Although who sent them is another matter entirely. Come along, dear. You've had quite the journey. Let me show you where you'll be staying.",next:'care-cottage'},
  {id:'care-cottage',npc:'caretaker',speaker:'Caretaker',
   text:"They may not look like much right now, but a home is what you make of it. And here in Sunpetal, a little magic goes a surprisingly long way.",
   actions:[{assignCottage:true},{acceptQuest:'home-sweet-home'},{setFlag:'cottageIntroDone'}]},
  // evening return: first-time dialogue for the golden seed morning scene
  {id:'care-seed',npc:'caretaker',entry:true,requires:[{quest:{id:'the-forgotten-bloom',status:'active'}}],speaker:'Caretaker',
   text:'Where did you find this?',next:'care-seed2'},
  {id:'care-seed2',npc:'caretaker',speaker:'You',text:'Near our garden. A little creature left it behind.',next:'care-seed3'},
  {id:'care-seed3',npc:'caretaker',speaker:'Caretaker',text:"That's impossible. These haven't bloomed in decades...",next:'care-seed4'},
  {id:'care-seed4',npc:'caretaker',speaker:'Caretaker',
   text:"Perhaps those letters weren't sent by chance after all.",actions:[{emit:{type:'talk-npc',npc:'caretaker',topic:'golden-seed'}}]},
  // everyday chatter, repeatable
  {id:'care-hello',npc:'caretaker',entry:true,speaker:'Caretaker',repeatable:true,text:'Take your time, dear. The valley will still be here tomorrow.'}
];
