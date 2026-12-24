// tide.js — THE RULE: every parcel you deliver raises the tide.
// Low roads drown first; the high road home stays dry longest.
import { elevationAt, ROUTES, landmark } from "./world.js";

export const TIDE_PER_PARCEL = 0.28;   // metres of tide per delivery
export const TIDE_START = 0.15;

export class Tide {
  constructor() { this.level = TIDE_START; this.delivered = 0; this.history = [TIDE_START]; }
  deliver() {
    this.delivered += 1;
    this.level = +(TIDE_START + this.delivered * TIDE_PER_PARCEL).toFixed(2);
    this.history.push(this.level);
    return this.level;
  }
  depthAt(x, y) { return Math.max(0, this.level - elevationAt(x, y)); }
  isFlooded(x, y) { return this.depthAt(x, y) > 0.12; }
  // a route drowns when its lowest midpoint goes under
  routeFlooded(route) {
    const a = landmark(route.a), b = landmark(route.b);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    return this.depthAt(mx, my) > 0.1;
  }
  drownedRoutes() { return ROUTES.filter((r) => this.routeFlooded(r)); }
  dryRoutes() { return ROUTES.filter((r) => !this.routeFlooded(r)); }
  // can the courier still get home to the Post Office on dry land?
  homeRouteDry() {
    return ROUTES.some((r) => (r.a === "post" || r.b === "post") && !this.routeFlooded(r));
  }
  forecastNext() {
    const next = this.level + TIDE_PER_PARCEL;
    const probe = new Tide(); probe.level = next;
    return ROUTES.filter((r) => !this.routeFlooded(r) && probe.routeFlooded(r)).map((r) => r.name);
  }
}
