// 도구들이 함께 쓰는 부품: 글자와 단추, 화면 고쳐 그리기, 끌기, 3D 무대
import { play } from '../sound.js';
export { play };
export const num = (v, d = 0) => (+v).toLocaleString('ko-KR', { maximumFractionDigits: d });
export const iga = s => s + (/[2459]$/.test(s) ? '가' : '이'), ieyo = s => s + (/[2459]$/.test(s) ? '예요' : '이에요');
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), range_ = n => [...Array(n).keys()];
export const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a), lcm = (a, b) => a / gcd(a, b) * b;
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const read = v => { const n = parseFloat(String(v).replace(/[,\s]/g, '')); return Number.isFinite(n) ? n : null; };
export const fr = (a, b) => { const g = gcd(a, b) || 1; a /= g; b /= g; return b == 1 ? num(a) : `<span class="fr"><i>${num(a)}</i><i>${num(b)}</i></span>`; };
export const btn = (a, t, c = '', v = '', x = '') => `<button class="b ${c}" data-a="${a}" data-v="${v}" ${x}>${t}</button>`;
export const row = (...b) => `<div class="rw">${b.join('')}</div>`;
export const seg = (l, a, o, cur) => `<div class="sg" role="group" aria-label="${l}"><span>${l}</span><div>${o.map(([v, t]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${v == cur}">${t}</button>`).join('')}</div></div>`;
export const range = (l, a, mn, mx, st, v, t) => `<div class="rg"><label for="t-${a}">${l}<output>${t ?? v}</output></label><input type="range" id="t-${a}" data-a="${a}" min="${mn}" max="${mx}" step="${st}" value="${v}"></div>`;
export const field = (l, a, v, u = '', x = '') => `<div class="fd"><label for="t-${a}">${l}</label><span><input id="t-${a}" data-a="${a}" value="${esc(v)}" autocomplete="off" ${x || 'inputmode="decimal"'}>${u ? `<em>${u}</em>` : ''}</span></div>`;
export const stat = a => `<dl class="st">${a.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
export const say = (t, c = '') => `<p class="sy ${c}" role="status">${t}</p>`;
export const tint = ['#d5502f', '#f0a010', '#2f8f4e', '#1b91a8', '#3a63b8', '#8a4fb0', '#c2417a', '#7a5a3a'];
export const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// 바뀐 곳만 고친다: 끌고 있는 막대나 쓰고 있는 칸을 놓치지 않는다
export function morph(a, html) { const t = document.createElement('template'); t.innerHTML = html; kids(a, t.content); }
function kids(a, b) {
  const A = [...a.childNodes], B = [...b.childNodes];
  B.forEach((n, i) => { const o = A[i]; if (!o) a.append(n); else if (o.nodeType != n.nodeType || o.nodeName != n.nodeName || o.id != n.id) o.replaceWith(n); else if (n.nodeType == 3) { if (o.data != n.data) o.data = n.data; } else { for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name); for (const { name, value } of n.attributes) if (o.getAttribute(name) != value) o.setAttribute(name, value); kids(o, n); if (o.nodeName == 'INPUT' && o != document.activeElement && o.type != 'file') o.value = n.getAttribute('value') ?? ''; } });
  A.slice(B.length).forEach(n => n.remove());
}

