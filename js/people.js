// Toisen nahoissa: ihmiset. Vartalot, asennot, päivärytmi ja liikkuminen.
'use strict';

const PEOPLE = [], BY = {};
const ikaTyo = p => fi`${p.age} v, ${lc(p.job)}`; // 42 v, junankuljettaja
const FLOOR = .06, WALK = 2.1, headcount = () => PEOPLE.filter(p => !p.extra).length;
const paceOf = p => p.beast === 'vauva' ? .7 : WALK * (p.age > 70 ? .72 : p.age < 13 ? 1.08 : 1);
const PAL = { skin: ['#f2c6a5', '#e8b593', '#eec7ae', '#c98f6a', '#8a5a3c', '#6b4430'], hair: ['#2b211c', '#5b3d27', '#8a4f2a', '#c98a3e', '#d9c08c', '#a84a2a'], shirt: ['#4a6fa5', '#b8412f', '#5d7a52', '#c98f35', '#75507b', '#3f8f8a', '#d9704a', '#54607a'], pants: ['#3a3f55', '#4a443d', '#2f4a6b', '#5a4a58'] };
const HS = { n: ['pitka', 'poninhanta', 'polkka', 'kiharat'], m: ['tukka', 'lyhyt', 'parta', 'tukka'], x: ['lyhyt', 'polkka', 'kiharat', 'pitka'] };
const ROLE_LOOK = { hoitaja: { shirt: '#38b3a6', pants: '#38b3a6' }, kuski: { shirt: '#24457c', pants: '#1c2b46', hs: 'lakki' }, johtaja: { shirt: '#54607a', pants: '#2a2730' }, kassa: { shirt: '#2faa62' }, koditon: { shirt: '#5c6b52', pants: '#4a443d', hs: 'pipo' }, perija: { shirt: '#f0e6d2', pants: '#e9e2d6' }, toimisto: { shirt: '#c9d6e6', pants: '#3a3f55' } };

function bodyHeight(p) { const a = p.age; if (p.beast === 'vauva') return .76; return (a < 18 ? lerp(.98, 1.7, clamp((a - 4) / 13, 0, 1)) : a > 65 ? 1.66 - (a - 65) * .003 : 1.73) * (p.g === 'n' && a > 13 ? .965 : 1); }
function initPerson(d) {
  const R = ROLES[d.role], p = { ix: headcount(), x: 0, y: FLOOR, z: 0, yaw: 0, pitch: 0, pose: 'stand', path: [], at: null, plan: null, place: null, walk: 0, moving: false, moving0: 0, rel: {}, done: {}, visited: false, bottles: 0, returned: 0, think: R.think, ...d };
  p.job = p.job || R.job(p.g); p.h = bodyHeight(p); p.scale = p.h / 1.72; p.own = d.own || R.own; p.money = d.money ?? R.money[p.cls] ?? R.money[R.money.length - 1]; if (p.dream == null) p.dream = R.dream;
  p.n = {}; for (const [k] of NEEDS) p.n[k] = clamp(R.base[k] + (Math.sin(p.ix * 7 + k.charCodeAt(0)) * 9), 8, 96); p.pace = paceOf(p); p.bed = d.bed ?? p.ix;
  PEOPLE.push(p); BY[p.id] = p; makeBody(p); return p;
}
function generate(o) { // o: age g cls role name shift
  const R = ROLES[o.role], N = headcount(), k = N * 13 + o.age, pick = a => a[k % a.length], look = ROLE_LOOK[o.role] || {}, col = ['#7fd0ff', '#ffb38a', '#b7e07a', '#e6a8ff', '#ffd66b', '#8ce0c8', '#ff9db0', '#b9b5ff'];
  return initPerson({ id: o.id || 'k' + N, name: o.name, age: o.age, g: o.g, cls: o.cls, role: o.role, home: o.home || (o.cls === 2 ? 'villa' : o.role === 'koditon' ? 'yomaja' : 'a5'), shift: o.shift, custom: o.custom, color: o.color || col[N % 8], skin: o.skin || PAL.skin[(k * 5) % 6], hair: o.age > 62 ? '#dcd8d0' : o.hair || PAL.hair[(k * 3) % 6], hs: look.hs || pick(HS[o.g]), eye: ['#5a7d8f', '#5a4632', '#4f8f5b', '#3b2416'][k % 4], shirt: o.shirt || look.shirt || pick(PAL.shirt), pants: look.pants || pick(PAL.pants), glasses: k % 5 === 0 || o.age > 70,
    bio: fi`${o.age} vuotta, ${lc(R.job(o.g))}. ${[fi('Rahaa on vähän ja aikaa vaihtelevasti.'), fi('Tavallinen elämä, jota kukaan ei ole ennen katsonut sisältä.'), fi('Rahaa riittää. Muusta ei osaa sanoa.')][o.cls]}` });
}

