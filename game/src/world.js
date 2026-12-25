// world.js — the drowned-vale town of Lowtide: 18 landmarks, 30 routes,
// 36 parcels, 6 districts, 36 villagers. Elevation decides what the
// tide can take: low causeways first, Bell Hill last.
export const TILE = 1;
export const WORLD_W = 46;
export const WORLD_H = 34;

// elevation in metres: harbour basin low, chapel hill high, terraced
// fields and a second eastern ridge so the vale reads as land with a
// flood eating it, not one flat sheet of water
export function elevationAt(x, y) {
  const hill = Math.exp(-(((x - 36) ** 2) + ((y - 8) ** 2)) / 90) * 5.2;
  const ridge = Math.exp(-(((x - 8) ** 2) + ((y - 26) ** 2)) / 70) * 3.4;
  const east = Math.exp(-(((x - 38) ** 2) + ((y - 25) ** 2)) / 80) * 3.1;
  const west = Math.exp(-(((x - 7) ** 2) + ((y - 9) ** 2)) / 90) * 2.7;
  const basin = -Math.exp(-(((x - 20) ** 2) + ((y - 17) ** 2)) / 110) * 1.55;
  const shore = (x + y) / (WORLD_W + WORLD_H) * 1.7;
  const terrace = Math.sin(x * 0.52 + y * 0.21) * Math.cos(y * 0.47 - x * 0.13) * 0.22;
  return 0.85 + hill + ridge + east + west + basin + shore + terrace;
}

export const LANDMARKS = [
  { id: "post",    name: "Lowtide Post Office", x: 21, y: 20, h: 3.2, hue: "#e8b34b", roof: "#8a4b2a", kind: "post",    district: "Harbour Flats" },
  { id: "lighthouse", name: "Gullspit Lighthouse", x: 4, y: 30, h: 7.5, hue: "#f2ede0", roof: "#c0392b", kind: "tower", district: "South Shore" },
  { id: "chapel",  name: "Chapel of the Ninth Bell", x: 36, y: 8, h: 6.0, hue: "#cfd8dc", roof: "#455a64", kind: "chapel", district: "Bell Hill" },
  { id: "market",  name: "Saltmarket Arcade", x: 25, y: 15, h: 3.8, hue: "#e07a5f", roof: "#6d3b2a", kind: "arcade", district: "Harbour Flats" },
  { id: "mill",    name: "Tidewheel Mill", x: 14, y: 22, h: 4.6, hue: "#b08968", roof: "#5d4037", kind: "mill", district: "Millrace" },
  { id: "ferry",   name: "Ferry Steps", x: 17, y: 27, h: 1.6, hue: "#7fb3b0", roof: "#2f5d5a", kind: "dock", district: "South Shore" },
  { id: "observatory", name: "Brass Observatory", x: 41, y: 5, h: 5.4, hue: "#90a4ae", roof: "#b87333", kind: "dome", district: "Bell Hill" },
  { id: "bakery",  name: "Mother Crumb Bakery", x: 28, y: 21, h: 2.8, hue: "#f4d58d", roof: "#a0522d", kind: "house", district: "Harbour Flats" },
  { id: "boathouse", name: "Kelp & Sons Boathouse", x: 10, y: 28, h: 3.0, hue: "#5d8a7a", roof: "#33473f", kind: "shed", district: "South Shore" },
  { id: "library", name: "Sunken Stacks Library", x: 31, y: 12, h: 4.2, hue: "#a3b18a", roof: "#3a5a40", kind: "arcade", district: "Bell Hill" },
  { id: "foundry", name: "Anchor Foundry", x: 8, y: 14, h: 4.8, hue: "#9c6644", roof: "#3e2723", kind: "foundry", district: "Millrace" },
  { id: "garden",  name: "Hanging Tide Gardens", x: 33, y: 24, h: 2.4, hue: "#81b29a", roof: "#2d6a4f", kind: "garden", district: "East Terraces" },
  { id: "clocktower", name: "Clocktower of Low Water", x: 24, y: 10, h: 6.4, hue: "#d9c7a7", roof: "#7a3b2e", kind: "clock", district: "Harbour Flats" },
  { id: "shipyard", name: "Eelgrass Shipyard", x: 12, y: 18, h: 3.4, hue: "#7a8b6f", roof: "#4a3b2a", kind: "shed", district: "Millrace" },
  { id: "saltpan", name: "Salt Pan Steps", x: 38, y: 18, h: 2.2, hue: "#f2ede0", roof: "#b87333", kind: "garden", district: "East Terraces" },
  { id: "tramdepot", name: "Sunken Tram Depot", x: 30, y: 29, h: 3.6, hue: "#9a7b9f", roof: "#46324e", kind: "arcade", district: "East Terraces" },
  { id: "widow", name: "Widow's Watch", x: 7, y: 21, h: 5.0, hue: "#e8dcc8", roof: "#5d4037", kind: "house", district: "Gullspit" },
  { id: "mussel", name: "Mussel Beds Market", x: 14, y: 31, h: 2.6, hue: "#6fa8a0", roof: "#2f5d5a", kind: "dock", district: "Gullspit" },
];

