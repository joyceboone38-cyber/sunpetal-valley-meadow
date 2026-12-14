// The map is being redesigned. While OLD_LAYOUT is false the old layout does not load: no buildings, gate, fences,
// paths, plaza tiles, lanterns, decor, farm field, trees and nature, or sea. What stays is the bare ground, the sky,
// the player, the cottage and boutique rooms, and the story pieces (the Everlasting Bloom, NPCs and teachers).
// Add ?oldmap to the game address to see the old layout again for reference. Nothing was deleted.
export const OLD_LAYOUT=typeof location!=='undefined'&&/[?&]oldmap\b/.test(location.search);
