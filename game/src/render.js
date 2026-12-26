// render.js — the drowned vale in isometric pseudo-3D: a horizon of
// hills and open sea, extruded landmarks with pitched roofs and long
// shadows, stone causeways, foam-edged floodwater, one big courier.
import { WORLD_W, WORLD_H, LANDMARKS, ROUTES, elevationAt, landmark } from "./world.js";
import { LOST_LETTERS, TIDE_SHARDS } from "./quests.js";

const TW = 34, TH = 17, ZH = 13; // tile w/h, height scale
export function project(cam, x, y, z = 0) {
  return [cam.ox + (x - y) * TW / 2 * cam.zoom, cam.oy + (x + y) * TH / 2 * cam.zoom - z * ZH * cam.zoom];
}
function poly(ctx, pts, fill) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * f), g = Math.min(255, ((n >> 8) & 255) * f), b = Math.min(255, (n & 255) * f);
  return `rgb(${r|0},${g|0},${b|0})`;
}
// stable per-tile variation so terrain reads as land, not a checkerboard
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }

// horizon: gradient sky, sun/moon, drifting clouds, gulls, far hills, open sea
function drawHorizon(ctx, W, H, state) {
  const { time, night, dusk } = state;
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  if (night) { sky.addColorStop(0, "#0b1626"); sky.addColorStop(0.7, "#1d3350"); sky.addColorStop(1, "#33506e"); }
  else if (dusk) { sky.addColorStop(0, "#3d4a7a"); sky.addColorStop(0.55, "#c96f4a"); sky.addColorStop(1, "#f2a65a"); }
  else { sky.addColorStop(0, "#7ec8e3"); sky.addColorStop(0.55, "#bfe3ea"); sky.addColorStop(1, "#f7d9a0"); }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  if (night) { // stars
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 90; i++) ctx.fillRect(hash(i, 3) * W, hash(i, 7) * H * 0.34, 2, 2);
  }
  const sx = W * 0.84, sy = H * 0.15;
  ctx.beginPath(); ctx.arc(sx, sy, night ? 52 : 86, 0, 7);
  ctx.fillStyle = night ? "rgba(200,215,240,0.14)" : "rgba(255,224,150,0.35)"; ctx.fill();
  ctx.beginPath(); ctx.arc(sx, sy, night ? 29 : 42, 0, 7);
  ctx.fillStyle = night ? "#e8ecf2" : "#fff3c4"; ctx.fill();
  if (night) { ctx.beginPath(); ctx.arc(sx - 12, sy - 6, 24, 0, 7); ctx.fillStyle = "#16283f"; ctx.fill(); }
  // clouds drifting over the vale
  ctx.fillStyle = night ? "rgba(40,60,90,0.8)" : "rgba(255,255,255,0.82)";
  for (let i = 0; i < 6; i++) {
    const cx = ((hash(i, 11) * 1.3 + time * 0.006 * (1 + i * 0.2)) % 1.25) * W - W * 0.12;
    const cy = 34 + hash(i, 13) * 96, s = 0.7 + hash(i, 17) * 0.9;
    for (const [dx, dy, r] of [[0, 0, 30], [34, 6, 22], [-34, 8, 20], [12, -12, 20]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * s, cy + dy * s, r * 1.5 * s, r * 0.62 * s, 0, 0, 7); ctx.fill();
    }
  }
  // gulls wheeling over the harbour
  ctx.strokeStyle = night ? "rgba(200,215,240,0.6)" : "rgba(40,60,80,0.75)"; ctx.lineWidth = 2.2; ctx.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const gx = ((hash(i, 19) + time * 0.014) % 1.15) * W, gy = 70 + hash(i, 23) * 130 + Math.sin(time * 2 + i) * 6;
    const flap = Math.sin(time * 7 + i * 2.1) * 5;
    ctx.beginPath(); ctx.moveTo(gx - 11, gy + flap); ctx.quadraticCurveTo(gx, gy - 4, gx + 1, gy);
    ctx.quadraticCurveTo(gx + 3, gy - 4, gx + 12, gy + flap); ctx.stroke();
  }
  // far hill ridges + open sea band: the world continues past the vale
  const ridge = (base, amp, fill, seed) => {
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 32) ctx.lineTo(x, base - Math.abs(Math.sin(x * 0.004 + seed)) * amp - hash(x, seed) * 14);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  };
  ridge(H * 0.34, 74, night ? "#1a2f47" : dusk ? "#5a5a7e" : "#7fa8a0", 2);
  ridge(H * 0.42, 56, night ? "#22405c" : dusk ? "#6e5a6e" : "#5d8f7a", 5);
  const sea = ctx.createLinearGradient(0, H * 0.4, 0, H);
  sea.addColorStop(0, night ? "#17354e" : "#2a7a9e"); sea.addColorStop(1, night ? "#0e2438" : "#14506e");
  ctx.fillStyle = sea; ctx.fillRect(0, H * 0.44, W, H * 0.56);
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  for (let i = 0; i < 46; i++) {
    const wx = (hash(i, 29) + time * 0.008) % 1 * W, wy = H * 0.46 + hash(i, 31) * H * 0.5;
    ctx.fillRect(wx, wy, 16 + hash(i, 37) * 26, 2);
  }
}

