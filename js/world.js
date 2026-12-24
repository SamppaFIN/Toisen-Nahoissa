// Toisen nahoissa: kaupunki. Geometria, sisätilat, rata, järvi, taivas ja valo.
// Koordinaatit metreinä: x itään, z etelään. Suunta 0 katsoo pohjoiseen (-z).
'use strict';

const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const C = h => new THREE.Color(h).convertSRGBToLinear();
let _seed = 7; const rnd = () => (_seed = (_seed * 16807) % 2147483647) / 2147483647;

const OBJ = [], COL = [], P = {}, WIN = [], SIGNS = [], LAMPS = [], BOTTLES = [];
const scene = new THREE.Scene();
const SEA = { cur: 'syksy', built: [], trees: [], grass: null, leaves: null, ground: null, water: null }; // vuodenajan vaihtuvat osat, ks. vuosi.js

// ---------- Geometrian keräin: kaikki yhteen verkkoon, väri kärkiin ----------
const flat = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g; };
const T = {
  box: flat(new THREE.BoxGeometry(1, 1, 1)), cyl: flat(new THREE.CylinderGeometry(1, 1, 1, 10)), cyl6: flat(new THREE.CylinderGeometry(1, 1, 1, 6)),
  cone: flat(new THREE.ConeGeometry(1, 1, 8)), ico: flat(new THREE.IcosahedronGeometry(1, 1)), sph: new THREE.SphereGeometry(1, 14, 11).toNonIndexed(),
  scyl: new THREE.CylinderGeometry(1, 1, 1, 12).toNonIndexed(), tor: new THREE.TorusGeometry(1, .12, 6, 16).toNonIndexed(),
};
{ // harjakatto: leveys x, harja x-suunnassa
  const g = new THREE.BufferGeometry(), a = [-.5, 0, -.5], b = [.5, 0, -.5], c = [.5, 0, .5], d = [-.5, 0, .5], e = [-.5, 1, 0], f = [.5, 1, 0];
  g.setAttribute('position', new THREE.Float32BufferAttribute([].concat(d, c, f, d, f, e, b, a, e, b, e, f, a, d, e, c, b, f, a, b, c, a, c, d), 3)); g.computeVertexNormals(); T.roof = g;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n3 = new THREE.Matrix3(), _v = new THREE.Vector3(), _c = new THREE.Color();
const colCache = {};
const lin = h => colCache[h] || (colCache[h] = C(h));
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(t, x, y, z, sx, sy, sz, col, rx = 0, ry = 0, rz = 0, jit = 0) {
    _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')); _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)); _n3.getNormalMatrix(_m);
    const pa = t.attributes.position, na = t.attributes.normal, c = lin(col), k = 1 + (jit ? (rnd() - .5) * jit : 0);
    for (let i = 0; i < pa.count; i++) {
      _v.fromBufferAttribute(pa, i).applyMatrix4(_m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(na, i).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(c.r * k, c.g * k, c.b * k);
    }
    return this;
  }
  b(x, y, z, w, h, d, c, ry = 0, j = 0) { return this.add(T.box, x, y + h / 2, z, w, h, d, c, 0, ry, 0, j); }
  cy(x, y, z, r, h, c, r2) { return this.add(r2 === 0 ? T.cone : T.cyl, x, y + h / 2, z, r, h, r, c); }
  sp(x, y, z, r, c, sx = 1, sy = 1, sz = 1) { return this.add(T.sph, x, y, z, r * sx, r * sy, r * sz, c); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeBoundingSphere(); return g; }
  mesh(mat = M.world, cast = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = true; return m; }
  put(cast = true) { const m = this.mesh(M.world, cast); m.matrixAutoUpdate = false; scene.add(m); SEA.built.push(m); return m; }
}
const M = {
  world: new THREE.MeshLambertMaterial({ vertexColors: true }),
  winA: new THREE.MeshBasicMaterial({ transparent: true, opacity: .3, depthWrite: false }), winB: new THREE.MeshBasicMaterial({ transparent: true, opacity: .3, depthWrite: false }),
  fakeA: new THREE.MeshBasicMaterial(), fakeB: new THREE.MeshBasicMaterial(), lamp: new THREE.MeshBasicMaterial(),
  ghost: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .42, depthWrite: false }),
};

const col = (x0, z0, x1, z1, y0 = 0, y1 = 3, o) => { const c = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1, on: true }; if (o) Object.assign(c, o); COL.push(c); return c; };
const rot = (ry, lx, lz) => { const c = Math.cos(ry), s = Math.sin(ry); return [lx * c + lz * s, -lx * s + lz * c]; };
const D = PI / 180;

// ---------- Seinät aukkoineen ----------
function wall(G, ax, fix, a0, a1, y, h, t, out, inn, dir, ops, solidCol) {
  ops = ops.slice().sort((p, q) => p.at - q.at);
  const seg = (a, b, y0, y1) => {
    if (b - a < .01 || y1 - y0 < .01) return;
    const m = (a + b) / 2, w = b - a, H = y1 - y0;
    if (ax === 'x') { G.b(m, y0, fix + dir * t / 4, w, H, t / 2, out); G.b(m, y0, fix - dir * t / 4, w, H, t / 2, inn); }
    else { G.b(fix + dir * t / 4, y0, m, t / 2, H, w, out); G.b(fix - dir * t / 4, y0, m, t / 2, H, w, inn); }
  };
  const block = (a, b) => { if (b - a > .02) ax === 'x' ? col(a, fix - t / 2, b, fix + t / 2, y, y + h) : col(fix - t / 2, a, fix + t / 2, b, y, y + h); };
  let cur = a0, cb = a0;
  for (const o of ops) {
    const l = o.at - o.w / 2, r = o.at + o.w / 2;
    seg(cur, l, y, y + h); seg(l, r, y, y + (o.y0 || 0)); seg(l, r, y + (o.y0 || 0) + o.h, y + h); cur = r;
    if (o.door) { block(cb, l); cb = r; }
    else { // ikkunan puitteet ja lasi
      const fw = .08, fy = y + o.y0, f = (a, yy, w, H) => ax === 'x' ? G.b(a, yy, fix + dir * t * .3, w, H, t * .7, '#f4f1ea') : G.b(fix + dir * t * .3, yy, a, t * .7, H, w, '#f4f1ea');
      f(l, fy, fw, o.h); f(r, fy, fw, o.h); f(o.at, fy, o.w, fw); f(o.at, fy + o.h - fw, o.w, fw); if (o.w > 1.6) f(o.at, fy, fw * .7, o.h);
      WIN.push(ax === 'x' ? { x: o.at, y: fy + o.h / 2, z: fix, w: o.w, h: o.h, ry: dir > 0 ? 0 : PI, real: 1 } : { x: fix, y: fy + o.h / 2, z: o.at, w: o.w, h: o.h, ry: dir > 0 ? PI / 2 : -PI / 2, real: 1 });
    }
  }
  seg(cur, a1, y, y + h); block(cb, a1);
}
// Huone: aukot sivuittain N S W E, at keskeltä
function room(G, o) {
  const { x, z, w, d, y = 0, h = 3, out = '#ccc', inn = '#efe9df', fl = '#b98d5f', ce = '#f5f2ec', doors = [], wins = [], t = .26 } = o;
  G.b(x, y - .1, z, w, .13, d, fl); G.b(x, y + h, z, w + .02, .2, d + .02, ce);
  if (o.board) for (let i = -w / 2 + .5; i < w / 2; i += .6) G.b(x + i, y + .03, z, .025, .004, d - .3, o.board);
  const ops = s => doors.filter(q => q.s === s).map(q => ({ at: q.at || 0, w: q.w || 1.5, h: q.h || 2.35, y0: 0, door: 1 })).concat(wins.filter(q => q.s === s).map(q => ({ at: q.at, w: q.w || 1.6, h: q.h || 1.4, y0: q.y0 ?? .95 })));
  const sh = (l, c) => l.map(q => ({ ...q, at: q.at + c }));
  wall(G, 'x', z - d / 2, x - w / 2, x + w / 2, y, h, t, out, inn, -1, sh(ops('N'), x)); wall(G, 'x', z + d / 2, x - w / 2, x + w / 2, y, h, t, out, inn, 1, sh(ops('S'), x));
  wall(G, 'z', x - w / 2, z - d / 2, z + d / 2, y, h, t, out, inn, -1, sh(ops('W'), z)); wall(G, 'z', x + w / 2, z - d / 2, z + d / 2, y, h, t, out, inn, 1, sh(ops('E'), z));
  for (const q of doors) { // karmit ja auki oleva ovi
    const a = q.at || 0, ww = q.w || 1.5, hh = q.h || 2.35, c = o.doorCol || '#7a3b2a', s = q.s === 'S' ? 1 : -1;
    if (q.s === 'N' || q.s === 'S') { const zz = z + s * d / 2; G.b(x + a - ww / 2 - .06, y, zz, .12, hh + .1, t + .1, '#f4f1ea'); G.b(x + a + ww / 2 + .06, y, zz, .12, hh + .1, t + .1, '#f4f1ea'); G.b(x + a, y + hh, zz, ww + .24, .12, t + .1, '#f4f1ea'); G.b(x + a - ww / 2 + .02, y, zz + s * ww / 2, .06, hh, ww * .95, c); }
  }
}
const fake = (x, y, z, w, h, side) => WIN.push({ x: x + (side === 'E' ? .03 : side === 'W' ? -.03 : 0), y, z: z + (side === 'S' ? .03 : side === 'N' ? -.03 : 0), w, h, ry: { S: 0, N: PI, E: PI / 2, W: -PI / 2 }[side] });
const sign = (text, x, y, z, w, h, ry, bg, fg, font = '700 64px "Familjen Grotesk",sans-serif') => SIGNS.push({ text, x, y, z, w, h, ry, bg, fg, font });

// ---------- Paikat ja esineet ----------
function place(id, name, o) { return P[id] = { id, name, y: 0, h: 3, spots: {}, ...o }; }
function spot(pl, key, x, z, yaw, pose = 'stand', sy = 0) { (pl.spots[key] = pl.spots[key] || []).push({ x, z, yaw, pose, sy }); }
// ry: esineen etupuolen suunta. mode 'use' = seistään edessä, 'seat' = istutaan, 'lie' = maataan
function obj(t, pl, x, z, ry, o = {}) {
  const mode = o.mode || 'use', dist = o.dist ?? .85, [fx, fz] = rot(ry, 0, -1);
  const s = mode === 'use' ? { x: x + fx * dist, z: z + fz * dist, yaw: ry + PI, pose: 'stand', sy: 0 } : { x: x + (o.sx || 0), z: z + (o.sz || 0), yaw: ry, pose: mode === 'seat' ? 'sit' : 'lie', sy: o.sy ?? (mode === 'seat' ? .46 : .55) };
  const e = { t, x, z, y: pl.y, ly: o.ly ?? 1.1, place: pl, seat: s, name: o.name, on: true, reach: o.reach || 2.1, far: o.far }; OBJ.push(e);
  if (!o.nospot) spot(pl, o.key || t, s.x, s.z, s.yaw, s.pose, s.sy); return e;
}
const L = (G, x, y, z, ry) => (lx, ly, lz, w, h, d, c) => { const [a, b] = rot(ry, lx, lz); G.b(x + a, y + ly, z + b, w, h, d, c, ry); };
const block = (x, y, z, ry, w, d, h, lx = 0, lz = 0) => { const [a, b] = rot(ry, lx, lz), r = Math.abs(Math.sin(ry)) > .5; return col(x + a - (r ? d : w) / 2, z + b - (r ? w : d) / 2, x + a + (r ? d : w) / 2, z + b + (r ? w : d) / 2, y, y + h); };

const F = { // huonekalut, etupuoli -z
  bed(G, pl, x, z, ry, c = '#5f86b8', key) { const b = L(G, x, pl.y, z, ry); b(0, .12, 0, 1.05, .24, 2.05, '#8a6440'); b(0, .34, 0, 1, .18, 2, '#f3efe6'); b(0, .42, -.3, 1.04, .14, 1.4, c); b(0, .5, .74, .7, .12, .38, '#fff'); b(0, 0, 1.02, 1.1, .95, .07, '#6f4f33'); block(x, pl.y, z, ry, 1.1, 2.1, .6); return obj('bed', pl, x, z, ry, { mode: 'lie', key, ly: .8 }); },
  stove(G, pl, x, z, ry) { const b = L(G, x, pl.y, z, ry); b(0, 0, 0, .7, .9, .62, '#eceae6'); b(0, .9, 0, .68, .03, .6, '#26262b'); b(0, .25, -.32, .5, .4, .02, '#33333a'); b(-.15, .93, .05, .24, .14, .24, '#b8412f'); block(x, pl.y, z, ry, .7, .62, 1); return obj('stove', pl, x, z, ry, { ly: 1.3 }); },
  counter(G, pl, x, z, ry, w = 1.6, c = '#dfe6e2') { const b = L(G, x, pl.y, z, ry); b(0, 0, 0, w, .88, .6, c); b(0, .88, 0, w + .04, .05, .64, '#a77a4d'); b(0, 1.6, .18, w, .6, .3, c); block(x, pl.y, z, ry, w, .6, 1); },
  fridge(G, pl, x, z, ry, c = '#f0f1ee') { const b = L(G, x, pl.y, z, ry); b(0, 0, 0, .7, 1.85, .66, c); b(.26, .9, -.35, .04, .6, .04, '#999'); block(x, pl.y, z, ry, .7, .66, 1.9); },
  table(G, pl, x, z, w = 1.5, d = .9, chairs = 4, c = '#b98452', t = 'table') { G.b(x, pl.y + .7, z, w, .06, d, c); for (const i of [-1, 1]) for (const j of [-1, 1]) G.b(x + i * (w / 2 - .08), pl.y, z + j * (d / 2 - .08), .07, .7, .07, c); block(x, pl.y, z, 0, w, d, .8);
    const s = [[-w / 4, d / 2 + .3, 0], [w / 4, -d / 2 - .3, PI], [w / 4, d / 2 + .3, 0], [-w / 4, -d / 2 - .3, PI]].slice(0, chairs); let first; for (const [a, b, r] of s) { F.chair(G, pl, x + a, z + b, r, c); const o = obj(t, pl, x + a, z + b, r, { mode: 'seat', ly: .9 }); first = first || o; } return first; },
  chair(G, pl, x, z, ry, c = '#b98452') { const b = L(G, x, pl.y, z, ry); b(0, .42, 0, .44, .05, .44, c); b(0, .46, .2, .42, .5, .05, c); for (const i of [-1, 1]) for (const j of [-1, 1]) b(i * .18, 0, j * .18, .045, .43, .045, c); },
  sofa(G, pl, x, z, ry, c = '#c25b43', w = 2.1) { const b = L(G, x, pl.y, z, ry); b(0, .1, 0, w, .32, .85, c); b(0, .36, .33, w, .52, .22, c); b(-w / 2 + .1, .2, 0, .2, .45, .88, c); b(w / 2 - .1, .2, 0, .2, .45, .88, c); b(-w / 4 + .03, .42, -.06, w / 2 - .25, .1, .6, c); b(w / 4 - .03, .42, -.06, w / 2 - .25, .1, .6, c); block(x, pl.y, z, ry, w, .85, .7); const [a, d] = rot(ry, .5, 0); obj('sofa', pl, x - a, z - d, ry, { mode: 'seat', ly: 1, sy: .5 }); spot(pl, 'sofa', x + a, z + d, ry, 'sit', .5); },
  tv(G, pl, x, z, ry, s = 1) { const b = L(G, x, pl.y, z, ry); b(0, 0, 0, 1.5 * s, .42, .4, '#7b5a3c'); b(0, .5, .02, 1.3 * s, .76 * s, .06, '#17171c'); b(0, .55, -.02, 1.2 * s, .66 * s, .02, '#3d6f8f'); block(x, pl.y, z, ry, 1.5 * s, .4, 1); },
  desk(G, pl, x, z, ry, t = 'desk', c = '#c79a63', mode = 'seat') { const b = L(G, x, pl.y, z, ry); b(0, .7, 0, 1.4, .05, .66, c); b(-.62, 0, 0, .08, .7, .6, c); b(.62, 0, 0, .08, .7, .6, c); b(-.1, .76, .14, .55, .36, .03, '#1d1f26'); b(-.1, .8, .12, .5, .28, .01, '#7fb7d6'); b(.45, .75, -.05, .22, .03, .3, '#f7f4ee'); block(x, pl.y, z, ry, 1.4, .66, .8); const [a, d] = rot(ry, 0, -.62); F.chair(G, pl, x + a, z + d, ry + PI, '#4d5766'); return obj(t, pl, x + a, z + d, ry + PI, { mode: 'seat', ly: 1.1 }); },
  shower(G, pl, x, z, ry) { const b = L(G, x, pl.y, z, ry); b(0, 0, 0, 1.1, .1, 1.1, '#e8eef0'); b(0, 0, .53, 1.1, 2.1, .05, '#bcd8dd'); b(-.53, 0, 0, .05, 2.1, 1.1, '#bcd8dd'); b(0, 1.95, .3, .22, .05, .22, '#999'); b(0, 1, .48, .04, 1, .04, '#999'); block(x, pl.y, z, ry, .1, 1.1, 2, -.53); return obj('shower', pl, x, z, ry, { ly: 1.4, dist: .2 }); },
  shelf(G, pl, x, z, ry, w = 1.2, h = 1.9) { const b = L(G, x, pl.y, z, ry); b(0, 0, .14, w, h, .04, '#8a6440'); b(-w / 2, 0, 0, .05, h, .3, '#a5784c'); b(w / 2, 0, 0, .05, h, .3, '#a5784c'); const cs = ['#b8412f', '#2f6f8f', '#d9a63a', '#4b7a4f', '#75507b', '#e8e0cf']; for (let y = .05; y < h; y += .45) { b(0, y, 0, w, .04, .3, '#a5784c'); for (let i = -w / 2 + .08; i < w / 2 - .08; i += .09) if (rnd() > .18) b(i, y + .04, .03, .06, .22 + rnd() * .12, .2, cs[Math.floor(rnd() * 6)]); } block(x, pl.y, z, ry, w, .34, h); },
  rug(G, pl, x, z, w, d, c, c2) { G.b(x, pl.y + .03, z, w, .015, d, c); G.b(x, pl.y + .045, z, w - .3, .006, d - .3, c2 || '#f2e6d0'); G.b(x, pl.y + .05, z, w - .6, .006, d - .6, c); },
  plant(G, pl, x, z, s = 1) { G.cy(x, pl.y, z, .18 * s, .32 * s, '#b5694a'); for (let i = 0; i < 7; i++) G.add(T.ico, x + Math.sin(i * 2.4) * .18 * s, pl.y + (.55 + .13 * i) * s, z + Math.cos(i * 2.4) * .18 * s, .16 * s, .24 * s, .16 * s, i % 2 ? '#4f8a4d' : '#3c7345'); },
  lift(G, pl, x, z, ry) { const b = L(G, x, pl.y, z, ry); b(0, 0, .3, 1.7, 2.5, .5, '#a9afb5'); b(-.33, .05, .03, .64, 2.1, .06, '#d5dade'); b(.33, .05, .03, .64, 2.1, .06, '#d5dade'); b(0, 2.2, .02, .4, .16, .06, '#2b2f36'); b(.75, 1.05, .02, .1, .2, .06, '#ffd23f'); block(x, pl.y, z, ry, 1.7, .6, 2.5, 0, .3); const [a, d] = rot(ry, 0, -.8); pl.lift = { x: x + a, z: z + d, yaw: ry }; return obj('lift', pl, x, z, ry, { ly: 1.7, dist: .8 }); },
  lampC(G, pl, x, z) { G.b(x, pl.y + pl.h - .5, z, .03, .5, .03, '#444'); G.cy(x, pl.y + pl.h - .75, z, .26, .26, '#f2c14e', 0); },
  art(G, x, y, z, w, h, ry, c1, c2) { const b = L(G, x, y, z, ry); b(0, 0, 0, w, h, .05, '#2a2a2e'); b(0, .05, -.03, w - .1, h - .1, .01, c1); b(-w * .15, h * .2, -.037, w * .4, h * .45, .01, c2); },
};

