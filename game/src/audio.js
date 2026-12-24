// audio.js — synthesised bells, splashes and gulls; no audio files.
let ac = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
function ctx() { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); return ac; }
function tone(freq, dur, type = "sine", gain = 0.12, slide = 0) {
  if (muted) return;
  try {
    const a = ctx(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), a.currentTime + dur);
    g.gain.setValueAtTime(gain, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  } catch { /* audio is decoration */ }
}
export const sfx = {
  deliver() { tone(880, 0.35, "sine", 0.16); setTimeout(() => tone(1318, 0.5, "sine", 0.14), 110); },
  tideRise() { tone(160, 1.1, "sawtooth", 0.05, 220); tone(320, 0.9, "sine", 0.08, -140); },
  splash() { tone(520, 0.18, "triangle", 0.07, -320); },
  bell() { tone(660, 1.4, "sine", 0.1); tone(990, 1.0, "sine", 0.05); },
  blocked() { tone(140, 0.25, "square", 0.06); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.6, "sine", 0.13), i * 150)); },
};
