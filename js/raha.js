// Toisen nahoissa: raha. Vuokra, velka, työn menetys, haastattelu ja lotto. Asema voi vaihtua kesken tavallisen viikon.
'use strict';

// S.raha: n = seuraava vuokrapäivä, lot = lottorivit, p = ihmisen tilanne:
// a rästi, s kirjeen vaihe, sd päivä jolloin vaihe vaihtui, v pikavippi, y velat ystäville, l poissaolot, g hyvät vuorot, yl ylennys,
// hk hakemukset, kela milloin tuki tulee, oli tähden alkuperäinen elämä tallessa, lv lottovoittaja, q kortit, jotka odottavat vuoroaan
const RVALI = 3, VOITTO = 240000, SIIPI = 120000, TAKUU = 90, NOLLA = {};
function initRaha(d) { S.raha = { n: day() + (d || S.lived || S.t > 1440 ? 2 : 1), lot: {}, ln: 0, p: {}, ...d }; for (const p of PEOPLE) muistaRaha(p); }
const talous = p => S.raha.p[p.id] || (S.raha.p[p.id] = {}), tili = p => S.raha && S.raha.p[p.id] || NOLLA;
const muistaRaha = p => { const e = tili(p); if (e.oli && !p.changed) delete e.oli; };
const velkaa = (p, q) => (tili(p).y || NOLLA)[q.id] || 0, palkka = p => p.pay ?? ROLES[p.role].pay, suku = p => p.name.split(' ').slice(1).join(' '), sentit = v => Math.round(v * 100) / 100;
const lapset = p => p.age < 18 ? [] : PEOPLE.filter(q => q.age < 18 && q.role !== 'koira' && q.home === p.home && suku(q) === suku(p));
const huoltaja = p => p.age < 18 ? PEOPLE.filter(q => q.age >= 18 && !q.beast && q.home === p.home && suku(q) === suku(p)).sort((a, b) => palkka(b) - palkka(a))[0] : null;
const vuokra = p => p.age < 18 || p.beast || p.home === 'yomaja' || p.role === 'kotona' ? 0 : p.role === 'koditon' ? 12 : p.home === 'villa' && p.cls === 2 ? 3400 : p.cls === 0 ? 46 : 128;
const tuki = p => p.beast ? 0 : p.age < 18 ? [1, 5, 120][p.cls] : ({ elake: [74, 178, 2400][p.cls], tyoton: 58, koditon: p.housed ? 44 : 14, perija: 4100, johtaja: 9000 })[p.role] || 0;
const isanta = p => PEOPLE.find(q => q !== p && q.role === 'johtaja') || null; // kenen nimi lukee kirjeen alla
const uusiPlan = p => { p._plan = p.plan = null; if (p === S.me) S.workE = null; };
const jono = (p, k) => { const e = talous(p); e.q = (e.q || []).filter(x => x !== k).concat(k); };
let kaikuN = 0; const kaiku = (q, t) => { if (q === S.me && !S.menu) return; q.echoes = q.echoes.filter(x => x !== t).concat(t); q.en = ++kaikuN; }; // tuorein kaiku tarjotaan kortissa ensin
const lapsille = (p, t) => { for (const q of lapset(p)) if (q.age > 3) kaiku(q, t); };
const milloin = () => { const n = S.raha.n - day(); return n <= 0 ? fi('tänään') : n === 1 ? fi('huomenna') : n === 2 ? fi('ylihuomenna') : fi`${n} päivän päästä`; };

// ---------- Ajatuksia ----------
const RAHAT = {
  rasti: [fi('Kirje on pöydällä. Kävelen pöydän toista puolta.'), fi('Jos en avaa sitä, se ei ole vielä totta.'), fi('Lasken sen uudestaan. Summa on sama. Laskin se ei auta.')],
  vippi: [fi('Pikavippi oli nopea. Se on edelleen.'), fi('Lainasin itseltäni ensi viikolta. Ensi viikko tuli.')],
  voitto: [fi('Kaikki kysyvät, miltä se tuntuu. Kukaan ei enää kysy, mitä kuuluu.'), fi('Hyllyssä oli kaksi juustoa. Otin molemmat. Söin toisen.'), fi('Puhelimessa on neljäkymmentä uutta serkkua.')],
  pudonnut: [fi('Ennen joku hoiti tämän. Mikähän sen jonkun nimi oli?'), fi('Bussikuskille sanotaan kiitos. Kaikki muut tiesivät sen jo.')],
};
function rahaThink(p) { const e = tili(p); return [].concat(e.a ? RAHAT.rasti : [], e.v ? RAHAT.vippi : [], e.lv && p.cls === 2 ? RAHAT.voitto : [], e.pudo && p.cls < 2 ? RAHAT.pudonnut : []); }
const TYOTON = { bio: fi('Herätyskello soi yhä kuudelta. Sitä ei ole raaskinut hiljentää.'), think: [fi('Kello on kymmenen tiistaina. En tiennyt, että tiistailla on tällainen kello.'), fi('Joku kysyi, mitä teen työkseni. Vastasin menneessä aikamuodossa.'), fi('"Tehostimme." Se on verbi, joka tehdään jollekin.'), fi('Työkaverit lupasivat soittaa. Puhelin on päällä.')] };
const ULKONA = { bio: fi('Oli osoite. Nyt on kassi ja numero yömajan listalla.'), think: [fi('Avain on yhä taskussa. Se ei avaa enää mitään.'), fi('Kaikki, mitä omistan, on tässä kassissa. Se on kevyempi kuin luulin.'), fi('Kävelin vanhan ikkunani ohi. Siellä oli valo.'), fi('Sukat ovat kuivat. Hyvä päivä.')] };

// ---------- Uusi työ tai ei mitään ----------
const DEF = id => CAST.find(c => c.id === id) || EXTRA.find(c => c.id === id);
function vaihda(p, role, o = {}) { // vaihtaa elämän kesken viikon. Tähti saa oman elämänsä takaisin, jos palaa vanhaan työhönsä.
  const e = talous(p), d = DEF(p.id), m = p.money, from = p.role, home = o.home || p.home; if (S.me === p && S.job) jobStop(); if (p.driving) leaveCab(p); if (AUTO.trip && AUTO.trip.d === p) { taxiHome(); AUTO.trip = null; p.cab = p.hold = false; } release(p);
  if (d && !p.changed && !p.custom && !e.oli) e.oli = { d: { ...p.done }, f: S.fulfilled[p.id] };
  if (e.oli && d && role === d.role) { const R = ROLES[role]; Object.assign(p, { role, job: d.job || R.job(p.g), bio: d.bio, think: d.think || R.think, dream: d.dream || R.dream, own: d.own || R.own, done: e.oli.d, changed: 0, redream: 0, hs: d.hs, shirt: d.shirt, pants: d.pants, pay: null, shift: d.shift }); if (e.oli.f) S.fulfilled[p.id] = e.oli.f; delete e.oli; }
  else { become(p, { role, n: 0, from, job: o.job, bio: o.bio, think: o.think, home }); if (o.pay == null) p.pay = null; }
  p.money = m; p.home = home; p.mut = 1; e.l = e.g = e.yl = 0; if (role !== 'koditon') p.housed = 0; uusiPlan(p); const pose = p.pose; rebuild(p); p.pose = pose; if (p === S.me && !S.menu) { setInside(p, true); whoCard(p); needsHud(p, true); S.workE = null; S.worked = false; }
}
function irtisano(p, syy) {
  const nm = p.name; vaihda(p, 'tyoton', TYOTON); lapsille(p, fi('Kotona oli joku, kun tulin koulusta. Se oli kivaa. Kukaan muu ei ollut siitä iloinen.')); kaiku(p, fi('Sain viestin otsikolla "Muutoksia tiimissä". Minä olin se muutos.')); asema(p);
  fxCtx(null).log(syy === 'poissa' ? fi`${nm} sai lopputilin. Tuoli oli ollut tyhjä jo kolme vuoroa.` : syy === 'nimi' ? fi`${nm} menetti työnsä. Allekirjoitus oli tuttu.` : syy === 'oma' ? fi`${nm} irtisanoutui ja jätti kulkukortin kahvinkeittimen päälle.` : fi`${nm} menetti työnsä. Sähköpostissa luki "tehostimme".`);
}
const YLEN = { kassa: g => fi('Vuorovastaava', g), hoitaja: g => fi('Vastaava hoitaja', g), toimisto: g => fi('Tiiminvetäjä', g), opettaja: g => fi('Vararehtori', g), kuski: g => fi('Kouluttajakuljettaja', g) };
let vuoroK = ''; function hyvaVuoro(p, sc) { // enintään kerran samassa vuorossa
  if (!palkka(p) || p.cls === 2 || sc < .6) return; const e = talous(p), k = p.id + day() + (S.workE ? S.workE[0] : ''); if (k === vuoroK) return; vuoroK = k; e.l = Math.max(0, (e.l || 0) - 1); e.g = (e.g || 0) + 1; if (e.g >= 3 && YLEN[p.role] && (!e.yl || p.role === 'toimisto' && e.yl === 1)) { e.g = 0; jono(p, 'nosto'); } }
