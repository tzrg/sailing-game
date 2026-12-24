// Weihnachtszauber: alle 3D-Modelle, vollständig im Code gebaut (three.js) –
// Lebkuchen-Buchstaben mit Zuckerguss, Tannenbaum aus Zweigen mit echten
// Nadeln, Schmuck, Schattenstern, Geschenk mit Satinschleife, Überraschungen.
// Maße in Metern. Vorderseite zeigt immer nach +z.

import * as T from './vendor/three.js';
import helvetiker from './vendor/helvetiker.js';

const { Vector2: V2, Vector3: V } = T;
const schrift = new T.Font(helvetiker);
const TAU = Math.PI * 2;

// eigener Zufall, damit alles bei jedem Start gleich aussieht
let saat = 7;
const zufall = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
const zw = (a, b) => a + (b - a) * zufall();

/* ----------------------------------------------------------- Texturen ----- */
function leinwandTextur(w, h, malen, { farbe = true, wdh = null } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  malen(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = farbe ? T.SRGBColorSpace : T.NoColorSpace;
  t.anisotropy = 8;
  if (wdh) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...wdh); }
  return t;
}
// körniges Relief (Teig, Schnee, Stoff)
const koernung = (n, groesse, wdh) => leinwandTextur(256, 256, (g) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < n; i++) {
    const v = Math.floor(zw(40, 215)), r = zw(0.5, 1) * groesse;
    g.fillStyle = `rgba(${v},${v},${v},0.5)`;
    g.beginPath(); g.arc(zw(0, 256), zw(0, 256), r, 0, TAU); g.fill();
  }
}, { farbe: false, wdh });

const holzTextur = (hell, dunkel, wdh) => leinwandTextur(512, 512, (g) => {
  g.fillStyle = hell; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 150; i++) {
    const y = zw(0, 512), a = zw(2, 9), f = zw(0.004, 0.014), p = zw(0, 6);
    g.strokeStyle = dunkel; g.globalAlpha = zw(0.08, 0.4); g.lineWidth = zw(0.6, 3);
    g.beginPath();
    for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + Math.sin(x * f + p) * a);
    g.stroke();
  }
}, { wdh });

function flocke(g, x, y, r, arme = 6) {
  g.beginPath();
  for (let i = 0; i < arme; i++) {
    const a = (i / arme) * TAU, c = Math.cos(a), s = Math.sin(a);
    g.moveTo(x, y); g.lineTo(x + c * r, y + s * r);
    for (const [k, l] of [[0.45, 0.34], [0.72, 0.24]]) {
      for (const v of [-1, 1]) {
        g.moveTo(x + c * r * k, y + s * r * k);
        g.lineTo(x + c * r * k + Math.cos(a + v * 0.9) * r * l, y + s * r * k + Math.sin(a + v * 0.9) * r * l);
      }
    }
  }
  g.stroke();
}
const papierTextur = () => leinwandTextur(1024, 1024, (g, w) => {
  const v = g.createLinearGradient(0, 0, w, w);
  v.addColorStop(0, '#c4152a'); v.addColorStop(1, '#a50d20');
  g.fillStyle = v; g.fillRect(0, 0, w, w);
  g.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 5; j++) {
      const x = (i + 0.5 + (j % 2) * 0.5) * w / 5 % w, y = (j + 0.5) * w / 5;
      const gross = (i + j) % 2 === 0;
      g.strokeStyle = gross ? '#fff6ea' : '#f3c65b'; g.lineWidth = gross ? 7 : 5;
      flocke(g, x, y, gross ? 62 : 36);
    }
  }
  g.fillStyle = 'rgba(255,240,215,0.85)';
  for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(zw(0, w), zw(0, w), zw(2, 5), 0, TAU); g.fill(); }
});
const streifenTextur = (a, b, n) => leinwandTextur(256, 256, (g) => {
  g.fillStyle = a; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = b; g.lineWidth = 256 / n * 0.42;
  for (let i = -n; i < 2 * n; i++) {
    const x = i * 256 / n;
    g.beginPath(); g.moveTo(x, -10); g.lineTo(x + 266 * (256 / n) / 128, 266); g.stroke();
  }
}, { wdh: [1, 1] });
export const lichtpunkt = () => leinwandTextur(128, 128, (g) => {
  const v = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(0.2, 'rgba(255,255,255,0.5)');
  v.addColorStop(0.5, 'rgba(255,255,255,0.12)'); v.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = v; g.fillRect(0, 0, 128, 128);
});
export const flockenBild = () => leinwandTextur(128, 128, (g) => {
  g.shadowColor = '#fff'; g.shadowBlur = 8; g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round';
  flocke(g, 64, 64, 50);
});

/* ---------------------------------------------------------- Materialien --- */
const std = (o) => new T.MeshStandardMaterial({ roughness: 0.6, ...o });
const lack = (o) => new T.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08, ...o });
let M;
function materialien() {
  if (M) return M;
  const teigRelief = koernung(2600, 3, [14, 14]), schneeRelief = koernung(3000, 4, [3, 3]);
  const stoff = koernung(9000, 1.6, [4, 4]);
  M = {
    teig: std({ color: 0x874418, roughness: 0.85, bumpMap: teigRelief, bumpScale: 1.2 }),
    guss: lack({ color: 0xfffaf0, roughness: 0.4, clearcoat: 0.6 }),
    gold: std({ color: 0xffc04a, metalness: 1, roughness: 0.2 }),
    goldMatt: std({ color: 0xf0b040, metalness: 1, roughness: 0.42 }),
    kugelrot: lack({ color: 0xc50f22, metalness: 0.65, roughness: 0.16 }),
    schnee: std({ color: 0xf6faff, roughness: 0.9, bumpMap: schneeRelief, bumpScale: 1.5 }),
    holz: std({ map: holzTextur('#a56f3f', '#4e2a10', [2, 2]), roughness: 0.62 }),
    holzDunkel: std({ map: holzTextur('#6d4322', '#2b1406', [2, 2]), roughness: 0.6 }),
    holzHell: std({ map: holzTextur('#d9b27c', '#8a5a2a', [2, 2]), roughness: 0.7 }),
    satin: new T.MeshPhysicalMaterial({ color: 0xffc648, metalness: 0.35, roughness: 0.34, sheen: 1, sheenColor: new T.Color(0xfff0b8), sheenRoughness: 0.3, side: T.DoubleSide }),
    satinRot: new T.MeshPhysicalMaterial({ color: 0xc01226, roughness: 0.38, sheen: 1, sheenColor: new T.Color(0xff8a90), sheenRoughness: 0.35, side: T.DoubleSide }),
    samt: new T.MeshPhysicalMaterial({ color: 0x780a18, roughness: 0.85, sheen: 0.6, sheenColor: new T.Color(0xe04850), sheenRoughness: 0.4, bumpMap: stoff, bumpScale: 0.5 }),
    plueschBraun: new T.MeshPhysicalMaterial({ color: 0x9a5f30, roughness: 1, sheen: 1, sheenColor: new T.Color(0xe8b880), sheenRoughness: 0.6, bumpMap: stoff, bumpScale: 4 }),
    plueschHell: new T.MeshPhysicalMaterial({ color: 0xdcb385, roughness: 1, sheen: 1, sheenColor: new T.Color(0xfff0d8), sheenRoughness: 0.6, bumpMap: stoff, bumpScale: 4 }),
    schwarz: lack({ color: 0x120f10, roughness: 0.3 }),
    filz: std({ color: 0x1a1a1e, roughness: 0.95, bumpMap: stoff, bumpScale: 1 }),
    rot: lack({ color: 0xd21a26 }), gruen: lack({ color: 0x15803d }), blau: lack({ color: 0x1d6fd0 }),
    weiss: lack({ color: 0xfaf8f4 }), gelb: lack({ color: 0xffc814 }), orange: lack({ color: 0xff7a14 }),
    papier: new T.MeshPhysicalMaterial({ map: papierTextur(), roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.25 }),
    innen: std({ color: 0xf0dcc0, roughness: 0.9 }),
  };
  return M;
}

