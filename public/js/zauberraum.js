// Weihnachtszauber: die 3D-Karte des Zimmers.
//
// Beim Scannen kommen laufend Messpunkte (Ort + Flächennormale) herein – im
// echten Zimmer aus der Tiefenmessung bzw. den Flächentreffern von ARCore, im
// Übungszimmer per Strahlenschnitt. Sie landen in einem groben 10-cm-Raster.
// Daraus liest die Karte Boden, Tische und Wände ab und sucht gute Plätze für
// Baum, Pult und Verstecke. Reine Logik, kein Browser nötig.

export const ZELLE = 0.1;
const SICHER = 3;               // ab so vielen Messungen gilt eine Zelle
const MAX_ZELLEN = 20000;

const key = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);
const idx = (v) => Math.floor(v / ZELLE);
const hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// Strahl gegen Quader {min,max}: Entfernung und Normale oder null
export function strahlBox(o, d, b) {
  let t0 = 0, t1 = Infinity, achse = -1;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) {
      if (o[i] < b.min[i] || o[i] > b.max[i]) return null;
      continue;
    }
    let a = (b.min[i] - o[i]) / d[i], c = (b.max[i] - o[i]) / d[i];
    if (a > c) [a, c] = [c, a];
    if (a > t0) { t0 = a; achse = i; }
    if (c < t1) t1 = c;
    if (t0 > t1) return null;
  }
  if (achse < 0) return null;                    // Start liegt im Quader
  const n = [0, 0, 0];
  n[achse] = d[achse] > 0 ? -1 : 1;
  return { t: t0, n };
}

export class Raumkarte {
  constructor() {
    this.zellen = new Map();
    this.sektoren = new Set();  // schon angeschaute Himmelsrichtungen (12 Stück)
    this.bodenY = null;
    this.zahl = { boden: 0, oben: 0, wand: 0, alle: 0 };
  }

