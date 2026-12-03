// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by
// the same autopilot that drives the rivals, so the frame is what a short
// game really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { cornerSpeed, EVENT_FINISH, PHASE_FINISHED, PHASE_RACING } from './world.js';
import { SCREEN_COVER, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 2;
const COVER_SECONDS = 17.5;
const PLAY_SECONDS = 38;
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
 * other name is start) and return the screen to draw over it and the best
 * lap to show. cover is the hero frame: lap 2 on the beach straight, the
 * player easing off a touch so the pack is still in the picture; play2 is
 * a second racing moment, mid-pack through the hairpin.
 */
export function stageShot(name, world) {
  world.reset();
  // The countdown runs first, whatever the scene.
  for (let i = 0; i < 3.4 / STEP; i += 1) world.step(STEP, { steer: 0, throttle: false, brake: false, nitro: false });
  if (name !== 'play' && name !== 'end' && name !== 'cover' && name !== 'play2') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      world.step(STEP, { steer: 0, throttle: false, brake: false, nitro: false });
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS
    : name === 'cover' ? COVER_SECONDS
    : name === 'play2' ? PLAY2_SECONDS : PLAY_SECONDS;
  const pace = name === 'cover' ? 0.94 : 1.0;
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
