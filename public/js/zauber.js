// Weihnachtszauber – ein AR-Suchspiel für Kinder.
//
// Erst das Zimmer scannen (js/zauberraum.js baut daraus eine 3D-Karte), dann
// eine Kette von Rätseln lösen:
//   ueben    Tutorial (nur beim ersten Mal): greifen, tragen, Tasche, ablegen, suchen
//   wort     Buchstaben finden und am Pult zum Weihnachtswort ordnen
//   schmuck  Baumschmuck finden und auf den passenden Umriss am Baum hängen
//   schatten wirres Ding drehen, bis sein Schatten ein Stern ist
//   spitze   den Stern auf die Baumspitze tragen
//   geschenk Schleife festhalten und das Handy drehen – Überraschung!
//   ende
//
// Zwei Welten, eine Logik: im echten Zimmer liefert WebXR (Chrome auf Android,
// ARCore) Kamera, Flächen und Tiefe; im Übungszimmer rechnet das Spiel sie
// selbst aus. Kamerabilder verlassen das Gerät nie.

import { V3, M4, Q } from './gl3d.js';
import * as Mod from './zaubermodelle.js';
import { Grafik } from './zaubergrafik.js';
import { Raumkarte, strahlBox } from './zauberraum.js';
import { Sfx } from './sfx.js';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* egal */ } };

const GREIFWEITE = 1.9;         // so nah muss man heran (Meter)
const OBEN = [0, 1, 0];

// Wort, Bild, Rätsel. Höchstens sechs Buchstaben, sonst wird das Pult zu breit.
export const WORTE = {
  leicht: [
    ['REH', '🦌', 'Es lebt im Winterwald und hat braunes Fell.'],
    ['EIS', '🧊', 'Es ist ganz kalt, und man kann darauf rutschen.'],
    ['TEE', '🍵', 'Er ist heiß und wärmt dich nach dem Schlittenfahren.'],
  ],
  mittel: [
    ['STERN', '⭐', 'Er leuchtet nachts am Himmel und oben auf dem Baum.'],
    ['ENGEL', '👼', 'Er hat Flügel und singt an Weihnachten.'],
    ['KERZE', '🕯️', 'Sie leuchtet, und am Adventskranz stehen vier davon.'],
    ['KEKS', '🍪', 'Er kommt knusprig aus dem Ofen und duftet nach Zimt.'],
  ],
  schwer: [
    ['SCHNEE', '❄️', 'Er fällt leise vom Himmel und macht alles weiß.'],
    ['WINTER', '☃️', 'So heißt die kälteste Jahreszeit.'],
    ['GLOCKE', '🔔', 'Sie macht Bim Bam.'],
    ['KRIPPE', '👶', 'Darin liegt das Christkind im Stall.'],
  ],
};
const SCHMUCKZAHL = { leicht: 3, mittel: 4, schwer: 5 };

export const game = {
  phase: 'start',               // start scan ueben wort schmuck schatten spitze geschenk ende
  diff: WORTE[lsGet('zauber_diff')] ? lsGet('zauber_diff') : 'leicht',
  sim: false, t: 0, phaseT: 0, scanT: 0,
  wort: null, plaetze: [], haken: [], dinge: [], kulissen: [],
  baum: null, pult: null, buehne: null, paket: null,
  gehalten: null, tipp: null, karteAn: false, funken: [], pausiert: false,
};
let raum = new Raumkarte();
let kam = null;                 // aktuelle Kamera (Raumkoordinaten)
let R, netzT = 0;
const zeiger = new Map();       // pointerId -> {x, y}

/* ------------------------------------------------------------ Mathe -------- */
const verschiebe = (x, y, z) => { const m = M4.ident(); m[12] = x; m[13] = y; m[14] = z; return m; };
const skaliere = (x, y = x, z = x) => { const m = M4.ident(); m[0] = x; m[5] = y; m[10] = z; return m; };
const lage = (p, q, s = 1) => M4.model(p, Q.axes(q), s);
const gier = (a) => Q.axis(OBEN, a);
const kette = (...ms) => ms.reduce(M4.mul);
const abstand = (a, b) => V3.len(V3.sub(a, b));
const zu = (von, nach) => Math.atan2(nach[0] - von[0], nach[2] - von[2]);
// Punkt aus dem System eines gedrehten Dings in den Raum
const lokal = (pos, yaw, p) => V3.add(pos, Q.rot(gier(yaw), p));

// Inverse einer starren Bewegung
function starrInv(m) {
  const o = M4.ident();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 4 + j] = m[j * 4 + i];
  for (let i = 0; i < 3; i++) o[12 + i] = -(o[i] * m[12] + o[4 + i] * m[13] + o[8 + i] * m[14]);
  return o;
}
function qVon(m) {
  const t = m[0] + m[5] + m[10];
  if (t > 0) {
    const s = Math.sqrt(t + 1) * 2;
    return Q.norm([s / 4, (m[6] - m[9]) / s, (m[8] - m[2]) / s, (m[1] - m[4]) / s]);
  }
  if (m[0] > m[5] && m[0] > m[10]) {
    const s = Math.sqrt(1 + m[0] - m[5] - m[10]) * 2;
    return Q.norm([(m[6] - m[9]) / s, s / 4, (m[4] + m[1]) / s, (m[8] + m[2]) / s]);
  }
  if (m[5] > m[10]) {
    const s = Math.sqrt(1 + m[5] - m[0] - m[10]) * 2;
    return Q.norm([(m[8] - m[2]) / s, (m[4] + m[1]) / s, s / 4, (m[9] + m[6]) / s]);
  }
  const s = Math.sqrt(1 + m[10] - m[0] - m[5]) * 2;
  return Q.norm([(m[1] - m[4]) / s, (m[8] + m[2]) / s, (m[9] + m[6]) / s, s / 4]);
}
function mische(a, b, f) {                         // kurze Drehung a -> b
  const s = a.reduce((x, v, i) => x + v * b[i], 0) < 0 ? -1 : 1;
  return Q.norm(a.map((v, i) => v * (1 - f) + b[i] * s * f));
}

/* ------------------------------------------------------------ Kamera ------- */
// m: Kamera->Raum, P: Projektion
export function setzeKamera(m, P) {
  const alt = kam;
  kam = {
    m, P, pos: [m[12], m[13], m[14]], q: qVon(m),
    r: [m[0], m[1], m[2]], u: [m[4], m[5], m[6]], b: [m[8], m[9], m[10]],
    VP: M4.mul(P, starrInv(m)), roll: 0, winkel: alt ? Math.acos(clamp(m[8] * alt.b[0] + m[9] * alt.b[1] + m[10] * alt.b[2], -1, 1)) : 0,
  };
  // Drehung des Handys um die Blickachse seit dem letzten Bild
  if (alt) {
    const d = Math.asin(clamp(V3.dot(V3.cross(alt.r, kam.r), kam.b), -1, 1));
    if (Math.abs(d) < 0.5) kam.roll = d;           // größerer Sprung = Bildschirm gedreht
  }
}
const flaeche = () => $('stage').getBoundingClientRect();
// Strahl durch einen Bildschirmpunkt; Länge 1 entlang der Blickachse
function strahl(x, y) {
  const f = flaeche(), P = kam.P;
  const c = [((x / f.width) * 2 - 1 + P[8]) / P[0], (1 - (y / f.height) * 2 + P[9]) / P[5], -1];
  return [0, 1, 2].map((i) => kam.r[i] * c[0] + kam.u[i] * c[1] + kam.b[i] * c[2]);
}
export function bildpunkt(p) {
  const f = flaeche(), v = kam.VP;
  const g = (i) => v[i] * p[0] + v[4 + i] * p[1] + v[8 + i] * p[2] + v[12 + i];
  const w = g(3);
  return { x: (g(0) / w * 0.5 + 0.5) * f.width, y: (0.5 - g(1) / w * 0.5) * f.height, vorn: w > 0 };
}
// Abstand eines Punkts vom Strahl und Weg bis dorthin
function strahlNaehe(d, p) {
  const n = V3.norm(d), v = V3.sub(p, kam.pos), t = V3.dot(v, n);
  return { quer: V3.len(V3.sub(v, V3.mul(n, t))), t };
}

/* ------------------------------------------------------- Ton & Texte ------- */
const ton = (n) => { try { Sfx.play(n); } catch { /* egal */ } };
function sprich(text) {
  if (!Sfx.on || !window.speechSynthesis) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/\p{Extended_Pictographic}|\uFE0F/gu, ''));
    u.lang = 'de-DE'; u.rate = 0.95;
    speechSynthesis.speak(u);
  } catch { /* egal */ }
}
let tippT = 0;
function meldung(text, laut = false) {
  $('z-meldung').textContent = text;
  $('z-meldung').classList.remove('hidden');
  tippT = 3.2;
  if (laut) sprich(text);
}
function aufgabe(text, vorlesen = text) {
  $('z-aufgabe').textContent = text;
  if (vorlesen) sprich(vorlesen);
}
function jingle() {
  if (!Sfx.on || !Sfx.ctx || Sfx.ctx.state === 'suspended') return;
  const E = 659, C = 523, D = 587, G = 784;
  let t = Sfx.ctx.currentTime + 0.5;
  for (const [f, l] of [[E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 3]]) {
    Sfx._tone(t, f, 0.3 * l, 'triangle', 0.2); Sfx._tone(t, f * 2, 0.18, 'sine', 0.07);
    t += 0.24 * l;
  }
}

