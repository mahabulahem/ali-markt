{
const C = Calc, $ = id => document.getElementById(id);
const today = () => C.iso(new Date());
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const nf = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const n0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const eur = c => `<bdi>${c < 0 ? '−' : ''}${nf.format(Math.abs(c) / 100)} €</bdi>`;
const M = [t('كانون الثاني'), t('شباط'), t('آذار'), t('نيسان'), t('أيار'), t('حزيران'), t('تموز'), t('آب'), t('أيلول'), t('تشرين الأول'), t('تشرين الثاني'), t('كانون الأول')];
const WD = [t('الأحد'), t('الاثنين'), t('الثلاثاء'), t('الأربعاء'), t('الخميس'), t('الجمعة'), t('السبت')];
const KIND = { sale: t('مبيعات'), purchase: t('مشتريات'), expense: t('مصروف') };
const OTHER = 'أخرى', GOODS = 'مشتريات البضاعة'; /*raw*/
const CATS = /*raw*/ ['إيجار', 'رواتب', 'كهرباء وماء', 'هاتف وإنترنت', 'تأمين', 'محاسب ضريبي', 'صيانة وتنظيف', 'أكياس وتغليف', 'سيارة ونقل', 'إعلانات', 'أخرى'];
const dm = s => `${+s.slice(8)}${Prefs.lang === 'de' ? '.' : ''} ${M[+s.slice(5, 7) - 1]}`, dfull = s => `${WD[C.day(s).getDay()]} ${dm(s)}`;
const uid = () => Store.uuid();
const parse = s => { // "1.234,56" أو "1234.56" أو أرقام عربية
  s = String(s).replace(/[٠-٩]/g, d => /*raw*/ '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, ',').replace(/٬/g, '.').replace(/[€\s]/g, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(parseFloat(s) * 100) : NaN;
};
const back = c => c ? nf.format(c / 100) : '';

let shops = [], cur = null, signedIn = false, loadedAt = 0, extra = null, busy = false;
const P = () => cur;
const vat = (p, a, b) => C.vat(p, a, b < today() ? b : today());
// يجمع الحركات المُدخلة مع الحركات المتولدة من المبالغ الشهرية الثابتة
function mix(p) {
  p.entries = [...p.raw, ...C.expand(p.rules.filter(m => !m.twin), today())];
  p.all = [...p.extras, ...C.expand(p.rules.filter(m => m.twin), today()).map(e => ({ ...e, amount: e.g[0] }))];
  p.mixed = today(); return p;
}
const TCATS = /*raw*/ { out: ['مصاريف شخصية', 'سكن', 'سحب المالك', 'قسط قرض', 'استثمار', 'أخرى'], in: ['دخل آخر', 'راتب من عمل آخر', 'إيجار مستلم', 'إيداع من المالك', 'قرض مستلم', 'أخرى'] };
// الأنواع تُحفظ بالعربية دائماً، وتُترجم عند العرض فقط
const KNOWN = new Set([...CATS, ...TCATS.out, ...TCATS.in, GOODS]), L = c => KNOWN.has(c) ? t(c) : c;
const remember = v => { try { localStorage.setItem('ali-markt-shop', v); } catch {} };
const recall = () => { try { return localStorage.getItem('ali-markt-shop'); } catch { return null; } };
const blank = (kind = 'sale') => ({ id: '', kind, date: today(), who: '', no: '', cat: '', note: '', fixed: false, monthly: false, card: '', g7: '', g19: '', g0: '', msg: '' });
const xblank = (dir = 'out') => ({ id: '', dir, date: today(), who: '', cat: '', amount: '', monthly: false });
const rblank = () => ({ id: '', dir: 'out', who: '', cat: '', g7: '', g19: '', g0: '', day: '1', from: today().slice(0, 7), to: '' });
let st = { view: 'home', twin: false, x: xblank(), rule: rblank(), unit: 'month', at: today(), year: +today().slice(0, 4), q: '', f: 'all', show: 60, draft: blank() };
let photo = '', reading = null, toastT, bk = null, depth = 0, shown = 0;
const VERSION = 8;

const ICON = {
  home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>', entries: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>', add: '<path d="M12 5v14M5 12h14"/>',
  profit: '<path d="M4 20h16M7 16v-5M12 16V5M17 16v-8"/>', tax: '<path d="M6 18L18 6"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>', fixed: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2"/><path d="M20 4v5h-5M4 20v-5h5"/>', business: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v2.6M12 17.9v2.6M3.5 12h2.6M17.9 12h2.6M6 6l1.8 1.8M16.2 16.2L18 18M6 18l1.8-1.8M16.2 7.8L18 6"/>',
  back: '<path d="M9 5l7 7-7 7"/>', refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L20 9.2"/><path d="M20 4.2v5h-5"/>',
  projects: '<path d="M4 9l2-5h12l2 5M5 9v11h14V9M4 9h16"/>', twin: '<rect x="4" y="4" width="11" height="11" rx="1.5"/><path d="M9 18.5V20h11V9h-1.5"/>', data: '<path d="M4 7c0-2 3.6-3 8-3s8 1 8 3-3.6 3-8 3-8-1-8-3z"/><path d="M4 7v10c0 2 3.6 3 8 3s8-1 8-3V7M4 12c0 2 3.6 3 8 3s8-1 8-3"/>',
  look: '<path d="M12 4a8 8 0 1 0 0 16c1.6 0 2-1 1.6-2.2-.5-1.5.4-2.8 2-2.8H18c1.300 0 2-1 2-2.500C20 7.500 16.400 4 12 4z"/><circle cx="8" cy="11" r=".6"/><circle cx="11" cy="8" r=".6"/><circle cx="15" cy="8.500" r=".6"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  users: '<circle cx="9" cy="8.500" r="3.500"/><path d="M3 20c0-3.500 2.700-5.500 6-5.500s6 2 6 5.500M16 5.300a3.500 3.500 0 0 1 0 6.400M18 14.900c1.900.8 3 2.600 3 5.100"/>', about: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5.500M12 7.500v.1"/>'
};
const NAV = [['home', t('الرئيسية')], ['entries', t('الحركات')], ['add', t('إدخال')], ['profit', t('الأرباح')], ['tax', t('الضريبة')], ['fixed', t('المبالغ الثابتة')], ['business', t('الإعدادات')]];
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const WORD = /*raw*/ '<svg class="wm" aria-hidden="true" viewBox="-7.0 -70.0 416.0 104.0"><g transform="translate(-26 0)"><g fill="none" stroke="currentColor" stroke-width="16"><g transform="translate(164 -145) rotate(90)"><path d="M128 0V-25a17 17 0 0 1 34 0V0"/></g></g></g><g transform="translate(-31 0)"><g fill="none" stroke="currentColor" stroke-width="16"><path d="M92 -25V4a22 22 0 0 1 -22 22H54a22 22 0 0 1 -22 -22V-12"/><circle cx="75" cy="-25" r="17"/><circle cx="135" cy="-25" r="17"/><path d="M152 -25V9a17 17 0 0 1 -17 17H115"/></g><circle cx="65" cy="-62" r="7.5" fill="currentColor"/><circle cx="85" cy="-62" r="7.5" fill="currentColor"/></g><g fill="none" stroke="currentColor" stroke-width="16"><path d="M268.500 -25V-3.500a34 34 0 0 1 -68 0V-25" stroke-width="8"/><path d="M267 -8H384a17 17 0 0 0 0 -34H350a17 17 0 0 0 -17 17V-8M304 -8V-34"/></g><circle class="c" cx="234.5" cy="-37" r="9" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M218.5 -37.0L215.5 -37.0" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M220.6 -45.0L216.7 -47.3" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M226.5 -50.9L223.4 -56.2" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M234.5 -53.0L234.5 -60.8" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M242.5 -50.9L247.2 -59.0" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M248.4 -45.0L257.9 -50.5" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M250.5 -37.0L263.1 -37.0" fill="none" stroke="currentColor" stroke-width="5.500"/></svg>';
const WL = '<svg class="lt" aria-hidden="true" viewBox="0 -70 421 109"><g fill="none" stroke="currentColor" stroke-width="16"><path d="M44 -62H21.500a13.500 13.500 0 0 0 0 27H28.500a13.500 13.500 0 0 1 0 27H4"/><path d="M68 -50V-25a17 17 0 0 0 34 0V-50"/><path d="M128 0V-25a17 17 0 0 1 34 0V0"/><path d="M188 0V-62H205a27 27 0 0 1 0 54H188"/><g stroke-width="8"><circle cx="273" cy="-25" r="21"/><circle cx="331" cy="-25" r="21"/></g><path d="M374 -70V0M374 -35H396a17 17 0 0 0 17 -17V-70M396 -35a17 17 0 0 1 17 17V0"/></g><path class="sm" d="M267.7 22Q302 46 336.3 22" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><path d="M261.2 -53.1L258.3 -60.0" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M273.0 -55.5L273.0 -63.0" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M284.8 -53.1L287.7 -60.0" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M319.2 -53.1L316.3 -60.0" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M331.0 -55.5L331.0 -63.0" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M342.8 -53.1L345.7 -60.0" fill="none" stroke="currentColor" stroke-width="5.500"/></svg>';
const MARK = '<svg class="mark" aria-hidden="true" viewBox="0 0 100 100" fill="currentColor"><circle cx="50" cy="48" r="12" fill="none" stroke="currentColor" stroke-width="5"/><path d="M31.0 48.0L27.5 48.0" stroke="currentColor" stroke-width="5"/><path d="M33.5 38.5L29.2 36.0" stroke="currentColor" stroke-width="5"/><path d="M40.5 31.5L37.3 25.9" stroke="currentColor" stroke-width="5"/><path d="M50.0 29.0L50.0 21.0" stroke="currentColor" stroke-width="5"/><path d="M59.5 31.5L64.3 23.3" stroke="currentColor" stroke-width="5"/><path d="M66.5 38.5L76.0 33.0" stroke="currentColor" stroke-width="5"/><path d="M69.0 48.0L81.5 48.0" stroke="currentColor" stroke-width="5"/><path d="M21 58a29 29 0 0 0 58 0" fill="none" stroke="currentColor" stroke-width="5"/></svg>';

const isSet = () => st.view.startsWith('s-');
function chrome() {
  const p = P();
  $('shop').innerHTML = `<i>${esc(p.name[0])}</i><b>${esc(p.name)}</b><span>${st.twin ? t('الحساب التوأم') : esc(p.kind || t('مشروع'))}${t('، تبديل')}</span>`;
  for (const [id, x, k] of [['back', t('رجوع'), 'back'], ['refresh', t('تحديث'), 'refresh'], ['gear', t('الإعدادات'), 'business']]) { const b = $(id); if (!b.firstChild) b.innerHTML = svg(k) + `<span>${x}</span>`; b.setAttribute('aria-label', x); b.title = x; }
  $('back').disabled = st.view === 'home' && depth < 2;
  $('gear').toggleAttribute('aria-current', st.view === 'business' || isSet());
  $('nav').setAttribute('aria-label', t('القائمة'));
  document.body.classList.toggle('twin', st.twin);
  $('nav').innerHTML = NAV.filter(([v]) => !st.twin || v !== 'tax').map(([v, x]) => `<a href="#${v}" class="${v === 'add' ? 'add' : v === 'business' || v === 'fixed' && !st.twin ? 'biz' : ''}" ${st.view === v || v === 'business' && isSet() ? 'aria-current="page"' : ''}>${svg(v)}${x}</a>`).join('');
}
const UN = { day: t('يوم'), month: t('شهر'), quarter: t('ربع'), year: t('سنة') };
function perName(u, d) {
  const y = d.slice(0, 4);
  return u === 'day' ? (d === today() ? t('اليوم') : dfull(d)) : u === 'month' ? `${M[+d.slice(5, 7) - 1]} <bdi>${y}</bdi>` : u === 'quarter' ? `${t('الربع')} ${Math.ceil(+d.slice(5, 7) / 3)} <bdi>${y}</bdi>` : `${t('سنة')} <bdi>${y}</bdi>`;
}
const picker = () => `<div class="seg" role="group" aria-label="${t('الفترة')}">${Object.entries(UN).map(([u, x]) => `<button data-unit="${u}" aria-pressed="${st.unit === u}">${x}</button>`).join('')}</div>
<div class="per"><button data-step="-1" aria-label="${t('الفترة السابقة')}">‹</button><b>${perName(st.unit, st.at)}</b><button data-step="1" aria-label="${t('الفترة التالية')}" ${C.range(st.unit, st.at)[1] >= today() ? 'disabled' : ''}>›</button></div>`;

const V = {}, TV = {};
const priceIn = v => `${v < 0 ? '−' : ''}${n0.format(Math.floor(Math.abs(v) / 100))}<sup>,${C.pad(Math.abs(v) % 100)} €</sup>`;
const price = v => `<div class="price" data-v="${v}">${priceIn(v)}</div>`;
// الفرق عن الفترة السابقة. الفترة الجارية تُقارن بالجزء نفسه من الفترة السابقة
function delta(now, f) {
  const u = st.unit, T = today(), [a, b] = C.range(u, st.at); if (u === 'day') return '';
  const [pa, pb] = C.range(u, C.shift(u, st.at, -1)), part = b > T, end = C.addDays(pa, Math.round((C.day(T) - C.day(a)) / 864e5)), was = f(pa, part && end < pb ? end : pb);
  if (was == null) return ''; const d = now - was, name = { month: t('من الشهر السابق'), quarter: t('من الربع السابق'), year: t('من السنة السابقة') }[u];
  return d ? `<p class="delta"><span aria-hidden="true">${d > 0 ? '▲' : '▼'}</span> ${d > 0 ? t('أعلى') : t('أقل')} ${name} ${part ? t('حتى اليوم نفسه') : ''} ${d > 0 ? t('بمقدار') : t('بمقدار')} ${eur(Math.abs(d))}</p>` : '';
}
function bars(chart, ym) {
  const hi = Math.max(1, ...chart.map(c => c.profit)), lo = Math.min(0, ...chart.map(c => c.profit)), span = (hi - lo) * 1.16;
  return `<div class="chart" dir="ltr">${chart.map((c, i) => { const h = Math.abs(c.profit) / span * 100, base = -lo / span * 100, neg = c.profit < 0; return `<button data-month="${c.m}" class="${c.m === ym ? 'now' : ''}" aria-label="${M[+c.m.slice(5) - 1]}: ${nf.format(c.profit / 100)} ${t('يورو')}"><span class="col"><i class="${neg ? 'neg' : ''}" style="--i:${i};height:${h}%;bottom:${neg ? base - h : base}%"></i><em style="bottom:calc(${neg ? base : base + h}% + 3px)">${n0.format(c.profit / 100)}</em></span><span><bdi>${+c.m.slice(5)}</bdi></span></button>`; }).join('')}</div>`;
}
V.home = () => {
  const p = P(), T = today(), [a, b] = C.range(st.unit, st.at), r = C.profit(p, a, b, T), noSale = st.unit === 'day' && !C.pick(p, 'sale', a, b).length, loss = r.profit < 0 && !noSale;
  const abs = Math.abs(r.profit), max = Math.max(r.sales, r.goods + r.costs, 1), pc = v => Math.max(0, v / max * 100).toFixed(2) + '%';
  const title = noSale && r.any ? t('لم تُسجَّل مبيعات هذا اليوم') : !r.any ? t('لا توجد حركات في هذه الفترة') : r.profit === 0 ? t('لا ربح ولا خسارة') : loss ? t('خسارة') : t('ربح');
  const [qa, qb] = C.range('quarter', st.at), q = vat(p, qa, qb);
  const ym = st.at.slice(0, 7), chart = Array.from({ length: 12 }, (_, i) => C.addMonths(ym > T.slice(0, 7) ? T.slice(0, 7) : ym, i - 11)).map(m => ({ m, ...C.profit(p, ...C.range('month', m + '-01'), T) }));
  const missing = []; for (let d = C.addDays(T, -1), i = 0; i < 14; i++, d = C.addDays(d, -1)) if (C.day(d).getDay() && p.entries.some(e => e.kind === 'sale' && e.date < d) && !p.entries.some(e => e.kind === 'sale' && e.date === d)) missing.push(d);
  const last = [...p.entries].filter(e => e.date <= T).sort((x, y) => y.date.localeCompare(x.date)).slice(0, 5);
  return `<div class="top">${picker()}</div>
<section class="hero"><div class="tag ${loss ? 'loss' : ''}"><h1>${title}</h1>${price(noSale ? 0 : r.profit)}<p>${noSale && r.costs ? `${t('حصة اليوم من المصاريف')} ${eur(r.costs)}. ` : ''}${perName(st.unit, st.at)}${t('،')} ${b > T && a <= T ? t('حتى اليوم، ') : ''}${t('قبل ضريبة الدخل')}</p>${r.any ? delta(r.profit, (x, y) => { const o = C.profit(p, x, y, T); return o.any ? o.profit : null; }) : ''}</div>
<dl class="flow"><div><dt>${t('صافي المبيعات دون ضريبة')}</dt><dd>${eur(r.sales)}</dd><span class="track"><i style="width:${pc(r.sales)}"></i></span></div>
<div><dt>${t('تكلفة البضاعة المباعة')}${r.est ? t(' (تقديرية)') : ''}</dt><dd>${eur(-r.goods)}</dd><span class="track"><i class="gap" style="width:${pc(r.sales - r.goods)}"></i><i style="width:${pc(r.goods)}"></i></span></div>
<div><dt>${t('المصاريف')}</dt><dd>${eur(-r.costs)}</dd><span class="track"><i class="gap" style="width:${pc(r.sales - r.goods - r.costs)}"></i><i style="width:${pc(r.costs)}"></i></span></div>
<div><dt><b>${loss ? t('الخسارة') : t('الربح')}</b></dt><dd>${eur(r.profit)}</dd><span class="track"><i class="${loss ? 'r' : 'y'}" style="width:${pc(abs)}"></i></span></div></dl></section>
${r.est && !C.avgRatio(p) ? `<p class="note">${t('لم تُدخل مشتريات بعد، لذلك لا يشمل هذا الربح تكلفة البضاعة.')}</p>` : r.est ? `<p class="note">${t('تكلفة البضاعة مقدّرة بنسبة')} <bdi>${(C.avgRatio(p) * 100).toFixed(1).replace('.', ',')} %</bdi> ${t('من المبيعات، لأن جرد نهاية الشهر لم يُدخل بعد. أدخله في صفحة الأرباح ليصبح الرقم دقيقاً.')}</p>` : ''}
${missing.length ? `<p class="note">${t('لم يُدخل تقرير الصندوق ليوم')} ${missing.slice(0, 3).map(dfull).join(t('، '))}${missing.length > 3 ? `${t('، وأيام أخرى عددها')} ${missing.length - 3}` : ''}. <button class="btn alt" data-fill="${missing[0]}">${t('إدخاله الآن')}</button></p>` : ''}
<div class="two"><section class="fin"><h2>${q.due < 0 ? t('مستحق لك من مصلحة الضرائب') : t('مستحق عليك لمصلحة الضرائب')}</h2><p class="big">${eur(Math.abs(q.due))}</p><p class="soft">${perName('quarter', st.at)}${qb >= T ? t(' حتى اليوم') : ''}${t('، آخر موعد')} ${dfull(C.dueDate(qb))} <bdi>${C.dueDate(qb).slice(0, 4)}</bdi></p><p style="margin-top:14px"><a class="btn alt" href="#tax">${t('تفاصيل الضريبة')}</a></p></section>
<section class="fin"><h2>${t('آخر الحركات')}</h2>${last.length ? `<ul class="list">${last.map(row).join('')}</ul>` : `<p class="soft">${t('لا توجد حركات بعد. ابدأ بإدخال تقرير الصندوق لهذا اليوم.')}</p>`}</section></div>
<section><h2>${t('الربح والخسارة، حسب الأشهر')}</h2>${bars(chart, ym)}<p class="small soft" style="margin-top:8px">${t('الأرقام تحت الأعمدة هي أرقام الأشهر. اضغط على شهر لعرضه.')}</p></section>`;
};
const row = e => `<li><button class="row" ${e.rule ? `data-rule="${esc(e.rule)}"` : `data-edit="${esc(e.id)}"`}><span><b>${esc(e.kind === 'sale' ? t('مبيعات الصندوق') : e.who || L(e.cat) || KIND[e.kind])}</b><small>${dm(e.date)}${e.kind === 'expense' && e.cat ? t('، ') + esc(L(e.cat)) : ''}${e.rule ? t('، شهري ثابت') : ''}${e.no ? `${t('،')} <bdi>` + esc(e.no) + '</bdi>' : ''}</small></span><span class="amt">${eur(e.kind === 'sale' ? C.gross(e) : -C.gross(e))}<small>${t('ضريبة')} ${eur(C.tax(e))}</small></span></button></li>`;

V.entries = () => {
  const q = st.q.trim().toLowerCase(), all = P().entries.filter(e => e.date <= today() && (st.f === 'all' || e.kind === st.f) && (!q || [e.who, e.no, L(e.cat), e.note, KIND[e.kind], dfull(e.date), back(C.gross(e))].join(' ').toLowerCase().includes(q))).sort((a, b) => b.date.localeCompare(a.date));
  let d = '';
  return `<div class="top"><h1>${t('الحركات')}</h1><p class="soft">${t('عدد الحركات:')} <bdi>${all.length}</bdi></p></div>
<div class="filters"><input id="q" type="search" placeholder="${t('ابحث باسم المورّد أو الرقم أو المبلغ')}" aria-label="${t('بحث')}" value="${esc(st.q)}"><div class="seg" role="group" aria-label="${t('النوع')}">${[['all', t('الكل')], ...Object.entries(KIND)].map(([k, x]) => `<button data-f="${k}" aria-pressed="${st.f === k}">${x}</button>`).join('')}</div></div>
<ul class="list">${all.slice(0, st.show).map(e => (e.date !== d ? `<li class="day">${dfull(d = e.date)} <bdi>${e.date.slice(0, 4)}</bdi></li>` : '') + row(e)).join('') || `<li class="soft">${t('لا توجد نتائج. جرّب كلمة أخرى.')}</li>`}</ul>
${all.length > st.show ? `<div><button class="btn alt" data-more>${t('عرض المزيد')}</button></div>` : ''}`;
};

V.add = () => {
  const d = st.draft, sale = d.kind === 'sale', names = [...new Set(P().entries.filter(e => e.kind === d.kind).map(e => e.who).filter(Boolean))];
  const fl = (id, ti, sm) => `<label for="${id}"><span>${ti}<br><small>${sm}</small></span><input id="${id}" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(d[id])}"></label>`;
  return `<div class="top"><h1>${d.id ? t('تعديل حركة') : t('إدخال جديد')}</h1>${d.id ? `<button class="btn alt" data-new>${t('إلغاء التعديل')}</button>` : ''}</div>
<div class="${sale ? '' : 'two'}"><form id="form" novalidate ${sale ? 'style="max-width:680px"' : ''}>
<div class="seg full" role="group" aria-label="${t('نوع الحركة')}">${[['sale', t('مبيعات')], ['purchase', t('مشتريات')], ['expense', t('مصروف')]].map(([k, x]) => `<button type="button" data-kind="${k}" aria-pressed="${d.kind === k}">${x}</button>`).join('')}</div>
${d.msg ? `<p class="note">${esc(d.msg)}</p>` : ''}
<div class="g2"><label for="date">${t('التاريخ')}<input id="date" type="date" value="${d.date}" max="${today()}"></label><label for="no">${sale ? t('رقم Z-Bon') : t('رقم الفاتورة')}<input id="no" dir="auto" autocomplete="off" value="${esc(d.no)}"></label></div>
${sale ? '' : `<label for="who">${d.kind === 'purchase' ? t('المورّد') : t('الجهة المدفوع لها')}<input id="who" dir="auto" list="names" autocomplete="off" value="${esc(d.who)}"></label><datalist id="names">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>`}
${d.kind === 'expense' ? `<label for="cat">${t('نوع المصروف')}<select id="cat"><option value="">${t('اختر')}</option>${CATS.map(c => `<option value="${c}" ${c === d.cat ? 'selected' : ''}>${L(c)}</option>`).join('')}</select></label>` : ''}
<div class="lab"><span>${sale ? t('المبيعات من تقرير الصندوق') : t('مجموع الفاتورة')}${t('، شاملاً الضريبة')}</span></div>
<div class="g3">${fl('g7', '<bdi>7 %</bdi>', sale ? t('معظم الأغذية') : t('شامل الضريبة'))}${fl('g19', '<bdi>19 %</bdi>', sale ? t('المشروبات والتبغ') : t('شامل الضريبة'))}${fl('g0', t('دون ضريبة'), sale ? t('إن وُجد') : t('رواتب، تأمين'))}</div>
${sale ? fl('card', t('منها مدفوع بالبطاقة'), t('اختياري، والباقي نقداً')) : ''}
${d.kind === 'expense' && !d.id ? `<label class="check" for="monthly"><input id="monthly" type="checkbox" ${d.monthly ? 'checked' : ''}><span>${t('يتكرر كل شهر')}<br><small>${t('تُدخله مرة واحدة، ثم يُحتسب تلقائياً في كل شهر ابتداءً من شهر التاريخ أعلاه. مثل الإيجار والاشتراكات.')}</small></span></label><p><a class="btn alt" href="#fixed">${t('عرض المبالغ الشهرية الثابتة')}</a></p>` : ''}
<div class="sumup" id="sumup"></div><p id="err" class="red" role="alert" hidden></p>
<div class="acts"><button class="btn" type="submit">${d.id ? t('حفظ التعديل') : t('حفظ')}</button>${d.id ? `<button class="btn no" type="button" data-del>${t('حذف الحركة')}</button>` : ''}</div></form>
${sale ? '' : `<section class="drop" id="drop"><h2 style="margin:0">${t('قراءة الفاتورة تلقائياً')}</h2><p class="soft">${t('صورة أو PDF أو فاتورة إلكترونية XML. تتم القراءة على جهازك، ولا تُرسل الفاتورة إلى أي جهة ولا تُحفظ صورتها، فاحتفظ بالأصل.')}</p>
<div class="acts"><label class="btn tagb" for="file" tabindex="0" role="button">${t('اختيار فاتورة')}</label><input id="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf,.pdf,.xml">${Store.demo ? `<button type="button" class="btn alt" data-try>${t('تجربة فاتورة وهمية')}</button>` : ''}</div>
<div id="readst" role="status"></div>${photo ? `<img src="${photo}" alt="${t('الفاتورة المختارة')}">` : ''}</section>`}</div>`;
};
function sumup() {
  if (!$('sumup')) return;
  const d = st.draft, g = { 7: parse(d.g7), 19: parse(d.g19), 0: parse(d.g0) }, e = { g }, bad = Object.values(g).some(Number.isNaN);
  $('sumup').innerHTML = bad ? `<p class="soft" style="grid-column:1/-1">${t('اكتب المبالغ بهذا الشكل: 1234,56')}</p>` : `<div><span>${t('المجموع')}</span><b>${eur(C.gross(e))}</b></div><div><span>${d.kind === 'sale' ? t('ضريبة مستحقة عليك') : t('ضريبة تُسترد')}</span><b>${eur(C.tax(e))}</b></div><div><span>${t('الصافي')}</span><b>${eur(C.net(e))}</b></div>`;
}
function status() {
  const el = $('readst'); if (!el) return;
  el.innerHTML = !reading ? '' : reading.err ? `<p class="red">${esc(reading.err)}</p>` : `<p>${t('جارٍ قراءة الفاتورة…')} <bdi>${reading.p || 0} %</bdi></p><div class="meter"><i style="width:${reading.p || 3}%"></i></div>${reading.p ? '' : `<p class="small soft">${t('قد يستغرق تحميل أداة القراءة بعض الوقت في المرة الأولى.')}</p>`}`;
}

V.profit = () => {
  const p = P(), T = today(), y = st.year, ms = Array.from({ length: 12 }, (_, i) => `${y}-${C.pad(i + 1)}`).filter(m => m <= T.slice(0, 7));
  const line = (n, r, c = '') => `<tr class="${c}"><td>${n}</td><td data-l="${t('المبيعات')}">${eur(r.sales)}</td><td data-l="${t('تكلفة البضاعة')}">${eur(r.goods)}${r.est ? '*' : ''}</td><td data-l="${t('المصاريف')}">${eur(r.costs)}</td><td data-l="${t('الربح')}" class="${r.profit < 0 ? 'red' : ''}">${eur(r.profit)}</td></tr>`;
  let body = ''; ms.forEach((m, i) => { body += line(M[+m.slice(5) - 1], C.profit(p, ...C.range('month', m + '-01'), T)); if (i % 3 === 2 || i === ms.length - 1) body += line(t('الربع ') + Math.ceil((i + 1) / 3), C.profit(p, ...C.range('quarter', m + '-01'), T), 'q'); });
  const yr = C.profit(p, `${y}-01-01`, `${y}-12-31`, T), cats = {}; C.pick(p, 'expense', `${y}-01-01`, `${y}-12-31`).forEach(e => cats[e.cat || OTHER] = (cats[e.cat || OTHER] || 0) + C.net(e));
  const cl = Object.entries(cats).sort((a, b) => b[1] - a[1]), top = cl[0]?.[1] || 1, years = p.entries.map(e => +e.date.slice(0, 4)), minY = Math.min(+T.slice(0, 4), ...years);
  const lastFull = T === C.range('month', T)[1] ? T.slice(0, 7) : C.addMonths(T.slice(0, 7), -1);
  const sm = Array.from({ length: 6 }, (_, i) => C.addMonths(lastFull, -i));
  return `<div class="top"><h1>${yr.profit < 0 ? t('خسارة') : t('ربح')} ${t('سنة')} <bdi>${y}</bdi>${y === +T.slice(0, 4) ? t(' حتى اليوم') : ''}: ${eur(Math.abs(yr.profit))}</h1><div class="per"><button data-year="-1" aria-label="${t('السنة السابقة')}" ${y <= minY ? 'disabled' : ''}>‹</button><b><bdi>${y}</bdi></b><button data-year="1" aria-label="${t('السنة التالية')}" ${y >= +T.slice(0, 4) ? 'disabled' : ''}>›</button></div></div>
<p class="ponly">${esc(p.name)}${t('،')} ${dm(T)} <bdi>${T.slice(0, 4)}</bdi></p>
<section><table class="stack"><thead><tr><th>${t('الشهر')}</th><th>${t('المبيعات')}</th><th>${t('تكلفة البضاعة')}</th><th>${t('المصاريف')}</th><th>${t('الربح')}</th></tr></thead><tbody>${body}</tbody><tfoot>${line(t('كل السنة'), yr)}</tfoot></table><p class="noprint" style="margin-top:16px"><button class="btn alt" data-print>${t('طباعة أو حفظ بصيغة PDF')}</button></p><p class="small soft" style="margin-top:10px">${t('جميع المبالغ دون ضريبة المبيعات وقبل ضريبة الدخل. تعني النجمة * أن تكلفة البضاعة تقديرية لعدم اكتمال الجرد.')}</p></section>
<div class="two"><section class="fin"><h2>${t('توزيع المصاريف')}</h2>${cl.map(([c, v]) => `<div class="hbar"><span>${esc(L(c))}</span><b>${eur(v)}</b><span class="track"><i style="width:${v / top * 100}%"></i></span></div>`).join('') || `<p class="soft">${t('لا توجد مصاريف في هذه السنة.')}</p>`}</section>
<section class="fin"><h2>${t('الجرد: البضاعة المتبقية في نهاية الشهر')}</h2><p class="small soft" style="margin-bottom:14px">${t('أدخل قيمة البضاعة الموجودة في المتجر بسعر الشراء ودون ضريبة. يكفي تقدير قريب.')}</p><form id="stock">${sm.map(m => `<label for="s-${m}" class="g2"><span>${M[+m.slice(5) - 1]} <bdi>${m.slice(0, 4)}</bdi></span><input id="s-${m}" data-stock="${m}" inputmode="decimal" placeholder="${t('لم يُدخل')}" value="${p.stock[m] == null ? '' : nf.format(p.stock[m] / 100)}"></label>`).join('')}</form></section></div>`;
};

V.tax = () => {
  const p = P(), T = today(), [a, b] = C.range(st.unit, st.at), v = vat(p, a, b), max = Math.max(v.out7 + v.out19, v.in7 + v.in19, 1), pc = x => Math.max(0, x) / max * 100 + '%';
  const sub = { year: [0, 3, 6, 9].map(i => `${a.slice(0, 4)}-${C.pad(i + 1)}-01`).map(d => ['quarter', d]), }[st.unit] || C.months(...C.range('quarter', st.at)).map(m => ['month', m + '-01']);
  const [qa, qb] = C.range('quarter', st.at), q = vat(p, qa, qb), n = x => n0.format(Math.floor(x / 100));
  return `<div class="top">${picker()}</div>
<section class="hero"><div class="tag ${v.due > 0 ? '' : ''}"><h1>${v.due < 0 ? t('مستحق لك من مصلحة الضرائب') : t('مستحق عليك لمصلحة الضرائب')}</h1>${price(Math.abs(v.due))}<p>${t('ضريبة المبيعات (Umsatzsteuer)،')} ${perName(st.unit, st.at)}${b >= T && a <= T && st.unit !== 'day' ? t(' حتى اليوم') : ''}</p></div>
<dl class="flow"><div><dt>${t('ضريبة محصّلة من الزبائن')}</dt><dd>${eur(v.out7 + v.out19)}</dd><span class="track"><i style="width:${pc(v.out7 + v.out19)}"></i></span></div><div class="small"><dt>${t('من')} <bdi>7 %</bdi></dt><dd>${eur(v.out7)}</dd></div><div class="small"><dt>${t('من')} <bdi>19 %</bdi></dt><dd>${eur(v.out19)}</dd></div>
<div><dt>${t('ضريبة مدفوعة في فواتيرك')}</dt><dd>${eur(-v.in7 - v.in19)}</dd><span class="track"><i style="width:${pc(v.in7 + v.in19)}"></i></span></div><div class="small"><dt>${t('من')} <bdi>7 %</bdi></dt><dd>${eur(-v.in7)}</dd></div><div class="small"><dt>${t('من')} <bdi>19 %</bdi></dt><dd>${eur(-v.in19)}</dd></div></dl></section>
<div class="${Store.admin ? 'two' : ''}"><section class="fin"><h2>${st.unit === 'year' ? t('حسب الأرباع') : perName('quarter', st.at) + t(' حسب الأشهر')}</h2><ul class="list">${sub.filter(([, d]) => d <= T).map(([u, d]) => { const x = vat(p, ...C.range(u, d)); return `<li><button class="row" data-go="${u}:${d}"><span><b>${perName(u, d)}</b><small>${x.due < 0 ? t('مستحق لك') : t('مستحق عليك')}</small></span><span class="amt">${eur(Math.abs(x.due))}</span></button></li>`; }).join('')}${st.unit === 'year' ? '' : `<li><b>${t('مجموع الربع')}${qb >= T ? t(' حتى اليوم') : ''}</b><span class="amt">${eur(Math.abs(q.due))}<small>${q.due < 0 ? t('مستحق لك') : t('مستحق عليك')}</small></span></li>`}</ul><p class="soft" style="margin-top:12px">${t('آخر موعد للدفع:')} ${dfull(C.dueDate(qb))} <bdi>${C.dueDate(qb).slice(0, 4)}</bdi></p></section>
${Store.admin ? `<section class="fin"><h2>${t('للإدخال في ELSTER،')} ${perName('quarter', st.at)}</h2><ul class="list">
${[['81', t('صافي المبيعات بنسبة 19 %'), `<bdi>${n(q.base19)} €</bdi>`], ['86', t('صافي المبيعات بنسبة 7 %'), `<bdi>${n(q.base7)} €</bdi>`], ['66', t('ضريبة فواتير الشراء'), eur(q.in7 + q.in19)], ['83', q.due < 0 ? t('مستحق لك') : t('المتبقي عليك'), eur(q.due)]].map(([k, ti, x]) => `<li><span><b>${t('خانة')} <bdi>${k}</bdi></b><small>${ti}</small></span><span class="amt">${x}</span></li>`).join('')}</ul>
<p class="small soft" style="margin-top:12px">${qb >= T ? t('لم ينتهِ الربع بعد، والأرقام قابلة للتغير. ') : ''}${t('آخر موعد')} ${dfull(C.dueDate(qb))} <bdi>${C.dueDate(qb).slice(0, 4)}</bdi>. ${t('يحسب ELSTER على أساس اليورو الكامل، فقد يظهر فرق ببضعة سنتات. راجع الأرقام مع المحاسب الضريبي قبل الإرسال.')}</p></section>` : ''}</div>`;
};

const monthName = m => `${M[+m.slice(5) - 1]} <bdi>${m.slice(0, 4)}</bdi>`;
const lastRuleMonth = m => m.to && m.to < today().slice(0, 7);
V.fixed = () => {
  const d = st.rule, tw = st.twin, l = P().rules.filter(m => m.twin === tw).sort((a, b) => a.day - b.day), on = l.filter(m => !lastRuleMonth(m)), off = l.filter(lastRuleMonth), now = today().slice(0, 7);
  const tot = dir => C.sum(on.filter(m => m.dir === dir && m.from <= now), C.gross);
  const ms = Array.from({ length: 40 }, (_, i) => C.addMonths(now, 3 - i)), opts = (v, none) => (none ? `<option value="">${none}</option>` : '') + [...new Set([...(v ? [v] : []), ...ms])].sort().reverse().map(m => `<option value="${m}" ${m === v ? 'selected' : ''}>${M[+m.slice(5) - 1]} ${m.slice(0, 4)}</option>`).join('');
  const li = m => `<li><button class="row" data-rule="${esc(m.id)}"><span><b>${esc(m.who || L(m.cat))}</b><small>${esc(L(m.cat))}${t('، يوم')} <bdi>${m.day}</bdi> ${t('من كل شهر، منذ')} ${monthName(m.from)}${m.to ? t(' حتى ') + monthName(m.to) : ''}</small></span><span class="amt">${eur(m.dir === 'in' ? C.gross(m) : -C.gross(m))}</span></button></li>`;
  const old = d.id && P().rules.find(m => m.id === d.id), am = (id, ti, sm) => `<label for="${id}"><span>${ti}<br><small>${sm}</small></span><input id="${id}" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(d[id])}"></label>`;
  return `<div class="top"><h1>${t('المبالغ الشهرية الثابتة')}</h1></div>
<div class="two"><section class="fin"><h2>${t('مجموع المصاريف الثابتة في الشهر:')} ${eur(tot('out'))}</h2>${tw && tot('in') ? `<p class="soft">${t('الدخل الثابت في الشهر:')} ${eur(tot('in'))}</p>` : ''}<p class="soft" style="margin-bottom:8px">${tw ? t('تظهر هنا المبالغ الخاصة بالحساب التوأم. المصاريف الثابتة للمتجر تُدار من الحساب الأساسي وتُحتسب هنا تلقائياً.') : t('تُدخل كل مبلغ مرة واحدة، ويُحتسب تلقائياً كل شهر حتى توقفه.')}</p><ul class="list">${on.map(li).join('') || `<li class="soft">${t('لا توجد مبالغ ثابتة بعد.')}</li>`}</ul>${off.length ? `<h2 style="margin-top:24px">${t('متوقفة')}</h2><ul class="list">${off.map(li).join('')}</ul>` : ''}</section>
<section class="fin"><h2>${old ? t('تعديل مبلغ ثابت') : t('إضافة مبلغ ثابت')}</h2><form id="rform" novalidate>
${tw ? `<div class="seg full" style="grid-template-columns:1fr 1fr" role="group" aria-label="${t('النوع')}">${[['out', t('خارج')], ['in', t('داخل')]].map(([k, x]) => `<button type="button" data-rdir="${k}" aria-pressed="${d.dir === k}">${x}</button>`).join('')}</div>` : ''}
<div class="g2"><label for="rwho">${d.dir === 'in' ? t('المصدر') : t('الجهة أو الوصف')}<input id="rwho" dir="auto" autocomplete="off" maxlength="200" value="${esc(d.who)}"></label><label for="rcat">${t('النوع')}<select id="rcat"><option value="">${t('اختر')}</option>${(tw ? TCATS[d.dir] : CATS).map(c => `<option value="${c}" ${c === d.cat ? 'selected' : ''}>${L(c)}</option>`).join('')}</select></label></div>
${tw ? am('g0', t('المبلغ'), t('إجمالي')) : `<div class="g3">${am('g7', '<bdi>7 %</bdi>', t('شامل الضريبة'))}${am('g19', '<bdi>19 %</bdi>', t('شامل الضريبة'))}${am('g0', t('دون ضريبة'), t('رواتب، تأمين'))}</div>`}
<label for="rday">${t('يوم الدفع من الشهر')}<select id="rday">${Array.from({ length: 31 }, (_, i) => `<option ${+d.day === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>
<div class="g2"><label for="rfrom">${old ? t('يسري التعديل من شهر') : t('ابتداءً من شهر')}<select id="rfrom">${opts(d.from)}</select></label><label for="rto">${t('آخر شهر')}<select id="rto">${opts(d.to, t('مستمر'))}</select></label></div>
${old ? `<p class="small soft">${t('الأشهر السابقة لشهر السريان تبقى كما هي. لإيقاف المبلغ اختر آخر شهر له.')}</p>` : ''}
<p id="rerr" class="red" role="alert" hidden></p><div class="acts"><button class="btn">${old ? t('حفظ التعديل') : t('إضافة')}</button>${old ? `<button class="btn alt" type="button" data-rnew>${t('إلغاء')}</button><button class="btn no" type="button" data-rdel>${t('حذف من جميع الأشهر')}</button>` : ''}</div></form></section></div>`;
};
TV.fixed = V.fixed;

TV.home = () => {
  const p = P(), T = today(), [a, b] = C.range(st.unit, st.at), r = C.flow(p, p.all, a, b, T), loss = r.net < 0, abs = Math.abs(r.net), max = Math.max(r.in, r.out, 1), pc = v => Math.max(0, v / max * 100).toFixed(2) + '%';
  const ym = st.at.slice(0, 7), chart = Array.from({ length: 12 }, (_, i) => C.addMonths(ym, i - 11)).map(m => ({ m, profit: C.flow(p, p.all, ...C.range('month', m + '-01'), T).net }));
  const line = (ti, v) => v ? `<div class="small"><dt>${ti}</dt><dd>${eur(v)}</dd></div>` : '';
  return `<div class="top">${picker()}</div>
<section class="hero"><div class="tag ${loss ? 'loss' : ''}"><h1>${!r.in && !r.out ? t('لا توجد حركات في هذه الفترة') : r.net === 0 ? t('لا ربح ولا خسارة') : loss ? t('خسارة') : t('ربح')}</h1>${price(r.net)}<p>${t('الداخل ناقص الخارج،')} ${perName(st.unit, st.at)}${b > T && a <= T ? t(' حتى اليوم') : ''}</p>${r.in || r.out ? delta(r.net, (x, y) => { const o = C.flow(p, p.all, x, y, T); return o.in || o.out ? o.net : null; }) : ''}</div>
<dl class="flow"><div><dt><b>${t('الداخل')}</b></dt><dd>${eur(r.in)}</dd><span class="track"><i class="y" style="width:${pc(r.in)}"></i></span></div>${line(t('مبيعات المتجر'), r.sales)}${line(t('دخل آخر'), r.other)}
<div><dt><b>${t('الخارج')}</b></dt><dd>${eur(r.out)}</dd><span class="track"><i style="width:${pc(r.out)}"></i></span></div>${line(t('مشتريات البضاعة'), r.goods)}${line(t('مصاريف المتجر'), r.costs)}${line(t('ضريبة المبيعات'), r.vat)}${line(t('مصاريف إضافية'), r.extra)}</dl></section>
<p class="note">${t('يأخذ هذا الحساب بيانات المتجر تلقائياً من الحساب الأساسي بأرقامها الإجمالية، ويضيف إليها ما تُدخله هنا. تُحتسب البضاعة عند شرائها، لذلك قد يختلف الناتج عن ربح الحساب الأساسي.')}</p>
<section><h2>${t('الربح والخسارة، حسب الأشهر')}</h2>${bars(chart, ym)}</section>
<section class="fin"><h2>${t('آخر الحركات')}</h2><ul class="list">${twinList(p).slice(0, 6).map(trow).join('') || `<li class="soft">${t('لا توجد حركات بعد.')}</li>`}</ul></section>`;
};
const twinList = p => [...p.entries.map(e => ({ id: e.id, main: true, dir: e.kind === 'sale' ? 'in' : 'out', date: e.date, who: e.kind === 'sale' ? t('مبيعات المتجر') : e.who || L(e.cat) || KIND[e.kind], cat: e.kind === 'purchase' ? GOODS : e.cat, amount: C.gross(e) })), ...p.all].filter(e => e.date <= today()).sort((a, b) => b.date.localeCompare(a.date));
const trow = e => { const h = `<span><b>${esc(e.who || L(e.cat))}</b><small>${dm(e.date)}${e.cat ? t('، ') + esc(L(e.cat)) : ''}${e.main ? t('، من الحساب الأساسي') : e.rule ? t('، شهري ثابت') : ''}</small></span><span class="amt">${eur(e.dir === 'in' ? e.amount : -e.amount)}</span>`; return e.main ? `<li>${h}</li>` : `<li><button class="row" ${e.rule ? `data-rule="${esc(e.rule)}"` : `data-xedit="${esc(e.id)}"`}>${h}</button></li>`; };
const TF = { all: t('الكل'), in: t('الداخل'), out: t('الخارج'), mine: t('الإضافية') };
TV.entries = () => {
  const q = st.q.trim().toLowerCase(), f = TF[st.f] ? st.f : 'all', all = twinList(P()).filter(e => (f === 'all' || (f === 'mine' ? !e.main : e.dir === f)) && (!q || [e.who, L(e.cat), dfull(e.date), back(e.amount)].join(' ').toLowerCase().includes(q)));
  let d = '';
  return `<div class="top"><h1>${t('الحركات')}</h1><p class="soft">${t('عدد الحركات:')} <bdi>${all.length}</bdi></p></div>
<div class="filters"><input id="q" type="search" placeholder="${t('ابحث بالاسم أو النوع أو المبلغ')}" aria-label="${t('بحث')}" value="${esc(st.q)}"><div class="seg" role="group" aria-label="${t('النوع')}">${Object.entries(TF).map(([k, x]) => `<button data-f="${k}" aria-pressed="${f === k}">${x}</button>`).join('')}</div></div>
<ul class="list">${all.slice(0, st.show).map(e => (e.date !== d ? `<li class="day">${dfull(d = e.date)} <bdi>${e.date.slice(0, 4)}</bdi></li>` : '') + trow(e)).join('') || `<li class="soft">${t('لا توجد نتائج. جرّب كلمة أخرى.')}</li>`}</ul>
${all.length > st.show ? `<div><button class="btn alt" data-more>${t('عرض المزيد')}</button></div>` : ''}`;
};
TV.add = () => {
  const d = st.x;
  return `<div class="top"><h1>${d.id ? t('تعديل حركة إضافية') : t('إدخال حركة إضافية')}</h1></div><div class="two"><form id="xform" novalidate>
<div class="seg full" style="grid-template-columns:1fr 1fr" role="group" aria-label="${t('النوع')}">${[['out', t('خارج')], ['in', t('داخل')]].map(([k, x]) => `<button type="button" data-xdir="${k}" aria-pressed="${d.dir === k}">${x}</button>`).join('')}</div>
<div class="g2"><label for="xdate">${t('التاريخ')}<input id="xdate" type="date" value="${d.date}" max="${today()}"></label><label for="xcat">${t('النوع')}<select id="xcat"><option value="">${t('اختر')}</option>${TCATS[d.dir].map(c => `<option value="${c}" ${c === d.cat ? 'selected' : ''}>${L(c)}</option>`).join('')}</select></label></div>
<label for="xwho">${d.dir === 'in' ? t('المصدر') : t('الجهة أو الوصف')}<input id="xwho" dir="auto" autocomplete="off" maxlength="200" value="${esc(d.who)}"></label>
<label for="xamount">${t('المبلغ الإجمالي')}<input id="xamount" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(d.amount)}"></label>
${d.id ? '' : `<label class="check" for="xmonthly"><input id="xmonthly" type="checkbox" ${d.monthly ? 'checked' : ''}><span>${t('يتكرر كل شهر')}<br><small>${t('تُدخله مرة واحدة ثم يُحتسب تلقائياً كل شهر')}</small></span></label>`}
<p id="xerr" class="red" role="alert" hidden></p><div class="acts"><button class="btn">${d.id ? t('حفظ التعديل') : t('حفظ')}</button>${d.id ? `<button class="btn alt" type="button" data-xnew>${t('إلغاء')}</button><button class="btn no" type="button" data-xdel>${t('حذف الحركة')}</button>` : ''}</div></form>
<section class="drop"><h2 style="margin:0">${t('مبيعات المتجر وفواتيره')}</h2><p class="soft">${t('تُدخل في الحساب الأساسي فقط، ثم تظهر هنا تلقائياً. هذا المكان مخصص لما هو خارج المتجر، مثل المصاريف الشخصية والأقساط والدخل الآخر.')}</p><div><button class="btn alt" data-main>${t('الانتقال إلى الحساب الأساسي')}</button></div></section></div>`;
};
TV.profit = () => {
  const p = P(), T = today(), y = st.year, ms = Array.from({ length: 12 }, (_, i) => `${y}-${C.pad(i + 1)}`).filter(m => m <= T.slice(0, 7)), F = (u, d) => C.flow(p, p.all, ...C.range(u, d), T);
  const line = (n, r, c = '') => `<tr class="${c}"><td>${n}</td><td data-l="${t('الداخل')}">${eur(r.in)}</td><td data-l="${t('الخارج')}">${eur(r.out)}</td><td data-l="${t('الناتج')}" class="${r.net < 0 ? 'red' : ''}">${eur(r.net)}</td></tr>`;
  const yr = F('year', y + '-01-01'), minY = Math.min(+T.slice(0, 4), ...p.entries.map(e => +e.date.slice(0, 4)), ...p.all.map(e => +e.date.slice(0, 4)));
  let body = ''; ms.forEach((m, i) => { body += line(M[+m.slice(5) - 1], F('month', m + '-01')); if (i % 3 === 2 || i === ms.length - 1) body += line(t('الربع ') + Math.ceil((i + 1) / 3), F('quarter', m + '-01'), 'q'); });
  const cats = {}, put = (c, v) => cats[c] = (cats[c] || 0) + v; if (yr.goods) put(GOODS, yr.goods); if (yr.vat > 0) put(t('ضريبة المبيعات'), yr.vat);
  for (const e of twinList(p)) if (e.dir === 'out' && e.date.startsWith(y + '-') && e.cat !== GOODS) put(e.cat || OTHER, e.amount);
  const cl = Object.entries(cats).sort((a, b) => b[1] - a[1]), top = cl[0]?.[1] || 1;
  return `<div class="top"><h1>${yr.net < 0 ? t('خسارة') : t('ربح')} ${t('سنة')} <bdi>${y}</bdi>${y === +T.slice(0, 4) ? t(' حتى اليوم') : ''}: ${eur(Math.abs(yr.net))}</h1><div class="per"><button data-year="-1" aria-label="${t('السنة السابقة')}" ${y <= minY ? 'disabled' : ''}>‹</button><b><bdi>${y}</bdi></b><button data-year="1" aria-label="${t('السنة التالية')}" ${y >= +T.slice(0, 4) ? 'disabled' : ''}>›</button></div></div>
<p class="ponly">${esc(p.name)}${t('،')} ${dm(T)} <bdi>${T.slice(0, 4)}</bdi></p>
<section><table class="stack"><thead><tr><th>${t('الشهر')}</th><th>${t('الداخل')}</th><th>${t('الخارج')}</th><th>${t('الناتج')}</th></tr></thead><tbody>${body}</tbody><tfoot>${line(t('كل السنة'), yr)}</tfoot></table><p class="noprint" style="margin-top:16px"><button class="btn alt" data-print>${t('طباعة أو حفظ بصيغة PDF')}</button></p></section>
<section class="fin"><h2>${t('توزيع الخارج')}</h2>${cl.map(([c, v]) => `<div class="hbar"><span>${esc(L(c))}</span><b>${eur(v)}</b><span class="track"><i style="width:${v / top * 100}%"></i></span></div>`).join('') || `<p class="soft">${t('لا توجد حركات في هذه السنة.')}</p>`}</section>`;
};

// الإعدادات: قائمة من مجموعات، ولكل مجموعة صفحة
const setRow = (id, icon, title, sub) => `<li><a class="row set" href="#${id}">${svg(icon)}<span><b>${title}</b><small>${sub}</small></span><i class="chev" aria-hidden="true">›</i></a></li>`;
const bkLast = () => bk?.find(x => x.kind === 'auto') || bk?.[0];
const stamp = s => { const d = new Date(s); return `${dm(C.iso(d))}${t('،')} <bdi>${C.pad(d.getHours())}:${C.pad(d.getMinutes())}</bdi>`; };
const LANGS = /*raw*/ { ar: 'العربية', de: 'Deutsch', en: 'English' };
const head = (title, sub = '') => `<div class="top"><h1>${title}</h1>${sub ? `<p class="soft" style="width:100%">${sub}</p>` : ''}</div>`;
V.business = () => { const n = esc(P().name); return `${head(t('الإعدادات'))}
<div class="two groups"><section><h2>${t('المشروع «')}${n}»</h2><ul class="list card">
${setRow('s-data', 'data', t('النسخ الاحتياطي والبيانات'), bk ? (bkLast() ? `${t('آخر نسخة:')} ${stamp(bkLast().at)}` : t('لا توجد نسخ بعد')) : t('نسخ تلقائي كل ليلة، استعادة، ملف للمحاسب'))}
${setRow('fixed', 'fixed', t('المبالغ الشهرية الثابتة'), t('الإيجار والاشتراكات وما يتكرر كل شهر'))}
${setRow('s-twin', 'twin', t('الحساب التوأم'), P().twin ? t('مفعّل') : t('غير مفعّل'))}
${Store.admin && !Store.demo ? setRow('s-users', 'users', t('المستخدمون والصلاحيات'), t('من يستطيع فتح هذا المشروع')) : ''}</ul></section>
<section><h2>${t('البرنامج والحساب')}</h2><ul class="list card">
${setRow('s-projects', 'projects', t('المشاريع'), t('التبديل بين المشاريع وإضافة مشروع جديد'))}
${setRow('s-look', 'look', t('المظهر واللغة'), t('الألوان، حجم الخط، اللغة، الحركة'))}
${Store.demo ? '' : setRow('s-security', 'lock', t('الأمان وتسجيل الدخول'), t('البصمة أو الوجه، كلمة المرور'))}
${setRow('s-about', 'about', t('حول البرنامج'), t('الإصدار والإضافة إلى الشاشة الرئيسية'))}</ul></section></div>
${Store.demo ? '' : `<div class="acts between"><span class="soft"><bdi>${esc(Store.email)}</bdi></span><button class="btn alt" data-out>${t('تسجيل الخروج')}</button></div>`}`; };
V['s-projects'] = () => `${head(t('المشاريع'), t('كل مشروع منفصل تماماً بحركاته وأرباحه وضريبته.'))}
<div class="two"><section class="fin"><h2>${t('مشاريعك')}</h2><ul class="list">${shops.map(shopRow).join('')}</ul></section>
<section class="fin"><h2>${t('إضافة مشروع')}</h2><form id="newshop"><label for="nname">${t('اسم المشروع الجديد')}<input id="nname" autocomplete="off" maxlength="40"></label><label for="nkind">${t('نوع المشروع')}<input id="nkind" autocomplete="off" maxlength="40" placeholder="${t('مطعم، متجر…')}"></label><div><button class="btn">${t('إضافة مشروع')}</button></div></form></section></div>`;
V['s-twin'] = () => `${head(t('الحساب التوأم'))}
<section class="fin" style="max-width:680px"><p class="soft" style="margin-bottom:18px">${t('حساب مرافق لمشروع «')}${esc(P().name)}» ${t('يأخذ كل بياناته تلقائياً، وتضيف إليه ما هو خارج المتجر لترى الداخل والخارج عموماً دون تفاصيل ضريبية. لا يغيّر شيئاً في الحساب الأساسي أو الضريبة، ويراه كل من يملك صلاحية المشروع.')}</p><div class="acts">${P().twin ? `<button class="btn" data-shop="${esc(P().id)}" ${st.twin ? '' : 'data-tw'}>${st.twin ? t('فتح الحساب الأساسي') : t('فتح الحساب التوأم')}</button><button class="btn no" data-twin="0">${t('إخفاء الحساب التوأم')}</button>` : `<button class="btn" data-twin="1">${t('إنشاء الحساب التوأم')}</button>`}</div></section>`;
const BK = { auto: t('تلقائية'), manual: t('يدوية'), safety: t('قبل استعادة') };
const lastDown = () => { try { return localStorage.getItem('sandook-down-' + P().id); } catch { return null; } };
V['s-data'] = () => { const ld = lastDown(), old = !ld || Date.now() - ld > 30 * 864e5; return `${head(t('النسخ الاحتياطي والبيانات'), `${t('مشروع «')}${esc(P().name)}»`)}
<div class="two"><section class="fin"><h2>${t('النسخ المحفوظة')}</h2><p class="soft" style="margin-bottom:14px">${t('تُحفظ نسخة كاملة تلقائياً كل ليلة إذا تغيّر شيء. تبقى آخر 30 نسخة، ومعها نسخة من كل شهر لمدة سنة.')}</p>
<div class="acts" style="margin-bottom:10px"><button class="btn" data-bmake>${t('إنشاء نسخة الآن')}</button></div>
${bk ? `<ul class="list">${bk.map(x => `<li><button class="row" data-bk="${esc(x.id)}"><span><b>${stamp(x.at)}</b><small>${BK[x.kind]}${t('، عدد الحركات:')} <bdi>${x.items}</bdi></small></span><i class="chev" aria-hidden="true">›</i></button></li>`).join('') || `<li class="soft">${t('لا توجد نسخ بعد. تُنشأ أول نسخة الليلة.')}</li>`}</ul>` : '<div class="skel"></div><div class="skel"></div><div class="skel"></div>'}</section>
<div class="stackv"><section class="fin"><h2>${t('نسخة على جهازك')}</h2><p class="soft" style="margin-bottom:14px">${t('النسخ التلقائية محفوظة في الخادم نفسه. لأمان أكبر، نزّل نسخة مرة في الشهر واحفظها في مكان آخر.')}</p>${old ? `<p class="note" style="margin-bottom:14px">${ld ? t('مضى أكثر من 30 يوماً على آخر تنزيل من هذا الجهاز.') : t('لم تُنزَّل أي نسخة على هذا الجهاز بعد.')}</p>` : `<p class="small soft" style="margin-bottom:14px">${t('آخر تنزيل:')} ${stamp(+ld)}</p>`}
<div class="acts"><button class="btn alt" data-backup>${t('تنزيل نسخة')}</button><label class="btn alt" for="restore" tabindex="0" role="button">${t('استعادة من ملف')}</label><input id="restore" class="vh" type="file" accept=".json,application/json"></div></section>
<section class="fin"><h2>${t('ملف للمحاسب الضريبي')}</h2><p class="soft" style="margin-bottom:14px">${t('جدول بجميع الحركات، يُفتح في Excel.')}</p><button class="btn alt" data-csv>${t('تنزيل الجدول (CSV)')}</button></section></div></div>`; };
V['s-users'] = () => Store.admin && !Store.demo ? `${head(t('المستخدمون والصلاحيات'), `${t('مشروع «')}${esc(P().name)}»`)}
<div class="two"><section class="fin"><h2>${t('من يرى هذا المشروع')}</h2><p class="soft" style="margin-bottom:8px">${t('أنت المدير وترى جميع المشاريع. من تضيفه هنا يرى هذا المشروع فقط.')}</p>${extra ? `<ul class="list">${extra.members.map(m => `<li><span><b dir="auto">${esc(m.email)}</b><small>${m.last_sign_in_at ? t('آخر دخول: ') + dm(C.iso(new Date(m.last_sign_in_at))) : t('لم يدخل بعد')}</small></span><button class="btn no" data-kick="${esc(m.user_id)}">${t('إلغاء الصلاحية')}</button></li>`).join('') || `<li class="soft">${t('لا يوجد مستخدمون آخرون في هذا المشروع.')}</li>`}</ul>` : '<div class="skel"></div><div class="skel"></div>'}</section>
<section class="fin"><h2>${t('إضافة مستخدم')}</h2><form id="newmember"><label for="mmail">${t('بريد المستخدم')}<input id="mmail" type="email" dir="ltr" autocomplete="off"></label><div><button class="btn">${t('منح الصلاحية')}</button></div></form></section></div>` : V.business();
V['s-security'] = () => Store.demo ? V.business() : `${head(t('الأمان وتسجيل الدخول'), `<bdi>${esc(Store.email)}</bdi>`)}
<div class="two"><section class="fin"><h2>${t('البصمة أو الوجه')}</h2>${extra ? `<ul class="list">${extra.keys.map(k => `<li><span><b dir="auto">${esc(k.friendly_name || t('جهاز'))}</b><small>${t('أُضيف في')} ${dm(C.iso(new Date(k.created_at)))}</small></span><button class="btn no" data-delkey="${esc(k.id)}">${t('إزالة')}</button></li>`).join('')}</ul>` : '<div class="skel"></div>'}<p style="margin-top:14px"><button class="btn alt" data-addkey>${t('تفعيل على هذا الجهاز')}</button></p><p class="small soft" style="margin-top:18px">${t('يُقفل البرنامج تلقائياً بعد 30 دقيقة دون استخدام.')}</p></section>
<section class="fin"><h2>${t('تغيير كلمة المرور')}</h2><form id="pwform"><input type="email" autocomplete="username" value="${esc(Store.email)}" hidden><label for="pw0">${t('كلمة المرور الحالية')}<input id="pw0" type="password" dir="ltr" autocomplete="current-password"></label><label for="pw1">${t('كلمة المرور الجديدة')}<small>12 ${t('حرفاً على الأقل')}</small><input id="pw1" type="password" dir="ltr" autocomplete="new-password"></label><div><button class="btn">${t('تغيير')}</button></div></form></section></div>`;
const opt = (k, l) => `<div class="seg wrap" role="group">${Object.entries(l).map(([v, x]) => `<button data-pref="${k}:${v}" aria-pressed="${Prefs[k] === v}">${x}</button>`).join('')}</div>`;
const ACC = { yellow: t('أصفر'), orange: t('برتقالي'), green: t('أخضر'), mint: t('فيروزي'), sky: t('أزرق'), pink: t('وردي') };
V['s-look'] = () => `${head(t('المظهر واللغة'), t('تُحفظ هذه الإعدادات على هذا الجهاز فقط.'))}
<div class="two"><div class="stackv"><section class="fin"><h2>${t('اللغة')}</h2>${opt('lang', LANGS)}</section>
<section class="fin"><h2>${t('المظهر')}</h2>${opt('theme', { auto: t('مثل الجهاز'), light: t('فاتح'), dark: t('داكن') })}</section>
<section class="fin"><h2>${t('حجم الخط')}</h2>${opt('size', { s: t('صغير'), m: t('عادي'), l: t('كبير'), xl: t('كبير جداً') })}</section></div>
<div class="stackv"><section class="fin"><h2>${t('لون البرنامج')}</h2><div class="sw" role="group" aria-label="${t('لون البرنامج')}">${Object.entries(ACC).map(([v, x]) => `<button data-pref="accent:${v}" data-accent="${v}" aria-pressed="${Prefs.accent === v}"><i></i>${x}</button>`).join('')}</div></section>
<section class="fin"><h2>${t('الحركة والمؤثرات')}</h2>${opt('motion', { on: t('مفعّلة'), off: t('متوقفة') })}</section></div></div>`;
const installed = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;
V['s-about'] = () => `${head(t('حول البرنامج'))}
<div class="two"><section class="brand">${MARK}<div role="img" aria-label="SunDooK">${WORD}</div>${WL}<small>${t('الإصدار')} <bdi>${VERSION}</bdi></small></section>
<section class="fin"><h2>${t('إضافة البرنامج إلى الشاشة الرئيسية')}</h2>${installed() ? `<p class="soft">${t('البرنامج مضاف إلى هذا الجهاز ويعمل الآن كتطبيق.')}</p>` : `<ul class="steps"><li><b>${t('آيفون:')}</b> ${t('افتح الرابط في Safari، ثم زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية».')}</li><li><b>${t('أندرويد:')}</b> ${t('افتح الرابط في Chrome، ثم القائمة، ثم «إضافة إلى الشاشة الرئيسية».')}</li></ul>`}</section></div>`;
for (const k in V) if (k === 'business' || k.startsWith('s-')) TV[k] = V[k];
const shopRow = x => shopLine(x, false) + (x.twin ? shopLine(x, true) : '');
const shopLine = (x, tw) => `<li><button class="row" data-shop="${esc(x.id)}" ${tw ? 'data-tw' : ''}><span><b>${esc(x.name)}${tw ? t('، الحساب التوأم') : ''}</b><small>${tw ? t('الداخل والخارج بأرقام إجمالية') : esc(x.kind || t('مشروع'))}</small></span><span class="amt">${x.id === cur?.id && tw === st.twin ? t('مفتوح الآن') : t('فتح')}</span></button></li>`;
const gate = msg => `<form class="gate" id="login" novalidate><div class="brand">${MARK}<h1 aria-label="SunDooK">${WORD}</h1>${WL}</div><button class="btn" type="button" data-pass>${t('الدخول بالبصمة أو الوجه')}</button><p>${t('أو بالبريد وكلمة المرور:')}</p><label for="mail">${t('البريد الإلكتروني')}<input id="mail" type="email" dir="ltr" autocomplete="username"></label><label for="pw">${t('كلمة المرور')}<input id="pw" type="password" dir="ltr" autocomplete="current-password"></label><p class="red" id="gerr" role="alert">${esc(msg || '')}</p><button class="btn alt">${t('دخول')}</button><p class="small">${t('فعّل البصمة أو الوجه من الإعدادات بعد أول دخول. إذا نسيت كلمة المرور فتواصل مع المدير.')}</p><p class="langs">${Object.entries(LANGS).map(([v, x]) => `<button type="button" data-pref="lang:${v}" aria-pressed="${Prefs.lang === v}">${x}</button>`).join('')}</p></form>`;

const still = () => Prefs.motion === 'off' || matchMedia('(prefers-reduced-motion:reduce)').matches;
// يعدّ الرقم الكبير من قيمته السابقة إلى الجديدة
function count() {
  const el = $('view').querySelector('.price[data-v]'); if (!el) { shown = 0; return; }
  const to = +el.dataset.v, from = shown; shown = to; if (still() || from === to || document.hidden) return;
  const t0 = performance.now(); (function f(n) { if (!el.isConnected) return; const k = Math.min(1, (n - t0) / 600), e = 1 - (1 - k) ** 4; el.innerHTML = priceIn(Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(f); })(t0);
}
let animT;
function render(top, move = top) {
  $('view').classList.toggle('enter', !!move && !still()); clearTimeout(animT); if (move) animT = setTimeout(() => $('view').classList.remove('enter'), 1100);
  document.body.classList.toggle('out', !signedIn);
  if (!signedIn) { $('view').innerHTML = gate(); return; }
  if (!cur) { document.body.classList.add('out'); $('view').innerHTML = Store.admin ? `<form class="gate" id="newshop"><h1>${t('المشروع الأول')}</h1><label for="nname">${t('اسم المشروع')}<input id="nname" maxlength="40"></label><label for="nkind">${t('نوع المشروع')}<input id="nkind" maxlength="40" placeholder="${t('سوبر ماركت')}"></label><button class="btn">${t('إنشاء')}</button></form>` : `<div class="gate"><h1>${t('لا توجد مشاريع')}</h1><p>${t('لم تُمنح صلاحية لأي مشروع بعد. تواصل مع المدير.')}</p><button class="btn" data-out>${t('تسجيل الخروج')}</button></div>`; return; }
  chrome(); if (cur.mixed !== today()) mix(cur); $('view').innerHTML = (st.twin ? TV : V)[st.view](); sumup(); status(); count(); if (top) scrollTo(0, 0);
  // مستمع مباشر: قد يُعاد رسم الصفحة ونافذة اختيار الملف مفتوحة
  $('restore')?.addEventListener('change', e => e.target.files[0] && restore(e.target.files[0]));
}
const why = e => { console.error(e); const c = e?.code || '', m = String(e?.message || ''); return /fetch|network|load/i.test(m) ? t('لا يوجد اتصال بالإنترنت أو بقاعدة البيانات.') : c === 'invalid_credentials' ? t('البريد أو كلمة المرور غير صحيحة.') : /rate/.test(c) ? t('محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.') : c === '42501' ? t('لا تملك صلاحية لهذا الإجراء.') : /weak/.test(c) ? t('كلمة المرور ضعيفة. اختر كلمة أطول.') : c === 'passkey_disabled' ? t('الدخول بالبصمة غير مفعّل في إعدادات قاعدة البيانات.') : c === 'same_password' ? t('اختر كلمة مرور مختلفة عن الحالية.') : e?.name === 'NotAllowedError' || /ceremony|not allowed|cancel/i.test(c + m) ? t('أُلغيت العملية أو لا توجد بصمة مفعّلة على هذا الجهاز.') : t('حدث خطأ غير متوقع. حاول مرة أخرى.'); };
// ينفّذ عملية حفظ واحدة في كل مرة، ولا يغيّر الشاشة إلا بعد نجاحها
const working = on => document.body.classList.toggle('busy', on);
async function act(f, done) {
  if (busy) return; busy = true; working(true);
  try { await f(); busy = false; working(false); done?.(); } catch (e) { busy = false; working(false); toast(t('لم يتم الحفظ. ') + why(e)); }
}
const TICK = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
function toast(x, undo, other) {
  clearTimeout(toastT); const el = $('toast'); el.innerHTML = undo || other?.ok ? TICK : ''; const s = document.createElement('span'); s.textContent = x; el.append(s);
  if (undo || other?.run) { const b = document.createElement('button'); b.textContent = other?.label || t('تراجع'); b.onclick = other?.run || (() => act(undo, () => { el.hidden = true; render(); })); el.append(b); }
  el.hidden = false; if (!still()) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; } toastT = setTimeout(() => el.hidden = true, undo || other?.run ? 9000 : 4500);
}
const OK = { ok: true };
// سؤال تأكيد قبل خطوة كبيرة
function ask(title, text, label, run, danger) {
  $('dlg').innerHTML = `<h2>${title}</h2><p class="soft">${text}</p><div class="acts"><button class="btn ${danger ? 'no' : ''}" id="yes">${label}</button><button class="btn alt" data-close>${t('إلغاء')}</button></div>`;
  $('yes').onclick = () => { $('dlg').close(); run(); }; if (!$('dlg').open) $('dlg').showModal();
}
async function refresh() {
  if (busy || !cur) return; busy = true; working(true); const id = cur.id, tw = st.twin;
  try {
    const v = await fetch('version.json', { cache: 'no-store' }).then(r => r.json()).catch(() => null);
    shops = await Store.shops(); const x = shops.find(s => s.id === id); busy = false; working(false);
    if (!x) return openShop();
    const d = await Store.load(id); if (cur?.id !== id) return;
    cur = mix({ ...x, ...d }); st.twin = !!(x.twin && tw); loadedAt = Date.now(); render(0, 1); extras();
    if (v?.v > VERSION) return newer(); toast(t('تم التحديث'), null, OK);
  } catch (e) { busy = false; working(false); toast(t('تعذّر التحديث. ') + why(e)); }
}
const newer = () => toast(t('يتوفر إصدار جديد من البرنامج'), null, { label: t('تحديث الآن'), run: () => location.reload() });
const extras = () => { if (/^s-(users|security)$/.test(st.view)) loadExtra(); if (/^(s-data|business)$/.test(st.view)) loadBk(); };
async function loadBk() { if (!cur) return; const id = cur.id; try { const l = await Store.backups(id); if (cur?.id !== id) return; bk = l; if (/^(s-data|business)$/.test(st.view)) render(); } catch (e) { why(e); if (st.view === 's-data') toast(t('تعذّر تحميل النسخ. ') + why(e)); } }
const fileName = (n, d) => `SunDooK ${n} ${d}.json`;
const restored = () => { const v = st.view, tw = st.twin; openShop(cur.id, v, tw).then(() => toast(t('تمت استعادة النسخة الاحتياطية'), null, OK)); };
const noteDown = () => { try { localStorage.setItem('sandook-down-' + cur.id, Date.now()); } catch {} };
const go = v => { if (location.hash === '#' + v) route(); else location.hash = v; };
const clearPhoto = () => { if (photo.startsWith('blob:')) URL.revokeObjectURL(photo); photo = ''; reading = null; };
async function openShop(id, view = 'home', twin = false) {
  working(true);
  try {
    const x = shops.find(s => s.id === id) || shops[0], d = x && await Store.load(x.id);
    if (!signedIn) return;
    cur = x ? mix({ ...x, ...d }) : null; st.twin = !!(x?.twin && twin); loadedAt = Date.now(); extra = null; bk = null; if (x) remember(x.id + (st.twin ? '|t' : ''));
    clearPhoto(); Object.assign(st, { draft: blank(), x: xblank(), rule: rblank(), q: '', f: 'all', show: 60, at: today(), year: +today().slice(0, 4) }); $('dlg').close(); if (cur) go(view); else render(1);
  } catch (e) { if (cur) toast(t('تعذّر فتح المشروع. ') + why(e)); else $('view').innerHTML = `<div class="gate"><h1>${t('تعذّر التحميل')}</h1><p>${why(e)}</p><button class="btn" data-again>${t('إعادة المحاولة')}</button></div>`; } finally { working(false); }
}
async function enter() { signedIn = true; touch(); try { shops = await Store.shops(); } catch (e) { cur = null; document.body.classList.add('out'); $('view').innerHTML = `<div class="gate"><h1>${t('تعذّر التحميل')}</h1><p>${why(e)}</p><button class="btn" data-again>${t('إعادة المحاولة')}</button></div>`; return; } const [id, tw] = (recall() || '').split('|'); await openShop(id, V[location.hash.slice(1)] ? location.hash.slice(1) : 'home', !!tw); }
function leave() { signedIn = false; history.replaceState(null, '', location.pathname); shops = []; cur = null; extra = null; bk = null; depth = 0; shown = 0; working(false); clearPhoto(); st.draft = blank(); st.x = xblank(); st.rule = rblank(); st.twin = false; document.body.classList.remove('twin'); st.q = ''; $('toast').hidden = true; $('dlg').close(); render(1); }
async function loadExtra() {
  if (Store.demo || !cur) return; const id = cur.id;
  try { const [members, keys] = await Promise.all([Store.admin ? Store.members(id) : [], Store.passkeys().catch(e => { why(e); return []; })]); if (cur?.id !== id) return; extra = { members, keys };
    if (!/^s-(users|security)$/.test(st.view)) return;
    // إعادة الرسم يجب ألا تمحو ما يكتبه المستخدم
    const typed = [...document.querySelectorAll('#view input[id]:not([type=file])')].map(i => [i.id, i.value]), at = document.activeElement?.id;
    render(); for (const [i, v] of typed) if ($(i)) $(i).value = v; if (at) $(at)?.focus(); } catch (e) { why(e); }
}
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
// نص يبدأ بـ = أو + أو - أو @ قد ينفّذه Excel كمعادلة
const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
const csv = p => '\ufeff' + [['Datum', 'Art', 'Lieferant/Empfänger', 'Belegnummer', 'Kategorie', 'Brutto 7 %', 'Brutto 19 %', 'Brutto 0 %', 'MwSt 7 %', 'MwSt 19 %', 'Netto', 'davon Karte'].map(cell).join(';'), ...p.entries.filter(e => e.date <= today()).sort((a, b) => a.date.localeCompare(b.date)).map(e => [cell(e.date.split('-').reverse().join('.')), cell({ sale: 'Einnahme', purchase: 'Wareneinkauf', expense: 'Ausgabe' }[e.kind]), cell(e.who), cell(e.no), cell(e.cat), ...[e.g[7], e.g[19], e.g[0], C.vatOf(e.g[7], 7), C.vatOf(e.g[19], 19), C.net(e), e.card].map(c => (c / 100).toFixed(2).replace('.', ','))].join(';'))].join('\r\n');
async function restore(file) {
  let d; try { d = JSON.parse(await file.text()); } catch {}
  const okN = n => Number.isInteger(n) && n >= 0;
  if (d?.format !== 'ali-markt-1' || !Array.isArray(d.entries) || !d.entries.every(e => KIND[e.kind] && /^\d{4}-\d\d-\d\d$/.test(e.date) && e.g && [e.g[7], e.g[19], e.g[0], e.card].every(okN))) return toast(t('هذا الملف ليس نسخة احتياطية صالحة.'));
  const es = d.entries.map(e => ({ id: uid(), kind: e.kind, date: e.date, who: String(e.who || ''), no: String(e.no || ''), cat: String(e.cat || ''), note: String(e.note || ''), fixed: !!e.fixed, card: e.card, g: { 7: e.g[7], 19: e.g[19], 0: e.g[0] } })), id = cur.id;
  const mo = /^20\d\d-(0[1-9]|1[0-2])$/, dr = x => x === 'in' ? 'in' : 'out';
  const rs = (d.rules || []).filter(m => m.g && [m.g[7], m.g[19], m.g[0]].every(okN) && mo.test(m.from) && (!m.to || mo.test(m.to)) && m.day >= 1 && m.day <= 31).map(m => ({ id: uid(), twin: !!m.twin, dir: dr(m.dir), who: String(m.who || ''), cat: String(m.cat || ''), g: { 7: m.g[7], 19: m.g[19], 0: m.g[0] }, day: m.day, from: m.from, to: m.to || null }));
  const xs = (d.extras || []).filter(x => okN(x.amount) && x.amount && /^\d{4}-\d\d-\d\d$/.test(x.date)).map(x => ({ id: uid(), dir: dr(x.dir), date: x.date, who: String(x.who || ''), cat: String(x.cat || ''), amount: x.amount }));
  if (rs.length !== (d.rules || []).length || xs.length !== (d.extras || []).length) return toast(t('هذا الملف ليس نسخة احتياطية صالحة.'));
  const stock = Object.fromEntries(Object.entries(d.stock || {}).filter(([m, v]) => mo.test(m) && okN(v)));
  const run = () => act(async () => { await Store.restoreFile(id, { format: d.format, twin: !!d.twin, entries: es, rules: rs, extras: xs, stock }); shops = await Store.shops(); }, restored);
  if (!cur.raw.length && !cur.rules.length && !cur.extras.length) return run();
  ask(t('استعادة هذا الملف؟'), `${t('تحل بيانات الملف (عدد الحركات:')} ${es.length + rs.length + xs.length}) ${t('محل بيانات المشروع الحالية. تُحفظ نسخة من الوضع الحالي أولاً، ويمكنك الرجوع إليها.')}`, t('استعادة'), run);
}

async function readFile(file) {
  if (reading && !reading.err) return;
  const job = reading = { p: 0 }, shop = cur.id, kind = st.draft.kind;
  if (photo.startsWith('blob:')) URL.revokeObjectURL(photo);
  photo = file.type.startsWith('image/') ? URL.createObjectURL(file) : ''; render();
  try {
    const r = await Reader.read(file, p => { job.p = p; if (reading === job) status(); });
    if (reading !== job || cur?.id !== shop) return;
    reading = null; const d = st.draft;
    Object.assign(d, { kind: d.kind === 'sale' ? kind : d.kind, who: r.who, no: r.no, date: r.date && r.date <= today() ? r.date : d.date, g7: back(r.g[7]), g19: back(r.g[19]), g0: back(r.g[0]) });
    const old = r.no && P().entries.find(e => e.id !== d.id && e.no === r.no && e.who === r.who);
    if (!d.cat && d.kind === 'expense') d.cat = P().entries.filter(e => e.who === r.who && e.cat).pop()?.cat || '';
    d.msg = old ? `${t('تنبيه: هذه الفاتورة محفوظة سابقاً بتاريخ')} ${dm(old.date)}. ${t('لا تحفظها مرتين.')}` : !r.total ? t('تعذّر العثور على المبالغ. أدخلها يدوياً أو جرّب صورة أوضح.') : r.exact && r.sure ? t('فاتورة إلكترونية: أُخذت المعلومات منها مباشرة. راجعها ثم احفظ.') : r.sure ? t('تمت قراءة الفاتورة، والمجموع مطابق للضريبة. قارن الأرقام بالفاتورة ثم احفظ.') : t('تمت قراءة الفاتورة، لكن تقسيم الضريبة غير مؤكد. راجع مبالغ 7 و19 بالمئة قبل الحفظ.');
    if (r.date > today()) d.msg += t(' تاريخ الفاتورة في المستقبل، فوُضع تاريخ اليوم.');
    if (!r.date) d.msg += t(' لم يُعثر على التاريخ، فيُرجى مراجعته.');
    if (st.view === 'add') render(1);
  } catch (e) { console.error(e); if (reading === job) { reading = { err: t('تعذّرت قراءة هذا الملف. جرّب صورة أوضح (JPG أو PNG) أو PDF، أو أدخل الأرقام يدوياً.') }; status(); } }
}

function submitEntry() {
  const d = st.draft, g = { 7: parse(d.g7), 19: parse(d.g19), 0: parse(d.g0) }, card = d.kind === 'sale' ? parse(d.card) : 0, er = [];
  document.querySelectorAll('#form [aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
  const bad = (id, x) => { $(id)?.setAttribute('aria-invalid', 'true'); er.push([id, x]); };
  for (const k of [7, 19, 0]) if (Number.isNaN(g[k])) bad('g' + k, t('يوجد مبلغ غير صحيح. اكتبه بهذا الشكل: 1234,56'));
  if (Number.isNaN(card)) bad('card', t('مبلغ البطاقة غير صحيح.'));
  if (!d.date || d.date > today()) bad('date', t('اختر تاريخاً صحيحاً ليس في المستقبل.'));
  if (!er.length && !(g[7] + g[19] + g[0])) bad('g7', t('أدخل مبلغاً واحداً على الأقل.'));
  if (!er.length && card > g[7] + g[19] + g[0]) bad('card', t('المدفوع بالبطاقة أكبر من مجموع المبيعات.'));
  if (d.kind === 'expense' && !d.cat) bad('cat', t('اختر نوع المصروف.'));
  if (er.length) { $('err').textContent = er[0][1]; $('err').hidden = false; $(er[0][0])?.focus(); return; }
  if (d.kind === 'expense' && d.monthly && !d.id) {
    const p = P(), m = { id: uid(), twin: false, dir: 'out', who: d.who.trim(), cat: d.cat, g, day: +d.date.slice(8), from: d.date.slice(0, 7), to: null };
    return act(() => putRules(p, [m]), () => { clearPhoto(); st.draft = blank('expense'); render(1); toast(t('تم الحفظ، ويُحتسب المبلغ تلقائياً كل شهر'), () => delRule(p, m.id)); });
  }
  const p = P(), e = { id: d.id || uid(), kind: d.kind, date: d.date, who: d.kind === 'sale' ? '' : d.who.trim(), no: d.no.trim(), cat: d.kind === 'expense' ? d.cat : '', note: d.note, fixed: d.kind === 'expense' && d.fixed, card, g };
  const old = p.raw.find(x => x.id === e.id), twin = !old && e.kind === 'sale' && p.entries.some(x => x.kind === 'sale' && x.date === e.date);
  act(() => putEntry(p, e), () => { if (cur !== p) return; clearPhoto(); st.draft = blank(e.kind); render(1); toast(twin ? t('تم الحفظ، لكن يوجد الآن تقريران لليوم نفسه') : t('تم الحفظ'), () => old ? putEntry(p, old) : delEntry(p, e.id)); });
}
const upsert = (l, e) => { const i = l.findIndex(x => x.id === e.id); if (i < 0) l.push(e); else l[i] = e; };
async function putEntry(p, e) { await Store.put(p.id, e); upsert(p.raw, e); mix(p); }
async function delEntry(p, id) { await Store.del(p.id, id); p.raw = p.raw.filter(x => x.id !== id); mix(p); }
async function putRules(p, l) { await Store.putRules(p.id, l); l.forEach(m => upsert(p.rules, m)); mix(p); }
async function delRule(p, id) { await Store.delRule(p.id, id); p.rules = p.rules.filter(x => x.id !== id); mix(p); }
async function putExtra(p, x) { await Store.putExtras(p.id, [x]); upsert(p.extras, x); mix(p); }
async function delExtra(p, id) { await Store.delExtra(p.id, id); p.extras = p.extras.filter(x => x.id !== id); mix(p); }
const fail = (box, id, x) => { $(box).textContent = x; $(box).hidden = false; $(id)?.setAttribute('aria-invalid', 'true'); $(id)?.focus(); };
function submitRule() {
  const d = st.rule, p = P(), tw = st.twin, g = { 7: tw ? 0 : parse(d.g7), 19: tw ? 0 : parse(d.g19), 0: parse(d.g0) }, bad = [7, 19, 0].find(k => Number.isNaN(g[k]));
  document.querySelectorAll('#rform [aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
  if (!d.cat) return fail('rerr', 'rcat', t('اختر النوع.'));
  if (bad != null) return fail('rerr', 'g' + bad, t('يوجد مبلغ غير صحيح. اكتبه بهذا الشكل: 1234,56'));
  if (!(g[7] + g[19] + g[0])) return fail('rerr', 'g0', t('أدخل المبلغ.'));
  if (d.to && d.to < d.from) return fail('rerr', 'rto', t('آخر شهر أقدم من شهر البداية.'));
  const old = p.rules.find(m => m.id === d.id), m = { id: d.id || uid(), twin: tw, dir: tw ? d.dir : 'out', who: d.who.trim(), cat: d.cat, g, day: +d.day, from: d.from, to: d.to || null };
  // تعديل يسري من شهر لاحق: تبقى الأشهر السابقة بمبلغها القديم
  const split = old && d.from > old.from, list = split ? [{ ...old, to: old.to && old.to < d.from ? old.to : C.addMonths(d.from, -1) }, { ...m, id: uid() }] : [m];
  act(() => putRules(p, list), () => { st.rule = rblank(); render(1); toast(t('تم الحفظ، ويُحتسب المبلغ تلقائياً كل شهر'), async () => { if (split) { await putRules(p, [old]); await delRule(p, list[1].id); } else if (old) await putRules(p, [old]); else await delRule(p, m.id); }); });
}
function submitExtra() {
  const d = st.x, p = P(), amount = parse(d.amount);
  document.querySelectorAll('#xform [aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
  if (!d.date || d.date > today()) return fail('xerr', 'xdate', t('اختر تاريخاً صحيحاً ليس في المستقبل.'));
  if (!d.cat) return fail('xerr', 'xcat', t('اختر النوع.'));
  if (!amount) return fail('xerr', 'xamount', t('أدخل المبلغ بهذا الشكل: 1234,56'));
  const done = (undo, x = t('تم الحفظ')) => () => { st.x = xblank(d.dir); render(1); toast(x, undo); };
  if (d.monthly && !d.id) { const m = { id: uid(), twin: true, dir: d.dir, who: d.who.trim(), cat: d.cat, g: { 7: 0, 19: 0, 0: amount }, day: +d.date.slice(8), from: d.date.slice(0, 7), to: null }; return act(() => putRules(p, [m]), done(() => delRule(p, m.id), t('تم الحفظ، ويُحتسب المبلغ تلقائياً كل شهر'))); }
  const old = p.extras.find(x => x.id === d.id), x = { id: d.id || uid(), dir: d.dir, date: d.date, who: d.who.trim(), cat: d.cat, amount };
  act(() => putExtra(p, x), done(() => old ? putExtra(p, old) : delExtra(p, x.id)));
}
async function setStock(p, m, v) { await Store.setStock(p.id, m, v); if (v == null) delete p.stock[m]; else p.stock[m] = v; }

document.addEventListener('click', ev => {
  const el = ev.target.closest('button,a'); if (!el) return; const s = el.dataset;
  if (el.id === 'back') { if (depth > 1) history.back(); else go(isSet() ? 'business' : 'home'); }
  else if (el.id === 'refresh') refresh();
  else if (s.pref) { const [k, v] = s.pref.split(':'); if (Prefs[k] === v) return; Prefs.set(k, v); if (k === 'lang') return location.reload(); render(); }
  else if ('print' in s) print();
  else if ('bmake' in s) { const id = cur.id; act(() => Store.makeBackup(id), () => { loadBk(); toast(t('تم إنشاء نسخة احتياطية'), null, OK); }); }
  else if (s.bk) { const x = bk?.find(i => i.id === s.bk); if (x) { $('dlg').innerHTML = `<h2>${t('نسخة')} ${stamp(x.at)}</h2><p class="soft">${BK[x.kind]}${t('، عدد الحركات:')} <bdi>${x.items}</bdi></p><div class="acts"><button class="btn" data-brest="${esc(x.id)}">${t('استعادة')}</button><button class="btn alt" data-bdown="${esc(x.id)}">${t('تنزيل')}</button>${Store.admin ? `<button class="btn no" data-bdel="${esc(x.id)}">${t('حذف')}</button>` : ''}<button class="btn alt" data-close>${t('إغلاق')}</button></div>`; $('dlg').showModal(); } }
  else if (s.brest) { const x = bk.find(i => i.id === s.brest); ask(t('استعادة هذه النسخة؟'), `${t('تعود بيانات المشروع إلى ما كانت عليه في')} ${stamp(x.at)}. ${t('تُحفظ نسخة من الوضع الحالي أولاً، ويمكنك الرجوع إليها.')}`, t('استعادة'), () => act(async () => { await Store.restoreBackup(x.id); shops = await Store.shops(); }, restored)); }
  else if (s.bdown) { const x = bk.find(i => i.id === s.bdown), n = cur.name; $('dlg').close(); act(async () => { const d = await Store.backupData(x.id); download(fileName(n, C.iso(new Date(x.at))), JSON.stringify(d), 'application/json'); noteDown(); }, () => { render(); toast(t('تم تنزيل النسخة الاحتياطية'), null, OK); }); }
  else if (s.bdel) { const x = bk.find(i => i.id === s.bdel); ask(t('حذف هذه النسخة؟'), `${t('تُحذف نسخة')} ${stamp(x.at)} ${t('نهائياً. لا تتأثر بيانات المشروع.')}`, t('حذف نهائي'), () => act(() => Store.delBackup(x.id), () => { loadBk(); toast(t('تم حذف النسخة'), null, OK); }), true); }
  else if (el.id === 'shop') { $('dlg').innerHTML = `<h2>${t('تبديل المشروع')}</h2><ul class="list">${shops.map(shopRow).join('')}</ul><div class="acts"><button class="btn" data-manage>${t('إدارة المشاريع')}</button><button class="btn alt" data-close>${t('إغلاق')}</button></div>`; $('dlg').showModal(); }
  else if ('close' in s) $('dlg').close();
  else if ('manage' in s) { $('dlg').close(); go('s-projects'); }
  else if (s.shop) openShop(s.shop, 'home', 'tw' in s);
  else if ('main' in s) openShop(cur.id, 'add');
  else if (s.twin) { const on = s.twin === '1', id = cur.id; act(async () => { await Store.setTwin(id, on); shops = await Store.shops(); }, () => openShop(id, on ? 'home' : 's-twin', on).then(() => toast(on ? t('تم إنشاء الحساب التوأم') : t('أُخفي الحساب التوأم، وبياناته محفوظة')))); }
  else if (s.rule) { const m = P().rules.find(x => x.id === s.rule); if (m) { const now = today().slice(0, 7); st.rule = { id: m.id, dir: m.dir, who: m.who, cat: m.cat, g7: back(m.g[7]), g19: back(m.g[19]), g0: back(m.g[0]), day: String(m.day), from: m.from > now || lastRuleMonth(m) ? m.from : now, to: m.to || '' }; go('fixed'); } }
  else if (s.rdir) { st.rule.dir = s.rdir; st.rule.cat = ''; render(); }
  else if ('rnew' in s) { st.rule = rblank(); render(1); }
  else if ('rdel' in s) { const p = P(), m = p.rules.find(x => x.id === st.rule.id); if (m) act(() => delRule(p, m.id), () => { st.rule = rblank(); render(1); toast(t('حُذف المبلغ من جميع الأشهر'), () => putRules(p, [m])); }); }
  else if (s.xdir) { st.x.dir = s.xdir; st.x.cat = ''; render(); }
  else if ('xnew' in s) { st.x = xblank(); render(1); }
  else if (s.xedit) { const x = P().extras.find(i => i.id === s.xedit); if (x) { st.x = { ...x, amount: back(x.amount), monthly: false }; go('add'); } }
  else if ('xdel' in s) { const p = P(), x = p.extras.find(i => i.id === st.x.id); if (x) act(() => delExtra(p, x.id), () => { st.x = xblank(); go('entries'); toast(t('تم حذف الحركة'), () => putExtra(p, x)); }); }
  else if (s.unit) { st.unit = s.unit; render(0, 1); }
  else if (s.step) { const d = C.shift(st.unit, st.at, +s.step); st.at = d > today() ? today() : d; if (C.range(st.unit, today())[0] === C.range(st.unit, st.at)[0]) st.at = today(); render(0, 1); }
  else if (s.month) { st.unit = 'month'; st.at = s.month === today().slice(0, 7) ? today() : s.month + '-01'; render(1); }
  else if (s.go) { [st.unit, st.at] = s.go.split(':'); if (C.range(st.unit, st.at)[1] >= today()) st.at = today(); render(1); }
  else if (s.year) { st.year += +s.year; render(0, 1); }
  else if (s.f) { st.f = s.f; st.show = 60; render(); }
  else if ('more' in s) { st.show += 60; render(); }
  else if (s.kind) { st.draft.kind = s.kind; render(); }
  else if (s.fill) { st.draft = { ...blank('sale'), date: s.fill }; go('add'); }
  else if (s.edit) { const e = P().entries.find(x => x.id === s.edit); clearPhoto(); st.draft = { ...blank(), ...e, g7: back(e.g[7]), g19: back(e.g[19]), g0: back(e.g[0]), card: back(e.card) }; delete st.draft.g; go('add'); }
  else if ('new' in s) { clearPhoto(); st.draft = blank(st.draft.kind); render(1); }
  else if ('del' in s) { const p = P(), e = p.entries.find(x => x.id === st.draft.id); if (e) act(() => delEntry(p, e.id), () => { st.draft = blank(e.kind); go('entries'); toast(t('تم حذف الحركة'), () => putEntry(p, e)); }); }
  else if ('try' in s) { fetch(st.draft.kind === 'expense' ? 'beleg.png' : 'rechnung.png').then(r => r.blob()).then(b => readFile(new File([b], 'rechnung.png', { type: 'image/png' }))).catch(() => { reading = { err: t('تعذّر فتح الفاتورة الوهمية. حاول مرة أخرى.') }; status(); }); }
  else if ('out' in s) Store.signOut().then(leave, leave);
  else if ('again' in s) enter();
  else if ('pass' in s) signIn(() => Store.signInPasskey());
  else if ('addkey' in s) act(() => Store.addPasskey(), () => { toast(t('تم تفعيل البصمة أو الوجه على هذا الجهاز'), null, OK); loadExtra(); });
  else if (s.delkey) act(() => Store.delPasskey(s.delkey), () => { toast(t('تمت الإزالة'), null, OK); loadExtra(); });
  else if (s.kick) { const id = cur.id, m = extra?.members.find(x => x.user_id === s.kick); act(() => Store.removeMember(id, s.kick), () => { loadExtra(); toast(t('أُلغيت الصلاحية'), async () => { await Store.addMember(id, m.email); loadExtra(); }); }); }
  else if ('backup' in s) { download(fileName(cur.name, today()), JSON.stringify({ format: 'ali-markt-1', name: cur.name, at: new Date().toISOString(), twin: cur.twin, entries: cur.raw, rules: cur.rules, extras: cur.extras, stock: cur.stock }), 'application/json'); noteDown(); render(); toast(t('تم تنزيل النسخة الاحتياطية'), null, OK); }
  else if ('csv' in s) download(`Buchungen ${cur.name} ${today()}.csv`, csv(cur), 'text/csv');
});
async function signIn(f) {
  if (busy) return; busy = true; if ($('gerr')) $('gerr').textContent = t('جارٍ الدخول…');
  try { await f(); busy = false; await enter(); } catch (e) { busy = false; if ($('gerr')) $('gerr').textContent = why(e); }
}
document.addEventListener('input', ev => {
  const i = ev.target;
  if (i.id === 'q') { st.q = i.value; st.show = 60; const at = i.selectionStart; render(); const q = $('q'); q.focus(); q.setSelectionRange(at, at); }
  else if (i.form?.id === 'rform') { const k = i.id.replace(/^r/, ''); if (k in st.rule) st.rule[k] = i.value; }
  else if (i.form?.id === 'xform') { const k = i.id.slice(1); if (k in st.x) st.x[k] = i.type === 'checkbox' ? i.checked : i.value; }
  else if (i.form?.id === 'form' && i.id in st.draft) { st.draft[i.id] = i.type === 'checkbox' ? i.checked : i.value; sumup(); }
});
document.addEventListener('change', ev => {
  const i = ev.target;
  if (i.id === 'file' && i.files[0]) readFile(i.files[0]);
  else if (i.dataset.stock) { const m = i.dataset.stock, v = i.value.trim() ? parse(i.value) : null, p = P(), old = p.stock[m] ?? null; if (Number.isNaN(v)) { i.setAttribute('aria-invalid', 'true'); toast(t('اكتب المبلغ بهذا الشكل: 18000 أو 18.000,00')); return; } act(() => setStock(p, m, v), () => { render(); toast(t('تم حفظ الجرد'), () => setStock(p, m, old)); }); }
});
document.addEventListener('submit', ev => {
  ev.preventDefault();
  if (ev.target.id === 'form') submitEntry();
  const id = ev.target.id;
  if (id === 'rform') submitRule();
  if (id === 'xform') submitExtra();
  if (id === 'login') signIn(() => Store.signIn($('mail').value.trim(), $('pw').value));
  if (id === 'newshop') { const n = $('nname').value.trim(), k = $('nkind').value.trim(); if (!n) { $('nname').focus(); return toast(t('أدخل اسم المشروع أولاً')); } let nid; act(async () => { nid = await Store.addShop(n, k); shops = await Store.shops(); }, () => openShop(nid).then(() => toast(t('أُضيف المشروع وهو جاهز للاستخدام'), null, OK))); }
  if (id === 'newmember') { const m = $('mmail').value.trim(), b = cur.id; if (!m) return $('mmail').focus(); let found; act(async () => { found = await Store.addMember(b, m); }, () => { toast(found ? t('مُنحت الصلاحية') : t('لا يوجد حساب بهذا البريد. أنشئ الحساب أولاً.')); if (found) { if ($('mmail')) $('mmail').value = ''; loadExtra(); } }); }
  if (id === 'pwform') { const a = $('pw0').value, b = $('pw1').value; if (b.length < 12) { $('pw1').focus(); return toast(t('يجب أن تتكون كلمة المرور من 12 حرفاً على الأقل')); } act(() => Store.setPassword(a, b), () => { render(); toast(t('تم تغيير كلمة المرور، وأُغلقت الجلسات على الأجهزة الأخرى'), null, OK); }); }
});
document.addEventListener('keydown', ev => { if (ev.target.tagName === 'LABEL' && ev.target.getAttribute('role') === 'button' && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); $(ev.target.htmlFor).click(); } });
for (const x of ['dragover', 'dragleave', 'drop']) document.addEventListener(x, ev => { const d = $('drop'); if (!d) return; ev.preventDefault(); d.classList.toggle('over', x === 'dragover'); if (x === 'drop' && ev.dataTransfer.files[0]) readFile(ev.dataTransfer.files[0]); });
const route = () => { if (!signedIn) return; const v = location.hash.slice(1); st.view = (st.twin ? TV : V)[v] ? v : 'home'; if (history.state?.n == null) history.replaceState({ n: ++depth }, ''); else depth = history.state.n; $('dlg').close(); render(1); extras(); };
addEventListener('hashchange', route);
// يغلق النقر خارج النافذة النافذة
$('dlg').addEventListener('click', e => { if (e.target === $('dlg')) $('dlg').close(); });
async function checkNew() { try { if ((await (await fetch('version.json', { cache: 'no-store' })).json()).v > VERSION) newer(); } catch {} }
// قفل تلقائي بعد 30 دقيقة دون استخدام، حتى لو أُغلق البرنامج وفُتح لاحقاً
const IDLE = 30 * 60e3, SEEN = 'ali-markt-seen';
let seenAt = 0;
function touch() { const n = Date.now(); if (Store.demo || n - seenAt < 5000) return; seenAt = n; try { localStorage.setItem(SEEN, n); } catch {} }
const idle = () => { if (Store.demo) return false; try { return Date.now() - (+localStorage.getItem(SEEN) || 0) > IDLE; } catch { return false; } };
const lock = () => { if (signedIn && idle()) { leave(); Store.signOut().catch(() => {}); return true; } };
for (const x of ['pointerdown', 'keydown']) addEventListener(x, () => { if (signedIn && !lock()) touch(); }, true);
setInterval(lock, 30e3);
document.addEventListener('visibilitychange', async () => {
  if (!document.hidden && signedIn && Date.now() - loadedAt > 60e3) checkNew();
  if (document.hidden || !signedIn || lock() || Store.demo || !cur || busy || /add|fixed/.test(st.view) || Date.now() - loadedAt < 60e3) return;
  const p = cur; try { const d = await Store.load(p.id); if (cur === p && !busy && !/add|fixed/.test(st.view)) { Object.assign(p, d); mix(p); loadedAt = Date.now(); if (!document.activeElement?.matches('input')) render(); } } catch (e) { why(e); }
});
(async () => {
  if (!Store.demo && top !== self) { $('view').textContent = t('افتح البرنامج من رابطه المباشر.'); return; }
  document.title = Prefs.lang === 'ar' ? /*raw*/ 'صندوق' : 'SunDooK'; $('demo').textContent = t('نسخة تجريبية. جميع الأرقام وهمية وتُحفظ في هذا المتصفح فقط، فلا تُدخل بيانات حقيقية.'); $('demo').hidden = !Store.demo; $('demo').classList.toggle('on', Store.demo);
  try {
    const user = await Store.init(leave);
    if (user && !idle()) return enter();
    if (user) await Store.signOut().catch(() => {});
    leave();
  } catch (e) { $('view').innerHTML = `<div class="gate"><h1>${t('تعذّر فتح البرنامج')}</h1><p>${why(e)}</p></div>`; }
})();
}
