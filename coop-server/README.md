# Sunpetal Valley co-op server

A private world for exactly two players. No lobby, no sign-up, no public list.
Cloudflare Worker + one Durable Object (SQLite storage, WebSocket Hibernation API).

## Deploy (once)

    npm i -D wrangler
    npx wrangler login                 # Joyce's Cloudflare account
    npx wrangler deploy                # prints https://sunpetal-coop.<account>.workers.dev
    npx wrangler secret put SETUP_KEY  # a long random password only Joyce knows

Then make the two players and their private keys (shown once, only hashes are stored):

    curl -X POST https://sunpetal-coop.<account>.workers.dev/setup \
      -H "Authorization: Bearer <SETUP_KEY>" -H "Content-Type: application/json" \
      -d '{"names":["Joyce","<friend>"]}'

Set `COOP_SERVER` in `coop.js` to `wss://sunpetal-coop.<account>.workers.dev/ws`.
Each player opens the game once with her own link: `https://joyceboone38-cyber.github.io/sunpetal-valley-meadow/?coop=<her key>`.
The key is kept on that device and removed from the address bar. `?coop=off` forgets it.

If a link leaks: POST /setup with `{"rotate":true}` makes new keys; the old links stop working at once.

## Local testing

    printf 'SETUP_KEY=dev-setup-key-only-for-local\n' > .dev.vars
    npx wrangler dev --port 8787 --local
    # game: index.html?coop=<key>&coopServer=ws://localhost:8787/ws

## Protocol (Phase 1)

Client → server: `{t:'hello',key}` first (within 5 s), then `{t:'state',s:{x,z,h,y,vx,vz,jh,sp,a,o,w}}` about 10 times a second while moving, once a second when still; `{t:'ping'}` every 25 s (answered without waking the object).
Server → client: `welcome` (you, friend, friend's last state, server time), `state` (stamped with the sender's player id), `join`, `leave`.
Close codes: 4001 no hello, 4002 unknown key, 4003 keys rotated, 4004 opened in another window.