/* --------------------------------------------------------------- Scan ------- */
function startScan() {
  raum = new Raumkarte();
  R.setKarte([]);
  Object.assign(game, { phase: 'scan', scanT: 0, phaseT: 0, dinge: [], kulissen: [], plaetze: [],
    haken: [], uebung: null, baum: null, pult: null, buehne: null, paket: null, gehalten: null, tipp: null,
    karteAn: false, funken: [] });
  scanText = ''; marke = null; $('z-fenster').classList.remove('an');
  aufgabe('📷 Geh langsam durchs Zimmer und zeig mir Boden, Möbel und Wände!');
  hud();
}
function werteScan() {
  raum.auswerten(kam ? kam.pos[1] : undefined);
  R.setKarte(raum.liste);
  const f = raum.fortschritt(game.scanT);
  $('z-balken').style.width = Math.round(f.anteil * 100) + '%';
  $('z-boden').classList.toggle('ok', raum.zahl.boden >= 60);
  $('z-moebel').classList.toggle('ok', raum.zahl.oben >= 15);
  $('z-waende').classList.toggle('ok', raum.zahl.wand >= 60);
  $('z-fertig').disabled = !f.bereit;
  return f;
}

// Fenster oder Spiegel von Hand markieren: links und rechts auf den Rahmen tippen
let marke = null;               // { p: [Punkte], tipp: {x, y} }
function markiere(an) {
  marke = an ? { p: [], tipp: null } : null;
  $('z-fenster').classList.toggle('an', an);
  if (an) { scanText = 'marke'; aufgabe('🪟 Tipp auf den linken Rand vom Fenster oder Spiegel – auf den Rahmen!'); }
  else scanText = '';
}
// tiefe(x, y): gemessene Weite entlang der Blickachse oder null
function markeSetzen(tiefe) {
  if (!marke || !marke.tipp) return;
  const { x, y } = marke.tipp; marke.tipp = null;
  const z = tiefe(x, y);
  if (!(z > 0.2 && z < 6)) { meldung('Das konnte ich nicht messen. Geh etwas näher ran und tipp noch mal.', true); return; }
  marke.p.push(V3.add(kam.pos, V3.mul(strahl(x, y), z)));
  ton('pick');
  if (marke.p.length === 1) { aufgabe('🪟 Und jetzt auf den rechten Rand!'); return; }
  const [a, b] = marke.p;
  if (Math.hypot(a[0] - b[0], a[2] - b[2]) < 0.15) { marke.p.pop(); meldung('Die Punkte sind zu nah beieinander.', true); return; }
  raum.fenster.push({ a, b });
  markiere(false); werteScan(); ton('buy');
  meldung('Alles klar, hinter der Scheibe verstecke ich nichts!', true);
}
// Etwas Unerreichbares dorthin holen, wo das Kind schon war
function umziehen() {
  const d = game.tipp && game.tipp.ding;
  if (!d || d.zustand === 'gehalten') return;
  funkeln(d.pos, 10);
  d.pos = raum.ersatz(kam.pos, [game.baum.pos, game.pult.pos, ...game.dinge.filter((e) => e !== d).map((e) => e.pos)]);
  d.zustand = 'versteckt'; d.art2 = 'wand'; d.dreh ||= 0;
  // eine leere Kiste oder Schneewand am alten Platz darf stehen bleiben
  game.tipp = { pos: d.pos, ding: d, t: 8 };
  funkeln(d.pos, 20); ton('gold');
  meldung('Schwupps! Jetzt schwebt es, wo du drankommst.', true);
}

// Sagt beim Scannen immer genau das an, was noch fehlt
let scanText = '';
function scanHilfe() {
  if (marke) return;
  const f = raum.fortschritt(game.scanT), z = raum.zahl;
  const t = game.scanT < 3 ? null
    : f.anteil >= 0.95 ? '✅ Prima, ich kenne dein Zimmer! Tipp auf „Los geht’s“.'
      : z.boden < 60 ? '👇 Halt das Handy schräg nach unten und zeig mir den Boden!'
        : raum.sektoren.size < 9 ? '🔄 Dreh dich langsam einmal ganz herum!'
          : z.oben < 15 ? '🪑 Zeig mir auch Tisch, Sofa oder Bett von oben!'
            : '🧱 Noch ein bisschen: Zeig mir die Wände!';
  if (t && t !== scanText) { scanText = t; aufgabe(t); }
}