// ---------- Vartalo ----------
function makeBody(p) {
  p.hat = p.bal = null; p.eyeF = 0; if (p.beast === 'koira') return makeDog(p);
  const s = p.scale, kidH = p.beast ? 1.6 : p.age < 13 ? 1.28 : p.age < 16 ? 1.1 : 1, root = new THREE.Group(), g = p.group = root; root.rotation.order = 'YXZ'; const sk = p.skin, sh = p.shirt, pa = p.pants, dk = '#2a2521';
  const mk = f => { const G = new Geo(); f(G); return G.mesh(); };
  const body = mk(G => {
    const fat = p.age > 45 && p.g === 'm' ? 1.12 : 1; G.add(T.scyl, 0, .92, 0, .165 * fat, .2, .12, pa); G.sp(0, .95, 0, .17 * fat, pa, 1, .6, .74); G.add(T.scyl, 0, 1.16, 0, .178 * fat, .36, .118, sh); G.sp(0, 1.33, 0, .2, sh, 1.02, .55, .62); G.sp(0, 1.04, -.01, .175 * fat, sh, 1.03, .62, .74); G.add(T.scyl, 0, 1.43, .01, .052, .12, .052, sk);
    if (p.skirt) G.add(new THREE.CylinderGeometry(.17, .27, .46, 14).toNonIndexed(), 0, .72, 0, 1, 1, .86, pa);
    if (p.role === 'johtaja' || p.role === 'kuski') { G.b(0, 1.08, -.118, .1, .3, .02, '#f4f1ea'); if (p.g !== 'n') G.b(0, 1.08, -.13, .035, .27, .012, '#b8412f'); }
    if (p.id === 'helena') { G.add(T.scyl, 0, 1.13, .012, .19, .44, .118, '#2a2730'); G.b(0, 1.02, -.118, .1, .38, .02, sh); G.sp(.12, 1.32, -.115, .02, '#e8c33a'); }
    if (p.role === 'kassa') G.b(0, .86, -.128, .27, .42, .02, '#f2f0e6'); if (p.id === 'reijo') { G.add(T.scyl, 0, .88, 0, .2, .3, .15, sh); G.b(0, 1.4, -.02, .22, .1, .2, '#a4503c'); } if (p.age < 13 && !p.beast) { G.b(0, 1.1, .16, .28, .36, .14, p.id === 'aino' ? '#e0486e' : '#3f8fe0'); G.b(0, 1.06, .24, .2, .16, .05, '#f4f1ea'); } if (p.id === 'max') { G.sp(0, 1.4, .06, .13, sh, 1.1, .7, .9); G.b(0, 1.34, -.13, .02, .1, .01, '#fff'); }
    if (p.role === 'hoitaja') G.b(-.09, 1.22, -.128, .07, .09, .01, '#fff');
  });
  const head = mk(G => {
    const r = .128; G.sp(0, 0, 0, r, sk, .96, 1.16, 1.02); G.sp(0, -.075, -.03, .085, sk, 1, .75, .95); for (const e of [-1, 1]) { G.sp(e * .122, -.005, .012, .03, sk, .5, 1, .8); G.sp(e * .047, .022, -.103, .0275, '#fdfbf7', 1.12, .9, .72); G.sp(e * .047, .021, -.1205, .0145, p.eye, 1, 1, .45); G.sp(e * .047, .021, -.1262, .0075, '#111', 1, 1, .4); G.sp(e * .047, .037, -.1, .0295, sk, 1.14, .52, .78); G.b(e * .048, .066, -.122, .046, p.g === 'm' ? .012 : .008, .012, p.hs === 'lakki' || p.age > 62 ? '#8f8a84' : p.hair, 0); }
    G.sp(0, -.022, -.134, .018, sk, .85, 1.25, 1.1); G.b(0, -.07, -.119, .045, .009, .014, p.lips || '#a8574a'); if (p.freckle) for (let i = 0; i < 6; i++) G.sp((i % 2 ? 1 : -1) * (.05 + i * .006), -.018 - (i % 3) * .008, -.117, .004, '#b87a4a');
    const h = p.hair, cap = (c, k = 1) => { G.sp(0, .032, .018, r * 1.06 * k, c, 1, 1.1, 1.04); }, fringe = c => G.sp(0, .1, -.062, .088, c, 1.12, .5, .72);
    const HF = { letit() { cap2(); fringe(h); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) G.sp(e * (.125 + i * .008), -.07 - i * .052, .03, .034 - i * .003, h); for (const e of [-1, 1]) G.sp(e * .15, -.26, .03, .022, '#e0486e'); }, lyhyt() { cap2(); G.sp(.03, .125, -.05, .08, h, 1.2, .55, .9); }, tukka() { cap2(); fringe(h); G.sp(-.04, .13, -.05, .07, h, 1.2, .6, 1); }, poninhanta() { cap2(); fringe(h); G.sp(0, .02, .16, .05, h); G.sp(0, -.08, .18, .045, h, .9, 2, .9); }, kiharat() { for (let i = 0; i < 26; i++) { const a = i * 2.4, y = .15 - i * .0125; if (Math.sin(a) < -.35 && y < .085) continue; G.add(T.ico, Math.cos(a) * (.075 + i * .003), y, .025 + Math.sin(a) * (.07 + i * .003), .05, .05, .05, h); } cap2(); }, polkka() { cap2(); fringe(h); for (const e of [-1, 1]) G.sp(e * .108, -.05, .02, .05, h, .72, 1.9, 1.35); G.sp(0, -.03, .085, .11, h, 1.05, 1.15, .6); }, pitka() { cap2(); fringe(h); for (const e of [-1, 1]) G.sp(e * .105, -.1, .03, .048, h, .75, 2.9, 1.2); G.sp(0, -.12, .085, .1, h, 1.05, 1.9, .55); }, nuttura() { cap2(); fringe(h); G.sp(0, .1, .13, .062, h); }, parta() { cap2(); fringe(h); G.sp(0, -.088, -.05, .088, h, 1.02, .72, .92); G.b(0, -.068, -.128, .05, .008, .01, '#a8574a'); }, lakki() { cap2(); G.add(T.scyl, 0, .12, .005, .142, .075, .148, '#1c2b46'); G.add(T.scyl, 0, .165, .01, .162, .035, .168, '#24457c'); G.b(0, .088, -.165, .17, .014, .1, '#111820'); G.sp(0, .13, -.142, .018, '#e8c33a'); }, pipo() { cap2(); G.sp(0, .065, .015, .142, '#8d3b2a', 1, .98, 1); G.add(T.scyl, 0, .062, .005, .14, .045, .144, '#a4503c'); } };
    function cap2() { G.sp(0, .038, .024, r * 1.05, h, 1, 1.08, 1.0); G.sp(0, -.03, .055, .105, h, 1.06, .95, .82); }
    (HF[p.hs] || HF.tukka)(); if (p.beard) { G.sp(0, -.095, -.045, .09, h, 1, .85, .95); } if (p.moust) G.b(0, -.052, -.131, .075, .02, .02, h); if (p.glasses) { for (const e of [-1, 1]) { G.add(T.tor, e * .047, .02, -.134, .033, .031, .033, dk); G.b(e * .1, .024, -.07, .006, .008, .13, dk); } G.b(0, .024, -.136, .026, .007, .007, dk); } if (p.ring) G.sp(.028, -.034, -.14, .006, '#e8c33a');
  });
  head.position.y = 1.565; head.scale.setScalar(kidH);
  const arm = e => { const a = new THREE.Group(); a.position.set(e * .215, 1.365, 0); a.add(mk(G => { const sl = p.id === 'helena' ? '#2a2730' : sh; G.sp(0, -.01, 0, .062, sl); G.add(T.scyl, 0, -.15, 0, .047, .28, .047, sl); })); const f = new THREE.Group(); f.position.y = -.285; f.add(mk(G => { const lg = p.role === 'hoitaja' || p.age < 13 ? sk : p.id === 'helena' ? '#2a2730' : sh; G.sp(0, 0, 0, .046, lg); G.add(T.scyl, 0, -.1, 0, .037, .2, .037, lg); G.add(T.scyl, 0, -.21, 0, .03, .05, .03, sk); G.sp(0, -.265, -.005, .043, sk, .72, 1.25, 1); G.sp(-e * .03, -.25, -.025, .016, sk, 1, 1.9, 1); })); a.add(f); a.f = f; return a; };
  const leg = e => { const a = new THREE.Group(); a.position.set(e * .088, .88, 0); a.add(mk(G => { const c = p.skirt ? sk : pa; G.add(T.scyl, 0, -.2, 0, .073, .42, .076, c); G.sp(0, -.42, 0, .066, c); })); const f = new THREE.Group(); f.position.y = -.42; f.add(mk(G => { G.add(T.scyl, 0, -.19, 0, .055, .38, .057, p.skirt ? sk : pa); G.sp(0, -.41, -.045, .062, p.age < 13 ? '#e0486e' : dk, .85, .7, 1.75); })); a.add(f); a.f = f; return a; };
  const aL = arm(-1), aR = arm(1), lL = leg(-1), lR = leg(1); g.add(body, head, aL, aR, lL, lR); g.scale.setScalar(s); if (p.age > 74) { body.rotation.x = -.09; }
  p.b = { body, head, aL, aR, lL, lR }; p.eyeU = 1.565 + .02 * kidH; p.eyeL = p.crawl ? .34 / s : p.eyeU; if (p.crawl) p.eyeF = .27; p.phone = mk(G => G.b(0, -.3, -.05, .075, .15, .012, '#17171c').b(0, -.29, -.058, .066, .13, .002, '#9fd3ea')); p.phone.visible = false; aR.f.add(p.phone);
  scene.add(g); if (winter()) hatOn(p);
}

