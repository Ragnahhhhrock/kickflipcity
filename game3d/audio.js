// Tiny WebAudio synth: wheel rumble, sfx and a synthwave loop. Starts on first user gesture.
let ctx = null, master, rumble, rumbleGain, rumbleFilt, grindOsc, grindGain, musicOn = true, timer = 0, step = 0, nextT = 0, intensity = 0;
const NOTES = [0, 3, 7, 10, 12, 10, 7, 3], BASS = [0, 0, -2, -2, -4, -4, -2, -2];
const hz = (n) => 110 * Math.pow(2, n / 12);
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination);
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    rumble = ctx.createBufferSource(); rumble.buffer = buf; rumble.loop = true; rumbleFilt = ctx.createBiquadFilter(); rumbleFilt.type = 'lowpass'; rumbleFilt.frequency.value = 200; rumbleGain = ctx.createGain(); rumbleGain.gain.value = 0;
    rumble.connect(rumbleFilt); rumbleFilt.connect(rumbleGain); rumbleGain.connect(master); rumble.start();
    grindOsc = ctx.createOscillator(); grindOsc.type = 'sawtooth'; grindOsc.frequency.value = 520; grindGain = ctx.createGain(); grindGain.gain.value = 0; grindOsc.connect(grindGain); grindGain.connect(master); grindOsc.start();
    nextT = ctx.currentTime + 0.1; timer = setInterval(sched, 50);
  } catch (e) { ctx = null; }
}
function note(t, f, dur, type, vol, slide) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02); }
function sched() {
  if (!ctx || !musicOn || intensity <= 0) return;
  const spd = 0.19 - 0.025 * Math.min(intensity, 3);
  while (nextT < ctx.currentTime + 0.2) {
    const i = step % 8, bar = Math.floor(step / 8) % 8;
    note(nextT, hz(NOTES[i] + BASS[bar] + 12), 0.16, 'square', 0.025);
    if (i % 2 === 0) note(nextT, hz(BASS[bar] - 12), 0.28, 'sawtooth', 0.05);
    if (intensity > 1 && i % 4 === 2) note(nextT, 180, 0.08, 'triangle', 0.06, 60);
    nextT += spd; step++;
  }
}
export const setMusic = (on) => { musicOn = on; if (master) master.gain.value = on ? 0.7 : 0.7; };
export const setMuted = (m) => { if (master) master.gain.value = m ? 0 : 0.7; };
export const setIntensity = (v) => { intensity = v; };
export function engine(speed, grounded, grinding, crashed) {
  if (!ctx) return;
  const t = ctx.currentTime;
  rumbleGain.gain.setTargetAtTime(crashed ? 0 : grounded ? Math.min(0.22, speed / 150) : 0.02, t, 0.05);
  rumbleFilt.frequency.setTargetAtTime(150 + speed * 14, t, 0.1);
  grindGain.gain.setTargetAtTime(grinding ? 0.05 : 0, t, 0.03); grindOsc.frequency.setTargetAtTime(480 + speed * 6, t, 0.05);
}
export function sfx(name) {
  if (!ctx) return; const t = ctx.currentTime;
  if (name === 'jump') note(t, 260, 0.14, 'square', 0.07, 520);
  else if (name === 'flip') { note(t, 600, 0.1, 'triangle', 0.08, 1200); }
  else if (name === 'land') note(t, 120, 0.12, 'sine', 0.2, 50);
  else if (name === 'ring') { note(t, 880, 0.1, 'sine', 0.1); note(t + 0.06, 1320, 0.14, 'sine', 0.1); }
  else if (name === 'crash') { note(t, 200, 0.5, 'sawtooth', 0.2, 30); note(t, 90, 0.6, 'square', 0.15, 25); }
  else if (name === 'check') [0, 4, 7, 12].forEach((n, i) => note(t + i * 0.08, hz(n + 12), 0.25, 'square', 0.08));
  else if (name === 'tick') note(t, 1200, 0.05, 'square', 0.05);
  else if (name === 'over') [12, 7, 3, 0].forEach((n, i) => note(t + i * 0.15, hz(n), 0.3, 'sawtooth', 0.1));
  else if (name === 'boost') { note(t, 150, 0.35, 'sawtooth', 0.12, 900); note(t + 0.05, 300, 0.3, 'square', 0.06, 1400); }
  else if (name === 'near') { note(t, 1500, 0.07, 'square', 0.07, 2400); note(t + 0.05, 2000, 0.1, 'triangle', 0.07); }
  else if (name === 'grind') note(t, 700, 0.08, 'sawtooth', 0.06, 1400);
}
