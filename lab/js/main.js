import { renderer, camera, controls, look, flyStep, drawTags, clearTags, pace, clamp } from './core.js';
import { basicHTML, basicAct } from './basics.js';
import { play, toggle, soundOn } from './sound.js';
const TOOL = { stack: [['ratio', '비율과 축척'], ['photo', '사진 자']], terrace: [['blocks', '쌓기나무'], ['rule', '규칙 상자']], weir: [['angle', '각도기'], ['graph', '그래프와 평균'], ['chance', '가능성 실험']], box: [['tile', '무늬 만들기'], ['net', '전개도']], fractal: [['fractal', '프랙털 그리기']], beach: [['sample', '어림 판']] };
const DAYS = [['stack', '스카이워크', '무게중심', '남해를 만나다'], ['fractal', '바래길', '프랙털', '남해를 만나다'], ['terrace', '다랭이마을', '카발리에리의 원리', '조상의 지혜를 배우다'], ['weir', '죽방렴', '큰 수의 법칙', '조상의 지혜를 배우다'], ['box', '전통시장', '최소 겉넓이', '남해를 지키다'], ['beach', '은모래비치', '페르미 추정', '남해를 지키다']];
const $ = i => document.getElementById(i), labs = {}; let cur = null, tab = 'b', step = 0, token = 0, ans = null;
$('days').innerHTML = DAYS.map((d, i) => `<a href="#${d[0]}">${i + 1}일차 ${d[1]}<small>${d[3]}</small></a>`).join('');
const saved = window.claude?.hot?.data || {};
const wait = (t, p) => { $('wait').hidden = t == null; $('wait').style.display = t == null ? 'none' : ''; if (t != null) { $('waitT').textContent = t; $('wait').style.setProperty('--p', p + '%'); } };
const ui = {
  out() { const f = $('fig'); if (f) f.innerHTML = cur.theory[step].fig(); const o = $('out'); if (o && cur?.out) o.innerHTML = cur.out(); document.querySelectorAll('[data-val]').forEach(e => { const v = cur?.vals?.()[e.dataset.val]; if (v != null) e.textContent = v; }); },
  all() { draw(); }, view(n, s) { ui.last = n; const v = cur.views[n]; if (v) { const [p, t] = v[1](); look(p, t, s); } }, lab: () => cur, tab: () => tab, cam: () => camera.position, expo() { renderer.toneMappingExposure = cur.expo ?? 1; }
};
function draw() {
  const d = DAYS.findIndex(x => x[0] == cur.id);
  $('head').innerHTML = `<p>${DAYS[d][3]} · ${d + 1}일차 ${DAYS[d][1]} · ${cur.lesson}</p>${cur.parts ? `<div class="parts" role="group" aria-label="이론 고르기">${cur.parts.map((q, i) => `<button data-part="${i}" aria-pressed="${i == cur.part}"><small>이론 ${i + 1} · ${q.when}</small>${q.name}</button>`).join('')}</div>` : ''}<h2>${cur.title}</h2>`;
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab == tab));
  $('views').innerHTML = Object.entries(cur.views).filter(([k]) => k[0] != '_').map(([k, v]) => `<button data-view="${k}">${v[0]}</button>`).join('') + (document.fullscreenEnabled ? '<button data-full>크게 보기</button>' : '');
  const B = $('body'), y = $('panel').scrollTop;
  if (tab == 'b') B.innerHTML = basicHTML(cur.basicId || cur.id, ans);
  else if (tab == 't') { const T = cur.theory, q = T[step]; B.innerHTML = `<div class="step" aria-live="polite"><h3>${q.h}</h3>${q.p}</div>${q.fig ? '<div id="fig"></div>' : ''}<div class="nav"><button class="btn" data-step="-1" ${step ? '' : 'disabled'}>이전</button><span>${step + 1} / ${T.length}</span>${step < T.length - 1 ? '<button class="btn go" data-step="1">다음</button>' : '<button class="btn go" data-tab="x">실험하기</button>'}</div>${step == T.length - 1 ? `<div class="law">오늘의 수학 원리<b>${cur.law[0]}</b>${cur.law[1]}</div>` : ''}`; }
  else B.innerHTML = `${cur.ctl()}<div id="out" style="display:grid;gap:16px"></div><details><summary>생각해 보기</summary>${cur.ask}</details><div class="pick"><span>이 날 쓰는 도구</span><div class="row">${TOOL[cur.id].map(([a, t]) => `<a class="btn tl" href="#tools/${a}">${t}</a>`).join('')}</div></div>${cur.note ? `<p class="fine">${cur.note}</p>` : ''}`;
  ui.out(); $('panel').scrollTop = y;
}
async function open(id) {
  if (!DAYS.some(d => d[0] == id)) id = DAYS[0][0]; const me = ++token;
  document.querySelectorAll('#days a').forEach(a => a.hash == '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('days').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  if (!labs[id]) { wait('실험 도구를 꺼내는 중이에요', 25); try { const m = await import(`./${id}.js`); wait('화면을 그리는 중이에요', 65); await new Promise(r => setTimeout(r, 30)); labs[id] = await m.default(ui); labs[id].id = id; } catch (e) { console.error(e); if (me == token) wait('실험을 열지 못했어요. 새로 고침을 해 보세요.', 0); return; } }
  if (me != token) return; cur?.leave?.(); clearTags(); $('flat').style.display = 'none'; cur = labs[id]; step = 0; ans = null; tab = saved.id == id && saved.tab ? saved.tab : 'b'; if (saved.id == id && tab == 't') step = clamp(saved.step | 0, 0, cur.theory.length - 1); if (cur.parts) cur.part = saved.id == id && saved.part ? 1 : 0; if (saved.id == id && tab == 't') step = clamp(saved.step | 0, 0, cur.theory.length - 1); saved.id = null;
  controls.enabled = true; controls.minDistance = cur.zoom?.[0] ?? 2; controls.maxDistance = cur.zoom?.[1] ?? 120;   cur.enter?.(); scene(); ui.expo(); draw(); ui.view(ui.last || cur.home || 'v', 0); $('panel').scrollTop = 0; wait(null);
}
const scene = () => { if (tab == 'x') cur.start(); else if (tab == 'b' && cur.basic) cur.basic(); else cur.theory[tab == 'b' ? 0 : step].on(); };
function setTab(t) { if (tab == t) return; tab = t; step = 0; scene(); ui.expo(); draw(); $('panel').scrollTop = 0; }
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (b?.id == 'snd') { toggle(); sndT(); return; } if (!b || !cur) return; const d = b.dataset; play('tap');
  if (d.part) { if (+d.part != cur.part) { cur.part = +d.part; tab = 'b'; step = 0; ans = null; scene(); draw(); $('panel').scrollTop = 0; } $('head').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); }
  else if (d.tab) setTab(d.tab);
  else if (d.step) { step = clamp(step + +d.step, 0, cur.theory.length - 1); cur.theory[step].on(); ui.expo(); draw(); }
  else if (d.view) ui.view(d.view);
  else if ('full' in d) { (document.fullscreenElement ? document.exitFullscreen() : $('app').requestFullscreen())?.catch?.(() => {}); }
  else if (d.b) { if (d.b[0] == 'q') { ans = +d.b[1]; } else basicAct(d.b); draw(); if (/^[qp]/.test(d.b)) play(d.b == 'pb' ? 'good' : d.b[0] == 'p' ? ($('body').querySelector('.pt .law') ? 'good' : 'bad') : $('body').querySelector('.say.ok') ? 'good' : 'bad'); [...document.querySelectorAll('[data-b]')].find(x => x.dataset.b == d.b)?.focus({ preventScroll: true }); }
  else if (d.act) { const id = d.act, v = d.v; cur.act(id, v); if (tab == 'x') { draw(); const n = [...document.querySelectorAll('[data-act]')].find(x => x.dataset.act == id && x.dataset.v == v); n?.focus({ preventScroll: true }); } }
});
document.addEventListener('input', e => { const k = e.target.dataset?.b; if (k) { play('tick', .5); basicAct(k, +e.target.value); const id = e.target.id; clearTimeout(ui.bt); const em = e.target.previousElementSibling.querySelector('em'); em.textContent = em.textContent.replace(/^[\d,]+/, e.target.value); ui.bt = setTimeout(() => { draw(); $(id)?.focus({ preventScroll: true }); }, 140); return; } const a = e.target.dataset?.act; if (a && cur) { play(cur.slideSound || 'tick', (e.target.value - e.target.min) / (e.target.max - e.target.min || 1)); cur.act(a, +e.target.value); ui.out(); } });
$('tabs').addEventListener('keydown', e => { if (/Arrow(Left|Right)/.test(e.key)) { const o = ['b', 't', 'x']; setTab(o[(o.indexOf(tab) + (e.key == 'ArrowRight' ? 1 : 2)) % 3]); document.querySelector('#tabs [aria-selected=true]').focus(); } });
const TL = /^tools(\/|$)/; addEventListener('hashchange', e => { const h = location.hash.slice(1); if (!h || TL.test(h) || (cur?.id == h && /#tools/.test(e.oldURL))) return; open(h); });
addEventListener('labsound', () => sndT());
window.claude?.hot?.snapshot?.(() => ({ id: cur?.id, tab, step, part: cur?.part }));
const sndT = () => { const b = $('snd'); b.textContent = soundOn() ? '소리 켜짐' : '소리 꺼짐'; b.setAttribute('aria-pressed', soundOn()); }; sndT();
let last = 0;
function frame(t) {
  const raw = (t - last) / 1000, dt = Math.min(raw, .05); last = t;
  if (cur && !/\b(intro|tools)\b/.test(document.documentElement.className)) { try { cur.tick?.(dt); flyStep(Math.min(raw, .25)); renderer.render(cur.scene, camera); drawTags(); } catch (e) { console.error(e); renderer.setAnimationLoop(null); wait('문제가 생겼어요. 새로 고침을 해 주세요.', 0); } if (raw < .5) pace(raw); }
}
renderer.setAnimationLoop(frame);
window.__lab = { get cur() { return cur; }, ui };
const h0 = TL.test(location.hash.slice(1)) ? '' : location.hash.slice(1) || saved.id; if (h0) open(h0); else if (!location.hash) setTimeout(() => import('./stack.js').catch(() => { }), 2500); // 시작 화면을 보는 동안 1일차를 미리 받아 둔다
