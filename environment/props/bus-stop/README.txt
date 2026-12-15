SUNPETAL BUS STOP • V1

Sunpetal_Bus_Stop.blend — editable Blender 4.3 scene. Timber shelter, roof,
bench, notice/lantern grouping, planters, and sunflower sign are separate.
Sunpetal_Bus_Stop.glb — static self-contained mesh for placement.
Placement_Markers.json — point names and glTF/Three.js coordinates.
Validation.json — Blender clean reimport and geometry counts.
The JPGs are renders of this model, not separate concept art.

HANDOFF
Import the GLB as its own prop. Blender uses Z up; the GLB uses Y up.
The origin is at ground level at the center of the shelter slab. In its
imported glTF orientation the opening faces +Z. Real scale, meters.
Mesh groups are named so the sunflower sign and bench can be found
separately. Keep vertex colors enabled if replacing any materials.
Add simple colliders for the back/side panels and posts; keep the front
opening and approach clear. Use the named empties or companion JSON for
interaction placement. Arrival, map destinations, bench sitting behavior
and transport logic are not included. Not deployed or tested in Sunpetal.
