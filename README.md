# 🌙 MOONLIT TACKLE — 60 Fish, 6 Waters, 18 Lures, 7 Days

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/sunnywren57/moonlit-tackle/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/sunnywren57/moonlit-tackle/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A night-market fisherwoman rows her lantern boat through six moonlit waters,
filling a 60-species catch log over 7 nights to win the Lantern Festival
trophy — 6,000 coins of catch before the festival lanterns rise.

![The Golden Veil Koi leaps on the line, tension in the red](screenshots/1-fight.jpg)

## How it plays

- **Cast** — hold Space/mouse and release. Power chooses the zone: the
  shallows, the reed edge, the lantern glow, or the deep channel where the
  big shadows live.
- **Hook** — nibbles tease, then the bobber slams down with a **!**. Strike
  fast for a PERFECT hook and the fish starts tired.
- **Fight** — hold to reel, ease off when line tension hits the red or it
  snaps. Lean **A/D** against telegraphed surges; reel free while the fish
  leaps clear of the water. Slack line lets it run, recover, and escape.
- **Read the water** — 18 lures in four tastes (bug, shiny, meat, glow),
  6 waters with home species, rain and deep-night rare boosts, a lantern
  that draws legends, and a nightly quest.
- **The economy** — every catch is counted, weighed and priced into the
  basket; the log book tracks all 60 species with best weights, and the
  lantern shop sells the day's worth and stocks rods, lines and lures.

![Catch card: Golden Veil Koi, 6.84 kg, new species](screenshots/2-catch.jpg)
![The log book and lantern shop: what the day was worth](screenshots/3-logshop.jpg)
![Rain over the Waterfall Pool, a bite in the deep channel](screenshots/4-rain.jpg)

## Controls

| Input | Action |
|---|---|
| Hold/release Space or mouse | charge and throw the cast; hook on the **!**; hold to reel |
| A / D or ← / → | lean against the fish's surge |
| 1–9 | swap lure |
| Q / E | row to the previous/next unlocked water |
| L / B | log book / lantern shop |
| M · H · Esc | mute · help · pause |

## Run it

Static files, no build step, no network: serve `game/` with any static
server (`node serve.ts`, then open the printed address) or open
`game/index.html` in desktop Chrome. Sound is synthesized with WebAudio;
art is painted on canvas over original sprite illustration.

Source layout: `game/js/data.js` (60 fish, 6 waters, 18 lures, gear,
quests), `engine.js` (cast/bite/fight/economy rules), `art.js` (the
painted scene), `ui.js` (HUD, log, shop), `audio.js` (synthesized night
water), `main.js` (loop and input). `main.ts` hands the game in with the
kit's dossier library.

Built for the [make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).
MIT licensed — see `LICENSE`.
