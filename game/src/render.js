// Every pixel of Sunset Coast GP: the coast, the circuit, the cars and the
// interface. The camera follows the player's car; the title screen pulls
// back to show the whole track.
import { CAR, NITRO, PALETTE, RACE_LAPS, TRACK, TRACK_HALF_WIDTH, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { PHASE_COUNTDOWN, PHASE_FINISHED, PHASE_RACING } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_COVER = 'cover';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function formatMs(ms) {
  const total = Math.max(0, Math.round(ms));
  const minutes = Math.floor(total / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const millis = total % 1000;
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
}

function formatGap(ms) {
  return `+${(ms / 1000).toFixed(1)}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const trackBounds = { x: 300, y: 480, w: 3060, h: 1520 };

  function cameraFor(state, screen, time) {
    const player = state.player;
    if (screen === SCREEN_TITLE) {
      const scale = Math.min(VIEW_WIDTH / trackBounds.w, VIEW_HEIGHT / trackBounds.h) * 0.94;
      return { x: trackBounds.x + trackBounds.w / 2, y: trackBounds.y + trackBounds.h / 2, scale, angle: 0 };
    }
    if (screen === SCREEN_COVER) {
      // Hero frame: sit on the pack, not the whole map. Centre the player
      // with the two nearest rivals and pull in close, so the cars read at
      // thumbnail size and the road fills the frame instead of a thin strip.
      const others = state.cars.filter((c) => c !== player)
        .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y));
      const pack = [player, others[0], others[1]];
      const cx = pack.reduce((s, c) => s + c.x, 0) / 3;
      const cy = pack.reduce((s, c) => s + c.y, 0) / 3;
      return { x: cx, y: cy + 40, scale: 1.42, angle: 0 };
    }
    const speed = Math.abs(player.speed);
    const zoom = 1.02 - Math.min(0.14, speed / 4200);
    const look = 90 + speed * 0.12;
    // A whisper of shake while boosting or just after a bump: speed you can
    // feel, without ever moving the frame enough to lose the road.
    const shaking = player.boostLeft > 0 || player.bumpFlash > 0;
    const shake = shaking ? 2.5 : 0;
    return {
      x: player.x + Math.cos(player.angle) * look + Math.sin(time * 47) * shake,
      y: player.y + Math.sin(player.angle) * look + Math.cos(time * 53) * shake,
      scale: zoom,
      angle: 0,
    };
  }

  function drawScenery(state, camera, time) {
    const left = camera.x - VIEW_WIDTH / 2 / camera.scale - 80;
    const top = camera.y - VIEW_HEIGHT / 2 / camera.scale - 80;
    const right = camera.x + VIEW_WIDTH / 2 / camera.scale + 80;
    const bottom = camera.y + VIEW_HEIGHT / 2 / camera.scale + 80;
    // Grass, mown in pale stripes.
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(left, top, right - left, bottom - top);
    ctx.fillStyle = PALETTE.grassDark;
    const stripe = 180;
    for (let x = Math.floor(left / stripe) * stripe; x < right; x += stripe * 2) {
      ctx.fillRect(x, top, stripe, bottom - top);
    }
    // The lagoon on the west, with a slow shimmer.
    ctx.fillStyle = PALETTE.lagoon;
    ctx.beginPath();
    ctx.ellipse(300, 1400, 280, 240, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const wob = Math.sin(time * 0.7 + i * 2.1) * 12;
      ctx.beginPath();
      ctx.ellipse(300, 1330 + i * 70, 190 - i * 40, 26, 0, 0.15 * Math.PI + wob * 0.001, 0.85 * Math.PI);
      ctx.stroke();
    }
    // The beach and the sea along the south edge.
    ctx.fillStyle = PALETTE.sand;
    ctx.fillRect(left, 1980, right - left, bottom - 1980);
    ctx.fillStyle = PALETTE.sandDark;
    for (let x = Math.floor(left / 90) * 90; x < right; x += 90) {
      ctx.fillRect(x, 2010 + ((x * 7) % 40), 26, 5);
    }
    // Beach umbrellas: small bright dots that make the sand a beach.
    for (const u of state.umbrellas) {
      if (u.x < left || u.x > right || u.y < top || u.y > bottom) continue;
      ctx.fillStyle = 'rgba(60, 30, 10, 0.25)';
      ctx.beginPath();
      ctx.ellipse(u.x + 8, u.y + 7, u.size, u.size * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = u.color;
      ctx.beginPath();
      ctx.arc(u.x, u.y, u.size * 0.8, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(u.x, u.y);
      ctx.lineTo(u.x, u.y - u.size * 0.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(u.x, u.y - u.size * 0.8);
      ctx.lineTo(u.x + u.size * 0.5, u.y);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.sea;
    ctx.fillRect(left, 2160, right - left, bottom - 2160);
    ctx.fillStyle = PALETTE.seaDeep;
    for (let i = 0; i < 5; i += 1) {
      const wy = 2190 + i * 42;
      const off = Math.sin(time * 0.9 + i * 1.7) * 14;
      ctx.fillRect(left, wy, right - left, 5);
      ctx.fillStyle = i % 2 ? PALETTE.sea : PALETTE.seaDeep;
      void off;
    }
    // The low sun, sitting on the horizon over the sea, with a gold
    // reflection column under it: the one thing that says sunset at a glance.
    const sunX = 1800;
    const sunY = 2150;
    const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255, 170, 80, 0.55)');
    glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 190, sunY - 190, 380, 380);
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.sunCore;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 36, 0, Math.PI * 2);
    ctx.fill();
    // Sunset glitter: the low sun lays gold streaks across the water.
    ctx.fillStyle = 'rgba(255, 196, 96, 0.45)';
    for (let i = 0; i < 4; i += 1) {
      const gy = 2182 + i * 46;
      const gw = (right - left) * (0.30 + 0.10 * (i % 2));
      const gx = left + (right - left - gw) * ((i * 0.37) % 1);
      ctx.fillRect(gx, gy, gw, 4);
    }
    // A gold reflection column under the sun, shimmering with the waves.
    ctx.fillStyle = 'rgba(255, 190, 90, 0.35)';
    for (let i = 0; i < 6; i += 1) {
      const ry = 2170 + i * 34;
      const rw = 70 - i * 6 + Math.sin(time * 1.1 + i * 1.4) * 8;
      ctx.fillRect(sunX - rw / 2, ry, rw, 6);
    }
    // Foam where the waves meet the sand.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    const foamY = 2156 + Math.sin(time * 1.3) * 5;
    ctx.fillRect(left, foamY, right - left, 6);
  }

  function drawTrack(state) {
    const samples = state.track.samples;
    const count = samples.length;
    // Asphalt.
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = PALETTE.asphalt;
    ctx.lineWidth = TRACK_HALF_WIDTH * 2;
    ctx.beginPath();
    ctx.moveTo(samples[0].x, samples[0].y);
    for (let i = 1; i <= count; i += 1) ctx.lineTo(samples[i % count].x, samples[i % count].y);
    ctx.stroke();
    // A darker inner band so the road is not one flat slab.
    ctx.strokeStyle = PALETTE.asphaltDark;
    ctx.lineWidth = TRACK_HALF_WIDTH * 2 - 26;
    ctx.beginPath();
    ctx.moveTo(samples[0].x, samples[0].y);
    for (let i = 1; i <= count; i += 1) ctx.lineTo(samples[i % count].x, samples[i % count].y);
    ctx.stroke();
    // Red-white curbs on the sharp corners only.
    for (let i = 0; i < count; i += 8) {
      if (samples[i].curve < 0.0016) continue;
      const s = samples[i];
      const nx = Math.cos(s.angle + Math.PI / 2);
      const ny = Math.sin(s.angle + Math.PI / 2);
      const turn = samples[(i + 8) % count].angle - samples[(i - 8 + count) % count].angle;
      const side = turn > 0 ? 1 : -1;
      ctx.strokeStyle = (Math.floor(i / 8) % 2 === 0) ? PALETTE.curbRed : PALETTE.curbWhite;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(s.x + nx * side * (TRACK_HALF_WIDTH - 4), s.y + ny * side * (TRACK_HALF_WIDTH - 4));
      ctx.lineTo(samples[(i + 8) % count].x + nx * side * (TRACK_HALF_WIDTH - 4), samples[(i + 8) % count].y + ny * side * (TRACK_HALF_WIDTH - 4));
      ctx.stroke();
    }
    // Edge lines and centre dashes.
    ctx.strokeStyle = PALETTE.edgeLine;
    ctx.lineWidth = 4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= count; i += 1) {
        const s = samples[i % count];
        const nx = Math.cos(s.angle + Math.PI / 2) * side * (TRACK_HALF_WIDTH - 8);
        const ny = Math.sin(s.angle + Math.PI / 2) * side * (TRACK_HALF_WIDTH - 8);
        if (i === 0) ctx.moveTo(s.x + nx, s.y + ny);
        else ctx.lineTo(s.x + nx, s.y + ny);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = PALETTE.centreDash;
    ctx.lineWidth = 4;
    ctx.setLineDash([26, 34]);
    ctx.beginPath();
    ctx.moveTo(samples[0].x, samples[0].y);
    for (let i = 1; i <= count; i += 1) ctx.lineTo(samples[i % count].x, samples[i % count].y);
    ctx.stroke();
    ctx.setLineDash([]);
    // The chequered start/finish line: three rows of big squares across
    // the whole road, so it reads from any camera distance — this is the
    // line every lap starts and ends on.
    const s0 = samples[0];
    const nx = Math.cos(s0.angle + Math.PI / 2);
    const ny = Math.sin(s0.angle + Math.PI / 2);
    const tx = Math.cos(s0.angle);
    const ty = Math.sin(s0.angle);
    const cell = 16;
    for (let r = -3; r < 4; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        ctx.fillStyle = (r + c) % 2 === 0 ? PALETTE.startWhite : PALETTE.startBlack;
        const cx = s0.x + nx * r * cell + tx * (c - 1) * cell;
        const cy = s0.y + ny * r * cell + ty * (c - 1) * cell;
        ctx.fillRect(cx - cell / 2, cy - cell / 2, cell, cell);
      }
    }
    // Nitro pads: a ready pad glows cyan with a white core so its state
    // reads at a glance; a spent one sits dark and flat until it re-arms.
    for (const pad of state.pads) {
      const spent = state.raceMs < pad.takenUntil;
      ctx.save();
      ctx.translate(pad.x, pad.y);
      ctx.rotate(state.track.samples[pad.index].angle);
      if (!spent) {
        ctx.shadowColor = 'rgba(64,224,255,0.9)';
        ctx.shadowBlur = 16;
        ctx.fillStyle = 'rgba(64,224,255,0.95)';
      } else {
        ctx.fillStyle = 'rgba(96,116,132,0.35)';
      }
      ctx.beginPath();
      ctx.moveTo(-22, -26); ctx.lineTo(0, -6); ctx.lineTo(-22, 14);
      ctx.lineTo(-22, -6); ctx.lineTo(-8, -6); ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(2, -26); ctx.lineTo(24, -6); ctx.lineTo(2, 14);
      ctx.lineTo(2, -6); ctx.lineTo(16, -6); ctx.closePath();
      ctx.fill();
      if (!spent) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.moveTo(-14, -16); ctx.lineTo(0, -6); ctx.lineTo(-14, 4);
        ctx.lineTo(-14, -6); ctx.lineTo(-6, -6); ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(4, -16); ctx.lineTo(18, -6); ctx.lineTo(4, 4);
        ctx.lineTo(4, -6); ctx.lineTo(12, -6); ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawTrees(state, camera) {
    for (const tree of state.trees) {
      if (tree.x < camera.x - 800 || tree.x > camera.x + 800 || tree.y < camera.y - 500 || tree.y > camera.y + 500) continue;
      // Long shadow, thrown east by the low evening sun — twice as long as
      // it is wide, so the low light reads even without the sun in frame.
      ctx.fillStyle = 'rgba(70, 30, 5, 0.30)';
      ctx.beginPath();
      ctx.ellipse(tree.x + 30, tree.y + 18, tree.size * 1.9, tree.size * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.trunk;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(tree.x, tree.y);
      ctx.lineTo(tree.x + Math.cos(tree.lean) * 6, tree.y - 8);
      ctx.stroke();
      ctx.fillStyle = PALETTE.tree;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + tree.lean;
        ctx.beginPath();
        ctx.ellipse(tree.x + Math.cos(a) * tree.size * 0.55, tree.y - 8 + Math.sin(a) * tree.size * 0.45, tree.size * 0.62, tree.size * 0.3, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = PALETTE.treeDark;
      ctx.beginPath();
      ctx.arc(tree.x, tree.y - 8, tree.size * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGrandstand(state) {
    // North of the start straight: a low stand with a crowd of dots.
    ctx.fillStyle = '#8d99ae';
    roundRect(ctx, 1150, 1730, 420, 70, 8);
    ctx.fill();
    ctx.fillStyle = '#5c6778';
    ctx.fillRect(1150, 1792, 420, 8);
    const dots = ['#ff5d5d', '#ffd94d', '#19c2b8', '#f4f6f8', '#9b6bff'];
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 26; c += 1) {
        ctx.fillStyle = dots[(r * 7 + c * 3) % dots.length];
        ctx.beginPath();
        ctx.arc(1166 + c * 15, 1748 + r * 16, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#20262e';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SUNSET COAST', 1360, 1722);
  }

  function drawSkidsAndParticles(state) {
    for (const mark of state.skidMarks) {
      ctx.strokeStyle = `rgba(20, 22, 26, ${0.55 * mark.life})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(mark.x1, mark.y1);
      ctx.lineTo(mark.x2, mark.y2);
      ctx.stroke();
    }
    for (const p of state.particles) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life * 1.6);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size ?? 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawCar(car, time) {
    ctx.save();
    ctx.translate(car.x, car.y);
    // Long shadow, thrown east by the low evening sun — two to three times
    // as long as the car is wide, warm brown, so the low light reads.
    ctx.fillStyle = 'rgba(70, 25, 5, 0.32)';
    ctx.beginPath();
    ctx.ellipse(26, 17, 40, 17, car.angle, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(car.angle);
    const d = car.driver;
    const w = CAR.width;
    const l = CAR.length;
    // Wheels.
    ctx.fillStyle = '#14181d';
    roundRect(ctx, -l / 2 + 2, -w / 2 - 5, 12, 7, 2); ctx.fill();
    roundRect(ctx, -l / 2 + 2, w / 2 - 2, 12, 7, 2); ctx.fill();
    roundRect(ctx, l / 2 - 14, -w / 2 - 5, 12, 7, 2); ctx.fill();
    roundRect(ctx, l / 2 - 14, w / 2 - 2, 12, 7, 2); ctx.fill();
    // Rear and front wings.
    ctx.fillStyle = d.dark;
    ctx.fillRect(-l / 2 - 4, -w / 2 - 2, 6, w + 4);
    ctx.fillRect(l / 2 - 2, -w / 2 + 2, 5, w - 4);
    // Body: each driver has its own silhouette, so the cars read apart
    // even in a stamp — a dart, a boxy muscle car, a wedge, a fin.
    ctx.fillStyle = d.color;
    if (d.body === 'muscle') {
      // Boxy muscle car: flat nose, straight sides, wide stance.
      ctx.beginPath();
      ctx.moveTo(-l / 2 + 2, -w / 2 + 2);
      ctx.lineTo(l / 2 - 4, -w / 2 + 2);
      ctx.lineTo(l / 2, -w / 2 + 8);
      ctx.lineTo(l / 2, w / 2 - 8);
      ctx.lineTo(l / 2 - 4, w / 2 - 2);
      ctx.lineTo(-l / 2 + 2, w / 2 - 2);
      ctx.closePath();
      ctx.fill();
      // Twin stripes down the middle.
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(-l / 2 + 8, -6, l - 18, 4);
      ctx.fillRect(-l / 2 + 8, 2, l - 18, 4);
    } else if (d.body === 'wedge') {
      // Angular wedge: straight diagonal flanks, flat front, side skirts.
      ctx.beginPath();
      ctx.moveTo(-l / 2 + 2, -w / 2 + 6);
      ctx.lineTo(l / 2 - 16, -w / 2);
      ctx.lineTo(l / 2, -w / 4);
      ctx.lineTo(l / 2, w / 4);
      ctx.lineTo(l / 2 - 16, w / 2);
      ctx.lineTo(-l / 2 + 2, w / 2 - 6);
      ctx.closePath();
      ctx.fill();
      // Side skirts.
      ctx.fillStyle = d.dark;
      ctx.fillRect(-l / 2 + 8, -w / 2 - 1, l - 24, 3);
      ctx.fillRect(-l / 2 + 8, w / 2 - 2, l - 24, 3);
      // Centre stripe.
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(-l / 2 + 6, -2, l - 16, 4);
    } else if (d.body === 'fin') {
      // Long narrow nose with a roof fin on the engine cover.
      ctx.beginPath();
      ctx.moveTo(-l / 2 + 4, -w / 2 + 6);
      ctx.lineTo(l / 2 - 8, -w / 2 + 3);
      ctx.lineTo(l / 2 + 2, -w / 6);
      ctx.lineTo(l / 2 + 2, w / 6);
      ctx.lineTo(l / 2 - 8, w / 2 - 3);
      ctx.lineTo(-l / 2 + 4, w / 2 - 6);
      ctx.quadraticCurveTo(-l / 2 - 2, 0, -l / 2 + 4, -w / 2 + 6);
      ctx.fill();
      // Roof fin.
      ctx.fillStyle = d.dark;
      ctx.beginPath();
      ctx.moveTo(-l / 2 + 2, -3);
      ctx.lineTo(-l / 2 + 14, 0);
      ctx.lineTo(-l / 2 + 2, 3);
      ctx.closePath();
      ctx.fill();
      // Centre stripe.
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(-l / 2 + 6, -2, l - 16, 4);
    } else {
      // Dart: pointed nose, swept tail — the player's sleek car.
      ctx.beginPath();
      ctx.moveTo(-l / 2 + 4, -w / 2 + 3);
      ctx.lineTo(l / 2 - 12, -w / 2 + 1);
      ctx.lineTo(l / 2, -w / 4);
      ctx.lineTo(l / 2, w / 4);
      ctx.lineTo(l / 2 - 12, w / 2 - 1);
      ctx.lineTo(-l / 2 + 4, w / 2 - 3);
      ctx.quadraticCurveTo(-l / 2 - 2, 0, -l / 2 + 4, -w / 2 + 3);
      ctx.fill();
      // Centre stripe.
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(-l / 2 + 6, -2, l - 16, 4);
    }
    // Number.
    ctx.fillStyle = '#14181d';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(d.number), 8, 0);
    // Helmet.
    ctx.fillStyle = '#f4f6f8';
    ctx.beginPath();
    ctx.arc(-2, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.dark;
    ctx.fillRect(-8, -6, 12, 3);
    // Speed lines trailing behind a fast car: white streaks along its
    // direction of travel, so speed reads in a still frame.
    if (Math.abs(car.speed) > 400) {
      const strength = Math.min(1, (Math.abs(car.speed) - 400) / 165);
      ctx.strokeStyle = `rgba(255,255,255,${0.25 + 0.35 * strength})`;
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 3; i += 1) {
        const ly = (i - 1) * 11;
        const len = 26 + (i % 2) * 18 + strength * 22;
        ctx.beginPath();
        ctx.moveTo(-l / 2 - 8, ly);
        ctx.lineTo(-l / 2 - 8 - len, ly);
        ctx.stroke();
      }
    }
    // Boost flame.
    if (car.boostLeft > 0) {
      const flick = 14 + Math.sin(time * 40) * 6;
      ctx.fillStyle = '#ffb020';
      ctx.beginPath();
      ctx.moveTo(-l / 2 - 4, -7);
      ctx.lineTo(-l / 2 - 4 - flick, 0);
      ctx.lineTo(-l / 2 - 4, 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath();
      ctx.moveTo(-l / 2 - 4, -4);
      ctx.lineTo(-l / 2 - 4 - flick * 0.55, 0);
      ctx.lineTo(-l / 2 - 4, 4);
      ctx.closePath();
      ctx.fill();
    }
    // Dust kicked up behind a boosting car.
    if (car.boostLeft > 0) {
      for (let i = 0; i < 3; i += 1) {
        const bx = -l / 2 - 10 - i * 14 - Math.sin(time * 9 + i * 2.4) * 4;
        const by = ((i - 1) * 12) + Math.cos(time * 7 + i * 1.9) * 3;
        ctx.fillStyle = `rgba(232, 213, 160, ${0.5 - i * 0.13})`;
        ctx.beginPath();
        ctx.arc(bx, by, 5 + i * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    // Bump flash ring and the player's marker arrow.
    if (car.bumpFlash > 0) {
      ctx.strokeStyle = `rgba(255,255,255,${car.bumpFlash * 3})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(car.x, car.y, 40, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (d.isPlayer) {
      const bob = Math.sin(time * 4) * 3;
      ctx.fillStyle = PALETTE.hudAccent;
      ctx.beginPath();
      ctx.moveTo(car.x, car.y - 44 + bob);
      ctx.lineTo(car.x - 8, car.y - 58 + bob);
      ctx.lineTo(car.x + 8, car.y - 58 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,24,28,0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
  }

  function drawMinimap(state) {
    const mw = 218;
    const mh = 132;
    const x = VIEW_WIDTH - mw - 16;
    const y = 16;
    panel(x, y, mw, mh);
    const scale = Math.min((mw - 24) / TRACK.width, (mh - 24) / TRACK.height);
    const ox = x + (mw - TRACK.width * scale) / 2;
    const oy = y + (mh - TRACK.height * scale) / 2;
    ctx.strokeStyle = '#f4f6f8';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    state.track.samples.forEach((s, i) => {
      const px = ox + s.x * scale;
      const py = oy + s.y * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.stroke();
    for (const car of state.cars) {
      ctx.fillStyle = car.driver.color;
      ctx.beginPath();
      ctx.arc(ox + car.x * scale, oy + car.y * scale, car.driver.isPlayer ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#14181d';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('COAST CIRCUIT', x + 10, y + mh - 8);
  }

  function drawHud(state, screen, time) {
    const player = state.player;
    // Top-left: lap and position.
    panel(16, 16, 190, 96);
    ctx.fillStyle = PALETTE.hudText;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillStyle = PALETTE.hudAccent;
    ctx.fillText('LAP', 30, 40);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 30px Arial, sans-serif';
    const lapText = player.finished ? `${RACE_LAPS}/${RACE_LAPS}` : `${Math.min(player.lap, RACE_LAPS)}/${RACE_LAPS}`;
    ctx.fillText(lapText, 30, 72);
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.fillStyle = player.position === 1 ? PALETTE.hudAccent : PALETTE.hudText;
    ctx.textAlign = 'right';
    ctx.fillText(`P${player.position || 4}`, 192, 72);
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillStyle = '#c8d2da';
    ctx.fillText('POSITION', 30, 100);
    // Top-centre: race time and best lap.
    panel(VIEW_WIDTH / 2 - 130, 16, 260, 64);
    ctx.fillStyle = PALETTE.hudText;
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText(formatMs(state.raceMs), VIEW_WIDTH / 2, 46);
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillStyle = '#c8d2da';
    const best = player.bestLapMs > 0 ? formatMs(player.bestLapMs) : '--:--.---';
    ctx.fillText(`BEST LAP  ${best}`, VIEW_WIDTH / 2, 68);
    // Standings tower, right edge under the minimap.
    const order = state.standings.length ? state.standings : state.cars;
    panel(VIEW_WIDTH - 234, 160, 218, 34 + order.length * 30);
    ctx.textAlign = 'left';
    order.forEach((car, i) => {
      const y = 160 + 28 + i * 30;
      ctx.fillStyle = car.driver.color;
      ctx.fillRect(VIEW_WIDTH - 222, y - 11, 14, 14);
      ctx.fillStyle = PALETTE.hudText;
      ctx.font = 'bold 15px Arial, sans-serif';
      ctx.fillText(`P${i + 1}  ${car.driver.name}`, VIEW_WIDTH - 202, y + 1);
      ctx.textAlign = 'right';
      ctx.font = 'bold 13px Arial, sans-serif';
      ctx.fillStyle = '#c8d2da';
      const gap = i === 0 ? 'LEADER'
        : (car.finished && order[0].finished ? formatGap(car.finishMs - order[0].finishMs)
          : (car.lap < order[0].lap ? `+${order[0].lap - car.lap} LAP`
            : formatGap(Math.max(0, ((order[0].lap + order[0].progress) - (car.lap + car.progress)) * state.track.length / 500) * 1000)));
      ctx.fillText(gap, VIEW_WIDTH - 28, y + 1);
      ctx.textAlign = 'left';
    });
    drawMinimap(state);
    // Bottom-right: speed and nitro.
    panel(VIEW_WIDTH - 250, VIEW_HEIGHT - 108, 234, 92);
    const kmh = Math.round(Math.abs(player.speed) * 0.62);
    ctx.fillStyle = PALETTE.hudText;
    ctx.textAlign = 'right';
    ctx.font = 'bold 44px Arial, sans-serif';
    ctx.fillText(String(kmh), VIEW_WIDTH - 78, VIEW_HEIGHT - 48);
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillStyle = '#c8d2da';
    ctx.fillText('km/h', VIEW_WIDTH - 30, VIEW_HEIGHT - 48);
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillText('SPEED', VIEW_WIDTH - 234, VIEW_HEIGHT - 88);
    for (let i = 0; i < NITRO.maxCharges; i += 1) {
      ctx.fillStyle = i < player.nitro ? '#40e0ff' : 'rgba(255,255,255,0.22)';
      roundRect(ctx, VIEW_WIDTH - 234 + i * 46, VIEW_HEIGHT - 40, 40, 12, 6);
      ctx.fill();
    }
    ctx.fillStyle = '#c8d2da';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.fillText('NITRO [SHIFT]', VIEW_WIDTH - 140, VIEW_HEIGHT - 28);
    // Off-track warning.
    if (player.offTrack && screen === SCREEN_PLAY) {
      ctx.fillStyle = '#ffb020';
      ctx.font = 'bold 20px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('OFF TRACK — SLOWING DOWN', VIEW_WIDTH / 2, VIEW_HEIGHT - 130);
    }
    // Centre message (countdown, lap calls, finish).
    if (state.message && state.raceMs < state.messageUntil && (screen === SCREEN_PLAY || screen === SCREEN_COVER)) {
      ctx.fillStyle = PALETTE.hudAccent;
      ctx.font = 'bold 44px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(12,20,28,0.85)';
      ctx.lineWidth = 8;
      ctx.strokeText(state.message, VIEW_WIDTH / 2, 210);
      ctx.fillText(state.message, VIEW_WIDTH / 2, 210);
    }
    // Countdown numbers.
    if (state.phase === PHASE_COUNTDOWN && screen === SCREEN_PLAY) {
      const n = Math.ceil(state.countdown - 0.2);
      const label = n > 0 ? String(n) : 'GO!';
      const pulse = 1 + 0.12 * Math.sin(time * 10);
      ctx.save();
      ctx.translate(VIEW_WIDTH / 2, 300);
      ctx.scale(pulse, pulse);
      ctx.font = 'bold 120px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(12,20,28,0.9)';
      ctx.lineWidth = 12;
      ctx.strokeText(label, 0, 0);
      ctx.fillStyle = n > 0 ? PALETTE.hudText : '#7CFC66';
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }
    // Speed streaks at full tilt: the frame itself shows the speed, a
    // motion blur at the edges of the picture.
    if (Math.abs(player.speed) > 400 && (screen === SCREEN_PLAY || screen === SCREEN_COVER)) {
      ctx.strokeStyle = 'rgba(255,255,255,0.40)';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 16; i += 1) {
        const yy = (i * 97 + Math.floor(time * 900)) % VIEW_HEIGHT;
        const len = 60 + (i % 3) * 36;
        ctx.beginPath();
        ctx.moveTo(14, yy);
        ctx.lineTo(14 + len, yy);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(VIEW_WIDTH - 14, (yy + 360) % VIEW_HEIGHT);
        ctx.lineTo(VIEW_WIDTH - 14 - len, (yy + 360) % VIEW_HEIGHT);
        ctx.stroke();
      }
    }
  }

  function drawTitle(state, time) {
    // Dim the track down with warm dusk, not cold night, so the golden
    // coast still shows through behind the text.
    ctx.fillStyle = 'rgba(38, 18, 30, 0.45)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    const shade = ctx.createLinearGradient(0, 400, 0, VIEW_HEIGHT);
    shade.addColorStop(0, 'rgba(38, 18, 30, 0)');
    shade.addColorStop(1, 'rgba(38, 18, 30, 0.30)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 400, VIEW_WIDTH, VIEW_HEIGHT - 400);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText('RACE THE GOLDEN HOUR', VIEW_WIDTH / 2, 118);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 84px Arial, sans-serif';
    ctx.strokeStyle = 'rgba(12,20,28,0.9)';
    ctx.lineWidth = 10;
    ctx.strokeText('SUNSET COAST GP', VIEW_WIDTH / 2, 208);
    ctx.fillText('SUNSET COAST GP', VIEW_WIDTH / 2, 208);
    ctx.fillStyle = '#eaf6ff';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText('3 laps  •  4 drivers  •  one beach circuit', VIEW_WIDTH / 2, 252);
    // The grid, listed like a race programme, with a small stat bar trio
    // per driver so the cars differ on paper as well as on the road.
    const panelX = VIEW_WIDTH / 2 - 290;
    panel(panelX, 292, 580, 190);
    const statX = [700, 774, 848];
    const statName = ['SPD', 'ACC', 'GRIP'];
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c8d2da';
    ctx.font = 'bold 10px Arial, sans-serif';
    statX.forEach((x, k) => ctx.fillText(statName[k], x + 30, 312));
    state.cars.forEach((car, i) => {
      const y = 292 + 34 + i * 40;
      ctx.fillStyle = car.driver.color;
      ctx.fillRect(panelX + 22, y - 14, 20, 20);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 19px Arial, sans-serif';
      ctx.fillText(`${i + 1}.  ${car.driver.fullName}`, panelX + 52, y + 2);
      const d = car.driver;
      const vals = [
        Math.max(0.08, Math.min(1, (d.topSpeed - 540) / 30)),
        Math.max(0.08, Math.min(1, (d.accel - 400) / 35)),
        Math.max(0.08, Math.min(1, (d.grip - 0.97) / 0.04)),
      ];
      vals.forEach((v, k) => {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(statX[k] + 30, y - 5, 36, 9);
        ctx.fillStyle = d.color;
        ctx.fillRect(statX[k] + 30, y - 5, 36 * v, 9);
      });
    });
    // The call to action never blinks out: it is always on the screen.
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 28px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PRESS ENTER OR CLICK TO RACE', VIEW_WIDTH / 2, 548);
    // Controls in a bar of their own at the bottom, off the asphalt.
    panel(16, 664, VIEW_WIDTH - 32, 48);
    ctx.fillStyle = '#d7e6f0';
    ctx.font = '15px Arial, sans-serif';
    ctx.fillText('Drive: ↑ ↓ ← → or WASD   •   Nitro: SHIFT   •   Pause: P', VIEW_WIDTH / 2, 684);
    ctx.fillText('Brake early for the hairpin. Cut the S-curves. Hug the coast.', VIEW_WIDTH / 2, 704);
    if (state.bestMs > 0) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 16px Arial, sans-serif';
      ctx.fillText(`BEST LAP  ${formatMs(state.bestMs)}`, VIEW_WIDTH / 2, 646);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10, 24, 34, 0.55)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px Arial, sans-serif';
    ctx.fillText('PAUSED', VIEW_WIDTH / 2, 330);
    ctx.font = '20px Arial, sans-serif';
    ctx.fillStyle = '#d7e6f0';
    ctx.fillText('P to resume  •  R to restart the race', VIEW_WIDTH / 2, 380);
  }

  function drawOver(state) {
    ctx.fillStyle = 'rgba(38, 18, 30, 0.62)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('SUNSET COAST GP  •  RACE COMPLETE', VIEW_WIDTH / 2, 96);
    const winner = state.standings[0];
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px Arial, sans-serif';
    ctx.fillText(winner && winner.driver.isPlayer ? 'YOU WIN!' : `${winner ? winner.driver.name : ''} WINS`, VIEW_WIDTH / 2, 162);
    // The standings panel: rows packed tight, the divider right under the
    // last row, the fastest lap just under the divider — no dead space.
    const rowStart = 196 + 38;
    const dividerY = rowStart + (state.standings.length - 1) * 44 + 26;
    const fastestY = dividerY + 28;
    const panelH = fastestY + 20 - 196;
    panel(VIEW_WIDTH / 2 - 300, 196, 600, panelH);
    ctx.textAlign = 'left';
    state.standings.forEach((car, i) => {
      const y = rowStart + i * 44;
      ctx.fillStyle = car.driver.color;
      ctx.fillRect(VIEW_WIDTH / 2 - 278, y - 15, 22, 22);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 21px Arial, sans-serif';
      ctx.fillText(`${i + 1}.  ${car.driver.fullName}`, VIEW_WIDTH / 2 - 244, y + 2);
      ctx.textAlign = 'right';
      ctx.font = 'bold 19px Arial, sans-serif';
      ctx.fillStyle = '#c8d2da';
      const total = i === 0 ? formatMs(car.finishMs) : formatGap(car.finishMs - state.standings[0].finishMs);
      ctx.fillText(total, VIEW_WIDTH / 2 + 278, y + 2);
      ctx.textAlign = 'left';
    });
    const bestCar = [...state.cars].sort((a, b) => (a.bestLapMs || Infinity) - (b.bestLapMs || Infinity))[0];
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(VIEW_WIDTH / 2 - 278, dividerY);
    ctx.lineTo(VIEW_WIDTH / 2 + 278, dividerY);
    ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.textAlign = 'center';
    if (bestCar && bestCar.bestLapMs > 0) {
      ctx.fillText(`FASTEST LAP  ${bestCar.driver.name}  ${formatMs(bestCar.bestLapMs)}`, VIEW_WIDTH / 2, fastestY);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText('PRESS R TO RACE AGAIN', VIEW_WIDTH / 2, VIEW_HEIGHT - 72);
  }

  function draw(state, screen, bestMs, time) {
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    const camera = cameraFor(state, screen, time);
    ctx.save();
    ctx.translate(VIEW_WIDTH / 2, VIEW_HEIGHT / 2);
    ctx.scale(camera.scale, camera.scale);
    ctx.translate(-camera.x, -camera.y);
    drawScenery(state, camera, time);
    drawTrack(state);
    if (screen !== SCREEN_TITLE && screen !== SCREEN_COVER) drawGrandstand(state);
    drawSkidsAndParticles(state);
    drawTrees(state, camera);
    const cars = [...state.cars].sort((a, b) => (a.driver.isPlayer ? 1 : 0) - (b.driver.isPlayer ? 1 : 0));
    for (const car of cars) drawCar(car, time);
    ctx.restore();
    // Sunset grade: violet dusk overhead, warm gold low down, laid over the
    // Sunset grade: violet dusk overhead, orange-pink in the middle, warm
    // gold low down — strong enough to read as golden hour, not a filter.
    const grade = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    grade.addColorStop(0, 'rgba(124, 72, 160, 0.22)');
    grade.addColorStop(0.35, 'rgba(255, 110, 140, 0.12)');
    grade.addColorStop(0.55, 'rgba(255, 122, 48, 0.18)');
    grade.addColorStop(1, 'rgba(255, 166, 66, 0.30)');
    ctx.fillStyle = grade;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    if (screen === SCREEN_TITLE) drawTitle({ ...state, bestMs }, time);
    else if (screen === SCREEN_PAUSED) { drawHud(state, screen, time); drawPaused(); }
    else if (screen === SCREEN_OVER) drawOver(state);
    else drawHud(state, screen, time);
  }

  return { draw, formatMs };
}
