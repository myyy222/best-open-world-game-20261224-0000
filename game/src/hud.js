// hud.js — every number tells the causal story: parcels → tide →
// drowned roads, the 3-delivery forecast chain, district stamps, and
// the sandbag choice each delivery forces on you. Plus the vale map.
import { LANDMARKS, ROUTES, PARCELS, VEHICLES, DISTRICT_LABELS, landmark, elevationAt } from "./world.js";
import { TIDE_PER_PARCEL, SANDBAG_COST } from "./tide.js";

export const MECHANISM = "EVERY PARCEL YOU DELIVER RAISES THE TIDE AND DROWNS THE LOW ROAD HOME";

function panel(ctx, x, y, w, h, fill = "rgba(16,28,40,0.88)") {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, 13); ctx.fill();
  ctx.strokeStyle = "rgba(255,215,106,0.6)"; ctx.lineWidth = 1.6; ctx.stroke();
}

export function drawHud(ctx, W, H, state) {
  const { tide, parcel, coins, vehicle, banner } = state;
  // mechanism banner across the top — readable in 3 seconds
  panel(ctx, 22, 13, W - 44, 56, "rgba(122,32,24,0.93)");
  ctx.textAlign = "center"; ctx.fillStyle = "#fff";
  ctx.font = "bold 24px system-ui, sans-serif";
  ctx.fillText("🌊 " + MECHANISM, W / 2, 51);

  // left: causal ledger with the forecast chain and district stamps
  panel(ctx, 15, 82, 398, 272);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffd76a";
  ctx.font = "bold 20px system-ui"; ctx.fillText("📬 LOWTIDE POST — causal ledger", 31, 112);
  ctx.fillStyle = "#fff"; ctx.font = "17px system-ui";
  const drowned = tide.drownedRoutes().length;
  const lines = [
    `Parcels delivered: ${tide.delivered} / ${PARCELS.length}   (+${TIDE_PER_PARCEL}m tide each)`,
    `Tide level: ${tide.level.toFixed(2)} m  ▲ rising with every delivery`,
    `Routes drowned: ${drowned} / ${ROUTES.length}  (low roads first)`,
    `Low road home: ${tide.homeRouteDry() ? "DRY ✓" : "DROWNED ✗ — high road!"}`,
    `Coins: ${coins}   Vehicle: ${VEHICLES.find(v => v.id === vehicle).icon} ${VEHICLES.find(v => v.id === vehicle).name}`,
  ];
  lines.forEach((s, i) => ctx.fillText(s, 31, 141 + i * 26));
  // tide gauge with road-height ticks
  ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(31, 268, 366, 11);
  ctx.fillStyle = "#29b6f6"; ctx.fillRect(31, 268, 366 * Math.min(1, tide.level / 5), 11);
  ctx.fillStyle = "rgba(255,255,255,0.65)"; ctx.font = "11px system-ui";
  for (let m = 1; m <= 4; m++) ctx.fillText(m + "m", 27 + 366 * m / 5, 294);
  // forecast chain: what deliveries +1 +2 +3 will kill
  ctx.font = "bold 14.5px system-ui"; ctx.fillStyle = "#ffcc9e";
  const chain = tide.forecastChain(3);
  const chainText = chain.map((names, i) =>
    `+${i + 1}: ${names.length ? names[0].replace(/ Road| Causeway| Track| Lane| Cut| Walk| Path| Trail| Stair| Climb| Steps| Alley| Towpath| Boardwalk/, "") + (names.length > 1 ? ` +${names.length - 1}` : "") : "—"}`).join("   ");
  ctx.fillText("⏳ Next drownings  " + chainText, 31, 316);
  // district stamps collected by delivering there
  ctx.font = "15.5px system-ui"; ctx.fillStyle = "#cfe3ee";
  const stamps = [...state.stamps].map((d) => "✉" + d.split(" ")[0]).join("  ");
  ctx.fillText(`District stamps ${state.stamps.size}/6: ${stamps || "deliver to collect"}`, 31, 340);

  // right: current task card
  panel(ctx, W - 366, 82, 351, 164);
  ctx.fillStyle = "#ffd76a"; ctx.font = "bold 20px system-ui";
  ctx.fillText(parcel ? "🎯 CURRENT PARCEL" : "🎯 ALL PARCELS DELIVERED", W - 348, 112);
  ctx.fillStyle = "#fff"; ctx.font = "17.5px system-ui";
  if (parcel) {
    const to = landmark(parcel.to);
    ctx.fillText(`${parcel.goods} for ${parcel.sender}`, W - 348, 143);
    ctx.fillText(`→ ${to.name} (${to.district})`, W - 348, 172);
    ctx.fillText(`Pay ${parcel.pay} coins · tide +${TIDE_PER_PARCEL}m on delivery`, W - 348, 201);
    const next = tide.forecastNext();
    ctx.fillStyle = next.length ? "#ff9e80" : "#a5d6a7";
    const warn = next.length ? `⚠ Next delivery drowns ${next[0]}` : "Next delivery drowns no road — yet";
    let wfs = 16; ctx.font = `bold ${wfs}px system-ui`;
    while (ctx.measureText(warn).width > 322 && wfs > 11) { wfs -= 0.5; ctx.font = `bold ${wfs}px system-ui`; }
    ctx.fillText(warn, W - 348, 230);
  } else {
    ctx.fillText("The whole vale is under water.", W - 348, 143);
    ctx.fillText("You did that, one parcel at a time.", W - 348, 172);
  }

  drawMinimap(ctx, W - 228, H - 272, 213, 196, state);

  // bottom strip: volume + controls
  panel(ctx, 15, H - 50, W - 30, 37, "rgba(16,28,40,0.8)");
  ctx.fillStyle = "#ffe9b0"; ctx.font = "bold 16px system-ui"; ctx.textAlign = "center";
  ctx.fillText("12 landmarks · 18 routes · 24 parcels · 6 districts · 4 ways to travel (foot / bicycle / cart / punt)   —   WASD move · E deliver · V vehicle · M map · N night", W / 2, H - 26);

  if (banner) { // delivery moment splash
    ctx.textAlign = "center";
    let bfs = 35; ctx.font = `bold ${bfs}px system-ui`;
    while (ctx.measureText(banner).width > W - 130 && bfs > 20) { bfs -= 2; ctx.font = `bold ${bfs}px system-ui`; }
    ctx.fillStyle = "rgba(10,42,64,0.88)";
    const wpx = ctx.measureText(banner).width + 58;
    ctx.beginPath(); ctx.roundRect(W / 2 - wpx / 2, 364, wpx, 66, 15); ctx.fill();
    ctx.strokeStyle = "rgba(140,220,255,0.7)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffd76a"; ctx.fillText(banner, W / 2, 364 + 46);
  }

  if (state.choice) drawSandbagChoice(ctx, W, H, state);
}

