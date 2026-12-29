// البطاقة الإلكترونية: رسمها وملف جهة الاتصال. يستعملها البرنامج للمعاينة، وتستعملها الصفحة العامة card.html
{
const L = /*raw*/ {
  ar: { call: 'اتصال', wa: 'واتساب', mail: 'بريد', map: 'الموقع', phone: 'الهاتف', whatsapp: 'واتساب', email: 'البريد الإلكتروني', addr: 'العنوان', hours: 'أوقات الدوام', web: 'الموقع الإلكتروني', save: 'حفظ جهة الاتصال', share: 'مشاركة البطاقة', copied: 'تم نسخ الرابط', off: 'هذه البطاقة غير متاحة', offS: 'أوقفها صاحبها أو تغيّر رابطها.', net: 'تعذّر فتح البطاقة', netS: 'تحقق من الاتصال بالإنترنت ثم حاول مجدداً.', again: 'إعادة المحاولة', title: 'بطاقة إلكترونية' },
  de: { call: 'Anrufen', wa: 'WhatsApp', mail: 'E-Mail', map: 'Route', phone: 'Telefon', whatsapp: 'WhatsApp', email: 'E-Mail', addr: 'Adresse', hours: 'Öffnungszeiten', web: 'Website', save: 'Kontakt speichern', share: 'Karte teilen', copied: 'Link kopiert', off: 'Diese Karte ist nicht verfügbar', offS: 'Sie wurde abgeschaltet oder hat einen neuen Link.', net: 'Karte konnte nicht geöffnet werden', netS: 'Bitte Internetverbindung prüfen und erneut versuchen.', again: 'Erneut versuchen', title: 'Visitenkarte' },
  en: { call: 'Call', wa: 'WhatsApp', mail: 'Email', map: 'Directions', phone: 'Phone', whatsapp: 'WhatsApp', email: 'Email', addr: 'Address', hours: 'Opening hours', web: 'Website', save: 'Save contact', share: 'Share card', copied: 'Link copied', off: 'This card is not available', offS: 'It was turned off or its link has changed.', net: 'The card could not be opened', netS: 'Check your internet connection and try again.', again: 'Try again', title: 'Business card' }
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const I = { call: '<path d="M6 3.500h3l1.700 4.300-2 1.500a11 11 0 0 0 5.500 5.500l1.500-2L20 14.500v3a2.500 2.500 0 0 1-2.700 2.500C10.500 19.500 4.500 13.500 4 6.200A2.500 2.500 0 0 1 6 3.500z"/>', wa: '<path d="M4 20l1.300-4.200A8 8 0 1 1 8.300 19z"/><path d="M9.300 8.500c-.6 2.600 2.900 6.300 5.700 6l.7-1.700-1.900-1-.9.900c-1-.4-1.700-1.200-2.100-2.100l.9-.9-.9-1.800z"/>', mail: '<rect x="3.500" y="5.500" width="17" height="13" rx="1.500"/><path d="M4 7l8 6 8-6"/>', map: '<path d="M12 21c4-4.500 6.500-7.700 6.500-11a6.500 6.500 0 0 0-13 0c0 3.300 2.500 6.500 6.500 11z"/><circle cx="12" cy="10" r="2.300"/>' };
// رقم دولي: الرقم الذي يبدأ بصفر واحد يُعد ألمانياً
const intl = s => { s = String(s || '').replace(/\(0\)/g, '').replace(/[^\d+]/g, ''); s = s.startsWith('+') ? s.slice(1) : s.startsWith('00') ? s.slice(2) : s.startsWith('0') ? '49' + s.slice(1) : s; return /^\d{6,15}$/.test(s) ? s : ''; };
const web = s => { s = String(s || '').trim(); if (!s) return ''; try { const u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : ''; } catch { return ''; } };
const social = (s, host) => { s = String(s || '').trim(); if (!s) return null; const m = s.match(/(?:instagram|facebook|fb)\.com\/([^/?#\s]+)/i), n = (m ? m[1] : s).replace(/^@/, ''); return /^[\w.-]{2,60}$/.test(n) && !(/^(profile\.php|share|people)$/.test(n)) ? { n, u: `https://www.${host}/${n}` } : web(s) && /(instagram|facebook|fb)\.com$/i.test(new URL(web(s)).hostname) ? { n: s.replace(/^https?:\/\/(www\.)?/i, ''), u: web(s) } : null; };
const mail = s => /^[^\s@<>"?&]+@[^\s@<>"?&]+\.[^\s@<>"?&]+$/.test(s || '') ? s : '';
const addr = d => [d.street, [d.zip, d.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
const logo = d => /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(d.logo || '') ? d.logo : '';
const links = d => ({ call: intl(d.phone) && 'tel:+' + intl(d.phone), wa: intl(d.whatsapp) && 'https://wa.me/' + intl(d.whatsapp), mail: mail(d.email) && 'mailto:' + mail(d.email), map: addr(d) && 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([d.name, addr(d)].join(', ')) });
const html = (d, lang) => {
  const t = L[lang] || L.de, k = links(d), out = 'target="_blank" rel="noopener noreferrer"', ig = social(d.insta, 'instagram.com'), fb = social(d.fb, 'facebook.com'), w = web(d.web), col = /^#[0-9a-f]{6}$/i.test(d.color || '') && d.color.toLowerCase() !== '#17140d' ? d.color : '#ffd60a';
  const row = (l, v, u, dir) => v ? `<li><span>${l}</span>${u ? `<a href="${esc(u)}" ${/^http/.test(u) ? out : ''} dir="${dir || 'auto'}">${esc(v)}</a>` : `<b dir="${dir || 'auto'}">${esc(v)}</b>`}</li>` : '';
  return `<article class="vc" lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><div class="vc-band" style="background:${col}"></div><div class="vc-logo">${logo(d) ? `<img src="${logo(d)}" alt="">` : `<i aria-hidden="true">${esc([...(d.name || '?')][0])}</i>`}</div>
<h1 dir="auto">${esc(d.name)}</h1>${d.owner ? `<p class="vc-own" dir="auto">${esc(d.owner)}</p>` : ''}${d.slogan ? `<p class="vc-slo" dir="auto">${esc(d.slogan)}</p>` : ''}${d.kind ? `<p class="vc-kind" dir="auto">${esc(d.kind)}</p>` : ''}
${Object.values(k).some(Boolean) ? `<div class="vc-go">${['call', 'wa', 'mail', 'map'].filter(x => k[x]).map(x => `<a href="${esc(k[x])}" ${/^http/.test(k[x]) ? out : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${I[x]}</svg><span>${t[x]}</span></a>`).join('')}</div>` : ''}
<ul>${row(t.phone, d.phone, k.call, 'ltr')}${row(t.whatsapp, d.whatsapp, k.wa, 'ltr')}${row(t.email, d.email, k.mail, 'ltr')}${row(t.addr, addr(d), k.map)}${row(t.hours, d.hours)}${row(t.web, w && d.web.replace(/^https?:\/\//i, ''), w, 'ltr')}${ig ? row('Instagram', '@' + ig.n, ig.u, 'ltr') : ''}${fb ? row('Facebook', fb.n, fb.u, 'ltr') : ''}</ul></article>`;
};
// جهة اتصال للهاتف بصيغة vCard 3.0، مع الشعار صورةً لها
const vcf = (d, url = '') => {
  const z = s => String(s || '').replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), enc = new TextEncoder(), im = logo(d).match(/^data:image\/(png|jpeg);base64,(.+)$/), ig = social(d.insta, 'instagram.com'), fb = social(d.fb, 'facebook.com');
  const fold = s => { let o = '', n = 0; for (const c of s) { const b = enc.encode(c).length; if (n + b > 73) { o += '\r\n '; n = 1; } o += c; n += b; } return o; };
  return ['BEGIN:VCARD', 'VERSION:3.0', `N:;${z(d.name)};;;`, `FN:${z(d.name)}`, `ORG:${z(d.name)}`, 'X-ABSHOWAS:COMPANY', d.kind && `TITLE:${z(d.kind)}`, intl(d.phone) && `TEL;TYPE=WORK,VOICE:+${intl(d.phone)}`, intl(d.whatsapp) && intl(d.whatsapp) !== intl(d.phone) && `TEL;TYPE=CELL:+${intl(d.whatsapp)}`, mail(d.email) && `EMAIL;TYPE=WORK:${mail(d.email)}`,
    addr(d) && `ADR;TYPE=WORK:;;${z(d.street)};${z(d.city)};;${z(d.zip)};`, web(d.web) && `URL:${web(d.web)}`, ig && `URL:${ig.u}`, fb && `URL:${fb.u}`, url && `URL:${url}`, [d.owner, d.slogan, d.hours].some(Boolean) && `NOTE:${z([d.owner, d.slogan, d.hours].filter(Boolean).join('\n'))}`, im && `PHOTO;ENCODING=b;TYPE=${im[1].toUpperCase()}:${im[2]}`, 'END:VCARD', ''].filter(x => x || x === '').filter((x, i, a) => x || i === a.length - 1).map(fold).join('\r\n');
};
const SAMPLE = /*raw*/ { name: 'علي ماركت', owner: 'Max Mustermann', kind: 'Supermarkt', slogan: 'طازج كل يوم', street: 'Musterstraße 12', zip: '24103', city: 'Kiel', hours: 'Mo–Sa 8–20 Uhr', phone: '0431 000000', whatsapp: '0151 0000000', email: 'info@example.de' };
window.Card = { html, vcf, intl, L, SAMPLE };

// الصفحة العامة
const box = document.getElementById('visit');
if (box) {
  const lang = (navigator.languages || [navigator.language]).map(x => String(x).slice(0, 2)).find(x => L[x]) || 'de', t = L[lang], say = (a, b, x = '') => { box.innerHTML = `<div class="vc-msg"><h1>${a}</h1><p>${b}</p>${x}</div>`; };
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  const show = d => {
    document.title = d.name; box.innerHTML = html(d, lang) + `<div class="vc-acts"><button id="vsave">${t.save}</button><button id="vshare" class="alt">${t.share}</button></div><p id="vsay" role="status"></p>`;
    document.getElementById('vsave').onclick = () => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([vcf(d, location.href)], { type: 'text/vcard;charset=utf-8' })); a.href = u; a.download = d.name.replace(/[\\/:*?"<>|]/g, ' ').trim() + '.vcf'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
    document.getElementById('vshare').onclick = async () => { try { if (navigator.share) return await navigator.share({ title: d.name, url: location.href }); } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(location.href); document.getElementById('vsay').textContent = t.copied; } catch { document.getElementById('vsay').textContent = location.href; } };
  };
  const load = async () => {
    const k = location.hash.slice(1); document.title = t.title; if (k === 'demo') return show(SAMPLE); if (!/^[0-9a-f]{32}$/.test(k) || !CONFIG.url) return say(t.off, t.offS);
    try { const r = await fetch(CONFIG.url + '/rest/v1/rpc/visit_card', { method: 'POST', headers: { apikey: CONFIG.key, 'content-type': 'application/json' }, body: JSON.stringify({ p_token: k }) }); if (!r.ok) throw new Error(r.status); const d = await r.json(); d ? show(d) : say(t.off, t.offS); }
    catch (e) { console.error(e); say(t.net, t.netS, `<button id="vagain">${t.again}</button>`); document.getElementById('vagain').onclick = load; }
  };
  addEventListener('hashchange', load); load();
}
}
