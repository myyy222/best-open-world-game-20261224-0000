// hud.js — every number tells the causal story: parcels → tide →
// drowned roads, the 3-delivery forecast chain, district stamps, and
// the sandbag choice each delivery forces on you. Plus the vale map.
import { LANDMARKS, ROUTES, PARCELS, VEHICLES, DISTRICT_LABELS, landmark, elevationAt } from "./world.js";
import { TIDE_PER_PARCEL, SANDBAG_COST } from "./tide.js";
import { LOST_LETTERS, TIDE_SHARDS } from "./quests.js";

export const MECHANISM = "EVERY PARCEL YOU DELIVER RAISES THE TIDE AND DROWNS THE LOW ROAD HOME";

function panel(ctx, x, y, w, h, fill = "rgba(16,28,40,0.88)") {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, 13); ctx.fill();
  ctx.strokeStyle = "rgba(255,215,106,0.6)"; ctx.lineWidth = 1.6; ctx.stroke();
}

export function drawHud(ctx, W, H, state) {
  const { tide, parcel, coins, vehicle, banner } = state;
  // v3 subtraction: one mechanism banner, one 4-line causal ledger,
  // one small task card. The world, not the HUD, fills the frame.
  panel(ctx, 22, 12, W - 44, 50, "rgba(122,32,24,0.93)");
  ctx.textAlign = "center"; ctx.fillStyle = "#fff";
  ctx.font = "bold 23px system-ui, sans-serif";
  ctx.fillText(MECHANISM, W / 2, 45);

  const drowned = tide.drownedRoutes().length;
  const shardsLeft = TIDE_SHARDS.filter((s) => !state.shards.has(s.id)
    && tide.depthAt(s.x, s.y) <= 0.12).length;
  panel(ctx, 15, 74, 356, 170);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffd76a";
  ctx.font = "bold 20px system-ui"; ctx.fillText("LOWTIDE POST", 31, 103);
  ctx.fillStyle = "#fff"; ctx.font = "bold 18px system-ui";
  const lines = [
    `Delivered ${tide.delivered}/${PARCELS.length}  ->  tide ${tide.level.toFixed(2)}m`,
    `Routes drowned ${drowned}/${ROUTES.length}`,
    `Low road home: ${tide.homeRouteDry() ? "DRY" : "DROWNED!"}`,
    `Coins ${coins} · ${VEHICLES.find(v => v.id === vehicle).name}`,
    `✉ Letters ${state.letters.size}/12 · ◆ shards ${state.shards.size}/24 · ${shardsLeft} dry`,
  ];
  lines.forEach((s, i) => ctx.fillText(s, 31, 132 + i * 24));

  panel(ctx, W - 372, 74, 357, 170);
  ctx.fillStyle = "#ffd76a"; ctx.font = "bold 19px system-ui";
  ctx.fillText(parcel ? "CURRENT PARCEL" : "ALL DELIVERED", W - 356, 103);
  ctx.fillStyle = "#fff"; ctx.font = "bold 18px system-ui";
  if (parcel) {
    const to = landmark(parcel.to);
    ctx.fillText(`-> ${to.name}`, W - 356, 132);
    ctx.font = "bold 15.5px system-ui"; ctx.fillStyle = "#cfe3ee";
    ctx.fillText(`${parcel.goods} · from ${parcel.sender}`, W - 356, 157);
    const chain = tide.forecastChain(3);
    ctx.font = "bold 16px system-ui";
    ctx.fillStyle = chain[0].length ? "#ff9e80" : "#a5d6a7";
    ctx.fillText(chain[0].length
      ? `Next delivery drowns: ${chain[0][0]}`
      : `Next: tide +${TIDE_PER_PARCEL}m, no road lost`, W - 356, 184);
    ctx.fillStyle = "#ffe9b0"; ctx.font = "bold 15px system-ui";
    const later = chain.slice(1).map((c, i) => c.length ? `+${i + 2} ${c[0]}` : null).filter(Boolean);
    ctx.fillText(later.length ? `Then: ${later.join("  ·  ")}` : "Forecast: high roads hold", W - 356, 207);
    ctx.fillStyle = state.time < state.stormUntil ? "#9fd8ff" : "#cfe3ee";
    ctx.font = "bold 15px system-ui";
    ctx.fillText(state.time < state.stormUntil
      ? "🌧 Squall! Headwind — the punt rides it out"
      : `District stamps ${state.stamps.size}/6 · squall every 8th delivery`, W - 356, 231);
  } else {
    ctx.fillText("You drowned the vale,", W - 356, 132);
    ctx.fillText("one parcel at a time.", W - 356, 157);
  }

  panel(ctx, 15, H - 48, W - 30, 35, "rgba(16,28,40,0.8)");
  ctx.fillStyle = "#ffe9b0"; ctx.font = "bold 17px system-ui"; ctx.textAlign = "center";
  ctx.fillText("18 landmarks · 30 routes · 36 parcels · 12 lost letters · 24 tide shards · 6 districts · foot / bicycle / cart / punt", W / 2, H - 25);

  if (banner && !state.choice) {
    ctx.textAlign = "center";
    let bfs = 32; ctx.font = `bold ${bfs}px system-ui`;
    while (ctx.measureText(banner).width > W - 160 && bfs > 20) { bfs -= 2; ctx.font = `bold ${bfs}px system-ui`; }
    ctx.fillStyle = "rgba(10,42,64,0.88)";
    const wpx = ctx.measureText(banner).width + 52;
    ctx.beginPath(); ctx.roundRect(W / 2 - wpx / 2, H - 142, wpx, 58, 15); ctx.fill();
    ctx.strokeStyle = "rgba(140,220,255,0.7)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffd76a"; ctx.fillText(banner, W / 2, H - 103);
  }

  if (state.choice) drawSandbagChoice(ctx, W, H, state);
}