// the decision every delivery forces: pay to hold a road, or watch it drown
function drawSandbagChoice(ctx, W, H, state) {
  const road = state.choice;
  const w = 620, h = 118, x = W / 2 - w / 2, y = H - 196;
  panel(ctx, x, y, w, h, "rgba(46,32,18,0.94)");
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd76a"; ctx.font = "bold 21px system-ui";
  ctx.fillText(`🧱 The next parcel drowns ${road}. Hold it?`, W / 2, y + 34);
  ctx.font = "bold 18px system-ui";
  ctx.fillStyle = state.coins >= SANDBAG_COST ? "#a5d6a7" : "#8a8a8a";
  ctx.fillText(`[1] Sandbag it — ${SANDBAG_COST} coins, dry for 2 more deliveries`, W / 2, y + 68);
  ctx.fillStyle = "#ff9e80";
  ctx.fillText("[2] Let it drown — take the high road / the punt", W / 2, y + 98);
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
  // landmass from the real elevation field, soft overlapping discs
  const step = detailed ? 0.55 : 1.1, rad = (w / 46) * step * 1.3;
  for (let gy = 0; gy <= 34; gy += step) for (let gx = 0; gx <= 46; gx += step) {
    const e = elevationAt(gx, gy);
    if (state.tide.level - e > 0.12) continue;              // under water
    ctx.fillStyle = e < 0.62 ? "#ecd9a8" : e < 1.4 ? "#a8bf6e" : e < 2.6 ? "#7fae5c" : "#8a9a7b";
    ctx.beginPath(); ctx.arc(sx(gx), sy(gy), rad, 0, 7); ctx.fill();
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
    dome: "🔭", house: "🍞", shed: "🛶", foundry: "⚒", garden: "🌿" };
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

  // left ledger: tide state + all 18 routes, drowned struck through in red
  ctx.textAlign = "left";
  ctx.fillStyle = "#4a3418"; ctx.font = "bold 19px Georgia, serif";
  ctx.fillText(`TIDE ${state.tide.level.toFixed(2)}m`, 40, 128);
  ctx.font = "15.5px system-ui"; ctx.fillStyle = "#5d4630";
  ctx.fillText(`${state.tide.delivered}/24 parcels delivered`, 40, 152);
  ctx.fillText(`${state.tide.drownedRoutes().length}/18 routes drowned`, 40, 174);
  ctx.fillText(`Low road home: ${state.tide.homeRouteDry() ? "DRY ✓" : "DROWNED ✗"}`, 40, 196);
  // tide gauge
  ctx.fillStyle = "rgba(90,70,40,0.3)"; ctx.fillRect(40, 208, 220, 12);
  ctx.fillStyle = "#1f7d9e"; ctx.fillRect(40, 208, 220 * Math.min(1, state.tide.level / 5), 12);
  ctx.fillStyle = "#4a3418"; ctx.font = "bold 17px Georgia, serif";
  ctx.fillText("18 ROUTES", 40, 252);
  ctx.font = "15px system-ui";
  ROUTES.forEach((r, i) => {
    const drowned = state.tide.routeFlooded(r);
    const held = state.tide.isSandbagged(r.name);
    ctx.fillStyle = drowned ? "#b03028" : held ? "#8a6d1f" : "#2e5a34";
    ctx.fillText(`${drowned ? "🌊" : held ? "🧱" : "✓"} ${r.name}`, 40, 278 + i * 23.5);
  });
  ctx.textAlign = "center"; ctx.fillStyle = "#4a3418"; ctx.font = "italic 17px Georgia, serif";
  ctx.fillText("Gold ring = parcel target · M to close the chart and ride", W / 2, H - 38);
}
