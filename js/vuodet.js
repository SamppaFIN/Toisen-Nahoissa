// Toisen nahoissa: vuodet. Ihmiset kasvavat, asema vaihtuu, joku lähtee ja joku tulee.
'use strict';

const HOUSE = { // kodittoman elämä avaimen jälkeen
  plan: [[0, 'H:bed', 'Nukkuu omassa kodissa'], [7.4, 'H:stove', 'Keittää kahvin itse'], [9, 'puisto:penkki', 'Kuuntelee lintuja'], [11, 'yomaja:keitto', 'Käy moikkaamassa yömajalla'], [13, 'kauppa:hylly', 'Kaupassa, ihan listan kanssa'], [15, 'tori:penkki', 'Istuu torilla, koska haluaa'], [17, 'H:stove', 'Perunat kiehumaan'], [19, 'H:table', 'Ilta omassa pöydässä'], [21.5, 'H:bed', 'Nukkumaan, ovi lukossa']],
  dream: ['Omannäköinen koti', ['Hanki kotiin jotain omaa', 'sisustus'], ['Nuku yö omassa kodissa', 'omauni'], ['Kerro jollekin, missä asut', 'juttu']],
  think: ['Avain on taskussa. Tarkistin. On se vieläkin.', 'Ovessa on postiluukku. Siitä tuli mainos. Luin sen kokonaan.', 'Voin sulkea oven. Voin myös olla sulkematta.', 'Täällä kuulee sateen, muttei tunne sitä.'],
};
const EPI2 = { reijo: 'Kaksi kuppia kaapissa ja kasvi ikkunalla. Joku koputti, ja hän sai sanoa: "Tule sisään." Hän sanoi sen varmuuden vuoksi kahdesti.' };
function giveHome(p) { p.home = 'a6'; p.housed = p.mut = 1; p.bed = 0; p.job = p.id === 'reijo' ? 'Entinen sahamies' : 'Uusi vuokralainen'; p.bio = 'Asuu kerrostalon ullakolla. Avain on taskussa, ja hän tarkistaa sen yhä monta kertaa päivässä.'; p.think = HOUSE.think; p._plan = null; p.plan = null; }

