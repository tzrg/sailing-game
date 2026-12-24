// 🎄 Weihnachtszauber: Raumkarte (Boden, Möbel, Wände, Verstecke), kompletter
// Spieldurchlauf im Übungszimmer mit echten Zeiger-Eingaben (Buchstaben,
// Tasche, Baumschmuck, Schattenstern, Geschenk) und der AR-Betrieb gegen eine
// nachgebaute WebXR-Sitzung. Läuft über window.__zauber, Zeit per Hand.

import { startServer, launchBrowser, checker } from './helpers.mjs';

const srv = startServer();
await srv.ready;
const { check, summary } = checker();
const browser = await launchBrowser();

// Einmal durchs Zimmer schauen; Sim-Kamera danach anhalten
const scan = (page) => page.evaluate(() => {
  const Z = window.__zauber;
  Z.game.pausiert = true;
  for (let i = 0; i < 240; i++) {
    if (i === 120) Z.sim.pos = [0.6, 1.4, -0.4];     // zweiter Standort, wie beim Herumgehen
    Z.sim.yaw = (i / 60) * Math.PI * 2; Z.sim.pitch = i % 120 < 60 ? -0.5 : -0.2;
    Z.simSchritt(0.05); Z.update(0.05);
  }
  return { zahl: Z.raum.zahl, bodenY: Z.raum.bodenY, bereit: Z.raum.fortschritt().bereit };
});
// Kamera vor einen Punkt stellen (von Richtung "yaw", Abstand d, Höhe h)
const stell = (page, pos, yaw, d = 1.1, h = 1.1) => page.evaluate(([p, y, dd, hh]) => {
  const Z = window.__zauber;
  Z.sim.pos = [p[0] + Math.sin(y) * dd, hh, p[2] + Math.cos(y) * dd];
  Z.sim.yaw = y; Z.sim.pitch = Math.atan2(p[1] - hh, dd); Z.sim.roll = 0;
  Z.simSchritt(0.0001); Z.zeichne();
  return Z.bildpunkt(p);
}, [pos, yaw, d, h]);
const tick = (page, s = 0.6) => page.evaluate((t) => {
  const Z = window.__zauber;
  for (let i = 0; i < t; i += 0.02) { Z.simSchritt(0.0001); Z.update(0.02); }
  Z.zeichne();
}, s);
const lies = (page, f, a) => page.evaluate(new Function('a', 'const Z = window.__zauber, g = Z.game; return ' + f), a);