/* ------------------------------------------------------------ Bausteine --- */
function netz(geo, mat, x = 0, y = 0, z = 0, eltern = null) {
  const m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  if (eltern) eltern.add(m);
  return m;
}
const kiste = (w, h, d, r = 0.006) => new T.RoundedBoxGeometry(w, h, d, 3, r);
const kugelGeo = (r, n = 32) => new T.SphereGeometry(r, n, Math.round(n * 0.7));
const rohr = (punkte, r, n = 32, zu = false) => new T.TubeGeometry(
  new T.CatmullRomCurve3(punkte.map((p) => new V(...p)), zu), n, r, 8, zu);
const dreh = (punkte, n = 40) => new T.LatheGeometry(punkte.map((p) => new V2(...p)), n);
function kapselForm(l, r) {
  const s = new T.Shape();
  s.absarc(0, l / 2, r, 0, Math.PI, false);
  s.absarc(0, -l / 2, r, Math.PI, TAU, false);
  s.closePath();
  return s;
}
const platte = (form, dick, fase, extra = {}) => new T.ExtrudeGeometry(form, {
  depth: dick, bevelEnabled: true, bevelThickness: fase, bevelSize: fase, bevelSegments: 4, curveSegments: 12, ...extra });

/* ---------------------------------------------------------- Buchstaben ---- */
export const BUCHSTABE_H = 0.07;               // halbe Höhe (Ursprung = Mitte)
export const kannBuchstabe = (ch) => ch in helvetiker.glyphs;
const GUSS = [0xd31b2c, 0x12803a, 0xfff8ec, 0x1b62c4, 0xf0a818, 0xb02a86];

// Lebkuchen mit dickem Zuckerguss auf Vorder- und Rückseite
export function buchstabe(ch, i) {
  const m = materialien(), g = new T.Group();
  const formen = schrift.generateShapes(ch, 0.126);
  const teig = platte(formen, 0.022, 0.006, { bevelSize: 0.005 });
  teig.computeBoundingBox();
  const b = teig.boundingBox, mx = (b.min.x + b.max.x) / 2, my = (b.min.y + b.max.y) / 2;
  teig.translate(-mx, -my, -0.011);
  netz(teig, m.teig, 0, 0, 0, g);
  const farbe = lack({ color: GUSS[i % GUSS.length], roughness: 0.3, clearcoat: 0.9 });
  for (const seite of [1, -1]) {
    const guss = platte(formen, 0.003, 0.004, { bevelSize: 0.004, bevelOffset: -0.0065 });
    guss.translate(-mx, -my, 0.016);
    if (seite < 0) guss.scale(1, 1, -1);
    if (seite < 0) umdrehen(guss);
    netz(guss, farbe, 0, 0, 0, g);
  }
  return g;
}
// Dreiecke umkehren (nach dem Spiegeln), damit die Vorderseite außen liegt
function umdrehen(geo) {
  for (const a of Object.values(geo.attributes)) {
    const n = a.itemSize, d = a.array;
    for (let i = 0; i < a.count; i += 3) {
      for (let k = 0; k < n; k++) { const t = d[(i + 1) * n + k]; d[(i + 1) * n + k] = d[(i + 2) * n + k]; d[(i + 2) * n + k] = t; }
    }
  }
}

/* --------------------------------------------------------- Baumschmuck ---- */
export const SCHMUCK_NAMEN = ['kugel', 'stange', 'glocke', 'lebkuchen', 'schneemann'];

