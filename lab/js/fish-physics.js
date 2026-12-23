// 죽방렴에서 물고기가 모이는 모형 (길이 m, 빠르기는 지족해협 물살 = 1)
// 물살이 비스듬한 울타리를 만나면 두 방향으로 나뉜다: 울타리를 따라 미는 물살 cos, 울타리 쪽으로 미는 물살 sin.
// 물고기가 울타리 쪽 물살을 헤엄쳐 버티면 울타리를 따라 통까지 가고, 못 버티면 울타리에 밀려 빠져나간다.
// (오늘날 하천의 물고기 유도 시설을 설계할 때 쓰는 기준과 같은 생각이다.)
export const F = { W: 150, arm: 80, gap: 7, trap: 9, n: 50, flow: 1, y0: -125, swim: .5, sd: .13 };
const gauss = r => Math.sqrt(-2 * Math.log(1 - r() + 1e-12)) * Math.cos(6.2831853 * r());
export const mouth = deg => F.gap + 2 * F.arm * Math.sin(deg * Math.PI / 360);
export function makeFish(deg, rnd = Math.random) {
  const t = deg * Math.PI / 360, s = Math.sin(t), c = Math.cos(t), n = F.n, x = new Float64Array(n), y = new Float64Array(n), st = new Uint8Array(n), sw = new Float64Array(n), h = new Float64Array(n), ph = new Float64Array(n), shift = (rnd() - .5) * 46;
  for (let i = 0; i < n; i++) { const z = clampX(shift + gauss(rnd) * 34); x[i] = z; y[i] = F.y0 - rnd() * 40; sw[i] = F.swim + F.sd * gauss(rnd); ph[i] = rnd() * 6.28; }
  function clampX(v) { const w = F.W / 2 - 2; while (v > w || v < -w) v = v > w ? 2 * w - v : -2 * w - v; return v; }
  const S = { x, y, st, h, sw, t: 0, done: false, ev: 0, s, c, get count() { let k = 0; for (let i = 0; i < n; i++) if (st[i] == 3) k++; return k; } };
  // st 0 떠감, 1 울타리를 따라감, 2 빠져나감, 3 통 안, 4 지나감
  S.step = dt => {
    if (S.done) return; S.t += dt; let live = 0; const U = F.flow * 14;
    for (let i = 0; i < n; i++) {
      if (st[i] == 0 || st[i] == 1) {
        live++; const g = F.gap / 2, ax = Math.abs(x[i]), sg = Math.sign(x[i]) || 1;
        if (st[i] == 0) { x[i] += Math.sin(S.t * 1.7 + ph[i]) * .8 * dt; y[i] += U * dt; h[i] = Math.sin(S.t * 1.7 + ph[i]) * .06; const mw = g + F.arm * s; if (ax > g && ax < mw && y[i] > -(ax - g) * c / s - 2.2) { if (sw[i] >= F.flow * s) st[i] = 1; else { st[i] = 2; S.ev = 2; } } else if (ax <= g && y[i] > 0) { st[i] = 3; S.ev = 1; } else if (y[i] > 60) st[i] = 4; }
        else { const v = U * Math.max(c, .15); x[i] -= sg * v * s * dt; y[i] += v * c * dt; h[i] = -sg * t; if (Math.abs(x[i]) < g || Math.sign(x[i]) != sg) { x[i] = sg * g * .8; if (y[i] < 0) st[i] = 0; else { st[i] = 3; S.ev = 1; } } }
      } else if (st[i] == 2) { y[i] += U * .7 * dt; h[i] *= .9; if (y[i] > 70) st[i] = 4; else live++; }
      else if (st[i] == 3) { const a = ph[i] + S.t * (.8 + sw[i]), r = F.trap * (.25 + .5 * ((i * 37 % 50) / 50)), cy = Math.sqrt(F.trap ** 2 - (F.gap / 2) ** 2); x[i] += (Math.cos(a) * r - x[i]) * Math.min(1, dt * 3); y[i] += (cy + Math.sin(a) * r - y[i]) * Math.min(1, dt * 3); h[i] = -a; }
    }
    if (!live) S.done = true;
  };
  return S;
}
// 빠른 계산: 같은 규칙을 그림 없이 한 번에
export function quickFish(deg, rnd = Math.random) { const t = deg * Math.PI / 360, s = Math.sin(t), g = F.gap / 2, mw = g + F.arm * s, shift = (rnd() - .5) * 46, w = F.W / 2 - 2; let k = 0; for (let i = 0; i < F.n; i++) { let v = shift + gauss(rnd) * 34; while (v > w || v < -w) v = v > w ? 2 * w - v : -2 * w - v; const ax = Math.abs(v), q = F.swim + F.sd * gauss(rnd); if (ax <= g || (ax < mw && q >= F.flow * s)) k++; } return k; }
