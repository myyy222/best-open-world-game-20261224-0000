// hud.js — every number tells the causal story: parcels → tide → drowned roads.
import { LANDMARKS, ROUTES, PARCELS, VEHICLES, landmark, elevationAt } from "./world.js";
import { TIDE_PER_PARCEL } from "./tide.js";

export const MECHANISM = "EVERY PARCEL YOU DELIVER RAISES THE TIDE AND DROWNS THE LOW ROAD HOME";

function panel(ctx, x, y, w, h, fill = "rgba(18,28,38,0.86)") {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,215,106,0.55)"; ctx.lineWidth = 1.5; ctx.stroke();
}

export function drawHud(ctx, W, H, state) {
  const { tide, parcel, coins, vehicle, banner } = state;
  // mechanism banner across the top — readable in 3 seconds
  panel(ctx, 24, 14, W - 48, 54, "rgba(120,32,24,0.92)");
  ctx.textAlign = "center"; ctx.fillStyle = "#fff";
  ctx.font = "bold 23px system-ui, sans-serif";
  ctx.fillText("🌊 " + MECHANISM, W / 2, 50);

  // left: causal ledger
  panel(ctx, 16, 84, 372, 196);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffd76a";
  ctx.font = "bold 19px system-ui"; ctx.fillText("📬 LOWTIDE POST — causal ledger", 32, 114);
  ctx.fillStyle = "#fff"; ctx.font = "16px system-ui";
  const drowned = tide.drownedRoutes().length;
  const lines = [
    `Parcels delivered: ${tide.delivered} / ${PARCELS.length}   (+${TIDE_PER_PARCEL}m tide each)`,
    `Tide level: ${tide.level.toFixed(2)} m  ▲ rising with every delivery`,
    `Routes drowned: ${drowned} / ${ROUTES.length}  (low roads first)`,
    `Low road home: ${tide.homeRouteDry() ? "DRY ✓" : "DROWNED ✗ — take the high road!"}`,
    `Coins earned: ${coins}   Vehicle: ${VEHICLES.find(v => v.id === vehicle).icon} ${VEHICLES.find(v => v.id === vehicle).name}`,
  ];
  lines.forEach((s, i) => ctx.fillText(s, 32, 146 + i * 27));
  // tide gauge
  ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(32, 262, 340, 10);
  ctx.fillStyle = "#29b6f6"; ctx.fillRect(32, 262, 340 * Math.min(1, tide.level / 5), 10);

  // right: current task card
  panel(ctx, W - 352, 84, 336, 150);
  ctx.fillStyle = "#ffd76a"; ctx.font = "bold 19px system-ui";
  ctx.fillText(parcel ? "🎯 CURRENT PARCEL" : "🎯 ALL PARCELS DELIVERED", W - 336, 114);
  ctx.fillStyle = "#fff"; ctx.font = "17px system-ui";
  if (parcel) {
    const to = landmark(parcel.to);
    ctx.fillText(`${parcel.goods} for ${parcel.sender}`, W - 336, 144);
    ctx.fillText(`→ ${to.name} (${to.district})`, W - 336, 172);
    ctx.fillText(`Pay ${parcel.pay} coins · tide +${TIDE_PER_PARCEL}m on delivery`, W - 336, 200);
    const next = tide.forecastNext();
    ctx.fillStyle = next.length ? "#ff9e80" : "#a5d6a7"; ctx.font = "bold 15px system-ui";
    ctx.fillText(next.length ? `⚠ Next delivery drowns ${next[0]}` : "Next delivery drowns no road — yet", W - 336, 224);
  } else {
    ctx.fillText("The whole vale is under water.", W - 336, 144);
    ctx.fillText("You did that, one parcel at a time.", W - 336, 172);
  }

  drawMinimap(ctx, W - 252, H - 252, 236, 236, state);

  // bottom strip: volume + controls
  panel(ctx, 16, H - 52, W - 32, 38, "rgba(18,28,38,0.78)");
  ctx.fillStyle = "#ffe9b0"; ctx.font = "bold 16px system-ui"; ctx.textAlign = "center";
  ctx.fillText("12 landmarks · 18 routes · 24 parcels · 6 districts · 4 ways to travel (foot / bicycle / cart / punt)   —   WASD move · E deliver · V vehicle · M map · N night", W / 2, H - 27);

  if (banner) { // delivery moment splash
    ctx.textAlign = "center";
    let bfs = 40; ctx.font = `bold ${bfs}px system-ui`;
    while (ctx.measureText(banner).width > W - 140 && bfs > 20) { bfs -= 2; ctx.font = `bold ${bfs}px system-ui`; }
    ctx.fillStyle = "rgba(10,40,60,0.85)";
    const wpx = ctx.measureText(banner).width + 56;
    ctx.beginPath(); ctx.roundRect(W / 2 - wpx / 2, H * 0.365, wpx, 66, 14); ctx.fill();
    ctx.fillStyle = "#ffd76a"; ctx.fillText(banner, W / 2, H * 0.365 + 46);
  }
}