// Asento joka kuvalla. first = pelaaja on tämän ihmisen sisällä
const HIDE = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
function setInside(p, on) { const h = p.b.head; h.material = on ? HIDE : M.world; }
function poseBody(p, dt, act, first) {
  if (p.beast === 'koira') return poseDog(p, dt, act, first);
  const g = p.group, b = p.b, s = p.scale, k = Math.min(1, dt * 9), w = p.moving ? 1 : 0; p.walk += dt * p.moving0 * 3.4 / s; const sw = Math.sin(p.walk), t = performance.now() / 1000 + p.ix;
  let lx = 0, la = 0, tl = [sw * .62 * w, -sw * .62 * w], shn = [Math.max(0, -Math.cos(p.walk)) * -.9 * w, Math.max(0, Math.cos(p.walk)) * -.9 * w], ar = [-sw * .5 * w, sw * .5 * w], fo = [.18 + .15 * w, .18 + .15 * w], y = p.y, x = p.x, z = p.z, rx = 0;
  if (p.pose === 'sit') { y = p.y + (p.sy ?? .46) - .88 * s + .07; const dangling = (p.sy ?? .46) < .2; tl = [1.5, 1.5]; shn = dangling ? [-1.35, -1.35] : [-1.45, -1.45]; ar = [.5, .5]; fo = [.75, .75]; }
  if (p.pose === 'lie') { rx = PI / 2; y = p.y + (p.sy ?? .55) + .1; const [ax, az] = rot(p.byaw ?? p.yaw, 0, -.86 * s); x += ax; z += az; ar = [.1, .1]; }
  const crawl = p.crawl && p.pose === 'stand'; if (crawl) { const c = sw * .38 * w; rx = -1.35; tl = [1.35 + c, 1.35 - c]; shn = [-1.5, -1.5]; ar = [1.75 - c, 1.75 + c]; fo = [.1, .1]; y += .29 * s; const [ax, az] = rot(p.byaw ?? p.yaw, 0, .86 * s); x += ax; z += az; }
  if (act === 'phone' || p.usePhone) { ar[1] = 1.05; fo[1] = 1.15; } if (act === 'work') { ar = [1 + Math.sin(t * 5) * .12, 1 + Math.cos(t * 5) * .12]; fo = [.7, .7]; } if (act === 'play') { ar = [.9 + Math.sin(t * 7) * .1, .7]; fo = [1.2, 1.5 + Math.sin(t * 9) * .25]; } if (act === 'hold') { ar = [1.2, 1.2]; fo = [.35, .35]; } if (act === 'wave') { ar[1] = 2.7 + Math.sin(t * 9) * .25; } if (act === 'rope') { ar = [1.7, 1.7]; fo = [.9, .9]; }
  const set = (o, v) => o.rotation.x += (v - o.rotation.x) * k; set(b.lL, tl[0]); set(b.lR, tl[1]); set(b.lL.f, shn[0]); set(b.lR.f, shn[1]); set(b.aL, ar[0]); set(b.aR, ar[1]); set(b.aL.f, fo[0]); set(b.aR.f, fo[1]); b.aL.rotation.z = act === 'rope' ? -.1 : -.07; b.aR.rotation.z = -b.aL.rotation.z; p.phone.visible = act === 'phone' || !!p.usePhone;
  if (p.fix) { x = p.fix.x; y = p.fix.y; z = p.fix.z; } if (p.jump) { y += Math.abs(Math.sin(t * 7)) * .22; } g.position.set(x, y + Math.abs(sw) * .025 * w, z); g.rotation.set(rx, p.pose === 'stand' || p.pose === 'sit' ? (p.byaw ?? p.yaw) : (p.byaw ?? p.yaw), 0); if (p.tilt) g.rotation.x = p.tilt;
  if (!first) { const bl = Math.sin(t * .7) > .995; b.head.scale.y = b.head.scale.x * (bl ? .985 : 1); let hy = Math.sin(t * .31) * .28, hp = p.usePhone ? -.35 : crawl ? 1.1 : 0; if (p.look) { hy = clamp(Math.atan2(Math.sin(p.look - (p.byaw ?? p.yaw)), Math.cos(p.look - (p.byaw ?? p.yaw))), -1.1, 1.1); hp = p.lookP || 0; } b.head.rotation.y += (hy - b.head.rotation.y) * k * .5; b.head.rotation.x += (hp - b.head.rotation.x) * k * .5; }
}