/* ------------------------------------------------------- Rätselkette ------- */
let nr = 0;
function ding(art, modell, pos, extra = {}) {
  const d = { id: ++nr, art, modell, pos: [...pos], q: gier(0), v: 0, zustand: 'versteckt',
    gefunden: false, ...extra };
  game.dinge.push(d);
  return d;
}
const mischeListe = (a) => {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
// Dinge an frische Verstecke setzen; die ersten am Boden bekommen eine
// Kulisse: Kiste (nur von oben zu sehen) und Schneewand (nur von hinten).
function verstecke(dinge, meiden, mitKulissen) {
  const orte = raum.verstecke(dinge.length, kam.pos, meiden);
  const arten = mitKulissen ? ['kiste', 'wand'] : [];
  game.kulissen = [];
  dinge.forEach((d, i) => {
    const o = orte[i];
    d.pos = [...o.pos];
    if (o.art !== 'wand') d.pos[1] += Mod.BUCHSTABE_H + 0.01;
    d.art2 = o.art; d.dreh = Math.random() * 6;
    if (o.art === 'boden' && arten.length) {
      game.kulissen.push({ art: arten.shift(), pos: [...o.pos], yaw: zu(o.pos, kam.pos) });
      d.kulisse = true;
    }
  });
}

export function startSpiel(wort) {
  raum.auswerten(kam.pos[1]);
  const start = kam.pos;
  game.wort = wort || WORTE[game.diff][Math.floor(Math.random() * WORTE[game.diff].length)];
  game.dinge = []; game.haken = []; game.uebung = null; game.paket = null; game.buehne = null; game.gehalten = null; game.funken = [];
  const bp = raum.stellplatz(start, 1.7, 0.5);
  game.baum = { pos: bp, yaw: zu(bp, start), licht: false, stern: false };
  const pp = raum.stellplatz(start, 1.4, 0.4, [bp], 1.15);
  const n = game.wort[0].length;
  game.pult = { pos: pp, yaw: zu(pp, start), n };
  game.plaetze = [...game.wort[0]].map((ch, i) => ({
    ch, ding: null,
    pos: lokal(pp, game.pult.yaw, [(i - (n - 1) / 2) * Mod.PLATZ_B, Mod.PULT_H + 0.012 + Mod.BUCHSTABE_H, 0.01]),
  }));
  const zeichen = [...game.wort[0]];
  if (game.diff === 'schwer') zeichen.push(...mischeListe([...'ABDFLMOU']).filter((c) => !zeichen.includes(c)).slice(0, 2));
  const dinge = mischeListe(zeichen).map((ch, i) => {
    const name = 'b' + ch + i % 6;
    if (!R.vorlagen[name]) R.vorlage(name, Mod.buchstabe(ch, i));
    return ding('buchstabe', name, [0, 0, 0], { ch });
  });
  verstecke(dinge, [bp, pp], true);
  phase('wort');
  if (ar) ar.ankern();
  return game;
}

/* ----------------------------------------------------------- Tutorial ------ */
// Mitmach-Übung direkt im Zimmer. Das eigentliche Rätsel wartet so lange.
const SCHRITTE = [
  ['👆 Leg den Finger auf die rote Kugel und lass ihn drauf!', 'Leg den Finger auf die rote Kugel und lass ihn drauf!'],
  ['🚶 Super! Halt sie fest und geh ein Stück mit dem Handy.', 'Super! Halt sie fest und geh ein Stück mit dem Handy.'],
  ['🎒 Zieh die Kugel nach unten in die Tasche und lass los.', 'Zieh die Kugel nach unten in die Tasche und lass los.'],
  ['🎄 Zieh sie aus der Tasche und halte sie am Baum auf den leuchtenden Umriss.', 'Zieh die Kugel wieder aus der Tasche und halte sie am Baum auf den leuchtenden Umriss. Dann lass los.'],
  ['🌡️ Versteckte Dinge leuchten. Such die Glocke: Das Thermometer sagt dir, ob es wärmer wird!', 'Jetzt suchen wir! Versteckte Dinge leuchten. Das Thermometer sagt dir, ob es kälter oder wärmer wird. Finde die Glocke!'],
];
export function startUeben() {
  const b = game.baum, h = 0.55, w = b.yaw, r = Mod.baumRadius(h) + 0.075;
  game.uebung = { schritt: 0, weg: 0, ort: null, warte: { dinge: game.dinge, kulissen: game.kulissen } };
  game.kulissen = [];
  // Kugel schwebt gut erreichbar vor dem Kind, aber nicht in einer Wand
  const vorn = V3.norm([-kam.b[0], 0, -kam.b[2]]);
  let p = V3.add(kam.pos, [vorn[0] * 0.9, -0.2, vorn[2] * 0.9]);
  const t = raum.verdeckt(kam.pos, p, 0.35, -0.1);
  if (t !== null) p = V3.add(kam.pos, [vorn[0] * (t - 0.12), -0.1, vorn[2] * (t - 0.12)]);
  game.dinge = [];
  ding('schmuck', 'kugel', p, { ch: 'kugel', art2: 'wand', dreh: 0 });
  game.haken = [{ art: 'kugel', yaw: w, ding: null, pos: V3.add(b.pos, [Math.sin(w) * r, h, Math.cos(w) * r]) }];
  phase('ueben');
}
function uebeSchritt(n) {
  const u = game.uebung;
  u.schritt = n;
  if (n === 4) {
    const g = ding('schmuck', 'glocke', [0, 0, 0], { ch: 'glocke' });
    verstecke([g], [game.baum.pos, game.pult.pos, kam.pos], false);
  }
  if (n) { ton('buy'); try { navigator.vibrate?.(40); } catch { /* egal */ } }
  aufgabe(...SCHRITTE[n]); hud();
}
function uebe() {
  const u = game.uebung, d = game.dinge[0], halt = game.gehalten?.ding === d;
  if (u.schritt < 4 && game.haken[0].ding) { uebeSchritt(4); return; }     // auch ohne Umweg geschafft
  if (u.schritt === 0 && halt) uebeSchritt(1);
  else if (u.schritt === 1) {
    if (halt && u.ort) u.weg += Math.min(0.1, abstand(kam.pos, u.ort));
    if (u.weg > 0.5) uebeSchritt(2);
  }
  if (u.schritt > 0 && u.schritt < 3 && d.zustand === 'tasche') uebeSchritt(3);
  if (u.schritt === 4 && game.dinge[1].gefunden) {
    ton('fanfare'); funkeln(game.dinge[1].pos, 30);
    beendeUeben('Du kannst es! Jetzt geht das echte Spiel los.');
    return;
  }
  u.ort = [...kam.pos];
}
function beendeUeben(text) {
  const { warte } = game.uebung;
  Object.assign(game, { uebung: null, gehalten: null, dinge: warte.dinge, kulissen: warte.kulissen, haken: [] });
  lsSet('zauber_geuebt', '1');
  phase('wort');
  if (text) meldung(text);
}
// Hand-Symbol zeigt im Tutorial, wo der Finger hingehört
function zeigeHand() {
  const h = $('z-hand'), u = game.uebung, g = game.gehalten;
  let p = null, zug = false;
  if (u && u.schritt < 4) {
    const b = $('z-tasche').getBoundingClientRect(), f = flaeche(), tasche = { x: b.left - f.left + 70, y: b.top - f.top + 70, vorn: true };
    if (g) { if (u.schritt === 2) { p = tasche; zug = true; } else if (u.schritt === 3) p = bildpunkt(game.haken[0].pos); }
    else p = game.dinge[0].zustand === 'tasche' ? tasche : bildpunkt(game.dinge[0].pos);
  }
  const da = !!p && p.vorn;
  h.classList.toggle('hidden', !da);
  h.classList.toggle('zug', zug);
  if (da) h.style.transform = `translate(${p.x}px, ${p.y}px)`;
}

/* -------------------------------------------------------- Heiß & Kalt ------ */
const STUFEN = [[0.2, '❄️ Eiskalt'], [0.42, '🥶 Kalt'], [0.62, '🌤️ Lauwarm'], [0.82, '☀️ Warm'], [2, '🔥 Heiß!']];
// 0 = weit weg, 1 = direkt davor. Auch die Blickrichtung zählt ein wenig:
// Beim Umdrehen merkt man so, wohin es geht.
export function waerme() {
  let best = Infinity;
  for (const d of game.dinge) {
    if (d.zustand !== 'versteckt' && d.zustand !== 'liegt') continue;
    const v = V3.sub(d.pos, kam.pos), l = V3.len(v) || 1;
    best = Math.min(best, l + 0.8 * Math.acos(clamp(-V3.dot(v, kam.b) / l, -1, 1)) / Math.PI);
  }
  return best === Infinity ? null : clamp(1 - (best - 0.8) / 2.8, 0, 1);
}
let waermeWert = 0, waermeStufe = -1;
function zeigeWaerme(dt) {
  const suchen = game.phase === 'wort' || game.phase === 'schmuck' || (game.phase === 'ueben' && game.uebung.schritt === 4);
  const w = suchen && !game.gehalten ? waerme() : null, e = $('z-thermo');
  e.classList.toggle('hidden', w === null);
  if (w === null) { waermeStufe = -1; return; }
  waermeWert = waermeStufe < 0 ? w : waermeWert + (w - waermeWert) * (1 - Math.exp(-dt * 5));
  $('z-nadel').style.left = Math.round(waermeWert * 100) + '%';
  let s = STUFEN.findIndex(([g]) => waermeWert < g);
  // nicht an der Grenze flackern
  if (waermeStufe >= 0 && Math.abs(s - waermeStufe) === 1 && Math.abs(waermeWert - STUFEN[Math.min(s, waermeStufe)][0]) < 0.02) s = waermeStufe;
  if (s === waermeStufe) return;
  if (waermeStufe >= 0 && s > waermeStufe) {
    ton(s === 4 ? 'gold' : 'pick');
    try { navigator.vibrate?.(s === 4 ? [40, 40, 90] : 25); } catch { /* egal */ }
  }
  waermeStufe = s;
  $('z-warm').textContent = STUFEN[s][1];
  e.classList.toggle('heiss', s === 4);
}

function startSchmuck() {
  const alle = [...Mod.SCHMUCK_NAMEN], n = SCHMUCKZAHL[game.diff];
  const arten = mischeListe(alle).slice(0, n), b = game.baum;
  // Umrisse rings um den Baum: "leicht" nur vorn, sonst muss man herumgehen
  const bogen = game.diff === 'leicht' ? 1.7 : Math.PI * 2 * (n - 1) / n;
  game.haken = mischeListe([...arten]).map((art, i) => {
    const h = [0.42, 0.72, 0.36, 0.66, 0.5][i], w = b.yaw + (n > 1 ? (i / (n - 1) - 0.5) * bogen + (game.diff === 'leicht' ? 0 : 0.6) : 0);
    const r = Mod.baumRadius(h) + 0.075;
    return { art, yaw: w, ding: null, pos: V3.add(b.pos, [Math.sin(w) * r, h, Math.cos(w) * r]) };
  });
  const dinge = arten.map((art) => ding('schmuck', art, [0, 0, 0], { ch: art }));
  verstecke(dinge, [b.pos, game.pult.pos], false);
}
function startSchatten() {
  const p = game.pult;
  game.buehne = { pos: p.pos, yaw: p.yaw, a: 1.1 + Math.random() * 0.8, k: 0.9, fertig: false,
    ding: lokal(p.pos, p.yaw, [0, 0.8, 0.2]), wand: lokal(p.pos, p.yaw, [0, 1.32, -0.06]) };
}

const AUFGABEN = {
  ueben: () => SCHRITTE[0],
  wort: () => [`🔍 ${game.wort[2]}`, `Finde die Buchstaben und lege das Wort auf das Pult. ${game.wort[2]}`],
  schmuck: () => ['🎄 Such den Baumschmuck und häng ihn an seinen Umriss am Baum!'],
  schatten: () => ['🔦 Dreh das bunte Ding, bis sein Schatten ein Stern ist!'],
  spitze: () => ['⭐ Trag den Stern auf die Spitze vom Baum!'],
  geschenk: () => ['🎁 Halt die Schleife fest und dreh das Handy wie ein Lenkrad!'],
  ende: () => ['🎅 Frohe Weihnachten!', ''],
};
function phase(p) {
  $('z-umzug').classList.add('hidden');
  game.phase = p; game.phaseT = 0; game.tipp = null;
  aufgabe(...AUFGABEN[p]());
  hud();
}
function geschafft(wo) {
  ton('fanfare'); funkeln(wo, 40);
}

export function pruefe() {
  if (game.phase === 'wort') {
    if (!game.plaetze.every((s) => s.ding)) return;
    const falsch = game.plaetze.filter((s) => s.ding.ch !== s.ch);
    if (falsch.length) {                            // nur bei "schwer" möglich
      meldung('Fast! Diese Buchstaben gehören woanders hin.', true); ton('hurt');
      for (const s of falsch) abwerfen(s);
      return;
    }
    geschafft(V3.add(game.pult.pos, [0, 0.9, 0]));
    meldung(`${game.wort[1]} ${game.wort[0]}! Super gemacht!`);
    game.dinge = []; game.kulissen = []; game.plaetze = [];
    startSchmuck(); phase('schmuck');
  } else if (game.phase === 'schmuck') {
    if (!game.haken.every((h) => h.ding)) return;
    game.baum.licht = true;
    geschafft(V3.add(game.baum.pos, [0, 0.8, 0]));
    meldung('Der Baum leuchtet! Aber oben fehlt noch etwas …');
    startSchatten(); phase('schatten');
  } else if (game.phase === 'spitze') {
    const b = game.baum;
    b.stern = true; geschafft(V3.add(b.pos, [0, Mod.BAUM_H, 0]));
    const w = zu(b.pos, kam.pos);
    const p = V3.add(b.pos, [Math.sin(w) * 0.78, 0, Math.cos(w) * 0.78]);
    const arten = Object.keys(Mod.GABEN);
    // zuerst Überraschungen, die noch in der Sammlung fehlen
    const neu = arten.filter((a) => !sammlung().includes(a));
    const wahl = neu.length ? neu : arten;
    game.paket = { pos: p, yaw: w, dreh: 0, offen: 0, auf: false, gabe: wahl[Math.floor(Math.random() * wahl.length)] };
    meldung('Oh! Unter dem Baum liegt ein Geschenk!');
    phase('geschenk');
  }
}
export const sammlung = () => (lsGet('zauber_sammlung') || '').split(',').filter((a) => a in Mod.GABEN);

function oeffnen() {
  const g = game.paket;
  g.auf = true; game.gehalten = null;
  lsSet('zauber_geschenke', String((parseInt(lsGet('zauber_geschenke'), 10) || 0) + 1));
  lsSet('zauber_sammlung', [...new Set([...sammlung(), g.gabe])].join(','));
  geschafft(V3.add(g.pos, [0, 0.4, 0])); jingle();
  const G = Mod.GABEN[g.gabe];
  phase('ende');
  $('z-gabe').textContent = `${G.emoji} Im Geschenk war ${G.name}!`;
  sprich(`Frohe Weihnachten! Im Geschenk war ${G.name}!`);
  zeigeSammlung();
}
function zeigeSammlung() {
  const s = sammlung();
  const text = Object.entries(Mod.GABEN).map(([k, g]) => (s.includes(k) ? g.emoji : '❔')).join(' ');
  for (const e of document.querySelectorAll('.z-sammlung')) e.textContent = text;
}

function funkeln(p, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.3, s = 0.3 + Math.random() * 0.9;
    game.funken.push({ p: [...p], v: [Math.cos(a) * s, 0.8 + Math.random() * 1.4, Math.sin(a) * s],
      t: 1.2 + Math.random(), c: [[1, 0.8, 0.2], [0.9, 0.2, 0.2], [0.3, 0.8, 0.4], [1, 1, 1]][i % 4] });
  }
}