export function drawMinimap(ctx, x, y, w, h, state) {
  panel(ctx, x, y, w, h + 26);
  ctx.fillStyle = "#ffd76a"; ctx.font = "bold 15px system-ui"; ctx.textAlign = "left";
  ctx.fillText(w > 400 ? "🗺 VALE MAP — blue = drowned, red = drowned route" : "🗺 VALE MAP", x + 12, y + 22);
  const sx = (wx) => x + 10 + (wx / 46) * (w - 20);
  const sy = (wy) => y + 32 + (wy / 34) * (h - 14);
  for (let gx = 0; gx < 46; gx += 2) for (let gy = 0; gy < 34; gy += 2) {
    const e = elevationAt(gx, gy);
    ctx.fillStyle = state.tide.level - e > 0.12 ? "#1b6a8a" : e < 0.75 ? "#e3cf9f" : e < 2.4 ? "#74a354" : "#8a9a7b";
    ctx.fillRect(sx(gx), sy(gy), (w - 20) / 23, (h - 14) / 17);
  }
  for (const r of ROUTES) {
    const a = landmark(r.a), b = landmark(r.b);
    ctx.strokeStyle = state.tide.routeFlooded(r) ? "#e53935" : "#fff8e1";
    ctx.lineWidth = state.tide.routeFlooded(r) ? 2.4 : 1.6;
    ctx.beginPath(); ctx.moveTo(sx(a.x), sy(a.y)); ctx.lineTo(sx(b.x), sy(b.y)); ctx.stroke();
  }
  for (const l of LANDMARKS) {
    ctx.fillStyle = state.targetId === l.id ? "#ffd76a" : "#263238";
    ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), state.targetId === l.id ? 5 : 3.2, 0, 7); ctx.fill();
  }
  ctx.fillStyle = "#e53935"; ctx.font = "bold 16px system-ui"; ctx.textAlign = "center";
  ctx.fillText("★", sx(state.player.x), sy(state.player.y) + 5);
}

export function drawFullMap(ctx, W, H, state) {
  ctx.fillStyle = "rgba(10,20,30,0.94)"; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#ffd76a"; ctx.font = "bold 34px system-ui"; ctx.textAlign = "center";
  ctx.fillText("🗺 THE DROWNED VALE — every delivery raises the tide", W / 2, 58);
  drawMinimap(ctx, 330, 84, 900, 540, state);
  ctx.fillStyle = "#fff"; ctx.font = "18px system-ui";
  ctx.fillText(`Tide ${state.tide.level.toFixed(2)}m · ${state.tide.drownedRoutes().length}/${ROUTES.length} routes drowned · red = drowned route · ★ = you · gold dot = parcel target · M to close`, W / 2, H - 36);
  // district + route legend
  ctx.textAlign = "left"; ctx.font = "bold 16px system-ui"; ctx.fillStyle = "#ffd76a";
  ctx.fillText("18 ROUTES", 24, 120);
  ctx.font = "13.5px system-ui";
  ROUTES.forEach((r, i) => {
    ctx.fillStyle = state.tide.routeFlooded(r) ? "#ff8a80" : "#c8e6c9";
    ctx.fillText(`${state.tide.routeFlooded(r) ? "🌊" : "✓"} ${r.name}`, 24, 148 + i * 24);
  });
}