function haenger(g, y) {                         // goldene Kappe mit Öse
  const m = materialien();
  netz(new T.CylinderGeometry(0.011, 0.013, 0.014, 20), m.goldMatt, 0, y, 0, g);
  netz(new T.TorusGeometry(0.008, 0.0016, 8, 20), m.gold, 0, y + 0.013, 0, g);
}
// Schleife aus gebogenen Bändern: jede Schlaufe läuft hinaus und zurück
function schlaufe(laenge, hoehe, breite) {
  const n = 28, pos = [], idx = [], uv = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = Math.sin(Math.PI * t) * laenge;
    const y = Math.sin(TAU * t) * -hoehe * 0.5 + Math.sin(Math.PI * t) * hoehe * 0.55;
    const w = breite * (0.32 + 0.68 * Math.sin(Math.PI * Math.min(1, Math.max(0, t * 1.0))) ** 0.7);
    for (let k = 0; k <= 4; k++) {
      const q = k / 4 - 0.5;
      pos.push(x, y - q * q * breite * 0.35, q * w); uv.push(t * 2, k / 4);
    }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
    const a = i * 5 + k; idx.push(a, a + 1, a + 5, a + 1, a + 6, a + 5);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function band(laenge, breite, fall) {            // loses, gewelltes Bandende
  const g = new T.PlaneGeometry(laenge, breite, 20, 2);
  g.rotateX(-Math.PI / 2); g.translate(laenge / 2, 0, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getX(i) / laenge;
    p.setY(i, 0.016 + Math.sin(t * 7) * 0.008 * t - fall * t * t);
    if (t > 0.99) p.setX(i, p.getX(i) - Math.abs(Math.abs(p.getZ(i)) - breite / 2) * 0.9);
  }
  g.computeVertexNormals();
  return g;
}
function schleifchen(s, mat) {
  const g = new T.Group();
  for (const v of [0, Math.PI]) {
    const a = netz(schlaufe(0.1, 0.055, 0.042), mat, 0, 0, 0, g); a.rotation.y = v; a.rotation.z = 0.15;
  }
  netz(kugelGeo(0.016, 20), mat, 0, 0.004, 0, g).scale.set(1.1, 0.8, 1.2);
  g.scale.setScalar(s);
  return g;
}

function lebkuchenmann() {
  const m = materialien(), g = new T.Group(), z = -0.007;
  const teil = (f, x, y, w = 0) => {
    const n = netz(platte(f, 0.012, 0.005, { curveSegments: 20 }), m.teig, x, y, z, g); n.rotation.z = w; return n;
  };
  const kopf = new T.Shape(); kopf.absarc(0, 0, 0.026, 0, TAU);
  teil(kopf, 0, 0.044);
  teil(kapselForm(0.026, 0.021), 0, -0.004);
  for (const v of [-1, 1]) {
    teil(kapselForm(0.034, 0.0115), v * 0.032, 0.008, v * 1.15);
    teil(kapselForm(0.034, 0.0135), v * 0.018, -0.044, v * 0.32);
  }
  // Zuckerguss: Zickzack an Händen und Füßen, Lächeln, Augen, Knöpfe
  const v = 0.0115;
  for (const s of [-1, 1]) {
    netz(rohr([0, 1, 2, 3, 4].map((i) => [s * (0.044 + (i % 2) * 0.006), -0.004 + i * 0.0065 + 0.004, v]), 0.0018), m.guss, 0, 0, 0, g);
    netz(rohr([0, 1, 2, 3, 4].map((i) => [s * (0.013 + i * 0.0055), -0.054 + (i % 2) * 0.006, v]), 0.0018), m.guss, 0, 0, 0, g);
    netz(kugelGeo(0.004, 14), m.schwarz, s * 0.009, 0.05, v, g);
    netz(kugelGeo(0.0035, 12), m.rot, s * 0.017, 0.041, v - 0.001, g).scale.z = 0.5;
  }
  netz(rohr([[-0.011, 0.038, v], [-0.005, 0.0335, v], [0.005, 0.0335, v], [0.011, 0.038, v]], 0.0017), m.guss, 0, 0, 0, g);
  for (const [y, f] of [[0.011, m.rot], [-0.003, m.gruen], [-0.017, m.rot]]) netz(kugelGeo(0.0052, 16), f, 0, y, v, g).scale.z = 0.7;
  const s = schleifchen(0.2, m.satinRot); s.position.set(0, 0.0205, v + 0.002); s.rotation.x = Math.PI / 2; g.add(s);
  return g;
}

function schneemann() {
  const m = materialien(), g = new T.Group();
  netz(kugelGeo(0.036), m.schnee, 0, -0.038, 0, g).scale.y = 0.92;
  netz(kugelGeo(0.027), m.schnee, 0, 0.012, 0, g);
  netz(kugelGeo(0.021), m.schnee, 0, 0.049, 0, g);
  const nase = netz(new T.ConeGeometry(0.0045, 0.024, 14), m.orange, 0, 0.049, 0.031, g); nase.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    netz(kugelGeo(0.003, 12), m.schwarz, s * 0.0075, 0.056, 0.0185, g);
    netz(rohr([[s * 0.022, 0.016, 0], [s * 0.043, 0.03, 0.004], [s * 0.056, 0.032, 0.006]], 0.0019, 12), m.holzDunkel, 0, 0, 0, g);
    netz(rohr([[s * 0.044, 0.03, 0.004], [s * 0.05, 0.041, 0.006]], 0.0014, 6), m.holzDunkel, 0, 0, 0, g);
  }
  for (let i = -2; i <= 2; i++) netz(kugelGeo(0.0017, 8), m.schwarz, i * 0.0042, 0.0405 + i * i * 0.0008, 0.0185, g);
  for (const [y, z] of [[0.022, 0.025], [0.008, 0.027], [-0.028, 0.0345]]) netz(kugelGeo(0.0032, 12), m.schwarz, 0, y, z, g);
  const schal = netz(new T.TorusGeometry(0.0195, 0.0058, 12, 32), m.samt, 0, 0.032, 0, g); schal.rotation.x = Math.PI / 2;
  netz(kiste(0.011, 0.032, 0.006, 0.0025), m.samt, 0.011, 0.016, 0.026, g).rotation.set(-0.12, 0, 0.12);
  netz(dreh([[0, 0], [0.027, 0], [0.0275, 0.0025], [0.0165, 0.004], [0.0155, 0.03], [0.0135, 0.0325], [0, 0.033]]), m.filz, 0, 0.0635, 0, g);
  netz(new T.CylinderGeometry(0.0166, 0.0169, 0.006, 32, 1, true), m.satinRot, 0, 0.0705, 0, g);
  return g;
}

export function schmuck(art) {
  const m = materialien(), g = new T.Group();
  if (art === 'lebkuchen') return lebkuchenmann();
  if (art === 'schneemann') return schneemann();
  if (art === 'kugel') {
    netz(kugelGeo(0.052, 48), m.kugelrot, 0, -0.008, 0, g);
    // Glitzerband mit Perlen
    for (const y of [0.012, -0.028]) netz(new T.TorusGeometry(Math.sqrt(0.0526 ** 2 - (y + 0.008) ** 2), 0.0016, 8, 64), m.gold, 0, y, 0, g).rotation.x = Math.PI / 2;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      netz(kugelGeo(i % 2 ? 0.0042 : 0.0062, 14), i % 2 ? m.weiss : m.gold, Math.sin(a) * 0.052, -0.008, Math.cos(a) * 0.052, g);
    }
    haenger(g, 0.05);
  } else if (art === 'stange') {
    const p = [[0.022, 0.026, 0], [0.024, 0.044, 0], [0.012, 0.06, 0], [-0.008, 0.06, 0], [-0.02, 0.044, 0], [-0.021, 0.015, 0], [-0.021, -0.025, 0], [-0.021, -0.066, 0]];
    const t = streifenTextur('#fffaf2', '#cf1526', 2); t.repeat.set(6, 1); t.rotation = 0; t.wrapS = t.wrapT = T.RepeatWrapping;
    netz(new T.TubeGeometry(new T.CatmullRomCurve3(p.map((q) => new V(...q))), 90, 0.0105, 20), lack({ map: t, roughness: 0.2 }), 0, 0, 0, g);
    for (const e of [p[0], p[7]]) netz(kugelGeo(0.0105, 20), m.weiss, ...e, g);
    const s = schleifchen(0.42, m.satin); s.position.set(-0.021, 0.012, 0.013); s.rotation.x = Math.PI / 2; g.add(s);
  } else if (art === 'glocke') {
    netz(dreh([[0, 0.046], [0.012, 0.045], [0.022, 0.038], [0.028, 0.024], [0.0305, 0], [0.036, -0.02], [0.047, -0.036], [0.051, -0.041],
      [0.0505, -0.045], [0.046, -0.044], [0.034, -0.026], [0.027, 0], [0.024, 0.022], [0, 0.036]].reverse(), 56), std({ color: 0xffc04a, metalness: 1, roughness: 0.18, side: T.DoubleSide }), 0, 0, 0, g);
    netz(new T.TorusGeometry(0.0358, 0.0018, 8, 48), m.gold, 0, -0.018, 0, g).rotation.x = Math.PI / 2;
    netz(kugelGeo(0.012, 24), m.gold, 0, -0.05, 0, g);
    const s = schleifchen(0.5, m.satinRot); s.position.set(0, 0.046, 0.016); s.rotation.x = 1.1; g.add(s);
  }
  return g;
}

