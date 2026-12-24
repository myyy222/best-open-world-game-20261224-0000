// main.js — LOWTIDE POST: an open-world courier game where your own
// deliveries flood the world you have to cross. WASD move, E deliver,
// V swap vehicle (foot/bicycle/cart/punt), M map, N night, Q mute.
import { LANDMARKS, PARCELS, VEHICLES, WORLD_W, WORLD_H, landmark, scatter } from "./world.js";
import { Tide } from "./tide.js";
import { drawWorld } from "./render.js";
import { drawHud, drawFullMap } from "./hud.js";
import { sfx, toggleMute } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

const state = {
  tide: new Tide(),
  player: { x: 21, y: 22.5 },
  vehicle: "cart", carrying: true, coins: 0, parcelIdx: 0,
  npcs: [], scatterItems: scatter(), time: 0, night: false,
  moving: false, banner: null, bannerUntil: 0, showMap: false,
  cam: { ox: W / 2, oy: 60, zoom: 1.12 },
  get parcel() { return PARCELS[this.parcelIdx] || null; },
  get targetId() { return this.parcel ? this.parcel.to : null; },
};
const HUES = ["#5d8a7a", "#a0522d", "#455a64", "#7a4a7e", "#2d6a4f", "#8a6d3b"];
for (let i = 0; i < 20; i++) {
  const l = LANDMARKS[i % LANDMARKS.length];
  state.npcs.push({ x: l.x + (i % 5) - 2, y: l.y + ((i * 3) % 5) - 2, hue: HUES[i % 6], phase: i * 1.7, tx: l.x, ty: l.y });
}

const keys = {};
addEventListener("keydown", (e) => {
  keys[e.key.toLowerCase()] = true;
  if (e.key.toLowerCase() === "v") cycleVehicle();
  if (e.key.toLowerCase() === "m") state.showMap = !state.showMap;
  if (e.key.toLowerCase() === "n") state.night = !state.night;
  if (e.key.toLowerCase() === "q") toggleMute();
  if (e.key.toLowerCase() === "e") tryDeliver();
});
addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener("click", () => tryDeliver());

function cycleVehicle() {
  const i = VEHICLES.findIndex((v) => v.id === state.vehicle);
  state.vehicle = VEHICLES[(i + 1) % VEHICLES.length].id;
  sfx.bell();
}

function tryDeliver() {
  const p = state.parcel; if (!p) return;
  const to = landmark(p.to);
  if (Math.hypot(state.player.x - to.x, state.player.y - to.y) > 2.6) {
    state.banner = `→ ${to.name} is that way — follow the gold ▼`;
    state.bannerUntil = state.time + 2.2; return;
  }
  state.coins += p.pay;
  const before = state.tide.drownedRoutes().length;
  const level = state.tide.deliver();               // THE RULE fires here
  const newly = state.tide.drownedRoutes().length - before;
  state.parcelIdx += 1;
  sfx.deliver(); setTimeout(() => sfx.tideRise(), 250);
  state.banner = newly > 0
    ? `📬 DELIVERED! TIDE +0.28m → ${level.toFixed(2)}m · ${newly} ROAD${newly > 1 ? "S" : ""} DROWNED 🌊`
    : `📬 DELIVERED! TIDE +0.28m → ${level.toFixed(2)}m 🌊`;
  state.bannerUntil = state.time + 3.4;
  if (!state.parcel) { sfx.win(); state.banner = "🏆 ALL 24 PARCELS DELIVERED — YOU DROWNED THE VALE"; state.bannerUntil = state.time + 8; }
}

