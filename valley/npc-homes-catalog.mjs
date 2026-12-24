// The approved resident houses are reusable exterior designs, not movable NPC
// residences. This catalog never points to the live locked building instances.
// Geometry is placed at its native size on a dedicated personal construction lot.
import {NPC_HOMES} from './npc-homes-data.mjs';

export const npcHomeAssets=NPC_HOMES.map(home=>({
 id:'npchome_'+home.id,
 label:home.name,
 category:'homes',
 zones:['home-lot'],
 homePrefab:true,
 npcHomeId:home.id,
 resident:home.resident,
 nativeRegion:home.region,
 footprintWidth:home.width,
 footprintDepth:home.depth,
 floors:home.floors,
 url:home.exterior,
 thumb:'./npc-homes-thumbs/'+home.id+'.webp',
 defaultScale:1
}));