/* -------------------------------------------------------- Stern & Schatten - */
export const STERN_R = 0.1;
const sternEcken = (r, innen = 0.42) => Array.from({ length: 10 }, (_, i) => {
  const a = Math.PI / 2 + (i / 10) * TAU, q = i % 2 ? r * innen : r;
  return [Math.cos(a) * q, Math.sin(a) * q];
});
// Facettierter Stern: jede Zacke mit Grat, Mitte erhaben
export function stern(r = STERN_R) {
  const e = sternEcken(r), pos = [];
  for (const s of [1, -1]) {
    e.forEach((p, i) => {
      const n = e[(i + 1) % 10], mitte = [0, 0, s * r * 0.3];
      const d = s > 0 ? [mitte, [...p, 0], [...n, 0]] : [mitte, [...n, 0], [...p, 0]];
      pos.push(...d.flat());
    });
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const o = new T.Group();
  netz(g, std({ color: 0xffc23c, metalness: 0.9, roughness: 0.22, emissive: 0xff9a10, emissiveIntensity: 0.22 }), 0, 0, 0, o);
  return o;
}
export function sternFlach(r) {
  const s = new T.Shape(sternEcken(r).map((p) => new V2(...p)));
  return new T.Mesh(new T.ShapeGeometry(s), new T.MeshBasicMaterial({ color: 0xffd98a }));
}
// Glasscherben: von vorn ein Stern, von überall sonst ein wirrer Haufen –
// jede Scherbe sitzt in einer anderen Tiefe.
export const SKULPTUR_R = 0.17;
const TIEFEN = [0.1, -0.13, 0.03, 0.15, -0.06, -0.16, 0.07, -0.02, 0.12, -0.1];
export function skulptur() {
  const g = new T.Group(), e = sternEcken(SKULPTUR_R);
  const farben = [0xe0182c, 0xffb81c, 0x149447, 0x1c74e0, 0xb52a94];
  e.forEach((p, i) => {
    const n = e[(i + 1) % 10];
    const form = new T.Shape([new V2(0, 0), new V2(...p), new V2(...n)]);
    const f = new T.Color(farben[Math.floor(i / 2)]);
    const geo = new T.ExtrudeGeometry(form, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelOffset: -0.003, bevelSegments: 2 });
    netz(geo, lack({ color: f, roughness: 0.08, metalness: 0.1, emissive: f, emissiveIntensity: 0.18 }), 0, 0, TIEFEN[i] - 0.009, g);
  });
  return g;
}
export const LEINWAND = { b: 0.56, h: 0.48 };
export function leinwand() {
  const m = materialien(), g = new T.Group(), { b, h } = LEINWAND, r = 0.035;
  const stoff = std({ color: 0xfff3da, roughness: 0.95, emissive: 0xffe2a8, emissiveIntensity: 0.25 });
  netz(new T.BoxGeometry(b, h, 0.01), stoff, 0, 0, -0.008, g);
  for (const v of [-1, 1]) {
    netz(kiste(b + r * 2, r, 0.035, 0.008), m.holz, 0, v * (h + r) / 2, -0.004, g);
    netz(kiste(r, h, 0.035, 0.008), m.holz, v * (b + r) / 2, 0, -0.004, g);
    netz(new T.CylinderGeometry(0.014, 0.018, 1.38, 14), m.holzDunkel, v * 0.17, -0.62, -0.07, g).rotation.z = v * 0.09;
    netz(kugelGeo(0.02, 20), m.gold, v * (b + r) / 2, (h + r) / 2, 0.012, g);
  }
  const schnee = netz(new T.CapsuleGeometry(0.018, b, 6, 16), m.schnee, 0, h / 2 + r + 0.004, -0.004, g); schnee.rotation.z = Math.PI / 2; schnee.scale.x = 0.8;
  return g;
}

/* ---------------------------------------------------------- Tannenbaum ---- */
export const BAUM_H = 1.42;
const BAUM_U = 0.2, BAUM_R = 0.47;
// Radius der Baumoberfläche in einer Höhe
export const baumRadius = (h) => (h < BAUM_U || h > BAUM_H ? 0 : BAUM_R * (1 - (h - BAUM_U) / (BAUM_H - BAUM_U)) ** 0.9 + 0.015);

