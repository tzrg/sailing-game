// Weihnachtszauber: Darstellung mit three.js.
//
// Das Spiel sagt in jedem Bild nur "zeichne Ding X an Lage M"; diese Klasse
// hält dafür fertige Objekte vorrätig. Sie kümmert sich um alles, was Dinge im
// Kamerabild echt aussehen lässt: Spiegelungen, Licht nach der Lichtmessung
// des Handys, Schatten auf dem echten Boden und das Verschwinden hinter
// echten Möbeln (Vergleich mit dem Tiefenbild).

import * as T from './vendor/three.js';
import * as Mod from './zaubermodelle.js';

const FUNKEN = 240, FLOCKEN = 170;
const NACHSICHT = 0.1;          // Meter, um die ein gesuchtes Ding "hinter" dem Boden liegen darf

// Tiefenvergleich, für alle Materialien gemeinsam
const TIEFE = {
  tTiefe: { value: null }, tUV: { value: new T.Matrix4() }, tPx: { value: new T.Vector2(1, 1) },
  tBild: { value: new T.Vector4(0, 0, 1, 1) }, tMeter: { value: 0 },
};
const GLSL = `
uniform sampler2D tTiefe; uniform mat4 tUV; uniform vec2 tPx; uniform vec4 tBild; uniform float tMeter; uniform float uDurch;
float zSicht(vec2 uv, float z) {
  vec2 t = texture2D(tTiefe, uv).rg;
  float echt = dot(t, vec2(255.0, 65280.0)) * tMeter;
  if (echt < 0.05) return 1.0;
  float luft = 0.04 + 0.035 * echt + uDurch;     // uDurch < 0.5: Nachsicht bei verrauschter Tiefe
  return 1.0 - smoothstep(luft, luft * 1.9, z - echt);
}
void zVerdecken() {
  if (tMeter <= 0.0 || uDurch > 0.5) return;
  vec2 v = (gl_FragCoord.xy - tBild.xy) / tBild.zw, e = tPx * 0.6;
  vec2 uv = (tUV * vec4(v.x, 1.0 - v.y, 0.0, 1.0)).xy;
  float z = 1.0 / gl_FragCoord.w;
  float s = 0.25 * (zSicht(uv + e, z) + zSicht(uv - e, z) + zSicht(uv + vec2(e.x, -e.y), z) + zSicht(uv + vec2(-e.x, e.y), z));
  float korn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  if (s < korn * 0.98 + 0.01) discard;
}
void main() {
  zVerdecken();`;
function verdeckbar(m, durch = 0) {
  const u = { value: durch };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, TIEFE, { uDurch: u });
    s.fragmentShader = s.fragmentShader.replace('void main() {', GLSL);
  };
  m.customProgramCacheKey = () => 'zauber';
  m.zDurch = u;
  return m;
}
// Leuchten: addiert Licht aufs Kamerabild, ohne es abzudunkeln
const leuchtend = (o) => ({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation,
  blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, toneMapped: false, ...o });

export class Grafik {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.gl = r.getContext();
    r.toneMapping = T.NeutralToneMapping;
    r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFShadowMap;
    r.shadowMap.autoUpdate = false;             // nur jedes zweite Bild, spart Akku
    r.autoClear = false;
    r.xr.enabled = true;
    r.xr.setReferenceSpaceType('local');

    this.kamera = new T.PerspectiveCamera(60, 1, 0.05, 25);
    this.kamera.matrixAutoUpdate = false;
    // "welt" wandert mit, wenn ARCore seine Karte nachbessert
    this.szene = new T.Scene(); this.welt = new T.Group();
    this.vorn = new T.Scene(); this.weltVorn = new T.Group();      // Pfeil und Karte, liegen über allem
    for (const [s, w] of [[this.szene, this.welt], [this.vorn, this.weltVorn]]) { w.matrixAutoUpdate = false; s.add(w); }