// ---------- Päivärytmi ----------
function planOf(p) {
  if (!p._plan) { let q = p.housed && p.role === 'koditon' ? HOUSE.plan : ROLES[p.role].plan; if (p.shift) { const w = q.find(e => e[3]); q = [[0, 'H:bed', fi('Nukkuu')], [8, 'H:table', fi('Aamupala')], [9.4, 'puisto:penkki', fi('Ulkona ennen iltavuoroa')], [11.6, 'kahvila:poyta', fi('Lounas')], [p.shift, w[1], fi('Iltavuoro'), 1], [21.6, 'H:sofa', fi('Jalat ylös')], [23.2, 'H:bed', fi('Nukkumaan')]]; } p._plan = q; }
  return seaPlan(p, p._plan);
}
function planBase(p, h) { const q = planOf(p); let r = q[0]; for (const e of q) if (e[0] <= h) r = e; return r; }
const planAt = (p, h) => p.early && S.t < p.early.u ? p.early.e : gigFor(p) || festFor(p, h) || planBase(p, h);
function planNext(p, h) { return planOf(p).find(e => e[0] > h) || planOf(p)[0]; }
function resolve(p, target) {
  let [pl, key] = target.split(':'); if (pl === 'H') pl = p.home; if (pl === 'juna') return { train: true }; const place = P[pl], sp = place.spots, arr = sp[key] || sp.sofa || sp.table || sp.penkki || Object.values(sp)[0]; const st = key === 'bed' ? p.bed : p.ix;
  for (let i = 0; i < arr.length; i++) { const s = arr[(st + i) % arr.length]; if (!s.by || s.by === p.id) return { place, s, key }; } const s = arr[st % arr.length], a = p.ix * 2.4; return { place, key, s: { ...s, x: s.x + Math.cos(a) * .9, z: s.z + Math.sin(a) * .9, pose: 'stand', sy: 0 } };
}
const release = p => { if (p.spot && p.spot.by === p.id) p.spot.by = null; p.spot = null; };
function goTo(p, target) { // rakentaa polun nykyisestä paikasta kohteeseen
  const r = resolve(p, target); release(p); p.goal = r; p.path = []; p.pose = 'stand'; p.byaw = null; p.sy = 0; if (r.train) { goTrain(p); return; }
  const path = p.path, from = p.place && P[p.place] && P[p.place].w ? P[p.place] : null, to = r.place; if (r.s.by !== undefined || r.s) { r.s.by = p.id; p.spot = r.s; }
  const pt = (x, z, o) => path.push({ x, z, ...o }); const root = q => q.up ? P[q.up] : q; let node;
  if (from && from === to) { pt(r.s.x, r.s.z); return; }
  if (from) { const fr = root(from); if (to.w && root(to) === fr) { pt((from.lift || fr.lift).x, (from.lift || fr.lift).z); pt(to.lift.x, to.lift.z, { tp: to }); pt(r.s.x, r.s.z); return; } if (from.up) { pt(from.lift.x, from.lift.z); pt(fr.lift.x, fr.lift.z, { tp: fr }); } pt(fr.inn.x, fr.inn.z); node = fr.door; pt(NODES[node][0], NODES[node][1], { place: null }); } else { node = nearNode(p.x, p.z); pt(NODES[node][0], NODES[node][1]); }
  const tr = to.w ? root(to) : to, dest = to.w ? tr.door : nearNode(r.s.x, r.s.z); let ro = route(node, dest);
  if (!ro) { const far = NODES[node][1] > 110; const a = far ? 'V1' : 'P2', b = far ? 'P2' : 'V1'; const r1 = route(node, a) || [a], r2 = route(b, dest) || [dest]; for (const n of r1) pt(...NODES[n]); r2.forEach((n, i) => pt(NODES[n][0], NODES[n][1], i ? {} : { tp: 0 })); } else for (const n of ro.slice(1)) { const j = ((p.ix % 3) - 1) * .7; pt(NODES[n][0] + j, NODES[n][1] + j * .5); }
  if (to.w) { const e = NODES[tr.door]; pt(e[0], e[1]); pt(tr.inn.x, tr.inn.z, { place: tr.id }); if (to.up) { pt(tr.lift.x, tr.lift.z); pt(to.lift.x, to.lift.z, { tp: to }); } } pt(r.s.x, r.s.z);
}
function goTrain(p) { // kuljettaja vuoroon: kävele asemalle, sitten ohjaamoon
  const save = p.goal; const n = p.place && P[p.place].w ? null : nearNode(p.x, p.z); if (n === 'P2') p.path = [{ x: NODES.P2[0], z: NODES.P2[1] }]; else { goTo(p, 'asema:penkki'); release(p); p.path.pop(); p.path.push({ x: 0, z: -61.8, place: null }, { x: NODES.P2[0], z: NODES.P2[1] }); } p.goal = save;
}
const GAIN = { bed: { e: .19 }, table: { r: .5, s: .05 }, stove: { r: .1 }, sofa: { i: .16, e: .05 }, keitto: { r: .7, s: .2, o: .3 }, kahvila: { r: .3 }, poyta: { r: .4, s: .25, i: .1 }, penkki: { i: .12, e: .08, s: .05 }, harraste: { i: .2, o: .25 }, onki: { o: .3, i: .15 }, reuna: { o: .25, i: .12 }, keinu: { i: .4, o: .4 }, leikki: { i: .3, o: .35, s: .2 }, puu: { i: .3, o: .3 }, baari: { r: .4, e: .1 }, allas: { i: .15, p: .5 }, sorsat: { i: .15, o: .2, s: .1 }, hylly: { r: .4 }, desk: { o: .12 }, soitto: { o: .2, s: .1, i: .1 }, hauta: { o: .3 }, automaatti: { i: .1 } };

