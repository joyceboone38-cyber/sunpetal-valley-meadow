// Chapter One: A New Beginning. Place, NPC and station ids are configuration: map them to the real town in story-config.js.
// Quest 007 is cooperative and is deliberately NOT a prerequisite of the evening event, so solo play never stalls.
export const CHAPTER_ONE=[
  {id:'home-sweet-home',title:'Home Sweet Home',category:'main',giver:'caretaker',scope:'individual',
   description:'Visit your cottage, step inside and look around.',
   objectives:[
     {id:'visit',event:'enter-location',match:{place:'cottage-yard'},label:'Visit your cottage',hint:'Follow the path to your cottage.'},
     {id:'enter',event:'enter-location',match:{place:'cottage-inside'},label:'Go inside',hint:'Open the front door.'},
     {id:'explore',event:'enter-location',match:{place:['cottage-kitchen','cottage-wardrobe']},distinct:'place',count:2,label:'Explore the home',hint:'Visit the kitchen and the wardrobe mirror.'}],
   rewards:[{type:'xp',amount:25},{type:'shells',amount:20}],followUps:['a-little-tlc'],autoAccept:['a-little-tlc']},
  {id:'a-little-tlc',title:'A Little TLC',category:'main',giver:'caretaker',scope:'individual',
   description:'The garden has been left untended. Clear some debris and gather what you find.',
   prerequisites:['home-sweet-home'],
   objectives:[{id:'clear',event:'clear-resource',match:{source:'yard'},count:5,label:'Clear debris from the garden',hint:'Use your tool on weeds, rocks and sticks.'}],
   rewards:[{type:'xp',amount:35},{type:'shells',amount:30}],followUps:['planting-new-roots'],autoAccept:['planting-new-roots']},
  {id:'planting-new-roots',title:'Planting New Roots',category:'main',giver:'caretaker',scope:'individual',
   description:'Plant three starter seeds and water every one.',
   prerequisites:['a-little-tlc'],
   objectives:[
     {id:'plant',event:'plant-crop',match:{},distinct:'plotId',count:3,label:'Plant three seeds',hint:'Stand at a bed and plant a seed.'},
     {id:'water',event:'water-crop',match:{},distinct:'plotId',count:3,label:'Water all three',hint:'Water each planted seed.'}],
   rewards:[{type:'xp',amount:40},{type:'item',item:'moonlace-seed',count:3}],followUps:['something-homemade'],autoAccept:['something-homemade']},
  {id:'something-homemade',title:'Something Homemade',category:'main',giver:'caretaker',scope:'individual',
   description:'Visit the crafting station and make your first item.',
   prerequisites:['planting-new-roots'],
   objectives:[
     {id:'visit',event:'enter-location',match:{place:'crafting-station'},label:'Go to the crafting station',hint:'The station is in your yard.'},
     {id:'craft',event:'craft-item',match:{},label:'Craft one item',hint:'Pick a recipe you have the materials for.'}],
   rewards:[{type:'xp',amount:45},{type:'shells',amount:40}],followUps:['a-taste-of-sunpetal'],autoAccept:['a-taste-of-sunpetal']},
  {id:'a-taste-of-sunpetal',title:'A Taste of Sunpetal',category:'main',giver:'caretaker',scope:'individual',
   description:'Cook a starter meal in your kitchen.',
   prerequisites:['something-homemade'],
   objectives:[
     {id:'kitchen',event:'enter-location',match:{place:'cottage-kitchen'},label:'Enter the kitchen',hint:'Your kitchen is inside the cottage.'},
     {id:'cook',event:'cook-meal',match:{},label:'Cook one meal',hint:'Use the stove and pick a recipe.'}],
   rewards:[{type:'xp',amount:50},{type:'shells',amount:50}],followUps:['meet-the-neighbors'],autoAccept:['meet-the-neighbors']},
  {id:'meet-the-neighbors',title:'Meet the Neighbors',category:'main',giver:'caretaker',scope:'individual',
   description:'Say hello at three businesses in the village.',
   prerequisites:['a-taste-of-sunpetal'],
   objectives:[{id:'talk',event:'talk-npc',match:{kind:'shopkeeper'},distinct:'npc',count:3,label:'Speak with three shopkeepers',hint:'Visit the shops around the plaza.'}],
   rewards:[{type:'xp',amount:60},{type:'shells',amount:60}],followUps:['better-together','something-unexpected']},
  {id:'better-together',title:'Better Together',category:'cooperative',giver:'caretaker',scope:'shared',optional:true,
   description:'Meet the other resident and trade a gift. There is no rush, and the story never waits on this.',
   prerequisites:['meet-the-neighbors'],
   objectives:[
     {id:'meet',event:'meet-player',match:{},label:'Meet the other resident',hint:'Visit them in the village when they are around.'},
     {id:'gift',event:'give-gift',match:{},label:'Exchange a gift',hint:'Give them something small.'}],
   rewards:[{type:'xp',amount:100},{type:'shells',amount:100}]},
  {id:'something-unexpected',title:'Something Unexpected',category:'main',giver:'world',scope:'individual',
   description:'Something stirred in the garden at dusk.',
   prerequisites:['meet-the-neighbors'],
   objectives:[
     {id:'creature',event:'discover-creature',match:{creature:'garden-visitor'},label:'Follow the little visitor',hint:'Go home in the evening and look in the garden.'},
     {id:'seed',event:'collect-item',match:{item:'golden-seed'},label:'Pick up the glowing seed',hint:'It was left near the plants.'}],
   rewards:[{type:'xp',amount:60},{type:'flag',flag:'goldenSeedFound'}],followUps:['the-forgotten-bloom']},
  {id:'the-forgotten-bloom',title:'The Forgotten Bloom',category:'main',giver:'caretaker',scope:'individual',
   description:'Show the golden seed to the caretaker the next morning.',
   prerequisites:['something-unexpected'],turnIn:true,
   objectives:[{id:'show',event:'talk-npc',match:{npc:'caretaker',topic:'golden-seed'},label:'Show the seed to the caretaker',hint:'Visit the caretaker in the morning.'}],
   rewards:[{type:'xp',amount:150},{type:'flag',flag:'chapterOneComplete'}]}
];
// A starter recipe made from what the garden clean-up gives you (sticks and stones), so Quest 004 needs nothing bought.
export const STARTER_RECIPE={id:'garden-marker',name:'Garden Marker',needs:{stick:2,stone:1},makes:'garden-marker'};
export const DEBRIS={branch:{label:'fallen branch',gives:'stick'},rock:{label:'loose rock',gives:'stone'},weed:{label:'tangle of weeds',gives:'fiber'}};
// Starter homestead gifts, granted once per player when a cottage is assigned.
export const STARTER_KIT=[
  {item:'basic-tools',count:1},{item:'moonlace-seed',count:6},{item:'storage-chest',count:1},{item:'magical-journal',count:1},{type:'shells',amount:150}
];
// The Golden Seed is a story item: it can never be sold, cooked, crafted, planted, discarded or traded.
export const STORY_ITEMS={
  'golden-seed':{id:'golden-seed',name:'Golden Seed',category:'story',icon:null,model:null,glow:true,
    description:'A small seed that glows like a held ember. Someone left it for you.',
    locked:{sell:true,cook:true,craft:true,plant:true,discard:true,trade:true}}
};
export const itemLocked=(id,action)=>!!STORY_ITEMS[id]?.locked?.[action];
