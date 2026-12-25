// Toisen nahoissa: kielet. Suomi on lähdekieli, ja se kirjoitetaan suoraan koodiin: fi('Teksti') tai fi`Tänään on ${x}.`
// Käännökset ovat tiedostoissa kieli-en.js ja kieli-de.js. Avain on suomenkielinen teksti, {0} on kohta, johon tulee muuttuva osa.
// Jos käännös puuttuu, näkyy suomi. Sama sana eri merkityksessä: fi('Asema', 'sääty') hakee ensin avaimen 'Asema¦sääty'.
'use strict';

const KIELET = { fi: 'Suomi', en: 'English', de: 'Deutsch' }, KKEY = 'toisen-nahoissa-kieli';
const LANG = (() => {
  const ok = v => v && Object.hasOwn(KIELET, v) ? v : null; let v = ok(new URLSearchParams(location.search).get('lang')), old = false; if (v) return v;
  try { v = ok(localStorage.getItem(KKEY)); old = !!localStorage.getItem('toisen-nahoissa-1'); } catch (_) {} if (v) return v;
  v = ok((window.name.match(/^kieli:(\w\w)$/) || [])[1]); if (v) return v; if (old) return 'fi'; // peli jäi kesken ennen kuin kieliä oli
  for (const l of navigator.languages || [navigator.language || 'en']) if ((v = ok(l.slice(0, 2).toLowerCase()))) return v; return 'en';
})();
let SANA = null; const MALLI = new Map(); // valmiiksi pilkotut mallit
function fi(s, ...a) {
  if (typeof s === 'string') return !SANA ? s : a.length && SANA[s + '¦' + a[0]] || SANA[s] || s;
  if (!SANA) { let r = s[0]; for (let i = 0; i < a.length; i++) r += a[i] + s[i + 1]; return r; }
  let m = MALLI.get(s); if (!m) { const k = s.reduce((x, y, i) => x + '{' + (i - 1) + '}' + y); m = (SANA[k] || k).split(/\{(\d+)\}/); MALLI.set(s, m); }
  let r = m[0]; for (let i = 1; i < m.length; i += 2) r += a[m[i]] + m[i + 1]; return r;
}

// ---------- Luvut ja kirjainkoko ----------
const eur = v => { const big = Math.abs(v) >= 1000, n = big ? Math.round(v).toLocaleString({ fi: 'fi-FI', en: 'en-GB', de: 'de-DE' }[LANG]) : v.toFixed(2); return LANG === 'en' ? '€' + n : (big ? n : n.replace('.', ',')) + ' €'; };
const des = (v, n = 1) => LANG === 'en' ? v.toFixed(n) : v.toFixed(n).replace('.', ',');
// Otsikko keskelle lausetta. Saksassa substantiivi pitää ison alkukirjaimen, englannissa CEO ja juhlapyhät.
const lc = s => LANG === 'fi' ? s.toLowerCase() : LANG === 'de' ? s.replace(/^(Im|In|Am|An|Bei|Früher|Frisch|Arbeitslos|Obdachlos|Wenig|Reich)\b/, x => x.toLowerCase()) : /^(\p{Lu}{2}|Christmas|May Day|Midsummer)/u.test(s) ? s : s[0].toLowerCase() + s.slice(1);
const lcs = s => LANG === 'de' ? s.replace(/\p{Lu}{2,}/gu, x => x[0] + x.slice(1).toLowerCase()) : s.toLowerCase(); // HUUTO puheeksi