export function drawWorld(ctx, W, H, state) {
  const { cam, tide, player, npcs, scatterItems, time, night } = state;
  drawHorizon(ctx, W, H, state);

  // ground tiles back to front: elevation-coloured land, depth-coloured water
  for (let s = 0; s <= WORLD_W + WORLD_H; s++) {
    for (let x = Math.max(0, s - WORLD_H); x <= Math.min(WORLD_W, s); x++) {
      const y = s - x; if (y < 0 || y > WORLD_H) continue;
      const e = elevationAt(x + 0.5, y + 0.5);
      const depth = tide.level - e;
      const p = [project(cam, x, y, Math.max(e, 0)), project(cam, x + 1, y, Math.max(e, 0)),
                 project(cam, x + 1, y + 1, Math.max(e, 0)), project(cam, x, y + 1, Math.max(e, 0))];
      if (p[0][0] < -90 || p[0][0] > W + 90 || p[2][1] < -70 || p[0][1] > H + 70) continue;
      const v = hash(x, y);
      let fill;
      if (depth > 0.12) { // depth bands broken up per tile: water, not graph paper
        const band = depth > 1.4 ? ["#0e425c", "#10455f", "#124a66"]
          : depth > 0.7 ? ["#155a7c", "#175f80", "#1a6587"]
          : depth > 0.32 ? ["#1d7798", "#1f7d9e", "#2385a6"]
          : ["#31a0b5", "#35a3b8", "#3daabd"];
        fill = band[(v * 3) | 0];
      }
      else if (e < 0.62) fill = v < 0.5 ? "#ecd9a8" : "#e3cf9f";                    // sand flat
      else if (e < 1.15) fill = v < 0.4 ? "#a8bf6e" : "#9ab45f";                    // salt meadow
      else if (e < 2.1) fill = v < 0.33 ? "#7fae5c" : v < 0.66 ? "#74a354" : "#86b464"; // fields
      else if (e < 3.4) fill = v < 0.5 ? "#5d8f4e" : "#548547";                     // wooded slope
      else fill = v < 0.5 ? "#93a583" : "#879a78";                                  // hilltop
      if (night && depth <= 0.12) fill = shade(fill.startsWith("#") ? fill : "#5d8f4e", 0.52);
      poly(ctx, p, fill);
      // foam lace where floodwater meets dry land
      if (depth > 0.12 && depth < 0.42) {
        ctx.strokeStyle = `rgba(255,255,255,${0.75 + Math.sin(time * 2.4 + x + y) * 0.25})`;
        ctx.lineWidth = 3.6; ctx.beginPath();
        ctx.moveTo(p[3][0], p[3][1]); ctx.lineTo(p[2][0], p[2][1]); ctx.lineTo(p[1][0], p[1][1]); ctx.stroke();
      }
      if (depth > 0.12) { // wave arcs + sun glitter on the flood
        ctx.strokeStyle = "rgba(255,255,255,0.34)"; ctx.lineWidth = 1.7;
        const wx = p[0][0] + ((x * 37 + y * 17) % 20) - 10, wy = p[0][1] + 7 + v * 5;
        ctx.beginPath(); ctx.arc(wx, wy, 6.5, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.4)";
        ctx.fillRect(wx - 4, wy - 5, 8, 1.8);
      } else if (e > 1.15 && e < 3.4 && v > 0.42) { // ploughed field rows
        ctx.strokeStyle = "rgba(90,110,50,0.4)"; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p[3][0] + 3, p[3][1] - 2); ctx.lineTo(p[1][0] - 3, p[1][1] + 2);
        ctx.moveTo(p[0][0] - 6, p[0][1] + 4); ctx.lineTo(p[2][0] + 6, p[2][1] - 4);
        ctx.stroke();
        if (v > 0.93) { ctx.fillStyle = "#f2d16b"; ctx.fillRect(p[0][0] - 2, p[0][1] + 6, 3, 3); }
      } else if (v > 0.86 && e > 0.9) { // wildflower flecks on dry grass
        ctx.fillStyle = ["#f2d16b", "#e88bb0", "#ffffff"][((x + y) % 3)];
        ctx.fillRect(p[0][0] - 2, p[0][1] + 6, 3, 3); ctx.fillRect(p[0][0] + 7, p[0][1] + 10, 3, 3);
      }
    }
  }

  drawRoutes(ctx, cam, state);

  // depth-sorted objects: scatter, landmarks, villagers, the courier
  const objs = [];
  for (const it of scatterItems) objs.push({ x: it.x, y: it.y, draw: () => drawScatter(ctx, cam, it, state) });
  for (const l of LANDMARKS) objs.push({ x: l.x, y: l.y, draw: () => drawLandmark(ctx, cam, l, state) });
  for (const s of TIDE_SHARDS) { // glowing sea-glass, gone once drowned
    if (state.shards.has(s.id) || tide.depthAt(s.x, s.y) > 0.12) continue;
    objs.push({ x: s.x, y: s.y, draw: () => drawShard(ctx, cam, s, state) });
  }
  for (const l of LOST_LETTERS) { // gold envelopes bobbing at landmarks
    if (state.letters.has(l.id)) continue;
    objs.push({ x: l.x, y: l.y, draw: () => drawLetter(ctx, cam, l, state) });
  }
  for (const n of npcs) objs.push({ x: n.x, y: n.y, draw: () => drawPerson(ctx, cam, n.x, n.y, n.hue, 0.66, time + n.phase, false, tide.isFlooded(n.x, n.y)) });
  objs.push({ x: player.x, y: player.y, draw: () => drawCourier(ctx, cam, state, time) });
  objs.sort((a, b) => (a.x + a.y) - (b.x + b.y)).forEach((o) => o.draw());

  // tide-surge ring rolling out from the last delivery point
  if (state.surge > 0) {
    const [px, py] = project(cam, state.surgeX, state.surgeY, tide.level);
    const r = (1 - state.surge) * 340 + 40;
    ctx.strokeStyle = `rgba(160,225,255,${state.surge * 0.85})`; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(px, py, r, r * 0.42, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${state.surge * 0.6})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(px, py, r * 0.72, r * 0.3, 0, 0, 7); ctx.stroke();
  }
  if (state.time < state.stormUntil) drawRain(ctx, W, H, state);
  if (night) { // gentle vignette so lamps and windows carry the night
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.95);
    vg.addColorStop(0, "rgba(6,12,24,0)"); vg.addColorStop(1, "rgba(6,12,24,0.42)");
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }
}

