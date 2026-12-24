# best-open-world-game-20261224-0000

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/myyy222/best-open-world-game-20261224-0000/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/myyy222/best-open-world-game-20261224-0000/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**LOWTIDE POST — every parcel you deliver raises the tide and drowns the
low road home** · 12 landmarks · 18 routes · 24 parcels · 6 districts ·
4 ways to travel.

You are the post courier of a drowned-vale town: Gullspit Lighthouse,
the Chapel of the Ninth Bell, Saltmarket Arcade, the Tidewheel Mill and
eight more landmarks across six districts, joined by 18 named routes.
Deliver 24 parcels on foot, by post bicycle, by hand cart or by tide
punt — but every delivery raises the tide by 0.28 m. Low roads drown
first, the causal ledger and vale map show exactly which route the next
parcel will kill, villagers flee to dry landmarks, and by the last
parcels the punt is the road. Plan the order, watch the forecast, and
take the high road home.

Source is split by job: `game/src/world.js` (landmarks, routes, parcels,
districts, vehicles), `game/src/tide.js` (the one rule: delivery →
tide → drowned routes), `game/src/render.js` (isometric pseudo-3D town,
one sun, long shadows), `game/src/hud.js` (causal ledger, task card,
vale map), `game/src/audio.js` (synthesised bells and splashes),
`game/src/main.js` (courier, vehicles, villagers, delivery loop).

## Run it

```sh
node serve.ts
# then open http://localhost:8080 — WASD move, E deliver, V vehicle, M map, N night
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
