// الصفحة الرئيسية: نوافذ يختارها المستخدم ويرتبها. لكل نافذة اسم وشرح ودالة ترسمها
window.HomeUI = X => {
const { C, $, esc, eur, nf, n0, L, KIND, WD, M, dm, dfull, today, perName, P, st, V, TV, render, act, toast, OK, head, svg, Inv, Dt } = X;
const T = () => today(), span = () => { const [a, b] = C.range(st.unit, st.at); return [a, b < T() ? b : T()]; }, inR = (l, [a, b]) => l.filter(e => e.date >= a && e.date <= b);
const sales = () => st.twin ? X.twinList(P()).filter(e => e.dir === 'in') : P().entries.filter(e => e.kind === 'sale' && e.date <= T()), amt = e => st.twin ? e.amount : C.gross(e);
const box = (title, sub, body, cls = '') => `<section class="fin ${cls}"><h2>${title}</h2>${sub ? `<p class="soft wsub">${sub}</p>` : ''}${body}</section>`, none = x => `<p class="soft">${x || t('لا توجد بيانات لهذه الفترة بعد.')}</p>`;
const pct = v => `<bdi>${nf1.format(v)} %</bdi>`, nf1 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
const when = () => perName(st.unit, st.at) + (C.range(st.unit, st.at)[1] > T() ? t(' حتى اليوم') : '');
// الفترة السابقة للمقارنة. الفترة الجارية تُقارن بالجزء نفسه منها، واليوم بمثله قبل أسبوع
const before = () => { const [a, b] = C.range(st.unit, st.at); if (st.unit === 'day') return [C.addDays(a, -7), C.addDays(a, -7)]; const [pa, pb] = C.range(st.unit, C.shift(st.unit, st.at, -1)), end = C.addDays(pa, Math.round((C.day(T()) - C.day(a)) / 864e5)); return [pa, b > T() && end < pb ? end : pb]; };
const BEF = { day: t('مقارنةً باليوم نفسه من الأسبوع الماضي'), month: t('مقارنةً بالشهر السابق'), quarter: t('مقارنةً بالربع السابق'), year: t('مقارنةً بالسنة السابقة') };
const diff = (n, o) => o > 0 ? (d => Math.abs(d) < .05 ? t('بلا تغيير') : `<span aria-hidden="true">${d > 0 ? '▲' : '▼'}</span> ${d > 0 ? t('أعلى') : t('أقل')} ${pct(Math.abs(d))}`)((n - o) / o * 100) : '';

// أعمدة: المرور أو الضغط على عمود يعرض تفاصيله في السطر الذي فوقها
const cols = (l, base, o = {}) => { const hi = Math.max(1, ...l.map(x => x.v)), every = Math.ceil(l.length / 12); return `<p class="tip" aria-live="polite" data-base="${esc(base)}">${base}</p><div class="cols" dir="ltr">${l.map((x, i) => `<button type="button" data-tip="${esc(x.tip)}" aria-label="${esc(X.plain(x.tip))}" class="${x.on ? 'on' : ''}"><span><i style="height:${(Math.max(0, x.v) / hi * 100).toFixed(1)}%"></i></span><small>${o.all || i % every === 0 ? x.n : ''}</small></button>`).join('')}</div>`; };
const hbars = l => { const hi = Math.max(1, ...l.map(x => x.v)), all = C.sum(l, x => x.v) || 1; return `<ul class="hb">${l.map(x => `<li><span dir="auto">${esc(x.n)}</span><b>${eur(x.v)}</b><small>${pct(x.v / all * 100)}</small><span class="track"><i style="width:${(x.v / hi * 100).toFixed(1)}%"></i></span></li>`).join('')}</ul>`; };
const group = (l, name, v, n = 5) => { const m = new Map(); for (const e of l) m.set(name(e), (m.get(name(e)) || 0) + v(e)); const s = [...m].map(([n, v]) => ({ n, v })).filter(x => x.v > 0).sort((a, b) => b.v - a.v); return s.length > n + 1 ? [...s.slice(0, n), { n: t('المتبقي'), v: C.sum(s.slice(n), x => x.v) }] : s; };
// مبيعات كل يوم. التقرير الشهري يُوزَّع على أيامه (calc.js)، ولا يُحسب يوم تسليمه يوم مبيع
const daily = l => { if (!st.twin) return C.daily(l); const m = {}, own = new Map(P().entries.map(e => [e.id, e])), add = (d, v, x) => { const o = m[d] ||= { v: 0, cash: 0, card: 0 }; o.v += v; o.cash += x ? x.cash : v; o.card += x ? x.card : 0; if (x) { o.est ||= x.est; o.flat ||= x.flat; } }; for (const e of l) { const s = own.has(e.id) && C.split(own.get(e.id)); if (s) { for (const x of s) if (x.v) add(x.date, x.v, x); } else add(e.date, e.amount); } return m; };
const daySums = (l, real) => Object.fromEntries(Object.entries(daily(l)).filter(([, x]) => !real || !x.flat).map(([d, x]) => [d, x.v]));

const W = {
  report: { get n() { return X.resName(); }, f: () => X.report() },
  accounts: { main: 1, n: t('الحسابات'), f: () => X.accounts() },
  fixed: { wide: 1, main: 1, n: t('مصاريف ثابتة بانتظار التأكيد'), f: () => X.Fx.box() },
  chart: { wide: 1, main: 1, get n() { return `${t('السنة')} <bdi>${st.at.slice(0, 4)}</bdi>`; }, f: () => X.Stat.year() },
  tasks: { main: 1, n: t('المهام'), f: () => X.tasks() },
  profit: { wide: 1, n: t('تفاصيل الربح'), f: () => `<div class="stackv"><h2 class="wt">${t('تفاصيل الربح')}</h2>${X.hero()}</div>` },
  kpis: { wide: 1, main: 1, n: t('أهم الأرقام'), f: () => {
    const p = P(), now = span(), old = before(), g = (k, r) => C.sum(C.pick(p, k, ...r), C.gross), ds = daySums(C.pick(p, 'sale', ...now)), days = Object.keys(ds).length, od = Object.keys(daySums(C.pick(p, 'sale', ...old))).length, r = C.profit(p, ...now, T()), s = g('sale', now), avg = days ? Math.round(s / days) : 0;
    const best = Object.entries(daySums(C.pick(p, 'sale', ...now), 1)).sort((a, b) => b[1] - a[1])[0], c = (n, v, x) => `<div><dt>${n}</dt><dd>${v}</dd><small>${x || '&nbsp;'}</small></div>`;
    return box(t('أهم الأرقام'), `${when()}${t('،')} ${t('شاملةً الضريبة')}. ${BEF[st.unit]}.`, `<dl class="kpis">${c(t('المبيعات'), eur(s), diff(s, g('sale', old)))}${c(t('المشتريات'), eur(g('purchase', now)), diff(g('purchase', now), g('purchase', old)))}${c(t('المصاريف'), eur(g('expense', now)), diff(g('expense', now), g('expense', old)))}${c(t('هامش الربح'), r.sales > 0 ? pct(r.profit / r.sales * 100) : '–', t('من صافي المبيعات'))}${st.unit === 'day' ? '' : c(t('متوسط المبيعات في اليوم'), avg ? eur(avg) : '–', avg && od ? diff(avg, g('sale', old) / od) : '') + c(t('أفضل يوم'), best ? eur(best[1]) : '–', best ? dfull(best[0]) : '')}</dl>`); } },
  links: { wide: 1, main: 1, phone: 1, n: t('اختصارات'), f: () => X.links() },
  days: { wide: 1, n: t('حركة المبيعات'), f: () => {
    const m = daily(sales()), u = st.unit, [a, b] = C.range(u, st.at), l = [], sum = (a, b) => { const o = { v: 0, cash: 0, card: 0 }; for (const d in m) if (d >= a && d <= b) { const x = m[d]; o.v += x.v; o.cash += x.cash; o.card += x.card; o.est ||= x.est; o.flat ||= x.flat; } return o; };
    const tip = (x, n) => `<b>${n}</b>${t('،')} ${x.v ? x.flat ? `${t('متوسط يومي')} <b>${eur(x.v)}</b>` : x.card ? `${t('المجموع')} <b>${eur(x.v)}</b>${t('،')} ${t('نقداً')} <b>${eur(x.cash)}</b>${t('،')} ${x.est ? t('بالبطاقة (متوسط)') : t('بالبطاقة')} <b>${eur(x.card)}</b>` : `<b>${eur(x.v)}</b>` : t('لا توجد مبيعات')}`, put = (x, n, on, name) => l.push({ ...x, n, on, tip: tip(x, name) }), whole = x => ({ ...x, est: false, flat: false, ...(x.flat ? { cash: x.v, card: 0 } : {}) });
    if (u === 'day' || u === 'month') { const x = u === 'day' ? C.addDays(a, -13) : a; for (let d = x; d <= b; d = C.addDays(d, 1)) put(sum(d, d), +d.slice(8), d === (u === 'day' ? a : T()), dfull(d)); }
    else if (u === 'quarter') for (let d = a; d <= b;) { const e = C.addDays(d, (7 - C.day(d).getDay()) % 7), z = e > b ? b : e; put(sum(d, z), `${+d.slice(8)}.${+d.slice(5, 7)}`, T() >= d && T() <= z, `${t('من')} ${dm(d)} ${t('إلى')} ${dm(z)}`); d = C.addDays(z, 1); }
    else for (const y of C.months(a, b)) put(whole(sum(...C.range('month', y + '-01'))), +y.slice(5), y === T().slice(0, 7), M[+y.slice(5) - 1]);
    const all = C.sum(l, x => x.v), open = l.filter(x => x.v).length, est = l.some(x => x.est && !x.flat), flat = l.some(x => x.flat), card = l.some(x => x.card && !x.flat), hi = Math.max(1, ...l.map(x => x.v)), every = Math.ceil(l.length / (innerWidth > 820 ? 31 : 12)), pc = v => (Math.max(0, v) / hi * 100).toFixed(1) + '%';
    const base = `${t('المجموع')} <b>${eur(all)}</b>${(u === 'day' || u === 'month') && open ? `${t('،')} ${t('أيام البيع')} <b><bdi>${open}</bdi></b>${t('،')} ${t('متوسط اليوم')} <b>${eur(Math.round(all / open))}</b>` : ''}`, leg = `<p class="legend">${l.some(x => x.v && !x.flat) ? `<span><i class="dot y"></i>${card ? t('نقداً') : t('المبيعات')}</span>` : ''}${card ? `<span><i class="dot ${est ? 'hat' : ''}"></i>${est ? t('بالبطاقة (متوسط يومي)') : t('بالبطاقة')}</span>` : ''}${flat ? `<span><i class="dot hat"></i>${t('متوسط يومي من التقرير الشهري')}</span>` : ''}</p>`;
    return box(t('حركة المبيعات'), u === 'day' ? t('آخر 14 يوماً، شاملةً الضريبة') : `${perName(u, st.at)}${t('،')} ${t('شاملةً الضريبة')}`, all ? `${leg}<p class="tip" aria-live="polite" data-base="${esc(base)}">${base}</p><div class="cols stk" dir="ltr">${l.map((x, i) => `<button type="button" data-tip="${esc(x.tip)}" aria-label="${esc(X.plain(x.tip))}" class="${x.on ? 'on' : ''}" style="--i:${i}"><span><em style="height:${pc(x.v)}">${x.flat ? '<i class="hat" style="flex:1"></i>' : `${x.card > 0 ? `<i class="${x.est ? 'hat' : 'k'}" style="flex:${x.card}"></i>` : ''}${x.cash > 0 ? `<i class="y" style="flex:${x.cash}"></i>` : ''}`}</em></span><small>${i % every === 0 && !(every > 1 && l.some((y, j) => y.on && j !== i && Math.abs(j - i) < 2)) || x.on ? x.n : ''}</small></button>`).join('')}</div>` : none()); } },
  owed: { main: 1, n: t('المبالغ المستحقة'), f: () => {
    const i = Inv.unpaid(), b = P().dates.filter(x => x.kind === 'bill' && !x.done_at).sort((x, y) => x.date.localeCompare(y.date)), late = l => l.filter(x => (x.due || x.date) && (x.due || x.date) < T()).length;
    const side = (n, v, k, l, href, go) => `<div><dt>${n}</dt><dd>${eur(v)}</dd><small>${k ? `${t('عددها')} <bdi>${k}</bdi>${l ? `${t('،')} <span class="red">${t('منها متأخرة')} <bdi>${l}</bdi></span>` : ''}` : t('لا توجد مبالغ مفتوحة')}</small><a href="#${href}">${go}</a></div>`;
    return box(t('المبالغ المستحقة'), t('جميع المبالغ المفتوحة حتى اليوم'), `<dl class="kpis k2">${side(t('مستحق من العملاء'), C.sum(i, x => x.sum), i.length, late(i), 'invoices', t('فواتير البيع'))}${side(t('مستحق للموردين'), C.sum(b, x => x.amount || 0), b.length, late(b), 'dates', t('المواعيد'))}</dl>`); } },
  dates: { main: 1, n: t('مواعيد قريبة'), f: () => Dt.box() },
  goal: { main: 1, n: t('توقّع نهاية الشهر'), f: () => {
    const ym = T().slice(0, 7), [a, b] = C.range('month', T()), m = daySums(sales()), done = C.sum(Object.keys(m).filter(d => d >= a), d => m[d]), since = C.addDays(T(), -56), w = Array.from({ length: 7 }, () => []);
    for (const d in m) if (d >= since && d < T() && m[d] > 0) w[C.day(d).getDay()].push(m[d]); if (w.flat().length < 5) return box(t('توقّع نهاية الشهر'), '', none(t('يتطلب التوقّع مبيعات 5 أيام على الأقل.')));
    // من يسلّم تقريراً شهرياً لا أيام مسجّلة له في الشهر الجاري، فتُقدَّر أيامه كلها
    const byMonth = sales().some(e => C.isMonthly(P().entries.find(x => x.id === e.id) || { kind: '', date: '' }) && e.date >= since), next = m[T()] ? C.addDays(T(), 1) : T(); let more = 0, left = 0; for (let d = byMonth && !sales().some(e => e.date === b) ? a : next; d <= b; d = C.addDays(d, 1)) { const l = w[C.day(d).getDay()]; if (l.length) { more += C.sum(l, x => x) / l.length; if (d >= next) left++; } }
    const all = Math.round(done + more), pm = C.range('month', C.addMonths(ym, -1) + '-01'), prev = C.sum(Object.keys(m).filter(d => d >= pm[0] && d <= pm[1]), d => m[d]);
    return box(t('توقّع نهاية الشهر'), `${M[+ym.slice(5) - 1]}${t('،')} ${t('شاملةً الضريبة، وفق متوسط آخر 8 أسابيع')}`, `<p class="big">${eur(all)}</p><span class="track"><i class="y" style="width:${(all ? done / all * 100 : 0).toFixed(1)}%"></i></span><p class="soft" style="margin-top:8px">${t('حتى الآن')} ${eur(done)}${t('،')} ${t('أيام العمل المتبقية:')} <bdi>${left}</bdi>${prev ? `. ${t('الشهر الماضي:')} ${eur(prev)}` : ''}.</p>`); } },
  cats: { n: t('توزيع المصاريف'), f: () => { const l = st.twin ? inR(X.twinList(P()), span()).filter(e => e.dir === 'out') : C.pick(P(), 'expense', ...span()), g = group(l, e => L(e.cat) || t('مصاريف أخرى'), amt); return box(t('توزيع المصاريف'), when(), g.length ? hbars(g) : none()); } },
  suppliers: { main: 1, n: t('أكبر الموردين'), f: () => { const g = group(C.pick(P(), 'purchase', ...span()), e => e.who.trim() || t('دون اسم'), C.gross); return box(t('أكبر الموردين'), when(), g.length ? hbars(g) : none()); } },
  week: { n: t('المبيعات حسب أيام الأسبوع'), f: () => {
    const m = daySums(sales(), 1), since = C.addDays(T(), -84), w = Array.from({ length: 7 }, () => []); for (const d in m) if (d >= since && d < T()) w[C.day(d).getDay()].push(m[d]);
    const l = [1, 2, 3, 4, 5, 6, 0].map(i => ({ i, v: w[i].length ? Math.round(C.sum(w[i], x => x) / w[i].length) : 0 })), top = l.reduce((a, b) => b.v > a.v ? b : a); return box(t('المبيعات حسب أيام الأسبوع'), t('متوسط آخر 12 أسبوعاً'), top.v ? cols(l.map(x => ({ n: X.short(x.i), v: x.v, on: x === top, tip: `<b>${eur(x.v)}</b>${t('،')} ${WD[x.i]}` })), `${t('الأعلى مبيعاً:')} <b>${WD[top.i]}</b>${t('،')} ${eur(top.v)}`, { all: 1 }) : none()); } },
  pay: { main: 1, n: t('طرق الدفع'), f: () => {
    const l = C.pick(P(), 'sale', ...span()).filter(e => !Inv.has(e.id)), all = C.sum(l, C.gross), card = C.sum(l, e => e.card || 0), k = all > 0 ? card / all * 100 : 0, cash = all - card;
    return box(t('طرق الدفع'), when(), !(all > 0) ? none() : !card ? none(t('لا توجد مدفوعات بالبطاقة في هذه الفترة.')) : `<div class="split" role="img" aria-label="${t('بالبطاقة')} ${k.toFixed(0)} %"><i style="flex:${k}"></i><i class="y" style="flex:${100 - k}"></i></div><dl class="kpis k2 plain"><div><dt><i class="dot"></i>${t('بالبطاقة')}</dt><dd>${eur(card)}</dd><small>${pct(k)}</small></div><div><dt><i class="dot y"></i>${t('نقداً')}</dt><dd>${eur(cash)}</dd><small>${pct(100 - k)}</small></div></dl>`); } },
  vat: { main: 1, n: t('ضريبة المبيعات'), f: () => X.vatBox() },
  inout: { n: t('الداخل والخارج'), f: () => {
    const p = P(), y0 = st.at.slice(0, 7), l = Array.from({ length: 6 }, (_, i) => C.addMonths(y0, i - 5)).map(m => { const r = C.range('month', m + '-01'); if (st.twin) { const f = C.flow(p, p.all, ...r, T()); return { m, a: f.in, b: f.out }; } const e = b => [r[0], b < T() ? b : T()], x = e(r[1]); return { m, a: C.sum(C.pick(p, 'sale', ...x), C.gross), b: C.sum([...C.pick(p, 'purchase', ...x), ...C.pick(p, 'expense', ...x)], C.gross) }; }), hi = Math.max(1, ...l.flatMap(x => [x.a, x.b]));
    if (!l.some(x => x.a || x.b)) return box(t('الداخل والخارج'), '', none()); const last = l[5], tip = x => `${M[+x.m.slice(5) - 1]}: ${t('الداخل')} <b>${eur(x.a)}</b>${t('،')} ${t('الخارج')} <b>${eur(x.b)}</b>`;
    return box(t('الداخل والخارج'), t('آخر 6 أشهر، شاملةً الضريبة'), `<p class="legend"><span><i class="dot y"></i>${t('الداخل')}</span><span><i class="dot"></i>${t('الخارج')}</span></p><p class="tip" aria-live="polite" data-base="${esc(tip(last))}">${tip(last)}</p><div class="cols duo" dir="ltr">${l.map(x => `<button type="button" data-tip="${esc(tip(x))}" aria-label="${esc(X.plain(tip(x)))}"><span><i class="y" style="height:${(x.a / hi * 100).toFixed(1)}%"></i><i style="height:${(x.b / hi * 100).toFixed(1)}%"></i></span><small>${+x.m.slice(5)}</small></button>`).join('')}</div>`); } },
  months: { wide: 1, n: t('الربح حسب الأشهر'), f: () => X.monthBox() },
  year: { main: 1, n: t('مقارنة بالسنة الماضية'), f: () => {
    const p = P(), [a, b] = span(), y = d => { const m = `${+d.slice(0, 4) - 1}${d.slice(4, 7)}`; return `${m}-${C.pad(Math.min(+d.slice(8), C.dim(m)))}`; }, old = [y(a), st.unit !== 'day' && b === C.range(st.unit, st.at)[1] ? C.range(st.unit, y(a))[1] : y(b)], n = C.profit(p, a, b, T()), o = C.profit(p, ...old, T()), g = (k, r) => C.sum(C.pick(p, k, ...r), C.gross);
    if (!inR(p.entries, old).length) return box(t('مقارنة بالسنة الماضية'), when(), none(t('لا توجد بيانات للفترة نفسها من السنة الماضية.')));
    const r = (x, v, w) => `<tr><th scope="row">${x}</th><td>${eur(v)}</td><td>${eur(w)}</td><td>${diff(v, w) || '–'}</td></tr>`; return box(t('مقارنة بالسنة الماضية'), when(), `<div class="tw"><table class="cmp"><thead><tr><td></td><th scope="col">${t('الآن')}</th><th scope="col">${t('قبل سنة')}</th><th scope="col">${t('الفرق')}</th></tr></thead><tbody>${r(t('المبيعات'), g('sale', [a, b]), g('sale', old))}${r(t('المشتريات'), g('purchase', [a, b]), g('purchase', old))}${r(t('المصاريف'), g('expense', [a, b]), g('expense', old))}${r(t('الربح'), n.profit, o.profit)}</tbody></table></div>`); } },
  stock: { main: 1, n: t('المستودع'), f: () => { const { low, value, count } = Inv.stock(); return box(t('المستودع'), count ? `${t('عدد المواد')} <bdi>${count}</bdi>${value ? `${t('،')} ${t('قيمتها بسعر الشراء')} ${eur(value)}` : ''}` : '', !count ? none(t('لا توجد مواد.')) : low.length ? `<ul class="list">${low.slice(0, 5).map(a => `<li><span><b dir="auto">${esc(a.name)}</b></span><span class="amt"><span class="pill s-late">${t('بقي')} <bdi>${a.left}</bdi></span></span></li>`).join('')}</ul>` : none(t('جميع المواد متوفرة.'))); } },
  last: { n: t('آخر الحركات'), f: () => X.lastBox() }
};
const DEF = { m: ['report', 'accounts', 'fixed', 'chart', 'days', 'links', 'tasks', 'dates', 'goal', 'cats', 'kpis', 'week', 'last', 'months'], t: ['report', 'days', 'cats', 'inout', 'last', 'months'] }, KEY = 'sandook-home';
const mode = () => st.twin ? 't' : 'm', can = k => W[k] && !(st.twin && W[k].main);
// منذ 1.16 التقرير أول نافذة، ومنذ 1.22 كل جزء من النظرة العامة نافذة مستقلة. ومنذ 1.36 نافذة التأكيد. الترتيب المحفوظ قبلها ينتقل مرة واحدة
const read = () => { const d = old(); if (d.v === 4) return d; const n = { ...d, v: 4 }; if (Array.isArray(d.m) && !d.m.includes('fixed')) { const i = Math.max(d.m.indexOf('report'), d.m.indexOf('accounts')) + 1; n.m = [...d.m.slice(0, i), 'fixed', ...d.m.slice(i)]; } return n; };
const old = () => { const d = raw(); if (d.v >= 3) return d; const n = { ...d, v: 3 }; for (const k of ['m', 't']) if (Array.isArray(d[k])) { const l = d.v === 2 ? d[k] : ['report', ...d[k].filter(x => x !== 'profit' && x !== 'report')]; n[k] = k === 'm' ? l.flatMap(x => x === 'report' ? ['report', 'accounts', 'chart', 'tasks'] : [x]) : l; } return n; };
const raw = () => { if (!Store.demo) return Store.access.home || {}; try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const list = () => { const l = read()[mode()]; return [...new Set(Array.isArray(l) ? l : DEF[mode()])].filter(can); };
const save = l => { const d = { ...read() }; if (l) d[mode()] = l; else delete d[mode()]; act(async () => { if (Store.demo) localStorage.setItem(KEY, JSON.stringify(d)); else await Store.setHome(d); }, () => render()); };

// النوافذ في عمودين على الشاشة الكبيرة. النافذة التي لا شريك لها تأخذ العرض كله
const grid = () => {
  const l = list().map(k => { let h; try { h = W[k].f(); } catch (e) { console.error(e); h = box(W[k].n, '', none(t('تعذّر عرض هذه النافذة.'))); } return { k, h, w: W[k].wide }; }).filter(x => x.h); let half = null;
  for (const x of l) { if (W[x.k].phone) continue; if (x.w) { if (half) half.w = 1; half = null; } else half = half ? null : x; } if (half) half.w = 1;
  return `<div class="hgrid">${l.map(x => `<div class="${x.w ? 'w' : ''}${W[x.k].phone ? ' phone' : ''}" data-w="${x.k}">${x.h}</div>`).join('')}</div>${l.length ? '' : `<p class="soft">${t('لا توجد نوافذ معروضة.')}</p>`}<p class="hend"><a class="btn alt" href="#hedit">${t('تعديل نوافذ الرئيسية')}</a></p>`;
};
// الاختصارات تظهر على الهاتف فقط، فلا تُعرض في إعداد الحاسوب
const seen = k => !W[k].phone || innerWidth <= 820;
V.hedit = TV.hedit = () => {
  const l = list().filter(seen), off = Object.keys(W).filter(k => can(k) && seen(k) && !l.includes(k)), b = (a, k, x, y, d) => `<button class="ib" data-hw="${a}:${k}" aria-label="${x}: ${X.plain(W[k].n)}" ${d ? 'disabled' : ''}>${y}</button>`;
  return `${head(t('نوافذ الرئيسية'), '')}
<div class="two"><section class="fin"><h2>${t('نوافذك')} <bdi>(${l.length})</bdi></h2><ol class="hw">${l.map((k, i) => `<li><span><b>${W[k].n}</b></span><span class="hbt">${b('up', k, t('إلى الأعلى'), '↑', !i)}${b('down', k, t('إلى الأسفل'), '↓', i === l.length - 1)}${b('off', k, t('إزالة'), '✕')}</span></li>`).join('') || `<li class="soft">${t('لا توجد نوافذ معروضة.')}</li>`}</ol><div class="acts" style="margin-top:16px"><a class="btn" href="#home">${t('تم')}</a><button class="btn alt" data-hw="reset">${t('الترتيب الأصلي')}</button></div></section>
<section class="fin"><h2>${t('نوافذ متاحة')}</h2><ul class="hw">${off.map(k => `<li><span><b>${W[k].n}</b></span><button class="btn alt" data-hw="on:${k}" aria-label="${t('إضافة')}: ${X.plain(W[k].n)}">${t('إضافة')}</button></li>`).join('') || `<li class="soft">${t('كل النوافذ معروضة.')}</li>`}</ul></section></div>`;
};
document.addEventListener('click', ev => {
  const s = ev.target.closest('[data-hw]')?.dataset.hw; if (!s) return; const [a, k] = s.split(':'), l = list(), i = l.indexOf(k);
  if (a === 'reset') return save(null); if (a === 'on') l.push(k); else if (a === 'off') l.splice(i, 1); else { const s = a === 'up' ? -1 : 1; let j = i + s; while (l[j] && !seen(l[j])) j += s; if (!l[j]) return; [l[i], l[j]] = [l[j], l[i]]; } save(l);
});
const tip = ev => { const b = ev.target.closest?.('[data-tip]'); if (b) b.parentNode.previousElementSibling.innerHTML = b.dataset.tip; }; for (const x of ['pointerover', 'focusin', 'click']) document.addEventListener(x, tip);
document.addEventListener('pointerout', ev => { const c = ev.target.closest?.('.cols'); if (c && ev.pointerType === 'mouse' && !c.contains(ev.relatedTarget)) c.previousElementSibling.innerHTML = c.previousElementSibling.dataset.base; });
return { grid };
};
