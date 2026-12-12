// The words of the ending. DRAFTS, written to match the opening narration and the neighbors' reveals: edit freely, nothing else depends on the wording.
// Captions are narration; lines are one per neighbor, in the order they stand round the tree (see GUESTS in finale.js).
export const FINALE_CAPTIONS=[
  'Dusk settled over Sunpetal Valley, and for the first time in years the lamps did not stay dark.',
  'One by one, the fairies lit the harbor lamps.',
  'The sea witches woke the tide. Old Bram rang his brass bell, just as he used to.',
  'And out of the evening light, the boats came home.',
  'The Everlasting Bloom glowed brighter than it ever had.'
];
export const FINALE_LINES=[
  {who:'Village Caretaker',text:'The harbor lamps are lit. I had almost forgotten how warm they look.'},
  {who:'Florist',text:'Look how the flowers lean toward the light. They remember us.'},
  {who:'Elena',text:'The tide is listening again, dears. It missed the sound of boats.'},
  {who:'Crafter',text:'Hm. The sea has colors I thought I had forgotten. Thank you for asking it.'},
  {who:'Bram',text:'Told you the old tales were true. Now, who is hungry? The boats brought supper.'}
];
// The letter that follows the scene. Same voice as the invitation: it is the fairies and the sea witches writing.
export const FINALE_LETTER={
  title:'A Letter from the Valley',
  greeting:'Dear friends,',
  body:[
    'The boats are home, the lamps are lit, and the plaza is full again. You did that.',
    'You found what we had hidden, and you listened to the tide when we had gone quiet. A valley cannot be made magical again by anyone who has forgotten how to wonder. You never forgot.',
    'Stay as long as you like. The gardens are yours, and so is every evening here.'
  ],
  signoff:'With love, the fairies and the sea witches of Sunpetal',
  closing:'Sunpetal Valley is magical again.'
};
// A personal note from the person who made the game, shown after the letter. Leave empty to skip the card.
export const FINALE_NOTE={
  heading:'',
  text:'I love you to the point of invention',
  // Full-screen picture shown as the note card (the words are painted into it). Leave empty to use the plain text card.
  image:'./assets/finale-note.webp'
};
// Shells for watching it through the first time.
export const FINALE_REWARD=200;
