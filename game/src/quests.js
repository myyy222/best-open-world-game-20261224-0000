// quests.js — the vale beyond the parcel run: 12 lost letters the
// flood scattered (recover with F at their landmark, each tells one
// line of the vale's story) and 24 tide shards stranded on low
// ground. Shards are the tide's clock made visible: every delivery
// raises the water over more of them, so a shard you skip early is a
// shard the tide keeps. Collect them on foot before they drown.
import { landmark } from "./world.js";

// 12 lost letters, one hidden at twelve of the eighteen landmarks
export const LOST_LETTERS = [
  { at: "lighthouse", title: "The Keeper's Last Log",
    line: "Day 40: the sea came up the stairs to ask for its letters back." },
  { at: "chapel", title: "A Wedding, Postponed",
    line: "We will marry on Bell Hill, above whatever the water decides." },
  { at: "mill", title: "The Mill Keeper's IOU",
    line: "Owe the tide one wheel, one race, and every dry morning since." },
  { at: "foundry", title: "Anchor, Unclaimed",
    line: "Cast for a ship that now sails the market square at high water." },
  { at: "library", title: "Marginalia, Page 9",
    line: "The stacks were sunk before we were. We just shelve lower now." },
  { at: "observatory", title: "Star Chart, Waterstained",
    line: "The comet returns in nine years. Bring a boat to the roof." },
  { at: "tramdepot", title: "Last Tram, No. 6",
    line: "The 6:10 to East Terraces now departs from the punt dock." },
  { at: "widow", title: "Widow Anka to the Ferryman",
    line: "You rowed my husband home through worse. Row my letters too." },
  { at: "boathouse", title: "Kelp & Sons, Price List",
    line: "Punts by the hour. Dry feet extra. No refunds at high tide." },
  { at: "garden", title: "The Tide Gardener's Almanac",
    line: "Plant salt beans where the water was. Harvest where it will be." },
  { at: "clocktower", title: "Low Water, Kept",
    line: "I wind the clock for a town that tells time by drowning roads." },
  { at: "mussel", title: "Mussel Beds, Deed Of",
    line: "The beds belong to whoever can still reach them. That is you." },
].map((l, i) => ({ id: i, ...l, x: landmark(l.at).x + 1.6, y: landmark(l.at).y + 1.2 }));

export const LETTER_PAY = 15;   // coins per recovered letter
export const SHARD_PAY = 5;     // coins per tide shard rescued dry

// 24 tide shards on the low ground between landmarks: glowing
// sea-glass the last ebb left behind. Each sits at a known height,
// so the forecast chain is also a shard death-watch.
const SHARD_SPOTS = [
  [19, 23], [23, 18], [16, 25], [27, 17], [13, 20], [22, 26],
  [29, 14], [10, 24], [25, 23], [18, 15], [31, 20], [8, 18],
  [35, 15], [15, 29], [21, 12], [33, 27], [12, 15], [28, 25],
  [6, 27], [37, 21], [20, 30], [26, 11], [17, 20], [30, 17],
];
export const TIDE_SHARDS = SHARD_SPOTS.map(([x, y], i) => ({ id: i, x, y }));

// storm squalls: every eighth delivery the vale weather turns —
// rain for twenty seconds, headwind slows bicycle and cart, the
// punt rides it out. Weather is a cost of delivering, like the tide.
export const STORM_EVERY = 8;       // deliveries between squalls
export const STORM_SECONDS = 20;
export function stormDue(delivered) {
  return delivered > 0 && delivered % STORM_EVERY === 0;
}
