// render.js — isometric pseudo-3D town: extruded landmarks, one sun,
// long shadows, rising water. Cover frame = the delivery that drowns home.
import { WORLD_W, WORLD_H, LANDMARKS, ROUTES, elevationAt, landmark } from "./world.js";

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

export function drawWorld(ctx, W, H, state) {
  const { cam, tide, player, npcs, scatterItems, time, night } = state;
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (night) { sky.addColorStop(0, "#101c33"); sky.addColorStop(0.55, "#1d3350"); sky.addColorStop(1, "#2c4a63"); }
  else { sky.addColorStop(0, "#f7c873"); sky.addColorStop(0.45, "#f2a65a"); sky.addColorStop(1, "#7fb3b0"); }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // sun / moon disc
  ctx.beginPath(); ctx.arc(W * 0.82, H * 0.16, night ? 30 : 44, 0, 7);
  ctx.fillStyle = night ? "#e8ecf2" : "#fff3c4"; ctx.fill();
  ctx.beginPath(); ctx.arc(W * 0.82, H * 0.16, night ? 52 : 78, 0, 7);
  ctx.fillStyle = night ? "rgba(200,215,240,0.12)" : "rgba(255,220,140,0.25)"; ctx.fill();

  // ground tiles, back to front
  for (let s = 0; s <= WORLD_W + WORLD_H; s++) {
    for (let x = Math.max(0, s - WORLD_H); x <= Math.min(WORLD_W, s); x++) {
      const y = s - x; if (y < 0 || y > WORLD_H) continue;
      const e = elevationAt(x + 0.5, y + 0.5);
      const depth = tide.level - e;
      const p = [project(cam, x, y, Math.max(e, 0)), project(cam, x + 1, y, Math.max(e, 0)),
                 project(cam, x + 1, y + 1, Math.max(e, 0)), project(cam, x, y + 1, Math.max(e, 0))];
      if (p[0][0] < -80 || p[0][0] > W + 80 || p[2][1] < -60 || p[0][1] > H + 60) continue;
      let fill;
      if (depth > 0.12) fill = depth > 1.1 ? "#14506e" : depth > 0.5 ? "#1b6a8a" : "#2a8aa8";
      else if (e < 0.75) fill = "#e3cf9f";            // sand / harbour flat
      else if (e < 2.0) fill = (x + y) % 2 ? "#7fae5c" : "#74a354";
      else if (e < 3.4) fill = (x + y) % 2 ? "#5d8f4e" : "#548547";
      else fill = "#8a9a7b";                          // hilltop
      poly(ctx, p, fill);
      if (depth > 0.12) { // sparkle on floodwater
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        const sx = p[0][0] + ((x * 37 + y * 17 + (time * 2 | 0)) % 20) - 10;
        ctx.fillRect(sx, p[0][1] + 4, 7, 1.6);
      }
    }
  }

  // routes: dry = pale road, drowned = dashed red under water
  for (const r of ROUTES) {
    const a = landmark(r.a), b = landmark(r.b);
    const drowned = tide.routeFlooded(r);
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
      const [px, py] = project(cam, x, y, Math.max(elevationAt(x, y), tide.level) + 0.06);
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.strokeStyle = drowned ? "rgba(220,60,50,0.85)" : "rgba(245,230,190,0.9)";
    ctx.lineWidth = drowned ? 3 : 5 * cam.zoom;
    ctx.setLineDash(drowned ? [7, 6] : []);
    ctx.stroke(); ctx.setLineDash([]);
  }

  // depth-sorted objects
  const objs = [];
  for (const it of scatterItems) objs.push({ x: it.x, y: it.y, draw: () => drawScatter(ctx, cam, it, tide, night) });
  for (const l of LANDMARKS) objs.push({ x: l.x, y: l.y, draw: () => drawLandmark(ctx, cam, l, tide, state) });
  for (const n of npcs) objs.push({ x: n.x, y: n.y, draw: () => drawPerson(ctx, cam, n.x, n.y, n.hue, 0.62, time + n.phase, false) });
  objs.push({ x: player.x, y: player.y, draw: () => drawCourier(ctx, cam, state, time) });
  objs.sort((a, b) => (a.x + a.y) - (b.x + b.y)).forEach((o) => o.draw());
}

