// Two teachers who are already in the valley before the ending. They look like ordinary villagers: no wings, no glow, no spells.
// Perla will teach the sea fairy path and Tamsin the sea witch path once the ending has woken the valley. Until then they only
// talk about the past, a little more each visit. Names and wording are drafts for Joyce to approve. Positions are plan metres.
import {story,saveStory,flag} from './state.js';

export const TEACHERS=[
  {id:'perla',name:'Perla',role:'Retired lighthouse keeper',x:-61.6,z:86.2,path:'fairy', // by the door of her cottage in Herb Glen
   lines:[
    'I kept the light on the south point for forty years. Some nights the water below it glowed, and I never told anyone.',
    'When I was small, the boats came in every evening. People sang on the pier. Nobody sings there now, and I miss it more than I say.',
    'My grandmother used to say the tide listens. I thought it was a bedtime story. Lately I am not so sure.',
    'There was a woman in the old days who could make a garden bloom overnight. She never said how. She only said you had to be kind first.',
    'Sometimes I hum a tune and the lamp posts flicker. Old wiring, I tell myself.',
    'Come and see me again. I like having someone to tell it to.']},
  {id:'tamsin',name:'Tamsin',role:'Old net mender',x:3.2,z:40,path:'witch',
   lines:[
    'I mend nets for boats that stopped coming. A habit is a hard thing to put down.',
    'My mother brewed tea from sea thistle and it cured everything. It never worked when anyone else made it. Funny, that.',
    'There was a night the whole harbor went silent, boats and gulls and all. Then the boats stopped coming. I have never told anyone that.',
    'The old people knew the names of the tides. Low tide for secrets, high tide for wishes. I only remember the rhyme.',
    'My thread glints when it rains. Do not look at me like that, it is only the salt.',
    'Sit a while. Tell me about the valley. I will tell you about how it used to be.']}
];
export const teacherById=id=>TEACHERS.find(t=>t.id===id);
// One memory per visit, in order, then it loops. Progress is saved so each conversation moves on.
export function nextMemory(id){
  const t=teacherById(id);if(!t)return null;
  const s=story();s.relations.teachers=s.relations.teachers||{};
  const n=s.relations.teachers[id]|0;s.relations.teachers[id]=n+1;saveStory();
  return t.lines[n%t.lines.length];
}
export const teacherVisits=id=>(story().relations.teachers?.[id])|0;