// a = ikä, josta alkaen. ok = ehto. Ensimmäinen sopiva samasta iästä voittaa.
const ever = id => !!S.ever[id];
const FUT = {
  aino: [
    { a: 13, role: 'oppilas', job: 'Seiskaluokkalainen', look: { hs: 'poninhanta', shirt: '#4a6fa5' }, bio: 'Kiipeilyteline on enää kiipeilyteline. Melkein aina.', think: ['Näin eilen telineellä jotain vihreää. Se oli muovipussi. Varmaan.', 'Äiti kysyy, miten koulussa meni. Vastaan "ihan ok". Se on pitkä vastaus.', 'Vilkutan junalle enää vain, jos kukaan ei katso.', 'Kaikki muut tietää, miten käsiä pidetään, kun kävelee.'], news: 'Aino täytti kolmetoista. Hän vilkuttaa junalle enää vain, jos kukaan ei katso.' },
    { a: 18, role: 'lukio', job: 'Abiturientti', look: { hs: 'pitka', shirt: '#c98f35' }, bio: 'Lukee kirjoituksiin samassa koulussa, jonka ikkunasta katsoi junaa tokaluokalla.', think: ['Kolme viikkoa kirjoituksiin. Järvi näkyy yhä ikkunasta.', 'Äiti on lyhyempi kuin minä. Milloin se tapahtui?', 'Opo kysyi, mitä haluan. Sanoin: raiteita. Hän kirjoitti "raideala".'], news: 'Aino Koski lukee kirjoituksiin. Opolle hän sanoi haluavansa ajaa junaa.' },
    { a: 23, role: 'kuski', cls: 1, job: 'Junankuljettaja', look: { hs: 'lakki' }, money: 1900, bio: 'Soittaa torvea täsmälleen siinä kohdassa, jossa ennen itse vilkutti. Joku vilkuttaa aina takaisin.', think: ['Hytin seinässä on naula, johon joku jätti lakin. En ota sitä pois.', 'Pikkupoika vilkutti. Soitin torvea. Hänen päivänsä on nyt eri päivä.', 'Jarruta ennen kuin tarvitsee. Se kulkee perintönä.', 'Telineellä oli aamusumussa jotain vihreää. Soitin varmuuden vuoksi.'], news: 'Aino Koski ajoi ensimmäisen vuoronsa. Kahvi ei läikkynyt.' },
  ],
  max: [
    { a: 22, ok: () => ever('max'), role: 'muusikko', cls: 0, home: 'a4', job: 'Rumpali', money: 240, look: { hs: 'pitka', shirt: '#3f8f8a' }, bio: 'Muutti huvilasta kimppakämppään ja nukkuu paremmin kuin koskaan. Soittaa Kaislan bändissä tahtia, jota kukaan ei kuvaa.', think: ['Vuokra on perjantaina. Maksan sen itse. Se on hullua ja mahtavaa.', 'Seuraajia nolla. Yleisöä yksitoista.', 'Äiti tuli keikalle. Taputti väärässä kohdassa. Paras keikka.'], news: 'Max Rautaheimo muutti huvilasta kimppakämppään ja vaihtoi puhelimen rumpukapuloihin.' },
    { a: 22, role: 'perija', cls: 2, job: 'Perijä ja vaikuttaja', look: { shirt: '#f0e6d2' }, bio: 'Seuraajia kaksi miljoonaa. Talossa on edelleen kaksitoista huonetta.', news: 'Max Rautaheimon syntymäpäivä lähetettiin suorana. Kakku oli mainos.' },
    { a: 32, ok: () => !ever('max'), role: 'johtaja', cls: 2, job: 'Toimitusjohtaja', bio: 'Istuu äitinsä tuolissa ja katsoo samasta ikkunasta. Tuolia ei ole vaihdettu.', news: 'Max Rautaheimo peri äitinsä tuolin. Ja kalenterin.' },
  ],
  kaisla: [
    { a: 28, ok: () => ever('kaisla'), role: 'muusikko', cls: 1, job: 'Muusikko', money: 2600, bio: '"Muiden kuitit" soi kaupan kaiuttimista. Torilla Kaisla käy silti, koska siellä on paras kaiku.', news: 'Kaislan biisi soi radiossa. Sinä päivänä juna jarrutti D-duurissa.' },
    { a: 28, role: 'muusikko', bio: 'Viisi vuotta lisää torilla. Kertosäe on yhä melkein valmis.', news: 'Kaisla soittaa yhä torilla. Kotelossa on eri kolikot.' },
    { a: 38, ok: () => ever('kaisla'), role: 'opettaja', cls: 1, job: 'Musiikinopettaja', bio: 'Opettaa koulussa rytmiä. Väärässä kohdassa taputtamisesta saa kympin.', news: 'Kaisla Vuori alkoi opettaa musiikkia. Väärässä kohdassa taputtamisesta saa kympin.' },
  ],
  amina: [
    { a: 31, ok: () => ever('amina'), role: 'hoitaja', cls: 1, job: 'Lääkäri', pay: 340, money: 4200, look: { shirt: '#f1f4f2', pants: '#38506b' }, bio: 'Valkoinen takki on naulassa oven vieressä. Häneltä kysytään yhä hedelmäkoodeja.', think: ['Tuo ihminen pitelee kylkeään. Nyt saan mennä kysymään.', 'Banaani 4011. Sitä ei unohda koskaan.', 'Kahdella pisteellä yli. Kahdella!', 'Potilas sanoi "neiti". Sanoin "tohtori". Sitten naurettiin.'], news: 'Amina Warsame sai valkoisen takin. Isä kertoi sen jokaiselle asiakkaalleen.' },
    { a: 31, role: 'kassa', cls: 1, job: 'Myymälävastaava', pay: 130, bio: 'Jäi kahdesta pisteestä silläkin kerralla. Hoitaa nyt koko kauppaa ja lukee yhä öisin.', news: 'Amina Warsamesta tuli myymälävastaava. Lääkiksen kirjat ovat yhä hyllyssä.' },
    { a: 41, ok: p => p.role === 'kassa', role: 'hoitaja', cls: 1, job: 'Lääkäri', pay: 340, money: 4200, look: { shirt: '#f1f4f2', pants: '#38506b' }, bio: 'Aloitti opinnot, kun muut sanoivat, että on myöhäistä. Ei ollut.', news: 'Amina Warsame valmistui lääkäriksi nelikymppisenä. Isä itki taksissa.' },
  ],
  sanna: [
    { a: 39, ok: () => S.flags.hoito > 0 || ever('sanna'), role: 'hoitaja', cls: 1, job: 'Osastonhoitaja', pay: 168, money: 900, bio: 'Tekee vuorolistat itse ja laittaa jokaiselle vapaan viikonlopun. Muistaa nykyään syödä.', news: 'Sanna Koskesta tuli osastonhoitaja. Ensimmäiseksi hän lopetti tuplavuorot.' },
    { a: 39, role: 'hoitaja', bio: 'Selkä ilmoittaa sään. Vuorolista on pidempi kuin viisi vuotta sitten.', news: 'Sanna Koski tekee yhä tuplavuoroa. Selkä on alkanut kommentoida.' },
  ],
  juhani: [
    { a: 46, role: 'opettaja', job: 'Rehtori', pay: 178, bio: 'Kirjoittaa budjetteja ja käy salaa pitämässä äidinkielen tunteja.', news: 'Juhani Mäestä tuli rehtori. Hän karkaa yhä tunneille.' },
    { a: 66, role: 'elake', job: 'Eläkkeellä oleva opettaja', bio: 'Puoli kaupunkia tervehtii häntä opeksi ja istuu yhä suorassa.', news: 'Juhani Mäki jäi eläkkeelle. Viimeinen kello soi viisi minuuttia yli, kukaan ei lähtenyt.' },
  ],
  helena: [
    { a: 57, ok: () => ever('helena'), role: 'johtaja', bio: 'Keskiviikkoisin kalenterissa lukee "riisi". Se ei ole koodi.', news: 'Helena Rautaheimo lopetti kokoukset kello neljältä. Kurssi ei huomannut.' },
    { a: 57, role: 'johtaja', bio: 'Allekirjoitus on lyhentynyt vuosien mittaan. Siitä erottaa enää H:n.', news: 'Helena Rautaheimo osti melkein koko naapurikaupungin.' },
    { a: 67, role: 'elake', cls: 2, job: 'Eläkkeellä oleva johtaja', look: { shirt: '#8d5a8f', pants: '#5a4a58' }, bio: 'Istuu torin penkillä ja opettelee istumaan. Tänään meni jo kymmenen minuuttia.', news: 'Helena Rautaheimo jäi eläkkeelle ja osti oman bussilipun.' },
  ],
  veikko: [
    { a: 63, role: 'elake', cls: 1, job: 'Eläkkeellä oleva junankuljettaja', look: { hs: 'lyhyt', shirt: '#5d7a52', pants: '#4a443d' }, bio: 'Käy asemalla joka aamu tarkistamassa, että kello on oikeassa. Kukaan ei ole pyytänyt.', think: ['Kello on 24 sekuntia edellä. Ilmoitin siitä. Taas.', 'Nyt minä olen se, joka vilkuttaa.', 'Tuo kuljettaja jarruttaa liian myöhään. Oppii vielä.', 'Aamuviideltä herään silti. Keitän kahvin ja kuuntelen, lähteekö juna ajallaan.'], news: 'Veikko Lahtinen jäi eläkkeelle. Lakki jäi naulaan ohjaamon seinälle.' },
  ],
  reijo: [
    { a: 66, ok: p => p.housed, role: 'elake', cls: 0, job: 'Entinen sahamies', look: { hs: 'lyhyt', shirt: '#4a6fa5' }, bio: 'Kukkaruukkuja on seitsemän. Linnuilla on oma lauta ikkunan alla.', news: 'Reijo Nurmi sai eläkepäätöksen omaan postiluukkuunsa.' },
    { a: 66, role: 'koditon', bio: 'Sama penkki, uusi kaide. Tuntee jo kolmannen sukupolven västäräkit.', news: 'Reijo Nurmi odottaa asuntoa. Jono on liikkunut kaksi sijaa.' },
  ],
  elma: [{ a: 86, role: 'elake', bio: 'Nimet karkaavat, mutta laulut jäävät. Erkki auttaa hakemaan.', news: 'Elma Lahtela täytti 86. Kakkuun mahtui seitsemän kynttilää, ja sekin riitti.' }],
};
const LAST = { elma: 'Elma Lahtela nukahti keinutuoliin kesken silmukan. Laiturin penkillä ei ole enää tyhjää paikkaa.' };