function box(ctx, cam, x, y, w, d, h, hue, roof) {
  const e = Math.max(elevationAt(x, y), 0);
  const c = [[x - w / 2, y - d / 2], [x + w / 2, y - d / 2], [x + w / 2, y + d / 2], [x - w / 2, y + d / 2]];
  const top = c.map(([px, py]) => project(cam, px, py, e + h));
  const bot = c.map(([px, py]) => project(cam, px, py, e));
  // long shadow to the east
  poly(ctx, [bot[1], [bot[1][0] + h * 16 * cam.zoom, bot[1][1] + h * 5 * cam.zoom],
             [bot[2][0] + h * 16 * cam.zoom, bot[2][1] + h * 5 * cam.zoom], bot[2]], "rgba(40,30,20,0.28)");
  poly(ctx, [bot[3], bot[2], top[2], top[3]], shade(hue, 0.82));   // south face
  poly(ctx, [bot[1], bot[2], top[2], top[1]], shade(hue, 0.62));   // east face
  // pitched roof
  const ridge = [project(cam, x - w / 2, y, e + h + h * 0.34), project(cam, x + w / 2, y, e + h + h * 0.34)];
  poly(ctx, [top[3], top[2], ridge[1], ridge[0]], shade(roof, 1.05));
  poly(ctx, [top[1], top[2], ridge[1]], shade(roof, 0.75));
  poly(ctx, [top[0], top[3], ridge[0]], shade(roof, 0.9));
  return top;
}

