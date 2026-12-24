import { play } from './sound.js';
import { THREE, V, clamp, range, num, mat, plank, wood, stones, grain, outdoor, sun, sea, islands, shade, fbm, line3, tag, look, camera, controls, renderer, chart, slide, seg, btn, stats, table, rng } from './core.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
// 길이 단위 1 = 나무토막 하나의 길이(12cm)
const H = .16, D = .5, SEA = -9, G = 9.81 / .12, SLOW = .35;
const C = [[0, 1], [1, 12], [1, 10], [1, 8], [1, 6], [1, 5], [1, 4], [1, 3], [3, 8], [1, 2], [2, 3], [3, 4], [5, 6]];
const gcd = (a, b) => b ? gcd(b, a % b) : a, add = ([a, b], [c, d]) => { const n = a * d + c * b, m = b * d, g = gcd(n, m) || 1; return [n / g, m / g]; };
const ft = ([a, b]) => b == 1 ? '' + a : `${a}/${b}`;
const rule = n => range(n).map(k => C.findIndex(c => c[0] == 1 && c[1] == 2 * (k + 1)));
export const harmonic = n => { let s = 0; for (let k = 1; k <= n; k++) s += .5 / k; return s; };
// 위에서 k개를 한 덩어리로 보고, 무게중심이 받침의 끝을 넘으면 무너진다
export function judge(p) {
  const n = p.length, e = Array(n + 1).fill(0); for (let i = n - 1; i >= 0; i--) e[i] = e[i + 1] + p[i];
  let s = 0, worst = -9, at = 0; for (let k = 1; k <= n; k++) { s += e[k - 1] - .5; const over = s / k - e[k]; if (over > worst) { worst = over; at = k; } if (over > 1e-9) return { ok: false, k, over, e, com: s / k }; }
  return { ok: true, k: at, over: worst, e, com: s / n };
}
const COL = ['#d9573f', '#f0b13a', '#3f9c8f', '#e8823a', '#5b7fb8', '#b9668f'];
const HOPS = [[4, '1배'], [11, '1.5배'], [31, '2배'], [83, '2.5배'], [227, '3배']];
export default async function (ui) {
  let R = null; const engine = import('../lib/rapier.js').then(async m => { await m.default.init(); R = m.default; }).catch(e => console.warn('물리 엔진을 열지 못해 간단한 계산으로 대신해요', e));
  const scene = new THREE.Scene(), { dir } = outdoor(scene, { elev: 40, azim: 62, fog: [80, 900] }), light = sun(scene, dir, 7), water = sea(scene, SEA, { scale: .55 });
  islands(scene, SEA, [[190, -160, 60, 26, 3], [330, -60, 80, 34, 8], [130, -330, 110, 40, 5], [-60, -420, 140, 46, 11], [420, 90, 70, 22, 17], [230, 190, 50, 18, 21]]);
  // 절벽과 전망 바닥
  const rock = new THREE.BoxGeometry(26, 12, 26, 90, 46, 90), rp = rock.attributes.position; for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), n = fbm(x * .35 + 9, y * .3 + z * .33, 5) - .5, d = (6 - y) / 12; rp.setX(i, x + n * 4 * d + (x > 0 ? d * 1.6 - .5 : 0)); rp.setZ(i, z + (fbm(z * .3, y * .35 + x * .3, 5) - .5) * 4 * d); rp.setY(i, y + (y > 5.9 ? 0 : (fbm(x * .5, z * .5 + y, 4) - .5) * .8)); } rock.computeVertexNormals();
  const cliff = new THREE.Mesh(rock, mat('rock', 512, (u, v) => { const t = fbm(u * 6, v * 6, 6, 6), c = fbm(u * 3 + 5, v * 12, 5, 0), k = clamp(t * .7 + c * .5 - .1, 0, 1); return [92 + 92 * k, 88 + 82 * k, 80 + 70 * k, k]; }, { bump: 5, rep: [3, 2] }, { roughness: .95 })); cliff.scale.z = .82; cliff.position.set(-14.5, -6.3, -2.4); shade(cliff); scene.add(cliff);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(9, .3, 9), mat('deck', 1024, plank([120, 82, 52], [178, 132, 88], 14), { bump: 2.4, rep: [1, 1] }, { roughness: .72 })); deck.position.set(-4.5, -.15, 0); shade(deck); scene.add(deck);
  const steel = new THREE.MeshStandardMaterial({ color: 0xe9eef0, metalness: .75, roughness: .28 }), glass = new THREE.MeshPhysicalMaterial({ color: 0xcfeff2, transparent: true, opacity: .2, roughness: .04, metalness: 0 });
  for (const z of [-4.3, 4.3]) { if (z > 0) continue; for (const i of range(5)) { const q = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, 1.15, 14), steel); q.position.set(-.3 - i * 2.05, .57, z); scene.add(shade(q)); } const h = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 8.5, 14).rotateZ(Math.PI / 2), steel); h.position.set(-4.4, 1.15, z); scene.add(shade(h)); const g = new THREE.Mesh(new THREE.BoxGeometry(8.2, .95, .03), glass); g.position.set(-4.4, .55, z); scene.add(g); }
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(22, 26, 60, 60).rotateX(-Math.PI / 2), mat('grass', 512, grain([64, 96, 44], [132, 158, 78], 10, .8), { bump: 4, rep: [6, 6] }, { roughness: 1 })); { const p = grass.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, fbm(p.getX(i) * .5, p.getZ(i) * .5) * .5 - .32); grass.geometry.computeVertexNormals(); } grass.position.set(-20.2, .02, 0); grass.receiveShadow = true; scene.add(grass);
  { const r = rng(5), leaf = new THREE.MeshStandardMaterial({ color: 0x2c5b3a, roughness: 1 }), bark = new THREE.MeshStandardMaterial({ color: 0x6b4a36, roughness: 1 }), bl = new THREE.IcosahedronGeometry(1, 3), q = bl.attributes.position; for (let i = 0; i < q.count; i++) { const v = V(q.getX(i), q.getY(i), q.getZ(i)), k = .75 + fbm(v.x * 2.4 + 5, v.y * 2.4 + v.z * 2.4, 4) * .6; q.setXYZ(i, v.x * k, v.y * k, v.z * k); } bl.computeVertexNormals(); for (const [x, z, s] of [[-11, -5.5, 1], [-13.5, -8, 1.3], [-10.6, 6.5, .9], [-15, 4, 1.2], [-17, -2, 1.4], [-13.5, 9, 1.1]]) { const g = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(.09, .17, 3, 9), bark); t.position.y = 1.5; t.rotation.z = .1; g.add(t); for (const i of range(6)) { const m = new THREE.Mesh(bl, leaf); m.position.set((r() - .5) * 1.6 - .2, 2.4 + r() * 1.3, (r() - .5) * 1.6); m.scale.set(.95 + r() * .4, .42, .95 + r() * .4); g.add(m); } g.position.set(x, -.1, z); g.scale.setScalar(s); scene.add(shade(g)); } }
  // 토막
  const wd = mat('block', 512, wood([196, 148, 96], [240, 206, 156]), { bump: 1.2, rep: [.6, .22] }, { roughness: .5 }), geo = new RoundedBoxGeometry(1, H, D, 4, .012);
  const mats = COL.map(c => { const m = wd.clone(); m.color.set(c); m.color.lerp(new THREE.Color('#fff'), .16); return m; }), blocks = range(6).map(i => { const m = new THREE.Mesh(geo, mats[i]); m.castShadow = m.receiveShadow = true; m.userData.i = i; scene.add(m); return m; });
  const big = new THREE.InstancedMesh(geo, wd, 227); big.castShadow = big.receiveShadow = true; big.frustumCulled = false; scene.add(big); { const c = new THREE.Color(); for (const i of range(227)) big.setColorAt(i, c.set(COL[i % 6]).lerp(new THREE.Color('#fff'), .16)); }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.055, 24, 16), new THREE.MeshStandardMaterial({ color: 0xd8351c, emissive: 0xc8371f, emissiveIntensity: .55, roughness: .3 })), plumb = line3(.008), edge = line3(.01, 0xffc52e, .7), dim = line3(.014, 0x0b3a45, 0), d1 = line3(.01, 0x0b3a45, 0), d2 = line3(.01, 0x0b3a45, 0); scene.add(ball, plumb, edge, dim, d1, d2); edge.setEnds(V(.005, .004, -D * 1.6), V(.005, .004, D * 1.6));
  const cells = blocks.map((m, i) => { const c = document.createElement('canvas'); c.width = 1024; c.height = 164; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const q = new THREE.Mesh(new THREE.PlaneGeometry(.985, H * .92), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); q.position.z = D / 2 + .004; m.add(q); return { c, t, f: '' }; });
  // 토막 앞면을 분모만큼 칸으로 나누고, 더 민 칸을 노랗게 칠한다
  function paint(i, [a, b]) { const o = cells[i], f = a + '/' + b; if (o.f == f) return; o.f = f; const g = o.c.getContext('2d'), w = o.c.width, h = o.c.height, u = w / b; g.clearRect(0, 0, w, h); if (a) { g.fillStyle = '#ffd43b'; g.fillRect(w - u * a, 0, u * a, h); g.strokeStyle = 'rgba(16,37,44,.85)'; g.lineWidth = 7; for (let k = 1; k < b; k++) { g.beginPath(); g.moveTo(u * k, 0); g.lineTo(u * k, h); g.stroke(); } } o.t.needsUpdate = true; }
  const ring = range(6).map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); m.position.y = SEA + .03; scene.add(m); return m; });
  const S = { n: 4, p: rule(4), phase: 'hold', mode: 'hand', N: 31, shown: 0, plumb: 1, k: 0, hist: [] }; let world = null, bodies = [], acc = 0, x = []; const M = new THREE.Matrix4();
  const push = () => S.p.map(i => C[i][0] / C[i][1]), J = () => judge(push()), total = () => S.p.reduce((a, i) => add(a, C[i]), [0, 1]);
  const save = () => { S.hist.push(JSON.stringify([S.n, S.p])); if (S.hist.length > 40) S.hist.shift(); };
  function hold() { S.phase = 'hold'; world?.free(); world = null; bodies = []; }
  function release() {
    hold(); const j = J(); S.k = j.k; if (j.ok) { S.phase = 'ok'; if (ui.tab() == 'x') play('good'); return; }
    S.phase = 'fall'; if (!R) { S.wait = 1; S.tilt = 0; S.w = 0; S.drop = 0; S.vy = 0; S.j = j; engine.then(() => { if (R && S.wait && S.phase == 'fall' && S.tilt < .01) { S.wait = 0; release(); } else if (!R) S.wait = 0; }); return; }
    world = new R.World({ x: 0, y: -G, z: 0 }); world.timestep = 1 / 240; world.numSolverIterations = 12; const fix = (hx, hy, hz, x, y, z) => world.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(.55));
    fix(4.5, .15, 4.5, -4.5, -.15, 0); fix(4.5, 4.5, 4.5, -5.3, -4.9, 0);
    bodies = blocks.slice(0, S.n).map((m, i) => { const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(j.e[i] - .5, (S.n - 1 - i) * H + H / 2, 0)); world.createCollider(R.ColliderDesc.cuboid(.5, H / 2, D / 2).setFriction(.55).setRestitution(.12).setDensity(600), b); b.wet = 0; return b; }); acc = 0;
  }
  const self = {
    scene, lesson: '4차시 더 멀리 뻗기', title: '한 층 쌓으면 얼마나 더 뻗을까?', law: ['무게중심', '쌓은 토막의 무게중심이 받침 끝을 넘지 않으면 떨어지지 않아요. 한 층은 1/2까지, 그 아래에 한 층씩 넣을 때마다 1/4, 1/6, 1/8만큼 더 밀 수 있어요.'], zoom: [1.2, 90], expo: .5, home: 'v', S, J, release,
    views: { v: ['입체', () => { const h = self.h(); return h > 2 ? [V(h * .75 + 2, h * .75 + .8, h * 1.55), V(.2, h * .44, 0)] : [V(1.75, .85, 3.2), V(.16, .2, 0)]; }], f: ['앞', () => { const h = Math.max(.9, self.h()); return [V(.1, h * .5, h * 1.75 + 1.7), V(.1, h * .47, 0)]; }], u: ['위', () => { const h = self.h(); return [V(.2, h + 4, .02), V(.2, h, 0)]; }], s: ['옆', () => { const h = Math.max(.9, self.h()); return [V(h * 1.6 + 2.6, h * .6 + .3, 0), V(0, h * .45, 0)]; }] },
    h: () => (S.mode == 'many' ? S.N : S.n) * H,
    set(n, p, plumb = 1) { S.mode = 'hand'; S.n = n; S.p = p; S.plumb = plumb; hold(); },
    many(n, anim = 1) { S.mode = 'many'; S.N = n; S.shown = anim ? 1 : n; hold(); },
    theory: [
      { h: '토막 하나는 절반까지', p: '<p>물건에는 무게가 모인 것처럼 보이는 점이 있어요. 이 점을 <b>무게중심</b>이라고 해요. 토막의 무게중심은 한가운데예요.</p><p>한가운데가 책상 끝(노란 선)을 넘지 않으면 떨어지지 않아요. 그래서 한 층은 <b>1/2</b>까지 밀 수 있어요.</p>', on: () => { self.set(1, [9]); ui.view('f'); } },
      { h: '두 개를 한 덩어리로 보기', p: '<p>위 토막을 아래 토막보다 1/2 밀어 놓았어요. 두 토막을 한 덩어리로 보면 빨간 점이 새 무게중심이에요.</p><p>이 점은 아래 토막의 끝에서 <b>1/4</b>만큼 안쪽에 있어요. 그래서 한 층을 더 넣으면 <b>1/4만큼 더</b> 뻗을 수 있어요.</p>', on: () => { self.set(2, rule(2)); ui.view('f'); } },
      { h: '밀 수 있는 길이의 규칙', p: '<p>같은 방법으로 찾으면 위에서부터 <b>1/2, 1/4, 1/6, 1/8</b>이에요. 토막을 2칸, 4칸, 6칸, 8칸으로 나누고 한 칸씩 더 민 거예요.</p><p>노란 칸을 모두 이으면 토막 하나보다 조금 더 길어요. 네 층만으로 토막 하나보다 더 멀리 뻗어요. 맨 위 토막 아래에는 바닥이 하나도 없어요.</p>', on: () => { self.set(4, rule(4)); S.phase = 'ok'; ui.view('v'); } },
      { h: '더 쌓으면 어디까지?', p: '<p>토막 31개를 규칙대로 쌓았어요. 토막 <b>2개</b> 길이를 넘게 뻗어요.</p><p>더하는 수는 점점 작아지지만, 끝없이 더하면 원하는 만큼 멀리 갈 수 있어요. 다만 아주 많은 토막이 필요해요.</p>', on: () => { self.many(31); ui.view('v'); } }],
    start() { self.set(1, [0]); S.hist = []; ui.view('v'); }, enter() { }, leave() { hold(); },
    ctl: () => seg('실험 고르기', 'mode', [['hand', '직접 쌓기'], ['many', '많이 쌓기']], S.mode) + (S.mode == 'hand' ? `<div class="pick"><span>토막을 끌거나 막대로 밀어요</span></div>${S.p.map((q, i) => slide(S.n == 1 ? '한 층' : i ? `위에서 ${i + 1}번째 층` : '맨 위 층', 'p' + i, 0, C.length - 1, 1, q, ft(C[q]))).join('')}<div class="row">${btn('go', S.phase == 'hold' ? '손 떼기' : '다시 잡기', 'go')}${btn('add', '한 층 더 넣기', '', S.n > 5)}${btn('del', '한 층 빼기', '', S.n < 2)}</div><div class="row">${btn('rule', '규칙대로 놓기')}${btn('undo', '되돌리기', '', !S.hist.length)}</div>` : seg('뻗을 길이', 'N', HOPS.map(h => [h[0], h[1]]), S.N) + `<p class="fine">손으로는 하기 힘든 만큼 쌓아 봐요. 규칙대로 한 개씩 늘어나요.</p>`),
    vals: () => Object.fromEntries(S.p.map((q, i) => ['p' + i, ft(C[q])])),
    out() {
      if (S.mode == 'many') { const n = Math.round(S.shown), pts = [1, 2, 4, 7, 11, 20, 31, 50, 83, 130, 227].filter(k => k <= S.N).map(k => [k, harmonic(k)]); return stats([['토막 수', n + '개'], ['뻗은 길이', num(harmonic(n), 2) + '배'], ['높이', num(n * 2, 0) + 'cm']]) + chart({ s: [{ p: pts, c: 'var(--sea)' }], dots: 1, x: [0, S.N], y: [0, 3.2, [0, 1, 2, 3]], xt: '토막 수', yt: '뻗은 길이 (토막의 몇 배)' }) + table(['뻗은 길이', '필요한 토막'], HOPS.map(h => ({ c: ['토막의 ' + h[1], h[0] + '개'], top: h[0] == S.N }))) + '<p class="fine">높이는 토막 하나의 두께를 2cm로 보고 계산했어요.</p>'; }
      const j = J(), t = total(), who = j.k > 1 ? `위에서 ${j.k}개` : '맨 위 토막', m = S.phase == 'hold' ? ['', S.p[S.n - 1] ? '손을 떼면 어떻게 될까요?' : S.n == 1 ? '한 층은 토막의 몇 분의 몇까지 밀 수 있을까요?' : `맨 아래에 한 층을 더 넣었어요. 위에 쌓은 것과 함께 몇 분의 몇만큼 더 밀 수 있을까요?`] : S.phase == 'ok' ? ['ok', Math.abs(j.over) < 1e-9 ? S.p.every((q, i) => q == rule(S.n)[i]) ? (S.n == 1 ? '딱 여기까지! 한 층은 <b>1/2</b>까지 밀 수 있어요.' : `딱 여기까지! 한 층을 더 넣어서 <b>${ft(C[S.p[S.n - 1]])}</b>만큼 더 뻗었어요.`) : '딱 균형이 맞아요! 어느 하나라도 더 밀면 무너져요.' : `안 무너져요. 무게중심이 받침의 끝보다 ${num(-j.over, 2)}만큼 안쪽에 있어요.`] : ['bad', `와르르! ${who}의 무게중심이 받침의 끝을 ${num(j.over, 2)}만큼 넘었어요.`];
      return `<div class="say ${m[0]}" role="status">${m[1]}</div>` + strip(t);
    },
    act(a, v) {
      if (a == 'mode') { v == 'many' ? self.many(31) : self.set(1, [0]); ui.view('v'); } else if (a == 'N') { self.many(+v); ui.view('v'); }
      else if (a[0] == 'p') { const i = +a.slice(1); if (S.p[i] != v) { if (S.last != a || S.phase != 'hold') save(); S.last = a; S.p[i] = +v; const was = S.phase; hold(); if (was != 'hold') setTimeout(() => ui.all(), 0); } }
      else if (a == 'go') S.phase == 'hold' ? release() : hold();
      else if (a == 'add') { play('wood', .5); save(); S.p.push(0); S.n++; hold(); } else if (a == 'del') { save(); S.p.pop(); S.n--; hold(); } else if (a == 'rule') { save(); S.p = rule(S.n); hold(); }
      else if (a == 'undo' && S.hist.length) { [S.n, S.p] = JSON.parse(S.hist.pop()); hold(); }
    },
    ask: '<p>다섯째 층을 넣으면 몇 분의 몇만큼 더 뻗을까요? 먼저 예상하고 밀어 보세요.</p><p>3배까지 뻗으려면 227개가 필요해요. 왜 갑자기 이렇게 많아질까요?</p>', note: '무너지는지는 무게중심을 계산해 정하고, 무너지는 모습은 물리 엔진이 중력과 마찰로 계산해요. 떨어지는 모습은 실제보다 약 3배 천천히 보여 줘요. 교실의 쌓기나무는 모서리가 둥글어서 조금 덜 밀어야 해요.',
    tick(dt) {
      water.tick(dt); const many = S.mode == 'many'; big.visible = many; blocks.forEach((m, i) => m.visible = !many && i < S.n);
      if (many) {
        range(6).forEach(i => tag('f' + i, null));
        const was = Math.round(S.shown); if (S.shown < S.N) S.shown = Math.min(S.N, S.shown + dt * Math.max(5, S.N / 3)); const n = Math.round(S.shown); if (n != was) { ui.out(); play('wood', .15); if (n == S.N && ui.tab() == 'x') play('good'); } big.count = n; let e = 0; for (let k = n; k >= 1; k--) { e += .5 / k; big.setMatrixAt(k - 1, M.makeTranslation(e - .5, (n - k) * H + H / 2, 0)); } big.instanceMatrix.needsUpdate = true; draw(harmonic(n), n * H, null, num(harmonic(n), 2) + '배');
      } else {
        const j = J(); if (S.phase == 'fall' && world) { acc += dt * SLOW; let k = 0; while (acc > world.timestep && k++ < 24) { world.step(); acc -= world.timestep; for (const b of bodies) { const v = b.linvel(), w = b.angvel(), d = b.pv ? Math.hypot(v.x - b.pv.x, v.y - b.pv.y + G / 240, v.z - b.pv.z) + Math.hypot(w.x - b.pw.x, w.y - b.pw.y, w.z - b.pw.z) * .3 : 0; b.pv = v; b.pw = w; if (d > 1.2 && !b.wet) play('wood', d / 14); } } bodies.forEach((b, i) => { const t = b.translation(), q = b.rotation(); blocks[i].position.set(t.x, t.y, t.z); blocks[i].quaternion.set(q.x, q.y, q.z, q.w); if (t.y < SEA && !b.wet) { b.wet = 1; play('splash'); ring[i].position.x = t.x; ring[i].position.z = t.z; ring[i].scale.setScalar(.3); ring[i].material.opacity = .9; } if (t.y < SEA - 1) blocks[i].visible = false; }); }
        else if (S.phase == 'fall') { if (!S.wait) { S.w += dt * (1.2 + 14 * Math.sin(S.tilt)); S.tilt += S.w * dt; if (S.tilt > 1.1) { S.vy += dt * 14; S.drop += S.vy * dt; } const kk = S.j.k, px = S.j.e[kk], py = (S.n - kk) * H, c = Math.cos(S.tilt), s = Math.sin(S.tilt); for (let i = 0; i < kk; i++) { const dx = S.j.e[i] - .5 - px, dy = (S.n - 1 - i) * H + H / 2 - py; blocks[i].position.set(px + dx * c + dy * s, py - dx * s + dy * c - S.drop, 0); blocks[i].rotation.set(0, 0, -S.tilt); if (blocks[i].position.y < SEA - 1) blocks[i].visible = false; } } }
        else blocks.forEach((m, i) => { if (i >= S.n) return; const y = (S.n - 1 - i) * H + H / 2, tx = j.e[i] - .5; m.quaternion.identity(); if (Math.abs(m.position.y - y) > .5) m.position.y = y; m.position.set(m.position.x + (tx - m.position.x) * Math.min(1, dt * 14), m.position.y + (y - m.position.y) * Math.min(1, dt * 14), 0); });
        const t = total(); draw(j.e[0], S.n * H, S.phase == 'fall' ? null : j, S.phase == 'fall' ? null : than(t) || '');
        range(6).forEach(i => { const on = i < S.n && S.phase != 'fall', f = on ? C[S.p[i]] : [0, 1]; if (i < S.n) paint(i, C[S.p[i]]); tag('f' + i, on && f[0] ? ft(f) + (i ? ' 더' : '') : null, V(j.e[i] + .16, (S.n - 1 - i) * H + H / 2, D / 2), i == S.n - 1 ? 'now' : ''); });
      }
      ring.forEach(r => { if (r.material.opacity > 0) { r.scale.addScalar(dt * 2.4); r.material.opacity -= dt * .7; } });
    }
  };
  // 층마다 더 민 길이를 이어 붙여 토막 하나와 견준다
  function strip(t) {
    const v = t[0] / t[1], u = 348 / Math.max(1.35, v), p = S.p.map((q, i) => [C[q], i]).reverse(); let x = 4, r = ''; for (const [f, i] of p) { const w = f[0] / f[1] * u; if (w) r += `<rect x="${x}" y="24" width="${w}" height="30" fill="${COL[i]}" stroke="var(--bg)" stroke-width="1.5"/>` + (w > 24 ? `<text x="${x + w / 2}" y="44" text-anchor="middle" style="fill:#10252c;font-weight:700">${ft(f)}</text>` : ''); x += w; }
    return `<div class="pt"><small>층마다 더 민 길이를 이으면</small><svg class="ch" viewBox="0 0 360 104" role="img" aria-label="민 길이를 이은 띠와 토막 하나의 길이"><text x="4" y="15">민 길이를 이은 띠</text>${v ? r : '<path d="M4 24V54" stroke="var(--mute)" stroke-width="2"/>'}<rect x="4" y="62" width="${u}" height="26" fill="var(--soft)" stroke="var(--mute)"/><text x="${4 + u / 2}" y="80" text-anchor="middle">토막 하나</text></svg><p class="fine">${v > 1 + 1e-9 ? '토막 하나보다 더 멀리 뻗었어요!' : v > 1 - 1e-9 ? '토막 하나만큼 뻗었어요.' : '아직 토막 하나보다 짧아요.'}</p></div>`;
  }
  const than = t => { const v = t[0] / t[1]; return v > 1 + 1e-9 ? '토막 하나보다 더 뻗음' : Math.abs(v - 1) < 1e-9 ? '토막 하나만큼 뻗음' : null; };
  function draw(ov, h, j, txt) {
    const on = txt != null, z = D / 2 + .12, y = h + .12; dim.visible = d1.visible = d2.visible = on && ov > .01; if (dim.visible) { const k = Math.max(1, h * .5); dim.setEnds(V(0, y, z), V(ov, y, z), .012 * k); d1.setEnds(V(0, .0, z), V(0, y + .05 * k, z), .006 * k); d2.setEnds(V(ov, h - H, z), V(ov, y + .05 * k, z), .006 * k); } tag('dim', dim.visible ? txt || null : null, V(ov / 2, y + .1 * Math.max(1, h * .55), z), 'lg');
    const p = !!j && S.plumb; ball.visible = plumb.visible = !!p; if (p) { const top = S.phase == 'hold' && !j.ok ? j.k : S.n, base = (S.n - top) * H, bad = !j.ok, cx = j.ok ? j.com : j.com, cy = base + top * H / 2; ball.position.set(cx, cy, z); plumb.setEnds(V(cx, base - .16, z), V(cx, cy, z)); tag('com', '무게중심', V(cx, base - .24, z), bad ? 'hot sm' : 'sm'); } else tag('com', null);
  }
  // 화면에서 토막을 직접 끌기
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2(), pl = new THREE.Plane(V(0, 0, 1), -D / 2), hit = V(0, 0, 0); let grab = null; const cv = renderer.domElement;
  const at = e => { const r = cv.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(pt, camera); };
  cv.addEventListener('pointerdown', e => { if (ui.lab() != self || ui.tab() != 'x' || S.mode != 'hand') return; at(e); const h = ray.intersectObjects(blocks.slice(0, S.n))[0]; if (!h) return; if (S.phase != 'hold') { hold(); ui.all(); } if (!ray.ray.intersectPlane(pl, hit)) return; save(); const i = h.object.userData.i; grab = { i, x: hit.x, p: C[S.p[i]][0] / C[S.p[i]][1] }; controls.enabled = false; cv.setPointerCapture(e.pointerId); }, true);
  cv.addEventListener('pointermove', e => { if (!grab) return; at(e); if (!ray.ray.intersectPlane(pl, hit)) return; const w = grab.p + hit.x - grab.x; let b = 0; C.forEach((c, i) => { if (Math.abs(c[0] / c[1] - w) < Math.abs(C[b][0] / C[b][1] - w)) b = i; }); if (b != S.p[grab.i]) { S.p[grab.i] = b; play('wood', .1); const r = document.getElementById('r-p' + grab.i); if (r) r.value = b; ui.out(); } });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { if (grab) { grab = null; controls.enabled = true; ui.all(); } });
  return self;
}
