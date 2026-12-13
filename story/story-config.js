// Everything about the opening that is not approved yet stays here as configuration.
export const STORY_CONFIG={
  // Name and look are not approved. The model below is the existing farm NPC rig standing in; swap `model` when a design is approved.
  caretaker:{id:'caretaker',displayName:'Village Caretaker',model:'./characters/Farm_NPC_V7.glb',portrait:null,position:{x:4.4,z:6.4}},  // metres from the plaza centre
  gardenVisitor:{id:'garden-visitor',model:null,idleClip:null,exitPoint:{x:0,z:0}},       // creature design not approved
  places:{ // real town spots, filled in when the cottages and stations are wired to the new town
    'cottage-yard':'assigned lot','cottage-inside':'cottage interior','cottage-kitchen':'stove','crafting-station':null},
  playerLotSlots:[0,1],   // index into the two player lots; slot 0 is the first resident, slot 1 the second
  // The arrival cutscene. Captions are placeholders, not approved wording. `tree` and `plaza` are world positions the camera looks at.
  arrival:{enabled:true,blendBack:1.8,tree:{x:-15.4,z:5.6},plaza:{x:-20,z:2},
    captions:['Welcome to Sunpetal Valley.','Cottages, gardens and winding paths.','Shops full of friendly neighbors.','And an old tree, waiting for someone to wake it.']},
  // Floating name tags over people and shops: fully visible inside `full` metres, gone beyond `gone`.
  labels:{full:5,gone:10},
  mermaidUnlockLevel:10,
  // The mermaid lock: Luma's current to Moonlace Reef opens at this level. Set enabled:false (or open the game with ?unlockAll=1) to bypass.
  mermaidLock:{enabled:true,level:10},
  // Levels. xpForLevel(L)=base*(L-1)*L/2, so level 2 needs base xp, level 10 needs base*45. Not approved: tune freely.
  // The Everlasting Bloom tree in the plaza. position is metres from the plaza centre; stageLevels are the levels that wake stages 2 and 3.
  bloom:{position:{x:0,z:0},scale:2.1,model:'./environment/meshy/stylized_tree_lod.glb',dormantModel:'./environment/meshy/everlasting_bloom_dormant.glb',dormantHeight:8.2,dormantSink:.105,modelHeight:1.78,stageHeights:{1:8.5,2:11.5,3:14},range:5.2,seedItem:'golden-seed',stageLevels:{2:3,3:6}},
  leveling:{base:30,max:30,dailyCap:500,
    // xp per gameplay event. 'once' means each distinct target (a person, a place, a recipe) pays only the first time.
    rules:{'plant-crop':{xp:4},'water-crop':{xp:2},'harvest-crop':{xp:6},'cook-meal':{xp:10},'craft-item':{xp:8},
      'collect-item':{xp:1},'place-furniture':{xp:3},'clear-resource':{xp:2},'catch-fish':{xp:6},
      'talk-npc':{xp:8,once:'npc'},'enter-location':{xp:5,once:'place'},'discover-creature':{xp:20,once:'creature'},'give-gift':{xp:6}}}
};
