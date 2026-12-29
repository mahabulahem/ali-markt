// طبقة الحفظ: إمّا Supabase (دخول حقيقي)، أو بيانات وهمية في المتصفح ما دام config.js فارغاً.
{
const { url, key } = window.CONFIG || {};
const script = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = f; s.onload = ok; s.onerror = () => no(new Error(f)); document.head.append(s); });
const uuid = () => crypto.randomUUID();

const Cloud = () => {
  let sb, admin = false, user = null;
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  // القاعدة تعيد ألف صف كحد أقصى في الطلب الواحد
  async function all(make) { const r = []; for (let i = 0; ; i += 1000) { const d = ok(await make().range(i, i + 999)); r.push(...d); if (d.length < 1000) return r; } }
  const inRow = (b, e) => ({ id: e.id, business_id: b, kind: e.kind, date: e.date, who: e.who, no: e.no, cat: e.cat, note: e.note, fixed: e.fixed, card: e.card, g7: e.g[7], g19: e.g[19], g0: e.g[0] });
  const outRow = r => ({ id: r.id, kind: r.kind, date: r.date, who: r.who, no: r.no, cat: r.cat, note: r.note, fixed: r.fixed, card: r.card, g: { 7: r.g7, 19: r.g19, 0: r.g0 } });
  const inRule = (b, m) => ({ id: m.id, business_id: b, twin: m.twin, dir: m.dir, who: m.who, cat: m.cat, g7: m.g[7], g19: m.g[19], g0: m.g[0], day: m.day, from_month: m.from, to_month: m.to });
  const outRule = r => ({ id: r.id, twin: r.twin, dir: r.dir, who: r.who, cat: r.cat, g: { 7: r.g7, 19: r.g19, 0: r.g0 }, day: r.day, from: r.from_month, to: r.to_month });
  const enter = async () => { const s = ok(await sb.auth.getSession()).session; user = s?.user || null; admin = user ? !!ok(await sb.from('admins').select('user_id')).length : false; return user; };
  return {
    demo: false, uuid, get admin() { return admin; }, get email() { return user?.email || ''; },
    async init(onOut) {
      await script('supabase.js');
      sb = supabase.createClient(url, key, { auth: { experimental: { passkey: true }, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
      sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') { user = null; admin = false; onOut(); } });
      return enter();
    },
    async signIn(email, password) { ok(await sb.auth.signInWithPassword({ email, password })); return enter(); },
    async signInPasskey() { ok(await sb.auth.signInWithPasskey()); return enter(); },
    async addPasskey() { ok(await sb.auth.registerPasskey()); },
    async passkeys() { return ok(await sb.auth.passkey.list()) || []; },
    async delPasskey(id) { ok(await sb.auth.passkey.delete({ passkeyId: id })); },
    async setPassword(old, password) { ok(await sb.auth.signInWithPassword({ email: user.email, password: old })); ok(await sb.auth.updateUser({ password })); ok(await sb.auth.signOut({ scope: 'others' })); },
    async signOut() { await sb.auth.signOut({ scope: 'local' }); },
    async shops() { return ok(await sb.from('businesses').select('id,name,kind,twin').order('created_at')); },
    async load(b) {
      const [m, x, e, s] = await Promise.all([all(() => sb.from('monthly').select('*').eq('business_id', b).order('from_month').order('id')), all(() => sb.from('extras').select('id,dir,date,who,cat,amount').eq('business_id', b).order('date').order('id')), all(() => sb.from('entries').select('id,kind,date,who,no,cat,note,fixed,card,g7,g19,g0').eq('business_id', b).order('date').order('id')), all(() => sb.from('stock').select('month,value').eq('business_id', b).order('month'))]);
      return { raw: e.map(outRow), rules: m.map(outRule), extras: x, stock: Object.fromEntries(s.map(x => [x.month, x.value])) };
    },
    async put(b, e) { ok(await sb.from('entries').upsert(inRow(b, e))); },
    async putMany(b, es) { for (let i = 0; i < es.length; i += 500) ok(await sb.from('entries').upsert(es.slice(i, i + 500).map(e => inRow(b, e)))); },
    async del(b, id) { ok(await sb.from('entries').delete().eq('business_id', b).eq('id', id)); },
    // تُحفظ القواعد معاً في طلب واحد: إمّا كلها أو لا شيء
    async putRules(b, l) { if (l.length) ok(await sb.from('monthly').upsert(l.map(m => inRule(b, m)))); },
    async delRule(b, id) { ok(await sb.from('monthly').delete().eq('business_id', b).eq('id', id)); },
    async putExtras(b, l) { for (let i = 0; i < l.length; i += 500) ok(await sb.from('extras').upsert(l.slice(i, i + 500).map(x => ({ ...x, business_id: b })))); },
    async delExtra(b, id) { ok(await sb.from('extras').delete().eq('business_id', b).eq('id', id)); },
    async setTwin(b, twin) { ok(await sb.from('businesses').update({ twin }).eq('id', b)); },
    async setStock(b, month, value) { ok(value == null ? await sb.from('stock').delete().eq('business_id', b).eq('month', month) : await sb.from('stock').upsert({ business_id: b, month, value })); },
    async backups(b) { return ok(await sb.from('backups').select('id,at,kind,items').eq('business_id', b).order('at', { ascending: false }).limit(200)); },
    async backupData(id) { return ok(await sb.from('backups').select('data').eq('id', id).single()).data; },
    async makeBackup(b) { ok(await sb.rpc('make_backup', { p_business: b })); },
    async restoreBackup(id) { ok(await sb.rpc('restore_backup', { p_id: id })); },
    async restoreFile(b, data) { ok(await sb.rpc('restore_file', { p_business: b, p_data: data })); },
    async delBackup(id) { ok(await sb.from('backups').delete().eq('id', id)); },
    async addShop(name, kind) { return ok(await sb.rpc('create_business', { p_name: name, p_kind: kind })); },
    async members(b) { return ok(await sb.rpc('list_members', { p_business: b })); },
    async addMember(b, email) { return ok(await sb.rpc('add_member', { p_business: b, p_email: email })); },
    async removeMember(b, u) { ok(await sb.rpc('remove_member', { p_business: b, p_user: u })); }
  };
};

const Demo = () => {
  const KEY = 'ali-markt-demo-3'; let db;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} };
  const up = (l, x) => { for (const e of x) { const i = l.findIndex(o => o.id === e.id); i < 0 ? l.push(copy(e)) : l[i] = copy(e); } save(); };
  const S = b => db.find(s => s.id === b), copy = x => JSON.parse(JSON.stringify(x)), none = async () => { throw new Error('demo'); };
  return {
    demo: true, uuid, admin: true, email: '',
    async init() { await script('sample.js'); try { db = JSON.parse(localStorage.getItem(KEY)); } catch {} if (!db?.length) db = sample(Calc.iso(new Date())); return {}; },
    signIn: none, signInPasskey: none, addPasskey: none, delPasskey: none, setPassword: none, addMember: none, removeMember: none,
    async passkeys() { return []; }, async members() { return []; }, async signOut() {},
    async shops() { return db.map(({ id, name, kind, twin }) => ({ id, name, kind, twin })); },
    async load(b) { return copy({ raw: S(b).entries, stock: S(b).stock, rules: S(b).rules, extras: S(b).extras }); },
    async put(b, e) { const l = S(b).entries, i = l.findIndex(x => x.id === e.id); i < 0 ? l.push(copy(e)) : l[i] = copy(e); save(); },
    async putMany(b, es) { S(b).entries.push(...copy(es)); save(); },
    async del(b, id) { S(b).entries = S(b).entries.filter(e => e.id !== id); save(); },
    async putRules(b, l) { up(S(b).rules, l); }, async delRule(b, id) { S(b).rules = S(b).rules.filter(x => x.id !== id); save(); },
    async putExtras(b, l) { up(S(b).extras, l); }, async delExtra(b, id) { S(b).extras = S(b).extras.filter(x => x.id !== id); save(); },
    async setTwin(b, v) { S(b).twin = v; save(); },
    async setStock(b, m, v) { if (v == null) delete S(b).stock[m]; else S(b).stock[m] = v; save(); },
    async backups(b) { return copy((S(b).backups || []).map(({ data, ...x }) => x)); },
    async backupData(id) { return copy(db.flatMap(s => s.backups || []).find(x => x.id === id).data); },
    async makeBackup(b, kind = 'manual') { const s = S(b), { entries, rules, extras, stock, twin, name } = s, at = new Date().toISOString(); (s.backups ||= []).unshift(copy({ id: uuid(), at, kind, items: entries.length + rules.length + extras.length, data: { format: 'ali-markt-1', name, at, twin, entries, rules, extras, stock } })); save(); },
    async restoreFile(b, d) { await this.makeBackup(b, 'safety'); const { entries, rules, extras, stock } = copy(d); Object.assign(S(b), { entries, rules, extras, stock, twin: S(b).twin || d.twin }); save(); },
    async restoreBackup(id) { const s = db.find(s => s.backups?.some(x => x.id === id)); await this.restoreFile(s.id, s.backups.find(x => x.id === id).data); },
    async delBackup(id) { for (const s of db) if (s.backups) s.backups = s.backups.filter(x => x.id !== id); save(); },
    async addShop(name, kind) { const id = uuid(); db.push({ id, name, kind, twin: false, entries: [], rules: [], extras: [], stock: {} }); save(); return id; }
  };
};
window.Store = url && key ? Cloud() : Demo();
}