  punkt(p, n, gewicht = 1) {
    if (!p.every(Number.isFinite) || !n.every(Number.isFinite)) return;
    const x = idx(p[0]), y = idx(p[1]), z = idx(p[2]);
    if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) > 500) return;
    const k = key(x, y, z);
    let c = this.zellen.get(k);
    if (!c) {
      if (this.zellen.size >= MAX_ZELLEN) return;
      c = { x, y, z, n: 0, p: [0, 0, 0], nrm: [0, 0, 0] };
      this.zellen.set(k, c);
    }
    c.n += gewicht;
    for (let i = 0; i < 3; i++) { c.p[i] += p[i] * gewicht; c.nrm[i] += n[i] * gewicht; }
  }

  blick(vorn) {
    if (Math.hypot(vorn[0], vorn[2]) < 0.25) return;    // senkrecht: keine Richtung
    const a = Math.atan2(vorn[0], -vorn[2]) / (Math.PI * 2);
    this.sektoren.add(Math.floor((((a % 1) + 1) % 1) * 12));
  }

  belegt(x, y, z) {
    const c = this.zellen.get(key(x, y, z));
    return !!c && c.n >= SICHER;
  }

  // Zellen auswerten: Mittelwerte bilden, Boden finden, alles einsortieren
  auswerten(augeY = Infinity) {
    const liste = [];
    for (const c of this.zellen.values()) {
      if (c.n < SICHER) continue;
      const l = Math.hypot(...c.nrm) || 1;
      liste.push({
        x: c.x, y: c.y, z: c.z,
        pos: c.p.map((v) => v / c.n), nrm: c.nrm.map((v) => v / l), art: 'rest',
      });
    }
    // Boden = tiefste Höhe, auf der genug waagerechte Fläche liegt
    const oben = liste.filter((c) => c.nrm[1] > 0.75);
    const stufen = new Map();
    for (const c of oben) {
      if (c.pos[1] < augeY - 0.45) stufen.set(c.y, (stufen.get(c.y) || 0) + 1);
    }
    const genug = Math.max(10, oben.length * 0.1);
    this.bodenY = null;
    for (const y of [...stufen.keys()].sort((a, b) => a - b)) {
      if ((stufen.get(y) || 0) + (stufen.get(y + 1) || 0) < genug) continue;
      const nah = oben.filter((c) => c.y === y || c.y === y + 1);
      this.bodenY = nah.reduce((s, c) => s + c.pos[1], 0) / nah.length;
      break;
    }
    const zahl = { boden: 0, oben: 0, wand: 0, alle: liste.length };
    this.boden = new Map();      // Spalte "x,z" -> Bodenzelle
    this.hoch = new Map();       // Spalte -> Ablageflächen darüber
    this.hindernis = new Set();  // Spalten, in denen etwas herumsteht
    for (const c of liste) {
      const sp = c.x + ',' + c.z;
      const h = this.bodenY === null ? 0 : c.pos[1] - this.bodenY;
      if (c.nrm[1] > 0.75) {
        if (this.bodenY !== null && Math.abs(h) < 0.13) {
          c.art = 'boden'; this.boden.set(sp, c);
        } else if (this.bodenY === null || h > 0) {
          c.art = 'oben';
          if (!this.hoch.has(sp)) this.hoch.set(sp, []);
          this.hoch.get(sp).push(c);
        }
      } else if (Math.abs(c.nrm[1]) < 0.4) c.art = 'wand';
      if (h > 0.16 && h < 1.5) this.hindernis.add(sp);
      if (c.art !== 'rest') zahl[c.art]++;
    }
    zahl.boden = this.boden.size;
    this.liste = liste;
    this.zahl = zahl;
    return this;
  }

  // Wie weit ist der Scan? bereit = genug zum Spielen
  fortschritt(sekunden = 0) {
    const f = 0.4 * Math.min(1, this.zahl.boden / 120)
      + 0.35 * Math.min(1, this.sektoren.size / 9)
      + 0.25 * Math.min(1, this.zahl.alle / 450);
    const bereit = (this.zahl.boden >= 60 && f >= 0.6)
      || (this.zahl.boden >= 30 && sekunden > 45);    // kleines Zimmer: nicht festhängen
    return { anteil: f, bereit };
  }

  // Höchste Ablage unter einem Punkt (dort landet ein losgelassenes Ding)
  stuetze(p) {
    let y = this.bodenY ?? 0;
    const x = idx(p[0]), z = idx(p[2]);
    // Nachbarspalten zählen mit: Scans haben Löcher, Tische nicht
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        for (const c of this.hoch?.get((x + dx) + ',' + (z + dz)) || []) {
          if (c.pos[1] <= p[1] + 0.05 && c.pos[1] > y) y = c.pos[1];
        }
      }
    }
    return y;
  }

  // Erste belegte Zelle auf der Strecke a->b (Entfernung) oder null
  verdeckt(a, b, vorne = 0.3, hinten = 0.2) {
    const l = hyp(a, b);
    for (let t = vorne; t < l - hinten; t += 0.05) {
      const f = t / l;
      if (this.belegt(idx(a[0] + (b[0] - a[0]) * f), idx(a[1] + (b[1] - a[1]) * f),
        idx(a[2] + (b[2] - a[2]) * f))) return t;
    }
    return null;
  }

  // Freier Stellplatz auf dem Boden: möglichst viel Platz ringsum, Abstand
  // zum Kind nahe "wunsch", weit genug weg von "meiden".
  stellplatz(von, wunsch, radius, meiden = [], abstand = 0.9) {
    const r = Math.ceil(radius / ZELLE);
    let best = null, bestWert = -Infinity;
    for (const c of this.boden.values()) {
      let frei = 0, alle = 0;
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (dx * dx + dz * dz > r * r) continue;
          alle++;
          const sp = (c.x + dx) + ',' + (c.z + dz);
          if (this.hindernis.has(sp)) frei -= 0.7;
          else if (this.boden.has(sp)) frei++;
        }
      }
      const d = Math.hypot(c.pos[0] - von[0], c.pos[2] - von[2]);
      let wert = 3 * (frei / alle) - Math.abs(d - wunsch);
      if (d < 0.7) wert -= 4;                      // nicht auf die Füße stellen
      for (const m of meiden) {
        const e = Math.hypot(c.pos[0] - m[0], c.pos[2] - m[2]);
        if (e < abstand) wert -= 4 * (abstand - e) + 1;
      }
      if (wert > bestWert) { bestWert = wert; best = c; }
    }
    return best ? [best.pos[0], this.bodenY, best.pos[2]]
      : [von[0], this.bodenY ?? von[1] - 1.2, von[2] - wunsch];
  }

  // n Verstecke, gut verteilt: auf Möbeln, am Boden, schwebend vor der Wand.
  // Plätze, die vom Start aus verdeckt sind, werden bevorzugt.
  verstecke(n, start, meiden = [], rnd = Math.random) {
    const kand = [];
    const add = (pos, art) => kand.push({ pos, art, verdeckt: this.verdeckt(start, pos) !== null });
    for (const c of this.boden.values()) {
      // ringsum Luft lassen, damit nichts halb in Wand oder Möbel steckt
      let frei = true;
      for (let dx = -2; dx <= 2; dx++) {
        for (let dz = -2; dz <= 2; dz++) if (this.hindernis.has((c.x + dx) + ',' + (c.z + dz))) frei = false;
      }
      if (frei) add([c.pos[0], this.bodenY, c.pos[2]], 'boden');
    }
    for (const c of this.liste) {
      const h = c.pos[1] - this.bodenY;
      if (c.art === 'oben' && h > 0.25 && h < 1.4) {
        let nachbarn = 0;
        for (let dx = -1; dx <= 1; dx++) {
          for (let dz = -1; dz <= 1; dz++) {
            const s = this.hoch.get((c.x + dx) + ',' + (c.z + dz));
            if (s && s.some((e) => Math.abs(e.pos[1] - c.pos[1]) < 0.12)) nachbarn++;
          }
        }
        // nur echte Flächen, über denen auch Platz für einen Buchstaben ist
        if (nachbarn >= 6 && !this.belegt(c.x, c.y + 2, c.z)) add([...c.pos], 'oben');
      } else if (c.art === 'wand' && h > 0.8 && h < 1.5) {
        add([c.pos[0] + c.nrm[0] * 0.15, c.pos[1], c.pos[2] + c.nrm[2] * 0.15], 'wand');
      }
    }
    const out = [];
    const benutzt = { boden: 0, oben: 0, wand: 0 };
    for (let i = 0; i < n; i++) {
      let best = null, bestWert = -Infinity;
      for (const k of kand) {
        let nah = Math.min(2.5, Math.hypot(k.pos[0] - start[0], k.pos[2] - start[2]) + 0.4);
        for (const m of meiden) nah = Math.min(nah, hyp(m, k.pos));
        for (const o of out) nah = Math.min(nah, hyp(o.pos, k.pos));
        const wert = nah * 1.2 + (k.verdeckt ? 0.6 : 0) - benutzt[k.art] * 0.5
          + rnd() * 0.6 - (nah < 0.45 ? 5 : 0);
        if (wert > bestWert) { bestWert = wert; best = k; }
      }
      if (!best) {                                   // leere Karte: Kreis ums Kind
        const a = (i / n) * Math.PI * 2;
        best = { pos: [start[0] + Math.sin(a) * 1.2, this.bodenY ?? start[1] - 1.2,
          start[2] - Math.cos(a) * 1.2], art: 'boden', verdeckt: false };
      }
      benutzt[best.art]++;
      out.push({ pos: [...best.pos], art: best.art, verdeckt: best.verdeckt });
    }
    return out;
  }
}
