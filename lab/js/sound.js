// 효과음: 소리 파일 없이 그때그때 만들어 낸다
let ctx = null, out = null, buf = null, on = true; try { on = localStorage.getItem('namhae-sound') !== '0'; } catch { }
const last = {};
function wake() { if (!on) return; try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createDynamicsCompressor(); const g = ctx.createGain(); g.gain.value = .55; out.connect(g).connect(ctx.destination); buf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ctx.state != 'running') ctx.resume(); } catch { } }
for (const t of ['pointerdown', 'pointerup', 'keydown', 'touchend']) addEventListener(t, wake, true);
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : on && ctx.resume(); });
const ready = (k, gap) => { if (!on || !ctx || ctx.state != 'running') return false; const t = ctx.currentTime; if (t - (last[k] ?? -9) < gap) return false; last[k] = t; return true; };
function tone(f, d, { v = .2, type = 'sine', to, at = 0, a = .004 } = {}) { const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); }
function hiss(d, { v = .2, f = 1200, q = 1, to, type = 'bandpass', at = 0, a = .005 } = {}) { const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .4); s.stop(t + d + .02); }
const S = {
  tap: [.03, () => tone(620, .06, { v: .09, type: 'triangle', to: 480 })],
  tick: [.035, p => tone(900 + 500 * p, .045, { v: .07, type: 'triangle' })],
  wood: [.02, p => { const f = 260 + Math.random() * 90 - p * 60; tone(f, .1, { v: .1 + .3 * p, to: f * .7 }); tone(f * 2.7, .05, { v: .05 + .12 * p }); hiss(.035, { v: .06 + .2 * p, f: 1700, q: .8 }); }],
  glass: [.012, p => { const f = 2300 + Math.random() * 1900; tone(f, .05 + .05 * p, { v: .012 + .07 * p }); tone(f * 1.52, .03, { v: .006 + .03 * p }); }],
  thud: [.03, p => { const f = 130 + Math.random() * 40; tone(f, .13, { v: .1 + .16 * p, to: f * .55 }); hiss(.05, { v: .05, f: 420 }); }],
  splash: [.08, () => { hiss(.75, { v: .34, f: 900, to: 260, q: .5 }); hiss(.3, { v: .16, f: 3200, q: .6, at: .03 }); for (let i = 0; i < 4; i++) tone(420 + Math.random() * 500, .09, { v: .05, to: 950, at: .16 + i * .08 }); }],
  paper: [.12, () => hiss(.28, { v: .12, f: 2600, to: 4200, q: .7, a: .08 })],
  stone: [.1, () => { hiss(.22, { v: .16, f: 500, to: 320, q: 1.2, a: .03 }); }],
  whoosh: [.25, () => hiss(.55, { v: .12, f: 300, to: 1300, q: .8, a: .22 })],
  pop: [.03, p => tone(380 + 260 * p, .09, { v: .16, to: 760 + 400 * p })],
  good: [.3, () => [523, 659, 784, 1047].forEach((f, i) => { tone(f, .5, { v: .13, at: i * .085, type: 'triangle' }); tone(f * 2, .3, { v: .03, at: i * .085 }); })],
  bad: [.3, () => { tone(233, .22, { v: .15, type: 'triangle' }); tone(196, .34, { v: .15, type: 'triangle', at: .15 }); }],
  stamp: [.2, () => { tone(90, .18, { v: .4, to: 50 }); hiss(.07, { v: .3, f: 700 }); }],
  horn: [.4, () => { tone(392, .16, { v: .1, type: 'square' }); tone(494, .3, { v: .1, type: 'square', at: .17 }); }]
};
export const play = (k, p = .5) => { const s = S[k]; if (s && ready(k, s[0])) try { s[1](Math.max(0, Math.min(1, p))); } catch { } };
export const tones = () => { if (!on || !ctx) return; [1, 2, 3, 4, 5].forEach((k, i) => { tone(220 * k, 1.6 - i * .15, { v: .16 / Math.sqrt(k), type: 'triangle', at: i * .32 }); }); [1, 2, 3, 4, 5].forEach(k => tone(220 * k, 2.2, { v: .09 / Math.sqrt(k), type: 'triangle', at: 1.9 })); };
export const soundOn = () => on;
export const toggle = () => { on = !on; try { localStorage.setItem('namhae-sound', on ? '1' : '0'); } catch { } if (on) { wake(); setTimeout(() => play('pop'), 60); } else ctx?.suspend(); return on; };
