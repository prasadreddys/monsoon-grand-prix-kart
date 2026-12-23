# monsoon-grand-prix-kart

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/prasadreddys/monsoon-grand-prix-kart/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/prasadreddys/monsoon-grand-prix-kart/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Monsoon Grand Prix** is a complete kart racer that plays offline in a
desktop browser from its own static files. Eight karts line up on a grid,
you start last, and three laps later somebody crosses the finish first.
Grab floating ? boxes, drift corners for mini-turbos, ride the signed
shortcut ramp, and use comeback items to hunt the leader down.

## The cup

Three original circuits, each with its own sky, roadside furniture and
shortcut:

- **Neon Harbour** — a sunset waterfront of cranes, lanterns, palms and
  billboards, with a pier shortcut on the outside of the hairpin.
- **Lantern Canyon** — dusk switchbacks under stone arches and cacti,
  where drifting early and boosting out is the whole game.
- **Aurora Alpine** — night snow, pine forests, snowmen and ribbons of
  green fire overhead.

## Racing

- **Grid start** with countdown lights: you launch from 8th of 8.
- **Lap counter, position, standings rail, minimap and speedometer**
  stay readable at a glance, with a drift-charge meter underneath.
- **Drifting**: hold Shift through a corner, watch the sparks turn from
  blue to orange, release for a mini-turbo (a super one if you held it).
- **Items** come from ? boxes in rows across the road, weighted by race
  position so the tail of the field rolls the comeback tools:
  - Turbo Chilli — 2.6 seconds of flame boost
  - Bubble Shield — blocks one spin
  - Mango Slick — drop it behind you and watch a rival pirouette
  - Monsoon Horn — spins the kart ahead of you
  - Starfruit Surge — fast, glowing and untouchable for 5 seconds
- **Boost pads** on corner exits reward a clean racing line.
- **A signed shortcut ramp** on every track: ride the outside line,
  jump the hairpin, land a few kart-lengths up the road.
- **Rivals with names and colours** — Zara, Bolt, Miso, Kite, Nova,
  Pico and Luna — who rubber-band gently, slip on slicks, spin exactly
  once per hit, and fill in the results board behind you.
- **Finish and podium**: cross first for the trophy, confetti and the
  top step, with full standings and times for all eight karts.
- **Synthesised sound**: engine pitch follows speed, plus pickups,
  drift boosts, countdown beeps and a finish fanfare. No audio files.

## Controls

- Arrow keys or WASD: drive, brake and steer
- Shift (or X): drift — release for the mini-turbo
- Space or E, or click the item slot: use your item
- Mouse: hold and lean to steer, click track cards and buttons
- 1 / 2 / 3: pick a track on the menu
- P: pause · R: restart · M: mute · Enter: confirm

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. The game itself
is static files under `game/` with no network request: every script,
style and sound is its own file or synthesised live.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` into `out/` and writes
`out/dossier.json` with the kit library. The screenshot states are
listed in `shots.json` (`?shot=cover`, `?shot=grid`, `?shot=canyon`,
`?shot=finish`): each one arranges a real race moment in the game code
and freezes it for the camera.

## Tests

```sh
node test-race.mjs
```

31 checks play the simulation headlessly: grid and countdown, driving
feel, item pickup and comeback weighting, drift mini-turbo, slick and
shield, the horn, the shortcut jump, and a full autopilot race on all
three tracks that must finish three laps and cross in the top three
(it wins all three). The game was also play-tested in Chromium with
real keyboard and mouse input: menu, track select, countdown, steering,
drift boost, item use, pause and restart, with no page errors and no
outside network requests.

## Layout

- `game/src/config.js` — tuning numbers, racers, items and their weights
- `game/src/tracks.js` — the three circuits: shape, colours, furniture
- `game/src/race.js` — the simulation: karts, items, drift, laps, finish
- `game/src/road.js` — the pseudo-3D renderer: sky, road, scenery, rivals
- `game/src/karts.js` — drawing the karts, item boxes and slicks
- `game/src/hud.js` — position, lap, item slot, minimap, menu, results
- `game/src/audio.js` — every sound, synthesised with WebAudio
- `game/src/input.js` — keyboard and mouse, mapped to driving booleans
- `game/src/main.js` — boot, state machine, particles, screenshot states
- `main.ts` — hands the game in and writes the dossier
- `vendor/makefun-game.ts` — the kit library, copied unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=95gaw808&utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
