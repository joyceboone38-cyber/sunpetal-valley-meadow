# Sunpetal Valley — six biome cookouts (integration candidate V1)

Base: the live `gh-pages-build` snapshot, commit `09591e41adf5fb5d799da1d111b041edac42ef98` (centered contextual interaction button). The existing plaza Sunflower Hearth and the cooking system remain intact.

## What is included
- Six exact approved optimized GLBs: Meadow V1, Forest V2, Coast V1, Marsh V1, Lakeside V3, Snow V1. Their gzip transport is lossless; runtime-test-results.json confirms SHA-256 matches the originals.
- The six ground pads are in map-local metres (world frame -20,+2): meadow (13,92), forest (-176,165), coast (24,263), marsh (-7,175), lakeside (-40,178), winter plateau (-221,-20).
- The valley map shows orange cookout markers, alongside the existing blue bus stops.
- Models load within 46 m, release past 71 m or indoors. This avoids loading every site on startup. Total compressed transfer about 14.6 MB across all six; 1.64–4.99 MB per site.
- Exact exported colliders, cook and seat anchors. Coast apron and marsh ramp/deck heights are applied to player floor; marsh deck perimeter has guards and an open ramp.
- Interact near the stove or tap its mesh bounds within 12 m to walk through a bounded local path and open the existing cooking UI. Cooking camera, stove pose, steam, burner, oven, canopy cutaway and dish pop use the selected site.
- Sit via the contextual action at bench approach anchors. The local avatar uses the existing cross-leg pose for skirts and chair pose for trousers/shorts if the clip is available; it aligns the hip with the seat. Use movement or the action button to stand. The actual avatar placement needs visual validation for each outfit.
- Existing peer messages advertise station/seat reservations and cooking method; another client on this update can display the partner's burner and reject a known occupied spot. Simultaneous seating conflicts release the guest's seat. This is best-effort reservation, not a server-authoritative lock. Partner avatar still uses the existing idle NPC model, not a synchronized sitting/cooking animation. WebRTC has not been tested between two real clients.
- Existing authored lanterns in forest, marsh, lakeside and snow get nighttime point lights. Meadow/coast don't have authored separate lantern meshes. The game supplies day/night lighting.
- Existing source asset packs and the old live branch are preserved.

## Actual validation
See `runtime-test-results.json`: all six files loaded through the repository's Three.js and GLTFLoader using Node, real gzip and GLB geometry, decoded PNG dimensions (no GPU texture upload), real animation mixer. All six stove routes and all 24 seat approaches passed from a front entry; oven/grill hinge opened and closed; burner animated; remote burner state, canopy cutaway, collider, and cleanup checked. Terrain footprint verified dry. JS syntax checked. Chromium executable was missing in this environment, so complete WebGL, FPS, real-avatar and live two-player tests remain pending.

## Required live acceptance checklist before deploying
1. Open Valley map, confirm six orange markers, walk or take bus to each cookout. Check land alignment, natural foliage clearances and especially the winter festival scenery.
2. Walk around all sides of each cookout; check stove and furniture collisions; marsh ramp and coastal step. Ride scooter around sites.
3. Tap the cook station or use centered action button. Test pan, kettle/pot, oven/grill, serving, and exit; confirm original plaza hearth still works.
4. Try all four seats per site with skirt and trouser outfits; confirm hip fit and stand-up movement; compare floor positions against avatar feet.
5. Turn on night mode; check the actual lanterns.
6. Invite second player; verify different seats, occupancy conflict handling, remote fire, both personal inventories, no save regression.
7. Check iPhone performance and streaming/unloading, including alternating between marsh/lakeside. Browser must support DecompressionStream.

The full hosted game was not deployed or tested here. Review and merge only once the live branch's ongoing changes are reconciled and this checklist is passed.

## Release reconciliation
Reconciled with live commit c680a2ed3b2118f19c02b1676d8fa5a90a444b3b (new compact interaction button); kept its CSS and prompt renderer. Added Cook, Sit, and Stand up prompt presentation. Re-ran all six asset/runtime tests and JS syntax checks; tested the actual co-op message handlers with two in-process clients for all six sites, including claim/release and malformed IDs. This is not a real WebRTC transport or a visual avatar test. User approved moving forward; deployment retains a rollback reference to the prior live commit. 