/* ------------------------------------------------- Greifen und Ablegen ----- */
const TREFFER = 0.13;
// Steht eine Kulisse zwischen Kamera und Ding?
function versperrt(d) {
  for (const k of game.kulissen) {
    const inv = (p) => Q.rot(gier(-k.yaw), V3.sub(p, k.pos));
    const o = inv(kam.pos), z = V3.sub(inv(d.pos), o), l = V3.len(z), r = V3.norm(z);
    for (const [x, y, zz, w, h, t] of Mod.KULISSEN[k.art]) {
      const s = strahlBox(o, r, { min: [x - w / 2, y - h / 2, zz - t / 2], max: [x + w / 2, y + h / 2, zz + t / 2] });
      if (s && s.t < l) return true;
    }
  }
  return false;
}
const inHand = (d) => d.zustand === 'versteckt' || d.zustand === 'liegt' || (d.zustand === 'platz' && !d.fest);

function treffer(x, y) {
  const s = strahl(x, y);
  let best = null, bestQ = Infinity;
  const teste = (was, p, r) => {
    const n = strahlNaehe(s, p);
    // weit entfernte Dinge sind klein: Trefferkreis wächst mit
    if (n.t > 0 && n.quer < Math.max(r, n.t * 0.09) && n.quer < bestQ) { bestQ = n.quer; best = { ...was, t: n.t }; }
  };
  for (const d of game.dinge) if (inHand(d)) teste({ ding: d }, d.pos, TREFFER);
  if (game.phase === 'schatten' && !game.buehne.fertig) teste({ buehne: true }, game.buehne.ding, 0.25);
  if (game.phase === 'geschenk') teste({ schleife: true }, V3.add(game.paket.pos, [0, Mod.PAKET.h, 0]), 0.24);
  return best;
}
function greife(x, y, id) {
  if (game.gehalten || !kam) return false;
  const b = treffer(x, y);
  if (!b) return false;
  if (b.t > GREIFWEITE) { meldung('Zu weit weg – geh näher ran! 👣', true); return true; }
  if (b.ding && versperrt(b.ding)) { meldung('Da kommst du so nicht dran. Schau von oben oder von hinten!', true); return true; }
  if (b.ding) nimm(b.ding, id, b.t);
  else game.gehalten = { id, art: b.buehne ? 'buehne' : 'schleife', x, y, rollFinger: 0 };
  ton('pick');
  return true;
}
function nimm(d, id, weite) {
  if (d.platz) { d.platz.ding = null; d.platz = null; }
  if (!d.gefunden) { d.gefunden = true; ton('gold'); funkeln(d.pos, 10); }
  d.zustand = 'gehalten'; d.kulisse = false;
  const z = zeiger.get(id);
  // Weite entlang der Blickachse, passend zum Strahl
  const l = z ? V3.len(strahl(z.x, z.y)) : 1;
  game.gehalten = { id, art: 'ding', ding: d, d: clamp(weite / l, 0.25, 1.6), roll: 0 };
  hud();
}
// Ziel (Platz am Pult, Umriss am Baum, Spitze), über dem das Ding gerade ist.
// Es reicht, wenn es auf dem Bildschirm passt: Tiefe ist am Handy schwer zu schätzen.
function ziel(d) {
  let liste = [];
  if (d.art === 'buchstabe') liste = game.plaetze.filter((s) => !s.ding);
  else if (d.art === 'schmuck') liste = game.haken.filter((s) => !s.ding);
  else if (d.art === 'stern') liste = [{ spitze: true, pos: V3.add(game.baum.pos, [0, Mod.BAUM_H + 0.07, 0]) }];
  let best = null, bw = Infinity;
  const r = V3.sub(d.pos, kam.pos);
  for (const s of liste) {
    // Umrisse auf der Rückseite zählen nicht durch den Baum hindurch
    if (s.yaw !== undefined && V3.dot([Math.sin(s.yaw), 0, Math.cos(s.yaw)], V3.sub(kam.pos, s.pos)) < 0) continue;
    const n = strahlNaehe(r, s.pos);
    const w = Math.min(abstand(d.pos, s.pos), n.t > 0 && n.t < GREIFWEITE + 0.3 ? n.quer * 1.2 : Infinity);
    if (w < 0.13 && w < bw) { bw = w; best = s; }
  }
  return best;
}
function abwerfen(s) {
  const d = s.ding; s.ding = null; d.platz = null;
  d.zustand = 'liegt'; d.v = 0.6; d.fest = false;
  d.pos = V3.add(d.pos, Q.rot(gier(game.pult.yaw), [0, 0.05, 0.28]));
}
function lege(d, s) {
  if (s.spitze) {
    game.dinge = game.dinge.filter((e) => e !== d);
    pruefe(); return;
  }
  const passt = s.ch !== undefined ? s.ch === d.ch : s.art === d.ch;
  if (!passt && !(game.phase === 'wort' && game.diff === 'schwer')) {
    ton('hurt'); fallen(d);
    meldung(d.art === 'buchstabe' ? `Das ${d.ch} gehört woanders hin.` : 'Schau genau: Der Umriss sieht anders aus!', true);
    return;
  }
  Object.assign(d, { zustand: 'platz', platz: s, pos: [...s.pos],
    q: gier(s.yaw ?? game.pult.yaw), fest: passt && game.diff !== 'schwer' || d.art === 'schmuck' });
  s.ding = d; ton('buy'); funkeln(s.pos, 12);
  pruefe();
}
function fallen(d) {
  // nicht in einer Wand verschwinden lassen: davor ablegen
  const t = raum.verdeckt(kam.pos, d.pos, 0.35, 0);
  if (t !== null) {
    const r = V3.norm(V3.sub(d.pos, kam.pos));
    d.pos = V3.add(kam.pos, V3.mul(r, Math.max(0.3, t - 0.15)));
  }
  d.zustand = 'liegt'; d.v = 0;
}
function ueberTasche(x, y) {
  const b = $('z-tasche').getBoundingClientRect(), f = flaeche();
  return y + f.top > b.top - 12 && x + f.left > b.left && x + f.left < b.right;
}
function loslassen(x, y, abbruch = false) {
  const g = game.gehalten;
  game.gehalten = null;
  if (!g) return;
  if (g.art === 'ding') {
    const d = g.ding;
    if (!abbruch && d.art !== 'stern' && ueberTasche(x, y)) { d.zustand = 'tasche'; ton('gold'); }
    else {
      const s = abbruch ? null : ziel(d);
      if (s) lege(d, s); else { fallen(d); ton('dig'); }
    }
  }
  hud();
}

/* ------------------------------------------------------------- Eingabe ------ */
let zwei = null;                // Ausgangslage der Zwei-Finger-Geste
function zweiFinger() {
  const [a, b] = [...zeiger.values()];
  return { d: Math.hypot(b.x - a.x, b.y - a.y) || 1, w: Math.atan2(b.y - a.y, b.x - a.x) };
}
const ort = (e) => { const f = flaeche(); return { x: e.clientX - f.left, y: e.clientY - f.top }; };

