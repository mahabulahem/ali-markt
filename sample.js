// بيانات وهمية ثابتة، تُستخدم فقط ما دام config.js فارغاً.
(function (root) {
  const C = typeof window === 'undefined' ? require('./calc.js').Calc : window.Calc;
  function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
  function shop(o, today) {
    const R = rng(o.seed), rnd = (a, b) => a + R() * (b - a), c = v => Math.round(v * 100);
    const p = { id: o.id, name: o.name, kind: o.kind, twin: o.id === 'ali', entries: [], rules: [], extras: [], stock: {}, cash: [] };
    let n = 0; const add = (kind, date, g7, g19, g0, x) => { if (date <= today) p.entries.push({ id: o.id + '-' + (++n), kind, date, who: '', no: '', cat: '', note: '', fixed: false, card: 0, pay: 'bank', g: { 7: c(g7), 19: c(g19), 0: c(g0) }, ...x }); };
    const last = today.slice(0, 7), first = (+today.slice(0, 4) - (today.slice(5, 7) < '04' ? 1 : 0)) + '-01';
    o.costs.forEach(([day, cat, who, g19, g0, fixed], i) => fixed && p.rules.push({ id: o.id + '-m' + i, twin: false, dir: 'out', who, cat, g: { 7: 0, 19: c(g19), 0: c(g0) }, pay: 'bank', day, from: first, to: null }));
    if (p.twin) {
      p.rules.push({ id: 'ali-t1', twin: true, dir: 'out', who: 'إيجار المنزل', cat: 'سكن', g: { 7: 0, 19: 0, 0: c(980) }, day: 3, from: first, to: null }, { id: 'ali-t2', twin: true, dir: 'out', who: 'قسط السيارة', cat: 'قسط قرض', g: { 7: 0, 19: 0, 0: c(260) }, day: 15, from: first, to: null });
      for (let ym = first; ym <= last; ym = C.addMonths(ym, 1)) { const x = (dir, day, who, cat, a) => { const date = ym + '-' + C.pad(day); if (date <= today) p.extras.push({ id: 'ali-x' + p.extras.length, dir, date, who, cat, amount: Math.round(a * 100) }); }; x('out', 10, 'مصروف المنزل', 'مصاريف شخصية', 520 + (+ym.slice(5) * 37) % 160); if (+ym.slice(5) % 4 === 0) x('in', 20, 'بيع أثاث مستعمل', 'دخل آخر', 340); }
    }
    let stock = c(o.stock); p.stock[C.addMonths(first, -1)] = stock;
    for (let ym = first; ym <= last; ym = C.addMonths(ym, 1)) {
      const m = +ym.slice(5), k = o.season[m - 1];
      for (let d = 1; d <= C.dim(ym); d++) {
        const date = ym + '-' + C.pad(d), w = C.day(date).getDay();
        if (w && date < today) {
          const t = o.daily * k * [0, .9, .88, .95, 1, 1.2, 1.32][w] * rnd(.9, 1.1), s = rnd(.7, .76);
          const g7 = Math.round(t * s * 100) / 100, g19 = Math.round(t * (1 - s) * 100) / 100;
          add('sale', date, g7, g19, 0, { no: 'Z-' + (1200 + n), card: c((g7 + g19) * rnd(.4, .55)) });
        }
        const sup = o.suppliers.find(s => s.day === w);
        if (sup) { const b = o.daily * k * 6 * sup.part * rnd(.88, 1.12); add('purchase', date, b * sup.s7, b * (1 - sup.s7), 0, { who: sup.who, no: sup.code + '-' + (4100 + n), pay: sup.cash ? 'cash' : 'bank' }); }
      }
      for (const [d, cat, who, g19, g0, fixed] of o.costs) if (!fixed) add('expense', ym + '-' + C.pad(d), 0, g19 * rnd(.7, 1.3), g0, { cat, who });
      if (ym < last) {
        const [a, b] = C.range('month', ym + '-01');
        const sales = C.sum(C.pick(p, 'sale', a, b), C.net), buy = C.sum(C.pick(p, 'purchase', a, b), C.net);
        stock = Math.round((stock + buy - sales * rnd(o.ratio - .012, o.ratio + .012)) / 1000) * 1000;
        p.stock[ym] = stock;
      }
    }
    let k = 0; const cash = (kind, acc, date, a) => { if (date <= today) p.cash.push({ id: o.id + '-c' + (++k), kind, acc, date, amount: c(a), note: '' }); };
    cash('set', 'cash', first + '-01', 1200); cash('set', 'bank', first + '-01', o.bank);
    for (let ym = first; ym <= last; ym = C.addMonths(ym, 1)) { cash('out', 'cash', ym + '-14', o.own); for (const d of ['-10', '-18', '-27']) { const v = Math.floor((C.balance(p, 'cash', ym + d, today) / 100 - 900) / 100) * 100; if (v > 0) cash('move', 'cash', ym + d, v); } }
    return p;
  }
  function sample(today) {
    return [shop({
      id: 'ali', name: 'علي ماركت (تجريبي)', kind: 'سوبر ماركت', seed: 11, bank: 9500, own: 1400, daily: 2050, stock: 21500, ratio: .745,
      season: [.9, .74, 1.04, 1.03, 1, .97, .92, .9, 1, 1.02, 1.05, 1.16],
      suppliers: [{ day: 1, who: 'Frischgroßhandel Nordlicht GmbH', code: 'FN', part: .38, s7: .93 }, { day: 3, who: 'Getränke Petersen e.K.', code: 'GP', cash: 1, part: .15, s7: .08 }, { day: 4, who: 'Orient Lebensmittel Import GmbH', code: 'OL', part: .245, s7: .9 }],
      costs: [[1, 'إيجار', 'Hausverwaltung Lindenhof', 0, 2450, true], [28, 'رواتب', 'رواتب الموظفين', 0, 5350, true], [5, 'كهرباء وماء', 'Stadtwerke', 940, 0, true], [3, 'تأمين', 'Betriebsversicherung', 0, 185, true], [12, 'محاسب ضريبي', 'Steuerbüro', 297.5, 0, true], [8, 'هاتف وإنترنت', 'Telefon und Internet', 59.9, 0, true], [16, 'صيانة وتنظيف', 'Kältetechnik Service', 260, 0, false], [22, 'أكياس وتغليف', 'Verpackung Sommer', 140, 0, false]]
    }, today), shop({
      id: 'kiosk', name: 'كشك المحطة (تجريبي)', kind: 'كشك', seed: 77, bank: 3800, own: 900, daily: 640, stock: 6200, ratio: .69,
      season: [.92, .9, .98, 1.02, 1.06, 1.1, 1.08, 1.05, 1, .98, .95, 1],
      suppliers: [{ day: 2, who: 'Kioskbedarf Hansen GmbH', code: 'KH', part: .74, s7: .3 }],
      costs: [[1, 'إيجار', 'Immobilien Vogt', 1071, 0, true], [28, 'رواتب', 'رواتب الموظفين', 0, 1250, true], [6, 'كهرباء وماء', 'Stadtwerke', 210, 0, true], [12, 'محاسب ضريبي', 'Steuerbüro', 142.8, 0, true]]
    }, today)];
  }
  root.sample = sample;
})(typeof window === 'undefined' ? module.exports : window);