// Ein Zweig entlang +z: Stiel und rundum schräg abstehende Nadeln
function zweigGeo(schnee) {
  const pos = [], nrm = [], col = [], L = 0.17;
  const dreieck = (a, b, c, f1, f2) => {
    const n = new V().crossVectors(new V().subVectors(b, a), new V().subVectors(c, a)).normalize();
    // Normalen nach oben gekippt: Nadeln wirken weich statt schwarz-weiß
    n.y = Math.abs(n.y) + 0.45; n.normalize();
    for (const [p, f] of [[a, f1], [b, f1], [c, f2]]) { pos.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z); col.push(...f); }
  };
  const linie = (y, a, l, basis, spitze) => {
    const o = new V(0, 0, y), d = new V(Math.cos(a) * 0.72, Math.sin(a) * 0.5 + 0.08, 0.72).normalize();
    const q = new V(-Math.sin(a), Math.cos(a), 0).multiplyScalar(0.0021);
    dreieck(o.clone().add(q), o.clone().sub(q), o.clone().addScaledVector(d, l), basis, spitze);
  };
  for (const v of [0, 1, 2]) {
    const a = (v / 3) * TAU, q = new V(Math.cos(a), Math.sin(a), 0).multiplyScalar(0.0035);
    dreieck(q, q.clone().negate(), new V(0, 0, L), [0.16, 0.08, 0.03], [0.1, 0.12, 0.03]);
  }
  for (let i = 0; i < 84; i++) {
    const t = i / 84, a = i * 2.4 + zw(-0.3, 0.3), oben = Math.sin(a) > 0.1;
    const weiss = schnee && oben && zufall() < 0.75;
    const h = zw(0.75, 1.2);
    linie(t * L, a, (0.05 - 0.018 * t) * zw(0.8, 1.15), weiss ? [0.62, 0.72, 0.78] : [0.012 * h, 0.07 * h, 0.028 * h],
      weiss ? [0.95, 0.98, 1] : [0.05 * h, 0.24 * h, 0.075 * h]);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  return g;
}
export function baum() {
  saat = 11;
  const m = materialien(), g = new T.Group();
  const nadel = std({ vertexColors: true, roughness: 0.7, side: T.DoubleSide });
  const lagen = [[], []], o = new T.Object3D(), N = 700;
  for (let i = 0; i < N; i++) {
    const t = 1 - (1 - (i + 0.5) / N) ** 0.62;           // unten mehr Zweige als oben
    const h = BAUM_U + 0.02 + t * (BAUM_H - BAUM_U - 0.1), a = i * 2.39996;
    const r = baumRadius(h) * zw(0.8, 1.06), s = Math.min(1, 0.5 + r * 1.4) * zw(0.85, 1.15);
    const innen = Math.max(0, r - 0.17 * s);
    const neig = 0.32 - t * 0.75 + zw(-0.12, 0.12);         // unten hängend, oben aufrecht
    o.position.set(Math.sin(a) * innen, h + Math.sin(neig) * 0.1, Math.cos(a) * innen);
    o.rotation.set(neig, a + zw(-0.25, 0.25), 0, 'YXZ'); o.scale.setScalar(s); o.updateMatrix();
    lagen[i % 4 === 0 ? 1 : 0].push(o.matrix.clone());
  }
  for (let i = 0; i < 5; i++) {                             // Spitze
    o.position.set(0, BAUM_H - 0.16 + i * 0.012, 0); o.rotation.set(-Math.PI / 2 + (i ? 0.35 : 0), i * 1.6, 0, 'YXZ');
    o.scale.setScalar(i ? 0.6 : 0.9); o.updateMatrix(); lagen[0].push(o.matrix.clone());
  }
  lagen.forEach((l, k) => {
    const n = new T.InstancedMesh(zweigGeo(k === 1), nadel, l.length);
    l.forEach((x, i) => n.setMatrixAt(i, x));
    n.castShadow = n.receiveShadow = true; g.add(n);
  });
  // dunkler Kern, damit man nicht hindurchschaut
  netz(new T.ConeGeometry(BAUM_R * 0.58, BAUM_H - BAUM_U - 0.3, 24, 1), std({ color: 0x0a2412, roughness: 1 }), 0, (BAUM_H + BAUM_U) / 2 - 0.12, 0, g).receiveShadow = false;
  netz(new T.CylinderGeometry(0.032, 0.042, 0.26, 16), m.holzDunkel, 0, 0.17, 0, g);
  // Topf in rotem Samt mit Goldrand, Schnee darin
  netz(dreh([[0, 0], [0.105, 0], [0.112, 0.006], [0.14, 0.125], [0.146, 0.13], [0.146, 0.15], [0.132, 0.152], [0.125, 0.13], [0, 0.13]], 48), m.samt, 0, 0, 0, g);
  netz(new T.TorusGeometry(0.14, 0.0055, 10, 64), m.gold, 0, 0.128, 0, g).rotation.x = Math.PI / 2;
  netz(kugelGeo(0.128, 32), m.schnee, 0, 0.125, 0, g).scale.y = 0.18;
  const s = schleifchen(1.1, m.satin); s.position.set(0, 0.075, 0.137); s.rotation.x = Math.PI / 2 - 0.2; g.add(s);
  // Perlenkette in Spiralen
  const n = 210, perlen = new T.InstancedMesh(kugelGeo(0.0072, 12), m.gold, n);
  for (let i = 0; i < n; i++) {
    const t = i / n, h = 0.3 + t * 0.9 - 0.022 * Math.abs(Math.sin(t * 60)), a = t * TAU * 4.2 + 1;
    const r = baumRadius(h) * 0.98;
    o.position.set(Math.sin(a) * r, h, Math.cos(a) * r); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix();
    perlen.setMatrixAt(i, o.matrix);
  }
  perlen.castShadow = true; g.add(perlen);
  return g;
}
export const LICHTER = Array.from({ length: 64 }, (_, i) => {
  const t = 1 - Math.sqrt(1 - (i + 0.5) / 64), h = 0.28 + t * 1.04, a = i * 2.4 + 0.7, r = baumRadius(h) + 0.018;
  return [Math.sin(a) * r, h, Math.cos(a) * r];
});

/* ---------------------------------------------------------- Pult & Co. ---- */
export const PLATZ_B = 0.14, PULT_H = 0.72;
export function pult(n) {
  const m = materialien(), g = new T.Group(), w = n * PLATZ_B + 0.1;
  netz(dreh([[0, 0], [0.17, 0], [0.175, 0.012], [0.16, 0.03], [0.07, 0.05], [0.04, 0.09], [0.034, 0.2], [0.046, 0.3], [0.034, 0.4],
    [0.032, 0.56], [0.06, 0.64], [0.075, PULT_H - 0.045], [0, PULT_H - 0.045]], 40), m.holzDunkel, 0, 0, -0.02, g);
  netz(kiste(w, 0.045, 0.2, 0.012), m.holz, 0, PULT_H - 0.0225, 0, g);
  netz(kiste(w - 0.04, 0.17, 0.018, 0.007), m.holz, 0, PULT_H + 0.08, -0.08, g);
  // Schneehaube und Lichterkette auf der Rückwand
  const s = netz(new T.CapsuleGeometry(0.016, w - 0.07, 8, 20), m.schnee, 0, PULT_H + 0.166, -0.08, g); s.rotation.z = Math.PI / 2;
  for (let i = 0; i < n; i++) netz(kugelGeo(zw(0.014, 0.022), 16), m.schnee, (i - (n - 1) / 2) * PLATZ_B + zw(-0.04, 0.04), PULT_H + 0.17, -0.08, g).scale.y = 0.7;
  const l = 24;
  const kette = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [(i / 8 - 0.5) * (w - 0.04), PULT_H - 0.03 - (i % 2) * 0.028, 0.104]);
  netz(rohr(kette, 0.0022, l * 3), m.gruen, 0, 0, 0, g);
  kette.forEach((p, i) => {
    const f = [0xff4438, 0xffc84a, 0x46c8ff, 0x58e070][i % 4];
    netz(kugelGeo(0.0095, 14), std({ color: f, emissive: f, emissiveIntensity: 1.3 }), p[0], p[1] - 0.008, p[2] + 0.002, g).castShadow = false;
  });
  return g;
}
export function platz() {                        // Samtkissen
  const g = new T.Group();
  netz(kiste(PLATZ_B - 0.02, 0.018, 0.1, 0.008), materialien().samt, 0, 0.002, 0, g);
  return g;
}