// a tide shard: cyan sea-glass diamond with a halo, pulsing as the
// water nears — rescue it dry or the next deliveries take it
function drawShard(ctx, cam, s, state) {
  const z = cam.zoom, t = state.time;
  const [px, py] = project(cam, s.x, s.y, Math.max(elevationAt(s.x, s.y), 0));
  const pulse = 0.75 + Math.sin(t * 3.4 + s.id * 1.7) * 0.25;
  const glow = ctx.createRadialGradient(px, py - 14 * z, 2, px, py - 14 * z, 30 * z);
  glow.addColorStop(0, `rgba(110,235,255,${0.55 * pulse})`);
  glow.addColorStop(1, "rgba(110,235,255,0)");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, py - 14 * z, 30 * z, 0, 7); ctx.fill();
  ctx.fillStyle = "#b8f4ff";
  ctx.beginPath();
  ctx.moveTo(px, py - 30 * z); ctx.lineTo(px + 10 * z, py - 14 * z);
  ctx.lineTo(px, py + 1 * z); ctx.lineTo(px - 10 * z, py - 14 * z);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#1f7d9e"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(px, py - 30 * z); ctx.lineTo(px + 5 * z, py - 14 * z); ctx.lineTo(px, py - 14 * z);
  ctx.closePath(); ctx.fill();
}

// a lost letter: gold envelope bobbing over its hiding place (F)
function drawLetter(ctx, cam, l, state) {
  const z = cam.zoom, t = state.time;
  const [px, py] = project(cam, l.x, l.y, Math.max(elevationAt(l.x, l.y), 0));
  const bob = Math.sin(t * 2.6 + l.id * 2.1) * 4 * z;
  const glow = ctx.createRadialGradient(px, py - 34 * z + bob, 2, px, py - 34 * z + bob, 32 * z);
  glow.addColorStop(0, "rgba(255,215,106,0.6)"); glow.addColorStop(1, "rgba(255,215,106,0)");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, py - 34 * z + bob, 32 * z, 0, 7); ctx.fill();
  ctx.fillStyle = "#ffd76a";
  ctx.beginPath(); ctx.roundRect(px - 17 * z, py - 46 * z + bob, 34 * z, 24 * z, 4 * z); ctx.fill();
  ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.roundRect(px - 17 * z, py - 46 * z + bob, 34 * z, 24 * z, 4 * z); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(px - 17 * z, py - 46 * z + bob); ctx.lineTo(px, py - 31 * z + bob);
  ctx.lineTo(px + 17 * z, py - 46 * z + bob); ctx.stroke();
  ctx.fillStyle = "#c0392b"; ctx.beginPath(); ctx.arc(px, py - 33 * z + bob, 4.4 * z, 0, 7); ctx.fill();
}

// the eighth-delivery squall: slanted rain over the whole vale
function drawRain(ctx, W, H, state) {
  const t = state.time;
  ctx.fillStyle = "rgba(24,44,70,0.28)"; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(190,225,250,0.65)"; ctx.lineWidth = 2; ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < 170; i++) {
    const x = ((hash(i, 53) * 1.2 + t * 0.55) % 1.15) * W - W * 0.08;
    const y = ((hash(i, 59) + t * 1.15) % 1) * H;
    ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 26);
  }
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.5)"; // rain rings on the flood
  for (let i = 0; i < 40; i++) {
    const x = hash(i, 61) * W, y = H * 0.45 + hash(i, 67) * H * 0.5;
    const r = 3 + ((t * 2 + hash(i, 71)) % 1) * 9;
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.36, 0, 0, 7); ctx.stroke();
  }
}

// stone causeways: dry roads pale with edge stones, drowned roads red
// dashes under water with warning buoys, sandbagged roads walled in tan
function drawRoutes(ctx, cam, state) {
  const { tide, time } = state;
  for (const r of ROUTES) {
    const a = landmark(r.a), b = landmark(r.b);
    const drowned = tide.routeFlooded(r);
    const held = tide.isSandbagged(r.name);
    const pts = [];
    for (let i = 0; i <= 28; i++) {
      const t = i / 28, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
      pts.push(project(cam, x, y, Math.max(elevationAt(x, y), tide.level) + 0.07));
    }
    const trace = () => { ctx.beginPath(); pts.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); };
    if (!drowned) { // roadbed shadow, pale stones, centre wear line
      ctx.strokeStyle = "rgba(70,58,40,0.55)"; ctx.lineWidth = 9 * cam.zoom; trace(); ctx.stroke();
      ctx.strokeStyle = held ? "#e8d9ae" : "#f2e3ba"; ctx.lineWidth = 6.4 * cam.zoom; trace(); ctx.stroke();
      ctx.strokeStyle = "rgba(160,130,90,0.8)"; ctx.lineWidth = 1.6;
      ctx.setLineDash([9, 8]); trace(); ctx.stroke(); ctx.setLineDash([]);
      if (held) { // sandbag wall dots along the held road
        ctx.fillStyle = "#c9a86a";
        for (let i = 2; i < 28; i += 2) { ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1] - 4, 3.4, 0, 7); ctx.fill(); }
      }
    } else {
      ctx.strokeStyle = "rgba(220,60,50,0.9)"; ctx.lineWidth = 3.4;
      ctx.setLineDash([8, 7]); trace(); ctx.stroke(); ctx.setLineDash([]);
      for (const i of [7, 14, 21]) { // bobbing red buoys mark the drowned road
        const bob = Math.sin(time * 2.6 + i) * 2.4;
        ctx.fillStyle = "#e53935"; ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1] - 4 + bob, 5, 0, 7); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.fillRect(pts[i][0] - 5, pts[i][1] - 5.4 + bob, 10, 2.6);
      }
    }
  }
}

