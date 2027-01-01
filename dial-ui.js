// دولاب الاختصارات: زر صغير على يسار الشاشة يفتح نصف دائرة، وصفحة يختار فيها المستخدم اختصاراته
window.DialUI = X => {
const { C, $, esc, st, V, TV, P, L, act, toast, why, head, today, go, goThen, press, per, prof, addKind, addX, show, pick, setPref, print, change, wait, still, shops, cats, FILES } = X;
const NS = 'http://www.w3.org/2000/svg', SLOTS = 7, STEP = 180 / SLOTS, R = 300, R0 = 64, MAX = 40;

// كل ما يمكن اختصاره. الحقول: المفتاح، المجموعة، الاسم، الأيقونة، ما يحدث، ثم كلمات إضافية للبحث. m: للحساب الأساسي فقط
const G = { add: t('إدخال جديد'), rep: t('الأرباح والتقارير'), cash: t('الصندوق والبنك'), list: t('الحركات'), inv: t('الفواتير والعملاء'), off: t('عروض واتساب'), file: t('الملفات والمستشار الضريبي'), date: t('المواعيد'), card: t('المتجر والبطاقة'), data: t('النسخ والبيانات'), look: t('المظهر واللغة'), acc: t('الحساب والمشاريع'), adm: t('أدوات المدير') };
const SZ = ['xxs', 'xs', 's', 'm', 'l', 'xl'], sz = n => { const k = SZ[SZ.indexOf(Prefs.size) + n]; if (k) setPref('size', k); else toast(n > 0 ? t('هذا أكبر حجم') : t('هذا أصغر حجم')); };
const all = () => {
  const l = [], a = (id, g, n, i, f, o = {}) => l.push({ id, g, n, i, f, w: '', ...o }), m = { m: 1 }, tw = f => () => st.twin ? f[1]() : f[0](), page = v => () => go(v), set = (k, v) => () => setPref(k, v);
  a('add', 'add', t('إدخال المبيعات'), 'profit', tw([() => addKind('sale'), () => addX('sale')]), { w: t('مبيعات الصندوق') });
  a('buy', 'add', t('إدخال المشتريات'), 'projects', tw([() => addKind('purchase'), () => addX('purchase')]), { w: t('مشتريات البضاعة') });
  a('exp', 'add', t('إدخال المصاريف'), 'card', tw([() => addKind('expense'), () => addX('expense')]));
  a('doc', 'add', t('حفظ مستند'), 'doc', () => addKind('doc'), m);
  a('fixnew', 'add', t('مصروف ثابت جديد'), 'fixed', X.newRule);
  a('fixed', 'add', t('المصاريف الثابتة'), 'fixed', page('fixed'));
  for (const c of cats()) a('cat:' + c, 'add', `${t('مصروف:')} ${L(c)}`, 'card', () => X.addCat(c), { ...m, own: 1 });
  a('home', 'rep', t('الرئيسية'), 'home', page('home'));
  for (const [u, n, i] of [['day', t('أرقام اليوم'), 'day'], ['month', t('أرقام الشهر'), 'month'], ['quarter', t('أرقام الربع'), 'quarter'], ['year', t('أرقام السنة'), 'year']]) a('h-' + u, 'rep', n, i, () => { per(u)(); X.repaint('home'); });
  a('yest', 'rep', t('أرقام الأمس'), 'day', () => { per('day')(); st.at = C.addDays(today(), -1); X.repaint('home'); });
  for (const [u, n, i] of [['month', t('أرباح الشهر'), 'month'], ['quarter', t('أرباح الربع'), 'quarter'], ['year', t('أرباح السنة'), 'year'], ['range', t('أرباح مدة محددة'), 'range']]) a('p-' + u, 'rep', n, i, () => { prof(u)(); X.repaint('profit'); });
  a('stockval', 'rep', t('جرد نهاية الشهر'), 'projects', () => goThen('profit', () => $('stock')?.scrollIntoView({ block: 'center' })), m);
  a('pprint', 'rep', t('طباعة الأرباح PDF'), 'doc', () => goThen('profit', () => wait(500).then(print)), m);
  a('tax', 'rep', t('ضريبة الربع الحالي'), 'tax', () => { per('quarter')(); X.repaint('tax'); }, { ...m, w: t('إقرار ضريبة المبيعات') });
  a('taxprev', 'rep', t('ضريبة الربع السابق'), 'prev', () => { per('quarter')(); st.at = C.shift('quarter', today(), -1); X.repaint('tax'); }, m);
  a('tprint', 'rep', t('طباعة الضريبة PDF'), 'doc', () => goThen('tax', () => wait(500).then(print)), m);
  a('hedit', 'rep', t('تعديل النوافذ'), 'home', page('hedit'), { w: t('نوافذ الرئيسية') });
  a('cash', 'cash', t('المالية'), 'cash', page('cash'), { ...m, w: t('الصندوق والبنك') }); a('m-cash', 'cash', t('حركة الصندوق'), 'cash', page('m-cash'), m); a('m-bank', 'cash', t('حركة البنك'), 'bank', page('m-bank'), m); a('c-setc', 'cash', t('إدخال رصيد الصندوق'), 'cash', () => X.cash('set', { acc: 'cash' }), m); a('c-setb', 'cash', t('إدخال رصيد البنك'), 'bank', () => X.cash('set', { acc: 'bank' }), m);
  for (const [k, n, i, s] of [['out', t('سحب من الصندوق'), 'out', 'cash-'], ['in', t('إيداع في الصندوق'), 'in', 'cash+'], ['wd', t('سحب من البنك'), 'bank', 'bank-'], ['dep', t('إيداع في البنك'), 'bank', 'bank+'], ['tax', t('دفع ضريبة المبيعات'), 'pct']]) a('c-' + k, 'cash', n, i, () => s ? X.side(s) : X.cash(k), m);
  a('l-all', 'list', t('كل الحركات'), 'list', show('all'));
  a('l-sale', 'list', t('قائمة المبيعات'), 'profit', show('sale'), m); a('l-buy', 'list', t('قائمة المشتريات'), 'projects', show('purchase'), m); a('l-exp', 'list', t('قائمة المصاريف'), 'card', show('expense'), m);
  a('find', 'list', t('بحث في الحركات'), 'find', () => { st.f = 'all'; st.q = ''; goThen('entries', () => $('q')?.focus()); });
  a('inv', 'inv', t('فاتورة جديدة'), 'invoices', () => goThen('invoices', press('[data-i="new:invoice"]')), m);
  a('quote', 'inv', t('عرض سعر جديد'), 'doc', () => goThen('invoices', press('[data-i="new:offer"]')), m);
  a('invs', 'inv', t('فواتير البيع'), 'invoices', () => { st.itab = 'invoice'; st.ifl = 'all'; X.repaint('invoices'); }, m);
  a('invopen', 'inv', t('فواتير غير مدفوعة'), 'invoices', () => { st.itab = 'invoice'; st.ifl = 'open'; X.repaint('invoices'); }, m);
  a('invlate', 'inv', t('فواتير متأخرة'), 'dates', () => { st.itab = 'invoice'; st.ifl = 'late'; X.repaint('invoices'); }, m);
  a('quotes', 'inv', t('عروض الأسعار'), 'doc', () => { st.itab = 'offer'; st.ifl = 'all'; X.repaint('invoices'); }, m);
  a('cust', 'inv', t('العملاء'), 'users', page('inv-customers'), m); a('custnew', 'inv', t('عميل جديد'), 'users', () => goThen('inv-customers', () => { st.cu = null; X.render(); $('cu-name')?.focus(); }), m);
  a('stock', 'inv', t('المستودع'), 'projects', page('inv-stock'), m); a('artnew', 'inv', t('مادة جديدة'), 'projects', () => goThen('inv-stock', () => { st.ar = null; st.mv = ''; X.render(); $('ar-name')?.focus(); }), m);
  a('low', 'inv', t('مواد أوشكت على النفاد'), 'projects', () => { st.alow = true; X.repaint('inv-stock'); }, m); a('invset', 'inv', t('شكل الفواتير وترقيمها'), 'look', page('inv-profile'), m);
  a('offers', 'off', t('عروض واتساب'), 'offers', page('offers'), m);
  for (const [k, n, i] of [['offer', t('عرض جديد'), 'tag'], ['sale', t('خصم جديد'), 'pct'], ['new', t('إعلان منتج جديد'), 'year'], ['info', t('إعلان للعملاء'), 'offers']]) a('o-' + k, 'off', n, i, () => goThen('offers', press(`[data-o="new:${k}"]`)), m);
  a('poster', 'off', t('ملصق مجموعة واتساب'), 'offers', () => goThen('offers', () => { const b = document.querySelector('[data-o="poster"]'); b?.closest('details')?.setAttribute('open', ''); b?.scrollIntoView({ block: 'center' }); }), m);
  a('up', 'file', t('رفع ملفات'), 'add', () => { st.upg = 'auto'; goThen('files', () => $('drop')?.scrollIntoView({ block: 'center' })); }, m);
  a('folder', 'file', t('رفع مجلد'), 'files', () => X.go('folder'), m);
  a('send', 'file', t('إرسال إلى المستشار الضريبي'), 'share', () => goThen('files', press('[data-send]')), m);
  a('files', 'file', t('كل الملفات'), 'files', () => { st.fg = 'all'; X.repaint('files'); }, m);
  for (const [k, n, i] of [['purchase', t('ملفات المشتريات'), 'projects'], ['sale', t('ملفات المبيعات'), 'profit'], ['expense', t('ملفات المصاريف'), 'card'], ['doc', t('مستندات أخرى'), 'doc']]) a('f-' + k, 'file', n, i, () => { st.fg = k; X.repaint('files'); }, m);
  if (Store.access.archive) a('space', 'file', t('رفع إلى الخادم'), 'data', page('s-space'), m);
  a('share', 'file', t('المشاركة من الهاتف'), 'share', page('s-share'));
  a('dates', 'date', t('كل المواعيد'), 'dates', page('dates'), m);
  for (const [k, n, i] of [['bill', t('فاتورة يجب دفعها'), 'card'], ['contract', t('عقد جديد'), 'doc'], ['other', t('موعد جديد'), 'day']]) a('d-' + k, 'date', n, i, () => goThen('dates', press(`[data-d="new:${k}"]`)), m);
  a('info', 'card', t('إرسال معلومات فاتورة'), 'share', () => X.info(), { ...m, w: t('إرسال معلومات فاتورة: لمورد أو لعميل') });
  a('card', 'card', t('البطاقة الإلكترونية'), 'card', page('card'), { ...m, w: 'QR' }); a('profile', 'card', t('الملف التعريفي للمتجر'), 'store', page('profile'), m);
  a('backup', 'data', t('تنزيل نسخة احتياطية'), 'data', () => goThen('s-data', press('[data-backup]'))); a('bmake', 'data', t('إنشاء نسخة الآن'), 'data', () => goThen('s-data', press('[data-bmake]'))); a('datas', 'data', t('النسخ الاحتياطي والبيانات'), 'data', page('s-data'));
  a('dark', 'look', t('تبديل المظهر الفاتح والداكن'), 'moon', () => { setPref('theme', matchDark() ? 'light' : 'dark'); }, { w: t('داكن') }); a('look', 'look', t('المظهر واللغة'), 'look', page('s-look'));
  for (const [k, n] of [['ar', /*raw*/ 'العربية'], ['de', /*raw*/ 'Deutsch'], ['en', /*raw*/ 'English']]) a('lang-' + k, 'look', `${t('اللغة:')} ${n}`, 'look', set('lang', k), { w: n });
  a('big', 'look', t('تكبير الخط'), 'look', () => sz(1)); a('small', 'look', t('تصغير الخط'), 'look', () => sz(-1));
  for (const s of shops()) { a('shop:' + s.id, 'acc', `${t('فتح:')} ${s.name}`, 'store', () => change(s.id, 'home'), { own: 1 }); if (s.twin) a('twin:' + s.id, 'acc', `${t('التوأم:')} ${s.name}`, 'twin', () => change(s.id, 'home', true), { own: 1 }); }
  a('switch', 'acc', t('تبديل المشروع'), 'projects', () => $('shop').click()); a('projects', 'acc', t('المشاريع'), 'projects', page('s-projects')); a('twin', 'acc', t('الحساب التوأم'), 'twin', page('s-twin'));
  a('refresh', 'acc', t('تحديث البيانات'), 'refresh', () => $('refresh').click()); a('set', 'acc', t('الإعدادات'), 'business', page('business')); a('about', 'acc', t('حول البرنامج'), 'about', page('s-about')); a('keys', 'acc', t('تعديل الاختصارات'), 'wheel', page('keys'));
  if (!Store.demo) { a('sec', 'acc', t('الأمان وتسجيل الدخول'), 'lock', page('s-security')); if (!Store.admin) { a('sub', 'acc', t('الاشتراك'), 'card', page('s-sub')); a('help', 'acc', t('خدمة العملاء'), 'users', () => X.chat()); } a('out', 'acc', t('قفل البرنامج'), 'lock', () => X.out(), { w: t('تسجيل الخروج') }); }
  if (Store.admin && !Store.demo) { for (const [k, n, i] of [['list', t('حسابات المستخدمين'), 'users'], ['msgs', t('رسائل وطلبات المستخدمين'), 'offers'], ['pays', t('دفعات المستخدمين'), 'card'], ['set', t('إعدادات المدير'), 'business']]) a('a-' + k, 'adm', n, i, () => { st.atab = k; X.repaint('s-accounts'); }); a('users', 'adm', t('المستخدمون والصلاحيات'), 'users', page('s-users')); }
  return l;
};
const matchDark = () => Prefs.theme === 'dark' || Prefs.theme === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches;
const run = async x => { if (x.m && st.twin) { await change(P().id, 'home'); await wait(80); } x.f(); };

// الاختيارات: محفوظة مع ترتيب الرئيسية في الحساب نفسه
const DEF = ['add', 'buy', 'exp', 'inv', 'up', 'p-month', 'info'], KEY = 'sandook-home'; let pend = null, timer;
const read = () => { if (!Store.demo) return Store.access.home || {}; try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const ids = () => pend || (Array.isArray(read().q) ? read().q : DEF), mine = () => { const m = new Map(all().map(x => [x.id, x])); return ids().map(i => m.get(i)).filter(Boolean); };
const flush = async () => { clearTimeout(timer); const q = pend; if (!q) return; const d = { ...read(), q }; try { if (Store.demo) localStorage.setItem(KEY, JSON.stringify(d)); else await Store.setHome(d); if (pend === q) pend = null; } catch (e) { if (pend === q) pend = null; toast(t('لم يتم الحفظ. ') + why(e)); if (st.view === 'keys') X.render(); } };
const save = l => { pend = l; clearTimeout(timer); timer = setTimeout(flush, 500); };
addEventListener('pagehide', flush);

// ---- نصف الدائرة. الزاوية 0 نحو اليمين، والسالب إلى الأعلى
let d = null; const tab = document.createElement('button'); tab.id = 'dtab'; tab.type = 'button'; tab.hidden = true; tab.setAttribute('aria-haspopup', 'menu'); tab.innerHTML = '<i></i>'; document.body.append(tab); tab.onclick = () => open();
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
const pt = (a, r) => `${(r * Math.cos(a * Math.PI / 180)).toFixed(2)} ${(r * Math.sin(a * Math.PI / 180)).toFixed(2)}`;
const ring = (a, x, y) => `M${pt(-a, x)}L${pt(-a, y)}A${y} ${y} 0 0 1 ${pt(a, y)}L${pt(a, x)}A${x} ${x} 0 0 0 ${pt(-a, x)}Z`;
const lines = s => { const o = ['']; for (const w of s.split(' ')) { if (o.at(-1) && (o.at(-1) + ' ' + w).length > 10) o.push(w); else o[o.length - 1] = (o.at(-1) + ' ' + w).trim(); } const l = o.slice(0, 3).map(x => x.length > 18 ? x.slice(0, 17) + '…' : x); if (o.length > 3) l[2] = l[2].slice(0, 10) + '…'; return l; };
const mod = (a, n) => ((a % n) + n) % n;
function node(v) {
  const n = d.list.length, i = n > SLOTS ? mod(v, n) : v, x = d.list[i], g = el('g', { class: `dw ${mod(v, 2) ? 'b' : 'y'}${x ? '' : ' free'}`, role: 'menuitem', tabindex: '-1', 'aria-label': x ? `${i + 1}. ${x.n}` : t('إضافة اختصار') }), pop = el('g', { class: 'pop' }, g), a = STEP / 2 - .45;
  g.v = v; g.x = x; g.wedge = el('g', {}, pop); el('path', { class: 'base', d: ring(a, R0, R) }, g.wedge); el('path', { class: 'crust', d: ring(a, R - 24, R) }, g.wedge);
  g.no = el('text', { class: 'no', y: 4 }, pop); if (x) g.no.textContent = i + 1;
  g.c = el('g', {}, pop); if (x) { const l = lines(x.n), h = 24 + l.length * 15; const ic = el('g', { class: 'ic', transform: `translate(-12 ${-h / 2 - 2})` }, g.c); ic.innerHTML = X.icon(x.i); l.forEach((s, k) => { el('text', { y: -h / 2 + 37 + k * 15 }, g.c).textContent = s; }); } else el('path', { class: 'plus', d: 'M0 -9V9M-9 0H9' }, g.c);
  return g;
}
// يضع القطع في أماكنها حسب الدوران الحالي. القطعة الخارجة من الطرف تتلاشى
function place() {
  const lo = Math.floor(d.off) - 0, hi = Math.ceil(d.off) + SLOTS - 1, turn = d.list.length > SLOTS;
  for (const [v, g] of d.nodes) if (v < lo || v > hi) { g.remove(); d.nodes.delete(v); }
  for (let v = lo; v <= hi; v++) { let g = d.nodes.get(v); if (!g) { g = node(v); d.nodes.set(v, g); d.wheel.append(g); for (const e of g.c.querySelectorAll('text')) { const w = e.getComputedTextLength(); if (w > 82) e.style.fontSize = (13.5 * 82 / w).toFixed(1) + 'px'; } }
    const k = v - d.off, a = (k - (SLOTS - 1) / 2) * STEP, [cx, cy] = pt(a, 202).split(' '), [nx, ny] = pt(a, R - 12).split(' '), [px, py] = pt(a, 10).split(' ');
    g.wedge.setAttribute('transform', `rotate(${a.toFixed(3)})`); g.c.setAttribute('transform', `translate(${cx} ${cy})`); g.no.setAttribute('transform', `translate(${nx} ${ny})`); g.style.setProperty('--px', px + 'px'); g.style.setProperty('--py', py + 'px'); g.a = a;
    g.style.opacity = !turn ? '' : Math.max(0, Math.min(1, k < 0 ? 1 + k : k > SLOTS - 1 ? SLOTS - k : 1)).toFixed(3); }
  d.rays.setAttribute('transform', `rotate(${(-d.off * STEP).toFixed(2)})`);
}
const items = () => [...d.nodes.values()].sort((a, b) => a.v - b.v);
function glide(to) { const s = d; cancelAnimationFrame(s.raf); s.to = to; if (still()) { s.off = to; return place(); } let last = performance.now(); const f = now => { if (d !== s) return; const dt = Math.min(40, now - last); last = now; s.off += (s.to - s.off) * (1 - Math.exp(-dt / 88)); if (Math.abs(s.to - s.off) < .002) { s.off = s.to; return place(); } place(); s.raf = requestAnimationFrame(f); }; s.raf = requestAnimationFrame(f); }
const spin = n => { if (d && d.list.length > SLOTS) glide(Math.round(d.to ?? d.off) + n); };
function size() { if (!d) return; const s = .8 * Math.min(1.15, (innerHeight - 40) / (2 * R + 16), (innerWidth - 18) / (R + 44)), w = (R + 60) * s, h = (2 * R + 40) * s; d.s = s; d.svg.style.cssText = `width:${w}px;height:${h}px;left:0;top:${(innerHeight - h) / 2}px`; }
// ---- على الكمبيوتر: لوحة في الوسط فيها بحث واختصارات المستخدم وكل الأدوات
const desk = () => innerWidth > 820, mac = /Mac|iPhone|iPad/.test(navigator.platform), cmd = $('cmd'), pal = document.createElement('dialog'); pal.id = 'pal'; document.body.append(pal);
const tileOf = (x, i) => `<button type="button" class="ptile ${i % 2 ? 'b' : 'y'}" data-pal="${esc(x.id)}" style="--i:${i}">${ico(x.i)}<span dir="auto">${esc(x.n)}</span>${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}</button>`;
const lineOf = (x, g) => `<button type="button" class="pline" data-pal="${esc(x.id)}">${ico(x.i)}<span dir="auto">${esc(x.n)}</span>${g ? `<small>${G[x.g]}</small>` : ''}</button>`;
const palBody = q => { const l = all(); if (q.trim()) { const r = l.filter(hits(q)); return r.length ? `<div class="pres">${r.slice(0, 40).map(x => lineOf(x, 1)).join('')}</div>` : `<p class="soft">${t('لا توجد نتائج.')}</p>`; }
  const m = mine(); return `<div class="phead"><h2>${t('اختصاراتك')}</h2><button type="button" class="lnk" data-paledit>${t('تعديل الاختصارات')}</button></div>${m.length ? `<div class="ptiles">${m.map(tileOf).join('')}</div>` : `<p class="soft">${t('لا توجد اختصارات.')}</p>`}<h2 class="pall">${t('كل أدوات البرنامج')}</h2><div class="pgroups">${Object.entries(G).map(([g, n]) => { const r = l.filter(x => x.g === g); return r.length ? `<section><h3>${n}</h3>${r.map(x => lineOf(x)).join('')}</section>` : ''; }).join('')}</div>`; };
function palette() {
  if (pal.open || !P() || $('dlg').open) return; pal.dir = document.documentElement.dir; pal.setAttribute('aria-label', t('بحث واختصارات')); pal.classList.remove('off');
  pal.innerHTML = `<div class="psearch">${ico('find')}<input id="pq" type="search" autocomplete="off" spellcheck="false" placeholder="${t('ابحث عن أداة أو صفحة')}" aria-label="${t('بحث')}"><button type="button" class="pesc" data-palx aria-label="${t('إغلاق')}"><kbd>Esc</kbd></button></div><div class="pbody" id="pbody">${palBody('')}</div>`;
  pal.showModal(); $('pq').focus();
}
const unpal = then => { if (!pal.open) return then?.(); if (still()) { pal.close(); return then?.(); } pal.classList.add('off'); setTimeout(() => { pal.close(); pal.classList.remove('off'); then?.(); }, 150); };
const palRun = id => { const x = all().find(y => y.id === id); if (x) unpal(() => run(x)); };
pal.addEventListener('input', () => { $('pbody').innerHTML = palBody($('pq').value); $('pbody').scrollTop = 0; $('pbody').classList.toggle('q', !!$('pq').value.trim()); });
pal.addEventListener('cancel', e => { e.preventDefault(); if ($('pq').value) { $('pq').value = ''; pal.dispatchEvent(new Event('input')); $('pq').focus(); } else unpal(); });
pal.addEventListener('click', e => { if (e.target === pal) { const r = pal.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) unpal(); return; } const b = e.target.closest('button'); if (!b) return; if (b.dataset.pal) palRun(b.dataset.pal); else if ('paledit' in b.dataset) unpal(() => go('keys')); else if ('palx' in b.dataset) unpal(); });
pal.addEventListener('keydown', e => {
  const q = $('pq'), f = document.activeElement, l = [...pal.querySelectorAll('[data-pal]')]; if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Enter' && f === q) { e.preventDefault(); if (q.value.trim() && l[0]) palRun(l[0].dataset.pal); }
  else if (/^[1-9]$/.test(e.key) && !q.value) { const x = mine()[e.key - 1]; if (x) { e.preventDefault(); palRun(x.id); } }
  else if (/^Arrow/.test(e.key) && !(f === q && /Left|Right/.test(e.key))) {
    e.preventDefault(); if (f === q || !l.includes(f)) return e.key === 'ArrowDown' && l[0]?.focus(); const a = f.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2, v = /Up|Down/.test(e.key), s = /Down|Right/.test(e.key) ? 1 : -1; let best, bd = 1e9;
    for (const o of l) { if (o === f) continue; const b = o.getBoundingClientRect(), dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay, m = (v ? dy : dx) * s, c = Math.abs(v ? dx : dy); if (m < 4) continue; const w = m + c * 3; if (w < bd) { bd = w; best = o; } } if (best) best.focus(); else if (e.key === 'ArrowUp') q.focus();
  } else if (f !== q && e.key.length === 1 && e.key !== ' ' || f !== q && e.key === 'Backspace') q.focus();
});
cmd.onclick = palette; document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.code === 'KeyK' && desk() && !cmd.hidden) { e.preventDefault(); if (pal.open) unpal(); else palette(); } });
const alive = (e, k, o) => still() ? null : e.animate(k, { easing: 'cubic-bezier(.3,1.35,.5,1)', fill: 'backwards', ...o });
function open() {
  if (desk()) return palette(); if (d || !P()) return; const box = document.createElement('div'); box.id = 'dial'; box.dir = 'ltr'; box.setAttribute('role', 'menu'); box.setAttribute('aria-label', t('عجلة الاختصارات')); box.tabIndex = -1;
  d = { box, list: mine(), nodes: new Map(), off: 0, to: 0 }; const turn = d.list.length > SLOTS;
  const s = d.svg = el('svg', { viewBox: `-40 ${-R - 20} ${R + 60} ${2 * R + 40}` }); box.append(s); d.wheel = el('g', { class: 'whl' }, s);
  const hub = d.hub = el('g', { class: 'dhub', role: 'menuitem', tabindex: '0', 'aria-label': t('إغلاق') }, s); el('circle', { r: 46, class: 'hit' }, hub); const hh = el('g', {}, hub); d.rays = el('g', { class: 'rays' }, hh); for (let i = 0; i < 14; i++) el('path', { d: `M0 -37V${i % 2 ? -43 : -48}`, transform: `rotate(${i * 360 / 14})` }, d.rays); el('circle', { r: 31, class: 'core' }, hh); el('path', { class: 'x', d: 'M-8 -8L8 8M8 -8L-8 8' }, hh);
  box.insertAdjacentHTML('beforeend', `<div class="dbar" dir="${document.documentElement.dir}">${turn ? `<button type="button" data-dial="-1" aria-label="${t('السابق')}">▲</button><button type="button" data-dial="1" aria-label="${t('التالي')}">▼</button><span><bdi>${d.list.length}</bdi> ${t('اختصاراً')}</span>` : ''}<button type="button" class="ed" data-dial="edit">${t('تعديل الاختصارات')}</button></div>`);
  document.body.append(box); size(); place(); tab.classList.add('away'); bind(box, s);
  alive(box, [{ backgroundColor: '#0000' }, {}], { duration: 220, easing: 'ease-out' }); alive(hh, [{ transform: 'translateX(-90px) rotate(-300deg) scale(.4)' }, { transform: 'none' }], { duration: 460 });
  // القطع تخرج من المركز واحدة بعد الأخرى وتفرش نفسها كالمروحة
  items().forEach((g, i) => alive(g.firstChild, [{ transform: `rotate(${-70 - g.a * .4}deg) scale(.08)`, opacity: 0 }, { opacity: 1, offset: .45 }, { transform: 'none', opacity: 1 }], { duration: 480, delay: 90 + i * 62 }));
  alive(box.querySelector('.dbar'), [{ opacity: 0, transform: 'translateX(-30px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 480, easing: 'ease-out' }); hub.focus({ preventScroll: true });
}
function shut(hit, then) {
  if (!d) return; const s = d; d = null; cancelAnimationFrame(s.raf); s.box.classList.add('off'); const end = () => { s.box.remove(); tab.classList.remove('away'); if (!then) tab.focus({ preventScroll: true }); };
  if (still()) { end(); then?.(); return; } const l = [...s.nodes.values()].sort((a, b) => a.v - b.v), o = { fill: 'forwards', easing: 'cubic-bezier(.6,-.2,.8,.4)' }; hit?.classList.add('hit');
  // تنطوي القطع على بعضها نحو المركز، ثم يتدحرج المركز خارج الشاشة
  l.reverse().forEach((g, i) => g.firstChild.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .6 }, { transform: `rotate(${-90 - g.a}deg) scale(.06)`, opacity: 0 }], { ...o, duration: 270, delay: (g === hit ? 150 : 0) + i * 32 }));
  s.hub.lastChild.animate([{ transform: 'none' }, { transform: 'translateX(-120px) rotate(-420deg) scale(.5)' }], { ...o, duration: 330, delay: 270 }); s.box.querySelector('.dbar').animate([{}, { opacity: 0, transform: 'translateX(-30px)' }], { ...o, duration: 150 }); s.box.animate([{}, { backgroundColor: '#0000' }], { ...o, duration: 520, easing: 'ease-in' });
  setTimeout(end, 600); if (then) setTimeout(then, hit ? 260 : 120);
}
const choose = g => g.x ? shut(g, () => run(g.x)) : shut(null, () => go('keys'));
function bind(box, s) {
  let p = null, acc = 0, wt; const ang = e => { const r = s.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), Math.max(8, e.clientX - (r.left + 40 * d.s))) * 180 / Math.PI; }, turn = () => d.list.length > SLOTS;
  box.addEventListener('pointerdown', e => { if (!d || !e.isPrimary || e.button || e.target.closest('.dbar')) return; p = { id: e.pointerId, a: ang(e), off: d.off, x: e.clientX, y: e.clientY, t: e.target, v: 0, at: performance.now(), last: d.off }; cancelAnimationFrame(d.raf); });
  box.addEventListener('pointermove', e => { if (!d || !p || e.pointerId !== p.id) return; if (!p.on) { if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8) return; p.on = true; if (turn()) { box.classList.add('drag'); box.setPointerCapture(p.id); } } if (!turn()) return; const now = performance.now(); d.off = d.to = p.off - .8 * (ang(e) - p.a) / STEP; p.v = .7 * p.v + .3 * (d.off - p.last) / Math.max(1, now - p.at); p.last = d.off; p.at = now; place(); });
  const up = e => { if (!d || !p) return; const q = p; p = null; box.classList.remove('drag'); if (q.on) { if (turn()) glide(Math.round(d.off + (performance.now() - q.at < 80 ? q.v * 170 : 0))); return; } if (d.off % 1) glide(Math.round(d.off)); if (e.type === 'pointercancel') return; const g = q.t.closest?.('.dw'); if (g) choose(g); else shut(); };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('wheel', e => { e.preventDefault(); if (!d || !turn()) return; acc += e.deltaMode ? e.deltaY * 30 : e.deltaY; const n = Math.trunc(acc / 62); if (n) { acc -= n * 62; spin(n); } clearTimeout(wt); wt = setTimeout(() => { acc = 0; }, 160); }, { passive: false });
  box.addEventListener('click', e => { const b = e.target.closest('[data-dial]'); if (!b) return; if (b.dataset.dial === 'edit') shut(null, () => go('keys')); else spin(+b.dataset.dial); });
}
let num = '', nt; document.addEventListener('keydown', e => {
  if (!d) return; const l = items().filter(g => g.style.opacity === '' || +g.style.opacity > .9), i = l.indexOf(document.activeElement);
  if (e.key === 'Escape') { e.preventDefault(); shut(); }
  else if (/^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); const n = e.key === 'ArrowDown' ? 1 : -1, j = i < 0 ? (n > 0 ? 0 : l.length - 1) : i + n; if (l[j]) l[j].focus(); else if (d.list.length > SLOTS) { spin(n); setTimeout(() => d && items().filter(g => Math.round(g.a / STEP) === n * 3)[0]?.focus(), still() ? 0 : 420); } else l[mod(j, l.length)].focus(); }
  else if (e.key === 'Enter' || e.key === ' ') { if (e.target.closest?.('.dbar')) return; e.preventDefault(); if (i >= 0) choose(l[i]); else shut(); }
  else if (/^\d$/.test(e.key)) { num += e.key; clearTimeout(nt); const f = () => { const x = d?.list[+num - 1]; num = ''; if (x) shut(items().find(g => g.x === x), () => run(x)); }; if (+num * 10 > d.list.length) f(); else nt = setTimeout(f, 600); }
}, true);
addEventListener('resize', size); addEventListener('hashchange', () => { if (pal.open && !pal.classList.contains('off')) pal.close(); if (d) shut(null, () => {}); });
const sync = on => { tab.hidden = !on; tab.setAttribute('aria-label', t('الاختصارات')); tab.title = t('الاختصارات'); cmd.hidden = !on; cmd.innerHTML = `${ico('find')}<span>${t('بحث')}</span><kbd>${mac ? '⌘ K' : 'Ctrl K'}</kbd>`; if (!on && pal.open) pal.close(); if (!on && d) { d.box.remove(); d = null; tab.classList.remove('away'); } };