const STEM = { veikko: 'Veik' };
// Puhuuko teksti ihmisestä, joka on poissa tai jo aivan toinen?
const stale = t => CAST.some(c => (S.gone.includes(c.id) || BY[c.id] && BY[c.id].changed) && t.includes(STEM[c.id] || c.name.split(' ')[0]));
const seesBench = p => p.id === 'elma' || S.gone.includes('elma') && (p.id === 'aino' || (p.rel.elma || 0) > 8);

function rebuild(p) { scene.remove(p.group); p.group.traverse(o => o.geometry && o.geometry.dispose()); p.h = bodyHeight(p); p.scale = p.h / 1.72; p.pace = paceOf(p); makeBody(p); }
function redream(p) { p.dream = p.housed && p.role === 'koditon' ? HOUSE.dream : ROLES[p.role].dream; p.done = {}; p.redream = 1; delete S.fulfilled[p.id]; }
function become(p, o) { // uusi elämänvaihe
  const role = o.role || p.role, moved = role !== p.role, R = ROLES[role], grown = p.age - o.n < 13 && p.age >= 13; if (o.cls != null) p.cls = o.cls; p.mut = 1;
  if (moved || grown) {
    p.role = role; p.changed = 1; p.shift = undefined; p.own = R.own; p.think = o.think || R.think; p.pay = o.pay; const l = ROLE_LOOK[role] || {}, was = p.uniform || ROLE_LOOK[o.from]; if (moved) { p.shirt = l.shirt || (was ? pickR(PAL.shirt) : p.shirt); p.pants = l.pants || (was ? pickR(PAL.pants) : p.pants); if (l.hs) p.hs = l.hs; else if (['lakki', 'pipo'].includes(p.hs)) p.hs = pickR(HS[p.g]); p.money = Math.max(p.money, R.money[p.cls] || 0); } if (p.hs === 'letit') p.hs = 'poninhanta';
  } else { if (o.think) p.think = o.think; if (o.pay) p.pay = o.pay; }
  p.job = o.job || (moved || grown ? R.job(p.g) : p.job); if (o.money) p.money = Math.max(p.money, o.money); if (o.home) p.home = o.home; else if (p.cls === 2) p.home = 'villa'; else if (p.home === 'villa') p.home = 'a5'; else if (moved && p.home === 'yomaja' && role !== 'koditon') p.home = 'a5'; if (o.look) Object.assign(p, o.look);
  p.bio = o.bio || (isStar(p) && !moved ? p.bio : `${p.job}, ${p.age} vuotta. ${['Rahat riittävät, jos ei tapahdu mitään.', 'Arki pyörii. Joskus sen huomaa.', 'Rahaa on enemmän kuin syitä käyttää sitä.'][p.cls]}`); if (moved || grown || S.fulfilled[p.id]) redream(p); p._plan = null;
}
function fate(p, n) { // muiden kohtalo: ikä pakottaa, onni ja unelmat ohjaavat
  const a = p.age, e = ever(p.id), r = Math.random(), nm = p.name, star = isStar(p), go = (role, news, cls, x) => { const from = p.role; become(p, { role, cls, n, from, ...x }); return news; };
  if (a < 16) return a - n < 13 && a >= 13 ? go('oppilas', pickR([`${nm} siirtyi yläkouluun eikä enää juokse käytävillä.`, `${nm} on nyt yläkoulussa. Lohikäärmettä ei ole kuulemma koskaan ollutkaan.`, `${nm} kasvoi vuodessa neljä kokoa kenkiä.`]), null, { job: 'Yläkoululainen' }) : null; if (a < 20 && ['oppilas', 'lukio'].includes(p.role)) return p.role === 'lukio' ? null : go('lukio', pickR([`${nm} aloitti lukion ja alkoi vastata "joo".`, `${nm} on lukiossa ja nukkuu lauantait.`, `${nm} aloitti lukion. Huoneen ovi on ollut siitä asti kiinni.`, `${nm} valitsi lukion ja kitaran, tässä järjestyksessä.`]));
  if (['oppilas', 'lukio'].includes(p.role)) { if (p.cls === 2) return go(e ? 'opettaja' : 'perija', e ? `${nm} hylkäsi perheyrityksen ja ryhtyi opettajaksi.` : `${nm} täytti vuosia veneellä, jonka nimi on ${first(p)}.`, e ? 1 : 2); const up = p.cls === 1 || e || r < .25; const role = up ? pickR(a >= 24 ? ['toimisto', 'opettaja', 'kuski', 'hoitaja'] : ['toimisto', 'kuski', 'hoitaja']) : pickR(['kassa', 'hoitaja', 'muusikko', 'kassa', 'tyoton']); return go(role, role === 'tyoton' ? `${nm} etsii ensimmäistä työpaikkaansa. Vaaditaan viiden vuoden kokemus.` : pickR([`${nm} sai ensimmäisen oikean työnsä: ${ROLES[role].job(p.g).toLowerCase()}.`, `${nm} muutti omilleen. Ammatti: ${ROLES[role].job(p.g).toLowerCase()}. Keittiössä on yksi kattila.`, `${nm} osti ensimmäisen pyykkitelineensä. Ammatti: ${ROLES[role].job(p.g).toLowerCase()}.`]), up ? 1 : 0, { home: freeHome() }); }
  if (a >= 65 && !['elake', 'koditon', 'muusikko'].includes(p.role)) return go('elake', pickR([`${nm} jäi eläkkeelle ja osti kalenterin, jossa ei lue mitään.`, `${nm} jäi eläkkeelle. Läksiäiskakussa oli väärä nimi, mutta kakku oli hyvä.`, `${nm} jäi eläkkeelle ja heräsi silti kuudelta.`, `${nm} jäi eläkkeelle ja löysi kaapista vanhat luistimet.`])); if (star) return null;
  if (p.role === 'tyoton' && (e || r < .35)) return go(p.age >= 24 && e ? 'toimisto' : 'kassa', `${nm} sai puhelun, jossa sanottiin kyllä.`, e ? 1 : p.cls); if (p.role === 'koditon' && e) return go('tyoton', `${nm} etsii töitä omasta osoitteesta käsin.`, 0, { home: p.home }); if (p.role === 'perija' && (e || a >= 34)) return e ? go('opettaja', `${nm} lahjoitti veneensä ja ryhtyi opettajaksi.`, 1) : go('johtaja', `${nm} perusti yhtiön, jonka toimiala on visio.`, 2);
  if (p.cls === 0 && e && p.role !== 'elake') return go(p.role, `${nm} maksoi viimeisen velkansa ja söi munkin sen kunniaksi.`, 1, { money: 1100 }); if (['toimisto', 'kassa'].includes(p.role) && !e && a < 63 && r < (S.flags.vuorot < 0 ? .3 : .13)) return go('tyoton', `${nm} menetti työnsä. Sähköpostissa luki "tehostimme".`, 0); if (p.role === 'toimisto' && e && p.cls === 1 && a >= 30) return go('johtaja', `${nm} nousi ylimpään kerrokseen. Näköala on hyvä, kahviseura huono.`, 2); return null;
}
const HOMES = { a1: [['elma'], 'Ensimmäinen kerros'], a2: [['aino', 'sanna'], 'Toinen kerros'], a3: [['veikko'], 'Kolmas kerros'], a4: null, a5: null, a6: null };
function freeHome() { const n = Object.fromEntries(Object.keys(HOMES).map(k => [k, PEOPLE.filter(p => p.home === k).length * (k === 'a6' ? 2 : 1)])); return Object.keys(n).sort((a, b) => n[a] - n[b])[0]; }
function homeNames() { for (const k in HOMES) if (HOMES[k] && !HOMES[k][0].some(id => BY[id] && BY[id].home === k)) P[k].name = HOMES[k][1]; }
function farewell(p) { if (p.driving) leaveCab(p); release(p); scene.remove(p.group); PEOPLE.splice(PEOPLE.indexOf(p), 1); delete BY[p.id]; S.gone.push(p.id); S.memo.push([p.name, p.age]); }
function newcomer() {
  const par = pickR(PEOPLE.filter(p => (p !== S.me && !isStar(p) || pariOf(p)) && !p.beast && p.age > 26 && p.age < 46 && p.role !== 'koditon' && (p.kids || 0) < 2)) || null, g = pickR(['n', 'm', 'n', 'm', 'x']), used = PEOPLE.map(first), sur = par && par.name.split(' ').slice(1).join(' ') || pickR(NIMET.suku), name = (pickR(NIMET[g].filter(n => !used.includes(n))) || 'Ilo') + ' ' + sur, cls = par ? par.cls : pickR([0, 1, 1]), age = 7 + Math.floor(Math.random() * 3), rec = { id: 'u' + Date.now().toString(36) + PEOPLE.length, name, age, g, cls, role: 'oppilas', skin: par ? par.skin : undefined };
  const p = generate(rec); p.rec = rec; p.ix = Math.max(...PEOPLE.map(q => q === p ? 0 : q.ix)) + 1; if (par) { p.home = par.home; par.kids = (par.kids || 0) + 1; par.mut = 1; for (const v of [par, pariOf(par)]) if (v) { feel(v, p, 95); feel(p, v, 92); } } else if (cls < 2) p.home = freeHome(); p.echoes = []; p.mut = 1; p.bio = (par ? `Vanhempi: ${par.name}. ` : 'Muutti juuri kaupunkiin. ') + 'On jo huomannut, että koulun kiipeilytelineellä on joku.'; return pickR([`${name} aloitti koulun${par ? '' : ' uutena oppilaana'} ja kysyi heti, miksi telineellä on lohikäärme.`, `${name} on ekaluokalla. Reppu on isompi kuin kantaja.`, `${name} menetti ensimmäisen hampaansa ja sai siitä kaksi euroa.`]);
}
function passYears(n = 5) { // palauttaa uutiset; ensimmäisenä oma
  const me = S.me, news = [], gone = []; if (S.job) jobStop(); taxiHome(); S.year += n; if (train.driver) { const d = train.driver; leaveCab(d); d.plan = null; } if (S.place) cancelPlace(); let mine = '';
  for (const p of [...PEOPLE]) p.age += n;
  for (const p of [...PEOPLE]) {
    p.mut = 1; if (p.age >= 90 || p.age >= 87 && p !== me && Math.random() < .5) { const t = LAST[p.id] || `${p.name} on poissa. Torin penkillä pidettiin hetki yksi paikka vapaana.`; if (p === me) mine = t; else news.unshift(t); gone.push(p); continue; }
    if (p.beast) { const t = beastYears(p, n); for (const k in p.n) p.n[k] = clamp(ROLES[p.role].base[k] + Math.random() * 14 - 4, 12, 96); p.pose = 'stand'; p.echoes = []; rebuild(p); if (t) p === me ? mine = t : news.push(t); continue; } const F0 = FUT[p.id] && !p.custom ? FUT[p.id].filter(s => p.age >= s.a && (!s.ok || s.ok(p))) : []; let s = null; for (const q of F0) if (!s || q.a > s.a) s = q; let t = null; const at = s ? FUT[p.id].indexOf(s) : -1; if (s && p.st !== at) { p.st = at; become(p, { ...s, n, from: p.role }); t = s.news; } else t = fate(p, n);
    if (S.fulfilled[p.id]) redream(p); const R = ROLES[p.role]; p.money = Math.round((p.cls === 2 ? p.money * 1.16 : p.money + (p.pay ?? R.pay) * (2 + Math.random() * 5)) * 100) / 100; for (const k in p.n) p.n[k] = clamp(R.base[k] + Math.random() * 14 - 4, 12, 96); for (const k in p.rel) p.rel[k] = Math.round(p.rel[k] * (BY[k] && (BY[k].name.split(' ').pop() === p.name.split(' ').pop() || pariOf(p) === BY[k]) ? 1 : .85)); p.mem = null; if (p.age > 62 && !['#dcd8d0', '#e8e4de', '#a7a29a', '#9a9a98'].includes(p.hair)) p.hair = '#dcd8d0'; if (p.age > 72) p.glasses = 1; p.usePhone = false; p.pose = 'stand'; p.echoes = []; rebuild(p); if (t) p === me ? mine = t : news.push(t);
  }
  gone.forEach(farewell); pairYears(news); const born = Math.max(headcount() < 24 ? 1 : 0, gone.length); for (let i = 0; i < born; i++) news.push(newcomer()); S.used = {}; S.decided = 0; S.t = (Math.floor(S.t / 1440) + 1) * 1440 + 9.2 * 60; train.standing = true; train.v = 0; newDay(); homeNames(); PEOPLE.forEach(settle); news.slice(0, 4).forEach(t => S.log.push([day(), t])); if (mine) S.log.push([day(), mine]); while (S.log.length > 12) S.log.shift(); return { mine, news, dead: gone.includes(me) };
}
function yearsUI() {
  const p = S.me, was = p.age; closeSheets(); if (S.drive) leaveDrive(); if (S.ride) getOff(); S.act = null; S.auto = false; $('auto').classList.remove('on'); if (document.pointerLockElement) document.exitPointerLock(); S.hold++; lids(1, 1.4); A.dream(); toast('Viisi vuotta kuluu');
  setTimeout(() => {
    const r = passYears(5), e = $('card'); e.hidden = false; sayQ = []; sayT = 0; $('thought').classList.remove('on'); $('toast').classList.remove('on'); const list = r.news.slice(0, 6).map(t => `<li>${esc(t)}</li>`).join('');
    if (r.dead) { S.me = null; $('hud').hidden = true; S.menu = true; S.hold = 0; e.innerHTML = `<div class="strip">${eyes(p, 620, 120, 'z', true)}</div><h2>${esc(p.name)}</h2><p class="res">${esc(r.mine)}</p><p class="sub">Hän ehti täyttää ${p.age}. Kaupunki muistaa.</p><ul class="news">${list}</ul><button class="pickbtn hot k" style="justify-content:center">Kuka seuraavaksi?</button>`; e.querySelector('button').onclick = () => { closeSheets(); openMenu(); }; lids(0, 1); save(); return; }
    landed(p, true); S.hold = Math.max(1, S.hold); lids(0, 1); e.innerHTML = `<div class="strip">${eyes(p, 620, 120, 'z')}</div><h2>Viisi vuotta myöhemmin</h2><p class="res">${esc(r.mine || pickR([`${first(p)} oli ${was}. Nyt hän on ${p.age}, eikä huomannut, missä kohdassa se tapahtui.`, `Viisi joulua, viisi syksyä. Yksi niistä oli tosi hyvä.`, `Peilissä on sama ihminen, vähän tarkemmin piirrettynä.`, `Päivät olivat pitkiä ja vuodet lyhyitä.`]))}</p><p class="sub">${esc(p.name)}, ${p.age} v, ${esc(p.job.toLowerCase())}. ${esc(p.bio)}</p>${list ? `<h3>Kaupungissa</h3><ul class="news">${list}</ul>` : ''}<div class="half"><button class="pickbtn hot k">Jatka elämää</button><button class="pickbtn k">Vaihda ihmistä</button></div>`; const b = e.querySelectorAll('button'); b[0].onclick = closeSheets; b[1].onclick = () => { closeSheets(); openMenu(); }; save();
  }, CALM ? 700 : 1500);
}
