// main.js — LOWTIDE POST: an open-world courier game where your own
// deliveries flood the world you have to cross. WASD move, E deliver,
// F recover a lost letter, V swap vehicle (foot/bicycle/cart/punt),
// M map, N night, Q mute, 1/2 answer the sandbag choice each
// delivery forces on you. Walk over tide shards before they drown.
import { LANDMARKS, PARCELS, VEHICLES, WORLD_W, WORLD_H, landmark, scatter } from "./world.js";
import { Tide, SANDBAG_COST } from "./tide.js";
import { LOST_LETTERS, TIDE_SHARDS, LETTER_PAY, SHARD_PAY, STORM_SECONDS, stormDue } from "./quests.js";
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
  npcs: [], scatterItems: scatter(), time: 0, night: false, dusk: false,
  moving: false, banner: null, bannerUntil: 0, showMap: false,
  stamps: new Set(),          // districts you have delivered into (6 to collect)
  letters: new Set(),         // lost letters recovered (12 hidden at landmarks)
  shards: new Set(),          // tide shards rescued before the water took them (24)
  stormUntil: 0,              // rain squall after every eighth delivery
  choice: null,               // road name awaiting a sandbag decision, or null
  surge: 0, surgeX: 21, surgeY: 20,   // tide-surge ring after a delivery
  cam: { ox: W / 2, oy: 60, zoom: 1.12 },
  get parcel() { return PARCELS[this.parcelIdx] || null; },
  get targetId() { return this.parcel ? this.parcel.to : null; },
};
const HUES = ["#5d8a7a", "#a0522d", "#455a64", "#7a4a7e", "#2d6a4f", "#8a6d3b"];
for (let i = 0; i < 36; i++) {
  const l = LANDMARKS[i % LANDMARKS.length];
  state.npcs.push({ x: l.x + (i % 5) - 2, y: l.y + ((i * 3) % 5) - 2, hue: HUES[i % 6], phase: i * 1.7, tx: l.x, ty: l.y });
}

const keys = {};
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (k === "v") cycleVehicle();
  if (k === "m") state.showMap = !state.showMap;
  if (k === "n") state.night = !state.night;
  if (k === "q") toggleMute();
  if (k === "e") tryDeliver();
  if (k === "f") tryLetter();
  if (k === "1") answerChoice(true);
  if (k === "2") answerChoice(false);
});
addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener("click", () => tryDeliver());

function cycleVehicle() {
  const i = VEHICLES.findIndex((v) => v.id === state.vehicle);
  state.vehicle = VEHICLES[(i + 1) % VEHICLES.length].id;
  sfx.bell();
}

// the sandbag decision: pay to hold the threatened road, or let it drown
function answerChoice(pay) {
  if (!state.choice) return;
  const road = state.choice;
  state.choice = null;
  if (pay && state.coins >= SANDBAG_COST) {
    state.coins -= SANDBAG_COST;
    state.tide.sandbag(road);
    sfx.bell();
    state.banner = `🧱 ${road} sandbagged — dry for 2 more deliveries`;
  } else {
    state.banner = pay ? `Not enough coins — ${road} will drown` : `🌊 ${road} left to the tide`;
  }
  state.bannerUntil = state.time + 3;
}

// recover a lost letter hidden at a landmark: one line of the vale
function tryLetter() {
  const letter = LOST_LETTERS.find((l) => !state.letters.has(l.id)
    && Math.hypot(state.player.x - l.x, state.player.y - l.y) < 2.8);
  if (!letter) {
    state.banner = "✉ No lost letter here — gold envelopes mark the twelve";
    state.bannerUntil = state.time + 2.2; return;
  }
  state.letters.add(letter.id);
  state.coins += LETTER_PAY;
  sfx.bell();
  state.banner = `✉ ${letter.title} (${state.letters.size}/12) — “${letter.line}”`;
  state.bannerUntil = state.time + 5;
}

function tryDeliver() {
  const p = state.parcel; if (!p) return;
  const to = landmark(p.to);
  if (Math.hypot(state.player.x - to.x, state.player.y - to.y) > 2.6) {
    state.banner = `→ ${to.name} is that way — follow the gold ▼`;
    state.bannerUntil = state.time + 2.2; return;
  }
  state.coins += p.pay;
  state.stamps.add(to.district);
  const before = state.tide.drownedRoutes().length;
  const level = state.tide.deliver();               // THE RULE fires here
  const newly = state.tide.drownedRoutes().length - before;
  state.parcelIdx += 1;
  if (stormDue(state.tide.delivered)) state.stormUntil = state.time + STORM_SECONDS;
  state.surge = 1; state.surgeX = to.x; state.surgeY = to.y;
  sfx.deliver(); setTimeout(() => sfx.tideRise(), 250);
  state.banner = newly > 0
    ? `📬 DELIVERED! TIDE +0.19m → ${level.toFixed(2)}m · ${newly} ROAD${newly > 1 ? "S" : ""} DROWNED 🌊`
    : `📬 DELIVERED! TIDE +0.19m → ${level.toFixed(2)}m 🌊`;
  state.bannerUntil = state.time + 3.4;
  // the next parcel threatens a road: force the sandbag choice
  const threatened = state.tide.forecastNext();
  state.choice = threatened.length && state.parcel ? threatened[0] : null;
  if (!state.parcel) {
    sfx.win(); state.choice = null;
    state.banner = `🏆 ALL 36 PARCELS DELIVERED · ${state.stamps.size}/6 STAMPS — YOU DROWNED THE VALE`;
    state.bannerUntil = state.time + 8;
  }
}

