// قراءة الفواتير على الجهاز نفسه: فاتورة إلكترونية (XML)، PDF، أو صورة.
(function (root) {
  const AMT = /-?\d{1,3}(?:[. ]\d{3})+,\d{2}(?!\d)|-?\d+,\d{2}(?!\d)|-?\d+\.\d{2}(?![\d.])/g;
  const cents = s => {
    s = s.replace(/ /g, '');
    s = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s;
    return Math.round(parseFloat(s) * 100);
  };
  const amounts = l => (l.replace(/\d+(?:[.,]\d+)?\s*%/g, ' ').replace(/\b\d{1,2}\.\d{1,2}\.\d{2,4}\b/g, ' ').match(AMT) || []).map(cents);
  const near = (a, b, t = 2) => Math.abs(a - b) <= t;
  const mkDate = (d, m, y) => {
    if (y.length === 2) y = '20' + y;
    if (+m < 1 || +m > 12 || +d < 1 || +d > 31) return '';
    return y + '-' + m.padStart(2, '0') + '-' + d.padStart(2, '0');
  };

  // كلمات واضحة فقط. ما لا يُعرف يُقترح كفاتورة شراء ويراجعه المستخدم
  const COST = /*raw*/ [['كهرباء وماء', /stadtwerke|strom(rechnung|lieferung|verbrauch)|\bkwh\b|vattenfall|abwasser|trinkwasser|gasrechnung/i], ['هاتف وإنترنت', /telekom|vodafone|telef[oó]nica|\b1&1\b|mobilfunk|internetanschluss|festnetz/i], ['تأمين', /versicherungsbeitrag|versicherungs(-| )?ag|beitragsrechnung|haftpflicht/i], ['محاسب ضريبي', /steuerberat/i], ['إيجار', /\b(kalt|warm)?miete\b|nebenkostenabrechnung|pachtzins/i], ['سيارة ونقل', /parkhaus|hochgarage|tiefgarage|parkgarage|parkticket|parkschein|parkgeb[uü]hr|parkentgelt|\baral\b|\besso\b|tankstelle|\bsuper e(5|10)\b|\bdiesel\b/i], ['صيانة وتنظيف', /reparatur|wartung|gebäudereinigung|schornsteinfeger/i], ['إعلانات', /werbeanzeige|google ads|meta platforms|druckerei/i], ['أكياس وتغليف', /tragetaschen|verpackungsmaterial|knotenbeutel/i]];
  function parseText(text) {
    const lines = text.split(/\n/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const r = { who: '', no: '', date: '', g: { 7: 0, 19: 0, 0: 0 }, total: 0, sure: false };
    r.who = (lines.slice(0, 15).find(l => /\b(GmbH|KG|OHG|e\.? ?K\.?|UG|AG|GbR|mbH|Inh\.)(?![a-zäöü])/.test(l)) || lines.find(l => /[A-Za-zÄÖÜäöü]{3}/.test(l)) || '')
      .split(/ [·|•] |, /)[0].slice(0, 60);
    const D = /(\d{1,2})\. ?(\d{1,2})\. ?(\d{4}|\d{2})(?!\d)/;
    const dl = lines.find(l => /(rechnungs|beleg)[- ]?datum/i.test(l) && D.test(l)) || lines.find(l => /datum/i.test(l) && !/liefer|fällig/i.test(l) && D.test(l)) || lines.find(l => D.test(l));
    if (dl) {
      const at = dl.search(/datum/i), m = (at >= 0 && dl.slice(at).match(D)) || dl.match(D);
      r.date = mkDate(m[1], m[2], m[3]);
    }
    for (const l of lines) {
      const m = l.match(/(?:rechnungs?|beleg|re)[-. ]*(?:nummer|nr)\.?\s*[:#]?\s*([A-Z0-9][A-Z0-9\-\/]*\d[A-Z0-9\-\/]*)/i);
      if (m) { r.no = m[1]; break; }
    }
    // تقرير الصندوق اليومي
    if (!r.no) for (const l of lines) { const m = l.match(/\bz[- ]?(?:bon|bericht|abschlag|abschluss|nr|nummer)?[-. ]*(?:nr|nummer)?\.?\s*[:#]?\s*(\d{1,8})\b/i); if (m) { r.no = 'Z-' + m[1]; break; } }
    if (!r.no) for (const l of lines) { const m = l.match(/\bfinanzbericht\s*:\s*(\d{1,8})\b/i); if (m) { r.no = 'Z-' + m[1]; break; } }
    // المجموع: أقوى كلمة بتربح، وآخر مبلغ بالسطر
    for (const re of [/zu zahlen|zahlbetrag|gesamtbetrag|rechnungsbetrag|endbetrag|bruttobetrag|gesamt ?brutto/i, /\b(gesamt|total|brutto)\b/i, /\bsumme\b/i]) {
      const c = lines.filter(l => re.test(l) && !/netto|zwischen/i.test(l)).map(amounts).filter(a => a.length).map(a => a[a.length - 1]);
      if (c.length) { r.total = Math.max(...c); break; }
    }
    // لكل نسبة: صافي + ضريبة بينطبقوا على بعض. منجرّب السطر لحالو، بعدها كل أسطر الضريبة
    for (const k of [7, 19]) {
      const rx = new RegExp('(^|[^\\d.,])' + k + '(?:[.,]0+)? ?%');
      const own = lines.filter(l => rx.test(l));
      let best = 0;
      for (const l of own) {
        const a = amounts(l);
        for (const n of a) for (const t of a) if (n > t && t > 0) {
          if (near(t, n * k / 100)) best = Math.max(best, n + t);
          else if (near(t, n * k / (100 + k)) && /brutto|enth|inkl|mwst|ust/i.test(l)) best = Math.max(best, n);
        }
      }
      if (!best) for (const l of own) if (/mwst|ust|steuer/i.test(l)) {
        const a = amounts(l); if (!a.length) continue;
        const t = a[a.length - 1], nets = lines.flatMap(amounts).filter(n => n > t && near(t, n * k / 100));
        if (nets.length) best = Math.max(best, nets[0] + t);
        else if (r.total && near(t, r.total * k / (100 + k))) best = r.total;
      }
      r.g[k] = best;
    }
    const s = r.g[7] + r.g[19], printed = r.total;
    if (!s && r.total) {
      const has = k => lines.some(l => new RegExp('(^|[^\\d.,])' + k + '(?:[.,]0+)? ?%').test(l));
      if (has(7) !== has(19)) r.g[has(7) ? 7 : 19] = r.total;
      else r.g[0] = r.total;
    } else {
      if (!r.total) r.total = s;
      else if (r.total - s > 5) r.g[0] = r.total - s; // جزء بلا ضريبة
      r.sure = s > 0 && r.total - s >= -5 && r.g[0] === 0;
    }
    // جدول «Steuersätze für jede Zahlart»: طريقة الدفع مع نسبة الضريبة، ثم الصافي والضريبة والإجمالي
    const sp = {};
    for (const l of lines) {
      const m = l.match(/^\W*(bar(?:geld|zahlung)?|ec|(?:ec|karten?|giro|girocard|kredit)[- ]?(?:karten?)?[- ]?(?:zahlung|umsatz)?)\s+(\d{1,2})(?:[.,]\d{1,2})? ?%/i); if (!m || !['0', '7', '19'].includes(m[2])) continue;
      const a = amounts(l), k = (/^bar/i.test(m[1]) ? 'b' : 'c') + m[2]; if (a.length < 3 || k in sp || !near(a[0] + a[1], a[2]) || !near(a[1], a[0] * m[2] / 100, 3 + a[0] * .0005)) continue; sp[k] = a[2];
    }
    if (Object.keys(sp).length) {
      const p = { b7: 0, b19: 0, b0: 0, c7: 0, c19: 0, c0: 0, ...sp }, all = Object.values(p).reduce((a, b) => a + b, 0);
      r.sure = !printed || near(printed, all); Object.assign(r, { split: p, total: all, g: { 7: p.b7 + p.c7, 19: p.b19 + p.c19, 0: p.b0 + p.c0 }, card: p.c7 + p.c19 + p.c0 });
    }
    // تقرير الصندوق عن شهر كامل: تاريخه آخر الشهر، ورقمه موحّد فيُكتشف التكرار
    const mo = month(text);
    if (mo && /finanzbericht|kassenbericht|monatsabschluss|monatsbericht/i.test(text)) {
      r.date = mo.end; r.no = 'KASSE-' + mo.ym; const ec = lines.find(l => /^(ec|karte|girocard)[- ]?(zahlung|umsatz)?\b/i.test(l) && amounts(l).length); if (ec && !r.split) r.card = amounts(ec).at(-1);
    }
    // نوع الملف، للرفع الكامل
    const has = re => lines.some(l => re.test(l));
    if (has(/\bz[- ]?(bon|bericht|abschlag|abschluss)|kassenbericht|tagesabschluss|tagesbericht|finanzbericht/i) || r.split) r.kind = 'sale';
    else if (has(/mietvertrag|arbeitsvertrag|versicherungsschein|vertragsbestätigung|kündigung|bescheid\b|vollmacht/i) && !has(/rechnungs?[- ]?(nummer|nr)|rechnungsbetrag/i)) r.kind = 'doc';
    else for (const [c, re] of COST) if (has(re)) { r.kind = 'expense'; r.cat = c; break; }
    return r;
  }

  // فترة التقرير إن كانت شهراً كاملاً
  function month(text) {
    const m = text.match(/\b01\.(\d\d)\.(\d{4})\b[^\n]{0,12}[-–][^\n\d]{0,4}(\d\d)\.\1\.\2\b/); if (!m) return null;
    const n = new Date(+m[2], +m[1], 0).getDate(); return +m[3] === n ? { ym: `${m[2]}-${m[1]}`, end: `${m[2]}-${m[1]}-${m[3]}`, n } : null;
  }
  // النقد لكل يوم من دفتر الصندوق في التقرير الشهري: سطر واحد لكل يوم، والأيام المغلقة صفر. لا يُقبل إلا إذا طابق العدد أيام الشهر والمجموع مجموع النقد
  function tillDays(text) {
    const mo = month(text); if (!mo) return null;
    const lines = text.split(/\n/).map(l => l.replace(/\s+/g, ' ').trim()), l = [], AM = '(\\d{1,3}(?:[ .]\\d{3})*,\\d{2})', eu = s => Math.round(parseFloat(s.replace(/[ .]/g, '').replace(',', '.')) * 100); let bar = null;
    for (const x of lines) { const m = x.match(new RegExp('^(\\d+) Gesamtumsätze Bar ' + AM)); if (m) l.push([+m[1], eu(m[2])]); else if (bar == null) { const b = x.match(new RegExp('^Bar ' + AM)); if (b) bar = eu(b[1]); } }
    const v = l.sort((a, b) => a[0] - b[0]).map(x => x[1]); return v.length === mo.n && bar === v.reduce((s, x) => s + x, 0) ? { ym: mo.ym, days: v } : null;
  }

  function parseXml(xml) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const all = (n, p = doc) => [...p.getElementsByTagNameNS('*', n)];
    const txt = (n, p) => (all(n, p)[0]?.textContent || '').trim();
    const r = { who: '', no: '', date: '', g: { 7: 0, 19: 0, 0: 0 }, total: 0, sure: true, exact: true };
    const num = s => Math.round(parseFloat(s || 0) * 100);
    let odd = false;
    const add = (rate, v) => { const k = +rate; if (k === 7 || k === 19) r.g[k] += v; else { r.g[0] += v; if (k) odd = true; } };
    if (all('CrossIndustryInvoice').length) {
      const head = all('ExchangedDocument')[0], seller = all('SellerTradeParty')[0], sett = all('ApplicableHeaderTradeSettlement')[0];
      r.no = txt('ID', head);
      const d = txt('DateTimeString', head); if (/^\d{8}$/.test(d)) r.date = d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6);
      r.who = txt('Name', seller);
      for (const t of all('ApplicableTradeTax', sett)) if (t.parentNode === sett) add(txt('RateApplicablePercent', t), num(txt('BasisAmount', t)) + num(txt('CalculatedAmount', t)));
      r.total = num(txt('GrandTotalAmount', sett));
    } else if (all('TaxSubtotal').length) {
      const root = doc.documentElement, kid = n => [...root.children].find(c => c.localName === n);
      r.no = kid('ID')?.textContent.trim() || ''; r.date = kid('IssueDate')?.textContent.trim() || '';
      const s = kid('AccountingSupplierParty'); r.who = txt('RegistrationName', s) || txt('Name', s);
      for (const t of all('TaxSubtotal')) add(txt('Percent', t), num(txt('TaxableAmount', t)) + num(txt('TaxAmount', t)));
      r.total = num(txt('TaxInclusiveAmount', kid('LegalMonetaryTotal')));
    } else return null;
    r.sure = !odd && near(r.g[7] + r.g[19] + r.g[0], r.total, 2);
    return r;
  }

  if (typeof window === 'undefined') { module.exports = { parseText, tillDays }; return; }

  const here = f => new URL('ocr/' + f, document.baseURI).href;
  const script = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = here(f); s.onload = ok; s.onerror = () => no(new Error('load ' + f)); document.head.append(s); });
  let worker;
  let tell = () => {};
  function ocr() {
    return worker ||= (async () => {
      await Promise.all([script('tesseract.min.js'), script('deu.js')]);
      const data = Uint8Array.from(atob(self.DEU), c => c.charCodeAt(0));
      return Tesseract.createWorker([{ code: 'deu', data }], 1, {
        workerPath: here('worker.min.js'), corePath: here('core.js'), workerBlobURL: false, cacheMethod: 'none',
        logger: m => { if (m.status === 'recognizing text') tell(Math.round(m.progress * 100)); }
      });
    })().catch(e => { worker = null; throw e; });
  }
  async function readImage(src) { const w = await ocr(); return (await w.recognize(src)).data.text; }

  // صورة الموبايل كبيرة: منصغّرها ومنصحح اتجاهها قبل القراءة
  async function shrink(file) {
    const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 2400 / Math.max(b.width, b.height));
    const c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k;
    c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return c;
  }
  async function pdfText(doc, n) {
    let text = '';
    for (let i = 1; i <= n; i++) {
      const rows = [];
      for (const it of (await (await doc.getPage(i)).getTextContent()).items) {
        if (!it.str || !it.str.trim()) continue;
        const y = it.transform[5], row = rows.find(q => Math.abs(q.y - y) < 3);
        (row || rows[rows.push({ y, t: [] }) - 1]).t.push([it.transform[4], it.str]);
      }
      text += rows.sort((a, b) => b.y - a.y).map(q => q.t.sort((a, b) => a[0] - b[0]).map(t => t[1]).join(' ')).join('\n') + '\n';
    }
    return text;
  }
  async function till(file) {
    const pdf = await import(here('pdf.js')); pdf.GlobalWorkerOptions.workerSrc = here('pdf.worker.js');
    const doc = await pdf.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
    try { return tillDays(await pdfText(doc, Math.min(doc.numPages, 30))); } finally { doc.destroy(); }
  }
  async function readPdf(file) {
    const pdf = await import(here('pdf.js'));
    pdf.GlobalWorkerOptions.workerSrc = here('pdf.worker.js');
    const doc = await pdf.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
    const att = await doc.getAttachments();
    for (const a of Object.values(att || {})) if (/\.xml$/i.test(a.filename)) {
      const r = parseXml(new TextDecoder().decode(a.content)); if (r) return r;
    }
    const n = Math.min(doc.numPages, 8); let text = await pdfText(doc, n);
    if (text.replace(/\s/g, '').length < 40) { // PDF ممسوح بالسكانر: صورة بلا نص
      text = '';
      for (let i = 1; i <= Math.min(n, 3); i++) {
        const page = await doc.getPage(i), v = page.getViewport({ scale: 2.4 }), c = document.createElement('canvas');
        c.width = v.width; c.height = v.height;
        await page.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
        text += await readImage(c) + '\n';
      }
    }
    return parseText(text);
  }
  // صفحات PDF للعرض بجانب بياناته
  async function pages(file, max) {
    const pdf = await import(here('pdf.js')); pdf.GlobalWorkerOptions.workerSrc = here('pdf.worker.js');
    const doc = await pdf.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise, out = [];
    for (let i = 1; i <= Math.min(max, doc.numPages); i++) { const p = await doc.getPage(i), w = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: 1400 / w.width }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; await p.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; out.push(c); }
    doc.destroy(); return out;
  }
  async function read(file, onProgress) {
    tell = onProgress || (() => {});
    const n = (file.name || '').toLowerCase();
    if (n.endsWith('.xml') || /xml/.test(file.type)) { const r = parseXml(await file.text()); if (!r) throw new Error('xml'); return r; }
    if (n.endsWith('.pdf') || file.type === 'application/pdf') return readPdf(file);
    return parseText(await readImage(await shrink(file)));
  }
  root.Reader = { till, read, pages, parseText, parseXml };
})(typeof window === 'undefined' ? null : window);
