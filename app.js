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
const OTHER = 'أخرى', GOODS = 'مشتريات البضاعة', SALES = 'مبيعات إضافية'; /*raw*/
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
// يجمع الحركات المُدخلة مع الحركات المتولدة من المصاريف الثابتة
function mix(p) {
  p.entries = [...p.raw, ...C.expand(p.rules.filter(m => !m.twin), today())];
  p.all = [...p.extras, ...C.expand(p.rules.filter(m => m.twin), today()).map(e => ({ ...e, amount: e.g[0] }))];
  p.mixed = today(); return p;
}
const TCATS = /*raw*/ { out: ['مصاريف شخصية', 'سكن', 'سحب المالك', 'قسط قرض', 'استثمار', 'أخرى'], in: ['دخل آخر', 'راتب من عمل آخر', 'إيجار مستلم', 'إيداع من المالك', 'قرض مستلم', 'أخرى'] };
// الأنواع تُحفظ بالعربية دائماً، وتُترجم عند العرض فقط
const KNOWN = new Set([...CATS, ...TCATS.out, ...TCATS.in, GOODS, SALES]), L = c => KNOWN.has(c) ? t(c) : c;
const remember = v => { try { localStorage.setItem('ali-markt-shop', v); } catch {} };
const recall = () => { try { return localStorage.getItem('ali-markt-shop'); } catch { return null; } };
const blank = (kind = 'sale') => ({ id: '', kind, date: today(), who: '', no: '', cat: '', note: '', fixed: false, monthly: false, later: false, due: C.addDays(today(), 14), card: '', g7: '', g19: '', g0: '', msg: '' });
const XCAT = { sale: SALES, purchase: GOODS }, xkind = x => x.dir === 'in' ? x.cat === SALES ? 'sale' : 'income' : x.cat === GOODS ? 'purchase' : 'expense';
const xblank = (kind = 'expense') => ({ id: '', kind, dir: /sale|income/.test(kind) ? 'in' : 'out', date: today(), who: '', cat: XCAT[kind] || '', amount: '', monthly: false, msg: '' });
const rblank = () => ({ id: '', dir: 'out', who: '', cat: '', g7: '', g19: '', g0: '', day: '1', from: today().slice(0, 7), to: '' });
let st = { view: 'home', fg: 'all', up: [], upg: 'auto', twin: false, x: xblank(), rule: rblank(), unit: 'month', at: today(), pu: 'month', pat: today(), pa: '', pb: '', q: '', f: 'all', show: 60, draft: blank() };
let photo = '', attach = null, attSrc = null, incoming = [], later = new Set(), keyAt, newKey = '', as = '', adm = null, pay = null, reading = null, toastT, bk = null, depth = 0, shown = 0;
// VERSION رقم داخلي للمقارنة فقط. ما يراه المستخدم: 1.01 ثم 1.02 وهكذا
const VERSION = 25, SHOWN = '1.' + String(VERSION - 14).padStart(2, '0');

const ICON = {
  home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>', entries: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>', add: '<path d="M12 5v14M5 12h14"/>',
  profit: '<path d="M4 20h16M7 16v-5M12 16V5M17 16v-8"/>', tax: '<path d="M6 18L18 6"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>', fixed: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2"/><path d="M20 4v5h-5M4 20v-5h5"/>', business: '<circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v2.6M12 17.9v2.6M3.5 12h2.6M17.9 12h2.6M6 6l1.8 1.8M16.2 16.2L18 18M6 18l1.8-1.8M16.2 7.8L18 6"/>',
  invoices: '<path d="M6 3h8.500L19 7.500V21H6z"/><path d="M14 3v5h5M9 12.500h6.500M9 16.500h4"/>',
  dates: '<rect x="4" y="5.500" width="16" height="14.500" rx="1.500"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4M9 14.500l2 2 4-4"/>',
  offers: '<path d="M4 10v4h3l7 4V6l-7 4z"/><path d="M17.500 9.500a4 4 0 0 1 0 5M8 14.500V19h2.500v-3"/>',
  back: '<path d="M9 5l7 7-7 7"/>', refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L20 9.2"/><path d="M20 4.2v5h-5"/>',
  projects: '<path d="M4 9l2-5h12l2 5M5 9v11h14V9M4 9h16"/>', twin: '<rect x="4" y="4" width="11" height="11" rx="1.5"/><path d="M9 18.5V20h11V9h-1.5"/>', data: '<path d="M4 7c0-2 3.6-3 8-3s8 1 8 3-3.6 3-8 3-8-1-8-3z"/><path d="M4 7v10c0 2 3.6 3 8 3s8-1 8-3V7M4 12c0 2 3.6 3 8 3s8-1 8-3"/>',
  doc: '<path d="M6 3h8.500L19 7.500V21H6z"/><path d="M14 3v5h5M9 13l2 2 4-4"/>', files: '<path d="M3.500 7.500V18a1.500 1.500 0 0 0 1.500 1.500h14a1.500 1.500 0 0 0 1.500-1.500V9a1.500 1.500 0 0 0-1.500-1.500h-7L10 5H5a1.500 1.500 0 0 0-1.500 1.500z"/><path d="M8 12h8M8 15.500h5"/>', card: '<rect x="3.500" y="6" width="17" height="12.500" rx="1.500"/><path d="M3.500 10h17M7 15h4"/>',
  share: '<path d="M12 15V4M8 7.500L12 3.500l4 4"/><path d="M8 11H5.500v9h13v-9H16"/>',
  look: '<path d="M12 4a8 8 0 1 0 0 16c1.6 0 2-1 1.6-2.2-.5-1.5.4-2.8 2-2.8H18c1.300 0 2-1 2-2.500C20 7.500 16.400 4 12 4z"/><circle cx="8" cy="11" r=".6"/><circle cx="11" cy="8" r=".6"/><circle cx="15" cy="8.500" r=".6"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  users: '<circle cx="9" cy="8.500" r="3.500"/><path d="M3 20c0-3.500 2.700-5.500 6-5.500s6 2 6 5.500M16 5.300a3.500 3.500 0 0 1 0 6.400M18 14.900c1.900.8 3 2.600 3 5.100"/>', about: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5.500M12 7.500v.1"/>'
};
ICON.store = '<path d="M4 9.500L5.500 4h13L20 9.500M4 9.500a2.700 2.700 0 0 0 5.300 0 2.700 2.700 0 0 0 5.400 0 2.700 2.700 0 0 0 5.300 0M5.500 12v8h13v-8M10 20v-5h4v5"/>';
const NAV = [['home', t('الرئيسية')], ['entries', t('الحركات')], ['add', t('إدخال')], ['profit', t('الأرباح')], ['tax', t('الضريبة')], ['invoices', t('فواتير البيع')], ['offers', t('عروض الواتساب')], ['files', t('الملفات')], ['dates', t('المواعيد')], ['fixed', t('المصاريف الثابتة')], ['business', t('الإعدادات')]];
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const WORD = /*raw*/ '<svg class="wm" aria-hidden="true" viewBox="-7.0 -70.0 416.0 104.0"><g transform="translate(-26 0)"><g fill="none" stroke="currentColor" stroke-width="16"><g transform="translate(164 -145) rotate(90)"><path d="M128 0V-25a17 17 0 0 1 34 0V0"/></g></g></g><g transform="translate(-31 0)"><g fill="none" stroke="currentColor" stroke-width="16"><path d="M92 -25V4a22 22 0 0 1 -22 22H54a22 22 0 0 1 -22 -22V-12"/><circle cx="75" cy="-25" r="17"/><circle cx="135" cy="-25" r="17"/><path d="M152 -25V9a17 17 0 0 1 -17 17H115"/></g><circle cx="65" cy="-62" r="7.5" fill="currentColor"/><circle cx="85" cy="-62" r="7.5" fill="currentColor"/></g><g fill="none" stroke="currentColor" stroke-width="16"><path d="M268.500 -25V-3.500a34 34 0 0 1 -68 0V-25" stroke-width="8"/><path d="M267 -8H384a17 17 0 0 0 0 -34H350a17 17 0 0 0 -17 17V-8M304 -8V-34"/></g><circle class="c" cx="234.5" cy="-37" r="9" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M218.5 -37.0L215.5 -37.0" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M220.6 -45.0L216.7 -47.3" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M226.5 -50.9L223.4 -56.2" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M234.5 -53.0L234.5 -60.8" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M242.5 -50.9L247.2 -59.0" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M248.4 -45.0L257.9 -50.5" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M250.5 -37.0L263.1 -37.0" fill="none" stroke="currentColor" stroke-width="5.500"/></svg>';
const WL = '<svg class="lt" aria-hidden="true" viewBox="0 -70 421 109"><g fill="none" stroke="currentColor" stroke-width="16"><path d="M44 -62H21.500a13.500 13.500 0 0 0 0 27H28.500a13.500 13.500 0 0 1 0 27H4"/><path d="M68 -50V-25a17 17 0 0 0 34 0V-50"/><path d="M128 0V-25a17 17 0 0 1 34 0V0"/><path d="M188 0V-62H205a27 27 0 0 1 0 54H188"/><g stroke-width="8"><circle cx="273" cy="-25" r="21"/><circle cx="331" cy="-25" r="21"/></g><path d="M374 -70V0M374 -35H396a17 17 0 0 0 17 -17V-70M396 -35a17 17 0 0 1 17 17V0"/></g><path class="sm" d="M267.7 22Q302 46 336.3 22" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><path d="M261.2 -53.1L258.3 -60.0" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M273.0 -55.5L273.0 -63.0" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M284.8 -53.1L287.7 -60.0" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M319.2 -53.1L316.3 -60.0" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M331.0 -55.5L331.0 -63.0" fill="none" stroke="currentColor" stroke-width="5.500"/><path d="M342.8 -53.1L345.7 -60.0" fill="none" stroke="currentColor" stroke-width="5.500"/></svg>';

const isSet = () => st.view.startsWith('s-');
function chrome() {
  const p = P();
  const lg = p.inv?.profile?.logo; $('shop').innerHTML = `<i class="${lg ? 'pic' : ''}">${lg ? `<img src="${esc(lg)}" alt="">` : esc(p.name[0])}</i><b>${esc(p.name)}</b><span>${st.twin ? t('الحساب التوأم') : esc(p.kind || t('مشروع'))}${t('، تبديل')}</span>`;
  for (const [id, x, k] of [['back', t('رجوع'), 'back'], ['refresh', t('تحديث'), 'refresh'], ['gear', t('الإعدادات'), 'business']]) { const b = $(id); if (!b.firstChild) b.innerHTML = svg(k) + `<span>${x}</span>`; b.setAttribute('aria-label', x); b.title = x; }
  $('back').disabled = st.view === 'home' && depth < 2;
  $('gear').toggleAttribute('aria-current', st.view === 'business' || isSet());
  $('nav').setAttribute('aria-label', t('القائمة'));
  document.body.classList.toggle('twin', st.twin);
  $('nav').innerHTML = NAV.filter(([v]) => !st.twin || !/^(tax|files|invoices|offers|dates)$/.test(v)).map(([v, x]) => `<a href="#${v}" class="${/^(profit|invoices|business)$/.test(v) ? 'grp ' : ''}${v === 'add' ? 'add' : v === 'business' || v === 'files' || v === 'invoices' || v === 'offers' || v === 'dates' || v === 'fixed' && !st.twin ? 'biz' : ''}" ${st.view === v || v === 'add' && st.view === 'doc' || v === 'business' && (isSet() || st.view === 'profile') || v === 'invoices' && st.view.startsWith('inv-') || v === 'offers' && st.view === 'offer' ? 'aria-current="page"' : ''} aria-haspopup="menu" draggable="false">${svg(v)}${x}</a>`).join('');
}
// نصف دائرة مقسّمة إلى قطع لكل زر في القائمة. نقرة ثم اختيار، أو سحب الإصبع إلى القطعة مباشرة. نقرة ثانية على الزر نفسه تفتح الصفحة كما هي
const WI = {
  day: '<rect x="4" y="5.500" width="16" height="14.500" rx="2"/><path d="M4 10h16M8 3.500v4M16 3.500v4"/><circle cx="12" cy="15" r="1.700" fill="currentColor"/>', month: '<rect x="4" y="5.500" width="16" height="14.500" rx="2"/><path d="M4 10h16M8 3.500v4M16 3.500v4M8 13.500h.1M12 13.500h.1M16 13.500h.1M8 17h.1M12 17h.1M16 17h.1"/>',
  quarter: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500V12h8.500A8.500 8.500 0 0 0 12 3.500z" fill="currentColor"/>', prev: '<circle cx="12" cy="12" r="8.500"/><path d="M12 12v8.500A8.500 8.500 0 0 0 20.500 12z" fill="currentColor"/>', year: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M5.300 18.700l2.100-2.100M16.600 7.400l2.100-2.100"/>',
  range: '<path d="M4 5v14M20 5v14M7.500 12h9M10 9l-3 3 3 3M14 9l3 3-3 3"/>', add: '<path d="M12 5v14M5 12h14"/>', tag: '<path d="M4 4h8l8 8-8 8-8-8z"/><circle cx="8.500" cy="8.500" r="1.200"/>', pct: '<path d="M6 18L18 6"/><circle cx="7.500" cy="7.500" r="2.500"/><circle cx="16.500" cy="16.500" r="2.500"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.1M4 12h.1M4 18h.1"/>'
};
// ينتقل إلى الصفحة ثم يكمل بعد رسمها
const goThen = (v, f) => { if (location.hash === '#' + v) { route(); f(); } else { addEventListener('hashchange', f, { once: true }); location.hash = v; } };
const press = q => () => document.querySelector(q)?.click(), per = u => () => { st.unit = u; st.at = today(); }, prof = u => () => { setSpan(u); st.pat = today(); };
const addKind = k => { if (k === 'doc') return go('doc'); if (st.draft.kind !== k || st.draft.id) { if (!reading || reading.err || attach) clearPhoto(); st.draft = blank(k); } go('add'); };
const addX = k => { if (st.x.id) { clearPhoto(); st.x = xblank(k); } else setX(k); go('add'); };
const show = f => () => { st.f = f; st.q = ''; st.show = 60; go('entries'); };
// لكل صفحة: المفتاح، الاسم، الأيقونة، وما يحدث
const FAN = {
  add: () => st.twin ? [['sale', XK.sale, 'profit', () => addX('sale')], ['expense', XK.expense, 'card', () => addX('expense')], ['purchase', XK.purchase, 'projects', () => addX('purchase')], ['income', XK.income, 'fixed', () => addX('income')]]
    : [['sale', t('مبيع'), 'profit', () => addKind('sale')], ['expense', t('مصروف'), 'card', () => addKind('expense')], ['purchase', t('شراء'), 'projects', () => addKind('purchase')], ['doc', t('مستند'), 'doc', () => addKind('doc')]],
  home: () => [['day', t('اليوم'), 'day'], ['month', t('الشهر'), 'month'], ['quarter', t('الربع'), 'quarter'], ['year', t('السنة'), 'year']].map(x => [...x, () => { per(x[0])(); go('home'); }]),
  entries: () => st.twin ? [['all', t('الكل'), 'list', show('all')], ['in', t('الداخل'), 'profit', show('in')], ['out', t('الخارج'), 'card', show('out')], ['mine', t('الإضافية'), 'twin', show('mine')]]
    : [['all', t('الكل'), 'list', show('all')], ['sale', t('مبيعات'), 'profit', show('sale')], ['expense', t('مصاريف'), 'card', show('expense')], ['purchase', t('مشتريات'), 'projects', show('purchase')]],
  profit: () => [['month', t('الشهر'), 'month'], ['quarter', t('الربع'), 'quarter'], ['year', t('السنة'), 'year'], ['range', t('مدة محددة'), 'range']].map(x => [...x, () => { prof(x[0])(); go('profit'); }]),
  tax: () => [['now', t('الربع الحالي'), 'quarter', () => { per('quarter')(); go('tax'); }], ['prev', t('الربع السابق'), 'prev', () => { per('quarter')(); st.at = C.shift('quarter', today(), -1); go('tax'); }], ['month', t('الشهر'), 'month', () => { per('month')(); go('tax'); }], ['year', t('السنة'), 'year', () => { per('year')(); go('tax'); }]],
  invoices: () => [['new', t('فاتورة جديدة'), 'add', () => goThen('invoices', press('[data-i="new:invoice"]'))], ['offer', t('عرض سعر'), 'doc', () => goThen('invoices', press('[data-i="new:offer"]'))], ['cust', t('الزبائن'), 'users', () => go('inv-customers')], ['stock', t('المستودع'), 'projects', () => go('inv-stock')]],
  offers: () => [['offer', t('عرض سعر'), 'tag', () => goThen('offers', press('[data-o="new:offer"]'))], ['sale', t('خصم'), 'pct', () => goThen('offers', press('[data-o="new:sale"]'))], ['new', t('منتج جديد'), 'year', () => goThen('offers', press('[data-o="new:new"]'))], ['info', t('إعلان'), 'doc', () => goThen('offers', press('[data-o="new:info"]'))]],
  files: () => [['up', t('رفع ملفات'), 'add', () => { st.upg = 'auto'; goThen('files', () => $('drop')?.scrollIntoView({ block: 'center' })); }], ['send', t('للمحاسب'), 'share', () => goThen('files', press('[data-send]'))], ['purchase', t('مشتريات'), 'projects', () => { st.fg = 'purchase'; go('files'); }], ['doc', t('مستندات'), 'doc', () => { st.fg = 'doc'; go('files'); }]],
  dates: () => [['contract', t('عقد'), 'doc', () => goThen('dates', press('[data-d="new:contract"]'))], ['bill', t('فاتورة'), 'card', () => goThen('dates', press('[data-d="new:bill"]'))], ['other', t('موعد آخر'), 'day', () => goThen('dates', press('[data-d="new:other"]'))]],
  fixed: () => [['list', t('عرض الكل'), 'list', () => { st.rule = rblank(); go('fixed'); }], ['new', t('إضافة مصروف'), 'add', () => { st.rule = rblank(); goThen('fixed', () => { $('rform').scrollIntoView({ block: 'center' }); $('rwho').focus({ preventScroll: true }); }); }]],
  business: () => [['look', t('المظهر'), 'look', () => go('s-look')], ['projects', t('المشاريع'), 'projects', () => go('s-projects')], ['data', t('النسخ'), 'data', () => go('s-data')], st.twin ? ['about', t('حول'), 'about', () => go('s-about')] : ['profile', t('ملف المتجر'), 'store', () => go('profile')]]
};
let wh = null;
function wheel(btn, key) {
  if (wh) return shut(); const page = btn.hash.slice(1), L4 = FAN[page](), n = L4.length, W = 180 / n, r = btn.getBoundingClientRect(), rtl = document.documentElement.dir === 'rtl', side = innerWidth > 820, R = Math.min(side ? 210 : 196, innerWidth / 2 - 8), r0 = 50, plus = page === 'add';
  // في الهاتف يبقى القوس في وسط الشاشة ليتسع كاملاً، ويخرج من الزر المضغوط
  const bx = r.left + r.width / 2, cx = side ? (rtl ? r.left : r.right) : innerWidth / 2, cy = side ? Math.min(Math.max(r.top + r.height / 2, R + 46), innerHeight - R - 10) : r.top + 17;
  // الزوايا بالدرجات: في الهاتف قوس فوق الزر، وعلى الشاشة الكبيرة قوس نحو الصفحة
  const from = side ? 90 : rtl ? 0 : 180, dir = side ? (rtl ? 1 : -1) : rtl ? 1 : -1, pt = (a, d) => `${(d * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(-d * Math.sin(a * Math.PI / 180)).toFixed(1)}`;
  const sec = (a, b, x, y) => { const f = b > a ? 0 : 1; return `M${pt(a, x)}L${pt(a, y)}A${y} ${y} 0 0 ${f} ${pt(b, y)}L${pt(b, x)}A${x} ${x} 0 0 ${1 - f} ${pt(a, x)}Z`; };
  const words = x => { const i = x.length > 9 ? x.lastIndexOf(' ') : -1; return i < 0 ? `<text y="20">${x}</text>` : `<text y="16">${x.slice(0, i)}</text><text y="33">${x.slice(i + 1)}</text>`; };
  wh = document.createElement('div'); wh.id = 'wheel'; wh.btn = btn; wh.list = L4; wh.setAttribute('role', 'menu'); wh.setAttribute('aria-label', plus ? t('إدخال جديد') : btn.textContent);
  wh.innerHTML = `<svg style="--ox:${side ? 0 : bx - cx}px;left:${cx - R - 14}px;top:${cy - R - 14}px;width:${2 * R + 28}px;height:${2 * R + 28}px" viewBox="${-R - 14} ${-R - 14} ${2 * R + 28} ${2 * R + 28}">${L4.map(([k, name, icon], i) => { const a = from + dir * (i * W + 1.6), b = from + dir * ((i + 1) * W - 1.6), m = (a + b) / 2, [x, y] = pt(m, (r0 + R) / 2 + 6).split(' '), [dx, dy] = pt(m, 9).split(' ');
    return `<g class="sl" role="menuitem" tabindex="0" data-slice="${k}" aria-label="${name}" style="--i:${i};--dx:${dx}px;--dy:${dy}px;--turn:${dir * (i * W + 30)}deg"><path class="base" d="${sec(a, b, r0, R)}"/><path class="crust" d="${sec(a, b, R - 13, R)}"/><g transform="translate(${x} ${y})"><g class="ic" transform="translate(-14 -29) scale(1.17)">${WI[icon] || ICON[icon]}</g>${words(name)}</g></g>`; }).join('')}<g class="hub ${plus ? '' : 'pg'}" data-slice="" ${plus ? '' : `role="menuitem" tabindex="0" aria-label="${t('فتح الصفحة')}"`}><circle r="${plus ? 28 : 32}"/>${plus ? '<path d="M0 -10V10M-10 0H10"/>' : `<g transform="translate(-14 -14) scale(1.17)">${ICON[page]}</g>`}</g></svg>${plus ? '' : `<p class="cap" style="${side ? `left:${rtl ? cx - R : cx}px;width:${R}px` : 'left:0;right:0'};top:${cy - R - 40}px">${btn.textContent}</p>`}`;
  document.body.append(wh); if (key) wh.querySelector('.sl').focus();
}
function shut(k) { if (!wh) return; const w = wh; wh = null; w.classList.add('off'); if (k) w.querySelector(`[data-slice=${k}]`).classList.add('hit'); setTimeout(() => w.remove(), still() ? 0 : 190); }
// اختيار قطعة، أو الدائرة الوسطى التي تفتح الصفحة نفسها
function slice(k) { if (!wh) return; const { btn, list } = wh, page = btn.hash.slice(1); shut(k); if (k) list.find(x => x[0] === k)[3](); else if (page !== 'add') go(page); }
{ let from = null; const at = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('.sl'), mark = x => wh?.querySelectorAll('.sl').forEach(g => g.classList.toggle('on', g === x));
  document.addEventListener('pointerdown', e => { const b = e.target.closest?.('#nav a'); from = b && e.isPrimary && !e.button ? { b, x: e.clientX, y: e.clientY } : null; });
  document.addEventListener('pointermove', e => { if (!from) return; if (!from.on) { if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < 14) return; from.on = true; if (!wh) wheel(from.b); } mark(at(e)); });
  document.addEventListener('pointerup', e => { const f = from; from = null; if (!f?.on) return; const x = at(e); if (x) slice(x.dataset.slice); else mark(null); });
  document.addEventListener('pointercancel', () => { from = null; mark(null); });
  document.addEventListener('keydown', e => { if (!wh) return; const l = [...wh.querySelectorAll('[role=menuitem]')], n = l.length, i = l.indexOf(document.activeElement); if (e.key === 'Escape') { const p = wh.btn.hash; shut(); $('nav').querySelector(`[href="${p}"]`)?.focus(); } else if (/^Arrow|^Tab$/.test(e.key)) { e.preventDefault(); l[(i + (/Right|Up/.test(e.key) || e.shiftKey ? -1 : 1) + n) % n].focus(); } else if ((e.key === 'Enter' || e.key === ' ') && i >= 0) { e.preventDefault(); slice(l[i].dataset.slice); } });
  addEventListener('resize', () => shut());
}
const UN = { day: t('يوم'), month: t('شهر'), quarter: t('ربع'), year: t('سنة') };
function perName(u, d) {
  const y = d.slice(0, 4);
  return u === 'day' ? (d === today() ? t('اليوم') : dfull(d)) : u === 'month' ? `${M[+d.slice(5, 7) - 1]} <bdi>${y}</bdi>` : u === 'quarter' ? `${t('الربع')} ${Math.ceil(+d.slice(5, 7) / 3)} <bdi>${y}</bdi>` : `${t('سنة')} <bdi>${y}</bdi>`;
}
const picker = () => `<div class="seg" role="group" aria-label="${t('الفترة')}">${Object.entries(UN).map(([u, x]) => `<button data-unit="${u}" aria-pressed="${st.unit === u}">${x}</button>`).join('')}</div>
<div class="per"><button data-step="-1" aria-label="${t('الفترة السابقة')}">‹</button><b>${perName(st.unit, st.at)}</b><button data-step="1" aria-label="${t('الفترة التالية')}" ${C.range(st.unit, st.at)[1] >= today() ? 'disabled' : ''}>›</button></div>${isNow() ? '' : `<button class="lnk now" data-go="${st.unit}:${today()}">${t('العودة إلى الفترة الحالية')}</button>`}`;
const isNow = () => C.range(st.unit, st.at)[0] === C.range(st.unit, today())[0];
// ينقل الفترة المعروضة إلى تاريخ الحركة المحفوظة، حتى لا تختفي عن المستخدم
function seek(d) { const [a, b] = C.range(st.unit, st.at); if (d >= a && d <= b) return false; st.at = d; return true; }
const plain = h => h.replace(/<[^>]+>/g, '');
// الفترة فارغة لكن توجد حركات في غيرها: زر يوصل إليها
function elsewhere(l) { const x = l.filter(e => e.date <= today()).sort((a, b) => b.date.localeCompare(a.date))[0]; return x ? `<p class="note">${t('لا توجد حركات في هذه الفترة. آخر حركة محفوظة بتاريخ')} ${dm(x.date)} <bdi>${x.date.slice(0, 4)}</bdi>. <button class="btn alt" data-go="month:${x.date}">${t('عرضها')}</button></p>` : ''; }

