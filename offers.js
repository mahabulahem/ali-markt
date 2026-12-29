// عروض مجموعة الواتساب: رسم الصورة وكتابة النص. كله على الجهاز نفسه.
(function (root) {
  const nf = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), eur = c => nf.format(c / 100) + ' €', AR = /[\u0600-\u06ff]/;
  const W = /*raw*/ { ar: { valid: 'العرض ساري', from: 'من', to: 'حتى', stock: 'حتى نفاد الكمية' }, de: { valid: 'Gültig', from: 'vom', to: 'bis', stock: 'Solange der Vorrat reicht' } };
  const NEW = /*raw*/ { ar: 'جديد', de: 'NEU' }, UN = { g: ['kg', 1000], kg: ['kg', 1], ml: ['l', 1000], l: ['l', 1] };
  const num = v => parseFloat(String(v ?? '').replace(/[٠-٩]/g, x => /*raw*/ '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[٫,]/g, '.')) || 0;
  // الكمية وسعر الكيلو أو اللتر
  const unit = i => { const a = num(i.amt), b = UN[i.u]; if (!i.u || !a) return ''; const base = b && i.price && !(a === 1 && b[1] === 1) ? `1 ${b[0]} = ${eur(Math.round(i.price / a * b[1]))}` : ''; return [`${String(a).replace('.', ',')} ${i.u}`, base].filter(Boolean).join('  ·  '); };
  // خلفية موحّدة (بيضاء مثلاً) تُزال من حواف الصورة إلى الداخل. تعيد null إن لم تكن موحّدة
  const cuts = new Map();
  function cut(im, key) {
    if (cuts.has(key)) return cuts.get(key); const k = Math.min(1, 760 / Math.max(im.width, im.height)), w = Math.max(4, Math.round(im.width * k)), h = Math.max(4, Math.round(im.height * k)), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
    const D = x.getImageData(0, 0, w, h), p = D.data, rim = []; for (let i = 0; i < w; i++) rim.push(i, (h - 1) * w + i); for (let j = 1; j < h - 1; j++) rim.push(j * w, j * w + w - 1);
    const mid = q => { const l = rim.map(i => p[i * 4 + q]).sort((a, b) => a - b); return l[l.length >> 1]; }, m = [mid(0), mid(1), mid(2)], far = i => Math.hypot(p[i * 4] - m[0], p[i * 4 + 1] - m[1], p[i * 4 + 2] - m[2]), T = 34, seen = new Uint8Array(w * h), Q = []; let out = null;
    for (const i of rim) if (!seen[i] && far(i) < T) { seen[i] = 1; Q.push(i); }
    if (Q.length > rim.length * .86) {
      while (Q.length) { const i = Q.pop(), u = i % w; for (const n of [u ? i - 1 : -1, u < w - 1 ? i + 1 : -1, i - w, i + w]) if (n >= 0 && n < w * h && !seen[n] && far(n) < T) { seen[n] = 1; Q.push(n); } }
      let a = w, b = h, e = 0, f = 0, left = 0; for (let i = 0; i < w * h; i++) { const u = i % w, v = (i - u) / w; if (seen[i]) { p[i * 4 + 3] = 0; continue; } left++; if (u < a) a = u; if (u > e) e = u; if (v < b) b = v; if (v > f) f = v; let n = 0; if (u && seen[i - 1]) n++; if (u < w - 1 && seen[i + 1]) n++; if (seen[i - w]) n++; if (seen[i + w]) n++; if (n) p[i * 4 + 3] = n > 1 ? 90 : 170; }
      if (left > w * h * .06 && left < w * h * .93 && e > a + 8 && f > b + 8) { x.putImageData(D, 0, 0); out = document.createElement('canvas'); out.width = e - a + 1; out.height = f - b + 1; out.getContext('2d').drawImage(c, a, b, out.width, out.height, 0, 0, out.width, out.height); }
    }
    if (cuts.size > 40) cuts.clear(); cuts.set(key, out); return out;
  }
  const DAY = /*raw*/ { ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], de: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'] };
  const langs = d => d.lang === 'both' ? ['ar', 'de'] : [d.lang === 'de' ? 'de' : 'ar'];
  const dm = (s, l) => { const [y, m, d] = s.split('-').map(Number); return `${DAY[l][new Date(y, m - 1, d).getDay()]} ${d}.${m}${l === 'de' ? '.' : ''}`; };
  const valid = (d, l) => d.to ? (d.from && d.from !== d.to ? `${W[l].valid} ${W[l].from} ${dm(d.from, l)} ${W[l].to} ${dm(d.to, l)}` : `${W[l].valid} ${W[l].to} ${dm(d.to, l)}`) : '';
  const titles = d => langs(d).map(l => l === 'ar' ? d.title : d.title2 || (d.lang === 'de' ? d.title : '')).filter(Boolean);
  const names = (d, i) => [...new Set(d.lang === 'de' ? [i.name2 || i.name] : d.lang === 'ar' ? [i.name || i.name2] : [i.name, i.name2])].filter(Boolean);
  const off = i => i.old > i.price && i.price > 0 ? Math.round((1 - i.price / i.old) * 100) : 0;
  function text(d, shop) {
    const o = [`*${titles(d).join(' | ')}*`], L = langs(d); if (d.text) o.push('', d.text); if (d.items.length) o.push('');
    for (const i of d.items) o.push(`• ${names(d, i).join(' | ')}: ${i.price ? `*${eur(i.price)}*` : ''}${off(i) ? ` ~${eur(i.old)}~` : ''}${unit(i) ? ` (${unit(i).replace(/ {2}/g, ' ')})` : ''}`.trim());
    const v = L.map(l => valid(d, l)).filter(Boolean); if (v.length) o.push('', ...v); if (d.stock) o.push(...L.map(l => W[l].stock));
    const a = [shop.name, shop.slogan, shop.address, ...shop.tel, ...shop.web, shop.hours].filter(Boolean); o.push('', ...a); return o.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  // كل قالب: ألوانه وشكله. l = شكل عرض المنتج الواحد
  const ST = {
    regal: { bg: '#ffd60a', ink: '#17140d', card: '#ffffff', cink: '#17140d', soft: '#625c4e', tag: '#17140d', tink: '#ffd60a', bar: '#17140d', bink: '#ffffff', badge: '#c4161c', bdg: '#ffffff', r: 30 },
    nacht: { bg: '#17140d', ink: '#ffd60a', card: '#26221a', cink: '#ffffff', soft: '#b3ab99', tag: '#ffd60a', tink: '#17140d', bar: '#ffd60a', bink: '#17140d', badge: '#ffffff', bdg: '#17140d', r: 30 },
    frisch: { bg: '#e6f2df', ink: '#1c4a24', card: '#ffffff', cink: '#1c3320', soft: '#4f6555', tag: '#2f7d32', tink: '#ffffff', bar: '#2f7d32', bink: '#ffffff', badge: '#f28c18', bdg: '#17140d', r: 56 },
    knall: { bg: '#c4161c', ink: '#ffffff', card: '#ffffff', cink: '#17140d', soft: '#625c4e', tag: '#ffd60a', tink: '#17140d', bar: '#ffd60a', bink: '#17140d', badge: '#17140d', bdg: '#ffffff', r: 8 },
    papier: { bg: '#f7f1e3', ink: '#3a2a18', card: '#fffdf7', cink: '#3a2a18', soft: '#7d6b54', tag: '#b3261e', tink: '#ffffff', bar: '#3a2a18', bink: '#f7f1e3', badge: '#3a2a18', bdg: '#ffffff', r: 0, line: '#3a2a18' },
    foto: { bg: '#101010', ink: '#ffffff', card: '#ffffff', cink: '#17140d', soft: '#5b5b5b', tag: '#ffffff', tink: '#17140d', bar: '#ffffff', bink: '#17140d', badge: '#ffd60a', bdg: '#17140d', r: 22 }
  };
  const pic = src => new Promise(ok => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const wide = s => AR.test(s) ? 1.32 : 1.14;
  async function draw(d, shop, cv = document.createElement('canvas')) {
    await Promise.all(['400', '600', '800'].flatMap(w => [document.fonts.load(w + ' 40px Alexandria', 'ابج'), document.fonts.load(w + ' 40px Alexandria', 'abc 1')]));
    const S = ST[d.style] || ST.regal, w = 1080, h = d.format === 'story' ? 1920 : 1350, x = cv.getContext('2d'), M = 54, L = langs(d), rtl = d.lang !== 'de', logo = await pic(shop.logo), n = d.items.length, one = n === 1;
    const imgs = await Promise.all(d.items.map(async i => { const m = await pic(i.img), c = m && i.cut !== false && !(d.style === 'foto' && one) ? cut(m, i.img) : null; return m && { m: c || m, cut: !!c }; }));
    cv.width = w; cv.height = h;
    const font = (z, b = 800) => x.font = `${b} ${z}px Alexandria, sans-serif`, path = (a, b, c, e, r) => { x.beginPath(); x.roundRect(a, b, c, e, Math.max(0, Math.min(r, c / 2, e / 2))); }, rr = (a, b, c, e, r, f, st) => { path(a, b, c, e, r); if (f) { x.fillStyle = f; x.fill(); } if (st) { x.strokeStyle = st; x.lineWidth = 3; x.stroke(); } };
    const lines = (s, mw) => { const o = []; for (const p of String(s).split('\n')) { let l = ''; for (const q of p.split(' ')) { const m = l ? l + ' ' + q : q; if (l && x.measureText(m).width > mw) { o.push(l); l = q; } else l = m; } o.push(l); } return o; };
    // أكبر خط يتسع له المكان
    const fit = (s, mw, max, z, min, b = 800) => { for (; ; z -= 2) { font(z, b); const l = lines(s, mw), ok = l.length <= max && l.every(q => x.measureText(q).width <= mw); if (ok || z <= min) { if (!ok) { l.length = Math.min(l.length, max); l.forEach((q, i) => { while (q.length > 2 && x.measureText(q + '…').width > mw) q = q.slice(0, -1), l[i] = q + '…'; }); } return { z, l, b, s }; } } };
    const put = (s, a, b, c, al = 'center') => { x.fillStyle = c; x.textAlign = al; x.direction = AR.test(s) ? 'rtl' : 'ltr'; x.textBaseline = 'alphabetic'; x.fillText(s, a, b); };
    const block = (f, a, y, c, al) => { font(f.z, f.b); const g = f.z * wide(f.s); for (const l of f.l) { put(l, a, y + g * .5 + f.z * .34, c, al); y += g; } return y; }, tall = f => f.l.length * f.z * wide(f.s);
    const soft = (blur, y, a, f) => { x.save(); x.shadowColor = `rgba(0,0,0,${a})`; x.shadowBlur = blur; x.shadowOffsetY = y; f(); x.restore(); };
    const cover = (im, a, b, c, e) => { const s = Math.max(c / im.width, e / im.height); x.drawImage(im, a + (c - im.width * s) / 2, b + (e - im.height * s) / 2, im.width * s, im.height * s); }, contain = (im, a, b, c, e) => { const s = Math.min(c / im.width, e / im.height); x.drawImage(im, a + (c - im.width * s) / 2, b + (e - im.height * s) / 2, im.width * s, im.height * s); };
    const star = (cx, cy, R, r, k, turn = 0) => { x.beginPath(); for (let i = 0; i < k * 2; i++) { const g = i % 2 ? r : R, a = Math.PI * i / k + turn; x.lineTo(cx + Math.cos(a) * g, cy + Math.sin(a) * g); } x.closePath(); };

    // الخلفية
    x.fillStyle = S.bg; x.fillRect(0, 0, w, h); const full = d.style === 'foto' && one && imgs[0] && !imgs[0].cut;
    if (d.style === 'knall') { x.save(); x.globalAlpha = .13; x.fillStyle = '#000'; for (let i = 0; i < 24; i += 2) { x.beginPath(); x.moveTo(w / 2, h * .5); x.arc(w / 2, h * .5, h, Math.PI * i / 12, Math.PI * (i + 1) / 12); x.fill(); } x.restore(); }
    if (d.style === 'nacht') { const g = x.createRadialGradient(w / 2, h * .47, 20, w / 2, h * .47, 640); g.addColorStop(0, 'rgba(255,214,10,.42)'); g.addColorStop(1, 'rgba(255,214,10,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    if (d.style === 'frisch') { x.fillStyle = '#cfe6c4'; for (const [a, b, r] of [[60, h * .36, 210], [w - 30, h * .72, 260], [w * .8, 60, 120]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } }
    if (d.style === 'regal') { x.save(); x.strokeStyle = 'rgba(23,20,13,.09)'; x.lineWidth = 30; for (let i = 0; i < 16; i++) { const a = Math.PI * i / 8; x.beginPath(); x.moveTo(w / 2 + Math.cos(a) * 470, h * .47 + Math.sin(a) * 470); x.lineTo(w / 2 + Math.cos(a) * 1400, h * .47 + Math.sin(a) * 1400); x.stroke(); } x.restore(); }
    if (d.style === 'foto' && !full) { x.fillStyle = '#1c1c1c'; x.fillRect(0, 0, w, h); }
    if (full) { cover(imgs[0].m, 0, 0, w, h); let g = x.createLinearGradient(0, 0, 0, h * .34); g.addColorStop(0, 'rgba(0,0,0,.78)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h * .34); g = x.createLinearGradient(0, h * .46, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,.78)'); g.addColorStop(1, 'rgba(0,0,0,.94)'); x.fillStyle = g; x.fillRect(0, h * .46, w, h * .54); }
    if (S.line) { x.strokeStyle = S.line; x.lineWidth = 5; x.setLineDash([22, 14]); path(26, 26, w - 52, h - 52, 18); x.stroke(); x.setLineDash([]); }

    // العنوان ومدة العرض
    let y = d.format === 'story' ? 130 : S.line ? 58 : 44;
    titles(d).forEach((s, k) => { y = block(fit(s, w - 2 * M - 20, 2, k ? 48 : 104, 34, k ? 600 : 800), w / 2, y, S.ink) + (k ? 0 : 2); }); y += 18;
    const V = L.map(l => valid(d, l)).filter(Boolean);
    if (V.length) { const f = fit(V.join('     '), w - 2 * M - 60, 1, 34, 20, 600), m = V.map(s => x.measureText(s).width), g = 44, tw = m.reduce((a, b) => a + b, 0) + g * (V.length - 1) + 72; rr((w - tw) / 2, y, tw, 64, S.r, S.bar); let q = (w + tw) / 2 - 36; V.forEach((s, i) => { font(f.z, 600); put(s, q - m[i] / 2, y + 43, S.bink); if (i) { x.fillStyle = S.bink; x.globalAlpha = .35; x.fillRect(q + g / 2 - 1, y + 18, 3, 28); x.globalAlpha = 1; } q -= m[i] + g; }); y += 64; } y += 26;

    // التذييل: اسم المتجر وعنوانه
    const info = [shop.address, [...shop.tel, ...shop.web].join('  ·  '), shop.hours, shop.slogan].filter(Boolean), big = info.length > 1, fh = big ? 72 + info.length * 40 : 118, fy = h - fh - (d.format === 'story' ? 120 : S.line ? 44 : 26); let lx = w - M;
    if (logo) { const k = Math.min(250 / logo.width, (fh - 20) / logo.height, 150 / logo.height), a = logo.width * k, b = logo.height * k; rr(w - M - a - 20, fy + (fh - b) / 2 - 10, a + 20, b + 20, Math.min(S.r, 18), '#fff'); x.drawImage(logo, w - M - a - 10, fy + (fh - b) / 2, a, b); lx -= a + 44; }
    { const f = fit(shop.name || '', lx - M, 1, 46, 24, 800); put(f.l[0], lx, fy + (info.length ? 48 : 74), S.ink, 'right'); info.forEach((s, i) => { const g = fit(s, lx - M, 1, 27, 17, 400); put(g.l[0], lx, fy + (big ? 98 + i * 40 : 104), S.ink, 'right'); }); }
    if (d.stock) { const f = fit(L.map(l => W[l].stock).join('  ·  '), w - 2 * M, 1, 25, 16, 400); put(f.l[0], w / 2, fy - 18, S.ink); }
    const bot = fy - (d.stock ? 60 : 10);
    if (d.text) { const all = !n, f = fit(d.text, w - 2 * M - 90, all ? 14 : 3, all ? 62 : 38, 22, 600), th = tall(f) + (all ? (f.l.length - 1) * f.z * .16 : 0); if (all) { const H = bot - y; soft(40, 14, .16, () => rr(M, y, w - 2 * M, H, S.r, S.card, S.line)); let q = y + (H - th) / 2; for (const l of f.l) { put(l, w / 2, q + f.z * 1, S.cink); q += th / f.l.length; } } else y = block(f, w / 2, y, S.ink) + 14; }
    if (!n) return cv;

    // شارة الخصم أو "جديد"
    const mark = (i, cx, cy, r) => { const o = off(i), a = o ? [`-${o}%`] : d.kind === 'new' ? L.map(l => NEW[l]) : null; if (!a) return; x.save(); x.translate(cx, cy); x.rotate(-.14); star(0, 0, r, r * .86, 16); x.fillStyle = S.badge; x.fill(); if (a.length > 1) { font(r * .5); put(a[0], 0, -r * .04, S.bdg); font(r * .36, 600); put(a[1], 0, r * .46, S.bdg); } else { const f = fit(a[0], r * 1.5, 1, r * .68, 10); put(a[0], 0, f.z * .35, S.bdg); } x.restore(); };
    // لصاقة السعر: السعر القديم مشطوباً، السعر الجديد، ثم الكمية
    const tag = (i, a, b, c, e, r = Math.min(S.r, 22)) => { rr(a, b, c, e, r, S.tag, d.style === 'papier' ? null : S.line); const o = off(i) > 0, u = unit(i), t1 = o ? e * .2 : 0, t3 = u ? Math.max(e * .19, 20) : 0, pad = e * .07, mid = a + c / 2, room = e - t1 - t3 - 2 * pad, f = fit(eur(i.price), c - Math.min(48, c * .16), 1, room * .92, 18); put(f.l[0], mid, b + pad + t1 + room / 2 + f.z * .36, S.tink);
      if (o) { const g = fit(eur(i.old), c * .7, 1, t1 * .92, 15, 600), ow = x.measureText(g.l[0]).width, by = b + pad + t1 * .84; x.globalAlpha = .86; put(g.l[0], mid, by, S.tink); x.globalAlpha = 1; x.strokeStyle = S.badge === '#17140d' || S.tag === S.badge ? S.tink : S.tag === '#17140d' ? '#ff6a5e' : S.tag === '#ffffff' || S.tag === '#ffd60a' ? '#c4161c' : S.tink; x.lineWidth = Math.max(3, g.z * .11); x.beginPath(); x.moveTo(mid - ow / 2 - 7, by - g.z * .12); x.lineTo(mid + ow / 2 + 7, by - g.z * .58); x.stroke(); }
      if (u) { const g = fit(u, c - 26, 1, Math.min(t3 * .85, 34), 14, 600); put(g.l[0], mid, b + e - pad - t3 * .22, S.tink); } };
    const H = bot - y, wd = w - 2 * M;

    if (one) {
      const i = d.items[0], im = imgs[0], N = names(d, i), th = i.price ? Math.min(300, H * .33) : 0, tw = Math.min(520, wd * .52), side = rtl ? 'right' : 'left', nx = rtl ? w - M : M, tx = rtl ? M : w - M - tw;
      if (!im) { // بلا صورة: السعر هو البطل
        const A = N.map((s, m) => fit(s, wd - 90, 2, m ? 60 : 104, 30, m ? 400 : 800)), T = Math.min(430, H * .5), sum = A.reduce((s, f) => s + tall(f), 0) + (i.price ? T + 44 : 0); soft(44, 16, .18, () => rr(M, y, wd, H, S.r, S.card, S.line)); let q = y + Math.max(20, (H - sum) / 2); A.forEach((f, m) => { q = block(f, w / 2, q + (m ? 14 : 0), m ? S.soft : S.cink); }); if (i.price) tag(i, w / 2 - Math.min(wd - 100, T * 2.1) / 2, q + 44, Math.min(wd - 100, T * 2.1), T); mark(i, rtl ? M + 74 : w - M - 74, y + 66, 92); return cv;
      }
      const dark = full || d.style === 'foto', nameW = th ? wd - tw - 36 : wd, col = S.ink, col2 = S.ink;
      const A = N.map((s, m) => fit(s, nameW, 2, m ? 44 : 78, 24, m ? 400 : 800)), nh = A.reduce((s, f) => s + tall(f), 0) + (N.length > 1 ? 14 : 0), low = Math.max(nh, th * .72, 60), ph = H - low - 26, pw = wd, py = y;
      if (!full) {
        if (im.cut && (d.style === 'frisch' || d.style === 'nacht')) { const R = Math.min(ph / 2, pw / 2) - 4, cx = w / 2, cy = py + ph / 2; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fillStyle = d.style === 'nacht' ? '#ffd60a' : '#ffffff'; x.fill(); soft(36, 22, .35, () => contain(im.m, M + 20, py + ph * .06, pw - 40, ph * .9)); }
        else if (im.cut) { if (d.style === 'knall') { star(w / 2, py + ph / 2, Math.min(ph * .56, 500), Math.min(ph * .47, 420), 20); x.fillStyle = '#ffd60a'; x.fill(); } else soft(44, 16, .16, () => rr(M, py, pw, ph, S.r, S.card, S.line)); soft(34, 20, .32, () => contain(im.m, M + 50, py + ph * .05, pw - 100, ph * (d.style === 'knall' ? .92 : .84))); }
        else { const tilt = d.style === 'knall' ? -.025 : d.style === 'papier' ? .018 : 0, e = d.style === 'papier' ? 34 : 16, R = d.style === 'frisch' ? 90 : S.r; x.save(); x.translate(w / 2, py + ph / 2); x.rotate(tilt); soft(46, 18, .28, () => rr(-pw / 2 + 14, -ph / 2 + 8, pw - 28, ph - 16, R, d.style === 'nacht' ? '#ffd60a' : '#ffffff')); path(-pw / 2 + 14 + e, -ph / 2 + 8 + e, pw - 28 - 2 * e, ph - 16 - 2 * e, Math.max(0, R - e)); x.clip(); cover(im.m, -pw / 2, -ph / 2, pw, ph); x.restore(); }
      }
      let q = bot - low + (low - nh) / 2; A.forEach((f, m) => { x.globalAlpha = m ? .82 : 1; q = block(f, nx, q + (m ? 14 : 0), m ? col2 : col, side); }); x.globalAlpha = 1;
      if (th) { x.save(); const cx = tx + tw / 2, cy = bot - th / 2; x.translate(cx, cy); if (d.style === 'knall') x.rotate(-.035); soft(34, 14, .34, () => rr(-tw / 2, -th / 2, tw, th, Math.min(S.r, 24), S.tag)); tag(i, -tw / 2, -th / 2, tw, th, Math.min(S.r, 24)); if (d.style === 'regal') { x.beginPath(); x.arc(rtl ? tw / 2 - 30 : -tw / 2 + 30, -th / 2 + 30, 10, 0, 7); x.fillStyle = S.bg; x.fill(); } x.restore(); }
      mark(i, full ? (rtl ? M + 96 : w - M - 96) : rtl ? w - M - 88 : M + 88, full ? y + 80 : py + 84, 112); return cv;
    }

    const cols = n <= 2 ? 1 : n <= 6 ? 2 : 3, rows = Math.ceil(n / cols), G = 24, cw = (wd - G * (cols - 1)) / cols, ch = (H - G * (rows - 1)) / rows;
    d.items.forEach((i, k) => {
      const row = Math.floor(k / cols), inRow = Math.min(cols, n - row * cols), sx = (w - inRow * cw - (inRow - 1) * G) / 2, c = k % cols, cx = sx + (rtl ? inRow - 1 - c : c) * (cw + G), cy = y + row * (ch + G), im = imgs[k], flat = cw / ch > 1.45, P = Math.max(12, Math.min(26, ch * .06)); soft(26, 8, .13, () => rr(cx, cy, cw, ch, S.r, S.card, S.line));
      let bx = cx + P, by = cy + P, bw = cw - 2 * P, bh = ch - 2 * P, ix = bx, iy = by, iw = bw, ih = bh;
      if (im) { if (flat) { iw = Math.min(bh * 1.2, bw * .44); ix = rtl ? cx + cw - P - iw : bx; bw -= iw + P; if (!rtl) bx += iw + P; } else { ih = bh * (rows > 2 ? .38 : .42); by += ih + P * .5; bh -= ih + P * .5; }
        if (im.cut) soft(16, 8, .25, () => contain(im.m, ix, iy, iw, ih)); else { x.save(); path(ix, iy, iw, ih, Math.max(4, S.r - P)); x.clip(); cover(im.m, ix, iy, iw, ih); x.restore(); } }
      const N = names(d, i), mid = bx + bw / 2, ph = i.price ? Math.min(bh * .6, bw * .52, 250) : 0, room = bh - ph - (ph ? P * .5 : 0); let z = im && !flat ? 40 : cols > 1 ? 50 : 72, A; do { A = N.map((s, m) => fit(s, bw, room > 110 ? 2 : 1, m ? z * .62 : z, 15, m ? 400 : 800)); z -= 3; } while (A.reduce((s, f) => s + tall(f), 0) > room && z > 16); let q = by + Math.max(0, (room - A.reduce((s, f) => s + tall(f), 0)) / 2); A.forEach((f, m) => { q = block(f, mid, q + (m ? f.z * .22 : 0), m ? S.soft : S.cink); });
      if (ph) { const tw = Math.min(bw, ph * 3); tag(i, mid - tw / 2, by + bh - ph, tw, ph, Math.min(S.r, 18)); }
      const r = Math.max(36, Math.min(66, cw * .11)); mark(i, rtl ? (flat && im ? cx + cw - r * .8 : cx + r * .8) : flat && im ? cx + r * .8 : cx + cw - r * .8, cy + r * .75, r);
    });
    return cv;
  }
  // ملصق للمتجر: امسح الرمز وانضم
  async function poster(g, shop, qr) {
    await Promise.all(['400', '600', '800'].flatMap(w => [document.fonts.load(w + ' 40px Alexandria', 'ابج'), document.fonts.load(w + ' 40px Alexandria', 'abc 1')]));
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1654; c.height = 2339; x.fillStyle = '#ffd60a'; x.fillRect(0, 0, 1654, 2339); const put = (s, y, z, b) => { do { x.font = `${b} ${z}px Alexandria, sans-serif`; z -= 4; } while (x.measureText(s).width > 1420 && z > 20); x.fillStyle = '#17140d'; x.textAlign = 'center'; x.direction = AR.test(s) ? 'rtl' : 'ltr'; x.fillText(s, 827, y); };
    const l = await pic(shop.logo); if (l) { const k = Math.min(560 / l.width, 220 / l.height); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(827 - l.width * k / 2 - 24, 96, l.width * k + 48, l.height * k + 48, 24); x.fill(); x.drawImage(l, 827 - l.width * k / 2, 120, l.width * k, l.height * k); }
    put(shop.name || '', 500, 120, 800); put(/*raw*/ 'عروضنا أولاً على واتساب', 690, 104, 800); put('Unsere Angebote zuerst auf WhatsApp', 800, 66, 600);
    const q = qr(0, 'M'); q.addData(g.link, 'Byte'); q.make(); const n = q.getModuleCount(), s = Math.floor(900 / n), o = (1654 - s * n) / 2; x.fillStyle = '#fff'; x.beginPath(); x.roundRect(o - 60, 900, s * n + 120, s * n + 120, 48); x.fill(); x.fillStyle = '#17140d'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(o + k * s, 960 + r * s, s, s);
    put(/*raw*/ 'امسح الرمز بكاميرا هاتفك وانضم', 2090, 70, 800); put('Code scannen und beitreten', 2180, 56, 600); put(/*raw*/ 'المشاركة اختيارية، ويمكنك المغادرة في أي وقت · Teilnahme freiwillig, Austritt jederzeit', 2270, 34, 400); return c;
  }
  root.Offers = { draw, text, poster, ST: Object.keys(ST), off, unit, num, titles, pic, cut };
})(window);