function poissa(p) { // palkallinen vuoro jäi väliin. Sama päivä lasketaan kerran, eikä lainkaan, jos aamulla tehtiin töitä.
  const e = talous(p); if (p.role === 'taksi' || p.role === 'johtaja' || e.td === day()) return; e.td = day(); e.l = (e.l || 0) + 1; e.g = 0; if (e.l === 2) say(fi('Toinen poissaolo. Kolmannesta tulee kirje, ei soitto.'), 'echo'); if (e.l >= 3) { e.l = 0; jono(p, 'potkut'); }
}
function autoVuoro(p) { const v = sentit(palkka(p) * .45); if (!v) return; p.money += v; toast(fi`Vuoro meni omalla painollaan, +${eur(v)}`); }

// ---------- Asema: mihin raha ja työ juuri nyt riittävät ----------
function luokka(p) {
  const e = tili(p), w = palkka(p); if (['oppilas', 'lukio'].includes(p.role) || p.age < 18) return p.cls; if (p.role === 'johtaja' || p.money >= 60000) return 2; if (p.cls === 2) return p.money < 20000 ? 1 : 2; if (p.home === 'yomaja' || p.role === 'koditon') return 0;
  if (p.cls === 1) return (e.s > 1 || !w && !['elake', 'kotona'].includes(p.role)) && p.money < 100 ? 0 : 1; return !e.a && !e.v && !['tyoton', 'koditon'].includes(p.role) && (w >= 130 || p.money >= 700) ? 1 : 0;
}
function asema(p) {
  if (p.beast || p.age < 18) return; const a = p.cls, b = luokka(p); if (a === b) return; const e = talous(p), k = lapset(p), me = p === S.me && !S.menu; p.cls = b; p.mut = 1; if (a === 2) { e.pudo = 1; delete e.lv; if (p.role === 'perija') vaihda(p, 'tyoton', { bio: fi('Rahaa oli. Siitä on jäljellä hyvä takki ja huono uni.') }); } const villa = a === 2 && p.home === 'villa'; if (villa) p.home = 'a5'; for (const q of k) { q.cls = b; q.mut = 1; if (villa) { q.home = 'a5'; uusiPlan(q); } } uusiPlan(p);
  if (k.length) lapsille(p, b > a ? b === 2 ? fi('Kaikki halusi tulla meille leikkimään. Nekin, jotka ei ennen halunnut.') : fi('Sain uudet kengät ennen kuin vanhat meni rikki.') : a === 2 ? fi('Uusi huone on pienempi kuin vanha vaatehuone. Täällä kuulee, kun joku on kotona.') : fi('Aikuiset puhuu nyt keittiössä ovi kiinni. Siinä ovessa ei oo ennen ollut kiinni-asentoa.'));
  const l = shuffle(PEOPLE.filter(q => q !== p && !q.beast && q.age > 15 && (p.rel[q.id] || 0) > 14)), kylma = l.find(q => b < a ? q.cls > b : q.cls < b); if (kylma) { feel(kylma, p, b < a ? -12 : -5); kaiku(kylma, b < a ? fi`${p.name} ei tullut lounaalle. En kysynyt miksi. Tiesin.` : fi`${first(p)} tilasi isomman kahvin kuin ennen. Meillä oli aina sama koko.`); }
  if (me) jono(p, 'as' + a + b); else if (isStar(p) || Math.abs(a - b) > 1) fxCtx(null).log(b > a ? fi`${p.name} sai rahansa riittämään ja osti koko paketin kahvia.` : fi`${p.name} vaihtoi kahvilan termospulloon.`);
}
const nakee = (v, q) => { const V0 = !v.changed && VISION[v.id] || VISION_ROLE[v.role] || {}; return !q.changed && V0[q.id] || V0[q.role] || V0['c' + q.cls] || V0['*'] && V0['*'][q.ix % V0['*'].length] || ''; };
const ASEMA = {
  ylos: [fi('Keskituloinen'), fi('Kassalla huomaat, ettet laskenut summaa päässä. Huomaat sen vasta ulkona ja joudut hetkeksi pysähtymään.')], rikas: [fi('Rikas'), fi('Tilillä on luku, jota pitää katsoa kahdesti. Ihmiset alkoivat nauraa jutuillesi. Ne ovat samat jutut.')],
  alas: [fi('Niukka'), fi('Mikään ei näytä erilaiselta. Paitsi hinnat. Ja se, kuka soittaa takaisin.')], pudotus: [fi('Yhteinen porraskäytävä'), fi('Kutsut loppuivat samana iltana. Bussipysäkki oli lähempänä kuin muistit.')],
};
function asemaKortti(p, a, b) {
  const x = ASEMA[b > a ? b === 2 ? 'rikas' : 'ylos' : a === 2 ? 'pudotus' : 'alas'], l = PEOPLE.filter(q => q !== p && !q.beast).map(q => [q, nakee(q, p), !q.changed && VISION[q.id] || VISION_ROLE[q.role] || {}]).filter(([, t, V0]) => t && (p.changed || !V0[p.id])).sort((m, n) => (n[2]['c' + b] || n[2][p.role] ? 1 : 0) - (m[2]['c' + b] || m[2][p.role] ? 1 : 0)), R = []; for (const q of l) if (R.length < 3 && !R.some(r => r[1] === q[1])) R.push(q);
  A.dream(); kortti(p, { h: x[0], x: x[1], li: R.map(([q, t]) => [fi`${first(q)} näkee`, t]), sub: vuokra(p) ? fi`Vuokra tästä eteenpäin ${eur(vuokra(p))}. Kaupassa, junassa ja torilla on nyt eri vaihtoehdot.` : '', o: [] }); whoCard(p);
}

// ---------- Kortit ----------
function kortti(p, c) { // o: [teksti, tekijä]. Tekijä palauttaa tuloksen, tai ei mitään, jos se avaa seuraavan kortin itse.
  S.hold = Math.max(1, S.hold); if (document.pointerLockElement) document.exitPointerLock(); const e = $('card'); e.style.setProperty('--me', p.color); e.hidden = false; e.scrollTop = 0;
  e.innerHTML = `${c.kuka ? `<div class="strip">${eyes(c.kuka, 620, 92, 'r')}</div>` : ''}${c.h ? `<h2>${esc(c.h)}</h2>` : ''}<p class="story">${esc(c.x)}</p>${c.li && c.li.length ? `<ul class="puoli">${c.li.map(([a, b]) => `<li><small>${esc(a)}</small>${esc(b)}</li>`).join('')}</ul>` : ''}${c.sub ? `<p class="sub" style="margin-bottom:12px">${esc(c.sub)}</p>` : ''}<div class="opts">${c.o.length ? c.o.map((o, i) => `<button class="k"><b>${i + 1}</b>${esc(o[0])}</button>`).join('') : `<button class="k"><b>1</b>${fi`Jatka tätä elämää`}</button>`}</div>`;
  e.querySelectorAll('.opts button').forEach((b, i) => b.onclick = () => { if (!c.o.length) { A.click(); closeSheets(); save(); return; } S.t += 3; const t = c.o[i][1](); if (t) Array.isArray(t) ? result(...t) : result(t); }); A.tone(330, .4, 'sine', .14); A.tone(247, .6, 'sine', .12, .18);
}

