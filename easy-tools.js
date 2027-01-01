// أدوات الوضع السهل: الصندوق والبنك، وآلة حاسبة، وعدّ النقود، والضريبة، والمواعيد، والأوراق
window.EasyTools = H => {
const { C, $, esc, eur, today, P, st, act, toast, OK, go, uid, svg, big, page, pad, amt, parse, back, auto, dayName, next, err, to, done, perBar, PE, perName, dfull, extOf, X } = H;
const T = () => today(), bal = k => C.balance(P(), k, T(), T()), has = k => P().cash.some(m => m.kind === 'set' && m.acc === k), can = k => X.Tr().can(k), num = s => parse(s || '') || 0;
const NM = { cash: t('الصندوق'), bank: t('البنك') }; let c = null, cnt = {}, calc, tax, sell, doc = null;
const reset = () => { c = null; cnt = {}; calc = { a: null, op: '', cur: '', fresh: false, line: '' }; tax = { amt: '', r: '19' }; sell = { amt: '', r: '7', m: '30' }; if (doc?.url) URL.revokeObjectURL(doc.url); doc = null; }; reset();

// الصندوق والبنك
const card = k => { const v = bal(k); return `<section class="ezbal ${k} ${v < 0 ? 'neg' : ''}"><span>${svg(k)}${k === 'cash' ? t('رصيد الصندوق') : t('رصيد البنك')}</span><strong>${eur(v)}</strong><button type="button" data-ez="cset:${k}">${has(k) ? t('تصحيح الرصيد') : t('إدخال الرصيد')}</button></section>`; };
const DO = { out: [t('سحب شخصي من الصندوق'), 'out', 'cash', 'out'], outb: [t('سحب شخصي من البنك'), 'out', 'bank', 'out'], dep: [t('من الصندوق إلى البنك'), 'move', 'cash', 'bank'], wd: [t('من البنك إلى الصندوق'), 'move', 'bank', 'cash'], in: [t('إيداع شخصي في الصندوق'), 'in', 'cash', 'in'], tax: [t('دفع ضريبة المبيعات من البنك'), 'tax', 'bank', 'pct'] };
const title = () => c.kind === 'set' ? c.acc === 'cash' ? t('كم في الصندوق الآن؟') : t('كم في البنك الآن؟') : c.name, val = () => (c.neg ? -1 : 1) * num(c.amt);
const cash = () => page(t('الصندوق'), `${card('cash')}${big('go:mv-cash', 'entries', t('حركة الصندوق'), t('ما دخل وما خرج'))}${card('bank')}${big('go:mv-bank', 'entries', t('حركة البنك'), t('ما دخل وما خرج'))}${big('go:c-do', 'move', t('سحب أو إيداع'))}${big('go:count', 'coins', t('عدّ النقود'))}`, { sub: dayName(T()) });
function saveCash() {
  const p = P(), set = c.kind === 'set', d = T(), old = set && p.cash.find(m => m.kind === 'set' && m.acc === c.acc && m.date === d);
  // الرصيد الفعلي يشمل حركات اليوم، فيُحفظ رصيد بداية اليوم
  const m = { id: old?.id || uid(), kind: c.kind, acc: c.acc, date: d, amount: set ? val() - C.between(C.money(p, T()), c.acc, d, d) : val(), note: old?.note || '' }, was = old && { ...old };
  const put = async x => { await Store.putCash(p.id, x); const i = p.cash.findIndex(y => y.id === x.id); if (i < 0) p.cash.push(x); else p.cash[i] = x; }, name = set ? t('الرصيد الجديد') : c.name, v = val();
  act(() => put(m), () => { c = null; cnt = {}; done({ name, v, date: d, more: `<div class="ezbals">${['cash', 'bank'].map(k => `<p><span>${NM[k]}</span><b class="${bal(k) < 0 ? 'red' : ''}">${eur(bal(k))}</b></p>`).join('')}</div>`, undo: async () => { if (was) await put(was); else { await Store.delCash(p.id, m.id); p.cash = p.cash.filter(x => x.id !== m.id); } } }); });
}

// عدّ النقود
const DEN = [20000, 10000, 5000, 2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1], dn = d => `<bdi>${d >= 100 ? d / 100 + ' €' : d + ' ct'}</bdi>`, total = () => C.sum(DEN, d => d * (cnt[d] || 0));
const drow = d => `<li><b>${dn(d)}</b><button type="button" data-ez="cn:${d}:-1" aria-label="${t('أقل')}">−</button><input id="n${d}" data-den="${d}" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="0" aria-label="${t('العدد')}" value="${cnt[d] || ''}"><button type="button" data-ez="cn:${d}:1" aria-label="${t('أكثر')}">+</button></li>`;
const count = () => page(t('عدّ النقود'), `<h2 class="ezh">${t('الأوراق')}</h2><ul class="ezden">${DEN.slice(0, 6).map(drow).join('')}</ul><h2 class="ezh">${t('القطع المعدنية')}</h2><ul class="ezden">${DEN.slice(6).map(drow).join('')}</ul>${big('cn-use', 'cash', t('اعتماد المجموع رصيداً للصندوق'))}${big('cn-clear', 'bin', t('مسح الكل'), '', 'no')}<p class="ezsum ezstick"><span>${t('المجموع')}</span><b id="eztot">${eur(total())}</b></p>`);
const tot = () => { $('eztot').innerHTML = eur(total()); };

// آلة حاسبة
const f = n => String(Math.round(n * 1e8) / 1e8).replace('.', ','), shown = s => s.replace(/^(-?)(\d+)/, (_, m, x) => (m ? '−' : '') + x.replace(/\B(?=(\d{3})+$)/g, '.')), nv = s => parseFloat((s || '0').replace(',', '.'));
const calcu = () => page(t('آلة حاسبة'), `<output class="ezamt ezcalc"><small id="ezline">${calc.line || '&nbsp;'}</small><bdi id="ezcur">${shown(calc.cur || '0')}</bdi></output><div class="ezpad four" dir="ltr">${['C', 'x', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', ',', '='].map(k => `<button type="button" data-ezc="${k}" class="${/[÷×−+]/.test(k) ? 'op' : k === '=' ? 'eq' : ''}" ${k === 'x' ? `aria-label="${t('مسح')}"` : ''}>${k === 'x' ? '⌫' : k}</button>`).join('')}</div>`, { cls: 'num' });
function ckey(k) {
  const q = calc, run = () => { const a = q.a, b = nv(q.cur); return q.op === '+' ? a + b : q.op === '−' ? a - b : q.op === '×' ? a * b : b ? a / b : NaN; };
  if (/^\d$/.test(k)) { if (q.fresh) { q.cur = ''; q.fresh = false; if (!q.op) q.line = ''; } if (q.cur.replace(/\D/g, '').length < 12) q.cur = (q.cur === '0' ? '' : q.cur) + k; }
  else if (k === ',') { if (q.fresh) { q.cur = ''; q.fresh = false; } if (!q.cur.includes(',')) q.cur = (q.cur || '0') + ','; }
  else if (k === 'C') { Object.assign(q, { a: null, op: '', cur: '', fresh: false, line: '' }); }
  else if (k === 'x') { if (!q.fresh) q.cur = q.cur.slice(0, -1); }
  else if (k === '%') { q.cur = f(q.op && /[+−]/.test(q.op) ? q.a * nv(q.cur) / 100 : nv(q.cur) / 100); q.fresh = true; }
  else { let v = nv(q.cur); if (q.op && !(q.fresh && k !== '=')) { v = run(); if (!Number.isFinite(v)) { Object.assign(q, { a: null, op: '', cur: '', fresh: false, line: t('لا يمكن القسمة على صفر') }); return cshow(); } if (k === '=') q.line = `<bdi>${shown(f(q.a))} ${q.op} ${shown(q.cur || '0')} =</bdi>`; }
    else if (k === '=') return; if (k === '=') Object.assign(q, { a: null, op: '' }); else { q.a = v; q.op = k; q.line = `<bdi>${shown(f(v))} ${k}</bdi>`; } q.cur = f(v); q.fresh = true; }
  cshow();
}
const cshow = () => { $('ezline').innerHTML = calc.line || '&nbsp;'; $('ezcur').textContent = shown(calc.cur || '0'); };

// الضريبة وسعر البيع
const pick = (k, v, l) => `<div class="ezseg" role="group">${l.map(([x, n]) => `<button type="button" data-ez="${k}:${x}" aria-pressed="${v === x}">${n}</button>`).join('')}</div>`, pc = n => `<bdi>${n} %</bdi>`, two = l => `<ul class="ezl">${l.map(([n, v]) => `<li><span>${n}</span><b>${eur(v)}</b></li>`).join('')}</ul>`;
const taxOut = () => { const a = num(tax.amt), r = +tax.r, v = C.vatOf(a, r), plus = Math.round(a * r / 100); return `<div class="ezg"><section class="ezcard"><h2>${t('مبلغ مع الضريبة')}</h2>${two([[t('دون ضريبة'), a - v], [t('الضريبة'), v]])}</section><section class="ezcard"><h2>${t('مبلغ دون ضريبة')}</h2>${two([[t('مع الضريبة'), a + plus], [t('الضريبة'), plus]])}</section></div>`; };
const sellOut = () => { const a = num(sell.amt), g = Math.round(a * (100 + +sell.m) / 100), v = Math.round(g * +sell.r / 100); return `<p class="ezsum"><span>${t('سعر البيع')}</span><b>${eur(g + v)}</b></p>${two([[t('ربحك من القطعة'), g - a], [t('الضريبة'), v]])}`; };
const fresh = () => { if ($('ezout')) $('ezout').innerHTML = (H.view() === 'e-taxc' ? taxOut : sellOut)(); };

// ضريبة الربع
function quarter() { const [a, b] = C.range('quarter', PE.tax.at), v = C.vat(P(), a, b < T() ? b : T()), d = C.dueDate(b); return page(t('ضريبة المبيعات'), `${perBar('tax', ['quarter'])}<section class="tag ezwin"><h2>${perName('quarter', PE.tax.at)}</h2><p>${v.due < 0 ? t('مستحق لك') : t('مستحق عليك')}</p><strong>${eur(Math.abs(v.due))}</strong></section>${b >= T() ? `<p class="ezmsg">${t('الربع لم ينتهِ بعد.')}</p>` : ''}<ul class="ezl"><li><span>${t('آخر موعد للدفع')}</span><b>${dfull(d)} <bdi>${d.slice(0, 4)}</bdi></b></li></ul>`); }

// الفواتير والمواعيد
const left = d => Math.round((C.day(d) - C.day(T())) / 864e5), when = d => { const n = left(d); return n < 0 ? t('متأخرة') : n === 0 ? t('اليوم') : n === 1 ? t('غداً') : ''; };
const dates = () => { const l = P().dates.filter(x => !x.done_at).sort((a, b) => a.date.localeCompare(b.date)); return page(t('فواتير ومواعيد'), `${big('go:bill', 'add', t('إضافة فاتورة للدفع'), '', 'main')}${l.map(x => `<section class="ezcard ${left(x.date) < 0 ? 'late' : ''}"><h2>${auto(x.title)}</h2><p>${dfull(x.date)} <bdi>${x.date.slice(0, 4)}</bdi>${when(x.date) ? ` <mark>${when(x.date)}</mark>` : ''}</p>${x.amount ? `<strong>${eur(x.amount)}</strong>` : ''}${x.kind === 'contract' ? `<p>${t('آخر يوم للفسخ')}</p>` : `<button type="button" data-d="done:${esc(x.id)}">${x.kind === 'bill' ? t('دُفعت') : t('تم')}</button>`}</section>`).join('') || `<p class="ezmsg">${t('لا توجد مواعيد بعد.')}</p>`}`); };
const bill = () => page(t('فاتورة للدفع'), `<form id="ezbill" class="ezform" novalidate><label for="bn">${t('الاسم')}<input id="bn" dir="auto" autocomplete="off" maxlength="100"></label><label for="ba">${t('المبلغ')}<input id="ba" inputmode="decimal" autocomplete="off" placeholder="0,00"></label><label for="bd">${t('آخر موعد للدفع')}<input id="bd" type="date"></label><p id="ezerr" class="red" role="alert" hidden></p><button class="ezb main"><span><b>${t('حفظ')}</b></span></button></form>`);

// الأوراق
const docs = () => { const l = P().files.filter(x => x.grp === 'doc').sort((a, b) => b.date.localeCompare(a.date)); return page(t('أوراقي'), `<label class="ezb main" for="ezdoc" tabindex="0" role="button">${svg('camera')}<span><b>${t('تصوير ورقة وحفظها')}</b></span></label><input id="ezdoc" class="vh" type="file" accept="image/jpeg,image/png,image/webp,application/pdf,.pdf"><div class="ezrows">${l.map(x => `<button type="button" class="ezrow" data-file="${esc(x.id)}"><span>${auto(x.no)}</span><b>${H.dm(x.date)}</b></button>`).join('') || `<p class="ezmsg">${t('لا توجد أوراق محفوظة.')}</p>`}</div>`); };
const docname = () => doc ? page(t('ما اسم الورقة؟'), `${doc.url ? `<img class="ezimg" src="${doc.url}" alt="">` : ''}<form id="ezdocf" class="ezform" novalidate><label for="dn">${t('الاسم')}<input id="dn" dir="auto" autocomplete="off" maxlength="100" placeholder="${t('مثل: عقد إيجار')}"></label><p id="ezerr" class="red" role="alert" hidden></p><button class="ezb main"><span><b>${t('حفظ')}</b></span></button></form>`) : docs();

const send = () => { st.unit = PE.send.u; st.at = PE.send.at; return page(t('إرسال إلى المستشار الضريبي'), `${perBar('send')}<p class="ezsum"><b>${perName(PE.send.u, PE.send.at)}</b></p><button type="button" class="ezb main" data-send>${svg('share')}<span><b>${t('تجهيز وإرسال')}</b></span></button>`); };
const tools = () => page(t('الأدوات'), `<div class="ezg ezt">${[['go:calc', 'calc', t('آلة حاسبة')], ['go:count', 'coins', t('عدّ النقود')], ['go:taxc', 'pct', t('حساب الضريبة')], ['go:sell', 'tag', t('حساب سعر البيع')], ...(can('dates') ? [['go:dates', 'dates', t('فواتير ومواعيد')]] : []), ['go:docs', 'doc', t('أوراقي')], ['go:tax', 'quarter', t('ضريبة المبيعات')], ...(can('pack') ? [['go:send', 'share', t('للمستشار الضريبي')]] : [])].map(x => big(...x)).join('')}</div>`);

// حركة حساب واحد: ما دخل وما خرج في الشهر
let many = 40; const mv = k => () => {
  const [a, z] = C.range(PE.mv.u, PE.mv.at), b = z < T() ? z : T(), r = C.moves(P(), k, a, b, T()), l = r.list.filter(x => !x.set || x.fix).reverse(); let d = '';
  return page(H.Ca().MV[k], `${perBar('mv')}<div class="ezbals mv"><p><span>${t('دخل')}</span><b>${eur(r.in)}</b></p><p><span>${t('خرج')}</span><b class="red">${eur(r.out)}</b></p><p><span>${t('الرصيد في البداية')}</span><b class="${r.open < 0 ? 'red' : ''}">${eur(r.open)}</b></p><p><span>${t('الرصيد في النهاية')}</span><b class="${r.close < 0 ? 'red' : ''}">${eur(r.close)}</b></p></div>${l.length ? `<div class="ezrows">${l.slice(0, many).map(x => { const v = x.set ? x.fix : x.amount; return `${x.at === d ? '' : `<h2>${dayName(d = x.at)}</h2>`}<p class="ezrow"><span>${x.set ? t('تصحيح الرصيد') : auto(H.Ca().nameOf(x))}</span><b class="${v < 0 ? 'red' : ''}"><bdi>${v > 0 ? '+' : ''}${eur(v)}</bdi></b></p>`; }).join('')}</div>${l.length > many ? big('mvmore', '', t('عرض المزيد')) : ''}` : `<p class="ezmsg">${t('لا توجد حركات في هذه الفترة')}</p>`}`, { sub: perName(PE.mv.u, PE.mv.at) });
};
const PAGES = { 'mv-cash': mv('cash'), 'mv-bank': mv('bank'), cash, tools, count, calc: calcu, tax: quarter, dates: () => can('dates') ? dates() : tools(), bill: () => can('dates') ? bill() : tools(), docs, docname, send: () => can('pack') ? send() : tools(),
  'c-do': () => page(t('سحب أو إيداع'), Object.entries(DO).map(([k, x]) => big('cdo:' + k, x[3], x[0])).join('')),
  'c-amt': () => c ? page(title(), `${pad('amt', c)}${next()}${c.kind === 'set' ? c.acc === 'bank' ? big('neg', '', c.neg ? t('الرصيد ليس بالسالب') : t('الرصيد بالسالب')) : big('czero', '', t('الصندوق فارغ')) : ''}`, { cls: 'num', sub: c.kind === 'set' ? c.neg ? t('بالسالب') : '' : `${NM[c.acc]}${t('،')} ${eur(bal(c.acc))}` }) : cash(),
  'c-check': () => c ? page(t('هل هذا صحيح؟'), `<p class="ezsum"><span>${c.kind === 'set' ? c.acc === 'cash' ? t('رصيد الصندوق') : t('رصيد البنك') : c.name}</span><b class="${val() < 0 ? 'red' : ''}">${eur(val())}</b></p>${big('csave', '', t('نعم، حفظ'), '', 'main')}${big('back', '', t('تغيير'))}`) : cash(),
  taxc: () => page(t('حساب الضريبة'), `${pad('amt', tax)}${pick('trate', tax.r, [['7', pc(7)], ['19', pc(19)]])}<div id="ezout">${taxOut()}</div>`, { cls: 'num' }),
  sell: () => page(t('حساب سعر البيع'), `${pad('amt', sell)}<h2 class="ezh">${t('نسبة الربح')}</h2>${pick('smar', sell.m, ['20', '30', '50', '100'].map(x => [x, pc(x)]))}<h2 class="ezh">${t('الضريبة')}</h2>${pick('srate', sell.r, [['7', pc(7)], ['19', pc(19)]])}<div id="ezout">${sellOut()}</div>`, { cls: 'num', sub: t('سعر الشراء دون ضريبة') }) };
const A = {
  go: v => { if (v === 'calc' || v === 'taxc' || v === 'sell') { const k = { cnt, c }; reset(); cnt = k.cnt; } if (v === 'tax') PE.tax.at = C.shift('quarter', T(), 0); if (v.startsWith('mv-')) { many = 40; PE.mv = { u: 'month', at: T() }; } to(v); }, mvmore: () => { many += 40; X.render(); },
  cset: k => { c = { kind: 'set', acc: k, amt: '', neg: false }; to('c-amt'); }, cdo: k => { const [name, kind, acc] = DO[k]; c = { kind, acc, name, amt: '' }; to('c-amt'); },
  neg: () => { c.neg = !c.neg; X.render(); }, czero: () => { c.amt = '0'; to('c-check'); }, csave: saveCash,
  cn: v => { const [d, n] = v.split(':'); cnt[d] = Math.min(9999, Math.max(0, (cnt[d] || 0) + +n)); $('n' + d).value = cnt[d] || ''; tot(); }, 'cn-clear': () => { cnt = {}; X.render(); }, 'cn-use': () => { if (!total()) return toast(t('أدخل عدد الأوراق أو القطع أولاً.')); c = { kind: 'set', acc: 'cash', amt: back(total()) }; to('c-check'); },
  trate: r => { tax.r = r; X.render(); }, srate: r => { sell.r = r; X.render(); }, smar: m => { sell.m = m; X.render(); }
};
const slot = v => v === 'c-amt' && c ? { o: c, k: 'amt' } : v === 'taxc' ? { o: tax, k: 'amt', after: fresh } : v === 'sell' ? { o: sell, k: 'amt', after: fresh } : null;
const onNext = v => { if (v !== 'c-amt' || !c) return false; if (!num(c.amt)) err(t('أدخل المبلغ.')); else to('c-check'); return true; };
document.addEventListener('click', ev => { const b = ev.target.closest('[data-ezc]'); if (b) ckey(b.dataset.ezc); });
document.addEventListener('keydown', ev => { if (!H.on() || H.view() !== 'e-calc' || $('dlg').open || ev.ctrlKey || ev.metaKey) return; const k = { '/': '÷', '*': '×', '-': '−', '.': ',', Enter: '=', Backspace: 'x', Escape: 'C' }[ev.key] || ev.key; if (/^[\d,÷×−+=%xC]$/.test(k)) { ev.preventDefault(); ckey(k); } });
document.addEventListener('input', ev => { const d = ev.target.dataset?.den; if (d) { cnt[d] = +ev.target.value.replace(/\D/g, '') || 0; tot(); } });
document.addEventListener('change', ev => { const i = ev.target; if (i.id !== 'ezdoc' || !i.files[0]) return; const x = i.files[0]; if (!extOf(x)) return toast(t('نوع الملف غير مدعوم. استخدم صورة أو PDF أو XML.')); doc = { f: x, url: x.type.startsWith('image/') ? URL.createObjectURL(x) : '' }; to('docname'); });
document.addEventListener('submit', ev => {
  const p = P(); if (ev.target.id === 'ezbill') { const n = $('bn').value.trim(), a = parse($('ba').value || ''), d = $('bd').value; if (!n) return err(t('اكتب الاسم.')); if (!a) return err(t('أدخل المبلغ.')); if (!d) return err(t('اختر التاريخ.')); act(() => X.Dt().bill(p, { id: uid(), who: n, no: '', g: { 7: 0, 19: 0, 0: a } }, d), () => { H.swap('dates'); toast(t('تم الحفظ'), null, OK); }); }
  if (ev.target.id === 'ezdocf' && doc) { const n = $('dn').value.trim(); if (!n) return err(t('اكتب الاسم.')); act(() => X.addFile(p, doc.f, { grp: 'doc', date: T(), no: n }), () => { if (doc.url) URL.revokeObjectURL(doc.url); doc = null; H.swap('docs'); toast(t('تم الحفظ'), null, OK); }); }
});
return { PAGES, A, slot, onNext, reset, bal, dirty: () => !!(c || doc) };
};
