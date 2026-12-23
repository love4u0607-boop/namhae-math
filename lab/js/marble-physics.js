// 죽방렴 구슬 실험의 물리 (길이 cm, 시간 s). 3D 화면과 "빠르게 100번"이 같은 계산을 쓴다.
// 비탈을 구르는 속이 찬 공: 가속도 = 5/7 · g · sin(기울기). 구름 저항, 구슬끼리·말뚝과의 충돌을 계산한다.
export const B = { W: 60, H: 78, r: 0.8, arm: 26, gap: 5.6, tilt: 6, n: 50, time: 2.3, yThroat: 54, trap: 11.5 };
const G = 981, ROLL = 0.012, E_BALL = 0.55, E_WALL = 0.42, DT = 1 / 240;
export function fence(deg) {
  const t = deg * Math.PI / 360, s = Math.sin(t), c = Math.cos(t), g = B.gap / 2, y = B.yThroat, cy = y + Math.sqrt(B.trap ** 2 - g * g);
  const seg = [[-g - s * B.arm, y - c * B.arm, -g, y], [g + s * B.arm, y - c * B.arm, g, y]];
  // 둥근 통(임통)
  const a0 = Math.asin(g / B.trap), n = 22, pt = [];
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + a0 + (2 * Math.PI - 2 * a0) * i / n; pt.push([Math.cos(a) * B.trap, cy + Math.sin(a) * B.trap]); }
  for (let i = 0; i < n; i++) seg.push([...pt[i], ...pt[i + 1]]);
  return { seg, cy, mouth: 2 * (g + s * B.arm) };
}
export function makeRun(deg, rnd = Math.random) {
  const f = fence(deg), n = B.n, p = new Float64Array(n * 2), v = new Float64Array(n * 2), inn = new Uint8Array(n), r = B.r, a = 5 / 7 * G * Math.sin(B.tilt * Math.PI / 180);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 200; k++) {
      const x = (rnd() - .5) * (B.W - 4), y = 2 + rnd() * 9; let ok = true;
      for (let j = 0; j < i; j++) if ((p[2 * j] - x) ** 2 + (p[2 * j + 1] - y) ** 2 < 4.2 * r * r) { ok = false; break; }
      if (ok || k == 199) { p[2 * i] = x; p[2 * i + 1] = y; break; }
    }
    v[2 * i] = (rnd() - .5) * 16; v[2 * i + 1] = rnd() * 8;
  }
  const S = { p, v, inn, t: 0, fence: f, done: false, hits: 0, get count() { let c = 0; for (let i = 0; i < n; i++) c += inn[i]; return c; } };
  S.step = () => {
    if (S.done) return; S.t += DT; if (S.t >= B.time) S.done = true;
    const res = ROLL * G;
    for (let i = 0; i < n; i++) {
      let vx = v[2 * i], vy = v[2 * i + 1] + a * DT; const sp = Math.hypot(vx, vy), k = sp > res * DT ? 1 - res * DT / sp : 0;
      vx *= k; vy *= k; let x = p[2 * i] + vx * DT, y = p[2 * i + 1] + vy * DT;
      if (x < -B.W / 2 + r) { x = -B.W / 2 + r; vx = Math.abs(vx) * E_WALL; } if (x > B.W / 2 - r) { x = B.W / 2 - r; vx = -Math.abs(vx) * E_WALL; }
      if (y > B.H - r) { y = B.H - r; vy = -Math.abs(vy) * E_WALL; } if (y < r) { y = r; vy = Math.abs(vy) * E_WALL; }
      const R = r + 0.35;
      for (const s of f.seg) {
        const dx = s[2] - s[0], dy = s[3] - s[1], q = Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy))), nx = x - s[0] - q * dx, ny = y - s[1] - q * dy, d2 = nx * nx + ny * ny;
        if (d2 < R * R && d2 > 1e-9) { const d = Math.sqrt(d2), ux = nx / d, uy = ny / d, vn = vx * ux + vy * uy; x += ux * (R - d); y += uy * (R - d); if (vn < 0) { if (-vn > S.hits) S.hits = -vn; const e = -vn > 6 ? E_WALL : 0; vx -= (1 + e) * vn * ux; vy -= (1 + e) * vn * uy; } }
      }
      p[2 * i] = x; p[2 * i + 1] = y; v[2 * i] = vx; v[2 * i + 1] = vy;
    }
    const D = 4 * r * r;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const dy = p[2 * j + 1] - p[2 * i + 1]; if (dy > 2 * r || dy < -2 * r) continue;
      const dx = p[2 * j] - p[2 * i], d2 = dx * dx + dy * dy; if (d2 >= D || d2 < 1e-9) continue;
      const d = Math.sqrt(d2), ux = dx / d, uy = dy / d, o = (2 * r - d) / 2; p[2 * i] -= ux * o; p[2 * i + 1] -= uy * o; p[2 * j] += ux * o; p[2 * j + 1] += uy * o;
      const vn = (v[2 * j] - v[2 * i]) * ux + (v[2 * j + 1] - v[2 * i + 1]) * uy; if (vn < 0) { if (-vn > S.hits) S.hits = -vn; const q = -(1 + (-vn > 6 ? E_BALL : 0)) * vn / 2; v[2 * i] -= q * ux; v[2 * i + 1] -= q * uy; v[2 * j] += q * ux; v[2 * j + 1] += q * uy; }
    }
    for (let i = 0; i < n; i++) inn[i] = Math.hypot(p[2 * i], p[2 * i + 1] - f.cy) < B.trap && p[2 * i + 1] > B.yThroat ? 1 : 0;
  };
  return S;
}
export function quick(deg, rnd) { const s = makeRun(deg, rnd); while (!s.done) s.step(); return s.count; }
