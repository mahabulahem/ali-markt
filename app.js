{
const C = Calc, $ = id => document.getElementById(id);
const today = () => C.iso(new Date());
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const nf = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const n0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const eur = c => `<bdi>${c < 0 ? '−' : ''}${nf.format(Math.abs(c) / 100)} €</bdi>`;
const M = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const KIND = { sale: 'مبيعات', purchase: 'مشتريات', expense: 'مصروف' };
const CATS = ['إيجار', 'رواتب', 'كهرباء وماء', 'هاتف وإنترنت', 'تأمين', 'محاسب ضريبي', 'صيانة وتنظيف', 'أكياس وتغليف', 'سيارة ونقل', 'إعلانات', 'أخرى'];
const dm = s => `${+s.slice(8)} ${M[+s.slice(5, 7) - 1]}`, dfull = s => `${WD[C.day(s).getDay()]} ${dm(s)}`;
const uid = () => Store.uuid();
const parse = s => { // "1.234,56" أو "1234.56" أو أرقام عربية
  s = String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, ',').replace(/٬/g, '.').replace(/[€\s]/g, '');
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
const TCATS = { out: ['مصاريف شخصية', 'سكن', 'سحب المالك', 'قسط قرض', 'استثمار', 'أخرى'], in: ['دخل آخر', 'راتب من عمل آخر', 'إيجار مستلم', 'إيداع من المالك', 'قرض مستلم', 'أخرى'] };
const remember = v => { try { localStorage.setItem('ali-markt-shop', v); } catch {} };
const recall = () => { try { return localStorage.getItem('ali-markt-shop'); } catch { return null; } };
const blank = (kind = 'sale') => ({ id: '', kind, date: today(), who: '', no: '', cat: '', note: '', fixed: false, monthly: false, card: '', g7: '', g19: '', g0: '', msg: '' });
const xblank = (dir = 'out') => ({ id: '', dir, date: today(), who: '', cat: '', amount: '', monthly: false });
const rblank = () => ({ id: '', dir: 'out', who: '', cat: '', g7: '', g19: '', g0: '', day: '1', from: today().slice(0, 7), to: '' });
let st = { view: 'home', twin: false, x: xblank(), rule: rblank(), unit: 'month', at: today(), year: +today().slice(0, 4), q: '', f: 'all', show: 60, draft: blank() };
let photo = '', reading = null, toastT;

const ICON = {
  home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>', entries: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>', add: '<path d="M12 5v14M5 12h14"/>',
  profit: '<path d="M4 20h16M7 16v-5M12 16V5M17 16v-8"/>', tax: '<path d="M6 18L18 6"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>', fixed: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2"/><path d="M20 4v5h-5M4 20v-5h5"/>', business: '<path d="M4 9l2-5h12l2 5M5 9v11h14V9M4 9h16"/>'
};
const NAV = [['home', 'الرئيسية'], ['entries', 'الحركات'], ['add', 'إدخال'], ['profit', 'الأرباح'], ['tax', 'الضريبة'], ['fixed', 'المبالغ الثابتة'], ['business', 'المشاريع والحساب']];

function chrome() {
  const p = P();
  $('shop').innerHTML = `<i>${esc(p.name[0])}</i><b>${esc(p.name)}</b><span>${st.twin ? 'الحساب التوأم' : esc(p.kind || 'مشروع')}، تبديل</span>`;
  document.body.classList.toggle('twin', st.twin);
  $('nav').innerHTML = NAV.filter(([v]) => !st.twin || v !== 'tax').map(([v, t]) => `<a href="#${v}" class="${v === 'add' ? 'add' : v === 'business' || v === 'fixed' && !st.twin ? 'biz' : ''}" ${st.view === v ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[v]}</svg>${t}</a>`).join('');
}
const UN = { day: 'يوم', month: 'شهر', quarter: 'ربع', year: 'سنة' };
function perName(u, d) {
  const y = d.slice(0, 4);
  return u === 'day' ? (d === today() ? 'اليوم' : dfull(d)) : u === 'month' ? `${M[+d.slice(5, 7) - 1]} <bdi>${y}</bdi>` : u === 'quarter' ? `الربع ${Math.ceil(+d.slice(5, 7) / 3)} <bdi>${y}</bdi>` : `سنة <bdi>${y}</bdi>`;
}
const picker = () => `<div class="seg" role="group" aria-label="الفترة">${Object.entries(UN).map(([u, t]) => `<button data-unit="${u}" aria-pressed="${st.unit === u}">${t}</button>`).join('')}</div>
<div class="per"><button data-step="-1" aria-label="الفترة السابقة">‹</button><b>${perName(st.unit, st.at)}</b><button data-step="1" aria-label="الفترة التالية" ${C.range(st.unit, st.at)[1] >= today() ? 'disabled' : ''}>›</button></div>`;

const V = {}, TV = {};
function bars(chart, ym) {
  const hi = Math.max(1, ...chart.map(c => c.profit)), lo = Math.min(0, ...chart.map(c => c.profit)), span = (hi - lo) * 1.16;
  return `<div class="chart" dir="ltr">${chart.map(c => { const h = Math.abs(c.profit) / span * 100, base = -lo / span * 100, neg = c.profit < 0; return `<button data-month="${c.m}" class="${c.m === ym ? 'now' : ''}" aria-label="${M[+c.m.slice(5) - 1]}: ${nf.format(c.profit / 100)} يورو"><span class="col"><i class="${neg ? 'neg' : ''}" style="height:${h}%;bottom:${neg ? base - h : base}%"></i><em style="bottom:calc(${neg ? base : base + h}% + 3px)">${n0.format(c.profit / 100)}</em></span><span><bdi>${+c.m.slice(5)}</bdi></span></button>`; }).join('')}</div>`;
}
V.home = () => {
  const p = P(), T = today(), [a, b] = C.range(st.unit, st.at), r = C.profit(p, a, b, T), noSale = st.unit === 'day' && !C.pick(p, 'sale', a, b).length, loss = r.profit < 0 && !noSale;
  const abs = Math.abs(r.profit), whole = n0.format(Math.floor(abs / 100)), ct = C.pad(abs % 100), max = Math.max(r.sales, r.goods + r.costs, 1), pc = v => Math.max(0, v / max * 100).toFixed(2) + '%';
  const title = noSale && r.any ? 'لم تُسجَّل مبيعات هذا اليوم' : !r.any ? 'لا توجد حركات في هذه الفترة' : r.profit === 0 ? 'لا ربح ولا خسارة' : loss ? 'خسارة' : 'ربح';
  const [qa, qb] = C.range('quarter', st.at), q = vat(p, qa, qb);
  const ym = st.at.slice(0, 7), chart = Array.from({ length: 12 }, (_, i) => C.addMonths(ym > T.slice(0, 7) ? T.slice(0, 7) : ym, i - 11)).map(m => ({ m, ...C.profit(p, ...C.range('month', m + '-01'), T) }));
  const missing = []; for (let d = C.addDays(T, -1), i = 0; i < 14; i++, d = C.addDays(d, -1)) if (C.day(d).getDay() && p.entries.some(e => e.kind === 'sale' && e.date < d) && !p.entries.some(e => e.kind === 'sale' && e.date === d)) missing.push(d);
  const last = [...p.entries].filter(e => e.date <= T).sort((x, y) => y.date.localeCompare(x.date)).slice(0, 5);
  return `<div class="top">${picker()}</div>
<section class="hero"><div class="tag ${loss ? 'loss' : ''}"><h1>${title}</h1><div class="price">${loss ? '−' : ''}${noSale ? 0 : whole}<sup>,${noSale ? '00' : ct} €</sup></div><p>${noSale && r.costs ? `حصة اليوم من المصاريف ${eur(r.costs)}. ` : ''}${perName(st.unit, st.at)}، ${b > T && a <= T ? 'حتى اليوم، ' : ''}قبل ضريبة الدخل</p></div>
<dl class="flow"><div><dt>صافي المبيعات دون ضريبة</dt><dd>${eur(r.sales)}</dd><span class="track"><i style="width:${pc(r.sales)}"></i></span></div>
<div><dt>تكلفة البضاعة المباعة${r.est ? ' (تقديرية)' : ''}</dt><dd>${eur(-r.goods)}</dd><span class="track"><i class="gap" style="width:${pc(r.sales - r.goods)}"></i><i style="width:${pc(r.goods)}"></i></span></div>
<div><dt>المصاريف</dt><dd>${eur(-r.costs)}</dd><span class="track"><i class="gap" style="width:${pc(r.sales - r.goods - r.costs)}"></i><i style="width:${pc(r.costs)}"></i></span></div>
<div><dt><b>${loss ? 'الخسارة' : 'الربح'}</b></dt><dd>${eur(r.profit)}</dd><span class="track"><i class="${loss ? 'r' : 'y'}" style="width:${pc(abs)}"></i></span></div></dl></section>
${r.est && !C.avgRatio(p) ? '<p class="note">لم تُدخل مشتريات بعد، لذلك لا يشمل هذا الربح تكلفة البضاعة.</p>' : r.est ? `<p class="note">تكلفة البضاعة مقدّرة بنسبة <bdi>${(C.avgRatio(p) * 100).toFixed(1).replace('.', ',')} %</bdi> من المبيعات، لأن جرد نهاية الشهر لم يُدخل بعد. أدخله في صفحة الأرباح ليصبح الرقم دقيقاً.</p>` : ''}
${missing.length ? `<p class="note">لم يُدخل تقرير الصندوق ليوم ${missing.slice(0, 3).map(dfull).join('، ')}${missing.length > 3 ? `، وأيام أخرى عددها ${missing.length - 3}` : ''}. <button class="btn alt" data-fill="${missing[0]}">إدخاله الآن</button></p>` : ''}
<div class="two"><section class="fin"><h2>${q.due < 0 ? 'مستحق لك من مصلحة الضرائب' : 'مستحق عليك لمصلحة الضرائب'}</h2><p class="big">${eur(Math.abs(q.due))}</p><p class="soft">${perName('quarter', st.at)}${qb >= T ? ' حتى اليوم' : ''}، آخر موعد ${dfull(C.dueDate(qb))} <bdi>${C.dueDate(qb).slice(0, 4)}</bdi></p><p style="margin-top:14px"><a class="btn alt" href="#tax">تفاصيل الضريبة</a></p></section>
<section class="fin"><h2>آخر الحركات</h2>${last.length ? `<ul class="list">${last.map(row).join('')}</ul>` : '<p class="soft">لا توجد حركات بعد. ابدأ بإدخال تقرير الصندوق لهذا اليوم.</p>'}</section></div>
<section><h2>الربح والخسارة، حسب الأشهر</h2>${bars(chart, ym)}<p class="small soft" style="margin-top:8px">الأرقام تحت الأعمدة هي أرقام الأشهر. اضغط على شهر لعرضه.</p></section>`;
};
const row = e => `<li><button class="row" ${e.rule ? `data-rule="${esc(e.rule)}"` : `data-edit="${esc(e.id)}"`}><span><b>${esc(e.kind === 'sale' ? 'مبيعات الصندوق' : e.who || e.cat || KIND[e.kind])}</b><small>${dm(e.date)}${e.kind === 'expense' && e.cat ? '، ' + esc(e.cat) : ''}${e.rule ? '، شهري ثابت' : ''}${e.no ? '، <bdi>' + esc(e.no) + '</bdi>' : ''}</small></span><span class="amt">${eur(e.kind === 'sale' ? C.gross(e) : -C.gross(e))}<small>ضريبة ${eur(C.tax(e))}</small></span></button></li>`;

V.entries = () => {
  const q = st.q.trim().toLowerCase(), all = P().entries.filter(e => e.date <= today() && (st.f === 'all' || e.kind === st.f) && (!q || [e.who, e.no, e.cat, e.note, KIND[e.kind], dfull(e.date), back(C.gross(e))].join(' ').toLowerCase().includes(q))).sort((a, b) => b.date.localeCompare(a.date));
  let d = '';
  return `<div class="top"><h1>الحركات</h1><p class="soft">عدد الحركات: <bdi>${all.length}</bdi></p></div>
<div class="filters"><input id="q" type="search" placeholder="ابحث باسم المورّد أو الرقم أو المبلغ" aria-label="بحث" value="${esc(st.q)}"><div class="seg" role="group" aria-label="النوع">${[['all', 'الكل'], ...Object.entries(KIND)].map(([k, t]) => `<button data-f="${k}" aria-pressed="${st.f === k}">${t}</button>`).join('')}</div></div>
<ul class="list">${all.slice(0, st.show).map(e => (e.date !== d ? `<li class="day">${dfull(d = e.date)} <bdi>${e.date.slice(0, 4)}</bdi></li>` : '') + row(e)).join('') || '<li class="soft">لا توجد نتائج. جرّب كلمة أخرى.</li>'}</ul>
${all.length > st.show ? '<div><button class="btn alt" data-more>عرض المزيد</button></div>' : ''}`;
};

V.add = () => {
  const d = st.draft, sale = d.kind === 'sale', names = [...new Set(P().entries.filter(e => e.kind === d.kind).map(e => e.who).filter(Boolean))];
  const fl = (id, t, sm) => `<label for="${id}"><span>${t}<br><small>${sm}</small></span><input id="${id}" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(d[id])}"></label>`;
  return `<div class="top"><h1>${d.id ? 'تعديل حركة' : 'إدخال جديد'}</h1>${d.id ? '<button class="btn alt" data-new>إلغاء التعديل</button>' : ''}</div>
<div class="${sale ? '' : 'two'}"><form id="form" novalidate ${sale ? 'style="max-width:680px"' : ''}>
<div class="seg full" role="group" aria-label="نوع الحركة">${[['sale', 'مبيعات'], ['purchase', 'مشتريات'], ['expense', 'مصروف']].map(([k, t]) => `<button type="button" data-kind="${k}" aria-pressed="${d.kind === k}">${t}</button>`).join('')}</div>
${d.msg ? `<p class="note">${esc(d.msg)}</p>` : ''}
<div class="g2"><label for="date">التاريخ<input id="date" type="date" value="${d.date}" max="${today()}"></label><label for="no">${sale ? 'رقم Z-Bon' : 'رقم الفاتورة'}<input id="no" dir="auto" autocomplete="off" value="${esc(d.no)}"></label></div>
${sale ? '' : `<label for="who">${d.kind === 'purchase' ? 'المورّد' : 'الجهة المدفوع لها'}<input id="who" dir="auto" list="names" autocomplete="off" value="${esc(d.who)}"></label><datalist id="names">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>`}
${d.kind === 'expense' ? `<label for="cat">نوع المصروف<select id="cat"><option value="">اختر</option>${CATS.map(c => `<option ${c === d.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></label>` : ''}
<div class="lab"><span>${sale ? 'المبيعات من تقرير الصندوق' : 'مجموع الفاتورة'}، شاملاً الضريبة</span></div>
<div class="g3">${fl('g7', '<bdi>7 %</bdi>', sale ? 'معظم الأغذية' : 'شامل الضريبة')}${fl('g19', '<bdi>19 %</bdi>', sale ? 'المشروبات والتبغ' : 'شامل الضريبة')}${fl('g0', 'دون ضريبة', sale ? 'إن وُجد' : 'رواتب، تأمين')}</div>
${sale ? fl('card', 'منها مدفوع بالبطاقة', 'اختياري، والباقي نقداً') : ''}
${d.kind === 'expense' && !d.id ? `<label class="check" for="monthly"><input id="monthly" type="checkbox" ${d.monthly ? 'checked' : ''}><span>يتكرر كل شهر<br><small>تُدخله مرة واحدة، ثم يُحتسب تلقائياً في كل شهر ابتداءً من شهر التاريخ أعلاه. مثل الإيجار والاشتراكات.</small></span></label><p><a class="btn alt" href="#fixed">عرض المبالغ الشهرية الثابتة</a></p>` : ''}
<div class="sumup" id="sumup"></div><p id="err" class="red" role="alert" hidden></p>
<div class="acts"><button class="btn" type="submit">${d.id ? 'حفظ التعديل' : 'حفظ'}</button>${d.id ? '<button class="btn no" type="button" data-del>حذف الحركة</button>' : ''}</div></form>
${sale ? '' : `<section class="drop" id="drop"><h2 style="margin:0">قراءة الفاتورة تلقائياً</h2><p class="soft">صورة أو PDF أو فاتورة إلكترونية XML. تتم القراءة على جهازك، ولا تُرسل الفاتورة إلى أي جهة ولا تُحفظ صورتها، فاحتفظ بالأصل.</p>
<div class="acts"><label class="btn tagb" for="file" tabindex="0" role="button">اختيار فاتورة</label><input id="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf,.pdf,.xml">${Store.demo ? '<button type="button" class="btn alt" data-try>تجربة فاتورة وهمية</button>' : ''}</div>
<div id="readst" role="status"></div>${photo ? `<img src="${photo}" alt="الفاتورة المختارة">` : ''}</section>`}</div>`;
};
function sumup() {
  if (!$('sumup')) return;
  const d = st.draft, g = { 7: parse(d.g7), 19: parse(d.g19), 0: parse(d.g0) }, e = { g }, bad = Object.values(g).some(Number.isNaN);
  $('sumup').innerHTML = bad ? '<p class="soft" style="grid-column:1/-1">اكتب المبالغ بهذا الشكل: 1234,56</p>' : `<div><span>المجموع</span><b>${eur(C.gross(e))}</b></div><div><span>${d.kind === 'sale' ? 'ضريبة مستحقة عليك' : 'ضريبة تُسترد'}</span><b>${eur(C.tax(e))}</b></div><div><span>الصافي</span><b>${eur(C.net(e))}</b></div>`;
}
function status() {
  const el = $('readst'); if (!el) return;
  el.innerHTML = !reading ? '' : reading.err ? `<p class="red">${esc(reading.err)}</p>` : `<p>جارٍ قراءة الفاتورة… <bdi>${reading.p || 0} %</bdi></p><div class="meter"><i style="width:${reading.p || 3}%"></i></div>${reading.p ? '' : '<p class="small soft">قد يستغرق تحميل أداة القراءة بعض الوقت في المرة الأولى.</p>'}`;
}

V.profit = () => {
  const p = P(), T = today(), y = st.year, ms = Array.from({ length: 12 }, (_, i) => `${y}-${C.pad(i + 1)}`).filter(m => m <= T.slice(0, 7));
  const line = (n, r, c = '') => `<tr class="${c}"><td>${n}</td><td data-l="المبيعات">${eur(r.sales)}</td><td data-l="تكلفة البضاعة">${eur(r.goods)}${r.est ? '*' : ''}</td><td data-l="المصاريف">${eur(r.costs)}</td><td data-l="الربح" class="${r.profit < 0 ? 'red' : ''}">${eur(r.profit)}</td></tr>`;
  let body = ''; ms.forEach((m, i) => { body += line(M[+m.slice(5) - 1], C.profit(p, ...C.range('month', m + '-01'), T)); if (i % 3 === 2 || i === ms.length - 1) body += line('الربع ' + Math.ceil((i + 1) / 3), C.profit(p, ...C.range('quarter', m + '-01'), T), 'q'); });
  const yr = C.profit(p, `${y}-01-01`, `${y}-12-31`, T), cats = {}; C.pick(p, 'expense', `${y}-01-01`, `${y}-12-31`).forEach(e => cats[e.cat || 'أخرى'] = (cats[e.cat || 'أخرى'] || 0) + C.net(e));
  const cl = Object.entries(cats).sort((a, b) => b[1] - a[1]), top = cl[0]?.[1] || 1, years = p.entries.map(e => +e.date.slice(0, 4)), minY = Math.min(+T.slice(0, 4), ...years);
  const lastFull = T === C.range('month', T)[1] ? T.slice(0, 7) : C.addMonths(T.slice(0, 7), -1);
  const sm = Array.from({ length: 6 }, (_, i) => C.addMonths(lastFull, -i));
  return `<div class="top"><h1>${yr.profit < 0 ? 'خسارة' : 'ربح'} سنة <bdi>${y}</bdi>${y === +T.slice(0, 4) ? ' حتى اليوم' : ''}: ${eur(Math.abs(yr.profit))}</h1><div class="per"><button data-year="-1" aria-label="السنة السابقة" ${y <= minY ? 'disabled' : ''}>‹</button><b><bdi>${y}</bdi></b><button data-year="1" aria-label="السنة التالية" ${y >= +T.slice(0, 4) ? 'disabled' : ''}>›</button></div></div>
<section><table class="stack"><thead><tr><th>الشهر</th><th>المبيعات</th><th>تكلفة البضاعة</th><th>المصاريف</th><th>الربح</th></tr></thead><tbody>${body}</tbody><tfoot>${line('كل السنة', yr)}</tfoot></table><p class="small soft" style="margin-top:10px">جميع المبالغ دون ضريبة المبيعات وقبل ضريبة الدخل. تعني النجمة * أن تكلفة البضاعة تقديرية لعدم اكتمال الجرد.</p></section>
<div class="two"><section class="fin"><h2>توزيع المصاريف</h2>${cl.map(([c, v]) => `<div class="hbar"><span>${esc(c)}</span><b>${eur(v)}</b><span class="track"><i style="width:${v / top * 100}%"></i></span></div>`).join('') || '<p class="soft">لا توجد مصاريف في هذه السنة.</p>'}</section>
<section class="fin"><h2>الجرد: البضاعة المتبقية في نهاية الشهر</h2><p class="small soft" style="margin-bottom:14px">أدخل قيمة البضاعة الموجودة في المتجر بسعر الشراء ودون ضريبة. يكفي تقدير قريب.</p><form id="stock">${sm.map(m => `<label for="s-${m}" class="g2"><span>${M[+m.slice(5) - 1]} <bdi>${m.slice(0, 4)}</bdi></span><input id="s-${m}" data-stock="${m}" inputmode="decimal" placeholder="لم يُدخل" value="${p.stock[m] == null ? '' : nf.format(p.stock[m] / 100)}"></label>`).join('')}</form></section></div>`;
};

V.tax = () => {
  const p = P(), T = today(), [a, b] = C.range(st.unit, st.at), v = vat(p, a, b), max = Math.max(v.out7 + v.out19, v.in7 + v.in19, 1), pc = x => Math.max(0, x) / max * 100 + '%';
  const sub = { year: [0, 3, 6, 9].map(i => `${a.slice(0, 4)}-${C.pad(i + 1)}-01`).map(d => ['quarter', d]), }[st.unit] || C.months(...C.range('quarter', st.at)).map(m => ['month', m + '-01']);
  const [qa, qb] = C.range('quarter', st.at), q = vat(p, qa, qb), n = x => n0.format(Math.floor(x / 100));
  return `<div class="top">${picker()}</div>
<section class="hero"><div class="tag ${v.due > 0 ? '' : ''}"><h1>${v.due < 0 ? 'مستحق لك من مصلحة الضرائب' : 'مستحق عليك لمصلحة الضرائب'}</h1><div class="price">${n0.format(Math.floor(Math.abs(v.due) / 100))}<sup>,${C.pad(Math.abs(v.due) % 100)} €</sup></div><p>ضريبة المبيعات (Umsatzsteuer)، ${perName(st.unit, st.at)}${b >= T && a <= T && st.unit !== 'day' ? ' حتى اليوم' : ''}</p></div>
<dl class="flow"><div><dt>ضريبة محصّلة من الزبائن</dt><dd>${eur(v.out7 + v.out19)}</dd><span class="track"><i style="width:${pc(v.out7 + v.out19)}"></i></span></div><div class="small"><dt>من <bdi>7 %</bdi></dt><dd>${eur(v.out7)}</dd></div><div class="small"><dt>من <bdi>19 %</bdi></dt><dd>${eur(v.out19)}</dd></div>
<div><dt>ضريبة مدفوعة في فواتيرك</dt><dd>${eur(-v.in7 - v.in19)}</dd><span class="track"><i style="width:${pc(v.in7 + v.in19)}"></i></span></div><div class="small"><dt>من <bdi>7 %</bdi></dt><dd>${eur(-v.in7)}</dd></div><div class="small"><dt>من <bdi>19 %</bdi></dt><dd>${eur(-v.in19)}</dd></div></dl></section>
<div class="${Store.admin ? 'two' : ''}"><section class="fin"><h2>${st.unit === 'year' ? 'حسب الأرباع' : perName('quarter', st.at) + ' حسب الأشهر'}</h2><ul class="list">${sub.filter(([, d]) => d <= T).map(([u, d]) => { const x = vat(p, ...C.range(u, d)); return `<li><button class="row" data-go="${u}:${d}"><span><b>${perName(u, d)}</b><small>${x.due < 0 ? 'مستحق لك' : 'مستحق عليك'}</small></span><span class="amt">${eur(Math.abs(x.due))}</span></button></li>`; }).join('')}${st.unit === 'year' ? '' : `<li><b>مجموع الربع${qb >= T ? ' حتى اليوم' : ''}</b><span class="amt">${eur(Math.abs(q.due))}<small>${q.due < 0 ? 'مستحق لك' : 'مستحق عليك'}</small></span></li>`}</ul><p class="soft" style="margin-top:12px">آخر موعد للدفع: ${dfull(C.dueDate(qb))} <bdi>${C.dueDate(qb).slice(0, 4)}</bdi></p></section>
${Store.admin ? `<section class="fin"><h2>للإدخال في ELSTER، ${perName('quarter', st.at)}</h2><ul class="list">
${[['81', 'صافي المبيعات بنسبة 19 %', `<bdi>${n(q.base19)} €</bdi>`], ['86', 'صافي المبيعات بنسبة 7 %', `<bdi>${n(q.base7)} €</bdi>`], ['66', 'ضريبة فواتير الشراء', eur(q.in7 + q.in19)], ['83', q.due < 0 ? 'مستحق لك' : 'المتبقي عليك', eur(q.due)]].map(([k, t, x]) => `<li><span><b>خانة <bdi>${k}</bdi></b><small>${t}</small></span><span class="amt">${x}</span></li>`).join('')}</ul>
<p class="small soft" style="margin-top:12px">${qb >= T ? 'لم ينتهِ الربع بعد، والأرقام قابلة للتغير. ' : ''}آخر موعد ${dfull(C.dueDate(qb))} <bdi>${C.dueDate(qb).slice(0, 4)}</bdi>. يحسب ELSTER على أساس اليورو الكامل، فقد يظهر فرق ببضعة سنتات. راجع الأرقام مع المحاسب الضريبي قبل الإرسال.</p></section>` : ''}</div>`;
};

const monthName = m => `${M[+m.slice(5) - 1]} <bdi>${m.slice(0, 4)}</bdi>`;
const lastRuleMonth = m => m.to && m.to < today().slice(0, 7);
V.fixed = () => {
  const d = st.rule, tw = st.twin, l = P().rules.filter(m => m.twin === tw).sort((a, b) => a.day - b.day), on = l.filter(m => !lastRuleMonth(m)), off = l.filter(lastRuleMonth), now = today().slice(0, 7);
  const tot = dir => C.sum(on.filter(m => m.dir === dir && m.from <= now), C.gross);
  const ms = Array.from({ length: 40 }, (_, i) => C.addMonths(now, 3 - i)), opts = (v, none) => (none ? `<option value="">${none}</option>` : '') + [...new Set([...(v ? [v] : []), ...ms])].sort().reverse().map(m => `<option value="${m}" ${m === v ? 'selected' : ''}>${M[+m.slice(5) - 1]} ${m.slice(0, 4)}</option>`).join('');
  const li = m => `<li><button class="row" data-rule="${esc(m.id)}"><span><b>${esc(m.who || m.cat)}</b><small>${esc(m.cat)}، يوم <bdi>${m.day}</bdi> من كل شهر، منذ ${monthName(m.from)}${m.to ? ' حتى ' + monthName(m.to) : ''}</small></span><span class="amt">${eur(m.dir === 'in' ? C.gross(m) : -C.gross(m))}</span></button></li>`;
  const old = d.id && P().rules.find(m => m.id === d.id), am = (id, t, sm) => `<label for="${id}"><span>${t}<br><small>${sm}</small></span><input id="${id}" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(d[id])}"></label>`;
  return `<div class="top"><h1>المبالغ الشهرية الثابتة</h1></div>
<div class="two"><section class="fin"><h2>مجموع المصاريف الثابتة في الشهر: ${eur(tot('out'))}</h2>${tw && tot('in') ? `<p class="soft">الدخل الثابت في الشهر: ${eur(tot('in'))}</p>` : ''}<p class="soft" style="margin-bottom:8px">${tw ? 'تظهر هنا المبالغ الخاصة بالحساب التوأم. المصاريف الثابتة للمتجر تُدار من الحساب الأساسي وتُحتسب هنا تلقائياً.' : 'تُدخل كل مبلغ مرة واحدة، ويُحتسب تلقائياً كل شهر حتى توقفه.'}</p><ul class="list">${on.map(li).join('') || '<li class="soft">لا توجد مبالغ ثابتة بعد.</li>'}</ul>${off.length ? `<h2 style="margin-top:24px">متوقفة</h2><ul class="list">${off.map(li).join('')}</ul>` : ''}</section>
<section class="fin"><h2>${old ? 'تعديل مبلغ ثابت' : 'إضافة مبلغ ثابت'}</h2><form id="rform" novalidate>
${tw ? `<div class="seg full" style="grid-template-columns:1fr 1fr" role="group" aria-label="النوع">${[['out', 'خارج'], ['in', 'داخل']].map(([k, t]) => `<button type="button" data-rdir="${k}" aria-pressed="${d.dir === k}">${t}</button>`).join('')}</div>` : ''}
<div class="g2"><label for="rwho">${d.dir === 'in' ? 'المصدر' : 'الجهة أو الوصف'}<input id="rwho" dir="auto" autocomplete="off" maxlength="200" value="${esc(d.who)}"></label><label for="rcat">النوع<select id="rcat"><option value="">اختر</option>${(tw ? TCATS[d.dir] : CATS).map(c => `<option ${c === d.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></label></div>
${tw ? am('g0', 'المبلغ', 'إجمالي') : `<div class="g3">${am('g7', '<bdi>7 %</bdi>', 'شامل الضريبة')}${am('g19', '<bdi>19 %</bdi>', 'شامل الضريبة')}${am('g0', 'دون ضريبة', 'رواتب، تأمين')}</div>`}
<label for="rday">يوم الدفع من الشهر<select id="rday">${Array.from({ length: 31 }, (_, i) => `<option ${+d.day === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>
<div class="g2"><label for="rfrom">${old ? 'يسري التعديل من شهر' : 'ابتداءً من شهر'}<select id="rfrom">${opts(d.from)}</select></label><label for="rto">آخر شهر<select id="rto">${opts(d.to, 'مستمر')}</select></label></div>
${old ? '<p class="small soft">الأشهر السابقة لشهر السريان تبقى كما هي. لإيقاف المبلغ اختر آخر شهر له.</p>' : ''}
<p id="rerr" class="red" role="alert" hidden></p><div class="acts"><button class="btn">${old ? 'حفظ التعديل' : 'إضافة'}</button>${old ? '<button class="btn alt" type="button" data-rnew>إلغاء</button><button class="btn no" type="button" data-rdel>حذف من جميع الأشهر</button>' : ''}</div></form></section></div>`;
};
TV.fixed = V.fixed;

TV.home = () => {
  const p = P(), T = today(), [a, b] = C.range(st.unit, st.at), r = C.flow(p, p.all, a, b, T), loss = r.net < 0, abs = Math.abs(r.net), max = Math.max(r.in, r.out, 1), pc = v => Math.max(0, v / max * 100).toFixed(2) + '%';
  const ym = st.at.slice(0, 7), chart = Array.from({ length: 12 }, (_, i) => C.addMonths(ym, i - 11)).map(m => ({ m, profit: C.flow(p, p.all, ...C.range('month', m + '-01'), T).net }));
  const line = (t, v) => v ? `<div class="small"><dt>${t}</dt><dd>${eur(v)}</dd></div>` : '';
  return `<div class="top">${picker()}</div>
<section class="hero"><div class="tag ${loss ? 'loss' : ''}"><h1>${!r.in && !r.out ? 'لا توجد حركات في هذه الفترة' : r.net === 0 ? 'لا ربح ولا خسارة' : loss ? 'خسارة' : 'ربح'}</h1><div class="price">${loss ? '−' : ''}${n0.format(Math.floor(abs / 100))}<sup>,${C.pad(abs % 100)} €</sup></div><p>الداخل ناقص الخارج، ${perName(st.unit, st.at)}${b > T && a <= T ? ' حتى اليوم' : ''}</p></div>
<dl class="flow"><div><dt><b>الداخل</b></dt><dd>${eur(r.in)}</dd><span class="track"><i class="y" style="width:${pc(r.in)}"></i></span></div>${line('مبيعات المتجر', r.sales)}${line('دخل آخر', r.other)}
<div><dt><b>الخارج</b></dt><dd>${eur(r.out)}</dd><span class="track"><i style="width:${pc(r.out)}"></i></span></div>${line('مشتريات البضاعة', r.goods)}${line('مصاريف المتجر', r.costs)}${line('ضريبة المبيعات', r.vat)}${line('مصاريف إضافية', r.extra)}</dl></section>
<p class="note">يأخذ هذا الحساب بيانات المتجر تلقائياً من الحساب الأساسي بأرقامها الإجمالية، ويضيف إليها ما تُدخله هنا. تُحتسب البضاعة عند شرائها، لذلك قد يختلف الناتج عن ربح الحساب الأساسي.</p>
<section><h2>الربح والخسارة، حسب الأشهر</h2>${bars(chart, ym)}</section>
<section class="fin"><h2>آخر الحركات</h2><ul class="list">${twinList(p).slice(0, 6).map(trow).join('') || '<li class="soft">لا توجد حركات بعد.</li>'}</ul></section>`;
};
const twinList = p => [...p.entries.map(e => ({ id: e.id, main: true, dir: e.kind === 'sale' ? 'in' : 'out', date: e.date, who: e.kind === 'sale' ? 'مبيعات المتجر' : e.who || e.cat || KIND[e.kind], cat: e.kind === 'purchase' ? 'مشتريات البضاعة' : e.cat, amount: C.gross(e) })), ...p.all].filter(e => e.date <= today()).sort((a, b) => b.date.localeCompare(a.date));
const trow = e => { const t = `<span><b>${esc(e.who || e.cat)}</b><small>${dm(e.date)}${e.cat ? '، ' + esc(e.cat) : ''}${e.main ? '، من الحساب الأساسي' : e.rule ? '، شهري ثابت' : ''}</small></span><span class="amt">${eur(e.dir === 'in' ? e.amount : -e.amount)}</span>`; return e.main ? `<li>${t}</li>` : `<li><button class="row" ${e.rule ? `data-rule="${esc(e.rule)}"` : `data-xedit="${esc(e.id)}"`}>${t}</button></li>`; };
const TF = { all: 'الكل', in: 'الداخل', out: 'الخارج', mine: 'الإضافية' };
TV.entries = () => {
  const q = st.q.trim().toLowerCase(), f = TF[st.f] ? st.f : 'all', all = twinList(P()).filter(e => (f === 'all' || (f === 'mine' ? !e.main : e.dir === f)) && (!q || [e.who, e.cat, dfull(e.date), back(e.amount)].join(' ').toLowerCase().includes(q)));
  let d = '';
  return `<div class="top"><h1>الحركات</h1><p class="soft">عدد الحركات: <bdi>${all.length}</bdi></p></div>
<div class="filters"><input id="q" type="search" placeholder="ابحث بالاسم أو النوع أو المبلغ" aria-label="بحث" value="${esc(st.q)}"><div class="seg" role="group" aria-label="النوع">${Object.entries(TF).map(([k, t]) => `<button data-f="${k}" aria-pressed="${f === k}">${t}</button>`).join('')}</div></div>
<ul class="list">${all.slice(0, st.show).map(e => (e.date !== d ? `<li class="day">${dfull(d = e.date)} <bdi>${e.date.slice(0, 4)}</bdi></li>` : '') + trow(e)).join('') || '<li class="soft">لا توجد نتائج. جرّب كلمة أخرى.</li>'}</ul>
${all.length > st.show ? '<div><button class="btn alt" data-more>عرض المزيد</button></div>' : ''}`;
};
TV.add = () => {
  const d = st.x;
  return `<div class="top"><h1>${d.id ? 'تعديل حركة إضافية' : 'إدخال حركة إضافية'}</h1></div><div class="two"><form id="xform" novalidate>
<div class="seg full" style="grid-template-columns:1fr 1fr" role="group" aria-label="النوع">${[['out', 'خارج'], ['in', 'داخل']].map(([k, t]) => `<button type="button" data-xdir="${k}" aria-pressed="${d.dir === k}">${t}</button>`).join('')}</div>
<div class="g2"><label for="xdate">التاريخ<input id="xdate" type="date" value="${d.date}" max="${today()}"></label><label for="xcat">النوع<select id="xcat"><option value="">اختر</option>${TCATS[d.dir].map(c => `<option ${c === d.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></label></div>
<label for="xwho">${d.dir === 'in' ? 'المصدر' : 'الجهة أو الوصف'}<input id="xwho" dir="auto" autocomplete="off" maxlength="200" value="${esc(d.who)}"></label>
<label for="xamount">المبلغ الإجمالي<input id="xamount" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(d.amount)}"></label>
${d.id ? '' : `<label class="check" for="xmonthly"><input id="xmonthly" type="checkbox" ${d.monthly ? 'checked' : ''}><span>يتكرر كل شهر<br><small>تُدخله مرة واحدة ثم يُحتسب تلقائياً كل شهر</small></span></label>`}
<p id="xerr" class="red" role="alert" hidden></p><div class="acts"><button class="btn">${d.id ? 'حفظ التعديل' : 'حفظ'}</button>${d.id ? '<button class="btn alt" type="button" data-xnew>إلغاء</button><button class="btn no" type="button" data-xdel>حذف الحركة</button>' : ''}</div></form>
<section class="drop"><h2 style="margin:0">مبيعات المتجر وفواتيره</h2><p class="soft">تُدخل في الحساب الأساسي فقط، ثم تظهر هنا تلقائياً. هذا المكان مخصص لما هو خارج المتجر، مثل المصاريف الشخصية والأقساط والدخل الآخر.</p><div><button class="btn alt" data-main>الانتقال إلى الحساب الأساسي</button></div></section></div>`;
};
TV.profit = () => {
  const p = P(), T = today(), y = st.year, ms = Array.from({ length: 12 }, (_, i) => `${y}-${C.pad(i + 1)}`).filter(m => m <= T.slice(0, 7)), F = (u, d) => C.flow(p, p.all, ...C.range(u, d), T);
  const line = (n, r, c = '') => `<tr class="${c}"><td>${n}</td><td data-l="الداخل">${eur(r.in)}</td><td data-l="الخارج">${eur(r.out)}</td><td data-l="الناتج" class="${r.net < 0 ? 'red' : ''}">${eur(r.net)}</td></tr>`;
  const yr = F('year', y + '-01-01'), minY = Math.min(+T.slice(0, 4), ...p.entries.map(e => +e.date.slice(0, 4)), ...p.all.map(e => +e.date.slice(0, 4)));
  let body = ''; ms.forEach((m, i) => { body += line(M[+m.slice(5) - 1], F('month', m + '-01')); if (i % 3 === 2 || i === ms.length - 1) body += line('الربع ' + Math.ceil((i + 1) / 3), F('quarter', m + '-01'), 'q'); });
  const cats = {}, put = (c, v) => cats[c] = (cats[c] || 0) + v; if (yr.goods) put('مشتريات البضاعة', yr.goods); if (yr.vat > 0) put('ضريبة المبيعات', yr.vat);
  for (const e of twinList(p)) if (e.dir === 'out' && e.date.startsWith(y + '-') && e.cat !== 'مشتريات البضاعة') put(e.cat || 'أخرى', e.amount);
  const cl = Object.entries(cats).sort((a, b) => b[1] - a[1]), top = cl[0]?.[1] || 1;
  return `<div class="top"><h1>${yr.net < 0 ? 'خسارة' : 'ربح'} سنة <bdi>${y}</bdi>${y === +T.slice(0, 4) ? ' حتى اليوم' : ''}: ${eur(Math.abs(yr.net))}</h1><div class="per"><button data-year="-1" aria-label="السنة السابقة" ${y <= minY ? 'disabled' : ''}>‹</button><b><bdi>${y}</bdi></b><button data-year="1" aria-label="السنة التالية" ${y >= +T.slice(0, 4) ? 'disabled' : ''}>›</button></div></div>
<section><table class="stack"><thead><tr><th>الشهر</th><th>الداخل</th><th>الخارج</th><th>الناتج</th></tr></thead><tbody>${body}</tbody><tfoot>${line('كل السنة', yr)}</tfoot></table></section>
<section class="fin"><h2>توزيع الخارج</h2>${cl.map(([c, v]) => `<div class="hbar"><span>${esc(c)}</span><b>${eur(v)}</b><span class="track"><i style="width:${v / top * 100}%"></i></span></div>`).join('') || '<p class="soft">لا توجد حركات في هذه السنة.</p>'}</section>`;
};

V.business = () => `<div class="top"><h1>المشاريع والحساب</h1>${Store.demo ? '' : '<button class="btn alt" data-out>تسجيل الخروج</button>'}</div>
<div class="two"><section class="fin"><h2>المشاريع</h2><p class="soft" style="margin-bottom:8px">كل مشروع منفصل تماماً بحركاته وأرباحه وضريبته.</p><ul class="list">${shops.map(shopRow).join('')}</ul>
<form id="newshop" style="margin-top:20px"><div class="g2"><label for="nname">اسم المشروع الجديد<input id="nname" autocomplete="off" maxlength="40"></label><label for="nkind">نوع المشروع<input id="nkind" autocomplete="off" maxlength="40" placeholder="مطعم، متجر…"></label></div><div><button class="btn">إضافة مشروع</button></div></form></section>
<section class="fin"><h2>حفظ نسخة من البيانات</h2><p class="soft" style="margin-bottom:14px">نزّل نسخة احتياطية من مشروع «${esc(P().name)}» مرة في الأسبوع واحفظها في مكان آمن. ملف الجدول مناسب للمحاسب الضريبي.</p>
<div class="acts"><button class="btn" data-backup>نسخة احتياطية</button><button class="btn alt" data-csv>ملف جدول (CSV)</button>${P().raw.length || P().rules.length || P().extras.length ? '' : '<label class="btn alt" for="restore" tabindex="0" role="button">استعادة نسخة</label><input id="restore" type="file" accept=".json,application/json" style="position:absolute;opacity:0;width:1px;height:1px;min-height:0;padding:0">'}</div>
<h2 style="margin-top:32px">المبالغ الشهرية الثابتة</h2><p><a class="btn alt" href="#fixed">عرض وتعديل</a></p>
<h2 style="margin-top:32px">الحساب التوأم</h2><p class="soft" style="margin-bottom:14px">حساب مرافق لمشروع «${esc(P().name)}» يأخذ كل بياناته تلقائياً، وتضيف إليه ما هو خارج المتجر لترى الداخل والخارج عموماً دون تفاصيل ضريبية. لا يغيّر شيئاً في الحساب الأساسي أو الضريبة، ويراه كل من يملك صلاحية المشروع.</p><div class="acts">${P().twin ? `<button class="btn" data-shop="${esc(P().id)}" ${st.twin ? '' : 'data-tw'}>${st.twin ? 'فتح الحساب الأساسي' : 'فتح الحساب التوأم'}</button><button class="btn no" data-twin="0">إخفاء الحساب التوأم</button>` : '<button class="btn" data-twin="1">إنشاء الحساب التوأم</button>'}</div></section></div>
${Store.demo ? '' : `<div class="two">${Store.admin ? `<section class="fin"><h2>صلاحيات مشروع «${esc(P().name)}»</h2><p class="soft" style="margin-bottom:8px">أنت المدير وترى جميع المشاريع. من تضيفه هنا يرى هذا المشروع فقط.</p>${extra ? `<ul class="list">${extra.members.map(m => `<li><span><b dir="auto">${esc(m.email)}</b><small>${m.last_sign_in_at ? 'آخر دخول: ' + dm(C.iso(new Date(m.last_sign_in_at))) : 'لم يدخل بعد'}</small></span><button class="btn no" data-kick="${esc(m.user_id)}">إلغاء الصلاحية</button></li>`).join('') || '<li class="soft">لا يوجد مستخدمون آخرون في هذا المشروع.</li>'}</ul>` : '<p class="soft">جارٍ التحميل…</p>'}
<form id="newmember" style="margin-top:20px"><label for="mmail">بريد المستخدم<input id="mmail" type="email" dir="ltr" autocomplete="off"></label><div><button class="btn">منح الصلاحية</button></div></form></section>` : ''}
<section class="fin"><h2>حسابي</h2><p class="soft" style="margin-bottom:14px"><bdi>${esc(Store.email)}</bdi></p><h2>البصمة أو الوجه</h2>${extra ? `<ul class="list">${extra.keys.map(k => `<li><span><b dir="auto">${esc(k.friendly_name || 'جهاز')}</b><small>أُضيف في ${dm(C.iso(new Date(k.created_at)))}</small></span><button class="btn no" data-delkey="${esc(k.id)}">إزالة</button></li>`).join('')}</ul>` : ''}<p style="margin:14px 0 28px"><button class="btn alt" data-addkey>تفعيل على هذا الجهاز</button></p>
<h2>تغيير كلمة المرور</h2><form id="pwform"><input type="email" autocomplete="username" value="${esc(Store.email)}" hidden><label for="pw0">كلمة المرور الحالية<input id="pw0" type="password" dir="ltr" autocomplete="current-password"></label><label for="pw1">كلمة المرور الجديدة<small>12 حرفاً على الأقل</small><input id="pw1" type="password" dir="ltr" autocomplete="new-password"></label><div><button class="btn">تغيير</button></div></form></section></div>`}`;
TV.business = V.business;
const shopRow = x => shopLine(x, false) + (x.twin ? shopLine(x, true) : '');
const shopLine = (x, tw) => `<li><button class="row" data-shop="${esc(x.id)}" ${tw ? 'data-tw' : ''}><span><b>${esc(x.name)}${tw ? '، الحساب التوأم' : ''}</b><small>${tw ? 'الداخل والخارج بأرقام إجمالية' : esc(x.kind || 'مشروع')}</small></span><span class="amt">${x.id === cur?.id && tw === st.twin ? 'مفتوح الآن' : 'فتح'}</span></button></li>`;
const gate = msg => `<form class="gate" id="login" novalidate><h1>حسابات علي ماركت</h1><button class="btn" type="button" data-pass>الدخول بالبصمة أو الوجه</button><p>أو بالبريد وكلمة المرور:</p><label for="mail">البريد الإلكتروني<input id="mail" type="email" dir="ltr" autocomplete="username"></label><label for="pw">كلمة المرور<input id="pw" type="password" dir="ltr" autocomplete="current-password"></label><p class="red" id="gerr" role="alert">${esc(msg || '')}</p><button class="btn alt">دخول</button><p class="small">فعّل البصمة أو الوجه من صفحة الحساب بعد أول دخول. إذا نسيت كلمة المرور فتواصل مع المدير.</p></form>`;

function render(top) {
  document.body.classList.toggle('out', !signedIn);
  if (!signedIn) { $('view').innerHTML = gate(); return; }
  if (!cur) { document.body.classList.add('out'); $('view').innerHTML = Store.admin ? '<form class="gate" id="newshop"><h1>المشروع الأول</h1><label for="nname">اسم المشروع<input id="nname" maxlength="40"></label><label for="nkind">نوع المشروع<input id="nkind" maxlength="40" placeholder="سوبر ماركت"></label><button class="btn">إنشاء</button></form>' : '<div class="gate"><h1>لا توجد مشاريع</h1><p>لم تُمنح صلاحية لأي مشروع بعد. تواصل مع المدير.</p><button class="btn" data-out>تسجيل الخروج</button></div>'; return; }
  chrome(); if (cur.mixed !== today()) mix(cur); $('view').innerHTML = (st.twin ? TV : V)[st.view](); sumup(); status(); if (top) scrollTo(0, 0);
  // مستمع مباشر: قد يُعاد رسم الصفحة ونافذة اختيار الملف مفتوحة
  $('restore')?.addEventListener('change', e => e.target.files[0] && restore(e.target.files[0]));
}
const why = e => { console.error(e); const c = e?.code || '', m = String(e?.message || ''); return /fetch|network|load/i.test(m) ? 'لا يوجد اتصال بالإنترنت أو بقاعدة البيانات.' : c === 'invalid_credentials' ? 'البريد أو كلمة المرور غير صحيحة.' : /rate/.test(c) ? 'محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.' : c === '42501' ? 'لا تملك صلاحية لهذا الإجراء.' : /weak/.test(c) ? 'كلمة المرور ضعيفة. اختر كلمة أطول.' : c === 'passkey_disabled' ? 'الدخول بالبصمة غير مفعّل في إعدادات قاعدة البيانات.' : c === 'same_password' ? 'اختر كلمة مرور مختلفة عن الحالية.' : e?.name === 'NotAllowedError' || /ceremony|not allowed|cancel/i.test(c + m) ? 'أُلغيت العملية أو لا توجد بصمة مفعّلة على هذا الجهاز.' : 'حدث خطأ غير متوقع. حاول مرة أخرى.'; };
// ينفّذ عملية حفظ واحدة في كل مرة، ولا يغيّر الشاشة إلا بعد نجاحها
async function act(f, done) {
  if (busy) return; busy = true;
  try { await f(); busy = false; done?.(); } catch (e) { busy = false; toast('لم يتم الحفظ. ' + why(e)); }
}
function toast(t, undo) {
  clearTimeout(toastT); const el = $('toast'); el.textContent = ''; const s = document.createElement('span'); s.textContent = t; el.append(s);
  if (undo) { const b = document.createElement('button'); b.textContent = 'تراجع'; b.onclick = () => act(undo, () => { el.hidden = true; render(); }); el.append(b); }
  el.hidden = false; toastT = setTimeout(() => el.hidden = true, undo ? 9000 : 4500);
}
const go = v => { if (location.hash === '#' + v) route(); else location.hash = v; };
const clearPhoto = () => { if (photo.startsWith('blob:')) URL.revokeObjectURL(photo); photo = ''; reading = null; };
async function openShop(id, view = 'home', twin = false) {
  try {
    const x = shops.find(s => s.id === id) || shops[0], d = x && await Store.load(x.id);
    if (!signedIn) return;
    cur = x ? mix({ ...x, ...d }) : null; st.twin = !!(x?.twin && twin); loadedAt = Date.now(); extra = null; if (x) remember(x.id + (st.twin ? '|t' : ''));
    clearPhoto(); Object.assign(st, { draft: blank(), x: xblank(), rule: rblank(), q: '', f: 'all', show: 60, at: today(), year: +today().slice(0, 4) }); $('dlg').close(); if (cur) go(view); else render(1);
  } catch (e) { if (cur) toast('تعذّر فتح المشروع. ' + why(e)); else $('view').innerHTML = `<div class="gate"><h1>تعذّر التحميل</h1><p>${why(e)}</p><button class="btn" data-again>إعادة المحاولة</button></div>`; }
}
async function enter() { signedIn = true; touch(); try { shops = await Store.shops(); } catch (e) { cur = null; document.body.classList.add('out'); $('view').innerHTML = `<div class="gate"><h1>تعذّر التحميل</h1><p>${why(e)}</p><button class="btn" data-again>إعادة المحاولة</button></div>`; return; } const [id, t] = (recall() || '').split('|'); await openShop(id, V[location.hash.slice(1)] ? location.hash.slice(1) : 'home', !!t); }
function leave() { signedIn = false; history.replaceState(null, '', location.pathname); shops = []; cur = null; extra = null; clearPhoto(); st.draft = blank(); st.x = xblank(); st.rule = rblank(); st.twin = false; document.body.classList.remove('twin'); st.q = ''; $('toast').hidden = true; $('dlg').close(); render(1); }
async function loadExtra() {
  if (Store.demo || !cur) return; const id = cur.id;
  try { const [members, keys] = await Promise.all([Store.admin ? Store.members(id) : [], Store.passkeys().catch(e => { why(e); return []; })]); if (cur?.id !== id) return; extra = { members, keys };
    if (st.view !== 'business') return;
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
  if (d?.format !== 'ali-markt-1' || !Array.isArray(d.entries) || !d.entries.every(e => KIND[e.kind] && /^\d{4}-\d\d-\d\d$/.test(e.date) && e.g && [e.g[7], e.g[19], e.g[0], e.card].every(okN))) return toast('هذا الملف ليس نسخة احتياطية صالحة.');
  const es = d.entries.map(e => ({ id: uid(), kind: e.kind, date: e.date, who: String(e.who || ''), no: String(e.no || ''), cat: String(e.cat || ''), note: String(e.note || ''), fixed: !!e.fixed, card: e.card, g: { 7: e.g[7], 19: e.g[19], 0: e.g[0] } })), id = cur.id;
  const mo = /^20\d\d-(0[1-9]|1[0-2])$/, dr = x => x === 'in' ? 'in' : 'out';
  const rs = (d.rules || []).filter(m => m.g && [m.g[7], m.g[19], m.g[0]].every(okN) && mo.test(m.from) && (!m.to || mo.test(m.to)) && m.day >= 1 && m.day <= 31).map(m => ({ id: uid(), twin: !!m.twin, dir: dr(m.dir), who: String(m.who || ''), cat: String(m.cat || ''), g: { 7: m.g[7], 19: m.g[19], 0: m.g[0] }, day: m.day, from: m.from, to: m.to || null }));
  const xs = (d.extras || []).filter(x => okN(x.amount) && x.amount && /^\d{4}-\d\d-\d\d$/.test(x.date)).map(x => ({ id: uid(), dir: dr(x.dir), date: x.date, who: String(x.who || ''), cat: String(x.cat || ''), amount: x.amount }));
  if (rs.length !== (d.rules || []).length || xs.length !== (d.extras || []).length) return toast('هذا الملف ليس نسخة احتياطية صالحة.');
  act(async () => { if (d.twin) { await Store.setTwin(id, true); shops = await Store.shops(); } await Store.putRules(id, rs); await Store.putExtras(id, xs); for (const [m, v] of Object.entries(d.stock || {})) if (/^\d{4}-\d\d$/.test(m) && okN(v)) await Store.setStock(id, m, v); await Store.putMany(id, es); }, () => openShop(id).then(() => toast('تمت استعادة النسخة الاحتياطية')));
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
    d.msg = old ? `تنبيه: هذه الفاتورة محفوظة سابقاً بتاريخ ${dm(old.date)}. لا تحفظها مرتين.` : !r.total ? 'تعذّر العثور على المبالغ. أدخلها يدوياً أو جرّب صورة أوضح.' : r.exact && r.sure ? 'فاتورة إلكترونية: أُخذت المعلومات منها مباشرة. راجعها ثم احفظ.' : r.sure ? 'تمت قراءة الفاتورة، والمجموع مطابق للضريبة. قارن الأرقام بالفاتورة ثم احفظ.' : 'تمت قراءة الفاتورة، لكن تقسيم الضريبة غير مؤكد. راجع مبالغ 7 و19 بالمئة قبل الحفظ.';
    if (r.date > today()) d.msg += ' تاريخ الفاتورة في المستقبل، فوُضع تاريخ اليوم.';
    if (!r.date) d.msg += ' لم يُعثر على التاريخ، فيُرجى مراجعته.';
    if (st.view === 'add') render(1);
  } catch (e) { console.error(e); if (reading === job) { reading = { err: 'تعذّرت قراءة هذا الملف. جرّب صورة أوضح (JPG أو PNG) أو PDF، أو أدخل الأرقام يدوياً.' }; status(); } }
}

function submitEntry() {
  const d = st.draft, g = { 7: parse(d.g7), 19: parse(d.g19), 0: parse(d.g0) }, card = d.kind === 'sale' ? parse(d.card) : 0, er = [];
  document.querySelectorAll('#form [aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
  const bad = (id, t) => { $(id)?.setAttribute('aria-invalid', 'true'); er.push([id, t]); };
  for (const k of [7, 19, 0]) if (Number.isNaN(g[k])) bad('g' + k, 'يوجد مبلغ غير صحيح. اكتبه بهذا الشكل: 1234,56');
  if (Number.isNaN(card)) bad('card', 'مبلغ البطاقة غير صحيح.');
  if (!d.date || d.date > today()) bad('date', 'اختر تاريخاً صحيحاً ليس في المستقبل.');
  if (!er.length && !(g[7] + g[19] + g[0])) bad('g7', 'أدخل مبلغاً واحداً على الأقل.');
  if (!er.length && card > g[7] + g[19] + g[0]) bad('card', 'المدفوع بالبطاقة أكبر من مجموع المبيعات.');
  if (d.kind === 'expense' && !d.cat) bad('cat', 'اختر نوع المصروف.');
  if (er.length) { $('err').textContent = er[0][1]; $('err').hidden = false; $(er[0][0])?.focus(); return; }
  if (d.kind === 'expense' && d.monthly && !d.id) {
    const p = P(), m = { id: uid(), twin: false, dir: 'out', who: d.who.trim(), cat: d.cat, g, day: +d.date.slice(8), from: d.date.slice(0, 7), to: null };
    return act(() => putRules(p, [m]), () => { clearPhoto(); st.draft = blank('expense'); render(1); toast('تم الحفظ، ويُحتسب المبلغ تلقائياً كل شهر', () => delRule(p, m.id)); });
  }
  const p = P(), e = { id: d.id || uid(), kind: d.kind, date: d.date, who: d.kind === 'sale' ? '' : d.who.trim(), no: d.no.trim(), cat: d.kind === 'expense' ? d.cat : '', note: d.note, fixed: d.kind === 'expense' && d.fixed, card, g };
  const old = p.raw.find(x => x.id === e.id), twin = !old && e.kind === 'sale' && p.entries.some(x => x.kind === 'sale' && x.date === e.date);
  act(() => putEntry(p, e), () => { if (cur !== p) return; clearPhoto(); st.draft = blank(e.kind); render(1); toast(twin ? 'تم الحفظ، لكن يوجد الآن تقريران لليوم نفسه' : 'تم الحفظ', () => old ? putEntry(p, old) : delEntry(p, e.id)); });
}
const upsert = (l, e) => { const i = l.findIndex(x => x.id === e.id); if (i < 0) l.push(e); else l[i] = e; };
async function putEntry(p, e) { await Store.put(p.id, e); upsert(p.raw, e); mix(p); }
async function delEntry(p, id) { await Store.del(p.id, id); p.raw = p.raw.filter(x => x.id !== id); mix(p); }
async function putRules(p, l) { await Store.putRules(p.id, l); l.forEach(m => upsert(p.rules, m)); mix(p); }
async function delRule(p, id) { await Store.delRule(p.id, id); p.rules = p.rules.filter(x => x.id !== id); mix(p); }
async function putExtra(p, x) { await Store.putExtras(p.id, [x]); upsert(p.extras, x); mix(p); }
async function delExtra(p, id) { await Store.delExtra(p.id, id); p.extras = p.extras.filter(x => x.id !== id); mix(p); }
const fail = (box, id, t) => { $(box).textContent = t; $(box).hidden = false; $(id)?.setAttribute('aria-invalid', 'true'); $(id)?.focus(); };
function submitRule() {
  const d = st.rule, p = P(), tw = st.twin, g = { 7: tw ? 0 : parse(d.g7), 19: tw ? 0 : parse(d.g19), 0: parse(d.g0) }, bad = [7, 19, 0].find(k => Number.isNaN(g[k]));
  document.querySelectorAll('#rform [aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
  if (!d.cat) return fail('rerr', 'rcat', 'اختر النوع.');
  if (bad != null) return fail('rerr', 'g' + bad, 'يوجد مبلغ غير صحيح. اكتبه بهذا الشكل: 1234,56');
  if (!(g[7] + g[19] + g[0])) return fail('rerr', 'g0', 'أدخل المبلغ.');
  if (d.to && d.to < d.from) return fail('rerr', 'rto', 'آخر شهر أقدم من شهر البداية.');
  const old = p.rules.find(m => m.id === d.id), m = { id: d.id || uid(), twin: tw, dir: tw ? d.dir : 'out', who: d.who.trim(), cat: d.cat, g, day: +d.day, from: d.from, to: d.to || null };
  // تعديل يسري من شهر لاحق: تبقى الأشهر السابقة بمبلغها القديم
  const split = old && d.from > old.from, list = split ? [{ ...old, to: old.to && old.to < d.from ? old.to : C.addMonths(d.from, -1) }, { ...m, id: uid() }] : [m];
  act(() => putRules(p, list), () => { st.rule = rblank(); render(1); toast('تم الحفظ، ويُحتسب المبلغ تلقائياً كل شهر', async () => { if (split) { await putRules(p, [old]); await delRule(p, list[1].id); } else if (old) await putRules(p, [old]); else await delRule(p, m.id); }); });
}
function submitExtra() {
  const d = st.x, p = P(), amount = parse(d.amount);
  document.querySelectorAll('#xform [aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
  if (!d.date || d.date > today()) return fail('xerr', 'xdate', 'اختر تاريخاً صحيحاً ليس في المستقبل.');
  if (!d.cat) return fail('xerr', 'xcat', 'اختر النوع.');
  if (!amount) return fail('xerr', 'xamount', 'أدخل المبلغ بهذا الشكل: 1234,56');
  const done = (undo, t = 'تم الحفظ') => () => { st.x = xblank(d.dir); render(1); toast(t, undo); };
  if (d.monthly && !d.id) { const m = { id: uid(), twin: true, dir: d.dir, who: d.who.trim(), cat: d.cat, g: { 7: 0, 19: 0, 0: amount }, day: +d.date.slice(8), from: d.date.slice(0, 7), to: null }; return act(() => putRules(p, [m]), done(() => delRule(p, m.id), 'تم الحفظ، ويُحتسب المبلغ تلقائياً كل شهر')); }
  const old = p.extras.find(x => x.id === d.id), x = { id: d.id || uid(), dir: d.dir, date: d.date, who: d.who.trim(), cat: d.cat, amount };
  act(() => putExtra(p, x), done(() => old ? putExtra(p, old) : delExtra(p, x.id)));
}
async function setStock(p, m, v) { await Store.setStock(p.id, m, v); if (v == null) delete p.stock[m]; else p.stock[m] = v; }

document.addEventListener('click', ev => {
  const t = ev.target.closest('button,a'); if (!t) return; const s = t.dataset;
  if (t.id === 'shop') { $('dlg').innerHTML = `<h2>تبديل المشروع</h2><ul class="list">${shops.map(shopRow).join('')}</ul><div class="acts"><button class="btn" data-manage>المشاريع والحساب</button><button class="btn alt" data-close>إغلاق</button></div>`; $('dlg').showModal(); }
  else if ('close' in s) $('dlg').close();
  else if ('manage' in s) { $('dlg').close(); go('business'); }
  else if (s.shop) openShop(s.shop, 'home', 'tw' in s);
  else if ('main' in s) openShop(cur.id, 'add');
  else if (s.twin) { const on = s.twin === '1', id = cur.id; act(async () => { await Store.setTwin(id, on); shops = await Store.shops(); }, () => openShop(id, on ? 'home' : 'business', on).then(() => toast(on ? 'تم إنشاء الحساب التوأم' : 'أُخفي الحساب التوأم، وبياناته محفوظة'))); }
  else if (s.rule) { const m = P().rules.find(x => x.id === s.rule); if (m) { const now = today().slice(0, 7); st.rule = { id: m.id, dir: m.dir, who: m.who, cat: m.cat, g7: back(m.g[7]), g19: back(m.g[19]), g0: back(m.g[0]), day: String(m.day), from: m.from > now || lastRuleMonth(m) ? m.from : now, to: m.to || '' }; go('fixed'); } }
  else if (s.rdir) { st.rule.dir = s.rdir; st.rule.cat = ''; render(); }
  else if ('rnew' in s) { st.rule = rblank(); render(1); }
  else if ('rdel' in s) { const p = P(), m = p.rules.find(x => x.id === st.rule.id); if (m) act(() => delRule(p, m.id), () => { st.rule = rblank(); render(1); toast('حُذف المبلغ من جميع الأشهر', () => putRules(p, [m])); }); }
  else if (s.xdir) { st.x.dir = s.xdir; st.x.cat = ''; render(); }
  else if ('xnew' in s) { st.x = xblank(); render(1); }
  else if (s.xedit) { const x = P().extras.find(i => i.id === s.xedit); if (x) { st.x = { ...x, amount: back(x.amount), monthly: false }; go('add'); } }
  else if ('xdel' in s) { const p = P(), x = p.extras.find(i => i.id === st.x.id); if (x) act(() => delExtra(p, x.id), () => { st.x = xblank(); go('entries'); toast('تم حذف الحركة', () => putExtra(p, x)); }); }
  else if (s.unit) { st.unit = s.unit; render(); }
  else if (s.step) { const d = C.shift(st.unit, st.at, +s.step); st.at = d > today() ? today() : d; if (C.range(st.unit, today())[0] === C.range(st.unit, st.at)[0]) st.at = today(); render(); }
  else if (s.month) { st.unit = 'month'; st.at = s.month === today().slice(0, 7) ? today() : s.month + '-01'; render(1); }
  else if (s.go) { [st.unit, st.at] = s.go.split(':'); if (C.range(st.unit, st.at)[1] >= today()) st.at = today(); render(1); }
  else if (s.year) { st.year += +s.year; render(); }
  else if (s.f) { st.f = s.f; st.show = 60; render(); }
  else if ('more' in s) { st.show += 60; render(); }
  else if (s.kind) { st.draft.kind = s.kind; render(); }
  else if (s.fill) { st.draft = { ...blank('sale'), date: s.fill }; go('add'); }
  else if (s.edit) { const e = P().entries.find(x => x.id === s.edit); clearPhoto(); st.draft = { ...blank(), ...e, g7: back(e.g[7]), g19: back(e.g[19]), g0: back(e.g[0]), card: back(e.card) }; delete st.draft.g; go('add'); }
  else if ('new' in s) { clearPhoto(); st.draft = blank(st.draft.kind); render(1); }
  else if ('del' in s) { const p = P(), e = p.entries.find(x => x.id === st.draft.id); if (e) act(() => delEntry(p, e.id), () => { st.draft = blank(e.kind); go('entries'); toast('تم حذف الحركة', () => putEntry(p, e)); }); }
  else if ('try' in s) { fetch(st.draft.kind === 'expense' ? 'beleg.png' : 'rechnung.png').then(r => r.blob()).then(b => readFile(new File([b], 'rechnung.png', { type: 'image/png' }))).catch(() => { reading = { err: 'تعذّر فتح الفاتورة الوهمية. حاول مرة أخرى.' }; status(); }); }
  else if ('out' in s) Store.signOut().then(leave, leave);
  else if ('again' in s) enter();
  else if ('pass' in s) signIn(() => Store.signInPasskey());
  else if ('addkey' in s) act(() => Store.addPasskey(), () => { toast('تم تفعيل البصمة أو الوجه على هذا الجهاز'); loadExtra(); });
  else if (s.delkey) act(() => Store.delPasskey(s.delkey), () => { toast('تمت الإزالة'); loadExtra(); });
  else if (s.kick) { const id = cur.id, m = extra?.members.find(x => x.user_id === s.kick); act(() => Store.removeMember(id, s.kick), () => { loadExtra(); toast('أُلغيت الصلاحية', async () => { await Store.addMember(id, m.email); loadExtra(); }); }); }
  else if ('backup' in s) { download(`Sicherung ${cur.name} ${today()}.json`, JSON.stringify({ format: 'ali-markt-1', name: cur.name, at: new Date().toISOString(), twin: cur.twin, entries: cur.raw, rules: cur.rules, extras: cur.extras, stock: cur.stock }), 'application/json'); toast('تم تنزيل النسخة الاحتياطية'); }
  else if ('csv' in s) download(`Buchungen ${cur.name} ${today()}.csv`, csv(cur), 'text/csv');
});
async function signIn(f) {
  if (busy) return; busy = true; if ($('gerr')) $('gerr').textContent = 'جارٍ الدخول…';
  try { await f(); busy = false; await enter(); } catch (e) { busy = false; if ($('gerr')) $('gerr').textContent = why(e); }
}
document.addEventListener('input', ev => {
  const t = ev.target;
  if (t.id === 'q') { st.q = t.value; st.show = 60; const at = t.selectionStart; render(); const q = $('q'); q.focus(); q.setSelectionRange(at, at); }
  else if (t.form?.id === 'rform') { const k = t.id.replace(/^r/, ''); if (k in st.rule) st.rule[k] = t.value; }
  else if (t.form?.id === 'xform') { const k = t.id.slice(1); if (k in st.x) st.x[k] = t.type === 'checkbox' ? t.checked : t.value; }
  else if (t.form?.id === 'form' && t.id in st.draft) { st.draft[t.id] = t.type === 'checkbox' ? t.checked : t.value; sumup(); }
});
document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.id === 'file' && t.files[0]) readFile(t.files[0]);
  else if (t.dataset.stock) { const m = t.dataset.stock, v = t.value.trim() ? parse(t.value) : null, p = P(), old = p.stock[m] ?? null; if (Number.isNaN(v)) { t.setAttribute('aria-invalid', 'true'); toast('اكتب المبلغ بهذا الشكل: 18000 أو 18.000,00'); return; } act(() => setStock(p, m, v), () => { render(); toast('تم حفظ الجرد', () => setStock(p, m, old)); }); }
});
document.addEventListener('submit', ev => {
  ev.preventDefault();
  if (ev.target.id === 'form') submitEntry();
  const id = ev.target.id;
  if (id === 'rform') submitRule();
  if (id === 'xform') submitExtra();
  if (id === 'login') signIn(() => Store.signIn($('mail').value.trim(), $('pw').value));
  if (id === 'newshop') { const n = $('nname').value.trim(), k = $('nkind').value.trim(); if (!n) { $('nname').focus(); return toast('أدخل اسم المشروع أولاً'); } let nid; act(async () => { nid = await Store.addShop(n, k); shops = await Store.shops(); }, () => openShop(nid).then(() => toast('أُضيف المشروع وهو جاهز للاستخدام'))); }
  if (id === 'newmember') { const m = $('mmail').value.trim(), b = cur.id; if (!m) return $('mmail').focus(); let found; act(async () => { found = await Store.addMember(b, m); }, () => { toast(found ? 'مُنحت الصلاحية' : 'لا يوجد حساب بهذا البريد. أنشئ الحساب أولاً.'); if (found) { if ($('mmail')) $('mmail').value = ''; loadExtra(); } }); }
  if (id === 'pwform') { const a = $('pw0').value, b = $('pw1').value; if (b.length < 12) { $('pw1').focus(); return toast('يجب أن تتكون كلمة المرور من 12 حرفاً على الأقل'); } act(() => Store.setPassword(a, b), () => { render(); toast('تم تغيير كلمة المرور، وأُغلقت الجلسات على الأجهزة الأخرى'); }); }
});
document.addEventListener('keydown', ev => { if (ev.target.tagName === 'LABEL' && ev.target.getAttribute('role') === 'button' && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); $(ev.target.htmlFor).click(); } });
for (const x of ['dragover', 'dragleave', 'drop']) document.addEventListener(x, ev => { const d = $('drop'); if (!d) return; ev.preventDefault(); d.classList.toggle('over', x === 'dragover'); if (x === 'drop' && ev.dataTransfer.files[0]) readFile(ev.dataTransfer.files[0]); });
const route = () => { if (!signedIn) return; const v = location.hash.slice(1); st.view = (st.twin ? TV : V)[v] ? v : 'home'; render(1); if (st.view === 'business') loadExtra(); };
addEventListener('hashchange', route);
// قفل تلقائي بعد 30 دقيقة دون استخدام، حتى لو أُغلق البرنامج وفُتح لاحقاً
const IDLE = 30 * 60e3, SEEN = 'ali-markt-seen';
let seenAt = 0;
function touch() { const n = Date.now(); if (Store.demo || n - seenAt < 5000) return; seenAt = n; try { localStorage.setItem(SEEN, n); } catch {} }
const idle = () => { if (Store.demo) return false; try { return Date.now() - (+localStorage.getItem(SEEN) || 0) > IDLE; } catch { return false; } };
const lock = () => { if (signedIn && idle()) { leave(); Store.signOut().catch(() => {}); return true; } };
for (const x of ['pointerdown', 'keydown']) addEventListener(x, () => { if (signedIn && !lock()) touch(); }, true);
setInterval(lock, 30e3);
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || !signedIn || lock() || Store.demo || !cur || busy || /add|fixed/.test(st.view) || Date.now() - loadedAt < 60e3) return;
  const p = cur; try { const d = await Store.load(p.id); if (cur === p && !busy && !/add|fixed/.test(st.view)) { Object.assign(p, d); mix(p); loadedAt = Date.now(); if (!document.activeElement?.matches('input')) render(); } } catch (e) { why(e); }
});
(async () => {
  if (!Store.demo && top !== self) { $('view').textContent = 'افتح البرنامج من رابطه المباشر.'; return; }
  $('demo').hidden = !Store.demo; $('demo').classList.toggle('on', Store.demo);
  try {
    const user = await Store.init(leave);
    if (user && !idle()) return enter();
    if (user) await Store.signOut().catch(() => {});
    leave();
  } catch (e) { $('view').innerHTML = `<div class="gate"><h1>تعذّر فتح البرنامج</h1><p>${why(e)}</p></div>`; }
})();
}
