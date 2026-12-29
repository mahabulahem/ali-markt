// الصندوق والبنك: الرصيد الحالي، والسحب والإيداع والتحويل، وكل ما غيّر الرصيد في المدة المختارة
window.CashUI = X => {
const { C, $, esc, eur, parse, back, uid, P, st, V, L, KIND, svg, render, act, toast, dfull, dm, today, picker, go, seek, upsert, price, plain, fly } = X;
const NAME = { cash: t('الصندوق'), bank: t('البنك') }, BAL = { cash: t('رصيد الصندوق'), bank: t('رصيد البنك') };
// الأنواع: الاسم، الأيقونة، من أي حساب. فارغ = يختاره المستخدم
const KD = { out: [t('سحب شخصي'), 'out'], dep: [t('إيداع في البنك'), 'bank', 'cash'], wd: [t('سحب من البنك إلى الصندوق'), 'cash', 'bank'], in: [t('إيداع شخصي'), 'in'], tax: [t('دفع ضريبة المبيعات'), 'pct'] };
const what = m => m.kind === 'move' ? (m.acc === 'cash' ? KD.dep : KD.wd)[0] : m.kind === 'set' ? BAL[m.acc] : KD[m.kind][0];
// سحب أو إيداع في حساب محدد: العنوان، ثم الغرض الذي يختاره المستخدم
const SIDE = { 'cash-': [t('سحب من الصندوق'), ['out', 'dep', 'tax']], 'cash+': [t('إيداع في الصندوق'), ['in', 'wd']], 'bank-': [t('سحب من البنك'), ['out', 'wd', 'tax']], 'bank+': [t('إيداع في البنك'), ['in', 'dep']] };
const WHY = { out: t('شخصي'), in: t('شخصي'), 'cash-dep': t('إلى البنك'), 'bank+dep': t('من الصندوق'), 'cash+wd': t('من البنك'), 'bank-wd': t('إلى الصندوق'), tax: t('ضريبة المبيعات') };
const side = s => { const k = SIDE[s][1][0]; start(k, { side: s, acc: s.slice(0, 4) }); };
const btns = acc => ['-', '+'].map(x => `<button type="button" class="btn" data-cm="side:${acc}${x}" aria-label="${SIDE[acc + x][0]}">${x === '-' ? t('سحب') : t('إيداع')}</button>`).join('');
const T = () => today(), span = () => { const [a, b] = C.range(st.unit, st.at); return [a, b < T() ? b : T()]; };
const has = acc => P().cash.some(m => m.kind === 'set' && m.acc === acc), onDay = (acc, d) => C.between(C.money(P(), T()), acc, d, d);
const signed = s => { const m = String(s).trim().match(/^([-−–])?\s*(.*)$/), v = parse(m[2]); return m[1] ? -v : v; }, sback = v => (v < 0 ? '-' : '') + (v ? back(Math.abs(v)) : '0,00');
const flows = acc => { const [a, b] = span(), l = C.money(P(), T()).filter(x => x.acc === acc && x.at >= a && x.at <= b); return { in: C.sum(l.filter(x => x.amount > 0), x => x.amount), out: C.sum(l.filter(x => x.amount < 0), x => -x.amount) }; };
const seg = (k, l, v, label) => `<div class="seg full pays" role="group" aria-label="${label}">${l.map(([x, n, i]) => `<button type="button" data-cm="${k}:${x}" aria-pressed="${v === x}">${svg(i)}${n}</button>`).join('')}</div>`;
const card = acc => { const [, b] = span(), v = C.balance(P(), acc, b, T()), f = flows(acc); return `<section class="acc ${acc} ${v < 0 ? 'neg' : ''}"><h2>${svg(acc)}${BAL[acc]}</h2>${price(v)}<dl><div><dt>${t('الداخل')}</dt><dd>${eur(f.in)}</dd></div><div><dt>${t('الخارج')}</dt><dd>${eur(f.out)}</dd></div></dl><div class="acts">${btns(acc)}<button class="lnk" data-cm="set:${acc}">${has(acc) ? t('تصحيح الرصيد') : t('إدخال الرصيد')}</button></div></section>`; };
const title = d => d.side ? SIDE[d.side][0] : d.kind === 'set' ? has(d.acc) ? t('تصحيح الرصيد') : t('إدخال الرصيد') : KD[d.kind][0];
// الفرق بين الرصيد المحسوب والرصيد الفعلي
const diff = d => { if (d.kind !== 'set' || !d.date) return ''; const was = d.id ? null : C.balance(P(), d.acc, d.date, T()), v = signed(d.amount); if (was == null || !has(d.acc) && !was) return ''; return `${t('الرصيد المحسوب:')} <b>${eur(was)}</b>${String(d.amount).trim() && !Number.isNaN(v) ? `${t('،')} ${t('الفرق:')} <b class="${v < was ? 'red' : ''}">${eur(v - was)}</b>` : ''}`; };
const form = d => `<form id="cform" class="box" novalidate><h2>${title(d)}</h2>
${d.side ? `<div class="seg full why" role="group" aria-label="${t('الغرض')}">${SIDE[d.side][1].map(k => `<button type="button" data-cm="kind:${k}" aria-pressed="${d.kind === k}">${WHY[d.side + k] || WHY[k]}</button>`).join('')}</div>` : d.kind === 'set' || !KD[d.kind][2] ? seg('acc', [['cash', d.kind === 'set' ? NAME.cash : t('نقداً'), 'cash'], ['bank', NAME.bank, 'bank']], d.acc, t('الحساب')) : ''}
<div class="g2"><label for="c-amount">${d.kind === 'set' ? t('الرصيد الفعلي') : t('المبلغ')}<input id="c-amount" class="bigin" ${d.kind === 'set' && d.acc === 'bank' ? '' : 'inputmode="decimal"'} autocomplete="off" placeholder="0,00" value="${esc(d.amount)}"></label><label for="c-date">${t('التاريخ')}<input id="c-date" type="date" max="${T()}" value="${esc(d.date)}"></label></div>
${d.kind === 'set' ? `<p class="soft" id="cdiff" aria-live="polite">${diff(d)}</p>` : ''}<label for="c-note">${t('ملاحظة')}<input id="c-note" dir="auto" autocomplete="off" maxlength="200" value="${esc(d.note)}"></label>
<p id="cerr" class="red" role="alert" hidden></p><div class="acts"><button class="btn">${t('حفظ')}</button>${d.id ? `<button type="button" class="btn no" data-cm="del">${t('حذف')}</button>` : ''}<button type="button" class="btn alt" data-cm="cancel">${t('إلغاء')}</button></div></form>`;
const row = x => { const e = x.e, sale = e?.kind === 'sale', n = x.inv ? x.inv.who || t('فاتورة بيع') : x.m ? what(x.m) : sale ? x.acc === 'bank' ? t('مبيعات بالبطاقة') : t('مبيعات نقدية') : e.who || L(e.cat) || KIND[e.kind], sub = [NAME[x.acc], x.inv ? x.inv.no : x.m ? x.m.note : sale ? e.no : KIND[e.kind]].filter(Boolean).map(esc).join(t('، ')), at = x.m ? `data-cm="open:${esc(x.m.id)}"` : e?.rule ? `data-rule="${esc(e.rule)}"` : `data-edit="${esc((x.inv || e).id)}"`;
  return `<li><button class="row" ${at}><span><b dir="auto">${esc(n)}</b><small>${sub}</small></span><span class="amt">${x.set ? `<small>${t('الرصيد')}</small>` : ''}${eur(x.amount)}</span></button></li>`; };
V.cash = () => {
  const d = st.cm, [a, b] = span(), f = st.cf || 'all', sets = P().cash.filter(m => m.kind === 'set' && m.date >= a && m.date <= b).map(m => ({ m, set: 1, acc: m.acc, at: m.date, amount: m.amount + onDay(m.acc, m.date) }));
  const l = [...sets, ...C.money(P(), T()).filter(x => x.at >= a && x.at <= b)].filter(x => f === 'all' || x.acc === f).sort((x, y) => y.at.localeCompare(x.at)); let day = '';
  return `<div class="top"><h1>${t('الصندوق والبنك')}</h1></div><div class="top">${picker()}</div>
<div class="accs">${card('cash')}${card('bank')}</div>
${d ? form(d) : `<div class="kinds k5">${Object.entries(KD).map(([k, [n, i]]) => `<button data-cm="new:${k}">${svg(i)}<b>${n}</b></button>`).join('')}</div>`}
<section class="fin"><div class="cmh"><h2>${t('حركة الأموال')}</h2><div class="seg" role="group" aria-label="${t('الحساب')}">${[['all', t('الكل')], ['cash', NAME.cash], ['bank', NAME.bank]].map(([k, n]) => `<button data-cm="f:${k}" aria-pressed="${f === k}">${n}</button>`).join('')}</div></div>
<ul class="list">${l.slice(0, st.show).map(x => (x.at !== day ? `<li class="day">${dfull(day = x.at)} <bdi>${x.at.slice(0, 4)}</bdi></li>` : '') + row(x)).join('') || `<li class="soft">${t('لا توجد حركات في هذه الفترة')}</li>`}</ul>${l.length > st.show ? `<p><button class="btn alt" data-more>${t('عرض المزيد')}</button></p>` : ''}</section>`;
};
const put = async (p, m) => { await Store.putCash(p.id, m); upsert(p.cash, m); }, del = async (p, id) => { await Store.delCash(p.id, id); p.cash = p.cash.filter(x => x.id !== id); };
const start = (kind, x = {}) => { st.cm = { id: '', kind, acc: KD[kind]?.[2] || 'cash', amount: '', date: T(), note: '', ...x }; const f = () => { render(); $('cform')?.scrollIntoView({ block: 'center' }); $('c-amount')?.focus({ preventScroll: true }); }; if (st.view === 'cash') f(); else { addEventListener('hashchange', f, { once: true }); go('cash'); } };
function save() {
  const d = st.cm, p = P(), set = d.kind === 'set', v = set && d.acc === 'bank' ? signed(d.amount) : parse(d.amount), bad = (k, x) => { const el = $('c-' + k); el.setAttribute('aria-invalid', 'true'); el.focus(); $('cerr').textContent = x; $('cerr').hidden = false; };
  document.querySelectorAll('#cform [aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
  if (Number.isNaN(v) || !(set ? String(d.amount).trim() : v > 0)) return bad('amount', t('أدخل المبلغ بهذا الشكل: 1234,56')); if (!d.date || d.date > T()) return bad('date', t('اختر تاريخاً صحيحاً ليس في المستقبل.'));
  // الرصيد الفعلي يشمل ما أُدخل لذلك اليوم، فيُحفظ رصيد بداية اليوم. رصيد واحد لكل حساب في اليوم
  const same = set && p.cash.find(m => m.kind === 'set' && m.acc === d.acc && m.date === d.date && m.id !== d.id), old = p.cash.find(m => m.id === d.id), gone = same && old;
  const m = { id: same?.id || d.id || uid(), kind: /^(dep|wd)$/.test(d.kind) ? 'move' : d.kind, acc: d.acc, date: d.date, amount: set ? v - onDay(d.acc, d.date) : v, note: d.note.trim() }, was = same || old;
  act(async () => { await put(p, m); if (gone) await del(p, old.id); }, () => { st.cm = null; seek(m.date); render(1); fly(); toast(`${t('تم الحفظ')}${t('،')} ${BAL[m.acc]} ${plain(eur(C.balance(p, m.acc, T(), T())))}`, async () => { if (gone) await put(p, old); await (was ? put(p, was) : del(p, m.id)); }); });
}
const ACT = {
  new: k => start(k), set: k => start('set', { acc: k }), cancel: () => { st.cm = null; render(); }, f: k => { st.cf = k; st.show = 60; render(); }, acc: k => { st.cm.acc = k; render(); },
  side, kind: k => { Object.assign(st.cm, { kind: k, acc: KD[k][2] || st.cm.side.slice(0, 4) }); render(); },
  open: id => { const m = P().cash.find(x => x.id === id); if (!m) return; start(m.kind === 'move' ? m.acc === 'cash' ? 'dep' : 'wd' : m.kind, { id, acc: m.acc, date: m.date, note: m.note, amount: m.kind === 'set' ? sback(m.amount + onDay(m.acc, m.date)) : back(m.amount) }); },
  del: () => { const p = P(), m = p.cash.find(x => x.id === st.cm.id); act(() => del(p, m.id), () => { st.cm = null; render(); toast(t('تم حذف الحركة'), () => put(p, m)); }); }
};
document.addEventListener('click', ev => { const el = ev.target.closest('[data-cm]'); if (!el || !P() || !el.dataset.cm) return; const [k, v] = el.dataset.cm.split(/:(.*)/s); if (Object.hasOwn(ACT, k)) ACT[k](v || ''); });
document.addEventListener('input', ev => { if (ev.target.form?.id !== 'cform' || !st.cm) return; st.cm[ev.target.id.slice(2)] = ev.target.value; if ($('cdiff')) $('cdiff').innerHTML = diff(st.cm); });
document.addEventListener('submit', ev => { if (ev.target.id === 'cform') { ev.preventDefault(); save(); } });
return { NAME, BAL, has, start, side, btns, bal: acc => C.balance(P(), acc, span()[1], T()), dirty: () => !!st.cm?.amount, reset() { st.cm = null; st.cf = 'all'; } };
};
