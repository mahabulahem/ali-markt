// البطاقة الإلكترونية: رسمها وأزرارها وملف جهة الاتصال. يستعملها البرنامج للمعاينة، وتستعملها الصفحة العامة card.html
{
const L = /*raw*/ {
  ar: { call: 'اتصال', wa: 'واتساب', mail: 'بريد', map: 'الموقع', phone: 'الهاتف', whatsapp: 'واتساب', email: 'البريد', addr: 'العنوان', hours: 'ساعات العمل', web: 'الموقع الإلكتروني', save: 'حفظ جهة الاتصال', share: 'مشاركة البطاقة', copied: 'تم النسخ', copy: 'نسخ', off: 'هذه البطاقة غير متاحة', offS: 'أوقفها صاحبها أو تغيّر رابطها.', net: 'تعذّر فتح البطاقة', netS: 'تحقق من الاتصال بالإنترنت ثم حاول مجدداً.', again: 'إعادة المحاولة', rep: 'وكيل الأعمال', title: 'بطاقة إلكترونية',
    bill: 'معلومات الفاتورة والتحويل', tInv: 'لإصدار فاتورة', tPay: 'لتحويل مبلغ', firm: 'الاسم', own: 'المالك', tax: 'الرقم الضريبي', vat: 'USt-IdNr.', who: 'صاحب الحساب', bank: 'البنك', sum: 'المبلغ', ref: 'رقم الفاتورة', giro: 'امسح الرمز من تطبيق البنك فتُملأ بيانات التحويل كلها.', giro0: 'اكتب المبلغ ليظهر رمز الدفع.', giroSave: 'تنزيل رمز الدفع', pp: 'الدفع عبر PayPal', send: 'إرسال معلومات فاتورة: لمورد أو لعميل', sendT: 'إرسال معلومات فاتورة', sup: 'لمورد', supS: 'ليكتب لنا فاتورة', cus: 'لعميل', cusS: 'ليحوّل لنا المبلغ', go: 'مشاركة', close: 'إغلاق', msg: 'نص الرسالة', lang: 'اللغة', qr: 'امسح الرمز لتفتح البطاقة', qrGet: 'تنزيل الرمز' },
  de: { call: 'Anrufen', wa: 'WhatsApp', mail: 'E-Mail', map: 'Route', phone: 'Telefon', whatsapp: 'WhatsApp', email: 'E-Mail', addr: 'Adresse', hours: 'Öffnungszeiten', web: 'Website', save: 'Kontakt speichern', share: 'Karte teilen', copied: 'Kopiert', copy: 'Kopieren', off: 'Diese Karte ist nicht verfügbar', offS: 'Sie wurde abgeschaltet oder hat einen neuen Link.', net: 'Karte konnte nicht geöffnet werden', netS: 'Bitte Internetverbindung prüfen und erneut versuchen.', again: 'Erneut versuchen', rep: 'Geschäftsvertretung', title: 'Visitenkarte',
    bill: 'Rechnung und Überweisung', tInv: 'Rechnungsdaten', tPay: 'Überweisen', firm: 'Name', own: 'Inhaber', tax: 'Steuernummer', vat: 'USt-IdNr.', who: 'Kontoinhaber', bank: 'Bank', sum: 'Betrag', ref: 'Rechnungsnummer', giro: 'Code mit der Banking-App scannen, dann ist die Überweisung fertig ausgefüllt.', giro0: 'Betrag eingeben, dann erscheint der Zahlcode.', giroSave: 'Zahlcode herunterladen', pp: 'Mit PayPal zahlen', send: 'Rechnungsdaten senden: an Lieferant oder Kunde', sendT: 'Rechnungsdaten senden', sup: 'An Lieferant', supS: 'für eine Rechnung an uns', cus: 'An Kunde', cusS: 'für eine Zahlung an uns', go: 'Teilen', close: 'Schließen', msg: 'Nachrichtentext', lang: 'Sprache', qr: 'Code scannen, um die Karte zu öffnen', qrGet: 'Code herunterladen' },
  en: { call: 'Call', wa: 'WhatsApp', mail: 'Email', map: 'Directions', phone: 'Phone', whatsapp: 'WhatsApp', email: 'Email', addr: 'Address', hours: 'Opening hours', web: 'Website', save: 'Save contact', share: 'Share card', copied: 'Copied', copy: 'Copy', off: 'This card is not available', offS: 'It was turned off or its link has changed.', net: 'The card could not be opened', netS: 'Check your internet connection and try again.', again: 'Try again', rep: 'Business representative', title: 'Business card',
    bill: 'Invoice and bank transfer', tInv: 'Billing details', tPay: 'Pay us', firm: 'Name', own: 'Owner', tax: 'Tax number', vat: 'VAT ID', who: 'Account holder', bank: 'Bank', sum: 'Amount', ref: 'Invoice number', giro: 'Scan with your banking app and the transfer is filled in for you.', giro0: 'Enter the amount to see the payment code.', giroSave: 'Download payment code', pp: 'Pay with PayPal', send: 'Send billing details: to supplier or customer', sendT: 'Send billing details', sup: 'To a supplier', supS: 'for an invoice to us', cus: 'To a customer', cusS: 'for a payment to us', go: 'Share', close: 'Close', msg: 'Message text', lang: 'Language', qr: 'Scan the code to open the card', qrGet: 'Download code' }
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const I = { call: '<path d="M6 3.500h3l1.700 4.300-2 1.500a11 11 0 0 0 5.500 5.500l1.500-2L20 14.500v3a2.500 2.500 0 0 1-2.700 2.500C10.500 19.500 4.500 13.500 4 6.200A2.500 2.500 0 0 1 6 3.500z"/>', wa: '<path d="M4 20l1.300-4.200A8 8 0 1 1 8.300 19z"/><path d="M9.300 8.500c-.6 2.600 2.900 6.300 5.700 6l.7-1.700-1.900-1-.9.900c-1-.4-1.700-1.200-2.100-2.100l.9-.9-.9-1.800z"/>', mail: '<rect x="3.500" y="5.500" width="17" height="13" rx="1.500"/><path d="M4 7l8 6 8-6"/>', map: '<path d="M12 21c4-4.500 6.500-7.700 6.500-11a6.500 6.500 0 0 0-13 0c0 3.300 2.500 6.500 6.500 11z"/><circle cx="12" cy="10" r="2.300"/>',
  hours: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>', web: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17"/>', ig: '<rect x="4" y="4" width="16" height="16" rx="4.500"/><circle cx="12" cy="12" r="3.700"/><path d="M16.500 7.500h.01"/>', fb: '<path d="M14.500 20.500V13h2.700l.4-3h-3.100V8.200c0-1 .4-1.600 1.700-1.600h1.500V3.900c-3.600-.6-6.100.6-6.100 3.900V10H9v3h2.600v7.500"/>', copy: '<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 8.500v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>' };
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
// رقم دولي: الرقم الذي يبدأ بصفر واحد يُعد ألمانياً
const intl = s => { s = String(s || '').replace(/\(0\)/g, '').replace(/[^\d+]/g, ''); s = s.startsWith('+') ? s.slice(1) : s.startsWith('00') ? s.slice(2) : s.startsWith('0') ? '49' + s.slice(1) : s; return /^\d{6,15}$/.test(s) ? s : ''; };
const web = s => { s = String(s || '').trim(); if (!s) return ''; try { const u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : ''; } catch { return ''; } };
const social = (s, host) => { s = String(s || '').trim(); if (!s) return null; const m = s.match(/(?:instagram|facebook|fb)\.com\/([^/?#\s]+)/i), n = (m ? m[1] : s).replace(/^@/, ''); return /^[\w.-]{2,60}$/.test(n) && !(/^(profile\.php|share|people)$/.test(n)) ? { n, u: `https://www.${host}/${n}` } : web(s) && /(instagram|facebook|fb)\.com$/i.test(new URL(web(s)).hostname) ? { n: s.replace(/^https?:\/\/(www\.)?/i, ''), u: web(s) } : null; };
const mail = s => /^[^\s@<>"?&]+@[^\s@<>"?&]+\.[^\s@<>"?&]+$/.test(s || '') ? s : '';
const addr = d => [d.street, [d.zip, d.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
const logo = d => /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(d.logo || '') ? d.logo : '';
const links = d => ({ call: intl(d.phone) && 'tel:+' + intl(d.phone), wa: intl(d.whatsapp) && 'https://wa.me/' + intl(d.whatsapp), mail: mail(d.email) && 'mailto:' + mail(d.email), map: addr(d) && 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([d.name, addr(d)].join(', ')) });
const iban = d => { const s = String(d.iban || '').replace(/\s/g, '').toUpperCase(); return /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s) ? s : ''; }, four = s => s.replace(/(.{4})(?=.)/g, '$1 ');
// رابط PayPal.Me إن كان الحقل رابطاً، وإلا بقي نصاً يُنسخ
const ppme = d => { const m = String(d.paypal || '').trim().match(/^(?:https?:\/\/)?(?:www\.)?paypal\.(?:me|com\/paypalme)\/([A-Za-z0-9]{1,40})\/?$/i); return m ? 'https://paypal.me/' + m[1] : ''; };
const cents = s => { s = String(s || '').replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632).replace(/٫/g, ',').replace(/[\s€]/g, ''); if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replace(/\./g, ''); const m = s.match(/^(\d{1,7})(?:[.,](\d{1,2}))?$/); return m ? +m[1] * 100 + +(m[2] || '').padEnd(2, '0') : 0; };

// ألوان البطاقة من لون المشروع، مع ضمان وضوح النص عليها
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = a => '#' + a.map(x => Math.round(x).toString(16).padStart(2, '0')).join(''), mix = (a, b, k) => hex(rgb(a).map((x, i) => x + (rgb(b)[i] - x) * k));
const lum = h => rgb(h).map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((s, x, i) => s + x * [.2126, .7152, .0722][i], 0), con = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const tones = (d, dark) => { const c = /^#[0-9a-f]{6}$/i.test(d.color || '') && d.color.toLowerCase() !== '#17140d' ? d.color : '#ffd60a', to = dark ? '#ffffff' : '#000000', bg = dark ? '#26241c' : '#f4f2ec'; let ac = c, k = 0; while (con(ac, bg) < 4.6 && k < 1) ac = mix(c, to, k += .06); return `--c:${c};--c2:${mix(c, lum(c) > .4 ? '#ff8a00' : '#ffffff', .22)};--on:${con(c, '#17140d') >= con(c, '#ffffff') ? '#17140d' : '#ffffff'};--ac:${ac}`; };

// معلومات الفاتورة نصاً: للمورد ما يلزمه ليكتب الفاتورة، وللعميل أيضاً ما يلزمه ليحوّل المبلغ
const W = /*raw*/ { de: ['Rechnungsadresse für Rechnungen an uns:', 'Unsere Daten für Rechnung und Überweisung:', 'Bankverbindung'], ar: ['معلوماتنا لإصدار فاتورة لنا:', 'معلوماتنا للفاتورة والتحويل:', 'معلومات التحويل'], en: ['Billing details for invoices to us:', 'Our details for invoice and bank transfer:', 'Bank details'] };
const text = (d, to, l) => {
  const w = L[l], n = v => v && l === 'ar' && /^[\d+(]/.test(v) ? `\u2066${v}\u2069` : v, r = (k, v) => v && `${k}: ${n(v)}`, ib = iban(d);
  const a = [d.name, r(w.own, d.owner), d.street, n([d.zip, d.city].filter(Boolean).join(' ')), r(w.tax, d.taxNo), r(w.vat, d.vatId), r(w.phone, d.phone), r(l === 'ar' ? 'البريد الإلكتروني' : w.email, d.email)], b = to === 'cus' ? [ib && r(w.who, d.owner || d.name), ib && r(w.bank, d.bank), r('IBAN', four(ib)), ib && r('BIC', d.bic), r('PayPal', d.paypal)].filter(Boolean) : [];
  return [W[l][+(to === 'cus')], a.filter(Boolean).join('\n'), b.length && `${W[l][2]}:\n${b.join('\n')}`].filter(Boolean).join('\n\n');
};

// من تظهر البطاقة باسمه: صاحب المنشأة، أو وكيل الأعمال (rep) باسمه ووسائل تواصله إن وُجدت. معلومات الفاتورة والتحويل تبقى دائماً باسم صاحب المنشأة
const shownAs = d => d.rep && d.agent ? { ...d, owner: d.agent, phone: d.agentPhone || d.phone, whatsapp: d.agentPhone || d.whatsapp, email: d.agentMail || d.email } : d;
const LANGS = /*raw*/ [['ar', 'العربية'], ['de', 'Deutsch'], ['en', 'English']], OUT = 'target="_blank" rel="noopener noreferrer"';
const html = (d, lang) => {
  const t = L[lang] || L.de, v = shownAs(d), k = links(v), ig = social(d.insta, 'instagram.com'), fb = social(d.fb, 'facebook.com'), w = web(d.web), look = { tax: true, pay: true, dark: true, ...d.look }, ib = look.pay && iban(d), pp = look.pay && String(d.paypal || '').trim(), pay = ib || pp, tax = look.tax && (d.taxNo || d.vatId), same = intl(v.whatsapp) && intl(v.whatsapp) === intl(v.phone);
  const row = (i, l, v, u, dir) => v ? `<li>${svg(i)}<span>${l}</span>${u ? `<a href="${esc(u)}" ${/^http/.test(u) ? OUT : ''} dir="${dir || 'auto'}">${esc(v)}</a>` : `<b dir="${dir || 'auto'}">${esc(v)}</b>`}</li>` : '';
  const cp = (l, v, dir, raw) => v ? `<li><span>${l}</span><b dir="${dir || 'auto'}">${esc(v)}</b><button type="button" data-v="copy" data-x="${esc(raw || v)}" aria-label="${t.copy}: ${l}">${svg('copy')}</button></li>` : '';
  return `<article class="vc${look.dark ? ' dark' : ''}" lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}" style="${tones(d, look.dark)}"><div class="vc-band"></div><div class="vc-logo">${logo(d) ? `<img src="${logo(d)}" alt="">` : `<i aria-hidden="true">${esc([...(d.name || '?')][0])}</i>`}</div>
<h1 dir="auto">${esc(d.name)}</h1>${v.owner ? `<p class="vc-own" dir="auto">${esc(v.owner)}</p>` : ''}${v !== d ? `<p class="vc-rep">${t.rep}</p>` : ''}${d.slogan ? `<p class="vc-slo" dir="auto">${esc(d.slogan)}</p>` : ''}${d.kind ? `<p class="vc-kind" dir="auto">${esc(d.kind)}</p>` : ''}
${Object.values(k).some(Boolean) ? `<div class="vc-go">${['call', 'wa', 'mail', 'map'].filter(x => k[x]).map(x => `<a class="is-${x}" href="${esc(k[x])}" ${/^http/.test(k[x]) ? OUT : ''}>${svg(x)}<span>${t[x]}</span></a>`).join('')}</div>` : ''}
<ul class="vc-rows">${row('call', t.phone, v.phone, k.call, 'ltr')}${same ? '' : row('wa', t.whatsapp, v.whatsapp, k.wa, 'ltr')}${row('mail', t.email, v.email, k.mail, 'ltr')}${row('map', t.addr, addr(d), k.map)}${row('hours', t.hours, d.hours)}${row('web', t.web, w && d.web.replace(/^https?:\/\//i, ''), w, 'ltr')}${ig ? row('ig', 'Instagram', '@' + ig.n, ig.u, 'ltr') : ''}${fb ? row('fb', 'Facebook', fb.n, fb.u, 'ltr') : ''}</ul>
<div class="vc-acts"><button type="button" class="main" data-v="save">${t.save}</button><button type="button" data-v="share">${t.share}</button></div>
${tax || pay ? `<section class="vc-bill"><h2>${t.bill}</h2>${tax && pay ? `<div class="vc-tabs"><button type="button" data-v="tab" data-x="inv" aria-pressed="true">${t.tInv}</button><button type="button" data-v="tab" data-x="pay" aria-pressed="false">${t.tPay}</button></div>` : ''}
${tax ? `<div data-p="inv"><ul class="vc-copy">${cp(t.firm, d.name)}${cp(t.own, d.owner)}${cp(t.addr, addr(d))}${cp(t.tax, d.taxNo, 'ltr')}${cp(t.vat, d.vatId, 'ltr')}${cp(t.phone, d.phone, 'ltr')}${cp(t.email, d.email, 'ltr')}</ul></div>` : ''}
${pay ? `<div data-p="pay"${tax ? ' hidden' : ''}><ul class="vc-copy">${ib ? cp(t.who, d.owner || d.name) + cp(t.bank, d.bank) + cp('IBAN', four(ib), 'ltr', ib) + cp('BIC', d.bic, 'ltr') : ''}${cp('PayPal', pp, 'ltr')}</ul>
${ib || ppme(d) ? `<div class="vc-sum"><label>${t.sum} (€)<input data-f="sum" inputmode="decimal" autocomplete="off" dir="ltr" maxlength="12" placeholder="0,00"></label><label>${t.ref}<input data-f="ref" autocomplete="off" dir="auto" maxlength="60"></label></div>${ib ? `<div class="vc-giro"><p>${t.giro0}</p></div>` : ''}${ppme(d) ? `<a class="vc-pp" href="${esc(ppme(d))}" ${OUT}>${t.pp}</a>` : ''}` : ''}</div>` : ''}
<button type="button" class="vc-send" data-v="send">${t.send}</button></section>` : ''}
<section class="vc-qr"><div class="vc-code" role="img" aria-label="${t.qr}"></div><p>${t.qr}</p><button type="button" data-v="qr">${t.qrGet}</button></section>
<div class="vc-lang" role="group" aria-label="${t.lang}">${LANGS.map(([x, n]) => `<button type="button" lang="${x}" data-v="lang" data-x="${x}" aria-pressed="${x === lang}">${n}</button>`).join('')}</div><p class="vc-say" role="status"></p></article>`;
};
// اسم الشخص إلى أول وأخير: الأخير آخر كلمة، ومعها ما يسبقها من أبو وبن وvon ونحوها
const person = s => {
  const w = String(s || '').trim().split(/\s+/).filter(Boolean), pre = []; while (w.length > 1 && /^(dr|prof|ing|dipl|د|م)\.?(-ing\.?)?$/i.test(w[0]) && /\.|^dr$|^prof$/i.test(w[0])) pre.push(w.shift());
  let i = w.length > 1 ? w.length - 1 : w.length; while (i > 1 && /^(أبو|ابو|أبي|أم|بن|ابن|بنت|آل|عبد|abu|abo|bin|ben|ibn|al|el|von|van|vom|zu|zur|de|der|den|di|da|la|le)$/i.test(w[i - 1])) i--;
  return { first: w.slice(0, i).join(' '), last: w.slice(i).join(' '), pre: pre.join(' ') };
};
// جهة اتصال للهاتف بصيغة vCard 3.0. كل معلومة في حقلها: الشخص في الاسم، والمتجر في الشركة. بلا اسم مالك تكون جهة الاتصال شركة
const vcf = (o, url = '', lang = 'de', photo = '') => {
  const d = shownAs(o);
  const z = s => String(s || '').trim().replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), enc = new TextEncoder(), im = (photo || logo(d)).match(/^data:image\/(png|jpeg);base64,(.+)$/), ig = social(d.insta, 'instagram.com'), fb = social(d.fb, 'facebook.com'), t = L[lang] || L.de, who = String(d.owner || '').trim(), n = person(who), tel = intl(d.phone), wa = intl(d.whatsapp);
  const fold = s => { let o = '', n = 0; for (const c of s) { const b = enc.encode(c).length; if (n + b > 73) { o += '\r\n '; n = 1; } o += c; n += b; } return o; };
  const cell = x => /^491[567]/.test(x) ? 'CELL' : 'WORK'; let i = 0; const own = (line, label) => { i++; return [`item${i}.${line}`, `item${i}.X-ABLabel:${z(label)}`]; };
  return ['BEGIN:VCARD', 'VERSION:3.0', ...(who ? [`N:${z(n.last)};${z(n.first)};;${z(n.pre)};`, `FN:${z(who)}`] : ['N:;;;;', `FN:${z(d.name)}`]), `ORG:${z(d.name)}`, d !== o && `TITLE:${z(t.rep)}`, !who && 'X-ABSHOWAS:COMPANY',
    tel && `TEL;TYPE=${cell(tel)},VOICE:+${tel}`, ...(wa && wa !== tel ? own(`TEL:+${wa}`, 'WhatsApp') : []), mail(d.email) && `EMAIL;TYPE=INTERNET,WORK:${mail(d.email)}`,
    addr(d) && `ADR;TYPE=WORK:;;${z(d.street)};${z(d.city)};;${z(d.zip)};`, web(d.web) && `URL;TYPE=WORK:${web(d.web)}`, ...(ig ? own(`URL:${ig.u}`, 'Instagram') : []), ...(fb ? own(`URL:${fb.u}`, 'Facebook') : []), ...(url ? own(`URL:${url}`, t.title) : []),
    [d.kind, d.slogan, d.hours].some(Boolean) && `NOTE:${z([d.kind, d.slogan, d.hours && `${t.hours}: ${d.hours}`].filter(Boolean).join('\n'))}`, im && `PHOTO;ENCODING=b;TYPE=${im[1].toUpperCase()}:${im[2]}`, 'END:VCARD'].filter(Boolean).map(fold).join('\r\n') + '\r\n';
};
// صورة جهة الاتصال: الشعار، أو الحرف الأول بلون المشروع كما يظهر في البطاقة
const face = (d, img) => {
  try { const c = document.createElement('canvas'), g = c.getContext('2d'), S = c.width = c.height = 400;
    if (img?.naturalWidth) { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); const k = Math.min(300 / img.naturalWidth, 300 / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k; g.drawImage(img, (S - w) / 2, (S - h) / 2, w, h); }
    else { const v = tones(d, true), col = k => v.match(new RegExp(`--${k}:(#[0-9a-f]{6})`, 'i'))[1]; g.fillStyle = col('c'); g.fillRect(0, 0, S, S); g.fillStyle = col('on'); g.font = '800 210px Alexandria,sans-serif'; g.textAlign = 'center'; const x = [...(d.name || '?')][0], m = g.measureText(x); g.fillText(x, S / 2, S / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }
    return c.toDataURL('image/jpeg', .88); } catch { return ''; }
};

// رموز QR: رابط البطاقة، ورمز التحويل البنكي الأوروبي (EPC) الذي تقرؤه تطبيقات البنوك
const ROOT = (document.currentScript?.src || '').replace(/card\.js.*$/, ''); let lib; const qrLib = () => window.qrcode ? Promise.resolve(window.qrcode) : lib ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = ROOT + 'inv/qrcode.js'; s.onload = () => ok(window.qrcode); s.onerror = () => { lib = null; no(new Error('load')); }; document.head.append(s); });
const make = async x => { const f = await qrLib(), q = f(0, 'M'), was = f.stringToBytes; f.stringToBytes = s => [...new TextEncoder().encode(s)]; try { q.addData(x, 'Byte'); q.make(); } finally { f.stringToBytes = was; } return q; };
const giro = (d, c, ref) => ['BCD', '002', '1', 'SCT', String(d.bic || '').replace(/\s/g, '').toUpperCase(), [...(d.owner || d.name)].slice(0, 70).join(''), iban(d), 'EUR' + (c / 100).toFixed(2), '', '', String(ref || '').replace(/\s+/g, ' ').trim().slice(0, 140)].join('\n');
const draw = async (el, x) => { el.innerHTML = (await make(x)).createSvgTag({ cellSize: 6, margin: 12, scalable: true }); };
const png = async (x, lines) => { const q = await make(x), m = q.getModuleCount(), s = Math.floor(1000 / m), w = m * s, c = document.createElement('canvas'), g = c.getContext('2d'); lines = lines.filter(Boolean); c.width = w + 160; c.height = w + 170 + lines.length * 90; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#17140d';
  for (let r = 0; r < m; r++) for (let i = 0; i < m; i++) if (q.isDark(r, i)) g.fillRect(80 + i * s, 80 + r * s, s, s);
  g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach((n, i) => { let z = i ? 44 : 64; do g.font = `${i ? 500 : 700} ${z}px Alexandria,sans-serif`; while (g.measureText(n).width > w && (z -= 4) > 20); g.fillText(n, c.width / 2, w + 170 + i * 80, w); }); return new Promise(ok => c.toBlob(ok, 'image/png')); };
const save = (name, blob) => { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name.replace(/[\\/:*?"<>|]/g, ' ').trim(); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };

// تشغيل أزرار بطاقة مرسومة داخل box. url رابطها، أو فارغ إن لم تُنشر بعد. o.info تفتح نافذة الإرسال الخاصة بالبرنامج
const wire = (box, d, lang, url, o = {}) => {
  const vc = box.querySelector('.vc'), q = s => vc.querySelector(s), t = L[lang] || L.de; let timer;
  const say = x => { const e = q('.vc-say'); e.textContent = x; e.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => e.classList.remove('on'), 1800); };
  const copy = async x => { try { await navigator.clipboard.writeText(x); say(t.copied); } catch { say(x); } };
  const share = async (x, plain) => { try { if (navigator.share) return await navigator.share(x); } catch (e) { if (e.name === 'AbortError') return; } return copy(plain); };
  if (url) draw(q('.vc-code'), url).catch(() => q('.vc-qr').remove()); else q('.vc-qr').remove();
  const sum = () => cents(q('[data-f=sum]')?.value), ref = () => q('[data-f=ref]')?.value || '';
  let turn = 0; vc.oninput = async e => { if (!e.target.dataset.f) return; const c = sum(), g = q('.vc-giro'), pp = q('.vc-pp'), n = ++turn; if (pp) pp.href = ppme(d) + (c ? `/${(c / 100).toFixed(2)}EUR` : ''); if (!g) return; if (!c) { g.innerHTML = `<p>${t.giro0}</p>`; return; }
    try { const el = document.createElement('div'); el.className = 'vc-code'; await draw(el, giro(d, c, ref())); if (n !== turn) return; g.innerHTML = `<p>${t.giro}</p><button type="button" data-v="giro">${t.giroSave}</button>`; g.prepend(el); } catch { if (n === turn) g.textContent = ''; } };
  const sheet = (to = 'sup', l = lang) => {
    let g = document.getElementById('vc-dlg'); if (!g) { g = document.createElement('dialog'); g.id = 'vc-dlg'; document.body.append(g); }
    g.className = 'vc-dlg' + (vc.classList.contains('dark') ? ' dark' : ''); g.style.cssText = vc.style.cssText; g.lang = lang; g.dir = vc.dir; const two = d.look?.pay !== false && (iban(d) || d.paypal);
    g.innerHTML = `<h2>${t.sendT}</h2>${two ? `<div class="vc-two">${[['sup', t.sup, t.supS], ['cus', t.cus, t.cusS]].map(([k, a, b]) => `<button type="button" data-s="to" data-x="${k}" aria-pressed="${k === to}"><b>${a}</b><small>${b}</small></button>`).join('')}</div>` : ''}<div class="vc-lang">${LANGS.map(([x, n]) => `<button type="button" lang="${x}" data-s="lang" data-x="${x}" aria-pressed="${x === l}">${n}</button>`).join('')}</div><textarea rows="9" dir="${l === 'ar' ? 'rtl' : 'ltr'}" aria-label="${t.msg}">${esc(text(d, to, l))}</textarea><div class="vc-sacts"><button type="button" class="main" data-s="go">${t.go}</button><button type="button" data-s="wa">${t.wa}</button><button type="button" data-s="mail">${t.mail}</button><button type="button" data-s="copy">${t.copy}</button></div><button type="button" class="vc-x" data-s="close">${t.close}</button>`;
    const body = () => g.querySelector('textarea').value;
    g.onclick = e => { const b = e.target.closest('[data-s]'); if (!b) { if (e.target === g) g.close(); return; } const s = b.dataset.s, x = b.dataset.x;
      if (s === 'to') sheet(x, l); else if (s === 'lang') sheet(to, x); else if (s === 'close') g.close(); else if (s === 'wa') open('https://wa.me/?text=' + encodeURIComponent(body()), '_blank', 'noopener'); else if (s === 'mail') location.href = `mailto:?subject=${encodeURIComponent(d.name)}&body=${encodeURIComponent(body())}`;
      else if (s === 'copy') navigator.clipboard.writeText(body()).then(() => { b.textContent = t.copied; }, () => g.querySelector('textarea').select()); else if (s === 'go') { if (navigator.share) navigator.share({ text: body() }).catch(() => {}); else g.querySelector('[data-s=copy]').click(); } };
    if (!g.open) g.showModal();
  };
  const A = { save: () => save(d.name + '.vcf', new Blob([vcf(d, url, lang, face(d, q('.vc-logo img')))], { type: 'text/vcard;charset=utf-8' })), share: () => url ? share({ title: d.name, url }, url) : o.none?.(), copy: x => copy(x), send: () => o.info ? o.info() : sheet(), lang: x => o.lang(x),
    tab: x => { for (const b of vc.querySelectorAll('[data-v=tab]')) b.setAttribute('aria-pressed', b.dataset.x === x); for (const p of vc.querySelectorAll('[data-p]')) p.hidden = p.dataset.p !== x; },
    qr: async () => save(`QR ${d.name}.png`, await png(url, [d.name])), giro: async () => save(`QR ${d.name} ${(sum() / 100).toFixed(2)} EUR.png`, await png(giro(d, sum(), ref()), [d.name, (sum() / 100).toFixed(2).replace('.', ',') + ' €', ref().trim()])) };
  vc.onclick = e => { const b = e.target.closest('[data-v]'); if (b) Promise.resolve(A[b.dataset.v]?.(b.dataset.x)).catch(() => say(t.netS)); };
};
const SAMPLE = /*raw*/ { name: 'علي ماركت', owner: 'Max Mustermann', kind: 'Supermarkt', slogan: 'طازج كل يوم', street: 'Musterstraße 12', zip: '24103', city: 'Kiel', hours: 'Mo–Sa 8–20 Uhr', phone: '0431 000000', whatsapp: '0151 0000000', email: 'info@example.de', taxNo: '20 000 00000', bank: 'Musterbank', iban: 'DE02120300000000202051', bic: 'BYLADEM1001', paypal: 'paypal.me/muster', agent: 'Erika Beispiel', agentPhone: '0160 0000000', agentMail: 'vertretung@example.de' };
window.Card = { html, wire, vcf, person, intl, text, iban, png, L, SAMPLE };

// الصفحة العامة
const box = document.getElementById('visit');
if (box) {
  let lang = (navigator.languages || [navigator.language]).map(x => String(x).slice(0, 2)).find(x => L[x]) || 'de', now;
  const dir = () => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; }, say = (a, b, x = '') => { box.innerHTML = `<div class="vc-msg"><h1>${a}</h1><p>${b}</p>${x}</div>`; };
  const show = d => { now = d; const dark = d.look?.dark !== false; dir(); document.title = d.name; document.body.classList.toggle('dark', dark); document.querySelector('meta[name=theme-color]').content = dark ? '#100f0b' : '#eceae4'; box.innerHTML = html(d, lang); wire(box, d, lang, location.href, { lang: x => { const y = scrollY; lang = x; show(now); scrollTo(0, y); } }); };
  const load = async () => {
    const k = location.hash.slice(1), t = L[lang]; dir(); document.title = t.title; const rep = k.endsWith('-a'); if (/^demo(-a)?$/.test(k)) return show({ ...SAMPLE, rep }); if (!/^[a-z0-9-]{3,34}$/i.test(k)) return say(t.off, t.offS); if (!CONFIG.url) return /^[0-9a-f]{32}/.test(k) ? say(t.off, t.offS) : show({ ...SAMPLE, rep });
    try { const r = await fetch(CONFIG.url + '/rest/v1/rpc/visit_card', { method: 'POST', headers: { apikey: CONFIG.key, 'content-type': 'application/json' }, body: JSON.stringify({ p_token: k }) }); if (!r.ok) throw new Error(r.status); const d = await r.json(); d ? show({ ...d, rep }) : say(t.off, t.offS); }
    catch (e) { console.error(e); say(t.net, t.netS, `<button id="vagain">${t.again}</button>`); document.getElementById('vagain').onclick = load; }
  };
  addEventListener('hashchange', load); load();
}
}
