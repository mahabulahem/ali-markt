// طبقة الحفظ: إمّا Supabase (دخول حقيقي)، أو بيانات وهمية في المتصفح ما دام config.js فارغاً.
{
const { url, key } = window.CONFIG || {};
const script = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = f; s.onload = ok; s.onerror = () => no(new Error(f)); document.head.append(s); });
const uuid = () => crypto.randomUUID();

const Cloud = () => {
  let sb, admin = false, user = null, access = {};
  const BOX = 'belege', path = (b, f) => `${b}/${f.id}.${f.ext}`;
  const inFile = (b, f) => ({ id: f.id, business_id: b, grp: f.grp, date: f.date, who: f.who, no: f.no, cat: f.cat, amount: f.amount, ext: f.ext, size: f.size, entry_id: f.entry || null });
  const outFile = r => ({ id: r.id, grp: r.grp, date: r.date, who: r.who, no: r.no, cat: r.cat, amount: r.amount, ext: r.ext, size: r.size, entry: r.entry_id, up: !!r.cloud });
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  // القاعدة تعيد ألف صف كحد أقصى في الطلب الواحد
  async function all(make) { const r = []; for (let i = 0; ; i += 1000) { const d = ok(await make().range(i, i + 999)); r.push(...d); if (d.length < 1000) return r; } }
  const inRow = (b, e) => ({ id: e.id, business_id: b, kind: e.kind, date: e.date, who: e.who, no: e.no, cat: e.cat, note: e.note, fixed: e.fixed, card: e.card, pay: e.pay || 'cash', g7: e.g[7], g19: e.g[19], g0: e.g[0] });
  const outRow = r => ({ id: r.id, kind: r.kind, date: r.date, who: r.who, no: r.no, cat: r.cat, note: r.note, fixed: r.fixed, card: r.card, pay: r.pay, g: { 7: r.g7, 19: r.g19, 0: r.g0 } });
  const inRule = (b, m) => ({ id: m.id, business_id: b, twin: m.twin, dir: m.dir, who: m.who, cat: m.cat, g7: m.g[7], g19: m.g[19], g0: m.g[0], pay: m.pay || 'bank', day: m.day, from_month: m.from, to_month: m.to, ...(m.paid ? { paid: m.paid } : {}) });
  const outRule = r => ({ id: r.id, twin: r.twin, dir: r.dir, who: r.who, cat: r.cat, g: { 7: r.g7, 19: r.g19, 0: r.g0 }, pay: r.pay, day: r.day, from: r.from_month, to: r.to_month, paid: r.paid || {} });
  const enter = async () => { const s = ok(await sb.auth.getSession()).session; user = s?.user || null; await sync(); return user; };
  const sync = async () => { if (!user) { access = {}; admin = false; return; } const [a, x] = await Promise.all([sb.rpc('my_access'), sb.rpc('my_plan')]); access = { ...ok(a), abo: ok(x) }; admin = !!access.admin; };
  // الملفات القديمة في الأرشيف: لا يصل إليها المتصفح مباشرة، بل عبر دالة تتحقق من الصلاحية
  const fn = (name, pre) => async (d, x = {}) => { const { data, error } = await sb.functions.invoke(name, { body: { do: d, ...x } }); if (error) { const c = await error.context?.json?.().catch(() => null); throw c?.error ? Object.assign(new Error('cloud'), { code: pre + c.error }) : error; } return data; };
  const cloud = fn('archive', 'cloud-'), paypal = fn('paypal', 'abo-'), adminFn = fn('admin', 'adm-');
  const inCloud = async f => !!ok(await sb.from('files').select('cloud').eq('id', f.id).maybeSingle())?.cloud;
  const loadInv = async b => { const [pr, cu, ar, iv] = await Promise.all([sb.from('inv_profiles').select('data').eq('business_id', b).maybeSingle().then(ok), all(() => sb.from('customers').select('id,no,name,data').eq('business_id', b).order('no')), all(() => sb.from('articles').select('id,name,data,qty').eq('business_id', b).order('name').order('id')), all(() => sb.from('invoices').select('id,kind,no,date,due,customer_id,who,g7,g19,g0,till,data,paid_at,reminded_at,ref,cancelled_by').eq('business_id', b).order('date').order('id'))]); return { profile: pr?.data || null, customers: cu, articles: ar, invoices: iv }; };
  const api = {
    cloud, paypal,
    demo: false, uuid, sync, get access() { return access; }, get admin() { return admin; }, get email() { return user?.email || ''; },
    async init(onOut) {
      await script('supabase.js');
      sb = supabase.createClient(url, key, { auth: { experimental: { passkey: true }, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
      sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') { user = null; admin = false; access = {}; onOut(); } });
      return enter();
    },
    async signIn(email, password) { ok(await sb.auth.signInWithPassword({ email, password })); return enter(); },
    async signInPasskey() { ok(await sb.auth.signInWithPasskey()); return enter(); },
    async addPasskey() { ok(await sb.auth.registerPasskey()); },
    async passkeys() { return ok(await sb.auth.passkey.list()) || []; },
    async delPasskey(id) { ok(await sb.auth.passkey.delete({ passkeyId: id })); },
    async setPassword(old, password) { ok(await sb.auth.signInWithPassword({ email: user.email, password: old })); ok(await sb.auth.updateUser({ password })); ok(await sb.auth.signOut({ scope: 'others' })); },
    // عند نسيان كلمة المرور: تأكيد جديد بالبصمة أو الوجه بدل القديمة. إن اختيرت بصمة حساب آخر تعود الجلسة الأولى ولا يتغيّر شيء
    async resetPassword(password) { const old = ok(await sb.auth.getSession()).session; ok(await sb.auth.signInWithPasskey()); const now = ok(await sb.auth.getSession()).session; if (!old || now?.user?.id !== old.user.id) { if (old) await sb.auth.setSession({ access_token: old.access_token, refresh_token: old.refresh_token }); throw Object.assign(new Error('key'), { code: 'otherkey' }); } ok(await sb.auth.updateUser({ password })); ok(await sb.auth.signOut({ scope: 'others' })); },
    async signOut() { await sb.auth.signOut({ scope: 'local' }); },
    async shops() { return ok(await sb.from('businesses').select('id,name,kind,twin,advisor').order('created_at')); },
    async load(b) {
      const [inv, m, x, e, s, fs, dates, card, cash] = await Promise.all([loadInv(b), all(() => sb.from('monthly').select('*').eq('business_id', b).order('from_month').order('id')), all(() => sb.from('extras').select('id,dir,date,who,cat,amount').eq('business_id', b).order('date').order('id')), all(() => sb.from('entries').select('id,kind,date,who,no,cat,note,fixed,card,pay,g7,g19,g0').eq('business_id', b).order('date').order('id')), all(() => sb.from('stock').select('month,value').eq('business_id', b).order('month')), all(() => sb.from('files').select('id,grp,date,who,no,cat,amount,ext,size,entry_id,cloud').eq('business_id', b).order('date').order('id')), all(() => sb.from('dates').select('id,kind,title,date,amount,data,done_at').eq('business_id', b).order('date').order('id')), sb.from('cards').select('token,live,tax,pay,dark,slug,slug_bill').eq('business_id', b).maybeSingle().then(ok), all(() => sb.from('cash_moves').select('id,kind,acc,date,amount,note').eq('business_id', b).order('date').order('id'))]);
      return { inv, dates, card, cash, raw: e.map(outRow), rules: m.map(outRule), extras: x, files: fs.map(outFile), stock: Object.fromEntries(s.map(x => [x.month, x.value])) };
    },
    async put(b, e) { ok(await sb.from('entries').upsert(inRow(b, e))); },
    async putMany(b, es) { for (let i = 0; i < es.length; i += 500) ok(await sb.from('entries').upsert(es.slice(i, i + 500).map(e => inRow(b, e)))); },
    async del(b, id) { ok(await sb.from('entries').delete().eq('business_id', b).eq('id', id)); },
    // تُحفظ القواعد معاً في طلب واحد: إمّا كلها أو لا شيء
    async putRules(b, l) { if (l.length) ok(await sb.from('monthly').upsert(l.map(m => inRule(b, m)))); },
    // تأكيد شهر واحد لقاعدة واحدة، ويعيد كل تأكيداتها
    async confirmFixed(b, id, ym, v) { return ok(await sb.rpc('confirm_fixed', { p_rule: id, p_month: ym, p_data: v })); },
    async delRule(b, id) { ok(await sb.from('monthly').delete().eq('business_id', b).eq('id', id)); },
    async putExtras(b, l) { for (let i = 0; i < l.length; i += 500) ok(await sb.from('extras').upsert(l.slice(i, i + 500).map(x => ({ ...x, business_id: b })))); },
    async delExtra(b, id) { ok(await sb.from('extras').delete().eq('business_id', b).eq('id', id)); },
    async putCash(b, m) { ok(await sb.from('cash_moves').upsert({ ...m, business_id: b })); },
    async delCash(b, id) { ok(await sb.from('cash_moves').delete().eq('business_id', b).eq('id', id)); },
    async setTwin(b, twin) { ok(await sb.from('businesses').update({ twin }).eq('id', b)); },
    async setStock(b, month, value) { ok(value == null ? await sb.from('stock').delete().eq('business_id', b).eq('month', month) : await sb.from('stock').upsert({ business_id: b, month, value })); },
    async backups(b) { return ok(await sb.from('backups').select('id,at,kind,items').eq('business_id', b).order('at', { ascending: false }).limit(200)); },
    async backupData(id) { return ok(await sb.from('backups').select('data').eq('id', id).single()).data; },
    async makeBackup(b) { ok(await sb.rpc('make_backup', { p_business: b })); },
    async restoreBackup(id) { ok(await sb.rpc('restore_backup', { p_id: id })); },
    async restoreFile(b, data) { ok(await sb.rpc('restore_file', { p_business: b, p_data: data })); },
    async delBackup(id) { ok(await sb.from('backups').delete().eq('id', id)); },
    // الملف أولاً ثم صفه في الجدول، فلا يظهر اسم بلا ملف
    async putFile(b, f, blob) {
      ok(await sb.storage.from(BOX).upload(path(b, f), await blob.arrayBuffer(), { contentType: blob.type, upsert: false }));
      try { ok(await sb.from('files').insert(inFile(b, f))); } catch (e) { await sb.storage.from(BOX).remove([path(b, f)]).catch(() => {}); throw e; }
    },
    async setFile(b, f) { const { grp, date, who, no, cat, amount, entry_id } = inFile(b, f); ok(await sb.from('files').update({ grp, date, who, no, cat, amount, entry_id }).eq('business_id', b).eq('id', f.id)); },
    async delFile(b, f) { if (await inCloud(f)) return void await cloud('del', { id: f.id }); ok(await sb.storage.from(BOX).remove([path(b, f)])); ok(await sb.from('files').delete().eq('business_id', b).eq('id', f.id)); },
    async space(b) { return ok(await sb.rpc('my_space', { p_business: b })) || 0; },
    async fileBlob(b, f) { if (f.up) return cloud('get', { id: f.id }); const r = await sb.storage.from(BOX).download(path(b, f)); return r.error && await inCloud(f) ? cloud('get', { id: f.id }) : ok(r); },
    // ملفات وصلت من اختصار الآيفون وتنتظر اختيار نوعها
    async inbox() { return ok(await sb.from('inbox').select('id,ext,size,at').order('at')); },
    async inboxBlob(x) { return ok(await sb.storage.from('eingang').download(`${user.id}/${x.id}.${x.ext}`)); },
    async delInbox(x) { ok(await sb.storage.from('eingang').remove([`${user.id}/${x.id}.${x.ext}`])); ok(await sb.from('inbox').delete().eq('id', x.id)); },
    async shareKey() { return ok(await sb.from('share_keys').select('created_at').maybeSingle())?.created_at || null; },
    async newShareKey() { return ok(await sb.rpc('create_share_key')); },
    async delShareKey() { ok(await sb.from('share_keys').delete().eq('user_id', user.id)); },
    get inboxUrl() { return url + '/functions/v1/inbox'; },
    async putProfile(b, data) { ok(await sb.from('inv_profiles').upsert({ business_id: b, data })); },
    async putCustomer(b, c) { return ok(await sb.from('customers').upsert({ id: c.id, business_id: b, name: c.name, data: c.data }).select('id,no,name,data').single()); },
    async delCustomer(b, id) { ok(await sb.from('customers').delete().eq('business_id', b).eq('id', id)); },
    async putArticle(b, a) { ok(await sb.from('articles').upsert({ id: a.id, business_id: b, name: a.name, data: a.data })); },
    async delArticle(b, id) { ok(await sb.from('articles').delete().eq('business_id', b).eq('id', id)); },
    async moveStock(id, delta, why, note) { return ok(await sb.rpc('move_stock', { p_article: id, p_delta: delta, p_why: why, p_note: note })); },
    async moves(id) { return ok(await sb.from('stock_moves').select('at,delta,why,note').eq('article_id', id).order('id', { ascending: false }).limit(20)); },
    async putInvoice(b, i) { ok(await sb.from('invoices').upsert({ ...i, business_id: b })); },
    async delInvoice(b, id) { ok(await sb.from('invoices').delete().eq('business_id', b).eq('id', id)); },
    async issueInvoice(id) { return ok(await sb.rpc('issue_invoice', { p_id: id })); },
    async cancelInvoice(id) { return ok(await sb.rpc('cancel_invoice', { p_id: id })); },
    async markInvoice(id, x) { ok(await sb.from('invoices').update(x).eq('id', id)); },
    async posts(b) { return ok(await sb.from('posts').select('id,title,at,posted_at,thumb:data->>thumb,kind:data->>kind,weekly:data->weekly').eq('business_id', b).order('created_at', { ascending: false }).limit(300)); },
    async post(b, id) { return ok(await sb.from('posts').select('id,at,posted_at,data').eq('business_id', b).eq('id', id).single()); },
    async putPost(b, p) { ok(await sb.from('posts').upsert({ ...p, business_id: b })); },
    async delPost(b, id) { ok(await sb.from('posts').delete().eq('business_id', b).eq('id', id)); },
    async putDate(b, x) { ok(await sb.from('dates').upsert({ ...x, business_id: b })); },
    async delDate(b, id) { ok(await sb.from('dates').delete().eq('business_id', b).eq('id', id)); },
    async wa(b) { return ok(await sb.from('wa_groups').select('data').eq('business_id', b).maybeSingle())?.data || {}; },
    async putWa(b, data) { ok(await sb.from('wa_groups').upsert({ business_id: b, data })); },
    async setCardLook(b, l) { ok(await sb.rpc('set_card_look', { p_business: b, p_tax: l.tax, p_pay: l.pay, p_dark: l.dark })); },
    async setCardSlug(b, slug, bill) { ok(await sb.rpc('set_card_slug', { p_business: b, p_slug: slug, p_bill: !!bill })); },
    async setCard(b, live, fresh) { return ok(await sb.rpc('set_card', { p_business: b, p_live: live, p_new: !!fresh })); },
    async setAdvisor(b, advisor) { ok(await sb.from('businesses').update({ advisor }).eq('id', b)); },
    async accounts() { return ok(await sb.rpc('list_accounts')); },
    async setSub(u, plan, until, paid) { ok(await sb.rpc('set_subscription', { p_user: u, p_plan: plan, p_until: until, p_paid: paid })); },
    async setHome(d) { ok(await sb.rpc('set_home', { p_data: d })); access.home = d; },
    async setLang(l) { if (user && access.lang !== l) { ok(await sb.rpc('set_lang', { p_lang: l })); access.lang = l; } },
    async payLink() { return ok(await sb.from('app_settings').select('value').eq('key', 'pay_link').maybeSingle())?.value || ''; },
    async setPayLink(l) { ok(await sb.rpc('set_pay_link', { p_link: l })); },
    async plans() { return ok(await sb.rpc('list_plans')); },
    adminFn,
    async adminSub(u, d, x) { ok(await sb.rpc('admin_sub', { p_user: u, p_do: d, ...x })); },
    async setInfo(u, name, phone, note) { ok(await sb.rpc('set_account_info', { p_user: u, p_name: name, p_phone: phone, p_note: note })); },
    async subLog() { return all(() => sb.from('subscription_log').select('id,user_id,by_user,at,plan,until,paid,what,note,tier').order('id', { ascending: false })); },
    async messages(u) { return ok(await sb.rpc('read_messages', { p_user: u })); },
    async sendMessage(x) { ok(await sb.rpc('send_message', { p_text: x })); },
    async adminMessage(l, x) { return ok(await sb.rpc('admin_message', { p_users: l, p_text: x })); },
    async tryFeature(k) { Object.assign(access, ok(await sb.rpc('try_feature', { p_key: k }))); },
    async wantTier(k, p) { ok(await sb.rpc('want_tier', { p_tier: k, p_plan: p })); access.want = k ? { tier: k, plan: p } : null; },
    async tiers() { return ok(await sb.rpc('list_tiers')); },
    async saveTiers(prices, feats) { ok(await sb.rpc('save_tiers', { p_prices: prices, p_features: feats })); },
    async adminTier(u, x) { ok(await sb.rpc('admin_tier', { p_user: u, ...x })); },
    async dropWant(u) { ok(await sb.rpc('drop_want', { p_user: u })); },
    async askFiles() { ok(await sb.rpc('ask_files')); },
    async answerFiles(u, yes) { ok(await sb.rpc('answer_files', { p_user: u, p_yes: yes })); },
    async addShop(name, kind) { return ok(await sb.rpc('create_business', { p_name: name, p_kind: kind })); },
    async members(b) { return ok(await sb.rpc('list_members', { p_business: b })); },
    async addMember(b, email) { return ok(await sb.rpc('add_member', { p_business: b, p_email: email })); },
    async removeMember(b, u) { ok(await sb.rpc('remove_member', { p_business: b, p_user: u })); }
  };
  // القاعدة ترفض الكتابة بلا اشتراك سارٍ، لكن الحذف والتعديل يمران فيها بصمت. لذلك يُمنع هنا أيضاً ليظهر السبب
  for (const k of ['put', 'putMany', 'del', 'putRules', 'confirmFixed', 'delRule', 'putExtras', 'delExtra', 'putCash', 'delCash', 'setTwin', 'setStock', 'makeBackup', 'restoreBackup', 'restoreFile', 'addShop', 'putFile', 'setFile', 'delFile', 'setAdvisor', 'putProfile', 'putCustomer', 'delCustomer', 'putArticle', 'delArticle', 'moveStock', 'putInvoice', 'delInvoice', 'issueInvoice', 'cancelInvoice', 'markInvoice', 'putPost', 'delPost', 'putWa', 'putDate', 'delDate', 'setCard', 'setCardSlug', 'setCardLook']) { const f = api[k]; api[k] = async (...a) => { if (!access.active) throw Object.assign(new Error('subscription'), { code: 'sub' }); return f(...a); }; }
  return api;
};

const Demo = () => {
  const KEY = 'ali-markt-demo-4'; let db;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} };
  const up = (l, x) => { for (const e of x) { const i = l.findIndex(o => o.id === e.id); i < 0 ? l.push(copy(e)) : l[i] = copy(e); } save(); };
  const blobs = new Map();
  const demoInv = s => { const a = (name, unit, price, rate, buy, qty, min = 0) => ({ id: uuid(), name, qty: qty * 1000, data: { sku: '', unit, price, rate, buy, track: true, min: min * 1000, desc: '' } }), c = (no, name, street, zip, city) => ({ id: uuid(), no, name, data: { street, zip, city } });
    return { profile: { name: s.name, owner: 'Max Mustermann', street: 'Musterstraße 12', zip: '24103', city: 'Kiel', phone: '0431 000000', email: 'info@example.de', taxNo: '20 000 00000', iban: 'DE02120300000000202051', bank: 'Musterbank', intro: 'vielen Dank für Ihren Einkauf. Wir berechnen Ihnen:', template: 'markt', color: '#ffd60a' }, customers: [c(1, 'Restaurant Muster GmbH', 'Hafenweg 5', '24105', 'Kiel'), c(2, 'Café Beispiel', 'Holzstraße 9', '24103', 'Kiel')], articles: [a('Tomaten', 'kg', 249, 7, 140, 85, 20), a('Olivenöl 5 l', 'Stk.', 3999, 7, 2650, 6, 10), a('Reis 10 kg', 'Stk.', 1899, 7, 1210, 32, 5), a('Servietten', 'Pkg', 299, 19, 110, 60)], invoices: [] }; };
  const demoDates = () => { const d = n => Calc.addDays(Calc.iso(new Date()), n), c = t => ({ id: uuid(), done_at: null, amount: 0, ...t }); return [c({ kind: 'contract', title: t('عقد الكهرباء'), date: d(12), data: { end: d(104), notice: 92, nu: 'd', renew: 12, lead: 30, note: '' } }), c({ kind: 'bill', title: 'Kioskbedarf Hansen GmbH', date: d(3), amount: 48230, data: { lead: 5, note: '' } }), c({ kind: 'other', title: t('صيانة البراد'), date: d(40), data: { lead: 7, note: '', every: 12 } })]; };
  const S = b => db.find(s => s.id === b), copy = x => JSON.parse(JSON.stringify(x)), none = async () => { throw new Error('demo'); };
  return {
    demo: true, uuid, admin: true, email: '', access: { active: true }, async sync() {}, async setLang() {},
    async init() { await script('sample.js'); try { db = JSON.parse(localStorage.getItem(KEY)); } catch {} if (!db?.length) db = sample(Calc.iso(new Date()));
      for (const s of db) s.files ||= ['purchase', 'expense', 'sale'].flatMap(k => s.entries.filter(e => e.kind === k).slice(-4)).map(e => ({ id: uuid(), grp: e.kind, date: e.date, who: e.who, no: e.no, cat: e.cat, amount: Calc.gross(e), ext: 'png', size: 57922, entry: e.id }));
      return {}; },
    signIn: none, signInPasskey: none, addPasskey: none, delPasskey: none, setPassword: none, resetPassword: none, addMember: none, removeMember: none,
    async passkeys() { return []; }, async members() { return []; }, async signOut() {},
    async shops() { return db.map(({ id, name, kind, twin, advisor = '' }) => ({ id, name, kind, twin, advisor })); },
    async load(b) { return copy({ raw: S(b).entries, cash: S(b).cash || [], stock: S(b).stock, rules: S(b).rules, extras: S(b).extras, files: S(b).files || [], dates: S(b).dates ||= demoDates(), inv: S(b).inv ||= demoInv(S(b)), card: S(b).card || null }); },
    async putFile(b, f, blob) { blobs.set(f.id, blob); up(S(b).files ||= [], [f]); }, async space(b) { return S(b).files.reduce((s, f) => s + f.size, 0); }, async setFile(b, f) { up(S(b).files, [f]); }, async delFile(b, f) { S(b).files = S(b).files.filter(x => x.id !== f.id); save(); },
    async inbox() { return []; }, inboxUrl: '',
    async fileBlob(b, f) { return blobs.get(f.id) || (await fetch('rechnung.png')).blob(); }, async setAdvisor(b, v) { S(b).advisor = v; save(); },
    async put(b, e) { const l = S(b).entries, i = l.findIndex(x => x.id === e.id); i < 0 ? l.push(copy(e)) : l[i] = copy(e); save(); },
    async putMany(b, es) { S(b).entries.push(...copy(es)); save(); },
    async del(b, id) { S(b).entries = S(b).entries.filter(e => e.id !== id); save(); },
    async putRules(b, l) { up(S(b).rules, l.map(m => ({ ...m, paid: m.paid || S(b).rules.find(x => x.id === m.id)?.paid || {} }))); }, async confirmFixed(b, id, ym, v) { const m = S(b).rules.find(x => x.id === id); m.paid = { ...m.paid, [ym]: copy(v) }; if (!v) delete m.paid[ym]; save(); return copy(m.paid); }, async delRule(b, id) { S(b).rules = S(b).rules.filter(x => x.id !== id); save(); },
    async putExtras(b, l) { up(S(b).extras, l); }, async delExtra(b, id) { S(b).extras = S(b).extras.filter(x => x.id !== id); save(); },
    async setTwin(b, v) { S(b).twin = v; save(); }, async putCash(b, m) { up(S(b).cash ||= [], [m]); }, async delCash(b, id) { S(b).cash = S(b).cash.filter(x => x.id !== id); save(); },
    async setStock(b, m, v) { if (v == null) delete S(b).stock[m]; else S(b).stock[m] = v; save(); },
    async backups(b) { return copy((S(b).backups || []).map(({ data, ...x }) => x)); },
    async backupData(id) { return copy(db.flatMap(s => s.backups || []).find(x => x.id === id).data); },
    async makeBackup(b, kind = 'manual') { const s = S(b), { entries, rules, extras, stock, twin, name, cash = [] } = s, at = new Date().toISOString(); (s.backups ||= []).unshift(copy({ id: uuid(), at, kind, items: entries.length + rules.length + extras.length, data: { format: 'ali-markt-1', name, at, twin, entries, rules, extras, stock, cash } })); save(); },
    async restoreFile(b, d) { await this.makeBackup(b, 'safety'); const { entries, rules, extras, stock } = copy(d); Object.assign(S(b), { entries, rules, extras, stock, twin: S(b).twin || d.twin, ...(d.cash ? { cash: copy(d.cash) } : {}) }); save(); },
    async restoreBackup(id) { const s = db.find(s => s.backups?.some(x => x.id === id)); await this.restoreFile(s.id, s.backups.find(x => x.id === id).data); },
    async delBackup(id) { for (const s of db) if (s.backups) s.backups = s.backups.filter(x => x.id !== id); save(); },
    async setCardLook(b, l) { S(b).card = { token: '', live: false, ...S(b).card, ...l }; save(); },
    async setCardSlug(b, slug, slug_bill) { S(b).card = { ...S(b).card, slug, slug_bill }; save(); },
    async setCard(b, live) { S(b).card = { ...S(b).card, token: 'demo', live }; save(); return 'demo'; },
    async putProfile(b, d) { S(b).inv.profile = copy(d); save(); },
    async posts(b) { return copy((S(b).posts || []).map(p => ({ id: p.id, title: p.title, at: p.at, posted_at: p.posted_at, thumb: p.data.thumb, kind: p.data.kind, weekly: p.data.weekly }))); }, async post(b, id) { return copy(S(b).posts.find(p => p.id === id)); },
    async putPost(b, p) { up(S(b).posts ||= [], [p]); }, async delPost(b, id) { S(b).posts = S(b).posts.filter(p => p.id !== id); save(); }, async putDate(b, x) { up(S(b).dates ||= [], [x]); }, async delDate(b, id) { S(b).dates = S(b).dates.filter(x => x.id !== id); save(); }, async wa(b) { return copy(S(b).wa || {}); }, async putWa(b, d) { S(b).wa = copy(d); save(); },
    async putCustomer(b, c) { const l = S(b).inv.customers, o = l.find(x => x.id === c.id), n = { ...c, no: o?.no || Math.max(0, ...l.map(x => x.no)) + 1 }; up(l, [n]); return copy(n); },
    async delCustomer(b, id) { const v = S(b).inv; v.customers = v.customers.filter(x => x.id !== id); save(); },
    async putArticle(b, a) { up(S(b).inv.articles, [a]); }, async delArticle(b, id) { const v = S(b).inv; v.articles = v.articles.filter(x => x.id !== id); save(); },
    async moveStock(id, delta, why, note, inv) { const v = db.map(s => s.inv).find(v => v?.articles.some(a => a.id === id)), a = v.articles.find(a => a.id === id); a.qty += delta; (v.moves ||= []).unshift({ article: id, at: new Date().toISOString(), delta, why, note }); save(); return a.qty; },
    async moves(id) { return copy(db.flatMap(s => s.inv?.moves || []).filter(m => m.article === id).slice(0, 20)); },
    async putInvoice(b, i) { up(S(b).inv.invoices, [{ no: null, paid_at: null, reminded_at: null, ref: null, cancelled_by: null, ...i }]); }, async delInvoice(b, id) { const v = S(b).inv; v.invoices = v.invoices.filter(x => x.id !== id); save(); },
    async issueInvoice(id, stored = -1) { const s = db.find(s => s.inv?.invoices.some(i => i.id === id)), v = s.inv, i = v.invoices.find(x => x.id === id), of = i.kind === 'offer', y = i.date.slice(0, 4), p = v.profile || {}, l = v.invoices.filter(x => x.no && (x.kind === 'offer') === of).map(x => x.no.match(/(\d{4})-(\d+)$/)).filter(m => m?.[1] === y).map(m => +m[2]);
      i.no = `${(of ? p.offerPrefix : p.prefix) || (of ? 'AN-' : 'RE-')}${y}-${String(l.length ? Math.max(...l) + 1 : !of && +p.start || 1).padStart(4, '0')}`;
      if (!of) { for (const x of i.data.items) if (x.article && v.articles.find(a => a.id === x.article)?.data.track) await this.moveStock(x.article, stored * x.qty, stored < 0 ? 'sale' : 'cancel', i.no); if (!i.till) s.entries.push({ id: i.id, kind: 'sale', date: i.date, who: i.who, no: i.no, cat: '', note: '', fixed: false, card: 0, g: { 7: i.g7, 19: i.g19, 0: i.g0 } }); } save(); return copy(i); },
    async cancelInvoice(id) { const v = db.map(s => s.inv).find(v => v?.invoices.some(i => i.id === id)), i = v.invoices.find(x => x.id === id), c = { ...copy(i), id: uuid(), kind: 'cancel', no: null, date: Calc.iso(new Date()), due: null, g7: -i.g7, g19: -i.g19, g0: -i.g0, paid_at: null, ref: i.id }; c.data.ref = { no: i.no, date: i.date }; v.invoices.push(c); i.cancelled_by = c.id; return this.issueInvoice(c.id, 1); },
    async markInvoice(id, x) { Object.assign(db.flatMap(s => s.inv?.invoices || []).find(i => i.id === id), x); save(); },
    async addShop(name, kind) { const id = uuid(); db.push({ id, name, kind, twin: false, entries: [], rules: [], extras: [], files: [], stock: {} }); save(); return id; }
  };
};
window.Store = url && key ? Cloud() : Demo();
}
