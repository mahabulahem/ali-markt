// صفحة البطاقة الإلكترونية وزر «إرسال معلومات فاتورة: لمورد أو لزبون»
window.CardUI = X => {
const { $, esc, P, st, V, render, act, ask, toast, OK, head, today, download, why, prof } = X, isAr = () => document.documentElement.lang;
const url = k => new URL('card.html#' + k, location.href.split('#')[0].split('?')[0]).href, on = p => p.card?.live, look = p => ({ tax: p.card?.tax !== false, pay: p.card?.pay !== false, dark: p.card?.dark !== false });
const copy = (x, m) => navigator.clipboard.writeText(x).then(() => toast(m, null, OK), () => toast(t('تعذّر النسخ. حدّد النص وانسخه يدوياً.')));
const btn = `<button class="btn alt" type="button" data-c="info">${t('إرسال معلومات فاتورة: لمورد أو لزبون')}</button>`;
const top = () => `<div class="acts cardacts"><a class="btn tagb" href="#card">${t('بطاقتي الإلكترونية')}</a>${btn}</div>`;

V.card = () => {
  const p = P(), k = p.card?.token, lk = look(p), sw = (x, a, b) => `<label class="check" for="ck-${x}"><input id="ck-${x}" type="checkbox" data-look="${x}" ${lk[x] ? 'checked' : ''}><span>${a}<br><small>${b}</small></span></label>`;
  return `${head(t('البطاقة الإلكترونية'), t('عرّف عن متجرك برابط واحد. يفتحه أي شخص من هاتفه دون تسجيل دخول.'))}
<div class="two wide"><section class="cardprev"><div id="cardlive">${Card.html(face(), st.cardl || isAr())}</div></section>
<div class="stackv">${on(p) ? `<section class="fin"><h2>${t('مشاركة البطاقة')}</h2><code class="key">${esc(url(k))}</code><div class="acts" style="margin-top:12px"><button class="btn" data-c="share">${t('مشاركة')}</button><button class="btn alt" data-c="copy">${t('نسخ الرابط')}</button><a class="btn alt" href="${esc(url(k))}" target="_blank" rel="noopener">${t('فتح البطاقة')}</a><button class="btn alt" data-c="qr">${t('تنزيل رمز QR')}</button></div>
<p class="soft" style="margin-top:12px">${t('اطبع رمز QR وضعه عند الصندوق، فيفتح أي هاتف البطاقة بالكاميرا.')}</p>${Store.demo ? `<p class="small soft" style="margin-top:12px">${t('في النسخة التجريبية يفتح الرابط بطاقة نموذجية.')}</p>` : ''}</section>`
  : `<section class="fin"><h2>${t('مشاركة البطاقة')}</h2><p class="soft" style="margin-bottom:12px">${t('البطاقة غير منشورة الآن. راجع المعلومات ثم انشرها لتحصل على رابط ورمز QR.')}</p><div class="acts"><button class="btn tagb" data-c="on">${t('نشر البطاقة')}</button></div></section>`}
<section class="fin"><h2>${t('ماذا يظهر في البطاقة؟')}</h2><div class="stackv" style="gap:8px">${sw('tax', t('معلومات الفاتورة'), t('الاسم والعنوان والرقم الضريبي، ليكتب لك المورد فاتورة'))}${sw('pay', t('معلومات التحويل'), t('الحساب البنكي و PayPal ورمز الدفع، ليحوّل لك الزبون'))}</div>
<p class="small soft" style="margin:10px 0">${t('كل من معه الرابط يرى ما تتركه مشغّلاً.')}</p><div class="seg full two2" role="group" aria-label="${t('مظهر البطاقة')}"><button data-c="dark:1" aria-pressed="${lk.dark}">${t('داكنة')}</button><button data-c="dark:0" aria-pressed="${!lk.dark}">${t('فاتحة')}</button></div><div class="acts" style="margin-top:12px"><a class="btn alt" href="#profile">${t('تعديل المعلومات')}</a></div></section>
<section class="fin"><h2>${t('معلومات الفاتورة')}</h2><p class="soft" style="margin-bottom:12px">${t('أرسل عنوانك ورقمك الضريبي لمورد ليكتب لك فاتورة، أو أرسل معها البنك و PayPal لزبون ليحوّل لك.')}</p><div class="acts">${btn}</div></section>
${on(p) ? `<section class="fin"><h2>${t('إدارة الرابط')}</h2><div class="acts"><button class="btn alt" data-c="fresh">${t('رابط جديد')}</button><button class="btn no" data-c="off">${t('إيقاف البطاقة')}</button></div></section>` : ''}</div></div>`;
};
const face = () => ({ ...prof(), look: look(P()) }), link = () => on(P()) ? url(P().card.token) : '';
function after() { const el = $('cardlive'); if (el) Card.wire(el, face(), st.cardl || isAr(), link(), { info: () => info(''), none: () => toast(t('انشر البطاقة أولاً لتحصل على رابط تشاركه.')), lang: l => { st.cardl = l; el.innerHTML = Card.html(face(), l); after(); } }); }
const qrPng = async () => { try { const n = prof().name; download(`QR ${n}.png`, await Card.png(link(), [n]), 'image/png'); } catch (e) { toast(why(e)); } };
const text = (to, l) => Card.text(prof(), to, l);
const lack = to => { const d = prof(); return [!(d.street && d.zip && d.city) && t('العنوان'), !(d.taxNo || d.vatId) && t('الرقم الضريبي'), !d.phone && t('الهاتف'), to === 'cus' && !d.iban && 'IBAN', to === 'cus' && !d.paypal && 'PayPal'].filter(Boolean); };
function info(to = st.cto || '', l = st.clang || 'de') {
  st.cto = to; st.clang = l; const no = to ? lack(to) : [], dlg = $('dlg');
  dlg.innerHTML = `<h2>${t('إرسال معلومات فاتورة')}</h2><div class="pick2" role="group" aria-label="${t('إلى من؟')}"><button data-c="to:sup" aria-pressed="${to === 'sup'}"><b>${t('لمورد')}</b><small>${t('ليكتب لك فاتورة: الاسم والعنوان والرقم الضريبي والهاتف')}</small></button><button data-c="to:cus" aria-pressed="${to === 'cus'}"><b>${t('لزبون')}</b><small>${t('ليحوّل لك: كل ذلك مع الحساب البنكي و PayPal')}</small></button></div>
${to ? `${no.length ? `<p class="note">${t('ينقص الملف:')} ${no.join(t('، '))}. <a href="#profile" data-c="fill">${t('إكمال البيانات')}</a></p>` : ''}<div class="seg full" role="group" aria-label="${t('لغة الرسالة')}">${/*raw*/ [['de', 'Deutsch'], ['ar', 'العربية'], ['en', 'English']].map(([k, x]) => `<button data-c="lang:${k}" aria-pressed="${k === l}">${x}</button>`).join('')}</div><textarea id="citext" rows="${to === 'cus' ? 17 : 10}" dir="${l === 'ar' ? 'rtl' : 'ltr'}" aria-label="${t('نص الرسالة')}">${esc(text(to, l))}</textarea>
<div class="acts"><button class="btn" data-c="send">${t('مشاركة')}</button><button class="btn alt" data-c="wa">${t('واتساب')}</button><button class="btn alt" data-c="cptext">${t('نسخ')}</button><button class="btn alt" data-close>${t('إغلاق')}</button></div>` : `<div class="acts"><button class="btn alt" data-close>${t('إغلاق')}</button></div>`}`;
  if (!dlg.open) dlg.showModal();
}
const set = (live, fresh, msg) => { const p = P(); act(async () => { const k = await Store.setCard(p.id, live, fresh); p.card = { ...p.card, token: k, live }; }, () => { render(); toast(msg, null, OK); }); };
const setLook = x => { const p = P(), l = { ...look(p), ...x }; act(async () => { try { await Store.setCardLook(p.id, l); } catch (e) { setTimeout(render); throw e; } p.card = { token: '', live: false, ...p.card, ...l }; }, render); };
const share = async (x, plain, m) => { if (navigator.share) try { return await navigator.share(x); } catch (e) { if (e.name === 'AbortError') return; } copy(plain, m); };
const ACT = {
  on: () => set(true, false, t('نُشرت البطاقة')), off: () => ask(t('إيقاف البطاقة؟'), t('لن يفتح الرابط ولا رمز QR بعد الآن. يمكنك تشغيل البطاقة لاحقاً بالرابط نفسه.'), t('إيقاف البطاقة'), () => set(false, false, t('أُوقفت البطاقة')), true),
  fresh: () => ask(t('إنشاء رابط جديد؟'), t('يتوقف الرابط القديم فوراً، ومعه كل رمز QR طبعته.'), t('رابط جديد'), () => set(true, true, t('أُنشئ رابط جديد')), true),
  share: () => { const u = url(P().card.token); share({ title: prof().name, url: u }, u, t('تم نسخ الرابط')); }, copy: () => copy(url(P().card.token), t('تم نسخ الرابط')), qr: qrPng,
  dark: v => setLook({ dark: v === '1' }),
  info: () => info(''), to: k => info(k), lang: l => info(st.cto, l), fill: () => $('dlg').close(),
  send: () => { const x = $('citext').value; share({ text: x }, x, t('تم نسخ النص')); }, cptext: () => copy($('citext').value, t('تم نسخ النص')), wa: () => open('https://wa.me/?text=' + encodeURIComponent($('citext').value), '_blank', 'noopener')
};
document.addEventListener('click', ev => { const s = ev.target.closest('[data-c]')?.dataset.c; if (!s || !P()) return; const [a, b] = s.split(':'); ACT[a]?.(b); });
document.addEventListener('change', ev => { const k = ev.target.dataset?.look; if (k && P()) setLook({ [k]: ev.target.checked }); });
return { after, top };
};