// 도구 하나의 자리: 왼쪽 무대와 오른쪽 조작판
export function seat(stage, side, S) {
  const off = []; let raf = 0, dead = false, ui = () => '', act = () => { }, paint = () => { };
  const T = {
    S, stage, side, get dead() { return dead; },
    on(t, e, f, o) { t.addEventListener(e, f, o); off.push(() => t.removeEventListener(e, f, o)); }, off: f => off.push(f),
    use(o) { ui = o.ui || ui; act = o.act || act; paint = o.paint || paint; T.draw(); },
    draw() { if (dead) return; morph(side, ui()); paint(); }, side_() { if (!dead) morph(side, ui()); }, paint: () => { if (!dead) paint(); },
    soon() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; T.draw(); }); },
    loop(f) { let id, l = performance.now(); const g = t => { if (dead) return; const d = Math.min(.05, (t - l) / 1000); l = t; if (f(d, t) !== false) id = requestAnimationFrame(g); }; id = requestAnimationFrame(g); const stop = () => cancelAnimationFrame(id); off.push(stop); return stop; },
    anim(ms, f, end) { if (calm) { f(1); end?.(); return; } const t0 = performance.now(); return T.loop((d, t) => { const p = clamp((t - t0) / ms, 0, 1); f(p < .5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2); if (p == 1) { end?.(); return false; } }); },
    size() { const r = stage.getBoundingClientRect(); return [Math.max(80, r.width), Math.max(80, r.height)]; },
    resize(f) { const o = new ResizeObserver(() => { if (!dead) f(); }); o.observe(stage); off.push(() => o.disconnect()); },
    // 가운데가 (0,0)인 그림판. down 이 참을 돌려주면 끌기가 시작된다
    svg(o) {
      const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); v.setAttribute('class', 'bd'); v.setAttribute('role', 'img'); v.setAttribute('aria-label', o.label || '도구 그림판'); stage.append(v); let w = 0, h = 0, drag = null;
      const pt = e => { const r = v.getBoundingClientRect(); return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 }; };
      const p = () => { [w, h] = T.size(); v.setAttribute('viewBox', `${-w / 2} ${-h / 2} ${w} ${h}`); v.innerHTML = o.paint(w, h); }; T.resize(p);
      T.on(v, 'pointerdown', e => { if (drag != null) return; const q = pt(e), g = e.target.closest?.('[data-g]')?.dataset.g; if (o.down?.(q, g, e)) { drag = e.pointerId; try { v.setPointerCapture(drag); } catch { } } T.draw(); });
      T.on(v, 'pointermove', e => { if (e.pointerId == drag) { o.move?.(pt(e), e); T.soon(); } });
      for (const k of ['pointerup', 'pointercancel']) T.on(v, k, e => { if (e.pointerId == drag) { drag = null; o.up?.(pt(e), e); T.draw(); } });
      return p;
    },
    canvas(f, label) { const c = document.createElement('canvas'); c.className = 'bd'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', label); stage.append(c); const p = () => { const [w, h] = T.size(), k = Math.min(devicePixelRatio || 1, 2); if (c.width != Math.round(w * k) || c.height != Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); } const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); f(g, w, h); }; T.resize(p); return [c, p]; },
    bar(html) { let b = stage.querySelector('.qb'); if (!b) { b = document.createElement('div'); b.className = 'qb'; stage.append(b); } morph(b, html); b.hidden = !html; },
    end() { dead = true; cancelAnimationFrame(raf); off.splice(0).forEach(f => f()); }
  };
  const hit = e => { const b = e.target.closest('[data-a]'); if (!b || b.tagName == 'INPUT' || b.disabled) return; play('tap'); act(b.dataset.a, b.dataset.v, b); T.draw(); };
  for (const t of [side, stage]) T.on(t, 'click', hit);
  T.on(side, 'input', e => { const a = e.target.dataset.a; if (!a || e.target.type == 'file') return; if (e.target.type == 'range') { play('tick', (e.target.value - e.target.min) / (e.target.max - e.target.min || 1)); act(a, +e.target.value, e.target); } else act(a, e.target.value, e.target); T.draw(); });
  T.on(side, 'change', e => { if (e.target.type == 'file') act(e.target.dataset.a, e.target.files, e.target); });
  T.on(side, 'keydown', e => { if (e.key == 'Enter' && e.target.dataset.enter) { play('tap'); act(e.target.dataset.enter); T.draw(); } });
  return T;
}

// 3D 무대 (쌓기나무, 전개도)
export async function stage3(T, o) {
  const THREE = await import('three'), { OrbitControls } = await import('three/addons/controls/OrbitControls.js'); if (T.dead) return null;
  let R; try { R = new THREE.WebGLRenderer({ antialias: true }); } catch { T.stage.innerHTML = '<p class="nogl">이 기기에서는 3D 화면을 열 수 없어요. 다른 브라우저로 열어 보세요.</p>'; return null; }
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; const c = R.domElement; c.className = 'bd'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', o.label); T.stage.prepend(c);
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#dff0ec'); const cam = new THREE.PerspectiveCamera(36, 1, .1, 200); cam.position.set(...o.eye); const oc = new OrbitControls(cam, c); oc.target.set(...o.at); oc.enableDamping = !calm; oc.minDistance = o.near ?? 4; oc.maxDistance = o.far ?? 40; oc.maxPolarAngle = o.polar ?? 1.55; oc.enablePan = false; oc.update();
  sc.add(new THREE.HemisphereLight('#ffffff', '#b9c9b8', 1.9)); const l = new THREE.DirectionalLight('#fff3dc', 2.4); l.position.set(6, 12, 8); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); const s = o.shade ?? 9; Object.assign(l.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 40 }); l.shadow.bias = -.0006; l.shadow.normalBias = .02; sc.add(l);
  let need = 2; const sz = () => { const [w, h] = T.size(); R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < 1 ? 2 * Math.atan(Math.tan(.314) / (w / h) ** .8) * 57.3 : 36; cam.updateProjectionMatrix(); need = 2; }; T.resize(sz); sz();
  oc.addEventListener('change', () => need = 2); T.loop((d, t) => { oc.update(); if (o.tick?.(d, t)) need = 2; if (need > 0) { need--; R.render(sc, cam); } });
  const ray = new THREE.Raycaster(), at = e => { const r = c.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); return ray; };
  let d0 = null; T.on(c, 'pointerdown', e => { d0 = e.isPrimary ? [e.clientX, e.clientY] : null; }); T.on(c, 'pointerup', e => { if (d0 && Math.hypot(e.clientX - d0[0], e.clientY - d0[1]) < 7) { o.tap?.(at(e)); T.draw(); } d0 = null; });
  T.off(() => { oc.dispose(); sc.traverse(x => { x.geometry?.dispose(); for (const m of [x.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } }); R.dispose(); R.forceContextLoss(); });
  return { THREE, sc, cam, oc, R, wake: () => need = 2, look(p, a) { cam.position.set(...p); if (a) oc.target.set(...a); oc.update(); need = 2; } };
}
export const label3 = (THREE, txt, { c = '#0f2f3c', px = 64, w = 1.4, bg } = {}) => { const k = document.createElement('canvas'); k.width = 256; k.height = 128; const g = k.getContext('2d'); if (bg) { g.fillStyle = bg; g.beginPath(); g.roundRect(28, 20, 200, 88, 24); g.fill(); } g.fillStyle = c; g.font = `700 ${px}px "IBM Plex Sans KR",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 68); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); };
