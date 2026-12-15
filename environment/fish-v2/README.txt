SUNPETAL VALLEY — FISHING ANIMATIONS V2
=====================================
40 textured animated fish GLBs + one shared shadow GLB + transparent shadow PNG.
The original V1 topology, positions, UVs and embedded textures are preserved.
Y up, fish mostly face -X, centered origin, dimensions in meters.

Fish clips (identical names on all 40 fish):
  Catch_Wriggle       1.25 s   one-shot, starts and ends neutral
  Catch_Display_Idle  2.00 s   subtle looping tail/body movement
Shadow clips:
  Shadow_Glide       2.40 s   loop; subtle sway and stretch in place
  Shadow_Nibble      0.65 s   one-shot
  Shadow_Bite        0.35 s   one-shot
The shadow is a two-triangle flat XZ plane with feathered alpha, unlit material.
Its base length is 1 m. Scale an EXTERNAL parent by shadow_length_m from the manifest.

INTEGRATION CONTRACT FOR CLAUDE
1. WAITING / APPROACH: only the shadow is visible, beneath the water. Translate the external
   shadow parent toward the bobber using the existing fishing state machine. Loop Shadow_Glide.
   No actual fish model above or below the surface is necessary for this mechanic.
2. NIBBLE / BITE: play shadow clips once; add ripples/bobber response using existing water FX.
   Keep full-color fish hidden. The shadow must remain anonymous; size can hint at the catch.
3. HOOKED: keep the shadow visible until the reveal. Preload the selected fish if convenient,
   but do not display it yet. If the catch fails, never reveal it; move shadow away/despawn.
4. REVEAL: on a confirmed catch, when the entire fish can be positioned above the water surface,
   hide the shadow and show the fish in the same update. Use external parent transforms for the
   lift/arc and attachment to the fishing line or hand socket. Add splash particles separately.
   Play Catch_Wriggle once, then transition to Catch_Display_Idle (loop) while displaying the catch.
5. END: hide/dispose caught fish when it enters inventory; only award the item once, using
   authoritative game logic. Reset/reuse the shadow for the next fishing encounter.

Do not bake visibility or world translation into the fish GLBs. Use independent external
parents for movement, orientation and scale: their internal nodes are animated. If using
Three.js GLTFLoader, create an AnimationMixer on gltf.scene, find named clips in gltf.animations,
set one-shots to LoopOnce and listen for completion; update mixers using delta seconds.
The water material may hide transparent objects below its surface. If so, use fish_shadow.png
as a mask in the water shader or a water-surface decal that visually reads as subsurface.
Do not place full-color fish at the surface as a workaround. Test from the gameplay camera.
In two-player co-op, synchronize catch state and timing through the existing authoritative
network layer, not through untrusted client inventory changes.

VALIDATION / LIMITATIONS
- All 40 GLBs parsed after export; original positions/indices unchanged, finite animation data,
  increasing key times, neutral endpoints, and sampled deformation triangle areas checked.
- Two morph targets plus animated local orientation, no skeletal rig. Tail/body motion is
  stylized; the eel and seahorse use distinct deformation profiles. Original V1 model anatomy
  and texture approximations are unchanged. Bluefin tuna retains its higher polygon count.
- The GIF is a software-rendered sample of four actual animated meshes; not an in-engine recording.
- Water compositing, player hand alignment, animation loading in the actual game, splash effects,
  and multiplayer synchronization still require integration and testing in the game.