// ---- صفحة اختيار الاختصارات
const norm = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ß/g, 'ss');
const text = x => norm([x.n, x.w, G[x.g]].filter(Boolean).flatMap(s => [s, ...tall(s)]).join(' ')), hits = q => { const w = norm(q).split(/\s+/).filter(Boolean); return x => { const s = text(x); return w.every(y => s.includes(y) || y.startsWith('ال') && y.length > 4 && s.includes(y.slice(2))); }; };
const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${X.icon(k)}</svg>`;
const chosen = () => { const l = mine(), b = (a, x, n, y, off) => `<button class="ib" data-kw="${a}:${esc(x.id)}" aria-label="${n}: ${esc(x.n)}" ${off ? 'disabled' : ''}>${y}</button>`; return `<h2>${t('اختصاراتك')} <bdi>(${l.length})</bdi></h2><ol class="hw kw">${l.map((x, i) => `<li><span class="kn ${i % 2 ? 'b' : 'y'}">${i + 1}</span>${ico(x.i)}<span class="kt"><b dir="auto">${esc(x.n)}</b></span><span class="hbt">${b('up', x, t('إلى الأعلى'), '↑', !i)}${b('down', x, t('إلى الأسفل'), '↓', i === l.length - 1)}${b('off', x, t('إزالة'), '✕')}</span></li>`).join('') || `<li class="soft">${t('لا توجد اختصارات.')}</li>`}</ol><div class="acts" style="margin-top:16px"><button class="btn" data-kw="try">${t('فتح الاختصارات')}</button><button class="btn alt" data-kw="reset">${t('الاختيار الأصلي')}</button></div>`; };
const found = () => { const on = new Set(ids()), l = all().filter(hits(st.kq || '')); return `<p class="soft small" role="status">${t('عدد الأدوات:')} <bdi>${l.length}</bdi></p>${Object.entries(G).map(([g, n]) => { const r = l.filter(x => x.g === g); return r.length ? `<h3>${n}</h3><ul class="kl">${r.map(x => `<li><button type="button" data-kw="flip:${esc(x.id)}" aria-pressed="${on.has(x.id)}">${ico(x.i)}<span dir="auto">${esc(x.n)}</span><i aria-hidden="true">${on.has(x.id) ? '✓' : '+'}</i></button></li>`).join('')}</ul>` : ''; }).join('') || `<p class="soft">${t('لا توجد نتائج.')}</p>`}`; };
V.keys = TV.keys = () => `${head(t('الاختصارات'), '')}
<div class="two"><section class="fin" id="kmine">${chosen()}</section><section class="fin"><h2>${t('كل أدوات البرنامج')}</h2><input id="kq" type="search" autocomplete="off" aria-label="${t('بحث')}" placeholder="${t('اكتب اسم الزر أو الأداة')}" value="${esc(st.kq || '')}"><div id="kall">${found()}</div></section></div>`;
const paint = () => { if (!$('kmine')) return; $('kmine').innerHTML = chosen(); $('kall').innerHTML = found(); };
document.addEventListener('input', e => { if (e.target.id !== 'kq') return; st.kq = e.target.value; $('kall').innerHTML = found(); });
document.addEventListener('click', ev => {
  const s = ev.target.closest('[data-kw]')?.dataset.kw; if (!s) return; const i = s.indexOf(':'), a = i < 0 ? s : s.slice(0, i), k = s.slice(i + 1); if (a === 'try') return open();
  let l = mine().map(x => x.id); const j = l.indexOf(k); if (a === 'reset') l = DEF; else if (a === 'flip') { if (j >= 0) l.splice(j, 1); else if (l.length >= MAX) return toast(t('الحد الأقصى 40 اختصاراً.')); else l.push(k); } else if (a === 'off') l.splice(j, 1); else { const n = a === 'up' ? j - 1 : j + 1; if (!l[n]) return; [l[j], l[n]] = [l[n], l[j]]; }
  save(l); paint(); const f = [...document.querySelectorAll('[data-kw]')].find(b => b.dataset.kw === s && !b.disabled); f?.focus({ preventScroll: true });
});
return { sync, open, tools: all };
};