// ---------- Vuokrapäivä ----------
const maksaVuokra = p => { const e = talous(p); p.money = sentit(p.money - e.a); e.a = e.s = 0; delete e.aika; e.q = (e.q || []).filter(x => x !== 'lasku'); A.coin(); };
const lainaaja = (p, x) => PEOPLE.filter(q => q !== p && !q.beast && q.age >= 18 && !velkaa(p, q) && q.money >= x * 1.5 && (q.rel[p.id] || 0) >= (q.cls === 2 ? 40 : 20)).sort((a, b) => (b.rel[p.id] || 0) - (a.rel[p.id] || 0))[0];
function lainaa(p, q, x) { const e = talous(p); x = Math.ceil(x); (e.y = e.y || {})[q.id] = x; p.money = sentit(p.money + x); q.money = sentit(q.money - x); feel(p, q, 8); fxCtx(p).echo(q, fi`${first(p)} kysyi rahaa lainaksi. Annoin. Hän katsoi koko ajan oven kahvaa.`); A.coin(); }
function omaVuokra(p) {
  const e = talous(p), t = tuki(p), r = vuokra(p), d = day(), par = pariOf(p), f = fxCtx(p); if (p.beast) return; p.money = sentit(p.money + t);
  if (p.age < 18) { const g = huoltaja(p); toast(fi`Viikkoraha, +${eur(t)}`); if (g && tili(g).a) say(fi('Sain viikkorahan. Se laskettiin kahdesti ennen kuin se annettiin.'), 'echo'); return; }
  for (const id in e.y || {}) { const q = BY[id]; if (!q) { delete e.y[id]; continue; } feel(q, p, -5); f.echo(q, fi`${first(p)} ei ole puhunut velasta. En minäkään. Se istuu pöydässä meidän kanssamme.`); }
  if (!r) { if (t) toast(fi`Tukipäivä, +${eur(t)}`); } else if (p.money >= r) { p.money = sentit(p.money - r); toast(t ? fi`Vuokrapäivä: sisään ${eur(t)}, ulos ${eur(r)}` : fi`Vuokrapäivä: ulos ${eur(r)}`); say(p.cls === 2 ? fi('Jokin maksettiin jostakin. Luulen niin.') : p.cls === 1 ? fi('Vuokra lähti. Loput on minun. Melkein.') : pickR([fi('Vuokra on maksettu. Nyt saa hengittää ulos.'), fi('Maksettu. Tilillä on taas pelkkää tilaa.')])); }
  else if (par && par.home === p.home && par.money >= r * 1.2) { par.money = sentit(par.money - r); f.echo(par, fi('Maksoin tällä kertaa molempien osan. En sanonut siitä mitään. Sanoin, että maito on loppu.')); feel(p, par, 4); toast(fi`${first(par)} maksoi vuokran`); say(fi('Vuokra oli jo maksettu. Kukaan ei sanonut, kuka sen maksoi.')); }
  else { e.a = sentit((e.a || 0) + r); if (!e.s) { e.s = 1; delete e.aika; lapsille(p, fi('Aikuinen luki kirjeen seisaaltaan ja laittoi sen sitten lehden alle.')); } e.sd = d; jono(p, 'lasku'); }
  if (e.v) { if (p.money >= e.v) { p.money = sentit(p.money - e.v); delete e.v; toast(fi('Pikavippi maksettu')); } else { e.v = Math.round(e.v * 1.25); say(fi`Pikavippi kasvoi yön aikana: ${eur(e.v)}. En ruokkinut sitä.`, 'echo'); } }
  if (!S.raha.vihje) { S.raha.vihje = 1; toast(TOUCH ? fi('Napauta rahasummaa: sieltä näkee, mihin se riittää') : fi('R avaa rahatilanteen')); } asema(p);
}
const KIRJE = [null, x => fi`Vuokrapäivä. Tililtä puuttuu ${eur(x)}. Kirje on ystävällinen. Se on ensimmäinen kirje.`, x => fi`Toinen kirje. "Häätömenettely aloitetaan huomenna, ellei ${eur(x)} ole tilillä." Kirjeessä on sama kukkakuvio kuin ensimmäisessä.`, x => fi`Kolmas kirje tulee lukkosepän kädessä. Hän odottaa rapussa ja katsoo kelloa. ${eur(x)}, nyt tai ei enää.`];
function laskuKortti(p) {
  const e = talous(p), x = e.a, f = fxCtx(p), o = [], q = lainaaja(p, x), h = isanta(p); if (!x) return; if (e.s >= 3 && p.money < x) return haatoKortti(p);
  if (p.money >= x) o.push([fi`Maksa ${eur(x)}`, () => { maksaVuokra(p); f.n(p, { o: 14 }); return fi('Maksettu. Kuitti menee laatikkoon, jossa on muita kuitteja. Ne pitävät toisilleen seuraa.'); }]);
  else {
    if (q) o.push([fi`Kysy lainaa: ${first(q)}`, () => { lainaa(p, q, x); maksaVuokra(p); f.n(p, { o: -6, s: 10 }); return fi`${first(q)} ei kysynyt, mihin. Se oli melkein pahempaa. Vuokra on maksettu, ja olet velkaa ${eur(velkaa(p, q))}.`; }]);
    if (!e.v) o.push([fi('Ota pikavippi'), () => { const v = Math.max(50, Math.ceil(x / 50) * 50); p.money += v; e.v = Math.round(v * 1.4); maksaVuokra(p); f.n(p, { o: -4 }); return fi`Rahat tulivat kolmessa minuutissa. Ensi vuokrapäivänä ne haluavat takaisin ${eur(e.v)}.`; }]);
  }
  if (e.s < 3 && p.cls === 0 && !e.kela) o.push([fi('Hae toimeentulotukea'), () => { e.kela = S.t + 1500; f.n(p, { o: -8, i: -6 }); return fi('Liite 7 puuttuu. Liite 7 on se liite, jossa kerrotaan, mitä puuttuu. Päätös tulee huomenna.'); }]);
  if (!e.aika && p.money < x) o.push([fi('Pyydä lisää aikaa'), () => { e.aika = 1; const ok = Math.random() < (h && (h.rel[p.id] || 0) > 20 ? .95 : .6); if (ok) e.sd = day() + 1; if (h) f.echo(h, ok ? fi`${p.name} pyysi päivän lisäaikaa. ${eur(x)}. Lounaani maksoi enemmän.` : fi`${p.name} pyysi lisäaikaa. Sanoin, että säännöt ovat samat kaikille. En ole koskaan tarvinnut niitä sääntöjä.`); return ok ? fi('"Yksi päivä. Poikkeuksellisesti." Päivä tuntuu viikonlopulta.') : fi('"Säännöt ovat samat kaikille." Sen sanoo aina joku, joka ei tarvitse niitä.'); }]);
  if (e.s > 2) o.push([fi('Anna avain lukkosepälle'), () => { haatoKortti(p); }]); else o.push([fi('Jätä kirje pöydälle'), () => { f.n(p, { o: -10 }); return fi('Kirje jää pöydälle. Se näkyy sängystä, jääkaapilta ja silmät kiinni.'); }]); kortti(p, { h: e.s > 1 ? fi('Häätövaroitus') : fi('Vuokra puuttuu'), x: KIRJE[Math.min(3, e.s || 1)](x), o, sub: fi`Tilillä ${eur(p.money)}.${h ? fi` Kirjeen on allekirjoittanut ${h.name}.` : ''}` });
}
function haato(p) { // palauttaa uuden kodin
  const e = talous(p), old = p.home, k = lapset(p), par = pariOf(p), to = k.length ? old === 'a6' ? 'a5' : 'a6' : old === 'villa' ? 'a5' : 'yomaja'; if (!['villa', 'yomaja'].includes(old)) e.oh = e.oh || old; e.v = Math.round((e.v || 0) + (e.a || 0)); e.a = e.s = 0; delete e.aika; e.q = (e.q || []).filter(x => x !== 'lasku');
  for (const q of [p, ...k, ...(par && par.home === old ? [par] : [])]) { q.home = to; q.mut = 1; q.housed = 0; uusiPlan(q); } if (k.length) p.bed = 0; lapsille(p, fi('Me muutettiin. Sain päättää, kumpi patja on mun. Ne oli ihan samanlaiset.')); if (to === 'yomaja' && ['tyoton', 'koditon', 'perija'].includes(p.role)) vaihda(p, 'koditon', { ...ULKONA, home: to }); asema(p); homeNames(); return to;
}
function vanhaanKotiin(p) { const e = talous(p), to = e.oh; if (!to) return; for (const q of [p, ...lapset(p)]) { q.home = to; q.mut = 1; uusiPlan(q); } delete e.oh; }
function kotiin(p) { const q = P[p.home], n = NODES[q.w && !q.lift ? q.door : (q.up ? P[q.up] : q).door]; if (p.pose !== 'stand') standUp(p); if (q.lift) { p.x = q.lift.x; p.z = q.lift.z; p.y = q.up ? q.y + .03 : FLOOR; p.place = q.id; S.look = p.yaw = q.lift.yaw; } else { p.x = n[0]; p.z = n[1]; p.y = FLOOR; p.place = null; } S.camP = null; }
function haatoKortti(p) {
  const nm = p.name, to = haato(p), f = fxCtx(p); f.n(p, { o: -30, s: -10 }); f.log(to === 'yomaja' ? fi`${nm} joutui jättämään kotinsa. Ikkunalle jäi kasvi.` : fi`${nm} muutti kiireessä pienempään. Hississä oli kolme laatikkoa ja yksi lamppu.`); kotiin(p);
  kortti(p, { h: fi('Kolmas kirje'), x: to === 'yomaja' ? fi('Lukko vaihdettiin kello yhdeksän. Tavarat mahtuivat kahteen kassiin. Toinen kassi oli puoliksi tyhjä. Yömajassa kysytään nimeä, ei syytä.') : to === 'a6' ? fi('Lukko vaihdettiin kello yhdeksän. Kaupunki löysi huoneen ullakolta: patjat, yksi ikkuna ja sama ovikello kuin muilla.') : fi('Lukko vaihdettiin kello yhdeksän. Viidennessä kerroksessa on huone, jossa kaikki seinät näkee yhtä aikaa.'), sub: fi`Rästistä tuli velkaa: ${eur(tili(p).v || 0)}.`, o: [] });
}

