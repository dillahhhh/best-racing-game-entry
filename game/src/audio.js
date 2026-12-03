// Synthesised sound, no audio files: an engine hum that follows speed, a
// skid hiss, countdown beeps and a finish fanfare. The context only starts
// after the player's first gesture, as browsers require.
import { EVENT_BUMP, EVENT_COUNTDOWN, EVENT_FINISH, EVENT_GO, EVENT_LAP, EVENT_NITRO } from './world.js';

export function createAudio() {
  let ctx = null;
  let engine = null;
  let engineGain = null;
  let skid = null;
  let skidGain = null;
  let muted = false;

  function ensure() {
    if (ctx !== null) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioContext();
      engine = ctx.createOscillator();
      engine.type = 'sawtooth';
      engine.frequency.value = 60;
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 420;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engine.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engine.start();
      const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      skid = ctx.createBufferSource();
      skid.buffer = noise;
      skid.loop = true;
      const skidFilter = ctx.createBiquadFilter();
      skidFilter.type = 'bandpass';
      skidFilter.frequency.value = 900;
      skidGain = ctx.createGain();
      skidGain.gain.value = 0;
      skid.connect(skidFilter);
      skidFilter.connect(skidGain);
      skidGain.connect(ctx.destination);
      skid.start();
    } catch {
      ctx = null;
    }
  }

  function beep(frequency, seconds, type, volume, when = 0) {
    if (ctx === null || muted) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + seconds + 0.05);
  }

  return {
    /** Call on the first key or mouse gesture. */
    unlock() { ensure(); if (ctx !== null && ctx.state === 'suspended') void ctx.resume(); },
    /** Engine pitch and skid hiss follow the player's car each frame. */
    update(speed, drifting, offTrack) {
      if (ctx === null) return;
      const target = muted ? 0 : 0.05 + Math.min(0.09, Math.abs(speed) / 5200);
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
      engine.frequency.setTargetAtTime(55 + Math.abs(speed) * 0.32, ctx.currentTime, 0.08);
      const skidTarget = muted ? 0 : (drifting || offTrack ? 0.05 : 0);
      skidGain.gain.setTargetAtTime(skidTarget, ctx.currentTime, 0.06);
    },
    /** Play the sounds for one frame's event bitmask. */
    play(events) {
      if (ctx === null || muted) return;
      if (events & EVENT_COUNTDOWN) beep(440, 0.12, 'square', 0.12);
      if (events & EVENT_GO) { beep(880, 0.35, 'square', 0.16); beep(1320, 0.2, 'sine', 0.1, 0.02); }
      if (events & EVENT_LAP) { beep(660, 0.1, 'sine', 0.12); beep(990, 0.14, 'sine', 0.12, 0.09); }
      if (events & EVENT_NITRO) beep(180, 0.4, 'sawtooth', 0.14);
      if (events & EVENT_BUMP) beep(140, 0.15, 'triangle', 0.2);
      if (events & EVENT_FINISH) {
        [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.32, 'triangle', 0.16, i * 0.13));
      }
    },
    toggleMute() { muted = !muted; return muted; },
  };
}
