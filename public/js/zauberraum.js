// Weihnachtszauber: die 3D-Karte des Zimmers.
//
// Beim Scannen kommen laufend Messpunkte (Ort + Flächennormale) herein – im
// echten Zimmer aus der Tiefenmessung bzw. den Flächentreffern von ARCore, im
// Übungszimmer per Strahlenschnitt. Sie landen in einem groben 10-cm-Raster.
// Daraus liest die Karte Boden, Tische und Wände ab und sucht gute Plätze für
// Baum, Pult und Verstecke. Reine Logik, kein Browser nötig.

export const ZELLE = 0.1;
const SICHER = 3;               // ab so vielen Messungen gilt eine Zelle
const MAX_ZELLEN = 40000;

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
    this.weg = [];              // hier war das Handy schon: sicher erreichbar und frei
    this.fenster = [];          // von Hand markierte Scheiben {a, b}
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
      if (this.zellen.size >= MAX_ZELLEN && !this.aufraeumen()) return;
      c = { x, y, z, n: 0, leer: 0, p: [0, 0, 0], nrm: [0, 0, 0] };
      this.zellen.set(k, c);
    }
    c.n += gewicht;
    for (let i = 0; i < 3; i++) { c.p[i] += p[i] * gewicht; c.nrm[i] += n[i] * gewicht; }
  }

  // Messung von o nach p. Zellen, durch die der Strahl mitten hindurchgeht,
  // können nicht fest sein: So verschwinden Rauschen, Leute und Spiegelungen,
  // die aus jedem Winkel woanders liegen.
  messung(o, p, n, gewicht = 1) {
    const l = hyp(o, p);
    if (!(l > 0.2)) return;
    let alt = -1;
    for (let t = 0.3; t < l - 0.25; t += 0.07) {
      const q = [0, 1, 2].map((i) => o[i] + (p[i] - o[i]) * t / l);
      const k = key(idx(q[0]), idx(q[1]), idx(q[2]));
      if (k === alt) continue;
      alt = k;
      const c = this.zellen.get(k);
      if (!c) continue;
      const v = c.p.map((s, i) => s / c.n - o[i]);
      const r = v.reduce((s, a, i) => s + a * (p[i] - o[i]) / l, 0);
      if (Math.sqrt(Math.max(0, v.reduce((s, a) => s + a * a, 0) - r * r)) < 0.04) c.leer += gewicht;
    }
    this.punkt(p, n, gewicht);
  }

  // Karte voll: Rauschen und Spiegelbilder raus, damit Neues hineinpasst.
  // Danach muss eine Weile gemessen werden, bevor sich das wieder lohnt.
  aufraeumen() {
    if ((this.voll = (this.voll || 0) - 1) > 0) return false;
    for (const [k, c] of this.zellen) {
      if (!this.fest(c) || this.sperren?.some((f) => this.hinter(f, c.p.map((v) => v / c.n)))) this.zellen.delete(k);
    }
    this.voll = 3000;
    return this.zellen.size < MAX_ZELLEN;
  }

  begehe(p) {
    const w = this.weg[this.weg.length - 1];
    if (this.weg.length < 1500 && (!w || hyp(w, p) > 0.12)) this.weg.push([...p]);
  }

  blick(vorn) {
    if (Math.hypot(vorn[0], vorn[2]) < 0.25) return;    // senkrecht: keine Richtung
    const a = Math.atan2(vorn[0], -vorn[2]) / (Math.PI * 2);
    this.sektoren.add(Math.floor((((a % 1) + 1) % 1) * 12));
  }

  belegt(x, y, z) {
    const c = this.zellen.get(key(x, y, z));
    return !!c && this.fest(c);
  }
  fest(c) { return c.n >= SICHER && c.n > c.leer * 0.4; }

  // Große senkrechte Flächen (Wände, Fensterfronten), die bis Kopfhöhe
  // reichen und die niemand durchquert hat. Was dahinter liegt, ist eine
  // Spiegelung oder ein anderes Zimmer. Lücken bis 2,6 m zählen mit: Glas
  // selbst wird oft gar nicht erkannt, der Rahmen links und rechts schon.
  waende(liste) {
    const SCHRITT = Math.PI / 36, RUND = 72;              // 5 Grad: Wände stehen beliebig zum Handy
    let rest = [];
    for (const c of liste) {
      const [nx, ny, nz] = c.nrm, h = c.pos[1] - this.bodenY;
      if (Math.abs(ny) < 0.35 && h > 0.3) rest.push({ x: c.pos[0], z: c.pos[2], h, w: Math.atan2(nx, nz) });
    }
    // Jede Zelle stimmt für alle Ebenen, auf denen sie liegen könnte
    const stimmen = new Map();
    const stimme = (e, v) => {
      const m = Math.round(e.w / SCHRITT);
      for (let k = m - 3; k <= m + 3; k++) {
        const i = (k + 2 * RUND) % RUND, d = Math.round((e.x * Math.sin(i * SCHRITT) + e.z * Math.cos(i * SCHRITT)) / 0.15);
        const id = i * 1000 + d + 500;
        stimmen.set(id, (stimmen.get(id) || 0) + v);
      }
    };
    for (const e of rest) stimme(e, 1);
    const out = [];
    // Die stärkste Ebene zuerst; ihre Zellen zählen danach nicht mehr mit,
    // sonst entstehen schräge Scheinwände quer durch die Ecken
    for (let runde = 0; runde < 14; runde++) {
      let id = -1, max = 24;
      for (const [k, v] of stimmen) if (v > max) { max = v; id = k; }
      if (id < 0) break;
      let w = Math.floor(id / 1000) * SCHRITT, d = (id % 1000 - 500) * 0.15, drin = [];
      for (const breit of [0.2, 0.15, 0.15]) {
        const n = [Math.sin(w), Math.cos(w)];
        const l = rest.filter((e) => Math.abs(e.x * n[0] + e.z * n[1] - d) < breit && Math.cos(e.w - w) > 0.85);
        if (l.length < 10) break;
        drin = l;
        // Gerade durch die Zellen legen
        const mx = l.reduce((q, e) => q + e.x, 0) / l.length, mz = l.reduce((q, e) => q + e.z, 0) / l.length;
        let tt = 0, tr = 0;
        for (const e of l) {
          const t = (e.x - mx) * n[1] - (e.z - mz) * n[0], r = (e.x - mx) * n[0] + (e.z - mz) * n[1];
          tt += t * t; tr += t * r;
        }
        w -= Math.max(-0.1, Math.min(0.1, Math.atan(tr / (tt || 1))));
        d = mx * Math.sin(w) + mz * Math.cos(w);
      }
      if (!drin.length) { stimmen.delete(id); continue; }
      const weg = new Set(drin);
      rest = rest.filter((e) => !weg.has(e));
      for (const e of drin) stimme(e, -1);
      const n = [Math.sin(w), Math.cos(w)];
      const l = drin.map((e) => [e.x * n[1] - e.z * n[0], e.h]).sort((q, r) => q[0] - r[0]);
      let von = 0;
      for (let i = 1; i <= l.length; i++) {
        if (i < l.length && l[i][0] - l[i - 1][0] < 2.6) continue;
        const t = l.slice(von, i), t0 = t[0][0], t1 = t[t.length - 1][0];
        von = i;
        if (t.length < 25 || t1 - t0 < 0.8 || t.filter((e) => e[1] > 1.35).length < 6) continue;
        const f = { n, d, t0: t0 - 0.2, t1: t1 + 0.2 };
        if (!this.weg.some((q) => this.hinter(f, q, 0))) out.push(f);
      }
    }
    return out;
  }
  hinter(f, p, luft = 0.22) {
    const t = p[0] * f.n[1] - p[2] * f.n[0];
    return p[0] * f.n[0] + p[2] * f.n[1] < f.d - luft && t > f.t0 && t < f.t1;
  }
  // Markierte Scheibe als Fläche, die zur Seite des Kindes zeigt
  scheibe({ a, b }) {
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    let n = [(b[2] - a[2]) / l, -(b[0] - a[0]) / l];
    const m = this.weg.length ? this.weg[this.weg.length - 1] : [0, 0, 0];
    if ((m[0] - a[0]) * n[0] + (m[2] - a[2]) * n[1] < 0) n = [-n[0], -n[1]];
    const t = [a, b].map((p) => p[0] * n[1] - p[2] * n[0]);
    return { n, d: a[0] * n[0] + a[2] * n[1], t0: Math.min(...t) - 0.25, t1: Math.max(...t) + 0.25 };
  }
  // Kann ein Kind dort hin? Weder hinter Glas noch weit weg von allen Wegen
  erreichbar(p, weit = 2.2) {
    if (this.sperren?.some((f) => this.hinter(f, p, -0.07))) return false;
    return !this.weg.length || this.weg.some((w) => Math.hypot(w[0] - p[0], w[2] - p[2]) < weit);
  }

  // Zellen auswerten: Mittelwerte bilden, Boden finden, alles einsortieren
  auswerten(augeY = Infinity) {
    let liste = [];
    for (const c of this.zellen.values()) {
      if (!this.fest(c)) continue;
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
    // gemessen an der größten Fläche: Kleinkram drückt sonst die Schwelle, und
    // Spiegelungen in glänzendem Boden lägen darunter
    const genug = Math.max(10, 0.25 * Math.max(0, ...stufen.values()));
    this.bodenY = null;
    for (const y of [...stufen.keys()].sort((a, b) => a - b)) {
      if ((stufen.get(y) || 0) + (stufen.get(y + 1) || 0) < genug) continue;
      const nah = oben.filter((c) => c.y === y || c.y === y + 1);
      this.bodenY = nah.reduce((s, c) => s + c.pos[1], 0) / nah.length;
      break;
    }
    this.sperren = [];
    if (this.bodenY !== null) {
      this.sperren = [...this.waende(liste), ...this.fenster.map((f) => this.scheibe(f))];
      const vorher = liste.length;
      if (this.sperren.length) liste = liste.filter((c) => !this.sperren.some((f) => this.hinter(f, c.pos)));
      this.gespiegelt = vorher - liste.length;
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
    // Wo das Handy war, stand auch jemand: Dort ist Boden und nichts im Weg
    this.begangen = new Set();
    if (this.bodenY !== null) {
      for (const w of this.weg) {
        for (let dx = -2; dx <= 2; dx++) {
          for (let dz = -2; dz <= 2; dz++) {
            if (dx * dx + dz * dz > 5) continue;
            const x = idx(w[0]) + dx, z = idx(w[2]) + dz, sp = x + ',' + z;
            this.begangen.add(sp); this.hindernis.delete(sp);
          }
        }
      }
    }
    zahl.boden = this.boden.size;
    for (const sp of this.begangen) {
      if (this.boden.has(sp)) continue;
      const [x, z] = sp.split(',').map(Number);
      this.boden.set(sp, { x, y: idx(this.bodenY), z, pos: [(x + 0.5) * ZELLE, this.bodenY, (z + 0.5) * ZELLE], nrm: [0, 1, 0], art: 'boden' });
    }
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
      let wert = 3 * (frei / alle) - Math.abs(d - wunsch) - (this.erreichbar(c.pos) ? 0 : 6);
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

  // Ersatzort für etwas Unerreichbares: schwebt genau dort, wo das Handy schon war
  ersatz(auge, meiden = []) {
    let best = null, bw = -Infinity;
    for (const w of this.weg) {
      const d = Math.hypot(w[0] - auge[0], w[2] - auge[2]);
      const nah = Math.min(1, ...meiden.map((m) => Math.hypot(w[0] - m[0], w[2] - m[2])));
      const wert = Math.min(d, 1.4) - Math.max(0, d - 2.5) + nah;
      if (wert > bw) { bw = wert; best = w; }
    }
    best ||= auge;
    return [best[0], (this.bodenY ?? auge[1] - 1.2) + 0.7, best[2]];
  }

  // n Verstecke, gut verteilt: auf Möbeln, am Boden, schwebend vor der Wand.
  // Plätze, die vom Start aus verdeckt sind, werden bevorzugt.
  verstecke(n, start, meiden = [], rnd = Math.random) {
    const kand = [];
    const add = (pos, art) => {
      if (this.erreichbar(pos)) kand.push({ pos, art, verdeckt: this.verdeckt(start, pos) !== null });
    };
    // Platz für einen Buchstaben über der Zelle?
    const luft = (c) => {
      for (let h = 2; h <= 3; h++) {
        for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.belegt(c.x + dx, c.y + h, c.z + dz)) return false;
      }
      return true;
    };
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
        if (nachbarn >= 5 && luft(c)) add([...c.pos], 'oben');
      } else if (c.art === 'wand' && h > 0.8 && h < 1.5) {
        if (!this.belegt(c.x + Math.round(c.nrm[0] * 2), c.y, c.z + Math.round(c.nrm[2] * 2))) add([c.pos[0] + c.nrm[0] * 0.15, c.pos[1], c.pos[2] + c.nrm[2] * 0.15], 'wand');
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
