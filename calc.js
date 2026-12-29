// كل المبالغ بالسنت (أعداد صحيحة)، والتواريخ نص بشكل YYYY-MM-DD حسب توقيت الجهاز.
(function (root) {
  const AFA = 'إهلاك', REFUND = /USt|Umsatzsteuer|ضريبة/i; // فئة الإهلاك، وملاحظة الإيداع التي تعني استرداد ضريبة من مصلحة الضرائب
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
  const dim = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
  const addMonths = (ym, n) => { const [y, m] = ym.split('-').map(Number); return iso(new Date(y, m - 1 + n, 1)).slice(0, 7); };
  const vatOf = (gross, rate) => Math.round(gross * rate / (100 + rate));
  const gross = e => e.g[7] + e.g[19] + e.g[0];
  const tax = e => vatOf(e.g[7], 7) + vatOf(e.g[19], 19);
  const net = e => gross(e) - tax(e);
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);

  function range(unit, d) {
    const y = d.slice(0, 4), ym = d.slice(0, 7);
    if (unit === 'day') return [d, d];
    if (unit === 'month') return [ym + '-01', ym + '-' + pad(dim(ym))];
    if (unit === 'quarter') {
      const a = Math.floor((+d.slice(5, 7) - 1) / 3) * 3 + 1, z = y + '-' + pad(a + 2);
      return [y + '-' + pad(a) + '-01', z + '-' + pad(dim(z))];
    }
    return [y + '-01-01', y + '-12-31'];
  }
  function shift(unit, d, n) {
    if (unit === 'day') return addDays(d, n);
    return addMonths(d.slice(0, 7), n * { month: 1, quarter: 3, year: 12 }[unit]) + '-01';
  }
  const months = (a, b) => { const r = []; for (let m = a.slice(0, 7); m <= b.slice(0, 7); m = addMonths(m, 1)) r.push(m); return r; };
  const pick = (p, kind, a, b) => p.entries.filter(e => e.kind === kind && e.date >= a && e.date <= b);

  // كلفة البضاعة المباعة لشهر فيه جرد ببدايتو ونهايتو
  function counted(p, ym) {
    const o = p.stock[addMonths(ym, -1)], c = p.stock[ym];
    if (o == null || c == null) return null;
    const [a, b] = range('month', ym + '-01');
    return { cost: o + sum(pick(p, 'purchase', a, b), net) - c, sales: sum(pick(p, 'sale', a, b), net) };
  }
  // نسبة الكلفة المقدّرة: من آخر الأشهر المجرودة، وإلا من كل المشتريات على كل المبيعات
  function avgRatio(p) {
    const cs = Object.keys(p.stock).sort().map(m => counted(p, m)).filter(c => c && c.sales > 0).slice(-6);
    if (cs.length) return sum(cs, c => c.cost) / sum(cs, c => c.sales);
    const s = sum(p.entries.filter(e => e.kind === 'sale'), net);
    return s > 0 ? sum(p.entries.filter(e => e.kind === 'purchase'), net) / s : 0;
  }

  function profit(p, a, b, today) {
    if (today && b > today) b = today;
    const r = { sales: 0, goods: 0, costs: 0, profit: 0, est: false, any: false };
    if (b < a) return r;
    const avg = avgRatio(p), none = !avg && !Object.keys(p.stock).length && !p.entries.some(e => e.kind === 'sale'); // لا مبيعات بعد: المشتريات نفسها هي الكلفة
    for (const ym of months(a, b)) {
      const [ma, mb] = range('month', ym + '-01'), x = a > ma ? a : ma, y = b < mb ? b : mb;
      const s = sum(pick(p, 'sale', x, y), net), c = counted(p, ym), n = dim(ym);
      r.sales += s;
      if (c && x === ma && y === mb) r.goods += c.cost;
      else if (c && c.sales > 0) r.goods += Math.round(s * c.cost / c.sales);
      else if (none || !Object.keys(p.stock).length) r.goods += sum(pick(p, 'purchase', x, y), net); // بلا جرد: المشتريات الفعلية مثل حساب الدخل والمصروف (EÜR)
      else { r.goods += Math.round(s * avg); if (s) r.est = true; }
      for (const e of pick(p, 'expense', ma, mb)) {
        if (!e.fixed) { if (e.date >= x && e.date <= y) r.costs += net(e); continue; }
        // المصروف الشهري الثابت بيتوزّع على أيام الشهر
        const v = net(e);
        r.costs += Math.round(v * +y.slice(8) / n) - Math.round(v * (+x.slice(8) - 1) / n);
      }
    }
    r.any = p.entries.some(e => e.date >= a && e.date <= b) || r.costs !== 0;
    r.profit = r.sales - r.goods - r.costs;
    return r;
  }

  // النتيجة على طريقة حساب الدخل والمصروف (EÜR) كما في Lexware: ضريبة المبيعات المقبوضة واسترداد الضريبة دخل، وضريبة المشتريات وما دُفع للضرائب مصروف
  function euer(p, a, b, today) {
    if (today && b > today) b = today;
    const r = profit(p, a, b, today), v = vat(p, a, b), m = (p.cash || []).filter(x => x.date >= a && x.date <= b);
    return r.profit + v.due - sum(m.filter(x => x.kind === 'tax'), x => x.amount) + sum(m.filter(x => x.kind === 'in' && REFUND.test(x.note || '')), x => x.amount);
  }
  function vat(p, a, b) {
    const s = pick(p, 'sale', a, b), i = p.entries.filter(e => e.kind !== 'sale' && e.date >= a && e.date <= b);
    const g = (l, k) => sum(l, e => e.g[k]), t = (l, k) => sum(l, e => vatOf(e.g[k], k));
    const r = { out7: t(s, 7), out19: t(s, 19), in7: t(i, 7), in19: t(i, 19) };
    r.base7 = g(s, 7) - r.out7; r.base19 = g(s, 19) - r.out19;
    r.due = r.out7 + r.out19 - r.in7 - r.in19;
    return r;
  }
  // آخر موعد: اليوم العاشر من الشهر التالي للربع، وينتقل إلى الاثنين إذا وافق السبت أو الأحد (دون العطل الرسمية)
  function dueDate(end) {
    const d = day(addMonths(end.slice(0, 7), 1) + '-10');
    while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
    return iso(d);
  }
  // يحوّل كل مبلغ شهري ثابت إلى حركة في كل شهر من بدايته حتى الشهر الحالي
  function expand(rules, today) {
    const r = [], now = today.slice(0, 7);
    for (const m of rules) for (let ym = m.from; ym <= now && (!m.to || ym <= m.to); ym = addMonths(ym, 1))
      r.push({ id: 'm:' + m.id + ':' + ym, rule: m.id, kind: 'expense', dir: m.dir, date: ym + '-' + pad(Math.min(m.day, dim(ym))), who: m.who, no: '', cat: m.cat, note: '', fixed: true, card: 0, pay: m.pay || 'bank', g: m.g });
    return r;
  }
  // الحساب التوأم: الداخل والخارج بأرقام إجمالية. x = الحركات الإضافية بعد إدراج الشهرية منها
  function flow(p, x, a, b, today) {
    if (b > today) b = today;
    const g = k => sum(pick(p, k, a, b), gross), e = d => sum(x.filter(i => i.dir === d && i.date >= a && i.date <= b), i => i.amount);
    const r = { sales: g('sale'), other: e('in'), goods: g('purchase'), costs: g('expense'), vat: vat(p, a, b).due, extra: e('out') };
    r.in = r.sales + r.other; r.out = r.goods + r.costs + r.vat + r.extra; r.net = r.in - r.out;
    return r;
  }
  // كل ما غيّر الصندوق أو البنك حتى اليوم: المبيعات والمدفوعات وحركات السيولة. at = يوم الدفع الفعلي
  function money(p, today) {
    const l = [], add = (acc, at, amount, x) => { if (amount && at && at <= today) l.push({ acc, at, amount, ...x }); }, inv = new Map((p.inv?.invoices || []).map(i => [i.id, i])), bill = new Map((p.dates || []).filter(d => d.kind === 'bill').map(d => [d.id, d]));
    for (const i of inv.values()) { if (!i.no || i.kind === 'offer' || i.till) continue; const o = i.kind === 'cancel' ? inv.get(i.ref) : i; if (o?.paid_at) add(o.paid_via || 'bank', i.kind === 'cancel' ? (i.date > o.paid_at ? i.date : o.paid_at) : i.paid_at.slice(0, 10), i.g7 + i.g19 + i.g0, { inv: i }); }
    for (const e of p.entries) {
      if (inv.has(e.id) || e.kind === 'expense' && e.cat === AFA) continue; const g = gross(e); // الإهلاك مصروف بلا دفع
      if (e.kind === 'sale') { add('cash', e.date, g - (e.card || 0), { e }); add('bank', e.date, e.card || 0, { e }); continue; }
      const b = bill.get(e.id); if (b && !b.done_at) continue; // لم تُدفع بعد
      add(e.pay || 'cash', b ? iso(new Date(b.done_at)) : e.date, -g, { e });
    }
    for (const m of p.cash || []) { if (m.kind === 'set') continue; add(m.acc, m.date, m.kind === 'in' ? m.amount : -m.amount, { m }); if (m.kind === 'move') add(m.acc === 'cash' ? 'bank' : 'cash', m.date, m.amount, { m }); }
    return l;
  }
  const between = (l, acc, a, b) => sum(l.filter(x => x.acc === acc && x.at >= a && x.at <= b), x => x.amount);
  // الرصيد في نهاية يوم d. رصيد محدد من المستخدم (بداية يومه) يلغي ما قبله، وقبل أول رصيد محدد يُحسب رجوعاً
  function balance(p, acc, d, today) {
    const l = money(p, today), sets = (p.cash || []).filter(m => m.kind === 'set' && m.acc === acc).sort((x, y) => x.date.localeCompare(y.date)), s = sets.filter(m => m.date <= d).at(-1);
    if (s) return s.amount + between(l, acc, s.date, d);
    if (sets[0]) return sets[0].amount - between(l, acc, addDays(d, 1), addDays(sets[0].date, -1));
    return between(l, acc, '', d);
  }
  root.Calc = { AFA, euer, expand, flow, money, between, balance, pad, iso, day, addDays, addMonths, dim, vatOf, gross, tax, net, sum, range, shift, months, pick, counted, avgRatio, profit, vat, dueDate };
})(typeof window === 'undefined' ? module.exports : window);