/* ------------------------------------------------------------ Geschenk ---- */
export const PAKET = { b: 0.4, h: 0.3 };
export function geschenk() {
  const m = materialien(), g = new T.Group(), { b, h } = PAKET, d = 0.012;
  netz(kiste(b, d, b, 0.004), m.papier, 0, d / 2, 0, g);
  for (const v of [-1, 1]) {
    netz(kiste(b, h, d, 0.005), m.papier, 0, h / 2, v * (b - d) / 2, g);
    const s = netz(kiste(b - d, h, d, 0.005), m.papier, v * (b - d) / 2, h / 2, 0, g); s.rotation.y = Math.PI / 2;
    netz(kiste(0.058, h, 0.003, 0.0012), m.satin, 0, h / 2, v * (b / 2 + 0.0015), g);
    netz(kiste(0.003, h, 0.058, 0.0012), m.satin, v * (b / 2 + 0.0015), h / 2, 0, g);
    netz(new T.PlaneGeometry(b - 2 * d, h - 0.01), m.innen, 0, h / 2, v * (b / 2 - d - 0.001), g).rotation.y = v > 0 ? Math.PI : 0;
    netz(new T.PlaneGeometry(b - 2 * d, h - 0.01), m.innen, v * (b / 2 - d - 0.001), h / 2, 0, g).rotation.y = -v * Math.PI / 2;
  }
  // Seidenpapier in der Kiste
  for (let i = 0; i < 26; i++) {
    const k = netz(new T.IcosahedronGeometry(zw(0.03, 0.05), 1), m.innen, zw(-0.14, 0.14), zw(0.04, 0.09), zw(-0.14, 0.14), g);
    k.scale.y = 0.6; k.rotation.set(zw(0, 3), zw(0, 3), 0);
  }
  return g;
}
export function deckel() {
  const m = materialien(), g = new T.Group(), w = PAKET.b + 0.024, h = 0.062;
  netz(kiste(w, h, w, 0.008), m.papier, 0, h / 2 - 0.01, 0, g);
  netz(kiste(w + 0.005, h + 0.004, 0.058, 0.006), m.satin, 0, h / 2 - 0.01, 0, g);
  netz(kiste(0.058, h + 0.005, w + 0.006, 0.006), m.satin, 0, h / 2 - 0.0098, 0, g);
  return g;
}
export function schleife() {
  const m = materialien(), g = new T.Group();
  const kranz = (n, l, h, b, neig, versatz) => {
    for (let i = 0; i < n; i++) {
      const halter = new T.Group(); halter.rotation.y = versatz + (i / n) * TAU;
      netz(schlaufe(l, h, b), m.satin, 0, 0, 0, halter).rotation.z = neig;
      g.add(halter);
    }
  };
  kranz(6, 0.125, 0.062, 0.05, 0.1, 0.3); kranz(5, 0.1, 0.06, 0.046, 0.62, 0.7); kranz(3, 0.07, 0.05, 0.04, 1.15, 0.2);
  for (const [a, l] of [[0.55, 0.24], [2.5, 0.22], [4.1, 0.23]]) {
    const e = netz(band(l, 0.042, 0.004), m.satin, 0, 0, 0, g); e.rotation.y = a;
  }
  netz(kugelGeo(0.018, 20), m.satin, 0, 0.045, 0, g);
  return g;
}