// ---------- Muiden viikko: kaupunki elää omaa talouttaan ----------
function muidenVuokra(me) {
  const f = fxCtx(null), l = PEOPLE.filter(p => p !== me && !p.beast && p.age >= 18), muu = p => !p.custom && (!isStar(p) || p.changed && tili(p).oli);
  for (const p of l) {
    const w = palkka(p), e = tili(p); if (w) { if (p.cls < 2 && (!isStar(p) || p.money < 500)) p.money = sentit(p.money + w * (.08 + Math.random() * .14)); if (e.a) { e.a = Math.max(0, Math.round(e.a - w * .4)); if (!e.a) e.s = 0; } if (e.v) e.v = Math.max(0, e.v - 60); if (e.l) e.l--; }
    else if (p.role === 'tyoton') { p.money = sentit(p.money - 30 - Math.random() * 18); if (p.money < 0) { p.money = sentit(1 + Math.random() * 6); const q = talous(p); q.a = (q.a || 0) + vuokra(p); q.s = (q.s || 0) + 1; if (q.s === 1) f.log(fi`${p.name} ei saanut vuokraa kokoon.`); if (q.s >= 3) { haato(p); kaiku(p, fi('Avain ei käynyt enää. Kokeilin kahdesti, koska niin tehdään.')); f.log(fi`${p.name} joutui jättämään kotinsa. Ikkunalle jäi kasvi.`); } } }
    else if (e.a) { e.a = Math.max(0, e.a - 30); if (!e.a) e.s = 0; } for (const id in e.y || {}) { const q = BY[id]; if (q && p.money > e.y[id] * 2) { q.money = sentit(q.money + e.y[id]); p.money = sentit(p.money - e.y[id]); delete e.y[id]; } } asema(p);
  }
  const ty = l.filter(p => p.role === 'tyoton' && muu(p)), ko = l.filter(p => p.role === 'koditon' && !p.housed && muu(p) && p.id !== 'reijo'), t = l.filter(p => ['toimisto', 'kassa'].includes(p.role) && !isStar(p) && !p.custom);
  for (const p of ko) if (Math.random() < .35) { const nm = p.name; vaihda(p, 'tyoton', { ...TYOTON, home: 'a6' }); kaiku(p, fi('Avain on uusi ja jäykkä. Kiersin sitä, vaikka ovi oli jo auki.')); f.log(fi`${nm} sai avaimen ullakkohuoneeseen.`); }
  const u = ty.find(() => Math.random() < .3); if (u) { palkkaa(u); f.log(fi`${u.name} sai puhelun, jossa sanottiin kyllä.`); } else if (ty.length < 3 && t.length > 2 && Math.random() < (S.flags.vuorot < 0 ? .4 : .22)) irtisano(pickR(t), 'npc');
}
function palkkaa(p, role) { const d = tili(p).oli && DEF(p.id), r = role || d && ROLES[d.role].pay && d.role || pickR(['kassa', 'toimisto']); if (p !== S.me || S.menu) vanhaanKotiin(p); vaihda(p, r, { home: p.home === 'yomaja' ? 'a5' : p.home }); const e = talous(p); e.hk = 0; e.q = (e.q || []).filter(k => k === 'lasku' || k === 'voitto'); asema(p); }

// Viidessä vuodessa ehtii löytää takaisin. news annettu: ennen vuosia. Ilman: vuosien jälkeen.
function rahaVuodet(news) {
  if (!S.raha) return; if (news) { for (const p of PEOPLE) if (tili(p).oli && ['tyoton', 'koditon'].includes(p.role) && p.age < 58 && Math.random() < .7) { palkkaa(p, DEF(p.id).role); news.push(fi`${p.name} palasi vanhaan työhönsä. Tuoli oli sama, tyyny uusi.`); } return; }
  const o = S.raha, n = {}; for (const id in o.p) if (BY[id]) for (const k of ['oli', 'lv', 'pudo', 'oh']) if (o.p[id][k]) (n[id] = n[id] || {})[k] = o.p[id][k]; S.raha = { n: day() + 2, lot: {}, ln: o.ln, vihje: o.vihje, p: n };
}

