# TIDEBELL — Ring the Deep, Read the Surge

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/xiaorong24sm/makefun-tidebell/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/xiaorong24sm/makefun-tidebell/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

Your lure is a small brass bell. Cast it into dark water, then **ring it**: a sonar
ring rolls outward, fish fade from shadow into species, and every species answers
the bell differently — curious fish turn toward it (heart), shy fish dart away
(eye) but creep back to a quiet, un-rung bell, bold predators charge it
(bolt), lazy fish only stir for a close ring (moon). Steer the bell, read the water, hook the bite, then win the tension duel:
hold to reel, release through the telegraphed surge, keep the needle in the green.

## The honest equation

**48 species = 8 spots x 6 species** (one legendary per spot) · **4 day phases**
(Dawn / Noon / Dusk / Night, species keep their own hours) · **8 spot currents**
(one per spot, strength scaled by phase) · **4 size grades** (S / M / L /
TROPHY by weight percentile) · **20 gear items** (8 rods + 4 bells + 8 baits, each a distinct mechanism) ·
**24 rotating harbor orders** · **24 medals** (first legendary, trophy x5,
journal 12/24/36/48, combo x8, Golden Hour 1000, shy whisperer, night owl,
current rider, order master, perfect hooks, feint reader, all 8 spots and
more, each a real tracked counter with live progress) · **24 Harbor Tales**
(field-note commentary unlocked by real tracked events: journal 6/18/30/42,
one whole spot, trophy-crowned and legendary species, shy/bold/night/phase/
current catches, orders, Daily Tides, perfect hooks, combo x6, Golden Hour
par 500, sales, gear, spots, medals) · **collection 96 = 48 species stamps +
24 medals + 24 tales**, with live completion % in the HUD, journal, medals
and tales panels and a spec strip along the bottom of every screen · a date-seeded
**Daily Tide** target in water you have unlocked (species + spot + phase,
bonus once per local day) ·
a 90-second **Golden Hour** scored mode with combo multiplier. Every number
is real, playable content defined in `game/src/data.js` and `game/src/sim.js`.

Spots: Reed Shallows, Lantern Pier, Kelp Cathedral, Sunken Chapel, Ice Shelf,
Midnight Trench, Ember Falls (volcanic warm springs: steam, obsidian columns,
twin falls), Paper Moon Bay (pale moonlit shallows, origami boats, silver
fish) — each with its own palette, scenery, depth bands, species, and
current. The current (arrow + gentle/moderate/strong chip, drifting streaks in
the water) pushes your bell and the fish; steering against it is part of the
skill, the Tide Bell resists the drift and its ring pushes the current back
for two seconds, and rich bait makes fish hold against the flow. The tide forecast in the spot chip and the tide chart in Orders tell
you the next phase and whether the current is easing or building. Every catch
grades S / M / L / TROPHY: the grade rides on the catch card and ledger, a
trophy pays a +35% bonus and crowns its journal entry beside your best weight.
Sell the day's crate from the ledger (the settlement total is priced on the
panel and on every catch banner: +N coins, TROPHY +35%, NEW STAMP; the ledger
also breaks the crate down by rarity, names the best fish's share, and shows
order, Daily Tide and collection progress beside the sell button), finish
orders and the Daily Tide for bonus coins, chase the 24 medals and 24 Harbor
Tales in their panels, buy gear
that changes the rules, not just power: Swift Reel (+25% reel, hotter tension),
Sonarwood (ring +35%), Tension Sage (green band to 86), Surge Anchor (surge -6%, run -15%), Crit Hook (perfect window x2, combo +2), Deepcaller (deep fish gather,
+25% value), Legend Bane (fish tire from 10s); Echo Bell (reveal lasts twice
as long), Lull Bell (shy fish stay calm in the ring, lazy fish wake from
farther), Tide Bell (drift resisted, ring pushes the current back); Glow Worm
(night attraction), Honey Moth (curious approach faster), Blood Shrimp (bold
charge), Stillwater Seed (shy fish stay calm), Luck Pearl (rare/trophy luck),
Feast Cake (bigger grades), Species Charm (draws Daily/order species) — plus
Willow/Brass/Crumb starters. Equipped rod + bell + bait show in the HUD chip,
and stamp all 48 silhouettes into the journal. Progress saves locally.

