# Sunpetal Valley

This snapshot starts from the current forest-and-river build and uses the supplied Light Sea Fairy as the player avatar.

## Play locally

From the repository root, run `python3 -m http.server 3000 --directory dist` and open `http://localhost:3000/` in a WebGL-capable browser. Select **Homes Village** to explore the forest and market.

Use WASD or the arrow keys to move, Shift to burst, E to interact, and L to open Life. On touch devices, use the on-screen movement controls.

## Avatar

`dist/characters/LightFairy_Flight_V2.glb` contains the original rig and all 45 authored clips. The controller uses the idle, walk, run, and swim clips for movement and a casting clip for the existing cooking action. The flight clips are included in the model for future integration.
