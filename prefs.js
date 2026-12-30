// إعدادات المظهر واللغة، محفوظة على الجهاز. يُحمَّل قبل كل شيء حتى لا تظهر الصفحة بشكل ثم تتغير.
{
const KEY = 'sandook-prefs', DEF = { lang: 'ar', theme: 'auto', accent: 'yellow', size: 'm', motion: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'mid' : 'max', duo: 'std', flipduo: 'on', easy: 'off' };
const ALLOW = { lang: ['ar', 'de', 'en'], theme: ['auto', 'light', 'dark'], accent: ['yellow', 'orange', 'green', 'mint', 'sky', 'pink'], size: ['xxs', 'xs', 's', 'm', 'l', 'xl'], motion: ['off', 'mid', 'max'], duo: ['std', 'gelb', 'schwarz'], flipduo: ['on', 'off'], easy: ['off', 'on'] };
const BAR = { yellow: '#ffd60a', orange: '#ffa726', green: '#a6dc3c', mint: '#4fd6b8', sky: '#74c0ff', pink: '#ff9dbb' };
const p = { ...DEF }; try { const s = JSON.parse(localStorage.getItem(KEY)) || {}; for (const k in DEF) if (ALLOW[k].includes(s[k])) p[k] = s[k]; } catch {}
const apply = () => {
  const h = document.documentElement; h.lang = p.lang; h.dir = p.lang === 'ar' ? 'rtl' : 'ltr';
  for (const k of ['theme', 'accent', 'size', 'motion', 'duo', 'easy']) h.dataset[k] = p[k];
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', BAR[p.accent]);
};
window.Prefs = Object.assign(p, { set(k, v) { p[k] = v; try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.keys(DEF).map(x => [x, p[x]])))); } catch {} apply(); } });
apply();
}