// the decision every delivery forces: pay to hold a road, or watch it drown
function drawSandbagChoice(ctx, W, H, state) {
  const road = state.choice;
  const w = 600, h = 104, x = W / 2 - w / 2, y = H - 168;
  panel(ctx, x, y, w, h, "rgba(46,32,18,0.94)");
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd76a"; ctx.font = "bold 21px system-ui";
  ctx.fillText(`The next parcel drowns ${road}. Hold it?`, W / 2, y + 32);
  ctx.font = "bold 18px system-ui";
  ctx.fillStyle = state.coins >= SANDBAG_COST ? "#a5d6a7" : "#8a8a8a";
  ctx.fillText(`[1] Sandbag it — ${SANDBAG_COST} coins, dry for 2 more deliveries`, W / 2, y + 62);
  ctx.fillStyle = "#ff9e80";
  ctx.fillText("[2] Let it drown — take the high road / the punt", W / 2, y + 90);
}

// smooth parchment-style map that matches the world: same elevation
// field, same routes, landmark icons, district names, compass rose
function drawValeMap(ctx, x, y, w, h, state, detailed) {
  const sx = (gx) => x + (gx / 46) * w, sy = (gy) => y + (gy / 34) * h;
  // sea
  const sea = ctx.createLinearGradient(x, y, x, y + h);
  sea.addColorStop(0, "#2a7a9e"); sea.addColorStop(1, "#175f80");
  ctx.fillStyle = sea; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) { // wave marks
    const wx = x + ((i * 137) % w), wy = y + ((i * 89) % h);
    ctx.beginPath(); ctx.arc(wx, wy, 7, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  }
  // landmass from the real elevation field, soft overlapping discs,
  // shaded by height with field patches and pine dots so the chart
  // reads as surveyed land, not two flat green blobs
  const step = detailed ? 0.55 : 1.1, rad = (w / 46) * step * 1.3;
  const hash2 = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  for (let gy = 0; gy <= 34; gy += step) for (let gx = 0; gx <= 46; gx += step) {
    const e = elevationAt(gx, gy);
    if (state.tide.level - e > 0.12) continue;              // under water
    const v = hash2(Math.round(gx * 2), Math.round(gy * 2));
    ctx.fillStyle = e < 0.62 ? "#ecd9a8"
      : e < 1.4 ? (v < 0.5 ? "#a8bf6e" : "#b3c47a")
      : e < 2.6 ? (v < 0.4 ? "#7fae5c" : v < 0.75 ? "#86b464" : "#c9b458")
      : e < 3.8 ? (v < 0.5 ? "#5d8f4e" : "#679a55")
      : (v < 0.5 ? "#8a9a7b" : "#97a789");
    ctx.beginPath(); ctx.arc(sx(gx), sy(gy), rad, 0, 7); ctx.fill();
    if (detailed && e > 2.2 && v > 0.82) { // pine dots on the high ground
      ctx.fillStyle = "rgba(38,84,52,0.85)";
      ctx.beginPath();
      ctx.moveTo(sx(gx), sy(gy) - 6); ctx.lineTo(sx(gx) - 4, sy(gy) + 3);
      ctx.lineTo(sx(gx) + 4, sy(gy) + 3); ctx.closePath(); ctx.fill();
    }
  }
  // drowned-land shallows tint
  ctx.fillStyle = "rgba(120,200,220,0.35)";
  for (let gy = 0; gy <= 34; gy += step) for (let gx = 0; gx <= 46; gx += step) {
    const depth = state.tide.level - elevationAt(gx, gy);
    if (depth > 0.12 && depth < 0.55) { ctx.beginPath(); ctx.arc(sx(gx), sy(gy), rad, 0, 7); ctx.fill(); }
  }
  // routes: dry pale, sandbagged tan, drowned red dashed
  for (const r of ROUTES) {
    const a = landmark(r.a), b = landmark(r.b);
    const drowned = state.tide.routeFlooded(r);
    ctx.strokeStyle = drowned ? "#e53935" : state.tide.isSandbagged(r.name) ? "#c9a86a" : "#fff3d6";
    ctx.lineWidth = detailed ? (drowned ? 3 : 3.6) : 2;
    ctx.setLineDash(drowned ? [7, 6] : []);
    ctx.beginPath(); ctx.moveTo(sx(a.x), sy(a.y)); ctx.lineTo(sx(b.x), sy(b.y)); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (detailed) { // district names lettered across the land
    ctx.textAlign = "center"; ctx.font = "italic bold 17px Georgia, serif";
    for (const [name, gx, gy] of DISTRICT_LABELS) {
      ctx.strokeStyle = "rgba(40,32,18,0.85)"; ctx.lineWidth = 3.4;
      ctx.strokeText(name.toUpperCase(), sx(gx), sy(gy));
      ctx.fillStyle = "rgba(255,244,214,0.92)";
      ctx.fillText(name.toUpperCase(), sx(gx), sy(gy));
    }
  }
  // landmarks: icon discs + names on the detailed map
  const icons = { post: "📬", tower: "🗼", chapel: "🔔", arcade: "🛒", mill: "⚙", dock: "⚓",
    dome: "🔭", house: "🍞", shed: "🛶", foundry: "⚒", garden: "🌿", clock: "🕰" };
  for (const l of LANDMARKS) {
    const flooded = state.tide.depthAt(l.x, l.y) > 0.12;
    ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), detailed ? 13 : 6, 0, 7);
    ctx.fillStyle = flooded ? "rgba(160,40,35,0.92)" : "rgba(255,248,225,0.95)"; ctx.fill();
    ctx.strokeStyle = state.targetId === l.id ? "#ffb300" : "#5d4a2a";
    ctx.lineWidth = state.targetId === l.id ? 3.4 : 1.6; ctx.stroke();
    if (detailed) {
      ctx.font = "14px system-ui"; ctx.textAlign = "center";
      ctx.fillText(icons[l.kind] || "•", sx(l.x), sy(l.y) + 5);
      ctx.font = "bold 13.5px system-ui";
      const label = l.name + (flooded ? " 🌊" : "");
      const tw = ctx.measureText(label).width;
      const lx = Math.max(x + tw / 2 + 3, Math.min(x + w - tw / 2 - 3, sx(l.x)));
      ctx.fillStyle = "rgba(20,30,40,0.78)";
      ctx.beginPath(); ctx.roundRect(lx - tw / 2 - 5, sy(l.y) + 15, tw + 10, 19, 6); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.fillText(label, lx, sy(l.y) + 29);
    }
  }
  if (detailed) { // lost letters still hidden, shards still dry
    ctx.font = "15px system-ui"; ctx.textAlign = "center";
    for (const l of LOST_LETTERS) {
      if (state.letters.has(l.id)) continue;
      ctx.fillText("✉", sx(l.x), sy(l.y) - 14);
    }
    ctx.fillStyle = "#7fe7ff"; ctx.font = "bold 14px system-ui";
    for (const s of TIDE_SHARDS) {
      if (state.shards.has(s.id) || state.tide.depthAt(s.x, s.y) > 0.12) continue;
      ctx.fillText("◆", sx(s.x), sy(s.y) + 5);
    }
  }
  // you, the courier
  ctx.fillStyle = "#e53935"; ctx.font = `bold ${detailed ? 24 : 16}px system-ui`; ctx.textAlign = "center";
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
  ctx.strokeText("★", sx(state.player.x), sy(state.player.y) + 7);
  ctx.fillText("★", sx(state.player.x), sy(state.player.y) + 7);
}

