// tide.js — THE RULE: every parcel you deliver raises the tide.
// Low roads drown first; the high road home stays dry longest.
// Sandbagging a road buys it two more deliveries of dry life.
import { elevationAt, ROUTES, landmark } from "./world.js";

export const TIDE_PER_PARCEL = 0.19;   // metres of tide per delivery (36 parcels)
export const TIDE_START = 0.15;
export const SANDBAG_COST = 30;        // coins to hold one road for 2 deliveries
export const SANDBAG_LIFT = 0.38;     // metres of protection a sandbag wall adds

export class Tide {
  constructor() {
    this.level = TIDE_START;
    this.delivered = 0;
    this.history = [TIDE_START];
    this.sandbagged = new Map();       // route name -> tide level it survives to
  }
  deliver() {
    this.delivered += 1;
    this.level = +(TIDE_START + this.delivered * TIDE_PER_PARCEL).toFixed(2);
    this.history.push(this.level);
    return this.level;
  }
  depthAt(x, y) { return Math.max(0, this.level - elevationAt(x, y)); }
  isFlooded(x, y) { return this.depthAt(x, y) > 0.12; }
  // a route drowns when its lowest midpoint goes under (sandbags lift it)
  routeFlooded(route, atLevel = this.level) {
    const held = this.sandbagged.get(route.name);
    if (held !== undefined && atLevel <= held) return false;
    const a = landmark(route.a), b = landmark(route.b);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    return atLevel - elevationAt(mx, my) > 0.1;
  }
  drownedRoutes() { return ROUTES.filter((r) => this.routeFlooded(r)); }
  dryRoutes() { return ROUTES.filter((r) => !this.routeFlooded(r)); }
  // can the courier still get home to the Post Office on dry land?
  homeRouteDry() {
    return ROUTES.some((r) => (r.a === "post" || r.b === "post") && !this.routeFlooded(r));
  }
  // which roads the very next delivery kills
  forecastNext() { return this.forecastChain(1)[0]; }
  // the causal chain ahead: roads killed by delivery +1, +2, +3, ...
  forecastChain(steps = 3) {
    const chain = [];
    let prev = new Set(this.drownedRoutes().map((r) => r.name));
    for (let i = 1; i <= steps; i++) {
      const at = this.level + i * TIDE_PER_PARCEL;
      const drowned = ROUTES.filter((r) => this.routeFlooded(r, at));
      chain.push(drowned.filter((r) => !prev.has(r.name)).map((r) => r.name));
      prev = new Set(drowned.map((r) => r.name));
    }
    return chain;
  }
  // spend coins, hold one named road above water for two more deliveries
  sandbag(routeName) {
    this.sandbagged.set(routeName, +(this.level + SANDBAG_LIFT).toFixed(2));
  }
  isSandbagged(routeName) {
    const held = this.sandbagged.get(routeName);
    return held !== undefined && this.level <= held;
  }
}
