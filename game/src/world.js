// The race itself: four cars, their physics, the laps they count, the order
// they run in, and the nitro pads. No drawing here — render.js paints what
// this module decides.
import { CAR, DRIVERS, NITRO, RACE_LAPS, STEP, TRACK_HALF_WIDTH } from './config.js';
import { createTrack } from './track.js';

export const EVENT_NONE = 0;
export const EVENT_COUNTDOWN = 1;
export const EVENT_GO = 2;
export const EVENT_LAP = 4;
export const EVENT_FINAL_LAP = 8;
export const EVENT_FINISH = 16;
export const EVENT_NITRO = 32;
export const EVENT_BUMP = 64;

export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_RACING = 'racing';
export const PHASE_FINISHED = 'finished';

/** Speed a corner of `curve` allows, from the lateral grip the tyres give. */
export function cornerSpeed(curve, topSpeed) {
  if (curve < 0.0004) return topSpeed;
  // curve is about 1 / radius, so v = sqrt(lateral grip * radius).
  return Math.min(topSpeed, Math.sqrt(1000 / curve));
}

function makeCar(driver, track, slot) {
  const grid = track.gridSlot(slot);
  return {
    driver,
    x: grid.x, y: grid.y, angle: grid.angle,
    speed: 0, steer: 0,
    sampleIndex: grid.index,
    offTrack: false,
    lap: 1, progress: 0, finished: false, finishMs: 0,
    started: false, // set on the first crossing of the start line, which is the grid, not a lap
    lapStartMs: 0, lastLapMs: 0, bestLapMs: 0, lapTimes: [],
    nitro: 0, boostLeft: 0, padCooldown: 0,
    lateral: [-0.35, 0.55, -0.6, 0.25][slot],
    skid: 0, // seconds of drift left to draw
    bumpFlash: 0,
  };
}