const V = {}, TV = {};
const priceIn = v => `${v < 0 ? '−' : ''}${n0.format(Math.floor(Math.abs(v) / 100))}<sup>,${C.pad(Math.abs(v) % 100)} €</sup>`;
const price = v => `<div class="price" data-v="${v}">${priceIn(v)}</div>`;
// الفرق عن الفترة السابقة. الفترة الجارية تُقارن بالجزء نفسه من الفترة السابقة
function delta(now, f, u = st.unit, at = st.at) {
  if (!/month|quarter|year/.test(u)) return ''; const T = today(), [a, b] = C.range(u, at);
  const [pa, pb] = C.range(u, C.shift(u, at, -1)), part = b > T, end = C.addDays(pa, Math.round((C.day(T) - C.day(a)) / 864e5)), was = f(pa, part && end < pb ? end : pb);
  if (was == null) return ''; const d = now - was, name = { month: t('من الشهر السابق'), quarter: t('من الربع السابق'), year: t('من السنة السابقة') }[u];
  return d ? `<p class="delta"><span aria-hidden="true">${d > 0 ? '▲' : '▼'}</span> ${d > 0 ? t('أعلى') : t('أقل')} ${name} ${part ? t('حتى اليوم نفسه') : ''} ${d > 0 ? t('بمقدار') : t('بمقدار')} ${eur(Math.abs(d))}</p>` : '';
}
function bars(chart, ym) {
  const hi = Math.max(1, ...chart.map(c => c.profit)), lo = Math.min(0, ...chart.map(c => c.profit)), span = (hi - lo) * 1.16;
  return `<div class="chart" dir="ltr">${chart.map((c, i) => { const h = Math.abs(c.profit) / span * 100, base = -lo / span * 100, neg = c.profit < 0; return `<button data-month="${c.m}" class="${c.m === ym ? 'now' : ''}" aria-label="${M[+c.m.slice(5) - 1]}: ${nf.format(c.profit / 100)} ${t('يورو')}"><span class="col"><i class="${neg ? 'neg' : ''}" style="--i:${i};height:${h}%;bottom:${neg ? base - h : base}%"></i><em style="bottom:calc(${neg ? base : base + h}% + 3px)">${n0.format(c.profit / 100)}</em></span><span><bdi>${+c.m.slice(5)}</bdi></span></button>`; }).join('')}</div>`;
}
const SUN = `<svg class="sun" viewBox="-60 -60 120 120" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<path d="M0 -24V${i % 2 ? -44 : -54}" transform="rotate(${i * 30})"/>`).join('')}<circle r="15"/></svg>`;
// الطريق من المبيعات إلى الربح. تُغلق القائمة خارجها حتى يضاف إليها
function flowOf(r, noSale) {
  const loss = r.profit < 0 && !noSale, abs = Math.abs(r.profit), max = Math.max(r.sales, r.goods + r.costs, 1), pc = v => Math.max(0, v / max * 100).toFixed(2) + '%';
  return `<dl class="flow"><div><dt>${t('صافي المبيعات دون ضريبة')}</dt><dd>${eur(r.sales)}</dd><span class="track"><i style="width:${pc(r.sales)}"></i></span></div>
<div><dt>${t('تكلفة البضاعة المباعة')}${r.est ? t(' (تقديرية)') : ''}</dt><dd>${eur(-r.goods)}</dd><span class="track"><i class="gap" style="width:${pc(r.sales - r.goods)}"></i><i style="width:${pc(r.goods)}"></i></span></div>
<div><dt>${t('المصاريف')}</dt><dd>${eur(-r.costs)}</dd><span class="track"><i class="gap" style="width:${pc(r.sales - r.goods - r.costs)}"></i><i style="width:${pc(r.costs)}"></i></span></div>
<div><dt><b>${loss ? t('الخسارة') : t('الربح')}</b></dt><dd>${eur(r.profit)}</dd><span class="track"><i class="${loss ? 'r' : 'y'}" style="width:${pc(abs)}"></i></span></div>`;
}
V.home = () => {
  const p = P(), T = today(), [a, b] = C.range(st.unit, st.at), r = C.profit(p, a, b, T), noSale = st.unit === 'day' && !C.pick(p, 'sale', a, b).length, loss = r.profit < 0 && !noSale;
  const title = noSale && r.any ? t('لم تُسجَّل مبيعات هذا اليوم') : !r.any ? t('لا توجد حركات في هذه الفترة') : r.profit === 0 ? t('لا ربح ولا خسارة') : loss ? t('خسارة') : t('ربح');
  const [qa, qb] = C.range('quarter', st.at), q = vat(p, qa, qb);
  const ym = st.at.slice(0, 7), chart = Array.from({ length: 12 }, (_, i) => C.addMonths(ym > T.slice(0, 7) ? T.slice(0, 7) : ym, i - 11)).map(m => ({ m, ...C.profit(p, ...C.range('month', m + '-01'), T) }));
  const missing = []; for (let d = C.addDays(T, -1), i = 0; i < 14; i++, d = C.addDays(d, -1)) if (C.day(d).getDay() && p.entries.some(e => e.kind === 'sale' && e.date < d) && !p.entries.some(e => e.kind === 'sale' && e.date === d)) missing.push(d);
  const last = [...p.entries].filter(e => e.date <= T).sort((x, y) => y.date.localeCompare(x.date)).slice(0, 5);
  const buy = C.pick(p, 'purchase', a, b < T ? b : T);
  return `<div class="top">${picker()}</div>${Off.note()}
${C.pick(p, 'sale', a, b).length + C.pick(p, 'purchase', a, b).length + C.pick(p, 'expense', a, b).length ? '' : elsewhere(p.entries)}
<section class="hero"><div class="tag ${loss ? 'loss' : ''}">${SUN}<h1>${title}</h1>${price(noSale ? 0 : r.profit)}<p>${noSale && r.costs ? `${t('حصة اليوم من المصاريف')} ${eur(r.costs)}. ` : ''}${perName(st.unit, st.at)}${t('،')} ${b > T && a <= T ? t('حتى اليوم، ') : ''}${t('قبل ضريبة الدخل')}</p>${r.any ? delta(r.profit, (x, y) => { const o = C.profit(p, x, y, T); return o.any ? o.profit : null; }) : ''}</div>
${flowOf(r, noSale)}
${buy.length ? `<div class="info"><dt>${t('للعلم: مشتريات هذه الفترة شاملةً الضريبة')} <bdi>(${buy.length})</bdi></dt><dd>${eur(C.sum(buy, C.gross))}</dd></div>` : ''}</dl></section>
${r.est && !C.avgRatio(p) ? `<p class="note">${t('لم تُدخل مشتريات بعد، لذلك لا يشمل هذا الربح تكلفة البضاعة.')}</p>` : r.est ? `<p class="note">${t('تكلفة البضاعة مقدّرة بنسبة')} <bdi>${(C.avgRatio(p) * 100).toFixed(1).replace('.', ',')} %</bdi> ${t('من المبيعات، لأن جرد نهاية الشهر لم يُدخل بعد. أدخله في صفحة الأرباح ليصبح الرقم دقيقاً.')}</p>` : ''}
${missing.length ? `<p class="note">${t('لم يُدخل تقرير الصندوق ليوم')} ${missing.slice(0, 3).map(dfull).join(t('، '))}${missing.length > 3 ? `${t('، وأيام أخرى عددها')} ${missing.length - 3}` : ''}. <button class="btn alt" data-fill="${missing[0]}">${t('إدخاله الآن')}</button></p>` : ''}
<div class="tiles" role="navigation" aria-label="${t('اختصارات')}"><a class="tile broad" href="#offers">${svg('offers')}<span><b>${t('عروض الواتساب')}</b><small>${t('صورة وسعران، والتصميم جاهز للمشاركة')}</small></span></a>${[['invoices', t('فواتير البيع')], ['files', t('الملفات')], ['dates', t('المواعيد')], ['fixed', t('المصاريف الثابتة')]].map(([k, x]) => `<a class="tile" href="#${k}">${svg(k)}<span>${x}</span></a>`).join('')}</div>
${Dt.box()}
<div class="two"><section class="fin"><h2>${q.due < 0 ? t('مستحق لك من مصلحة الضرائب') : t('مستحق عليك لمصلحة الضرائب')}</h2><p class="big">${eur(Math.abs(q.due))}</p><p class="soft">${perName('quarter', st.at)}${qb >= T ? t(' حتى اليوم') : ''}${t('، آخر موعد')} ${dfull(C.dueDate(qb))} <bdi>${C.dueDate(qb).slice(0, 4)}</bdi></p><p style="margin-top:14px"><a class="btn alt" href="#tax">${t('تفاصيل الضريبة')}</a></p></section>
<section class="fin"><h2>${t('آخر الحركات')}</h2>${last.length ? `<ul class="list">${last.map(row).join('')}</ul>` : `<p class="soft">${t('لا توجد حركات بعد. ابدأ بإدخال تقرير الصندوق لهذا اليوم.')}</p>`}</section></div>
<section><h2>${t('الربح والخسارة، حسب الأشهر')}</h2>${bars(chart, ym)}<p class="small soft" style="margin-top:8px">${t('الأرقام تحت الأعمدة هي أرقام الأشهر. اضغط على شهر لعرضه.')}</p></section>`;
};
const row = e => `<li><button class="row" ${e.rule ? `data-rule="${esc(e.rule)}"` : `data-edit="${esc(e.id)}"`}><span><b>${esc(e.kind === 'sale' ? Inv.has(e.id) ? e.who || t('فاتورة بيع') : t('مبيعات الصندوق') : e.who || L(e.cat) || KIND[e.kind])}</b><small>${dm(e.date)}${e.kind === 'expense' && e.cat ? t('، ') + esc(L(e.cat)) : ''}${e.rule ? t('، شهري ثابت') : ''}${e.no ? `${t('،')} <bdi>` + esc(e.no) + '</bdi>' : ''}</small></span><span class="amt">${eur(e.kind === 'sale' ? C.gross(e) : -C.gross(e))}<small>${t('ضريبة')} ${eur(C.tax(e))}</small></span></button></li>`;

V.entries = () => {
  const q = st.q.trim().toLowerCase(), [pa, pb] = C.range(st.unit, st.at), all = P().entries.filter(e => e.date <= today() && (q || e.date >= pa && e.date <= pb) && (st.f === 'all' || e.kind === st.f) && (!q || [e.who, e.no, L(e.cat), e.note, KIND[e.kind], dfull(e.date), back(C.gross(e))].join(' ').toLowerCase().includes(q))).sort((a, b) => b.date.localeCompare(a.date));
  let d = '';
  const TN = { sale: t('مجموع المبيعات'), purchase: t('مجموع المشتريات'), expense: t('مجموع المصاريف') }, kinds = st.f === 'all' ? Object.keys(TN) : [st.f];
  const sums = `<dl class="sums ${kinds.length === 1 ? 'one' : ''}">${kinds.map(k => { const l = all.filter(e => e.kind === k); return `<div data-sum="${k}"><dt>${TN[k]}</dt><dd>${eur(C.sum(l, C.gross))}</dd><small>${t('منها ضريبة')} ${eur(C.sum(l, C.tax))}</small></div>`; }).join('')}</dl>`;
  return `<div class="top"><h1>${t('الحركات')}</h1><div class="acts"><a class="btn alt tofiles" href="#invoices">${svg('invoices')}${t('فواتير البيع')}</a><a class="btn alt tofiles" href="#files">${svg('files')}${t('الملفات')}</a></div></div>
<section class="box"><h2>${t('عرض وتصفية')}</h2><div class="top">${q ? `<p class="soft">${t('يشمل البحث كل الفترات.')}</p>` : picker()}</div>
<div class="filters"><input id="q" type="search" placeholder="${t('ابحث باسم المورّد أو الرقم أو المبلغ')}" aria-label="${t('بحث')}" value="${esc(st.q)}"><div class="seg" role="group" aria-label="${t('النوع')}">${[['all', t('الكل')], ...Object.entries(KIND)].map(([k, x]) => `<button data-f="${k}" aria-pressed="${st.f === k}">${x}</button>`).join('')}</div></div></section>
${sums}
<p class="soft">${t('عدد الحركات:')} <bdi>${all.length}</bdi></p>
<ul class="list">${all.slice(0, st.show).map(e => (e.date !== d ? `<li class="day">${dfull(d = e.date)} <bdi>${e.date.slice(0, 4)}</bdi></li>` : '') + row(e)).join('') || (q ? `<li class="soft">${t('لا توجد نتائج. جرّب كلمة أخرى.')}</li>` : '')}</ul>${all.length || q ? '' : elsewhere(P().entries.filter(e => st.f === 'all' || e.kind === st.f)) || `<p class="soft">${t('لا توجد حركات بعد.')}</p>`}
${all.length > st.show ? `<div><button class="btn alt" data-more>${t('عرض المزيد')}</button></div>` : ''}`;
};

const ADD = { sale: t('إدخال مبيعات'), purchase: t('إدخال مشتريات'), expense: t('إدخال مصروف') };
V.add = () => {
  const d = st.draft, sale = d.kind === 'sale', linked = d.id ? P().files.filter(f => f.entry === d.id) : [], names = [...new Set(P().entries.filter(e => e.kind === d.kind).map(e => e.who).filter(Boolean))];
  const fl = (id, ti, sm) => `<label for="${id}"><span>${ti}<br><small>${sm}</small></span><input id="${id}" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(d[id])}"></label>`;
  return `<div class="top"><h1>${d.id ? t('تعديل حركة') : ADD[d.kind]}</h1>${d.id ? `<button class="btn alt" data-new>${t('إلغاء التعديل')}</button>` : ''}</div>
<div class="two"><form id="form" novalidate>
${d.id ? `<div class="seg full" role="group" aria-label="${t('نوع الحركة')}">${[['sale', t('مبيعات')], ['purchase', t('مشتريات')], ['expense', t('مصروف')]].map(([k, x]) => `<button type="button" data-kind="${k}" aria-pressed="${d.kind === k}">${x}</button>`).join('')}</div>` : ''}
${sale && !d.id ? `<p><a class="btn alt tofiles" href="#invoices">${svg('invoices')}${t('إنشاء فاتورة لزبون')}</a></p>` : ''}${d.msg ? `<p class="note">${esc(d.msg)}</p>` : ''}${d.hint && d.hint !== d.kind ? `<p class="note">${d.hint === 'expense' ? t('تبدو هذه الفاتورة مصروفاً، وليست بضاعة للمتجر.') : t('تبدو هذه الفاتورة تقرير صندوق أو مبيعات.')} <button type="button" class="btn alt" data-kind="${d.hint}">${d.hint === 'expense' ? t('تسجيلها كمصروف') : t('تسجيلها كمبيعات')}</button></p>` : ''}
<fieldset><legend>${sale ? t('معلومات التقرير') : t('معلومات الفاتورة')}</legend><div class="g2"><label for="date">${t('التاريخ')}<input id="date" type="date" value="${d.date}" max="${today()}"></label><label for="no">${sale ? t('رقم Z-Bon') : t('رقم الفاتورة')}<input id="no" dir="auto" autocomplete="off" value="${esc(d.no)}"></label></div>
${sale ? '' : `<label for="who">${d.kind === 'purchase' ? t('المورّد') : t('الجهة المدفوع لها')}<input id="who" dir="auto" list="names" autocomplete="off" value="${esc(d.who)}"></label><datalist id="names">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>`}
${d.kind === 'expense' ? `<label for="cat">${t('نوع المصروف')}${catSel('id="cat"', d.cat)}</label>` : ''}
</fieldset><fieldset><legend>${sale ? t('المبيعات من تقرير الصندوق') : t('مجموع الفاتورة')}${t('، شاملاً الضريبة')}</legend>
<div class="g3">${fl('g7', '<bdi>7 %</bdi>', sale ? t('معظم الأغذية') : t('شامل الضريبة'))}${fl('g19', '<bdi>19 %</bdi>', sale ? t('المشروبات والتبغ') : t('شامل الضريبة'))}${fl('g0', t('دون ضريبة'), sale ? t('إن وُجد') : t('رواتب، تأمين'))}</div>
${sale ? fl('card', t('منها مدفوع بالبطاقة'), t('اختياري، والباقي نقداً')) : ''}
<div class="sumup" id="sumup"></div></fieldset>
${d.kind === 'expense' && !d.id ? `<fieldset><legend>${t('التكرار')}</legend><label class="check" for="monthly"><input id="monthly" type="checkbox" ${d.monthly ? 'checked' : ''}><span>${t('يتكرر كل شهر')}<br><small>${t('تُدخله مرة واحدة، ثم يُحتسب تلقائياً في كل شهر ابتداءً من شهر التاريخ أعلاه. مثل الإيجار والاشتراكات.')}</small></span></label><p><a class="btn alt" href="#fixed">${t('عرض المصاريف الثابتة')}</a></p></fieldset>` : ''}
${!sale && !d.id ? `<fieldset class="later"><legend>${t('الدفع')}</legend><label class="check" for="later"><input id="later" type="checkbox" ${d.later ? 'checked' : ''}><span>${t('لم أدفعها بعد، ذكّرني')}</span></label><label for="due" class="dueat">${t('آخر يوم للدفع')}<input id="due" type="date" value="${esc(d.due)}"></label></fieldset>` : ''}
<p id="err" class="red" role="alert" hidden></p>
<div class="acts"><button class="btn" type="submit">${d.id ? t('حفظ التعديل') : t('حفظ')}</button>${d.id ? `<button class="btn no" type="button" data-del>${t('حذف الحركة')}</button>` : ''}</div></form>
<section class="drop ${d.id ? '' : 'first'}" id="drop"><h2 style="margin:0">${sale ? t('إرفاق تقرير الصندوق أو فاتورة البيع') : t('قراءة الفاتورة تلقائياً')}</h2><p class="soft">${sale ? t('صورة أو PDF. يُقرأ التقرير على جهازك وتُعبّأ الحقول لتراجعها، ثم يُحفظ الملف في مجموعته باسم واضح.') : t('صورة أو PDF أو فاتورة إلكترونية XML. تتم القراءة على جهازك، ويُحفظ الملف مع الحركة في مجموعته باسم واضح. احتفظ بالأصل.')}</p>
<div class="acts"><label class="btn tagb" for="file" tabindex="0" role="button">${sale ? t('اختيار ملف') : t('اختيار فاتورة')}</label><input id="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf,.pdf,.xml">${Store.demo && !sale ? `<button type="button" class="btn alt" data-try>${t('تجربة فاتورة وهمية')}</button>` : ''}</div>
${attach ? `<div class="picked"><span><b dir="auto">${esc(attach.name)}</b><small class="soft">${t('يُحفظ عند حفظ الحركة')}</small></span><button type="button" class="btn alt" data-unattach>${t('إزالة')}</button></div>` : ''}<div id="readst" role="status"></div>${photo ? `<img src="${photo}" alt="${t('الفاتورة المختارة')}">` : ''}${linked.length ? `<h2 style="margin:8px 0 0">${t('الملفات المرفقة')}</h2><ul class="list">${linked.map(f => fileRow(f)).join('')}</ul>` : ''}</section></div>`;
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

