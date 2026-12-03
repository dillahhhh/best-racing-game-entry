// The Crescent Coast Circuit: a closed Catmull-Rom loop through the control
// points, sampled every few pixels. Every question the race asks — "is this
// car on the road?", "how sharp is the corner ahead?", "who is leading?" —
// is answered from these samples.
import { TRACK, TRACK_HALF_WIDTH } from './config.js';

const SAMPLE_STEP = 6;

/** Catmull-Rom point on the closed loop at parameter t (in control points). */
function splinePoint(points, t) {
  const count = points.length;
  const i = Math.floor(t) % count;
  const f = t - Math.floor(t);
  const p0 = points[(i - 1 + count) % count];
  const p1 = points[i];
  const p2 = points[(i + 1) % count];
  const p3 = points[(i + 2) % count];
  const f2 = f * f;
  const f3 = f2 * f;
  const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * f + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * f2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * f3);
  const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * f + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * f2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * f3);
  return [x, y];
}

export function createTrack() {
  const points = TRACK.points;
  // Walk the loop and keep a sample about every SAMPLE_STEP pixels.
  const samples = [];
  const approxLength = points.length * 700;
  const steps = Math.ceil(approxLength / SAMPLE_STEP);
  let prev = null;
  for (let i = 0; i < steps; i += 1) {
    const t = (i / steps) * points.length;
    const [x, y] = splinePoint(points, t);
    if (prev === null || Math.hypot(x - prev[0], y - prev[1]) >= SAMPLE_STEP * 0.8) {
      samples.push({ x, y, angle: 0, curve: 0 });
      prev = [x, y];
    }
  }
  const count = samples.length;
  // Heading and curvature per sample, from its neighbours.
  for (let i = 0; i < count; i += 1) {
    const a = samples[(i - 1 + count) % count];
    const b = samples[(i + 1) % count];
    samples[i].angle = Math.atan2(b.y - a.y, b.x - a.x);
  }
  for (let i = 0; i < count; i += 1) {
    const a = samples[(i - 4 + count) % count];
    const b = samples[(i + 4) % count];
    let turn = b.angle - a.angle;
    while (turn > Math.PI) turn -= 2 * Math.PI;
    while (turn < -Math.PI) turn += 2 * Math.PI;
    const dist = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    samples[i].curve = Math.abs(turn) / dist;
  }
  // Total length, for lap fractions and the minimap.
  let length = 0;
  for (let i = 0; i < count; i += 1) {
    const b = samples[(i + 1) % count];
    length += Math.hypot(b.x - samples[i].x, b.y - samples[i].y);
  }

  /** Distance from (x, y) to the centreline, searching every sample. */
  function nearestGlobal(x, y) {
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < count; i += 1) {
      const dx = samples[i].x - x;
      const dy = samples[i].y - y;
      const d = dx * dx + dy * dy;
      if (d < bestDist) { bestDist = d; best = i; }
    }
    return { index: best, distance: Math.sqrt(bestDist) };
  }

  /** Distance from (x, y) to the centreline, and the nearest sample index. */
  function nearest(x, y, hint) {
    // Search a window around the last known sample: cars move a few samples
    // a frame, so a local search is exact and cheap.
    const window = 60;
    let best = hint ?? 0;
    let bestDist = Infinity;
    for (let k = -window; k <= window; k += 1) {
      const i = (((hint ?? 0) + k) % count + count) % count;
      const dx = samples[i].x - x;
      const dy = samples[i].y - y;
      const d = dx * dx + dy * dy;
      if (d < bestDist) { bestDist = d; best = i; }
    }
    return { index: best, distance: Math.sqrt(bestDist) };
  }

  /** True when (x, y) is on the asphalt. */
  function onTrack(x, y, hint) {
    return nearest(x, y, hint).distance <= TRACK_HALF_WIDTH;
  }

  /** The sharpest bend in the next `ahead` samples after `index`. */
  function maxCurveAhead(index, ahead) {
    let max = 0;
    for (let k = 0; k < ahead; k += 1) max = Math.max(max, samples[(index + k) % count].curve);
    return max;
  }

  /** Grid slots: two rows behind the start line, staggered left and right. */
  function gridSlot(slot) {
    const back = 80 + Math.floor(slot / 2) * 95;
    const side = slot % 2 === 0 ? -30 : 30;
    const index = Math.floor(((-back / SAMPLE_STEP) % count + count) % count);
    const s = samples[index];
    const nx = Math.cos(s.angle + Math.PI / 2);
    const ny = Math.sin(s.angle + Math.PI / 2);
    return { x: s.x + nx * side, y: s.y + ny * side, angle: s.angle, index };
  }

  return {
    samples, count, length,
    halfWidth: TRACK_HALF_WIDTH,
    startIndex: 0,
    nearest, nearestGlobal, onTrack, maxCurveAhead, gridSlot,
  };
}