// ---------- Järvi ja maasto ----------
const shoreN = x => 50 + 3 * Math.sin(x * .045) + 1.6 * Math.sin(x * .13 + 1), shoreS = x => 128 + 2.6 * Math.sin(x * .06 + 1);
const lakeIn = (x, z) => Math.min(z - shoreN(x), shoreS(x) - z) - Math.max(0, Math.abs(x) - 175) * .8; // >0 vedessä
const TR = { x0: -110, x1: 110, z0: -72, z1: 150, r: 30 };
const outLoop = (x, z) => Math.max(TR.x0 - x, x - TR.x1, TR.z0 - z, z - TR.z1);
const hills = (x, z) => 9 + 8 * Math.sin(x * .021 + 1.3) * Math.cos(z * .017) + 5 * Math.sin(x * .05 + z * .037);
function groundY(x, z) { const l = lakeIn(x, z), o = outLoop(x, z); let y = o > 14 ? smooth(14, 95, o) * hills(x, z) * 1.5 : 0; if (l > -75) y = lerp(y, 0, smooth(-75, -5, l)); if (l > -1.5) y = Math.min(y, 0) - smooth(-1.5, 7, l) * 2.6; return y; }

function terrain() {
  const n = 170, S = 620, g = new THREE.PlaneGeometry(S, S, n, n); g.rotateX(-PI / 2); g.translate(0, 0, 40);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i)));
  const f = g.toNonIndexed(); f.computeVertexNormals(); const q = f.attributes.position, cs = new Float32Array(q.count * 3), kind = [];
  const gr = ['#7f9a4a', '#8aa24d', '#77923f', '#94a650'].map(C), fo = ['#8a7a3c', '#6d7f3a', '#a08a3e', '#5f7436'].map(C), sa = C('#d9c48f'), be = C('#5a6a52');
  for (let i = 0; i < q.count; i += 3) {
    const x = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, z = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3, l = lakeIn(x, z), k = Math.floor(rnd() * 4);
    const c = l > 3 ? be : l > -2.6 ? sa : outLoop(x, z) > 6 ? fo[k] : gr[k], j = .94 + rnd() * .12; kind.push([l > 3 ? 'be' : l > -2.6 ? 'sa' : outLoop(x, z) > 6 ? 'fo' : 'gr', k, j]);
    for (let m = 0; m < 3; m++) { cs[(i + m) * 3] = c.r * j; cs[(i + m) * 3 + 1] = c.g * j; cs[(i + m) * 3 + 2] = c.b * j; }
  }
  f.setAttribute('color', new THREE.BufferAttribute(cs, 3)); const m = new THREE.Mesh(f, M.world); m.receiveShadow = true; scene.add(m); SEA.ground = { m, kind };
}
const water = { u: { t: { value: 0 }, sky: { value: new THREE.Color() }, deep: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, sunC: { value: new THREE.Color() }, fogC: { value: new THREE.Color() }, fogN: { value: 60 }, fogF: { value: 420 } } };
function lake() {
  const g = new THREE.PlaneGeometry(620, 130, 1, 1); g.rotateX(-PI / 2); g.translate(0, -.42, 89);
  const m = new THREE.ShaderMaterial({ uniforms: water.u, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform float t,fogN,fogF;uniform vec3 sky,deep,sun,sunC,fogC;
    vec2 h(vec2 p){return vec2(cos(p.x*.9+t*1.1)+cos(p.x*.37+p.y*.6-t*.7)*1.2+cos(p.y*2.3+p.x*1.7+t*1.9)*.5,cos(p.y*1.1-t*.9)+cos(p.y*.45-p.x*.5+t*.6)*1.2+cos(p.x*2.6-p.y*1.2-t*2.1)*.5);}
    void main(){vec3 v=normalize(cameraPosition-w);float d=length(cameraPosition-w);vec2 s=h(w.xz)*.045/(1.+d*.012);vec3 n=normalize(vec3(s.x,1.,s.y));
    float f=.06+.94*pow(1.-max(dot(n,v),0.),3.);vec3 c=mix(deep,sky,clamp(f,0.,1.));float sp=pow(max(dot(reflect(-normalize(sun),n),v),0.),160.);c+=sunC*sp*1.6;
    c=mix(c,fogC,smoothstep(fogN,fogF,d));gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
    }` });
  scene.add(SEA.water = new THREE.Mesh(g, m));
}

// ---------- Puut ----------
M.tree = new THREE.MeshLambertMaterial({ vertexColors: true }); // lehvästö värjätään puittain, runko jää omanväriseksi
M.tree.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', THREE.ShaderChunk.color_vertex.replace('vColor.xyz *= instanceColor.xyz;', 'vColor.xyz *= mix( vec3( 1.0 ), instanceColor.xyz, step( 0.79, color.b ) );')); };
function trees() {
  const birch = new Geo(), spruce = new Geo(); // korkeus noin 6 ja 8
  birch.add(T.cyl6, 0, 2, 0, .13, 4, .13, '#eeeae0'); for (const y of [.7, 1.5, 2.2, 3]) birch.add(T.cyl6, 0, y, 0, .136, .12, .136, '#4a443e');
  birch.add(T.ico, 0, 4.6, 0, 1.45, 1.9, 1.45, '#ffffff').add(T.ico, .8, 3.8, .3, .9, 1.1, .9, '#ececec').add(T.ico, -.7, 4.1, -.4, 1, 1.2, 1, '#f6f6f6').add(T.ico, .1, 6, .1, .9, 1.1, .9, '#ffffff');
  spruce.add(T.cyl6, 0, .6, 0, .18, 1.2, .18, '#6b4a33'); for (let i = 0; i < 5; i++) spruce.add(T.cone, 0, 1.9 + i * 1.35, 0, 1.75 - i * .31, 2.3, 1.75 - i * .31, ['#ffffff', '#ededed', '#ffffff', '#ededed', '#ffffff'][i]);
  const B = [], S = [], free = (x, z) => !COL.some(c => x > c.x0 - 2.2 && x < c.x1 + 2.2 && z > c.z0 - 2.2 && z < c.z1 + 2.2) && !ROADS.some(r => x > r[0] - 1.6 && x < r[2] + 1.6 && z > r[1] - 1.6 && z < r[3] + 1.6);
  for (let i = 0; i < 2600 && B.length + S.length < 900; i++) { const a = rnd() * 560 - 280, b = rnd() * 520 - 210, o = outLoop(a, b), l = lakeIn(a, b); if (l > -3 || o < 7) continue; (rnd() < .42 ? B : S).push([a, b, .8 + rnd() * .8]); }
  const near = [[-14, -20], [14, -21], [-14, 20], [14, 20], [-4.6, 24], [5, 31], [-5, 38], [12, 30], [20, 26], [30, 24], [38, 30], [44, 24], [22, 40], [36, 42], [48, 38], [-12, 28], [-14, 40], [-26, 28], [-34, 34], [-30, 43], [-80, 14], [-90, 22], [-94, 4], [-42, 40], [-20, -28], [-44, -30], [-58, -34], [-72, -34], [-88, -30], [-94, -12], [14, -36], [22, -40], [44, -34], [56, -36], [68, -34], [80, -38], [92, -34], [96, -14], [92, 14], [94, 30], [90, 44], [57, 20], [57, 40], [-40, -45], [-60, -52], [-30, -56], [36, -54], [60, -56], [-28, 138], [6, 138], [-34, 133], [16, 134], [24, 140], [-44, 137], [-60, 138], [44, 138], [62, 136], [-80, 140], [80, 140], [12, 142]];
  for (const [x, z] of near) if (free(x, z) && lakeIn(x, z) < -1) { (rnd() < .68 ? B : S).push([x, z, .85 + rnd() * .5]); col(x - .22, z - .22, x + .22, z + .22, 0, 4); }
  const fb = new Geo(), fs = new Geo(), T0 = flat(new THREE.IcosahedronGeometry(1, 0)); // kaukaiset puut: harvempi verkko, ei varjoa
  fb.add(T.cyl6, 0, 2, 0, .15, 4, .15, '#d8d3c8').add(T0, 0, 4.7, 0, 1.6, 2.2, 1.6, '#ffffff').add(T0, .6, 3.9, .2, 1.15, 1.3, 1.15, '#ececec').add(T0, -.6, 4.2, -.3, 1.2, 1.4, 1.2, '#f6f6f6');
  fs.add(T.cyl6, 0, .6, 0, .18, 1.2, .18, '#6b4a33'); for (let i = 0; i < 3; i++) fs.add(T.cone, 0, 2.2 + i * 2.4, 0, 1.75 - i * .5, 3.4, 1.75 - i * .5, i % 2 ? '#ededed' : '#ffffff');
  const inst = (G, F0, list, cols) => {
    const q = list.map(([x, z, s]) => { _q.setFromEuler(_e.set(0, rnd() * 6, 0)); return [new THREE.Matrix4().compose(_p.set(x, groundY(x, z) - .05, z), _q, _s.set(s, s * (.9 + rnd() * .25), s)), Math.floor(rnd() * cols.length), outLoop(x, z) > 26]; });
    for (const far of [false, true]) { const l = q.filter(e => e[2] === far); if (!l.length) continue; const m = new THREE.InstancedMesh((far ? F0 : G).geo(), M.tree, l.length); l.forEach((e, i) => { m.setMatrixAt(i, e[0]); m.setColorAt(i, lin(cols[e[1]])); }); m.castShadow = !far; m.frustumCulled = false; scene.add(m); SEA.trees.push({ m, far, birch: G === birch, k: l.map(e => e[1]) }); }
  };
  // rungon väri kerrotaan, joten lehdet värjätään instanssivärillä; koivuissa ruska
  inst(birch, fb, B, ['#f2b632', '#ffcf4a', '#e08a2c', '#d9622b', '#c9b23a', '#f5c542']); inst(spruce, fs, S, ['#3f6b46', '#35603f', '#4a7a4d', '#2f5a42']);
}

// ---------- Kadut ----------
const ROADS = [[-94, -3.6, -18, 3.6], [18, -3.6, 96, 3.6], [-3.6, -50, 3.6, -16], [-3.2, 16, 3.2, 47], [69, 3.6, 75, 22], [-18, -16, 18, 16], [-16, -52, 16, -48], [-59, 3.6, -53, 8]];
function streets() {
  const G = new Geo(), as = '#5c6068', sw = '#b9b4a9', q = (x0, z0, x1, z1, y, c) => G.b((x0 + x1) / 2, y - .1, (z0 + z1) / 2, x1 - x0, .1, z1 - z0, c);
  for (const r of ROADS) if (r[0] !== -18 || r[2] !== 18) { q(r[0] - (r[2] - r[0] > r[3] - r[1] ? 0 : 1.8), r[1] - (r[2] - r[0] > r[3] - r[1] ? 1.8 : 0), r[2] + (r[2] - r[0] > r[3] - r[1] ? 0 : 1.8), r[3] + (r[2] - r[0] > r[3] - r[1] ? 1.8 : 0), .035, sw); }
  for (const r of ROADS) if (r[0] !== -18 || r[2] !== 18) q(r[0], r[1], r[2], r[3], .055, as);
  for (let x = -92; x < 95; x += 4) if (Math.abs(x) > 20) G.b(x, .05, 0, 1.6, .012, .12, '#eceae2'); for (let z = -46; z < -18; z += 4) G.b(0, .05, z, .12, .012, 1.6, '#eceae2');
  for (const x of [-21, 21]) for (let i = -3; i <= 3; i++) G.b(x, .052, i * 1, 2, .012, .5, '#f4f2ea'); for (let i = -3; i <= 3; i++) G.b(i * 1, .052, -19, .5, .012, 2, '#f4f2ea');
  // tori: laatat
  q(-18, -16, 18, 16, .06, '#a99f92'); const tc = ['#c9beb0', '#bdb1a2', '#d3c9bb', '#c2b19c']; for (let i = -9; i < 9; i++) for (let j = -8; j < 8; j++) G.b(i * 2 + 1, .055, j * 2 + 1, 1.92, .02, 1.92, tc[Math.floor(rnd() * 4)]);
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; G.b(Math.cos(a) * 5.2, .075, Math.sin(a) * 5.2, .7, .012, 1.3, '#a4503c', -a); }
  // laiturit ja polut
  q(-32, -70.2, 32, -61, .12, '#b7b2a8'); q(-32, -70.2, 32, -69.7, .13, '#f0d23c'); q(102, -20, 108.2, 32, .12, '#b7b2a8'); q(107.7, -20, 108.2, 32, .13, '#f0d23c'); q(-48, 141.8, 12, 148.2, .12, '#b7b2a8'); q(-48, 147.7, 12, 148.2, .13, '#f0d23c');
  q(94, -2, 102, 4, .05, sw); q(10, -61, 16, -52, .05, sw); q(-6, 137, -2, 142, .04, '#cdb98f'); q(3, 24, 48, 27, .03, '#cdb98f'); q(24, 24, 27, 44, .03, '#cdb98f'); q(74, -14, 92, -11, .03, '#cdb98f'); q(76, -12, 79, -3, .03, '#cdb98f');
  G.put(false);
}

function lamp(G, x, z) { G.cy(x, 0, z, .07, 4, '#3a4048'); G.b(x, 4, z, .5, .06, .5, '#3a4048'); LAMPS.push([x, 3.8, z]); col(x - .1, z - .1, x + .1, z + .1); }
function bench(G, pl, x, z, ry, key = 'penkki') { const b = L(G, x, pl.y, z, ry); for (const i of [-.8, .8]) b(i, 0, 0, .07, .44, .45, '#3a4048'); b(0, .42, -.08, 1.9, .05, .18, '#a4683c'); b(0, .42, .12, 1.9, .05, .18, '#a4683c'); b(0, .62, .24, 1.9, .28, .05, '#a4683c'); b(0, .46, 0, .05, .2, .42, '#3a4048'); block(x, pl.y, z, ry, 1.9, .5, .6); const [a, d] = rot(ry, .5, 0), o = obj('bench', pl, x + a, z + d, ry, { mode: 'seat', key, ly: 1 }); spot(pl, key, x - a, z - d, ry, 'sit', .46); return o; }
function bin(G, pl, x, z) { G.cy(x, 0, z, .24, .75, '#3f6b57'); G.cy(x, .75, z, .27, .06, '#2f5244'); col(x - .24, z - .24, x + .24, z + .24, 0, 1); obj('roskis', pl, x, z, 0, { ly: 1.1, nospot: 1 }); }
function cottage(G, x, z, w, d, c, ry = 0) { // koristetalo
  G.b(x, 0, z, w, 2.9, d, c); G.add(T.roof, x, 2.9, z, w + .7, 2, d + .9, '#4b4a4f'); G.b(x - w * .25, 3.6, z, .5, 1.7, .5, '#8d4b3a'); for (const i of [-1, 1]) for (const j of [-1, 1]) G.b(x + i * w / 2, 0, z + j * d / 2, .16, 2.9, .16, '#f4f1ea');
  for (const s of ['S', 'N']) for (const a of [-w * .3, w * .3]) { const zz = z + (s === 'S' ? d / 2 : -d / 2); G.b(x + a, 1, zz, 1.15, 1.25, .08, '#f4f1ea'); fake(x + a, 1.62, zz + (s === 'S' ? .03 : -.03), .95, 1.05, s); } G.b(x, 0, z + d / 2, 1, 2.1, .1, '#3f5a52'); col(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, 5);
}
function car(G, x, z, ry, c, lux) { const b = L(G, x, 0, z, ry); b(0, .32, 0, 1.75, .5, 4.2, c); b(0, .8, .25, 1.55, .5, 2.2, '#22262e'); b(0, 1.28, .25, 1.45, .06, 1.9, c); for (const i of [-.8, .8]) for (const j of [-1.35, 1.35]) b(i, 0, j, .22, .6, .6, '#1c1c20'); b(.55, .5, -2.11, .3, .14, .04, '#fff7d8'); b(-.55, .5, -2.11, .3, .14, .04, '#fff7d8'); b(.6, .5, 2.11, .26, .12, .04, '#c22'); b(-.6, .5, 2.11, .26, .12, .04, '#c22'); if (lux) b(0, .42, -2.13, .7, .2, .04, '#d8dade'); block(x, 0, z, ry, 1.8, 4.2, 1.3); }

// ---------- Rakennukset ----------
function town() {
  let G, p;
  const tori = place('tori', 'Tori', { out: 1, node: 'Tw' }), puisto = place('puisto', 'Rantapuisto', { out: 1, node: 'K1' }), piha = place('piha', 'Koulun piha', { out: 1, node: 'Y1' }), laituri = place('laituri', 'Laituri', { out: 1, node: 'S3' }), hauta = place('hauta', 'Hautausmaa', { out: 1, node: 'H1' }), perron = place('perron', 'Asemalaituri', { out: 1, node: 'P2' }), ranta = place('vastaranta', 'Vastaranta', { out: 1, node: 'V1' });

  // Tori
  G = new Geo(); G.b(0, .06, 0, 2.6, .5, 2.6, '#8f8a85'); G.b(0, .56, 0, 1.6, 1.1, 1.6, '#a39e98'); { const y = 1.66, c = '#5d8a7a'; G.b(-.16, y, 0, .22, .95, .26, c).b(.16, y, 0, .22, .95, .26, c).b(0, y + .85, 0, .66, .85, .38, c).b(.42, y + .95, -.1, .16, .7, .2, c).b(-.42, y + .95, .06, .16, .7, .2, c).sp(0, y + 1.95, 0, .22, c, 1, 1.2, 1).b(0, y + 2.12, 0, .52, .05, .52, c).b(0, y + 2.15, 0, .32, .28, .32, c); }
  col(-1.3, -1.3, 1.3, 1.3); obj('patsas', tori, 0, .8, PI, { ly: 2.2, dist: 1.3, reach: 2.8 }); G.b(0, .8, .82, .9, .4, .04, '#c9a24a');
  bench(G, tori, -9, -9, PI); bench(G, tori, 9, -9, PI); bench(G, tori, -9, 9, 0); bench(G, tori, 9, 9, 0); bench(G, tori, -13.5, 2, -PI / 2); bin(G, tori, -11, -9.2); bin(G, tori, 11, 9.2);
  { const x = 9.5, z = 3; G.b(x, .06, z, 3.4, .9, 1.3, '#e9e2d3'); G.b(x, .95, z, 3.6, .06, 1.5, '#a4683c'); for (const i of [-1.7, 1.7]) for (const j of [-1, 1]) G.b(x + i, 0, z + j, .08, 2.5, .08, '#eee'); for (let i = 0; i < 6; i++) G.b(x - 1.5 + i * .6, 2.45, z, .6, .1, 2.6, i % 2 ? '#fff6ea' : '#e2622f'); for (let i = 0; i < 6; i++) G.b(x - 1.4 + i * .55, 1.02, z - .1, .36, .16, .5, ['#d99b4f', '#c97b3a', '#e6b768'][i % 3]); block(x, 0, z, 0, 3.4, 1.3, 1); obj('koju', tori, x - .4, z + .7, PI, { ly: 1.5, dist: .7 }); sign('LIHAPIIRAKKA 4,80', x, 1.95, z + 1.02, 2.4, .36, 0, '#e2622f', '#fff6ea'); }
  { const x = -8, z = -3.4; G.cy(x, .06, z, 1.7, .05, '#d9764a'); obj('soitto', tori, x, z, PI, { mode: 'seat', sy: 0, ly: 1.3 }); tori.spots.soitto[0].pose = 'stand'; OBJ[OBJ.length - 1].seat.pose = 'stand'; }
  for (const [x, z] of [[-15, -13], [15, -13], [-15, 13], [15, 13], [-6, -14], [6, 14]]) lamp(G, x, z);
  for (const [x, z] of [[-15.5, 7], [15.5, -7], [5, -13], [-5, 13]]) { G.b(x, .06, z, 1.7, .42, 1.7, '#8b6a4c'); for (let i = 0; i < 9; i++) G.add(T.ico, x + (i % 3 - 1) * .48, .62, z + (Math.floor(i / 3) - 1) * .48, .24, .3, .24, ['#c9427a', '#e8872e', '#7a4aa0', '#f2c33a'][i % 4]); col(x - .85, z - .85, x + .85, z + .85, 0, .6); }
  G.put();

  // Kerrostalo
  G = new Geo(); { const x = -30, z = -13.5, w = 13, d = 10, wc = '#e8b48a'; const lob = place('rappu', 'Kerrostalo, rappu', { x, z, w, d, door: 'Dk', inn: { x, z: z + 3.6 }, h: 3 });
    room(G, { x, z, w, d, h: 3, out: '#d99a6c', inn: '#d9e3dc', fl: '#9aa09c', doors: [{ s: 'S', at: 0, w: 1.7 }], wins: [{ s: 'S', at: -4, w: 2 }, { s: 'S', at: 4, w: 2 }], doorCol: '#2f5d62' });
    F.lift(G, lob, x + 5, z - 4.4, PI); G.b(x - 5.9, 1, z, .2, 1, 3, '#6d7a80'); for (let i = 0; i < 6; i++) G.b(x - 5.78, 1.1 + (i % 2) * .45, z - 1 + Math.floor(i / 2) * 1, .02, .3, .8, '#c9d2d4'); F.plant(G, lob, x + 5.5, z + 4.2, 1.2);
    const homes = [['a1', 'Elman koti', '#e9d3bf', '#a77a4d', '#b56aa3'], ['a2', 'Koskien koti', '#f1e2b8', '#b98d5f', '#3f8f8a'], ['a3', 'Veikon koti', '#cfdbe4', '#8f6a45', '#35567f'], ['a4', 'Kimppakämppä', '#f3d2c2', '#a5835f', '#ff7a3d'], ['a5', 'Viides kerros', '#dfe5cf', '#b08a5c', '#8a6f4a']];
    homes.forEach(([id, name, inn, fl, sof], i) => {
      const y = 3.2 + i * 3, a = place(id, name, { x, z, w, d, y, up: 'rappu', h: 2.8, color: sof });
      room(G, { x, z, w, d, y, h: 2.8, out: i % 2 ? '#e2a878' : wc, inn, fl, board: '#8a6440', wins: [{ s: 'S', at: -4, w: 1.8 }, { s: 'S', at: 0, w: 1.8 }, { s: 'S', at: 4, w: 1.8 }, { s: 'N', at: -1.6, w: 1.4 }, { s: 'W', at: 0, w: 1.8 }, { s: 'E', at: .5, w: 1.8 }] });
      F.lift(G, a, x + 5, z - 4.4, PI); F.fridge(G, a, x - 5.9, z - 4.5, PI, id === 'a4' ? '#e2622f' : '#f0f1ee'); F.stove(G, a, x - 5.1, z - 4.55, PI); F.counter(G, a, x - 3.8, z - 4.55, PI, 1.7); F.table(G, a, x - 3.9, z - 1.6, 1.4, .85);
      F.rug(G, a, x + 1, z - 1.9, 2.8, 2.2, sof, '#f2e6d0'); F.sofa(G, a, x + 1, z - .9, 0, sof); F.tv(G, a, x + 1, z - 4.5, PI); F.lampC(G, a, x - 3.9, z - 1.6);
      F.bed(G, a, x - 5.6, z + 3.7, 0, ['#c78fb5', '#58a7a0', '#4a6fa5', '#e58a4a', '#7a8f5a'][i]); F.bed(G, a, x - 3.7, z + 3.7, 0, ['#e6c7da', '#f2c33a', '#9ab0c9', '#3fb573', '#c9a86a'][i]); F.desk(G, a, x + .1, z + 4.4, 0); F.shower(G, a, x + 5.8, z + 4.2, -PI / 2); F.plant(G, a, x + 2.2, z + 4.3, .9); F.shelf(G, a, x + 6.2, z + .9 - 2.9, PI / 2, 1.2);
      const hx = x + 3.6, hz = z + 2.4;
      if (id === 'a1') { const b = L(G, hx, y, hz, PI * .75); b(0, .4, 0, .55, .06, .5, '#7a4a2f'); b(0, .45, .25, .55, .8, .06, '#7a4a2f'); b(-.28, .1, 0, .05, .06, 1, '#7a4a2f'); b(.28, .1, 0, .05, .06, 1, '#7a4a2f'); b(0, .46, -.02, .5, .06, .45, '#b56aa3'); obj('keinutuoli', a, hx, hz, PI * .75, { mode: 'seat', key: 'harraste' }); for (let k = 0; k < 6; k++) F.art(G, x + 6.3, y + 1.3 + (k % 2) * .5, z - .2 + k * .28, .34, .42, PI / 2, '#d9cdb8', ['#6b5a4a', '#8a7a66'][k % 2]); obj('kuvat', a, x + 6.3, z + .5, PI / 2, { ly: 1.7 }); }
      if (id === 'a2') { G.b(hx, y, hz, .9, .45, .55, '#e2622f'); for (let k = 0; k < 8; k++) G.b(hx + rnd() * 1.4 - .7, y + .03, hz + .5 + rnd() * .6, .14, .12, .14, ['#3f8fe0', '#ffd23f', '#e0486e', '#4fae6a'][k % 4], rnd()); block(hx, y, hz, 0, .9, .55, .5); obj('lelut', a, hx, hz, PI, { ly: .9, key: 'harraste' }); F.art(G, x - 5.94, y + 1.75, z - 4.13, .3, .36, PI, '#fff', '#7fd06a'); }
      if (id === 'a3' || id === 'a5') { G.b(hx, y + .7, hz, 2.2, .08, 1.5, '#5f8a4a'); for (const i2 of [-1, 1]) for (const j of [-1, 1]) G.b(hx + i2, y, hz + j * .65, .07, .7, .07, '#7a5a3c'); for (let k = 0; k < 28; k++) { const t = k / 28 * TAU; G.b(hx + Math.cos(t) * .85, y + .78, hz + Math.sin(t) * .55, .05, .02, .16, '#4a4a4a', -t); } G.b(hx, y + .79, hz + .55, .5, .13, .12, '#b3242b'); G.b(hx + .45, y + .79, hz + .5, .3, .13, .12, '#f3e6c8', .3); G.b(hx - .2, y + .78, hz, .3, .2, .22, '#d9c08c'); G.add(T.cone, hx + .3, y + .92, hz, .1, .28, .1, '#3f6b46'); block(hx, y, hz, 0, 2.2, 1.5, .8); obj('juna3', a, hx, hz, PI, { ly: 1.2, dist: 1.15, key: 'harraste' }); }
      if (id === 'a4') { G.b(hx, y, hz, .5, .9, .4, '#26262b'); G.sp(hx, y + .55, hz - .2, .17, '#55555c', 1, 1, .4); G.b(hx + .7, y, hz, .06, 1.4, .06, '#333'); G.sp(hx + .7, y + 1.45, hz, .07, '#ddd'); G.b(hx - .6, y + .1, hz + .1, .34, .5, .1, '#d98a3c'); G.b(hx - .6, y + .6, hz + .1, .08, .55, .05, '#6b4a33'); block(hx, y, hz, 0, 1.4, .5, 1); obj('studio', a, hx, hz, 0, { ly: 1.5, key: 'harraste', dist: 1 }); }
    });
    { const y = 18.2, a = place('a6', 'Ullakko', { x, z, w, d, y, up: 'rappu', h: 2.8, color: '#8d6b52' }); // tyhjä koti: patja, hella ja tilaa
      room(G, { x, z, w, d, y, h: 2.8, out: '#c98a5e', inn: '#efe6d8', fl: '#a3805c', board: '#7d5a3c', wins: [{ s: 'S', at: -3, w: 1.6 }, { s: 'S', at: 3, w: 1.6 }, { s: 'W', at: 0, w: 1.6 }, { s: 'E', at: .5, w: 1.6 }] }); F.lift(G, a, x + 5, z - 4.4, PI); F.stove(G, a, x - 5.1, z - 4.55, PI); F.counter(G, a, x - 3.8, z - 4.55, PI, 1.7, '#c9d2c4'); F.shower(G, a, x + 5.8, z + 4.2, -PI / 2);
      G.b(x - 5.5, y + .03, z + 3.7, 1, .16, 2, '#d9d3c4'); G.b(x - 5.5, y + .19, z + 3.45, 1.02, .05, 1.4, '#7c8a94'); G.b(x - 5.5, y + .2, z + 4.45, .6, .1, .36, '#fff'); obj('bed', a, x - 5.5, z + 3.7, 0, { mode: 'lie', ly: .7, sy: .3 }); F.chair(G, a, x - 3.8, z - 2.4, 0, '#8a6440'); obj('table', a, x - 3.8, z - 2.4, 0, { mode: 'seat', ly: .9 }); G.b(x - 3.8, y + .03, z - 3.1, .6, .5, .4, '#b98452'); }
    G.b(x, 21.1, z, w + .5, .35, d + .5, '#5a4a48'); G.b(x - 3, 21.4, z, 1, 1.2, 1, '#8d4b3a'); G.b(x + 2, 21.4, z + 1, 1.6, 1.4, 1.6, '#9a9a98'); G.b(x, 2.65, z + d / 2 + .8, 3, .12, 1.6, '#2f5d62'); sign('PIHLAJA 3', x + 2.2, 2.3, z + d / 2 + .16, 1.8, .4, 0, '#2f5d62', '#fff'); lamp(G, x - 5, z + 6.6); lamp(G, x + 5, z + 6.6);
    for (let i = 0; i < 4; i++) { const bx = x + 8.6 + i * .5; G.add(T.tor, bx, .34, z + 3, .32, .32, .32, '#2b2b30', 0, PI / 2); G.add(T.tor, bx, .34, z + 4, .32, .32, .32, '#2b2b30', 0, PI / 2); G.b(bx, .55, z + 3.5, .05, .05, .8, ['#e0486e', '#3f8fe0', '#ffd23f', '#4fae6a'][i]); }
  } G.put();

  // Kyläkauppa
  G = new Geo(); { const x = -58, z = -15, w = 20, d = 14; p = place('kauppa', 'Kyläkauppa', { x, z, w, d, door: 'Ds', inn: { x, z: z + 5.6 }, h: 3.6 });
    room(G, { x, z, w, d, h: 3.6, out: '#4b8f6b', inn: '#f2f0e6', fl: '#d8d2c4', doors: [{ s: 'S', w: 2.4, h: 2.5 }], wins: [{ s: 'S', at: -6, w: 5, h: 2, y0: .5 }, { s: 'S', at: 6, w: 5, h: 2, y0: .5 }], doorCol: '#dfe6e2' });
    const cs = ['#d9422f', '#f2c33a', '#3f8fe0', '#4fae6a', '#f0ece2', '#e58a4a', '#7a4aa0'];
    for (const [sz, k] of [[z - 4.6, 0], [z - 1.8, 1]]) { G.b(x - 2, 0, sz, 11, .15, .9, '#55606a'); for (let y = .15; y < 1.7; y += .45) { G.b(x - 2, y, sz, 11, .04, .85, '#e6e8e6'); for (let i = 0; i < 34; i++) for (const s of [-1, 1]) if (rnd() > .1) G.b(x - 7.3 + i * .32, y + .04, sz + s * .25, .24, .22 + rnd() * .12, .26, cs[(i >> 2) + k + Math.floor(y * 3) & 7] || '#d9422f'); } col(x - 7.5, sz - .45, x + 3.5, sz + .45, 0, 1.8); for (const i of [-6, -3, 0, 2.6]) obj('hylly', p, x + i, sz + .45, PI, { ly: 1.5 }); }
    G.b(x - 2, 0, z - 6.5, 14, 2, .6, '#eef3f5'); for (let i = 0; i < 9; i++) { G.b(x - 8 + i * 1.5, .2, z - 6.18, 1.3, 1.6, .03, '#9fc7d9'); } col(x - 9, z - 6.9, x + 5, z - 6.2, 0, 2);
    G.b(x + 5.8, 0, z + 2.6, .8, .9, 2.6, '#55606a'); G.b(x + 5.8, .9, z + 2.6, .7, .04, 2.5, '#22262e'); G.b(x + 6.3, .95, z + 1.6, .3, .4, .4, '#22262e'); G.b(x + 6.3, 1.35, z + 1.6, .05, .3, .45, '#7fb7d6'); col(x + 5.3, z + 1.3, x + 6.3, z + 3.9, 0, 1.1); obj('kassa', p, x + 6.4, z + 2.2, -PI / 2, { mode: 'seat', sy: 0, ly: 1.4 }); p.spots.kassa[0].pose = 'stand'; p.spots.kassa[0].x += .5; OBJ[OBJ.length - 1].seat.x += .5; { const k = OBJ[OBJ.length - 1]; k.seat.pose = 'stand'; k.seat.yaw = PI / 2; k.x -= .6; k.alt = { x: x + 4.7, z: z + 2.2, yaw: -PI / 2, pose: 'stand', sy: 0 }; } p.spots.kassa[0].yaw = PI / 2; spot(p, 'kassa', x + 7, z - .4, PI / 2);
    G.b(x + 3.4, 0, z + 3.4, 1.8, 1.1, .6, '#e0486e'); for (let i = 0; i < 12; i++) G.b(x + 2.65 + (i % 6) * .3, .55 + Math.floor(i / 6) * .4, z + 3.72, .24, .3, .08, cs[i % 7]); col(x + 2.5, z + 3.1, x + 4.3, z + 3.7, 0, 1.2); obj('karkki', p, x + 3.4, z + 3.6, PI, { ly: .9 });
    G.b(x - 9.4, 0, z + 3.6, .9, 2, 1.8, '#3a6f8f'); G.b(x - 8.93, 1, z + 3.6, .03, .5, .5, '#101418'); G.b(x - 8.93, 1.6, z + 3.6, .03, .2, .9, '#ffd23f'); col(x - 9.9, z + 2.6, x - 8.9, z + 4.5, 0, 2); obj('automaatti', p, x - 9.1, z + 3.6, -PI / 2, { ly: 1.8 });
    G.b(x, 3.8, z, w + .8, .3, d + .8, '#38424a'); G.b(x, 2.9, z + d / 2 + .3, w, .7, .3, '#e8e2d2'); sign('KYLÄKAUPPA', x, 3.25, z + d / 2 + .47, 6, .62, 0, '#e8e2d2', '#2c6b4b', '800 72px "Familjen Grotesk",sans-serif'); bin(G, tori, x + 3, z + 8.2); bin(G, tori, x - 12.2, z + 3); lamp(G, x - 9, z + 8.4); lamp(G, x + 9, z + 8.4); car(G, x + 13, z + 3, 0, '#3f6fb5'); car(G, x + 13, z - 2.4, 0, '#d9b23a');
  } G.put();

  // Punainen tupa
  G = new Geo(); { const x = -82, z = -12.5, w = 9, d = 8; p = place('tupa', 'Punainen tupa', { x, z, w, d, door: 'Dt', inn: { x, z: z + 2.8 }, h: 2.7 });
    room(G, { x, z, w, d, h: 2.7, out: '#a83a2c', inn: '#efe2c8', fl: '#a5784c', board: '#7a5a3c', doors: [{ s: 'S', w: 1.3 }], wins: [{ s: 'S', at: -2.8 }, { s: 'S', at: 2.8 }, { s: 'W', at: 0 }, { s: 'E', at: 0 }, { s: 'N', at: 1 }], doorCol: '#2f5d62' }); G.add(T.roof, x, 2.9, z, w + .8, 2.3, d + 1, '#4b4a4f'); G.b(x + 2, 3.5, z, .6, 2, .6, '#8d4b3a'); for (const i of [-1, 1]) for (const j of [-1, 1]) G.b(x + i * w / 2, 0, z + j * d / 2, .2, 2.7, .2, '#f4f1ea');
    F.bed(G, p, x - 3.6, z - 2.7, PI, '#a4683c'); F.stove(G, p, x + 3.9, z - 3.4, PI); F.counter(G, p, x + 2.6, z - 3.4, PI, 1.6, '#c9d6c2'); F.table(G, p, x + 2.4, z - .6, 1.3, .85, 2); F.sofa(G, p, x - 2.6, z + 1.6, -PI / 2, '#5d7a52', 1.8); F.shelf(G, p, x - .6, z - 3.6, PI, 1.6); F.shower(G, p, x + 3.7, z + 2.9, PI / 2 + PI); F.rug(G, p, x, z + .6, 2, 3, '#b8412f'); F.desk(G, p, x - 1.9, z + 3.4, 0, 'desk'); F.lampC(G, p, x + 2.4, z - .6);
    G.b(x + 3, 0, z + 7, 3.6, .25, 1.2, '#7a5a3c'); for (let i = 0; i < 7; i++) G.add(T.ico, x + 1.5 + i * .5, .4, z + 7, .22, .28, .3, i % 2 ? '#4f8a4d' : '#6fa05a');
  } cottage(G, -48, -38, 8, 6, '#a83a2c'); cottage(G, -66, -42, 9, 6, '#d9a23a'); cottage(G, -84, -40, 8, 6, '#a83a2c'); cottage(G, -30, -42, 8, 6, '#e6dcc6'); cottage(G, -16, -36, 7, 6, '#5f86a8'); cottage(G, 60, -44, 8, 6, '#a83a2c'); cottage(G, 78, -48, 9, 6, '#e6dcc6'); cottage(G, 44, -48, 8, 6, '#6f8f5a'); cottage(G, -90, 36, 8, 6, '#d9a23a'); cottage(G, -88, 18, 8, 6, '#a83a2c'); G.put();

  // Toimistotorni
  G = new Geo(); { const x = 30, z = -17, w = 16, d = 16; const lob = place('aula', 'Rautaheimo Oy, aula', { x, z, w, d, door: 'Do', inn: { x, z: z + 6.6 }, h: 3.8 });
    room(G, { x, z, w, d, h: 3.8, out: '#66727f', inn: '#dcdfe0', fl: '#c9ccd0', doors: [{ s: 'S', w: 3, h: 2.7 }], wins: [{ s: 'S', at: -5, w: 4.4, h: 2.8, y0: .3 }, { s: 'S', at: 5, w: 4.4, h: 2.8, y0: .3 }, { s: 'E', at: 2, w: 8, h: 2.6, y0: .5 }, { s: 'W', at: 2, w: 8, h: 2.6, y0: .5 }], doorCol: '#aeb6bd' });
    F.lift(G, lob, x + 5, z - 7.3, PI); G.b(x - 2, 0, z - 3, 4.4, 1.05, .9, '#b81e45'); G.b(x - 2, 1.05, z - 3, 4.6, .06, 1, '#f0f0ee'); block(x - 2, 0, z - 3, 0, 4.4, .9, 1.1); obj('aula', lob, x - 2, z - 2.6, PI, { ly: 1.6 }); F.plant(G, lob, x - 7, z + 6.5, 1.6); F.plant(G, lob, x + 7, z + 6.5, 1.6); F.sofa(G, lob, x + 6.4, z + 1, PI / 2, '#2a2730'); sign('RAUTAHEIMO', x - 2, 2.6, z - 7.8, 5, .8, 0, '#dcdfe0', '#b81e45', '800 72px "Familjen Grotesk",sans-serif');
    const fy = k => 4 + 3.2 * (k - 1), solid = (a, b) => { const y0 = fy(a), H = (b - a + 1) * 3.2; G.b(x, y0, z, w, H, d, '#66727f'); for (let k = a; k <= b; k++) for (const s of ['S', 'N', 'E', 'W']) for (let i = -3; i <= 3; i++) { const a2 = i * 2.15, X = s === 'E' ? x + w / 2 : s === 'W' ? x - w / 2 : x + a2, Z = s === 'S' ? z + d / 2 : s === 'N' ? z - d / 2 : z + a2; fake(X, fy(k) + 1.7, Z, 1.85, 2.2, s); } };
    solid(2, 3); solid(5, 7); G.b(x, 4, z, w, 3.2, d, '#66727f'); for (const s of ['S', 'N', 'E', 'W']) for (let i = -3; i <= 3; i++) { const a2 = i * 2.15; fake(s === 'E' ? x + 8 : s === 'W' ? x - 8 : x + a2, 5.7, s === 'S' ? z + 8 : s === 'N' ? z - 8 : z + a2, 1.85, 2.2, s); }
    const big = [{ s: 'S', at: -5, w: 4.6, h: 2.2, y0: .5 }, { s: 'S', at: 0, w: 4.6, h: 2.2, y0: .5 }, { s: 'S', at: 5, w: 4.6, h: 2.2, y0: .5 }, { s: 'E', at: -4, w: 6, h: 2.2, y0: .5 }, { s: 'E', at: 4, w: 6, h: 2.2, y0: .5 }, { s: 'W', at: -4, w: 6, h: 2.2, y0: .5 }, { s: 'W', at: 4, w: 6, h: 2.2, y0: .5 }];
    const t4 = place('t4', 'Avokonttori, 4. kerros', { x, z, w, d, y: fy(4), up: 'aula', h: 3 }), t8 = place('t8', 'Johtajan kerros', { x, z, w, d, y: fy(8), up: 'aula', h: 3.2 });
    room(G, { x, z, w, d, y: fy(4), h: 3, out: '#66727f', inn: '#e4e2dc', fl: '#7f8790', wins: big }); F.lift(G, t4, x + 5, z - 7.3, PI); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) F.desk(G, t4, x - 5 + i * 3.4, z - 2 + j * 4, 0, 'tyopiste', '#e8e6e0'); G.b(x + 6.9, t4.y, z - 2, .8, .9, 1.6, '#b98452'); G.b(x + 6.9, t4.y + .9, z - 2, .4, .45, .4, '#22262e'); col(x + 6.4, z - 2.8, x + 7.4, z - 1.2, t4.y, t4.y + 1); obj('kahvikone', t4, x + 6.9, z - 2, PI / 2, { ly: 1.6 }); F.plant(G, t4, x - 7.2, z + 7, 1.3); F.shelf(G, t4, x - 3, z - 7.6, PI, 2.4);
    room(G, { x, z, w, d, y: fy(8), h: 3.2, out: '#66727f', inn: '#cfc3b4', fl: '#4a3a34', wins: big.map(q => ({ ...q, h: 2.5, y0: .35 })) }); const y = t8.y; F.lift(G, t8, x + 5, z - 7.3, PI); F.rug(G, t8, x - 4, z + 3, 5, 4.4, '#b81e45', '#e9d9c8');
    G.b(x - 4, y + .72, z + 2.6, 2.6, .07, 1.1, '#2a211d'); G.b(x - 5.1, y, z + 2.6, .1, .72, 1, '#2a211d'); G.b(x - 2.9, y, z + 2.6, .1, .72, 1, '#2a211d'); G.b(x - 3.4, y + .79, z + 2.5, .4, .02, .3, '#fff'); G.b(x - 4.7, y + .79, z + 2.6, .1, .3, .1, '#c9a24a'); block(x - 4, y, z + 2.6, 0, 2.6, 1.1, .8); G.b(x - 4, y + .42, z + 3.8, .7, .12, .7, '#2a2730'); G.b(x - 4, y + .5, z + 4.1, .7, 1, .12, '#2a2730'); G.b(x - 4, y, z + 3.8, .1, .42, .1, '#888'); obj('johtopoyta', t8, x - 4, z + 3.8, 0, { mode: 'seat', sy: .5, ly: 1.2 });
    G.b(x + 3.4, y + .72, z + .6, 1.5, .08, 5, '#5a4030'); G.b(x + 3.4, y, z + .6, .5, .72, 3.6, '#3a2a22'); block(x + 3.4, y, z + .6, 0, 1.5, 5, .8); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) F.chair(G, t8, x + 3.4 + s * 1.05, z - 1.2 + i * 1.2, s > 0 ? PI / 2 : -PI / 2, '#2a2730'); F.chair(G, t8, x + 3.4, z + 3.5, 0, '#b81e45'); obj('kokous', t8, x + 3.4, z + 3.5, 0, { mode: 'seat', ly: 1.1 }); obj('ikkuna', t8, x + .2, z + 7.6, 0, { ly: 1.6, dist: .7 }); F.sofa(G, t8, x - 4, z - 5, PI, '#efe6da', 2.6); F.art(G, x - 4, y + 1.3, z - 7.75, 2.4, 1.4, PI, '#e9d9c8', '#b81e45'); F.plant(G, t8, x - 7.2, z + 7, 1.5);
    const top = t8.y + 3.4; G.b(x, top, z, w + .4, .5, d + .4, '#2b323b'); G.b(x + 3, top + .5, z - 3, 4, 2, 4, '#4a545f'); sign('RAUTAHEIMO', x, top + 1.2, z + 8.1, 9, 1.4, 0, '#2b323b', '#ff6b8f', '800 72px "Familjen Grotesk",sans-serif'); G.b(x, top + .4, z + 8, 9.4, 1.6, .1, '#2b323b'); lamp(G, x - 7, z + 10.4); lamp(G, x + 7, z + 10.4); G.b(x, 3.1, z + 8.9, 5, .14, 2, '#b81e45');
  } G.put();

  // Terveysasema
  G = new Geo(); { const x = 56, z = -14.5, w = 18, d = 13; p = place('tk', 'Terveysasema', { x, z, w, d, door: 'Dh', inn: { x, z: z + 5.2 }, h: 3.2 });
    room(G, { x, z, w, d, h: 3.2, out: '#f1f0ea', inn: '#d3e7e4', fl: '#c2cfd0', doors: [{ s: 'S', w: 2.2 }], wins: [{ s: 'S', at: -5.5, w: 3 }, { s: 'S', at: 5.5, w: 3 }, { s: 'W', at: -2, w: 3 }, { s: 'E', at: 0, w: 3 }, { s: 'N', at: -5, w: 2 }, { s: 'N', at: 3, w: 2 }], doorCol: '#3f9f98' }); G.b(x, 3.4, z, w + .6, .35, d + .6, '#3f9f98'); G.b(x - 6, 2.2, z + 6.64, .9, .28, .06, '#d9322f'); G.b(x - 6, 1.89, z + 6.64, .28, .9, .06, '#d9322f'); sign('TERVEYSASEMA', x + 5, 2.85, z + 6.68, 4.4, .5, 0, '#f1f0ea', '#23706b');
    for (let i = 0; i < 4; i++) { const bx = x - 7 + i * 2.6; const b = L(G, bx, 0, z - 4.8, PI); b(0, .3, 0, .95, .1, 2, '#b9c4c8'); b(0, .4, 0, .9, .15, 1.95, '#fff'); b(0, .5, -.3, .94, .1, 1.3, '#8fc9c3'); b(0, .56, .75, .6, .1, .3, '#fff'); for (const a of [-.4, .4]) for (const c of [-.9, .9]) b(a, 0, c, .05, .3, .05, '#888'); block(bx, 0, z - 4.8, 0, 1, 2.05, .7); G.b(bx + .85, 0, z - 5.6, .4, .7, .4, '#e6e8e6'); if (i < 3) { G.sp(bx, .68, z - 5.5, .13, ['#e8c0a0', '#d9a380', '#f0cbb0'][i], 1, .9, 1.1); G.sp(bx, .74, z - 5.62, .13, ['#ddd', '#b8b4ae', '#eee'][i], 1.05, .8, .9); G.sp(bx, .6, z - 4.6, .3, '#8fc9c3', 1, .5, 2.6); } }
    obj('potilas', p, x - 5.7, z - 4.5, -PI / 2 + PI / 2 + PI, { key: 'tyo', ly: 1.2, dist: .9 }); obj('potilas', p, x - .5, z - 4.5, PI, { key: 'tyo', ly: 1.2, dist: .9 });
    for (let i = 0; i < 4; i++) { F.chair(G, p, x + 5 + i * .8, z + 5.6, 0, '#e58a4a'); } obj('odotus', p, x + 5.8, z + 5.6, 0, { mode: 'seat', ly: 1.1 }); spot(p, 'odotus', x + 7.4, z + 5.6, 0, 'sit', .46); G.b(x + 8.6, 0, z + 1, .4, .9, 1.4, '#b98452'); G.b(x + 8.6, .9, z + 1, .35, .4, .35, '#22262e'); obj('kahvikone', p, x + 8.5, z + 1, PI / 2, { ly: 1.5 }); F.plant(G, p, x - 8.2, z + 5.6, 1.3); G.b(x - 2, 0, z + 1.5, 3, 1.05, .7, '#3f9f98'); block(x - 2, 0, z + 1.5, 0, 3, .7, 1.1); lamp(G, x - 8, z + 8); lamp(G, x + 8, z + 8); car(G, x - 11.6, z + 2, 0, '#f4f2ea');
  } G.put();

  // Hautausmaa ja kappeli
  G = new Geo(); { const x = 86, z = -22; G.b(x, 0, z, 7, 4, 9, '#f4f1ea'); G.add(T.roof, x, 4, z, 9.8, 3, 7.8, '#5a4a48', 0, PI / 2); G.b(x, 0, z + 4.6, 2.6, 7, 2.4, '#f4f1ea'); G.add(T.cone, x, 9, z + 4.6, 2, 4.2, 2, '#5d8a7a'); G.b(x, 11, z + 4.6, .1, 1.1, .1, '#c9a24a'); G.b(x, 11.6, z + 4.6, .5, .1, .1, '#c9a24a'); G.b(x, 0, z + 5.82, 1.2, 2.2, .06, '#6b4a33'); col(x - 3.5, z - 4.5, x + 3.5, z + 5.8, 0, 8); fake(x + 3.5, 2, z, 1, 1.9, 'E'); fake(x - 3.5, 2, z, 1, 1.9, 'W');
    for (let i = 0; i < 11; i++) { const gx = 76 + (i % 6) * 2.9, gz = -8.4 + (i > 5 ? -2 + .3 : 0) + (i > 5 ? 0 : 0); if (i === 2) continue; G.b(gx, 0, i > 5 ? -14.6 : gz, .7, .8 + rnd() * .3, .18, ['#8f8f92', '#a7a29a', '#6f7378'][i % 3]); G.add(T.ico, gx + .3, .15, (i > 5 ? -14.6 : gz) + .5, .16, .18, .16, ['#c9427a', '#e8872e', '#7a4aa0'][i % 3]); }
    G.b(81.8, 0, -8.6, .85, 1.1, .2, '#4a4f58'); G.b(81.8, .3, -8.48, .5, .06, .02, '#c9a24a'); G.b(81.8, .6, -8.48, .5, .12, .02, '#c9a24a'); G.add(T.ico, 82.2, .15, -8.1, .2, .22, .2, '#b56aa3'); obj('hauta', hauta, 81.8, -8.5, PI, { ly: 1.5, dist: 1.1 }); for (let i = 0; i < 9; i++) G.b(75 + i * 2.3, 0, -5.4, .1, .9, .1, '#3a4048'); G.b(84.2, .8, -5.4, 18.4, .06, .06, '#3a4048'); lamp(G, 77.4, -10);
  } G.put();

  // Koulu
  G = new Geo(); { const x = -56, z = 29, w = 24, d = 14; p = place('koulu', 'Koulu', { x, z, w, d, door: 'Dc', inn: { x, z: z - 5.6 }, h: 3.4 });
    room(G, { x, z, w, d, h: 3.4, out: '#e3b24a', inn: '#eef0d8', fl: '#c49a68', board: '#a5784c', doors: [{ s: 'N', w: 2 }], wins: [{ s: 'N', at: -8.5, w: 3 }, { s: 'N', at: -4.4, w: 3 }, { s: 'N', at: 5, w: 3 }, { s: 'N', at: 9, w: 3 }, { s: 'S', at: -7, w: 3 }, { s: 'S', at: -2, w: 3 }, { s: 'S', at: 4, w: 3 }, { s: 'S', at: 9, w: 3 }], doorCol: '#b8412f' }); G.add(T.roof, x, 3.6, z, w + 1, 3, d + 1.2, '#a4503c'); G.b(x, 6, z, 1.6, 1.6, 1.6, '#f4f1ea'); G.add(T.cone, x, 8.3, z, 1.3, 1.6, 1.3, '#5d8a7a'); sign('KOULU', x, 2.95, z - 7.18, 2.6, .55, PI, '#b8412f', '#fff6ea');
    G.b(x - 11.8, .9, z + .5, .06, 1.5, 4.6, '#2f5244'); G.b(x - 11.78, .82, z + .5, .12, .08, 4.8, '#a5784c'); obj('teetaulu', p, x - 11.7, z + 1.6, -PI / 2, { ly: 1.9 }); F.desk(G, p, x - 9.4, z - 1.6, PI / 2, 'opettaja', '#a5784c'); F.shelf(G, p, x + 11.5, z + 3, PI / 2, 2.6); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const dx = x - 6 + i * 2.2, dz = z - 2.6 + j * 2; G.b(dx, .62, dz, .6, .05, 1, '#d9b07a'); G.b(dx, 0, dz - .4, .4, .62, .05, '#6d7a80'); G.b(dx, 0, dz + .4, .4, .62, .05, '#6d7a80'); G.b(dx + .1, .67, dz, .22, .03, .3, ['#e0486e', '#3f8fe0', '#ffd23f', '#4fae6a'][(i + j) % 4]); block(dx, 0, dz, 0, .6, 1, .7); F.chair(G, p, dx + .55, dz, PI / 2, '#e58a4a'); if (i === 0 || i === 3 || j % 2) obj('pulpetti', p, dx + .55, dz, PI / 2, { mode: 'seat', ly: 1, key: i === 3 ? 'takarivi' : 'pulpetti' }); }
    F.table(G, p, x + 8, z - 1, 3, .9, 4, '#c79a63'); for (let i = 0; i < 9; i++) F.art(G, x - 6 + i * 1.6, 2.45, z + 6.82, .5, .4, 0, '#fff', ['#7fd06a', '#ffd23f', '#e0486e', '#3f8fe0'][i % 4]); for (let i = 0; i < 5; i++) F.art(G, x + 11.8, 1.6, z - 4 + i * .9, .6, .45, PI / 2, '#fff', ['#7fd06a', '#e8872e', '#3f8fe0'][i % 3]);
    // piha
    for (let i = -14; i <= 14; i += 1.4) { if (Math.abs(i) < 3.4) continue; G.b(x + i, 0, 6.4, .08, 1, .08, '#e3e0d6'); G.b(x + i, .8, 6.4, 1.4, .06, .05, '#e3e0d6'); G.b(x + i, .4, 6.4, 1.4, .06, .05, '#e3e0d6'); } col(x - 14.6, 6.3, x - 3.2, 6.5, 0, 1); col(x + 3.2, 6.3, x + 14.6, 6.5, 0, 1);
    { const sx = -74, sz = 15; G.b(sx, 0, sz, 5.5, .04, 4, '#d9c48f'); for (const i of [-2, 2]) { G.add(T.box, sx + i, 1.25, sz - .5, .1, 2.7, .1, '#d9422f', -.38); G.add(T.box, sx + i, 1.25, sz + .5, .1, 2.7, .1, '#d9422f', .38); } G.b(sx, 2.45, sz, 4.2, .1, .1, '#d9422f'); for (const i of [-1, 1]) { const R = new Geo().b(-.22, -1.95, 0, .02, 1.95, .02, '#777').b(.22, -1.95, 0, .02, 1.95, .02, '#777').b(0, -1.99, 0, .5, .04, .24, '#2b2b30'), m = R.mesh(); m.position.set(sx + i, 2.45, sz); scene.add(m); obj('keinu', piha, sx + i, sz, PI, { mode: 'seat', ly: 1.2, sy: .48 }).mesh = m; } }
    { const cx = x + 9, cz = 14; G.b(cx, 0, cz, 6.5, .04, 6, '#d9c48f'); const rc = '#3f8fe0'; for (const i of [-1.4, 0, 1.4]) for (const j of [-1.4, 0, 1.4]) G.b(cx + i, 0, cz + j, .08, i || j ? 2 : 3, .08, rc); for (const h of [.7, 1.35, 2]) for (const i of [-1.4, 0, 1.4]) { G.b(cx, h, cz + i, 2.9, .07, .07, rc); G.b(cx + i, h, cz, .07, .07, 2.9, '#ffd23f'); } col(cx - 1.4, cz - 1.4, cx + 1.4, cz + 1.4, 0, 2); obj('teline', piha, cx, cz, 0, { key: 'leikki', ly: 2.3, dist: 2, reach: 3.2 }); spot(piha, 'leikki', cx - 2.2, cz + .8, -PI / 2); spot(piha, 'leikki', cx + 2.2, cz - .8, PI / 2); }
    { const gx = x, gz = 18; for (const i of [-1.6, 1.6]) G.b(gx + i, 0, 20.4, .1, 1.6, .1, '#fff'); G.b(gx, 1.6, 20.4, 3.3, .1, .1, '#fff'); G.sp(gx, .16, 14.5, .15, '#fff'); obj('pallo', piha, gx, 14.5, 0, { ly: .6, dist: .8 }); } spot(piha, 'valvonta', x - 3, 12, .6); bin(G, piha, x + 4, 8); lamp(G, x - 4.6, 8); lamp(G, x + 14, 20);
  } G.put();
  // Lahjoitettu liukumäki (näkyy päätöksen jälkeen)
  G = new Geo(); { const x = -41, z = 21; G.b(x, 0, z - 2, .1, 2, .1, '#777').b(x + 1, 0, z - 2, .1, 2, .1, '#777').b(x + .5, 2, z - 2, 1.2, .08, 1.2, '#ffd23f'); G.add(T.box, x + .5, 1.05, z + .4, .9, .08, 4.2, '#d9322f', .5); G.add(T.box, x, 1.2, z + .4, .06, .3, 4.2, '#b3242b', .5); G.add(T.box, x + 1, 1.2, z + .4, .06, .3, 4.2, '#b3242b', .5); for (let i = 0; i < 6; i++) G.b(x + .5, .3 + i * .3, z - 2.7, .7, .05, .05, '#777'); W3.slide = G.put(); W3.slide.visible = false; W3.slideCol = col(x - .2, z - 2.8, x + 1.2, z + 2.2, 0, 2); W3.slideCol.on = false; W3.slideObj = obj('teline2', piha, x + .5, z - 2.7, 0, { ly: 2, nospot: 1 }); W3.slideObj.on = false; }

  // Yömaja Kulmakivi
  G = new Geo(); { const x = -28, z = 13, w = 14, d = 10; p = place('yomaja', 'Yömaja Kulmakivi', { x, z, w, d, door: 'Dy', inn: { x, z: z - 3.8 }, h: 3 });
    room(G, { x, z, w, d, h: 3, out: '#8f5a48', inn: '#f0dfc0', fl: '#9a8468', doors: [{ s: 'N', w: 1.6 }], wins: [{ s: 'N', at: -4.4, w: 1.8 }, { s: 'N', at: 4.4, w: 1.8 }, { s: 'S', at: -3, w: 1.6 }, { s: 'S', at: 2, w: 1.6 }], doorCol: '#e58a4a' }); G.b(x, 3.2, z, w + .5, .35, d + .5, '#5a3a30'); sign('KULMAKIVI  keitto & peti', x + 3.6, 2.68, z - 5.16, 5, .42, PI, '#e58a4a', '#fff6ea');
    for (let i = 0; i < 4; i++) F.bed(G, p, x - 6.2 + i * 1.7, z + 3.7, 0, ['#7a8f5a', '#6f86a0', '#a4683c', '#8a7a9a'][i]); G.b(x + 5.6, 0, z - 1.2, .9, .9, 3.4, '#b9c4c8'); G.cy(x + 5.6, .9, z - 1.8, .3, .4, '#8f979c'); G.cy(x + 5.6, .9, z - .9, .24, .3, '#8f979c'); block(x + 5.6, 0, z - 1.2, 0, .9, 3.4, 1); obj('keitto', p, x + 5.2, z - 1.4, PI / 2, { ly: 1.6 }); F.table(G, p, x + 1.8, z - .8, 2.4, .9, 4, '#a5784c'); F.desk(G, p, x - 6, z - 3.4, PI, 'hakemus', '#a5784c'); F.shower(G, p, x + 6.3, z + 4.2, -PI / 2); F.sofa(G, p, x - 5.9, z + .1, -PI / 2, '#6f7f5a', 1.8); lamp(G, x - 4, z - 7); lamp(G, x + 4, z - 7);
  } G.put(); W3.lappu = { t: 'SULJETAAN 31.1.' };

  // Kahvila Kulma
  G = new Geo(); { const x = 27.5, z = 13, w = 13, d = 10; p = place('kahvila', 'Kahvila Kulma', { x, z, w, d, door: 'Dq', inn: { x, z: z - 3.8 }, h: 3.2 });
    room(G, { x, z, w, d, h: 3.2, out: '#2f5d62', inn: '#f0c9a0', fl: '#8a5a3c', board: '#6b4229', doors: [{ s: 'N', w: 1.6 }], wins: [{ s: 'N', at: -4, w: 2.8, h: 1.9, y0: .6 }, { s: 'N', at: 4, w: 2.8, h: 1.9, y0: .6 }, { s: 'W', at: 0, w: 4, h: 1.9, y0: .6 }, { s: 'E', at: 1, w: 2 }], doorCol: '#e58a4a' }); G.b(x, 3.4, z, w + .5, .35, d + .5, '#24464a'); for (let i = 0; i < 9; i++) G.add(T.box, x - 5.6 + i * 1.4, 2.75, z - 5.7, 1.4, .06, 1.3, i % 2 ? '#fff6ea' : '#e58a4a', .35); sign('KAHVILA KULMA', x, 3.35, z - 5.3, 5, .5, PI, '#24464a', '#ffd9a8');
    G.b(x, 0, z + 3.4, 6, 1.05, .8, '#6b4229'); G.b(x, 1.05, z + 3.4, 6.2, .06, .95, '#e9d9c8'); G.b(x - 1.8, 1.1, z + 3.4, .7, .5, .5, '#b8412f'); G.b(x + .8, 1.1, z + 3.4, 1.4, .38, .5, '#cfe6ea'); for (let i = 0; i < 5; i++) G.sp(x + .3 + i * .25, 1.2, z + 3.35, .09, '#c98a4a', 1, .7, 1); block(x, 0, z + 3.4, 0, 6, .8, 1.1); obj('kahvila', p, x, z + 3.1, 0, { ly: 1.7 }); F.shelf(G, p, x, z + 4.75, 0, 4, 2.2);
    for (const [a, b] of [[-4.4, -2.4], [-4.4, .8], [4.3, -2.6]]) F.table(G, p, x + a, z + b, .9, .8, 2, '#8a5a3c', 'poyta'); F.table(G, p, x + 4.8, z + .9, .9, .8, 1, '#8a5a3c', 'poyta'); p.spots.nurkka = [p.spots.poyta[p.spots.poyta.length - 1]]; F.lampC(G, p, x - 4.4, z - 1); F.lampC(G, p, x + 4.4, z - 1); F.plant(G, p, x + 5.8, z - 4.2, 1.1);
    for (const [a, b] of [[17, 8], [17, 12]]) { G.cy(a, 0, b, .05, .72, '#3a4048'); G.cy(a, .72, b, .45, .04, '#f4f1ea'); G.cy(a, 0, b, .03, 2.3, '#eee'); G.cy(a, 2.1, b, 1.3, .5, '#e58a4a', 0); }
  } G.put();

  // Puisto
  G = new Geo(); { bench(G, puisto, 13, 28.4, 0); bench(G, puisto, 34, 28.4, 0); bench(G, puisto, 28.4, 38, PI / 2); bench(G, puisto, 12, 45.4, PI); bin(G, puisto, 15.6, 28.4); bin(G, puisto, 31, 28.6); const x = 19, z = 34; G.add(T.cyl, x, 1.6, z, .55, 3.2, .55, '#6b4a33'); G.add(T.cyl6, x + .9, 3.1, z, .2, 2, .2, '#6b4a33', 0, 0, -.9); G.add(T.cyl6, x - .8, 3.4, z + .2, .18, 1.9, .18, '#6b4a33', 0, 0, .8); const oak = new Geo(); for (const [a, b, c, r] of [[0, 5.4, 0, 2.4], [1.9, 4.6, .4, 1.7], [-1.8, 4.9, .5, 1.8], [.3, 4.7, -1.8, 1.7], [-.4, 6.9, .2, 1.6], [.4, 4.5, 1.8, 1.5]]) oak.add(T.ico, x + a, b, z + c, r, r * .85, r, ['#ececec', '#dcdcdc', '#ffffff'][Math.floor(rnd() * 3)]); SEA.oak = oak.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })); scene.add(SEA.oak); col(x - .5, z - .5, x + .5, z + .5, 0, 4); obj('puu', puisto, x, z, 0, { ly: 2, dist: 1.1, reach: 2.4 }); spot(puisto, 'puu', x + 1.3, z + 1.2, PI / 4); spot(puisto, 'puu', x - 1.4, z + .9, -PI / 3);
    lamp(G, 23, 29); lamp(G, 40, 29); lamp(G, 4.6, 34); lamp(G, 4.6, 45); const ol = new Geo(); for (let i = 0; i < 60; i++) { const a = rnd() * TAU, r = rnd() * 4.5; ol.b(x + Math.cos(a) * r, .02, z + Math.sin(a) * r, .16, .01, .12, ['#d9822b', '#c9632b', '#f2c33a'][i % 3], rnd() * 3); } SEA.oakL = ol.mesh(M.world, false); scene.add(SEA.oakL); } G.put();

  // Laituri
  G = new Geo(); { for (let i = 0; i < 38; i++) G.b(0, -.04, 47 + i * .5, 3, .08, .44, i % 3 ? '#a98a66' : '#9b7c59'); for (let i = 0; i < 5; i++) for (const s of [-1.4, 1.4]) G.b(s, -2, 49 + i * 4, .16, 2.4, .16, '#6b543c'); G.b(0, -.04, 64.8, 7, .08, 3, '#a98a66'); for (const s of [-3.3, 3.3]) G.b(s, -2, 65.8, .16, 2.6, .16, '#6b543c');
    obj('reuna', laituri, -2.6, 66, PI, { mode: 'seat', sy: 0, ly: .6 }); obj('onki', laituri, 2.4, 66, PI, { mode: 'seat', sy: 0, ly: .8 }); spot(laituri, 'onki', 3.1, 65, -PI / 2, 'sit', 0); spot(laituri, 'reuna', -3.1, 64.8, PI / 2, 'sit', 0); bench(G, laituri, 1.05, 58, PI / 2); obj('sorsat', laituri, -1.3, 52, -PI / 2, { ly: .4, dist: .6, reach: 2.6 }); G.cy(2.9, .04, 65.9, .16, .3, '#5f86a8'); W3.erkkiObj = obj('erkki', laituri, 1.05, 57.45, PI / 2, { mode: 'seat', ly: 1.5, nospot: 1, sz: 1.05 }); lamp(G, -1.3, 47.4); LAMPS.push([0, 2, 65]); } G.put();

  // Huvila
  G = new Geo(); { const x = 72, z = 30, w = 24, d = 14; p = place('villa', 'Huvila Rautaheimo', { x, z, w, d, door: 'Dv', inn: { x, z: z - 5.6 }, h: 3.8 });
    room(G, { x, z, w, d, h: 3.8, out: '#f3f1ec', inn: '#f6f3ee', fl: '#d9d3c8', doors: [{ s: 'N', w: 2.2, h: 2.8 }, { s: 'S', at: 0, w: 3, h: 2.8 }], wins: [{ s: 'S', at: -7, w: 8, h: 3, y0: .15 }, { s: 'S', at: 7, w: 8, h: 3, y0: .15 }, { s: 'N', at: -7, w: 3, h: 1, y0: 2.2 }, { s: 'N', at: 7, w: 3, h: 1, y0: 2.2 }, { s: 'E', at: 0, w: 6, h: 2.6, y0: .3 }, { s: 'W', at: 2, w: 5, h: 2.6, y0: .3 }], doorCol: '#4a3a34' }); G.b(x, 4, z, w + 3, .4, d + 3, '#4a3a34'); G.b(x - 6, 4.4, z, 9, 2.4, 8, '#f3f1ec'); G.b(x - 6, 6.8, z, 10, .3, 9, '#4a3a34'); for (let i = 0; i < 3; i++) fake(x - 9 + i * 3, 5.6, z + 4, 2.4, 1.7, 'S'); fake(x - 6, 5.6, z - 4, 5, 1.2, 'N');
    G.b(x - 7, 0, z - 3.4, 3.6, .95, 1.1, '#2a2730'); G.b(x - 7, .95, z - 3.4, 3.8, .06, 1.3, '#f0ede8'); G.b(x - 7.8, 1, z - 3.4, .4, .45, .4, '#c9a24a'); G.sp(x - 6, 1.1, z - 3.4, .22, '#e8c33a', 1, .5, 1); block(x - 7, 0, z - 3.4, 0, 3.6, 1.1, 1); obj('baari', p, x - 7, z - 3, PI, { ly: 1.6 }); F.fridge(G, p, x - 10, z - 6.4, PI, '#b9bfc4'); F.counter(G, p, x - 7.8, z - 6.5, PI, 3.4, '#e9e6e0'); F.table(G, p, x - 1.4, z - 1, 3.4, 1.1, 4, '#5a4030');
    F.rug(G, p, x + 1, z + 3.2, 5, 4, '#cdbfae', '#f0e8dc'); F.sofa(G, p, x + 1, z + 1.9, PI, '#e9e2d6', 3.4); F.bed(G, p, x - 10.4, z + 4.8, 0, '#b81e45'); F.bed(G, p, x + 10.4, z + 4.8, 0, '#8a5cf0'); F.desk(G, p, x + 10.6, z - 2, PI / 2, 'desk', '#2a2730'); G.b(x + 11.6, 1.6, z - 2, .06, .1, 2.4, '#b98aff'); F.tv(G, p, x + 7, z - 6.3, PI, 1.6); G.b(x + 7, 0, z - 3.6, .9, .35, .9, '#8a5cf0'); G.b(x + 7, .3, z - 3.2, .9, .7, .2, '#8a5cf0'); obj('peli', p, x + 7, z - 3.6, 0, { mode: 'seat', ly: 1, sy: .34, key: 'harraste' }); F.shower(G, p, x - 11.3, z - .4, -PI / 2 + PI); F.art(G, x + 2.6, 1.4, z - 6.8, 2.2, 1.7, PI, '#e9d9c8', '#2f6f8f'); F.art(G, x - 3.2, 1.4, z - 6.8, 1.4, 1.7, PI, '#b81e45', '#f2c33a'); F.plant(G, p, x + 4.2, z + 5.8, 1.7); F.plant(G, p, x - 3.4, z + 5.8, 1.7);
    G.b(x, .02, z + 10, 22, .06, 6.4, '#cbbfae'); G.b(x + 1, .06, z + 10.4, 9, .06, 4.2, '#f4f1ea'); G.b(x + 1, .09, z + 10.4, 8.4, .05, 3.6, '#3fb8d6'); col(x - 3.2, z + 8.6, x + 5.2, z + 12.2, 0, .5); obj('allas', p, x + 1, z + 8.5, 0, { ly: .8, dist: .5 }); for (const i of [-8, -6]) { G.b(x + i, .25, z + 10, .8, .1, 1.9, '#f4f1ea'); G.b(x + i, .3, z + 10.8, .8, .5, .1, '#f4f1ea'); }
    for (let i = 0; i < 13; i++) { const hx = x - 14 + i * 2.33; if (Math.abs(hx - x) < 4) continue; G.b(hx, 0, 18.4, 2.33, 1.5, .8, '#4f7a4a'); col(hx - 1.17, 18, hx + 1.17, 18.8, 0, 1.6); } car(G, x - 8, 14.4, PI / 2, '#17171c', 1); obj('auto', p, x - 8, 14.4 + 1, PI, { ly: 1.7, dist: .6, nospot: 1 }); lamp(G, x - 4.6, 19.6); lamp(G, x + 4.6, 19.6);
    for (let i = 0; i < 22; i++) G.b(x + 9, -.04, 47.4 + i * .5, 2, .08, .44, '#c9b08a'); { const b = L(G, x + 11.4, -.4, 55, PI); b(0, .1, 0, 1.8, .7, 4.6, '#f4f1ea'); b(0, .1, -2.6, 1.1, .6, 1, '#f4f1ea'); b(0, .75, .3, 1.5, .08, 2.6, '#a4683c'); b(0, .8, -.9, 1.5, .5, .1, '#7fb7d6'); b(0, .4, 0, 1.84, .1, 4.6, '#b81e45'); } obj('vene', p, x + 10.4, 55, -PI / 2, { ly: 1.4, dist: 1.1, nospot: 1 });
  } G.put();

  // Asema
  G = new Geo(); { const x = 0, z = -57, w = 18, d = 7.6; p = place('asema', 'Asema', { x, z, w, d, door: 'Da', inn: { x, z: z + 2.6 }, h: 3.4 });
    room(G, { x, z, w, d, h: 3.4, out: '#e9c46a', inn: '#cfe0d6', fl: '#8f7a5f', board: '#6f5c46', doors: [{ s: 'S', w: 1.9 }, { s: 'N', w: 1.9 }], wins: [{ s: 'S', at: -6 }, { s: 'S', at: -3.2 }, { s: 'S', at: 3.2 }, { s: 'S', at: 6 }, { s: 'N', at: -6 }, { s: 'N', at: 6 }], doorCol: '#8d3b2a' }); G.add(T.roof, x, 3.6, z, w + 2, 2.6, d + 2.4, '#8d3b2a'); G.b(x, 4.6, z, 3, 2.4, d + 1.2, '#e9c46a'); G.add(T.roof, x, 7, z, d + 2, 1.7, 4, '#8d3b2a', 0, PI / 2); for (const s of [-1, 1]) { G.cy(0, 5.8, z + s * 4.42, .02, .02, '#fff'); G.add(T.cyl, 0, 6, z + s * 4.42, .62, .08, .62, '#fff', PI / 2); G.b(0, 6, z + s * 4.48, .06, .42, .03, '#222'); G.b(.14, 5.97, z + s * 4.48, .3, .06, .03, '#222'); } sign('KOIVURANTA', 0, 3.05, z - 3.98, 4.6, .56, PI, '#24457c', '#fff'); sign('KOIVURANTA', 0, 3.05, z + 3.98, 4.6, .56, 0, '#24457c', '#fff');
    for (const s of [-1, 1]) { const b = L(G, x + s * 5.5, 0, z + 1.6, 0); b(0, .4, 0, 2.6, .06, .5, '#a4683c'); b(0, .5, .24, 2.6, .5, .05, '#a4683c'); b(-1.2, 0, 0, .08, .4, .45, '#3a4048'); b(1.2, 0, 0, .08, .4, .45, '#3a4048'); block(x + s * 5.5, 0, z + 1.6, 0, 2.6, .5, .6); obj('penkkiasema', p, x + s * 5.5, z + 1.6, 0, { mode: 'seat', key: 'penkki', ly: 1 }); } G.b(x - 3.4, 1.2, z - 3.6, 1.6, 1.2, .05, '#24457c'); G.b(x - 3.4, 1.3, z - 3.56, 1.4, .95, .02, '#f4f1ea'); obj('aikataulu', p, x - 3.4, z - 3.5, PI, { ly: 2 }); F.lampC(G, p, x - 5, z); F.lampC(G, p, x + 5, z);
    for (const a of [-24, -12, 12, 24]) lamp(G, a, -64); bench(G, perron, -9, -63, 0); bench(G, perron, 9, -63, 0); bin(G, perron, 11.6, -63); G.b(20, 0, -66, .12, 3, .12, '#3a4048'); sign('KESKUSTA', 20, 2.7, -66, 2.8, .6, PI, '#24457c', '#fff');
  } G.put();
  // Huvilarannan ja Vastarannan seisakkeet
  G = new Geo(); for (const [x, z, ry, n] of [[103.2, 14, -PI / 2, 'HUVILARANTA'], [-30, 142.6, PI, 'VASTARANTA']]) { const b = L(G, x, 0, z, ry); b(0, 0, .3, 5, 2.5, .12, '#e9c46a'); b(-2.4, 0, -.4, .12, 2.5, 1.4, '#e9c46a'); b(2.4, 0, -.4, .12, 2.5, 1.4, '#e9c46a'); b(0, 2.5, -.4, 5.6, .14, 2.2, '#8d3b2a'); b(0, .42, -.05, 3.6, .06, .45, '#a4683c'); block(x, 0, z, ry, 5, .2, 2.5, 0, .3); const [a, d] = rot(ry, 0, .22); sign(n, x + a, 2, z + d, 3, .5, ry + PI, '#24457c', '#fff'); const q = place(n === 'VASTARANTA' ? 'v_seis' : 'h_seis', n === 'VASTARANTA' ? 'Vastarannan seisake' : 'Huvilarannan seisake', { out: 1, node: n === 'VASTARANTA' ? 'V1' : 'E5' }); obj('penkkiasema', q, x, z, ry, { mode: 'seat', key: 'penkki', ly: 1 }); lamp(G, n === 'VASTARANTA' ? -14 : 103, n === 'VASTARANTA' ? 143 : -8); } G.put();

  // Sauna Vastarannalla
  G = new Geo(); { const x = -4, z = 134, w = 7, d = 5.6; p = place('saunatupa', 'Rantasauna', { x, z, w, d, door: 'V2', inn: { x, z: z + 1.8 }, h: 2.5 }); room(G, { x, z, w, d, h: 2.5, out: '#7a4a2f', inn: '#c98f55', fl: '#a5784c', ce: '#c98f55', doors: [{ s: 'S', w: 1.2, h: 2.1 }], wins: [{ s: 'N', at: 1, w: 2, h: 1, y0: 1.1 }], doorCol: '#5a3524' }); G.add(T.roof, x, 2.7, z, w + .8, 1.6, d + 1, '#3f4a44'); G.b(x - 2.4, 3.2, z, .4, 1.8, .4, '#777'); G.b(x + .8, .35, z - 1.5, 4.6, .1, 1, '#d9a86a'); G.b(x + .8, .8, z - 2.2, 4.6, .1, .9, '#d9a86a'); G.b(x - 2.6, 0, z - 1.8, .8, .9, .8, '#2b2b30'); for (let i = 0; i < 9; i++) G.add(T.ico, x - 2.8 + (i % 3) * .22, .98, z - 2 + Math.floor(i / 3) * .22, .14, .12, .14, '#6d6d70'); col(x - 1.5, z - 2.7, x + 3.3, z - 1, 0, 1); col(x - 3.1, z - 2.3, x - 2.2, z - 1.3, 0, 1); obj('sauna', p, x + .8, z - 1.7, PI, { mode: 'seat', sy: .85, ly: 1.3, reach: 2.6 });
    for (let i = 0; i < 24; i++) G.b(4, -.04, 129.6 - i * .5, 2, .08, .44, '#a98a66'); obj('reuna', ranta, 4, 118.4, 0, { mode: 'seat', sy: 0, ly: .6 }); G.cy(12, 0, 136, .7, .2, '#6d6d70'); for (let i = 0; i < 4; i++) G.add(T.cyl6, 12, .3, 136, .07, .9, .07, '#5a3524', 1.3, i * .8); G.add(T.cone, 12, .6, 136, .28, .7, .28, '#ff8a2a'); for (let i = 0; i < 3; i++) { const t = i * 2.1 + .5; G.b(12 + Math.cos(t) * 2, 0, 136 + Math.sin(t) * 2, 1.4, .35, .35, '#7a5a3c', -t + PI / 2); } obj('nuotio', ranta, 12, 136, PI, { ly: 1.1, dist: 1.5, reach: 2.8 }); LAMPS.push([12, 1.2, 136]); { const b = L(G, -14, -.4, 126.4, .4); b(0, .1, 0, 1.8, .7, 4.2, '#f4f1ea'); b(0, .7, .2, 1.4, .1, 2.4, '#a4683c'); } obj('vene2', ranta, -13, 129, 0, { ly: 1.2, dist: .4, nospot: 1 }); col(-60, 125, 60, 127, -1, .1); COL.pop(); } G.put();

  // Pullot
  const bs = [[-10.5, -8.2], [7, -10], [12.4, 6], [-14.6, 3.6], [16, 27.6], [32, 29.6], [27, 41], [10, 44], [20.6, 36], [-3, -45], [13, -53], [-24, -5.2], [-47, -5.4], [-71, -5.6], [38, -5.4], [47, 5.6], [22, 6.2], [-34, 5.6], [-46, 18.5], [-66, 12], [3, 44], [1, 55], [28, -64.5], [-20, -63], [89, 5], [-8, 141], [10, 134], [-70, -9]];
  const bg = [['#4f8a4d', '.4'], ['#a4683c', '.4'], ['#cfd6da', '.15']]; bs.forEach(([x, z], i) => { const g = new Geo(), c = bg[i % 3][0]; if (i % 3 === 2) g.cy(0, 0, 0, .035, .13, c); else g.cy(0, 0, 0, .04, .17, c).cy(0, .17, 0, .018, .1, c); const m = g.mesh(); m.position.set(x, .07, z); m.rotation.set(0, i, i % 2 ? 0 : 1.45); if (!(i % 2)) m.position.y = .1; scene.add(m); const o = { t: 'bottle', x, z, y: 0, ly: .4, place: tori, seat: { x, z, yaw: 0, pose: 'stand', sy: 0 }, on: true, reach: 1.9, mesh: m, val: [.1, .2, .4][i % 3] }; OBJ.push(o); BOTTLES.push(o); });
}
const W3 = {};

// ---------- Reittiverkko ----------
const NODES = { Tw: [-16, .6], Tn: [.6, -14], Te: [16, .6], Ts: [.6, 14.5], T1: [-6, -6], T2: [6, -6], T3: [-6, 6], T4: [5.4, 6.6], W1: [-28, 4.6], W1b: [-30, -4.6], W2: [-56, 4.6], W2b: [-58, -4.6], W3: [-82, -4.6], E1: [30, -4.6], E1b: [27.5, 4.6], E2: [56, -4.6], E3: [72, 4.6], E4: [92, 1], E5: [102.8, 3], N1: [0, -30], N2: [0, -50], P1: [13, -52], P2: [13, -64], P3: [-8, -65], S1: [.6, 26], S2: [0, 45], S2b: [0, 52], S3: [0, 62], K1: [25, 25.5], K2: [21, 31], K3: [25.5, 41], Y1: [-56, 10], Y2: [-62, 15], Y3: [-50, 14], H1: [77.6, -4.4], H2: [77.5, -11], H3: [81.8, -11.4],
  Dk: [-30, -7.2], Ds: [-58, -6.6], Dt: [-82, -7.2], Do: [30, -7.4], Dh: [56, -6.6], Dc: [-56, 20.8], Dy: [-28, 6.6], Dq: [27.5, 6.4], Dv: [72, 21.4], Da: [0, -51.6], V1: [-20, 144], V2: [-4, 138.4], V3: [5, 131], V4: [4, 120] };
const EDGES = 'Tw-T1 T1-Tn Tn-T2 T2-Te Te-T4 T4-Ts Ts-T3 T3-Tw T1-T3 T2-T4 Tw-W1 Tw-W1b W1-W1b W1-W2 W1b-W2b W2-W2b W2b-W3 Te-E1 Te-E1b E1-E1b E1-E2 E2-E3 E3-E4 E4-E5 E1b-E3 Tn-N1 N1-N2 N2-P1 P1-P2 P2-P3 Ts-S1 S1-S2 S2-S2b S2b-S3 S1-K1 K1-K2 K1-K3 W2-Y1 Y1-Y2 Y1-Y3 E2-H1 E4-H1 H1-H2 H2-H3 Dk-W1b Ds-W2b Dt-W3 Do-E1 Dh-E2 Dc-Y1 Dy-W1 Dq-E1b Dv-E3 Da-N2 V1-V2 V2-V3 V3-V4'.split(' ').map(e => e.split('-'));
const ADJ = {}; for (const [a, b] of EDGES) { const d = Math.hypot(NODES[a][0] - NODES[b][0], NODES[a][1] - NODES[b][1]); (ADJ[a] = ADJ[a] || []).push([b, d]); (ADJ[b] = ADJ[b] || []).push([a, d]); }
function route(a, b) { const dist = { [a]: 0 }, prev = {}, open = new Set([a]); while (open.size) { let u, m = 1e9; for (const k of open) if (dist[k] < m) { m = dist[k]; u = k; } if (u === b) break; open.delete(u); for (const [v, d] of ADJ[u]) if (dist[u] + d < (dist[v] ?? 1e9)) { dist[v] = dist[u] + d; prev[v] = u; open.add(v); } } if (dist[b] == null) return null; const r = [b]; while (r[0] !== a) r.unshift(prev[r[0]]); return r; }
const nearNode = (x, z) => { let m = 1e9, k; for (const n in NODES) { const d = Math.hypot(NODES[n][0] - x, NODES[n][1] - z); if (d < m) { m = d; k = n; } } return k; };
const roomAt = (x, z, y) => { for (const k in P) { const p = P[k]; if (p.w && Math.abs(x - p.x) < p.w / 2 && Math.abs(z - p.z) < p.d / 2 && y > p.y - 1 && y < p.y + p.h) return p; } return null; };

// ---------- Rata ja juna ----------
const RAIL = (() => {
  const { x0, x1, z0, z1, r } = TR, a = (x1 - x0) - 2 * r, b = (z1 - z0) - 2 * r, q = PI * r / 2, seg = [['l', x0 + r, z0, 1, 0, a], ['c', x1 - r, z0 + r, -PI / 2, 0, q], ['l', x1, z0 + r, 0, 1, b], ['c', x1 - r, z1 - r, 0, 0, q], ['l', x1 - r, z1, -1, 0, a], ['c', x0 + r, z1 - r, PI / 2, 0, q], ['l', x0, z1 - r, 0, -1, b], ['c', x0 + r, z0 + r, PI, 0, q]], len = 2 * a + 2 * b + 4 * q;
  const at = s => { s = ((s % len) + len) % len; for (const g of seg) { if (s <= g[5]) { if (g[0] === 'l') return [g[1] + g[3] * s, g[2] + g[4] * s, Math.atan2(-g[3], -g[4]), 0]; const t = g[3] + s / r; return [g[1] + Math.cos(t) * r, g[2] + Math.sin(t) * r, Math.atan2(Math.sin(t), -Math.cos(t)), 1]; } s -= g[5]; } return [x0 + r, z0, 0, 0]; };
  return { len, at, a, b, q };
})();
const STOPS = [{ id: 'K', name: 'Keskusta', s: RAIL.a / 2, node: 'P2', px: 0, pz: -66 }, { id: 'H', name: 'Huvilaranta', s: RAIL.a + RAIL.q + (6 - (TR.z0 + TR.r)), node: 'E5', px: 105, pz: 6 }, { id: 'V', name: 'Vastaranta', s: RAIL.a + RAIL.q * 2 + RAIL.b + (TR.x1 - TR.r) + 18, node: 'V1', px: -18, pz: 145 }];
const TRAIN_HALF = 25;
STOPS.forEach(q => q.s = (q.s + TRAIN_HALF) % RAIL.len); // keulan pysähdyskohta
function rails() {
  const G = new Geo(), n = Math.floor(RAIL.len / .85); for (let i = 0; i < n; i++) { const [x, z, y] = RAIL.at(i * .85); G.b(x, -.02, z, 2.5, .12, .26, '#6b543c', y, .2); }
  const m = Math.floor(RAIL.len / 3); for (let i = 0; i < m; i++) { const [x, z, y] = RAIL.at((i + .5) * 3), [ax, az] = rot(y, .76, 0), wet = lakeIn(x, z) > -1; G.b(x + ax, .1, z + az, .09, .13, 3.12, '#9aa0a6', y); G.b(x - ax, .1, z - az, .09, .13, 3.12, '#9aa0a6', y); G.b(x, wet ? -.34 : -.14, z, 3.8, wet ? .3 : .14, 3.2, wet ? '#8d3b2a' : '#8b857c', y, .08); if (wet && i % 3 === 0) for (const s of [-1, 1]) { const [a, d] = rot(y, s * 1.4, 0); G.b(x + a, -3.4, z + d, .7, 3.2, .9, '#a7a29a', y); } if (wet) for (const s of [-1, 1]) { const [a, d] = rot(y, s * 1.95, 0); G.b(x + a, 0, z + d, .08, .9, .08, '#8d3b2a', y); G.b(x + a, .9, z + d, .08, .08, 3.2, '#8d3b2a', y); } if (i % 11 === 5) { const [a, d] = rot(y, -2.6, 0); G.b(x + a, -1, z + d, .16, 6.4, .16, '#5f666d', y); const [a2, d2] = rot(y, -1.2, 0); G.b(x + a2, 5.2, z + d2, 2.9, .08, .08, '#5f666d', y); } G.b(x, 5, z, .03, .03, 3.2, '#2b2f36', y); }
  G.put(false);
}
const train = { s: STOPS[0].s, v: 0, cars: [], doors: 1, dwell: 14, at: 0, next: 1, standing: true, driver: null };
function buildTrain() {
  const red = '#b3242b', cr = '#f3e6c8', L2 = 8, dk = '#2b2f36';
  for (let k = 0; k < 3; k++) {
    const G = new Geo(), g = new THREE.Group(), fy = .95, w = 1.45; G.b(0, .35, 0, 2.6, .5, 15, dk); for (const z of [-5.6, -4.4, 4.4, 5.6]) for (const x of [-.76, .76]) G.add(T.cyl, x, .5, z, .42, .14, .42, '#55595f', 0, 0, PI / 2);
    G.b(0, fy - .1, 0, 2.9, .12, 16, '#7f6a52'); G.b(0, 3.35, 0, 2.95, .16, 16, '#8f979c'); G.b(0, 3.28, 0, 2.7, .08, 15.8, '#f0ede4');
    // kyljet: alaosa, yläosa, pilarit; ovet oikealla (x+)
    const doorsZ = [-3.4, 3.4];
    for (const s of [-1, 1]) { const parts = s < 0 ? [[-8, 8]] : [[-8, -4.05], [-2.75, 2.75], [4.05, 8]]; for (const [a, b] of parts) { G.b(s * w, fy - .3, (a + b) / 2, .08, 1.15, b - a, red); G.b(s * w, fy + .85, (a + b) / 2, .09, .12, b - a, cr); G.b(s * w, 2.95, (a + b) / 2, .08, .4, b - a, cr); } for (let z = -8; z <= 8.01; z += 2) { if (s > 0 && doorsZ.some(q => Math.abs(q - z) < .7)) continue; G.b(s * w, fy + .9, z, .08, 1.2, .22, cr); } if (s > 0) for (const q of doorsZ) { for (const e of [-.65, .65]) G.b(w, fy, q + e, .1, 2.2, .1, cr); G.b(w, 2.95, q, .08, .4, 1.3, cr); G.b(w, fy - .3, q, .06, .3, 1.3, dk); } }
    if (k !== 0) { for (const z of [-7.95]) { G.b(-.95, fy, z, 1, 2.3, .08, cr); G.b(.95, fy, z, 1, 2.3, .08, cr); } } if (k === 2) { G.b(0, fy - .3, 7.98, 2.9, 1.3, .1, red); G.b(0, 2.9, 7.98, 2.9, .5, .1, cr); G.b(-1.3, fy, 7.98, .3, 2.2, .1, cr); G.b(1.3, fy, 7.98, .3, 2.2, .1, cr); } else { G.b(-.95, fy, 7.95, 1, 2.3, .08, cr); G.b(.95, fy, 7.95, 1, 2.3, .08, cr); G.b(0, .7, 8.3, .3, .2, .8, dk); }
    if (k === 0) { // keula ja ohjaamo
      G.b(0, .5, -8, 2.9, 1.35, .14, red); G.b(0, 1.7, -8.02, 2.9, .12, .14, cr); G.b(0, 3, -8, 2.9, .38, .14, cr); G.b(-1.36, 1.8, -8, .16, 1.3, .14, cr); G.b(1.36, 1.8, -8, .16, 1.3, .14, cr); G.b(-1.1, .9, -8.1, .34, .3, .08, '#fff7d8'); G.b(1.1, .9, -8.1, .34, .3, .08, '#fff7d8'); G.b(0, 3.05, -8.1, .4, .26, .08, '#fff7d8'); G.b(0, .3, -8.1, 2.4, .3, .4, dk);
      G.b(0, fy, -7.55, 2.7, .82, .7, '#3f5a52'); G.b(0, fy + .82, -7.5, 2.6, .05, .75, '#2b3a36'); G.add(T.box, .2, fy + .95, -7.62, 1.1, .3, .04, '#1c2226', -.5); for (let i = 0; i < 3; i++) { G.add(T.cyl, -.12 + i * .34, fy + .98, -7.58, .12, .03, .12, '#f4f1ea', 1.07); } G.add(T.cyl, -.7, fy + .95, -7.4, .03, .24, .03, '#b8412f', .3); G.sp(-.7, fy + 1.09, -7.36, .05, '#b8412f'); G.add(T.cyl, .95, fy + .95, -7.4, .03, .24, .03, '#d8dade', .3); G.sp(.95, fy + 1.09, -7.36, .05, '#22262e'); G.b(.7, fy + .87, -7.3, .1, .06, .1, '#ffd23f'); G.cy(-1, fy + .87, -7.4, .05, .12, '#e8e2d2');
      G.b(0, fy + .4, -6.4, .5, .1, .5, '#3a2a22'); G.b(0, fy + .45, -6.17, .5, .7, .08, '#3a2a22'); G.b(0, fy, -6.4, .12, .4, .12, dk); G.b(-.95, fy, -5.7, 1, 2.3, .07, '#cfd8cf'); G.b(.95, fy, -5.7, 1, 2.3, .07, '#cfd8cf'); G.b(0, 2.95, -5.7, 1.2, .35, .07, '#cfd8cf');
    }
    for (let z = k ? -6.6 : -4.6; z < 7.4; z += 1.7) { if (doorsZ.some(q => Math.abs(q - z) < 1)) continue; for (const s of [-1, 1]) { G.b(s * .92, fy + .38, z, .84, .12, .5, '#2f6f8f'); G.b(s * .92, fy + .45, z + .26, .84, .75, .1, '#2f6f8f'); if (k && rnd() > .62) { const c = ['#8a5a3c', '#efc3a4', '#d9a380', '#e8c0a0'][Math.floor(rnd() * 4)], q = ['#4a6fa5', '#b8412f', '#5d7a52', '#75507b', '#3a3f55'][Math.floor(rnd() * 5)]; G.sp(s * .95, fy + 1.32, z, .15, c, 1, 1.15, 1); G.sp(s * .95, fy + 1.39, z + .03, .155, ['#2b211c', '#a7a29a', '#c98a3e'][Math.floor(rnd() * 3)], 1.02, 1, 1); G.b(s * .95, fy + .52, z, .4, .62, .26, q); G.b(s * .95, fy + .5, z - .28, .36, .14, .5, '#33384a'); } } }
    const body = G.mesh(); g.add(body);
    const dg = new Geo(); for (const q of doorsZ) { dg.b(w + .06, fy - .02, q, .05, 1, 1.26, red); dg.b(w + .06, fy + .98, q, .05, .1, 1.26, cr); dg.b(w + .06, fy + 1.9, q, .05, .16, 1.26, cr); for (const e of [-.58, 0, .58]) dg.b(w + .06, fy + 1, q + e, .05, 1, .09, cr); } const dm = dg.mesh(); g.add(dm); scene.add(g); train.cars.push({ g, doors: dm, off: 8 + k * 17 });
  }
  train.light = new THREE.SpotLight(0xfff0c8, 0, 70, .5, .6, 1); train.cars[0].g.add(train.light); train.light.position.set(0, 1.6, -8.4); train.light.target.position.set(0, .4, -30); train.cars[0].g.add(train.light.target);
}
function placeTrain() { for (const c of train.cars) { const f = RAIL.at(train.s - c.off + 5), b = RAIL.at(train.s - c.off - 5); c.g.position.set((f[0] + b[0]) / 2, 0, (f[1] + b[1]) / 2); c.g.rotation.y = Math.atan2(-(f[0] - b[0]), -(f[1] - b[1])); c.doors.position.z = lerp(c.doors.position.z, train.doors ? 1.34 : 0, .12); c.g.updateMatrixWorld(); } }
const toNext = () => { const d = STOPS[train.next].s - train.s; return ((d % RAIL.len) + RAIL.len) % RAIL.len; };

// ---------- Ikkunat, kyltit, elävät koristeet ----------
function tufts(n) { // ruohotupot ja pudonneet lehdet nurmelle
  const G = new Geo(); for (const [x, z, r, h] of [[0, 0, .1, .26], [.09, .05, -.35, .2], [-.08, .04, .4, .22], [.02, -.08, .1, .18]]) G.add(T.cone, x, h / 2, z, .028, h, .028, '#ffffff', r, 0, r);
  const F2 = new Geo().b(0, 0, 0, .17, .012, .12, '#ffffff'), a = [], b = []; const ok = (x, z) => lakeIn(x, z) < -3 && !ROADS.some(r => x > r[0] - 2 && x < r[2] + 2 && z > r[1] - 2 && z < r[3] + 2) && !COL.some(c => c.y0 < 1 && x > c.x0 - .3 && x < c.x1 + .3 && z > c.z0 - .3 && z < c.z1 + .3) && !Object.values(P).some(p => p.w && Math.abs(x - p.x) < p.w / 2 + .3 && Math.abs(z - p.z) < p.d / 2 + .3) && !(z < -60 && Math.abs(x) < 33) && !(x > 100);
  for (let i = 0; i < n * 5 && a.length < n; i++) { const x = rnd() * 200 - 100, z = rnd() * 112 - 66; if (ok(x, z)) (i % 3 ? a : b).push([x, z]); } for (let i = 0; i < n / 6; i++) { const x = rnd() * 90 - 60, z = 131 + rnd() * 10; if (ok(x, z)) a.push([x, z]); }
  for (const [g, l, cs, s0] of [[G, a, ['#8fae4f', '#a3b858', '#7a9a44', '#c2b45a'], 1], [F2, b, ['#e08a2c', '#f2b632', '#c9632b', '#d9a23a'], .9]]) { const m = new THREE.InstancedMesh(g.geo(), M.world, l.length); l.forEach(([x, z], i) => { const s = s0 * (.7 + rnd() * .9); m.setMatrixAt(i, _m.compose(_p.set(x, .01, z), _q.setFromEuler(_e.set(0, rnd() * 6, 0)), _s.set(s, s, s))); const k = Math.floor(rnd() * 4); m.setColorAt(i, lin(cs[k])); (m.userData.k = m.userData.k || []).push(k); }); m.frustumCulled = false; m.receiveShadow = true; scene.add(m); SEA[g === G ? 'grass' : 'leaves'] = m; }
}
function windows() {
  const mk = (list, mat) => { const pos = [], idx = []; for (const w of list) { const [ax, az] = rot(w.ry, w.w / 2, 0), b = pos.length / 3, y0 = w.y - w.h / 2, y1 = w.y + w.h / 2; pos.push(w.x - ax, y0, w.z - az, w.x + ax, y0, w.z + az, w.x + ax, y1, w.z + az, w.x - ax, y1, w.z - az); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; scene.add(m); };
  const a = [], b = [], c = [], d = []; for (const w of WIN) (w.real ? (rnd() < .7 ? a : b) : (rnd() < .5 ? c : d)).push(w); mk(a, M.winA); mk(b, M.winB); mk(c, M.fakeA); mk(d, M.fakeB);
  const lg = new Geo(); for (const [x, y, z] of LAMPS) if (y > 3) lg.add(T.box, x, y + .08, z, .36, .2, .36, '#ffffff'); const lm = new THREE.Mesh(lg.geo(), M.lamp); lm.frustumCulled = false; scene.add(lm);
}
function makeSign(s) { const c = document.createElement('canvas'), k = 128 / s.h; c.height = 128; c.width = Math.min(1024, Math.round(s.w * k)); const g = c.getContext('2d'); g.fillStyle = s.bg; g.fillRect(0, 0, c.width, 128); g.fillStyle = s.fg; g.font = s.font; g.textAlign = 'center'; g.textBaseline = 'middle'; const m = g.measureText(s.text).width, f = Math.min(1.25, (c.width - 40) / m); g.save(); g.translate(c.width / 2, 68); g.scale(f, f); g.fillText(s.text, 0, 0); g.restore(); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; const me = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .18 })); const [ax, az] = rot(s.ry, 0, .012); me.position.set(s.x + ax, s.y, s.z + az); me.rotation.y = s.ry; scene.add(me); return me; }

const life = { ducks: [], pigeons: [], clouds: [] };
function critters() {
  for (let i = 0; i < 6; i++) { const G = new Geo(), c = i % 3 ? '#8a6f52' : '#e8e4da', h = i % 3 ? '#7a5f45' : '#2f6b4f'; G.sp(0, .08, 0, .2, c, .8, .6, 1.3).sp(0, .27, -.22, .09, h).b(0, .24, -.34, .07, .03, .1, '#e8a23a').sp(0, .15, .24, .09, c, .7, .6, 1.2); const m = G.mesh(); scene.add(m); life.ducks.push({ m, a: i * 1.1, x: -6 - (i % 3) * 2, z: 55 + i, r: 1.4 + i * .3 }); }
  for (let i = 0; i < 9; i++) { const G = new Geo(), c = ['#8d95a0', '#a7adb5', '#6f7680'][i % 3]; G.sp(0, .12, 0, .1, c, .8, .8, 1.4).sp(0, .24, -.1, .055, '#5b6b7a').b(0, .23, -.17, .02, .02, .05, '#333').b(-.03, 0, 0, .01, .06, .01, '#c55').b(.03, 0, 0, .01, .06, .01, '#c55'); const m = G.mesh(); scene.add(m); const x = -9 + rnd() * 8, z = 4 + rnd() * 5; m.position.set(x, .075, z); life.pigeons.push({ m, x, z, y: .075, hx: x, hz: z, fly: 0, t: rnd() * 5, yaw: rnd() * 6 }); }
  const cg = new Geo(); for (const [x, y, z, r] of [[0, 0, 0, 7], [7, -1, 1, 5], [-7, -1, -1, 5.5], [2, 2.6, 0, 5], [-12, -2, 1, 3.4], [12, -2, 0, 3.6]]) cg.add(T.ico, x, y, z, r, r * .55, r, '#ffffff'); const g = cg.geo(); life.cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(g, life.cloudMat); m.position.set(rnd() * 560 - 280, 78 + rnd() * 30, rnd() * 520 - 230); m.rotation.y = rnd() * 6; m.scale.setScalar(.8 + rnd()); scene.add(m); life.clouds.push(m); }
  // Ainon lohikäärme: vain lapset näkevät
  { const g2 = new THREE.Group(), G = new Geo(), gr = '#57c96b', gd = '#3aa855', pk = '#ff7fae'; for (let i = 0; i < 26; i++) { const t = i / 26 * TAU * 1.15 - 2.2, r = 2.55, s = i < 4 ? .2 + i * .08 : .52 - Math.max(0, i - 18) * .01, y = .4 + Math.max(0, i - 15) * .26 + Math.sin(i * .8) * .08; G.add(T.ico, Math.cos(t) * r, y, Math.sin(t) * r, s, s, s, i % 2 ? gr : gd); G.add(T.cone, Math.cos(t) * r, y + s + .1, Math.sin(t) * r, .13, .3, .13, pk); } g2.add(G.mesh()); const H = new Geo(); H.add(T.ico, 0, 0, 0, .72, .6, .85, gr).add(T.ico, 0, -.1, -.75, .5, .36, .6, gr).sp(.2, .02, -1.3, .07, gd).sp(-.2, .02, -1.3, .07, gd).sp(.36, .42, -.35, .2, '#fff').sp(-.36, .42, -.35, .2, '#fff').sp(.38, .44, -.52, .1, '#1c1c20').sp(-.38, .44, -.52, .1, '#1c1c20').add(T.cone, .32, .85, .2, .12, .5, .12, pk).add(T.cone, -.32, .85, .2, .12, .5, .12, pk).b(0, -.34, -1, .5, .04, .4, pk); const hm = H.mesh(); g2.add(hm); const WG = new Geo(); for (let i = 0; i < 4; i++) WG.add(T.cone, .5 + i * .42, .15 - i * .08, .2 + i * .1, .2, 1.3 - i * .2, .06, i % 2 ? pk : '#ffb0cc', 0, 0, -1.2); const w1 = WG.mesh(), w2 = WG.mesh(); w2.scale.x = -1; g2.add(w1, w2); w2.material = M.world.clone(); w2.material.side = THREE.DoubleSide; g2.position.set(-47, 0, 14); g2.visible = false; scene.add(g2); const e = 25 / 26 * TAU * 1.15 - 2.2; hm.position.set(Math.cos(e) * 2.55, 3.5, Math.sin(e) * 2.55 - .3); w1.position.set(Math.cos(e - .9) * 2.55, 2, Math.sin(e - .9) * 2.55); w2.position.copy(w1.position); life.dragon = { g: g2, head: hm, w1, w2, hy: 3.5 }; }
}

// ---------- Taivas ja valo ----------
const SKY = [[0, '#070b1f', '#161f3d', '#8fa3d9', .16, .2], [4.6, '#0d1433', '#2a2c52', '#8fa3d9', .16, .22], [6.2, '#3f558f', '#e79a86', '#ff9a6a', .55, .42], [7.6, '#5b97d6', '#ffdcb4', '#ffd2a0', .95, .62], [11, '#3f87d8', '#cfe6f3', '#fff2dc', 1.15, .78], [15, '#4389d6', '#d6e6ec', '#ffeccb', 1.12, .76], [17.6, '#4a78bd', '#ffd29a', '#ffc27a', .95, .62], [19.2, '#3a3c78', '#ff8f62', '#ff8450', .5, .42], [20.6, '#161c46', '#54406b', '#9aa0e0', .2, .26], [24, '#070b1f', '#161f3d', '#8fa3d9', .16, .2]].map(k => [k[0], C(k[1]), C(k[2]), C(k[3]), k[4], k[5]]);
const sky = { top: new THREE.Color(), hor: new THREE.Color(), sun: new THREE.Color(), night: 0 };
const lights = {};
function atmosphere(mobile) {
  const g = new THREE.SphereGeometry(520, 24, 14); sky.u = { top: { value: sky.top }, hor: { value: sky.hor }, sun: { value: new THREE.Vector3() }, sc: { value: sky.sun }, n: { value: 0 } };
  sky.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: sky.u, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 top,hor,sun,sc;uniform float n;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.62,y),.7));float s=max(dot(v,normalize(sun)),0.);c+=sc*(pow(s,900.)*2.5+pow(s,14.)*.16);vec3 q=floor(v*330.);float st=step(.9985,h(q))*n*smoothstep(.05,.3,v.y);c+=vec3(.8,.86,1.)*st*.8;gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}` })); sky.mesh.renderOrder = -1; sky.mesh.frustumCulled = false; scene.add(sky.mesh);
  scene.fog = new THREE.Fog(0xffffff, 60, 420); lights.hemi = new THREE.HemisphereLight(0xffffff, 0x887755, .7); scene.add(lights.hemi);
  const s = lights.sun = new THREE.DirectionalLight(0xffffff, 1); s.castShadow = true; s.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); const c = s.shadow.camera, r = mobile ? 34 : 46; c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 190; s.shadow.bias = -.0006; s.shadow.normalBias = .05; scene.add(s, s.target);
  lights.pool = []; for (let i = 0; i < (mobile ? 2 : 4); i++) { const l = new THREE.PointLight(0xffd9a0, 0, 15, 1.6); scene.add(l); lights.pool.push(l); } lights.room = new THREE.PointLight(0xffe2b8, 0, 16, 1.2); scene.add(lights.room);
}
const _sv = new THREE.Vector3(), winDay = C('#8fb4c9'), winNight = C('#ffcf7a'), winDark = C('#1b2338'), rainC = C('#8b98a6');
function setTime(h, px, py, pz, rain, inside) {
  h = SEA.sun ? SEA.sun(h) : h;
  let i = 0; while (SKY[i + 1][0] < h) i++; const a = SKY[i], b = SKY[i + 1], t = (h - a[0]) / (b[0] - a[0]);
  sky.top.copy(a[1]).lerp(b[1], t); sky.hor.copy(a[2]).lerp(b[2], t); sky.sun.copy(a[3]).lerp(b[3], t); const si = lerp(a[4], b[4], t), hi = lerp(a[5], b[5], t), n = sky.night = 1 - smooth(5.4, 7.2, h) + smooth(18.4, 20.4, h);
  if (rain) { const g = rainC.clone().multiplyScalar(lerp(1, .12, n)); sky.top.lerp(g, rain * .75); sky.hor.lerp(g, rain * .7); }
  const day = h > 5.8 && h < 19.8, k = day ? (h - 5.8) / 14 : ((h < 12 ? h + 24 : h) - 19.8) / 10, el = Math.sin(k * PI) * .95 + .12, az = lerp(-1.35, 1.35, k); _sv.set(-Math.sin(az) * 1, el, .55 + .3 * Math.cos(az)).normalize();
  sky.u.sun.value.copy(_sv); sky.u.n.value = n * (1 - rain); sky.mesh.position.set(px, 0, pz); const s = lights.sun; s.color.copy(sky.sun); s.intensity = si * (1 - rain * .6); s.target.position.set(px, py, pz); s.position.set(px + _sv.x * 90, py + _sv.y * 90, pz + _sv.z * 90);
  lights.hemi.color.copy(sky.top).lerp(sky.hor, .55).lerp(new THREE.Color(1, 1, 1), .35); lights.hemi.groundColor.set(inside ? 0xd6c8b4 : SEA.cur === 'talvi' ? 0xb9c6d6 : SEA.cur === 'syksy' ? 0x8f7a5c : 0x7f8a5c).convertSRGBToLinear(); lights.hemi.intensity = hi * 1.25; scene.fog.color.copy(sky.hor); scene.fog.near = lerp(70, 25, rain); scene.fog.far = lerp(430, 230, rain);
  const u = water.u; u.sky.value.copy(sky.hor).lerp(sky.top, .45); u.deep.value.copy(C('#123f4a')).multiplyScalar(lerp(1, .22, n)); u.sun.value.copy(_sv); u.sunC.value.copy(sky.sun).multiplyScalar(si * (1 - rain)); u.fogC.value.copy(scene.fog.color); u.fogN.value = scene.fog.near + 40; u.fogF.value = scene.fog.far;
  M.winA.color.copy(winDay).lerp(winNight, n); M.winA.opacity = lerp(.28, .82, n); M.winB.color.copy(winDay).lerp(winDark, n); M.winB.opacity = lerp(.28, .7, n); M.fakeA.color.copy(winDay).multiplyScalar(.8).lerp(winNight, n); M.fakeB.color.copy(winDay).multiplyScalar(.62).lerp(winDark, n); M.lamp.color.setRGB(.7, .68, .62).lerp(winNight, n).multiplyScalar(lerp(1, 1.5, n)); life.cloudMat.color.copy(sky.hor).lerp(new THREE.Color(1, 1, 1), .5 * (1 - n)).multiplyScalar(lerp(1, .5, n) * (1 - rain * .35));
  if (inside) { lights.room.position.set(inside.x + clamp(px - inside.x, -inside.w / 4, inside.w / 4), inside.y + inside.h - .7, inside.z + clamp(pz - inside.z, -inside.d / 4, inside.d / 4)); lights.room.intensity = lerp(.35, .85, n); } else lights.room.intensity = 0;
  const near = LAMPS.map(l => [l, (l[0] - px) ** 2 + (l[2] - pz) ** 2]).sort((p, q) => p[1] - q[1]); lights.pool.forEach((l, j) => { const q = near[j][0]; l.position.set(q[0], q[1] - .2, q[2]); l.intensity = n * 1.1; }); train.light.intensity = n * 1.6;
}
function buildWorld(mobile) { atmosphere(mobile); terrain(); lake(); streets(); rails(); town(); trees(); tufts(mobile ? 700 : 1700); windows(); buildTrain(); critters(); }