// فترة صفحة الأرباح: شهر أو ربع أو سنة أو مدة يحددها المستخدم
const PU = { month: t('الشهر'), quarter: t('الربع'), year: t('السنة'), range: t('مدة محددة') };
const span = () => st.pu === 'range' ? [st.pa, st.pb] : C.range(st.pu, st.pat);
const spanName = () => st.pu === 'range' ? `${dlong(st.pa)} ${t('إلى')} ${dlong(st.pb)}` : perName(st.pu, st.pat);
function setSpan(u) {
  if (u === 'range' && !st.pa) { st.pa = C.addMonths(today().slice(0, 7), -2) + '-01'; st.pb = today(); }
  st.pu = u;
}
const spanBox = () => `<div class="spanbox noprint"><div class="seg" role="group" aria-label="${t('الفترة')}">${Object.entries(PU).map(([u, x]) => `<button data-pu="${u}" aria-pressed="${st.pu === u}">${x}</button>`).join('')}</div>
${st.pu === 'range' ? `<div class="fromto"><label for="pa">${t('من')}<input id="pa" type="date" value="${st.pa}" max="${today()}"></label><label for="pb">${t('إلى')}<input id="pb" type="date" value="${st.pb}" max="${today()}"></label></div>` : `<div class="per"><button data-pstep="-1" aria-label="${t('الفترة السابقة')}">‹</button><b>${perName(st.pu, st.pat)}</b><button data-pstep="1" aria-label="${t('الفترة التالية')}" ${C.range(st.pu, st.pat)[1] >= today() ? 'disabled' : ''}>›</button></div>`}</div>`;
// صفوف الجدول: أسابيع داخل الشهر، وأشهر داخل ما هو أطول منه
function spanRows() {
  const T = today(), [a, b] = span(), end = b < T ? b : T, y2 = a.slice(0, 4) !== end.slice(0, 4), out = [];
  if (st.pu === 'month' || C.addDays(a, 31) > b) { for (let x = a, y; x <= end; x = C.addDays(y, 1)) { y = C.addDays(x, 6); if (y > b || st.pu === 'month' && +x.slice(8) === 29) y = b; out.push({ n: x.slice(5, 7) === y.slice(5, 7) ? `<bdi>${+x.slice(8)}${x === y ? '' : '–' + +y.slice(8)}</bdi> ${M[+x.slice(5, 7) - 1]}` : `${dm(x)} – ${dm(y)}`, a: x, b: y }); } return out; }
  for (let m = a.slice(0, 7), i = 0; m <= end.slice(0, 7); m = C.addMonths(m, 1), i++) {
    const [x, y] = C.range('month', m + '-01'), p = x < a ? a : x, q = y > b ? b : y;
    out.push({ n: p === x && q === y ? `<button class="lnk" data-pmonth="${m}">${M[+m.slice(5) - 1]}${y2 ? ` <bdi>${m.slice(0, 4)}</bdi>` : ''}</button>` : `<bdi>${+p.slice(8)}–${+q.slice(8)}</bdi> ${M[+m.slice(5) - 1]}${y2 ? ` <bdi>${m.slice(0, 4)}</bdi>` : ''}`, a: p, b: q });
    if (st.pu === 'year' && (i % 3 === 2 || m === end.slice(0, 7))) { const [qa, qb] = C.range('quarter', m + '-01'); out.push({ n: t('الربع ') + Math.ceil((i + 1) / 3), a: qa, b: qb, c: 'q' }); }
  }
  return out;
}
const spanTable = (cols, line, whole) => { const l = spanRows(); return l.length < 2 ? '' : `<section class="fin"><h2>${st.pu === 'month' || !l.some(x => /data-pmonth/.test(x.n)) ? t('حسب الأسابيع') : t('حسب الأشهر')}</h2><table class="stack cmp"><thead><tr><th>${t('الفترة')}</th>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${l.map(x => line(x.n, x.a, x.b, x.c)).join('')}</tbody><tfoot>${line(t('المجموع'), ...whole)}</tfoot></table></section>`; };
const shares = (ti, l, none) => { const c = Object.entries(l).filter(x => x[1]).sort((x, y) => y[1] - x[1]), top = c[0]?.[1] || 1; return `<section class="fin"><h2>${ti}</h2>${c.map(([k, v]) => `<div class="hbar"><span>${esc(L(k))}</span><b>${eur(v)}</b><span class="track"><i style="width:${Math.max(0, v / top * 100)}%"></i></span></div>`).join('') || `<p class="soft">${none}</p>`}</section>`; };
const printBox = () => `<p class="noprint"><button class="btn alt" data-print>${t('طباعة أو حفظ بصيغة PDF')}</button></p>`;
// رأس الورقة عند الطباعة: شعار المتجر ومعلوماته من الملف التعريفي
const onPaper = () => { const f = Inv.prof(); return `<div class="ponly paperhead">${f.logo ? `<img src="${esc(f.logo)}" alt="">` : ''}<div><b>${esc(f.name)}${st.twin ? t('، الحساب التوأم') : ''}</b><p>${[f.street, [f.zip, f.city].filter(Boolean).join(' '), f.phone].filter(Boolean).map(esc).join(' · ')}</p><p>${spanName()}</p></div></div>`; };
V.profit = () => {
  const p = P(), T = today(), [a, b] = span(), r = C.profit(p, a, b, T), loss = r.profit < 0;
  const line = (n, x, y, c = '') => { const r = C.profit(p, x, y, T); return `<tr class="${c}"><td>${n}</td><td data-l="${t('المبيعات')}">${eur(r.sales)}</td><td data-l="${t('تكلفة البضاعة')}">${eur(r.goods)}${r.est ? '*' : ''}</td><td data-l="${t('المصاريف')}">${eur(r.costs)}</td><td data-l="${t('الربح')}" class="${r.profit < 0 ? 'red' : ''}">${eur(r.profit)}</td></tr>`; };
  const cats = {}; C.pick(p, 'expense', a, b < T ? b : T).forEach(e => cats[e.cat || OTHER] = (cats[e.cat || OTHER] || 0) + C.net(e));
  const lastFull = T === C.range('month', T)[1] ? T.slice(0, 7) : C.addMonths(T.slice(0, 7), -1), sm = Array.from({ length: 6 }, (_, i) => C.addMonths(lastFull, -i));
  return `${spanBox()}${onPaper()}
<section class="hero slim"><div class="tag ${loss ? 'loss' : ''}">${SUN}<h1>${!r.any ? t('لا توجد حركات في هذه الفترة') : r.profit === 0 ? t('لا ربح ولا خسارة') : loss ? t('خسارة') : t('ربح')}</h1>${price(r.profit)}<p>${spanName()}${t('،')} ${b > T && a <= T ? t('حتى اليوم، ') : ''}${t('قبل ضريبة الدخل')}</p>${r.any ? delta(r.profit, (x, y) => { const o = C.profit(p, x, y, T); return o.any ? o.profit : null; }, st.pu, st.pat) : ''}</div>
${flowOf(r)}</dl></section>
${spanTable([t('المبيعات'), t('تكلفة البضاعة'), t('المصاريف'), t('الربح')], line, [a, b])}
<p class="small soft">${t('جميع المبالغ دون ضريبة المبيعات وقبل ضريبة الدخل. تعني النجمة * أن تكلفة البضاعة تقديرية لعدم اكتمال الجرد.')}</p>
<div class="two">${shares(t('توزيع المصاريف'), cats, t('لا توجد مصاريف في هذه الفترة.'))}
<section class="fin"><h2>${t('الجرد: البضاعة المتبقية في نهاية الشهر')}</h2><p class="small soft" style="margin-bottom:14px">${t('أدخل قيمة البضاعة الموجودة في المتجر بسعر الشراء ودون ضريبة. يكفي تقدير قريب.')}</p><form id="stock">${sm.map(m => `<label for="s-${m}" class="g2"><span>${M[+m.slice(5) - 1]} <bdi>${m.slice(0, 4)}</bdi></span><input id="s-${m}" data-stock="${m}" inputmode="decimal" placeholder="${t('لم يُدخل')}" value="${p.stock[m] == null ? '' : nf.format(p.stock[m] / 100)}"></label>`).join('')}</form></section></div>${printBox()}`;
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
  return `<div class="top"><h1>${t('المصاريف الثابتة')}</h1></div>
<div class="two"><section class="fin"><h2>${t('مجموع المصاريف الثابتة في الشهر:')} ${eur(tot('out'))}</h2>${tw && tot('in') ? `<p class="soft">${t('الدخل الثابت في الشهر:')} ${eur(tot('in'))}</p>` : ''}<p class="soft" style="margin-bottom:8px">${tw ? t('تظهر هنا المبالغ الخاصة بالحساب التوأم. المصاريف الثابتة للمتجر تُدار من الحساب الأساسي وتُحتسب هنا تلقائياً.') : t('تُدخل كل مصروف مرة واحدة، ويُحتسب تلقائياً كل شهر حتى توقفه.')}</p><ul class="list">${on.map(li).join('') || `<li class="soft">${t('لا توجد مصاريف ثابتة بعد.')}</li>`}</ul>${off.length ? `<h2 style="margin-top:24px">${t('متوقفة')}</h2><ul class="list">${off.map(li).join('')}</ul>` : ''}</section>
<section class="fin"><h2>${d.dir === 'in' ? old ? t('تعديل دخل ثابت') : t('إضافة دخل ثابت') : old ? t('تعديل مصروف ثابت') : t('إضافة مصروف ثابت')}</h2><form id="rform" novalidate>
${tw ? `<div class="seg full" style="grid-template-columns:1fr 1fr" role="group" aria-label="${t('النوع')}">${[['out', t('خارج')], ['in', t('داخل')]].map(([k, x]) => `<button type="button" data-rdir="${k}" aria-pressed="${d.dir === k}">${x}</button>`).join('')}</div>` : ''}
<div class="g2"><label for="rwho">${d.dir === 'in' ? t('المصدر') : t('الجهة أو الوصف')}<input id="rwho" dir="auto" autocomplete="off" maxlength="200" value="${esc(d.who)}"></label><label for="rcat">${t('النوع')}${catSel('id="rcat"', d.cat, tw ? d.dir : '')}</label></div>
${tw ? am('g0', t('المبلغ'), t('إجمالي')) : `<div class="g3">${am('g7', '<bdi>7 %</bdi>', t('شامل الضريبة'))}${am('g19', '<bdi>19 %</bdi>', t('شامل الضريبة'))}${am('g0', t('دون ضريبة'), t('رواتب، تأمين'))}</div>`}
<label for="rday">${t('يوم الدفع من الشهر')}<select id="rday">${Array.from({ length: 31 }, (_, i) => `<option ${+d.day === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>
<div class="g2"><label for="rfrom">${old ? t('يسري التعديل من شهر') : t('ابتداءً من شهر')}<select id="rfrom">${opts(d.from)}</select></label><label for="rto">${t('آخر شهر')}<select id="rto">${opts(d.to, t('مستمر'))}</select></label></div>
${old ? `<p class="small soft">${t('الأشهر السابقة لشهر السريان تبقى كما هي. لإيقاف المبلغ اختر آخر شهر له.')}</p>` : ''}
<p id="rerr" class="red" role="alert" hidden></p><div class="acts"><button class="btn">${old ? t('حفظ التعديل') : t('إضافة')}</button>${old ? `<button class="btn alt" type="button" data-rnew>${t('إلغاء')}</button><button class="btn no" type="button" data-rdel>${t('حذف من جميع الأشهر')}</button>` : ''}</div></form></section></div>`;
};
TV.fixed = V.fixed;

// الداخل والخارج في التوأم: أرقام المتجر، ثم ما أضيف هنا
function flowTwin(p, a, b, r) {
  const T = today(), max = Math.max(r.in, r.out, 1), pc = v => Math.max(0, v / max * 100).toFixed(2) + '%', mine = c => C.sum(p.all.filter(e => e.cat === c && e.date >= a && e.date <= b && e.date <= T), e => e.amount), xs = mine(SALES), xg = mine(GOODS);
  const line = (ti, v) => v ? `<div class="small"><dt>${ti}</dt><dd>${eur(v)}</dd></div>` : '';
  return `<dl class="flow"><div><dt><b>${t('الداخل')}</b></dt><dd>${eur(r.in)}</dd><span class="track"><i class="y" style="width:${pc(r.in)}"></i></span></div>${line(t('مبيعات المتجر'), r.sales)}${line(t(SALES), xs)}${line(t('دخل آخر'), r.other - xs)}
<div><dt><b>${t('الخارج')}</b></dt><dd>${eur(r.out)}</dd><span class="track"><i style="width:${pc(r.out)}"></i></span></div>${line(t('مشتريات البضاعة'), r.goods)}${line(t('مشتريات إضافية'), xg)}${line(t('مصاريف المتجر'), r.costs)}${line(t('ضريبة المبيعات'), r.vat)}${line(t('مصاريف إضافية'), r.extra - xg)}</dl>`;
}
TV.home = () => {
  const p = P(), T = today(), [a, b] = C.range(st.unit, st.at), r = C.flow(p, p.all, a, b, T), loss = r.net < 0;
  const ym = st.at.slice(0, 7), chart = Array.from({ length: 12 }, (_, i) => C.addMonths(ym, i - 11)).map(m => ({ m, profit: C.flow(p, p.all, ...C.range('month', m + '-01'), T).net }));
  return `<div class="top">${picker()}</div>
<section class="hero"><div class="tag ${loss ? 'loss' : ''}"><h1>${!r.in && !r.out ? t('لا توجد حركات في هذه الفترة') : r.net === 0 ? t('لا ربح ولا خسارة') : loss ? t('خسارة') : t('ربح')}</h1>${price(r.net)}<p>${t('الداخل ناقص الخارج،')} ${perName(st.unit, st.at)}${b > T && a <= T ? t(' حتى اليوم') : ''}</p>${r.in || r.out ? delta(r.net, (x, y) => { const o = C.flow(p, p.all, x, y, T); return o.in || o.out ? o.net : null; }) : ''}</div>
${flowTwin(p, a, b, r)}</section>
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
const XK = { sale: t('مبيع'), expense: t('مصروف'), purchase: t('شراء'), income: t('دخل آخر') }, XT = { sale: t('إضافة مبيع'), expense: t('إضافة مصروف'), purchase: t('إضافة مشتريات'), income: t('إضافة دخل آخر') };
TV.add = () => {
  const d = st.x;
  return `<div class="top"><h1>${d.id ? t('تعديل حركة إضافية') : XT[d.kind]}</h1></div><div class="two"><form id="xform" novalidate>
<div class="seg full four" role="group" aria-label="${t('النوع')}">${Object.entries(XK).map(([k, x]) => `<button type="button" data-xkind="${k}" aria-pressed="${d.kind === k}">${x}</button>`).join('')}</div>
${d.msg ? `<p class="note">${esc(d.msg)}</p>` : ''}
<label for="xamount">${t('المبلغ الإجمالي')}<input id="xamount" class="bigin" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(d.amount)}"></label>
<div class="${XCAT[d.kind] ? '' : 'g2'}"><label for="xdate">${t('التاريخ')}<input id="xdate" type="date" value="${d.date}" max="${today()}"></label>${XCAT[d.kind] ? '' : `<label for="xcat">${t('النوع')}${catSel('id="xcat"', d.cat, d.dir)}</label>`}</div>
<label for="xwho">${d.kind === 'purchase' ? t('المورّد') : d.dir === 'in' ? t('المصدر') : t('الجهة أو الوصف')}<input id="xwho" dir="auto" autocomplete="off" maxlength="200" value="${esc(d.who)}"></label>
${d.id || XCAT[d.kind] ? '' : `<label class="check" for="xmonthly"><input id="xmonthly" type="checkbox" ${d.monthly ? 'checked' : ''}><span>${t('يتكرر كل شهر')}<br><small>${t('تُدخله مرة واحدة ثم يُحتسب تلقائياً كل شهر')}</small></span></label>`}
<p id="xerr" class="red" role="alert" hidden></p><div class="acts"><button class="btn">${d.id ? t('حفظ التعديل') : t('حفظ')}</button>${d.id ? `<button class="btn alt" type="button" data-xnew>${t('إلغاء')}</button><button class="btn no" type="button" data-xdel>${t('حذف الحركة')}</button>` : ''}</div></form>
<section class="drop ${d.id ? '' : 'first'}" id="drop"><h2 style="margin:0">${t('قراءة المبلغ من صورة')}</h2><p class="soft">${t('صورة أو PDF. يُقرأ المبلغ الإجمالي والتاريخ والاسم على جهازك، وتراجعها قبل الحفظ. الصورة نفسها لا تُحفظ.')}</p>
<div class="acts"><label class="btn tagb" for="file" tabindex="0" role="button">${t('اختيار صورة')}</label><input id="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf,.pdf,.xml">${Store.demo ? `<button type="button" class="btn alt" data-try>${t('تجربة فاتورة وهمية')}</button>` : ''}</div><div id="readst" role="status"></div>${photo ? `<img src="${photo}" alt="${t('الفاتورة المختارة')}">` : ''}
<p class="small soft">${t('ما تضيفه هنا يُجمع مع بيانات المتجر القادمة من الحساب الأساسي، ولا يغيّر شيئاً فيه أو في الضريبة. لا تُدخل هنا ما أدخلته هناك.')} <button type="button" class="lnk" data-main>${t('الانتقال إلى الحساب الأساسي')}</button></p></section></div>`;
};
TV.profit = () => {
  const p = P(), T = today(), [a, b] = span(), r = C.flow(p, p.all, a, b, T), loss = r.net < 0;
  const line = (n, x, y, c = '') => { const r = C.flow(p, p.all, x, y, T); return `<tr class="${c}"><td>${n}</td><td data-l="${t('الداخل')}">${eur(r.in)}</td><td data-l="${t('الخارج')}">${eur(r.out)}</td><td data-l="${t('الناتج')}" class="${r.net < 0 ? 'red' : ''}">${eur(r.net)}</td></tr>`; };
  const cats = {}, put = (c, v) => cats[c] = (cats[c] || 0) + v; if (r.vat > 0) put(t('ضريبة المبيعات'), r.vat);
  for (const e of twinList(p)) if (e.dir === 'out' && e.date >= a && e.date <= b) put(e.cat || OTHER, e.amount);
  return `${spanBox()}${onPaper()}
<section class="hero slim"><div class="tag ${loss ? 'loss' : ''}"><h1>${!r.in && !r.out ? t('لا توجد حركات في هذه الفترة') : r.net === 0 ? t('لا ربح ولا خسارة') : loss ? t('خسارة') : t('ربح')}</h1>${price(r.net)}<p>${t('الداخل ناقص الخارج،')} ${spanName()}${b > T && a <= T ? t(' حتى اليوم') : ''}</p>${r.in || r.out ? delta(r.net, (x, y) => { const o = C.flow(p, p.all, x, y, T); return o.in || o.out ? o.net : null; }, st.pu, st.pat) : ''}</div>
${flowTwin(p, a, b, r)}</section>
${spanTable([t('الداخل'), t('الخارج'), t('الناتج')], line, [a, b])}
${shares(t('توزيع الخارج'), cats, t('لا توجد حركات في هذه الفترة.'))}${printBox()}`;
};

// الإعدادات: قائمة من مجموعات، ولكل مجموعة صفحة
const setRow = (id, icon, title, sub) => `<li><a class="row set" href="#${id}">${svg(icon)}<span><b>${title}</b><small>${sub}</small></span><i class="chev" aria-hidden="true">›</i></a></li>`;
const bkLast = () => bk?.find(x => x.kind === 'auto') || bk?.[0];
const stamp = s => { const d = new Date(s); return `${dm(C.iso(d))}${t('،')} <bdi>${C.pad(d.getHours())}:${C.pad(d.getMinutes())}</bdi>`; };
const LANGS = /*raw*/ { ar: 'العربية', de: 'Deutsch', en: 'English' };
const head = (title, sub = '') => `<div class="top"><h1>${title}</h1>${sub ? `<p class="soft" style="width:100%">${sub}</p>` : ''}</div>`;
const tool = (id, icon, x) => `<a class="tile" href="#${id}">${svg(icon)}<span>${x}</span></a>`;
V.business = () => { const p = P(), tw = st.twin; return `${head(t('الإعدادات'))}
<section class="pcard">${p.inv?.profile?.logo ? `<img src="${esc(p.inv.profile.logo)}" alt="">` : `<i aria-hidden="true">${esc(p.name[0])}</i>`}<span><b>${esc(p.name)}${tw ? t('، الحساب التوأم') : ''}</b><small>${tw ? t('الداخل والخارج بأرقام إجمالية') : esc(p.kind || t('مشروع'))}</small></span><button class="btn alt" data-switch>${t('تبديل')}</button></section>
<section><h2>${t('أدوات العمل')}</h2><div class="tiles all">${[...(tw ? [] : [['invoices', 'invoices', t('فواتير البيع')], ['offers', 'offers', t('عروض الواتساب')], ['files', 'files', t('الملفات')], ['dates', 'dates', t('المواعيد')]]), ['fixed', 'fixed', t('المصاريف الثابتة')], ['s-share', 'share', t('المشاركة من الهاتف')], ...(Store.access.archive ? [['s-space', 'data', t('رفع إلى السيرفر')]] : [])].map(x => tool(...x)).join('')}</div></section>
<div class="two groups"><section><h2>${t('المشروع')}</h2><ul class="list card">
${tw ? '' : setRow('profile', 'store', t('الملف التعريفي للمتجر'), t('الشعار والعنوان والتواصل، لكل الأدوات'))}
${tw ? '' : setRow('card', 'card', t('البطاقة الإلكترونية'), t('رابط ورمز QR لمعلومات متجرك'))}
${setRow('s-projects', 'projects', t('المشاريع'), t('فتح مشروع آخر أو إضافة مشروع جديد'))}
${setRow('s-twin', 'twin', t('الحساب التوأم'), p.twin ? t('مفعّل') : t('غير مفعّل'))}
${Store.admin && !Store.demo ? setRow('s-users', 'users', t('المستخدمون والصلاحيات'), t('من يستطيع فتح هذا المشروع')) : ''}</ul></section>
<section><h2>${t('الحساب والأمان')}</h2><ul class="list card">
${Store.demo ? '' : Store.admin ? setRow('s-accounts', 'users', t('الحسابات والاشتراكات'), t('كل من يستخدم البرنامج، واشتراكاتهم')) : setRow('s-sub', 'card', t('الاشتراك'), subLine(Store.access))}
${Store.demo ? '' : setRow('s-security', 'lock', t('الأمان وتسجيل الدخول'), t('البصمة أو الوجه، كلمة المرور'))}
${setRow('s-data', 'data', t('النسخ الاحتياطي والبيانات'), bk ? (bkLast() ? `${t('آخر نسخة:')} ${stamp(bkLast().at)}` : t('لا توجد نسخ بعد')) : t('نسخ تلقائي كل ليلة، واستعادة'))}</ul></section>
<section><h2>${t('البرنامج')}</h2><ul class="list card">
${setRow('s-look', 'look', t('المظهر واللغة'), t('الألوان، حجم الخط، اللغة، الحركة'))}
${setRow('s-about', 'about', t('حول البرنامج'), t('الإصدار والمطوّر وحقوق الملكية'))}</ul></section></div>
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
<section class="fin"><h2>${t('صور الفواتير والملفات')}</h2><p class="soft" style="margin-bottom:14px">${t('لا تدخل الملفات في هذه النسخ. نزّلها مع جدول Excel من صفحة الملفات، واحفظها عندك.')}</p><a class="btn alt" href="#files">${t('فتح الملفات')}</a></section></div></div>`; };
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
<section class="fin"><h2>${t('الألوان والمظهر')}</h2>${opt('theme', { auto: t('مثل الجهاز'), light: t('فاتح'), dark: t('داكن') })}</section>
<section class="fin"><h2>${t('حجم الخط')}</h2>${opt('size', { s: t('صغير'), m: t('عادي'), l: t('كبير'), xl: t('كبير جداً') })}</section></div>
<div class="stackv"><section class="fin"><h2>${t('لون البرنامج')}</h2><div class="sw" role="group" aria-label="${t('لون البرنامج')}">${Object.entries(ACC).map(([v, x]) => `<button data-pref="accent:${v}" data-accent="${v}" aria-pressed="${Prefs.accent === v}"><i></i>${x}</button>`).join('')}</div></section>
<section class="fin"><h2>${t('الحركة والمؤثرات')}</h2>${opt('motion', { off: t('بدون'), mid: t('متوسط'), max: t('مكثف') })}</section></div></div>`;
// حول البرنامج: الشعار يُرسم كاملاً في أربع ثوانٍ ثم يبدأ من جديد
const OWNER = t('محمود أبو لاحم');
V['s-about'] = () => { const y = Math.max(2026, +today().slice(0, 4)), fact = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`; return `${head(t('حول البرنامج'))}
<div class="two about"><section class="brand"><div class="loop" id="loop" role="img" aria-label="SunDooK">${logoHtml()}</div><small>${t('الإصدار')} <bdi>${SHOWN}</bdi></small></section>
<section class="fin"><h2>${t('المطوّر والمالك')}</h2><dl class="facts">${fact(t('منشئ البرنامج ومطوّره'), OWNER)}${fact(t('مالك البرنامج'), OWNER)}${fact(t('اسم البرنامج'), /*raw*/ '<bdi>صندوق</bdi> / <bdi>SunDooK</bdi>')}${fact(t('الإصدار'), `<bdi>${SHOWN}</bdi>`)}</dl><p class="soft">${t('برنامج حسابات للمتاجر والمشاريع الصغيرة في ألمانيا: المبيعات والمشتريات والمصاريف والأرباح وضريبة المبيعات في مكان واحد.')}</p></section></div>
<section class="fin legal"><h2>${t('حقوق الملكية')}</h2><p><b>© <bdi>${y === 2026 ? y : '2026–' + y}</bdi> ${OWNER}. ${t('جميع الحقوق محفوظة.')}</b></p><p class="soft">${t('اسم البرنامج وشعاره وتصميمه ونصوصه وشيفرته ملك لصاحبه. لا يجوز نسخها أو تعديلها أو نشرها أو بيعها أو استخدامها في برنامج آخر، كلياً أو جزئياً، دون موافقة خطية مسبقة منه.')}</p></section>
<div class="two"><section class="fin legal"><h2>${t('بياناتك ملكك')}</h2><p class="soft">${t('ما تُدخله من أرقام وفواتير يبقى ملكاً لك. كل مشروع معزول عن غيره، ولا إعلانات في البرنامج ولا أدوات تتبّع، ولا تُباع بياناتك لأحد. يمكنك تنزيل نسخة منها في أي وقت.')}</p></section>
<section class="fin legal"><h2>${t('تنبيه')}</h2><p class="soft">${t('يساعدك البرنامج على تنظيم حساباتك، ولا يُغني عن المحاسب الضريبي ولا يُعدّ استشارة ضريبية أو قانونية. راجع الأرقام قبل إرسالها إلى أي جهة، واحتفظ بأصول الفواتير طوال المدة التي يحددها القانون.')}</p></section></div>
<details class="sec"><summary>${t('المكوّنات مفتوحة المصدر')}</summary><p class="soft small">${t('يستخدم البرنامج هذه المكوّنات، وتبقى حقوقها لأصحابها بموجب تراخيصها:')}</p><p class="small" dir="ltr">Tesseract.js, PDF.js (Apache 2.0) · pdf-lib, fontkit, supabase-js, QR Code Generator (MIT) · Alexandria (SIL OFL 1.1)</p></details>`; };
// الملفات: ثلاث مجموعات، والاسم يُبنى من البيانات نفسها
const FG = { purchase: t('فواتير الشراء'), sale: t('تقارير الصندوق وفواتير البيع'), expense: t('فواتير المصاريف'), doc: t('مستندات') }, INV = Object.entries(FG).filter(([k]) => k !== 'doc');
const EXT = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'text/xml': 'xml', 'application/xml': 'xml' }, MIME = { pdf: 'application/pdf', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', xml: 'text/xml' };
const extOf = f => EXT[f.type] || (/\.(pdf|jpe?g|png|webp|xml)$/i.exec(f.name || '')?.[1].toLowerCase().replace('jpeg', 'jpg')) || '';
const MAXF = 20 * 1048576, size = b => `<bdi>${b < 1048576 ? Math.ceil(b / 1024) + ' KB' : (b / 1048576).toFixed(1).replace('.', ',') + ' MB'}</bdi>`;
const metaOf = e => ({ grp: e.kind, date: e.date, who: e.who, no: e.no, cat: e.cat, amount: C.gross(e), entry: e.id });
// الصور الكبيرة تُصغَّر قبل الحفظ وتبقى واضحة للقراءة
async function pack(file) {
  const ext = extOf(file);
  if (/jpg|png|webp/.test(ext) && file.size > 700e3) try {
    const im = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 2400 / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
    const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .84)); if (b && b.size < file.size) return { blob: b, ext: 'jpg' };
  } catch (e) { console.warn(e); }
  return { blob: new Blob([await file.arrayBuffer()], { type: MIME[ext] }), ext };
}
async function addFile(p, file, meta) {
  const { blob, ext } = await pack(file); if (blob.size > MAXF) throw Object.assign(new Error('big'), { code: 'big' });
  const f = { id: uid(), grp: meta.grp, date: meta.date, who: meta.who || '', no: meta.no || '', cat: meta.cat || '', amount: meta.amount || 0, ext, size: blob.size, entry: meta.entry || null };
  await Store.putFile(p.id, f, blob); p.files.push(f); return f;
}
async function setFile(p, f) { await Store.setFile(p.id, f); upsert(p.files, f); }
async function delFile(p, f) { await Store.delFile(p.id, f); p.files = p.files.filter(x => x.id !== f.id); }
const fname = f => Export.fileName(f);
const fileRow = f => `<li><button class="row file" data-file="${esc(f.id)}"><span class="ft" aria-hidden="true">${f.ext}</span><span><b dir="auto">${esc(f.grp === 'doc' ? f.no : f.who || (f.grp === 'sale' ? t('تقرير الصندوق') : L(f.cat) || FG[f.grp]))}</b><small dir="ltr">${esc(fname(f))}</small>${f.up ? `<small class="onsrv">${t('محفوظ على السيرفر')}</small>` : ''}</span><span class="amt">${f.amount ? eur(f.amount) : ''}<small>${dm(f.date)}</small></span></button></li>`;
const inPer = () => { const [a, b] = C.range(st.unit, st.at); return P().files.filter(f => f.grp !== 'doc' && f.date >= a && f.date <= b); };
// أنواع المصاريف: ما يتكرر عند المستخدم أولاً، وما كتبه بنفسه يُضاف إلى القائمة، وآخرها كتابة نوع جديد
const NEW = '__new', catBase = dir => dir ? TCATS[dir] : CATS;
function catUse(dir) {
  const p = P(), n = new Map(), near = C.addDays(today(), -90), l = dir ? [...p.extras.filter(x => x.dir === dir), ...p.rules.filter(m => m.twin && m.dir === dir)] : [...p.raw.filter(e => e.kind === 'expense'), ...p.rules.filter(m => !m.twin)];
  for (const e of l) if (e.cat && !(dir && (e.cat === SALES || e.cat === GOODS))) { const o = n.get(e.cat) || { k: 0, score: 0 }; o.k++; o.score += (e.date || today()) >= near ? 2 : 1; n.set(e.cat, o); } return n;
}
function catSel(attr, v, dir = '') {
  const use = catUse(dir), base = catBase(dir), all = [...new Set([...base, ...use.keys(), ...(v ? [v] : [])])], top = all.filter(c => use.get(c)?.k > 1).sort((a, b) => use.get(b).score - use.get(a).score).slice(0, 5), rest = all.filter(c => !top.includes(c)), o = c => `<option value="${esc(c)}" ${c === v ? 'selected' : ''}>${esc(L(c))}</option>`;
  return `<select ${attr}><option value="">${t('اختر')}</option>${top.length ? `<optgroup label="${t('الأكثر استعمالاً')}">${top.map(o).join('')}</optgroup><optgroup label="${t('بقية الأنواع')}">${rest.map(o).join('')}</optgroup>` : rest.map(o).join('')}<option value="${NEW}">+ ${t('كتابة نوع جديد…')}</option></select>`;
}
// «كتابة نوع جديد» تحوّل القائمة إلى حقل كتابة بالاسم نفسه
function writeCat(sel) {
  const i = document.createElement('input'); for (const a of sel.attributes) i.setAttribute(a.name, a.value); i.maxLength = 60; i.autocomplete = 'off'; i.dir = 'auto'; i.placeholder = t('اكتب النوع، مثل: موقف سيارات'); sel.replaceWith(i); i.focus(); i.dispatchEvent(new Event('input', { bubbles: true }));
}
// ما يطابق نوعاً موجوداً بأي لغة يُحفظ بالاسم الموجود
const canon = (c, dir = '') => { c = String(c || '').trim().replace(/\s+/g, ' ').slice(0, 60); return [...catBase(dir), ...catUse(dir).keys()].find(x => x.toLowerCase() === c.toLowerCase() || L(x).toLowerCase() === c.toLowerCase()) || c; };
// أكثر نوع استُعمل مع هذه الجهة
const catOf = who => { if (!who) return ''; const n = {}; for (const e of P().entries) if (e.kind === 'expense' && e.cat && e.who.toLowerCase() === who.toLowerCase()) n[e.cat] = (n[e.cat] || 0) + 1; return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || ''; };
const upG = x => ({ g: { 7: parse(x.g7), 19: parse(x.g19), 0: parse(x.g0) } });
const upEntry = x => ({ id: x.eid ||= uid(), kind: x.grp, date: x.date, who: x.grp === 'sale' ? '' : x.who.trim(), no: x.no.trim(), cat: x.grp === 'expense' ? canon(x.cat) : '', note: '', fixed: false, card: 0, ...upG(x) });
const upMeta = x => ({ id: x.id, grp: x.grp, date: x.date || today(), who: x.who.trim(), no: x.no.trim(), cat: x.grp === 'expense' ? canon(x.cat) : '', amount: x.grp === 'doc' ? 0 : x.file ? C.gross(upG(x)) || 0 : parse(x.amount) || 0, ext: x.ext });
const upName = x => { const m = upMeta(x), old = P().files.some(f => f.id !== x.id && m.amount && f.amount === m.amount && f.date === m.date && f.no === m.no && f.who === m.who); return `<bdi dir="ltr">${esc(fname(m))}</bdi>${old ? `<br><b class="red">${t('هذا الملف محفوظ سابقاً.')}</b>` : ''}`; };
// a(k) يعطي سمات الحقل: واحدة لقائمة الرفع وأخرى لنافذة التعديل
const fFields = (x, a) => x.grp === 'doc' ? `<label>${t('اسم المستند')}<input ${a('no')} dir="auto" autocomplete="off" maxlength="100" placeholder="${t('مثل: عقد إيجار')}" value="${esc(x.no)}"></label><div class="g2"><label>${t('التاريخ')}<input ${a('date')} type="date" max="${today()}" value="${esc(x.date)}"></label><label>${t('الجهة، إن وُجدت')}<input ${a('who')} dir="auto" autocomplete="off" maxlength="200" value="${esc(x.who)}"></label></div>` : `<div class="g2"><label>${t('التاريخ')}<input ${a('date')} type="date" max="${today()}" value="${esc(x.date)}"></label>${x.file ? '' : `<label>${t('المبلغ')}<input ${a('amount')} inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(x.amount)}"></label>`}</div>
${x.file ? `<div class="g3">${[['g7', '<bdi>7 %</bdi>'], ['g19', '<bdi>19 %</bdi>'], ['g0', t('دون ضريبة')]].map(([k, n]) => `<label>${n}<input ${a(k)} inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(x[k])}"></label>`).join('')}</div><p class="small soft">${t('المبالغ شاملة الضريبة.')}</p>` : ''}
<div class="g2"><label>${x.grp === 'sale' ? t('الزبون، إن وُجد') : x.grp === 'purchase' ? t('المورّد') : t('الجهة المدفوع لها')}<input ${a('who')} dir="auto" autocomplete="off" maxlength="200" value="${esc(x.who)}"></label><label>${x.grp === 'sale' ? t('رقم Z-Bon أو الفاتورة') : t('رقم الفاتورة')}<input ${a('no')} dir="auto" autocomplete="off" maxlength="100" value="${esc(x.no)}"></label></div>
${x.grp === 'expense' ? `<label>${t('نوع المصروف')}${catSel(a('cat'), x.cat)}</label>` : ''}${x.file ? `<label class="check"><input type="checkbox" data-upcount="${x.id}" ${x.count ? 'checked' : ''}><span>${t('إضافتها إلى الحركات')}<br><small>${t('تُحسب في المجموع والأرباح والضريبة.')}</small></span></label>` : ''}`;
const upPick = () => `<div class="acts"><label class="btn" for="ups" tabindex="0" role="button">${t('اختيار ملفات')}</label><input id="ups" type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf,.pdf,.xml"></div>`;
const upList = () => `${st.up.map(x => `<div class="up"><div class="uph"><b dir="auto">${esc(x.file.name)}</b><button class="btn alt" data-updrop="${x.id}">${t('إزالة')}</button></div>${x.wait ? `<p class="soft">${t('جارٍ قراءة الفاتورة…')}</p><div class="skel"></div>` : `${st.view === 'doc' && x.grp === 'doc' ? '' : `<label>${t('المجموعة')}<select data-upgrp="${x.id}">${Object.entries(FG).map(([k, n]) => `<option value="${k}" ${k === x.grp ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`}${fFields(x, k => `data-up="${x.id}:${k}" id="u-${x.id}-${k}"`)}<p class="small nm"><span class="soft">${t('الاسم عند الحفظ:')}</span><br><span id="un-${x.id}">${upName(x)}</span></p>`}</div>`).join('')}
${st.up.length ? `<button class="btn" data-upsave ${st.up.some(x => x.wait) ? 'disabled' : ''}>${t('حفظ الملفات')} <bdi>(${st.up.length})</bdi></button>` : ''}`;
V.files = () => {
  const p = P(), l = [...inPer(), ...p.files.filter(f => f.grp === 'doc')].sort((a, b) => b.date.localeCompare(a.date)), show = st.fg === 'all' ? Object.keys(FG) : [st.fg];
  return `<div class="top"><h1>${t('الملفات والفواتير')}</h1>${picker()}</div>