export function drawMinimap(ctx, x, y, w, h, state) {
  panel(ctx, x, y, w, h + 28);
  ctx.fillStyle = "#ffd76a"; ctx.font = "bold 14px system-ui"; ctx.textAlign = "left";
  ctx.fillText("🗺 VALE MAP · red=drowned", x + 10, y + 20);
  drawValeMap(ctx, x + 7, y + 27, w - 14, h - 7, state, false);
}

export function drawFullMap(ctx, W, H, state) {
  // parchment backdrop
  const bg = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 760);
  bg.addColorStop(0, "#f4e3bb"); bg.addColorStop(1, "#ddc08a");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#8a6d3b"; ctx.lineWidth = 5; ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.strokeStyle = "rgba(138,109,59,0.55)"; ctx.lineWidth = 1.6; ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.textAlign = "center"; ctx.fillStyle = "#4a3418";
  ctx.font = "bold 37px Georgia, serif";
  ctx.fillText("🗺 THE DROWNED VALE — every delivery raises the tide", W / 2, 66);
  ctx.font = "italic 18px Georgia, serif"; ctx.fillStyle = "#6d5230";
  ctx.fillText("Charted by the Lowtide Post Office · red dashes are roads the tide has taken · ★ is you", W / 2, 94);

  const mx = 292, my = 112, mw = 918, mh = 578;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 14); ctx.clip();
  drawValeMap(ctx, mx, my, mw, mh, state, true);
  ctx.restore();
  ctx.strokeStyle = "#8a6d3b"; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 14); ctx.stroke();

  // compass rose
  const cxp = mx + mw - 62, cyp = my + 64;
  ctx.save(); ctx.translate(cxp, cyp);
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(7, -7); ctx.lineTo(0, i % 2 ? -26 : -40); ctx.lineTo(-7, -7);
    ctx.closePath(); ctx.fillStyle = i % 2 ? "#b08d4f" : "#6d5230"; ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = "#4a3418"; ctx.font = "bold 20px Georgia, serif";
  ctx.fillText("N", cxp, cyp - 48);

  // left ledger: tide state + all 30 routes in two columns,
  // drowned in red, sandbagged in tan, dry in green
  ctx.textAlign = "left";
  ctx.fillStyle = "#4a3418"; ctx.font = "bold 19px Georgia, serif";
  ctx.fillText(`TIDE ${state.tide.level.toFixed(2)}m`, 36, 128);
  ctx.font = "15.5px system-ui"; ctx.fillStyle = "#5d4630";
  ctx.fillText(`${state.tide.delivered}/${PARCELS.length} parcels delivered`, 36, 152);
  ctx.fillText(`${state.tide.drownedRoutes().length}/${ROUTES.length} routes drowned`, 36, 174);
  ctx.fillText(`Low road home: ${state.tide.homeRouteDry() ? "DRY ✓" : "DROWNED ✗"}`, 36, 196);
  ctx.fillText(`District stamps: ${state.stamps.size}/6`, 36, 218);
  ctx.fillText(`✉ Lost letters: ${state.letters.size}/12`, 36, 240);
  ctx.fillText(`◆ Tide shards rescued: ${state.shards.size}/24`, 36, 262);
  // tide gauge
  ctx.fillStyle = "rgba(90,70,40,0.3)"; ctx.fillRect(36, 272, 228, 12);
  ctx.fillStyle = "#1f7d9e"; ctx.fillRect(36, 272, 228 * Math.min(1, state.tide.level / 7), 12);
  ctx.fillStyle = "#4a3418"; ctx.font = "bold 17px Georgia, serif";
  ctx.fillText("30 ROUTES", 36, 308);
  ctx.font = "11.5px system-ui";
  ROUTES.forEach((r, i) => {
    const drowned = state.tide.routeFlooded(r);
    const held = state.tide.isSandbagged(r.name);
    ctx.fillStyle = drowned ? "#b03028" : held ? "#8a6d1f" : "#2e5a34";
    const col = i < 15 ? 0 : 1, row = i % 15;
    ctx.fillText(`${drowned ? "🌊" : held ? "🧱" : "✓"} ${r.name}`, 36 + col * 128, 332 + row * 23);
  });
  ctx.textAlign = "center"; ctx.fillStyle = "#4a3418"; ctx.font = "italic 17px Georgia, serif";
  ctx.fillText("Gold ring = parcel target · M to close the chart and ride", W / 2, H - 38);
}