function runter(e) {
  if (e.target.closest('button, a, #menu, #help, #z-ende, #z-scan')) return;
  e.preventDefault();
  zeiger.set(e.pointerId, ort(e));
  if (zeiger.size === 2) { zwei = zweiFinger(); return; }
  if (zeiger.size > 2 || game.phase === 'start') return;
  const { x, y } = zeiger.get(e.pointerId);
  if (game.phase === 'scan' && marke) { marke.tipp = { x, y }; return; }
  if (game.phase !== 'scan' && greife(x, y, e.pointerId)) return;
}
function bewegt(e) {
  const z = zeiger.get(e.pointerId);
  if (!z) return;
  const n = ort(e), dx = n.x - z.x, dy = n.y - z.y;
  z.x = n.x; z.y = n.y;
  const g = game.gehalten;
  if (zeiger.size === 2 && zwei) {
    const j = zweiFinger();
    let dw = j.w - zwei.w;
    dw = Math.atan2(Math.sin(dw), Math.cos(dw));
    if (g && g.art === 'ding') { g.roll -= dw; g.d = clamp(g.d * zwei.d / j.d, 0.25, 1.6); }
    if (g && g.art === 'schleife') drehe(-dw);
    zwei = j;
  } else if (g && g.art === 'buehne') {
    const b = game.buehne;
    b.a += dx * 0.009; b.k = clamp(b.k + dy * 0.009, -1.4, 1.4);
  } else if (!g && game.sim) {
    sim.yaw += dx * 0.004; sim.pitch = clamp(sim.pitch + dy * 0.004, -1.4, 1.3);
  }
}
function hoch(e) {
  const z = zeiger.get(e.pointerId);
  if (!z) return;
  zeiger.delete(e.pointerId);
  if (zeiger.size < 2) zwei = null;
  if (game.gehalten && game.gehalten.id === e.pointerId) loslassen(z.x, z.y, e.type === 'pointercancel');
}
// Schleife am Geschenk lösen
export function drehe(w) {
  const g = game.paket;
  if (!g || g.auf) return;
  const vorher = Math.floor(Math.abs(g.dreh) * 6);
  g.dreh += w;
  if (Math.floor(Math.abs(g.dreh) * 6) !== vorher) ton('clink');
  if (Math.abs(g.dreh) > 0.8) oeffnen();
}

/* ------------------------------------------------------------ Spieltakt ----- */
let glutT = 0;
const gesucht = () => game.dinge.filter((d) => d.zustand === 'versteckt' || d.zustand === 'liegt');
export function update(dt) {
  if (!kam) return;
  game.t += dt; game.phaseT += dt;
  zeigeWaerme(dt);
  if (tippT > 0 && (tippT -= dt) <= 0) $('z-meldung').classList.add('hidden');
  if (game.phase !== 'scan' && game.phase !== 'start') raum.begehe(kam.pos);
  if (game.phase === 'scan') {
    game.scanT += dt;
    raum.begehe(kam.pos); raum.blick(V3.mul(kam.b, -1));
    if ((netzT -= dt) <= 0) { const t = performance.now(); werteScan(); scanHilfe(); netzT = Math.max(0.3, (performance.now() - t) / 100); }
    return;
  }
  const g = game.gehalten;
  if (g && g.art === 'ding') {
    const z = zeiger.get(g.id), d = g.ding;
    if (z) {
      const p = V3.add(kam.pos, V3.mul(strahl(z.x, z.y), g.d));
      const f = 1 - Math.exp(-dt * 18);
      d.pos = d.pos.map((v, i) => v + (p[i] - v) * f);
    }
    // schaut den Spieler an und dreht sich mit dem Handy mit
    d.q = mische(d.q, Q.mul(kam.q, Q.axis([0, 0, 1], g.roll)), 1 - Math.exp(-dt * 10));
    g.ziel = ziel(d);
  } else if (g && g.art === 'schleife') drehe(kam.roll);

  for (const d of game.dinge) {
    if (d.zustand === 'versteckt') {
      d.q = gier((d.dreh += dt * 0.8));
    } else if (d.zustand === 'liegt') {
      const y = raum.stuetze([d.pos[0], d.pos[1] - Mod.BUCHSTABE_H, d.pos[2]]) + Mod.BUCHSTABE_H + 0.005;
      d.v -= 6 * dt; d.pos[1] += d.v * dt;
      if (d.pos[1] <= y) { d.pos[1] = y; d.v = Math.abs(d.v) > 0.7 ? -d.v * 0.35 : 0; }
      d.q = mische(d.q, gier(zu(d.pos, kam.pos)), 1 - Math.exp(-dt * 6));
    }
  }
  const b = game.buehne;
  if (game.phase === 'schatten' && b && !b.fertig) {
    // Der Stern ist symmetrisch: auch von genau hinten stimmt der Schatten
    const quer = Math.abs(Math.sin(b.a)), tol = game.diff === 'schwer' ? 0.13 : 0.2;
    b.naehe = Math.max(0, 1 - Math.hypot(quer, b.k) / 1.2);
    if (quer < tol && Math.abs(b.k) < tol) {
      b.fertig = true; game.gehalten = null;
      geschafft(b.ding);
      ding('stern', 'stern', b.ding, { zustand: 'versteckt', dreh: b.yaw });
      phase('spitze');
    }
  }
  // aufsteigende Fünkchen über allem, was noch gesucht wird
  if ((glutT -= dt) <= 0) {
    glutT = 0.12;
    const l = gesucht(), d = l[Math.floor(Math.random() * l.length)];
    if (d && game.funken.length < 160) {
      const z = () => (Math.random() - 0.5) * 0.16;
      game.funken.push({ p: V3.add(d.pos, [z(), z(), z()]), v: [z() * 0.5, 0.55, z() * 0.5], t: 0.9, c: [1, 0.8, 0.35], leicht: true });
    }
  }
  if (game.uebung) uebe();
  zeigeHand();
  const p = game.paket;
  if (p && p.auf) p.offen = Math.min(1, p.offen + dt / 1.6);
  for (const f of game.funken) {
    f.t -= dt; f.v[1] -= (f.leicht ? 0.3 : 2.6) * dt;
    for (let i = 0; i < 3; i++) f.p[i] += f.v[i] * dt;
  }
  game.funken = game.funken.filter((f) => f.t > 0);
  if (game.tipp && (game.tipp.t -= dt) <= 0) game.tipp = null;
  const weg = game.phase !== 'ueben' && game.tipp?.ding && ['versteckt', 'liegt'].includes(game.tipp.ding.zustand);
  $('z-umzug').classList.toggle('hidden', !weg);
}

/* ---------------------------------------------------------------- Tipp ------ */
export function tippZiel() {
  const sicht = (l) => [...l].sort((a, b) => abstand(a.pos, kam.pos) - abstand(b.pos, kam.pos))[0];
  const g = game.gehalten?.ding || game.dinge.find((d) => d.zustand === 'tasche');
  if (game.phase === 'wort' || game.phase === 'schmuck') {
    const offen = game.phase === 'wort' ? game.plaetze : game.haken;
    const passt = (d) => offen.find((s) => !s.ding && (s.ch ?? s.art) === d.ch);
    if (g && passt(g)) return { pos: passt(g).pos };
    const d = sicht(game.dinge.filter((e) => inHand(e) && passt(e)));
    if (d) return { pos: d.pos, ding: d };
    return { pos: game.phase === 'wort' ? V3.add(game.pult.pos, [0, 0.8, 0]) : V3.add(game.baum.pos, [0, 0.6, 0]) };
  }
  if (game.phase === 'ueben') {
    const u = game.uebung, d = game.dinge[u.schritt === 4 ? 1 : 0];
    return d.zustand === 'tasche' || d.zustand === 'gehalten' ? { pos: game.haken[0].pos } : { pos: d.pos, ding: d };
  }
  if (game.phase === 'schatten') return { pos: game.buehne.ding };
  if (game.phase === 'spitze') {
    const s = game.dinge.find((d) => d.art === 'stern');
    return s.zustand === 'gehalten' ? { pos: V3.add(game.baum.pos, [0, Mod.BAUM_H, 0]) } : { pos: s.pos, ding: s };
  }
  if (game.phase === 'geschenk') return { pos: V3.add(game.paket.pos, [0, 0.3, 0]) };
  return null;
}
function tipp() {
  const z = tippZiel();
  if (!z) return;
  game.tipp = { ...z, t: 8 };
  const text = {
    ueben: 'Folge dem Pfeil!',
    wort: `Das Wort ist ${game.wort[1]}. Folge dem Pfeil!`,
    schmuck: 'Folge dem Pfeil! Geh auch einmal um den Baum herum.',
    schatten: 'Wisch mit dem Finger über das bunte Ding: nach links, rechts, oben und unten.',
    spitze: 'Halt den Stern fest und geh damit zum Baum.',
    geschenk: 'Finger auf die Schleife und das ganze Handy drehen. Zwei Finger gehen auch!',
  }[game.phase];
  meldung(text); tippT = 6;
  sprich(game.phase === 'wort' ? `Das Wort ist ${game.wort[0].toLowerCase()}. Folge dem Pfeil!` : text);
}