// Kun kukaan ei ohjaa, ihminen elää omaa elämäänsä. dtm = peliminuutit
function live(p, dtm, h, flags) {
  if (p.riding) return; const e = planAt(p, h);
  if (p.plan !== e) { const same = p.plan && p.plan[1] === e[1]; p.plan = e; if (!same || p.pose === 'stand') { p.at = null; if (p.driving && !e[1].startsWith('juna')) leaveCab(p); goTo(p, e[1]); } }
  let left = p.pace * dtm; p.moving = p.path.length > 0; p.moving0 = 0;
  while (p.path.length && left > 0) { const q = p.path[0]; if (q.tp !== undefined) { p.x = q.x; p.z = q.z; p.y = q.tp ? q.tp.y + .03 : FLOOR; p.place = q.tp ? q.tp.id : null; p.path.shift(); continue; } const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < .02) { if (q.place !== undefined) p.place = q.place; p.path.shift(); if (!p.path.length) arrive(p, e); continue; } const s = Math.min(d, left); p.x += dx / d * s; p.z += dz / d * s; left -= s; p.moving0 = p.pace; const yw = Math.atan2(-dx, -dz), dy = Math.atan2(Math.sin(yw - p.yaw), Math.cos(yw - p.yaw)); p.yaw += dy * Math.min(1, dtm * 5); p.byaw = null; }
  p.at && gain(p, dtm); if (p.goal && p.goal.train && !p.path.length && !p.driving) tryCab(p);
}
function arrive(p, e) { const g = p.goal; if (!g || g.train) return; const s = g.s; p.at = g.key; p.x = s.x; p.z = s.z; p.pose = s.pose; p.sy = s.sy; p.byaw = s.yaw; p.yaw = s.yaw; p.usePhone = p.role === 'lukio' && s.pose !== 'lie' || p.role === 'johtaja' && g.key !== 'bed' && p.ix % 2 === 0 && g.key !== 'johtopoyta'; }
function gain(p, dtm) { const g = GAIN[p.at]; if (g) for (const k in g) p.n[k] = clamp(p.n[k] + g[k] * dtm, 0, 100); }
function tryCab(p) { if (!train.driver && train.standing && train.at === 0) { p.driving = true; train.driver = p; p.place = null; } }
function leaveCab(p) { p.driving = false; if (train.driver === p) train.driver = null; const q = STOPS[train.at]; p.x = NODES[q.node][0]; p.z = NODES[q.node][1]; p.y = FLOOR; p.pose = 'stand'; p.place = null; p.byaw = null; }
const _cab = new THREE.Vector3();
function seatInTrain(p, car, lx, lz) { const g = train.cars[car].g; _cab.set(lx, 0, lz); g.localToWorld(_cab); p.x = _cab.x; p.z = _cab.z; p.y = .95; p.byaw = g.rotation.y; p.pose = 'sit'; p.sy = .5; p.moving = false; p.moving0 = 0; }
// Luonnollinen tarpeiden kulu, kun joku on sisällä
function drain(p, dtm, sleeping, rain, inside) { const n = p.n, R = { r: .062, e: sleeping ? 0 : .055, s: .045 * (p.age < 13 || p.age > 70 ? 1.2 : 1), i: .05, p: .035, o: .04 }; if (p.role === 'koditon' && !inside) { R.o = .09 + rain * .16; R.p = .05; } if (rain && !inside) R.i = .07; for (const k in R) n[k] = clamp(n[k] - R[k] * dtm, 0, 100); }
function drift(p, dtm) { const b = ROLES[p.role].base, k = 1 - Math.exp(-dtm / 420); for (const q in b) p.n[q] += (b[q] - p.n[q]) * k; }
const mood = p => { let m = 0; for (const [k] of NEEDS) m += Math.min(p.n[k], 70) / 70; return m / 6; };

