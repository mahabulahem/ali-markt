// المواعيد: فسخ العقود، دفع الفواتير، ومواعيد أخرى. تظهر على الصفحة الرئيسية قبل حلولها، ويمكن نقلها إلى تقويم الهاتف.
window.DatesUI = X => {
const { C, $, esc, eur, parse, back, uid, P, st, V, render, redraw, act, ask, toast, OK, head, dfull, dlong, today, download, ics, late, go } = X;
const KD = { contract: t('فسخ عقد'), bill: t('فاتورة يجب دفعها'), other: t('موعد آخر') }, KS = { contract: t('يحسب آخر يوم للفسخ'), bill: t('المبلغ وآخر يوم للدفع'), other: t('مرة واحدة أو متكرر') };
const KI = { contract: '<path d="M6 3h8.500L19 7.500V21H6z"/><path d="M14 3v5h5M9.500 12.500l5 5M14.500 12.500l-5 5"/>', bill: '<rect x="3.500" y="6" width="17" height="12.500" rx="1.500"/><path d="M3.500 10h17M7 15h4"/>', other: '<rect x="4" y="5.500" width="16" height="14.500" rx="1.500"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>' };
const LEAD = { contract: 30, bill: 5, other: 7 }, EVERY = { 0: t('مرة واحدة'), 1: t('كل شهر'), 3: t('كل 3 أشهر'), 12: t('كل سنة') };
// الشهر الأقصر يأخذ آخر يوم فيه: 31 آذار ناقص شهر = 28 شباط
const months = (d, n) => { const m = C.addMonths(d.slice(0, 7), n); return `${m}-${C.pad(Math.min(+d.slice(8), C.dim(m)))}`; };
const lastDay = x => !x.end ? '' : x.nu === 'm' ? months(x.end, -x.notice) : C.addDays(x.end, -x.notice * (x.nu === 'w' ? 7 : 1));
const left = d => Math.round((C.day(d) - C.day(today())) / 864e5);
const say = n => { const k = Math.abs(n), b = `<bdi>${k}</bdi>`; if (!n) return t('اليوم'); if (n === 1) return t('غداً'); if (Prefs.lang === 'de') return n > 0 ? `In ${b} Tagen` : `${b} ${k === 1 ? 'Tag' : 'Tage'} überfällig`; if (Prefs.lang === 'en') return n > 0 ? `In ${b} days` : `${b} ${k === 1 ? 'day' : 'days'} overdue`; const w = /*raw*/ k === 1 ? 'يوم' : k === 2 ? 'يومين' : `${b} ${k < 11 ? 'أيام' : 'يوماً'}`; return /*raw*/ (n > 0 ? 'بعد ' : 'فات منذ ') + w; };
const open = () => P().dates.filter(x => !x.done_at).sort((a, b) => a.date.localeCompare(b.date));
// مواعيد يعرفها البرنامج وحده: ضريبة الربع المنتهي، وفواتير زبائن متأخرة
function auto() {
  const l = [], T = today(), q = C.range('quarter', C.shift('quarter', T, -1)), due = C.dueDate(q[1]);
  if (due >= T && P().entries.some(e => e.date >= q[0] && e.date <= q[1])) l.push({ title: `${t('إقرار ضريبة المبيعات، الربع')} ${Math.ceil(+q[0].slice(5, 7) / 3)}`, date: due, href: 'tax', lead: 14, id: `vat-${q[1]}` });
  for (const i of late()) l.push({ title: `${t('زبون لم يدفع:')} ${i.who || i.no}`, date: i.due, amount: i.sum, href: 'invoices', lead: 0, id: 'inv-' + i.id }); return l;
}
const soon = () => [...open().map(x => ({ ...x, lead: x.data.lead ?? 7 })), ...auto()].filter(x => left(x.date) <= x.lead).sort((a, b) => a.date.localeCompare(b.date));
const row = (x, btn) => { const n = left(x.date); return `<li><button class="row" ${x.href ? `data-d="go:${x.href}"` : `data-d="open:${esc(x.id)}"`}><span><b dir="auto">${esc(x.title)}</b><small>${x.kind === 'contract' ? t('آخر يوم للفسخ') + ' ' : ''}${dfull(x.date)} <bdi>${x.date.slice(0, 4)}</bdi></small></span><span class="amt">${x.amount ? eur(x.amount) : ''}<small><span class="pill ${n < 0 ? 's-late' : n <= 7 ? 's-soon' : 's-draft'}">${say(n)}</span></small></span></button>${btn && !x.href && (x.kind !== 'contract' || n <= Math.max(60, x.data.lead)) ? `<div class="acts dacts">${doneBtn(x)}</div>` : ''}</li>`; };
const doneBtn = x => x.kind === 'contract' ? `<button class="btn alt" data-d="done:${esc(x.id)}">${t('فسخته')}</button>${x.data.renew ? `<button class="btn alt" data-d="roll:${esc(x.id)}">${t('أبقيه، ذكّرني بالمرة القادمة')}</button>` : ''}` : `<button class="btn alt" data-d="done:${esc(x.id)}">${x.kind === 'bill' ? t('دُفعت') : t('تم')}</button>`;
const box = () => { const l = soon(); return l.length ? `<section class="box" id="soon"><h2>${t('مواعيد قريبة')}</h2><ul class="list">${l.slice(0, 4).map(x => row(x, true)).join('')}</ul><p><a class="btn alt" href="#dates">${t('كل المواعيد')}${l.length > 4 ? ` <bdi>(${l.length})</bdi>` : ''}</a></p></section>` : ''; };
const fresh = (kind, x = {}) => ({ id: '', kind, title: '', date: '', amount: '', end: '', notice: '3', nu: 'm', renew: '12', every: '0', lead: String(LEAD[kind]), note: '', ...x });
const seg = (k, l, v, label) => `<label for="d-${k}"><span>${label}</span><select id="d-${k}" data-dk="${k}">${l.map(([x, n]) => `<option value="${x}" ${String(v) === String(x) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
const inp = (k, label, v, o = '') => `<label for="d-${k}"><span>${label}</span><input id="d-${k}" data-dk="${k}" autocomplete="off" maxlength="200" ${o} value="${esc(v)}"></label>`;
const calc = d => { const n = { end: d.end, notice: +d.notice || 0, nu: d.nu }, l = lastDay(n); return !l ? t('اختر تاريخ انتهاء العقد، فيُحسب آخر يوم للفسخ.') : `${t('آخر يوم للفسخ:')} <b>${dfull(l)} <bdi>${l.slice(0, 4)}</bdi></b>. ${t('يجب أن تصل رسالة الفسخ إلى الشركة قبل نهاية هذا اليوم، فأرسلها قبله بأسبوع على الأقل.')}`; };
const form = d => `<form id="dform" class="box" novalidate><h2>${KD[d.kind]}</h2>
${inp('title', d.kind === 'contract' ? t('اسم العقد') : d.kind === 'bill' ? t('لمن الفاتورة؟') : t('الموعد'), d.title, `dir="auto" placeholder="${d.kind === 'contract' ? t('مثل: عقد الكهرباء') : d.kind === 'bill' ? t('اسم المورّد أو الشركة') : t('مثل: صيانة البراد')}"`)}
${d.kind === 'contract' ? `<div class="g2 cend">${inp('end', t('ينتهي العقد في'), d.end, 'type="date"')}<div class="g2">${inp('notice', t('مهلة الفسخ'), d.notice, 'inputmode="numeric" maxlength="3"')}${seg('nu', [['m', t('أشهر')], ['w', t('أسابيع')], ['d', t('أيام')]], d.nu, t('الوحدة'))}</div></div><p class="note" id="dcalc">${calc(d)}</p>${seg('renew', [[0, t('لا يتجدد')], [1, t('يتجدد كل شهر')], [12, t('يتجدد كل سنة')], [24, t('يتجدد كل سنتين')]], d.renew, t('إذا لم تفسخه'))}`
: `<div class="g2">${inp('date', d.kind === 'bill' ? t('آخر يوم للدفع') : t('التاريخ'), d.date, 'type="date"')}${d.kind === 'bill' ? inp('amount', t('المبلغ'), d.amount, 'inputmode="decimal" placeholder="0,00"') : seg('every', Object.entries(EVERY), d.every, t('التكرار'))}</div>`}
${seg('lead', [[0, t('في اليوم نفسه')], [1, t('قبل يوم')], [5, t('قبل 5 أيام')], [7, t('قبل أسبوع')], [14, t('قبل أسبوعين')], [30, t('قبل شهر')], [60, t('قبل شهرين')]], d.lead, t('ذكّرني'))}
${inp('note', t('ملاحظة'), d.note, `dir="auto" placeholder="${t('مثل: رقم الزبون أو العقد')}"`)}
<p id="derr" class="red" role="alert" hidden></p><div class="acts"><button class="btn">${t('حفظ')}</button>${d.id ? `<button type="button" class="btn alt" data-d="cal:${esc(d.id)}">${t('إضافة إلى تقويم الهاتف')}</button><button type="button" class="btn no" data-d="del">${t('حذف')}</button>` : ''}<button type="button" class="btn alt" data-d="cancel">${t('إلغاء')}</button></div></form>`;
V.dates = () => {
  const d = st.dt, l = open(), a = auto(), done = P().dates.filter(x => x.done_at).sort((x, y) => y.done_at.localeCompare(x.done_at)).slice(0, 20), sum = C.sum(l.filter(x => x.kind === 'bill'), x => x.amount);
  return `${head(t('المواعيد'), t('العقود والفواتير التي يجب ألا تنساها. تظهر على الصفحة الرئيسية قبل موعدها.'))}
${d ? form(d) : `<section class="box"><h2>${t('إضافة موعد')}</h2><div class="kinds k3">${Object.entries(KD).map(([k, n]) => `<button data-d="new:${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${KI[k]}</svg><b>${n}</b><small>${KS[k]}</small></button>`).join('')}</div></section>`}
<section class="fin"><h2>${t('القادمة')}</h2>${sum ? `<p class="soft">${t('مجموع الفواتير غير المدفوعة:')} <b>${eur(sum)}</b></p>` : ''}<ul class="list">${l.map(x => row(x, true)).join('') || `<li class="soft">${t('لا توجد مواعيد بعد.')}</li>`}</ul>${l.length ? `<p><button class="btn alt" data-d="cal:">${t('إضافة الكل إلى تقويم الهاتف')}</button></p>` : ''}</section>
${a.length ? `<section class="fin"><h2>${t('يضيفها البرنامج وحده')}</h2><ul class="list">${a.map(x => row(x)).join('')}</ul></section>` : ''}
${done.length ? `<details class="sec"><summary>${t('المنتهية')}</summary><ul class="list">${done.map(x => `<li><span><b dir="auto">${esc(x.title)}</b><small>${dlong(x.date)}</small></span><button class="btn alt" data-d="undo:${esc(x.id)}">${t('إرجاع')}</button></li>`).join('')}</ul></details>` : ''}`;
};
const upsert = (p, x) => { const i = p.dates.findIndex(y => y.id === x.id); if (i < 0) p.dates.push(x); else p.dates[i] = x; };
const put = async (p, x) => { await Store.putDate(p.id, x); upsert(p, x); }, del = async (p, id) => { await Store.delDate(p.id, id); p.dates = p.dates.filter(x => x.id !== id); };
function save() {
  const d = st.dt, p = P(), bad = (k, m) => { const el = $('d-' + k); el.setAttribute('aria-invalid', 'true'); el.focus(); $('derr').textContent = m; $('derr').hidden = false; }, c = d.kind === 'contract', data = { lead: +d.lead, note: d.note.trim() }; document.querySelectorAll('#dform [aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
  if (!d.title.trim()) return bad('title', t('اكتب اسماً للموعد.')); if (c && !d.end) return bad('end', t('اختر تاريخ انتهاء العقد.')); if (c && !/^\d{1,3}$/.test(d.notice.trim())) return bad('notice', t('اكتب مهلة الفسخ رقماً فقط.')); if (!c && !d.date) return bad('date', t('اختر التاريخ.'));
  const amount = d.kind === 'bill' ? parse(d.amount) : 0; if (Number.isNaN(amount)) return bad('amount', t('اكتب المبلغ بهذا الشكل: 1234,56'));
  if (c) Object.assign(data, { end: d.end, notice: +d.notice, nu: d.nu, renew: +d.renew }); if (d.kind === 'other') data.every = +d.every;
  const x = { id: d.id || uid(), kind: d.kind, title: d.title.trim(), date: c ? lastDay(data) : d.date, amount, data, done_at: null };
  act(() => put(p, x), () => { st.dt = null; render(1); toast(t('تم حفظ الموعد'), null, { label: t('إضافة إلى تقويم الهاتف'), run: () => cal([x]) }); });
}
// التذكير في التقويم الساعة التاسعة صباحاً: مرة قبل الموعد، ومرة في يومه
function cal(l) {
  const o = l.flatMap(x => { const T = `${KD[x.kind]}: ${x.title}${x.amount ? ` (${back(x.amount)} €)` : ''}`, txt = [x.kind === 'contract' ? `${t('آخر يوم للفسخ:')} ${x.date}` : x.date, x.data.note].filter(Boolean).join('\n'), a = C.addDays(x.date, -(x.data.lead || 0)); return [...(a !== x.date && a >= today() ? [{ id: x.id + '-a', at: a + 'T09:00', title: `${t('قريباً:')} ${T}`, text: txt }] : []), { id: x.id, at: x.date + 'T09:00', title: T, text: txt }]; });
  download('SunDooK.ics', ics(o), 'text/calendar'); toast(t('افتح الملف وأضفه إلى التقويم'), null, OK);
}
const by = id => P().dates.find(x => x.id === id), future = (d, n) => { let k = 1, x = d; while (x <= today()) x = months(d, n * k++); return x; };
// العقد المتجدد: الدورة التالية التي ما زال فسخها ممكناً
const next = x => { let k = 1, e; do e = { ...x.data, end: months(x.data.end, x.data.renew * k++) }; while (lastDay(e) <= today()); return { ...x, data: e, date: lastDay(e) }; };
const ACT = {
  new: k => { st.dt = fresh(k); if (st.view !== 'dates') return go('dates'); render(); $('d-title').focus(); }, cancel: () => { st.dt = null; render(); }, go: v => go(v),
  open: id => { const x = by(id); if (!x) return; st.dt = fresh(x.kind, { id, title: x.title, date: x.date, amount: back(x.amount), ...Object.fromEntries(Object.entries(x.data).map(([k, v]) => [k, String(v)])) }); if (st.view === 'dates') render(1); else go('dates'); },
  done: id => { const x = by(id), p = P(), n = x.kind === 'other' && x.data.every ? { ...x, date: future(months(x.date, x.data.every), x.data.every) } : { ...x, done_at: new Date().toISOString() }; act(() => put(p, n), () => { render(); toast(n.done_at ? t('تم') : `${t('الموعد القادم:')} ${n.date.split('-').reverse().join('.')}`, () => put(p, x)); }); },
  roll: id => { const x = by(id), p = P(), n = next(x); act(() => put(p, n), () => { render(); toast(`${t('الموعد القادم:')} ${n.date.split('-').reverse().join('.')}`, () => put(p, x)); }); },
  undo: id => { const p = P(); act(() => put(p, { ...by(id), done_at: null }), () => render()); },
  cal: id => cal(id ? [by(id)] : open().filter(x => x.date >= today())),
  del: () => { const p = P(), x = by(st.dt.id); ask(t('حذف هذا الموعد؟'), esc(x.title), t('حذف نهائي'), () => act(() => del(p, x.id), () => { st.dt = null; render(); toast(t('تم الحذف'), () => put(p, x)); }), true); }
};
document.addEventListener('click', ev => { const el = ev.target.closest('[data-d]'); if (!el || !P()) return; const [k, v] = el.dataset.d.split(/:(.*)/s); ACT[k]?.(v || ''); });
document.addEventListener('input', ev => { const k = ev.target.dataset?.dk; if (!k || !st.dt) return; st.dt[k] = ev.target.value; if ($('dcalc')) $('dcalc').innerHTML = calc(st.dt); });
document.addEventListener('submit', ev => { if (ev.target.id === 'dform') { ev.preventDefault(); save(); } });
return { box, del, dirty: () => !!st.dt, bill: (p, e, due) => put(p, { id: e.id, kind: 'bill', title: e.who || KD.bill, date: due, amount: C.gross(e), data: { lead: 5, note: e.no }, done_at: null }), reset() { st.dt = null; } };
};
