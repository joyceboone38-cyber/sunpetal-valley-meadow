// Everything about the opening that is not approved yet stays here as configuration.
export const STORY_CONFIG={
  // Name and look are not approved. The model below is the existing farm NPC rig standing in; swap `model` when a design is approved.
  caretaker:{id:'caretaker',displayName:'Village Caretaker',model:'./characters/Farm_NPC_V7.glb',portrait:null,position:{x:4.4,z:6.4}},  // metres from the plaza centre
  gardenVisitor:{id:'garden-visitor',model:null,idleClip:null,exitPoint:{x:0,z:0}},       // creature design not approved
  places:{ // real town spots, filled in when the cottages and stations are wired to the new town
    'cottage-yard':'assigned lot','cottage-inside':'cottage interior','cottage-kitchen':'stove','crafting-station':null},
  playerLotSlots:[0,1],   // index into the two player lots; slot 0 is the first resident, slot 1 the second
  mermaidUnlockLevel:10
};
