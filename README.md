# Sunset Coast GP

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/dillahhhh/best-racing-game-entry/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/dillahhhh/best-racing-game-entry/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A top-down 2D racing game for the make.fun **Best Racing Game** bounty
(`best-racing-game-20261202-2000`). Plain static files, vanilla JavaScript,
no library and no network request — every visual is drawn from code.

One beach circuit, the Crescent Coast Circuit: a long straight beside the
sea, an east hairpin, S-curves through the palm grove, and a bridge over the
lagoon. Three laps, four drivers, and a field that stays close to the flag.

## How to play

- **Drive:** arrow keys / WASD — the car answers in the same frame.
- **Nitro:** SHIFT spends a charge (grab them from the cyan pads on the road).
- **Pause:** P or Esc. **Restart:** R (instant, from anywhere).
- **Brake early for the hairpin.** Corners reward braking early: carry too
  much speed in and the car runs wide onto the grass, where it slows hard.
  Cut the S-curves, mind the bridge, and use the slipstream of the car
  ahead — the rivals ease off when they are far ahead and push when they
  are behind, so the field stays close for the whole race.
- **The HUD tells the race:** lap counter and position top-left, race time
  and best lap top-centre, a live standings tower and a minimap top-right,
  speed and nitro bottom-right.

## The race

- 3 laps, 4 drivers: You (#7 Sunny, yellow), Mira Sol (#12 Coral, red),
  Bimo Reef (#23 Teal) and Sari Palm (#34 Violet). Each rival has its own
  top speed, grip and nerve, so they drive differently.
- A 3-2-1-GO countdown start, lap calls (LAP 2, FINAL LAP), a chequered
  start/finish line that counts the laps, and a results screen with the
  full standings, gaps and the fastest lap.
- Skid marks when you drift, dust when you leave the road, a speed streak
  at full tilt, and a crowd in the grandstand by the start straight.
- Sound is synthesised in code (engine hum, skid hiss, countdown beeps,
  finish fanfare) — no audio files. It starts after your first key press.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` from any static server. The game needs no
network: every script, sound and pixel comes from `game/` itself.

## Screenshots

The four frames in `screenshots/` are real renders of this game's own code
in a desktop browser (see `shots.json` for the scene behind each one):
the beach-straight cover, the title screen over the whole circuit, a
mid-race S-curve, and the results screen.

## Files

- `game/index.html` — the page; `game/src/main.js` — boot and the one loop.
- `game/src/config.js` — every tuning number and colour in one place.
- `game/src/track.js` — the circuit: a closed spline, its samples, and
  every question the race asks of it.
- `game/src/world.js` — the race: cars, physics, laps, positions, nitro.
- `game/src/render.js` — every pixel: coast, circuit, cars, interface.
- `game/src/audio.js` — synthesised sound. `game/src/input.js` — keyboard
  and mouse. `game/src/shots.js` — the screenshot scenes.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
