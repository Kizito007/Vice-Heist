import { clamp, dist } from '../core/math.js';
import { speedOf } from '../sim/car.js';

/** Every sound is synthesised with Web Audio, so there are no files to license. */
export function createAudio() {
  let ac = null;
  let master, engine, engineGain, engineTone, siren, sirenGain, jet, jetGain, noise;
  let muted = false;

  function start() { // browsers only allow sound after a click or key press
    if (ac) { ac.resume(); return; }
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    ac = new Ctx();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    const voice = (type) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type; gain.gain.value = 0;
      osc.connect(gain); osc.start();
      return [osc, gain];
    };
    [engine, engineGain] = voice('sawtooth');
    engineTone = ac.createBiquadFilter();
    engineTone.type = 'lowpass';
    engineGain.connect(engineTone).connect(master);
    [siren, sirenGain] = voice('triangle');
    sirenGain.connect(master);
    jet = ac.createBufferSource();
    jet.buffer = noise; jet.loop = true;
    const band = ac.createBiquadFilter();
    band.type = 'bandpass'; band.frequency.value = 1400;
    jetGain = ac.createGain(); jetGain.gain.value = 0;
    jet.connect(band).connect(jetGain).connect(master); jet.start();
  }
  function beep(freqs, len = 0.09, type = 'square', vol = 0.12) {
    if (!ac) return;
    freqs.forEach((f, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      const at = ac.currentTime + i * len;
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(vol, at);
      g.gain.exponentialRampToValueAtTime(0.001, at + len * 1.8);
      o.connect(g).connect(master); o.start(at); o.stop(at + len * 2);
    });
  }
  function thud(power) {
    if (!ac) return;
    const src = ac.createBufferSource();
    const f = ac.createBiquadFilter();
    const g = ac.createGain();
    src.buffer = noise; f.type = 'lowpass'; f.frequency.value = 300 + power * 900;
    g.gain.setValueAtTime(0.25 + power * 0.5, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.3);
    src.connect(f).connect(g).connect(master); src.start(); src.stop(ac.currentTime + 0.32);
  }
  function attach(sim) {
    sim.bus.on('loot', () => beep([660, 880, 1320]));
    sim.bus.on('tigersArrive', () => beep([110, 104, 98], 0.25, 'sawtooth', 0.14));
    sim.bus.on('stolen', () => beep([500, 380, 260], 0.1));
    sim.bus.on('recovered', () => beep([660, 880, 1320]));
    sim.bus.on('brawl', () => thud(0.7));
    sim.bus.on('echoHit', (e) => { thud(1); beep(e.left > 0 ? [330, 440] : [440, 660, 880], 0.08); });
    sim.bus.on('echoLoot', () => beep([500, 380, 260], 0.1));
    sim.bus.on('hurry', () => beep([880, 880, 880], 0.14));
    sim.bus.on('caught', () => beep([523, 659, 784, 1047, 1319], 0.13));
    sim.bus.on('escaped', () => beep([300, 220, 150, 90], 0.18, 'sawtooth'));
    sim.bus.on('exitOpen', () => beep([523, 659, 784, 1047], 0.12));
    sim.bus.on('heat', (e) => beep(e.up ? [440, 330] : [330, 440], 0.14, 'sawtooth', 0.08));
    sim.bus.on('takedown', () => { thud(1); beep([200, 400, 800], 0.06); });
    sim.bus.on('impact', (e) => thud(clamp(e.impact / 500, 0.1, 1)));
    sim.bus.on('damage', () => thud(0.5));
    sim.bus.on('wrecked', () => { thud(1); beep([300, 220, 150, 90], 0.18, 'sawtooth'); });
    sim.bus.on('cleared', () => beep([523, 659, 784, 1047, 1319], 0.13));
  }
  function update(sim) {
    if (!ac) return;
    const now = ac.currentTime;
    const on = Boolean(sim?.running);
    const set = (p, v) => p.setTargetAtTime(v, now, 0.05);
    set(engineGain.gain, on ? 0.07 : 0);
    set(jetGain.gain, on && sim.player.nitroOn ? 0.22 : 0);
    if (!on) { set(sirenGain.gain, 0); return; }
    const v = speedOf(sim.player);
    const gear = v % 170 / 170;
    set(engine.frequency, 48 + v * 0.09 + gear * 42);
    set(engineTone.frequency, 260 + v * 1.6);
    const near = Math.min(...sim.police.filter((u) => u.stun <= 0).map((u) => dist(u, sim.player)), 9999);
    set(sirenGain.gain, 0.07 * clamp(1 - near / 1100, 0, 1));
    siren.frequency.setTargetAtTime(680 + Math.sin(now * 5) * 240, now, 0.03);
  }
  return { start, attach, update, toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; } };
}