function step(dt) {
  state.time += dt;
  const veh = VEHICLES.find((v) => v.id === state.vehicle);
  let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  let dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  // screen axes → iso world axes
  const wx = dx + dy, wy = dy - dx;
  const len = Math.hypot(wx, wy) || 1;
  state.moving = !!(dx || dy);
  if (state.moving) {
    const nx = state.player.x + (wx / len) * veh.speed * dt;
    const ny = state.player.y + (wy / len) * veh.speed * dt;
    const depth = state.tide.depthAt(nx, ny);
    if (depth <= veh.water) { state.player.x = nx; state.player.y = ny; if (depth > 0.1 && Math.random() < 0.1) sfx.splash(); }
    else if (Math.random() < 0.05) { sfx.blocked(); state.banner = `🌊 Too deep for the ${veh.name} — press V for the punt`; state.bannerUntil = state.time + 2; }
    state.player.x = Math.max(1, Math.min(WORLD_W - 1, state.player.x));
    state.player.y = Math.max(1, Math.min(WORLD_H - 1, state.player.y));
  }
  for (const n of state.npcs) { // villagers wander between landmarks, fleeing floods
    if (Math.hypot(n.tx - n.x, n.ty - n.y) < 0.4 || state.tide.isFlooded(n.x, n.y)) {
      const dry = LANDMARKS.filter((l) => !state.tide.isFlooded(l.x, l.y));
      const l = dry[(Math.random() * dry.length) | 0] || LANDMARKS[2];
      n.tx = l.x + Math.random() * 4 - 2; n.ty = l.y + Math.random() * 4 - 2;
    }
    const d = Math.hypot(n.tx - n.x, n.ty - n.y) || 1;
    n.x += ((n.tx - n.x) / d) * dt * 0.9; n.y += ((n.ty - n.y) / d) * dt * 0.9;
  }
  // camera follows courier, clamped so the vale fills the frame
  const targetOx = W / 2 - (state.player.x - state.player.y) * 17 * state.cam.zoom;
  const targetOy = H / 2 - (state.player.x + state.player.y) * 8.5 * state.cam.zoom;
  state.cam.ox += (targetOx - state.cam.ox) * Math.min(1, dt * 4);
  state.cam.oy += (targetOy - state.cam.oy) * Math.min(1, dt * 4);
  if (state.banner && state.time > state.bannerUntil) state.banner = null;
}

function frame() {
  if (state.showMap) { drawFullMap(ctx, W, H, state); return; }
  drawWorld(ctx, W, H, state);
  drawHud(ctx, W, H, state);
}

// ---- deterministic screenshot scenes (real renders of this same code) ----
function setupShot(name) {
  if (name === "cover") {           // the delivery that drowns the low road home
    for (let i = 0; i < 6; i++) state.tide.deliver();
    state.parcelIdx = 6; state.coins = 96; state.vehicle = "cart";
    state.player = { x: 20.2, y: 19.4 }; state.moving = true; state.time = 2.4;
    state.banner = "📬 DELIVERED! TIDE +0.28m → 1.83m · LOW ROAD HOME DROWNED 🌊";
    state.bannerUntil = 99; state.cam.zoom = 1.5;
  } else if (name === "map") {
    for (let i = 0; i < 9; i++) state.tide.deliver();
    state.parcelIdx = 9; state.coins = 141; state.showMap = true; state.time = 1;
  } else if (name === "punt") {     // high-water crossing by boat at dusk
    for (let i = 0; i < 13; i++) state.tide.deliver();
    state.parcelIdx = 13; state.coins = 228; state.vehicle = "punt";
    state.player = { x: 16, y: 24 }; state.moving = true; state.time = 3.1;
    state.banner = "⛵ LOW ROADS GONE — THE PUNT IS THE ROAD NOW";
    state.bannerUntil = 99; state.cam.zoom = 1.5;
  } else if (name === "night") {    // bell hill, lamps lit, vale below water
    for (let i = 0; i < 16; i++) state.tide.deliver();
    state.parcelIdx = 16; state.coins = 312; state.vehicle = "bike"; state.night = true;
    state.player = { x: 34.5, y: 10.5 }; state.moving = true; state.time = 4.2;
    state.banner = "🔔 HIGH ROAD HOME — STILL DRY AT 4.63m";
    state.bannerUntil = 99; state.cam.zoom = 1.5;
  }
  // snap camera onto courier for the still
  state.cam.ox = W / 2 - (state.player.x - state.player.y) * 17 * state.cam.zoom;
  state.cam.oy = H / 2 + 150 - (state.player.x + state.player.y) * 8.5 * state.cam.zoom;
}

if (shot) { setupShot(shot); frame(); }
else {
  let last = performance.now();
  const loop = (now) => { step(Math.min(0.05, (now - last) / 1000)); last = now; frame(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