// ---------- Lotto ----------
V.kassa.push([fi('Täytä lottorivi'), p => p.age >= 18 && !(S.raha.lot || {})[p.id], { d: 4, m: -2, n: { i: 4 }, fx: 'lotto', t: fi('Seitsemän numeroa. Syntymäpäiviä, kengännumero ja yksi, joka vain tuntui hyvältä.') }]);
SFX.lotto = p => { S.raha.lot[p.id] = hour() < 20 ? day() : day() + 1; toast(fi('Arvonta on kello 20')); };
function arvonta(p, me) {
  const f = fxCtx(p), r = Math.random(), j = Math.min(.2, .02 + .012 * S.raha.ln++); delete S.raha.lot[p.id];
  if (r < j) { if (me) return jono(p, 'voitto'); p.money += VOITTO; const nm = p.name; talous(p).lv = 1; if (palkka(p) || p.role === 'tyoton') vaihda(p, 'perija', { job: fi('Lottovoittaja', p.g) }); kaiku(p, fi('Luin numerot kolme kertaa, viimeisen kerran ääneen. Kissa ei reagoinut. Minulla ei ole kissaa.')); f.log(fi`${nm} voitti lotossa ja osti ensimmäiseksi uudet sukat.`); asema(p); return; }
  const v = r < j + .1 ? 60 : r < j + .32 ? 4 : 0; p.money += v; if (!me) return; if (v) { toast(fi`Lotto: +${eur(v)}`); A.coin(); say(v > 9 ? fi('Kuusikymmentä euroa! Suunnittelin jo, mihin 240 000 menee. Aloitan pienemmästä.') : fi('Neljä euroa. Käytin kaksi. Olen siis ammattilainen.')); } else say(pickR([fi('Ei yhtään oikein. Sekin on harvinaista.'), fi('Yksi oikein. Kengännumero.'), fi('Ei tällä kertaa. Kaksi euroa ja kuusi tuntia toivoa. Hinta oli kohdallaan.')]), 'echo');
}
function voittoKortti(p) {
  const f = fxCtx(p), e = talous(p), saa = v => { p.money = sentit(p.money + v); e.lv = 1; delete e.pudo; A.coin(); if (palkka(p) || p.role === 'tyoton') jono(p, 'tyo'); asema(p); };
  A.dream(); kortti(p, { h: fi('Seitsemän oikein'), x: fi`Luet numerot kolme kertaa, viimeisen kerran ääneen. ${eur(VOITTO)}. Kahvi on yhä sama kahvi.`, o: [
    [fi('Kerro kaikille'), () => { saa(VOITTO); f.n(p, { s: 30, i: 24 }); const l = shuffle(PEOPLE.filter(q => q !== p && !q.beast && q.age > 15)).slice(0, 5); l.forEach((q, i) => { feel(q, p, 16); if (i < 2) f.echo(q, fi`${first(p)} voitti lotossa. Muistin yhtäkkiä, että olemme aina olleet läheisiä.`); }); f.log(fi`${p.name} voitti lotossa. Serkkuja ilmoittautui yksitoista.`); return fi('Puhelin soi iltaan asti. Kaikki ovat iloisia puolestasi, ja jokaisella on idea.'); }],
    [fi('Älä kerro kenellekään'), () => { saa(VOITTO); f.n(p, { o: 24, s: -12 }); return fi('Kannat sitä taskussa kuin kiveä, joka on kultaa. Kukaan ei kysy, miksi hymyilet bussissa.'); }],
    [fi('Anna puolet yömajalle'), () => { saa(VOITTO / 2); f.n(p, { s: 26, i: 20, o: 20 }); f.flag('yomaja', 1); f.n('reijo', { o: 24, i: 12 }); f.echo('reijo', fi('Yömajaan tuli uudet patjat ja lukko, joka aukeaa sisältä. Kukaan ei sanonut keneltä. Kaikki tiesivät.')); f.log(fi('Yömaja sai nimettömän lahjoituksen. Nimi tiedettiin iltaan mennessä.')); return fi('Puolet on yhä enemmän kuin osaat laskea. Yöllä nukut kuin joku, joka on tehnyt jotain.'); }]] });
}
const tyoKortti = p => kortti(p, { x: fi('Kello soi kuudelta. Sen ei tarvitsisi enää soida. Töissä odottavat samat ihmiset ja sama rikkinäinen tuoli.'), o: [
  [fi('Irtisanoudu'), () => { vaihda(p, 'perija', { job: fi('Lottovoittaja', p.g), bio: fi('Voitti lotossa ja heräsi silti kuudelta. Osti kahvinkeittimen, jossa on enemmän nappeja kuin entisessä työssä.') }); asema(p); fxCtx(p).n(p, { i: 20, s: -8 }); return fi('Pomo toivotti onnea ja kysyi lainaa. Kello soi huomennakin. Et muistanut ottaa sitä pois.'); }],
  [fi('Mene töihin niin kuin ennenkin'), () => { fxCtx(p).n(p, { s: 18, o: 14 }); return fi('Kukaan ei ymmärrä sitä. Tuoli on yhä rikki. Istut siihen ja tiedät, että voisit nousta.'); }]] });

// ---------- Työnhaku ----------
SFX.haku = (p, a, c) => { const e = talous(p); e.hk = (e.hk || 0) + .3 + .5 * (c.sc ?? .5); if (e.hk >= .95 || Math.random() < .2) { e.soi = S.t + 25; } else toast(fi('Hakemus lähti. Vastaus tulee, tai sitten ei.')); };
{ const tyo = p => p.role === 'tyoton' || p.role === 'koditon' && !!p.housed; for (const [k, l] of [['desk', fi('Lähetä työhakemus')], ['bench', fi('Selaa avoimia työpaikkoja')]]) for (const v of V[k]) if (v[0] === l) { v[1] = tyo; v[2].fx = 'haku'; } }
const PAIKAT = { kassa: ['marketta', 0], hoitaja: ['helena', 1], toimisto: ['helena', 1], kuski: ['veikko', 1], opettaja: ['juhani', 2] };
function paikat(p) { const d = tili(p).oli && DEF(p.id), oma = d && PAIKAT[d.role] ? [d.role] : [], l = shuffle(Object.keys(PAIKAT).filter(r => !oma.includes(r) && r !== 'kassa' && p.age >= ROLES[r].ages[0] && p.age <= ROLES[r].ages[1])); return [...oma, ...(oma.includes('kassa') ? [] : ['kassa']), ...l].slice(0, 3); }
function kutsuKortti(p) { kortti(p, { h: fi('Puhelin soi'), x: fi('"Hei, soitan hakemuksestasi. Olisiko sinulla hetki? Siis tänään. Siis nyt."'), o: paikat(p).map(r => [fi`Haastatteluun: ${lc(ROLES[r].job(p.g))}, ${eur(ROLES[r].pay * .5)} vuorosta`, () => { haastattelu(p, r); }]).concat([[fi('Kiitä ja sulje puhelin'), () => { talous(p).hk = .6; return fi('Klik. Hiljaisuus on tutumpaa.'); }]]) }); }
const HAASTIS = [
  [fi('"Kerro itsestäsi kolmella sanalla."'), ['suora', fi('"Täsmällinen, väsynyt, paikalla."')], ['nauru', fi('"Lasken huonosti."')], ['lempea', fi('"Kuuntelen ihmisiä mielelläni."')]],
  [fi('"Ansioluettelossa on aukko. Mitä teit silloin?"'), ['suora', fi('"Etsin töitä. Joka päivä."')], ['nauru', fi('"Se on siinä tuuletusta varten."')], ['hiljaa', fi('Anna aukon olla aukko')]],
  [fi('"Missä näet itsesi viiden vuoden päästä?"'), ['suora', fi('"Vuokrapäivässä, maksamassa."')], ['utelias', fi('"Missä sinä näit itsesi viisi vuotta sitten?"')], ['nauru', fi('"Peilissä, jos valo on hyvä."')]],
  [fi('"Mikä on suurin heikkoutesi?"'), ['suora', fi('"Sanon asiat suoraan."')], ['lempea', fi('"Kannan muidenkin kassit."')], ['hiljaa', fi('Mieti oikeasti, ja kauan')]],
  [fi('"Miksi juuri tämä työ?"'), ['suora', fi('"Vuokra. Ja täällä haisee hyvä kahvi."')], ['utelias', fi('"Miksi sinä tulet tänne maanantaisin?"')], ['lempea', fi('"Täällä sanotaan ihmisille huomenta."')]],
  [fi('"Paljonko haluaisit palkkaa?"'), ['suora', fi('"Saman kuin edellinen."')], ['nauru', fi('"Kaiken. Mutta sopii erissä."')], ['hiljaa', fi('Odota, että toinen sanoo ensin')]],
];
const KYNA = { 1: fi('Hän kirjoittaa jotain ja alleviivaa sen.'), 0: fi('Hän nyökkää. Se voi tarkoittaa mitä vain.'), '-1': fi('Kynä pysähtyy kesken sanan.') };
function haastattelu(p, role) {
  const [id, vaadi] = PAIKAT[role], raja = vaadi - (tili(p).oli && DEF(p.id).role === role ? 1 : 0), ok = q => q && q !== p && palkka(q) && !q.beast, q = ok(BY[id]) ? BY[id] : PEOPLE.filter(ok).sort((a, b) => b.cls - a.cls || b.age - a.age)[0], l = shuffle(HAASTIS).slice(0, 3); let n = 0, sum = (tili(p).hk || 0) > 1.2 ? 1 : 0, viime = '';
  const seur = () => {
    if (n < 3) { const k = l[n++]; kortti(p, { kuka: q, h: fi`Haastattelu ${n} / 3`, x: (viime ? viime + ' ' : '') + k[0], sub: knows(q) ? `${first(q)}: ${tasteText(q)}` : fi`Haastattelijana ${q.name}. Et tiedä, mistä hän pitää.`, o: k.slice(1).map(([s, t]) => [t, () => { const v = likes(q, s); sum += v; viime = KYNA[v]; seur(); }]) }); return; }
    const e = talous(p), f = fxCtx(p), sai = sum >= raja, job = lc(ROLES[role].job(p.g)); f.echo(q, sai ? fi`${p.name} istui tuolin reunalla ja vastasi kuin ihminen. Palkkasin.` : fi`${p.name} vastasi kaikkeen oikein, ja silti valitsin toisen. En osannut sanoa miksi. Kirjoitin "kokemus".`); e.hk = .5; if (sai) { palkkaa(p, role); f.log(fi`${p.name} sai töitä: ${job}.`); f.n(p, { o: 34, i: 16 }); A.dream(); } else f.n(p, { o: -14 });
    result(sai ? fi`"Aloitat huomenna." Kättelette. Vain toinen teistä tietää, että kämmen on märkä. Uusi työ: ${job}.` : fi('"Ilmoitamme kaikille hakijoille." Ovi sulkeutuu pehmeästi. Siinä on hyvä ovipumppu.'), sai ? '' : fi`Voit käydä ${q.name}-nimisen ihmisen nahoissa ja kuulla, mistä hän pitää. Seuraava haastattelu menee paremmin.`);
  }; seur();
}