// one extruded building: shadow, two lit faces, pitched roof with ridge
function box(ctx, cam, x, y, w, d, h, hue, roof) {
  const e = Math.max(elevationAt(x, y), 0);
  const c = [[x - w / 2, y - d / 2], [x + w / 2, y - d / 2], [x + w / 2, y + d / 2], [x - w / 2, y + d / 2]];
  const top = c.map(([px, py]) => project(cam, px, py, e + h));
  const bot = c.map(([px, py]) => project(cam, px, py, e));
  poly(ctx, [bot[1], [bot[1][0] + h * 17 * cam.zoom, bot[1][1] + h * 5.4 * cam.zoom],
             [bot[2][0] + h * 17 * cam.zoom, bot[2][1] + h * 5.4 * cam.zoom], bot[2]], "rgba(38,34,24,0.30)");
  poly(ctx, [bot[3], bot[2], top[2], top[3]], shade(hue, 0.86));   // south face, sunlit
  poly(ctx, [bot[1], bot[2], top[2], top[1]], shade(hue, 0.6));    // east face, shade
  const ridge = [project(cam, x - w / 2, y, e + h + h * 0.36), project(cam, x + w / 2, y, e + h + h * 0.36)];
  poly(ctx, [top[3], top[2], ridge[1], ridge[0]], shade(roof, 1.08));
  poly(ctx, [top[1], top[2], ridge[1]], shade(roof, 0.72));
  poly(ctx, [top[0], top[3], ridge[0]], shade(roof, 0.92));
  ctx.strokeStyle = "rgba(0,0,0,0.18)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(ridge[0][0], ridge[0][1]); ctx.lineTo(ridge[1][0], ridge[1][1]); ctx.stroke();
  return { top, bot, ridge };
}

const KIND_ICON = { post: "📬", tower: "🗼", chapel: "🔔", arcade: "🛒", mill: "⚙", dock: "⚓",
  dome: "🔭", house: "🍞", shed: "🛶", foundry: "⚒", garden: "🌿", clock: "🕰" };

