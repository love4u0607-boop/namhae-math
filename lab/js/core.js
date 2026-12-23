import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
export { THREE };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const range = n => [...Array(n).keys()];
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const num = (x, d = 0) => x.toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------- 화면
const box = document.getElementById('stage'), lab = document.getElementById('labels');
export const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
box.prepend(renderer.domElement);
renderer.domElement.tabIndex = 0; renderer.domElement.setAttribute('aria-label', '3D 실험 화면. 끌면 돌아가고, 두 손가락이나 휠로 크게 볼 수 있어요.');
export const camera = new THREE.PerspectiveCamera(38, 1, .05, 4000);
export const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = .09; controls.maxPolarAngle = Math.PI * .497;
let dpr = Math.min(devicePixelRatio || 1, 2);
export const size = { w: 1, h: 1 };
export function resize() {
  size.w = box.clientWidth || 1; size.h = box.clientHeight || 1; renderer.setPixelRatio(dpr); renderer.setSize(size.w, size.h, false);
  camera.aspect = size.w / size.h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(box);
// 느린 기기에서는 해상도를 조금 낮춘다
let slow = 0, fast = 0;
export function pace(dt) { if (dt > .045) slow++; else { slow = Math.max(0, slow - .5); } if (slow > 40 && dpr > .8) { dpr = Math.max(.8, dpr * .8); slow = 0; resize(); } }

// ---------- 카메라 이동
let fly = null;
export function look(pos, tgt, sec = 1.1) {
  // 세로로 긴 화면에서는 조금 물러난다
  const k = camera.aspect < 1.15 ? 1.15 / camera.aspect : 1, p = pos.clone().sub(tgt).multiplyScalar(Math.min(k, 1.9)).add(tgt);
  if (calm || !sec) { camera.position.copy(p); controls.target.copy(tgt); controls.update(); fly = null; return; }
  fly = { a: camera.position.clone(), b: p, c: controls.target.clone(), d: tgt.clone(), t: 0, s: sec };
}
controls.addEventListener('start', () => { fly = null; });
export function flyStep(dt) {
  if (fly) { fly.t = Math.min(1, fly.t + dt / fly.s); const e = fly.t * fly.t * (3 - 2 * fly.t); camera.position.lerpVectors(fly.a, fly.b, e); controls.target.lerpVectors(fly.c, fly.d, e); if (fly.t == 1) fly = null; }
  controls.update();
}

// ---------- 글자표
let tags = new Map(), tv = V(0, 0, 0);
export function tag(id, text, pos, cls = '') {
  let e = tags.get(id); if (text == null) { if (e) { e.el.remove(); tags.delete(id); } return; }
  if (!e) { e = { el: document.createElement('b'), pos: V(0, 0, 0) }; lab.append(e.el); tags.set(id, e); }
  if (e.text !== text) { e.el.textContent = text; e.text = text; } if (e.el.className !== cls) e.el.className = cls; e.pos.copy(pos);
}
export function clearTags() { for (const e of tags.values()) e.el.remove(); tags.clear(); }
export function drawTags() {
  for (const e of tags.values()) {
    tv.copy(e.pos).project(camera); const v = tv.z < 1 && Math.abs(tv.x) < 1.1 && Math.abs(tv.y) < 1.1; e.el.style.visibility = v ? 'visible' : 'hidden';
    if (v) { const w = e.el.offsetWidth, h = e.el.offsetHeight, x = clamp((tv.x + 1) / 2 * size.w - w / 2, 4, size.w - w - 4), y = clamp((1 - tv.y) / 2 * size.h - h / 2, 4, size.h - h - 4); e.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
  }
}

// ---------- 무늬 (모두 코드로 그린다)
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise(x, y, per = 0) {
  const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = (a, b) => per ? hash((a % per + per) % per, (b % per + per) % per) : hash(a, b);
  return (w(X, Y) * (1 - u) + w(X + 1, Y) * u) * (1 - v) + (w(X, Y + 1) * (1 - u) + w(X + 1, Y + 1) * u) * v;
}
export const fbm = (x, y, o = 4, per = 0) => { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y, per); n += a; x *= 2; y *= 2; per *= 2; a *= .5; } return s / n; };
const cache = {};
// f(u,v) → [r,g,b(0~255), 높이(0~1)]
export function texture(key, n, f, { bump = 1, rep = [1, 1] } = {}) {
  if (!cache[key]) {
    const c = new Uint8Array(n * n * 4), N = new Uint8Array(n * n * 4), H = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = f(x / n, y / n), i = y * n + x; c[4 * i] = q[0]; c[4 * i + 1] = q[1]; c[4 * i + 2] = q[2]; c[4 * i + 3] = 255; H[i] = q[3] ?? (q[0] + q[1] + q[2]) / 765; }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = (H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n]) * n / 90 * bump, dy = (H[(y + 1) % n * n + x] - H[(y + n - 1) % n * n + x]) * n / 90 * bump, l = 1 / Math.hypot(dx, dy, 1); N[4 * i] = (-dx * l * .5 + .5) * 255; N[4 * i + 1] = (-dy * l * .5 + .5) * 255; N[4 * i + 2] = (l * .5 + .5) * 255; N[4 * i + 3] = 255; }
    const mk = (d, srgb) => { const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
    cache[key] = [mk(c, 1), mk(N)];
  }
  return cache[key].map(t => { const u = t.clone(); u.repeat.set(...rep); u.needsUpdate = true; return u; });
}
export const mat = (key, n, f, o = {}, m = {}) => { const [map, normalMap] = texture(key, n, f, o); return new THREE.MeshStandardMaterial({ map, normalMap, roughness: .8, ...m }); };
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export const wood = (a, b) => (u, v) => { const w = fbm(u * 3, v * 3, 3, 3), g = fbm(u * 4 + w * .6, v * 64, 4, 0), r = .5 + .5 * Math.sin((v * 9 + w * 2.6) * 6.283), f = noise(u * 30, v * 400); const t = clamp(.25 + r * .35 + g * .35 + f * .12, 0, 1); return [...mix(a, b, t), .5 + t * .14 + f * .05]; };
export const plank = (a, b, k = 6) => { const w = wood(a, b); return (u, v) => { const i = Math.floor(v * k), e = Math.min(v * k - i, 1 - (v * k - i)), q = w((u + i * .37) % 1, (v * .6 + i * .213) % 1), s = .86 + hash(i, 7) * .2, d = clamp(e * 26, 0, 1); return [q[0] * s * (.35 + .65 * d), q[1] * s * (.35 + .65 * d), q[2] * s * (.35 + .65 * d), q[3] * d]; }; };
export const grain = (a, b, s = 8, p = .5) => (u, v) => { const t = fbm(u * s, v * s, 5, s), f = noise(u * 256, v * 256, 256); return [...mix(a, b, clamp((t - .5) * 2.4 + .5 + (f - .5) * p, 0, 1)), t * .7 + f * .3 * p]; };
export const stones = (a, b, s = 10) => (u, v) => { const x = u * s, y = v * s * 1.6; let d1 = 9, d2 = 9, id = 0; const X = Math.floor(x), Y = Math.floor(y), py = Math.round(s * 1.6); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const cx = ((X + i) % s + s) % s, cy = ((Y + j) % py + py) % py, dx = X + i + .2 + hash(cx, cy) * .6 - x, dy = Y + j + .2 + hash(cx + 91, cy) * .6 - y, d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; id = hash(cx, cy + 53); } else if (d < d2) d2 = d; } const e = clamp((d2 - d1) * 5, 0, 1), n = fbm(u * 40, v * 40, 3, 40), k = .3 + .7 * e; return [...mix(a, b, clamp(id * .8 + n * .4 - .1, 0, 1)).map(c => c * k), e * .8 + n * .2]; };