// ---------- Esimies pyytää käymään ----------
function nostoKortti(p) {
  const e = talous(p), f = fxCtx(p); if (!YLEN[p.role]) return; if (e.yl === 1 && p.role === 'toimisto') { kortti(p, { h: fi('Ylin kerros'), x: fi('"Johtoryhmässä on tyhjä tuoli. Se on nahkaa." Hissi menee kerrokseen, jonka nappia et ole koskaan painanut.'), o: [[fi('Istu tuoliin'), () => { vaihda(p, 'johtaja', { job: fi('Johtoryhmän jäsen', p.g), bio: fi('Istuu tuolissa, joka on nahkaa. Entiset työkaverit lopettavat puheen, kun hissi aukeaa.') }); p.money += 15000; e.yl = 2; asema(p); f.log(fi`${p.name} nousi ylimpään kerrokseen. Näköala on hyvä, kahviseura huono.`); return fi('Tuoli on hyvä. Näköala on hyvä. Kukaan ei sano enää "moi", vaan "hyvää huomenta".'); }], [fi('Jää omaan tiimiin'), () => { e.yl = 2; f.n(p, { o: 24, s: 16 }); return fi('Hissi alas on nopeampi. Joku oli keittänyt kahvia ja jättänyt sinulle kupin.'); }]] }); return; }
  const t = YLEN[p.role](p.g), w = palkka(p); kortti(p, { h: fi('Esimies pyytää käymään'), x: fi('Mielessä käyvät kaikki virheet aakkosjärjestyksessä. "Kolme hyvää vuoroa peräkkäin. Olemme huomanneet." Kukaan ei ole ennen huomannut.'), o: [
    [fi`Ota ylennys: ${lc(t)}`, () => { p.pay = Math.round(w * 1.35); p.job = t; p.mut = 1; e.yl = 1; f.n(p, { o: 10 }); f.log(fi`${p.name} sai ylennyksen: ${lc(t)}.`); whoCard(p); asema(p); return fi`Uusi titteli ja samat kengät. Palkka nousi: ${eur(p.pay * .5)} vuorosta. Työkaverit vaihtavat puheenaihetta, kun tulet.`; }],
    [fi('Pyydä vain lisää palkkaa'), () => { const ok = Math.random() < .6; if (ok) { p.pay = Math.round(w * 1.15); p.mut = 1; asema(p); } f.n(p, { o: ok ? 14 : -4 }); return ok ? fi`Hiljaisuus. Sitten: "No, kai se sopii." ${eur(p.pay * .5)} vuorosta. Näin helppoa se oli koko ajan?` : fi('"Budjetti on jo suljettu." Budjetti on kuulemma ovi.'); }],
    [fi('Kiitä ja jatka niin kuin ennen'), () => { e.yl = 3; f.n(p, { o: 20, i: 8 }); return fi('Esimies ei ymmärtänyt. Sinä ymmärsit. Kävelet takaisin omalle paikallesi, ja se on yhä sinun.'); }]] });
}
function potkuKortti(p) { const h = isanta(p); irtisano(p, 'poissa'); fxCtx(p).n(p, { o: -24 }); kortti(p, { h: fi('Kolmas poissaolo'), x: fi('Kirje on lyhyt. "Kiitämme yhteisestä matkasta." Kulkukortti pyydetään palauttamaan. Hyvän mielen saa pitää.'), sub: h ? fi`${h.name} on ollut poissa yhtä monta kertaa. Hän sai kukkia.` : '', o: [] }); }

// ---------- Johtajan pöydällä on oikeiden ihmisten nimiä ----------
function rahaDec(p) {
  const l = PEOPLE.filter(q => q !== p && !q.beast && q.age >= 18), ha = l.find(q => tili(q).a > 0 && tili(q).s > 0);
  if (ha) { const x = tili(ha).a; return { t: fi('Häätölista'), x: fi`Listalla on yksi nimi: ${ha.name}, ${ha.job ? lc(ha.job) : ''}. Rästissä ${eur(x)}. Lista on tulostettu paperille, joka maksoi enemmän.`, a: [fi('Allekirjoita'), f => { const nm = ha.name; haato(ha); f.echo(ha, fi('Avain ei käynyt enää. Kokeilin kahdesti, koska niin tehdään.')); feel(ha, p, -40); f.log(fi`${nm} joutui jättämään kotinsa. Allekirjoitus oli lyhyt.`); }], b: [fi('Pyyhi velka'), f => { const e = talous(ha); e.a = e.s = 0; e.q = (e.q || []).filter(k => k !== 'lasku'); f.m(p, -x); feel(ha, p, 24); f.echo(ha, fi('Kirjeessä luki, ettei velkaa ole. Luin sen keittiössä, eteisessä ja vielä hississä.')); f.log(fi`${ha.name} sai kirjeen, jossa ei pyydetty mitään.`); }] }; }
  if (DECISIONS.some(d => !S.flags[d.id]) && Math.random() < .55) return null; const ok = q => q.id !== S.raha.dl && !q.custom, ty = l.filter(q => q.role === 'tyoton' && ok(q)), to = l.filter(q => ['toimisto', 'kassa', 'hoitaja'].includes(q.role) && ok(q)), q = ty.length && (Math.random() < .5 || !to.length) ? pickR(ty) : to.length ? pickR(to) : null; if (!q) return null; S.raha.dl = q.id;
  if (q.role === 'tyoton') return { t: fi('Avoin paikka'), x: fi`Hakemuksia on 214. Päällimmäisenä on ${q.name}, ${q.age} v. Kirjeessä on yksi kirjoitusvirhe ja yksi hyvä lause.`, a: [fi('Palkkaa'), f => { const nm = q.name; palkkaa(q); f.m(p, -2600); feel(q, p, 20); f.echo(q, fi('Puhelin soi ja joku sanoi "aloitat maanantaina". Pyysin sanomaan sen uudestaan, muka huonon linjan takia.')); f.log(fi`${nm} sai puhelun, jossa sanottiin kyllä.`); }], b: [fi('Seuraava'), f => { f.n(q, { o: -16 }); f.echo(q, fi('"Valinta ei tällä kertaa kohdistunut sinuun." Hyvä lause, silti.')); f.log(fi`${q.name} sai kohteliaan viestin.`); }] };
  return { t: fi('Säästölista'), x: fi`Listalla on yksi nimi: ${q.name}, ${lc(q.job)}. Säästö ${eur(palkka(q) * 230)} vuodessa. Bonuksesi riippuu listasta.`, a: [fi('Allekirjoita'), f => { irtisano(q, 'nimi'); f.m(p, 9000); feel(q, p, -36); }], b: [fi('Luovu omasta bonuksesta'), f => { f.m(p, -9000); f.n(q, { o: 14 }); f.echo(q, fi('Kaikki tiesivät listasta. Nimeäni ei sitten ollutkaan siinä. En tiedä, ketä kiittää.')); f.log(fi('Säästölista jäi allekirjoittamatta. Kukaan ei tiedä miksi.')); }] };
}