/* ----------------------------------------------------------------- HUD ------ */
function hud() {
  const p = game.phase, spiel = !['start', 'scan', 'ende'].includes(p);
  $('z-scan').classList.toggle('hidden', p !== 'scan');
  $('z-ende').classList.toggle('hidden', p !== 'ende');
  $('z-aufgabe').classList.toggle('hidden', p === 'start');
  $('z-tipp').classList.toggle('hidden', !spiel);
  $('z-karte').classList.toggle('hidden', !spiel);
  const sammeln = p === 'wort' || p === 'schmuck' || p === 'ueben';
  $('z-ueberspringen').classList.toggle('hidden', p !== 'ueben');
  $('z-tasche').classList.toggle('hidden', !sammeln);
  $('z-stick').classList.toggle('hidden', !game.sim || p === 'start');
  if (!sammeln) return;
  // Fortschritt: gelegte Buchstaben bzw. aufgehängter Schmuck
  $('z-stand').textContent = p === 'wort'
    ? game.plaetze.map((s) => (s.ding ? s.ding.ch : '_')).join(' ')
      + (game.diff === 'leicht' ? '  ' + game.wort[1] : '')
    : p === 'ueben' ? `🎓 Übung ${game.uebung.schritt + 1} / ${SCHRITTE.length}`
    : `🎄 ${game.haken.filter((h) => h.ding).length} / ${game.haken.length}`;
  const t = $('z-inhalt');
  t.replaceChildren();
  for (const d of game.dinge.filter((e) => e.zustand === 'tasche')) {
    const b = document.createElement('span');
    b.className = 'z-chip';
    b.textContent = d.art === 'buchstabe' ? d.ch
      : { kugel: '🔴', stange: '🍭', glocke: '🔔', lebkuchen: '🍪', schneemann: '⛄' }[d.ch];
    // anfassen = herausholen: das Ding hängt sofort am Finger
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (game.gehalten || !kam) return;
      zeiger.set(e.pointerId, ort(e));
      const z = zeiger.get(e.pointerId);
      d.pos = V3.add(kam.pos, V3.mul(strahl(z.x, z.y), 0.6));
      nimm(d, e.pointerId, 0.6 * V3.len(strahl(z.x, z.y)));
    });
    t.append(b);
  }
}

/* ------------------------------------------------------------ Zeichnen ------ */
const FLACH = (r) => skaliere(r, 1, r);

// Weicher Kontaktschatten; auf Möbeln zusätzlich eine Fläche für den echten Schatten
function steht(p, r, dunkel = 1) {
  R.zeichne('fleck', kette(verschiebe(p[0], p[1] + 0.004, p[2]), FLACH(r * 2 * dunkel)));
  if (!game.sim && p[1] > raum.bodenY + 0.05) R.zeichne('ablage', kette(verschiebe(p[0], p[1] + 0.003, p[2]), FLACH(0.45)));
}
function zeichneDing(d) {
  if (d.zustand === 'tasche') return;
  const hand = d.zustand === 'gehalten';
  const markiert = game.tipp && game.tipp.ding === d;
  if (!hand && d.zustand !== 'platz' && d.art2 !== 'wand') steht([d.pos[0], raum.stuetze(d.pos), d.pos[2]], 0.085);
  const such = d.zustand === 'versteckt' || d.zustand === 'liegt';
  R.zeichne(d.modell, lage(d.pos, d.q, markiert ? 1.3 + Math.sin(game.t * 8) * 0.1 : such ? 1.2 : 1),
    { durch: hand || markiert, glut: such, glanz: hand ? 0.08 : markiert ? 0.4 + 0.2 * Math.sin(game.t * 8) : such ? 0.17 + 0.13 * Math.sin(game.t * 3.2) : 0 });
}
export function zeichne() {
  if (!kam || !R) return;
  R.start(kam, ar ? ar.korr : M4.ident(), { sim: game.sim, bodenY: raum.bodenY ?? kam.pos[1] - 1.3 });
  if (game.sim) R.zeichne('zimmer', M4.ident());
  if (game.phase === 'scan') {
    R.zeigeKarte();
    for (const f of raum.fenster) {
      const { n } = raum.scheibe(f), [a, b] = [f.a, f.b].map((p) => V3.add(p, [n[0] * 0.03, 0, n[1] * 0.03]));   // knapp vor dem Glas
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]), y = (raum.bodenY ?? Math.min(a[1], b[1])) + 1.05;
      R.zeichne('scheibe', kette(lage([(a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2], gier(Math.atan2(-(b[2] - a[2]), b[0] - a[0]))), skaliere(l, 2.1, 1)), { durch: true });
    }
  }
  if (game.phase === 'start' || game.phase === 'scan') { R.ende(); return; }
  const { baum: b, pult: p, buehne: s, paket: g, gehalten: h } = game;
  const zielNr = h && h.ziel, wB = lage(b.pos, gier(b.yaw));

  // Baum mit Umrissen, Lichtern und Stern
  steht(b.pos, 0.42);
  R.zeichne('baum', wB);
  for (const q of game.haken) {
    if (!q.ding) R.zeichne(q.art, lage(q.pos, gier(q.yaw), q === zielNr ? 1.2 : 1 + 0.03 * Math.sin(game.t * 3)), { umriss: q === zielNr ? 'ziel' : 'leer' });
  }
  const spitze = V3.add(b.pos, [0, Mod.BAUM_H + 0.07, 0]);
  if (b.licht) R.baumlicht(wB, game.t, b.stern ? spitze : null);
  if (b.stern) R.zeichne('stern', lage(spitze, gier(game.t * 0.7)));
  else if (game.phase === 'spitze') {
    R.zeichne('stern', lage(spitze, gier(zu(spitze, kam.pos)), zielNr ? 1.2 : 1 + 0.05 * Math.sin(game.t * 4)), { umriss: zielNr ? 'ziel' : 'leer' });
  }

  if (game.phase === 'wort' || game.phase === 'ueben') {
    steht(p.pos, 0.24);
    R.zeichne('pult' + p.n, lage(p.pos, gier(p.yaw)));
    for (const q of game.plaetze) {
      R.zeichne('platz', lage(V3.add(q.pos, [0, -Mod.BUCHSTABE_H - 0.009, 0]), gier(p.yaw)), q === zielNr ? { umriss: 'ziel' } : {});
    }
  }
  for (const k of game.kulissen) { steht(k.pos, 0.24); R.zeichne(k.art, lage(k.pos, gier(k.yaw))); }

  // Schattenbild: das Ding wird platt auf die Leinwand gedrückt
  if (s && game.phase === 'schatten') {
    const dreh = Q.mul(Q.axis([1, 0, 0], s.k), gier(s.a));
    const wand = lage(s.wand, gier(s.yaw));
    steht(s.pos, 0.25);
    R.zeichne('leinwand', wand);
    if (game.diff !== 'schwer') R.zeichne('sternflach', kette(wand, verschiebe(0, 0, 0.002)));
    R.zeichne('skulptur', kette(wand, verschiebe(0, 0, 0.005), skaliere(1, 1, 0.0001), lage([0, 0, 0], dreh)), { farbe: 0x2a1a30, alpha: 0.86 });
    R.zeichne('skulptur', lage(s.ding, Q.mul(gier(s.yaw), dreh)), { glanz: 0.5 * (s.naehe || 0) ** 4 });
  }

  if (g) {
    steht(g.pos, 0.33);
    const o = g.offen, weich = o * o * (3 - 2 * o), w = lage(g.pos, gier(g.yaw));
    R.zeichne('geschenk', w);
    const auf = kette(w, verschiebe(-0.36 * weich, Mod.PAKET.h + Math.sin(weich * Math.PI) * 0.35 - weich * 0.2, -0.04 * weich),
      lage([0, 0, 0], Q.axis([0, 0, 1], weich * 1.25)));
    R.zeichne('deckel', auf);
    R.zeichne('schleife', kette(auf, verschiebe(0, 0.052, 0), lage([0, 0, 0], gier(g.dreh * 2)), skaliere(1 - Math.min(0.35, Math.abs(g.dreh) * 0.35))),
      g.auf ? {} : { glanz: h ? 0.25 : 0.1 + 0.1 * Math.sin(game.t * 5) });
    if (o > 0.2) R.zeichne(g.gabe, lage(V3.add(g.pos, [0, 0.14 + weich * 0.42, 0]), gier(g.yaw + Math.sin(game.t * 0.9) * 0.6), 0.4 + weich * 0.7));
  }
  for (const d of game.dinge) zeichneDing(d);
  R.glut(gesucht().map((d) => d.pos), game.t, kam.pos);
  R.funken(game.funken);
  R.schnee(kam.pos, raum.bodenY, game.t);
  if (game.karteAn || game.tipp) zeichneHilfen();
  R.ende(game.karteAn || !!game.tipp);
}
function zeichneHilfen() {
  if (game.tipp) {                                 // Pfeil schwebt vor der Kamera
    const p = V3.add(kam.pos, V3.add(V3.mul(kam.b, -0.6), V3.mul(kam.u, 0.1)));
    const f = V3.norm(V3.sub(game.tipp.pos, p));
    const r = V3.norm(V3.cross(f, Math.abs(f[1]) > 0.95 ? kam.u : OBEN));
    R.zeichne('pfeil', M4.model(p, [r, V3.cross(r, f), f], 0.055), { vorn: true });
  }
  if (game.karteAn) {                              // Puppenstube des Zimmers
    let lo = [1e9, 1e9], hi = [-1e9, -1e9];
    for (const c of raum.liste) {
      lo = [Math.min(lo[0], c.pos[0]), Math.min(lo[1], c.pos[2])];
      hi = [Math.max(hi[0], c.pos[0]), Math.max(hi[1], c.pos[2])];
    }
    const s = 0.3 / Math.max(1, hi[0] - lo[0], hi[1] - lo[1]);
    const w = Math.atan2(kam.b[0], kam.b[2]);
    const M = kette(kam.m, verschiebe(0, -0.03, -0.62), lage([0, 0, 0], Q.axis([1, 0, 0], 0.85)), skaliere(s),
      lage([0, 0, 0], gier(-w)), verschiebe(-(lo[0] + hi[0]) / 2, -raum.bodenY - 0.5, -(lo[1] + hi[1]) / 2));
    R.zeigeKarte(M);
    R.zeichne('baum', kette(M, lage(game.baum.pos, gier(0))), { vorn: true });
    if (game.phase === 'wort') R.zeichne('pult' + game.pult.n, kette(M, lage(game.pult.pos, gier(game.pult.yaw))), { vorn: true });
    const v = V3.norm([-kam.b[0], 0, -kam.b[2]]);
    R.zeichne('pfeil', kette(M, M4.model([kam.pos[0], raum.bodenY + 1.6, kam.pos[2]], [V3.cross(v, OBEN), OBEN, v], 0.3)), { vorn: true, farbe: 0xff3b3b });
  }
}

