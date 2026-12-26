# best-open-world-game-20261224-0000

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/myyy222/best-open-world-game-20261224-0000/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/myyy222/best-open-world-game-20261224-0000/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**LOWTIDE POST — every parcel you deliver raises the tide and drowns the
low road home** · 18 landmarks · 30 routes · 36 parcels · 12 lost
letters · 24 tide shards · 6 districts · 36 villagers · 4 ways to travel.

You are the post courier of a drowned-vale town: Gullspit Lighthouse,
the Chapel of the Ninth Bell, Saltmarket Arcade, the Tidewheel Mill,
the Clocktower of Low Water, the Sunken Tram Depot and twelve more
landmarks across six districts, joined by 30 named routes.
Deliver 36 parcels on foot, by post bicycle, by hand cart or by tide
punt — but every delivery raises the tide by 0.19 m. Low roads drown
first; the causal ledger forecasts which roads deliveries +1, +2 and
+3 will kill, and each delivery forces a choice: spend 30 coins to
sandbag the threatened road dry for two more deliveries, or let it
drown and reroute. Collect a district stamp for each of the six
districts you deliver into, watch villagers hoist their bundles and
flee to dry landmarks, and by the last parcels the punt is the road.
Beyond the parcel run, twelve lost letters hide at twelve landmarks
(F to recover — each tells one line of the vale's story), and 24
glowing tide shards sit on the low ground: rescue them dry, because
every delivery raises the water over more of them and a drowned
shard is gone for good. Every eighth delivery brings a rain squall
whose headwind slows bicycle and cart while the punt rides it out.
Plan the order, watch the forecast, and take the high road home.

Source is split by job: `game/src/world.js` (landmarks, routes, parcels,
districts, vehicles, scatter), `game/src/tide.js` (the one rule:
delivery → tide → drowned routes, forecast chain, sandbags),
`game/src/render.js` (isometric pseudo-3D vale: horizon hills and sea,
extruded landmarks, causeways, floodwater), `game/src/quests.js` (12 lost
letters, 24 tide shards on the tide's clock, storm squalls),
`game/src/hud.js` (causal
ledger, task card, sandbag choice, parchment vale map),
`game/src/audio.js` (synthesised bells and splashes),
`game/src/main.js` (courier, vehicles, villagers, delivery loop).

## Run it

```sh
node serve.ts
# then open http://localhost:8080 — WASD move, E deliver, F lost letter, V vehicle, M map, N night, 1/2 sandbag choice
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