// ---------- Velasta puhutaan, tai ollaan puhumatta ----------
TOPICS.push(
  { t: fi('Maksa velka takaisin'), pri: 10, c: (p, q) => velkaa(p, q) > 0 && p.money >= velkaa(p, q), n: { o: 14, s: 6 }, q: { s: 8 }, rel: 14, say: (q, p) => { const v = velkaa(p, q); p.money = sentit(p.money - v); q.money = sentit(q.money + v); delete talous(p).y[q.id]; A.coin(); return fi('"En olisi kehdannut muistuttaa." Hän laskee rahat. Kahdesti.'); } },
  { t: fi('Anna velka anteeksi'), pri: 9, c: (p, q) => velkaa(q, p) > 0, n: { o: 12, s: 10 }, q: { o: 20, s: 10 }, rel: 24, say: (q, p) => { delete talous(q).y[p.id]; return fi('"Oletko varma?" Olet. Hartiat laskeutuvat molemmilla.'); } },
  { t: fi('Kysy rahojasi takaisin'), pri: 8, c: (p, q) => velkaa(q, p) > 0, n: { o: 6, s: -4 }, q: { o: -10 }, rel: -8, say: (q, p) => { const v = velkaa(q, p); if (q.money < v + 10) return fi('"Ensi viikolla. Ihan varmasti." Hän katsoo kenkiään. Kengätkin ovat vanhat.'); q.money = sentit(q.money - v); p.money = sentit(p.money + v); delete talous(q).y[p.id]; A.coin(); return fi('"Ai niin! Tietysti." Hän punastuu ja maksaa. Kolikoita on paljon.'); } },
  { t: fi('Pyydä lainaa'), pri: 7, c: (p, q) => p.age >= 18 && q.age >= 18 && !q.beast && !velkaa(p, q) && (tili(p).a > 0 || p.cls === 0 && p.money < 25 && p.role !== 'koditon'), n: { o: -6 }, q: {}, rel: -2, say: (q, p) => { const x = Math.max(20, tili(p).a || 0); if ((q.rel[p.id] || 0) >= (q.cls === 2 ? 40 : 20) && q.money >= x * 1.5) { lainaa(p, q, x); return fi`"Totta kai." ${eur(velkaa(p, q))} vaihtaa taskua. Kumpikaan ei sano summaa ääneen.`; } fxCtx(p).echo(q, fi`${first(p)} kysyi lainaa. Sanoin ei ja puhuin heti säästä.`); return q.cls === 2 ? fi('"Minulla on tapana, etten lainaa ystäville." Hyvä tietää, että olette ystäviä.') : fi('"Voi, juuri nyt on itselläkin vähän..." Hän ei keksi lauseelle loppua.'); } });
Object.assign(TT, {
  [fi('Maksa velka takaisin')]: () => fi('Sain rahat takaisin. Olin jo päättänyt, etten saa. Nyt en tiedä, mitä teen sillä päätöksellä.'), [fi('Anna velka anteeksi')]: () => fi('Hän sanoi, ettei tarvitse maksaa. Kiitin. Kotona itkin vähän, hyvästä syystä.'),
  [fi('Kysy rahojasi takaisin')]: () => fi('Hän kysyi rahoistaan. Olin harjoitellut vastauksen. Unohdin sen.'), [fi('Pyydä lainaa')]: () => fi('Hän kysyi rahaa. Näin, että hän oli kävellyt korttelin ympäri ensin.'),
});
CARDS.push(
  { who: p => p.role === 'tyoton', x: fi('Tuttu kysyy kahvijonossa: "No, mitä sä nykyään teet?"'), o: [[fi('"Etsin töitä. Kuuletko mistään?"'), f => { f.n(f.me, { o: 10, s: 10 }); talous(f.me).hk = (talous(f.me).hk || 0) + .35; return fi('Hän mietti oikeasti. "Voin kysyä meiltä." Jono liikkui, ja jokin muukin.'); }], [fi('"Kaikenlaista!"'), f => { f.n(f.me, { o: -8 }); return fi('"Niin mäkin!" hän sanoi. Kumpikaan ei ollut kysynyt eikä vastannut.'); }]] },
  { who: p => p.cls === 2 && p.age >= 18, x: fi('Sijoitusneuvoja soittaa. Hänellä on varma vihje. Hänen äänensä on ollut varma ennenkin.'), o: [[fi('Kaikki peliin'), f => { const p = f.me, ok = Math.random() < .45; p.money = Math.round(p.money * (ok ? 1.9 : .035)); if (!ok) { if (p.role === 'johtaja') vaihda(p, 'tyoton', { job: fi('Entinen johtaja', p.g), bio: fi('Kalenterissa on tilaa. Koko kalenteri on tilaa.') }); asema(p); f.log(fi`${p.name} menetti melkein kaiken yhdellä puhelulla.`); f.n(p, { o: -34 }); } else f.n(p, { o: 20 }); return ok ? fi('Luku melkein tuplaantui. Neuvoja sanoo "mitä minä sanoin". Hän sanoi sen onnekseen vain kerran.') : fi`Kurssi putosi ennen lounasta. Jäljelle jäi ${eur(p.money)}. Neuvojan numero ei ole enää käytössä.`; }], [fi('Pieni summa, uteliaisuudesta'), f => { const p = f.me, v = Math.round(p.money * .03 * (Math.random() < .5 ? 1 : -1)); p.money += v; return v > 0 ? fi`Voitto ${eur(v)}. Teitkö nyt töitä?` : fi`Tappio ${eur(-v)}. Joku toinen teki sillä voiton. Ehkä neuvoja.`; }], [fi('Lyö luuri korvaan'), f => { f.n(f.me, { o: 8 }); return fi('Hiljaisuus on ainoa sijoitus, joka ei soita takaisin.'); }]] },
  { who: p => tili(p).lv && p.cls === 2, x: fi('Ovella seisoo serkku, jota et ole koskaan tavannut. Hänellä on kakku ja liiketoimintasuunnitelma.'), o: [[fi('Sijoita kakkuun'), f => { f.m(f.me, -8000); f.n(f.me, { s: 20, r: 12 }); return fi('8 000 euroa. Kakku oli kuiva. Serkku oli mukava.'); }], [fi('Ota vain kakku'), f => { f.n(f.me, { r: 14, i: 8 }); return fi('Serkku lähti. Kakun alla oli toinen suunnitelma.'); }]] },
  { who: p => tili(p).pudo && p.cls < 2, x: fi('Vanha tuttu paremmilta illallisilta kävelee vastaan ja tutkii äkkiä puhelintaan.'), o: [[fi('Tervehdi nimeltä'), f => { f.n(f.me, { o: 16, s: 8 }); return fi('"Ai, sinä! En nähnyt!" Hän näki. Nyt hän näki myös, että sinä näit.'); }], [fi('Tutki sinäkin puhelintasi'), f => { f.n(f.me, { s: -8 }); return fi('Kaksi ihmistä, kaksi puhelinta, ei yhtään viestiä.'); }]] },
  { who: p => p.cls < 2 && p.age >= 18 && tili(p).l > 0, x: fi('Työkaveri viestittää: "Sanoin pomolle, että olit hammaslääkärissä. Olitko?"'), o: [[fi('"Kyllä. Koko suu."'), f => { talous(f.me).l = 0; f.n(f.me, { s: 10 }); return fi('Poissaolo katosi. Olet nyt velkaa yhden hammaslääkärin.'); }], [fi('"En. Olin väsynyt."'), f => { f.n(f.me, { o: 14, s: 8 }); return fi('Hetken päästä: "Niin mäkin aina." Kukaan ei ollut sanonut sitä ennen.'); }]] },
);

