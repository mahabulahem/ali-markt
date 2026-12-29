// ملف المحاسب الضريبي: أسماء الملفات، ومجلد ZIP، وجدول Excel. كله يُنشأ على الجهاز نفسه.
(function (root) {
  const C = root.Calc || require('./calc.js').Calc, enc = s => new TextEncoder().encode(s);
  const G = { purchase: ['1_Einkaufsrechnungen', 'Einkauf'], sale: ['2_Kassenberichte_und_Verkaufsrechnungen', 'Kasse-Verkauf'], expense: ['3_Ausgabenrechnungen', 'Ausgabe'] };
  // أسماء الملفات تبقى بالألمانية دائماً لأن المحاسب يقرؤها
  const CAT = /*raw*/ { 'إيجار': 'Miete', 'رواتب': 'Löhne', 'كهرباء وماء': 'Strom-Wasser', 'هاتف وإنترنت': 'Telefon-Internet', 'تأمين': 'Versicherung', 'محاسب ضريبي': 'Steuerberater', 'صيانة وتنظيف': 'Wartung-Reinigung', 'أكياس وتغليف': 'Verpackung', 'سيارة ونقل': 'Fahrzeug-Transport', 'إعلانات': 'Werbung', 'أخرى': 'Sonstiges' };
  const clean = (s, n) => String(s || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N}.\- ]+/gu, ' ').trim().replace(/\s+/g, '-').replace(/-{2,}/g, '-').slice(0, n).replace(/^[.\-]+|[.\-]+$/g, '');
  const eur = c => (c / 100).toFixed(2).replace('.', ',') + '-EUR';
  const fileName = f => f.grp === 'doc' ? [f.date, clean(f.no, 60) || 'Dokument', clean(f.who, 40)].filter(Boolean).join('_') + '.' + f.ext : [f.date, G[f.grp][1], f.grp === 'expense' && f.cat ? clean(CAT[f.cat] || f.cat, 30) : '', clean(f.who, 40), clean(f.no, 40), f.amount ? eur(f.amount) : ''].filter(Boolean).join('_') + '.' + f.ext;
  function names(files) { // لا يتكرر اسم داخل المجموعة الواحدة
    const seen = new Set(), r = new Map();
    for (const f of files) { const n = fileName(f), at = n.lastIndexOf('.'); let x = n; for (let i = 2; seen.has(f.grp + x.toLowerCase()); i++) x = `${n.slice(0, at)}_${i}${n.slice(at)}`; seen.add(f.grp + x.toLowerCase()); r.set(f.id, x); }
    return r;
  }
  const T = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n; });
  const crc = d => { let c = -1; for (let i = 0; i < d.length; i++) c = T[(c ^ d[i]) & 255] ^ c >>> 8; return (c ^ -1) >>> 0; };
  function zip(files) {
    const now = new Date(), tm = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, dt = now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate();
    const parts = [], dir = []; let at = 0, dl = 0;
    for (const f of files) {
      const n = enc(f.name), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46)), sum = crc(f.data);
      const common = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 6, tm, true); v.setUint16(o + 8, dt, true); v.setUint32(o + 10, sum, true); v.setUint32(o + 14, f.data.length, true); v.setUint32(o + 18, f.data.length, true); v.setUint16(o + 22, n.length, true); };
      h.setUint32(0, 0x04034b50, true); common(h, 4);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); common(c, 6); c.setUint32(42, at, true);
      parts.push(h.buffer, n, f.data); dir.push(c.buffer, n); at += 30 + n.length + f.data.length; dl += 46 + n.length;
    }
    const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, dl, true); e.setUint32(16, at, true);
    return new Blob([...parts, ...dir, e.buffer], { type: 'application/zip' });
  }
  const xe = s => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const col = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
  const serial = d => { const [y, m, x] = d.split('-').map(Number); return Date.UTC(y, m - 1, x) / 864e5 + 25569; };
  // الخلية: نص، أو {h} عنوان، أو {c} مبلغ بالسنت، أو {d} تاريخ، أو {c, b} مبلغ بخط عريض، أو {n} عدد
  function cell(v, r, i) {
    const a = `r="${col(i)}${r}"`; if (v == null || v === '') return '';
    if (typeof v === 'string') return `<c ${a} t="inlineStr"><is><t xml:space="preserve">${xe(v)}</t></is></c>`;
    if ('h' in v) return `<c ${a} s="1" t="inlineStr"><is><t xml:space="preserve">${xe(v.h)}</t></is></c>`;
    if ('d' in v) return `<c ${a} s="3"><v>${serial(v.d)}</v></c>`;
    if ('n' in v) return `<c ${a}><v>${v.n}</v></c>`;
    return `<c ${a} s="${v.b ? 4 : 2}"><v>${(v.c / 100).toFixed(2)}</v></c>`;
  }
  function xlsx(sheets) {
    const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006/';
    const f = {
      '[Content_Types].xml': `<Types xmlns="${P}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
      '_rels/.rels': `<Relationships xmlns="${P}relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
      'xl/workbook.xml': `<workbook xmlns="${M}" xmlns:r="${R}"><sheets>${sheets.map((s, i) => `<sheet name="${xe(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
      'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${P}relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`,
      'xl/styles.xml': `<styleSheet xmlns="${M}"><numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.00\\ &quot;€&quot;"/><numFmt numFmtId="165" formatCode="dd\\.mm\\.yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFE566"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs></styleSheet>`
    };
    sheets.forEach((s, i) => { f[`xl/worksheets/sheet${i + 1}.xml`] = `<worksheet xmlns="${M}">${s.freeze ? `<sheetViews><sheetView workbookViewId="0"${i ? '' : ' tabSelected="1"'}><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` : ''}<cols>${s.widths.map((w, k) => `<col min="${k + 1}" max="${k + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${s.rows.map((r, k) => `<row r="${k + 1}">${r.map((v, n) => cell(v, k + 1, n)).join('')}</row>`).join('')}</sheetData>${s.filter ? `<autoFilter ref="${s.filter}"/>` : ''}</worksheet>`; });
    return zip(Object.entries(f).map(([name, x]) => ({ name, data: enc(X + x) })));
  }
  // الصندوق والبنك مع الرصيد بعد كل حركة
  const MOVE = { set: 'Anfangs-/Ist-Bestand', out: 'Privatentnahme', in: 'Privateinlage', move: 'Geldtransit', tax: 'Umsatzsteuerzahlung' }, ACC = { cash: 'Kasse', bank: 'Bank' };
  function cash(p, b) {
    const c = v => ({ c: v }), l = C.money(p, b), out = [];
    for (const acc of ['cash', 'bank']) { let bal = 0; const days = [...new Set([...l.filter(x => x.acc === acc).map(x => x.at), ...p.cash.filter(m => m.kind === 'set' && m.acc === acc && m.date <= b).map(m => m.date)])].sort(), first = p.cash.filter(m => m.kind === 'set' && m.acc === acc).map(m => m.date).sort()[0];
      for (const d of days) { if (first && d < first) continue; const s = p.cash.find(m => m.kind === 'set' && m.acc === acc && m.date === d); if (s) { bal = s.amount; out.push([{ d }, ACC[acc], MOVE.set, s.note, '', c(bal)]); }
        for (const x of l.filter(x => x.acc === acc && x.at === d)) { bal += x.amount; out.push([{ d }, ACC[acc], x.m ? MOVE[x.m.kind] : x.inv ? 'Rechnung ' + x.inv.no : ART[x.e.kind], x.m ? x.m.note : x.inv ? x.inv.who : x.e.who || x.e.no, c(x.amount), c(bal)]); } } }
    return { name: 'Kasse und Bank', freeze: 1, filter: `A1:F${Math.max(out.length + 1, 2)}`, widths: [12, 10, 24, 34, 14, 14], rows: [['Datum', 'Konto', 'Vorgang', 'Text', 'Betrag', 'Bestand'].map(x => ({ h: x })), ...out] };
  }
  const ART = { sale: 'Einnahme', purchase: 'Wareneinkauf', expense: 'Ausgabe' };
  // جدول الفترة: ملخص، كل الحركات، وقائمة الملفات
  function book(p, a, b, title, files, nm, more = []) {
    const h = l => l.map(x => ({ h: x })), de = s => s.split('-').reverse().join('.'), c = v => ({ c: v });
    const es = p.entries.filter(e => e.date >= a && e.date <= b).sort((x, y) => x.date.localeCompare(y.date)), v = C.vat(p, a, b);
    const of = {}; files.forEach(f => f.entry && (of[f.entry] ||= []).push(nm.get(f.id)));
    const sum = k => { const l = es.filter(e => e.kind === k), s = f => C.sum(l, f); return [ART[k], { n: l.length }, c(s(e => e.g[7])), c(s(e => e.g[19])), c(s(e => e.g[0])), c(s(C.gross)), c(s(C.tax)), c(s(C.net))]; };
    const cols = [e => e.g[7], e => e.g[19], e => e.g[0], C.gross, e => C.vatOf(e.g[7], 7), e => C.vatOf(e.g[19], 19), C.net], last = es.length + 1;
    const rows = es.map(e => [{ d: e.date }, ART[e.kind] + (e.rule ? ' (monatlich fest)' : ''), e.who, e.no, e.cat ? CAT[e.cat] || e.cat : '', ...cols.map(f => c(f(e))), e.card ? c(e.card) : '', e.kind === 'sale' ? '' : e.pay === 'bank' ? 'Bank' : 'bar', (of[e.id] || []).join(', ')]);
    return xlsx([
      { name: 'Übersicht', widths: [30, 10, 15, 15, 15, 15, 15, 15], rows: [[{ h: 'Betrieb' }, p.name], [{ h: 'Zeitraum' }, `${title} (${de(a)} bis ${de(b)})`], [{ h: 'Erstellt am' }, { d: C.iso(new Date()) }], [], h(['', 'Anzahl', 'Brutto 7 %', 'Brutto 19 %', 'Brutto 0 %', 'Brutto gesamt', 'MwSt', 'Netto']), sum('sale'), sum('purchase'), sum('expense'), [], [{ h: 'Umsatzsteuer aus Einnahmen' }, '', c(v.out7 + v.out19)], [{ h: 'Vorsteuer aus Rechnungen' }, '', c(v.in7 + v.in19)], [{ h: 'Differenz' }, '', { c: v.due, b: 1 }], [], ['Aus den erfassten Buchungen berechnet, ohne Gewähr. Lagerbestände sind nicht enthalten.']] },
      { name: 'Buchungen', freeze: 1, filter: `A1:O${Math.max(last, 2)}`, widths: [12, 26, 30, 18, 20, 13, 13, 13, 14, 12, 12, 14, 13, 10, 60], rows: [h(['Datum', 'Art', 'Lieferant/Empfänger', 'Belegnummer', 'Kategorie', 'Brutto 7 %', 'Brutto 19 %', 'Brutto 0 %', 'Brutto gesamt', 'MwSt 7 %', 'MwSt 19 %', 'Netto', 'davon Karte', 'Zahlung', 'Beleg-Datei']), ...rows] },
      { name: 'Belege', freeze: 1, widths: [40, 12, 30, 18, 14, 70, 14], rows: [h(['Ordner', 'Datum', 'Lieferant/Empfänger', 'Belegnummer', 'Betrag', 'Dateiname', 'Gebucht']), ...files.map(f => [G[f.grp][0], { d: f.date }, f.who, f.no, f.amount ? c(f.amount) : '', nm.get(f.id), f.entry && p.entries.some(e => e.id === f.entry) ? 'ja' : 'nein'])] },
      ...(p.cash?.length ? [cash(p, b)] : []), ...more
    ]);
  }
  // كل ما في المشروع: الأرقام، والفواتير، والزبائن، والمواد، وحركات التوأم
  function all(p, a, b, files, nm) {
    const h = l => l.map(x => ({ h: x })), c = v => ({ c: v || 0 }), v = p.inv || {}, KI = { invoice: 'Rechnung', offer: 'Angebot', cancel: 'Storno' };
    const sheet = (name, head, rows, widths) => rows.length ? [{ name, freeze: 1, widths, rows: [h(head), ...rows] }] : [];
    return book(p, a, b, 'Gesamt', files, nm, [
      ...sheet('Rechnungen', ['Nummer', 'Art', 'Datum', 'Fällig', 'Kunde', 'Brutto 7 %', 'Brutto 19 %', 'Brutto 0 %', 'Bezahlt am'], (v.invoices || []).filter(i => i.no).map(i => [i.no, KI[i.kind] || i.kind, { d: i.date }, i.due ? { d: i.due } : '', i.who, c(i.g7), c(i.g19), c(i.g0), i.paid_at ? { d: i.paid_at.slice(0, 10) } : '']), [16, 12, 12, 12, 30, 13, 13, 13, 12]),
      ...sheet('Kunden', ['Nummer', 'Name', 'Straße', 'PLZ', 'Ort', 'E-Mail', 'Telefon'], (v.customers || []).map(k => [String(k.no ?? ''), k.name, ...['street', 'zip', 'city', 'email', 'phone'].map(x => k.data?.[x] || '')]), [10, 30, 28, 10, 20, 28, 18]),
      ...sheet('Artikel', ['Name', 'Einheit', 'Bestand'], (v.articles || []).map(x => [x.name, x.data?.unit || '', { n: (x.qty || 0) / 1000 }]), [34, 12, 12]),
      ...sheet('Zwillingskonto', ['Datum', 'Art', 'Name', 'Kategorie', 'Betrag'], (p.extras || []).map(x => [{ d: x.date }, x.dir === 'in' ? 'Einnahme' : 'Ausgabe', x.who, CAT[x.cat] || x.cat, c(x.amount)]), [12, 12, 30, 24, 14]),
      ...sheet('Lagerbestand', ['Monat', 'Wert'], Object.entries(p.stock || {}).sort().map(([m, x]) => [m, c(x)]), [12, 14])
    ]);
  }
  root.Export = { all, G, fileName, names, zip, xlsx, book, clean };
})(typeof window === 'undefined' ? module.exports : window);
