// تأكيد المصاريف الثابتة: كل مصروف ينتظر في شهره حتى يؤكد المستخدم خصمه، بتاريخه ومبلغه الفعليين، أو يتخطى الشهر
window.FixedUI = X => {
const { C, $, esc, eur, parse, back, P, st, L, M, dfull, dm, today, act, toast, plain, render, mix } = X;
const T = () => today(), list = () => [...P().open].sort((a, b) => a.date.localeCompare(b.date) || a.who.localeCompare(b.who)), rule = id => P().rules.find(m => m.id === id), name = m => m.who || L(m.cat);
const mon = ym => `${M[+ym.slice(5) - 1]} <bdi>${ym.slice(0, 4)}</bdi>`, sum = l => C.sum(l, C.gross), NAME = { cash: t('الصندوق'), bank: t('البنك') };
// ما يفعله الضغط على حركة مولّدة: المؤكدة والمنتظرة تفتح التأكيد، وغيرها يفتح القاعدة
const at = e => e.open || e.conf ? `data-fx="ok:${esc(e.rule)}:${e.ym}"` : `data-rule="${esc(e.rule)}"`;
const btns = e => `<button type="button" class="btn" data-fx="ok:${esc(e.rule)}:${e.ym}" aria-label="${t('تم الخصم')}: ${esc(name(e))}">${t('تم الخصم')}</button><button type="button" class="btn alt" data-fx="skip:${esc(e.rule)}:${e.ym}" aria-label="${t('لم يُخصم هذا الشهر')}: ${esc(name(e))}">${t('لم يُخصم هذا الشهر')}</button>`;
const row = e => `<li><span class="fxn"><b dir="auto">${esc(name(e))}</b><small>${t('متوقع في')} ${dfull(e.date)} <bdi>${e.date.slice(0, 4)}</bdi>${t('،')} ${NAME[e.pay]}</small></span><b class="fxa">${eur(C.gross(e))}</b><span class="fxb">${btns(e)}</span></li>`;
const box = () => { const l = st.twin ? [] : list(); return l.length ? `<section class="fin fxl"><h2>${t('مصاريف ثابتة بانتظار التأكيد')}</h2><p class="soft wsub">${t('العدد:')} <bdi>${l.length}</bdi>${t('،')} ${t('المجموع')} ${eur(sum(l))}</p><ul>${l.map(row).join('')}</ul></section>` : ''; };
const easy = () => list().map(e => `<section class="ezcard"><h2 dir="auto">${esc(name(e))}</h2><p>${t('متوقع في')} ${dfull(e.date)}</p><strong>${eur(C.gross(e))}</strong><div class="fxb">${btns(e)}</div></section>`).join('');
// أشهر القاعدة وحالتها، لتصحيح تأكيد أو إلغاء تخطٍّ
const hist = m => { if (m.twin || m.cat === C.AFA) return ''; const now = T().slice(0, 7), a = m.from > C.CONFIRM ? m.from : C.CONFIRM, b = m.to && m.to < now ? m.to : now, l = a > b ? [] : C.months(a, b).reverse().slice(0, 24); return l.length ? `<h3>${t('الخصم حسب الأشهر')}</h3><ul class="list fxh">${l.map(ym => { const c = m.paid?.[ym]; return `<li><button type="button" class="row" data-fx="ok:${esc(m.id)}:${ym}"><span><b>${mon(ym)}</b><small>${c?.at ? `${t('خُصم في')} ${dm(c.at)} <bdi>${c.at.slice(0, 4)}</bdi>` : c?.skip ? t('لم يُخصم هذا الشهر') : t('بانتظار التأكيد')}</small></span><span class="amt">${c?.skip ? '' : eur(C.gross(c?.at ? c : m))}</span></button></li>`; }).join('')}</ul>` : ''; };

const put = async (p, id, ym, v) => { const paid = await Store.confirmFixed(p.id, id, ym, v), m = p.rules.find(x => x.id === id); if (m) m.paid = paid; mix(p); };
let cur = null;
const open = (id, ym) => {
  const m = rule(id); if (!m) return; const c = m.paid?.[ym], g = c?.at ? c.g : m.g, ks = [7, 19, 0].filter(k => g[k] || m.g[k]); cur = { id, ym, ks, pay: c?.at ? c.pay : m.pay };
  $('dlg').innerHTML = `<h2>${t('تأكيد الخصم')}</h2><p class="soft"><span dir="auto">${esc(name(m))}</span>${t('،')} ${mon(ym)}${t('،')} ${NAME[cur.pay]}</p><form id="fxform" novalidate><label for="fx-at">${t('تاريخ الخصم')}<input id="fx-at" type="date" value="${c?.at || `${ym}-${C.pad(Math.min(m.day, C.dim(ym)))}`}"></label>${ks.map(k => `<label for="fx-${k}"><span>${t('المبلغ')}${ks.length > 1 ? ` <bdi>${k ? k + ' %' : t('دون ضريبة')}</bdi>` : ''}</span><input id="fx-${k}" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${back(g[k])}"></label>`).join('')}<p id="fxerr" class="red" role="alert" hidden></p><div class="acts"><button class="btn">${t('حفظ')}</button>${c ? `<button type="button" class="btn no" data-fx="wait:${esc(id)}:${ym}">${t('إعادة إلى الانتظار')}</button>` : ''}<button type="button" class="btn alt" data-close>${t('إلغاء')}</button></div></form>`;
  if (!$('dlg').open) $('dlg').showModal();
};
const set = (id, ym, v, say) => { const p = P(), old = rule(id)?.paid?.[ym] || null; act(() => put(p, id, ym, v), () => { $('dlg').close(); render(); toast(say(p), () => put(p, id, ym, old)); }); };
function save() {
  const { id, ym, ks, pay } = cur, d = $('fx-at').value, g = { 7: 0, 19: 0, 0: 0 }, bad = (k, x) => { const i = $('fx-' + k); i.setAttribute('aria-invalid', 'true'); i.focus(); $('fxerr').textContent = x; $('fxerr').hidden = false; };
  document.querySelectorAll('#fxform [aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
  if (!d || d < C.addMonths(ym, -12) || d > C.addDays(T(), 62)) return bad('at', t('اختر تاريخاً صحيحاً.'));
  for (const k of ks) { g[k] = parse($('fx-' + k).value); if (Number.isNaN(g[k])) return bad(k, t('يوجد مبلغ غير صحيح. اكتبه بهذا الشكل: 1234,56')); }
  if (!C.gross({ g })) return bad(ks[0], t('أدخل المبلغ.'));
  set(id, ym, { at: d, g, pay }, p => d > T() ? `${t('تم الحفظ')}${t('،')} ${t('ويُحتسب في')} ${plain(dm(d))}` : `${t('تم الحفظ')}${t('،')} ${pay === 'cash' ? t('رصيد الصندوق') : t('رصيد البنك')} ${plain(eur(C.balance(p, pay, T(), T())))}`);
}
document.addEventListener('click', ev => { const el = ev.target.closest('[data-fx]'); if (!el || !P()) return; const [a, id, ym] = el.dataset.fx.split(':'); if (a === 'ok') open(id, ym); else if (a === 'skip') set(id, ym, { skip: true }, () => t('لن يُحتسب المصروف في هذا الشهر')); else set(id, ym, null, () => t('عاد المصروف إلى قائمة الانتظار')); });
document.addEventListener('submit', ev => { if (ev.target.id === 'fxform') { ev.preventDefault(); save(); } });
return { box, easy, hist, at, list, sum: () => sum(list()) };
};