function drawLandmark(ctx, cam, l, tide, state) {
  const flooded = tide.depthAt(l.x, l.y) > 0.12;
  const top = box(ctx, cam, l.x, l.y, 2.1, 2.1, l.h, l.hue, l.roof);
  const [cx, cy] = project(cam, l.x, l.y, Math.max(elevationAt(l.x, l.y), 0) + l.h + l.h * 0.34);
  // lit windows
  ctx.fillStyle = state.night || flooded ? "#ffd76a" : "rgba(60,70,90,0.75)";
  for (let i = 0; i < 6; i++) {
    const wx = cx - 16 * cam.zoom + (i % 3) * 15 * cam.zoom;
    const wy = cy + 14 * cam.zoom + ((i / 3) | 0) * 17 * cam.zoom;
    ctx.fillRect(wx, wy, 7 * cam.zoom, 9 * cam.zoom);
  }
  if (l.kind === "tower") { // lighthouse stripes + beam
    ctx.fillStyle = "#c0392b";
    for (let i = 0; i < 3; i++) ctx.fillRect(cx - 15 * cam.zoom, cy + (18 + i * 34) * cam.zoom, 30 * cam.zoom, 13 * cam.zoom);
    const a = state.time * 0.5;
    ctx.beginPath(); ctx.moveTo(cx, cy + 6);
    ctx.lineTo(cx + Math.cos(a) * 340, cy + 6 + Math.sin(a) * 90);
    ctx.lineTo(cx + Math.cos(a + 0.16) * 340, cy + 6 + Math.sin(a + 0.16) * 90);
    ctx.closePath(); ctx.fillStyle = "rgba(255,240,170,0.30)"; ctx.fill();
  }
  if (l.kind === "mill") { // turning tidewheel
    ctx.save(); ctx.translate(cx + 26 * cam.zoom, cy + 44 * cam.zoom); ctx.rotate(state.time * 0.9);
    ctx.strokeStyle = "#5d4037"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 24 * cam.zoom, 0, 7); ctx.stroke();
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 24 * cam.zoom, Math.sin(a) * 24 * cam.zoom); ctx.stroke(); }
    ctx.restore();
  }
  if (l.kind === "dome") { ctx.beginPath(); ctx.arc(cx, cy + 4, 20 * cam.zoom, Math.PI, 0); ctx.fillStyle = "#b87333"; ctx.fill(); }
  if (l.kind === "chapel") { ctx.fillStyle = "#ffd76a"; ctx.fillRect(cx - 2, cy - 26 * cam.zoom, 4, 20 * cam.zoom); ctx.fillRect(cx - 8, cy - 19 * cam.zoom, 16, 4); }
  // name plate + flood badge
  ctx.font = `bold ${Math.max(11, 13 * cam.zoom)}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  const label = l.name + (flooded ? "  🌊" : "");
  const wpx = ctx.measureText(label).width + 14;
  ctx.fillStyle = flooded ? "rgba(140,30,25,0.88)" : "rgba(25,35,45,0.82)";
  ctx.beginPath(); ctx.roundRect(cx - wpx / 2, cy - 44 * cam.zoom, wpx, 20, 6); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.fillText(label, cx, cy - 44 * cam.zoom + 14);
  if (state.targetId === l.id) { // quest beacon
    const bob = Math.sin(state.time * 4) * 6;
    ctx.fillStyle = "#ffd76a"; ctx.font = `bold ${26 * cam.zoom}px system-ui`;
    ctx.fillText("▼", cx, cy - 56 * cam.zoom + bob);
  }
}

function drawScatter(ctx, cam, it, tide, night) {
  if (tide.depthAt(it.x, it.y) > 0.5 && it.kind !== "lamp") return;
  if (it.kind === "house") { box(ctx, cam, it.x, it.y, 1.15, 1.15, it.h, it.hue, "#7a4a35"); return; }
  const [px, py] = project(cam, it.x, it.y, Math.max(elevationAt(it.x, it.y), 0));
  const z = cam.zoom;
  if (it.kind === "pine") {
    ctx.fillStyle = "rgba(40,30,20,0.25)"; ctx.beginPath(); ctx.ellipse(px + 12 * z, py + 3, 16 * z, 5 * z, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#5d4037"; ctx.fillRect(px - 2 * z, py - 14 * z, 4 * z, 14 * z);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); const wdt = (26 - i * 6) * z, yy = py - (12 + i * 16) * z;
      ctx.moveTo(px - wdt / 2, yy); ctx.lineTo(px + wdt / 2, yy); ctx.lineTo(px, yy - 24 * z);
      ctx.closePath(); ctx.fillStyle = ["#2d6a4f", "#35835f", "#40916c"][i]; ctx.fill();
    }
  } else if (it.kind === "lamp") {
    ctx.strokeStyle = "#37474f"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - 34 * z); ctx.stroke();
    ctx.beginPath(); ctx.arc(px, py - 38 * z, 6 * z, 0, 7);
    ctx.fillStyle = night ? "#ffe082" : "#cfd8dc"; ctx.fill();
    if (night) { ctx.beginPath(); ctx.arc(px, py - 38 * z, 22 * z, 0, 7); ctx.fillStyle = "rgba(255,224,130,0.20)"; ctx.fill(); }
  } else {
    ctx.fillStyle = "#a1887f"; ctx.fillRect(px - 9 * z, py - 12 * z, 18 * z, 12 * z);
    ctx.strokeStyle = "#6d4c41"; ctx.strokeRect(px - 9 * z, py - 12 * z, 18 * z, 12 * z);
  }
}

export function drawPerson(ctx, cam, x, y, hue, scale, t, isPlayer) {
  const [px, py] = project(cam, x, y, Math.max(elevationAt(x, y), 0));
  const z = cam.zoom * scale, bob = Math.abs(Math.sin(t * 6)) * 3 * z;
  ctx.fillStyle = "rgba(40,30,20,0.35)";
  ctx.beginPath(); ctx.ellipse(px + 8 * z, py + 2, 15 * z, 5 * z, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "#263238"; ctx.lineWidth = 5 * z; ctx.lineCap = "round";
  const swing = Math.sin(t * 6) * 9 * z;
  ctx.beginPath(); ctx.moveTo(px, py - 26 * z - bob); ctx.lineTo(px - 7 * z + swing, py); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px, py - 26 * z - bob); ctx.lineTo(px + 7 * z - swing, py); ctx.stroke();
  ctx.fillStyle = hue; // coat
  ctx.beginPath(); ctx.roundRect(px - 11 * z, py - 52 * z - bob, 22 * z, 30 * z, 7 * z); ctx.fill();
  ctx.beginPath(); ctx.arc(px, py - 62 * z - bob, 10 * z, 0, 7); ctx.fillStyle = "#f2c79b"; ctx.fill();
  ctx.fillStyle = isPlayer ? "#c0392b" : "#455a64"; // cap
  ctx.beginPath(); ctx.arc(px, py - 66 * z - bob, 10.5 * z, Math.PI, 0); ctx.fill();
  ctx.fillRect(px, py - 68 * z - bob, 15 * z, 3.5 * z);
}

function drawCourier(ctx, cam, state, t) {
  const p = state.player, z = cam.zoom;
  const [px, py] = project(cam, p.x, p.y, Math.max(elevationAt(p.x, p.y), 0));
  if (state.vehicle === "punt") {
    ctx.fillStyle = "#6d4c41";
    ctx.beginPath(); ctx.ellipse(px, py - 2, 42 * z, 13 * z, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#8d6e63"; ctx.beginPath(); ctx.ellipse(px, py - 7 * z, 36 * z, 10 * z, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px, py - 58 * z); ctx.lineTo(px, py - 8 * z); ctx.stroke();
    ctx.fillStyle = "#fff8e1";
    ctx.beginPath(); ctx.moveTo(px, py - 58 * z); ctx.lineTo(px + 30 * z, py - 16 * z); ctx.lineTo(px, py - 16 * z); ctx.closePath(); ctx.fill();
  } else if (state.vehicle === "bike") {
    ctx.strokeStyle = "#263238"; ctx.lineWidth = 4 * z;
    for (const dx of [-24, 24]) { ctx.beginPath(); ctx.arc(px + dx * z, py - 12 * z, 13 * z, 0, 7); ctx.stroke(); }
    ctx.strokeStyle = "#c0392b"; ctx.lineWidth = 5 * z;
    ctx.beginPath(); ctx.moveTo(px - 24 * z, py - 12 * z); ctx.lineTo(px, py - 34 * z);
    ctx.lineTo(px + 24 * z, py - 12 * z); ctx.lineTo(px - 4 * z, py - 12 * z); ctx.closePath(); ctx.stroke();
  } else if (state.vehicle === "cart") {
    ctx.fillStyle = "#8d6e63"; ctx.fillRect(px - 46 * z, py - 34 * z, 38 * z, 24 * z);
    ctx.strokeStyle = "#5d4037"; ctx.lineWidth = 3; ctx.strokeRect(px - 46 * z, py - 34 * z, 38 * z, 24 * z);
    for (const dx of [-40, -16]) { ctx.beginPath(); ctx.arc(px + dx * z, py - 8 * z, 9 * z, 0, 7); ctx.fillStyle = "#4e342e"; ctx.fill(); }
    ctx.fillStyle = "#e8b34b"; ctx.fillRect(px - 42 * z, py - 46 * z, 30 * z, 14 * z); // parcels aboard
  }
  drawPerson(ctx, cam, p.x, p.y, "#e8b34b", 1.55, state.moving ? t : 0.4, true);
  if (state.carrying) { // parcel on the courier's back, big and readable
    ctx.fillStyle = "#d7a05a"; ctx.fillRect(px - 30 * z, py - 78 * z, 26 * z, 22 * z);
    ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 2.5; ctx.strokeRect(px - 30 * z, py - 78 * z, 26 * z, 22 * z);
    ctx.beginPath(); ctx.moveTo(px - 17 * z, py - 78 * z); ctx.lineTo(px - 17 * z, py - 56 * z); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = `bold ${13 * z}px system-ui`; ctx.textAlign = "center";
    ctx.fillText("✉", px - 17 * z, py - 62 * z);
  }
  // splash ring when wading
  if (state.tide.depthAt(p.x, p.y) > 0.1) {
    ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(px, py + 2, 30 * z + Math.sin(t * 5) * 5, 9 * z, 0, 0, 7); ctx.stroke();
  }
}
