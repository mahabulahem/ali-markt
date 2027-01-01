// الوضع السهل: سؤال واحد في كل شاشة، وأزرار كبيرة، ومراجعة قبل الحفظ. يعمل على البيانات نفسها
window.EasyUI = X => {
const { C, $, esc, eur, L, M, dm, dfull, today, P, st, act, toast, OK, go, uid, payOf, svg } = X;
const parse = s => X.parse(String(s).replace(/,$/, '')), back = c => X.back(c).replace(/\./g, '');
const HK = 'sandook-helper', PER = 15; let w = null, last = null, shown = PER, helper = {}, pick = null; try { helper = JSON.parse(localStorage.getItem(HK)) || {}; } catch {}
const on = () => Prefs.easy === 'on', view = () => location.hash.slice(1), T = () => today();
const val = k => parse(w[k] || '') || 0, sum = () => val('g7') + val('g19') + val('g0');
const nameOf = e => e.kind === 'sale' ? X.Inv().has(e.id) ? e.who || t('فاتورة بيع') : t('مبيعات') : e.who || L(e.cat) || t('بضاعة للمتجر');
const auto = s => `<span dir="auto">${esc(s)}</span>`;
const dayName = d => d === T() ? t('اليوم') : d === C.addDays(T(), -1) ? t('أمس') : dfull(d);
const till = d => P().raw.find(e => e.kind === 'sale' && e.date === d && !X.Inv().has(e.id) && !C.isMonthly(e));

// أجزاء الشاشة
const big = (act, icon, label, sub = '', cls = '') => `<button type="button" class="ezb ${cls}" data-ez="${act}">${icon ? svg(icon) : ''}<span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span></button>`;
const page = (title, body, o = {}) => `<div class="ez ${o.cls || ''}">${o.home ? '' : `<div class="ezbar"><button type="button" data-ez="back">${svg('back')}<b>${t('رجوع')}</b></button><button type="button" data-ez="home">${svg('home')}<b>${t('الرئيسية')}</b></button></div>`}<div class="ezq"><h1 id="ezh" tabindex="-1">${title}</h1>${o.sub ? `<p>${o.sub}</p>` : ''}</div>${body}</div>`;
const pad = (k, o = w) => `<output class="ezamt" id="ezamt" aria-live="polite">${amt(o[k])}</output><p id="ezerr" class="red" role="alert" hidden></p><div class="ezpad" dir="ltr">${[...'123456789', ',', '0', 'x'].map(c => `<button type="button" data-ezk="${c}" ${c === 'x' ? `aria-label="${t('مسح')}"` : ''}>${c === 'x' ? '⌫' : c}</button>`).join('')}</div>`;
const amt = v => `<bdi>${v ? esc(v.replace(/^\d+/, x => x.replace(/\B(?=(\d{3})+$)/g, '.'))) : '0'} €</bdi>`;
const next = (label = t('التالي')) => big('next', '', label, '', 'main');

const FOUR = [['b7', t('نقداً'), 7, 'Bar 7,00 %'], ['b19', t('نقداً'), 19, 'Bar 19,00 %'], ['c7', t('بطاقة'), 7, 'EC-Zahlung 7,00 %'], ['c19', t('بطاقة'), 19, 'EC-Zahlung 19,00 %']], PK = ['b7', 'b19', 'c7', 'c19', 'b0', 'c0'];
// الأرقام الأربعة هي الأصل، ومنها مبالغ الحركة وحصة البطاقة
const sync = () => { const p = Object.fromEntries(PK.map(k => [k, val(k)])), s = C.paySum(p); for (const k of [7, 19, 0]) w['g' + k] = back(s.g[k]); w.card = back(s.card); w.note = [C.plainNote(w.note), C.payNote(p)].filter(Boolean).join(' | '); };
const spread = p => { for (const k of PK) w[k] = back(p[k]); sync(); };
const S = {
  // المبيعات
  's-day': { q: () => t('مبيعات أي يوم؟'), body: () => { const y = C.addDays(T(), -1), b = d => { const e = till(d); return big('day:' + d, 'day', dayName(d), e ? `${t('مسجّلة:')} ${eur(C.gross(e))}` : dm(d)); }; return b(T()) + b(y) + `<label class="ezb ezday" for="ezd">${svg('dates')}<span><b>${t('يوم آخر')}</b><input id="ezd" type="date" max="${T()}"></span></label>`; } },
  's-old': { q: () => t('مبيعات هذا اليوم مسجّلة'), sub: () => `${dayName(w.date)}${t('،')} ${eur(C.gross(till(w.date) || { g: { 7: 0, 19: 0, 0: 0 } }))}`, body: () => big('fix-old', 'entries', t('تصحيح المبلغ')) + big('back', 'day', t('اختيار يوم آخر')) },
  's-how': { q: () => t('كيف تُدخل المبيعات؟'), sub: () => dayName(w.date), body: () => shot(t('تصوير تقرير الصندوق')) + big('type', 'entries', t('كتابة الأرقام')) },
  // الأرقام الأربعة بترتيب جدول التقرير، ومع كل سؤال اسم سطره على الورقة
  ...Object.fromEntries(FOUR.map(([k, n, r, line], i) => ['s-' + k, { k, q: () => `${n} <bdi>${r} %</bdi> <small>${i + 1}/4</small>`, sub: () => `<bdi>${line}, Brutto</bdi>`, body: () => (w.msg ? `<p class="ezmsg">${w.msg}</p>` : '') + pad(k) + next() + big('zero', '', t('لا يوجد')) }])),
  // المدفوعات
  'p-what': { q: () => t('ماذا دفعت؟'), body: () => big('what:', 'projects', t('بضاعة للمتجر'), '', 'main') + `<div class="ezg">${CAT.map(c => big('what:' + c, '', L(c))).join('')}</div>` },
  'p-how': { q: () => t('هل لديك الفاتورة؟'), sub: () => what(), body: () => shot(t('نعم، تصوير الفاتورة')) + big('type', 'entries', t('لا، كتابة المبلغ')) },
  'p-amt': { k: 'amt', q: () => t('كم المبلغ؟'), sub: () => what(), body: () => `${w.msg ? `<p class="ezmsg">${w.msg}</p>` : ''}${pad('amt')}${next()}` },
  'p-rate': { q: () => t('ما الضريبة المكتوبة على الفاتورة؟'), sub: () => eur(val('amt')), body: () => `<div class="ezg">${big('rate:7', '', '<bdi>7 %</bdi>')}${big('rate:19', '', '<bdi>19 %</bdi>')}</div>${big('rate:both', '', t('الاثنتان معاً'))}${big('rate:0', '', t('لا توجد ضريبة'))}${big('rate:?', '', t('لا أعرف'))}` },
  'p-7': { k: 'g7', q: () => `${t('كم منها بضريبة')} <bdi>7 %</bdi>${t('؟')}`, sub: () => `${t('المجموع')} ${eur(val('amt'))}`, body: () => pad('g7') + next() },
  'p-pay': { q: () => t('من أين دفعت؟'), sub: () => eur(sum()), body: () => big('pay:cash', 'cash', t('من الصندوق'), `${t('الرصيد')} ${eur(Tl.bal('cash'))}`) + big('pay:bank', 'bank', t('من البنك'), `${t('الرصيد')} ${eur(Tl.bal('bank'))}`) },
  wait: { q: () => t('جارٍ قراءة الصورة…'), body: () => `<div class="meter"><i id="ezp" style="width:4%"></i></div>${w.url ? `<img class="ezimg" src="${w.url}" alt="">` : ''}` },
  check: { q: () => t('هل هذا صحيح؟'), body: () => { const r = (n, v, go) => `<li><span>${n}</span><b>${v}</b><button type="button" class="ezfix" data-ez="to:${go}" aria-label="${t('تغيير')}: ${n.replace(/<[^>]+>/g, '')}">${t('تغيير')}</button></li>`, sale = w.kind === 'sale';
    return `${w.msg ? `<p class="ezmsg">${w.msg}</p>` : ''}<ul class="ezl">${sale ? `${r(t('التاريخ'), dayName(w.date), 's-day')}${FOUR.map(([k, n, x]) => r(`${n} <bdi>${x} %</bdi>`, eur(val(k)), 's-' + k)).join('')}${val('g0') ? `<li><span>${t('دون ضريبة')}</span><b>${eur(val('g0'))}</b></li>` : ''}`
      : `${r(t('دفعت مقابل'), what(), 'p-what')}${w.who ? `<li><span>${t('الجهة')}</span><b>${auto(w.who)}</b></li>` : ''}<li><span>${t('التاريخ')}</span><b>${dayName(w.date)}</b><label class="ezfix"><input id="ezcd" type="date" max="${T()}" value="${w.date}" aria-label="${t('تغيير')}: ${t('التاريخ')}">${t('تغيير')}</label></li>${r(t('الدفع من'), w.pay === 'bank' ? t('البنك') : t('الصندوق'), 'p-pay')}${r(t('الضريبة'), taxName(), 'p-rate')}`}</ul>
<p class="ezsum"><span>${t('المجموع')}</span><b>${eur(sum())}</b>${sale ? '' : `<button type="button" class="ezfix" data-ez="to:p-amt" aria-label="${t('تغيير')}: ${t('المجموع')}">${t('تغيير')}</button>`}</p>${big('save', '', t('نعم، حفظ'), '', 'main')}`; } }
};
const CAT = /*raw*/ ['إيجار', 'رواتب', 'كهرباء وماء', 'هاتف وإنترنت', 'تأمين', 'صيانة وتنظيف', 'سيارة ونقل', 'أخرى'];
const NOTAX = /*raw*/ ['رواتب', 'تأمين'], UNSURE = /*raw*/ 'الضريبة غير مؤكدة';
const GUESS = t('توزيع مبلغ البطاقة بين 7 % و19 % تقديري. يُرجى مراجعته.');
const what = () => w.kind === 'purchase' ? t('بضاعة للمتجر') : esc(L(w.cat));
const taxName = () => w.unsure ? t('غير معروفة') : [val('g7') && '<bdi>7 %</bdi>', val('g19') && '<bdi>19 %</bdi>'].filter(Boolean).join(` ${t('و')} `) || t('دون ضريبة');
const shot = label => `<label class="ezb main" for="ezfile" tabindex="0" role="button">${svg('camera')}<span><b>${label}</b></span></label><input id="ezfile" class="vh" type="file" accept="image/jpeg,image/png,image/webp,application/pdf,.pdf,.xml">`;

function home() {
  const s = till(T()), y = C.addDays(T(), -1), sales = P().raw.filter(e => e.kind === 'sale' && !X.Inv().has(e.id)), monthly = sales.some(e => C.isMonthly(e) && e.date >= C.addDays(T(), -62)), miss = !monthly && C.day(y).getDay() && !till(y) && sales.some(e => e.date < y);
  return page(auto(P().name), `${X.sub()}${big('sale', 'profit', t('إدخال المبيعات'), s ? `${t('اليوم')} ${eur(C.gross(s))}` : miss ? t('لم تُدخل مبيعات أمس') : t('لم تُدخل مبيعات اليوم'), 'main')}${big('pay-new', 'card', t('إدخال مدفوعات'))}${P().open.length ? big('fix', 'entries', t('مصاريف ثابتة بانتظار التأكيد'), `${t('العدد:')} <bdi>${P().open.length}</bdi>${t('،')} ${eur(X.Fx.sum())}`) : ''}<div class="ezg ezt">${big('go:cash', 'cash', t('الصندوق'))}${big('win', 'profit2', t('كم ربحت؟'))}${big('list', 'entries', t('ما سجّلته'))}${big('go:tools', 'tools', t('الأدوات'))}</div>${big('help', 'business', t('الإعدادات والمساعدة'))}`, { home: 1, sub: dfull(T()) });
}
// اختيار المدة: شهر أو ربع أو سنة، ثم السابق والتالي
const PE = { win: { u: 'month', at: T() }, send: { u: 'month', at: T() }, tax: { u: 'quarter', at: T() }, mv: { u: 'month', at: T() } }, UN = { month: t('شهر'), quarter: t('ربع سنة'), year: t('سنة') };
const perBar = (k, us = Object.keys(UN)) => `${us.length > 1 ? `<div class="ezseg" role="group" aria-label="${t('الفترة')}">${us.map(u => `<button type="button" data-ez="per:${k}:${u}" aria-pressed="${PE[k].u === u}">${UN[u]}</button>`).join('')}</div>` : ''}<div class="ezmon"><button type="button" data-ez="pmv:${k}:-1">${svg('back')}<b>${t('السابق')}</b></button><button type="button" data-ez="pmv:${k}:1" ${C.range(PE[k].u, PE[k].at)[1] >= T() ? 'disabled' : ''}><b>${t('التالي')}</b>${svg('back')}</button></div>`;
function win() {
  const { u, at } = PE.win, [a, b] = C.range(u, at), r = C.profit(P(), a, b, T()), loss = r.profit < 0, any = r.sales || r.goods || r.costs, hi = Math.max(r.sales, r.goods + r.costs, 1), bar = (n, v, c) => `<div><dt>${n}</dt><dd>${eur(v)}</dd><span class="track"><i class="${c}" style="width:${(Math.max(0, v) / hi * 100).toFixed(1)}%"></i></span></div>`;
  return page(t('كم ربحت؟'), `${perBar('win')}
<section class="tag ezwin ${loss ? 'loss' : ''}"><h2>${X.perName(u, at)}</h2><p>${!any ? t('لا توجد أرقام لهذه المدة') : loss ? t('خسرت') : t('ربحت')}</p>${any ? `<strong>${eur(Math.abs(r.profit))}</strong>` : ''}</section>
${any ? `<dl class="flow">${bar(t('المبيعات'), r.sales, 'y')}${bar(t('البضاعة'), r.goods, '')}${bar(t('المصاريف'), r.costs, '')}</dl><p class="small soft">${t('دون ضريبة المبيعات')}</p>` : ''}`);
}
const list = () => { const l = P().raw.filter(e => e.date <= T()).sort((a, b) => b.date.localeCompare(a.date)); let d = ''; return page(t('ما سجّلته'), l.length ? `<div class="ezrows">${l.slice(0, shown).map(e => `${e.date === d ? '' : `<h2>${dayName(d = e.date)}</h2>`}${`<button type="button" class="ezrow" data-ez="open:${esc(e.id)}"><span>${auto(nameOf(e))}</span><b>${eur(e.kind === 'sale' ? C.gross(e) : -C.gross(e))}</b></button>`}`).join('')}</div>${l.length > shown ? big('more', '', t('عرض المزيد')) : ''}` : `<p class="ezmsg">${t('لا توجد حركات بعد.')}</p>`); };
function one() {
  const e = P().raw.find(x => x.id === pick); if (!e) return list(); const inv = X.Inv().has(e.id) || C.isMonthly(e);
  return page(auto(nameOf(e)), `<p class="ezsum"><span>${e.kind === 'sale' ? t('دخل') : t('دُفع')}</span><b>${eur(C.gross(e))}</b></p>${inv ? '' : `${big('edit', 'entries', t('تصحيح'))}${big('del', 'bin', t('حذف'), '', 'no')}`}`, { sub: dayName(e.date) });
}
const done = () => page(t('تم الحفظ'), `<div class="eztick"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></div><p class="ezsum"><span>${auto(last.name)}</span><b>${eur(last.v)}</b></p>${last.more || ''}${big('home', 'home', t('الرئيسية'), '', 'main')}${big('undo', 'refresh', t('تراجع عن الحفظ'))}`, { home: 1, sub: dayName(last.date) });
const tel = s => String(s || '').replace(/[^\d+]/g, '');
const help = () => page(t('الإعدادات والمساعدة'), `${tel(helper.tel) ? `<a class="ezb main" href="tel:${tel(helper.tel)}">${svg('phone')}<span><b>${t('اتصال بـ')} ${esc(helper.name || helper.tel)}</b><small><bdi>${esc(helper.tel)}</bdi></small></span></a>` : ''}${big('font', 'look', Prefs.size === 'xl' ? t('خط أصغر') : t('خط أكبر'))}${big('who', 'users', tel(helper.tel) ? t('تغيير رقم المساعد') : t('إضافة رقم للمساعدة'))}${X.many() ? `<button type="button" class="ezb" data-switch>${svg('projects')}<span><b>${t('تبديل المشروع')}</b></span></button>` : ''}${Store.demo || Store.admin ? '' : big('chat', 'users', t('خدمة العملاء'))}${big('off', 'business', t('الوضع المتطور'))}`);
const who = () => page(t('من يساعدك؟'), `<form id="ezwho" class="ezform"><label for="ezn">${t('الاسم')}<input id="ezn" autocomplete="off" maxlength="40" value="${esc(helper.name)}"></label><label for="ezt">${t('رقم الهاتف')}<input id="ezt" type="tel" dir="ltr" autocomplete="off" maxlength="30" value="${esc(helper.tel)}"></label><button class="ezb main"><span><b>${t('حفظ')}</b></span></button></form>`);
const fix = () => page(t('هل خُصمت هذه المصاريف؟'), X.Fx.easy() || `<p class="ezmsg">${t('لا توجد مصاريف بانتظار التأكيد.')}</p>${big('home', 'home', t('الرئيسية'), '', 'main')}`);
const PAGES = { fix, win, list, one, help, who };

// الصفحة تتبع العنوان بعد #، فيعمل زر الرجوع في الهاتف كما هو متوقع
function html() {
  const v = view().replace(/^e-/, ''); if (view().startsWith('e-')) { if (v === 'done' && last) return done(); if (PAGES[v]) return PAGES[v](); if (S[v] && w) return page(S[v].q(), S[v].body(), { sub: S[v].sub?.(), cls: S[v].k ? 'num' : '' }); }
  return home();
}
const to = v => go('e-' + v), dropPic = () => { if (w?.url) URL.revokeObjectURL(w.url); };
const start = kind => { dropPic(); w = { id: '', nid: uid(), kind, date: T(), who: '', no: '', cat: '', note: '', g7: '', g19: '', g0: '', b7: '', b19: '', b0: '', c7: '', c19: '', c0: '', card: '', amt: '', pay: '', file: null, url: '', msg: '', back: false }; };
const step = v => to(w.back ? 'check' : v);
function err(x) { const e = $('ezerr'); if (e) { e.textContent = x; e.hidden = false; } else toast(x); }
function setRate(r) { const a = val('amt'); w.unsure = r === '?'; w.rate = r; for (const k of ['g7', 'g19', 'g0']) w[k] = ''; if (r === 'both') return to('p-7'); w[r === '7' ? 'g7' : r === '19' ? 'g19' : 'g0'] = back(a); w.back || !w.pay ? step(w.pay ? 'check' : 'p-pay') : to('check'); }
function onNext(zero) {
  const v = view().slice(2), k = S[v]?.k; if (Tl.onNext(v) || !k) return; if (zero) w[k] = ''; else { const n = parse(w[k] || ''); if (!n) return err(t('أدخل المبلغ.')); }
  const at = FOUR.findIndex(x => 's-' + x[0] === v); if (at >= 0) { sync(); if (at < 3 && !w.back) return to('s-' + FOUR[at + 1][0]); return sum() ? to('check') : err(t('أدخل مبلغاً واحداً على الأقل.')); }
  if (v === 'p-7') { const a = val('amt'), x = val('g7'); if (x >= a) return err(t('يجب أن يكون المبلغ أصغر من المجموع.')); w.g19 = back(a - x); return to(w.pay ? 'check' : 'p-pay'); }
  if (v === 'p-amt') { if (NOTAX.includes(w.cat)) return setRate('0'); if (w.rate && w.rate !== 'both') return setRate(w.rate); to('p-rate'); }
}
async function photo(f) {
  if (!f || !w) return; if (!X.extOf(f)) return toast(t('نوع الملف غير مدعوم. استخدم صورة أو PDF أو XML.'));
  dropPic(); const job = w; w.file = f; w.url = f.type.startsWith('image/') ? URL.createObjectURL(f) : ''; w.msg = ''; const sale = w.kind === 'sale', type = sale ? 's-b7' : 'p-amt';
  if (!X.Tr().can('read')) return to(type); to('wait'); let r = null, guess = false, other = false;
  try { r = await Reader.read(f, p => { const b = $('ezp'); if (b && w === job) b.style.width = Math.max(4, p) + '%'; }); } catch (e) { console.error(e); }
  if (w !== job || view() !== 'e-wait') return;
  // إجمالي بلا نسب ضريبة لا يكفي للمبيعات: تُكتب الأرقام الأربعة من البداية
  if (r && sale && !r.split && !r.g[7] && !r.g[19]) r.g = { 7: 0, 19: 0, 0: 0 }, r.card = 0;
  if (r) { Object.assign(w, { no: r.no || '', who: sale ? '' : r.who || '', date: r.date && r.date <= T() && !sale ? r.date : w.date, g7: back(r.g[7]), g19: back(r.g[19]), g0: back(r.g[0]) }); 
    if (sale) { const e = { g: r.g, card: r.card || 0, note: r.split ? C.payNote(r.split) : '' }, p = C.payParts(e); spread(p); guess = !p.sure; if (r.split && r.date && r.date <= T() && r.date !== w.date) { w.date = r.date; other = true; } } }
  if (!r || !sum()) { w.msg = t('تعذّرت قراءة المبلغ. اكتبه من فضلك.'); return swap(type); }
  w.amt = back(sum()); w.rate = val('g7') && val('g19') ? 'both' : val('g7') ? '7' : val('g19') ? '19' : '0'; w.msg = guess ? GUESS : other ? `${t('تاريخ التقرير:')} ${dayName(w.date)}` : r.sure ? '' : t('قارن الأرقام بالورقة من فضلك.');
  if (sale && !r.split && !r.card) { w.msg = t('قارن الأرقام بالورقة من فضلك.'); return swap('s-b7'); } swap(sale ? 'check' : 'p-pay');
}
// تحل محل شاشة الانتظار، فلا يعود زر الرجوع إليها
const swap = v => { history.replaceState(history.state, '', '#e-' + v); X.route(); };
function save(sure) {
  if (w.kind === 'sale') sync(); const p = P(), g = { 7: val('g7'), 19: val('g19'), 0: val('g0') }, old = w.id && p.raw.find(e => e.id === w.id); if (!sum()) return;
  const e = { fixed: false, ...old, id: w.id || w.nid, kind: w.kind, date: w.date, who: w.who, no: w.no, cat: w.kind === 'expense' ? w.cat : '', note: w.unsure ? UNSURE : w.note === UNSURE ? '' : w.note, card: w.kind === 'sale' ? val('card') : 0, pay: w.kind === 'sale' ? 'cash' : w.pay || payOf(w.kind, w.who), g };
  const dup = !old && !sure && (w.kind === 'sale' ? till(w.date) : X.same(e) || p.raw.find(x => x.kind === e.kind && x.date === e.date && x.cat === e.cat && !e.no && !e.who && C.gross(x) === C.gross(e)));
  if (dup) return X.ask(t('هذه الحركة محفوظة سابقاً'), `${auto(nameOf(dup))}${t('،')} ${dayName(dup.date)}${t('،')} ${eur(C.gross(dup))}`, t('حفظها مرة ثانية'), () => save(1), false, t('إلغاء'));
  const f = w.file; let file; act(async () => { await X.putEntry(p, e); if (f) file = await X.addFile(p, f, X.metaOf(e)); }, () => { dropPic(); w = null; finish({ name: nameOf(e), v: C.gross(e), date: e.date, undo: async () => { if (file) await X.delFile(p, file); await (old ? X.putEntry(p, old) : X.delEntry(p, e.id)); } }); });
}
const finish = x => { last = x; to('done'); };
const undo = () => act(last.undo, () => { last = null; go('home'); toast(t('تم التراجع'), null, OK); });
const load = e => { start(e.kind); Object.assign(w, { id: e.id, date: e.date, who: e.who, no: e.no, cat: e.cat, note: e.note, pay: e.pay || '', g7: back(e.g[7]), g19: back(e.g[19]), g0: back(e.g[0]), card: back(e.card), amt: back(C.gross(e)), unsure: e.note === UNSURE, back: true }); w.rate = w.unsure ? '?' : e.g[7] && e.g[19] ? 'both' : e.g[7] ? '7' : e.g[19] ? '19' : '0'; if (e.kind === 'sale') { const p = C.payParts(e); spread(p); if (!p.sure) w.msg = GUESS; } to('check'); };
const slot = () => { const v = view().slice(2), k = S[v]?.k; return k ? w && { o: w, k } : Tl.slot(v); };
const key = c => { const s = slot(); if (!s) return; const { o, k } = s; let v = o[k] || ''; if (c === 'x') v = v.slice(0, -1); else if (c === ',') { if (!v.includes(',')) v = (v || '0') + ','; } else if (/,\d\d$/.test(v) || v.replace(/\D/g, '').length >= 8) return; else v = (v === '0' ? '' : v) + c; o[k] = v; $('ezamt').innerHTML = amt(v); if ($('ezerr')) $('ezerr').hidden = true; s.after?.(); };

const A = {
  back: () => X.prev(), home: () => { dropPic(); w = null; Tl.reset(); go('home'); }, sale: () => { start('sale'); to('s-day'); }, 'pay-new': () => { start('expense'); to('p-what'); }, win: () => { PE.win = { u: PE.win.u, at: T() }; to('win'); }, list: () => { shown = PER; to('list'); }, help: () => to('help'), fix: () => to('fix'), who: () => to('who'),
  more: () => { shown += PER; X.render(); }, open: id => { pick = id; to('one'); }, edit: () => load(P().raw.find(e => e.id === pick)),
  del: () => { const p = P(), e = p.raw.find(x => x.id === pick); X.ask(t('حذف هذه الحركة؟'), `${auto(nameOf(e))}${t('،')} ${dayName(e.date)}${t('،')} ${eur(C.gross(e))}`, t('حذف'), () => act(() => X.delEntry(p, e.id), () => { swap('list'); toast(t('تم حذف الحركة'), () => X.putEntry(p, e)); }), true, t('إلغاء')); },
  per: v => { const [k, u] = v.split(':'); PE[k] = { u, at: T() }; X.render(); }, pmv: v => { const [k, n] = v.split(':'), p = PE[k], d = C.shift(p.u, p.at, +n); p.at = C.range(p.u, d)[1] >= T() ? T() : d; X.render(); }, day: d => { w.date = d; if (!w.id && till(d)) to('s-old'); else step('s-how'); }, 'fix-old': () => load(till(w.date)), type: () => to(w.kind === 'sale' ? 's-b7' : 'p-amt'),
  what: c => { w.kind = c ? 'expense' : 'purchase'; w.cat = c; step(NOTAX.includes(c) ? 'p-amt' : 'p-how'); }, rate: setRate, pay: v => { w.pay = v; to('check'); }, next: () => onNext(), zero: () => onNext(1), to: v => { w.back = true; to(v); }, save: () => save(), undo,
  font: () => { Prefs.set('size', Prefs.size === 'xl' ? 'm' : 'xl'); X.render(); }, chat: () => X.chat(), on: () => { Prefs.set('easy', 'on'); X.enter(); }, off: () => X.ask(t('العودة إلى الوضع المتطور؟'), '', t('نعم'), () => { dropPic(); w = null; Prefs.set('easy', 'off'); go('home'); X.render(1); }, false, t('إلغاء'))
};
const Tl = EasyTools({ ...X, X, on, view, big, page, pad, amt, parse, back, auto, dayName, next, err, to, swap, done: finish, perBar, PE }); Object.assign(PAGES, Tl.PAGES); Object.assign(A, Tl.A);
document.addEventListener('click', ev => { const b = ev.target.closest('[data-ez],[data-ezk]'); if (!b || b.disabled) return; if (b.dataset.ezk) return key(b.dataset.ezk); const [a, ...r] = b.dataset.ez.split(':'); A[a]?.(r.join(':')); });
document.addEventListener('change', ev => { const i = ev.target; if (i.id === 'ezfile') photo(i.files[0]); else if (i.id === 'ezd' && i.value && i.value <= T()) A.day(i.value); else if (i.id === 'ezcd' && i.value && i.value <= T() && w) { w.date = i.value; X.render(); } });
document.addEventListener('submit', ev => { if (ev.target.id !== 'ezwho') return; helper = { name: $('ezn').value.trim(), tel: $('ezt').value.trim() }; try { localStorage.setItem(HK, JSON.stringify(helper)); } catch {} X.prev(); toast(t('تم الحفظ'), null, OK); });
document.addEventListener('keydown', ev => { if (!on() || !slot() || $('dlg').open || ev.ctrlKey || ev.metaKey) return; const c = ev.key === 'Backspace' ? 'x' : ev.key === '.' ? ',' : ev.key; if (/^[\d,x]$/.test(c)) { ev.preventDefault(); key(c); } else if (ev.key === 'Enter' && ev.target.tagName !== 'BUTTON') onNext(); });
return { on, html, dirty: () => on() && (!!w || Tl.dirty()), reset: () => { dropPic(); w = null; last = null; Tl.reset(); } };
};