    const p = new T.PMREMGenerator(r);
    this.szene.environment = this.vorn.environment = p.fromScene(this.stube(), 0.02).texture;
    p.dispose();
    const l = this.sonne = new T.DirectionalLight(0xfff1dc, 2.6);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    Object.assign(l.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 0.1, far: 9 });
    l.shadow.bias = -0.0004; l.shadow.normalBias = 0.006; l.shadow.radius = 5;
    this.welt.add(l, l.target);
    const v = new T.DirectionalLight(0xffffff, 2); v.position.set(1, 3, 2); this.vorn.add(v);
    this.licht = { dir: new T.Vector3(0.45, 1, 0.5).normalize(), farbe: new T.Color(0xfff1dc), kraft: 2.6, rund: 0.85 };
    this.lichtMessung = null;

    this.vorlagen = {}; this.pool = {};
    this.leer = new T.DataTexture(new Uint8Array(2), 1, 1, T.RGFormat, T.UnsignedByteType);
    this.leer.needsUpdate = true; TIEFE.tTiefe.value = this.leer;
    this.tiefe = null;
    this.extras();
  }

  // Gedachte Weihnachtsstube, die sich in Kugeln, Gold und Lack spiegelt
  stube() {
    const s = new T.Scene(), g = new T.BoxGeometry(1, 1, 1);
    const teil = (x, y, z, w, h, d, f, k) => {
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(f).multiplyScalar(k), side: T.DoubleSide }));
      m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m);
    };
    teil(0, 1, 0, 10, 6, 10, 0xb9a48c, 0.55);                       // Wände
    teil(0, -1.95, 0, 9.9, 0.1, 9.9, 0x8a6238, 0.5);                // Holzboden
    teil(0, 3.9, 0, 4, 0.1, 4, 0xfff4e2, 7);                        // Deckenlicht
    teil(-4.9, 1.3, 1, 0.1, 2.6, 3.2, 0xdcecff, 9);                 // Fenster
    teil(-4.8, 1.3, 1, 0.1, 2.6, 0.12, 0x403020, 1);
    teil(4.9, 0.4, -1.5, 0.1, 1.2, 1.6, 0xff9a3c, 5);               // Kaminfeuer
    for (let i = 0; i < 26; i++) {                                   // Lichterkette
      const a = (i / 26) * Math.PI * 2;
      teil(Math.sin(a) * 4.6, 2.2 + Math.sin(i * 1.6) * 0.3, Math.cos(a) * 4.6, 0.13, 0.13, 0.13, 0xffd080, 30);
    }
    return s;
  }

  extras() {
    const W = this.welt, m = this.extra = {};
    // unsichtbarer Boden, auf dem nur der Schatten zu sehen ist
    const flach = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    m.boden = new T.Mesh(flach, verdeckbar(new T.ShadowMaterial({ opacity: 0.36, depthWrite: false })));
    m.boden.scale.setScalar(9); m.boden.receiveShadow = true; m.boden.renderOrder = -2; W.add(m.boden);
    const fleck = Mod.lichtpunkt();
    this.vorlage('fleck', new T.Mesh(flach, new T.MeshBasicMaterial({ color: 0x000000, map: fleck, transparent: true, opacity: 0.55, depthWrite: false })));
    this.vorlagen.fleck.renderOrder = -1;
    const ablage = new T.Mesh(flach, new T.ShadowMaterial({ opacity: 0.36, depthWrite: false })); ablage.receiveShadow = true; ablage.renderOrder = -2;
    this.vorlage('ablage', ablage);

    const punkte = (n, mat) => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
      const p = new T.Points(g, verdeckbar(mat)); p.frustumCulled = false; W.add(p); return p;
    };
    m.flocken = punkte(FLOCKEN, new T.PointsMaterial({ size: 0.028, map: Mod.flockenBild(), transparent: true, depthWrite: false, opacity: 0.9 }));
    // Schein um versteckte Dinge: deckend golden (sichtbar auf hellem Grund)
    // und zusätzlich leuchtend (sichtbar auf dunklem Grund)
    m.glutA = punkte(24, new T.PointsMaterial({ size: 0.42, color: 0xffb020, map: fleck, transparent: true, depthWrite: false, opacity: 0.95, toneMapped: false }));
    m.glutB = punkte(24, new T.PointsMaterial(leuchtend({ size: 0.6, color: 0xffd060, map: fleck })));
    m.glutA.material.zDurch.value = m.glutB.material.zDurch.value = NACHSICHT * 2.5;
    m.funken = punkte(FUNKEN, new T.PointsMaterial(leuchtend({ size: 0.075, map: fleck, vertexColors: true })));

    // Lichterkette am Baum: Birnchen und Lichthof
    const n = Mod.LICHTER.length, o = new T.Object3D();
    m.birnen = new T.InstancedMesh(new T.SphereGeometry(0.0085, 14, 10), verdeckbar(new T.MeshBasicMaterial({ toneMapped: false })), n);
    m.hof = punkte(n, new T.PointsMaterial(leuchtend({ size: 0.13, map: fleck, vertexColors: true })));
    Mod.LICHTER.forEach((p, i) => { o.position.set(...p); o.updateMatrix(); m.birnen.setMatrixAt(i, o.matrix); m.hof.geometry.attributes.position.setXYZ(i, ...p); });
    m.birnen.frustumCulled = false; m.birnen.matrixAutoUpdate = m.hof.matrixAutoUpdate = false; W.add(m.birnen);
    m.schein = new T.PointLight(0xffc070, 0, 2.6, 1.6); W.add(m.schein);
    const h = m.sternhof = new T.Sprite(verdeckbar(new T.SpriteMaterial(leuchtend({ map: fleck, color: 0xffd070 }))));
    h.scale.setScalar(0.62); W.add(h);
  }

  vorlage(name, obj) {
    obj.traverse((o) => { if (o.material && !o.material.zDurch) verdeckbar(o.material); });
    return (this.vorlagen[name] = obj);
  }

  // AR: Bildspeicher möglichst scharf, aber mit Maß (Handy bleibt kühler)
  async starteXR(session) {
    const nativ = globalThis.XRWebGLLayer?.getNativeFramebufferScaleFactor?.(session) || 1;
    this.r.xr.setFramebufferScaleFactor(Math.min(1.25, Math.max(1, nativ)));
    await this.r.xr.setSession(session);
    try { this.lichtMessung = await session.requestLightProbe?.(); } catch { this.lichtMessung = null; }
    return this.r.xr.getReferenceSpace();
  }
  bildGroesse() {
    const b = this.r.xr.isPresenting && this.r.xr.getBaseLayer();
    return b ? [0, 0, b.framebufferWidth || b.textureWidth, b.framebufferHeight || b.textureHeight]
      : [0, 0, this.gl.drawingBufferWidth, this.gl.drawingBufferHeight];
  }
  groesse(w, h, dpr) {
    const s = this.r.getSize(new T.Vector2());
    if (this.r.getPixelRatio() !== dpr) this.r.setPixelRatio(dpr);
    if (s.x !== w || s.y !== h) this.r.setSize(w, h, false);
  }

  // Licht des echten Zimmers übernehmen, sanft nachgeführt
  messeLicht(frame, korrInv) {
    const e = this.lichtMessung && frame.getLightEstimate?.(this.lichtMessung);
    if (!e) return;
    const L = this.licht, d = e.primaryLightDirection, i = e.primaryLightIntensity, sh = e.sphericalHarmonicsCoefficients, f = 0.05;
    const ziel = new T.Vector3(d.x, d.y, d.z).transformDirection(new T.Matrix4().fromArray(korrInv));
    ziel.y = Math.max(ziel.y, 0.6);                 // flache Schatten wären endlos lang
    L.dir.lerp(ziel.normalize(), f).normalize();
    const k = Math.max(i.x, i.y, i.z, 0.001);
    L.farbe.lerp(new T.Color(i.x / k, i.y / k, i.z / k).lerp(new T.Color(1, 1, 1), 0.4), f);
    L.kraft += (Math.min(3.4, Math.max(1.1, k * 1.6)) - L.kraft) * f;
    const rund = sh ? (sh[0] + sh[1] + sh[2]) / 3 : 0.8;
    L.rund += (Math.min(1.15, Math.max(0.5, rund * 1.1)) - L.rund) * f;
  }

  // Tiefenbild des Kamerabilds (16 Bit je Punkt)
  setTiefe(info) {
    this.tiefe = info;
    if (!info) { TIEFE.tMeter.value = 0; return; }
    const { width: w, height: h } = info;
    let t = this.tex;
    if (!t || t.image.width !== w || t.image.height !== h) {
      t?.dispose();
      t = this.tex = new T.DataTexture(new Uint8Array(w * h * 2), w, h, T.RGFormat, T.UnsignedByteType);
      t.minFilter = t.magFilter = T.NearestFilter; t.unpackAlignment = 1; TIEFE.tTiefe.value = t;
    }
    t.image.data.set(new Uint8Array(info.data, 0, w * h * 2));
    t.needsUpdate = true;
    TIEFE.tMeter.value = info.rawValueToMeters;
    TIEFE.tUV.value.fromArray(info.normDepthBufferFromNormView.matrix);
    TIEFE.tPx.value.set(1 / w, 1 / h);
  }

  /* ---------------------------------------------------- ein Bild zeichnen -- */
  // kam: Kamera im Zimmer, korr: Verschiebung durch ARCore, sim: Übungszimmer
  start(kam, korr, { sim = false, bodenY = 0 } = {}) {
    for (const p of Object.values(this.pool)) p.n = 0;
    this.imXR = this.r.xr.isPresenting;
    if (!this.imXR) {
      const k = this.kamera;
      k.matrix.fromArray(kam.m); k.matrixWorldNeedsUpdate = true;
      k.projectionMatrix.fromArray(kam.P); k.projectionMatrixInverse.copy(k.projectionMatrix).invert();
    }
    for (const w of [this.welt, this.weltVorn]) { w.matrix.fromArray(korr); w.matrixWorldNeedsUpdate = true; }
    TIEFE.tBild.value.set(...this.bildGroesse());
    const m = this.extra, L = this.licht;
    m.boden.visible = !sim; m.boden.position.set(kam.pos[0], bodenY + 0.002, kam.pos[2]);
    for (const n of ['flocken', 'funken', 'glutA', 'glutB', 'birnen', 'hof', 'schein', 'sternhof']) m[n].visible = false;
    // Schattenbereich folgt dem Kind, leicht in Blickrichtung
    const s = this.sonne, z = s.target.position;
    z.set(kam.pos[0] - kam.b[0] * 1.2, bodenY + 0.4, kam.pos[2] - kam.b[2] * 1.2);
    s.position.copy(z).addScaledVector(L.dir, 5); s.color.copy(L.farbe); s.intensity = L.kraft;
    this.szene.environmentIntensity = L.rund;
    this.r.setClearColor(0xd8e4ea, sim ? 1 : 0);
    this.kartenZahl = 0;
    if (this.karteA) this.karteA.visible = false;
    if (this.karteB) this.karteB.visible = false;
  }

  // o: glanz (0..1), durch (nie verdeckt), umriss ('leer' | 'ziel'), farbe (einfarbig),
  //    alpha, vorn (über allem), ohneSchatten
  zeichne(name, matrix, o = {}) {
    const key = o.vorn ? name + '|vorn' : name;
    const p = this.pool[key] ||= { n: 0, l: [] };
    let e = p.l[p.n++];
    if (!e) {
      const v = this.vorlagen[name];
      if (!v) throw new Error('Kein Modell: ' + name);
      const h = new T.Group(); h.matrixAutoUpdate = false; h.add(v.clone(true));
      const teile = []; h.traverse((q) => { if (q.isMesh) teile.push({ q, mat: q.material, wirft: q.castShadow }); });
      e = { h, teile, art: '' };
      (o.vorn ? this.weltVorn : this.welt).add(h); p.l.push(e);
    }
    e.h.visible = true;
    e.h.matrix.fromArray(matrix); e.h.matrixWorldNeedsUpdate = true;
    const art = o.umriss || (o.farbe !== undefined ? 'farbe' : o.glanz || o.durch ? 'eigen' : '');
    if (art !== e.art) this.kleide(e, art);
    if (art === 'eigen') {
      for (const t of e.teile) {
        const m = t.eigen; m.zDurch.value = o.durch ? 1 : o.glut ? NACHSICHT : 0;
        if (m.emissive) { m.emissive.copy(t.mat.emissive).lerp(GLANZ, o.glanz || 0); m.emissiveIntensity = t.mat.emissiveIntensity * (1 - (o.glanz || 0)) + (o.glanz || 0) * 0.7; }
      }
    } else if (art === 'farbe') { e.farbe.color.set(o.farbe); e.farbe.opacity = o.alpha ?? 1; e.farbe.transparent = e.farbe.opacity < 1; }
  }
  kleide(e, art) {
    e.art = art;
    const umriss = (f, a) => verdeckbar(new T.MeshStandardMaterial({ color: f, emissive: f, emissiveIntensity: 0.7, roughness: 0.6, transparent: true, opacity: a }));
    this.umrisse ||= { leer: umriss(0xfff3c4, 0.78), ziel: umriss(0x6dff8c, 0.85) };
    if (art === 'farbe') e.farbe ||= verdeckbar(new T.MeshBasicMaterial({ side: T.DoubleSide }));
    for (const t of e.teile) {
      if (art === 'eigen') t.eigen ||= verdeckbar(t.mat.clone());
      t.q.material = art === '' ? t.mat : art === 'eigen' ? t.eigen : art === 'farbe' ? e.farbe : this.umrisse[art];
      t.q.castShadow = t.wirft && (art === '' || art === 'eigen');
    }
  }

  // Lichterkette, Stern-Lichthof
  baumlicht(matrix, t, spitze) {
    const m = this.extra, c = new T.Color(), f = [0xffc860, 0xff4a3a, 0xffc860, 0x58b8ff, 0x62e07a];
    for (const o of [m.birnen, m.hof]) { o.visible = true; o.matrix.fromArray(matrix); o.matrixWorldNeedsUpdate = true; }
    for (let i = 0; i < Mod.LICHTER.length; i++) {
      const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.2 + i * 1.9)) ** 2;
      c.set(f[i % 5]).multiplyScalar(0.5 + a); m.birnen.setColorAt(i, c);
      c.set(f[i % 5]).multiplyScalar(a * 0.75); m.hof.geometry.attributes.color.setXYZ(i, c.r, c.g, c.b);
    }
    m.birnen.instanceColor.needsUpdate = true; m.hof.geometry.attributes.color.needsUpdate = true;
    m.schein.visible = true; m.schein.position.set(matrix[12], matrix[13] + 0.7, matrix[14]); m.schein.intensity = 0.55;
    if (spitze) { m.sternhof.visible = true; m.sternhof.position.set(...spitze); m.sternhof.material.opacity = 0.6 + 0.2 * Math.sin(t * 3); }
  }
  // Schein um noch nicht gefundene Dinge, pulsierend
  glut(orte, t, auge) {
    const m = this.extra, n = Math.min(24, orte.length);
    for (const p of [m.glutA, m.glutB]) {
      p.visible = n > 0;
      for (let i = 0; i < n; i++) {
        // etwas hinter das Ding rücken, damit der Schein es nicht überdeckt
        const o = orte[i], d = [0, 1, 2].map((k) => o[k] - auge[k]), f = 0.13 / (Math.hypot(...d) || 1);
        p.geometry.attributes.position.setXYZ(i, o[0] + d[0] * f, o[1] + d[1] * f, o[2] + d[2] * f);
      }
      p.geometry.setDrawRange(0, n); p.geometry.attributes.position.needsUpdate = true;
    }
    const puls = 0.5 + 0.5 * Math.sin(t * 3.2);
    m.glutA.material.size = 0.66 + 0.1 * puls; m.glutB.material.size = 0.85 + 0.2 * puls;
    m.glutB.material.opacity = 0.55 + 0.45 * puls;
  }
  funken(liste) {
    const m = this.extra.funken, p = m.geometry.attributes.position, c = m.geometry.attributes.color, n = Math.min(FUNKEN, liste.length);
    m.visible = n > 0;
    for (let i = 0; i < n; i++) { const f = liste[i], a = Math.min(1, f.t * 1.6); p.setXYZ(i, ...f.p); c.setXYZ(i, f.c[0] * a, f.c[1] * a, f.c[2] * a); }
    m.geometry.setDrawRange(0, n); p.needsUpdate = c.needsUpdate = true;
  }
  schnee(mitte, bodenY, t) {
    const m = this.extra.flocken, p = m.geometry.attributes.position; m.visible = true;
    for (let i = 0; i < FLOCKEN; i++) {
      const x = (i * 0.618) % 1, y = (i * 0.755) % 1, z = (i * 0.569) % 1;
      const um = (v, c) => c + (((v * 4 - c) % 4) + 4) % 4 - 2;
      p.setXYZ(i, um(x, mitte[0]) + Math.sin(t * 0.8 + i) * 0.07, bodenY + 2.4 - ((y * 2.4 + t * (0.13 + x * 0.12)) % 2.4), um(z, mitte[2]) + Math.cos(t * 0.6 + i) * 0.07);
    }
    p.needsUpdate = true;
  }

  // Zimmerkarte: ein leuchtendes Plättchen je vermessener Zelle
  setKarte(liste) {
    if (!this.plaettchen) {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const g = c.getContext('2d'); g.fillStyle = 'rgba(255,255,255,0.45)'; g.strokeStyle = '#fff'; g.lineWidth = 6;
      g.beginPath(); g.roundRect(6, 6, 52, 52, 16); g.fill(); g.stroke();
      const map = new T.CanvasTexture(c);
      this.plaettchen = { geo: new T.PlaneGeometry(0.092, 0.092),
        a: new T.MeshBasicMaterial({ map, transparent: true, opacity: 0.75, depthWrite: false, side: T.DoubleSide, toneMapped: false }),
        b: new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.2, side: T.DoubleSide, toneMapped: false }) };
    }
    for (const k of [this.karteA, this.karteB]) if (k) { k.removeFromParent(); k.dispose(); }
    const F = { boden: 0x5ff08a, oben: 0xffc14d, wand: 0x6fb4ff, rest: 0xe6e6f0 }, z = new T.Vector3(0, 0, 1);
    const o = new T.Object3D(), n = new T.Vector3(), c = new T.Color();
    const mach = (mat) => {
      const k = new T.InstancedMesh(this.plaettchen.geo, mat, Math.max(1, liste.length));
      liste.forEach((e, i) => {
        n.set(...e.nrm); o.position.set(...e.pos).addScaledVector(n, 0.006); o.quaternion.setFromUnitVectors(z, n.normalize()); o.updateMatrix();
        k.setMatrixAt(i, o.matrix); k.setColorAt(i, c.set(F[e.art]));
      });
      k.count = liste.length; k.frustumCulled = false; k.matrixAutoUpdate = false; k.visible = false; return k;
    };
    this.welt.add(this.karteA = mach(this.plaettchen.a));
    this.weltVorn.add(this.karteB = mach(this.plaettchen.b));
  }
  zeigeKarte(matrix = null) {                     // null: in Lebensgröße im Zimmer
    const k = matrix ? this.karteB : this.karteA;
    if (!k) return;
    k.visible = true;
    if (matrix) { k.matrix.fromArray(matrix); k.matrixWorldNeedsUpdate = true; }
  }

  ende(vorn = false) {
    for (const p of Object.values(this.pool)) for (let i = p.n; i < p.l.length; i++) p.l[i].h.visible = false;
    this.takt = (this.takt || 0) + 1;
    this.r.shadowMap.needsUpdate = this.takt % 2 === 1;
    this.r.clear();
    this.r.render(this.szene, this.kamera);
    if (vorn) { this.r.clearDepth(); this.r.render(this.vorn, this.kamera); }
  }
}
const GLANZ = new T.Color(0xffe9a8);