// 30 named routes; low=true routes drown first as the tide climbs
export const ROUTES = [
  ["post", "market", "Saltmarket Cut", true], ["post", "bakery", "Crumb Lane", true],
  ["post", "mill", "Millrace Low Road", true], ["post", "ferry", "Ferry Steps Road", true],
  ["market", "library", "Stacks Stair", false], ["library", "chapel", "Bell Hill Climb", false],
  ["chapel", "observatory", "Star Terrace Walk", false], ["bakery", "garden", "Terrace Steps", false],
  ["garden", "chapel", "Garden High Path", false], ["mill", "foundry", "Foundry Causeway", true],
  ["foundry", "boathouse", "Kelp Shore Track", true], ["boathouse", "lighthouse", "Gullspit Causeway", true],
  ["boathouse", "ferry", "Shore Boardwalk", true], ["ferry", "lighthouse", "South Shore Path", true],
  ["market", "bakery", "Arcade Alley", true], ["library", "garden", "East Terrace Road", false],
  ["mill", "market", "Canal Towpath", true], ["observatory", "garden", "Comet Ridge Trail", false],
  ["market", "clocktower", "Low Water Steps", true], ["clocktower", "library", "Clocktower Rise", false],
  ["mill", "shipyard", "Eelgrass Slipway", true], ["shipyard", "widow", "Widow's Lane", true],
  ["widow", "foundry", "Watch Hill Path", false], ["boathouse", "mussel", "Mussel Bed Walk", true],
  ["mussel", "ferry", "South Boardwalk", true], ["garden", "saltpan", "Salt Pan Climb", false],
  ["saltpan", "observatory", "White Steps", false], ["bakery", "tramdepot", "Tramline Hollow", true],
  ["tramdepot", "garden", "Depot Terrace", false], ["post", "tramdepot", "Post Office Hollow", true],
].map(([a, b, name, low]) => ({ a, b, name, low }));

export const DISTRICTS = ["Harbour Flats", "South Shore", "Bell Hill", "Millrace", "East Terraces", "Gullspit"];

// 36 parcels: each delivery is what raises the tide
const SENDERS = ["Widow Anka", "Old Ferryman", "Sister Bell", "Kelp & Sons", "Mother Crumb",
  "The Astronomer", "Anchor Foundry", "Tide Gardener", "Salt Merchant", "Mill Keeper",
  "Clock Keeper", "Tram Conductor"];
const GOODS = ["brass bell clapper", "sourdough starter", "star charts", "anchor chain",
  "dried kelp", "lamp oil", "tide tables", "wedding shoes", "seed packets", "ferry tokens",
  "copper kettle", "wool blankets", "glass floats", "ink bottles", "smoked eels", "clock gears",
  "salt blocks", "mussel ropes"];
export const PARCELS = Array.from({ length: 36 }, (_, i) => {
  const from = LANDMARKS[i % LANDMARKS.length];
  let to = LANDMARKS[(i * 5 + 3) % LANDMARKS.length];
  if (to.id === from.id) to = LANDMARKS[(i + 1) % LANDMARKS.length];
  return {
    id: i, from: from.id, to: to.id,
    sender: SENDERS[i % SENDERS.length], goods: GOODS[i % GOODS.length],
    weight: 1 + (i % 4), pay: 6 + ((i * 7) % 19),
  };
});

export const VEHICLES = [
  { id: "foot", name: "On foot", speed: 3.4, water: 0.55, icon: "👢" },
  { id: "bike", name: "Post bicycle", speed: 5.6, water: 0.25, icon: "🚲" },
  { id: "cart", name: "Hand cart", speed: 4.4, water: 0.8, icon: "🛒" },
  { id: "punt", name: "Tide punt (boat)", speed: 4.9, water: 99, icon: "⛵" },
];

export function landmark(id) { return LANDMARKS.find((l) => l.id === id); }

// district label anchors for the vale map (name -> map position)
export const DISTRICT_LABELS = [
  ["Bell Hill", 37, 4.6], ["Millrace", 10.5, 11.5], ["Harbour Flats", 23.5, 24.5],
  ["East Terraces", 38, 26.5], ["South Shore", 17.5, 31.5], ["Gullspit", 6.5, 24.5],
];

// deterministic scatter: cottages, pines, lamps, rocks, flower beds,
// crates and moored boats (seeded, same vale every run)
export function scatter() {
  let s = 20261224;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const items = [];
  for (let i = 0; i < 460; i++) {
    const x = 1 + rnd() * (WORLD_W - 2), y = 1 + rnd() * (WORLD_H - 2);
    if (LANDMARKS.some((l) => Math.abs(l.x - x) < 2.6 && Math.abs(l.y - y) < 2.6)) continue;
    const r = rnd();
    const kind = r < 0.30 ? "house" : r < 0.56 ? "pine" : r < 0.67 ? "lamp"
      : r < 0.76 ? "rock" : r < 0.87 ? "flowers" : r < 0.94 ? "crate" : "boat";
    items.push({ x, y, kind,
      h: 0.8 + rnd() * 1.9,
      hue: ["#e6ccb2", "#ddb892", "#b7b7a4", "#cb997e", "#a5a58d", "#e8d8c8"][i % 6],
      roof: ["#7a4a35", "#8a4b2a", "#5d6e5a", "#6d4c5e", "#455a64"][i % 5] });
  }
  return items;
}