/* ------------------------------------------------------ Überraschungen ---- */
export const GABEN = {
  teddy: { name: 'ein Teddy', emoji: '🧸' }, ente: { name: 'eine Quietscheente', emoji: '🦆' },
  rakete: { name: 'eine Rakete', emoji: '🚀' }, lok: { name: 'eine Lokomotive', emoji: '🚂' },
};
export function gabe(art) {
  const m = materialien(), g = new T.Group();
  const k = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const n = netz(kugelGeo(r, 36), mat, x, y, z, g); n.scale.set(sx, sy, sz); return n; };
  if (art === 'teddy') {
    const B = m.plueschBraun, H = m.plueschHell;
    k(0.072, B, 0, -0.045, 0, 1, 1.1, 0.92); k(0.052, H, 0, -0.045, 0.03, 0.95, 1.1, 0.8);
    k(0.06, B, 0, 0.065, 0.004, 1.06, 0.95, 0.95); k(0.028, H, 0, 0.05, 0.052, 1.15, 0.85, 0.8);
    k(0.0095, m.schwarz, 0, 0.061, 0.0745, 1.25, 0.9, 0.7);
    netz(rohr([[-0.012, 0.043, 0.071], [-0.005, 0.0385, 0.0745], [0, 0.044, 0.0755], [0.005, 0.0385, 0.0745], [0.012, 0.043, 0.071]], 0.0015), m.schwarz, 0, 0, 0, g);
    for (const s of [-1, 1]) {
      k(0.024, B, s * 0.045, 0.115, 0, 1, 1, 0.6); k(0.015, H, s * 0.045, 0.114, 0.01, 1, 1, 0.5);
      k(0.0075, m.schwarz, s * 0.022, 0.078, 0.053);
      const arm = k(0.03, B, s * 0.077, -0.012, 0.022, 0.8, 1.45, 0.85); arm.rotation.set(-0.5, 0, s * 0.6);
      k(0.035, B, s * 0.046, -0.105, 0.045, 0.9, 0.9, 1.3); k(0.021, H, s * 0.048, -0.105, 0.087, 1, 1, 0.35);
    }
    const s = schleifchen(0.62, m.satinRot); s.position.set(0, 0.008, 0.07); s.rotation.x = Math.PI / 2 - 0.2; g.add(s);
  } else if (art === 'ente') {
    k(0.085, m.gelb, 0, -0.035, 0, 1.0, 0.78, 1.25); k(0.056, m.gelb, 0, 0.055, 0.055);
    const schwanz = netz(new T.ConeGeometry(0.034, 0.07, 24), m.gelb, 0, -0.005, -0.115, g); schwanz.rotation.x = -0.9;
    k(0.026, m.orange, 0, 0.044, 0.112, 1.05, 0.3, 0.95); k(0.022, m.orange, 0, 0.036, 0.107, 0.95, 0.25, 0.8);
    for (const s of [-1, 1]) {
      const f = k(0.05, m.gelb, s * 0.075, -0.025, -0.012, 0.35, 0.65, 1.15); f.rotation.x = 0.25;
      k(0.0105, m.schwarz, s * 0.027, 0.072, 0.0975, 0.8, 1, 0.6); k(0.003, m.weiss, s * 0.0285, 0.076, 0.1045);
    }
  } else if (art === 'rakete') {
    netz(dreh([[0, -0.1], [0.036, -0.1], [0.046, -0.06], [0.05, 0], [0.045, 0.05], [0.033, 0.09]], 48), m.weiss, 0, 0, 0, g);
    netz(dreh([[0.0332, 0.089], [0.022, 0.118], [0.009, 0.139], [0, 0.146]], 48), m.rot, 0, 0, 0, g);
    for (const y of [-0.066, 0.086]) netz(new T.TorusGeometry(y > 0 ? 0.0342 : 0.0452, 0.0035, 10, 48), m.gold, 0, y, 0, g).rotation.x = Math.PI / 2;
    netz(new T.TorusGeometry(0.02, 0.0045, 12, 36), m.gold, 0, 0.032, 0.047, g).rotation.x = -0.09; k(0.0185, m.blau, 0, 0.032, 0.045, 1, 1, 0.3);
    const flosse = new T.Shape(); flosse.moveTo(0, 0.05); flosse.quadraticCurveTo(0.05, 0.03, 0.058, -0.06); flosse.quadraticCurveTo(0.03, -0.035, 0, -0.03);
    for (let i = 0; i < 3; i++) {
      const h = new T.Group(); h.rotation.y = i * TAU / 3 + 0.5; g.add(h);
      netz(platte(flosse, 0.006, 0.003), m.rot, 0.04, -0.06, -0.003, h);
    }
    netz(dreh([[0.034, -0.1], [0.028, -0.118], [0.032, -0.126]], 32), std({ color: 0x777a80, metalness: 1, roughness: 0.35, side: T.DoubleSide }), 0, 0, 0, g);
    const f = netz(dreh([[0, -0.2], [0.016, -0.15], [0.024, -0.12], [0, -0.115]], 24), std({ color: 0xffa020, emissive: 0xff7a10, emissiveIntensity: 1.6 }), 0, 0, 0, g); f.castShadow = false;
  } else {
    const zyl = (r1, r2, l, mat, x, y, z, quer) => { const n = netz(new T.CylinderGeometry(r1, r2, l, 36), mat, x, y, z, g); if (quer) n.rotation[quer] = Math.PI / 2; return n; };
    netz(kiste(0.09, 0.022, 0.25, 0.006), m.schwarz, 0, -0.062, 0, g);
    zyl(0.04, 0.04, 0.14, m.gruen, 0, -0.01, 0.045, 'x');
    for (const z of [-0.01, 0.045, 0.1]) netz(new T.TorusGeometry(0.0405, 0.003, 10, 40), m.gold, 0, -0.01, z, g);
    zyl(0.036, 0.036, 0.012, m.schwarz, 0, -0.01, 0.119, 'x'); k(0.012, m.gold, 0, -0.01, 0.126, 1, 1, 0.5);
    zyl(0.02, 0.012, 0.055, m.schwarz, 0, 0.05, 0.085); netz(new T.TorusGeometry(0.0185, 0.0035, 10, 32), m.gold, 0, 0.076, 0.085, g).rotation.x = Math.PI / 2;
    k(0.016, m.gold, 0, 0.03, 0.03, 1, 1.1, 1);
    netz(kiste(0.098, 0.1, 0.085, 0.008), m.rot, 0, 0.0, -0.075, g); netz(kiste(0.118, 0.012, 0.11, 0.005), m.gruen, 0, 0.055, -0.075, g);
    for (const s of [-1, 1]) {
      netz(kiste(0.004, 0.036, 0.042, 0.0015), std({ color: 0xffe6a0, emissive: 0xffc860, emissiveIntensity: 0.8 }), s * 0.049, 0.02, -0.075, g);
      for (const [z, r] of [[-0.075, 0.034], [0.005, 0.026], [0.07, 0.026]]) {
        const rad = netz(new T.TorusGeometry(r - 0.005, 0.005, 10, 36), m.rot, s * 0.055, -0.1 + r, z, g); rad.rotation.y = Math.PI / 2;
        zyl(r - 0.006, r - 0.006, 0.006, m.schwarz, s * 0.054, -0.1 + r, z, 'z');
        zyl(0.006, 0.006, 0.014, m.gold, s * 0.056, -0.1 + r, z, 'z');
      }
      netz(kiste(0.004, 0.006, 0.1, 0.002), m.gold, s * 0.063, -0.08, 0.035, g);
    }
    g.rotation.y = 0.5; const a = new T.Group(); a.add(g); return a;
  }
  return g;
}

/* ----------------------------------------------------------- Kulissen ----- */
// Quader (Mitte, Größe) des Sichtschutzes; sie sperren den Griff, solange sie
// zwischen Handy und Ding stehen.
export const KULISSEN = {
  kiste: [[0, 0.13, 0.15, 0.32, 0.26, 0.02], [0, 0.13, -0.15, 0.32, 0.26, 0.02],
    [0.15, 0.13, 0, 0.02, 0.26, 0.28], [-0.15, 0.13, 0, 0.02, 0.26, 0.28]],
  wand: [[0, 0.17, 0.17, 0.46, 0.34, 0.1]],
};
export function kulisse(art) {
  const m = materialien(), g = new T.Group();
  if (art === 'kiste') {                         // Holzkiste aus Brettern mit Schneerand
    for (let i = 0; i < 3; i++) {
      const y = 0.045 + i * 0.087;
      for (const v of [-1, 1]) {
        netz(kiste(0.32, 0.08, 0.016, 0.005), m.holzHell, 0, y, v * 0.15, g);
        netz(kiste(0.016, 0.08, 0.29, 0.005), m.holzHell, v * 0.15, y, 0, g);
      }
    }
    for (const x of [-0.137, 0.137]) for (const z of [-0.137, 0.137]) netz(kiste(0.026, 0.265, 0.026, 0.005), m.holz, x, 0.1325, z, g);
    for (const v of [-1, 1]) {
      const a = netz(new T.CapsuleGeometry(0.012, 0.29, 6, 14), m.schnee, 0, 0.264, v * 0.15, g); a.rotation.z = Math.PI / 2;
      const b = netz(new T.CapsuleGeometry(0.012, 0.27, 6, 14), m.schnee, v * 0.15, 0.264, 0, g); b.rotation.x = Math.PI / 2;
    }
    const s = schleifchen(0.9, m.satinRot); s.position.set(0, 0.15, 0.165); s.rotation.x = Math.PI / 2; g.add(s);
  } else {                                       // Schneeburg aus geschichteten Schneebällen
    [[5, 0.05, 0.058], [4, 0.14, 0.055], [3, 0.225, 0.052], [2, 0.3, 0.045]].forEach(([n, y, r]) => {
      for (let i = 0; i < n; i++) netz(kugelGeo(r * zw(0.95, 1.08), 28), m.schnee, (i - (n - 1) / 2) * 0.1, y, 0.17 + zw(-0.008, 0.008), g).rotation.set(zw(0, 6), zw(0, 6), 0);
    });
    for (const [x, y] of [[-0.05, 0.095], [0.05, 0.095], [0, 0.18], [-0.1, 0.1], [0.1, 0.1]]) netz(kugelGeo(0.05, 24), m.schnee, x, y, 0.155, g);
  }
  return g;
}

