// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by
// the same autopilot that drives the rivals, so the frame is what a short
// game really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { cornerSpeed, EVENT_FINISH, PHASE_FINISHED, PHASE_RACING } from './world.js';
import { SCREEN_COVER, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 2;
const COVER_SECONDS = 21.3;
const PLAY2_SECONDS = 24;
const END_LIMIT_SECONDS = 420;

/** Steer like a rival: follow the racing line, brake for the corner ahead. */
function autopilot(world, pace = 1.0) {
  const car = world.state.player;
  const track = world.track;
  const curve = track.maxCurveAhead(car.sampleIndex, 55);
  const wantSpeed = cornerSpeed(curve, 540) * pace;
  return {
    steer: world.followLine(car),
    throttle: car.speed < wantSpeed,
    brake: car.speed > wantSpeed + 25,
    nitro: car.nitro > 0 && car.speed > 380 && curve < 0.0006,
  };
}

/**
 * Set the world to the named scene (start, cover, play, play2 or end; any
 * other name is the title screen) and return the screen to draw over it
 * and the best lap to show. cover is the hero frame: lap 2 through the
 * east hairpin, the pack still bunched and drifting; start is the real
 * start — the countdown at "GO!" with the cars on the grid and the
 * chequered line just ahead; play is the lap-2 line crossing, the
 * chequered squares under the cars and LAP 2 on the HUD.
 */
export function stageShot(name, world) {
  world.reset();
  const idle = { steer: 0, throttle: false, brake: false, nitro: false };
  if (name === 'start') {
    // Stop the countdown at "GO!" (countdown just under 0.2s): the cars
    // are still bunched on the grid — they do not move until the lights
    // go out — and the big number is centre screen.
    for (let i = 0; i < 181; i += 1) world.step(STEP, idle);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // The countdown runs first, whatever the other scenes.
  for (let i = 0; i < 3.4 / STEP; i += 1) world.step(STEP, idle);
  if (name === 'play') {
    // The lap-2 line crossing: step until the player is on lap 2, then
    // a touch further so the chequered squares are behind the cars and
    // the LAP 2 call is up.
    let guard = 0;
    while (world.state.player.lap < 2 && world.state.phase !== PHASE_FINISHED && guard++ < 60 * 60) {
      world.step(STEP, autopilot(world, 1.0));
    }
    for (let i = 0; i < 0.6 / STEP; i += 1) world.step(STEP, autopilot(world, 1.0));
    return { screen: SCREEN_PLAY, best: world.state.player.bestLapMs };
  }
  if (name !== 'end' && name !== 'cover' && name !== 'play2') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, idle);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS
    : name === 'cover' ? COVER_SECONDS : PLAY2_SECONDS;
  // The end scene's pilot runs a touch off the pace, so it finishes
  // mid-field and the results screen shows a real fight, not a procession.
  const pace = name === 'cover' ? 0.94 : name === 'end' ? 0.93 : 1.0;
  for (let i = 0; i < limit / STEP; i += 1) {
    // The end scene's pilot is a hurried one: it brakes late, so it finishes
    // mid-field and the results screen shows a real fight.
    const controls = autopilot(world, pace);
    if (name === 'end') {
      controls.brake = controls.brake && world.state.player.speed > 480;
      controls.throttle = controls.throttle || world.state.player.speed < 300;
    }
    const events = world.step(STEP, controls);
    if ((events & EVENT_FINISH) || world.state.phase === PHASE_FINISHED) break;
    if (world.state.phase === PHASE_RACING && world.state.player.finished) break;
  }
  const over = world.state.phase === PHASE_FINISHED;
  if (over) return { screen: SCREEN_OVER, best: world.state.player.bestLapMs };
  if (name === 'cover') return { screen: SCREEN_COVER, best: world.state.player.bestLapMs };
  return { screen: SCREEN_PLAY, best: world.state.player.bestLapMs };
}