function drawLandmark(ctx, cam, l, state) {
  const { tide, time, night } = state;
  const flooded = tide.depthAt(l.x, l.y) > 0.12;
  const z = cam.zoom;
  const { ridge } = box(ctx, cam, l.x, l.y, 2.15, 2.15, l.h, l.hue, l.roof);
  const [cx, cy] = project(cam, l.x, l.y, Math.max(elevationAt(l.x, l.y), 0) + l.h);
  // door + step on the south face, awning over it
  ctx.fillStyle = "#4e342e";
  ctx.fillRect(cx - 7 * z, cy + (l.h * 8.4) * z, 14 * z, 24 * z);
  ctx.fillStyle = shade(l.roof, 1.25);
  ctx.beginPath(); ctx.moveTo(cx - 15 * z, cy + (l.h * 8.4 - 4) * z);
  ctx.lineTo(cx + 15 * z, cy + (l.h * 8.4 - 4) * z); ctx.lineTo(cx + 11 * z, cy + (l.h * 8.4 + 4) * z);
  ctx.lineTo(cx - 11 * z, cy + (l.h * 8.4 + 4) * z); ctx.closePath(); ctx.fill();
  // windows: warm at night or when the water is at the door
  ctx.fillStyle = night || flooded ? "#ffd76a" : "rgba(52,72,96,0.85)";
  for (let i = 0; i < 6; i++) {
    const wx = cx - 24 * z + (i % 3) * 19 * z, wy = cy + 12 * z + ((i / 3) | 0) * 20 * z;
    ctx.fillRect(wx, wy, 9 * z, 12 * z);
    ctx.strokeStyle = "rgba(60,40,25,0.6)"; ctx.lineWidth = 1.2; ctx.strokeRect(wx, wy, 9 * z, 12 * z);
  }
  // chimney with drifting smoke on lived-in landmarks
  if (["house", "post", "arcade", "foundry"].includes(l.kind)) {
    const chx = ridge[1][0] - 8 * z, chy = ridge[1][1] - 4 * z;
    ctx.fillStyle = "#6d4c41"; ctx.fillRect(chx, chy - 15 * z, 9 * z, 16 * z);
    for (let i = 0; i < 4; i++) {
      const t = (time * 0.35 + i * 0.25) % 1;
      ctx.beginPath(); ctx.arc(chx + 4 * z + t * 22 * z, chy - 18 * z - t * 30 * z, (4 + t * 8) * z, 0, 7);
      ctx.fillStyle = `rgba(240,240,240,${0.5 * (1 - t)})`; ctx.fill();
    }
  }
  if (l.kind === "tower") { // lighthouse: red bands, lamp room, sweeping beam
    ctx.fillStyle = "#c0392b";
    for (let i = 0; i < 3; i++) ctx.fillRect(cx - 17 * z, cy + (16 + i * 36) * z, 34 * z, 15 * z);
    ctx.fillStyle = "#37474f"; ctx.fillRect(cx - 11 * z, cy - 20 * z, 22 * z, 17 * z);
    ctx.fillStyle = "#ffe082"; ctx.beginPath(); ctx.arc(cx, cy - 11 * z, 7 * z, 0, 7); ctx.fill();
    const a = time * 0.45;
    const grad = ctx.createLinearGradient(cx, cy, cx + Math.cos(a) * 380, cy + Math.sin(a) * 110);
    grad.addColorStop(0, "rgba(255,240,170,0.4)"); grad.addColorStop(1, "rgba(255,240,170,0)");
    ctx.beginPath(); ctx.moveTo(cx, cy - 11 * z);
    ctx.lineTo(cx + Math.cos(a) * 380, cy - 11 * z + Math.sin(a) * 110 - 26);
    ctx.lineTo(cx + Math.cos(a) * 380, cy - 11 * z + Math.sin(a) * 110 + 26);
    ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
  }
  if (l.kind === "clock") { // clock face showing low water, spire above
    ctx.fillStyle = shade(l.hue, 0.92); ctx.fillRect(cx - 12 * z, cy - 38 * z, 24 * z, 40 * z);
    ctx.beginPath(); ctx.moveTo(cx - 15 * z, cy - 38 * z); ctx.lineTo(cx + 15 * z, cy - 38 * z);
    ctx.lineTo(cx, cy - 62 * z); ctx.closePath(); ctx.fillStyle = l.roof; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy - 24 * z, 10.5 * z, 0, 7);
    ctx.fillStyle = "#fff8e1"; ctx.fill();
    ctx.strokeStyle = "#5d4037"; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.lineWidth = 2.4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx, cy - 24 * z); ctx.lineTo(cx, cy - 31 * z); ctx.stroke();
    const ha = time * 0.5;
    ctx.beginPath(); ctx.moveTo(cx, cy - 24 * z);
    ctx.lineTo(cx + Math.cos(ha) * 7 * z, cy - 24 * z + Math.sin(ha) * 7 * z); ctx.stroke();
    ctx.fillStyle = "#1f7d9e"; // tide marks up the tower wall
    for (let i = 0; i < 4; i++) ctx.fillRect(cx - 12 * z, cy + (6 + i * 13) * z, 24 * z, 2.6);
  }
  if (l.kind === "mill") { // turning tidewheel, splashing in the race
    ctx.save(); ctx.translate(cx + 30 * z, cy + 48 * z); ctx.rotate(time * 0.9);
    ctx.strokeStyle = "#5d4037"; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.arc(0, 0, 26 * z, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 17 * z, 0, 7); ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 26 * z, Math.sin(a) * 26 * z); ctx.stroke(); }
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    for (let i = 0; i < 5; i++) ctx.fillRect(cx + 14 * z + hash(i, time | 0) * 34 * z, cy + 72 * z, 5, 2.4);
  }
  if (l.kind === "dome") { // copper observatory dome + telescope slit
    ctx.beginPath(); ctx.arc(cx, cy + 2, 23 * z, Math.PI, 0); ctx.fillStyle = "#b87333"; ctx.fill();
    ctx.beginPath(); ctx.arc(cx - 7 * z, cy - 8 * z, 13 * z, Math.PI, 0); ctx.fillStyle = "rgba(255,220,180,0.5)"; ctx.fill();
    ctx.strokeStyle = "#37474f"; ctx.lineWidth = 5 * z; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx + 4 * z, cy - 16 * z); ctx.lineTo(cx + 30 * z, cy - 36 * z); ctx.stroke();
  }
  if (l.kind === "chapel") { // bell tower + golden cross
    ctx.fillStyle = shade(l.hue, 0.9); ctx.fillRect(cx - 10 * z, cy - 34 * z, 20 * z, 36 * z);
    ctx.beginPath(); ctx.moveTo(cx - 13 * z, cy - 34 * z); ctx.lineTo(cx + 13 * z, cy - 34 * z);
    ctx.lineTo(cx, cy - 52 * z); ctx.closePath(); ctx.fillStyle = l.roof; ctx.fill();
    ctx.fillStyle = "#ffd76a";
    ctx.fillRect(cx - 2, cy - 72 * z, 4, 20 * z); ctx.fillRect(cx - 8, cy - 65 * z, 16, 4);
    ctx.beginPath(); ctx.arc(cx, cy - 22 * z, 6 * z, 0, 7); ctx.fill();
  }
  if (l.kind === "garden") { // terraced beds stepping down to the water
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ["#2d6a4f", "#40916c", "#74c69d"][i];
      ctx.beginPath(); ctx.ellipse(cx, cy + (30 + i * 15) * z, (34 + i * 11) * z, (11 + i * 3) * z, 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = "#f2d16b";
    for (let i = 0; i < 8; i++) ctx.fillRect(cx - 30 * z + hash(i, 41) * 60 * z, cy + 30 * z + hash(i, 43) * 30 * z, 3.4, 3.4);
  }
  if (l.kind === "foundry") { // tall stack, ember glow
    ctx.fillStyle = "#4e342e"; ctx.fillRect(cx + 14 * z, cy - 44 * z, 11 * z, 48 * z);
    ctx.fillStyle = "rgba(255,140,60,0.85)"; ctx.beginPath(); ctx.arc(cx + 19 * z, cy - 46 * z, 4.4 * z, 0, 7); ctx.fill();
  }
  if (l.kind === "dock") { // jetty posts into the water
    ctx.strokeStyle = "#5d4037"; ctx.lineWidth = 3.4;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(cx - 26 * z + i * 17 * z, cy + 34 * z);
      ctx.lineTo(cx - 26 * z + i * 17 * z, cy + 52 * z); ctx.stroke();
    }
    ctx.fillStyle = "#8d6e63"; ctx.fillRect(cx - 34 * z, cy + 30 * z, 68 * z, 7 * z);
  }
  // name plate only near the courier or on the target: far labels
  // turn the cover into a spreadsheet at judge size, and a plate
  // under the top HUD panels is worse than no plate
  const nearCourier = Math.hypot(l.x - state.player.x, l.y - state.player.y) < 11;
  if (!nearCourier && state.targetId !== l.id) return;
  ctx.font = `bold ${Math.max(12.5, 14.5 * z)}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  const label = `${KIND_ICON[l.kind] || ""} ${l.name}${flooded ? "  🌊" : ""}`;
  const wpx = ctx.measureText(label).width + 16;
  const lx = Math.max(wpx / 2 + 4, Math.min(ctx.canvas.width - wpx / 2 - 4, cx));
  let ly = cy - l.h * 7 * z - 34 * z;
  if (ly < 226 && lx < 386) return;            // keep clear of the ledger panel
  if (ly < 226 && lx > ctx.canvas.width - 386) return; // and the parcel card
  const [ppx, ppy] = project(cam, state.player.x, state.player.y,
    Math.max(elevationAt(state.player.x, state.player.y), 0));
  const overCourier = Math.abs(lx - ppx) < 165 && ly > ppy - 205 * z && ly < ppy + 6;
  if (overCourier && state.targetId !== l.id) return; // courier is the subject
  if (overCourier) ly = ppy - 228 * z;                  // target plate hops above
  ctx.fillStyle = flooded ? "rgba(140,30,25,0.9)" : "rgba(22,34,46,0.85)";
  ctx.beginPath(); ctx.roundRect(lx - wpx / 2, ly, wpx, 21, 7); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.fillText(label, lx, ly + 15);
  if (state.targetId === l.id) { // quest beacon over the parcel target
    const bob = Math.sin(time * 4) * 6;
    ctx.fillStyle = "#ffd76a"; ctx.font = `bold ${30 * z}px system-ui`;
    ctx.strokeStyle = "rgba(90,50,0,0.8)"; ctx.lineWidth = 3;
    ctx.strokeText("▼", cx, ly - 8 + bob); ctx.fillText("▼", cx, ly - 8 + bob);
    ctx.strokeStyle = "rgba(255,215,106,0.75)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, cy + l.h * 11 * z, 44 * z, 14 * z, 0, 0, 7); ctx.stroke();
  }
}

function drawScatter(ctx, cam, it, state) {
  const { tide, time, night } = state;
  const depth = tide.depthAt(it.x, it.y);
  const z = cam.zoom;
  if (it.kind === "boat") { // moored boats ride the flood wherever it reaches
    if (depth < 0.05) return;
    const [px, py] = project(cam, it.x, it.y, tide.level);
    const bob = Math.sin(time * 1.8 + it.x) * 2.2;
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath(); ctx.ellipse(px, py + 4, 26 * z, 7 * z, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#6d4c41";
    ctx.beginPath(); ctx.ellipse(px, py - 2 + bob, 24 * z, 8 * z, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#4e342e"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(px, py - 4 + bob); ctx.lineTo(px, py - 34 * z + bob); ctx.stroke();
    ctx.fillStyle = "#fff8e1";
    ctx.beginPath(); ctx.moveTo(px, py - 34 * z + bob); ctx.lineTo(px + 17 * z, py - 8 * z + bob);
    ctx.lineTo(px, py - 8 * z + bob); ctx.closePath(); ctx.fill();
    return;
  }
  if (depth > 0.5 && it.kind !== "lamp") return; // drowned scatter disappears
  if (it.kind === "house") {
    box(ctx, cam, it.x, it.y, 1.15, 1.15, it.h, it.hue, it.roof);
    const [px, py] = project(cam, it.x, it.y, Math.max(elevationAt(it.x, it.y), 0) + it.h);
    ctx.fillStyle = night ? "#ffd76a" : "rgba(52,72,96,0.8)";
    ctx.fillRect(px - 10 * z, py + 8 * z, 7 * z, 9 * z); ctx.fillRect(px + 4 * z, py + 8 * z, 7 * z, 9 * z);
    return;
  }
  const [px, py] = project(cam, it.x, it.y, Math.max(elevationAt(it.x, it.y), tide.level));
  if (it.kind === "pine") {
    ctx.fillStyle = "rgba(38,34,24,0.28)";
    ctx.beginPath(); ctx.ellipse(px + 13 * z, py + 3, 17 * z, 5.4 * z, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#5d4037"; ctx.fillRect(px - 2.4 * z, py - 15 * z, 4.8 * z, 15 * z);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); const wdt = (28 - i * 6.5) * z, yy = py - (13 + i * 17) * z;
      ctx.moveTo(px - wdt / 2, yy); ctx.lineTo(px + wdt / 2, yy); ctx.lineTo(px, yy - 26 * z);
      ctx.closePath(); ctx.fillStyle = [night ? "#1d4a38" : "#2d6a4f", "#35835f", "#40916c"][i]; ctx.fill();
    }
  } else if (it.kind === "lamp") {
    ctx.strokeStyle = "#37474f"; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - 36 * z); ctx.stroke();
    if (night || state.dusk) {
      const glow = ctx.createRadialGradient(px, py - 40 * z, 2, px, py - 40 * z, 30 * z);
      glow.addColorStop(0, "rgba(255,224,130,0.75)"); glow.addColorStop(1, "rgba(255,224,130,0)");
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, py - 40 * z, 30 * z, 0, 7); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(px, py - 40 * z, 6.4 * z, 0, 7);
    ctx.fillStyle = night || state.dusk ? "#ffe082" : "#e8f0f2"; ctx.fill();
    ctx.strokeStyle = "#37474f"; ctx.lineWidth = 1.6; ctx.stroke();
  } else if (it.kind === "rock") {
    ctx.fillStyle = "#8a9299";
    ctx.beginPath(); ctx.moveTo(px - 13 * z, py); ctx.lineTo(px - 6 * z, py - 13 * z);
    ctx.lineTo(px + 5 * z, py - 16 * z); ctx.lineTo(px + 13 * z, py); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#a7b0b5";
    ctx.beginPath(); ctx.moveTo(px - 6 * z, py - 13 * z); ctx.lineTo(px + 5 * z, py - 16 * z);
    ctx.lineTo(px + 2 * z, py - 4 * z); ctx.closePath(); ctx.fill();
  } else if (it.kind === "flowers") {
    ctx.fillStyle = night ? "#2c5a44" : "#4e9455";
    ctx.beginPath(); ctx.ellipse(px, py - 3 * z, 17 * z, 7 * z, 0, 0, 7); ctx.fill();
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = ["#f2d16b", "#e88bb0", "#ffffff", "#ff9e6b"][i % 4];
      ctx.beginPath(); ctx.arc(px - 13 * z + hash(it.x, i) * 26 * z, py - 8 * z + hash(it.y, i) * 8 * z, 2.6 * z, 0, 7); ctx.fill();
    }
  } else { // crate stack
    ctx.fillStyle = "#a1887f"; ctx.fillRect(px - 10 * z, py - 13 * z, 20 * z, 13 * z);
    ctx.fillStyle = "#bcaaa4"; ctx.fillRect(px - 7 * z, py - 23 * z, 15 * z, 11 * z);
    ctx.strokeStyle = "#6d4c41"; ctx.lineWidth = 1.8;
    ctx.strokeRect(px - 10 * z, py - 13 * z, 20 * z, 13 * z);
    ctx.strokeRect(px - 7 * z, py - 23 * z, 15 * z, 11 * z);
  }
}

export function drawPerson(ctx, cam, x, y, hue, scale, t, isPlayer, wading = false, zBase = null) {
  const [px, py] = project(cam, x, y, zBase ?? Math.max(elevationAt(x, y), 0));
  const z = cam.zoom * scale, bob = Math.abs(Math.sin(t * 6)) * 3.2 * z;
  ctx.fillStyle = "rgba(38,34,24,0.35)";
  ctx.beginPath(); ctx.ellipse(px + 8 * z, py + 2, 15 * z, 5 * z, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "#263238"; ctx.lineWidth = 5.4 * z; ctx.lineCap = "round";
  const swing = Math.sin(t * 6) * 9 * z;
  ctx.beginPath(); ctx.moveTo(px, py - 26 * z - bob); ctx.lineTo(px - 7 * z + swing, py); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px, py - 26 * z - bob); ctx.lineTo(px + 7 * z - swing, py); ctx.stroke();
  ctx.fillStyle = hue; // coat
  ctx.beginPath(); ctx.roundRect(px - 11.5 * z, py - 53 * z - bob, 23 * z, 31 * z, 7 * z); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.16)";
  ctx.beginPath(); ctx.roundRect(px + 2 * z, py - 53 * z - bob, 9.5 * z, 31 * z, 6 * z); ctx.fill();
  ctx.strokeStyle = hue; ctx.lineWidth = 6 * z; // swinging arms
  ctx.beginPath(); ctx.moveTo(px - 9 * z, py - 47 * z - bob); ctx.lineTo(px - 15 * z - swing * 0.7, py - 28 * z - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px + 9 * z, py - 47 * z - bob); ctx.lineTo(px + 15 * z + swing * 0.7, py - 28 * z - bob); ctx.stroke();
  ctx.beginPath(); ctx.arc(px, py - 63 * z - bob, 10.5 * z, 0, 7); ctx.fillStyle = "#f2c79b"; ctx.fill();
  ctx.fillStyle = "#263238"; // eyes + determined smile: a face, not a balloon
  ctx.beginPath(); ctx.arc(px - 3.6 * z, py - 64 * z - bob, 1.35 * z, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(px + 3.6 * z, py - 64 * z - bob, 1.35 * z, 0, 7); ctx.fill();
  ctx.strokeStyle = "#8a5a3b"; ctx.lineWidth = 1.5 * z;
  ctx.beginPath(); ctx.arc(px, py - 59.5 * z - bob, 3.6 * z, Math.PI * 0.18, Math.PI * 0.82); ctx.stroke();
  ctx.fillStyle = isPlayer ? "#c0392b" : "#455a64"; // cap with brim
  ctx.beginPath(); ctx.arc(px, py - 67 * z - bob, 11 * z, Math.PI, 0); ctx.fill();
  ctx.fillRect(px, py - 69 * z - bob, 16 * z, 3.6 * z);
  if (isPlayer) { // post-red scarf streaming behind the courier
    ctx.fillStyle = "#c0392b";
    ctx.beginPath();
    ctx.moveTo(px - 8 * z, py - 54 * z - bob);
    ctx.quadraticCurveTo(px - 26 * z, py - 50 * z - bob + Math.sin(t * 7) * 3 * z,
      px - 34 * z, py - 42 * z - bob + Math.sin(t * 7 + 1) * 4 * z);
    ctx.lineTo(px - 24 * z, py - 38 * z - bob);
    ctx.quadraticCurveTo(px - 14 * z, py - 44 * z - bob, px - 6 * z, py - 46 * z - bob);
    ctx.closePath(); ctx.fill();
  }
  if (wading && !isPlayer) { // villagers hoist a bundle over the flood
    ctx.fillStyle = "#d7a05a"; ctx.fillRect(px - 9 * z, py - 92 * z - bob, 18 * z, 15 * z);
    ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 1.8; ctx.strokeRect(px - 9 * z, py - 92 * z - bob, 18 * z, 15 * z);
  }
}

function drawCourier(ctx, cam, state, t) {
  const p = state.player, z = cam.zoom;
  // in the punt (or deep water) the courier rides the tide surface,
  // not the drowned ground underneath it
  const zBase = state.vehicle === "punt" || state.tide.depthAt(p.x, p.y) > 0.35
    ? Math.max(elevationAt(p.x, p.y), state.tide.level)
    : Math.max(elevationAt(p.x, p.y), 0);
  const [px, py] = project(cam, p.x, p.y, zBase);
  // gold ring: this is you, the courier who floods the vale
  ctx.strokeStyle = "rgba(255,215,106,0.95)"; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.ellipse(px, py + 3, 34 * z, 11 * z, 0, 0, 7); ctx.stroke();
  if (state.vehicle === "punt") {
    const bob = Math.sin(t * 2.2) * 2.4;
    ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 2.6; // wake
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(px - 34 * z, py + 2);
      ctx.quadraticCurveTo(px - 70 * z, py + s * 12 * z, px - 104 * z, py + s * 20 * z); ctx.stroke();
    }
    ctx.fillStyle = "#5d4037";
    ctx.beginPath(); ctx.ellipse(px, py - 1 + bob, 46 * z, 14 * z, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#8d6e63"; ctx.beginPath(); ctx.ellipse(px, py - 7 * z + bob, 39 * z, 10.5 * z, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#e8b34b"; ctx.fillRect(px - 34 * z, py - 20 * z + bob, 22 * z, 13 * z); // parcels aboard
    ctx.strokeStyle = "#4e342e"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px + 8 * z, py - 8 * z + bob); ctx.lineTo(px + 8 * z, py - 66 * z + bob); ctx.stroke();
    ctx.fillStyle = "#fff8e1"; // sail with the post horn
    ctx.beginPath(); ctx.moveTo(px + 8 * z, py - 66 * z + bob); ctx.lineTo(px + 42 * z, py - 18 * z + bob);
    ctx.lineTo(px + 8 * z, py - 18 * z + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c0392b"; ctx.font = `bold ${17 * z}px system-ui`; ctx.textAlign = "center";
    ctx.fillText("📯", px + 19 * z, py - 32 * z + bob);
    ctx.strokeStyle = "#5d4037"; ctx.lineWidth = 3.4; // punt pole
    ctx.beginPath(); ctx.moveTo(px - 16 * z, py - 44 * z + bob); ctx.lineTo(px - 30 * z, py + 8 * z); ctx.stroke();
  } else if (state.vehicle === "bike") {
    ctx.strokeStyle = "#263238"; ctx.lineWidth = 4.4 * z;
    for (const dx of [-26, 26]) { ctx.beginPath(); ctx.arc(px + dx * z, py - 13 * z, 14 * z, 0, 7); ctx.stroke(); }
    ctx.strokeStyle = "#c0392b"; ctx.lineWidth = 5.4 * z;
    ctx.beginPath(); ctx.moveTo(px - 26 * z, py - 13 * z); ctx.lineTo(px - 2 * z, py - 36 * z);
    ctx.lineTo(px + 26 * z, py - 13 * z); ctx.lineTo(px - 6 * z, py - 13 * z); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = "#8d6e63"; ctx.fillRect(px + 16 * z, py - 34 * z, 20 * z, 15 * z); // front basket
  } else if (state.vehicle === "cart") {
    ctx.fillStyle = "#795548"; ctx.fillRect(px - 52 * z, py - 36 * z, 42 * z, 26 * z);
    ctx.strokeStyle = "#4e342e"; ctx.lineWidth = 3; ctx.strokeRect(px - 52 * z, py - 36 * z, 42 * z, 26 * z);
    ctx.strokeStyle = "#5d4037"; ctx.lineWidth = 3.4; // handles to the courier
    ctx.beginPath(); ctx.moveTo(px - 12 * z, py - 30 * z); ctx.lineTo(px + 2 * z, py - 40 * z); ctx.stroke();
    for (const dx of [-44, -18]) {
      ctx.beginPath(); ctx.arc(px + dx * z, py - 8 * z, 10 * z, 0, 7); ctx.fillStyle = "#3e2723"; ctx.fill();
      ctx.beginPath(); ctx.arc(px + dx * z, py - 8 * z, 3.6 * z, 0, 7); ctx.fillStyle = "#bcaaa4"; ctx.fill();
    }
    ctx.fillStyle = "#e8b34b"; ctx.fillRect(px - 48 * z, py - 50 * z, 32 * z, 15 * z); // parcels aboard
    ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 2; ctx.strokeRect(px - 48 * z, py - 50 * z, 32 * z, 15 * z);
    ctx.fillStyle = "#c0392b"; ctx.fillRect(px - 40 * z, py - 62 * z, 18 * z, 13 * z);
  }
  drawPerson(ctx, cam, p.x, p.y, "#e8b34b", 2.05, state.moving ? t : 0.4, true, false, zBase);
  if (state.vehicle === "punt") { // hull front + sail clear of the courier
    const bob = Math.sin(t * 2.2) * 2.4;
    ctx.fillStyle = "#5d4037";
    ctx.beginPath(); ctx.ellipse(px, py + 4 + bob, 52 * z, 15 * z, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = "#8d6e63";
    ctx.beginPath(); ctx.ellipse(px, py + 1 + bob, 52 * z, 13 * z, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = "#4e342e"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px + 30 * z, py - 6 * z + bob); ctx.lineTo(px + 30 * z, py - 72 * z + bob); ctx.stroke();
    ctx.fillStyle = "#fff8e1";
    ctx.beginPath(); ctx.moveTo(px + 30 * z, py - 72 * z + bob); ctx.lineTo(px + 66 * z, py - 20 * z + bob);
    ctx.lineTo(px + 30 * z, py - 20 * z + bob); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(90,60,30,0.5)"; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = "#c0392b"; ctx.font = `bold ${16 * z}px system-ui`; ctx.textAlign = "center";
    ctx.fillText("📯", px + 42 * z, py - 34 * z + bob);
  }
  if (state.carrying) { // the parcel on your back: big, stamped, readable
    const bob = Math.abs(Math.sin((state.moving ? t : 0.4) * 6)) * 5 * z;
    ctx.fillStyle = "#d7a05a"; ctx.fillRect(px - 34 * z, py - 86 * z - bob, 29 * z, 25 * z);
    ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 2.6; ctx.strokeRect(px - 34 * z, py - 86 * z - bob, 29 * z, 25 * z);
    ctx.beginPath(); ctx.moveTo(px - 19.5 * z, py - 86 * z - bob); ctx.lineTo(px - 19.5 * z, py - 61 * z - bob); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.fillRect(px - 31 * z, py - 83 * z - bob, 10 * z, 8 * z);
    ctx.fillStyle = "#c0392b"; ctx.font = `bold ${9 * z}px system-ui`; ctx.textAlign = "center";
    ctx.fillText("✉", px - 26 * z, py - 76 * z - bob);
  }
  if (state.tide.depthAt(p.x, p.y) > 0.1) { // splash ring when wading
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(px, py + 3, 32 * z + Math.sin(t * 5) * 5, 10 * z, 0, 0, 7); ctx.stroke();
  }
}