// ---------- Rahanäkymä ----------
function rahaUI() {
  const p = S.me; if (!p || p.beast || S.menu || S.fly || S.act || S.talk || S.drive || S.ride || S.swing || S.job || S.place || !$('card').hidden || !$('mini').hidden) return; if (!$('life').hidden) return closeSheets(); if (document.pointerLockElement) document.exitPointerLock(); closeSheets(); S.hold++;
  const e = $('life'), t = tili(p), r = vuokra(p), w = palkka(p), i = tuki(p), R = [], B = [], kid = p.age < 18, g = huoltaja(p), yo = p.home === 'yomaja' && (p.id !== 'reijo' || !!p.changed), up = yo ? fi('Töitä ei saa ilman osoitetta, eikä osoitetta ilman töitä. Siksi takuu pitää kerätä kolikoista.') : p.role === 'koditon' && !p.housed ? fi('Vuokraa ei ole. Se on ainoa vuokra, joka ei nouse.') : p.cls === 0 && !['tyoton', 'koditon'].includes(p.role) ? fi('Keskituloiseksi pääsee, kun tilillä on 700 € tai vuoropalkka ylittää 65 €, eikä velkaa ole.') : p.cls === 1 && !w && !['elake', 'kotona'].includes(p.role) ? fi('Kun tilillä on alle 100 €, asema putoaa.') : p.cls === 2 && p.role !== 'johtaja' ? p.home === 'villa' ? fi('Kun tilillä on alle 20 000 €, asema putoaa ja huvila jää taakse.') : fi('Kun tilillä on alle 20 000 €, asema putoaa.') : '';
  if (kid) R.push([fi('Viikkoraha'), `${eur(i)}, ${milloin()}`]); else {
    if (r) R.push([fi('Seuraava vuokra'), `${eur(r)}, ${milloin()}`]); if (i) R.push([p.role === 'elake' ? fi('Eläke') : p.cls === 2 ? fi('Tuotot') : fi('Tuki'), `${eur(i)}, ${milloin()}`]); if (w && p.role !== 'johtaja') R.push([fi('Palkka vuorosta'), eur(w * .5)]);
    if (t.a) R.push([fi('Vuokra rästissä'), eur(t.a), 1]); if (t.v) R.push([fi('Pikavippi ja vanhat velat'), eur(t.v), 1]); for (const id in t.y || {}) if (BY[id]) R.push([fi`Velkaa: ${BY[id].name}`, eur(t.y[id]), 1]); for (const q of PEOPLE) if (velkaa(q, p)) R.push([fi`Lainassa: ${q.name}`, eur(velkaa(q, p))]);
    if (w && p.cls < 2 && p.role !== 'taksi') R.push([fi('Poissaoloja'), `${t.l || 0} / 3`, t.l > 1]); if (t.kela) R.push([fi('Tukihakemus'), fi('käsittelyssä')]); if ((S.raha.lot || {})[p.id]) R.push([fi('Lottorivi'), fi('arvonta kello 20')]);
    if (t.a && p.money >= t.a) B.push([fi`Maksa rästit, ${eur(t.a)}`, () => { maksaVuokra(p); asema(p); }, 1]); if (t.v && p.money >= t.v) B.push([fi`Maksa vanhat velat, ${eur(t.v)}`, () => { p.money = sentit(p.money - t.v); delete talous(p).v; A.coin(); asema(p); }, 1]); if (t.a && p.money < t.a) B.push([fi('Avaa kirje'), () => { closeSheets(); laskuKortti(p); return 1; }, 1]);
    if (yo) B.push([fi`Vuokraa huone, takuu ${eur(TAKUU)}`, () => { if (p.money < TAKUU) return void nope(); p.money = sentit(p.money - TAKUU); const uk = t.oh || freeHome(); delete t.oh; if (p.role === 'koditon') vaihda(p, 'tyoton', { ...TYOTON, home: uk }); else { p.home = uk; p.mut = 1; uusiPlan(p); } A.coin(); toast(fi`Uusi osoite: ${P[p.home].name}`); say(fi('Avain on uusi ja jäykkä. Kiersin sitä, vaikka ovi oli jo auki.')); }]);
    if (t.oh && !yo && p.home !== t.oh) B.push([fi`Muuta takaisin vanhaan kotiin, takuu ${eur(TAKUU)}`, () => { if (p.money < TAKUU) return void nope(); p.money = sentit(p.money - TAKUU); vanhaanKotiin(p); A.coin(); toast(fi`Uusi osoite: ${P[p.home].name}`); lapsille(p, fi('Mun huone tunsi mut heti. Tarrat oli yhä sängyn alla.')); say(fi('Seinässä on yhä samat reiät samoille tauluille.')); }]);
    if (p.cls === 2 && p.home !== 'villa' && p.money >= SIIPI * 1.1) B.push([fi`Osta huvilasta siipi, ${eur(SIIPI)}`, () => { p.money -= SIIPI; for (const q of [p, ...lapset(p)]) { q.home = 'villa'; q.mut = 1; uusiPlan(q); } A.coin(); toast(fi`Uusi osoite: ${P.villa.name}`); }]);
    if (w && p.role !== 'taksi') B.push([fi('Irtisanoudu'), b => { if (!b.dataset.a) { b.dataset.a = 1; b.textContent = fi('Varmasti? Huomenna kello soi turhaan.'); return 1; } closeSheets(); const jo = p.role === 'johtaja'; irtisano(p, 'oma'); S.hold++; result(jo ? fi('Hallitus kiitti ja kysyi, kuka nyt päättää. Sanoit, ettet tiedä. Se oli helpoin päätöksesi.') : fi('Ovi sulkeutui takanasi, ja kello oli vasta puoli kymmenen.')); return 1; }]);
  }
  const nope = () => { A.bad(); const s = e.querySelector('header .sub'); s.textContent = fi`Rahat eivät riitä: ${eur(p.money)}`; s.classList.add('puute'); };
  e.hidden = false; e.scrollTop = 0; e.innerHTML = `<header><h2>${kid ? fi('Säästöpossu') : fi('Raha')}</h2><span class="sub">${CLS[p.cls]}</span></header><p class="saldo">${eur(p.money)}</p><div class="tili">${R.map(([a, b, x]) => `<span>${esc(a)}</span><b class="${x ? 'puute' : ''}">${esc(b)}</b>`).join('')}</div>${kid ? `<p class="sub" style="margin-bottom:14px">${g && tili(g).a ? fi('Aikuiset sanovat, että kaikki on hyvin. He sanovat sen vähän liian nopeasti.') : fi('Aikuisten rahat ovat aikuisten asia. Niin ne sanovat ja sulkevat oven.')}</p>` : up ? `<p class="sub" style="margin-bottom:14px">${up}</p>` : ''}${B.map((b, j) => `<button class="pickbtn${b[2] ? ' hot' : ''}" data-r="${j}" style="margin-bottom:8px;justify-content:center">${esc(b[0])}</button>`).join('')}<button class="pickbtn" data-pois style="justify-content:center">${fi`Takaisin`}</button>`;
  e.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { A.click(); const m0 = p.money, h0 = p.home; if (!B[+b.dataset.r][1](b) && (p.money !== m0 || p.home !== h0)) { closeSheets(); rahaUI(); save(); } }); e.querySelector('[data-pois]').onclick = closeSheets;
}

// ---------- Kello ----------
function rahaTulo(p) { S.meT = S.t; const e = tili(p); if (e.a) { e.s = Math.min(2, e.s || 1); e.sd = day(); jono(p, 'lasku'); } } // astuit ihmiseen, jolla on kirje pöydällä
let rahaT = 0; function rahaStep(dt, live0) {
  if ((rahaT -= dt) > 0 || !S.raha || S.fly) return; rahaT = .4; const p = live0 ? S.me : null, d = day(), h = hour(), kiire = p && (S.hold > 0 || S.act || S.drive || S.ride || S.swing || S.job || S.place || S.epi || S.swim || S.skate || anySheet());
  for (const id in S.raha.lot) if (!BY[id]) delete S.raha.lot[id]; else if ((d > S.raha.lot[id] || d === S.raha.lot[id] && h >= 20) && (BY[id] !== p || !kiire)) arvonta(BY[id], BY[id] === p);
  if (kiire) return; if (d > S.raha.n || d === S.raha.n && h >= 9) { S.raha.n = d + RVALI; const uusi = p && S.t - (S.meT || 0) < 420 && S.lived; muidenVuokra(uusi ? null : p); if (p && !uusi) omaVuokra(p); if (S.menu) roster(); return; }
  for (const id in S.raha.p) { const e = S.raha.p[id], q = BY[id]; if (q && e.kela && S.t >= e.kela) { delete e.kela; q.money = sentit(q.money + 90); if (q === p) { toast(fi`Toimeentulotuki, +${eur(90)}`); say(fi('Päätös tuli. Se oli myönteinen ja neljä sivua pitkä.')); } } }
  if (!p || p.beast) return; const e = tili(p); if (e.a && d > e.sd && h >= 9 && !(e.s === 2 && e.kela)) { e.sd = d; e.s++; jono(p, 'lasku'); } if (e.soi && S.t >= e.soi) { delete e.soi; if (p.role === 'tyoton' || p.housed) jono(p, 'kutsu'); }
  const k = e.q && e.q[0]; if (!k || e.odota > S.t) return; e.q.shift(); S.cardT = Math.max(S.cardT, 30); $('intro').classList.remove('on'); if (S.auto) toggleAuto();
  if (k === 'lasku') laskuKortti(p); else if (k === 'potkut') { if (palkka(p)) potkuKortti(p); } else if (k === 'nosto') nostoKortti(p); else if (k === 'kutsu') kutsuKortti(p); else if (k === 'voitto') voittoKortti(p); else if (k === 'tyo') { if (palkka(p) || p.role === 'tyoton') tyoKortti(p); } else if (k.startsWith('as')) { if (p.cls === +k[3]) asemaKortti(p, +k[2], +k[3]); }
}