// ---------- 빛: 실내(실제 방을 찍은 빛 사진) 와 야외(하늘 계산)
const envs = {};
export async function indoor(name) {
  if (envs[name]) return envs[name];
  const s = (await import(`../lib/hdri/${name}.js`)).default, b = Uint8Array.from(atob(s), c => c.charCodeAt(0)), d = new EXRLoader().parse(b.buffer);
  const t = new THREE.DataTexture(d.data, d.width, d.height, d.format, d.type); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = d.colorSpace || THREE.LinearSRGBColorSpace; t.needsUpdate = true;
  const p = new THREE.PMREMGenerator(renderer), e = p.fromEquirectangular(t).texture; p.dispose(); return envs[name] = { env: e, bg: t };
}
export function sun(scene, dir, span, color = 0xffefd6, power = 5.2, res = 2048) {
  const l = new THREE.DirectionalLight(color, power); l.position.copy(dir).multiplyScalar(span * 2.5); l.castShadow = true; l.shadow.mapSize.set(res, res); const c = l.shadow.camera; c.left = c.bottom = -span; c.right = c.top = span; c.near = .1; c.far = span * 6; l.shadow.bias = -.0004; l.shadow.normalBias = span * .0022; l.shadow.radius = 3; scene.add(l, l.target); return l;
}
export function outdoor(scene, { elev = 38, azim = 145, fog = [60, 900], envI = .42 } = {}) {
  const d = V(0, 0, 0).setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - elev), THREE.MathUtils.degToRad(azim)), mk = () => { const s = new Sky(); s.scale.setScalar(3500); const u = s.material.uniforms; u.mieCoefficient.value = .003; u.rayleigh.value = 1.7; u.mieDirectionalG.value = .75; u.sunPosition.value.copy(d); if (u.cloudCoverage) { u.cloudCoverage.value = .42; u.cloudDensity.value = .42; } if (u.showSunDisc) u.showSunDisc.value = false; return s; };
  const sky = mk(), tmp = new THREE.Scene(); tmp.add(mk()); const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(tmp, 0, .1, 9000).texture; p.dispose(); scene.environmentIntensity = envI; scene.add(sky);
  scene.fog = new THREE.Fog(0x9cc4d8, ...fog); return { dir: d, sky };
}
// 바다: 물결의 기울기를 화면에서 바로 계산한다
export function sea(scene, y, { color = 0x0d5f72, size: S = 3000, scale = 1, near = 0x2c9aa0 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: .12, metalness: 0, ior: 1.33, envMapIntensity: 1 }), U = { uT: { value: 0 }, uS: { value: scale } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWp;uniform float uT,uS;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float wv(vec2 p){float s=0.,a=.5;mat2 r=mat2(.8,.6,-.6,.8);for(int i=0;i<4;i++){s+=a*n2(p+uT*(.35+.2*float(i)));p=r*p*2.1;a*=.5;}return s;}`)
      .replace('#include <normal_fragment_maps>', `vec2 q=vWp.xz*uS;float e=.12,far=clamp(length(vViewPosition)*uS/180.,0.,1.);float c0=wv(q);vec2 g=vec2(wv(q+vec2(e,0.))-c0,wv(q+vec2(0.,e))-c0)/e;vec3 wn=normalize(vec3(-g.x*mix(.32,.05,far),1.,-g.y*mix(.32,.05,far)));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`);
  };
  const o = new THREE.Mesh(new THREE.PlaneGeometry(S, S).rotateX(-Math.PI / 2), m); o.position.y = y; o.receiveShadow = true; scene.add(o); return { mesh: o, tick: dt => { if (!calm) U.uT.value += dt; } };
}
// 먼 섬
export function islands(scene, y, list) {
  const m = mat('forest', 256, grain([38, 74, 46], [92, 128, 78], 12, .5), { bump: 6, rep: [5, 5] }, { roughness: 1 });
  for (const [x, z, r, h, s] of list) { const g = new THREE.PlaneGeometry(2, 2, 70, 70).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getZ(i), d = Math.hypot(a, b), f = Math.max(0, 1 - d * d); p.setY(i, f ** 1.3 * (.35 + fbm(a * 3 + s, b * 3 + s * 2, 5) * 1.1) - .03); } g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.scale.set(r * 1.6, h, r); o.position.set(x, y, z); scene.add(o); }
}
export const shade = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = c.receiveShadow = true; } }); return o; };
export function line3(r = .02, color = 0xc8371f, em = .5) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: em, roughness: .5 })); m.setEnds = (a, b, R = r) => { const d = b.clone().sub(a), l = d.length(); m.position.copy(a).addScaledVector(d, .5); m.scale.set(R, Math.max(l, 1e-4), R); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.visible = l > 1e-4; }; return m; }

// ---------- 그래프
export function chart({ s, x, y, h = 200, dots, marks = [], xt = '', yt = '', fx = v => num(v), fy = v => num(v), logx, ends }) {
  const W = 360, L = 44, R = ends ? 44 : 14, T = 30, B = 36, X = v => L + ((logx ? Math.log(v / x[0]) / Math.log(x[1] / x[0]) : (v - x[0]) / (x[1] - x[0])) || 0) * (W - L - R), Y = v => T + (1 - (v - y[0]) / (y[1] - y[0])) * (h - T - B);
  const yt_ = y[2] || range(5).map(i => y[0] + (y[1] - y[0]) * i / 4), xt_ = x[2] || range(5).map(i => x[0] + (x[1] - x[0]) * i / 4);
  let E = s.filter(q => q.n && q.p.length).map(q => [q, Y(q.p[q.p.length - 1][1])]).sort((a, b) => a[1] - b[1]); for (let i = 1; i < E.length; i++) if (E[i][1] - E[i - 1][1] < 14) E[i][1] = E[i - 1][1] + 14;
  return `<svg class="ch" viewBox="0 0 ${W} ${h}" role="img" aria-label="${yt} 그래프">${yt_.map(v => `<path d="M${L} ${Y(v)}H${W - R}" stroke="var(--line)"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${fy(v)}</text>`).join('')}${xt_.map(v => `<text x="${X(v)}" y="${h - B + 16}" text-anchor="middle">${fx(v)}</text>`).join('')}<text x="${W - R}" y="${h - 4}" text-anchor="end">${xt}</text><text x="4" y="13">${yt}</text>${marks.map(m => `<path d="M${L} ${Y(m[0])}H${W - R}" stroke="var(--red)" stroke-width="2" stroke-dasharray="6 5"/><text x="${W - R - 2}" y="${Y(m[0]) - 6}" text-anchor="end" style="fill:var(--red);font-weight:700">${m[1]}</text>`).join('')}${s.map(q => (q.dots ? q.p : dots ? q.p : []).map(p => `<circle cx="${X(p[0]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="${q.r || 4}" fill="${q.c}" opacity="${q.o || 1}"/>`).join('') + (q.dots ? '' : `<polyline points="${q.p.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="${q.c}" stroke-width="${q.w || 2.5}" stroke-linejoin="round"/>`)).join('')}${E.map(([q, v]) => `<text x="${W - R + 6}" y="${v + 4}" style="fill:${q.c};font-weight:700">${q.n}</text>`).join('')}</svg>`;
}
export const seg = (label, act, items, cur, out = '') => `<div class="pick"><span>${label}${out}</span><div class="seg">${items.map(([v, t]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${v == cur}">${t}</button>`).join('')}</div></div>`;
export const slide = (label, act, min, max, step, v, txt) => `<label class="pick"><span>${label}<em data-val="${act}">${txt}</em></span><input type="range" id="r-${act}" data-act="${act}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
export const btn = (act, t, go = '', dis = '') => `<button class="btn ${go}" data-act="${act}" ${dis ? 'disabled' : ''}>${t}</button>`;
export const stats = a => `<div class="big">${a.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
export const table = (h, r) => `<div class="scroll"><table><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${r.map(x => `<tr class="${x.top ? 'top' : ''}">${(x.c || x).map(y => `<td>${y}</td>`).join('')}</tr>`).join('')}</table></div>`;