/* -------------------------------------------------------- Übungszimmer ------ */
export const sim = { pos: [0.1, 1.25, 1.1], yaw: 0, pitch: -0.25, roll: 0, tasten: new Set(), stick: [0, 0], scanT: 0 };
function simKamera() {
  const f = flaeche(), w = Math.max(1, Math.round(f.width)), h = Math.max(1, Math.round(f.height));
  R.groesse(w, h, Math.min(2, devicePixelRatio || 1));
  const q = Q.mul(Q.mul(gier(sim.yaw), Q.axis([1, 0, 0], sim.pitch)), Q.axis([0, 0, 1], sim.roll));
  setzeKamera(lage(sim.pos, q), M4.perspective(1.05, w / h, 0.05, 25));
}
export function simSchritt(dt) {
  const T = (...k) => k.some((e) => sim.tasten.has(e)) ? 1 : 0;
  const vx = T('d', 'arrowright') - T('a', 'arrowleft') + sim.stick[0];
  const vz = T('s', 'arrowdown') - T('w', 'arrowup') + sim.stick[1];
  const s = Math.sin(sim.yaw), c = Math.cos(sim.yaw), v = 1.4 * dt, Z = Mod.ZIMMER.masse;
  const frei = (x, z) => Math.abs(x) < Z.b / 2 - 0.2 && Math.abs(z) < Z.t / 2 - 0.2
    && !Mod.ZIMMER_QUADER.slice(6).some((b) => x > b.min[0] - 0.15 && x < b.max[0] + 0.15 && z > b.min[2] - 0.15 && z < b.max[2] + 0.15);
  const nx = sim.pos[0] + (vx * c + vz * s) * v, nz = sim.pos[2] + (-vx * s + vz * c) * v;
  if (frei(nx, sim.pos[2])) sim.pos[0] = nx;
  if (frei(sim.pos[0], nz)) sim.pos[2] = nz;
  const dreh = T('q') - T('e');
  sim.roll = dreh ? clamp(sim.roll + dreh * 1.6 * dt, -1.6, 1.6) : sim.roll * Math.exp(-dt * 5);
  simKamera();
  if (game.phase === 'scan' && (sim.scanT -= dt) <= 0) { sim.scanT = 0.05; simScan(); }
}
export function simStrahl(o, d) {
  const schuss = (a) => {
    let best = null;
    for (const b of Mod.ZIMMER_QUADER) {
      const t = strahlBox(a, d, b);
      if (t && (!best || t.t < best.t)) best = t;
    }
    return best;
  };
  const e = schuss(o), F = Mod.ZIMMER.fenster;
  if (!e) return null;
  // Die Scheibe spiegelt: gemessen wird das Zimmer noch einmal dahinter
  const p = V3.add(o, V3.mul(d, e.t));
  if (Math.abs(p[0] - F.x) > 0.01 || p[1] > F.h || p[2] < F.z0 || p[2] > F.z1) return e;
  d = [-d[0], d[1], d[2]];
  const s = schuss(V3.add(p, V3.mul(d, 1e-4)));
  return s ? { t: e.t + s.t, n: [-s.n[0], s.n[1], s.n[2]] } : e;
}
function simScan() {
  const f = flaeche();
  for (let i = 0; i < 160; i++) {
    const d = strahl(Math.random() * f.width, Math.random() * f.height), t = simStrahl(kam.pos, d);
    if (t && t.t < 5) raum.messung(kam.pos, V3.add(kam.pos, V3.mul(d, t.t * (1 + (Math.random() - 0.5) * 0.02))), t.n);
  }
  markeSetzen((x, y) => simStrahl(kam.pos, strahl(x, y))?.t);
}

/* ------------------------------------------------------- Echtes Zimmer ------ */
let ar = null;                  // laufende WebXR-Sitzung
export function tiefenPunkte(info, karte = raum) {
  // Messpunkte samt Normalen aus dem Tiefenbild; Tiefe zählt entlang der Blickachse
  const f = flaeche(), e = 0.045;
  const pkt = (u, v) => {
    const z = info.getDepthInMeters(u, v);
    if (!(z > 0.25 && z < 3.6)) return null;
    return { z, p: V3.add(kam.pos, V3.mul(strahl(u * f.width, v * f.height), z)) };
  };
  // in schneller Bewegung ist das Tiefenbild verwischt: lieber auslassen
  if (kam.winkel > 0.06) return;
  for (let i = 0; i < 170; i++) {
    const u = 0.04 + Math.random() * 0.87, v = 0.04 + Math.random() * 0.87;
    const a = pkt(u, v), b = pkt(u + e, v), c = pkt(u, v + e);
    if (!a || !b || !c) continue;
    if (Math.abs(a.z - b.z) > a.z * 0.2 || Math.abs(a.z - c.z) > a.z * 0.2) continue;    // Kante
    let n = V3.norm(V3.cross(V3.sub(b.p, a.p), V3.sub(c.p, a.p)));
    if (V3.dot(n, V3.sub(kam.pos, a.p)) < 0) n = V3.mul(n, -1);
    // streifende Blicke messen schlecht, nahe Punkte viel genauer als ferne
    const schraeg = V3.dot(n, V3.norm(V3.sub(kam.pos, a.p)));
    if (schraeg < 0.12) continue;
    karte.messung(kam.pos, a.p, n, clamp(2.2 / (a.z * a.z), 0.25, 1.5));
  }
}
async function startAR() {
  $('z-ar').disabled = true;
  let session;
  try {
    session = await navigator.xr.requestSession('immersive-ar', {
      requiredFeatures: ['local', 'hit-test', 'dom-overlay'],
      optionalFeatures: ['depth-sensing', 'anchors', 'light-estimation'],
      domOverlay: { root: $('stage') },
      depthSensing: { usagePreference: ['cpu-optimized'], dataFormatPreference: ['luminance-alpha'] },
    });
    const ref = await R.starteXR(session);
    const viewer = await session.requestReferenceSpace('viewer');
    // Neun Suchstrahlen tasten zusätzlich die von ARCore erkannten Flächen ab
    const quellen = [];
    for (const x of [-0.25, 0, 0.25]) {
      for (const y of [-0.45, -0.1, 0.25]) {
        quellen.push(await session.requestHitTestSource({
          space: viewer, offsetRay: new XRRay({ x: 0, y: 0, z: 0, w: 1 }, { x, y, z: -1, w: 0 }) }));
      }
    }
    ar = { session, ref, quellen, anker: null, a0: null, korr: M4.ident(), tiefe: true, letzte: 0, blind: 0, tiefeT: 0 };
    // Anker am Baum: korrigiert ARCore seine Karte, wandert das Spiel mit
    ar.ankern = () => { ar.willAnker = true; };
    session.addEventListener('end', arEnde);
    game.sim = false; kam = null;
    document.body.classList.add('ar');
    $('help').classList.add('hidden');
    startScan();
  } catch (e) {
    console.warn('AR-Start fehlgeschlagen', e);
    const s = session; ar = null;
    if (s) { try { await s.end(); } catch { /* egal */ } }
    arEnde();
    $('z-hinweis').textContent = 'AR konnte nicht starten. Bitte die Kamera erlauben, '
      + '„Google Play-Dienste für AR“ aktualisieren und noch einmal versuchen.';
  }
  $('z-ar').disabled = false;
}
function arEnde() {
  ar = null; kam = null; zeiger.clear();
  R.setTiefe(null);
  document.body.classList.remove('ar');
  game.phase = 'start'; game.gehalten = null; game.karteAn = false; game.uebung = null;
  $('z-ueben').textContent = lsGet('zauber_geuebt') === '1' ? '🎓 Tutorial noch einmal' : '🎓 Tutorial startet nach dem Scan';
  $('z-umzug').classList.add('hidden'); $('z-hand').classList.add('hidden'); $('z-thermo').classList.add('hidden');
  $('help').classList.remove('hidden'); $('menu').classList.add('hidden');
  zeigeSammlung(); hud();
}
function arBild(zeit, frame) {
  const A = ar;
  const dt = A.letzte ? clamp((zeit - A.letzte) / 1000, 0, 0.1) : 0.016;
  A.letzte = zeit;
  const pose = frame.getViewerPose(A.ref);
  const view = pose && pose.views[0];
  // Ohne Lagebestimmung nichts bewegen, nur Bescheid sagen
  if (!view) {
    if ((A.blind += dt) > 1.5) { meldung('Ich sehe nichts! Beweg das Handy langsam und mach das Licht an.'); A.blind = 0; }
    return;
  }
  A.blind = 0;
  if (A.anker) {
    const a = frame.getPose(A.anker.anchorSpace, A.ref);
    if (a) {
      A.a0 ||= M4.mul(starrInv(A.korr), a.transform.matrix);
      A.korr = M4.mul(a.transform.matrix, starrInv(A.a0));
    }
  }
  const korrInv = starrInv(A.korr);
  setzeKamera(M4.mul(korrInv, view.transform.matrix), view.projectionMatrix);
  R.messeLicht(frame, korrInv);

  if (A.willAnker && game.baum) {
    A.willAnker = false;
    if (frame.createAnchor) {
      const p = game.baum.pos, k = A.korr;
      const w = [0, 1, 2].map((i) => k[i] * p[0] + k[4 + i] * p[1] + k[8 + i] * p[2] + k[12 + i]);
      try {
        frame.createAnchor(new XRRigidTransform({ x: w[0], y: w[1], z: w[2] }), A.ref)
          .then((n) => { if (A.anker) A.anker.delete(); A.anker = n; A.a0 = null; }).catch(() => {});
      } catch { /* geht auch ohne */ }
    }
  }
  let info = null;
  if (A.tiefe && frame.getDepthInformation) {
    try { info = frame.getDepthInformation(view); } catch { A.tiefe = false; }    // Gerät ohne Tiefe
  }
  R.setTiefe(info);
  if (game.phase === 'scan') {
    markeSetzen((x, y) => {
      const f = flaeche(), z = info && info.getDepthInMeters(x / f.width, y / f.height);
      return z || raum.verdeckt(kam.pos, V3.add(kam.pos, V3.mul(V3.norm(strahl(x, y)), 5)), 0.3, 0) / V3.len(strahl(x, y));
    });
    if (kam.winkel / dt > 2.2 && (A.eilig = (A.eilig || 0) + dt) > 0.5) { meldung('Langsamer, sonst sehe ich nichts! 🐢', true); A.eilig = -4; }
    if (info && (A.tiefeT -= dt) <= 0) { A.tiefeT = 0.08; tiefenPunkte(info); }
    for (const q of A.quellen) {
      const h = frame.getHitTestResults(q)[0], hp = h && h.getPose(A.ref);
      if (!hp) continue;
      const m = M4.mul(korrInv, hp.transform.matrix);
      if (abstand([m[12], m[13], m[14]], kam.pos) < 5) raum.messung(kam.pos, [m[12], m[13], m[14]], [m[4], m[5], m[6]], 3);
    }
  }
  if (!game.pausiert) update(dt);
  zeichne();
}