<section class="send"><div><h2>${t('للمحاسب الضريبي')}</h2><p class="soft">${t('كل ملفات الفترة مفروزة في مجلدات، ومعها جدول Excel بالحركات.')}</p></div><button class="btn tagb" data-send>${t('إرسال للمحاسب الضريبي')}</button></section>
${spaceBox()}<div class="two"><section class="fin"><h2>${t('الملفات المحفوظة')} <bdi>(${l.length})</bdi></h2><div class="chips" role="group" aria-label="${t('المجموعة')}">${[['all', t('الكل')], ...Object.entries(FG)].map(([k, x]) => `<button data-fg="${k}" aria-pressed="${st.fg === k}">${x} <bdi>${k === 'all' ? l.length : l.filter(f => f.grp === k).length}</bdi></button>`).join('')}</div>
${show.map(g => { const x = l.filter(f => f.grp === g); return x.length || st.fg !== 'all' ? `<h3 class="sumh"><span>${FG[g]} <bdi>(${x.length})</bdi></span>${g === 'doc' ? '' : `<span>${t('المجموع')} ${eur(C.sum(x, f => f.amount))}</span>`}</h3><ul class="list">${x.map(fileRow).join('') || `<li class="soft">${g === 'doc' ? t('لا توجد مستندات بعد.') : t('لا توجد ملفات في هذه المجموعة ضمن هذه الفترة.')}</li>`}</ul>` : ''; }).join('') || `<p class="soft" style="margin-top:14px">${t('لا توجد ملفات في هذه الفترة. ارفع أول ملف، أو أرفقه عند إدخال الحركة.')}</p>`}</section>
<section class="drop" id="drop"><h2 style="margin:0">${t('رفع ملفات')}</h2><p class="soft">${t('اختر المجموعة أولاً. يقرأ البرنامج كل ملف على جهازك ويقترح له اسماً، وتراجعه أنت قبل الحفظ.')}</p>
<div class="chips col" role="group" aria-label="${t('المجموعة')}">${[['auto', t('رفع كامل')], ...Object.entries(FG)].map(([k, x]) => `<button data-upg="${k}" aria-pressed="${st.upg === k}">${x}</button>`).join('')}</div>${st.upg === 'auto' ? `<p class="small soft">${t('كل الملفات معاً. يقرأ البرنامج كل ملف ويقترح مجموعته، وتصححها أنت إن لزم.')}</p>` : st.upg === 'doc' ? `<p class="small soft">${t('للعقود والكهرباء والتأمين وكل ما ليس فاتورة. تظهر هنا دائماً مهما كانت الفترة، ولا تُرسل للمحاسب الضريبي.')}</p>` : ''}
${upPick()}
${upList()}</section></div>`;
};
// صفحة المستندات: عقود وأوراق ليست فواتير
V.doc = () => {
  const l = P().files.filter(f => f.grp === 'doc').sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="top"><h1>${t('إضافة مستند')}</h1><p class="soft">${t('عقد أو تأمين أو أي ورقة ليست فاتورة. لا تدخل في الحسابات ولا تُرسل للمحاسب الضريبي.')}</p></div>
<div class="two"><section class="drop" id="drop"><h2 style="margin:0">${t('اختيار المستند')}</h2><p class="soft">${t('صورة أو PDF. اكتب اسماً واضحاً ثم احفظ.')}</p>${upPick()}${upList()}</section>
<section class="fin"><h2>${t('المستندات المحفوظة')} <bdi>(${l.length})</bdi></h2><ul class="list">${l.map(fileRow).join('') || `<li class="soft">${t('لا توجد مستندات بعد.')}</li>`}</ul><p class="soft" style="margin-top:14px">${t('هل هو عقد؟ احفظ آخر يوم لفسخه حتى لا يتجدد دون علمك.')}</p><p><button class="btn alt" data-d="new:contract">${t('إضافة موعد الفسخ')}</button></p></section></div>`;
};
// المساحة والرفع إلى السيرفر بطلب المستخدم
const FULL = 200 * 1048576; let space = null;
const canPush = () => Store.access.archive && Store.access.active;
function spaceBox() {
  if (!Store.access.archive) return ''; const n = P().files.filter(f => !f.up).length, b = space ?? 0, over = b > FULL;
  return `<section class="fin" id="space"><h2>${t('توفير المساحة: رفع الملفات إلى السيرفر')}</h2><div class="two"><div><p class="soft">${t('تُنقل صور الفواتير والمستندات إلى السيرفر وتُحذف من البرنامج. تبقى المبالغ والتواريخ والأرباح والضريبة كما هي، ويمكنك فتح أي ملف متى احتجت إليه.')}</p></div>
<div><p><b>${space == null ? '…' : size(b)}</b> ${t('من')} <bdi>200 MB</bdi></p><div class="meter ${over ? 'over' : ''}"><i style="width:${Math.min(100, b / FULL * 100).toFixed(1)}%"></i></div><div class="acts" style="margin-top:14px"><button class="btn" data-push ${n || b ? '' : 'disabled'}>${t('رفع الملفات إلى السيرفر')}</button><span class="soft">${n ? `${t('ملفات تنتظر الرفع:')} <bdi>${n}</bdi>` : t('كل الملفات مرفوعة.')}</span></div></div></div></section>`;
}
V['s-space'] = () => `${head(t('مساحة الملفات'))}${spaceBox() || `<p class="soft">${t('الرفع إلى السيرفر غير متاح الآن.')}</p>`}`;
async function loadSpace() {
  if (Store.demo || !cur || !Store.access.archive) return; const p = cur; let b; try { b = await Store.space(p.id); } catch (e) { return void why(e); } if (cur !== p) return;
  const was = space; space = b; if (was !== b && /^(files|s-space|home)$/.test(st.view) && !$('dlg').open && !st.up.length) redraw(); askPush();
}
// بعد 200 ميغابايت يُطلب الرفع، مرة في اليوم
function askPush() {
  if (!(space > FULL) || !canPush() || $('dlg').open || busy || !$('intro').hidden || st.view === 'add' && attach) return; const k = 'sandook-space', d = today();
  try { if (localStorage.getItem(k) === d) return; localStorage.setItem(k, d); } catch {}
  ask(t('حان وقت توفير المساحة'), `${t('وصل حجم ملفاتك إلى')} ${size(space)}${t('، والحد المناسب')} <bdi>200 MB</bdi>.<br>${t('ارفعها إلى السيرفر ليبقى في البرنامج مكان لفواتير جديدة ويبقى سريعاً. تُنقل صور الفواتير والمستندات فقط، وتبقى كل الأرقام والحسابات كما هي.')}`, t('رفع الآن'), pushFiles, false, t('لاحقاً'));
}
async function pushFiles() {
  if (busy || !cur) return; const p = cur; let n = 0, r = null, tries = 0;
  $('dlg').innerHTML = `<h2>${t('جارٍ الرفع إلى السيرفر')}</h2><p class="soft">${t('اترك البرنامج مفتوحاً. لا يُحذف أي ملف قبل التأكد من وصوله كاملاً.')}</p><div class="meter"><i id="pbar" style="width:4%"></i></div><p id="pst" role="status">…</p>`; $('dlg').showModal();
  await act(async () => {
    do { r = await Store.cloud('push', { id: p.id }); n += r.moved; const all = n + r.due; if ($('pbar')) { $('pbar').style.width = (all ? n / all * 100 : 100) + '%'; $('pst').innerHTML = `<bdi>${n} / ${all}</bdi>`; } } while (r.due && !r.error && (r.moved || !tries++));
    const d = await Store.load(p.id); if (cur === p) { Object.assign(p, d); mix(p); }
  });
  $('dlg').close(); if (cur !== p) return; if (r) { space = await Store.space(p.id).catch(() => space); render(); toast(r.error ? `${CLE[r.error] || CLE.ms}${n ? ` ${t('رُفع منها:')} ${n}` : ''}` : n ? `${t('رُفعت الملفات إلى السيرفر، وبقيت كل الحسابات. العدد:')} ${n}` : t('لا توجد ملفات تنتظر الرفع.'), null, r.error ? null : OK); }
}
// إعادة الرسم مع بقاء المؤشر في مكانه
function redraw() { const a = document.activeElement, id = a?.id, at = a?.type === 'date' ? null : a?.selectionStart; render(); if (id && $(id)) { $(id).focus(); if (at != null) try { $(id).setSelectionRange(at, at); } catch {} } }
// الرفع الكامل: المجموعة تُقترح من سجل المورّد أولاً، ثم من كلمات الملف نفسه
const sort = (x, r) => r.kind === 'sale' ? 'sale' : P().entries.filter(e => e.kind !== 'sale' && e.who && e.who === r.who).pop()?.kind || r.kind || (r.total || r.g[7] + r.g[19] + r.g[0] ? 'purchase' : 'doc');
let qBusy = false;
async function queue(files, src) {
  const good = files.filter(f => extOf(f) && f.size <= 40 * 1048576); if (good.length < files.length) toast(t('بعض الملفات غير مدعومة. استخدم صورة أو PDF أو XML، حتى 20 ميغابايت.'));
  st.up.push(...good.map(file => ({ id: uid(), file, ext: extOf(file), grp: st.view === 'doc' ? 'doc' : st.upg, date: today(), who: '', no: '', cat: '', g7: '', g19: '', g0: '', count: true, wait: true, src }))); render();
  if (qBusy) return; qBusy = true; const shop = cur?.id;
  for (let x; cur?.id === shop && (x = st.up.find(u => u.wait));) {
    const auto = x.grp === 'auto';
    const doc = x.grp === 'doc'; if (doc) Object.assign(x, { no: x.file.name.replace(/\.\w+$/, '').slice(0, 100), who: '', cat: '', g7: '', g19: '', g0: '' });
    else try { const r = await Reader.read(x.file); if (x.grp === 'doc') continue; if (auto) x.grp = sort(x, r); Object.assign(x, { date: r.date && r.date <= today() ? r.date : x.date, who: x.grp === 'sale' ? '' : r.who, no: r.no, g7: back(r.g[7]), g19: back(r.g[19]), g0: back(r.g[0]) }); if (x.grp === 'doc') Object.assign(x, { no: x.file.name.replace(/\.\w+$/, '').slice(0, 100), g7: '', g19: '', g0: '' }); if (x.grp === 'expense') x.cat = catOf(x.who) || r.cat || ''; } catch (e) { console.warn(e); if (auto) x.grp = 'purchase'; }
    x.wait = false; if (/^(files|doc)$/.test(st.view) && cur?.id === shop) redraw();
  }
  qBusy = false; if (st.up.some(u => u.wait)) queue([]);
}
const badMeta = x => x.grp === 'doc' && !x.no.trim() ? t('اكتب اسم المستند.') : !x.date || x.date > today() ? t('اختر تاريخاً صحيحاً ليس في المستقبل.') : Number.isNaN(x.file ? C.gross(upG(x)) : parse(x.amount || '')) ? t('اكتب المبالغ بهذا الشكل: 1234,56') : x.grp === 'expense' && !x.cat ? t('اختر نوع المصروف.') : x.grp !== 'doc' && x.file && x.count && !C.gross(upG(x)) ? t('اكتب مبلغ الفاتورة، أو أزل خيار إضافتها إلى الحركات.') : '';
function saveUps() {
  const p = P(), bad = st.up.find(badMeta); if (bad) { $(`u-${bad.id}-date`)?.scrollIntoView({ block: 'center' }); return toast(`${esc(bad.file.name)}: ${badMeta(bad)}`); }
  let n = 0, k = 0, last = '';
  act(async () => {
    while (st.up.length) {
      const x = st.up[0], m = upMeta(x); let e = null;
      // الحركة تُحفظ أولاً ثم الملف. إذا كانت محفوظة سابقاً يُربط الملف بها فقط، فلا تُحسب مرتين
      if (x.grp !== 'doc' && x.count) { const n0 = upEntry(x); e = same(n0); if (!e) { await putEntry(p, n0); e = n0; k++; } last = x.date; }
      await addFile(p, x.file, { ...m, entry: e?.id || null }); st.up.shift(); n++; await used(x.src);
    }
  }, () => { const moved = last && seek(last); render(); if (k) fly('purchase'); loadSpace(); toast(`${k ? t('تم حفظ الملفات وإضافتها إلى الحركات. العدد:') : t('تم حفظ الملفات. العدد:')} ${n}${moved ? `${t('،')} ${plain(perName(st.unit, st.at))}` : ''}`, null, k ? seeIt : OK); });
}
let openF = null, blobUrl = '';
const dropUrl = () => { if (blobUrl) URL.revokeObjectURL(blobUrl); blobUrl = ''; };
async function showFile(f) {
  openF = f; dropUrl(); const p = P(), e = f.entry && p.raw.find(x => x.id === f.entry);
  $('dlg').innerHTML = `<h2>${esc((f.grp === 'doc' ? f.no : f.who) || FG[f.grp])}</h2><p class="small nm"><bdi dir="ltr">${esc(fname(f))}</bdi></p><p class="soft">${FG[f.grp]}${t('، ')}${dfull(f.date)}${t('، ')}${size(f.size)}</p><div id="prev"><div class="skel"></div></div><div class="acts"><a class="btn" id="fdown" aria-disabled="true">${t('تنزيل')}</a><button class="btn alt" data-fedit>${t('تعديل')}</button>${e ? `<button class="btn alt" data-edit="${esc(e.id)}">${t('فتح الحركة')}</button>` : ''}<button class="btn no" data-fdel>${t('حذف')}</button><button class="btn alt" data-close>${t('إغلاق')}</button></div>`;
  $('dlg').showModal();
  try {
    const b = await Store.fileBlob(p.id, f); if (openF !== f || !$('prev')) return;
    blobUrl = URL.createObjectURL(new Blob([b], { type: MIME[f.ext] })); const a = $('fdown'); a.href = blobUrl; a.download = fname(f); a.removeAttribute('aria-disabled');
    // ملف XML لا يُفتح داخل المتصفح أبداً، بل يُنزَّل فقط
    $('prev').innerHTML = /pdf|xml/.test(f.ext) ? (f.ext === 'pdf' ? `<a class="btn alt" href="${blobUrl}" target="_blank" rel="noopener">${t('عرض PDF')}</a>` : `<p class="soft">${t('فاتورة إلكترونية. نزّلها لفتحها.')}</p>`) : `<img src="${blobUrl}" alt="${t('صورة الملف')}">`;
  } catch (x) { if ($('prev')) $('prev').innerHTML = `<p class="red">${t('تعذّر فتح الملف.')} ${why(x)}</p>`; }
}
function editFile() { const f = openF; $('dlg').innerHTML = `<h2>${t('تعديل بيانات الملف')}</h2><p class="soft">${t('يتغيّر اسم الملف تلقائياً حسب هذه البيانات.')}</p><form id="fedit" novalidate><label>${t('المجموعة')}<select id="fe-grp">${Object.entries(FG).map(([k, x]) => `<option value="${k}" ${k === f.grp ? 'selected' : ''}>${x}</option>`).join('')}</select></label><div id="fef"></div><p id="ferr" class="red" role="alert" hidden></p><div class="acts"><button class="btn">${t('حفظ التعديل')}</button><button class="btn alt" type="button" data-close>${t('إلغاء')}</button></div></form>`; const draw = v => { $('fef').innerHTML = fFields({ ...f, amount: back(f.amount), ...v }, k => `id="fe-${k}"`); }; draw({}); $('fe-grp').onchange = e => draw({ grp: e.target.value, ...feVals() }); if (!$('dlg').open) $('dlg').showModal(); }
const feVals = () => Object.fromEntries(['date', 'amount', 'who', 'no', 'cat'].filter(k => $('fe-' + k)).map(k => [k, $('fe-' + k).value]));
function submitFile() {
  const p = P(), f = openF, v = { cat: '', ...feVals(), grp: $('fe-grp').value }, bad = badMeta(v); if (bad) { $('ferr').textContent = bad; $('ferr').hidden = false; return; }
  const n = { ...f, ...upMeta({ ...v, id: f.id, ext: f.ext }) }; act(() => setFile(p, n), () => { $('dlg').close(); render(); toast(t('تم الحفظ'), () => setFile(p, f)); });
}
// ملف المحاسب الضريبي
const perCode = () => ({ day: st.at, month: st.at.slice(0, 7), quarter: `${st.at.slice(0, 4)}-Q${Math.ceil(+st.at.slice(5, 7) / 3)}`, year: st.at.slice(0, 4) })[st.unit];
let ready = null;
function askSend() {
  const [a, b] = C.range(st.unit, st.at), n = P().entries.filter(e => e.date >= a && e.date <= b && e.date <= today()).length, l = inPer(), miss = P().raw.filter(e => e.date >= a && e.date <= b && e.kind !== 'sale' && !P().files.some(f => f.entry === e.id)).length; ready = null;
  $('dlg').innerHTML = `<h2>${t('إرسال للمحاسب الضريبي')}</h2><dl class="kv"><div><dt>${t('الفترة')}</dt><dd>${perName(st.unit, st.at)}</dd></div><div><dt>${t('الحركات في جدول Excel')}</dt><dd><bdi>${n}</bdi></dd></div>${INV.map(([k, x]) => `<div><dt>${x}</dt><dd><bdi>${l.filter(f => f.grp === k).length}</bdi></dd></div>`).join('')}</dl>
${miss ? `<p class="note">${t('مشتريات ومصاريف ليس لها ملف مرفق:')} <bdi>${miss}</bdi></p>` : ''}
<form id="advform" novalidate><label for="adv">${t('بريد المحاسب الضريبي')}<small class="soft">${t('اختياري، ويُحفظ لهذا المشروع')}</small><input id="adv" type="email" dir="ltr" autocomplete="off" maxlength="200" value="${esc(P().advisor)}"></label><p class="soft" id="advst" role="status"></p><div class="acts" id="advacts"><button class="btn">${t('تجهيز الملف')}</button><button class="btn alt" type="button" data-close>${t('إلغاء')}</button></div></form>`; $('dlg').showModal();
}
async function prepare() {
  const p = P(), mail = $('adv').value.trim(), [a, b0] = C.range(st.unit, st.at), b = b0 > today() ? today() : b0, l = inPer().sort((x, y) => x.grp.localeCompare(y.grp) || x.date.localeCompare(y.date)), code = perCode();
  if (mail && !/^[^\s@,;?&]+@[^\s@,;?&]+\.[^\s@,;?&]+$/.test(mail)) { $('adv').focus(); return toast(t('عنوان البريد غير صحيح.')); }
  if (busy) return; busy = true; working(true); $('advacts').querySelector('.btn').disabled = true;
  try {
    if (mail !== p.advisor && Store.access.active) { await Store.setAdvisor(p.id, mail); p.advisor = mail; const s = shops.find(x => x.id === p.id); if (s) s.advisor = mail; }
    const nm = Export.names(l), shop = Export.clean(p.name.replace(/[^\p{Script=Latin}\p{N} .-]/gu, ''), 40) || 'Projekt', root = `SunDooK_${shop}_${code}`, parts = []; let i = 0;
    const next = async () => { for (let f; (f = l[i++]);) { const d = new Uint8Array(await (await Store.fileBlob(p.id, f)).arrayBuffer()); parts.push({ name: `${root}/${Export.G[f.grp][0]}/${nm.get(f.id)}`, data: d }); if ($('advst')) $('advst').innerHTML = `${t('جارٍ جمع الملفات…')} <bdi>${parts.length} / ${l.length}</bdi>`; } };
    await Promise.all([next(), next(), next(), next()]);
    parts.sort((x, y) => x.name < y.name ? -1 : 1);
    const book = Export.book(p, a, b, code, l, nm); parts.unshift({ name: `${root}/Buchhaltung_${shop}_${code}.xlsx`, data: new Uint8Array(await book.arrayBuffer()) });
    const file = new File([Export.zip(parts)], root + '.zip', { type: 'application/zip' }); ready = { file, mail, name: p.name, code };
    busy = false; working(false); if (!$('advst') || cur !== p) return;
    const can = !!navigator.canShare?.({ files: [file] }); ready.can = can;
    $('advst').innerHTML = `<b>${t('الملف جاهز')}</b>${t('، ')}<bdi dir="ltr">${esc(file.name)}</bdi> (${size(file.size)})<br>${can ? t('اضغط إرسال ثم اختر البريد، فيُرفق الملف تلقائياً.') : t('هذا المتصفح لا يرفق الملف وحده: يُنزَّل الملف ويُفتح بريد جاهز، فأضف إليه الملف المنزَّل.')}${file.size > 20 * 1048576 ? `<br><b class="red">${t('الملف كبير وقد يرفضه البريد. اختر فترة أقصر، مثل شهر واحد.')}</b>` : ''}`;
    $('advacts').innerHTML = `<button class="btn tagb" type="button" data-share>${t('إرسال')}</button><button class="btn alt" type="button" data-zipdown>${t('تنزيل فقط')}</button><button class="btn alt" type="button" data-close>${t('إغلاق')}</button>`; $('advacts').firstChild.focus();
  } catch (e) { busy = false; working(false); if ($('advst')) { $('advst').innerHTML = `<span class="red">${t('تعذّر تجهيز الملف.')} ${why(e)}</span>`; $('advacts').querySelector('.btn').disabled = false; } }
}
const mailText = () => [`Buchhaltung ${ready.name} ${ready.code}`, `Guten Tag,\n\nanbei erhalten Sie die Buchhaltung für ${ready.name}, Zeitraum ${ready.code}: eine Excel-Datei mit allen Buchungen und die Belege, nach Gruppen sortiert.\n\nMit freundlichen Grüßen`];
async function share() {
  const [title, text] = mailText();
  if (ready.can) { try { if (ready.mail) navigator.clipboard?.writeText(ready.mail).catch(() => {}); await navigator.share({ files: [ready.file], title, text }); $('dlg').close(); toast(t('سُلّم الملف إلى تطبيق الإرسال'), null, OK); } catch (e) { if (e.name !== 'AbortError') { ready.can = false; share(); } } return; }
  download(ready.file.name, ready.file, 'application/zip'); location.href = `mailto:${encodeURIComponent(ready.mail).replace('%40', '@')}?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text)}`;
}
// الاشتراكات
const PLAN = { week: [t('أسبوعي'), 400, t('كل أسبوع')], month: [t('شهري'), 1200, t('كل شهر')], year: [t('سنوي'), 12000, ''], free: [t('مجاني'), 0, ''] };
const dlong = s => `${dm(s)} <bdi>${s.slice(0, 4)}</bdi>`;
const subLine = a => !a.plan ? t('الاشتراك غير مفعّل') : a.plan === 'free' && !a.until ? t('مجاني، بلا نهاية') : a.active ? `${PLAN[a.plan][0]}${t('، صالح حتى')} ${dlong(a.until)}` : `${t('انتهى في')} ${dlong(a.until)}`;
const daysLeft = a => Math.round((C.day(a.until) - C.day(today())) / 864e5);
function notice() {
  if (Store.demo) return ''; const a = Store.access;
  const sp = space > FULL && canPush() && !/^(files|s-space)$/.test(st.view) ? `<div class="bar2"><span>${t('تجاوزت ملفاتك 200 ميغابايت. ارفعها إلى السيرفر لتوفير المساحة، وتبقى كل الحسابات كما هي.')}</span><button class="btn alt" data-push>${t('رفع الآن')}</button></div>` : '';
  const bad = st.view !== 's-accounts' && Store.access.admin && (Store.access.cloud_error ? t('توقف رفع الملفات إلى السيرفر.') : Store.access.full ? t('امتلأ أكثر من 70% من مساحة الملفات.') : '');
  if (bad && !as) return `<div class="bar2 stop"><span>${bad}</span><a class="btn alt" href="#s-accounts">${t('التفاصيل')}</a></div>`;
  if (Store.admin && st.view !== 's-accounts' && !as && (abo().asks || abo().error)) return `<div class="bar2"><span>${abo().error ? ABE[abo().error] || ABE.pp : t('زبون يطلب ملفات مشروعه.')}</span><a class="btn alt" href="#s-accounts">${t('التفاصيل')}</a></div>`;
  if (Store.admin) return sp + (as ? `<div class="bar2"><span>${t('أنت داخل حساب')} <bdi>${esc(as)}</bdi></span><button class="btn alt" data-leaveas>${t('العودة إلى الحسابات')}</button></div>` : '');
  if (st.view === 's-sub' || !a.until || running() && !abo().sub.failed || daysLeft(a) > 3) return sp;
  return `<div class="bar2"><span>${t('ينتهي اشتراكك في')} ${dlong(a.until)}</span><a class="btn alt" href="#s-sub">${t('تجديد الاشتراك')}</a></div>`;
}
const priceList = () => `<ul class="list plans">${['week', 'month', 'year'].map(k => `<li><span><b>${PLAN[k][0]}</b>${PLAN[k][2] && `<small>${PLAN[k][2]}</small>`}</span><span class="amt">${eur(PLAN[k][1])}</span></li>`).join('')}</ul>`;
// رابط PayPal.Me للدفع مرة واحدة: يُضاف إليه المبلغ. أما الاشتراك التلقائي فينشئه الخادم، والموافقة في صفحة PayPal
const once = k => { const l = pay || ''; return /^https:\/\/(www\.)?paypal\.(me|com\/paypalme)\//.test(l) ? `${l.replace(/[?#].*$/, '').replace(/(\/[^/]+)\/[\d.,]+[A-Z]*\/?$/, '$1').replace(/\/$/, '')}/${PLAN[k][1] / 100}EUR` : l; };
const abo = () => Store.access.abo || {}, running = () => /^(ACTIVE|APPROVED)$/.test(abo().sub?.status);
const payRow = k => `<li><span><b>${PLAN[k][0]}</b><small>${eur(PLAN[k][1])}${PLAN[k][2] ? t('، ') + PLAN[k][2] : ''}</small></span><span class="acts">${abo().auto ? `<button class="btn tagb" data-abo="${k}">${t('اشتراك تلقائي')}</button>` : ''}${once(k) ? `<a class="btn ${abo().auto ? 'alt' : 'tagb'}" href="${esc(once(k))}" target="_blank" rel="noopener noreferrer">${t('دفع لمرة واحدة')}</a>` : ''}</span></li>`;
const plansBox = () => {
  const auto = abo().auto; if (Store.access.plan === 'free' && !Store.access.until && Store.access.active) return priceList();
  return `${auto || pay ? `<ul class="list plans">${['week', 'month', 'year'].map(payRow).join('')}</ul>` : priceList()}<div class="small soft" style="margin-top:12px">${auto ? `<p>${t('توافق مرة واحدة في صفحة PayPal، ثم يُقتطع المبلغ تلقائياً في كل مدة حتى توقفه أنت. الإيقاف ممكن في أي وقت من هنا أو من حسابك في PayPal.')}${Store.access.active && Store.access.until ? ` ${t('لا تخسر من مدتك الحالية شيئاً: يبدأ الاقتطاع بعد انتهائها.')}` : ''}</p>` : ''}${pay ? `<p>${t('الدفع لمرة واحدة يفعّله المدير بعد وصول المبلغ.')}</p>` : ''}${auto || pay ? '' : `<p>${t('للاشتراك أو التجديد تواصل مع المدير.')}</p>`}</div>`;
};
const autoLine = () => { const x = abo().sub; if (!x) return ''; const next = x.next ? dlong(C.iso(new Date(x.next))) : ''; return x.status === 'SUSPENDED' ? `<p class="note">${t('أوقف PayPal الاقتطاع لأن الدفع لم ينجح. اشترك من جديد لتكمل.')}</p>` : `<p class="soft">${x.failed ? `<b class="red">${t('لم تنجح آخر عملية اقتطاع. راجع حسابك في PayPal.')}</b>` : `${t('اشتراك تلقائي')}${t('، ')}${PLAN[x.plan][0]}${t('، ')}${eur(PLAN[x.plan][1])}.${next ? ` ${t('الاقتطاع القادم:')} ${next}` : ''}`}</p><button class="btn no" data-abostop>${t('إيقاف الاشتراك التلقائي')}</button>`; };
V['s-sub'] = () => Store.demo || Store.admin ? V.business() : `${head(t('الاشتراك'), `<bdi>${esc(Store.email)}</bdi>`)}
<div class="two"><section class="fin"><h2>${t('اشتراكك الآن')}</h2><p class="subnow">${subLine(Store.access)}</p><div class="stackv s12">${autoLine()}<p class="soft">${t('عند انتهاء الاشتراك يتوقف البرنامج ولا يُحذف شيء. يبقى لك تنزيل بياناتك وطلب ملفاتك.')}</p></div></section>
${running() ? '' : `<section class="fin"><h2>${t('الأنواع والأسعار')}</h2>${plansBox()}</section>`}</div>`;
async function startAbo(k) { let r; await act(async () => { r = await Store.paypal('start', { plan: k }); }); if (/^https:\/\/www\.paypal\.com\//.test(r?.url || '')) location.href = r.url; }
const stopAbo = () => ask(t('إيقاف الاشتراك التلقائي؟'), t('لن يُقتطع أي مبلغ بعد الآن. يبقى حسابك مفتوحاً حتى آخر المدة التي دفعتها.'), t('إيقاف الاشتراك التلقائي'), () => act(async () => { await Store.paypal('cancel'); await Store.sync(); }, () => { render(); toast(t('أُوقف الاشتراك التلقائي'), null, OK); }), true);
// بعد العودة من PayPal قد تمر ثوانٍ حتى يظهر الدفع
async function backFrom(x) {
  if (x !== 'ok') return toast(t('لم يكتمل الاشتراك، ولم يُقتطع شيء.'));
  for (let i = 0; i < 6 && signedIn; i++) { try { await Store.paypal('check'); await Store.sync(); } catch (e) { why(e); } if (running() && Store.access.active) { await reopen(); return toast(t('تم تفعيل اشتراكك. شكراً لك.'), null, OK); } await new Promise(ok => setTimeout(ok, 3000)); }
  if (signedIn) { render(); toast(t('لم يصل تأكيد PayPal بعد. يُفتح حسابك وحده فور وصوله.')); }
}
// الحساب المقفول: لا يظهر من البرنامج إلا التجديد وتنزيل البيانات وطلب الملفات. والخادم يرفض الكتابة وفتح الملفات أيضاً
const locked = () => signedIn && !Store.demo && !Store.admin && !Store.access.active;
let lk = {};
const reopen = async () => { lk = {}; if (!shops.length) shops = await Store.shops(); await openShop(cur?.id); };
const lockPage = () => { const a = Store.access, x = abo(), yr = p => [...new Set(p.files.map(f => f.date.slice(0, 4)))].sort().reverse(); return `<div class="locked"><header><h1>${a.plan ? t('انتهى اشتراكك') : t('اشتراكك غير مفعّل')}</h1><p class="soft">${a.until ? `${subLine(a)}. ` : ''}${t('بياناتك محفوظة كما هي، ويعود كل شيء فور التجديد.')}</p></header>
<section class="fin"><h2>${t('تجديد الاشتراك')}</h2>${running() ? `${autoLine()}<p class="soft" style="margin-top:12px">${t('بانتظار تأكيد الدفع من PayPal.')}</p>` : `${abo().sub ? autoLine().replace(/<button.*$/, '') : ''}${plansBox()}`}<div class="acts" style="margin-top:14px"><button class="btn alt" data-recheck>${t('دفعت؟ تحقق الآن')}</button></div></section>
${shops.length ? `<section class="fin"><h2>${t('بياناتك')}</h2><ul class="list">${shops.map(s => `<li><span><b>${esc(s.name)}</b><small>${t('كل الحركات والفواتير والزبائن في ملف Excel')}</small></span><button class="btn alt" data-xall="${esc(s.id)}">${t('تنزيل Excel')}</button></li>`).join('')}</ul></section>
<section class="fin"><h2>${t('ملفات المشروع')}</h2>${x.files ? `<p class="soft">${t('ملفاتك جاهزة للتنزيل حتى')} ${dlong(x.files)}.</p><ul class="list">${shops.map(s => lk[s.id] ? yr(lk[s.id]).map(y => `<li><span><b>${esc(s.name)} <bdi>${y}</bdi></b><small>${t('عدد الملفات:')} <bdi>${lk[s.id].files.filter(f => f.date.startsWith(y)).length}</bdi></small></span><button class="btn" data-zall="${esc(s.id)}:${y}">${t('تنزيل')}</button></li>`).join('') : '<li><div class="skel"></div></li>').join('') || ''}</ul>` : x.asked ? `<p class="note">${t('وصل طلبك إلى خدمة العملاء. عند الموافقة تظهر الملفات هنا للتنزيل.')}</p>` : `<p class="soft" style="margin-bottom:14px">${t('صور الفواتير والمستندات ترسلها لك خدمة العملاء. اطلبها، وتظهر هنا للتنزيل بعد الموافقة.')}</p><button class="btn alt" data-askfiles>${t('طلب الملفات من خدمة العملاء')}</button>`}</section>` : ''}
<div class="acts between"><span class="soft"><bdi>${esc(Store.email)}</bdi></span><button class="btn alt" data-out>${t('تسجيل الخروج')}</button></div></div>`; };
const whole = async id => lk[id] ||= mix({ ...shops.find(s => s.id === id), ...await Store.load(id) });
async function loadLock() { try { pay = await Store.payLink(); if (locked()) render(); if (!abo().files) return; for (const s of shops) await whole(s.id); if (locked()) render(); } catch (e) { why(e); } }
const slug = p => Export.clean(p.name.replace(/[^\p{Script=Latin}\p{N} .-]/gu, ''), 40) || 'Projekt';
const allBook = p => { const l = p.files.filter(f => f.grp !== 'doc'), ds = [...p.entries, ...p.extras].map(e => e.date).sort(); return Export.all(p, ds[0] || today(), today(), l, Export.names(l)); };
const saveAll = id => act(async () => { const p = await whole(id); download(`SunDooK_${slug(p)}_${today()}.xlsx`, allBook(p), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); }, () => toast(t('تم تنزيل ملف Excel'), null, OK));
const saveZip = (id, y) => act(async () => {
  const p = await whole(id), l = p.files.filter(f => f.date.startsWith(y)), nm = Export.names(l), root = `SunDooK_${slug(p)}_${y}`, parts = []; let i = 0;
  const next = async () => { for (let f; (f = l[i++]);) { const d = new Uint8Array(await (await Store.fileBlob(p.id, f)).arrayBuffer()); parts.push({ name: `${root}/${f.grp === 'doc' ? '4_Dokumente' : Export.G[f.grp][0]}/${nm.get(f.id)}`, data: d }); toast(`${t('جارٍ جمع الملفات…')} ${parts.length} / ${l.length}`); } };
  await Promise.all([next(), next(), next(), next()]); parts.sort((a, b) => a.name < b.name ? -1 : 1); download(root + '.zip', Export.zip(parts), 'application/zip');
}, () => toast(t('تم تنزيل الملفات'), null, OK));
let ckAt = 0;
async function recheck(loud) {
  if (Store.demo || Store.admin || !signedIn || busy || !loud && Date.now() - ckAt < 20e3) return; ckAt = Date.now(); const was = locked();
  try { if (was && abo().auto) await Store.paypal('check').catch(why); await Store.sync(); } catch (e) { if (loud) toast(why(e)); return; }
  lk = {};
  if (was && !locked()) { await reopen(); return toast(t('تم تفعيل اشتراكك. شكراً لك.'), null, OK); }
  if (was !== locked()) { $('dlg').close(); render(1); loadLock(); } else if (was) { render(); loadLock(); if (loud) toast(t('لم يصل دفع جديد بعد.')); }
}
V['s-accounts'] = () => Store.demo || !Store.admin ? V.business() : `${head(t('الحسابات والاشتراكات'), t('كل من يستخدم البرنامج. اضغط على حساب لفتح مشاريعه أو إدارة اشتراكه.'))}
${plans?.asks.length ? `<section class="fin asks"><h2>${t('طلبات الملفات')}</h2><ul class="list">${plans.asks.map(x => `<li><span><b dir="ltr">${esc(x.email)}</b><small>${x.until ? `${t('متاحة للتنزيل حتى')} ${dlong(x.until)}` : `${t('طلب بتاريخ')} ${stamp(x.at)}`}</small></span><span class="acts">${x.until ? '' : `<button class="btn" data-files="${esc(x.user)}:1">${t('السماح بالتنزيل')}</button>`}<button class="btn alt" data-files="${esc(x.user)}:0">${x.until ? t('إغلاق') : t('رفض')}</button></span></li>`).join('')}</ul></section>` : ''}<div class="two"><section class="fin"><h2>${t('الحسابات')}${adm ? ` <bdi>(${adm.accounts.length})</bdi>` : ''}</h2>${adm ? `<ul class="list">${adm.accounts.map(a => `<li><button class="row" data-acc="${esc(a.id)}"><span><b dir="ltr">${esc(a.email)}</b><small>${a.shops.map(s => esc(s.name)).join(t('، ')) || t('لا توجد مشاريع')}</small></span><span class="amt"><span class="pill ${a.active ? '' : 'off'}">${a.active ? PLAN[a.plan][0] : a.plan ? t('منتهٍ') : t('غير مفعّل')}</span><small>${a.until ? dlong(a.until) : ''}</small></span></button></li>`).join('') || `<li class="soft">${t('لا توجد حسابات أخرى بعد.')}</li>`}</ul>${adm.free.length ? `<h2 style="margin-top:28px">${t('مشاريع بلا مستخدم')}</h2><ul class="list">${adm.free.map(s => `<li><button class="row" data-shop="${esc(s.id)}"><span><b>${esc(s.name)}</b></span><span class="amt">${t('فتح')}</span></button></li>`).join('')}</ul>` : ''}` : '<div class="skel"></div><div class="skel"></div>'}</section>
<div class="stackv"><section class="fin"><h2>${t('الأنواع والأسعار')}</h2>${priceList()}</section>
${ppBox()}
<section class="fin"><h2>${t('الدفع لمرة واحدة')}</h2><form id="payform" novalidate><label for="plink"><span>PayPal.Me<br><small>${t('يضيف البرنامج المبلغ إلى الرابط حسب النوع. اترك الحقل فارغاً لإخفائه.')}</small></span><input id="plink" type="url" dir="ltr" autocomplete="off" maxlength="300" placeholder="https://paypal.me/…" value="${esc(pay || '')}"></label><div><button class="btn">${t('حفظ')}</button></div></form></section>
<section class="fin"><h2>${t('مساحة الملفات')}</h2>${adm ? `<p>${size(adm.bytes)} ${t('من أصل')} <bdi>1 GB</bdi></p><div class="meter"><i style="width:${Math.min(100, adm.bytes / 1073741824 * 100).toFixed(1)}%"></i></div><p class="small soft" style="margin-top:8px">${t('لكل الحسابات معاً، وبحد أقصى 400 MB لكل مشروع.')}</p>` : '<div class="skel"></div>'}</section>
${cloudBox()}</div></div>`;
// ربط حساب PayPal التجاري. الرقم السري يُرسل إلى الخادم مرة واحدة ويُحفظ مشفّراً، ولا يعود إلى المتصفح
let ppS, plans;
const ABE = { keys: t('لم يقبل PayPal البيانات. انسخ Client ID و Secret من جديد، ومن قسم Live.'), perm: t('تطبيق PayPal لا يسمح بالاشتراكات. تأكد أن الحساب تجاري (Business) وأن خيار Subscriptions مفعّل.'), subs: t('يوجد مشتركون يُقتطع منهم الآن. أوقف اشتراكاتهم أولاً.'), off: t('الاشتراك التلقائي غير متاح الآن. تواصل مع المدير.'), busy: t('لديك اشتراك تلقائي قائم.'), free: t('حسابك مجاني بلا نهاية، ولا يحتاج إلى دفع.'), many: t('محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.'), mismatch: t('اشتراك في PayPal لا يطابق الحساب. راجعه في PayPal.'), pp: t('لم يستجب PayPal. حاول بعد قليل.') };
function ppBox() {
  const h = x => `<section class="fin" id="ppbox"><h2>${t('الاشتراك التلقائي عبر PayPal')}</h2>${x}</section>`; if (ppS === undefined) return h('<div class="skel"></div>'); if (!ppS) return h(`<p class="red">${t('تعذّر التحميل')}</p>`);
  const e = ppS.error ? `<p class="note" style="margin-bottom:14px">${ABE[ppS.error] || ABE.pp}</p>` : '';
  const form = `<ol class="steps"><li>${t('تحتاج إلى حساب PayPal تجاري (Business).')}</li><li>${t('افتح صفحة المطورين، وادخل بحسابك، واختر Live ثم Apps & Credentials.')}<br><a class="btn alt" style="margin-top:8px" href="https://developer.paypal.com/dashboard/" target="_blank" rel="noopener noreferrer">${t('فتح صفحة PayPal')}</a></li><li>${t('افتح التطبيق أو أنشئ واحداً، وانسخ Client ID و Secret إلى هنا.')}</li></ol><form id="ppform" novalidate><label for="ppid">Client ID<input id="ppid" dir="ltr" autocomplete="off" spellcheck="false" maxlength="120" value="${esc(ppS.client || '')}"></label><label for="ppsec">Secret<input id="ppsec" type="password" dir="ltr" autocomplete="new-password" maxlength="120"></label><p class="small soft">${t('يُحفظ الرقم السري مشفّراً في الخادم، ولا يظهر لأحد بعد ذلك.')}</p><div><button class="btn">${t('ربط PayPal')}</button></div></form>`;
  return h(e + (ppS.linked ? `<p class="soft" style="margin-bottom:12px">${t('يعمل. يتأكد البرنامج من كل دفعة بنفسه، ويقفل الحساب إذا توقف الدفع أكثر من ثلاثة أيام.')}</p><dl class="kv"><div><dt>${t('اشتراكات تلقائية قائمة')}</dt><dd><bdi>${ppS.active}</bdi></dd></div>${ppS.run ? `<div><dt>${t('آخر فحص')}</dt><dd>${stamp(ppS.run)}</dd></div>` : ''}</dl><div class="acts" style="margin-top:14px"><button class="btn" data-pprun>${t('فحص الآن')}</button><button class="btn no" data-ppoff>${t('فصل')}</button></div>${ppS.error === 'keys' ? form : ''}` : `<p class="soft" style="margin-bottom:12px">${t('يوافق الزبون مرة واحدة، ثم يُقتطع المبلغ تلقائياً ويُفتح حسابه أو يُقفل وحده.')}</p>${form}`));
}
function linkPP() {
  const client = $('ppid').value.trim(), secret = $('ppsec').value.trim(), bad = [['ppid', client], ['ppsec', secret]].find(([, v]) => !/^[\w-]{40,120}$/.test(v)); if (bad) { $(bad[0]).focus(); return toast(ABE.keys); }
  act(async () => { ppS = await Store.paypal('link', { client, secret }); await Store.sync(); }, () => { render(); toast(t('تم ربط PayPal'), null, OK); });
}
// رفع ملفات الأشهر المنتهية إلى الأرشيف (الاسم المعروض للجميع: السيرفر)
let cl, clCode = 0;
const CLE = { link: t('انتهت صلاحية ربط السيرفر. اربطه من جديد.'), full: t('مساحة السيرفر ممتلئة.'), check: t('لم تتطابق إحدى النسخ مع الأصل، فبقي الأصل في مكانه.'), client: t('رقم التطبيق غير صحيح، أو أن التطبيق لا يقبل الحسابات الشخصية.'), public: t('لم تقبل مايكروسوفت الربط. فعّل خيار Allow public client flows في صفحة التطبيق ثم أعد المحاولة.'), expired: t('انتهت مدة الرمز. ابدأ الربط من جديد.'), busy: t('الرفع يعمل الآن. حاول بعد ثلاث دقائق.'), gone: t('الملف غير موجود على السيرفر.'), off: t('الأرشيف غير مربوط الآن. تواصل مع المدير.'), ms: t('لم يستجب السيرفر. حاول لاحقاً.') };
function cloudBox() {
  const h = x => `<section class="fin" id="cloud"><h2>${t('رفع الملفات إلى السيرفر')}</h2>${x}</section>`; if (cl === undefined) return h('<div class="skel"></div>'); if (!cl) return h(`<p class="red">${t('تعذّر التحميل')}</p>`);
  const e = cl.error ? `<p class="note" style="margin-bottom:14px">${CLE[cl.error] || CLE.ms}</p>` : '';
  return h(e + (cl.linked ? `<p class="soft" style="margin-bottom:12px">${t('تُرفع ملفات كل شهر بعد انتهائه تلقائياً. لا يُحذف أي ملف من المساحة المؤقتة قبل التأكد من وصوله كاملاً.')}</p><dl class="kv"><div><dt>${t('رُفع حتى الآن')}</dt><dd><bdi>${cl.done}</bdi> (${size(cl.bytes)})</dd></div><div><dt>${t('ينتظر الرفع')}</dt><dd><bdi>${cl.due}</bdi></dd></div>${cl.run ? `<div><dt>${t('آخر محاولة')}</dt><dd>${stamp(cl.run)}</dd></div>` : ''}</dl><div class="acts" style="margin-top:14px"><button class="btn" data-clrun>${t('الرفع الآن')}</button>${cl.url ? `<a class="btn alt" href="${esc(cl.url)}" target="_blank" rel="noopener noreferrer">${t('فتح المجلد')}</a>` : ''}<button class="btn no" data-cloff>${t('فصل')}</button></div><p class="small soft" style="margin-top:12px">${t('لا تحذف الملفات من المجلد ولا تنقلها منه، وإلا لن تُفتح من البرنامج.')}</p>` : '')
    + (!cl.linked || cl.error === 'link' ? `<form id="clform" novalidate style="margin-top:12px"><p class="soft">${t('يصل البرنامج إلى مجلده الخاص فقط، ولا يرى بقية ملفاتك.')}</p><label for="clid">${t('رقم التطبيق')}<small class="soft">Application (client) ID</small><input id="clid" dir="ltr" autocomplete="off" spellcheck="false" maxlength="36" placeholder="00000000-0000-0000-0000-000000000000" value="${esc(cl.client || '')}"></label><div><button class="btn">${t('ربط السيرفر')}</button></div></form>` : ''));
}
async function linkCloud() {
  const client = $('clid').value.trim(); if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(client)) { $('clid').focus(); return toast(CLE.client); }
  let x; await act(async () => { x = await Store.cloud('link', { client }); }); if (!x) return; const me = ++clCode;
  $('dlg').innerHTML = `<h2>${t('ربط السيرفر')}</h2><ol class="steps"><li>${t('انسخ هذا الرمز.')}<br><code class="key" id="clcode">${esc(x.code)}</code></li><li>${t('افتح صفحة مايكروسوفت، والصق الرمز، وادخل بحسابك ووافق.')}</li><li>${t('ارجع إلى هنا. يكتمل الربط وحده.')}</li></ol><p class="soft" id="clst" role="status">${t('بانتظار موافقتك…')}</p><div class="acts"><button class="btn" data-clcopy>${t('نسخ الرمز')}</button><a class="btn alt" href="${/^https:\/\/[a-z.]*microsoft\.com\//.test(x.url) ? esc(x.url) : 'https://www.microsoft.com/link'}" target="_blank" rel="noopener noreferrer">${t('فتح صفحة مايكروسوفت')}</a><button class="btn alt" data-close>${t('إلغاء')}</button></div>`; $('dlg').showModal();
  while (me === clCode && $('clst') && $('dlg').open) {
    await new Promise(ok => setTimeout(ok, x.wait * 1000)); if (me !== clCode || !$('clst') || !$('dlg').open) return;
    try { const r = await Store.cloud('poll'); if (r.wait) continue; cl = r; Store.access.cloud_error = null; Store.access.archive = true; $('dlg').close(); render(); toast(t('تم ربط السيرفر'), null, OK); return runCloud(); }
    catch (e) { if (/^cloud-/.test(e.code || '')) { if ($('clst')) $('clst').innerHTML = `<span class="red">${why(e)}</span>`; return; } }
  }
}
async function runCloud() {
  let n = 0, r; await act(async () => { do { r = await Store.cloud('run'); n += r.moved; } while (r.moved && r.due && !r.error); cl = await Store.cloud('state'); Store.access.cloud_error = cl.error; }, () => { if (st.view === 's-accounts') render(); toast(r.error ? CLE[r.error] || CLE.ms : n ? `${t('تم رفع الملفات. العدد:')} ${n}` : t('لا توجد ملفات تنتظر الرفع.'), null, r.error ? null : OK); });
}
async function loadAdm() {
  if (Store.demo) return; const v = st.view;
  try { const ad = Store.admin && v === 's-accounts', [x, l, pl] = await Promise.all([ad ? Store.accounts() : adm, Store.payLink(), ad ? Store.plans() : plans]); if (!signedIn) return; adm = x; pay = l; plans = pl; if (st.view === v) redraw(); if (Store.admin && v === 's-accounts') { const no = e => { why(e); return null; }; [cl, ppS] = await Promise.all([Store.cloud('state').catch(no), Store.paypal('state').catch(no)]); if (st.view === v) redraw(); } } catch (e) { toast(t('تعذّر التحميل') + '. ' + why(e)); }
}
const plusMonths = (d, n) => { const m = C.addMonths(d.slice(0, 7), n); return `${m}-${C.pad(Math.min(+d.slice(8), C.dim(m)))}`; };
const nextEnd = (a, k) => { const base = a.active && a.until ? a.until : C.addDays(today(), -1); return k === 'week' ? C.addDays(base, 7) : plusMonths(base, k === 'year' ? 12 : 1); };
function showAcc(a) {
  const au = plans?.subs.find(x => x.user === a.id);
  $('dlg').innerHTML = `<h2><bdi dir="ltr">${esc(a.email)}</bdi></h2><p class="soft">${subLine(a)}<br>${au ? `${au.failed || au.status !== 'ACTIVE' ? `<b class="red">${t('اقتطاع تلقائي، والدفع الأخير لم ينجح')}</b>` : `${t('اشتراك تلقائي')}${au.next ? `${t('، ')}${t('الاقتطاع القادم:')} ${dlong(C.iso(new Date(au.next)))}` : ''}`}<br>` : ''}${a.last ? t('آخر دخول: ') + dlong(C.iso(new Date(a.last))) : t('لم يدخل بعد')}${a.paid > 0 ? `<br>${t('مجموع ما دفعه:')} ${eur(a.paid)}` : ''}</p>
<h3>${t('الدخول إلى مشاريعه')}</h3>${a.shops.length ? `<ul class="list">${a.shops.map(s => `<li><button class="row" data-enter="${esc(s.id)}" data-as="${esc(a.email)}"><span><b>${esc(s.name)}</b></span><span class="amt">${t('فتح')}</span></button></li>`).join('')}</ul>` : `<p class="soft">${t('لا توجد مشاريع. يستطيع إنشاء مشروعه بنفسه بعد تفعيل الاشتراك.')}</p>`}
<h3>${t('تفعيل الاشتراك أو تمديده')}</h3><div class="planb">${['week', 'month', 'year'].map(k => `<button class="btn alt" data-plan="${a.id}:${k}"><b>${PLAN[k][0]}</b><span>${eur(PLAN[k][1])}</span></button>`).join('')}</div>
<div class="acts"><button class="btn alt" data-plan="${a.id}:trial">${t('تجربة مجانية 30 يوماً')}</button><button class="btn alt" data-plan="${a.id}:free">${t('مجاني بلا نهاية')}</button>${a.active ? `<button class="btn no" data-plan="${a.id}:stop">${t('إيقاف الاشتراك')}</button>` : ''}<button class="btn alt" data-close>${t('إغلاق')}</button></div>`;
  if (!$('dlg').open) $('dlg').showModal();
}
function setPlan(a, k) {
  const until = k === 'free' ? null : k === 'stop' ? C.addDays(today(), -1) : k === 'trial' ? C.addDays(today(), 29) : nextEnd(a, k), plan = k === 'stop' ? a.plan : k === 'trial' ? 'free' : k, cents = PLAN[k]?.[1] || 0;
  const au = k === 'stop' && plans?.subs.some(x => x.user === a.id);
  const run = got => act(async () => { if (au) await Store.paypal('end', { user: a.id }); await Store.setSub(a.id, plan, until, got); }, () => { loadAdm(); toast(k === 'stop' ? t('أُوقف الاشتراك') : t('تم تفعيل الاشتراك'), au ? null : async () => { await Store.setSub(a.id, a.plan || null, a.until || null, -got); await loadAdm(); }); });
  if (k === 'free' || k === 'trial') { $('dlg').close(); return run(0); }
  if (k === 'stop') return ask(t('إيقاف الاشتراك؟'), `<bdi dir="ltr">${esc(a.email)}</bdi>: ${t('يُقفل حسابه الآن، وتبقى بياناته محفوظة. يستطيع تنزيل بياناته وطلب ملفاته فقط.')}${au ? ` ${t('ويتوقف الاقتطاع التلقائي منه.')}` : ''}`, t('إيقاف الاشتراك'), () => run(0), true);
  $('dlg').innerHTML = `<h2>${t('تفعيل الاشتراك؟')}</h2><dl class="kv"><div><dt>${t('الحساب')}</dt><dd dir="ltr">${esc(a.email)}</dd></div><div><dt>${t('النوع')}</dt><dd>${PLAN[k][0]}</dd></div><div><dt>${t('صالح حتى')}</dt><dd>${dlong(until)}</dd></div></dl><label class="check" for="got"><input id="got" type="checkbox" checked><span>${t('استلمت المبلغ')} ${eur(cents)}</span></label><div class="acts"><button class="btn" id="yes">${t('تفعيل')}</button><button class="btn alt" data-close>${t('إلغاء')}</button></div>`;
  $('yes').onclick = () => { const got = $('got').checked ? cents : 0; $('dlg').close(); run(got); };
}
// ملفات وصلت من زر المشاركة: من أندرويد عبر sw.js، ومن الآيفون عبر الاختصار. تبقى في الانتظار حتى تُحفظ
const SHARE = 'sandook-share';
async function used(src) { if (!src) return; incoming = incoming.filter(x => x !== src); try { await src.drop(); } catch (e) { console.warn(e); } }
async function checkIn() {
  if (!signedIn || !cur || locked()) return; const l = [];
  try { const c = await caches.open(SHARE); for (const q of await c.keys()) { const r = await c.match(q); l.push({ key: q.url, at: +r.headers.get('x-at') || 0, async get() { const b = await (await c.match(q)).blob(); return new File([b], decodeURIComponent(r.headers.get('x-name')) || t('ملف مشترك'), { type: b.type }); }, drop: () => c.delete(q) }); } } catch (e) { console.warn(e); }
  try { for (const x of await Store.inbox()) l.push({ key: x.id, at: +new Date(x.at), size: x.size, async get() { return new File([await Store.inboxBlob(x)], `${t('ملف مشترك')} ${stamp(x.at).replace(/<[^>]+>/g, '').replace(/:/g, '-')}.${x.ext}`, { type: x.ext === 'heic' ? 'image/heic' : MIME[x.ext] }); }, drop: () => Store.delInbox(x) }); } catch (e) { console.warn(e); }
  if (!signedIn) return; const old = [attSrc?.key, ...st.up.map(x => x.src?.key)]; incoming = l.filter(x => !old.includes(x.key)).sort((a, b) => a.at - b.at); askNext();
}
function askNext() {
  incoming.sort((a, b) => later.has(a.key) - later.has(b.key)); const x = incoming[0];
  if (!x || !$('intro').hidden || later.has(x.key) || attach || reading || $('dlg').open || busy || !cur || st.up.length || document.hidden || st.view === 'add' && (st.draft.id || st.draft.g7 || st.draft.g19 || st.draft.g0)) return;
  $('dlg').innerHTML = `<h2 tabindex="-1" autofocus style="outline:0">${t('وصل ملف جديد')}</h2><p class="soft nm" id="inname">&nbsp;</p><div id="inprev"></div>${shops.length > 1 ? `<label for="inshop">${t('المشروع')}<select id="inshop">${shops.map(s => `<option value="${esc(s.id)}" ${s.id === cur.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>` : ''}
<h3>${t('ما نوع هذا الملف؟')}</h3><div class="kinds"><button data-inkind="purchase">${t('مشتريات')}<small>${t('فاتورة بضاعة من مورّد')}</small></button><button data-inkind="sale">${t('مبيعات')}<small>${t('تقرير الصندوق أو فاتورة بيع')}</small></button><button data-inkind="expense">${t('مصروف')}<small>${t('كهرباء، إيجار، صيانة وغيرها')}</small></button><button data-inkind="doc">${t('مستند آخر')}<small>${t('عقد أو أي ورقة ليست فاتورة')}</small></button></div>
<p class="small soft">${t('تُقرأ المعلومات بعد اختيارك، ثم تراجعها وتحفظ.')}${incoming.length > 1 ? ` ${t('ملفات أخرى بانتظارك:')} <bdi>${incoming.length - 1}</bdi>` : ''}</p><div class="acts"><button class="btn alt" data-inlater>${t('لاحقاً')}</button><button class="btn no" data-indrop>${t('حذف الملف')}</button></div>`;
  $('dlg').showModal();
  x.file ||= x.get().then(toPic); x.file.then(f => { if (incoming[0] !== x || !$('inname')) return; $('inname').innerHTML = `<bdi>${esc(f.name.replace(/\.\w+$/, ''))}</bdi> <bdi style="white-space:nowrap">${size(f.size)}</bdi>`; if (f.type.startsWith('image/')) { dropUrl(); blobUrl = URL.createObjectURL(f); $('inprev').innerHTML = `<img class="inimg" src="${blobUrl}" alt="${t('صورة الملف')}">`; } }).catch(e => { x.file = null; if ($('inname')) $('inname').textContent = t('تعذّر فتح الملف.') + ' ' + why(e); });
}
// صور الآيفون الأصلية (HEIC) تُحوّل إلى JPG
async function toPic(f) {
  if (!/heic|heif/.test(f.type)) return f; const u = URL.createObjectURL(f);
  try { const im = new Image(); im.src = u; await im.decode(); const k = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .86)); return new File([b], f.name.replace(/\.hei[cf]$/i, '') + '.jpg', { type: 'image/jpeg' }); } finally { URL.revokeObjectURL(u); }
}
async function takeIn(kind) {
  const x = incoming[0], shop = $('inshop')?.value || cur.id; if (!x || busy) return; let f;
  try { f = await (x.file ||= x.get().then(toPic)); } catch (e) { x.file = null; return toast(t('تعذّر فتح الملف.') + ' ' + why(e)); }
  if (!extOf(f)) return toast(t('نوع الملف غير مدعوم. استخدم صورة أو PDF أو XML.'));
  $('dlg').close(); if (shop !== cur.id || st.twin) await openShop(shop, 'add'); if (cur?.id !== shop) return;
  if (kind === 'doc') { incoming = incoming.filter(i => i !== x); if (st.view !== 'doc') { location.hash = 'doc'; await new Promise(ok => setTimeout(ok, 60)); } return queue([f], x); }
  clearPhoto(); st.draft = blank(kind); attSrc = x; incoming = incoming.filter(i => i !== x); if (st.view !== 'add') { location.hash = 'add'; await new Promise(ok => setTimeout(ok, 60)); } readFile(f);
}
async function loadKey() { if (Store.demo) return; try { keyAt = await Store.shareKey(); if (st.view === 's-share') render(); } catch (e) { why(e); } }
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1;
V['s-share'] = () => {
  const and = `<section class="fin"><h2>${t('أندرويد')}</h2><ol class="steps"><li>${t('افتح البرنامج في Chrome، ثم القائمة، ثم «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».')}</li><li>${t('افتح أي فاتورة، واضغط مشاركة، ثم اختر صندوق.')}</li><li>${t('اختر النوع: مبيعات أو مشتريات أو مصروف، فتُقرأ المعلومات.')}</li></ol><p class="small soft" style="margin-top:12px">${t('لا يحتاج إلى أي إعداد آخر. إذا كان البرنامج مثبتاً من قبل ولم يظهر في القائمة، فاحذفه وثبّته مجدداً.')}</p></section>`;
  const ios = `<section class="fin"><h2>${t('آيفون')}</h2><p class="soft" style="margin-bottom:14px">${t('يحتاج الآيفون إلى اختصار يُضاف مرة واحدة.')}</p>${Store.demo ? `<p class="soft">${t('غير متاح في النسخة التجريبية.')}</p>` : `<ol class="steps"><li>${t('أنشئ رمز المشاركة وانسخه. يُعرض مرة واحدة فقط.')}<div style="margin-top:10px">${newKey ? `<code class="key">${newKey}</code><div class="acts" style="margin-top:10px"><button class="btn" data-cpkey>${t('نسخ الرمز')}</button></div>` : keyAt === undefined ? '<div class="skel"></div>' : `${keyAt ? `<p class="small soft" style="margin-bottom:10px">${t('يوجد رمز فعّال منذ')} ${stamp(keyAt)}. ${t('الرمز الجديد يلغي القديم.')}</p>` : ''}<div class="acts"><button class="btn ${keyAt ? 'alt' : ''}" data-mkkey>${t('إنشاء رمز جديد')}</button>${keyAt ? `<button class="btn no" data-rmkey>${t('إلغاء الرمز')}</button>` : ''}</div>`}</div></li><li>${t('من الآيفون نفسه، ومن متصفح Safari، اضغط هذا الزر ثم «تنزيل» (Download). اضغط بعدها سهم التنزيلات (Downloads) في شريط Safari، وافتح ملف SunDooK.')}<div style="margin-top:10px"><a class="btn alt" href="SunDooK.shortcut" download>${t('إضافة الاختصار')}</a></div></li><li>${t('يفتح تطبيق «الاختصارات» (Shortcuts). اضغط «إعداد الاختصار» (Set Up Shortcut) أو «إضافة الاختصار» (Add Shortcut). عندما يظهر حقل الرمز اضغط عليه مطولاً، ثم «لصق» (Paste)، ثم «إضافة الاختصار».')}</li><li>${t('افتح أي فاتورة، واضغط مشاركة، وانزل في القائمة إلى SunDooK. اسمح له بالإرسال في المرة الأولى.')}</li><li>${t('افتح البرنامج، فيسألك عن النوع ويقرأ المعلومات.')}</li></ol><details style="margin-top:12px"><summary>${t('لم يسألك عن الرمز، أو لا تجده في قائمة المشاركة؟')}</summary><ul class="steps"><li>${t('الرمز: افتح تطبيق «الاختصارات» (Shortcuts)، واضغط النقاط الثلاث على مربع SunDooK، والصق الرمز في أول حقل نص، ثم «تم» (Done).')}</li><li>${t('القائمة: افتح قائمة المشاركة، وانزل إلى آخرها، واضغط «تعديل الإجراءات» (Edit Actions)، ثم زر الإضافة بجانب SunDooK.')}</li></ul></details><p class="small soft" style="margin-top:12px">${t('يسمح الرمز بإرسال ملفات إلى حسابك فقط، ولا يسمح بقراءة أي شيء. لا تعطه لأحد.')}</p>`}</section>`;
  return `${head(t('المشاركة من الهاتف'), t('افتح أي فاتورة في هاتفك، واضغط زر المشاركة، ثم اختر صندوق.'))}<div class="two">${isIOS ? ios + and : and + ios}</div>`;
};
// نقرات الملفات والاشتراكات. تعيد true إذا كانت النقرة لها
function fileClick(el, s) {
  if (s.file) { const f = P().files.find(x => x.id === s.file); if (f) showFile(f); }
  else if (s.fg) { st.fg = s.fg; render(); }
  else if (s.upg) { st.upg = s.upg; render(); }
  else if (s.updrop) { st.up = st.up.filter(x => x.id !== s.updrop); render(); }
  else if ('upsave' in s) saveUps();
  else if ('push' in s) ask(t('رفع الملفات إلى السيرفر؟'), t('تُنقل كل صور الفواتير والمستندات إلى السيرفر وتُحذف من البرنامج. تبقى الحركات والمبالغ والأرباح والضريبة كما هي.'), t('رفع الآن'), pushFiles);
  else if ('unattach' in s) { clearPhoto(); render(); }
  else if ('fedit' in s) editFile();
  else if ('fdel' in s) { const p = P(), f = openF; ask(t('حذف هذا الملف؟'), `<bdi dir="ltr">${esc(fname(f))}</bdi><br>${t('يُحذف الملف نهائياً، وتبقى الحركة كما هي. يُلزم القانون بحفظ الفواتير سنوات عدة، فتأكد أن الأصل عندك.')}`, t('حذف نهائي'), () => act(() => delFile(p, f), () => { render(); toast(t('تم حذف الملف'), null, OK); }), true); }
  else if ('clrun' in s) runCloud();
  else if ('clcopy' in s) navigator.clipboard.writeText($('clcode').textContent).then(() => toast(t('تم نسخ الرمز'), null, OK), () => toast(t('تعذّر النسخ. حدّد الرمز وانسخه يدوياً.')));
  else if ('cloff' in s) ask(t('فصل السيرفر؟'), t('تبقى الملفات المرفوعة في مجلدها، لكنها لا تُفتح من البرنامج حتى تعيد الربط بالحساب نفسه.'), t('فصل'), () => act(async () => { cl = await Store.cloud('unlink'); }, () => { render(); toast(t('تم الفصل'), null, OK); }), true);
  else if ('send' in s) askSend();
  else if ('share' in s) share();
  else if ('zipdown' in s) { download(ready.file.name, ready.file, 'application/zip'); toast(t('تم تنزيل الملف'), null, OK); }
  else if (s.acc) { const a = adm?.accounts.find(x => x.id === s.acc); if (a) showAcc(a); }
  else if (s.plan) { const [id, k] = s.plan.split(':'), a = adm?.accounts.find(x => x.id === id); if (a) setPlan(a, k); }
  else if (s.abo) startAbo(s.abo);
  else if ('abostop' in s) stopAbo();
  else if ('recheck' in s) recheck(true);
  else if (s.xall) saveAll(s.xall);
  else if (s.zall) saveZip(...s.zall.split(':'));
  else if ('askfiles' in s) act(async () => { await Store.askFiles(); await Store.sync(); }, () => { render(); toast(t('أُرسل طلبك'), null, OK); });
  else if (s.files) { const [u, y] = s.files.split(':'); act(async () => { await Store.answerFiles(u, y === '1'); await Store.sync(); }, () => { loadAdm(); toast(y === '1' ? t('سُمح بالتنزيل لمدة 14 يوماً') : t('أُغلق الطلب'), null, OK); }); }
  else if ('pprun' in s) act(async () => { await Store.paypal('run'); ppS = await Store.paypal('state'); }, () => { loadAdm(); toast(ppS.error ? ABE[ppS.error] || ABE.pp : t('تم الفحص'), null, ppS.error ? null : OK); });
  else if ('ppoff' in s) ask(t('فصل PayPal؟'), t('لا يستطيع أحد بعد ذلك أن يشترك تلقائياً.'), t('فصل'), () => act(async () => { ppS = await Store.paypal('unlink'); await Store.sync(); }, () => { render(); toast(t('تم الفصل'), null, OK); }), true);
  else if (s.enter) { const e = s.as; act(async () => { shops = await Store.shops(); }, () => openShop(s.enter).then(() => { as = e; render(); })); }
  else if (s.inkind) takeIn(s.inkind);
  else if ('inlater' in s) { later.add(incoming[0]?.key); $('dlg').close(); askNext(); }
  else if ('indrop' in s) { const x = incoming[0]; $('dlg').close(); act(() => x.drop(), () => { incoming = incoming.filter(i => i !== x); toast(t('تم حذف الملف'), null, OK); askNext(); }); }
  else if ('inopen' in s) { later.clear(); checkIn(); }
  else if ('mkkey' in s) act(async () => { newKey = await Store.newShareKey(); keyAt = new Date().toISOString(); }, () => render());
  else if ('rmkey' in s) act(() => Store.delShareKey(), () => { newKey = ''; keyAt = null; render(); toast(t('أُلغي الرمز'), null, OK); });
  else if ('cpkey' in s) navigator.clipboard.writeText(newKey).then(() => toast(t('تم نسخ الرمز'), null, OK), () => toast(t('تعذّر النسخ. حدّد الرمز وانسخه يدوياً.')));
  else if ('leaveas' in s) { as = ''; go('s-accounts'); }
  else return false;
  return true;
}
for (const k in V) if (k === 'business' || k.startsWith('s-')) TV[k] = V[k];
const shopRow = x => shopLine(x, false) + (x.twin ? shopLine(x, true) : '');
const shopLine = (x, tw) => `<li><button class="row ${x.id === cur?.id && tw === st.twin ? 'isopen' : ''}" ${x.id === cur?.id && tw === st.twin ? 'aria-current="true"' : ''} data-shop="${esc(x.id)}" ${tw ? 'data-tw' : ''}><span><b>${esc(x.name)}${tw ? t('، الحساب التوأم') : ''}</b><small>${tw ? t('الداخل والخارج بأرقام إجمالية') : esc(x.kind || t('مشروع'))}</small></span><span class="amt">${x.id === cur?.id && tw === st.twin ? t('مفتوح الآن') : t('فتح')}</span></button></li>`;
const gate = msg => `<form class="gate" id="login" novalidate><div class="brand"><h1 aria-label="SunDooK">${WORD}</h1>${WL}</div><button class="btn" type="button" data-pass>${t('الدخول بالبصمة أو الوجه')}</button><p>${t('أو بالبريد وكلمة المرور:')}</p><label for="mail">${t('البريد الإلكتروني')}<input id="mail" type="email" dir="ltr" autocomplete="username"></label><label for="pw">${t('كلمة المرور')}<input id="pw" type="password" dir="ltr" autocomplete="current-password"></label><p class="red" id="gerr" role="alert">${esc(msg || '')}</p><button class="btn alt">${t('دخول')}</button><p class="small">${t('فعّل البصمة أو الوجه من الإعدادات بعد أول دخول. إذا نسيت كلمة المرور فتواصل مع المدير.')}</p><p class="langs">${Object.entries(LANGS).map(([v, x]) => `<button type="button" data-pref="lang:${v}" aria-pressed="${Prefs.lang === v}">${x}</button>`).join('')}</p></form>`;

const still = () => Prefs.motion === 'off' || matchMedia('(prefers-reduced-motion:reduce)').matches;
// يعدّ الرقم الكبير من قيمته السابقة إلى الجديدة
function count() {
  const el = $('view').querySelector('.price[data-v]'); if (!el) { shown = 0; return; }
  const to = +el.dataset.v, from = shown; shown = to; if (still() || from === to || document.hidden) return;
  const t0 = performance.now(); (function f(n) { if (!el.isConnected) return; const k = Math.min(1, (n - t0) / 600), e = 1 - (1 - k) ** 4; el.innerHTML = priceIn(Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(f); })(t0);
}
// الحركات المكثفة: شرارة الشمس عند النقر، وقطعة نقد تطير إلى السجل بعد الحفظ، وأرقام تصعد إلى قيمتها
const lively = () => Prefs.motion === 'max' && !still();
const bit = (html, x, y) => { const e = document.createElement('i'); e.className = 'bit'; e.innerHTML = html; e.style.left = x + 'px'; e.style.top = y + 'px'; ($('dlg').open ? $('dlg') : document.body).append(e); return e; };
function spark(x, y, n = 8, far = 26) { for (let i = 0; i < n; i++) { const a = 360 / n * i, e = bit('', x, y); e.classList.add('sp'); e.animate([{ transform: `rotate(${a}deg) translateY(-8px) scaleY(.3)`, opacity: 1 }, { transform: `rotate(${a}deg) translateY(${-far}px) scaleY(1)`, opacity: 1, offset: .6 }, { transform: `rotate(${a}deg) translateY(${-far - 8}px) scaleY(0)`, opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.23,1,.32,1)' }).onfinish = () => e.remove(); } }
function fly() {
  if (!lively()) return; const to = $('nav').querySelector('a[href="#entries"] svg')?.getBoundingClientRect(); if (!to) return; const x0 = innerWidth / 2, y0 = innerHeight * .55, x1 = to.left + to.width / 2, y1 = to.top + to.height / 2;
  for (let i = 0; i < 5; i++) { const e = bit('€', x0, y0); e.classList.add('coin'); const dx = (i - 2) * 34, up = -90 - (i % 2) * 34;
    e.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 }, { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${up}px)) scale(1.1) rotateY(360deg)`, opacity: 1, offset: .42, easing: 'cubic-bezier(.6,0,.8,.5)' }, { transform: `translate(calc(-50% + ${x1 - x0}px),calc(-50% + ${y1 - y0}px)) scale(.45) rotateY(900deg)`, opacity: 1 }], { duration: 850, delay: i * 60, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' }).onfinish = () => { e.remove(); if (i === 4) { const a = $('nav').querySelector('a[href="#entries"] svg'); a?.animate([{ transform: 'none' }, { transform: 'scale(1.35) rotate(-8deg)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.34,1.5,.64,1)' }); const q = a?.getBoundingClientRect(); if (q) spark(q.left + q.width / 2, q.top + q.height / 2, 10, 30); } }; }
}
function rise() {
  if (!lively() || document.hidden) return; const l = [...$('view').querySelectorAll('.sums dd bdi,.flow dd bdi,.big bdi')].slice(0, 8).map(e => ({ e, end: e.textContent, v: /^−?[\d.]+,\d\d €$/.test(e.textContent) ? Math.round(parseFloat(e.textContent.replace('−', '-').replace(/\./g, '').replace(',', '.')) * 100) : 0 })).filter(x => x.v);
  const t0 = performance.now(); (function f(n) { const k = Math.min(1, (n - t0) / 750), z = 1 - (1 - k) ** 4; for (const x of l) if (x.e.isConnected) x.e.textContent = k < 1 ? plain(eur(Math.round(x.v * z))) : x.end; if (k < 1 && l.some(x => x.e.isConnected)) requestAnimationFrame(f); })(t0);
}
// البطاقة الصفراء تميل مع المؤشر
document.addEventListener('pointermove', e => { const h = e.pointerType === 'mouse' && lively() && e.target.closest?.('.hero'); for (const x of document.querySelectorAll('.hero.tilt')) if (x !== h) { x.classList.remove('tilt'); x.style.transform = ''; } if (!h) return; const r = h.getBoundingClientRect(); h.classList.add('tilt'); h.style.transform = `perspective(1100px) rotateX(${((r.top + r.height / 2 - e.clientY) / r.height * 3).toFixed(2)}deg) rotateY(${((e.clientX - r.left - r.width / 2) / r.width * 4).toFixed(2)}deg)`; });
document.addEventListener('pointerdown', e => { if (lively() && e.target.closest?.('.btn,.seg button,.chips button,nav a,.ib,.sw button,.per button,.tile')) spark(e.clientX, e.clientY); });
let animT;
// على الهاتف يمرّ المحتوى داخل main، وعلى الشاشة الكبيرة تمرّ الصفحة كلها
const toTop = () => { $('view').scrollTop = 0; scrollTo(0, 0); };
// لوحة المفاتيح في الآيفون قد تترك الصفحة مرفوعة بعد إغلاقها
document.addEventListener('focusout', () => setTimeout(() => { if (innerWidth <= 820 && !document.activeElement?.matches('input,textarea,select')) scrollTo(0, 0); }, 60));
function render(top, move = top) {
  $('view').classList.toggle('enter', !!move && !still()); clearTimeout(animT); if (move) animT = setTimeout(() => $('view').classList.remove('enter'), 1600);
  document.body.classList.toggle('out', !signedIn);
  if (!signedIn) { $('view').innerHTML = gate(); return; }
  if (locked()) { document.body.classList.add('out'); $('view').innerHTML = lockPage(); if (top) toTop(); return; }
  if (!cur) { document.body.classList.add('out'); $('view').innerHTML = Store.access.active ? `<form class="gate" id="newshop"><h1>${t('المشروع الأول')}</h1><label for="nname">${t('اسم المشروع')}<input id="nname" maxlength="40"></label><label for="nkind">${t('نوع المشروع')}<input id="nkind" maxlength="40" placeholder="${t('سوبر ماركت')}"></label><button class="btn">${t('إنشاء')}</button></form>` : `<div class="gate"><h1>${t('لا توجد مشاريع')}</h1><p>${subLine(Store.access)}</p><p>${t('تواصل مع المدير لتفعيل حسابك.')}</p><button class="btn" data-out>${t('تسجيل الخروج')}</button></div>`; return; }
  chrome(); if (cur.mixed !== today()) mix(cur); $('view').innerHTML = notice() + (st.twin ? TV : V)[st.view](); sumup(); status(); count(); if (st.view === 's-about') pace(); if (move) rise(); if (!st.twin) { Inv.after(); Off.after(); Kd.after(); } if (top) toTop();
  // مستمع مباشر: قد يُعاد رسم الصفحة ونافذة اختيار الملف مفتوحة
  $('restore')?.addEventListener('change', e => e.target.files[0] && restore(e.target.files[0]));
}
const why = e => { console.error(e); const c = e?.code || '', m = String(e?.message || ''); return /fetch|network|load/i.test(m) ? t('لا يوجد اتصال بالإنترنت أو بقاعدة البيانات.') : c === 'invalid_credentials' ? t('البريد أو كلمة المرور غير صحيحة.') : /rate/.test(c) ? t('محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.') : /^cloud-/.test(c) ? CLE[c.slice(6)] || CLE.ms : /^abo-/.test(c) ? ABE[c.slice(4)] || ABE.pp : c === 'sub' ? t('الاشتراك غير سارٍ. يمكنك القراءة والتنزيل فقط.') : c === 'P0INV' ? t('هذه الحركة من فاتورة بيع. افتح الفاتورة لتغييرها.') : c === '42501' ? t('لا تملك صلاحية لهذا الإجراء.') : /weak/.test(c) ? t('كلمة المرور ضعيفة. اختر كلمة أطول.') : c === 'passkey_disabled' ? t('الدخول بالبصمة غير مفعّل في إعدادات قاعدة البيانات.') : c === 'same_password' ? t('اختر كلمة مرور مختلفة عن الحالية.') : e?.name === 'NotAllowedError' || /ceremony|not allowed|cancel/i.test(c + m) ? t('أُلغيت العملية أو لا توجد بصمة مفعّلة على هذا الجهاز.') : t('حدث خطأ غير متوقع. حاول مرة أخرى.'); };
// ينفّذ عملية حفظ واحدة في كل مرة، ولا يغيّر الشاشة إلا بعد نجاحها
const working = on => document.body.classList.toggle('busy', on);
async function act(f, done) {
  if (busy) return; busy = true; working(true);
  try { await f(); busy = false; working(false); done?.(); } catch (e) { busy = false; working(false); toast(t('لم يتم الحفظ. ') + why(e)); }
}
const TICK = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
function toast(x, undo, other) {
  clearTimeout(toastT); const el = $('toast'); el.innerHTML = undo || other?.ok ? TICK : ''; const s = document.createElement('span'); s.textContent = x; el.append(s);
  for (const [l, f] of [other?.run && [other.label, other.run], undo && [t('تراجع'), () => act(undo, () => { el.hidden = true; render(); })]].filter(Boolean)) { const b = document.createElement('button'); b.textContent = l; b.onclick = f; el.append(b); }
  el.hidden = false; if (!still()) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; } toastT = setTimeout(() => el.hidden = true, undo || other?.run ? 9000 : 4500);
}
const OK = { ok: true };
// سؤال تأكيد قبل خطوة كبيرة
function ask(title, text, label, run, danger, no) {
  $('dlg').innerHTML = `<h2>${title}</h2><p class="soft">${text}</p><div class="acts"><button class="btn ${danger ? 'no' : ''}" id="yes">${label}</button><button class="btn alt" data-close>${no || t('إلغاء')}</button></div>`;
  $('yes').onclick = () => { $('dlg').close(); run(); }; if (!$('dlg').open) $('dlg').showModal();
}
// المقدمة: ثلاث ثوانٍ كاملة عند الفتح وعند التحديث، والعمل يجري خلفها
const INTRO = 3000, introHtml = $('intro').innerHTML; let introAt = 0;
const logoHtml = () => { const b = document.createElement('div'); b.innerHTML = introHtml; return b.firstElementChild.innerHTML; };
// انتهت دورة الشعار: تُرسم من البداية
const pace = () => { for (const a of $('loop')?.getAnimations({ subtree: true }) || []) if (a.effect.target.id !== 'loop') a.playbackRate = .84; };
document.addEventListener('animationiteration', e => { if (e.target.id === 'loop') { e.target.innerHTML = logoHtml(); pace(); } });
function intro() { const el = $('intro'); el.innerHTML = introHtml; el.classList.remove('bye'); el.hidden = false; introAt = performance.now(); }
async function introEnd() {
  const el = $('intro'); if (el.hidden || el.classList.contains('bye')) return; await new Promise(ok => setTimeout(ok, still() ? 0 : Math.max(0, INTRO - (performance.now() - introAt))));
  el.classList.add('bye'); await new Promise(ok => setTimeout(ok, still() ? 0 : 320)); el.hidden = true; el.innerHTML = ''; if (signedIn && !locked()) { askPush(); askNext(); }
}
const dirty = () => { const d = st.draft; return st.up.length || attach || Off.dirty() || Dt.dirty() || /^(inv-|profile$)/.test(st.view) || st.view === 'add' && (d.id || d.g7 || d.g19 || d.g0 || d.who); };
async function refresh() {
  if (busy || !cur) return; busy = true; working(true); const id = cur.id, tw = st.twin; intro();
  try { await reloadAll(id, tw); } finally { await introEnd(); }
}
async function reloadAll(id, tw) {
  try {
    const v = await fetch('version.json', { cache: 'no-store' }).then(r => r.json()).catch(() => null);
    if (v?.v > VERSION && !dirty()) { location.reload(); return await new Promise(() => {}); }
    await Store.sync(); shops = await Store.shops(); const x = shops.find(s => s.id === id); busy = false; working(false);
    if (!x) return openShop();
    const d = await Store.load(id); if (cur?.id !== id) return;
    cur = mix({ ...x, ...d }); st.twin = !!(x.twin && tw); loadedAt = Date.now(); render(0, 1); extras(); checkIn(); loadSpace(); Off.load(); await introEnd();
    if (v?.v > VERSION) return newer(); toast(t('تم التحديث'), null, OK);
  } catch (e) { busy = false; working(false); toast(t('تعذّر التحديث. ') + why(e)); }
}
const newer = () => toast(t('يتوفر إصدار جديد من البرنامج'), null, { label: t('تحديث الآن'), run: () => location.reload() });
const extras = () => { if (locked()) return loadLock(); if (/^s-(accounts|sub)$/.test(st.view)) loadAdm(); if (st.view === 's-share') loadKey(); else newKey = ''; if (/^s-(users|security)$/.test(st.view)) loadExtra(); if (/^(s-data|business)$/.test(st.view)) loadBk(); };
async function loadBk() { if (!cur) return; const id = cur.id; try { const l = await Store.backups(id); if (cur?.id !== id) return; bk = l; if (/^(s-data|business)$/.test(st.view)) render(); } catch (e) { why(e); if (st.view === 's-data') toast(t('تعذّر تحميل النسخ. ') + why(e)); } }
const fileName = (n, d) => `SunDooK ${n} ${d}.json`;
const restored = () => { const v = st.view, tw = st.twin; openShop(cur.id, v, tw).then(() => toast(t('تمت استعادة النسخة الاحتياطية'), null, OK)); };
const noteDown = () => { try { localStorage.setItem('sandook-down-' + cur.id, Date.now()); } catch {} };
const go = v => { if (location.hash === '#' + v) route(); else location.hash = v; };
const clearPhoto = () => { if (photo.startsWith('blob:')) URL.revokeObjectURL(photo); photo = ''; reading = null; attach = null; attSrc = null; };
async function openShop(id, view = 'home', twin = false) {
  working(true);
  try {
    const x = shops.find(s => s.id === id) || shops[0], d = x && await Store.load(x.id);
    if (!signedIn) return;
    cur = x ? mix({ ...x, ...d }) : null; as = ''; st.up = []; st.fg = 'all'; space = null; Inv.reset(); Off.reset(); Dt.reset(); st.twin = !!(x?.twin && twin); loadedAt = Date.now(); extra = null; bk = null; if (x) remember(x.id + (st.twin ? '|t' : ''));
    clearPhoto(); Object.assign(st, { draft: blank(), x: xblank(), rule: rblank(), q: '', f: 'all', show: 60, at: today(), pat: today() }); $('dlg').close(); if (cur) { go(view); if (!locked()) Off.load(); } else { render(1); if (locked()) loadLock(); }
  } catch (e) { if (cur) toast(t('تعذّر فتح المشروع. ') + why(e)); else $('view').innerHTML = `<div class="gate"><h1>${t('تعذّر التحميل')}</h1><p>${why(e)}</p><button class="btn" data-again>${t('إعادة المحاولة')}</button></div>`; } finally { working(false); }
}
// التبديل بين المشاريع أو إلى التوأم: المقدمة ثلاث ثوانٍ، والتحميل خلفها
async function change(id, view, twin = false) { if (busy) return; $('dlg').close(); intro(); try { await openShop(id, view, twin); } finally { await introEnd(); } }
let aboBack = new URLSearchParams(location.search).get('abo') || ''; if (aboBack) history.replaceState(null, '', location.pathname + location.hash);
async function enter() { signedIn = true; touch(); Store.setLang(Prefs.lang).catch(why); try { shops = await Store.shops(); } catch (e) { cur = null; document.body.classList.add('out'); $('view').innerHTML = `<div class="gate"><h1>${t('تعذّر التحميل')}</h1><p>${why(e)}</p><button class="btn" data-again>${t('إعادة المحاولة')}</button></div>`; return; } const [id, tw] = (recall() || '').split('|'); await openShop(id, V[location.hash.slice(1)] ? location.hash.slice(1) : 'home', !!tw); checkIn(); loadSpace(); if (aboBack) { const x = aboBack; aboBack = ''; backFrom(x); } }
function leave() { signedIn = false; history.replaceState(null, '', location.pathname); shops = []; cur = null; incoming = []; later.clear(); keyAt = undefined; newKey = ''; as = ''; adm = null; pay = null; plans = null; ppS = undefined; lk = {}; st.up = []; extra = null; bk = null; depth = 0; shown = 0; working(false); clearPhoto(); st.draft = blank(); st.x = xblank(); st.rule = rblank(); Inv.reset(); Off.reset(); Dt.reset(); st.twin = false; document.body.classList.remove('twin'); st.q = ''; $('toast').hidden = true; $('dlg').close(); render(1); }
async function loadExtra() {
  if (Store.demo || !cur) return; const id = cur.id;
  try { const [members, keys] = await Promise.all([Store.admin ? Store.members(id) : [], Store.passkeys().catch(e => { why(e); return []; })]); if (cur?.id !== id) return; extra = { members, keys };
    if (!/^s-(users|security)$/.test(st.view)) return;
    // إعادة الرسم يجب ألا تمحو ما يكتبه المستخدم
    const typed = [...document.querySelectorAll('#view input[id]:not([type=file])')].map(i => [i.id, i.value]), at = document.activeElement?.id;
    render(); for (const [i, v] of typed) if ($(i)) $(i).value = v; if (at) $(at)?.focus(); } catch (e) { why(e); }
}
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
async function restore(file) {
  let d; try { d = JSON.parse(await file.text()); } catch {}
  const okN = n => Number.isInteger(n) && n >= 0;
  if (d?.format !== 'ali-markt-1' || !Array.isArray(d.entries) || !d.entries.every(e => KIND[e.kind] && /^\d{4}-\d\d-\d\d$/.test(e.date) && e.g && [e.g[7], e.g[19], e.g[0], e.card].every(n => okN(n) || e.kind === 'sale' && e.no && Number.isInteger(n)))) return toast(t('هذا الملف ليس نسخة احتياطية صالحة.'));
  const es = d.entries.map(e => ({ id: uid(), kind: e.kind, date: e.date, who: String(e.who || ''), no: String(e.no || ''), cat: String(e.cat || ''), note: String(e.note || ''), fixed: !!e.fixed, card: e.card, g: { 7: e.g[7], 19: e.g[19], 0: e.g[0] } })), id = cur.id;
  const mo = /^20\d\d-(0[1-9]|1[0-2])$/, dr = x => x === 'in' ? 'in' : 'out';
  const rs = (d.rules || []).filter(m => m.g && [m.g[7], m.g[19], m.g[0]].every(okN) && mo.test(m.from) && (!m.to || mo.test(m.to)) && m.day >= 1 && m.day <= 31).map(m => ({ id: uid(), twin: !!m.twin, dir: dr(m.dir), who: String(m.who || ''), cat: String(m.cat || ''), g: { 7: m.g[7], 19: m.g[19], 0: m.g[0] }, day: m.day, from: m.from, to: m.to || null }));
  const xs = (d.extras || []).filter(x => okN(x.amount) && x.amount && /^\d{4}-\d\d-\d\d$/.test(x.date)).map(x => ({ id: uid(), dir: dr(x.dir), date: x.date, who: String(x.who || ''), cat: String(x.cat || ''), amount: x.amount }));
  if (rs.length !== (d.rules || []).length || xs.length !== (d.extras || []).length) return toast(t('هذا الملف ليس نسخة احتياطية صالحة.'));
  const stock = Object.fromEntries(Object.entries(d.stock || {}).filter(([m, v]) => mo.test(m) && okN(v)));
  const run = () => act(async () => { await Store.restoreFile(id, { format: d.format, twin: !!d.twin, entries: es, rules: rs, extras: xs, stock, ...(Array.isArray(d.customers) ? { customers: d.customers } : {}), ...(Array.isArray(d.articles) ? { articles: d.articles } : {}), ...(d.profile ? { profile: d.profile } : {}) }); shops = await Store.shops(); }, restored);
  if (!cur.raw.length && !cur.rules.length && !cur.extras.length) return run();
  ask(t('استعادة هذا الملف؟'), `${t('تحل بيانات الملف (عدد الحركات:')} ${es.length + rs.length + xs.length}) ${t('محل بيانات المشروع الحالية. تُحفظ نسخة من الوضع الحالي أولاً، ويمكنك الرجوع إليها.')}`, t('استعادة'), run);
}