## How to play

1. **Aim and cast** — mouse aims, Click / Space casts the bell.
2. **Steer and ring** — the bell swims toward your pointer (or arrow keys)
   while the spot current pushes it sideways. Click / Space rings it:
   revealed fish show name and reaction icon, then fade.
3. **Hook** — on **BITE!**, press Space / Click fast. Under 0.35s is a
   PERFECT hook and raises your combo.
4. **Reel** — HOLD Space / mouse to reel; the rod bends under load and the
   line vibrates in the HOT band. Tension zones are labeled
   SLACK / GREEN / HOT / SNAP. Surges are telegraphed 0.6s ahead and labelled
   by strength: SURGE (one bolt) or BIG SURGE (two bolts, harder and longer).
   Release through the surge or the line snaps; rest too long on slack line
   and the hook slips. Rare and legendary fish feint — a fake warn that
   cancels (labelled FEINT), then a real BIG SURGE — and the tension needle
   has inertia, so releasing late overshoots. Commons stay friendly. Past 15s
   the fish tires (labelled TIRING): its fight decays and it gives line
   easier, so epic duels resolve instead of dragging. The current works on the
   hooked fish too — a following current helps, a head current fights you.
   The duel price tag (SNAP/SLIP vs LAND) quotes the expected catch value
   over the real weight distribution, including your bait's size bias and
   Deepcaller bonus — not the midpoint weight, which would overstate it.
5. **Sell, upgrade, unlock** — ledger, orders, shop, journal on the right rail.

## Controls

| Input | Action |
| --- | --- |
| Mouse move | Aim cast / steer the bell |
| Touch drag / tap or press | Steer the bell / ring it (a stationary press rings; a drag never does) |
| Click / Space | Cast, ring, hook (context) |
| Hold Click / Space | Reel during the duel |
| Arrow keys | Nudge aim / steer bell |
| 1–8 | Travel to a spot (locked spots show their price; panel must be closed) |
| Tab + Enter | Move button focus / activate (focus stays inside an open panel) |
| H | Help panel |
| M | Mute |
| Esc | Close panel / pause |

Synthesized WebAudio throughout: the bell's inharmonic ring, water ambience,
reel clicks, a tension creak that rises with the line load, and a generative
plucked loop that changes with the day phase. Reduced-motion is respected. Panels are modal — spot chips, digit keys and
Golden Hour cannot act from behind an open panel, and HUD buttons never eat
a bite/duel press. Free-swimming fish move by temperament: curious pulse,
shy dart-and-freeze, bold drive, lazy glide.

## Source layout

Static files under `game/`, no build step, no network, no libraries — hand-rolled
Canvas 2D in ES modules split by responsibility:

- `game/src/data.js` — 8 spots + currents, 48 species, 20 gear, 24 orders, 24 medals, 24 Harbor Tales, 4 phases, targeting tips
- `game/src/sim.js` — seeded RNG, size grades, currents/tide, pricing, spawn weights, the tension duel, medal/tale progress, collection %, Daily Tide
- `game/src/render.js` — scenery, procedural fish, HUD, panels
- `game/src/audio.js` — synthesized sound and music
- `game/src/save.js` — save shape and localStorage persistence
- `game/src/main.js` — state machine, input, update loop

`main.ts` hands the game in with the vendored make.fun library, as the kit asks.
Screenshots are real renders of the game (deterministic `?shot=` staging).

MIT licensed. An original game: idea, art, sounds, and names are its own.
