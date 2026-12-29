// صفحات فواتير البيع: القائمة، الإنشاء، الزبائن، المواد والمستودع، وبيانات الفاتورة.
window.InvoiceUI = X => {
const { C, $, esc, eur, nf, parse, back, uid, P, st, V, render, redraw, go, act, ask, toast, OK, head, svg, dm, dlong, today, download, why, mix, addFile } = X, I = Invoice, B = () => P().inv;
const pq = s => { s = String(s ?? '').replace(/[٠-٩]/g, d => /*raw*/ '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫,]/g, '.').replace(/\s/g, ''); return /^\d{1,7}(\.\d{1,3})?$/.test(s) ? Math.round(+s * 1000) : NaN; };
const qs = q => String(q / 1000).replace('.', ','), nq = q => `<bdi>${q < 0 ? '−' : ''}${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 3 }).format(Math.abs(q) / 1000)}</bdi>`;
const UNITS = /*raw*/ { 'Stk.': t('قطعة'), kg: t('كيلوغرام'), g: t('غرام'), l: t('لتر'), m: t('متر'), Karton: t('كرتون'), Pkg: t('عبوة'), Kiste: t('صندوق بضاعة'), Palette: t('منصة نقالة'), Std: t('ساعة') };
const TN = { klassik: t('كلاسيكي'), modern: t('حديث'), seite: t('شريط جانبي'), schlicht: t('بسيط'), markt: t('المتجر') };
const DEF = { name: '', owner: '', street: '', zip: '', city: '', phone: '', email: '', web: '', kind: '', slogan: '', whatsapp: '', insta: '', fb: '', hours: '', taxNo: '', vatId: '', register: '', bank: '', iban: '', bic: '', paypal: '', small: false, qr: true, logo: '', template: 'klassik', color: '#17140d', prefix: 'RE-', offerPrefix: 'AN-', start: '', days: '14', skPct: '', skDays: '', intro: '', outro: '', lang: 'de', gross: true };
const prof = () => ({ ...DEF, name: P().name, ...(B().profile || {}) });
const SELL = ['name', 'owner', 'street', 'zip', 'city', 'phone', 'email', 'web', 'taxNo', 'vatId', 'register', 'bank', 'iban', 'bic', 'small', 'qr'];
const KN = { invoice: t('فاتورة'), offer: t('عرض سعر'), cancel: t('فاتورة إلغاء') };
const STAT = { draft: t('مسودة'), open: t('غير مدفوعة'), late: t('متأخرة'), paid: t('مدفوعة'), void: t('ملغاة'), cancel: t('إلغاء'), offer: t('ساري'), old: t('انتهت مدته') };
const stat = i => !i.no ? 'draft' : i.kind === 'cancel' ? 'cancel' : i.kind === 'offer' ? (i.due && i.due < today() ? 'old' : 'offer') : i.cancelled_by ? 'void' : i.paid_at ? 'paid' : i.due && i.due < today() ? 'late' : 'open';
const sum = i => i.g7 + i.g19 + i.g0, pill = i => { const s = stat(i); return `<span class="pill s-${s}">${STAT[s]}</span>`; };
const TABS = [['invoices', t('الفواتير')], ['inv-customers', t('العملاء')], ['inv-stock', t('المواد والمستودع')], ['inv-profile', t('إعدادات الفاتورة')]];
const tabs = () => `<div class="chips tabs" role="navigation" aria-label="${t('أقسام الفواتير')}">${TABS.map(([v, x]) => `<a href="#${v}" ${st.view === v ? 'aria-current="page"' : ''}>${x}</a>`).join('')}</div>`;
const by = id => B().invoices.find(i => i.id === id);
const missing = p => [!p.name && t('الاسم'), !(p.street && p.zip && p.city) && t('العنوان'), !(p.taxNo || p.vatId) && t('الرقم الضريبي')].filter(Boolean);

// القائمة
V.invoices = () => {
  const q = (st.iq || '').trim().toLowerCase(), k = st.itab || 'invoice', f = st.ifl || 'all', all = B().invoices.filter(i => k === 'offer' ? i.kind === 'offer' : i.kind !== 'offer'), open = all.filter(i => /open|late/.test(stat(i))), late = open.filter(i => stat(i) === 'late'), m = today().slice(0, 7);
  const l = all.filter(i => (f === 'all' || (f === 'open' ? /open|late/.test(stat(i)) : stat(i) === f)) && (!q || [i.who, i.no, back(Math.abs(sum(i)))].join(' ').toLowerCase().includes(q))).sort((a, b) => !!a.no - !!b.no || b.date.localeCompare(a.date) || String(b.no).localeCompare(String(a.no)));
  const miss = missing(prof()), show = st.show || 60;
  return `<div class="top"><h1>${t('فواتير البيع')}</h1><div class="acts"><button class="btn tagb" data-i="new:invoice">${t('فاتورة جديدة')}</button><button class="btn alt" data-i="new:offer">${t('عرض سعر جديد')}</button></div></div>${tabs()}
${miss.length ? `<p class="note">${t('يُرجى إكمال بيانات المشروع. ينقص:')} ${miss.join(t('، '))}. <a class="btn alt" href="#profile">${t('إكمال البيانات')}</a></p>` : ''}
${st.iv && !st.iv.saved && st.iv.items.some(x => !full(x)) ? `<p class="note">${t('لديك فاتورة لم تُحفظ')} <a class="btn alt" href="#inv-edit">${t('متابعة')}</a></p>` : ''}
${k === 'invoice' ? `<dl class="sums"><div><dt>${t('غير مدفوع')}</dt><dd>${eur(C.sum(open, sum))}</dd><small>${t('عدد الفواتير:')} <bdi>${open.length}</bdi></small></div><div><dt>${t('منه متأخر')}</dt><dd class="${late.length ? 'red' : ''}">${eur(C.sum(late, sum))}</dd><small>${t('عدد الفواتير:')} <bdi>${late.length}</bdi></small></div><div><dt>${t('صدر هذا الشهر')}</dt><dd>${eur(C.sum(all.filter(i => i.no && i.date.startsWith(m)), sum))}</dd><small>${t('بعد خصم الملغاة')}</small></div></dl>` : ''}
<div class="filters"><input id="iq" type="search" placeholder="${t('ابحث باسم العميل أو رقم الفاتورة أو المبلغ')}" aria-label="${t('بحث')}" value="${esc(st.iq || '')}"><div class="seg" role="group" aria-label="${t('النوع')}"><button data-i="tab:invoice" aria-pressed="${k === 'invoice'}">${t('الفواتير')}</button><button data-i="tab:offer" aria-pressed="${k === 'offer'}">${t('عروض الأسعار')}</button></div></div>
${k === 'invoice' ? `<div class="chips" role="group" aria-label="${t('الحالة')}">${[['all', t('الكل')], ['open', t('غير مدفوعة')], ['late', t('متأخرة')], ['paid', t('مدفوعة')], ['draft', t('مسودات')]].map(([x, n]) => `<button data-i="fl:${x}" aria-pressed="${f === x}">${n}</button>`).join('')}</div>` : ''}
<ul class="list">${l.slice(0, show).map(line).join('') || `<li class="soft">${all.length ? t('لا توجد نتائج.') : k === 'offer' ? t('لا توجد عروض أسعار بعد.') : t('لا توجد فواتير.')}</li>`}</ul>${l.length > show ? `<div><button class="btn alt" data-more>${t('عرض المزيد')}</button></div>` : ''}`;
};
const line = i => `<li><button class="row" data-i="open:${i.id}"><span><b dir="auto">${esc(i.who || t('عميل دون اسم'))}</b><small>${i.no ? `<bdi>${esc(i.no)}</bdi>${t('، ')}` : ''}${dlong(i.date)}</small></span><span class="amt">${eur(sum(i))}<small>${pill(i)}</small></span></button></li>`;

// المحرر
const item = (x = {}) => ({ article: '', sku: '', name: '', desc: '', unit: 'Stk.', qty: '1', price: '', rate: 7, disc: '', ...x });
const cust = c => ({ id: c?.id || '', no: c?.no || '', name: c?.name || '', contact: '', street: '', zip: '', city: '', country: '', email: '', phone: '', vatId: '', ...(c?.data || {}) });
const CK = ['contact', 'street', 'zip', 'city', 'country', 'email', 'phone', 'vatId'];
function start(kind, from) {
  const p = prof(), d = today(), days = kind === 'offer' ? 30 : +p.days || 0;
  st.iv = { id: uid(), kind, date: d, from: d, to: '', due: C.addDays(d, days), gross: p.gross !== false, cust: cust(), keep: true, items: [item()], intro: p.intro, outro: p.outro, skPct: p.skPct, skDays: p.skDays, lang: p.lang, template: p.template, color: p.color, till: '', paid: false, via: 'bank', saved: false };
  if (from) { const o = edit(from); Object.assign(st.iv, { gross: o.gross, cust: o.cust, items: o.items, intro: o.intro, outro: o.outro, lang: o.lang, template: o.template, color: o.color }); }
  go('inv-edit');
}
function edit(i) {
  const d = i.data, c = B().customers.find(x => x.id === i.customer_id);
  return { id: i.id, kind: i.kind === 'cancel' ? 'invoice' : i.kind, date: i.date, from: d.from || i.date, to: d.to || '', due: i.due || '', gross: d.gross, cust: { ...cust(c), ...(d.customer || {}), id: c?.id || '' }, keep: true, items: d.items.map(x => item({ ...x, article: x.article || '', qty: qs(x.qty), price: back(x.price) || '0,00', disc: x.disc ? String(x.disc).replace('.', ',') : '' })), intro: d.intro || '', outro: d.outro || '', skPct: d.skonto ? String(d.skonto.pct).replace('.', ',') : '', skDays: d.skonto ? String(d.skonto.days) : '', lang: d.lang, template: d.template, color: d.color, till: d.tillSet ? (i.till ? 'yes' : 'no') : '', paid: !!d.paidNow, saved: true };
}
const val = x => ({ ...(x.article ? { article: x.article } : {}), sku: x.sku, name: x.name.trim(), desc: x.desc.trim(), unit: x.unit, qty: pq(x.qty), price: parse(x.price), rate: +x.rate, disc: x.disc ? pq(x.disc) / 1000 : 0 });
const full = x => !x.name.trim() && !x.price; // سطر فارغ يُتجاهل
// بيانات الصف في قاعدة البيانات
function rowOf(e) {
  const p = prof(), items = e.items.filter(x => !full(x)).map(val), seller = Object.fromEntries(SELL.map(k => [k, p[k]])), sk = pq(e.skPct) / 1000, sd = parseInt(e.skDays);
  if (p.small) for (const i of items) i.rate = 0;
  const customer = Object.fromEntries(['no', 'name', ...CK].map(k => [k, String(e.cust[k] ?? '').trim()]));
  const data = { from: e.from, to: e.to, gross: p.small ? true : e.gross, lang: e.lang, template: e.template, color: e.color, customer, items, intro: e.intro.trim(), outro: e.outro.trim(), seller, tillSet: !!e.till, paidNow: e.paid, ...(e.kind === 'invoice' && sk > 0 && sd > 0 ? { skonto: { pct: sk, days: sd } } : {}) }, T = I.totals(data);
  return { id: e.id, kind: e.kind, date: e.date, due: e.due || null, customer_id: e.cust.id || null, who: customer.name.slice(0, 200), g7: T.g[7], g19: T.g[19], g0: T.g[0], till: e.till === 'yes', data };
}
const doc = i => ({ ...i.data, kind: i.kind, no: i.no, date: i.date, due: i.due, paidAt: i.paid_at, seller: { ...i.data.seller, logo: prof().logo } });
const custNo = c => c.no ? 'K-' + String(c.no).padStart(4, '0') : '';
const inp = (k, label, o = {}) => `<label>${label}${o.sm ? `<small>${o.sm}</small>` : ''}<input data-${o.w || 'iv'}="${k}" id="${o.w || 'iv'}-${k.replace(/\W/g, '_')}" type="${o.type || 'text'}" ${o.dir ? `dir="${o.dir}"` : o.type ? '' : 'dir="auto"'} ${o.list ? `list="${o.list}"` : ''} ${o.mode ? `inputmode="${o.mode}"` : ''} ${o.max ? `max="${o.max}"` : ''} maxlength="${o.len || 200}" autocomplete="off" placeholder="${o.ph || ''}" value="${esc(o.v ?? '')}"></label>`;
const area = (k, label, v, w = 'iv') => `<label>${label}<textarea data-${w}="${k}" id="${w}-${k}" dir="auto" rows="2" maxlength="2000">${esc(v)}</textarea></label>`;
const look = (v, w) => `<div class="tpls" role="group" aria-label="${t('القالب')}">${I.TPL.map(k => `<button type="button" data-i="tpl:${w}:${k}" aria-pressed="${v.template === k}"><img src="inv/t-${k}.webp" alt="" width="180" height="255" loading="lazy"><span>${TN[k]}</span></button>`).join('')}</div>
<div class="clrs" role="group" aria-label="${t('لون الفاتورة')}">${I.COLORS.map(c => `<button type="button" class="clr" data-i="col:${w}:${c}" aria-pressed="${v.color === c}" aria-label="${c}"><svg viewBox="0 0 10 10" aria-hidden="true"><rect width="10" height="10" fill="${c}"/></svg></button>`).join('')}<label class="own">${t('لون آخر')}<input type="color" data-${w}="color" value="${esc(v.color)}"></label></div>`;
const langs = (v, w) => `<label>${t('لغة الفاتورة')}<select data-${w}="lang"><option value="de" ${v === 'de' ? 'selected' : ''}>Deutsch</option><option value="en" ${v === 'en' ? 'selected' : ''}>English</option></select></label>`;
const left = x => { const a = B().articles.find(a => a.id === x.article); return a?.data.track ? a : null; };
const itemBox = (x, n, e, small) => { const a = left(x); return `<div class="it"><div class="ith"><b>${t('السطر')} <bdi>${n + 1}</bdi></b><b id="il-${n}"></b>${e.items.length > 1 ? `<button type="button" class="btn no" data-i="rm:${n}">${t('حذف')}</button>` : ''}</div>
<label>${t('المادة أو الخدمة')}<input data-it="${n}:name" id="it-${n}-name" dir="auto" list="arts" autocomplete="off" maxlength="200" value="${esc(x.name)}" placeholder="${t('اكتب الاسم أو اختر من المواد المحفوظة')}"></label>
<div class="ig"><label>${t('الكمية')}<input data-it="${n}:qty" id="it-${n}-qty" inputmode="decimal" autocomplete="off" value="${esc(x.qty)}"></label><label>${t('الوحدة')}<select data-it="${n}:unit" id="it-${n}-unit">${Object.entries(UNITS).map(([k, u]) => `<option value="${k}" ${x.unit === k ? 'selected' : ''}>${u}</option>`).join('')}</select></label><label>${t('سعر الوحدة')}<input data-it="${n}:price" id="it-${n}-price" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(x.price)}"></label>
${small ? '' : `<label>${t('الضريبة')}<select data-it="${n}:rate" id="it-${n}-rate">${[7, 19, 0].map(r => `<option value="${r}" ${+x.rate === r ? 'selected' : ''}>${r} %</option>`).join('')}</select></label>`}<label>${t('الخصم %')}<input data-it="${n}:disc" id="it-${n}-disc" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(x.disc)}"></label></div>
${a ? `<p class="small soft">${t('المتوفر في المستودع:')} ${nq(a.qty)} ${UNITS[a.data.unit] || ''}</p>` : ''}<label>${t('وصف إضافي')}<input data-it="${n}:desc" id="it-${n}-desc" dir="auto" autocomplete="off" maxlength="500" value="${esc(x.desc)}"></label></div>`; };
V['inv-edit'] = () => {
  const e = st.iv; if (!e) return V.invoices(); const p = prof(), of = e.kind === 'offer', w = e.cust;
  return `${head(`${e.saved ? t('مسودة') + ': ' : ''}${of ? t('عرض سعر جديد') : t('فاتورة جديدة')}`)}
<div class="two wide"><form id="ivform" novalidate>
<fieldset><legend>${t('العميل')}</legend>${inp('cust.name', t('اسم العميل أو الشركة'), { v: w.name, list: 'custs' })}<datalist id="custs">${B().customers.map(c => `<option value="${esc(c.name)}">`).join('')}</datalist>
${inp('cust.street', t('الشارع والرقم'), { v: w.street })}<div class="g2">${inp('cust.zip', t('الرمز البريدي'), { v: w.zip, len: 12, dir: 'ltr' })}${inp('cust.city', t('المدينة'), { v: w.city })}</div>
<details ${w.contact || w.email || w.vatId || w.country ? 'open' : ''}><summary>${t('بيانات أخرى للعميل')}</summary><div class="g2">${inp('cust.contact', t('الشخص المسؤول'), { v: w.contact })}${inp('cust.email', t('البريد الإلكتروني'), { v: w.email, type: 'email', dir: 'ltr' })}${inp('cust.vatId', 'USt-IdNr.', { v: w.vatId, dir: 'ltr' })}${inp('cust.country', t('البلد، إن كان خارج ألمانيا'), { v: w.country })}</div></details>
<label class="check"><input type="checkbox" data-iv="keep" ${e.keep ? 'checked' : ''}><span>${t('حفظ العميل في قائمة العملاء')}</span></label></fieldset>
<fieldset><legend>${t('التاريخ')}</legend><div class="g2">${inp('date', of ? t('تاريخ العرض') : t('تاريخ الفاتورة'), { v: e.date, type: 'date', max: today() })}${inp('due', of ? t('ساري حتى') : t('الدفع حتى'), { v: e.due, type: 'date' })}</div>
${of ? '' : `<details ${e.from !== e.date || e.to ? 'open' : ''}><summary>${t('تاريخ التسليم أو الخدمة')}</summary><div class="g2">${inp('from', t('من'), { v: e.from, type: 'date' })}${inp('to', t('إلى، إن وُجد'), { v: e.to, type: 'date' })}</div></details>`}</fieldset>
<fieldset><legend>${t('المواد')}</legend>${p.small ? '' : `<div class="seg full two2" role="group" aria-label="${t('الأسعار')}"><button type="button" data-i="gross:1" aria-pressed="${e.gross}">${t('الأسعار شاملة الضريبة')}</button><button type="button" data-i="gross:0" aria-pressed="${!e.gross}">${t('الأسعار دون ضريبة')}</button></div>`}
<datalist id="arts">${B().articles.map(a => `<option value="${esc(a.name)}">${esc(a.data.sku || '')}</option>`).join('')}</datalist>${e.items.map((x, n) => itemBox(x, n, e, p.small)).join('')}<button type="button" class="btn alt" data-i="add">${t('إضافة سطر')}</button></fieldset>
${of ? '' : `<fieldset><legend>${t('هل سُجّل هذا البيع في الصندوق؟')}</legend><div class="seg full two2" role="group"><button type="button" data-i="till:yes" aria-pressed="${e.till === 'yes'}">${t('نعم، في الصندوق')}</button><button type="button" data-i="till:no" aria-pressed="${e.till === 'no'}">${t('لا، خارج الصندوق')}</button></div>
<label class="check"><input type="checkbox" data-iv="paid" ${e.paid ? 'checked' : ''}><span>${t('الفاتورة مدفوعة')}</span></label><div class="viaat">${via(e.via || 'bank', 'via')}</div></fieldset>`}
<details class="sec"><summary>${t('خيارات إضافية')}</summary>${look(e, 'iv')}${langs(e.lang, 'iv')}${area('intro', t('نص قبل المواد'), e.intro)}${area('outro', t('نص في النهاية'), e.outro)}${of ? '' : `<div class="g2">${inp('skPct', t('خصم الدفع المبكر %'), { v: e.skPct, mode: 'decimal', len: 5 })}${inp('skDays', t('المدة بالأيام'), { v: e.skDays, mode: 'numeric', len: 3, dir: 'ltr' })}</div>`}</details>
<div class="sumup" id="ivsum"></div><p id="iverr" class="red" role="alert" hidden></p>
<div class="acts"><button class="btn tagb" type="submit">${of ? t('إصدار العرض') : t('إصدار الفاتورة')}</button><button class="btn alt" type="button" data-i="draft">${t('حفظ مسودة')}</button><button class="btn alt monly" type="button" data-i="preview">${t('معاينة')}</button>${e.saved ? `<button class="btn no" type="button" data-i="deldraft">${t('حذف المسودة')}</button>` : `<button class="btn no" type="button" data-i="discard">${t('تجاهل')}</button>`}</div></form>
<section class="pv"><h2>${t('معاينة')}</h2><div id="ivprev" class="paper"><div class="skel"></div></div></section></div>`;
};
// المجاميع والمعاينة الحية
function sums() {
  const box = $('ivsum'), e = st.iv; if (!box || !e) return;
  const small = prof().small; let bad = false; e.items.forEach((x, n) => { const v = val(x), l = I.line(v); if (Number.isNaN(l)) bad = true; if ($('il-' + n)) $('il-' + n).innerHTML = Number.isNaN(l) ? '' : eur(l); });
  if (bad) return void (box.innerHTML = `<p class="soft" style="grid-column:1/-1">${t('اكتب الأرقام بهذا الشكل: 1234,56')}</p>`);
  const T = I.totals(rowOf(e).data); box.innerHTML = `<div><span>${t('المجموع')}</span><b>${eur(T.gross)}</b></div>${small ? '' : `<div><span>${t('منها ضريبة')}</span><b>${eur(T.tax)}</b></div><div><span>${t('الصافي')}</span><b>${eur(T.net)}</b></div>`}`;
}
let pvT, pvN = 0, pvKey = '', pvEl = null;
async function paint(el, d, type) {
  const me = ++pvN, bytes = await I.pdf(d, type); if (me !== pvN) return;
  const pdf = await import(new URL('ocr/pdf.js', document.baseURI).href); pdf.GlobalWorkerOptions.workerSrc = new URL('ocr/pdf.worker.js', document.baseURI).href;
  const f = await pdf.getDocument({ data: bytes, isEvalSupported: false }).promise, out = [];
  try { for (let i = 1; i <= Math.min(f.numPages, 10); i++) { const g = await f.getPage(i), c = document.createElement('canvas'), v = g.getViewport({ scale: Math.min(2.4, Math.max(1.2, (el.clientWidth || 500) / 595 * Math.min(2, devicePixelRatio || 1))) }); c.width = v.width; c.height = v.height; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${t('صفحة')} ${i}`); await g.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; if (me !== pvN) return; out.push(c); } } finally { f.destroy(); }
  if (el.isConnected) { el.replaceChildren(...out); return true; }
}
const sample = v => { const d = today(), s = { ...DEF, ...v }; return { kind: 'invoice', no: `${s.prefix || 'RE-'}${d.slice(0, 4)}-0001`, date: d, from: d, due: C.addDays(d, +s.days || 14), gross: true, lang: s.lang, template: s.template, color: s.color, seller: s, customer: { no: 'K-0001', name: 'Restaurant Muster GmbH', street: 'Musterstraße 1', zip: '20095', city: 'Hamburg' }, intro: s.intro, outro: s.outro, items: [{ name: 'Tomaten', qty: 5000, unit: 'kg', price: 249, rate: 7, disc: 0 }, { name: 'Servietten', qty: 2000, unit: 'Pkg', price: 299, rate: 19, disc: 0 }] }; };
function current() { if (st.view === 'inv-edit' && st.iv) { const r = rowOf(st.iv); if (r.data.items.some(x => Number.isNaN(I.line(x)))) return null; return doc({ ...r, no: null, paid_at: r.data.paidNow ? r.date : null }); } if (st.view === 'inv-doc') { const i = by(st.iid); return i && doc(i); } if (/^(inv-)?profile$/.test(st.view) && st.pf) return sample(st.pf); return null; }
let ofT; // معاينة العرض في الملف التعريفي
function live(wait = 700) {
  if (st.view === 'profile' && st.pf) { clearTimeout(ofT); ofT = setTimeout(() => X.offerPic($('pfoffer'), st.pf), Math.min(wait, 300)); }
  clearTimeout(pvT); const el = $('ivprev'); if (!el || !el.offsetParent) return;
  const d = current(); if (!d) return; const key = JSON.stringify(d); if (key === pvKey && pvEl?.length) { if (!el.querySelector('canvas')) el.replaceChildren(...pvEl); return; }
  if (pvEl?.length && st.view === pvEl.view && !el.querySelector('canvas')) el.replaceChildren(...pvEl);
  pvT = setTimeout(() => paint(el, d).then(k => { if (k) { pvKey = key; pvEl = [...el.children]; pvEl.view = st.view; } }, e => { console.error(e); if (el.isConnected) el.innerHTML = `<p class="red">${t('تعذّرت المعاينة.')} ${why(e)}</p>`; }), wait);
}
const after = () => { if (st.view === 'inv-edit') sums(); if (/^(inv-(edit|doc|profile)|profile)$/.test(st.view)) live(st.view === 'inv-doc' ? 30 : 250); if (st.mv && st.view === 'inv-stock') moves(); };

function check(e, r) {
  const bad = (id, x) => { const b = $('iverr'); b.innerHTML = x; b.hidden = false; const i = id && $(id); if (i) { i.closest('details')?.setAttribute('open', ''); i.setAttribute('aria-invalid', 'true'); i.focus(); } else b.scrollIntoView({ block: 'center' }); return false; };
  document.querySelectorAll('#ivform [aria-invalid]').forEach(i => i.removeAttribute('aria-invalid')); $('iverr').hidden = true;
  const miss = missing(prof()); if (miss.length) return bad('', `${t('أكمل بيانات مشروعك أولاً. ينقص:')} ${miss.join(t('، '))}. <a href="#profile">${t('إكمال البيانات')}</a>`);
  for (const [n, x] of e.items.entries()) { if (full(x)) continue; const v = val(x); if (!v.name) return bad(`it-${n}-name`, t('اكتب اسم المادة.')); if (!(v.qty > 0)) return bad(`it-${n}-qty`, t('الكمية غير صحيحة.')); if (!(v.price >= 0) || !x.price) return bad(`it-${n}-price`, t('السعر غير صحيح.')); if (!(v.disc >= 0 && v.disc <= 100)) return bad(`it-${n}-disc`, t('الخصم يكون بين 0 و100.')); }
  if (!r.data.items.length || sum(r) <= 0) return bad('it-0-name', t('أضف مادة واحدة على الأقل مع سعرها.'));
  if (!e.date || e.date > today()) return bad('iv-date', t('اختر تاريخاً صحيحاً ليس في المستقبل.'));
  if (e.due && e.due < e.date) return bad('iv-due', t('هذا التاريخ أقدم من تاريخ الفاتورة.'));
  if (e.to && e.to < e.from) return bad('iv-to', t('تاريخ النهاية أقدم من البداية.'));
  const c = r.data.customer; if (e.kind === 'offer' && !c.name) return bad('iv-cust_name', t('اكتب اسم العميل.'));
  if (sum(r) > 25000 && !(c.name && c.street && c.zip && c.city)) return bad(!c.name ? 'iv-cust_name' : !c.street ? 'iv-cust_street' : !c.zip ? 'iv-cust_zip' : 'iv-cust_city', t('فوق 250 € يجب كتابة اسم العميل وعنوانه كاملاً.'));
  if (e.kind === 'invoice' && !e.till) return bad('', t('حدّد إن كان هذا البيع مسجلاً في الصندوق.'));
  return true;
}
async function reload(p) { const d = await Store.load(p.id); Object.assign(p, d); mix(p); }
async function store(p, e) {
  const c = e.cust, name = c.name.trim();
  if (e.keep && name) {
    const old = p.inv.customers.find(x => x.id === c.id) || p.inv.customers.find(x => x.name === name), data = { ...(old?.data || {}), ...Object.fromEntries(CK.map(k => [k, String(c[k] || '').trim()])) };
    if (!old || CK.some(k => (old.data[k] || '') !== data[k]) || old.name !== name) { const s = await Store.putCustomer(p.id, { id: old?.id || uid(), name, data }); X.upsert(p.inv.customers, s); c.id = s.id; c.no = custNo(s); } else { c.id = old.id; c.no = custNo(old); }
  } else if (!c.id) c.no = '';
  const r = rowOf(e); await Store.putInvoice(p.id, r); X.upsert(p.inv.invoices, { no: null, paid_at: null, reminded_at: null, ref: null, cancelled_by: null, ...r }); return r;
}
// ملف PDF يُحفظ مع فواتير البيع، ومنه إلى أرشيف السيرفر وحزمة المحاسب
async function keepPdf(p, i) { const d = doc(i), b = await I.pdf(d); await addFile(p, new File([b], I.name(d) + '.pdf', { type: 'application/pdf' }), { grp: 'sale', date: i.date, who: i.who, no: i.no, amount: sum(i), entry: i.till ? null : i.id }); }
const kept = i => P().files.some(f => f.grp === 'sale' && f.no === i.no);
function issue() {
  const e = st.iv, p = P(), r = rowOf(e); if (!check(e, r)) return;
  const over = r.data.items.filter(x => x.article).map(x => [x, left(x)]).filter(([x, a]) => a && x.qty > a.qty && e.kind === 'invoice').map(([x]) => esc(x.name));
  ask(e.kind === 'offer' ? t('إصدار عرض السعر؟') : t('إصدار الفاتورة؟'), `${eur(sum(r))}${t('، ')}${esc(r.who || t('عميل دون اسم'))}<br>${e.kind === 'offer' ? t('يأخذ العرض رقماً متسلسلاً.') : t('لا يمكن تعديل الفاتورة أو حذفها بعد الإصدار. يكون التصحيح بفاتورة إلغاء.')}${over.length ? `<br><b class="red">${t('الكمية أكبر من المتوفر في المستودع:')} ${over.join(t('، '))}</b>` : ''}`, t('إصدار'), () => {
    let i, soft = '';
    act(async () => {
      if (!st.iv.done) { await store(p, e); await Store.issueInvoice(e.id); st.iv.done = true; }
      if (e.paid && e.kind === 'invoice') await Store.markInvoice(e.id, { paid_at: e.date, paid_via: e.via || 'bank' }).catch(x => { soft = why(x); });
      await reload(p); i = p.inv.invoices.find(x => x.id === e.id);
      if (i.kind === 'invoice') try { await keepPdf(p, i); } catch (x) { soft = why(x); }
    }, () => { st.iv = null; st.iid = i.id; go('inv-doc'); toast(soft ? `${t('صدرت الفاتورة، لكن لم يُحفظ ملفها.')} ${soft}` : `${i.kind === 'offer' ? t('صدر العرض برقم') : t('صدرت الفاتورة برقم')} ${i.no}`, null, OK); });
  });
}
// صفحة الفاتورة الصادرة
V['inv-doc'] = () => {
  const i = by(st.iid); if (!i) return V.invoices(); const s = stat(i), inv = i.kind === 'invoice', orig = i.ref && by(i.ref), canc = i.cancelled_by && by(i.cancelled_by), b = (a, x, c = 'alt') => `<button class="btn ${c}" data-i="${a}">${x}</button>`;
  return `<div class="top"><h1>${KN[i.kind]} <bdi>${esc(i.no)}</bdi></h1>${pill(i)}</div>
<div class="two wide"><div class="stackv"><section class="fin"><p class="big">${eur(sum(i))}</p><p class="soft" style="margin:4px 0 14px">${esc(i.who || t('عميل دون اسم'))}</p><dl class="kv"><div><dt>${t('التاريخ')}</dt><dd>${dlong(i.date)}</dd></div>${i.due && i.kind !== 'cancel' ? `<div><dt>${i.kind === 'offer' ? t('ساري حتى') : t('الدفع حتى')}</dt><dd>${dlong(i.due)}</dd></div>` : ''}${i.paid_at ? `<div><dt>${t('دُفعت في')}</dt><dd>${dlong(i.paid_at)}</dd></div>` : ''}${i.reminded_at ? `<div><dt>${t('آخر تذكير')}</dt><dd>${dlong(i.reminded_at)}</dd></div>` : ''}${i.kind === 'offer' ? '' : `<div><dt>${t('في الأرباح والضريبة')}</dt><dd>${i.till ? t('ضمن تقرير الصندوق') : t('محسوبة')}</dd></div>`}${orig ? `<div><dt>${t('تلغي الفاتورة')}</dt><dd><button class="lnk" data-i="open:${orig.id}"><bdi>${esc(orig.no)}</bdi></button></dd></div>` : ''}${canc ? `<div><dt>${t('ألغتها')}</dt><dd><button class="lnk" data-i="open:${canc.id}"><bdi>${esc(canc.no)}</bdi></button></dd></div>` : ''}</dl></section>
<section class="stackv tight"><div class="acts">${b('send', t('إرسال إلى العميل'), 'tagb')}${b('pdf:' + i.kind, t('تنزيل PDF'))}</div>
<div class="acts">${inv && /open|late/.test(s) ? b('paid', t('تسجيل الدفع')) : ''}${s === 'paid' ? b('unpaid', t('التراجع عن الدفع')) : ''}${inv && s === 'late' ? b('remind', t('تذكير بالدفع')) : ''}${i.kind === 'offer' ? b('toinv', t('تحويل إلى فاتورة'), '') : ''}${inv && s !== 'void' ? b('pdf:delivery', t('سند تسليم')) : ''}${i.kind !== 'offer' ? b('xml', t('فاتورة إلكترونية XML')) : ''}${b('dup', t('نسخ إلى فاتورة جديدة'))}</div>
${i.kind !== 'offer' && !kept(i) ? `<p class="note">${t('ملف هذه الفاتورة غير محفوظ في الملفات.')} ${b('keep', t('حفظه الآن'))}</p>` : ''}
<div>${inv && s !== 'void' ? b('cancel', t('إلغاء الفاتورة'), 'no') : i.kind === 'offer' ? b('deloffer', t('حذف العرض'), 'no') : ''}</div></section></div>
<section class="pv always"><div id="ivprev" class="paper"><div class="skel"></div></div></section></div>`;
};
async function file(i, type) { const d = { ...doc(i), ...(type === 'remind' ? { remindDate: today() } : {}) }; return new File([await I.pdf(d, type)], I.name(d, type) + '.pdf', { type: 'application/pdf' }); }
async function send(i, type = i.kind) {
  let f; await act(async () => { f = await file(i, type); }); if (!f) return;
  const mail = i.data.customer?.email || '', de = i.data.lang !== 'en', nm = f.name.replace(/\.pdf$/, '').replace(/_/g, ' '), text = de ? `Guten Tag,\n\nanbei erhalten Sie: ${nm}.\n\nMit freundlichen Grüßen\n${i.data.seller.name}` : `Hello,\n\nplease find attached: ${nm}.\n\nKind regards\n${i.data.seller.name}`;
  const plain = () => { download(f.name, f, f.type); location.href = `mailto:${encodeURIComponent(mail).replace('%40', '@')}?subject=${encodeURIComponent(nm)}&body=${encodeURIComponent(text)}`; toast(t('نُزّل الملف وفُتح البريد. يُرجى إرفاق الملف المنزَّل.')); };
  if (!navigator.canShare?.({ files: [f] })) return plain();
  // زر المشاركة يحتاج نقرة جديدة بعد تجهيز الملف
  $('dlg').innerHTML = `<h2>${t('الملف جاهز')}</h2><p class="soft nm"><bdi dir="ltr">${esc(f.name)}</bdi></p>${mail ? `<p class="soft">${t('بريد العميل:')} <bdi>${esc(mail)}</bdi></p>` : ''}<div class="acts"><button class="btn tagb" id="yes">${t('إرسال')}</button><button class="btn alt" data-close>${t('إلغاء')}</button></div>`;
  $('yes').onclick = async () => { try { if (mail) navigator.clipboard?.writeText(mail).catch(() => {}); await navigator.share({ files: [f], title: nm, text }); $('dlg').close(); } catch (e) { if (e.name !== 'AbortError') { $('dlg').close(); plain(); } } }; $('dlg').showModal();
}
const via = (v, k) => `<div class="seg full pays" role="group" aria-label="${t('طريقة الدفع')}">${[['cash', t('نقداً')], ['bank', t('إلى البنك')]].map(([x, n]) => `<button type="button" data-i="${k}:${x}" aria-pressed="${v === x}">${svg(x)}${n}</button>`).join('')}</div>`;
const mark = (i, x, msg, undo) => { const p = P(); act(async () => { await Store.markInvoice(i.id, x); Object.assign(i, x); }, () => { render(); toast(msg, undo && (async () => { await Store.markInvoice(i.id, undo); Object.assign(p.inv.invoices.find(y => y.id === i.id), undo); })); }); };

// الزبائن
V['inv-customers'] = () => {
  const c = st.cu ||= cust(), q = (st.cq || '').trim().toLowerCase(), l = B().customers.filter(x => !q || [x.name, x.data.city, x.data.email, x.data.phone, custNo(x)].join(' ').toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name)), mine = c.id ? B().invoices.filter(i => i.customer_id === c.id && i.no).sort((a, b) => b.date.localeCompare(a.date)) : [];
  return `<div class="top"><h1>${t('العملاء')}</h1></div>${tabs()}<div class="two"><section class="fin"><h2>${t('قائمة العملاء')} <bdi>(${B().customers.length})</bdi></h2><input id="cq" type="search" aria-label="${t('بحث')}" placeholder="${t('ابحث بالاسم أو المدينة أو البريد')}" value="${esc(st.cq || '')}"><ul class="list">${l.slice(0, 200).map(x => { const s = C.sum(B().invoices.filter(i => i.customer_id === x.id && i.no && i.kind !== 'offer'), sum); return `<li><button class="row" data-i="cu:${x.id}"><span><b dir="auto">${esc(x.name)}</b><small><bdi>${custNo(x)}</bdi>${x.data.city ? t('، ') + esc(x.data.city) : ''}</small></span><span class="amt">${s ? eur(s) : ''}</span></button></li>`; }).join('') || `<li class="soft">${t('لا يوجد عملاء.')}</li>`}</ul></section>
<div class="stackv"><section class="fin" id="cusec"><h2>${c.id ? `${t('تعديل عميل')} <bdi>${custNo(c)}</bdi>` : t('عميل جديد')}</h2><form id="cuform" novalidate>${inp('name', t('الاسم أو الشركة'), { w: 'cu', v: c.name })}${inp('street', t('الشارع والرقم'), { w: 'cu', v: c.street })}<div class="g2">${inp('zip', t('الرمز البريدي'), { w: 'cu', v: c.zip, len: 12, dir: 'ltr' })}${inp('city', t('المدينة'), { w: 'cu', v: c.city })}${inp('contact', t('الشخص المسؤول'), { w: 'cu', v: c.contact })}${inp('phone', t('الهاتف'), { w: 'cu', v: c.phone, type: 'tel', dir: 'ltr' })}${inp('email', t('البريد الإلكتروني'), { w: 'cu', v: c.email, type: 'email', dir: 'ltr' })}${inp('vatId', 'USt-IdNr.', { w: 'cu', v: c.vatId, dir: 'ltr' })}</div>${inp('country', t('البلد، إن كان خارج ألمانيا'), { w: 'cu', v: c.country })}${area('note', t('ملاحظة داخلية، لا تظهر على الفاتورة'), c.note || '', 'cu')}
<div class="acts"><button class="btn">${t('حفظ')}</button>${c.id ? `<button type="button" class="btn alt" data-i="cunew">${t('عميل جديد')}</button><button type="button" class="btn alt" data-i="cuinv">${t('فاتورة لهذا العميل')}</button><button type="button" class="btn no" data-i="cudel">${t('حذف')}</button>` : ''}</div></form></section>${mine.length ? `<section class="fin"><h2>${t('فواتيره')}</h2><ul class="list">${mine.slice(0, 30).map(line).join('')}</ul></section>` : ''}</div></div>`;
};
function saveCust() {
  const c = st.cu, p = P(), name = c.name.trim(); if (!name) { $('cu-name').setAttribute('aria-invalid', 'true'); $('cu-name').focus(); return toast(t('اكتب اسم العميل.')); }
  let s; act(async () => { s = await Store.putCustomer(p.id, { id: c.id || uid(), name, data: Object.fromEntries([...CK, 'note'].map(k => [k, String(c[k] || '').trim()])) }); X.upsert(p.inv.customers, s); }, () => { st.cu = null; render(); toast(t('تم حفظ العميل'), null, OK); });
}

// المواد والمستودع
const art = a => ({ id: a?.id || '', name: a?.name || '', sku: '', unit: 'Stk.', rate: 7, track: true, min: '', desc: '', ...(a?.data || {}), price: a?.data.price ? back(a.data.price) : '', buy: a?.data.buy ? back(a.data.buy) : '', ...(a?.data.min ? { min: qs(a.data.min) } : {}) });
const low = a => a.data.track && a.data.min > 0 && a.qty <= a.data.min;
V['inv-stock'] = () => {
  const c = st.ar ||= art(), all = B().articles, q = (st.aq || '').trim().toLowerCase(), l = all.filter(a => (!st.alow || low(a)) && (!q || [a.name, a.data.sku].join(' ').toLowerCase().includes(q))).sort((a, b) => a.name.localeCompare(b.name)), lows = all.filter(low), cur = all.find(a => a.id === c.id);
  return `<div class="top"><h1>${t('المواد والمستودع')}</h1></div>${tabs()}
<dl class="sums"><div><dt>${t('عدد المواد')}</dt><dd><bdi>${all.length}</bdi></dd></div><div><dt>${t('قيمة المستودع بسعر الشراء')}</dt><dd>${eur(C.sum(all.filter(a => a.data.track && a.qty > 0), a => Math.round(a.qty * (a.data.buy || 0) / 1000)))}</dd></div><div><dt>${t('أوشكت على النفاد')}</dt><dd class="${lows.length ? 'red' : ''}"><bdi>${lows.length}</bdi></dd></div></dl>
<div class="two"><section class="fin"><h2>${t('المواد')}</h2><input id="aq" type="search" aria-label="${t('بحث')}" placeholder="${t('ابحث بالاسم أو رقم المادة')}" value="${esc(st.aq || '')}">${lows.length ? `<div class="chips" style="margin-top:10px"><button data-i="alow" aria-pressed="${!!st.alow}">${t('أوشكت على النفاد فقط')}</button></div>` : ''}<ul class="list">${l.slice(0, 300).map(a => `<li><button class="row" data-i="ar:${a.id}"><span><b dir="auto">${esc(a.name)}</b><small>${a.data.sku ? `<bdi>${esc(a.data.sku)}</bdi>${t('، ')}` : ''}${eur(a.data.price || 0)}${t(' لكل ')}${UNITS[a.data.unit] || ''}</small></span><span class="amt ${low(a) ? 'red' : ''}">${a.data.track ? nq(a.qty) : ''}<small>${a.data.track ? UNITS[a.data.unit] || '' : t('دون مستودع')}</small></span></button></li>`).join('') || `<li class="soft">${all.length ? t('لا توجد نتائج.') : t('لا توجد مواد.')}</li>`}</ul></section>
<div class="stackv" id="arsec">${cur?.data.track ? `<section class="fin"><h2>${t('حركة المستودع')}</h2><p class="big">${nq(cur.qty)} <span class="soft" style="font-size:1rem;font-weight:500">${UNITS[cur.data.unit] || ''}</span></p><form id="mvform" novalidate style="margin-top:12px"><div class="seg full" role="group">${[['in', t('إدخال')], ['out', t('إخراج')], ['count', t('جرد')]].map(([k, x]) => `<button type="button" data-i="mw:${k}" aria-pressed="${(st.mw || 'in') === k}">${x}</button>`).join('')}</div><div class="g2"><label>${st.mw === 'count' ? t('الكمية الموجودة فعلاً') : t('الكمية')}<input id="mvq" inputmode="decimal" autocomplete="off" maxlength="12"></label><label>${t('ملاحظة')}<input id="mvn" dir="auto" autocomplete="off" maxlength="200"></label></div><div><button class="btn">${t('حفظ الحركة')}</button></div></form><div id="mvl"></div></section>` : ''}
<section class="fin"><h2>${c.id ? t('تعديل مادة') : t('مادة جديدة')}</h2><form id="arform" novalidate>${inp('name', t('اسم المادة، كما يظهر على الفاتورة'), { w: 'ar', v: c.name })}<div class="g2">${inp('sku', t('رقم المادة أو الباركود'), { w: 'ar', v: c.sku, len: 60, dir: 'ltr' })}<label>${t('الوحدة')}<select data-ar="unit">${Object.entries(UNITS).map(([k, u]) => `<option value="${k}" ${c.unit === k ? 'selected' : ''}>${u}</option>`).join('')}</select></label>${inp('price', t('سعر البيع شاملاً الضريبة'), { w: 'ar', v: c.price, mode: 'decimal', len: 14, ph: '0,00' })}<label>${t('الضريبة')}<select data-ar="rate">${[7, 19, 0].map(r => `<option value="${r}" ${+c.rate === r ? 'selected' : ''}>${r} %</option>`).join('')}</select></label>${inp('buy', t('سعر الشراء دون ضريبة'), { w: 'ar', v: c.buy, mode: 'decimal', len: 14, ph: '0,00' })}${c.track ? inp('min', t('التنبيه عند الكمية'), { w: 'ar', v: c.min, mode: 'decimal', len: 10 }) : ''}</div>${inp('desc', t('وصف يظهر على الفاتورة'), { w: 'ar', v: c.desc, len: 500 })}
<label class="check"><input type="checkbox" data-ar="track" ${c.track ? 'checked' : ''}><span>${t('متابعة الكمية في المستودع')}</span></label>${c.track && !c.id ? inp('first', t('الكمية الموجودة الآن'), { w: 'ar', v: c.first, mode: 'decimal', len: 12 }) : ''}
<div class="acts"><button class="btn">${t('حفظ')}</button>${c.id ? `<button type="button" class="btn alt" data-i="arnew">${t('مادة جديدة')}</button><button type="button" class="btn no" data-i="ardel">${t('حذف')}</button>` : ''}</div></form></section></div></div>`;
};
const WHY = { in: t('إدخال'), out: t('إخراج'), count: t('جرد'), sale: t('فاتورة'), cancel: t('إلغاء فاتورة') };
async function moves() { const id = st.mv; try { const l = await Store.moves(id); if (st.mv === id && $('mvl')) $('mvl').innerHTML = `<ul class="list">${l.map(m => `<li><span>${WHY[m.why]}<small>${dlong(C.iso(new Date(m.at)))}${m.note ? t('، ') + `<bdi>${esc(m.note)}</bdi>` : ''}</small></span><b>${m.delta > 0 ? '+' : ''}${nq(m.delta)}</b></li>`).join('')}</ul>`; } catch (e) { why(e); } }
function saveArt() {
  const c = st.ar, p = P(), bad = (id, x) => { $(id)?.setAttribute('aria-invalid', 'true'); $(id)?.focus(); toast(x); }, name = c.name.trim(), price = parse(c.price), buy = parse(c.buy), min = c.min ? pq(c.min) : 0, first = c.first ? pq(c.first) : 0;
  document.querySelectorAll('#arform [aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
  if (!name) return bad('ar-name', t('اكتب اسم المادة.')); if (Number.isNaN(price)) return bad('ar-price', t('السعر غير صحيح.')); if (Number.isNaN(buy)) return bad('ar-buy', t('السعر غير صحيح.')); if (Number.isNaN(min)) return bad('ar-min', t('الكمية غير صحيحة.')); if (Number.isNaN(first)) return bad('ar-first', t('الكمية غير صحيحة.'));
  if (p.inv.articles.some(a => a.id !== c.id && a.name === name)) return bad('ar-name', t('توجد مادة بهذا الاسم.'));
  act(async () => { const old = p.inv.articles.find(a => a.id === c.id), a = { id: c.id || uid(), name, qty: old?.qty || 0, data: { sku: c.sku.trim(), unit: c.unit, rate: +c.rate, price, buy, track: !!c.track, min, desc: c.desc.trim() } }; await Store.putArticle(p.id, a); X.upsert(p.inv.articles, a); c.id = a.id; if (first && !old) { a.qty = await Store.moveStock(a.id, first, 'count', ''); c.first = ''; } }, () => { st.ar = null; st.mv = ''; render(); toast(t('تم حفظ المادة'), null, OK); });
}
function saveMove() {
  const a = B().articles.find(x => x.id === st.ar.id), k = st.mw || 'in', q = pq($('mvq').value); if (Number.isNaN(q) || !q && k !== 'count') { $('mvq').setAttribute('aria-invalid', 'true'); $('mvq').focus(); return toast(t('الكمية غير صحيحة.')); }
  const d = k === 'in' ? q : k === 'out' ? -q : q - a.qty; if (!d) return toast(t('الكمية مطابقة، لا حاجة إلى حركة.'));
  act(async () => { a.qty = await Store.moveStock(a.id, d, k, $('mvn').value.trim()); }, () => { render(); toast(t('تم حفظ الحركة'), null, OK); });
}

// بيانات المشروع على الفاتورة
const ibanOk = s => { s = s.replace(/\s/g, '').toUpperCase(); if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false; let r = 0; for (const c of (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, x => x.charCodeAt(0) - 55)) r = (r * 10 + +c) % 97; return r === 1; };
const nextNo = (p, k) => { const y = today().slice(0, 4), pre = (k === 'offer' ? p.offerPrefix : p.prefix), l = B().invoices.filter(i => i.no && (k === 'offer') === (i.kind === 'offer')), n = Math.max(0, ...l.map(i => i.no.match(/(\d{4})-(\d+)$/)).filter(m => m?.[1] === y).map(m => +m[2])); return `${pre}${y}-${String(n + 1 || 1).padStart(4, '0')}`.replace(/-0001$/, x => k !== 'offer' && !l.length && +p.start > 1 ? '-' + String(p.start).padStart(4, '0') : x); };
// الملف التعريفي للمتجر: تُكتب المعلومات والشعار هنا مرة واحدة، وتأخذها الفواتير والعروض والتقارير
const logoBox = p => `<div class="logo">${p.logo ? `<img src="${esc(p.logo)}" alt="${t('شعار المشروع')}">` : `<span class="soft">${t('لا يوجد شعار بعد')}</span>`}</div><div class="acts"><label class="btn ${p.logo ? 'alt' : 'tagb'}" for="logo" tabindex="0" role="button">${p.logo ? t('تغيير الشعار') : t('رفع الشعار')}</label><input id="logo" class="vh" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml">${p.logo ? `<button type="button" class="btn no" data-i="nologo">${t('إزالة')}</button>` : ''}</div>`;
const NEED = [['logo', t('الشعار')], ['street', t('العنوان')], ['phone', t('الهاتف')], ['taxNo', t('الرقم الضريبي')], ['iban', 'IBAN']], lacks = p => NEED.filter(([k]) => !(k === 'taxNo' ? p.taxNo || p.vatId : k === 'street' ? p.street && p.zip && p.city : p[k]));
V.profile = () => {
  const p = st.pf ||= { ...prof() }, f = (k, l, o = {}) => inp(k, l, { w: 'pf', v: p[k], ...o }), no = lacks(prof());
  return `${head(t('الملف التعريفي للمتجر'), '')}
${X.cardTop()}
${no.length ? `<p class="note">${t('ينقص الملف:')} ${no.map(x => x[1]).join(t('، '))}.</p>` : ''}
<div class="two wide"><form id="pfform" novalidate>
<fieldset><legend>${t('الشعار')}</legend>${logoBox(p)}</fieldset>
<fieldset><legend>${t('المتجر')}</legend>${f('name', t('اسم المشروع أو الشركة'))}<div class="g2">${f('kind', t('نوع النشاط'), { ph: t('سوبر ماركت'), len: 60 })}${f('owner', t('اسم صاحب المنشأة'))}</div>${f('slogan', t('جملة تعريفية قصيرة'), { ph: t('طازج كل يوم'), len: 80 })}</fieldset>
<fieldset><legend>${t('وكيل الأعمال')}</legend>${f('agent', t('اسم وكيل الأعمال'), { len: 80 })}<div class="g2">${f('agentPhone', t('هاتف وكيل الأعمال'), { type: 'tel', dir: 'ltr', len: 40 })}${f('agentMail', t('بريد وكيل الأعمال'), { type: 'email', dir: 'ltr' })}</div></fieldset>
<fieldset><legend>${t('العنوان')}</legend>${f('street', t('الشارع والرقم'))}<div class="g2">${f('zip', t('الرمز البريدي'), { len: 12, dir: 'ltr' })}${f('city', t('المدينة'))}</div><label>${t('ساعات العمل')}<textarea data-pf="hours" id="pf-hours" dir="auto" rows="2" maxlength="160" placeholder="Mo–Sa 8–20 Uhr">${esc(p.hours)}</textarea></label></fieldset>
<fieldset><legend>${t('التواصل')}</legend><div class="g2">${f('phone', t('الهاتف'), { type: 'tel', dir: 'ltr', len: 40 })}${f('whatsapp', t('رقم واتساب'), { type: 'tel', dir: 'ltr', len: 40 })}${f('email', t('البريد الإلكتروني'), { type: 'email', dir: 'ltr' })}${f('web', t('الموقع الإلكتروني'), { dir: 'ltr' })}${f('insta', 'Instagram', { dir: 'ltr', ph: '@name', len: 60 })}${f('fb', 'Facebook', { dir: 'ltr', len: 60 })}</div></fieldset>
<fieldset><legend>${t('الضريبة')}</legend><p class="small soft">${t('يلزم أحد الرقمين على كل فاتورة.')}</p><div class="g2">${f('taxNo', t('الرقم الضريبي (Steuernummer)'), { dir: 'ltr' })}${f('vatId', 'USt-IdNr.', { dir: 'ltr' })}</div>${f('register', t('السجل التجاري، إن وُجد'), { ph: 'HRB 12345 Kiel' })}<label class="check"><input type="checkbox" data-pf="small" ${p.small ? 'checked' : ''}><span>${t('منشأة صغيرة دون ضريبة مبيعات')}<br><small>Kleinunternehmer, § 19 UStG</small></span></label></fieldset>
<fieldset><legend>${t('البنك و PayPal')}</legend>${f('iban', 'IBAN', { dir: 'ltr', len: 42 })}<div class="g2">${f('bank', t('اسم البنك'))}${f('bic', 'BIC', { dir: 'ltr', len: 11 })}</div>${f('paypal', 'PayPal', { dir: 'ltr', len: 120, ph: 'paypal.me/name', sm: '' })}</fieldset>
<div class="acts"><button class="btn">${t('حفظ الملف')}</button></div></form>
<section class="pv always"><h2>${t('المظهر في العروض')}</h2><canvas id="pfoffer" class="pfoffer" width="1080" height="1350" role="img" aria-label="${t('معاينة')}"></canvas><h2>${t('المظهر على الفاتورة')}</h2><div id="ivprev" class="paper"><div class="skel"></div></div></section></div>`;
};
V['inv-profile'] = () => {
  const p = st.pf ||= { ...prof() }, f = (k, l, o = {}) => inp(k, l, { w: 'pf', v: p[k], ...o }), any = B().invoices.some(i => i.no && i.kind !== 'offer');
  return `<div class="top"><h1>${t('إعدادات الفاتورة')}</h1></div>${tabs()}
<section class="pcard">${p.logo ? `<img src="${esc(p.logo)}" alt="">` : `<i aria-hidden="true">${esc((p.name || '?')[0])}</i>`}<span><b>${esc(p.name)}</b></span><a class="btn alt" href="#profile">${t('تعديل الملف')}</a></section>
<div class="two wide"><form id="pfform" novalidate>
<fieldset><legend>${t('القالب واللون')}</legend>${look(p, 'pf')}${langs(p.lang, 'pf')}<label class="check"><input type="checkbox" data-pf="qr" ${p.qr ? 'checked' : ''}><span>${t('رمز دفع على الفاتورة')}</span></label></fieldset>
<fieldset><legend>${t('الترقيم')}</legend><div class="g2">${f('prefix', t('بداية رقم الفاتورة'), { dir: 'ltr', len: 12 })}${f('offerPrefix', t('بداية رقم العرض'), { dir: 'ltr', len: 12 })}</div>${any ? '' : f('start', t('أول رقم'), { dir: 'ltr', mode: 'numeric', len: 6, ph: '1', sm: '' })}<p class="soft">${t('الرقم التالي:')} <b id="nextno"><bdi>${esc(nextNo(p, 'invoice'))}</bdi></b></p></fieldset>
<fieldset><legend>${t('القيم المعتادة')}</legend><div class="g3">${f('days', t('مهلة الدفع بالأيام'), { dir: 'ltr', mode: 'numeric', len: 3 })}${f('skPct', t('خصم الدفع المبكر %'), { mode: 'decimal', len: 5 })}${f('skDays', t('المدة بالأيام'), { dir: 'ltr', mode: 'numeric', len: 3 })}</div>${area('intro', t('نص قبل المواد'), p.intro, 'pf')}${area('outro', t('نص في النهاية'), p.outro, 'pf')}</fieldset>
<div class="acts"><button class="btn">${t('حفظ البيانات')}</button><button class="btn alt monly" type="button" data-i="preview">${t('معاينة')}</button></div></form>
<section class="pv"><h2>${t('معاينة')}</h2><div id="ivprev" class="paper"><div class="skel"></div></div></section></div>`;
};
function saveProf() {
  const d = st.pf, p = P(), bad = (id, x) => { if (!$(id)) { const v = st.view === 'profile' ? 'inv-profile' : 'profile'; go(v); setTimeout(() => $(id)?.focus(), 150); return toast(x); } $(id)?.setAttribute('aria-invalid', 'true'); $(id)?.focus(); toast(x); }; document.querySelectorAll('#pfform [aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
  for (const k of Object.keys(d)) if (typeof d[k] === 'string' && k !== 'logo') d[k] = d[k].trim();
  if (!d.name) return bad('pf-name', t('اكتب اسم المشروع.')); if (d.iban && !ibanOk(d.iban)) return bad('pf-iban', t('رقم IBAN غير صحيح. راجعه.'));
  if (d.vatId && !/^[A-Z]{2}[A-Z0-9 ]{2,14}$/i.test(d.vatId)) return bad('pf-vatId', t('رقم USt-IdNr. غير صحيح. يبدأ في ألمانيا بـ DE.'));
  for (const k of ['prefix', 'offerPrefix']) if (!/^[A-Za-z0-9/_-]{1,12}$/.test(d[k])) return bad('pf-' + k, t('استخدم أحرفاً لاتينية وأرقاماً وشرطة فقط.')); if (d.prefix === d.offerPrefix) return bad('pf-offerPrefix', t('يجب أن تختلف بداية رقم العرض عن بداية رقم الفاتورة.'));
  if (d.start && !/^[1-9]\d{0,5}$/.test(d.start)) return bad('pf-start', t('اكتب رقماً صحيحاً.')); if (!/^\d{0,3}$/.test(d.days)) return bad('pf-days', t('اكتب رقماً صحيحاً.'));
  act(async () => { await Store.putProfile(p.id, d); p.inv.profile = { ...d }; }, () => { st.pf = null; render(); toast(t('تم الحفظ'), null, OK); });
}
async function setLogo(f) {
  const u = URL.createObjectURL(f);
  try {
    const im = new Image(); im.src = u; await im.decode(); const w = im.naturalWidth || 600, h = im.naturalHeight || 300, k = Math.min(1, 640 / Math.max(w, h)) * (/svg/.test(f.type) ? Math.max(1, 640 / Math.max(w, h)) : 1), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height);
    let s = c.toDataURL('image/png'); if (s.length > 200e3) { x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); s = c.toDataURL('image/jpeg', .88); }
    (st.pf ||= { ...prof() }).logo = s; render(); toast(t('أُضيف الشعار. احفظ البيانات لتثبيته.'), null, OK);
  } catch (e) { console.error(e); toast(t('تعذّر فتح الصورة. استخدم PNG أو JPG.')); } finally { URL.revokeObjectURL(u); }
}

const ACT = {
  new: k => { if (st.iv && !st.iv.saved && st.iv.items.some(x => !full(x))) return ask(t('لديك فاتورة لم تُحفظ'), t('سيُحذف المحتوى الحالي.'), t('البدء من جديد'), () => start(k), true); start(k); },
  tab: k => { st.itab = k; st.ifl = 'all'; render(); }, fl: k => { st.ifl = k; render(); },
  open: id => { const i = by(id); if (!i) return; if (!i.no) { st.iv = edit(i); return go('inv-edit'); } st.iid = id; if (st.view === 'inv-doc') render(1); else go('inv-doc'); },
  add: () => { st.iv.items.push(item({ rate: st.iv.items.at(-1)?.rate ?? 7 })); render(); $(`it-${st.iv.items.length - 1}-name`)?.focus(); }, rm: n => { st.iv.items.splice(+n, 1); render(); },
  gross: v => { const e = st.iv, g = v === '1'; if (e.gross === g) return; for (const x of e.items) { const c = parse(x.price), r = +x.rate; if (c && r) x.price = back(g ? c + Math.round(c * r / 100) : c - C.vatOf(c, r)); } e.gross = g; render(); },
  till: v => { st.iv.till = v; if (v === 'yes') st.iv.paid = true; render(); },
  tpl: (w, k) => { (w === 'iv' ? st.iv : st.pf).template = k; keepOpen(); }, col: (w, c) => { (w === 'iv' ? st.iv : st.pf).color = c; keepOpen(); },
  draft: () => { const e = st.iv, p = P(), r = rowOf(e); if (r.data.items.some(x => Number.isNaN(I.line(x)))) return toast(t('اكتب الأرقام بهذا الشكل: 1234,56')); if (!e.date) return toast(t('اختر تاريخاً صحيحاً ليس في المستقبل.')); act(() => store(p, e), () => { st.iv = null; go('invoices'); toast(t('حُفظت المسودة'), null, OK); }); },
  discard: () => { st.iv = null; go('invoices'); },
  deldraft: () => { const e = st.iv, p = P(); act(async () => { await Store.delInvoice(p.id, e.id); p.inv.invoices = p.inv.invoices.filter(i => i.id !== e.id); }, () => { st.iv = null; go('invoices'); toast(t('حُذفت المسودة'), null, OK); }); },
  preview: () => { const d = current(); if (!d) return toast(t('اكتب الأرقام بهذا الشكل: 1234,56')); $('dlg').innerHTML = `<h2>${t('معاينة')}</h2><div id="dlprev" class="paper"><div class="skel"></div></div><div class="acts"><button class="btn alt" data-close>${t('إغلاق')}</button></div>`; $('dlg').showModal(); paint($('dlprev'), d).catch(e => { if ($('dlprev')) $('dlprev').innerHTML = `<p class="red">${t('تعذّرت المعاينة.')} ${why(e)}</p>`; }); },
  send: () => send(by(st.iid)), pdf: type => { let f; act(async () => { f = await file(by(st.iid), type); }, () => { download(f.name, f, f.type); toast(t('تم تنزيل الملف'), null, OK); }); },
  xml: () => { const d = doc(by(st.iid)); download(I.name(d) + '.xml', I.xml(d), 'text/xml'); toast(t('نُزّلت الفاتورة الإلكترونية.'), null, OK); },
  paid: () => { $('dlg').innerHTML = `<h2>${t('طريقة الدفع')}</h2>${via('', 'paidvia')}<div class="acts"><button class="btn alt" data-close>${t('إلغاء')}</button></div>`; $('dlg').showModal(); },
  paidvia: v => { const i = by(st.iid); $('dlg').close(); mark(i, { paid_at: today(), paid_via: v }, t('سُجّل الدفع'), { paid_at: null }); }, via: v => { st.iv.via = v; document.querySelectorAll('[data-i^="via:"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.i === 'via:' + v)); }, unpaid: () => mark(by(st.iid), { paid_at: null }, t('أُلغي تسجيل الدفع')),
  remind: () => { const i = by(st.iid); send(i, 'remind').then(() => Store.markInvoice(i.id, { reminded_at: today() })).then(() => { i.reminded_at = today(); if (!$('dlg').open) render(); }).catch(why); },
  toinv: () => start('invoice', by(st.iid)), dup: () => start('invoice', by(st.iid)), keep: () => { const p = P(), i = by(st.iid); act(() => keepPdf(p, i), () => { render(); toast(t('تم الحفظ'), null, OK); }); },
  cancel: () => { const p = P(), i = by(st.iid); ask(t('إلغاء هذه الفاتورة؟'), t('تُصدر فاتورة إلغاء برقم جديد، وتعود المواد إلى المستودع.'), t('إصدار فاتورة إلغاء'), () => { let c; act(async () => { c = await Store.cancelInvoice(i.id); await reload(p); c = p.inv.invoices.find(x => x.id === c.id); await keepPdf(p, c).catch(why); }, () => { st.iid = c.id; render(1); toast(`${t('صدرت فاتورة الإلغاء برقم')} ${c.no}`, null, OK); }); }, true); },
  deloffer: () => { const p = P(), i = by(st.iid); ask(t('حذف هذا العرض؟'), `<bdi>${esc(i.no)}</bdi>`, t('حذف نهائي'), () => act(async () => { await Store.delInvoice(p.id, i.id); p.inv.invoices = p.inv.invoices.filter(x => x.id !== i.id); }, () => { st.itab = 'offer'; go('invoices'); }), true); },
  cu: id => { st.cu = { ...cust(B().customers.find(c => c.id === id)) }; render(); show('cusec'); }, cunew: () => { st.cu = null; render(); $('cu-name').focus(); }, cuinv: () => { const c = B().customers.find(x => x.id === st.cu.id); start('invoice'); st.iv.cust = { ...cust(c), no: custNo(c) }; if (st.view === 'inv-edit') render(); },
  cudel: () => { const p = P(), c = p.inv.customers.find(x => x.id === st.cu.id); act(async () => { await Store.delCustomer(p.id, c.id); p.inv.customers = p.inv.customers.filter(x => x !== c); }, () => { st.cu = null; render(); toast(t('حُذف العميل، وبقيت فواتيره محفوظة'), null, OK); }); },
  ar: id => { st.ar = art(B().articles.find(a => a.id === id)); st.mv = id; render(); show('arsec'); }, arnew: () => { st.ar = null; st.mv = ''; render(); $('ar-name').focus(); }, alow: () => { st.alow = !st.alow; render(); }, mw: k => { st.mw = k; render(); },
  ardel: () => { const p = P(), a = p.inv.articles.find(x => x.id === st.ar.id); ask(t('حذف هذه المادة؟'), `${esc(a.name)}<br>${t('تبقى الفواتير السابقة كما هي.')}`, t('حذف نهائي'), () => act(async () => { await Store.delArticle(p.id, a.id); p.inv.articles = p.inv.articles.filter(x => x !== a); }, () => { st.ar = null; st.mv = ''; render(); }), true); },
  nologo: () => { st.pf.logo = ''; render(); }
};
const show = id => { if (innerWidth <= 820) $(id)?.scrollIntoView({ block: 'start' }); };
const keepOpen = () => { const o = [...document.querySelectorAll('#ivform details')].map(d => d.open); render(); document.querySelectorAll('#ivform details').forEach((d, n) => d.open = o[n]); live(50); };
document.addEventListener('click', ev => { const s = ev.target.closest('[data-i]')?.dataset.i; if (!s) return; const [a, ...r] = s.split(':'); ACT[a]?.(...r); });
document.addEventListener('input', ev => {
  const i = ev.target, d = i.dataset, v = i.type === 'checkbox' ? i.checked : i.value;
  if (/^[iac]q$/.test(i.id)) { st[i.id] = i.value; st.show = 60; return redraw(); }
  if (d.iv && st.iv) {
    const k = d.iv.split('.'); if (k[1]) st.iv.cust[k[1]] = v; else st.iv[k[0]] = v;
    if (d.iv === 'cust.name') { const c = B().customers.find(x => x.name === v); if (c) { st.iv.cust = { ...cust(c), no: custNo(c) }; redraw(); } else { st.iv.cust.id = ''; st.iv.cust.no = ''; } }
    if (d.iv === 'date' && v) { if (st.iv.from > v || !st.iv.to) st.iv.from = v; const days = st.iv.kind === 'offer' ? 30 : +prof().days || 0; st.iv.due = C.addDays(v, days); if ($('iv-due')) $('iv-due').value = st.iv.due; if ($('iv-from')) $('iv-from').value = st.iv.from; }
    live();
  } else if (d.it && st.iv) {
    const [n, k] = d.it.split(':'), x = st.iv.items[n]; x[k] = v;
    if (k === 'name') { const a = B().articles.find(y => y.name === v || y.data.sku && y.data.sku === v); if (a) { const g = a.data.price || 0; Object.assign(x, { article: a.id, name: a.name, sku: a.data.sku, desc: a.data.desc || '', unit: a.data.unit, rate: a.data.rate, price: g ? back(st.iv.gross ? g : g - C.vatOf(g, a.data.rate)) : x.price }); redraw(); $(`it-${n}-qty`)?.select(); } else x.article = ''; }
    sums(); live();
  } else if (d.pf && st.pf) { st.pf[d.pf] = v; if (/refix|start/.test(d.pf)) $('nextno').innerHTML = `<bdi>${esc(nextNo(st.pf, 'invoice'))}</bdi>`; live(); }
  else if (d.cu && st.cu) st.cu[d.cu] = v;
  else if (d.ar && st.ar) { st.ar[d.ar] = v; if (d.ar === 'track') render(); }
});
document.addEventListener('change', ev => { if (ev.target.id === 'logo' && ev.target.files[0]) setLogo(ev.target.files[0]); });
document.addEventListener('submit', ev => { ({ ivform: issue, cuform: saveCust, arform: saveArt, mvform: saveMove, pfform: saveProf })[ev.target.id]?.(); });
addEventListener('resize', () => live(300));
return { after, prof, jobs: () => { const g = f => B().invoices.filter(f).map(i => ({ sum: sum(i) })); return { open: g(i => i.kind !== 'offer' && stat(i) === 'open'), late: g(i => i.kind !== 'offer' && stat(i) === 'late'), offers: g(i => stat(i) === 'offer'), drafts: g(i => stat(i) === 'draft') }; }, unpaid: () => B().invoices.filter(i => i.kind !== 'offer' && /open|late/.test(stat(i))).map(i => ({ due: i.due, sum: sum(i) })), stock: () => { const l = B().articles.filter(a => a.data.track); return { count: l.length, value: Math.round(C.sum(l, a => Math.max(0, a.qty) / 1000 * (a.data.buy || 0))), low: l.filter(low).map(a => ({ name: a.name, left: `${qs(a.qty)} ${a.data.unit || ''}` })) }; }, late: () => B().invoices.filter(i => stat(i) === 'late').map(i => ({ id: i.id, who: i.who, no: i.no, due: i.due, sum: sum(i) })), reset() { Object.assign(st, { iv: null, iid: '', cu: null, ar: null, pf: null, mv: '', mw: 'in', iq: '', cq: '', aq: '', itab: 'invoice', ifl: 'all', alow: false }); pvKey = ''; pvEl = null; }, open: id => ACT.open(id), has: id => !!by(id)?.no };
};