async function readFile(file) {
  if (reading && !reading.err) return; if (st.twin) return readX(file);
  const job = reading = { p: 0 }, shop = cur.id, kind = st.draft.kind;
  if (photo.startsWith('blob:')) URL.revokeObjectURL(photo);
  if (!extOf(file)) { photo = ''; attach = null; render(); return toast(t('نوع الملف غير مدعوم. استخدم صورة أو PDF أو XML.')); }
  photo = file.type.startsWith('image/') ? URL.createObjectURL(file) : ''; attach = file;
  render();
  try {
    const r = await Reader.read(file, p => { job.p = p; if (reading === job) status(); });
    if (reading !== job || cur?.id !== shop) return;
    reading = null; const d = st.draft;
    Object.assign(d, { kind: d.kind === 'sale' ? kind : d.kind, who: d.kind === 'sale' ? '' : r.who, no: r.no, date: r.date && r.date <= today() ? r.date : d.date, g7: back(r.g[7]), g19: back(r.g[19]), g0: back(r.g[0]) });
    const old = r.no && P().entries.find(e => e.id !== d.id && e.kind === d.kind && e.no === r.no && e.who === d.who);
    d.hint = d.kind === 'purchase' && (r.kind === 'expense' || r.kind === 'sale') ? r.kind : ''; d.hcat = catOf(r.who) || r.cat || '';
    if (!d.cat && d.kind === 'expense') d.cat = d.hcat;
    d.msg = old ? `${t('تنبيه: هذه الفاتورة محفوظة سابقاً بتاريخ')} ${dm(old.date)}. ${t('لا تحفظها مرتين.')}` : !r.total ? t('تعذّر العثور على المبالغ. أدخلها يدوياً أو جرّب صورة أوضح.') : r.exact && r.sure ? t('فاتورة إلكترونية: أُخذت المعلومات منها مباشرة. راجعها ثم احفظ.') : r.sure ? t('تمت قراءة الفاتورة، والمجموع مطابق للضريبة. قارن الأرقام بالفاتورة ثم احفظ.') : t('تمت قراءة الفاتورة، لكن تقسيم الضريبة غير مؤكد. راجع مبالغ 7 و19 بالمئة قبل الحفظ.');
    if (r.date > today()) d.msg += t(' تاريخ الفاتورة في المستقبل، فوُضع تاريخ اليوم.');
    if (!r.date) d.msg += t(' لم يُعثر على التاريخ، فيُرجى مراجعته.');
    if (st.view === 'add') render(1);
  } catch (e) { console.error(e); if (reading === job) { reading = { err: t('تعذّرت قراءة هذا الملف. جرّب صورة أوضح (JPG أو PNG) أو PDF، أو أدخل الأرقام يدوياً.') }; status(); } }
}

