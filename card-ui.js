// صفحة البطاقة الإلكترونية وزر «إرسال معلومات فاتورة: لمورد أو لزبون»
window.CardUI = X => {
const { $, esc, P, st, V, render, act, ask, toast, OK, head, today, download, why, prof } = X, isAr = () => document.documentElement.lang;
const at = x => new URL(x, location.href.split('#')[0].split('?')[0]).href, slug = () => P().card?.slug || '';
// الرابط الطويل سرّي وفيه كل المعلومات، ورابط الاسم سهل التخمين
const long = k => at('card.html#' + k), url = k => (slug() ? at('ecard/#' + slug()) : long(k)) + (rep() ? '-a' : ''), on = p => p.card?.live, look = p => ({ tax: p.card?.tax !== false, pay: p.card?.pay !== false, dark: p.card?.dark !== false });
// اختيار الاسم على البطاقة، ويبقى على هذا الجهاز. لكل اسم رابطه، والرابطان يعملان معاً
const WHO = () => 'sandook-card-' + P().id, rep = () => { try { return localStorage.getItem(WHO()) === 'a' && !!prof().agent; } catch { return false; } };
const copy = (x, m) => navigator.clipboard.writeText(x).then(() => toast(m, null, OK), () => toast(t('تعذّر النسخ. حدّد النص وانسخه يدوياً.')));
const btn = `<button class="btn alt" type="button" data-c="info">${t('إرسال معلومات فاتورة: لمورد أو لعميل')}</button>`;
const top = () => `<div class="acts cardacts"><a class="btn tagb" href="#card">${t('بطاقتي الإلكترونية')}</a>${btn}</div>`;

V.card = () => {
  const p = P(), k = p.card?.token, lk = look(p), sw = (x, a, b) => `<label class="check" for="ck-${x}"><input id="ck-${x}" type="checkbox" data-look="${x}" ${lk[x] ? 'checked' : ''}><span>${a}<br><small>${b}</small></span></label>`;
  return `${head(t('البطاقة الإلكترونية'), '')}
<div class="two wide"><section class="cardprev"><div id="cardlive">${Card.html(face(), st.cardl || isAr())}</div></section>
<div class="stackv"><section class="fin"><h2>${t('الاسم على البطاقة')}</h2><div class="seg full two2" role="group" aria-label="${t('الاسم على البطاقة')}"><button data-c="who:o" aria-pressed="${!rep()}">${t('صاحب المنشأة')}</button><button data-c="who:a" aria-pressed="${rep()}">${t('وكيل الأعمال')}</button></div><p class="cwho"><b dir="auto">${esc(rep() ? prof().agent : prof().owner || prof().name)}</b> <button class="lnk now" data-c="edit:${rep() ? 'agent' : 'owner'}">${t('تعديل')}</button></p></section>
${on(p) ? `<section class="fin"><h2>${t('مشاركة البطاقة')}</h2><code class="key">${esc(url(k))}</code><div class="acts" style="margin-top:12px"><button class="btn" data-c="share">${t('مشاركة')}</button><button class="btn alt" data-c="copy">${t('نسخ الرابط')}</button><a class="btn alt" href="${esc(url(k))}" target="_blank" rel="noopener">${t('فتح البطاقة')}</a><button class="btn alt" data-c="qr">${t('تنزيل رمز QR')}</button></div>
</section><section class="fin"><h2>${t('الرابط المختصر')}</h2><form id="slugf"><label for="slug">${t('الاسم في الرابط')}</label><input id="slug" dir="ltr" maxlength="40" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="alimarkt" value="${esc(slug() || tidy(prof().name))}"><p class="slugp" dir="ltr" id="slugp"></p><div class="acts"><button class="btn">${t('حفظ')}</button>${slug() ? `<button class="btn no" type="button" data-c="noslug">${t('إزالة الرابط المختصر')}</button>` : ''}</div></form></section>`
  : `<section class="fin"><h2>${t('مشاركة البطاقة')}</h2><p class="soft" style="margin-bottom:12px">${t('البطاقة غير منشورة.')}</p><div class="acts"><button class="btn tagb" data-c="on">${t('نشر البطاقة')}</button></div></section>`}
<section class="fin"><h2>${t('محتوى البطاقة')}</h2><div class="stackv" style="gap:8px">${sw('tax', t('معلومات الفاتورة'), '')}${sw('pay', t('معلومات التحويل'), '')}${on(p) && slug() ? `<label class="check" for="ck-bill"><input id="ck-bill" type="checkbox" data-slugbill ${p.card.slug_bill ? 'checked' : ''}><span>${t('إظهار معلومات الفاتورة والتحويل في الرابط المختصر')}</span></label>` : ''}</div>
<div class="seg full two2" role="group" aria-label="${t('مظهر البطاقة')}"><button data-c="dark:1" aria-pressed="${lk.dark}">${t('داكنة')}</button><button data-c="dark:0" aria-pressed="${!lk.dark}">${t('فاتحة')}</button></div><div class="acts" style="margin-top:12px"><a class="btn alt" href="#profile">${t('تعديل المعلومات')}</a></div></section>
<section class="fin"><h2>${t('معلومات الفاتورة')}</h2><div class="acts">${btn}${on(p) && slug() ? `<button class="btn alt" type="button" data-c="bill">${t('نسخ رابط معلومات الفاتورة')}</button>` : ''}</div></section>
${on(p) ? `<section class="fin"><h2>${t('إدارة الرابط')}</h2><div class="acts"><button class="btn alt" data-c="fresh">${t('رابط جديد')}</button><button class="btn no" data-c="off">${t('إيقاف البطاقة')}</button></div></section>` : ''}</div></div>`;
};
const face = () => ({ ...prof(), look: look(P()), rep: rep() }), link = () => on(P()) ? url(P().card.token) : '';
function after() { peek(); const el = $('cardlive'); if (el) Card.wire(el, face(), st.cardl || isAr(), link(), { info: () => info(''), none: () => toast(t('يُرجى نشر البطاقة أولاً.')), lang: l => { st.cardl = l; el.innerHTML = Card.html(face(), l); after(); } }); }
const qrPng = async () => { try { const n = prof().name; download(`QR ${n}.png`, await Card.png(link(), [n]), 'image/png'); } catch (e) { toast(why(e)); } };
const text = (to, l) => Card.text(prof(), to, l);
const lack = to => { const d = prof(); return [!d.owner && t('اسم صاحب المنشأة'), !(d.street && d.zip && d.city) && t('العنوان'), !(d.taxNo || d.vatId) && t('الرقم الضريبي'), !d.phone && t('الهاتف'), to === 'cus' && !d.iban && 'IBAN', to === 'cus' && !d.paypal && 'PayPal'].filter(Boolean); };
function info(to = st.cto || '', l = st.clang || 'de') {
  st.cto = to; st.clang = l; const no = to ? lack(to) : [], dlg = $('dlg');
  dlg.innerHTML = `<h2>${t('إرسال معلومات فاتورة')}</h2><div class="pick2" role="group" aria-label="${t('المستلم')}"><button data-c="to:sup" aria-pressed="${to === 'sup'}"><b>${t('لمورد')}</b><small>${t('الاسم والعنوان والرقم الضريبي والهاتف')}</small></button><button data-c="to:cus" aria-pressed="${to === 'cus'}"><b>${t('لعميل')}</b><small>${t('مع الحساب البنكي و PayPal')}</small></button></div>
${to ? `${no.length ? `<p class="note">${t('ينقص الملف:')} ${no.join(t('، '))}. <a href="#profile" data-c="fill">${t('إكمال البيانات')}</a></p>` : ''}<div class="seg full" role="group" aria-label="${t('لغة الرسالة')}">${/*raw*/ [['de', 'Deutsch'], ['ar', 'العربية'], ['en', 'English']].map(([k, x]) => `<button data-c="lang:${k}" aria-pressed="${k === l}">${x}</button>`).join('')}</div><textarea id="citext" rows="${to === 'cus' ? 17 : 10}" dir="${l === 'ar' ? 'rtl' : 'ltr'}" aria-label="${t('نص الرسالة')}">${esc(text(to, l))}</textarea>
<div class="acts"><button class="btn" data-c="send">${t('مشاركة')}</button><button class="btn alt" data-c="wa">${t('واتساب')}</button><button class="btn alt" data-c="cptext">${t('نسخ')}</button><button class="btn alt" data-close>${t('إغلاق')}</button></div>` : `<div class="acts"><button class="btn alt" data-close>${t('إغلاق')}</button></div>`}`;
  if (!dlg.open) dlg.showModal();
}
const set = (live, fresh, msg) => { const p = P(); act(async () => { const k = await Store.setCard(p.id, live, fresh); p.card = { ...p.card, token: k, live }; }, () => { render(); toast(msg, null, OK); }); };
const setLook = x => { const p = P(), l = { ...look(p), ...x }; act(async () => { try { await Store.setCardLook(p.id, l); } catch (e) { setTimeout(render); throw e; } p.card = { token: '', live: false, ...p.card, ...l }; }, render); };
// الاسم في الرابط: أحرف لاتينية صغيرة وأرقام وشرطات
const tidy = s => String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s_.]+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 30).replace(/-$/, '');
const peek = () => { const e = $('slugp'); if (e) e.textContent = at('ecard/#').replace(/^https?:\/\//, '') + (tidy($('slug').value) || '…'); };
const setSlug = (s, bill, msg) => { const p = P(); act(async () => { await Store.setCardSlug(p.id, s, bill); p.card = { ...p.card, slug: s, slug_bill: bill }; }, () => { render(); toast(msg, null, OK); }); };
const saveSlug = () => { const p = P(), s = tidy($('slug').value), old = slug(); if (s.length < 3 || /-a$/.test(s) || s === 'demo') return toast(t('يُكتب الاسم بأحرف لاتينية أو أرقام، من 3 إلى 30 حرفاً.')); if (s === old) return render();
  const go = async () => { act(async () => { try { await Store.setCardSlug(p.id, s, !!p.card.slug_bill); } catch (e) { if (e.code === '23505') { p.taken = true; return; } throw e; } p.card = { ...p.card, slug: s }; }, () => { if (p.taken) { delete p.taken; return toast(t('هذا الاسم مستخدم. يُرجى اختيار اسم آخر.')); } render(); toast(t('تم حفظ الرابط المختصر'), null, OK); }); };
  old ? ask(t('تغيير الرابط المختصر؟'), t('يتوقف الرابط المختصر القديم ورموز QR المطبوعة منه.'), t('تغيير'), go) : go(); };
const share = async (x, plain, m) => { if (navigator.share) try { return await navigator.share(x); } catch (e) { if (e.name === 'AbortError') return; } copy(plain, m); };
const ACT = {
  on: () => set(true, false, t('نُشرت البطاقة')), off: () => ask(t('إيقاف البطاقة؟'), t('يتوقف الرابط ورمز QR، ويمكن إعادة التفعيل لاحقاً بالرابط نفسه.'), t('إيقاف البطاقة'), () => set(false, false, t('أُوقفت البطاقة')), true),
  fresh: () => ask(t('إنشاء رابط جديد؟'), slug() ? t('يتوقف الرابط الطويل القديم ورموز QR المطبوعة منه، ويبقى الرابط المختصر.') : t('يتوقف الرابط القديم وجميع رموز QR المطبوعة.'), t('رابط جديد'), () => set(true, true, t('أُنشئ رابط جديد')), true),
  share: () => { const u = url(P().card.token); share({ title: prof().name, url: u }, u, t('تم نسخ الرابط')); }, copy: () => copy(url(P().card.token), t('تم نسخ الرابط')), qr: qrPng,
  noslug: () => ask(t('إزالة الرابط المختصر؟'), t('يتوقف الرابط المختصر القديم ورموز QR المطبوعة منه.'), t('إزالة الرابط المختصر'), () => setSlug('', false, t('أُزيل الرابط المختصر')), true), bill: () => copy(long(P().card.token), t('تم نسخ الرابط')),
  who: v => { if (v === 'a' && !prof().agent) { toast(t('يُرجى إدخال اسم وكيل الأعمال أولاً.')); return ACT.edit('agent'); } try { localStorage.setItem(WHO(), v); } catch {} render(); },
  edit: k => { location.hash = 'profile'; setTimeout(() => { const e = $('pf-' + k); e?.scrollIntoView({ block: 'center' }); e?.focus({ preventScroll: true }); }, 250); },
  dark: v => setLook({ dark: v === '1' }),
  info: () => info(''), to: k => info(k), lang: l => info(st.cto, l), fill: () => $('dlg').close(),
  send: () => { const x = $('citext').value; share({ text: x }, x, t('تم نسخ النص')); }, cptext: () => copy($('citext').value, t('تم نسخ النص')), wa: () => open('https://wa.me/?text=' + encodeURIComponent($('citext').value), '_blank', 'noopener')
};
document.addEventListener('click', ev => { const s = ev.target.closest('[data-c]')?.dataset.c; if (!s || !P()) return; const [a, b] = s.split(':'); ACT[a]?.(b); });
document.addEventListener('input', ev => { if (ev.target.id === 'slug') peek(); });
document.addEventListener('submit', ev => { if (ev.target.id === 'slugf') { ev.preventDefault(); saveSlug(); } });
document.addEventListener('change', ev => { if (ev.target.dataset?.slugbill !== undefined && P()) return setSlug(slug(), ev.target.checked, t('تم الحفظ')); const k = ev.target.dataset?.look; if (k && P()) setLook({ [k]: ev.target.checked }); });
return { after, top };
};