/* ----------------------------------------------------------- Helferlein --- */
// Pfeil, zeigt nach -z (wie die Blickrichtung)
export function pfeil() {
  const f = new T.Shape();
  [[0, 1], [0.62, 0.3], [0.26, 0.3], [0.26, -0.8], [-0.26, -0.8], [-0.26, 0.3], [-0.62, 0.3]].forEach((p, i) => (i ? f.lineTo(...p) : f.moveTo(...p)));
  const g = platte(f, 0.16, 0.07); g.translate(0, 0, -0.08); g.rotateX(-Math.PI / 2);
  const o = new T.Group(); netz(g, lack({ color: 0xffb81c, emissive: 0xff8a00, emissiveIntensity: 0.35 }), 0, 0, 0, o);
  return o;
}
export function wuerfel() { const g = new T.Group(); netz(new T.BoxGeometry(1, 1, 1), std({ color: 0xffffff }), 0, 0, 0, g); return g; }

/* --------------------------------------------------------- Übungszimmer ---- */
// Quader als [xMitte, yUnten, zMitte, Breite, Höhe, Tiefe, Farbe]
const Z = { b: 5, t: 4.4, h: 2.5 };
export const ZIMMER = {
  masse: Z,
  // bodentiefe Scheibe in der rechten Wand, Rollladen unten: spiegelt
  fenster: { x: Z.b / 2, z0: -0.75, z1: 0.65, h: 2.1 },
  boxen: [
    [0, -0.1, 0, Z.b, 0.1, Z.t, 'boden'], [0, Z.h, 0, Z.b, 0.1, Z.t, 0xf4f1ea],
    [0, 0, -Z.t / 2 - 0.05, Z.b, Z.h, 0.1, 0xd5e0e2], [0, 0, Z.t / 2 + 0.05, Z.b, Z.h, 0.1, 0xd5e0e2],
    [-Z.b / 2 - 0.05, 0, 0, 0.1, Z.h, Z.t, 0xeee4d0], [Z.b / 2 + 0.05, 0, 0, 0.1, Z.h, Z.t, 0xeee4d0],
    [1.5, 0.66, -1.3, 1.3, 0.06, 0.8, 'holz'],                         // Tisch
    [0.95, 0, -1.6, 0.07, 0.66, 0.07, 'holz'], [2.05, 0, -1.6, 0.07, 0.66, 0.07, 'holz'],
    [0.95, 0, -1.0, 0.07, 0.66, 0.07, 'holz'], [2.05, 0, -1.0, 0.07, 0.66, 0.07, 'holz'],
    [-1.95, 0, 0.3, 0.85, 0.42, 1.8, 0x7d8f9c], [-2.27, 0.42, 0.3, 0.2, 0.4, 1.8, 0x6d7f8c],   // Sofa
    [-1.4, 0, -1.98, 1.1, 1.1, 0.36, 0xf5f3ee],                        // Regal
    [0.6, 0, 1.75, 0.45, 0.42, 0.45, 0x4f8f78], [2.1, 0, 1.2, 0.6, 0.5, 0.9, 0x6f7fb8],
    // Kleinkram
    [-1.75, 1.1, -1.98, 0.12, 0.26, 0.2, 0xb0413e], [-1.6, 1.1, -1.98, 0.08, 0.22, 0.2, 0x3e6fb0], [-1.1, 1.1, -1.95, 0.18, 0.16, 0.18, 0xe0b040],
    [1.95, 0.72, -1.55, 0.22, 0.14, 0.16, 0x9a6fb0], [1.05, 0.72, -1.6, 0.1, 0.2, 0.1, 0x4f9f8f],
    [-1.85, 0.42, 0.95, 0.4, 0.14, 0.36, 0xd8c8a8], [-0.55, 0, -2.0, 0.24, 0.3, 0.24, 0xc87848],
    [-1.2, 0, 1.8, 0.3, 0.2, 0.22, 0xd05050], [-1.6, 0, 1.95, 0.22, 0.34, 0.22, 0x50a060], [-0.75, 0, 1.95, 0.14, 0.1, 0.2, 0xe8c040],
    [-2.2, 0, -1.2, 0.3, 0.55, 0.3, 0xa08868], [2.25, 0, 0.55, 0.16, 0.24, 0.16, 0x4060a0],
  ],
};
export const ZIMMER_QUADER = ZIMMER.boxen.map(([x, y, z, w, h, d]) => ({
  min: [x - w / 2, y, z - d / 2], max: [x + w / 2, y + h, z + d / 2],
}));
export function zimmer() {
  const m = materialien(), g = new T.Group();
  const dielen = std({ map: holzTextur('#c9a171', '#7d5128', [3, 3]), roughness: 0.55 });
  ZIMMER.boxen.forEach(([x, y, z, w, h, d, f], i) => {
    const n = netz(i < 6 ? new T.BoxGeometry(w, h, d) : kiste(w, h, d, Math.min(0.05, w / 4, h / 4, d / 4)),
      f === 'boden' ? dielen : f === 'holz' ? m.holzHell : std({ color: f, roughness: 0.9 }), x, y + h / 2, z, g);
    if (i < 6) n.castShadow = false;
  });
  const F = ZIMMER.fenster;
  netz(new T.PlaneGeometry(F.z1 - F.z0, F.h), std({ color: 0x1a2026, metalness: 0.9, roughness: 0.06 }), F.x - 0.004, F.h / 2, (F.z0 + F.z1) / 2, g).rotation.y = -Math.PI / 2;
  return g;
}
// markierte Scheibe beim Scannen
export function scheibe() {
  const g = new T.Group();
  const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: 0x59b8ff, transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false }));
  g.add(m); return g;
}
export { materialien };