// ---------- Tallennus on aina suomeksi, joten kieltä voi vaihtaa kesken pelin ----------
const RX = {}, KM = {}; let TAKA = null; const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function mallit(taakse) {
  if (RX[taakse]) return RX[taakse]; const l = []; for (const k in SANA) { if (!/\{\d+\}/.test(k) || k.includes('¦')) continue; const a = taakse ? SANA[k] : k, b = taakse ? k : SANA[k]; if (a.replace(/\{\d+\}/g, '').replace(/[^\p{L}]/gu, '').length < 6) continue; const n = []; l.push([new RegExp('^' + a.split(/\{(\d+)\}/).map((x, i) => i % 2 ? (n.push(x), '([^]*?)') : reEsc(x)).join('') + '$', 'u'), n, b, a.length]); l[l.length - 1][0].key = k; }
  return RX[taakse] = l.sort((x, y) => y[3] - x[3]);
}
function raha(s, taakse) { return LANG === 'en' ? taakse ? s.replace(/€([\d,]+)(\.\d\d)?/g, (_, a, b) => a.replace(/,/g, '\u00a0') + (b ? ',' + b.slice(1) : '') + ' €') : s.replace(/(\d[\d\u00a0]*)(,\d\d)? €/g, (_, a, b) => '€' + a.replace(/\u00a0/g, ',') + (b ? '.' + b.slice(1) : '')) : taakse ? s.replace(/(\d)\.(\d{3}) €/g, '$1\u00a0$2 €') : s.replace(/(\d)\u00a0(\d{3}) €/g, '$1.$2 €'); }
const PIENI = /^\{0\} vuotta, |työnsä: \{1\}|Ammatti: \{1\}|sai töitä: \{1\}|ylennyksen: \{1\}|^Ensimmäinen sana oli/; let SUKU = ''; // SUKU: kenen ammatista on puhe
function kaanna(s, taakse = false, d = 0, jaa = true) { // koko teksti, valmis malli tai peräkkäiset lauseet
  if (!SANA || typeof s !== 'string' || !/\p{L}/u.test(s)) return s; if (taakse && !TAKA) { TAKA = Object.create(null); for (const k in SANA) if (!(SANA[k] in TAKA)) TAKA[SANA[k]] = k.split('¦')[0]; }
  const m = KM[taakse] = KM[taakse] || new Map(), id = s + '¦' + SUKU + jaa; if (m.has(id)) return m.get(id); let r = taakse ? TAKA[s] : SUKU && SANA[s + '¦' + SUKU] || SANA[s];
  if (r === undefined && d < 4) for (const [re, n, b] of mallit(taakse)) { const h = s.match(re); if (!h) continue; const o = {}, pien = PIENI.test(taakse ? b : re.key); n.forEach((x, i) => { let v = h[i + 1], w = kaanna(v, taakse, d + 1); if (pien && x === '1') { const V = v[0].toUpperCase() + v.slice(1); w = kaanna(V, taakse, d + 1); w = w === V ? v : taakse ? w.toLowerCase() : lc(w); } o[x] = raha(w, taakse); }); r = b.replace(/\{(\d+)\}/g, (_, x) => o[x]); break; }
  if (r === undefined && jaa && d < 4) for (let i = s.indexOf(' '); i > 0 && r === undefined; i = s.indexOf(' ', i + 1)) if (/[.!?"]/.test(s[i - 1])) for (const j of [i, i + 1]) { const a = s.slice(0, j), x = kaanna(a, taakse, d + 1, false); if (x !== a) { r = x + kaanna(s.slice(j), taakse, d + 1); break; } }
  if (r === undefined) r = s; m.set(id, r); return r;
}
const kaikki = (v, t) => typeof v === 'string' ? /[\p{Lu} ]/u.test(v) ? kaanna(v, t) : v : Array.isArray(v) ? v.map(x => kaikki(x, t)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, kaikki(x, t)])) : v;
function kieleksi(d, t) { // t = suomeksi tallennusta varten, muuten tallennuksesta ruudulle
  if (!SANA || !d) return d; const o = { ...d, log: kaikki(d.log || [], t), p: (d.p || []).map(p => p.map((x, i) => i === 5 ? kaikki(x || [], t) : x)) };
  o.mut = Object.fromEntries(Object.entries(d.mut || {}).map(([id, m]) => { SUKU = t ? '' : m.g || ''; const job = kaikki(m.job, t), bio = kaikki(m.bio, t); SUKU = ''; return [id, { ...m, job, bio, think: kaikki(m.think, t), own: kaikki(m.own, t), sana: kaikki(m.sana, t), dream: Array.isArray(m.dream) ? m.dream.map(x => Array.isArray(x) ? [kaikki(x[0], t), ...x.slice(1)] : kaikki(x, t)) : m.dream }]; }));
  if (d.soc && d.soc.mem) o.soc = { ...d.soc, mem: Object.fromEntries(Object.entries(d.soc.mem).map(([id, m]) => [id, { ...m, b: kaikki(m.b, t) }])) };
  if (d.sea && d.sea.plant) { const a = SANA.Joku || 'Joku'; o.sea = { ...d.sea, plant: d.sea.plant.map(x => x === (t ? a : 'Joku') ? (t ? 'Joku' : a) : x) }; } return o;
}

// ---------- Sivu ja valinta ----------
function sivu() {
  document.documentElement.lang = LANG; if (!SANA) return; document.title = fi('Toisen nahoissa'); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) l.push(w.currentNode);
  for (const n of l) { const t = n.data.trim(); if (t && SANA[t] && n.parentNode.nodeName !== 'SCRIPT') n.data = n.data.replace(t, () => SANA[t]); } for (const e of document.querySelectorAll('[aria-label]')) e.setAttribute('aria-label', fi(e.getAttribute('aria-label')));
}
function vaihdaKieli(k) { try { localStorage.setItem(KKEY, k); } catch (_) {} window.name = 'kieli:' + k; const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); location.replace(u); } else location.reload(); }
function kieliUI() { const e = document.getElementById('kieli'); e.innerHTML = Object.entries(KIELET).map(([k, n]) => `<button lang="${k}" aria-pressed="${k === LANG}" class="${k === LANG ? 'on' : ''}">${n}</button>`).join(''); for (const b of e.children) b.onclick = () => { if (b.lang !== LANG) { if (typeof save === 'function') save(); vaihdaKieli(b.lang); } }; }
function SANAT(d) { SANA = Object.assign(Object.create(null), d); sivu(); }
try { localStorage.setItem(KKEY, LANG); } catch (_) {}
sivu(); kieliUI(); if (LANG !== 'fi') document.write(`<script src="js/kieli-${LANG}.js"><\/script>`);