// Silmäpari piirrettynä: valintaruutu ja puhekuplat
function eyes(p, w = 300, h = 100, pre = 'e', shut) {
  if (p.beast === 'koira') return dogEyes(p, w, h);
  const o = p.age > 60 ? 1 : 0, k = p.age < 13 ? 1.18 : p.age < 20 ? 1.05 : o ? .84 : .95, id = pre + p.id, hr = p.hair, br = o ? '#b9b4ac' : p.hs === 'lakki' || p.hs === 'pipo' ? '#8f8a84' : hr, dark = parseInt(p.skin.slice(1, 3), 16) < 160, ln = dark ? 'rgba(20,8,4,.45)' : 'rgba(110,50,30,.34)', th = p.g === 'm' ? 8 : p.age < 13 ? 4 : 5.5;
  const eye = (x, e) => { const W = 34 * k, H = 17 * k * (o ? .8 : 1), y = 58, d = `M${x - W} ${y}Q${x} ${y - H * 1.75} ${x + W} ${y - 2 * e}Q${x} ${y + H * 1.45} ${x - W} ${y}Z`; if (shut) return `<path d="M${x - W} ${y}Q${x} ${y + H * 1.5} ${x + W} ${y - 2 * e}M${x - W * .55} ${y + H * .62}l-4 7M${x} ${y + H * .8}v8M${x + W * .55} ${y + H * .6}l4 7" fill="none" stroke="${dark ? '#1c0f0a' : '#4a2a20'}" stroke-width="3" stroke-linecap="round"/><path d="M${x - W} ${y - 6}Q${x} ${y - H * 1.7} ${x + W} ${y - 6}" fill="none" stroke="${ln}" stroke-width="2.5"/><path d="M${x - W} ${y - 26 * k}Q${x} ${y - 38 * k} ${x + W} ${y - 26 * k}" fill="none" stroke="${br}" stroke-width="${th}" stroke-linecap="round"/>`; return `<clipPath id="${id + e}"><path d="${d}"/></clipPath><path d="${d}" fill="#fdf9f3"/><g clip-path="url(#${id + e})"><g class="iris"><circle cx="${x}" cy="${y - 1}" r="${15 * k}" fill="${p.eye}"/><circle cx="${x}" cy="${y - 1}" r="${15 * k}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="2.5"/><circle cx="${x}" cy="${y - 1}" r="${6.8 * k}" fill="#120c0a"/><circle cx="${x + 5}" cy="${y - 7}" r="${3.6 * k}" fill="#fff"/></g><path d="M${x - W} ${y - 24}h${W * 2}v12q-${W} -14 -${W * 2} 0z" fill="rgba(60,20,10,.2)"/></g><path d="M${x - W} ${y}Q${x} ${y - H * 1.75} ${x + W} ${y - 2 * e}" fill="none" stroke="${dark ? '#1c0f0a' : '#4a2a20'}" stroke-width="${p.g === 'n' && p.age > 14 ? 4 : 2.6}" stroke-linecap="round"/><path d="M${x - W * .8} ${y - H * 1.15}Q${x} ${y - H * 2} ${x + W * .85} ${y - H * 1.05}" fill="none" stroke="${ln}" stroke-width="2"/><path d="M${x - 33 * k} ${y - 31 + (e > 0 ? 0 : 3)}Q${x} ${y - 44} ${x + 33 * k} ${y - 31 + (e > 0 ? 3 : 0)}" fill="none" stroke="${br}" stroke-width="${th}" stroke-linecap="round"/>` + (o || p.age > 48 ? `<path d="M${x + e * 42} ${y - 4}l${e * 13} -7M${x + e * 42} ${y + 2}l${e * 15} 1M${x + e * 41} ${y + 8}l${e * 12} 7M${x - 22} ${y + 21}q22 11 44 0" fill="none" stroke="${ln}" stroke-width="2" stroke-linecap="round"/>` : '') + (p.id === 'sanna' || p.id === 'helena' || p.id === 'reijo' ? `<path d="M${x - 20} ${y + 19}q20 8 40 0" fill="none" stroke="${ln}" stroke-width="3"/>` : ''); };
  let top = ''; if (p.hs === 'lakki') top = `<path d="M0 0h300v14q-150 26 -300 0z" fill="#111c30"/>`; else if (p.hs === 'pipo') top = `<path d="M0 0h300v15H0z" fill="#8d3b2a"/><path d="M0 9h300" stroke="#a4503c" stroke-width="8" stroke-dasharray="7 4"/>`; else if (['tukka', 'letit', 'polkka', 'pitka', 'lyhyt'].includes(p.hs)) top = `<path d="M0 0h300v${p.hs === 'polkka' ? 40 : 12}Q240 ${p.hs === 'tukka' ? 34 : 8} 178 9Q120 ${p.hs === 'lyhyt' ? 34 : 6} 60 18Q24 26 0 ${p.hs === 'polkka' || p.hs === 'pitka' ? 62 : 30}z" fill="${hr}"/>`; else top = `<path d="M0 0h300v12Q150 -8 0 12z" fill="${hr}"/>`;
  return `<svg viewBox="0 0 300 100" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="300" height="100" fill="${p.skin}"/><path d="M134 30Q142 66 128 100h44Q158 66 166 30z" fill="${ln}" opacity=".35"/>${eye(88, -1)}${eye(212, 1)}${top}${p.freckle ? [[110, 88], [122, 92], [131, 85], [170, 86], [180, 92], [191, 87], [102, 94], [198, 95]].map(a => `<circle cx="${a[0]}" cy="${a[1]}" r="2.2" fill="#b8784a" opacity=".7"/>`).join('') : ''}${p.glasses ? '<g fill="rgba(255,255,255,.1)" stroke="#2a2521" stroke-width="4"><rect x="40" y="33" width="96" height="54" rx="22"/><rect x="164" y="33" width="96" height="54" rx="22"/><path d="M136 54q14 -9 28 0M40 50L0 42M260 50l40 -8" fill="none"/></g>' : ''}</svg>`;
}
