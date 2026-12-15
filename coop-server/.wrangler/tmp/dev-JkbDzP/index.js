var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/index.js
var PROFILES = ["p1", "p2"];
var HELLO_TIMEOUT_MS = 5e3;
var MAX_MSG = 2048;
var MIN_STATE_GAP_MS = 40;
var SAVE_EVERY_MS = 15e3;
var src_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
    const cors = allowed.includes(origin) ? { "Access-Control-Allow-Origin": origin, "Vary": "Origin" } : {};
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...cors, "Access-Control-Allow-Methods": "GET,POST", "Access-Control-Allow-Headers": "Authorization,Content-Type" } });
    const world = env.WORLD.get(env.WORLD.idFromName("sunpetal-world"));
    if (url.pathname === "/ws") {
      if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket", { status: 426 });
      if (!allowed.includes(origin)) return new Response("Not allowed", { status: 403 });
      return world.fetch(request);
    }
    if (url.pathname === "/setup" && request.method === "POST") {
      const auth = request.headers.get("Authorization") || "";
      if (!env.SETUP_KEY || !await sameText(auth, "Bearer " + env.SETUP_KEY)) return new Response("Not allowed", { status: 403 });
      return world.fetch(request);
    }
    if (url.pathname === "/health") return new Response("ok", { headers: cors });
    return new Response("Not found", { status: 404 });
  }
};
var World = class {
  static {
    __name(this, "World");
  }
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.last = /* @__PURE__ */ new Map();
    this.lastRelay = /* @__PURE__ */ new Map();
    this.dirty = false;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}'));
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/setup") return this.setup(request);
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ pid: null, opened: Date.now() });
    await this.ensureAlarm(HELLO_TIMEOUT_MS);
    return new Response(null, { status: 101, webSocket: client });
  }
  async setup(request) {
    let body = {};
    try {
      body = await request.json();
    } catch {
    }
    const names = Array.isArray(body.names) ? body.names.slice(0, 2).map((n) => String(n).slice(0, 24)) : ["Player 1", "Player 2"];
    const existing = await this.ctx.storage.get("profiles");
    if (existing && !body.rotate) return json({ error: 'Already set up. Send {"rotate":true} to make new keys (the old links stop working).' }, 409);
    const profiles = {}, keys = {};
    for (const [i, pid] of PROFILES.entries()) {
      const key = randomKey();
      keys[pid] = key;
      profiles[pid] = { pid, name: names[i] || existing?.[pid]?.name || "Player " + (i + 1), hash: await sha256(key) };
    }
    await this.ctx.storage.put("profiles", profiles);
    for (const ws of this.ctx.getWebSockets()) try {
      ws.close(4003, "Keys changed");
    } catch {
    }
    return json({ ok: true, players: PROFILES.map((pid) => ({ pid, name: profiles[pid].name, key: keys[pid] })) });
  }
  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string" || raw.length > MAX_MSG) {
      ws.close(1009, "Too big");
      return;
    }
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      ws.close(1003, "Bad message");
      return;
    }
    const att = ws.deserializeAttachment() || {};
    if (!att.pid) {
      if (msg.t !== "hello" || typeof msg.key !== "string") {
        ws.close(4001, "Say hello first");
        return;
      }
      const pid2 = await this.who(msg.key);
      if (!pid2) {
        ws.close(4002, "Unknown key");
        return;
      }
      for (const other of this.ctx.getWebSockets()) {
        if (other === ws) continue;
        const a = other.deserializeAttachment();
        if (a?.pid === pid2) try {
          other.close(4004, "Opened somewhere else");
        } catch {
        }
      }
      ws.serializeAttachment({ pid: pid2, opened: att.opened, joined: Date.now() });
      const profiles = await this.ctx.storage.get("profiles");
      const saved = await this.ctx.storage.get("last") || {};
      const friendPid = PROFILES.find((p) => p !== pid2);
      const friendOnline = this.online(friendPid);
      ws.send(JSON.stringify({
        t: "welcome",
        you: { pid: pid2, name: profiles[pid2].name, last: saved[pid2] || null },
        friend: { pid: friendPid, name: profiles[friendPid].name, online: friendOnline, state: friendOnline ? this.last.get(friendPid) || saved[friendPid] || null : null },
        server: Date.now()
      }));
      this.broadcast(pid2, { t: "join", pid: pid2, name: profiles[pid2].name });
      return;
    }
    const pid = att.pid;
    if (msg.t === "state") {
      const s = cleanState(msg.s);
      if (!s) return;
      const now = Date.now();
      this.last.set(pid, s);
      this.dirty = true;
      ws.serializeAttachment({ ...att, s });
      if (now - (this.lastRelay.get(pid) || 0) < MIN_STATE_GAP_MS) return;
      this.lastRelay.set(pid, now);
      this.broadcast(pid, { t: "state", pid, s, at: now });
      await this.ensureAlarm(SAVE_EVERY_MS);
      return;
    }
  }
  async webSocketClose(ws, code) {
    const att = ws.deserializeAttachment() || {};
    if (!att.pid) return;
    if (this.online(att.pid, ws)) return;
    if (att.s) {
      this.last.set(att.pid, att.s);
      this.dirty = true;
    }
    await this.save();
    this.broadcast(att.pid, { t: "leave", pid: att.pid });
  }
  async webSocketError(ws) {
    return this.webSocketClose(ws, 1011);
  }
  async alarm() {
    const now = Date.now();
    let waiting = false;
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment() || {};
      if (!a.pid) {
        if (now - (a.opened || 0) >= HELLO_TIMEOUT_MS - 250) {
          try {
            ws.close(4001, "Say hello first");
          } catch {
          }
        } else waiting = true;
      }
      if (a.pid && a.s && !this.last.has(a.pid)) this.last.set(a.pid, a.s);
    }
    await this.save();
    if (waiting) await this.ctx.storage.setAlarm(now + 1e3);
    else if (this.ctx.getWebSockets().some((ws) => ws.deserializeAttachment()?.pid)) await this.ensureAlarm(SAVE_EVERY_MS);
  }
  // ---- helpers ----
  async who(key) {
    const profiles = await this.ctx.storage.get("profiles");
    if (!profiles) return null;
    const h = await sha256(key);
    for (const pid of PROFILES) if (profiles[pid] && await sameText(h, profiles[pid].hash)) return pid;
    return null;
  }
  online(pid, except = null) {
    return this.ctx.getWebSockets().some((ws) => ws !== except && ws.deserializeAttachment()?.pid === pid && ws.readyState === 1);
  }
  broadcast(fromPid, msg) {
    const text = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (!a?.pid || a.pid === fromPid) continue;
      try {
        ws.send(text);
      } catch {
      }
    }
  }
  async save() {
    if (!this.dirty) return;
    this.dirty = false;
    const saved = await this.ctx.storage.get("last") || {};
    for (const [pid, s] of this.last) saved[pid] = { ...s, savedAt: Date.now() };
    await this.ctx.storage.put("last", saved);
  }
  // make sure an alarm rings within ms (an earlier one is kept)
  async ensureAlarm(ms) {
    const at = await this.ctx.storage.getAlarm(), want = Date.now() + ms;
    if (!at || at > want) await this.ctx.storage.setAlarm(want);
  }
};
var SPACES = /* @__PURE__ */ new Set(["outdoor", "cottage", "farm", "boutique"]);
var NAME = /^[A-Za-z0-9 _.\-]{1,48}$/;
function cleanState(s) {
  if (!s || typeof s !== "object") return null;
  const n = /* @__PURE__ */ __name((v, lim) => Number.isFinite(v) && Math.abs(v) <= lim ? Math.round(v * 1e3) / 1e3 : null, "n");
  const x = n(s.x, 2e3), z = n(s.z, 2e3), h = n(s.h, 100);
  if (x === null || z === null || h === null) return null;
  return {
    x,
    z,
    h,
    y: n(s.y, 500) ?? 0,
    vx: n(s.vx, 60) ?? 0,
    vz: n(s.vz, 60) ?? 0,
    jh: n(s.jh, 20) ?? 0,
    sp: SPACES.has(s.sp) ? s.sp : "outdoor",
    a: typeof s.a === "string" && NAME.test(s.a) ? s.a : "Idle",
    o: typeof s.o === "string" && NAME.test(s.o) ? s.o : "",
    w: s.w === true
  };
}
__name(cleanState, "cleanState");
function randomKey() {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(randomKey, "randomKey");
async function sha256(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(sha256, "sha256");
async function sameText(a, b) {
  const [ha, hb] = await Promise.all([sha256(String(a)), sha256(String(b))]);
  let diff = 0;
  for (let i = 0; i < ha.length; i++) diff |= ha.charCodeAt(i) ^ hb.charCodeAt(i);
  return diff === 0;
}
__name(sameText, "sameText");
var json = /* @__PURE__ */ __name((o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } }), "json");

// ../../coopdev/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../coopdev/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-RWghCi/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// ../../coopdev/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-RWghCi/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  World,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
