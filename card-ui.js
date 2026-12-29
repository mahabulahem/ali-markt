// صفحة البطاقة الإلكترونية وزر «إرسال معلومات فاتورة: لمورد أو لزبون»
window.CardUI = X => {
const { $, esc, P, st, V, render, act, ask, toast, OK, head, today, download, why, prof } = X, isAr = () => document.documentElement.lang;
const url = k => new URL('card.html#' + k, location.href.split('#')[0].split('?')[0]).href, on = p => p.card?.live;
const copy = (x, m) => navigator.clipboard.writeText(x).then(() => toast(m, null, OK), () => toast(t('تعذّر النسخ. حدّد النص وانسخه يدوياً.')));
let lib; const qrLib = () => window.qrcode ? Promise.resolve(window.qrcode) : lib ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'inv/qrcode.js'; s.onload = () => ok(window.qrcode); s.onerror = () => { lib = null; no(new Error('load')); }; document.head.append(s); });
const btn = `<button class="btn alt" type="button" data-c="info">${t('إرسال معلومات فاتورة: لمورد أو لزبون')}</button>`;
const top = () => `<div class="acts cardacts"><a class="btn tagb" href="#card">${t('بطاقتي الإلكترونية')}</a>${btn}</div>`;

V.card = () => {
  const p = P(), d = prof(), k = p.card?.token;
  return `${head(t('البطاقة الإلكترونية'), t('عرّف عن متجرك برابط واحد. يفتحه أي شخص من هاتفه دون تسجيل دخول.'))}
<div class="two wide"><section class="cardprev">${Card.html(d, isAr())}<div class="acts"><a class="btn alt" href="#profile">${t('تعديل المعلومات')}</a><button class="btn alt" data-c="vcf">${t('حفظ جهة الاتصال')}</button></div></section>
<div class="stackv">${on(p) ? `<section class="fin"><h2>${t('مشاركة البطاقة')}</h2><code class="key">${esc(url(k))}</code><div class="acts" style="margin-top:12px"><button class="btn" data-c="share">${t('مشاركة')}</button><button class="btn alt" data-c="copy">${t('نسخ الرابط')}</button><a class="btn alt" href="${esc(url(k))}" target="_blank" rel="noopener">${t('فتح البطاقة')}</a></div>
${Store.demo ? `<p class="small soft" style="margin-top:12px">${t('في النسخة التجريبية يفتح الرابط بطاقة نموذجية.')}</p>` : ''}</section>
<section class="fin"><h2>${t('رمز QR')}</h2><p class="soft">${t('توجّه كاميرا أي هاتف إليه فتفتح البطاقة. اطبعه وضعه عند الصندوق.')}</p><div class="cardqr" id="cardqr" role="img" aria-label="${t('رمز QR')}"></div><div class="acts"><button class="btn alt" data-c="qr">${t('تنزيل الرمز')}</button></div></section>`
  : `<section class="fin"><h2>${t('مشاركة البطاقة')}</h2><p class="soft" style="margin-bottom:12px">${t('البطاقة غير منشورة الآن. راجع المعلومات ثم انشرها لتحصل على رابط ورمز QR.')}</p><div class="acts"><button class="btn tagb" data-c="on">${t('نشر البطاقة')}</button></div></section>`}
<section class="fin"><h2>${t('معلومات الفاتورة')}</h2><p class="soft" style="margin-bottom:12px">${t('أرسل عنوانك ورقمك الضريبي لمورد ليكتب لك فاتورة، أو أرسل معها البنك و PayPal لزبون ليحوّل لك.')}</p><div class="acts">${btn}</div></section>
<section class="fin"><h2>${t('ماذا يرى من يفتح الرابط؟')}</h2><p class="soft">${t('ما تراه في المعاينة فقط. الرقم الضريبي والبنك و PayPal لا تظهر في البطاقة أبداً.')}</p>${on(p) ? `<div class="acts" style="margin-top:12px"><button class="btn alt" data-c="fresh">${t('رابط جديد')}</button><button class="btn no" data-c="off">${t('إيقاف البطاقة')}</button></div>` : ''}</section></div></div>`;
};
async function after() { const el = $('cardqr'), k = P()?.card?.token; if (!el || !k) return; try { const q = (await qrLib())(0, 'M'); q.addData(url(k)); q.make(); if ($('cardqr')) $('cardqr').innerHTML = q.createSvgTag({ cellSize: 6, margin: 12, scalable: true }); } catch (e) { el.textContent = why(e); } }
async function qrPng() {
  try { const q = (await qrLib())(0, 'M'), n = prof().name; q.addData(url(P().card.token)); q.make(); const m = q.getModuleCount(), s = Math.floor(1000 / m), w = m * s, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w + 160; c.height = w + 260; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#17140d';
    for (let r = 0; r < m; r++) for (let i = 0; i < m; i++) if (q.isDark(r, i)) x.fillRect(80 + i * s, 80 + r * s, s, s);
    let z = 64; do x.font = `700 ${z}px Alexandria,sans-serif`; while (x.measureText(n).width > w && (z -= 4) > 20); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, c.width / 2, w + 170, w); const b = await new Promise(ok => c.toBlob(ok, 'image/png')); download(`QR ${n}.png`, b, 'image/png');
  } catch (e) { toast(why(e)); }
}