/* --------------------------------------------------------------- Start ------ */
function starteSim() {
  game.sim = true; kam = null;
  Object.assign(sim, { pos: [0.1, 1.25, 1.1], yaw: 0, pitch: -0.25, roll: 0 });
  sim.tasten.clear(); sim.stick = [0, 0];
  simKamera();
  $('help').classList.add('hidden');
  startScan();
}
function tonWecken() {
  // nur Geräusche: die Bergwerksmusik passt hier nicht
  try { if (Sfx.on && Sfx.init() && Sfx.ctx.state === 'suspended') Sfx.ctx.resume(); } catch { /* egal */ }
}
function setzeDiff(v) {
  game.diff = v; lsSet('zauber_diff', v);
  for (const b of document.querySelectorAll('.opt-diff button')) b.classList.toggle('sel', b.dataset.v === v);
}

function init() {
  Sfx.load();
  R = new Grafik($('game'));
  for (const n of ['platz', 'baum', 'stern', 'skulptur', 'leinwand', 'geschenk', 'deckel', 'schleife',
    'pfeil', 'wuerfel', 'scheibe', 'zimmer']) R.vorlage(n, Mod[n]());
  R.vorlage('sternflach', Mod.sternFlach(Mod.SKULPTUR_R));
  for (let n = 3; n <= 6; n++) R.vorlage('pult' + n, Mod.pult(n));
  for (const a of Mod.SCHMUCK_NAMEN) R.vorlage(a, Mod.schmuck(a));
  for (const a of Object.keys(Mod.GABEN)) R.vorlage(a, Mod.gabe(a));
  for (const a of Object.keys(Mod.KULISSEN)) R.vorlage(a, Mod.kulisse(a));

  const st = $('stage');
  st.addEventListener('pointerdown', runter);
  window.addEventListener('pointermove', bewegt);
  window.addEventListener('pointerup', hoch);
  window.addEventListener('pointercancel', hoch);
  st.addEventListener('contextmenu', (e) => e.preventDefault());
  st.addEventListener('wheel', (e) => {
    const g = game.gehalten;
    if (g && g.art === 'ding') g.d = clamp(g.d - e.deltaY * 0.001, 0.25, 1.6);
    if (g && g.art === 'schleife') drehe(e.deltaY * 0.001);
  }, { passive: true });
  document.addEventListener('keydown', (e) => { if (game.sim) sim.tasten.add(e.key.toLowerCase()); });
  document.addEventListener('keyup', (e) => sim.tasten.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => sim.tasten.clear());

  // Laufknüppel fürs Übungszimmer
  const stick = $('z-stick');
  const zieh = (e) => {
    const b = stick.getBoundingClientRect(), r = b.width / 2;
    sim.stick = [(e.clientX - b.left - r) / r, (e.clientY - b.top - r) / r].map((v) => clamp(v * 1.3, -1, 1));
    stick.firstElementChild.style.transform = `translate(${sim.stick[0] * 26}px, ${sim.stick[1] * 26}px)`;
  };
  const los = () => { sim.stick = [0, 0]; stick.firstElementChild.style.transform = ''; };
  stick.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); stick.setPointerCapture(e.pointerId); zieh(e); });
  stick.addEventListener('pointermove', (e) => { if (stick.hasPointerCapture(e.pointerId)) zieh(e); });
  stick.addEventListener('pointerup', los); stick.addEventListener('pointercancel', los);

  $('z-ar').onclick = () => { tonWecken(); startAR(); };
  $('z-sim').onclick = () => { tonWecken(); starteSim(); };
  $('z-fertig').onclick = () => { startSpiel(); if (lsGet('zauber_geuebt') !== '1') startUeben(); };
  $('z-ueberspringen').onclick = () => { if (game.uebung) beendeUeben(); };
  $('btn-ueben').onclick = () => {
    $('menu').classList.add('hidden');
    lsSet('zauber_geuebt', '0');
    if (game.baum) { startSpiel(); startUeben(); }
  };
  const uebenText = () => { $('z-ueben').textContent = lsGet('zauber_geuebt') === '1' ? '🎓 Tutorial noch einmal' : '🎓 Tutorial startet nach dem Scan'; };
  $('z-ueben').onclick = () => { lsSet('zauber_geuebt', lsGet('zauber_geuebt') === '1' ? '0' : '1'); uebenText(); };
  uebenText();
  $('z-nochmal').onclick = () => startSpiel();
  $('z-tipp').onclick = tipp;
  $('z-umzug').onclick = umziehen;
  $('z-fenster').onclick = () => markiere(!marke);
  $('z-karte').onclick = () => { game.karteAn = !game.karteAn; $('z-karte').classList.toggle('an', game.karteAn); };
  $('btn-menu').onclick = () => $('menu').classList.remove('hidden');
  $('btn-menu-close').onclick = () => $('menu').classList.add('hidden');
  $('menu').addEventListener('click', (e) => { if (e.target === $('menu')) $('menu').classList.add('hidden'); });
  $('btn-scan').onclick = () => { $('menu').classList.add('hidden'); if (kam) startScan(); };
  $('btn-help').onclick = () => {
    $('menu').classList.add('hidden');
    if (ar) ar.session.end(); else { game.sim = false; arEnde(); }
  };
  const tonKnopf = () => { $('btn-sound').textContent = Sfx.on ? '🔊' : '🔇'; };
  $('btn-sound').onclick = () => {
    Sfx.on = !Sfx.on; Sfx.save(); tonKnopf(); tonWecken();
    if (!Sfx.on && window.speechSynthesis) speechSynthesis.cancel();
  };
  tonKnopf();
  for (const b of document.querySelectorAll('.opt-diff button')) b.onclick = () => setzeDiff(b.dataset.v);
  setzeDiff(game.diff); zeigeSammlung(); hud();

  // Kann dieses Gerät AR?
  (async () => {
    let ok = false;
    try { ok = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-ar'); } catch { /* nein */ }
    $('z-ar').classList.toggle('hidden', !ok);
    $('z-hinweis').textContent = ok ? ''
      : 'Fürs echte Zimmer brauchst du Chrome auf einem Android-Handy mit ARCore. Öffne diese Seite dort!';
  })();

  let vorher = 0;
  R.r.setAnimationLoop((t, frame) => {
    if (frame) { if (ar) arBild(t, frame); return; }
    const dt = clamp((t - vorher) / 1000, 0, 0.05); vorher = t;
    if (!game.sim || game.pausiert) return;
    simSchritt(dt); update(dt); zeichne();
  });
}

try { init(); } catch (e) {
  console.warn(e);
  $('z-hinweis').textContent = 'Dieses Gerät kann leider kein 3D (WebGL) anzeigen.';
  $('z-sim').disabled = true;
}

// Test-Hook (test/zauber.test.mjs)
window.__zauber = {
  game, sim, WORTE, Mod, Raumkarte, update, zeichne, simSchritt, simStrahl, startSpiel, startUeben, waerme, pruefe, starteSim, startScan,
  bildpunkt, drehe, tippZiel, tipp, ziel, sammlung, zeiger, werteScan,
  get raum() { return raum; }, get kam() { return kam; }, get ar() { return ar; }, get R() { return R; },
};
