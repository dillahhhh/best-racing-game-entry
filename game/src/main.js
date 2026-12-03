// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, paused and game over. Sound unlocks on the first gesture.
//
// ?seed=N fixes the rivals, the trees and the race. ?shot=start|play|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_COUNTDOWN, PHASE_COUNTDOWN, PHASE_FINISHED, PHASE_RACING } from './world.js';
import { ACTION_CONFIRM, ACTION_NITRO, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const input = createInput(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best lap then lasts one visit.
  }
}

let bestMs = readBest();
let screen = SCREEN_TITLE;
let lastTime = performance.now();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    // The sea's shimmer and the marker's bob run on the wall clock, not the
    // world's elapsed time, so paint twice and take the settled frame.
    renderer.draw(world.state, scene.screen, scene.best, performance.now() / 1000);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function readControls() {
  const steer = (input.held('right') ? 1 : 0) - (input.held('left') ? 1 : 0);
  return {
    steer,
    throttle: input.held('up'),
    brake: input.held('down'),
    nitro: input.pressed(ACTION_NITRO),
  };
}

function frame(now) {
  const dt = Math.min(MAX_FRAME, (now - lastTime) / 1000);
  lastTime = now;
  const time = now / 1000;

  if (input.pressed(ACTION_CONFIRM) || input.mouse.pressed) audio.unlock();
  if (input.pressed(ACTION_RESTART) && screen !== SCREEN_TITLE) {
    world.reset();
    screen = SCREEN_PLAY;
  }

  if (screen === SCREEN_TITLE) {
    if (input.pressed(ACTION_CONFIRM)) {
      world.reset();
      screen = SCREEN_PLAY;
    }
    renderer.draw(world.state, SCREEN_TITLE, bestMs, time);
  } else if (screen === SCREEN_PAUSED) {
    if (input.pressed(ACTION_PAUSE) || input.pressed(ACTION_CONFIRM)) screen = SCREEN_PLAY;
    renderer.draw(world.state, SCREEN_PAUSED, bestMs, time);
  } else if (screen === SCREEN_OVER) {
    if (input.pressed(ACTION_CONFIRM)) {
      world.reset();
      screen = SCREEN_PLAY;
    }
    renderer.draw(world.state, SCREEN_OVER, bestMs, time);
  } else {
    if (input.pressed(ACTION_PAUSE)) {
      screen = SCREEN_PAUSED;
      renderer.draw(world.state, SCREEN_PAUSED, bestMs, time);
    } else {
      let events = 0;
      let remaining = dt;
      while (remaining > 0) {
        const stepDt = Math.min(STEP, remaining);
        events |= world.step(stepDt, readControls());
        remaining -= stepDt;
      }
      const player = world.state.player;
      if (player.bestLapMs > 0 && (bestMs === 0 || player.bestLapMs < bestMs)) {
        bestMs = player.bestLapMs;
        saveBest(bestMs);
      }
      audio.play(events);
      audio.update(player.speed, player.skid > 0, player.offTrack);
      if (world.state.phase === PHASE_FINISHED && screen === SCREEN_PLAY) screen = SCREEN_OVER;
      renderer.draw(world.state, SCREEN_PLAY, bestMs, time);
    }
  }

  // The status line under the canvas, for screen readers and the curious.
  const player = world.state.player;
  const phase = world.state.phase;
  status.textContent = screen === SCREEN_TITLE
    ? 'Sunset Coast GP — press Enter or click to race.'
    : phase === PHASE_COUNTDOWN
      ? 'Sunset Coast GP — lights out in a moment…'
      : phase === PHASE_FINISHED
        ? `Race over — P${player.position || 4}, best lap ${renderer.formatMs(player.bestLapMs)}`
        : `Lap ${Math.min(player.lap, 3)}/3 — P${player.position || 4} — ${Math.round(Math.abs(player.speed) * 0.62)} km/h`;
  input.endFrame();
  requestAnimationFrame(frame);
}

if (shot !== null) {
  status.textContent = 'Sunset Coast GP — staging a screenshot…';
  runShot(shot);
} else {
  world.reset();
  requestAnimationFrame(frame);
}