// معلومات الفاتورة نصاً: للمورد ما يلزمه ليكتب الفاتورة، وللزبون أيضاً ما يلزمه ليحوّل المبلغ
const W = /*raw*/ {
  de: { sup: 'Rechnungsadresse für Rechnungen an uns:', cus: 'Unsere Daten für Rechnung und Überweisung:', own: 'Inhaber', tax: 'Steuernummer', vat: 'USt-IdNr.', tel: 'Telefon', mail: 'E-Mail', pay: 'Bankverbindung', who: 'Kontoinhaber', bank: 'Bank' },
  ar: { sup: 'معلوماتنا لإصدار فاتورة لنا:', cus: 'معلوماتنا للفاتورة والتحويل:', own: 'المالك', tax: 'الرقم الضريبي', vat: 'USt-IdNr.', tel: 'الهاتف', mail: 'البريد الإلكتروني', pay: 'معلومات التحويل', who: 'صاحب الحساب', bank: 'البنك' },
  en: { sup: 'Billing details for invoices to us:', cus: 'Our details for invoice and bank transfer:', own: 'Owner', tax: 'Tax number', vat: 'VAT ID', tel: 'Phone', mail: 'Email', pay: 'Bank details', who: 'Account holder', bank: 'Bank' }
};
const text = (to, l) => {
  const d = prof(), w = W[l], n = v => v && l === 'ar' && /^[\d+(]/.test(v) ? `\u2066${v}\u2069` : v, r = (k, v) => v && `${k}: ${n(v)}`, iban = (d.iban || '').replace(/\s/g, '').toUpperCase().replace(/(.{4})(?=.)/g, '$1 ');
  const a = [d.name, r(w.own, d.owner), d.street, n([d.zip, d.city].filter(Boolean).join(' ')), r(w.tax, d.taxNo), r(w.vat, d.vatId), r(w.tel, d.phone), r(w.mail, d.email)], b = to === 'cus' ? [iban && r(w.who, d.owner || d.name), iban && r(w.bank, d.bank), r('IBAN', iban), iban && r('BIC', d.bic), r('PayPal', d.paypal)].filter(Boolean) : [];
  return [w[to], a.filter(Boolean).join('\n'), b.length && `${w.pay}:\n${b.join('\n')}`].filter(Boolean).join('\n\n');
};
const lack = to => { const d = prof(); return [!(d.street && d.zip && d.city) && t('العنوان'), !(d.taxNo || d.vatId) && t('الرقم الضريبي'), !d.phone && t('الهاتف'), to === 'cus' && !d.iban && 'IBAN', to === 'cus' && !d.paypal && 'PayPal'].filter(Boolean); };
function info(to = st.cto || '', l = st.clang || 'de') {
  st.cto = to; st.clang = l; const no = to ? lack(to) : [], dlg = $('dlg');
  dlg.innerHTML = `<h2>${t('إرسال معلومات فاتورة')}</h2><div class="pick2" role="group" aria-label="${t('إلى من؟')}"><button data-c="to:sup" aria-pressed="${to === 'sup'}"><b>${t('لمورد')}</b><small>${t('ليكتب لك فاتورة: الاسم والعنوان والرقم الضريبي والهاتف')}</small></button><button data-c="to:cus" aria-pressed="${to === 'cus'}"><b>${t('لزبون')}</b><small>${t('ليحوّل لك: كل ذلك مع الحساب البنكي و PayPal')}</small></button></div>
${to ? `${no.length ? `<p class="note">${t('ينقص الملف:')} ${no.join(t('، '))}. <a href="#profile" data-c="fill">${t('إكمال البيانات')}</a></p>` : ''}<div class="seg full" role="group" aria-label="${t('لغة الرسالة')}">${/*raw*/ [['de', 'Deutsch'], ['ar', 'العربية'], ['en', 'English']].map(([k, x]) => `<button data-c="lang:${k}" aria-pressed="${k === l}">${x}</button>`).join('')}</div><textarea id="citext" rows="${to === 'cus' ? 17 : 10}" dir="${l === 'ar' ? 'rtl' : 'ltr'}" aria-label="${t('نص الرسالة')}">${esc(text(to, l))}</textarea>
<div class="acts"><button class="btn" data-c="send">${t('مشاركة')}</button><button class="btn alt" data-c="wa">${t('واتساب')}</button><button class="btn alt" data-c="cptext">${t('نسخ')}</button><button class="btn alt" data-close>${t('إغلاق')}</button></div>` : `<div class="acts"><button class="btn alt" data-close>${t('إغلاق')}</button></div>`}`;
  if (!dlg.open) dlg.showModal();
}
const set = (live, fresh, msg) => { const p = P(); act(async () => { const k = await Store.setCard(p.id, live, fresh); p.card = { token: k, live }; }, () => { render(); toast(msg, null, OK); }); };
const share = async (x, plain, m) => { if (navigator.share) try { return await navigator.share(x); } catch (e) { if (e.name === 'AbortError') return; } copy(plain, m); };
const ACT = {
  on: () => set(true, false, t('نُشرت البطاقة')), off: () => ask(t('إيقاف البطاقة؟'), t('لن يفتح الرابط ولا رمز QR بعد الآن. يمكنك تشغيل البطاقة لاحقاً بالرابط نفسه.'), t('إيقاف البطاقة'), () => set(false, false, t('أُوقفت البطاقة')), true),
  fresh: () => ask(t('إنشاء رابط جديد؟'), t('يتوقف الرابط القديم فوراً، ومعه كل رمز QR طبعته.'), t('رابط جديد'), () => set(true, true, t('أُنشئ رابط جديد')), true),
  share: () => { const u = url(P().card.token); share({ title: prof().name, url: u }, u, t('تم نسخ الرابط')); }, copy: () => copy(url(P().card.token), t('تم نسخ الرابط')), qr: qrPng,
  vcf: () => { const d = prof(); download(d.name + '.vcf', Card.vcf(d, on(P()) ? url(P().card.token) : ''), 'text/vcard;charset=utf-8'); },
  info: () => info(''), to: k => info(k), lang: l => info(st.cto, l), fill: () => $('dlg').close(),
  send: () => { const x = $('citext').value; share({ text: x }, x, t('تم نسخ النص')); }, cptext: () => copy($('citext').value, t('تم نسخ النص')), wa: () => open('https://wa.me/?text=' + encodeURIComponent($('citext').value), '_blank', 'noopener')
};
document.addEventListener('click', ev => { const s = ev.target.closest('[data-c]')?.dataset.c; if (!s || !P()) return; const [a, b] = s.split(':'); ACT[a]?.(b); });
return { after, top };
};
