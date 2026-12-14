# Player Home V6 interior: how to build it so the game can use it

Export one file: `Player_Home_Interior.glb`. Replace the stand-in at `environment/player-home/interior/Player_Home_Interior.glb`.
No code changes are needed. The game reads everything from object names.

## Size, origin and axes

- Use metres, scale 1, and Y up. This is Blender's default glTF export with "+Y Up" on.
- The origin (0, 0, 0) is the centre of the ground floor, at floor level.
- The front door is toward +Z in glTF, which is -Y in Blender. The camera looks in from the front, above the door side.
- V6 is 6 m wide (X) by 5 m deep (Z) outside, so the inside is about 5.6 m by 4.6 m. The stand-in uses X -2.8 to 2.8 and Z -2.3 to 2.3.
- The upstairs floor in the stand-in is at 2.5 m.
- The front door sits at X -0.8, the same as V6's outside door.

## Required objects

| Name | Type | What it does |
|---|---|---|
| `ROOM_<Name>` | box mesh | A walkable room. The box's bottom is the floor height. Its X and Z footprint is where she can walk. Use one per room, for example `ROOM_Bedroom`. |
| `ROOM_<Name>__<cost>` | box mesh | Same, but locked until she pays that many shells. Example: `ROOM_Upstairs__800`. This is how rooms unlock over time. |
| `SPAWN` | empty | Where she appears after walking in the front door. |
| `EXIT` | empty | Just inside the front door. Standing here shows "Go outside". |

## Optional objects

| Name | Type | What it does |
|---|---|---|
| `STAIRS` | box mesh | The footprint of the staircase. It counts as walkable, and its height is ignored. |
| `STAIRS_BOTTOM` / `STAIRS_TOP` | empties | The foot of the stairs, and the top step, at the upstairs floor height. She rises smoothly between them. If the room at the top is locked, the stairs are locked too, and standing at the foot shows "Unlock". |
| `COL_<anything>` | box mesh | Something she can't walk through, like a bed, a kitchen island or a stairwell railing. Its floor is set by the box's bottom height. |
| `STATION_Bed` | empty | The middle of the bed. Standing near it shows "Sleep", which saves the game. |
| `STATION_Wardrobe` | empty | Where the game puts the wardrobe mirror (dress up). The empty's +Z (Blender -Y) faces into the room. |
| `STATION_Kitchen` | empty | Where the game puts the kitchen station (cooking). Same facing rule. |
| `LEVEL_1` | empty, as a parent | Parent everything upstairs (floor, walls, decor) to this. It's hidden while she is downstairs so the camera can see the ground floor. |
| `FADE_<anything>` | mesh | Walls facing the camera, like the front wall. They're hidden while she's inside. |

All `ROOM_`, `STAIRS` and `COL_` boxes are hidden in the game, so any material on them is fine.

## Tips

- Keep floors flat. Doorways between rooms don't need sills or steps.
- Let the `STAIRS` box reach about 0.3 m onto the upstairs landing. That way she steps off the stairs straight onto the floor.
- Don't put a `COL_` box over the spot where the stairs meet the landing. The game adds about 0.3 m of space around `COL_` boxes.
- For phone memory, keep textures at 1024 px or smaller and the whole interior under 100,000 triangles if you can.
- The stand-in's Blender file follows this contract exactly, so it's a working example to copy.
