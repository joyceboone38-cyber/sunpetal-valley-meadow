# Story work still to do

Done since the first handoff: level system and the level 10 mermaid lock (story/levels.js), the Everlasting Bloom tree and its stages (story/bloom.js),
the evening event and golden seed, out-of-order quest progress, and two-player co-op by pairing code (story/coop.js).

- Arrival cutscene (spec section 5): camera reveal of the village entrance, cottages, shops, paths, plants, creatures and the dormant Everlasting Bloom. Needs: temporary control lock, skip button, restore controls and camera settings, no multiplayer sync dependence, plays once after character creation, replayable. Play it between character creation and the first caretaker talk.
- Dark Fairy, Light Witch and Dark Witch options in character creation (blocked on models).
- Real models for the caretaker, shopkeepers, the garden visitor and the golden seed (all stand-ins now). Swap in story-config.js.
- Co-op limits: pairing uses a free public STUN server, so a few networks (some phone carriers, strict office Wi-Fi) cannot connect directly. Two players only. If that bites, add a small relay later; the message protocol in coop.js does not change.
- Tune: xp curve, the level that wakes each tree stage (story-config.js), gift sizes, pack furniture prices.
