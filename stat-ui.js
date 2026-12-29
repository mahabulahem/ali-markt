// نافذة السنة التفاعلية، وقراءة أيام التقرير الشهري من ملفه المرفق
window.StatUI = X => {
const { C, $, esc, eur, M, P, st, today, render, svg } = X, still = () => Prefs.motion === 'off';
// ---- أيام التقرير الشهري: تُقرأ مرة واحدة على كل جهاز وتبقى عليه حتى الخروج
const KEY = 'sandook-days'; let known = null, busy = false; const tried = new Set();
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(known)); } catch {} };
function load() { if (known) return; try { known = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { known = {}; } for (const k in known) C.days[k] = known[k]; }
function forget() { known = null; tried.clear(); for (const k in C.days) delete C.days[k]; try { localStorage.removeItem(KEY); } catch {} }
async function days() {
  load(); if (busy) return; const p = P(), todo = p.entries.filter(e => C.isMonthly(e) && !(e.id in known) && !tried.has(e.id)).sort((a, b) => b.date.localeCompare(a.date)); if (!todo.length) return;
  busy = true; let news = false;
  try { for (const e of todo) {
    if (P() !== p) break; tried.add(e.id); const f = (p.files || []).find(x => x.entry === e.id && x.ext === 'pdf'); if (!f) continue;
    try { const r = await Reader.till(await Store.fileBlob(p.id, f)); if (!known) return; known[e.id] = C.days[e.id] = r && r.ym === e.date.slice(0, 7) ? r.days : null; keep(); news ||= !!r; } catch (x) { console.warn('till', x?.message); }
  } } finally { busy = false; }
  if (P() !== p) days(); else if (news && st.view === 'home') render();
}

// ---- السنة
let y = '', sel = '', mode = 'both', from = '', data = [];
const nice = v => { const p = 10 ** Math.floor(Math.log10(Math.max(1, v))); return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map(k => k * p).find(k => k >= v); };
const read = () => { const p = P(), T = today(); data = Array.from({ length: 12 }, (_, i) => `${y}-${C.pad(i + 1)}`).map(m => { if (m > T.slice(0, 7)) return { m, off: 1 }; const x = C.profit(p, ...C.range('month', m + '-01'), T); return { m, a: x.sales, b: x.goods + x.costs, c: x.profit, off: x.any ? 0 : 1 }; }); };
// موضع كل عمود بالنسبة المئوية من ارتفاع الرسم
function shape() {
  const on = data.filter(x => !x.off), two = mode === 'both', hi = nice(Math.max(100, ...on.map(x => two ? Math.max(x.a, x.b) : x.c))), low = two ? 0 : Math.min(0, ...on.map(x => x.c)), lo = low < 0 ? -nice(-low) : 0, all = hi - lo, z = -lo / all * 100;
  const bar = (v, show) => { const h = show ? Math.abs(v) / all * 100 : 0; return { h, b: v < 0 ? z - h : z }; };
  return { ticks: lo ? [hi, 0, lo] : [hi, hi / 2, 0], z, at: v => (v - lo) / all * 100, l: data.map(x => x.off ? null : { a: bar(Math.max(0, x.a), two), b: bar(Math.max(0, x.b), two), c: bar(x.c, !two) }) };
}
const short = v => `${v < 0 ? '−' : ''}${X.n0.format(Math.abs(v) / 100)} €`;
const facts = () => { const l = sel ? data.filter(x => x.m === sel && !x.off) : data.filter(x => !x.off); return { a: C.sum(l, x => x.a), b: C.sum(l, x => x.b), c: C.sum(l, x => x.c) }; };
const name = () => sel ? M[+sel.slice(5) - 1] : t('السنة كاملة');
function start() { const now = st.at.slice(0, 7), f = st.unit + st.at + P().id; if (from === f) return; from = f; y = now.slice(0, 4); const T = today().slice(0, 7); sel = st.unit === 'year' ? '' : now > T ? T : now; }
const first = () => P().entries.reduce((m, e) => e.date < m ? e.date : m, today()).slice(0, 4);
function year() {
  start(); read(); const s = shape(), f = facts();
  return `<section class="fin yr" id="yr"><div class="lxh"><h2>${t('السنة')} <bdi id="yy">${y}</bdi></h2><div class="yn"><button class="ib" data-yr="y:-1" aria-label="${t('السنة السابقة')}" ${y <= first() ? 'disabled' : ''}>${X.arrow(-1)}</button><button class="ib" data-yr="y:1" aria-label="${t('السنة التالية')}" ${y >= today().slice(0, 4) ? 'disabled' : ''}>${X.arrow(1)}</button></div></div>
<div class="seg full" role="group" aria-label="${t('العرض')}"><button type="button" data-yr="v:both" aria-pressed="${mode === 'both'}">${t('الإيرادات والمصروفات')}</button><button type="button" data-yr="v:profit" aria-pressed="${mode !== 'both'}">${t('الربح والخسارة')}</button></div>
<div class="yf"><p aria-live="polite"><b id="yname">${name()}</b></p><dl><div><dt><i class="dot y"></i>${t('الإيرادات')}</dt><dd data-yf="a" data-v="${f.a}">${eur(f.a)}</dd></div><div><dt><i class="dot"></i>${t('المصروفات')}</dt><dd data-yf="b" data-v="${f.b}">${eur(f.b)}</dd></div><div class="yp ${f.c < 0 ? 'neg' : ''}"><dt><span>${f.c < 0 ? t('خسارة') : t('الربح')}</span></dt><dd data-yf="c" data-v="${f.c}">${eur(f.c)}</dd></div></dl></div>
<div class="yc ${mode}" dir="ltr" id="yc"><div class="yg" aria-hidden="true">${s.ticks.map(v => `<span style="bottom:${s.at(v).toFixed(2)}%">${short(v)}</span>`).join('')}</div><div class="yb"><i class="yh" aria-hidden="true"></i>${data.map((x, i) => { const l = s.l[i], e = k => l ? `<i class="y${k}k ${k === 'c' && x.c < 0 ? 'neg' : ''}" style="--i:${i};height:${l[k].h.toFixed(2)}%;bottom:${l[k].b.toFixed(2)}%"></i>` : `<i class="y${k}k" style="--i:${i};height:0;bottom:${s.z.toFixed(2)}%"></i>`; return `<button type="button" data-yr="m:${x.m}" ${x.off ? 'disabled' : ''} aria-pressed="${x.m === sel}" aria-label="${x.off ? M[i] : say(x, i)}"><span>${e('a')}${e('b')}${e('c')}</span><small>${i + 1}</small></button>`; }).join('')}</div></div>
<div class="acts yacts"><button class="btn alt" data-yr="all" ${sel ? '' : 'disabled'}>${t('السنة كاملة')}</button><button class="btn" data-yr="open">${sel ? t('عرض الشهر') : t('عرض السنة')}</button></div></section>`;
}
const say = (x, i) => esc(`${M[i]}: ${t('الإيرادات')} ${X.plain(eur(x.a))}${t('،')} ${t('المصروفات')} ${X.plain(eur(x.b))}${t('،')} ${x.c < 0 ? t('خسارة') : t('الربح')} ${X.plain(eur(Math.abs(x.c)))}`);
// تحديث الرسم في مكانه، فتتحول الأعمدة من شكل إلى آخر بدل إعادة رسمها
function paint(fresh) {
  const box = $('yr'); if (!box) return; if (fresh) read(); const s = shape(), f = facts(), b = [...box.querySelectorAll('.yb button')];
  $('yy').textContent = y; $('yname').textContent = name(); $('yc').className = 'yc ' + mode;
  box.querySelector('.yg').innerHTML = s.ticks.map(v => `<span style="bottom:${s.at(v).toFixed(2)}%">${short(v)}</span>`).join('');
  b.forEach((e, i) => { const x = data[i], l = s.l[i]; e.disabled = !!x.off; e.dataset.yr = 'm:' + x.m; e.setAttribute('aria-pressed', x.m === sel); e.setAttribute('aria-label', x.off ? M[i] : X.unesc(say(x, i))); ['a', 'b', 'c'].forEach((k, j) => { const c = e.firstChild.children[j]; c.style.height = (l ? l[k].h : 0).toFixed(2) + '%'; c.style.bottom = (l ? l[k].b : s.z).toFixed(2) + '%'; if (k === 'c') c.classList.toggle('neg', x.c < 0); }); });
  box.querySelectorAll('[data-yr^="v:"]').forEach(e => e.setAttribute('aria-pressed', e.dataset.yr === 'v:' + mode));
  const q = v => box.querySelector(`[data-yr="${v}"]`); q('y:-1').disabled = y <= first(); q('y:1').disabled = y >= today().slice(0, 4); q('all').disabled = !sel; q('open').textContent = sel ? t('عرض الشهر') : t('عرض السنة');
  const yp = box.querySelector('.yp'); yp.classList.toggle('neg', f.c < 0); yp.querySelector('dt span').textContent = f.c < 0 ? t('خسارة') : t('الربح');
  for (const k of ['a', 'b', 'c']) roll(box.querySelector(`[data-yf=${k}]`), f[k]);
  mark();
}
function roll(e, to) { const was = +e.dataset.v; e.dataset.v = to; if (still() || was === to) { e.innerHTML = eur(to); return; } const t0 = performance.now(); (function f(n) { if (!e.isConnected || +e.dataset.v !== to) return; const k = Math.min(1, Math.max(0, (n - t0) / 420)), z = 1 - (1 - k) ** 4; e.innerHTML = eur(Math.round(was + (to - was) * z)); if (k < 1) requestAnimationFrame(f); })(t0); }
// الظل خلف الشهر المختار ينزلق إليه
function mark() { const h = document.querySelector('#yc .yh'); if (!h) return; const i = data.findIndex(x => x.m === sel); h.style.opacity = i < 0 ? 0 : 1; if (i >= 0) h.style.transform = `translateX(${i * 100}%)`; }
const pick = m => { if (m === sel || data.find(x => x.m === m)?.off) return; sel = m; paint(); };
document.addEventListener('click', ev => {
  const k = ev.target.closest?.('[data-yr]')?.dataset.yr; if (!k) return; const [a, v] = k.split(':');
  if (a === 'v') { mode = v; paint(); } else if (a === 'm') pick(v); else if (a === 'all') { sel = ''; paint(); }
  else if (a === 'y') { y = String(+y + +v); if (sel) { const m = y + sel.slice(4), T = today().slice(0, 7); sel = m > T ? T : m; } read(); if (sel && data.find(x => x.m === sel)?.off) sel = ''; paint(); }
  else if (a === 'open') { const T = today(); st.unit = sel ? 'month' : 'year'; st.at = (sel || y) === T.slice(0, sel ? 7 : 4) ? T : sel ? sel + '-01' : y + '-01-01'; render(1); }
});
// السحب بالإصبع أو الفأرة فوق الأشهر يعرض أرقامها تباعاً
let drag = null;
document.addEventListener('pointerdown', ev => { if (ev.target.closest?.('#yc .yb')) drag = ev.pointerId; });
document.addEventListener('pointermove', ev => { if (drag !== ev.pointerId) return; const e = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('#yc [data-yr]'); if (e && !e.disabled) pick(e.dataset.yr.slice(2)); });
for (const x of ['pointerup', 'pointercancel']) document.addEventListener(x, () => { drag = null; });
document.addEventListener('keydown', ev => { const e = ev.target.closest?.('#yc button'); if (!e || !/^Arrow(Left|Right)$/.test(ev.key)) return; const l = [...document.querySelectorAll('#yc button:enabled')], n = l[l.indexOf(e) + (ev.key === 'ArrowRight' ? 1 : -1)]; if (n) { ev.preventDefault(); n.focus(); pick(n.dataset.yr.slice(2)); } });
return { year, mark, days, load, forget };
};