// في التوأم يكفي المجموع والتاريخ والاسم، والصورة لا تُحفظ
async function readX(file) {
  const job = reading = { p: 0 }, shop = cur.id;
  if (photo.startsWith('blob:')) URL.revokeObjectURL(photo); photo = '';
  if (!extOf(file)) { reading = null; render(); return toast(t('نوع الملف غير مدعوم. استخدم صورة أو PDF أو XML.')); }
  photo = file.type.startsWith('image/') ? URL.createObjectURL(file) : ''; render();
  try {
    const r = await Reader.read(file, p => { job.p = p; if (reading === job) status(); }); if (reading !== job || cur?.id !== shop || !st.twin) return;
    reading = null; const d = st.x, sum = r.total || C.sum(Object.values(r.g || {}), x => x || 0);
    Object.assign(d, { who: r.who || d.who, date: r.date && r.date <= today() ? r.date : d.date, amount: sum ? back(sum) : d.amount });
    if (d.kind === 'expense' && !d.cat) d.cat = xcatOf(d.who) || r.cat || '';
    d.msg = (sum ? t('قُرئ المبلغ الإجمالي. قارنه بالفاتورة ثم احفظ.') : t('تعذّر العثور على المبلغ. أدخله يدوياً أو جرّب صورة أوضح.')) + (r.date ? '' : t(' لم يُعثر على التاريخ، فيُرجى مراجعته.'));
    if (st.view === 'add') render(1);
  } catch (e) { console.error(e); if (reading === job) { reading = { err: t('تعذّرت قراءة هذا الملف. جرّب صورة أوضح (JPG أو PNG) أو PDF، أو أدخل الأرقام يدوياً.') }; status(); } }
}
const xcatOf = who => who && P().extras.filter(x => x.dir === 'out' && x.cat && x.cat !== GOODS && x.who.toLowerCase() === who.toLowerCase()).sort((a, b) => b.date.localeCompare(a.date))[0]?.cat || '';