export function createWorld(random) {
  const track = createTrack();
  const cars = DRIVERS.map((driver, i) => makeCar(driver, track, i));
  const pads = NITRO.padsAt.map((fraction) => {
    const index = Math.floor(fraction * track.count) % track.count;
    const s = track.samples[index];
    return { x: s.x, y: s.y, index, takenUntil: 0 };
  });
  // Palm trees: seeded, kept clear of the road, the sea and the lagoon.
  // The grove is dense enough to fill the infield, so a frame is never
  // just empty grass.
  const trees = [];
  for (let i = 0; i < 150; i += 1) {
    const x = 80 + random() * 3440;
    const y = 80 + random() * 1760;
    if (y > 1960) continue; // the beach and sea stay clear
    if (Math.hypot(x - 300, y - 1400) < 300) continue; // the lagoon
    const near = track.nearestGlobal(x, y);
    if (near.distance < 160) continue;
    trees.push({ x, y, size: 15 + random() * 9, lean: random() * Math.PI * 2 });
  }
  // Beach umbrellas on the sand, seeded so the beach reads as a beach.
  const umbrellaColors = ['#ff5d5d', '#ffd94d', '#19c2b8', '#9b6bff', '#ff8a3c', '#f4f6f8'];
  const umbrellas = [];
  for (let i = 0; i < 10; i += 1) {
    const x = 200 + random() * 3200;
    const y = 2015 + random() * 110;
    const near = track.nearestGlobal(x, y);
    if (near.distance < 140) continue;
    umbrellas.push({ x, y, size: 16 + random() * 6, color: umbrellaColors[i % umbrellaColors.length] });
  }
  const state = {
    track, cars, pads, trees, umbrellas,
    phase: PHASE_COUNTDOWN,
    countdown: 3.2, // 3, 2, 1, GO
    raceMs: 0,
    player: cars[0],
    skidMarks: [],
    particles: [],
    message: '',
    messageUntil: 0,
    standings: [],
  };

  function reset() {
    state.cars = DRIVERS.map((driver, i) => makeCar(driver, track, i));
    state.player = state.cars[0];
    state.phase = PHASE_COUNTDOWN;
    state.countdown = 3.2;
    state.raceMs = 0;
    state.skidMarks = [];
    state.particles = [];
    state.message = '';
    state.messageUntil = 0;
    state.standings = [];
    for (const pad of state.pads) pad.takenUntil = 0;
  }

  /** Rank cars by lap, then by progress along the lap. */
  function computeStandings() {
    const order = [...state.cars].sort((a, b) => {
      if (a.finished !== b.finished) return a.finished ? -1 : 1;
      if (a.finished && b.finished) return a.finishMs - b.finishMs;
      if (a.lap !== b.lap) return b.lap - a.lap;
      return b.progress - a.progress;
    });
    order.forEach((car, i) => { car.position = i + 1; });
    state.standings = order;
    return order;
  }

  function addSkid(car) {
    const marks = state.skidMarks;
    const bx = car.x - Math.cos(car.angle) * 14;
    const by = car.y - Math.sin(car.angle) * 14;
    const px = Math.cos(car.angle + Math.PI / 2);
    const py = Math.sin(car.angle + Math.PI / 2);
    marks.push({ x1: bx + px * 9, y1: by + py * 9, x2: bx - px * 9, y2: by - py * 9, life: 1 });
    if (marks.length > 420) marks.splice(0, marks.length - 420);
  }

  function addParticles(x, y, count, color, speed, size = 5) {
    for (let i = 0; i < count; i += 1) {
      const a = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + random() * 0.4, color, size });
    }
    if (state.particles.length > 300) state.particles.splice(0, state.particles.length - 300);
  }

  /** Tyre smoke behind a cornering car: seeded, so the same seed always
   * draws the same frame. It trails from the rear wheels, opposite the
   * car's motion, and hangs long enough to read in a still. */
  function addSmoke(car) {
    const back = car.x - Math.cos(car.angle) * 26;
    const backY = car.y - Math.sin(car.angle) * 26;
    const px = Math.cos(car.angle + Math.PI / 2);
    const py = Math.sin(car.angle + Math.PI / 2);
    for (const side of [-1, 1]) {
      const vx = -Math.cos(car.angle) * car.speed * 0.35 + (random() - 0.5) * 60;
      const vy = -Math.sin(car.angle) * car.speed * 0.35 + (random() - 0.5) * 60;
      state.particles.push({
        x: back + px * side * 12, y: backY + py * side * 12,
        vx, vy, life: 0.7 + random() * 0.4, color: '#d8cdb8', size: 8 + random() * 4,
      });
    }
    if (state.particles.length > 300) state.particles.splice(0, state.particles.length - 300);
  }

  /**
   * Steer `car` along the racing line: follow the road's heading at a point
   * just ahead, corrected for how far the car sits off its chosen line. The
   * correction is added after the heading difference is wrapped, so a road
   * heading near +/-PI cannot flip it, and it is strong enough to pull a car
   * that has run wide back onto the asphalt instead of cruising parallel
   * to it. `avoid` shifts the line sideways (to pass a slower car, say).
   * Returns a steer in [-1, 1].
   */
  function followLine(car, avoid = 0) {
    const lookAhead = 10 + Math.floor(Math.abs(car.speed) / 28);
    const index = (car.sampleIndex + lookAhead) % track.count;
    const s = track.samples[index];
    const near = track.nearest(car.x, car.y, car.sampleIndex);
    const ns = track.samples[near.index];
    const dx = car.x - ns.x;
    const dy = car.y - ns.y;
    const nx = Math.cos(ns.angle + Math.PI / 2);
    const ny = Math.sin(ns.angle + Math.PI / 2);
    const lateral = dx * nx + dy * ny;
    const wanted = car.lateral * (TRACK_HALF_WIDTH - 22) + avoid;
    let diff = s.angle - car.angle;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    diff += Math.atan2(-(lateral - wanted), 90);
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    return Math.max(-1, Math.min(1, diff * 2.6));
  }

  /** One AI driver: steer at its target, brake for the corner ahead. */
  function driveAi(car, dt) {
    const curve = track.maxCurveAhead(car.sampleIndex, 55);
    let wantSpeed = cornerSpeed(curve, car.driver.topSpeed) * car.driver.nerve;
    // Rubber band: a rival far ahead eases off, one far behind pushes, so
    // the field stays close for the whole race and the finish is a fight,
    // not a procession.
    const gap = state.player.progress - car.progress + (state.player.lap - car.lap) * track.count;
    if (!car.driver.isPlayer) {
      if (gap < -120) wantSpeed *= 0.95;
      else if (gap > 120) wantSpeed *= 1.07;
    }
    // Do not ram the car ahead: lift to its speed and pull to the freer side.
    let avoid = 0;
    for (const other of state.cars) {
      if (other === car) continue;
      const dx = other.x - car.x;
      const dy = other.y - car.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 130 || dist < 1) continue;
      const ahead = (dx * Math.cos(car.angle) + dy * Math.sin(car.angle)) / dist;
      if (ahead < 0.6) continue;
      wantSpeed = Math.min(wantSpeed, other.speed + 15);
      const side = (dx * Math.cos(car.angle + Math.PI / 2) + dy * Math.sin(car.angle + Math.PI / 2)) > 0 ? -1 : 1;
      avoid = side * 34;
    }
    return { steer: followLine(car, avoid), throttle: car.speed < wantSpeed, brake: car.speed > wantSpeed + 25 };
  }

  function stepCar(car, controls, dt) {
    const d = car.driver;
    if (car.boostLeft > 0) car.boostLeft -= dt;
    const top = car.boostLeft > 0 ? d.topSpeed + NITRO.boostSpeed : d.topSpeed;
    if (controls.throttle) car.speed += d.accel * dt;
    if (controls.brake) car.speed -= CAR.brake * dt;
    if (!controls.throttle && !controls.brake) car.speed -= Math.sign(car.speed) * 140 * dt;
    if (car.speed > 0 && car.offTrack) car.speed -= CAR.offTrackDrag * car.speed * dt * 0.55;
    const cap = car.offTrack ? CAR.offTrackTop : top;
    if (car.speed > cap) car.speed = Math.max(cap, car.speed - 500 * dt);
    if (car.speed < -CAR.reverseTop) car.speed = -CAR.reverseTop;
    if (Math.abs(car.speed) < 4 && !controls.throttle) car.speed = 0;

    // Steering bites with speed; hard steering at speed is a drift.
    const speedFactor = Math.min(1, Math.abs(car.speed) / 240);
    const drifting = Math.abs(controls.steer) > 0.85 && Math.abs(car.speed) > 330;
    const steerRate = CAR.steerRate * speedFactor * (drifting ? CAR.driftSteer : 1);
    car.angle += controls.steer * steerRate * dt * Math.sign(car.speed || 1);
    // Cornering hard lays rubber and smoke even when the driver steers
    // smoothly: lateral acceleration, not the steering input, decides.
    // The autopilot never yanks the wheel, so this is what puts skid marks
    // and smoke in a real race frame.
    const curveHere = track.samples[car.sampleIndex].curve;
    const latAccel = car.speed * car.speed * curveHere;
    const cornering = latAccel > 420 && Math.abs(car.speed) > 300;
    if (drifting || cornering) {
      car.skid = 0.12;
      addSkid(car);
      if (random() < 0.55) addSmoke(car);
    }
    const nx = car.x + Math.cos(car.angle) * car.speed * dt;
    const ny = car.y + Math.sin(car.angle) * car.speed * dt;
    car.x = nx;
    car.y = ny;

    const near = track.nearest(car.x, car.y, car.sampleIndex);
    car.sampleIndex = near.index;
    const wasOff = car.offTrack;
    car.offTrack = near.distance > TRACK_HALF_WIDTH;
    if (car.offTrack && !wasOff && Math.abs(car.speed) > 200) {
      addParticles(car.x, car.y, 8, '#d8c08a', 90);
    }
    car.progress = near.index / track.count;
    if (car.padCooldown > 0) car.padCooldown -= dt;
    if (car.bumpFlash > 0) car.bumpFlash -= dt;
  }

  function checkLap(car, events) {
    // Crossed the start line forward: progress wrapped from near 1 to near 0.
    if (car.progress < 0.08 && car.prevProgress > 0.92 && !car.finished) {
      if (!car.started) {
        // The grid sits behind the line: this first crossing starts lap 1,
        // it does not complete one.
        car.started = true;
        car.lapStartMs = state.raceMs;
        car.prevProgress = car.progress;
        return events;
      }
      const lapMs = state.raceMs - car.lapStartMs;
      car.lapTimes.push(lapMs);
      car.lastLapMs = lapMs;
      if (car.bestLapMs === 0 || lapMs < car.bestLapMs) car.bestLapMs = lapMs;
      car.lap += 1;
      car.lapStartMs = state.raceMs;
      if (car.lap > RACE_LAPS) {
        car.finished = true;
        car.finishMs = state.raceMs;
        if (car.driver.isPlayer) {
          state.message = 'FINISH!';
          state.messageUntil = state.raceMs + 2600;
          return events | EVENT_FINISH;
        }
      } else if (car.driver.isPlayer) {
        state.message = car.lap === RACE_LAPS ? 'FINAL LAP!' : `LAP ${car.lap}`;
        state.messageUntil = state.raceMs + 1800;
        return events | (car.lap === RACE_LAPS ? EVENT_FINAL_LAP : EVENT_LAP);
      }
    }
    car.prevProgress = car.progress;
    return events;
  }

  function checkPads(car, events) {
    if (car.padCooldown > 0) return events;
    for (const pad of state.pads) {
      if (state.raceMs < pad.takenUntil) continue;
      if (Math.hypot(car.x - pad.x, car.y - pad.y) < NITRO.padRadius) {
        pad.takenUntil = state.raceMs + 4000;
        if (car.nitro < NITRO.maxCharges) car.nitro += 1;
        if (car.driver.isPlayer) {
          state.message = 'NITRO +1 — press SHIFT';
          state.messageUntil = state.raceMs + 1600;
          return events | EVENT_NITRO;
        }
      }
    }
    return events;
  }

  function separateCars(events) {
    for (let i = 0; i < state.cars.length; i += 1) {
      for (let j = i + 1; j < state.cars.length; j += 1) {
        const a = state.cars[i];
        const b = state.cars[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 52 && dist > 0.01) {
          const push = (52 - dist) / 2;
          const ux = dx / dist;
          const uy = dy / dist;
          a.x -= ux * push; a.y -= uy * push;
          b.x += ux * push; b.y += uy * push;
          // A nudge, not a brake: the push alone separates them next frame,
          // so a repeated touch does not grind the whole field to a crawl.
          a.speed *= 0.99; b.speed *= 0.99;
          a.bumpFlash = 0.25; b.bumpFlash = 0.25;
          events |= EVENT_BUMP;
        }
      }
    }
    return events;
  }

  /**
   * Advance the race one fixed step. `controls` is the player's input
   * ({steer, throttle, brake, nitro}); rivals drive themselves. Returns an
   * event bitmask for the frame's sounds.
   */
  function step(dt, controls) {
    let events = EVENT_NONE;
    if (state.phase === PHASE_COUNTDOWN) {
      state.countdown -= dt;
      if (state.countdown <= 0.2 && state.countdown + dt > 0.2) events |= EVENT_GO;
      if (state.countdown <= 0) {
        state.phase = PHASE_RACING;
        state.raceMs = 0;
        for (const car of state.cars) car.lapStartMs = 0;
        events |= EVENT_GO;
      }
      return events;
    }
    if (state.phase === PHASE_FINISHED) {
      for (const mark of state.skidMarks) mark.life -= dt * 0.25;
      for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
      state.particles = state.particles.filter((p) => p.life > 0);
      return events;
    }

    state.raceMs += dt * 1000;
    const player = state.player;
    if (controls.nitro && player.nitro > 0 && player.boostLeft <= 0) {
      player.nitro -= 1;
      player.boostLeft = NITRO.boostSeconds;
      addParticles(player.x, player.y, 14, '#ffb020', 160);
      events |= EVENT_NITRO;
    }
    for (const car of state.cars) {
      car.prevProgress = car.progress;
      if (car.driver.isPlayer) stepCar(car, controls, dt);
      else if (!car.finished) stepCar(car, driveAi(car, dt), dt);
      else stepCar(car, { steer: 0, throttle: car.speed < 200, brake: false }, dt);
      events = checkLap(car, events);
      events = checkPads(car, events);
    }
    events = separateCars(events);
    for (const mark of state.skidMarks) mark.life -= dt * 0.12;
    state.skidMarks = state.skidMarks.filter((m) => m.life > 0);
    for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    state.particles = state.particles.filter((p) => p.life > 0);
    computeStandings();
    if (player.finished && state.phase !== PHASE_FINISHED) {
      // Let the rivals roll in: their gaps are already on the clock.
      state.phase = PHASE_FINISHED;
      for (const car of state.cars) {
        if (!car.finished) {
          car.finished = true;
          car.finishMs = state.raceMs + Math.round((3 - car.lap + (1 - car.progress)) * 9000 + 2500);
        }
      }
      computeStandings();
    }
    return events;
  }

  return { state, track, reset, step, computeStandings, followLine, STEP };
}