function step(dt) {
  state.time += dt;
  if (state.surge > 0) state.surge = Math.max(0, state.surge - dt * 0.55);
  const veh = VEHICLES.find((v) => v.id === state.vehicle);
  let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  let dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  // screen axes → iso world axes
  const wx = dx + dy, wy = dy - dx;
  const len = Math.hypot(wx, wy) || 1;
  state.moving = !!(dx || dy);
  if (state.moving) {
    // storm headwind: bicycle and cart labour, the punt rides it out
    const storm = state.time < state.stormUntil;
    const speed = veh.speed * (storm && veh.id !== "punt" ? 0.62 : 1);
    const nx = state.player.x + (wx / len) * speed * dt;
    const ny = state.player.y + (wy / len) * speed * dt;
    const depth = state.tide.depthAt(nx, ny);
    if (depth <= veh.water) { state.player.x = nx; state.player.y = ny; if (depth > 0.1 && Math.random() < 0.1) sfx.splash(); }
    else if (Math.random() < 0.05) { sfx.blocked(); state.banner = `🌊 Too deep for the ${veh.name} — press V for the punt`; state.bannerUntil = state.time + 2; }
    state.player.x = Math.max(1, Math.min(WORLD_W - 1, state.player.x));
    state.player.y = Math.max(1, Math.min(WORLD_H - 1, state.player.y));
  }
  // tide shards: rescue one by crossing it dry; once the water is
  // over a shard it is gone for good — your deliveries set the clock
  for (const s of TIDE_SHARDS) {
    if (state.shards.has(s.id) || state.tide.depthAt(s.x, s.y) > 0.12) continue;
    if (Math.hypot(state.player.x - s.x, state.player.y - s.y) < 1.1) {
      state.shards.add(s.id); state.coins += SHARD_PAY; sfx.bell();
      state.banner = `◆ Tide shard rescued (${state.shards.size}/24) — the next parcel drowns more`;
      state.bannerUntil = state.time + 2.6;
    }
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
  if (name === "cover") {           // town, flood channels and the sandbag
    for (let i = 0; i < 12; i++) state.tide.deliver();  // choice in one frame
    state.parcelIdx = 12; state.coins = 164; state.vehicle = "cart";
    state.letters = new Set([0, 1, 2, 3, 4, 5, 6]); state.shards = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    state.stamps = new Set(["Harbour Flats", "Millrace", "South Shore", "Bell Hill", "Gullspit"]);
    state.player = { x: 25.4, y: 22.6 }; state.moving = true; state.time = 2.4;
    state.surge = 0.62; state.surgeX = 24; state.surgeY = 10;
    state.banner = "📬 DELIVERED! TIDE +0.19m → 2.43m · LOW ROAD HOME DROWNED 🌊";
    state.bannerUntil = 99;
    const threatened = state.tide.forecastNext();
    state.choice = threatened.length ? threatened[0] : "Eelgrass Slipway";
    state.cam.zoom = 1.42; state.camShift = [-215, 6]; // courier big, foreground left
  } else if (name === "map") {      // the parchment chart, roads going red
    for (let i = 0; i < 14; i++) state.tide.deliver();
    state.parcelIdx = 14; state.coins = 198; state.showMap = true; state.time = 1;
    state.letters = new Set([0, 1, 2, 3, 4, 5, 6, 7]); state.shards = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
    state.stamps = new Set(["Harbour Flats", "Millrace", "South Shore", "Bell Hill"]);
    state.tide.sandbag("Foundry Causeway");
    state.player = { x: 24, y: 17 };
  } else if (name === "punt") {     // dusk crossing: the punt is the road now
    for (let i = 0; i < 20; i++) state.tide.deliver();
    state.parcelIdx = 20; state.coins = 286; state.vehicle = "punt"; state.dusk = true;
    state.letters = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); state.shards = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]);
    state.stamps = new Set(["Harbour Flats", "Millrace", "South Shore", "Bell Hill", "East Terraces", "Gullspit"]);
    state.player = { x: 18.5, y: 29.5 }; state.moving = true; state.time = 3.1;
    state.banner = "⛵ 20 OF 30 ROADS DROWNED — THE PUNT IS THE ROAD NOW";
    state.bannerUntil = 99; state.cam.zoom = 1.5; state.camShift = [-190, 40]; // punt close-up
  } else if (name === "night") {    // bell hill by lamplight, vale below water
    for (let i = 0; i < 25; i++) state.tide.deliver();
    state.parcelIdx = 25; state.coins = 352; state.vehicle = "bike"; state.night = true;
    state.stormUntil = 99; // the eighth-delivery squall, by lamplight
    state.letters = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); state.shards = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);
    state.stamps = new Set(["Harbour Flats", "Millrace", "South Shore", "Bell Hill", "East Terraces", "Gullspit"]);
    state.player = { x: 34.5, y: 11.5 }; state.moving = true; state.time = 4.2;
    state.banner = "🔔 HIGH ROAD HOME — STILL DRY AT 4.90m";
    state.bannerUntil = 99; state.cam.zoom = 1.46; state.camShift = [120, 40]; // bicycle close-up
  }
  // snap camera near the courier for the still, horizon kept in frame,
  // courier offset into the foreground instead of under the banner
  const [shiftX, shiftY] = state.camShift || [0, 0];
  state.cam.ox = W / 2 + shiftX - (state.player.x - state.player.y) * 17 * state.cam.zoom;
  state.cam.oy = H / 2 + 152 + shiftY - (state.player.x + state.player.y) * 8.5 * state.cam.zoom;
}

if (shot) { document.getElementById("hint").style.display = "none"; setupShot(shot); frame(); }
else {
  let last = performance.now();
  const loop = (now) => { step(Math.min(0.05, (now - last) / 1000)); last = now; frame(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