try {
  const page = await browser.newPage({ viewport: { width: 420, height: 860 } });
  page.on('pageerror', (e) => check('Seite ohne JS-Fehler', false, e.message));
  await page.goto(srv.url + '/zauber.html');
  await page.waitForFunction(() => window.__zauber);

  /* ------------------------------------------------------- Startseite ----- */
  await page.waitForFunction(() => document.getElementById('z-hinweis').textContent.length > 0);
  let r = await page.evaluate(() => ({
    ar: !document.getElementById('z-ar').classList.contains('hidden'),
    text: document.getElementById('z-hinweis').textContent,
  }));
  check('Ohne AR-Gerät: Hinweis statt AR-Knopf', !r.ar && r.text.includes('Android'), JSON.stringify(r));
  r = await lies(page, `Object.values(Z.WORTE).flat().every(([w, e, t]) => w.length <= 6 && e && t
    && [...w].every((c) => Z.Mod.kannBuchstabe(c)))`);
  check('Alle Wörter passen aufs Pult und haben Bild und Rätsel', r);

  /* --------------------------------------------------------- Raumkarte ---- */
  await page.click('#z-sim');
  r = await lies(page, `({ p: g.phase, zu: document.getElementById('z-fertig').disabled })`);
  check('Vor dem Scan geht es nicht los', r.p === 'scan' && r.zu, JSON.stringify(r));
  r = await scan(page);
  check('Scan findet die Bodenhöhe', Math.abs(r.bodenY) < 0.03, r.bodenY);
  check('Scan erkennt Boden, Möbel und Wände', r.zahl.boden > 300 && r.zahl.oben > 40 && r.zahl.wand > 500 && r.bereit, JSON.stringify(r));
  r = await lies(page, `({ tisch: Z.raum.stuetze([1.5, 1, -1.3]), boden: Z.raum.stuetze([1.5, 0.3, -1.3]) })`);
  check('Losgelassenes landet auf dem Tisch bzw. darunter am Boden', Math.abs(r.tisch - 0.72) < 0.04 && Math.abs(r.boden) < 0.04, JSON.stringify(r));
  r = await lies(page, `(() => { let nah = 9, raus = 0;
    for (let k = 0; k < 20; k++) {
      const v = Z.raum.verstecke(6, [0, 1.2, 1]);
      v.forEach((a, i) => { if (Math.abs(a.pos[0]) > 2.5 || Math.abs(a.pos[2]) > 2.2) raus++;
        v.slice(i + 1).forEach((b) => { nah = Math.min(nah, Math.hypot(...a.pos.map((q, j) => q - b.pos[j]))); }); });
    } return { nah, raus }; })()`);
  check('Verstecke liegen im Zimmer und gut verteilt', r.nah > 0.4 && r.raus === 0, JSON.stringify(r));
  r = await lies(page, `(() => { const K = new Z.Raumkarte();
    for (let x = 0; x < 9; x++) for (let z = 0; z < 9; z++) K.punkt([x * 0.1, -1.2, z * 0.1], [0, 1, 0], 3);
    K.auswerten(0);
    return { v: K.verstecke(8, [0, 0, 0]).length, s: K.stellplatz([0, 0, 0], 1.5, 0.5).every(Number.isFinite) }; })()`);
  check('Auch ein winziger Scan liefert genug Plätze', r.v === 8 && r.s, JSON.stringify(r));
  r = await lies(page, `(() => { const K = new Z.Raumkarte(), w = () => (Math.random() - 0.5) * 0.06;
    for (let i = 0; i < 20000; i++) K.punkt([Math.random() * 3, -1.3 + w(), Math.random() * 3], [w() * 3, 1, w() * 3]);
    for (let i = 0; i < 4000; i++) K.punkt([1 + Math.random(), -0.6 + w(), 1 + Math.random() * 0.6], [w() * 3, 1, w() * 3]);
    K.auswerten(0); return K.bodenY; })()`);
  check('Verrauschte Tiefe: Boden stimmt auf 4 cm', Math.abs(r + 1.3) < 0.04, r);

  // Spiegelndes Fenster in der rechten Wand (x = 2,5): dahinter misst das
  // Testzimmer ein zweites Zimmer, wie ein Handy bei geschlossenem Rollladen
  r = await lies(page, `({ roh: [...Z.raum.zellen.values()].filter((c) => c.n >= 3 && c.p[0] / c.n > 2.8).length,
    karte: Z.raum.liste.filter((c) => c.pos[0] > 2.8).length })`);
  check('Spiegelung hinter der Scheibe fliegt aus der Karte', r.roh > 20 && r.karte === 0, JSON.stringify(r));
  r = await lies(page, `(() => {
    // Zimmer 4 x 4 m, eine ganze Seite Glas ohne Rahmen; Rauschen und Kleinkram
    const bau = (glas) => { const K = new Z.Raumkarte(), w = () => (Math.random() - 0.5) * 0.05;
      for (let i = 0; i < 12; i++) K.begehe([1 + i * 0.15, 1.1, 2]);
      for (let i = 0; i < 40000; i++) K.punkt([Math.random() * 8, w(), Math.random() * 4], [w(), 1, w()]);
      for (let k = 0; k < 14; k++) { const x = Math.random() * 3.6, z = k % 2 ? Math.random() * 0.8 : 3.1 + Math.random() * 0.8;
        for (let i = 0; i < 300; i++) K.punkt([x + Math.random() * 0.3, 0.25 + w(), z + Math.random() * 0.3], [w(), 1, w()]); }
      if (glas) K.fenster.push({ a: [4, 1, 0.1], b: [4, 1, 3.9] });
      return K.auswerten(1.1); };
    const hinten = (K) => [...Array(12)].flatMap(() => K.verstecke(6, [1, 1.1, 2])).filter((v) => v.pos[0] > 4).length
      + (K.stellplatz([3, 1.1, 2], 1.8, 0.5)[0] > 4 ? 100 : 0);
    return { ohne: hinten(bau(false)), mit: hinten(bau(true)) }; })()`);
  check('Markierte Scheibe: dahinter wird nichts versteckt', r.ohne > 0 && r.mit === 0, JSON.stringify(r));
  // Echte Zimmer stehen schief zum Handy: 4 x 5 m, vollgestellt, verrauscht,
  // eine Wand ist zur Hälfte Spiegel (nur Rahmen messbar, dahinter Zimmer)
  r = await lies(page, `[0, 0.13, 0.4, 0.7, 1.1, 1.5].map((w) => {
    const K = new Z.Raumkarte(), s = Math.sin(w), c = Math.cos(w), R = Math.random, e = () => (R() - 0.5) * 0.07;
    const P = (x, y, z, n, k = 1) => K.punkt([x * c + z * s + e(), y + e(), -x * s + z * c + e()], [n[0] * c + n[2] * s + e() * 4, n[1] + e() * 4, -n[0] * s + n[2] * c + e() * 4], k);
    const zimmer = (x0, v) => {
      for (let i = 0; i < 14000; i++) P(x0 + v * R() * 4, 0, R() * 5, [0, 1, 0]);
      for (let i = 0; i < 6000; i++) { P(x0 + v * R() * 4, R() * 2.2, 0, [0, 0, 1]); P(x0 + v * R() * 4, R() * 2.2, 5, [0, 0, -1]); P(x0 + v * 4, R() * 2.2, R() * 5, [-v, 0, 0]); }
      for (let k = 0; k < 16; k++) { const x = R() * 3.4, z = k % 2 ? R() * 0.9 : 3.6 + R() * 0.9, b = 0.2 + R() * 0.4, h = 0.1 + R() * 0.8;
        for (let i = 0; i < 260; i++) { P(x0 + v * (x + R() * b), h, z + R() * b, [0, 1, 0]); P(x0 + v * (x + R() * b), R() * h, z, [0, 0, -1]); P(x0 + v * (x + b), R() * h, z + R() * b, [v, 0, 0]); } }
    };
    zimmer(0, 1); zimmer(0, -1);
    for (let i = 0; i < 2500; i++) { P(0, R() * 2.2, R() * 1.3, [1, 0, 0]); P(0, R() * 2.2, 3.7 + R() * 1.3, [1, 0, 0]); }
    for (let i = 0; i < 14; i++) { const x = 1.2 + i * 0.12, z = 2.5; K.begehe([x * c + z * s, 1.2, -x * s + z * c]); }
    const t = performance.now(); K.auswerten(1.2); const ms = performance.now() - t;
    const lokal = (p) => [p[0] * c - p[2] * s, p[0] * s + p[2] * c];
    const boden = [...K.boden.values()].map((b) => lokal(b.pos));
    const orte = [...Array(8)].flatMap(() => K.verstecke(6, [2 * c + 2.5 * s, 1.2, -2 * s + 2.5 * c])).map((v) => lokal(v.pos));
    return { innen: boden.filter((p) => p[0] > 0.1).length, geist: boden.filter((p) => p[0] < -0.3).length, orte: orte.length, falsch: orte.filter((p) => p[0] < 0).length, ms: Math.round(ms) };
  })`);
  check('Schiefes, volles Zimmer mit Spiegelwand: Ecken bleiben, Spiegelbild fliegt raus',
    r.every((e) => e.innen > 1300 && e.geist === 0 && e.orte === 48 && e.falsch === 0), JSON.stringify(r));
  r = await lies(page, `(() => { const K = new Z.Raumkarte();
    for (let i = 0; i < 6; i++) K.punkt([0.05, 1.05, -1.05], [0, 0, 1]);
    const da = K.belegt(0, 10, -11);
    for (let i = 0; i < 40; i++) K.messung([0.05, 1.05, 0.5], [0.05, 1.05, -3], [0, 0, 1]);
    return { da, weg: !K.belegt(0, 10, -11) }; })()`);
  check('Geistermessungen verschwinden, wenn man hindurchsieht', r.da && r.weg, JSON.stringify(r));
  r = await lies(page, `(() => { const K = new Z.Raumkarte(), R = Math.random;
    for (let i = 0; i < 90000; i++) K.punkt([R() * 9 - 20, R() * 9, R() * 9], [0, 1, 0]);      // nur Rauschen
    const voll = K.zellen.size;
    for (let i = 0; i < 20000; i++) K.punkt([R() * 3, 0.02, R() * 3], [0, 1, 0]);
    K.auswerten(1.2); return { voll, boden: K.boden.size }; })()`);
  check('Volle Karte wirft Rauschen weg und lernt weiter', r.voll < 40000 && r.boden > 800, JSON.stringify(r));
  await page.click('#z-fenster');
  for (const z of [-0.95, 0.85]) {
    const q = await stell(page, [2.5, 1.5, z], -Math.PI / 2, 1.2, 1.3);
    await page.mouse.click(q.x, q.y);
    await page.evaluate(() => { const Z = window.__zauber; Z.sim.scanT = 0; Z.simSchritt(0.001); });
  }
  r = await lies(page, 'Z.raum.fenster');
  check('Fenster antippen: links und rechts am Rahmen', r.length === 1 && Math.abs(r[0].a[0] - 2.5) < 0.05 && Math.abs(r[0].a[2] - r[0].b[2]) > 1.6, JSON.stringify(r));

  /* ---------------------------------------------------------- Tutorial ---- */
  await page.click('#z-fertig');
  const schritt = () => lies(page, 'g.uebung?.schritt');
  check('Beim ersten Mal startet das Tutorial', (await lies(page, 'g.phase')) === 'ueben' && (await schritt()) === 0);
  await tick(page, 0.04);
  let k = await lies(page, 'Z.bildpunkt(g.dinge[0].pos)');
  check('Die Hand zeigt auf die Übungskugel', await page.evaluate(() => !document.getElementById('z-hand').classList.contains('hidden')));
  await page.mouse.move(k.x, k.y); await page.mouse.down();
  await tick(page, 0.04);
  const s1 = await schritt();
  for (let i = 0; i < 12; i++) await page.evaluate((v) => { const Z = window.__zauber; Z.sim.pos[2] += v; Z.simSchritt(0.0001); Z.update(0.02); }, i % 2 ? 0.08 : -0.08);
  const s2 = await schritt();
  const beutel = await page.locator('.z-beutel').boundingBox();
  await page.mouse.move(beutel.x + 150, beutel.y + 30); await page.mouse.up();
  await tick(page, 0.04);
  check('Tutorial: greifen, tragen, einpacken', s1 === 1 && s2 === 2 && (await schritt()) === 3, [s1, s2, await schritt()].join());
  k = await page.locator('.z-chip').boundingBox();
  await page.mouse.move(k.x + 20, k.y + 20); await page.mouse.down();
  let h = await lies(page, 'g.haken[0]');
  k = await stell(page, h.pos, h.yaw);
  await page.mouse.move(k.x, k.y, { steps: 3 }); await tick(page); await page.mouse.up(); await tick(page, 0.04);
  check('Tutorial: aufhängen, dann beginnt die Suche', (await schritt()) === 4);
  let w = await lies(page, 'g.dinge[1].pos');
  const temp = async (d, dreh = 0) => { await stell(page, w, 0, d, 1.1); return page.evaluate((y) => { const Z = window.__zauber; Z.sim.yaw += y; Z.simSchritt(0.0001); return Z.waerme(); }, dreh); };
  const grad = [await temp(4), await temp(2), await temp(0.6)], weg = await temp(2, Math.PI);
  check('Thermometer: näher ist wärmer, wegschauen kälter', grad[0] < grad[1] && grad[1] < grad[2] && weg < grad[1], [...grad, weg].join());
  await temp(0.5); await tick(page, 1.5);
  r = await page.evaluate(() => ({ t: document.getElementById('z-warm').textContent, da: !document.getElementById('z-thermo').classList.contains('hidden') }));
  check('Direkt davor steht "Heiß"', r.da && r.t.includes('Heiß'), JSON.stringify(r));
  k = await stell(page, w, 0, 0.6, 1.1);
  await page.mouse.move(k.x, k.y); await page.mouse.down(); await tick(page, 0.04); await page.mouse.up();
  check('Glocke gefunden: das echte Spiel beginnt', await lies(page, `g.phase === 'wort' && !g.uebung && !g.haken.length && localStorage.getItem('zauber_geuebt') === '1'`));
  await page.evaluate(() => { window.__zauber.startSpiel(); window.__zauber.startUeben(); });
  await page.click('#z-ueberspringen');
  check('Das Tutorial lässt sich überspringen', await lies(page, `g.phase === 'wort' && g.dinge.length >= 3`));

  /* -------------------------------------------------- Rätsel 1: Wort ------ */
  r = await lies(page, `({ p: g.phase, n: g.dinge.length, w: g.wort[0].length })`);
  check('Los geht’s: ein Buchstabe je Platz', r.p === 'wort' && r.n === r.w, JSON.stringify(r));
  await page.evaluate(() => { const Z = window.__zauber; Z.startSpiel(Z.WORTE.mittel[0]); });

  // Ding mit dem Finger greifen: freie Blickrichtung suchen
  const greif = async (id) => {
    const d = await lies(page, 'g.dinge.find((e) => e.id === a)', id);
    // Kisten nur von steil oben, sonst reihum
    for (const [w, dist, h] of [[0, 0.6, 1.1], [1.6, 0.6, 1.1], [3.1, 0.6, 1.1], [4.7, 0.6, 1.1], [0, 0.2, 1.3], [3.1, 0.2, 1.3]]) {
      const p = await stell(page, d.pos, w, dist, h);
      await page.mouse.move(p.x, p.y);
      await page.mouse.down();
      if (await lies(page, 'g.gehalten?.ding?.id === a', id)) return true;
      await page.mouse.up();
    }
    return false;
  };
  const trage = async (pos, yaw) => {
    const z = await stell(page, pos, yaw);
    await page.mouse.move(z.x, z.y, { steps: 3 });
    await tick(page);
    await page.mouse.up();
  };

  // zu weit weg
  let d = await lies(page, 'g.dinge[0]');
  let p = await stell(page, d.pos, 0, 3, 1.2);
  await page.mouse.move(p.x, p.y); await page.mouse.down();
  r = await lies(page, `({ g: g.gehalten, t: document.getElementById('z-meldung').textContent })`);
  await page.mouse.up();
  check('Aus drei Metern: "geh näher ran"', !r.g && r.t.includes('näher'), JSON.stringify(r));

  // Kulissen: Kiste nur von oben, Schneewand nur von hinten
  r = await page.evaluate(() => {
    const Z = window.__zauber, g = Z.game;
    g.kulissen = [{ art: 'kiste', pos: [0, 0, 1], yaw: 0 }];
    Object.assign(g.dinge[0], { pos: [0, 0.08, 1], zustand: 'versteckt' });
    return g.dinge[0].id;
  });
  p = await stell(page, [0, 0.08, 1], 0, 1.1, 0.4);
  await page.mouse.move(p.x, p.y); await page.mouse.down();
  let von = await lies(page, '!!g.gehalten'); await page.mouse.up();
  p = await stell(page, [0, 0.08, 1], 0, 0.15, 1.2);
  await page.mouse.move(p.x, p.y); await page.mouse.down();
  let oben = await lies(page, '!!g.gehalten');
  check('Buchstabe in der Kiste: nur von oben zu greifen', !von && oben, JSON.stringify({ von, oben }));

  // Gehaltenes folgt der Kamera
  let vor = await lies(page, '[...g.gehalten.ding.pos]');
  await page.evaluate(() => { const Z = window.__zauber; Z.sim.pos[0] += 0.8; });
  await tick(page);
  let nach = await lies(page, 'g.gehalten.ding.pos');
  check('Gehaltenes kommt mit, wenn sich das Handy bewegt', nach[0] - vor[0] > 0.7, JSON.stringify({ vor, nach }));

  // in die Tasche und wieder heraus
  const t = await page.locator('.z-beutel').boundingBox();
  await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2); await page.mouse.up();
  r = await lies(page, `({ z: g.dinge[0].zustand, c: document.querySelectorAll('.z-chip').length })`);
  check('In die Tasche gezogen: Buchstabe ist verstaut', r.z === 'tasche' && r.c === 1, JSON.stringify(r));
  const c = await page.locator('.z-chip').boundingBox();
  await page.mouse.move(c.x + 20, c.y + 20); await page.mouse.down();
  r = await lies(page, `g.gehalten?.ding === g.dinge[0]`);
  check('Chip anfassen holt ihn direkt an den Finger', r);

  // falscher Platz (leicht/mittel): fällt herunter
  let ziel = await lies(page, `({ pos: g.plaetze.find((s) => s.ch !== g.dinge[0].ch).pos, yaw: g.pult.yaw })`);
  await trage(ziel.pos, ziel.yaw);
  await tick(page, 2);
  r = await lies(page, `({ z: g.dinge[0].zustand, y: g.dinge[0].pos[1], leer: g.plaetze.every((s) => !s.ding) })`);
  check('Falscher Platz: Buchstabe fällt auf den Boden', r.z === 'liegt' && r.leer && r.y < 0.75 && r.y > 0, JSON.stringify(r));

  // Tipp zeigt auf etwas, das weiterhilft
  await page.click('#z-tipp');
  r = await lies(page, '!!g.tipp && g.tipp.pos.every(Number.isFinite)');
  check('💡 Tipp zeigt ein Ziel', r);
  await tick(page, 0.04);
  r = await lies(page, 'g.tipp.ding ? g.tipp.ding.id : 0');
  if (r) {
    await page.click('#z-umzug');
    r = await lies(page, `Math.min(...Z.raum.weg.map((w) => Math.hypot(w[0] - g.tipp.ding.pos[0], w[2] - g.tipp.ding.pos[2])))`);
    check('"Ich komm da nicht dran": schwebt nun, wo das Handy schon war', r < 0.01, r);
  } else check('"Ich komm da nicht dran" wird angeboten', false);
  await page.click('#z-karte');
  await lies(page, 'Z.zeichne()');
  check('🗺️ Karte lässt sich einblenden', await lies(page, 'g.karteAn'));
  await page.click('#z-karte');

  let ok = true;
  for (const [ding, i] of (await lies(page, 'g.dinge.map((e) => [e.id, g.plaetze.findIndex((s) => s.ch === e.ch)])'))) {
    ok = (await greif(ding)) && ok;
    ziel = await lies(page, '({ pos: g.plaetze[a].pos, yaw: g.pult.yaw })', i);
    await trage(ziel.pos, ziel.yaw);
  }
  r = await lies(page, '({ p: g.phase, n: g.dinge.length, h: g.haken.length })');
  check('Wort STERN gelegt: weiter zum Baumschmuck', ok && r.p === 'schmuck' && r.n === r.h && r.n === 3, JSON.stringify({ ok, ...r }));

  /* ------------------------------------------------ Rätsel 2: Schmuck ----- */
  await greif(await lies(page, 'g.dinge[0].id'));
  ziel = await lies(page, 'g.haken.find((h) => h.art !== g.dinge[0].ch)');
  await trage(ziel.pos, ziel.yaw);
  r = await lies(page, 'g.dinge[0].zustand');
  check('Falscher Umriss am Baum nimmt nichts an', r === 'liegt', r);
  for (const [ding, i] of (await lies(page, 'g.dinge.map((e) => [e.id, g.haken.findIndex((h) => h.art === e.ch)])'))) {
    ok = (await greif(ding)) && ok;
    ziel = await lies(page, 'g.haken[a]', i);
    await trage(ziel.pos, ziel.yaw);
  }
  r = await lies(page, '({ p: g.phase, l: g.baum.licht })');
  check('Aller Schmuck hängt: der Baum leuchtet', ok && r.p === 'schatten' && r.l, JSON.stringify({ ok, ...r }));

  /* ----------------------------------------------- Rätsel 3: Schatten ----- */
  let b = await lies(page, 'g.buehne');
  p = await stell(page, b.ding, b.yaw, 1.2, 1.2);
  await tick(page, 0.1);
  check('Der Schatten stimmt nicht von allein', await lies(page, `g.phase === 'schatten'`));
  await page.mouse.move(p.x, p.y); await page.mouse.down();
  for (let i = 0; i < 80; i++) {
    b = await lies(page, 'g.buehne');
    if (b.fertig) break;
    p.x -= Math.min(8, Math.max(2, b.a / 0.009)) * Math.sign(b.a);
    p.y -= Math.max(-8, Math.min(8, b.k / 0.009));
    await page.mouse.move(p.x, p.y);
    await tick(page, 0.02);
  }
  await page.mouse.up();
  r = await lies(page, `({ p: g.phase, s: g.dinge.find((e) => e.art === 'stern')?.id })`);
  check('Wischen dreht das Ding, bis der Schatten ein Stern ist', r.p === 'spitze' && !!r.s, JSON.stringify(r));

  /* ------------------------------------------------- Stern & Geschenk ----- */
  ok = await greif(r.s);
  ziel = await lies(page, '({ pos: [g.baum.pos[0], g.baum.pos[1] + Z.Mod.BAUM_H + 0.05, g.baum.pos[2]], yaw: g.baum.yaw })');
  await trage(ziel.pos, ziel.yaw);
  r = await lies(page, '({ p: g.phase, s: g.baum.stern, g: !!g.paket })');
  check('Stern auf der Spitze: ein Geschenk erscheint', ok && r.p === 'geschenk' && r.s && r.g, JSON.stringify(r));

  let g = await lies(page, 'g.paket');
  p = await stell(page, [g.pos[0], g.pos[1] + 0.32, g.pos[2]], g.yaw, 0.7, 1.1);
  await page.mouse.move(p.x, p.y);
  const dreheHandy = (s) => page.evaluate((n) => {
    const Z = window.__zauber;
    for (let i = 0; i < n; i++) { Z.sim.tasten.add('q'); Z.simSchritt(0.02); Z.update(0.02); }
    Z.sim.tasten.clear();
  }, s);
  await dreheHandy(35);
  check('Drehen ohne Anfassen öffnet nichts', await lies(page, 'g.paket.dreh === 0'));
  await stell(page, [g.pos[0], g.pos[1] + 0.32, g.pos[2]], g.yaw, 0.7, 1.1);
  await page.mouse.down();
  check('Die Schleife lässt sich festhalten', await lies(page, `g.gehalten?.art === 'schleife'`));
  await dreheHandy(35);
  await page.mouse.up();
  await tick(page, 2);
  r = await lies(page, `({ p: g.phase, auf: g.paket.auf, s: Z.sammlung().length, n: localStorage.getItem('zauber_geschenke'),
    t: document.getElementById('z-gabe').textContent })`);
  check('Handy drehen öffnet das Geschenk', r.p === 'ende' && r.auf && r.n === '1' && r.s === 1 && r.t.length > 10, JSON.stringify(r));
  await page.click('#z-nochmal');
  r = await lies(page, '({ p: g.phase, d: g.dinge.length, paket: g.paket, licht: g.baum.licht })');
  check('Noch eine Runde ohne neuen Scan', r.p === 'wort' && r.d > 0 && !r.paket && !r.licht, JSON.stringify(r));

  /* ------------------------------------------------------------ Schwer ---- */
  r = await page.evaluate(() => {
    const Z = window.__zauber, g = Z.game;
    g.diff = 'schwer'; Z.startSpiel(Z.WORTE.schwer[1]);
    return g.dinge.length;
  });
  check('Schwer: zwei Buchstaben zu viel', r === 8, r);

  // Das Rendern: Übungszimmer füllt das Bild
  r = await page.evaluate(() => {
    const Z = window.__zauber, gl = Z.R.gl, q = new Uint8Array(4);
    Z.simSchritt(0.001); Z.zeichne();
    gl.readPixels(gl.canvas.width >> 1, gl.canvas.height >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, q);
    return { q: [...q], e: gl.getError() };
  });
  check('Bild wird ohne WebGL-Fehler gezeichnet', r.q[3] === 255 && r.e === 0, JSON.stringify(r));

  /* --------------------------------------------------------- AR-Betrieb --- */
  // Nachgebaute WebXR-Sitzung: Lage aus einer Testkamera, Tiefe und
  // Flächentreffer per Strahlenschnitt im Übungszimmer.
  const arPage = async (tiefe) => {
    const a = await browser.newPage({ viewport: { width: 400, height: 800 } });
    a.on('pageerror', (e) => check('AR ohne JS-Fehler', false, e.message));
    await a.addInitScript((mitTiefe) => {
      localStorage.setItem('zauber_geuebt', '1');
      const X = window.__xr = { cam: { pos: [0.1, 1.2, 1.1], yaw: 0, pitch: -0.3 }, schub: 0, opts: null, raf: null, da: true, anker: 0 };
      const mat = () => {
        const { pos, yaw, pitch } = X.cam, s = Math.sin(yaw), c = Math.cos(yaw), S = Math.sin(pitch), C = Math.cos(pitch);
        // Welt liegt tiefer als der Startpunkt des Handys (wie bei "local")
        return new Float32Array([c, 0, -s, 0, s * S, C, c * S, 0, s * C, -S, c * C, 0, pos[0] + X.schub, pos[1] - 1.2, pos[2], 1]);
      };
      const P = new Float32Array([2.4, 0, 0, 0, 0, 1.2, 0, 0, 0, 0, -1.005, -1, 0, 0, -0.1, 0]);
      const mal = (m, v) => [0, 1, 2].map((i) => m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2]);
      const schuss = (v) => {
        const m = mat(), dir = mal(m, v);
        const t = window.__zauber.simStrahl([m[12] - X.schub, m[13] + 1.2, m[14]], dir);
        return t && { t: t.t, n: t.n, p: dir.map((q, i) => m[12 + i] + q * t.t) };
      };
      const W = 40, H = 80;
      const frame = {
        getViewerPose: () => (X.da ? { views: [{ transform: { matrix: mat() }, projectionMatrix: P }] } : null),
        getHitTestResults: (q) => {
          const s = schuss([q.o.x, q.o.y, -1]);
          if (!s) return [];
          const n = s.n, h = Math.abs(n[1]) > 0.5 ? [1, 0, 0] : [0, 1, 0];
          return [{ getPose: () => ({ transform: { matrix: new Float32Array([...h, 0, ...n, 0, 0, 0, 1, 0, ...s.p, 1]) } }) }];
        },
        getPose: () => { const m = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, X.schub, 0, 0, 1]); return { transform: { matrix: m } }; },
        getLightEstimate: () => ({ primaryLightDirection: { x: 0.2, y: 0.9, z: 0.1 }, primaryLightIntensity: { x: 1.4, y: 1.2, z: 1 },
          sphericalHarmonicsCoefficients: new Float32Array(27).fill(0.5) }),
        createAnchor: async () => { X.anker++; return { anchorSpace: {}, delete() {} }; },
        getDepthInformation: () => {
          if (!mitTiefe) throw new Error('keine Tiefe');
          const meter = (u, v) => { const s = schuss([(u * 2 - 1) / P[0], (1 - v * 2) / P[5], -1]); return s ? s.t * (1 + (Math.random() - 0.5) * 0.015) : 0; };
          const data = new Uint16Array(W * H);
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) data[y * W + x] = meter((x + 0.5) / W, (y + 0.5) / H) * 1000;
          return { width: W, height: H, data: data.buffer, rawValueToMeters: 0.001, getDepthInMeters: meter,
            normDepthBufferFromNormView: { matrix: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) } };
        },
      };
      const session = Object.assign(new EventTarget(), {
        updateRenderState(o) { Object.assign(session.renderState, o); }, renderState: {}, inputSources: [], environmentBlendMode: 'alpha-blend',
        requestLightProbe: async () => ({}), requestReferenceSpace: async (t) => ({ t }),
        requestHitTestSource: async (o) => ({ o: o.offsetRay.r }),
        requestAnimationFrame: (f) => { X.raf = f; return 1; }, cancelAnimationFrame() { X.raf = null; },
        async end() { session.dispatchEvent(new Event('end')); },
      });
      X.bild = (n = 1) => { for (let i = 0; i < n; i++) { X.zeit = (X.zeit || 1000) + 33; const f = X.raf; X.raf = null; if (f) f(X.zeit, frame); } };
      window.XRWebGLLayer = class { constructor(s, gl) { this.gl = gl; this.framebuffer = null; this.framebufferWidth = 400; this.framebufferHeight = 800; }
        getViewport() { return { x: 0, y: 0, width: this.gl.canvas.width, height: this.gl.canvas.height }; } };
      window.XRWebGLBinding = undefined;
      window.XRRay = class { constructor(o, r) { this.r = r; } };
      window.XRRigidTransform = class {};
      WebGL2RenderingContext.prototype.makeXRCompatible = async () => {};
      Object.defineProperty(navigator, 'xr', { configurable: true, value: {
        isSessionSupported: async (m) => m === 'immersive-ar',
        requestSession: async (m, o) => { X.opts = o; return session; },
      } });
    }, tiefe);
    await a.goto(srv.url + '/zauber.html');
    await a.waitForSelector('#z-ar:not(.hidden)');
    await a.click('#z-ar');
    await a.waitForFunction(() => window.__xr.raf && window.__zauber.ar);
    await a.evaluate(() => {
      const X = window.__xr;
      for (let i = 0; i < 260; i++) { X.cam.yaw = i / 130 * Math.PI * 2; X.cam.pitch = i < 130 ? -0.6 : -0.2; X.bild(); }
    });
    return a;
  };

  let a = await arPage(true);
  r = await a.evaluate(() => ({ o: window.__xr.opts.requiredFeatures, root: window.__xr.opts.domOverlay.root.id,
    z: window.__zauber.raum.zahl, y: window.__zauber.raum.bodenY, zu: document.getElementById('z-fertig').disabled,
    start: document.getElementById('help').classList.contains('hidden') }));
  check('AR startet mit Overlay und Flächensuche', r.o.includes('hit-test') && r.root === 'stage' && r.start, JSON.stringify(r));
  check('AR-Scan über die Tiefe: Boden 1,2 m unter dem Start', Math.abs(r.y + 1.2) < 0.04 && r.z.boden > 60 && r.z.wand > 60 && !r.zu, JSON.stringify(r));
  await a.click('#z-fertig');
  await a.evaluate(() => window.__xr.bild(3));
  await a.waitForFunction(() => window.__zauber.ar.anker);
  r = await a.evaluate(() => {
    const X = window.__xr, Z = window.__zauber;
    X.bild(3);
    const vor = Z.bildpunkt(Z.game.baum.pos), k = [...Z.kam.pos];
    X.schub = 0.4; X.bild(2);                       // ARCore verschiebt seine Karte samt Anker
    const nach = Z.bildpunkt(Z.game.baum.pos);
    return { d: Math.hypot(vor.x - nach.x, vor.y - nach.y), k: Z.kam.pos[0] - k[0], e: Z.R.gl.getError(), t: !!Z.R.tiefe };
  });
  check('Der Anker hält das Spiel fest, wenn ARCore nachbessert', r.d < 1 && Math.abs(r.k) < 0.01, JSON.stringify(r));
  check('Tiefenbild landet fehlerfrei auf der Grafikkarte', r.t && r.e === 0, JSON.stringify(r));

  // Verdeckung: hinter der echten Wand unsichtbar, davor sichtbar
  r = await a.evaluate(() => {
    const X = window.__xr, Z = window.__zauber, g = Z.game, gl = Z.R.gl;
    X.schub = 0; X.cam = { pos: [0.1, 1.2, 0.6], yaw: 0, pitch: 0 }; g.kulissen = []; g.tipp = null;
    g.baum.pos = [50, 0, 50]; g.pult.pos = [50, 0, 50]; g.plaetze = [];
    g.dinge = [Object.assign(g.dinge[0], { modell: 'wuerfel', art2: 'wand', zustand: 'platz' })];
    const probe = (z) => {
      Object.assign(g.dinge[0], { pos: [0.1, 0, z], q: [1, 0, 0, 0] });
      X.bild();
      const q = new Uint8Array(4);
      gl.readPixels(gl.canvas.width >> 1, gl.canvas.height >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, q);
      return q[3];
    };
    // 1-m-Würfel: Vorderseite bei z + 0,5
    return { davor: probe(-1), dahinter: probe(-4) };
  });
  check('Dinge hinter echten Möbeln und Wänden sind verdeckt', r.davor > 200 && r.dahinter < 10, JSON.stringify(r));
  r = await a.evaluate(() => {
    const X = window.__xr; X.da = false; X.bild(60);
    const t = document.getElementById('z-meldung').textContent; X.da = true; X.bild();
    return t;
  });
  check('Lage verloren: freundlicher Hinweis', r.includes('langsam'), r);
  await a.evaluate(() => window.__zauber.ar.session.end());
  r = await a.evaluate(() => ({ p: window.__zauber.game.phase, h: document.getElementById('help').classList.contains('hidden') }));
  check('AR beendet: zurück zur Startseite', r.p === 'start' && !r.h, JSON.stringify(r));
  await a.close();

  a = await arPage(false);
  r = await a.evaluate(() => ({ z: window.__zauber.raum.zahl, y: window.__zauber.raum.bodenY, zu: document.getElementById('z-fertig').disabled }));
  check('Handy ohne Tiefenmessung: Scan klappt über die Flächen', Math.abs(r.y + 1.2) < 0.03 && !r.zu, JSON.stringify(r));
  await a.close();

  /* --------------------------------------------------------- Einbindung --- */
  r = await page.evaluate(() => !!document.querySelector('.game-nav a[href="zauber.html"].active'));
  check('Die Spiel-Navigation enthält den Weihnachtszauber', r);
  await page.goto(srv.url + '/index.html');
  r = await page.evaluate(async () => {
    const { Scores } = await import('./js/lib.js');
    const e = Scores.summary().zauber;
    return { k: !!document.querySelector('.game-card[href="zauber.html"]'), t: e.title, n: e.entries.length };
  });
  check('Landing-Page mit Kachel und Geschenke-Zähler', r.k && r.t.includes('Weihnachtszauber') && r.n === 1, JSON.stringify(r));
} catch (e) {
  check('Test läuft durch', false, e.stack);
} finally {
  await browser.close();
  srv.stop();
}

process.exit(summary() ? 1 : 0);
