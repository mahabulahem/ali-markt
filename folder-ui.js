// رفع مجلد كامل: قراءة كل فاتورة على الجهاز، ثم مراجعة إلزامية، ثم حفظ واحد. لا يُحفظ شيء قبل تأكيد المستخدم
window.FolderUI = X => {
const { C, $, esc, eur, parse, back, uid, P, st, V, catSel, canon, catOf, payOf, PAY, guess, extOf, svg, dm, plain, perName, fileName, today, render, act, ask, toast, OK, go, seek, putEntry, delEntry, addFile, prof, fly, loadSpace, size } = X;
const MAX = 20 * 1048576, KN = { purchase: t('مشتريات'), expense: t('مصاريف'), sale: t('مبيعات'), doc: t('مستند') };
const BANG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500 21.500 20h-19zM12 10v4.500M12 17.200v.3"/></svg>';
let F = null, run = 0, picker = null, url = '';
const mine = () => F && P() && F.shop === P().id ? F : null, live = () => F.l.filter(x => !x.out), left = () => live().filter(x => !x.ok), one = id => F?.l.find(x => x.id === id);
const g = x => ({ 7: parse(x.g7), 19: parse(x.g19), 0: parse(x.g0) }), sum = x => x.grp === 'doc' ? 0 : C.gross({ g: g(x) }) || 0, low = s => String(s || '').trim().toLowerCase();
const stem = x => x.file.name.replace(/\.\w+$/, '').slice(0, 100);

// الملفات: كل ما في المجلد ومجلداته. ما لا يُقرأ يُذكر بالاسم ولا يُهمل بصمت
function add(files) {
  const p = P(); if (!p || st.twin) return; if (F && F.shop !== p.id) reset();
  F ||= { shop: p.id, l: [], skip: [], at: '', show: 'all', stop: false };
  const list = files.map(f => ({ f, path: f.path || f.file?.webkitRelativePath || f.webkitRelativePath || f.name })).map(({ f, path }) => ({ file: f.file || f, path: String(path || (f.file || f).name).replace(/^\//, '') })).filter(({ file, path }) => !/(^|\/)(\.|__MACOSX\/|thumbs\.db$|desktop\.ini$)/i.test(path) && !F.l.some(x => x.path === path && x.file.size === file.size && x.file.lastModified === file.lastModified));
  list.sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }));
  for (const { file, path } of list) { const ext = extOf(file), big = file.size > (/pdf|xml/.test(ext) ? MAX : 2 * MAX); if (!ext || !file.size || big) F.skip.push([path, !ext ? t('نوع غير مدعوم') : big ? t('أكبر من 20 ميغابايت') : t('ملف فارغ')]); else F.l.push({ id: uid(), file, path, ext, grp: 'purchase', date: '', who: '', no: '', cat: '', g7: '', g19: '', g0: '', card: '', pay: '', wait: true }); }
  if (!F.l.length) { const n = F.skip.length; F = null; return toast(n ? t('لا توجد فواتير بصيغة PDF أو صورة أو XML في هذا المجلد.') : t('المجلد فارغ.')); }
  F.stop = false; if (st.view === 'folder') render(); else go('folder'); read();
}
function pick() {
  picker?.remove(); const i = picker = document.createElement('input'); i.type = 'file'; i.multiple = true; i.webkitdirectory = true; i.hidden = true; i.id = 'fopick';
  i.onchange = () => { const l = [...i.files]; i.remove(); if (l.length) add(l); }; document.body.append(i); i.click();
}
// إفلات مجلد فوق الصفحة
async function walk(e, out) {
  if (e.isFile) return void out.push({ file: await new Promise((ok, no) => e.file(ok, no)), path: e.fullPath });
  const r = e.createReader(); for (let l; (l = await new Promise((ok, no) => r.readEntries(ok, no))).length;) for (const x of l) await walk(x, out);
}
function drop(entries) { const out = []; (async () => { for (const e of entries) await walk(e, out); add(out); })().catch(e => { console.warn(e); toast(t('تعذّرت قراءة المجلد. يُرجى المحاولة بزر رفع مجلد.')); }); }

// النوع: من الملف نفسه، ثم من اسم المجلد، ثم من سجل المورّد
const HINT = /*raw*/ [['sale', /verk[aä]uf|einnahm|umsatz|kassenb|z-?bon|z-?bericht|sales|مبيعات|تقارير الصندوق/i], ['purchase', /eink[aä]uf|waren|lieferant|purchase|مشتريات|موردين/i], ['expense', /ausgab|kosten|betriebs|expense|مصاريف|مصروفات/i]];
function kindOf(x, r) {
  const own = low(prof().name); if (r.kind === 'sale' || own.length > 3 && low(r.who).includes(own)) return 'sale';
  const dir = x.path.split('/').slice(0, -1).reverse(); for (const d of dir) { const h = HINT.find(([, re]) => re.test(d)); if (h) return h[0]; }
  return guess(x, r);
}
async function read() {
  if (run) return; const me = run = Date.now(), f = F;
  for (let x; F === f && !f.stop && (x = f.l.find(u => u.wait));) {
    f.now = x; f.p = 0; tick();
    try {
      const b = await x.file.arrayBuffer(); x.hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(v => v.toString(16).padStart(2, '0')).join('');
      const r = await Reader.read(x.file, p => { f.p = p; bar(); }); x.grp = kindOf(x, r); x.sure = !!(r.sure && r.total);
      Object.assign(x, { date: r.date && r.date <= today() ? r.date : '', late: r.date > today(), who: x.grp === 'sale' ? '' : r.who, no: r.no, g7: back(r.g[7]), g19: back(r.g[19]), g0: back(r.g[0]), rcat: r.cat || '', ...(r.card ? { card: back(r.card) } : {}), split: r.split ? C.payNote(r.split) : '' }); fit(x);
    } catch (e) { console.warn(e); x.err = true; }
    x.wait = false; if (F !== f) break; if (!f.at || !one(f.at) || one(f.at).wait) { f.at = x.id; tick(true); } else tick();
  }
  if (run === me) run = 0; if (F === f) { f.now = null; tick(!f.at); } else if (F && !F.stop && F.l.some(u => u.wait)) read();
}
function fit(x) { if (x.grp === 'expense' && !x.cat) x.cat = catOf(x.who) || x.rcat || ''; if (x.grp === 'doc' && !x.no) x.no = stem(x); if (x.grp === 'doc' && !x.date) x.date = today(); }

// العلامات: تُحسب من البيانات الحالية، فتختفي عند التصحيح
function month() { const n = {}; const l = F.l.filter(x => x.date && x.grp !== 'doc'); for (const x of l) { const m = x.date.slice(0, 7); n[m] = (n[m] || 0) + 1; } const [m, k] = Object.entries(n).sort((a, b) => b[1] - a[1])[0] || []; return l.length >= 4 && k / l.length >= .6 ? m : ''; }
function warn(x, m = month()) {
  if (x.wait || x.out) return []; const w = [];
  if (x.err && !x.edited) w.push(t('تعذّرت قراءة هذا الملف. يُرجى إدخال البيانات يدوياً.'));
  if (!x.date) w.push(x.late ? t('تاريخ الفاتورة المقروء في المستقبل. يُرجى إدخال التاريخ الصحيح.') : t('لم يُعثر على التاريخ.'));
  if (x.grp === 'doc') return w;
  if (!sum(x)) { if (!x.err || x.edited) w.push(t('لم يُعثر على المبلغ.')); } else if (!x.sure && !x.edited) w.push(t('المبالغ أو تقسيم الضريبة غير مؤكدة.'));
  if (x.grp !== 'sale' && !x.who.trim() && !x.err) w.push(t('لم يُعثر على اسم المورّد.'));
  if (m && x.date && x.date.slice(0, 7) !== m) w.push(`${t('التاريخ خارج شهر بقية الفواتير:')} ${plain(perName('month', x.date))}`);
  return w;
}
const alike = (a, b, sa, sb) => sa > 0 && sa === sb && (!!low(a.no) && low(a.no) === low(b.no) || a.date === b.date && (!!low(a.who) && low(a.who) === low(b.who) || a.sale && b.sale));
function dup(x) {
  if (x.wait || x.out) return ''; const s = sum(x), me = { ...x, sale: x.grp === 'sale' };
  const at = F.l.indexOf(x), b = F.l.slice(0, at).find(y => !y.wait && !y.out && (y.hash && y.hash === x.hash || x.grp !== 'doc' && alike(me, { ...y, sale: y.grp === 'sale' }, s, sum(y)))); if (b) return `${t('تبدو مكررة داخل المجلد:')} ${b.path}`;
  if (x.grp === 'doc') return ''; const e = P().raw.find(e => e.id !== x.eid && alike(me, { ...e, sale: e.kind === 'sale' }, s, C.gross(e))); if (e) return `${t('تبدو محفوظة سابقاً:')} ${[e.who, e.no, `${dm(e.date)} ${e.date.slice(0, 4)}`].filter(Boolean).join(t('، '))}`;
  const f = P().files.find(f => f.amount && alike(me, { ...f, sale: f.grp === 'sale' }, s, f.amount)); if (f) return `${t('الملف محفوظ سابقاً:')} ${fileName(f)}`;
  return x.grp === 'sale' && x.date && P().entries.some(e => e.kind === 'sale' && e.date === x.date && e.id !== x.eid) ? t('توجد مبيعات محفوظة لهذا اليوم.') : '';
}
function bad(x) {
  const v = g(x), c = parse(x.card || '');
  if (!x.date || x.date > today()) return ['date', t('اختر تاريخاً صحيحاً ليس في المستقبل.')];
  if (x.grp === 'doc') return x.no.trim() ? null : ['no', t('اكتب اسم المستند.')];
  for (const k of [7, 19, 0]) if (Number.isNaN(v[k])) return ['g' + k, t('يوجد مبلغ غير صحيح. اكتبه بهذا الشكل: 1234,56')];
  if (!(sum(x) > 0)) return ['g7', t('أدخل مبلغاً واحداً على الأقل.')];
  if (x.grp === 'sale' && Number.isNaN(c)) return ['card', t('مبلغ البطاقة غير صحيح.')];
  if (x.grp === 'sale' && c > sum(x)) return ['card', t('المدفوع بالبطاقة أكبر من مجموع المبيعات.')];
  return x.grp === 'expense' && !x.cat ? ['cat', t('اختر نوع المصروف.')] : null;
}
const entry = x => ({ id: x.eid ||= uid(), kind: x.grp, date: x.date, who: x.grp === 'sale' ? '' : x.who.trim(), no: x.no.trim(), cat: x.grp === 'expense' ? canon(x.cat) : '', note: x.grp === 'sale' && x.split || '', fixed: false, card: x.grp === 'sale' ? parse(x.card || '') : 0, pay: x.grp === 'sale' ? 'cash' : x.pay || payOf(x.grp, x.who), g: g(x) });
const meta = x => ({ grp: x.grp, date: x.date, who: x.grp === 'sale' ? '' : x.who.trim(), no: x.no.trim(), cat: x.grp === 'expense' ? canon(x.cat) : '', amount: sum(x) });

// العرض
const chip = (c, x) => `<span class="fx ${c}">${x}</span>`;
const state = (x, m) => x.wait ? chip('', t('بانتظار القراءة')) : x.out ? chip('', t('مستبعدة')) : `${x.ok ? chip('ok', t('تم التأكيد')) : ''}${dup(x) ? chip('dup', t('مكررة؟')) : ''}${!x.ok && warn(x, m).length ? chip('un', t('غير مؤكدة')) : ''}` || chip('', t('للمراجعة'));
const row = (x, m) => `<li><button type="button" class="row fo ${x.id === F.at ? 'fon' : ''} ${x.out ? 'gone' : ''}" data-fo="open:${x.id}" ${x.id === F.at ? 'aria-current="true"' : ''} ${x.wait ? 'disabled' : ''}><span><b dir="auto">${esc(x.wait ? x.file.name : x.grp === 'doc' ? x.no : x.who || (x.grp === 'sale' ? t('مبيعات الصندوق') : x.file.name))}</b><small>${x.wait ? '' : `${KN[x.grp]}${x.date ? `${t('،')} ${dm(x.date)}` : ''}`}</small></span><span class="amt">${x.wait || !sum(x) ? '' : eur(sum(x))}<span class="fxs">${state(x, m)}</span></span></button></li>`;
const SHOW = { all: [t('الكل'), () => true], todo: [t('للمراجعة'), x => !x.ok && !x.out], flag: [t('عليها علامة'), x => !x.out && !x.wait && (!!dup(x) || !x.ok && warn(x).length > 0)], ok: [t('تم التأكيد'), x => x.ok && !x.out] };
const listHtml = () => { const m = month(), l = F.l.filter(SHOW[F.show][1]); return `<div class="chips" role="group" aria-label="${t('عرض')}">${Object.entries(SHOW).map(([k, [n, f]]) => `<button type="button" data-fo="show:${k}" aria-pressed="${F.show === k}">${n} <bdi>${F.l.filter(f).length}</bdi></button>`).join('')}</div><ul class="list">${l.map(x => row(x, m)).join('') || `<li class="soft">${t('لا توجد فواتير هنا.')}</li>`}</ul>`; };
const barHtml = () => {
  const n = F.l.length, r = F.l.filter(x => !x.wait).length, a = live(), k = a.filter(x => x.ok).length, on = r < n;
  return `<div class="fob"><p><b>${on ? F.stop ? t('توقفت القراءة') : t('جارٍ قراءة الفواتير') : t('اكتملت القراءة')}</b><bdi>${r} / ${n}</bdi></p><div class="meter" role="progressbar" aria-label="${t('القراءة')}" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${r}"><i id="fop" style="width:${((r + (on && !F.stop ? (F.p || 0) / 100 : 0)) / n * 100).toFixed(1)}%"></i></div>${on ? `<p class="small soft"><span dir="auto">${esc(F.stop ? '' : F.now?.path || '')}</span><button type="button" class="lnk" data-fo="${F.stop ? 'resume' : 'stop'}">${F.stop ? t('متابعة القراءة') : t('إيقاف القراءة')}</button></p>` : ''}</div>
<div class="fob"><p><b>${t('المراجعة')}</b><bdi>${k} / ${a.length}</bdi></p><div class="meter"><i style="width:${a.length ? (k / a.length * 100).toFixed(1) : 100}%"></i></div></div>`;
};
const endHtml = () => {
  const a = live(), n = left().length, s = k => C.sum(a.filter(x => x.grp === k && x.ok), sum), no = n || !a.length;
  return `<dl class="fos">${['sale', 'purchase', 'expense'].map(k => `<div><dt>${KN[k]}</dt><dd>${eur(s(k))}</dd></div>`).join('')}</dl><button type="button" class="btn" data-fo="save" ${no ? 'disabled' : ''}>${t('حفظ الكل')} <bdi>(${a.filter(x => x.ok).length})</bdi></button>${n ? `<span class="soft">${t('بقي للمراجعة:')} <bdi>${n}</bdi></span>` : ''}`;
};
const fld = (x, k, n, a = '') => `<label>${n}<input id="fo-${k}" data-fof="${k}" autocomplete="off" ${a} value="${esc(x[k])}"></label>`, money = 'inputmode="decimal" placeholder="0,00"';
const noteHtml = x => { const d = dup(x), w = x.ok ? [] : warn(x); return `${d ? `<p class="fow dup" role="status">${BANG}<span dir="auto">${esc(d)}</span></p>` : ''}${w.length ? `<div class="fow un" role="status">${BANG}<span>${w.map(esc).join('<br>')}</span></div>` : ''}`; };
const actHtml = x => `${x.ok ? `<span class="fx ok">${t('تم التأكيد')}</span><button type="button" class="btn alt" data-fo="next">${t('التالي')}</button>` : `<button class="btn" id="fook">${dup(x) ? t('حفظها رغم التكرار') : t('تأكيد والتالي')}</button>`}<button type="button" class="btn alt" data-fo="out:${x.id}">${t('استبعاد')}</button>`;
function cardHtml() {
  const x = one(F.at); if (!x || x.wait) return `<div class="skel"></div><div class="skel"></div>`;
  const i = F.l.indexOf(x) + 1, h = `<div class="uph"><div><b dir="auto">${esc(x.file.name)}</b><small class="soft" dir="auto">${esc(x.path.split('/').slice(0, -1).join(' / '))}</small></div><bdi class="soft">${i} / ${F.l.length}</bdi></div>`;
  if (x.out) return `${h}<p class="soft">${t('هذه الفاتورة مستبعدة ولن تُحفظ.')}</p><div class="acts"><button type="button" class="btn" data-fo="in:${x.id}">${t('إعادتها')}</button><button type="button" class="btn alt" data-fo="next">${t('التالي')}</button></div>`;
  const s = x.grp === 'sale', d = x.grp === 'doc';
  return `${h}<div id="fonote">${noteHtml(x)}</div><form id="foform" novalidate>
<div class="seg full four" role="group" aria-label="${t('النوع')}">${Object.entries(KN).map(([k, n]) => `<button type="button" data-fo="kind:${k}" aria-pressed="${x.grp === k}">${n}</button>`).join('')}</div>
${d ? `<div class="g2">${fld(x, 'no', t('اسم المستند'), 'dir="auto" maxlength="100"')}${fld(x, 'date', t('التاريخ'), `type="date" max="${today()}"`)}</div>` : `${s ? '' : `<div class="${x.grp === 'expense' ? 'g2' : ''}">${fld(x, 'who', x.grp === 'expense' ? t('الجهة المدفوع لها') : t('المورّد'), 'dir="auto" maxlength="200"')}${x.grp === 'expense' ? `<label>${t('نوع المصروف')}${catSel('id="fo-cat" data-fof="cat"', x.cat)}</label>` : ''}</div>`}
<div class="g2">${fld(x, 'no', s ? t('رقم Z-Bon أو الفاتورة') : t('رقم الفاتورة'), 'dir="auto" maxlength="100"')}${fld(x, 'date', t('التاريخ'), `type="date" max="${today()}"`)}</div>
<div class="g3">${fld(x, 'g7', '<bdi>7 %</bdi>', money)}${fld(x, 'g19', '<bdi>19 %</bdi>', money)}${fld(x, 'g0', t('دون ضريبة'), money)}</div>
<p class="fot"><span>${t('المجموع شاملاً الضريبة')}</span><b id="fosum">${eur(sum(x))}</b></p>
${s ? fld(x, 'card', t('منها مدفوع بالبطاقة'), money) : `<div class="seg full pays" role="group" aria-label="${t('طريقة الدفع')}">${Object.entries(PAY).map(([k, n]) => `<button type="button" data-fo="pay:${k}" aria-pressed="${(x.pay || payOf(x.grp, x.who)) === k}">${svg(k)}${n}</button>`).join('')}</div>`}`}
<p id="foerr" class="red" role="alert" hidden></p><div class="acts" id="foact">${actHtml(x)}</div></form>`;
}
V.folder = () => {
  if (!mine()) return `<div class="top"><h1>${t('رفع مجلد')}</h1></div><section class="drop"><p class="soft">${t('PDF أو صورة أو فاتورة إلكترونية XML')}</p><div class="acts"><button type="button" class="btn tagb" data-fo="pick">${svg('files')}${t('اختيار مجلد')}</button><a class="btn alt" href="#files">${t('الملفات والفواتير')}</a></div></section>`;
  return `<div class="top"><h1>${t('مراجعة الفواتير')}</h1><div class="acts"><button type="button" class="btn alt" data-fo="pick">${t('إضافة مجلد')}</button><button type="button" class="btn alt" data-fo="cancel">${t('إلغاء الكل')}</button></div></div>
<section class="fin fobs" id="fobar">${barHtml()}</section>
<div class="fog"><section class="fin" id="focard">${cardHtml()}</section><section class="fin fov" id="foview" aria-label="${t('الفاتورة')}"></section><section class="fin" id="folist">${listHtml()}</section></div>
${F.skip.length ? `<section class="fin"><details><summary><span>${t('ملفات لم تُقرأ:')} <bdi>${F.skip.length}</bdi></span></summary><ul class="list">${F.skip.map(([n, w]) => `<li class="fosk"><span dir="auto">${esc(n)}</span><small class="soft">${w}</small></li>`).join('')}</ul></details></section>` : ''}
<div class="foend ${left().length ? '' : 'ready'}" id="foend">${endHtml()}</div>`;
};
const end = () => { $('foend').innerHTML = endHtml(); $('foend').classList.toggle('ready', !left().length); };
const bar = () => { const n = F?.l.length, i = $('fop'); if (i) i.style.width = ((F.l.filter(x => !x.wait).length + (F.p || 0) / 100) / n * 100).toFixed(1) + '%'; };
// التحديث أثناء القراءة لا يمسّ الحقول التي يكتب فيها المستخدم
function tick(all) {
  if (!mine() || !$('fobar')) return; const on = document.activeElement?.closest?.('#fobar,#folist')?.id, act0 = document.activeElement?.dataset?.fo;
  $('fobar').innerHTML = barHtml(); const u = $('folist').querySelector('.list'), y = u?.scrollTop; $('folist').innerHTML = listHtml(); const n = $('folist').querySelector('.list'); if (n && y) n.scrollTop = y; end();
  if (on && act0) $(on)?.querySelector(`[data-fo="${CSS.escape(act0)}"]`)?.focus({ preventScroll: true });
  if (all) { $('focard').innerHTML = cardHtml(); view(); } else soft();
}
function soft() { const x = one(F.at); if (!x || x.wait || x.out) return; if ($('fonote')) $('fonote').innerHTML = noteHtml(x); if ($('fosum')) $('fosum').innerHTML = eur(sum(x)); }
let shown = '';
async function view() {
  const box = $('foview'), x = one(F?.at); if (!box) return; if (!x || x.wait) { box.innerHTML = '<div class="skel"></div>'; return; }
  const id = shown = x.id; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(x.ext === 'xml' ? new Blob([x.file], { type: 'text/plain' }) : x.file.type ? x.file : new Blob([x.file], { type: { pdf: 'application/pdf', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[x.ext] }));
  if (x.ext === 'xml') { box.innerHTML = `<p class="soft">${t('فاتورة إلكترونية')}${t('، ')}${size(x.file.size)}</p>`; return; }
  const full = `<a class="lnk" href="${url}" target="_blank" rel="noopener">${t('فتح الملف')}</a>`;
  if (x.ext !== 'pdf') { box.innerHTML = `<img src="${url}" alt="${t('صورة الملف')}">${full}`; return; }
  box.innerHTML = '<div class="skel"></div>';
  try { const c = await Reader.pages(x.file, 3); if (shown !== id || !$('foview')) return; const b = $('foview'); b.innerHTML = full; b.prepend(...c); } catch (e) { console.warn(e); if (shown === id && $('foview')) $('foview').innerHTML = `<p class="soft">${t('تعذّر عرض الملف.')}</p>${full}`; }
}
function open(id, focus) { F.at = id; tick(true); if (innerWidth <= 820) $('focard')?.scrollIntoView({ block: 'start' }); else if (focus) ($('fook') || $('focard')?.querySelector('.acts .btn'))?.focus({ preventScroll: true }); near(); }
function near() { const l = $('folist')?.querySelector('.list'), r = l?.querySelector('.fon'); if (r) l.scrollTop += r.getBoundingClientRect().top - l.getBoundingClientRect().top - 60; }
function next() {
  const i = F.l.findIndex(x => x.id === F.at), o = [...F.l.slice(i + 1), ...F.l.slice(0, Math.max(0, i))].find(x => !x.wait && !x.ok && !x.out);
  if (o) return open(o.id, true); const w = F.l.find(x => x.wait); if (w && !F.stop) { F.at = w.id; tick(true); } else { tick(true); $('foend')?.querySelector('.btn')?.focus({ preventScroll: true }); }
}
function confirm1() {
  const x = one(F.at); if (!x || x.wait || x.out) return; const b = bad(x); $('foform').querySelectorAll('[aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
  if (b) { $('foerr').textContent = b[1]; $('foerr').hidden = false; const i = $('fo-' + b[0]); i?.setAttribute('aria-invalid', 'true'); i?.focus(); return; }
  x.ok = true; next();
}
function save() {
  if (!mine() || left().length || !live().length) return; const p = P(), f = F, all = live().length; let n = 0, k = 0; const ms = {}, w = f.l.find(x => !x.out && bad(x)); if (w) { w.ok = false; return open(w.id); }
  const step = () => { const e = $('foend'); if (e) e.innerHTML = `<div class="fob"><p><b>${t('جارٍ الحفظ')}</b><bdi>${n} / ${all}</bdi></p><div class="meter"><i style="width:${(n / all * 100).toFixed(1)}%"></i></div></div>`; };
  act(async () => {
    try {
      for (let x; (x = f.l.find(u => !u.out));) {
        step(); let e = null; if (x.grp !== 'doc') { e = entry(x); await putEntry(p, e); }
        // تعذّر حفظ الملف: تُلغى حركته أيضاً، فتبقى الفاتورة كاملة في القائمة
        try { await addFile(p, x.file, { ...meta(x), entry: e?.id || null }); } catch (er) { if (e) await delEntry(p, e.id).catch(() => {}); F === f && (f.at = x.id); throw er; }
        f.l = f.l.filter(u => u !== x); n++; f.done = (f.done || 0) + 1; if (e) { k++; const m = x.date.slice(0, 7); ms[m] = (ms[m] || 0) + 1; }
      }
    } catch (er) { if (n) { loadSpace(); } if (F === f && st.view === 'folder') render(), view(); throw er; }
  }, () => {
    if (F === f) reset(); if (P() !== p) return; const m = Object.entries(ms).sort((a, b) => b[1] - a[1])[0]?.[0]; if (m) seek(m + '-01'); if (k) { st.f = 'all'; st.q = ''; go('entries'); fly('purchase'); } else go('files'); loadSpace();
    toast(`${t('تم حفظ الفواتير مع ملفاتها. العدد:')} ${f.done}`, null, OK);
  });
}
function reset() { F = null; shown = ''; if (url) URL.revokeObjectURL(url); url = ''; picker?.remove(); picker = null; }
const ACT = {
  pick, open, next, save, resume() { F.stop = false; tick(); read(); }, stop() { F.stop = true; tick(!one(F.at) || one(F.at).wait); }, show(k) { F.show = k; tick(); },
  kind(k) { const x = one(F.at); if (!x) return; if (x.grp === 'doc' && x.no === stem(x)) x.no = ''; x.grp = k; x.ok = false; fit(x); tick(true); }, pay(k) { const x = one(F.at); x.pay = k; x.ok = false; tick(true); },
  out(id) { const x = one(id); x.out = true; x.ok = false; next(); }, in(id) { one(id).out = false; tick(true); },
  cancel() { ask(t('إلغاء المراجعة؟'), t('لن يُحفظ أي شيء من هذا المجلد.'), t('إلغاء الكل'), () => { reset(); go('files'); }, true, t('متابعة المراجعة')); }
};
document.addEventListener('click', ev => { const el = ev.target.closest('[data-fo]'); if (!el || !P()) return; const [k, v] = el.dataset.fo.split(':'); if (!Object.hasOwn(ACT, k) || k !== 'pick' && !mine()) return; ACT[k](v); });
document.addEventListener('submit', ev => { if (ev.target.id === 'foform') { ev.preventDefault(); confirm1(); } });
document.addEventListener('input', ev => {
  const k = ev.target.dataset?.fof, x = k && mine() && one(F.at); if (!x || k === 'cat' && ev.target.tagName === 'SELECT' && ev.target.value.startsWith('__')) return;
  x[k] = ev.target.value; const was = x.ok; x.ok = false; if (/^g\d/.test(k)) x.edited = true; ev.target.removeAttribute('aria-invalid'); if ($('foerr')) $('foerr').hidden = true;
  soft(); if (was || $('fook')) $('foact').innerHTML = actHtml(x); $('folist').innerHTML = listHtml(); end(); $('fobar').innerHTML = barHtml();
});
addEventListener('beforeunload', e => { if (F?.l.length) e.preventDefault(); });
return { add, drop, pick, reset, dirty: () => !!F?.l.length, after: () => { if (st.view === 'folder' && mine()) view(); }, btn: () => `<button type="button" class="btn alt" id="fold" data-fo="pick">${svg('files')}${t('رفع مجلد')}</button>`,
  open: () => mine() ? `<section class="send"><div><h2>${t('مراجعة لم تكتمل')}</h2><p>${t('بقي للمراجعة:')} <bdi>${left().length}</bdi></p></div><a class="btn tagb" href="#folder">${t('متابعة المراجعة')}</a></section>` : '' };
};