// الفاتورة نفسها محفوظة؟ الرقم أو الاسم، مع التاريخ والمبلغ نفسه
const same = e => (e.no || e.who) && P().raw.find(x => x.id !== e.id && x.kind === e.kind && x.date === e.date && x.no === e.no && x.who === e.who && C.gross(x) === C.gross(e));
const seeIt = { label: t('عرض'), run: () => { $('toast').hidden = true; st.f = 'all'; st.q = ''; go('entries'); } };
function submitEntry() {
  const d = st.draft; d.cat = canon(d.cat); const g = { 7: parse(d.g7), 19: parse(d.g19), 0: parse(d.g0) }, card = d.kind === 'sale' ? parse(d.card) : 0, er = [];
  document.querySelectorAll('#form [aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
  const bad = (id, x) => { $(id)?.setAttribute('aria-invalid', 'true'); er.push([id, x]); };
  for (const k of [7, 19, 0]) if (Number.isNaN(g[k])) bad('g' + k, t('يوجد مبلغ غير صحيح. اكتبه بهذا الشكل: 1234,56'));
  if (Number.isNaN(card)) bad('card', t('مبلغ البطاقة غير صحيح.'));
  if (!d.date || d.date > today()) bad('date', t('اختر تاريخاً صحيحاً ليس في المستقبل.'));
  if (!er.length && !(g[7] + g[19] + g[0])) bad('g7', t('أدخل مبلغاً واحداً على الأقل.'));
  if (!er.length && card > g[7] + g[19] + g[0]) bad('card', t('المدفوع بالبطاقة أكبر من مجموع المبيعات.'));
  if (d.kind !== 'sale' && !d.id && d.later && !d.due) bad('due', t('اختر التاريخ.'));
  if (d.kind === 'expense' && !d.cat) bad('cat', t('اختر نوع المصروف.'));
  if (er.length) { $('err').textContent = er[0][1]; $('err').hidden = false; $(er[0][0])?.focus(); return; }
  const twinOf = !d.id && !d.monthly && !d.sure && same({ id: '', kind: d.kind, date: d.date, who: d.kind === 'sale' ? '' : d.who.trim(), no: d.no.trim(), g });
  if (twinOf) return ask(t('هذه الحركة محفوظة سابقاً'), `${KIND[d.kind]}${t('، ')}${esc(twinOf.who || twinOf.no)}${t('، ')}${dm(twinOf.date)} <bdi>${twinOf.date.slice(0, 4)}</bdi>${t('، ')}${eur(C.gross(twinOf))}.<br>${t('إذا حفظتها مرة ثانية تُحسب مرتين في الأرباح والضريبة.')}`, t('حفظها مرة ثانية'), () => { d.sure = true; submitEntry(); });
  if (d.kind === 'expense' && d.monthly && !d.id) {
    const p = P(), m = { id: uid(), twin: false, dir: 'out', who: d.who.trim(), cat: d.cat, g, day: +d.date.slice(8), from: d.date.slice(0, 7), to: null };
    const att = attach, src = attSrc; return act(async () => { await putRules(p, [m]); if (att) await addFile(p, att, { ...metaOf({ ...m, kind: 'expense', no: d.no.trim(), date: d.date }), entry: null }); await used(src); }, () => { clearPhoto(); st.draft = blank('expense'); render(1); toast(t('تم الحفظ، ويُحتسب المبلغ تلقائياً كل شهر'), () => delRule(p, m.id)); });
  }
  const p = P(), e = { id: d.id || (d.nid ||= uid()), kind: d.kind, date: d.date, who: d.kind === 'sale' ? '' : d.who.trim(), no: d.no.trim(), cat: d.kind === 'expense' ? d.cat : '', note: d.note, fixed: d.kind === 'expense' && d.fixed, card, g };
  const old = p.raw.find(x => x.id === e.id), twin = !old && e.kind === 'sale' && p.entries.some(x => x.kind === 'sale' && x.date === e.date);
  const att = attach, src = attSrc, later = d.kind !== 'sale' && !d.id && d.later ? d.due : ''; let saved;
  act(async () => { await putEntry(p, e); if (att) saved = await addFile(p, att, metaOf(e)); await used(src); if (later) await Dt.bill(p, e, later); }, () => { if (cur !== p) return; clearPhoto(); st.draft = blank(e.kind); seek(e.date); render(1); fly(e.kind); setTimeout(askNext, 1200); loadSpace(); toast(twin ? t('تم الحفظ، لكن يوجد الآن تقريران لليوم نفسه') : `${t('تم الحفظ في')} ${plain(perName('month', e.date))}`, async () => { if (saved) await delFile(p, saved); if (later) await Dt.del(p, e.id); await (old ? putEntry(p, old) : delEntry(p, e.id)); }, seeIt); });
}
const upsert = (l, e) => { const i = l.findIndex(x => x.id === e.id); if (i < 0) l.push(e); else l[i] = e; };
async function putEntry(p, e) {
  await Store.put(p.id, e); upsert(p.raw, e); mix(p);
  // اسم الملف يتبع بيانات حركته
  for (const f of p.files.filter(f => f.entry === e.id)) { const n = { ...f, ...metaOf(e) }; if (Export.fileName(n) !== Export.fileName(f) || n.grp !== f.grp) await setFile(p, n); }
}
async function delEntry(p, id) { await Store.del(p.id, id); p.raw = p.raw.filter(x => x.id !== id); mix(p); }
async function putRules(p, l) { await Store.putRules(p.id, l); l.forEach(m => upsert(p.rules, m)); mix(p); }
async function delRule(p, id) { await Store.delRule(p.id, id); p.rules = p.rules.filter(x => x.id !== id); mix(p); }
async function putExtra(p, x) { await Store.putExtras(p.id, [x]); upsert(p.extras, x); mix(p); }
async function delExtra(p, id) { await Store.delExtra(p.id, id); p.extras = p.extras.filter(x => x.id !== id); mix(p); }
const fail = (box, id, x) => { $(box).textContent = x; $(box).hidden = false; $(id)?.setAttribute('aria-invalid', 'true'); $(id)?.focus(); };
function submitRule() {
  const d = st.rule, p = P(), tw = st.twin; d.cat = canon(d.cat, tw ? d.dir : ''); const g = { 7: tw ? 0 : parse(d.g7), 19: tw ? 0 : parse(d.g19), 0: parse(d.g0) }, bad = [7, 19, 0].find(k => Number.isNaN(g[k]));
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
function setX(k) { const d = st.x, n = xblank(k); if (d.kind === k) return; Object.assign(d, { kind: k, dir: n.dir, cat: n.cat }); render(); }
function submitExtra() {
  const d = st.x, p = P(); d.cat = XCAT[d.kind] || canon(d.cat, d.dir); const amount = parse(d.amount);
  document.querySelectorAll('#xform [aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
  if (!d.date || d.date > today()) return fail('xerr', 'xdate', t('اختر تاريخاً صحيحاً ليس في المستقبل.'));
  if (!d.cat) return fail('xerr', 'xcat', t('اختر النوع.'));
  if (!amount) return fail('xerr', 'xamount', t('أدخل المبلغ بهذا الشكل: 1234,56'));
  // المبلغ نفسه في اليوم نفسه موجود، هنا أو في الحساب الأساسي؟
  const dup = !d.id && !d.monthly && !d.sure && twinList(p).find(e => !e.rule && e.dir === d.dir && e.date === d.date && e.amount === amount);
  if (dup) return ask(t('هذه الحركة محفوظة سابقاً'), `${esc(dup.who || L(dup.cat))}${t('، ')}${dlong(dup.date)}${t('، ')}${eur(dup.amount)}${dup.main ? t('، من الحساب الأساسي') : ''}.<br>${t('إذا حفظتها مرة ثانية تُحسب مرتين.')}`, t('حفظها مرة ثانية'), () => { d.sure = true; submitExtra(); });
  const done = (undo, x = t('تم الحفظ')) => () => { clearPhoto(); st.x = xblank(d.kind); if (!d.monthly) seek(d.date); render(1); fly(d.dir === 'in' ? 'sale' : 'expense'); toast(x, undo); };
  if (!XCAT[d.kind] && d.monthly && !d.id) { const m = { id: uid(), twin: true, dir: d.dir, who: d.who.trim(), cat: d.cat, g: { 7: 0, 19: 0, 0: amount }, day: +d.date.slice(8), from: d.date.slice(0, 7), to: null }; return act(() => putRules(p, [m]), done(() => delRule(p, m.id), t('تم الحفظ، ويُحتسب المبلغ تلقائياً كل شهر'))); }
  const old = p.extras.find(x => x.id === d.id), x = { id: d.id || uid(), dir: d.dir, date: d.date, who: d.who.trim(), cat: d.cat, amount };
  act(() => putExtra(p, x), done(() => old ? putExtra(p, old) : delExtra(p, x.id)));
}
async function setStock(p, m, v) { await Store.setStock(p.id, m, v); if (v == null) delete p.stock[m]; else p.stock[m] = v; }

document.addEventListener('click', ev => {
  const sl = ev.target.closest('[data-slice]'); if (sl) return slice(sl.dataset.slice); if (ev.target.closest('#wheel')) { const b = wh?.btn.getBoundingClientRect(); return b && ev.clientX >= b.left && ev.clientX <= b.right && ev.clientY >= b.top && ev.clientY <= b.bottom ? slice('') : shut(); }
  const el = ev.target.closest('button,a'); if (!el) return; const s = el.dataset;
  if (el.matches('#nav a') && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) { ev.preventDefault(); return wheel(el, !ev.detail); }
  if (el.id === 'back') { if (depth > 1) history.back(); else go(isSet() || st.view === 'profile' ? 'business' : st.view === 'card' ? 'profile' : 'home'); }
  else if (el.id === 'refresh') refresh();
  else if (s.pref) { const [k, v] = s.pref.split(':'); if (Prefs[k] === v) return; Prefs.set(k, v); if (k === 'lang') { try { sessionStorage.setItem('sandook-quick', 1); } catch {} return location.reload(); } render(); }
  else if ('print' in s) print();
  else if ('bmake' in s) { const id = cur.id; act(() => Store.makeBackup(id), () => { loadBk(); toast(t('تم إنشاء نسخة احتياطية'), null, OK); }); }
  else if (s.bk) { const x = bk?.find(i => i.id === s.bk); if (x) { $('dlg').innerHTML = `<h2>${t('نسخة')} ${stamp(x.at)}</h2><p class="soft">${BK[x.kind]}${t('، عدد الحركات:')} <bdi>${x.items}</bdi></p><div class="acts"><button class="btn" data-brest="${esc(x.id)}">${t('استعادة')}</button><button class="btn alt" data-bdown="${esc(x.id)}">${t('تنزيل')}</button>${Store.admin ? `<button class="btn no" data-bdel="${esc(x.id)}">${t('حذف')}</button>` : ''}<button class="btn alt" data-close>${t('إغلاق')}</button></div>`; $('dlg').showModal(); } }
  else if (s.brest) { const x = bk.find(i => i.id === s.brest); ask(t('استعادة هذه النسخة؟'), `${t('تعود بيانات المشروع إلى ما كانت عليه في')} ${stamp(x.at)}. ${t('تُحفظ نسخة من الوضع الحالي أولاً، ويمكنك الرجوع إليها.')}`, t('استعادة'), () => act(async () => { await Store.restoreBackup(x.id); shops = await Store.shops(); }, restored)); }
  else if (s.bdown) { const x = bk.find(i => i.id === s.bdown), n = cur.name; $('dlg').close(); act(async () => { const d = await Store.backupData(x.id); download(fileName(n, C.iso(new Date(x.at))), JSON.stringify(d), 'application/json'); noteDown(); }, () => { render(); toast(t('تم تنزيل النسخة الاحتياطية'), null, OK); }); }
  else if (s.bdel) { const x = bk.find(i => i.id === s.bdel); ask(t('حذف هذه النسخة؟'), `${t('تُحذف نسخة')} ${stamp(x.at)} ${t('نهائياً. لا تتأثر بيانات المشروع.')}`, t('حذف نهائي'), () => act(() => Store.delBackup(x.id), () => { loadBk(); toast(t('تم حذف النسخة'), null, OK); }), true); }
  else if (el.id === 'shop' || 'switch' in s) { $('dlg').innerHTML = `<h2>${t('تبديل المشروع')}</h2><ul class="list">${shops.map(shopRow).join('')}</ul><div class="acts"><button class="btn" data-manage>${t('إدارة المشاريع')}</button><button class="btn alt" data-close>${t('إغلاق')}</button></div>`; $('dlg').showModal(); }
  else if ('close' in s) $('dlg').close();
  else if ('manage' in s) { $('dlg').close(); go('s-projects'); }
  else if (s.shop) { if (s.shop === cur.id && 'tw' in s === st.twin) { $('dlg').close(); go('home'); } else change(s.shop, 'home', 'tw' in s); }
  else if ('main' in s) change(cur.id, 'add');
  else if (s.twin) { const on = s.twin === '1', id = cur.id; act(async () => { await Store.setTwin(id, on); shops = await Store.shops(); }, () => change(id, on ? 'home' : 's-twin', on).then(() => toast(on ? t('تم إنشاء الحساب التوأم') : t('أُخفي الحساب التوأم، وبياناته محفوظة')))); }
  else if (s.rule) { const m = P().rules.find(x => x.id === s.rule); if (m) { const now = today().slice(0, 7); st.rule = { id: m.id, dir: m.dir, who: m.who, cat: m.cat, g7: back(m.g[7]), g19: back(m.g[19]), g0: back(m.g[0]), day: String(m.day), from: m.from > now || lastRuleMonth(m) ? m.from : now, to: m.to || '' }; go('fixed'); } }
  else if (s.rdir) { st.rule.dir = s.rdir; st.rule.cat = ''; render(); }
  else if ('rnew' in s) { st.rule = rblank(); render(1); }
  else if ('rdel' in s) { const p = P(), m = p.rules.find(x => x.id === st.rule.id); if (m) act(() => delRule(p, m.id), () => { st.rule = rblank(); render(1); toast(t('حُذف المبلغ من جميع الأشهر'), () => putRules(p, [m])); }); }
  else if (s.xkind) setX(s.xkind);
  else if ('xnew' in s) { clearPhoto(); st.x = xblank(); render(1); }
  else if (s.xedit) { const x = P().extras.find(i => i.id === s.xedit); if (x) { clearPhoto(); st.x = { ...x, kind: xkind(x), amount: back(x.amount), monthly: false, msg: '' }; go('add'); } }
  else if ('xdel' in s) { const p = P(), x = p.extras.find(i => i.id === st.x.id); if (x) act(() => delExtra(p, x.id), () => { st.x = xblank(); go('entries'); toast(t('تم حذف الحركة'), () => putExtra(p, x)); }); }
  else if (s.unit) { st.unit = s.unit; render(0, 1); }
  else if (s.step) { const d = C.shift(st.unit, st.at, +s.step); st.at = d > today() ? today() : d; if (C.range(st.unit, today())[0] === C.range(st.unit, st.at)[0]) st.at = today(); render(0, 1); }
  else if (s.month) { st.unit = 'month'; st.at = s.month === today().slice(0, 7) ? today() : s.month + '-01'; render(1); }
  else if (s.go) { [st.unit, st.at] = s.go.split(':'); if (C.range(st.unit, st.at)[1] >= today()) st.at = today(); render(1); }
  else if (s.pu) { setSpan(s.pu); render(0, 1); }
  else if (s.pstep) { const d = C.shift(st.pu, st.pat, +s.pstep); st.pat = C.range(st.pu, d)[1] >= today() ? today() : d; render(0, 1); }
  else if (s.pmonth) { st.pu = 'month'; st.pat = s.pmonth === today().slice(0, 7) ? today() : s.pmonth + '-01'; render(1); }
  else if (s.f) { st.f = s.f; st.show = 60; render(); }
  else if ('more' in s) { st.show += 60; render(); }
  else if (s.kind) { const d = st.draft; d.kind = s.kind; if (s.kind === 'expense' && !d.cat) d.cat = d.hcat || ''; if (s.kind === 'sale') d.who = ''; render(); }
  else if (s.fill) { st.draft = { ...blank('sale'), date: s.fill }; go('add'); }
  else if (s.edit && Inv.has(s.edit)) Inv.open(s.edit);
  else if (s.edit) { const e = P().entries.find(x => x.id === s.edit); clearPhoto(); st.draft = { ...blank(), ...e, g7: back(e.g[7]), g19: back(e.g[19]), g0: back(e.g[0]), card: back(e.card) }; delete st.draft.g; go('add'); }
  else if ('new' in s) { clearPhoto(); st.draft = blank(st.draft.kind); render(1); }
  else if ('del' in s) { const p = P(), e = p.entries.find(x => x.id === st.draft.id); if (e) act(() => delEntry(p, e.id), () => { st.draft = blank(e.kind); go('entries'); toast(t('تم حذف الحركة'), () => putEntry(p, e)); }); }
  else if (fileClick(el, s)) return;
  else if ('try' in s) { fetch((st.twin ? st.x : st.draft).kind === 'expense' ? 'beleg.png' : 'rechnung.png').then(r => r.blob()).then(b => readFile(new File([b], 'rechnung.png', { type: 'image/png' }))).catch(() => { reading = { err: t('تعذّر فتح الفاتورة الوهمية. حاول مرة أخرى.') }; status(); }); }
  else if ('out' in s) Store.signOut().then(leave, leave);
  else if ('again' in s) enter();
  else if ('pass' in s) signIn(() => Store.signInPasskey());
  else if ('addkey' in s) act(() => Store.addPasskey(), () => { toast(t('تم تفعيل البصمة أو الوجه على هذا الجهاز'), null, OK); loadExtra(); });
  else if (s.delkey) act(() => Store.delPasskey(s.delkey), () => { toast(t('تمت الإزالة'), null, OK); loadExtra(); });
  else if (s.kick) { const id = cur.id, m = extra?.members.find(x => x.user_id === s.kick); act(() => Store.removeMember(id, s.kick), () => { loadExtra(); toast(t('أُلغيت الصلاحية'), async () => { await Store.addMember(id, m.email); loadExtra(); }); }); }
  else if ('backup' in s) { download(fileName(cur.name, today()), JSON.stringify({ format: 'ali-markt-1', name: cur.name, at: new Date().toISOString(), twin: cur.twin, entries: cur.raw, rules: cur.rules, extras: cur.extras, stock: cur.stock, customers: cur.inv.customers, articles: cur.inv.articles, profile: cur.inv.profile }), 'application/json'); noteDown(); render(); toast(t('تم تنزيل النسخة الاحتياطية'), null, OK); }
});
async function signIn(f) {
  if (busy) return; busy = true; if ($('gerr')) $('gerr').textContent = t('جارٍ الدخول…');
  try { await f(); busy = false; await enter(); } catch (e) { busy = false; if ($('gerr')) $('gerr').textContent = why(e); }
}
document.addEventListener('input', ev => {
  const i = ev.target; if (i.tagName === 'SELECT' && i.value === NEW) return writeCat(i);
  if (i.id === 'q') { st.q = i.value; st.show = 60; const at = i.selectionStart; render(); const q = $('q'); q.focus(); q.setSelectionRange(at, at); }
  else if (i.form?.id === 'rform') { const k = i.id.replace(/^r/, ''); if (k in st.rule) st.rule[k] = i.value; }
  else if (i.form?.id === 'xform') { const k = i.id.slice(1); if (k in st.x) st.x[k] = i.type === 'checkbox' ? i.checked : i.value; }
  else if (i.dataset.upcount) { const x = st.up.find(u => u.id === i.dataset.upcount); if (x) x.count = i.checked; }
  else if (i.dataset.upgrp) { const x = st.up.find(u => u.id === i.dataset.upgrp); if (x) { if ((x.grp === 'doc') !== (i.value === 'doc')) x.wait = true; x.grp = i.value; render(); if (x.wait && !qBusy) queue([]); } }
  else if (i.dataset.up) { const [id, k] = i.dataset.up.split(':'), x = st.up.find(u => u.id === id); if (x) { x[k] = i.value; const n = $('un-' + id); if (n) n.innerHTML = upName(x); } }
  else if (i.form?.id === 'form' && i.id in st.draft) { st.draft[i.id] = i.type === 'checkbox' ? i.checked : i.value; sumup(); }
});
document.addEventListener('change', ev => {
  const i = ev.target;
  if (i.id === 'file' && i.files[0]) readFile(i.files[0]);
  else if (i.id === 'pa' || i.id === 'pb') { if (!i.value) return; st[i.id] = i.value > today() ? today() : i.value; if (st.pa > st.pb) st[i.id === 'pa' ? 'pb' : 'pa'] = st[i.id]; render(); }
  else if (i.id === 'who' && st.draft.kind === 'expense' && !st.draft.cat) { const c = catOf(i.value.trim()); if (c && $('cat')) { st.draft.cat = c; $('cat').value = c; } }
  else if (i.id === 'ups' && i.files.length) { queue([...i.files]); i.value = ''; }
  else if (i.dataset.stock) { const m = i.dataset.stock, v = i.value.trim() ? parse(i.value) : null, p = P(), old = p.stock[m] ?? null; if (Number.isNaN(v)) { i.setAttribute('aria-invalid', 'true'); toast(t('اكتب المبلغ بهذا الشكل: 18000 أو 18.000,00')); return; } act(() => setStock(p, m, v), () => { render(); toast(t('تم حفظ الجرد'), () => setStock(p, m, old)); }); }
});
document.addEventListener('submit', ev => {
  ev.preventDefault();
  if (ev.target.id === 'form') submitEntry();
  const id = ev.target.id;
  if (id === 'rform') submitRule();
  if (id === 'fedit') submitFile();
  if (id === 'advform') prepare();
  if (id === 'ppform') linkPP();
  if (id === 'payform') { const l = $('plink').value.trim(); if (l && !/^https:\/\/(www\.)?(paypal\.com|paypal\.me)\/\S+$/.test(l)) { $('plink').focus(); return toast(t('الصق رابط باي بال كاملاً، ويبدأ بـ https://')); } act(async () => { await Store.setPayLink(l); pay = l; }, () => { render(); toast(t('تم حفظ رابط الدفع'), null, OK); }); }
  if (id === 'clform') linkCloud();
  if (id === 'xform') submitExtra();
  if (id === 'login') signIn(() => Store.signIn($('mail').value.trim(), $('pw').value));
  if (id === 'newshop') { const n = $('nname').value.trim(), k = $('nkind').value.trim(); if (!n) { $('nname').focus(); return toast(t('أدخل اسم المشروع أولاً')); } let nid; act(async () => { nid = await Store.addShop(n, k); shops = await Store.shops(); }, () => openShop(nid).then(() => toast(t('أُضيف المشروع وهو جاهز للاستخدام'), null, OK))); }
  if (id === 'newmember') { const m = $('mmail').value.trim(), b = cur.id; if (!m) return $('mmail').focus(); let found; act(async () => { found = await Store.addMember(b, m); }, () => { toast(found ? t('مُنحت الصلاحية') : t('لا يوجد حساب بهذا البريد. أنشئ الحساب أولاً.')); if (found) { if ($('mmail')) $('mmail').value = ''; loadExtra(); } }); }
  if (id === 'pwform') { const a = $('pw0').value, b = $('pw1').value; if (b.length < 12) { $('pw1').focus(); return toast(t('يجب أن تتكون كلمة المرور من 12 حرفاً على الأقل')); } act(() => Store.setPassword(a, b), () => { render(); toast(t('تم تغيير كلمة المرور، وأُغلقت الجلسات على الأجهزة الأخرى'), null, OK); }); }
});
document.addEventListener('keydown', ev => { if (ev.target.tagName === 'LABEL' && ev.target.getAttribute('role') === 'button' && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); $(ev.target.htmlFor).click(); } });
for (const x of ['dragover', 'dragleave', 'drop']) document.addEventListener(x, ev => { const d = $('drop'); if (!d) return; ev.preventDefault(); d.classList.toggle('over', x === 'dragover'); if (x === 'drop' && ev.dataTransfer.files[0]) /^(files|doc)$/.test(st.view) ? queue([...ev.dataTransfer.files]) : readFile(ev.dataTransfer.files[0]); });
const route = () => { shut(); if (!signedIn) return; const v = location.hash.slice(1); st.view = (st.twin ? TV : V)[v] ? v : 'home'; if (history.state?.n == null) history.replaceState({ n: ++depth }, ''); else depth = history.state.n; $('dlg').close(); render(1); extras(); };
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
setInterval(lock, 30e3); setInterval(() => { if (!document.hidden) recheck(); }, 15 * 60e3);
document.addEventListener('visibilitychange', async () => {
  if (!document.hidden && signedIn && !idle()) { checkIn(); recheck(); }
  if (!document.hidden && signedIn && Date.now() - loadedAt > 60e3) checkNew();
  if (document.hidden || !signedIn || lock() || Store.demo || !cur || busy || locked() || /add|fixed|^inv-|^profile$|^offer$|^dates$/.test(st.view) || Date.now() - loadedAt < 60e3) return;
  const p = cur; try { const d = await Store.load(p.id); if (cur === p && !busy && !/add|fixed|^inv-|^profile$|^offer$|^dates$/.test(st.view)) { Object.assign(p, d); mix(p); loadedAt = Date.now(); if (!document.activeElement?.matches('input')) render(); } } catch (e) { why(e); }
});
const Inv = InvoiceUI({ C, $, esc, eur, nf, parse, back, uid, P, st, V, render, redraw: () => redraw(), go: v => go(v), act, ask, toast, OK, head, svg, dm, dlong, today, download, why, mix, addFile, upsert: (l, e) => upsert(l, e), offerPic: (c, p) => Off.pic(c, p), cardTop: () => Kd.top() });
const Kd = CardUI({ $, esc, P, st, V, render, act, ask, toast, OK, head, today, download, why, prof: () => Inv.prof() });
const Off = OffersUI({ C, $, esc, nf, parse, back, uid, P, st, V, render, redraw: () => redraw(), go: v => go(v), act, ask, toast, OK, head, svg, dfull, today, download, why, prof: () => Inv.prof() });
const Dt = DatesUI({ C, $, esc, eur, parse, back, uid, P, st, V, render, redraw: () => redraw(), act, ask, toast, OK, head, dfull, dlong, today, download, ics: Off.ics, late: Inv.late, go: v => go(v) });
navigator.serviceWorker?.register('sw.js').catch(e => console.warn(e));
(async () => {
  if (!Store.demo && top !== self) { $('view').textContent = t('افتح البرنامج من رابطه المباشر.'); return; }
  document.title = Prefs.lang === 'ar' ? /*raw*/ 'صندوق' : 'SunDooK'; $('demo').textContent = t('نسخة تجريبية. جميع الأرقام وهمية وتُحفظ في هذا المتصفح فقط، فلا تُدخل بيانات حقيقية.'); $('demo').hidden = !Store.demo; $('demo').classList.toggle('on', Store.demo);
  let quick = false; try { quick = !!sessionStorage.getItem('sandook-quick'); sessionStorage.removeItem('sandook-quick'); } catch {} introAt = quick ? -INTRO : 0; // يُحسب الوقت من لحظة فتح الصفحة
  try {
    const user = await Store.init(leave);
    if (user && !idle()) await enter();
    else { if (user) await Store.signOut().catch(() => {}); leave(); }
  } catch (e) { $('view').innerHTML = `<div class="gate"><h1>${t('تعذّر فتح البرنامج')}</h1><p>${why(e)}</p></div>`; }
  introEnd();
})();
}
