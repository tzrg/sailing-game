# 🎮 Tims Game Library

Eine browserbasierte Spielesammlung mit **Landing-Page, Login und
Multiplayer-Vorbereitung**. Alles läuft komplett im Browser
(HTML5 Canvas, Vanilla JS, keine Build-Tools) und wird als
Docker-Container deployt.

- **`index.html` – 🎮 Landing-Page „Tims Game Library"**: Login
  (Registrieren/Anmelden), **nach Genre gruppierte** Spielekacheln
  (Arcade & Action, Racing, Klassiker, Simulation, Lernspiele, Treffpunkt),
  aggregierte **Highscores** aus
  allen Spielen und der **Caterpillars-Multiplayer**-Bereich (Session
  erstellen/beitreten). Login, Sessions und Highscores laufen **vorerst
  komplett lokal** (localStorage) – die Logik ist in `js/lib.js`
  (`Auth`, `Scores`, `Net`) gekapselt, sodass später ein echter
  Railway-Backend-Dienst (feste Konten, gemeinsame Sessions) eingehängt
  werden kann, ohne die Spiele anzufassen.
- **`sail.html` – ⛵ Segelspiel** (siehe unten): physikalisch plausible
  Segelphysik, acht Boote, Regatta mit Bojen-Rundung.
- **`auto.html` – 🏎 Autorennen**: GTA2-artige Top-Down-Sicht durch eine
  Stadt, Driften über die Bremse, sieben Fahrzeuge (Sportwagen,
  Lamborghini, Motorrad, Muscle-Car, Kleinwagen, Krankenwagen, Feuerwehr),
  zwei Strecken (City-Rundkurs, Drift-Parcours), Rundenzeiten +
  Drift-Punkte, Bestzeit je Strecke/Auto.
- **`mtb.html` – 🚵 Mountainbike**: Top-Down-Parcours mit Rampen; über
  Sprünge Saltos (vor/zurück lehnen) und Spins (lenken) – sauber landen
  oder crashen. Drei Räder (Fully-MTB, BMX, Kinderrad), zwei Parcours
  (Waldstrecke, Jumphalle), Trickscore + Bestzeit, optionaler
  „Annoying-Mode“ (Gas durch Wackeln). Steuerung: linke Hälfte lenken +
  lehnen, rechte Hälfte Gas/Bremse.
- **`wurm.html` – 🐛 Raupen · Caterpillars**: rundenbasiertes
  Artillerie-Spiel mit kriechenden Raupen, zerstörbarem Gelände, Wind und
  vielen Waffen (inkl. Baseballschläger, Explosivschaf, Minigun,
  Scharfschütze mit kartenweitem Präzisionsschuss, Kaugummikanone, die
  Gegner für ihren nächsten Zug festklebt, 🍌 Bananenbombe mit fünf
  Filial-Bananen, ✈️ Luftangriff-Bombenteppich auf den anvisierten Punkt,
  🕳️ Maulwurfsbombe – Riesen-Krater, kaum Schaden –, 👉 Schubser für
  den sanften Stoß von der Kante, 🪢 Ninja-Seil zum Schwingen – ←/→
  schaukelt, ▲/▼ kürzt/verlängert, FEUER lässt los, kostet keinen Zug –,
  🥊 Feuerfaust-Uppercut und 🎌 Kamikaze); die 🚀 Panzerfaust segelt mit
  6-fachem Windeinfluss für Trickshots, Streubomben-Bomblets zünden direkt
  beim Aufprall. Dynamit mit 5-s-Lunte,
  4 s Rückzugszeit und manuellem Zünder. Die Raupen richten sich im Stand
  auf wie das Vorbild, kriechen mit Wellen-Gang und tragen Namens- und
  HP-Schilder in Teamfarbe über dem Kopf. Das Land reicht bis an die
  Kartenränder – seitlich prallt man an unsichtbaren Wänden ab, ins Wasser
  fällt nur, wer ein bis unten durchgesprengtes Loch erwischt. 2–6 Teams im
  Hotseat am selben Gerät **oder online** über Lobby/Code (ein Team pro
  Spieler), Querformat-Drehung.
- **`lemminge.html` – 🐭 Lemminge**: Puzzle im Stil des Genre-Klassikers
  (eigenständig umgesetzt). Kleine Kerlchen laufen stur los; per Fähigkeit
  (Kletterer, Schirm, Sprenger, Blocker, Bauer, Graben, Schräg-Graben,
  Buddler) lotst man genug von ihnen zum Ausgang. Zerstörbares Pixel-Gelände,
  vier Level.
- **`gorilla.html` – 🦍 Gorillas**: Bananen-Artillerie über einer
  zerstörbaren Skyline (Hommage an den QBasic-Urahn, eigenständig gebaut).
  Steinschleuder-Steuerung (ziehen &amp; loslassen), Wind, erschrockene
  Sonne; Hotseat oder gegen den Computer, der mit jedem Wurf besser zielt.
  3 Punkte gewinnen, nach jedem Treffer gibt es eine neue Stadt.
- **`mampf.html` – 🟡 Mampf**: Labyrinth-Fresser im Stil des
  Arcade-Urgesteins. Vier Geister mit eigenen Persönlichkeiten (Rufus, Rosa,
  Ziggy, Otto), Kraftpillen mit Geister-Kettenbonus, Tunnel, Level mit
  steigendem Tempo; Highscore zählt für die Bestenliste. Wisch-Steuerung
  auf dem Handy.
- **`maze.html` – 🧩 Super Maze**: prozedural generierte Labyrinthe mit
  Laternen-Nebel (nur die Umgebung ist sichtbar), 3 versteckten Sternen pro
  Level und Zeitlimit. Jedes Level wird größer; Punkte für Ankunft, Sterne
  und Restzeit.
- **`snake.html` – 🐍 Snake**: der Handy-Klassiker. Äpfel fressen, wachsen,
  immer schneller; Bonus-Kirsche alle 5 Äpfel; Modi „Wände tödlich" oder
  „Durchgang" (Wrap). Highscore für die Bestenliste.
- **`td.html` – 🏰 Tower Defense**: endlose Wellen auf einem
  Schlangenlinien-Parcours, drei Schwierigkeitsgrade, einundzwanzig Turmtypen
  (MG, Kanone, Granatkanone, Laser, Flammenwerfer mit Feuerkegel, Raketen,
  Vereiser, Blitzturm, Bestrahlungsturm mit permanenter panzerignorierender
  Verstrahlung, Anti-Boss-Railgun, Hypnoseturm, Fernsehturm (lenkt Zuschauer
  ab und hält sie fest, danach kurz immun), vier passive Buff-Türme
  (Auto-Lader mit Uranmunition/Treibladung, Starkstromaggregat für
  Blitz/Railgun/Laser, Chemiefabrik für Säure/Flammen, Sprengstofffabrik
  für Granaten/Raketen – je der beste Nachbar zählt; geboostete Türme
  tragen sichtbare Buff-Plaketten, gewählte Buff-Türme zeigen ihren
  3×3-Wirkungsbereich), Blitzturm lädt Getroffene statisch auf
  (3 s langsamer, +30% Kinetik-Schaden),
  Unwahrscheinlichkeitskanone, Säureschleuder, Windmaschine, Goldmine,
  Kommandozentrale),
  je vier Ausbaustufen – die letzte sündhaft teuer als Endgame-Goldsink.
  Nur die Kommandozentrale ist **endlos ausbaubar** (jede weitere Stufe
  wird extrem teuer, Nuke + Orbital-Laser wachsen mit); beide Superwaffen
  treffen Bosse 3-fach und ignorieren jede Panzerung.
  🧸 **Kids-Modus** (☰-Menü, gespeichert): alle Türme werden zu Spielzeug –
  Kartoffelkanone, Pupsmaschine, Riesenflitsche, Juckpulver-Werfer,
  Oma-Parfüm-Zerstäuber & Co., inklusive Spezialisierungen (aus der
  Taktischen Nuke wird die 🎊 Mega-Konfettibombe) und Hilfe-Tipps –
  reine Optik, identische Spielwerte.
  Abschüsse (Todesstoß-Regel) und Schaden werden pro Turm und Turmart
  gezählt; die 📊-Statistik im Menü zeigt den Turmarten-Vergleich, wer
  welche Monsterart erlegt hat und die Spiel-Historie: jedes Ergebnis
  (Game Over oder aufgegeben) wird mit Welle, Kills, Schaden und Top-Turm
  gespeichert – lokal und eingeloggt in der Datenbank (Slot td_history).
  Die jüngsten 12 Partien tragen ihre komplette Statistik mit sich
  (Turmarten-Tabelle + Kill-Matrix) und lassen sich in der Historie per
  Antippen aufklappen – auch auf der **Landing-Page** unter 🏆 Highscores
  („Deine letzten Tower-Defense-Partien", eingeloggt vom Server, sonst
  lokal).
  Späte Wellen bringen Resistenzler (Feuer-, Laser- und Blitz-resistent),
  die einen Waffen-Mix erzwingen. Schadensarten + **Panzerung** (Kinetik/Laser
  knacken sie, Säurepfützen der Säureschleuder ätzen sie aktiv weg, die
  Kanonen-Hohlladung trifft sie ×4), pro Turm einmalige **Spezialisierungen** (Spezialmunition,
  Schaden-oder-Reichweite, mehr Kettenziele, breiterer Feuerkegel) und die
  Kommandozentrale (3 Stufen) schaltet **☢️ Nuke** und **🛰️ Orbital-Laser**
  frei (je 1× pro Welle, Upgrades machen beide stärker). Der Spielstand wird
  zwischen den Wellen automatisch gespeichert (eingeloggt auch in der
  Datenbank). Höchste Welle zählt für die Bestenliste.

- **`clonk.html` – ⛏️ Klonk · Goldrausch**: Hommage an Clonk 4 / Clonk
  Planet (eigenständig umgesetzt) mit dem vollen Standard-Baukasten.
  Drei Modi: **⛏️ Buddeln** (Standard – offenes Spiel ohne Gegner und
  Zeitlimit, Blau steigt jederzeit per Tastatur mit ein: Koop, die
  Kamera merkt das), **🤖 Solo gegen die KI** oder **👥 2 Spieler** als
  Wettkampf an **einer Tastatur** (WASD+Q/E/F gegen
  Pfeiltasten+M/Komma/Punkt/N). Jedes Team hat **zwei Clonks**
  (Wechsel-Taste), eine Hütte, eine 🛒 Lore und eine 🏭 Chemiefabrik.
  Grabrichtungen wie im Original: **senkrecht runter**, **waagerecht**
  (wirklich flach – perfekt für Schienenstollen) und mit dem Joystick
  **schräg abwärts** im freien Winkel; **nach oben gräbt kein Clonk** –
  zurück ans Licht führen Lehmbrücken, Klettern oder der Grubenlift
  (der auch alles mitnimmt, was auf seinem Korb liegt); beim Graben "schwimmt"
  der Clonk durchs Material, solange vorn etwas Grabbares ist
  (waagerechte Stollen tragen zuverlässig). **🎯 Werfen kann man alles**:
  💣 explodiert, 💰 ⚫ 🪵 🧱 fliegen im Bogen und bleiben liegen (Gold
  direkt in die Lore werfen!); Wurfgut wechseln mit R/M bzw. der
  🎯-Taste, die Wurf-Taste zeigt die Auswahl. Freigelegte Zellen werden
  über der ursprünglichen Oberfläche Himmel, darunter Stollen – keine
  dunklen Flecken mehr im See nach Sprengungen. Die Welt ist
  **prozedural erzeugt und in alle Richtungen unendlich**: sie besteht aus
  128×128-Chunks, die beim Weiterlaufen aus der Weltsaat nachwachsen
  (in beide Richtungen, auch ins Negative) und weit hinter dem Spieler
  wieder freigegeben werden. **Nach unten hat sie keinen Boden mehr**:
  ganz oben eine **dicke Erdzone** (~380 px reines Schaufelrevier),
  darunter wechseln sich **Felsschichten und Erdbänder** ab – nach unten
  wird der Fels dichter (bis ~80 %), aber es bleiben immer Bänder zum
  Weiterbuddeln. **Granitsohle und Grundgestein gibt es nicht mehr**, man
  kann also endlos in die Tiefe (der Grubenlift bohrt sich ohne Ende
  hinunter, durch Fels und Erz nur langsamer). Die Bodenschätze wachsen
  als **organisch verzweigte
  Adern** (mäandernde Flöze mit Seitenarmen) und werden **nach unten
  immer fetter** – von kleinen Nestern dicht unter der Grasnarbe bis zu
  riesigen Mutterlagern in der Tiefe (ab ~2600 px Tiefe bleibt es bei
  dieser Fettstufe, damit der Berg zwischen den Adern nicht verschwindet).
  Dazu **⚫ Kohleflöze**, **🪨 Eisenerz**
  (nur sprengbar), Sandtaschen, **Seen** in echten Mulden (der Spiegel
  wird beim Erzeugen so weit gesenkt, bis das Becken beidseits
  geschlossen ist – sonst stünde am Ufer eine Wand aus Wasser in der
  Luft; frisch erzeugte Chunks wecken außerdem alles, was Luft unter
  oder neben sich hat), weite **Kavernen** als Baugrund
  für Stollen- und Lorenanlagen und **Lavaseen**; Wasser & Lava
  **fließen** (Zellautomat), Sand rieselt nach, und
  **Lava + Wasser = Stein**. Die Kamera zeigt die volle Kartenbreite und
  scrollt vertikal mit, je tiefer ihr grabt. Die Bewegung ist bewusst
  glattgebügelt: der Kollisionskörper ist eine **Kapsel** (schmale Füße
  für Hänge, breiterer Rumpf, Kopf-Streifzone für enge Stollen), ein
  **einzelner Pixel trägt niemanden** mehr, es gibt **Coyote-Time** nach
  der Kante, kleine Kanten nimmt man im Flug mit, an Wänden hält man sich
  **erst im Fallen** fest (Anspringen bleibt Anspringen) und wer
  verschüttet wird, **schiebt sich selbst frei**. Ansonsten bewegt man
  sich wie im Original:
  laufen, springen, **klettern**, an Decken **hangeln**,
  **schwimmen & tauchen** mit Atem-Anzeige (Ertrinken inklusive),
  in Lava verbrennt man (Wasser löscht). **Graben** in alle Richtungen
  (Fels sprengt nur der 💣 Feuerstein),
  **🧱 Lehmbrücken** aus vergrabenen Lehmklumpen (Benutzen-Taste
  unterwegs, mit Sprungtaste als Rampe, trägt auch übers Wasser).
  **Bäume** lassen sich sprengen oder fackeln ab (Feuer springt über)
  und geben 🪵 Holz; **Wipfe** buddeln durchs Erdreich, **Vögel** ziehen
  ihre Kreise und **🐟 Fische** schwimmen im See (und weichen Clonks
  aus). Wie im Original trägt ein Clonk nur **4 Stücke** – ist die Hand
  voll, bleibt alles Weitere **liegen**. Die **🛒 Lore** (24 Plätze, alle
  Güterarten) ist das Transportmittel und wie im Original ein **Fahrzeug
  zum Anfassen**: die Benutzen-Taste am Wagen greift zu (✋), dann hängt
  die Lore starr am Clonk und lässt sich **schieben und ziehen** (auch
  bergauf), nochmal drücken lässt los. Dagegenlaufen schiebt sie
  ebenfalls – in beiden Fällen läuft sie **im Lauftempo des Clonks** vor
  ihm her (volle Lore bremst, auf Schienen rollt sie leichter), statt
  wie früher davonzuschießen. Dazu Liegengebliebenes
  aufsammeln lassen, Zeug hineinwerfen oder von oben hineinfallen
  lassen; an der Hütte kippt sie ab – Gold in die Kasse, der Rest ins
  **📦 Basis-Lager**, aus dem Werke und Handel schöpfen (und aus dem man
  sich einzeln wieder eindeckt).
  Komplette Wirtschaft im **🛒 Basis-Menü** an der eigenen Hütte
  (Taste B/K bzw. 🛒): **Produktion** aus eigenen Rohstoffen
  (🔥 Hochofen 🪨+⚫ → 🔩 · 🪚 Sägewerk 🪵 → 2 🪜 · Schienenschmiede
  🪜+🔩 → 4 🛤 · 🏭 Chemiefabrik 🔩 → 3 💣 / ⚫ → 2 💣 / 2 🪵 → 1 💣),
  **Kaufen** gegen abgeliefertes Gold (Feuerstein, Lehm, Holz, Kohle,
  Metall, Schienen, zusätzliche Lore, Windrad) und **Verkaufen** von
  Rohstoffen – Gold ist Währung *und* Spielziel zugleich. Das
  **🌬️ Windrad** liefert Strom: Hochofen doppelte Ausbeute, Grubenlift
  bohrt schneller. **🛤 Schienen** legt man unterwegs mit der
  Benutzen-Taste; darauf rollt die Lore schnell und bleibt im Gleis. Die **Lore** rollt Hänge hinab,
  sammelt Klumpen und kippt an der eigenen Hütte ab. Dazu zuschaltbare
  **Katastrophen** (normal/wild/aus): 🌧 Regen füllt Senken mit Wasser,
  🫨 Erdbeben und ☄️ Meteore. **🌋 Vulkane sieht man kommen**: erst
  rumort und raucht es, dabei schiebt sich ein **Felskegel mit Krater**
  sichtbar aus dem Boden, dann bricht der Schlot auf – Lava quillt über
  den Kraterrand und läuft die Hänge hinunter, glühende Brocken schlagen
  als Lava ein, Ascheschwaden steigen auf. Ist der Vulkan gerade nicht
  im Bild, blinkt am Bildrand ein 🌋-Zeichen in seine Richtung; der Berg
  bleibt danach als neues Stück Landschaft stehen.
  **🔊 Ton & Musik** werden live im Browser synthetisiert
  (`js/sfx.js`, Web Audio – keine Audiodateien): Grabgeräusch,
  Explosionen, Gold, Kasse, Förderturm-Brummen, Regen, Grollen und
  Vulkanausbruch, dazu eine ruhige Bergbau-Musik (Bass, gezupftes
  Arpeggio, Flötenmelodie), die bei Katastrophen Perkussion dazunimmt.
  Was weit außerhalb des Bildausschnitts passiert, hört man leiser oder
  gar nicht. Der 🔊-Knopf in der Werkzeugleiste schaltet alles stumm,
  im ☰-Menü lässt sich die Musik getrennt abschalten – beides wird im
  Browser gemerkt. Die **Kamera** folgt dem Geschehen (solo
  reingezoomt, zu zweit bleiben beide im Bild, ＋/－ zoomt), 📱 Mobile
  mit **virtuellem Joystick** (bewegen: seitlich laufen, oben
  springen/klettern, unten abtauchen/abseilen/Lift bohren – **gegraben
  wird mit der ⛏️-Taste**, Richtung vom Joystick, gehaltene Tasten
  leuchten; die gedrehte Bühne nutzt dvh-Einheiten, damit hinter der
  mobilen Browserleiste nichts verschwindet)
  plus Aktionstasten (🔄 🏭 ⛏️ 💣) und automatischer ⟳
  Querformat-Drehung; im 2-Spieler-Modus bekommt Blau einen **eigenen
  Joystick samt Tasten** (Tablet quer aufstellen). Menü-Optionen als
  Button-Reihen (in der gedrehten Bühne lesbarer als native Selects).
  **💾 Spielstände** über das Menü: Weltsaat plus alle **veränderten
  Chunks** (RLE-gepackt) – der Rest wächst deterministisch nach;
  eingeloggt im Server-Slot `/api/save/clonk`
  (geräteübergreifend), sonst lokal im Browser. Das Spieltempo läuft
  bewusst leicht gedrosselt (GAME_SPEED 0.8). Die KI gräbt nach Gold,
  bringt es heim, sprengt Felsadern frei, kauft nach und wirft auch mal
  einen Feuerstein.
  Jedes Team hat außerdem einen **🏗 Grubenlift** (Förderturm wie im
  Clonk-Objektpaket): der **breite Stahlkorb** (25 px) ist begehbare
  Plattform und nimmt die Lore bequem mit, **bohrt** auf ⛏️/↓ den Schacht
  nach unten – **ohne Ende** und
  durch Fels und Erz nur langsamer –, fährt auf ⤒ zurück nach oben und schaufelt
  dabei nachgerieselten Sand beiseite; erbohrtes Gold, Kohle und Erz fällt
  direkt in den Korb. Am Joystick genügt *ungefähr* hoch/runter
  (senkrecht schlägt seitlich), und wer den Lift bedient, bleibt dabei im
  Korb stehen statt von der Plattform zu laufen. Wer zuerst das Spielziel erreicht (5/8/12 Gold)
  oder nach 5 Minuten vorne liegt, gewinnt.

- **`kart.html` – 🏁 Kart-Rennen**: ein 3D-Rennen im Stil der großen
  Kart-Vorbilder (eigenständig gebaut, ohne Fremdbibliotheken). Die
  Strecke ist eine echte 1024×1024-Karte mit Oberflächen-Info, die per
  **Mode-7-Projektion** zeilenweise in Perspektive gezeichnet wird – wie
  beim SNES-Urahn; darüber liegen **Billboard-Sprites** (Karts, Bananen,
  Panzer, Item-Boxen, Bäume, Schilder), die mit derselben Projektion
  einsortiert werden, dazu Himmelsverlauf, parallaxe Hügelkette und
  Distanznebel. **Drei Fahrer** mit eigenen Fahrwerten: 🦊 **Flitzfuchs**
  (ausgewogen), 🐻 **Brummbär** (schwer, höchster Topspeed, schiebt
  andere beiseite) und 🐸 **Hüpfer** (leicht, beschleunigt stark, beste
  Kurvenlage). **Drift mit Mini-Turbo**: Drifttaste in der Kurve halten,
  die Funken werden blau und dann orange, Loslassen gibt den Schub.
  **Item-Boxen** verteilen acht Gadgets: 🍌 Banane (fällt nach hinten),
  🛢️ Öllache (das Kart verliert die Haftung und schlittert), 🐢 grünen
  Panzer, 🚀 **Lenkrakete** (sucht sich den Vordermann und zieht ihm
  hinterher), 🎳 **Rollkugel** (schwer, prallt von den Banden ab, walzt
  alles um – auch den eigenen Werfer), 🍄 Pilz (Turbo), 🧪 **Schrumpfer**
  (alle anderen werden klein, langsam und lassen sich überrollen) und
  ⚡ Blitz – wer hinten liegt, zieht die besseren Items.
  **Zwei Strecken**: der grüne 🌳 Wiesenring und die kurvige 🌵 Wüstenpiste
  (eigenes Thema mit Sand, Kakteen, Felsen und orangem Himmel), beide
  komplett von **Banden** gesäumt: man schrammt an ihnen entlang und
  verliert Tempo, von der Strecke fliegt aber niemand mehr.
  Dazu **Boost-Felder**, Gras und Sand als Bremse,
  Randsteine, ein **Raketenstart** bei perfektem Gasgeben, Rempeln nach
  Gewicht, **KI-Gegner** mit Gummiband, Platzierung, Runden- und
  Bestzeit (zählt für die Bestenliste), Minimap, Countdown und
  Zielwertung. Eingestellt werden Fahrer, Gegnerzahl (0–3) und Runden
  (1/3/5). Steuerung: Pfeiltasten/WASD, Leertaste = Item, Shift =
  Drift; 📱 Touch mit einem **analogen Lenkfeld** links (Daumen aufsetzen und
  ziehen – der Einschlag folgt stufenlos, der Aufsetzpunkt ist geradeaus) und
  🚀 🛑 ↩ 🎁 rechts, beide Gruppen über dem unteren Rand, damit Androids
  Dreh-Knopf nicht auf dem Gashebel liegt, plus Querformat-Drehung. Motorsound, Effekte **und Musik** werden live im
  Browser synthetisiert: ein treibender Renn-Beat (152 bpm, stampfender
  Viervierteltakt, laufender Bass, Offbeat-Stabs und eine nervöse Melodie
  über d-Moll–B♭–F–C), der in der **letzten Runde** auf 168 bpm anzieht
  und eine Oktave höher spielt. Der 🔊-Knopf schaltet alles stumm, im
  ☰-Menü lässt sich die Musik getrennt abstellen (beides wird gemerkt).

- **`rechnen.html` – 🧮 Rechen-Rallye**: ein Lernspiel zum Kopfrechnen auf
  dem Stand der **2. Klasse**. Der Aufgaben-Generator kennt rund zwanzig
  Aufgabenarten – Plus und Minus im Zahlenraum bis 100 (mit und ohne
  Zehnerübergang), Verdoppeln/Halbieren, Zehnerzahlen, das kleine
  Einmaleins (erst 2/5/10, dann 3/4, dann 6–9), Teilen ohne Rest,
  Platzhalter-Aufgaben (`12 − ☐ = 3`), Rechenketten und kleine
  **Sachaufgaben** mit Emojis. Jede **Stufe** schaltet eine neue Art frei;
  gerechnet wird überwiegend mit dem zuletzt Gelernten, älterer Stoff
  kommt zur Wiederholung dazwischen – so wird es Schritt für Schritt
  schwerer. **Nach fünf richtigen Aufgaben** geht es eine Stufe weiter
  (14 Stufen). **Punkte** gibt es je nach Stufe, dazu Zuschläge für eine
  **🔥 Serie** ohne Fehler und für schnelles Rechnen (⏱ Zeitbonus,
  abschaltbar); der Punkte-Rekord und die höchste Stufe zählen für die
  Bestenliste. In der **🏁 Rallye** hat man drei ❤️ Leben – bei einem
  Fehler wird das richtige Ergebnis gezeigt –, im Modus **🧘 Üben** kann
  nichts passieren. Eingegeben wird über einen großen **Zahlenblock**
  (oder die Tastatur: Ziffern, Rücktaste, Enter), dazu Konfetti,
  freundliche Klänge und eine Auswertung am Ende. Startstufe (1/4/8) und
  Spielart stehen im ☰-Menü.

- **`wither.html` – 💀 Wither-Duell**: ein Duell in der **Ego-Perspektive**
  (Moorhuhn-Prinzip) gegen den brennenden **Wither** – nach einer
  Kinderzeichnung, deshalb lodert das Ungetüm in Orange, Gelb und Pink statt
  in Kohlegrau. Links unten das **🛡️ Schild**, rechts unten die
  **🏹 Armbrust**: zielen, schießen, nachladen (0,72 s), Treffer auf einen
  der **drei Schädel** zählen doppelt. Der Haken ist die **Regeneration** –
  der Wither heilt sich ständig, jeder Treffer unterbricht die Heilung nur
  kurz (0,45 s). Man muss ihn also in den Pausen zwischen seinen Angriffen
  schnell und oft treffen. Angegriffen wird mit **💥 Wither-Schädeln**
  (heranfliegende Geschosse, perspektivisch wachsend) und ab Stufe 3 mit
  **🔥 Feueratem**. Das Schild blockt beides, aber solange es oben ist, wird
  nicht nachgeladen – und ein **perfekter Block** kurz vor dem Einschlag lädt
  die Armbrust sofort wieder. Man hat **drei ❤️ Leben**; wer den Wither auf
  null bringt, kommt eine **Stufe** weiter: mehr Leben beim Gegner, mehr
  Heilung, häufigere Angriffe, mehr Schädel gleichzeitig (ab Stufe 4 zwei, ab
  Stufe 8 drei) und schnellere Geschosse. Punkte gibt es pro Treffer und für
  jede geschaffte Stufe; Punkte-Rekord und höchste Stufe zählen für die
  Bestenliste. Die ganze Darstellung ist **Klötzchen-Grafik**: Schädel,
  Rippenkäfig, Schulterbalken, Armbrust und Schild entstehen als
  Pixelvorlagen (ein Pixel = ein Block) mit Körnung sowie Licht- und
  Schattenkanten, werden einmal in Offscreen-Canvas gemalt und danach nur
  noch ungeglättet skaliert. Die Arena im **Nether-Look** – Felskämme mit
  Glühstein, blubbernder Lavasee mit Wellenkämmen, Basaltsäulen und eine
  Netherziegel-Plattform in Blockperspektive – wird als zwei feste Ebenen
  vorgerendert; pro Bild kommen nur Lava, Asche, Glut und Flammen dazu.
  Sound (Armbrust, Spannen, Treffer, Blocken, Feuer) wird live synthetisiert.
  Steuerung: **Maus/Finger** zum Zielen und Schießen, rechte Maustaste oder
  🛡️-Knopf fürs Schild; Tastatur: **Pfeiltasten/WASD** zielen,
  **Enter/F** schießen, **Leertaste** Schild. Schwierigkeit (leicht/normal/
  hart) und Startstufe (1/3/5) stehen im ☰-Menü.

- **`zauber.html` – 🎄 Weihnachtszauber**: ein **AR-Suchspiel für Kinder**.
  Die Weihnachtsdinge stehen im **Kamerabild des echten Zimmers**; man geht
  mit dem Handy herum. Zuerst wird das Zimmer **gescannt**: Boden, Möbel und
  Wände werden live zu einer 3D-Karte (über 🗺️ als Puppenstube zu sehen).
  Dann folgt eine Rätselkette: **Buchstaben** aus Lebkuchen finden (manche
  stecken in einer Kiste oder hinter einer Schneeburg und sind nur von oben
  oder hinten zu sehen) und am Pult zum Weihnachtswort ordnen →
  **Baumschmuck** an den passenden Umriss am Tannenbaum hängen → Glasscherben
  drehen, bis ihr **Schatten ein Stern** ist → Stern auf die Baumspitze →
  **Geschenk** öffnen: Schleife festhalten und das Handy drehen. Gegriffen
  wird mit dem Finger; Gehaltenes folgt dem Handy, zwei Finger drehen und
  holen heran, die 🎒 Tasche sammelt. Beim ersten Mal führt ein **Tutorial**
  zum Mitmachen durchs Greifen, Tragen und Suchen. Gesuchtes **leuchtet**, und
  ein **Heiß/Kalt-Thermometer** (mit Vibration) sagt, ob man näher kommt. Drei
  Stufen, 💡 Tipps, Vorlesen.
  **Scheiben und Spiegel** täuschen ein zweites Zimmer vor. Dagegen hilft
  dreierlei: Alles hinter großen Wandflächen fliegt aus der Karte, Fenster
  lassen sich beim Scannen markieren (🪟), und „🙈 Ich komm da nicht dran“
  (nach 💡) holt ein Ding dorthin, wo das Handy schon war.
  **Voraussetzung:** Chrome auf Android mit ARCore, HTTPS. Genutzt wird WebXR
  (Flächensuche, Tiefe, Anker, Lichtmessung – alles außer der Flächensuche
  ist optional). Kamerabilder verlassen das Handy nicht. Safari auf dem iPhone
  kann das nicht; ohne AR gibt es ein Testzimmer (auch Grundlage der Tests).

- **`flug.html` – ✈️ Flugsimulator**: eine **Cessna** über europäischer
  Landschaft, in **echtem 3D**. Die Welt misst 15 × 15 km: Hügel, ein
  Patchwork aus Feldern (Wiese, Acker, Raps, Stoppel), Wälder, ein See,
  vier Dörfer mit Kirchtürmen, eine Straße und eine **Stadt mit Hochhäusern**
  bis über 200 m – dazu der Flugplatz mit **1300-Meter-Piste** (Mittellinie,
  Schwellenbalken, Befeuerung), Rollweg, Vorfeld, zwei Hangars, Tower und
  Windsack. **Flugmechanik:** Auftrieb und Widerstand aus Anstellwinkel und
  Staudruck (inkl. induziertem Widerstand), Propellerschub, Luftdichte nach
  Höhe, **Strömungsabriss** bei 16° mit wegkippender Nase, Längs-, Richtungs-
  und Rollstabilität mit Dämpfung, Schiebe-Roll-Moment und ein Fahrwerk aus
  drei gefederten Rädern mit Rollreibung, Bremse und Bugradlenkung. Die
  Abrissgeschwindigkeit liegt bei ~49 kt, mit vollen **Klappen** (0/10/20/30°)
  bei ~41 kt; gestartet wird nach gut 15 s Rollstrecke, gestiegen mit rund
  800 ft/min. Gesteuert wird mit **Höhen-, Seiten- und Querruder**, Gashebel
  und Trimmung. **Zwei Sichten:** Cockpit mit vollem Instrumentenbrett
  (Fahrtmesser mit Farbbögen, künstlicher Horizont, Höhenmesser, Variometer,
  Kurskreisel mit Schiebekugel, Drehzahlmesser, Hebel für Gas/Klappen/Trimm)
  oder Verfolgerkamera von hinten. **Crashdetektion:** zu hartes Aufsetzen
  (über 4,5 m/s), Flügel- oder Propellerberührung, Einschlag im Gelände und
  Kollision mit Gebäuden. **Landungen werden bewertet** – Sinkrate,
  Abstand zur Mittellinie, Aufsetzzone und Querlage ergeben die Punkte für
  die Bestenliste. Im ☰-Menü: Startposition (Piste, Anflug aus 5 km, über
  der Stadt), Wind (ruhig/böig) und Sicht. 📱 Touch: der linke Daumen hat
  nur den Steuerknüppel (nach unten ziehen = Nase hoch, wie am Steuerhorn),
  der rechte Gashebel, Seitenruder ↰ ↱ sowie Klappen, Bremse und Sicht.
  Gerendert wird über einen **eigenen kleinen WebGL-Kern** (`js/gl3d.js`) –
  ohne Bibliothek und ohne Build-Schritt, passend zum Rest der Sammlung.

Gemeinsame Struktur: jedes Spiel hat sein `js/<spiel>.js` und seine
`<spiel>.html`, teilt sich `style.css` und die „Spiel wechseln“-Navigation
(🏠 führt zurück zur Landing-Page). Neue Spiele lassen sich analog ergänzen.

**Gruppen:** Landing-Page und „Spiel wechseln“-Navigation sind nach Genre
sortiert – 🕹️ Arcade & Action, 🏁 Racing, 👾 Klassiker, 🌍 Simulation,
🧠 Lernspiele (und auf der Landing-Page 💬 Treffpunkt fürs Forum). Ein neues
Spiel gehört in **beide** Listen: als `<section class="game-group">`-Kachel in
`index.html` und als `<a class="game-link">` in der passenden `.nav-group`
jeder Spiel-Seite.

---

## ⛵ Segelspiel

Ein browserbasiertes 2D-Segelspiel mit vereinfachter, aber physikalisch
plausibler Segelphysik.

## Spielprinzip

- Der Wind kommt aus einer Himmelsrichtung – einstellbar über die **Windrose**
  oben rechts (ziehen = Richtung, Abstand von der Mitte = Stärke). Optional
  wandert der Wind langsam von selbst.
- Das Boot ist in der Bildschirmmitte, die Welt bewegt sich darunter.
- Das Gewässer wird **prozedural generiert**. Im ☰-Menü wählbar: **See**
  (geschlossenes Ufer, einstellbare Seegröße) oder **offenes Meer**, jeweils
  mit Reglern für **Inseldichte** und **Inselgröße**; „Neue Karte“ erzeugt
  damit eine neue Welt. Mit Land kann man kollidieren – wer aufläuft, kommt
  über „⚓ Freikommen“ ein paar Bootslängen vor der Küste wieder frei
  (im Rennen kostet das 10 Strafsekunden, die auch das Geisterboot nach
  vorn springen lassen).
- **Sieben Bootstypen** (Dropdown im ☰-Menü): wendige, kipplige **Jolle**,
  ein großes, träges, schnelles **Kielboot** mit wenig Abdrift, eine
  gemütliche **Ketsch** (Zweimaster-Cruiser mit Kajüte; Besan läuft auf
  der Großschot, gutmütig steif und kentersicher), ein
  pfeilschneller **Katamaran**, der nur widerwillig wendet, die foilende
  **Moth** (hebt ab ~3 kn aus dem Wasser, Widerstand bricht ein – kentert
  aber blitzschnell nach Lee *und*, wenn beim Foilen der Segeldruck fehlt,
  nach Luv), ein **Piratenschiff** (Dreimaster mit 3×3 Rahsegeln und
  Vorsegeln; Rahen lassen sich nur begrenzt brassen – am Wind chancenlos,
  auf raumen Kursen majestätisch; **jedes der elf Segel wird einzeln
  getrimmt**, und statt Spinnaker gibt es „💥 Breitseite“: Kanonen nach
  beiden Seiten, deren Treffer **Krater in die Inseln sprengen**) und ein
  **Floß** mit absichtlich katastrophalen Segeleigenschaften.
- **Kentern**: Jolle, Katamaran und Moth gehen bei zu viel Krängung
  (Starkwind + zu dichte Schoten) um. „🔄 Aufrichten“ bringt das Boot
  wieder hoch – im Rennen für 10 Strafsekunden.
- **Spinnaker** (außer Floß): über den **Spi-Regler** neben den Schoten
  stufenlos setzen (hochziehen) und bergen (runterziehen); er steht nur bei
  achterlichem Wind. **Autotrim** stellt Schoten optimal und fährt den Spi
  automatisch je nach Kurs aus bzw. ein (mit Hysterese); manuelles Trimmen
  schaltet Autotrim ab.
- **Regattamodus** (🏁): über die Startlinie, drei nummerierte Bojen in
  Reihenfolge **umrunden** (echte Rundung über den überstrichenen
  Peilwinkel – geradeaus durch die Zone reicht nicht; ein goldener
  Fortschrittsbogen zeigt, wie viel Umlauf noch fehlt), zurück über die
  Ziellinie. Die Uhr startet beim
  Startlinien-Durchgang und stoppt im Ziel; **Bestzeiten** werden pro Karte
  und Bootstyp im Browser gespeichert. Der Kurs wird deterministisch aus dem
  Karten-Seed erzeugt (Bojen liegen immer im Wasser). Nummerierte **Pfeile am
  Bildschirmrand** zeigen zu allen ausstehenden Bojen; die Bestzeit-Fahrt
  wird aufgezeichnet und segelt beim nächsten Versuch als halbtransparentes
  **Geisterboot** mit.
- **Zoom** (＋/－ links bzw. Tasten `+`/`-`): herauszoomen, um Kurs, Ufer
  und Inseln zu überblicken.

## Steuerung (Touch, zwei Finger gleichzeitig möglich)

| Bereich | Geste | Wirkung |
|---|---|---|
| Linke Bildschirmhälfte | horizontal ziehen | Ruder (loslassen = mittschiffs) |
| Rechte Bildschirmhälfte | vertikal ziehen | beide Schoten: hoch = dichtholen, runter = fieren |
| Schot-Regler (unten rechts) | ziehen | Groß- und Fockschot einzeln trimmen |
| Windrose (oben rechts) | ziehen | Windrichtung + Windstärke |

Desktop: Pfeiltasten `←`/`→` Ruder, `↑`/`↓` beide Schoten; Maus funktioniert wie ein Finger.

## Physikmodell

Vereinfachtes, aber real begründetes Modell (siehe z. B. die üblichen
Lift/Drag-Ansätze für Segelphysik):

- **Scheinbarer Wind** = wahrer Wind − Bootsgeschwindigkeit; er treibt die Segel an.
- Groß- und Vorsegel stellen sich frei in die Anströmung, die **Schot begrenzt
  den Baumwinkel**. Aus dem Anstellwinkel α folgen Auftrieb `CL ≈ c·sin(2α)`
  (mit Strömungsabriss) und Widerstand `CD ≈ CD0 + k·sin²(α)`,
  Kraft = `½·ρ·A·C·v²`.
- Der Rumpf hat **geringen Längs- und hohen Querwiderstand** (Kielwirkung) –
  daraus ergeben sich Vortrieb und eine kleine realistische Abdrift.
- Direkt gegen den Wind gibt es keinen Vortrieb („im Wind“) – man muss kreuzen.
  Vor dem Wind treibt hauptsächlich der Widerstand das Boot (Segel weit fieren!).
- Krängung wird aus der Querkraft berechnet (aktuell nur visuell).

## Lokal starten

Der Node-Dienst liefert die Spiele **und** die API/WebSocket aus:

```bash
npm install
npm start
# -> http://localhost:8080
```

Ohne Datenbank läuft der Server im **In-Memory-Modus** (Konten/Highscores
gehen bei Neustart verloren), sonst sagt man ihm per `DATABASE_URL` eine
Postgres-Datenbank. Mit Docker:

```bash
docker build -t tims-game-library .
docker run --rm -p 8080:8080 tims-game-library
# -> http://localhost:8080
```

Rein statisch (nur die Spiele, ohne Login/Online) geht weiterhin, z. B.
`python3 -m http.server 8080 --directory public` – die Seite fällt dann
automatisch in den lokalen Offline-Modus (localStorage, Hotseat).

## Deployment auf Railway (sailinggame.conut.de)

1. Repo auf GitHub pushen (dieser Stand).
2. Auf [railway.com](https://railway.com): **New Project → Deploy from GitHub repo**
   → dieses Repo wählen. Railway erkennt das `Dockerfile` automatisch
   (zusätzlich per `railway.json` festgelegt) und startet den Node-Dienst.
3. **Postgres hinzufügen:** im Projekt **New → Database → Add PostgreSQL**.
   Railway legt die Variable `DATABASE_URL` an. Im Web-Service unter
   **Variables** sicherstellen, dass `DATABASE_URL` referenziert ist
   (`${{Postgres.DATABASE_URL}}`) – dann speichert der Server Konten,
   Tokens und Highscores dauerhaft. Die Tabellen legt er beim Start selbst an.
4. Im Service unter **Settings → Networking → Public Networking** eine Domain
   erzeugen (zum Testen) und dann **Custom Domain** `sailinggame.conut.de`
   hinzufügen.
5. Beim DNS-Anbieter von `conut.de` einen **CNAME**-Eintrag anlegen:
   `sailinggame` → auf den von Railway angezeigten Zielhost
   (z. B. `xyz.up.railway.app`). Railway stellt das TLS-Zertifikat automatisch aus.
6. `PORT` setzt Railway selbst; der Server liest sie. Solange keine
   `DATABASE_URL` gesetzt ist, läuft alles trotzdem (nur nicht persistent).

## Struktur

```
server/            Node-Backend (Express + ws + pg)
  index.js         HTTP/REST, statische Dateien, WebSocket-Aufhängung
  db.js            Speicher: Postgres oder In-Memory (Konten, Tokens, Scores)
  rooms.js         Caterpillar-Sessions: Lobby + Relay (host-autoritativ)
package.json       Node-Manifest (npm start -> server/index.js)
public/            statische Spielesammlung
  index.html       🎮 Landing-Page (Login, Highscores, Multiplayer)
  sail.html        ⛵ Segeln
  auto.html        🏎 Autorennen
  mtb.html         🚵 Mountainbike
  wurm.html        🐛 Raupen · Caterpillars (inkl. Online-Lobby)
  lemminge.html    🐭 Lemminge (Puzzle)
  gorilla.html     🦍 Gorillas (Bananen-Artillerie)
  mampf.html       🟡 Mampf (Labyrinth-Arcade)
  maze.html        🧩 Super Maze (prozedurale Labyrinthe)
  snake.html       🐍 Snake (Klassiker)
  clonk.html       ⛏️ Klonk · Goldrausch (Clonk-Hommage, 2 Spieler)
  kart.html        🏁 Kart-Rennen (Mode-7-Rennspiel mit Items)
  rechnen.html     🧮 Rechen-Rallye (Lernspiel Kopfrechnen, 2. Klasse)
  wither.html      💀 Wither-Duell (Ego-Shooter gegen den Wither)
  flug.html        ✈️ Flugsimulator (Cessna in 3D, WebGL)
  zauber.html      🎄 Weihnachtszauber (AR-Suchspiel, WebXR)
  style.css
  js/
    lib.js         Auth + Scores (Server mit localStorage-Fallback)
    landing.js     Landing-Page: Login-UI, Highscores/Bestenliste
    netclient.js   kleiner WebSocket-Client für Online-Sessions
    main.js        Segeln: Spielschleife, Eingabe, Kollision
    boat.js        Segeln: Bootsphysik + Windmodell + Bootstypen
    race.js        Segeln: Regattakurs, Zeitnahme, Bestzeiten
    terrain.js     Segeln: prozedurales Gelände (Value-Noise)
    render.js      Segeln: Canvas-Rendering, Windrose, HUD
    util.js        Segeln: Vektor-/Winkel-Helfer
    auto.js        Autorennen (komplett in einer Datei)
    mtb.js         Mountainbike (komplett in einer Datei)
    wurm.js        Raupen · Caterpillars + Online-Netzcode
    lemminge.js    Lemminge (Pixel-Gelände, Lauf-KI, Fähigkeiten, Level)
    gorilla.js     Gorillas (Skyline-Maske, Wurfphysik, Computer-Gegner)
    mampf.js       Mampf (Labyrinth, Geister-KI, Highscore)
    maze.js        Super Maze (Backtracker-Generator, Nebel, Sterne)
    snake.js       Snake (Grid, Wachstum, Bonus, zwei Modi)
    clonk.js       Klonk (Material-Maske, Graben/Klettern, Feuersteine)
    sfx.js         Klonk: synthetische Geräusche + Musik (Web Audio)
    kart.js        Kart-Rennen (Mode-7-Renderer, Fahrphysik, Items, KI)
    rechnen.js     Rechen-Rallye (Aufgaben-Generator, Punkte, Stufen)
    wither.js      Wither-Duell (Ego-Perspektive, Armbrust/Schild, Level)
    gl3d.js        kleiner WebGL-Kern (Matrizen, Quaternionen, Meshes)
    flugwelt.js    Flugsim: Gelände, Flugplatz, Stadt, Cessna-Modell
    flug.js        Flugsim: Flugmechanik, Instrumente, Kameras, Steuerung
    zauber.js      Weihnachtszauber: Rätsel, Greifen, WebXR, Testzimmer
    zauberraum.js  Weihnachtszauber: 3D-Karte, Stellplätze, Verstecke
    zaubermodelle.js  Weihnachtszauber: alle 3D-Modelle und Texturen
    zaubergrafik.js   Weihnachtszauber: Licht, Schatten, Verdeckung
    vendor/        three.js (gekürztes Bündel, MIT) und Schrift A–Z
Dockerfile
railway.json
```

## Tests

`npm test` führt die komplette Suite aus (`test/run-all.mjs`):

- **`test/api.test.mjs`** – Backend-API: Konten (Registrierung mit
  Proof-of-Work, Login, Honeypot), Scores + Top-10-Bestenliste,
  Spielstand- und Historien-Slots, Auth-/Validierungs-Wächter.
- **`test/landing.test.mjs`** – Landing-Page im Headless-Browser (10 Checks):
  Datenbank-Warnbanner im In-Memory-Modus, aufklappbare Top-10-Liste,
  Spiel-Historie – und die **Genre-Gruppierung**: alle Kacheln liegen in
  genau einer Gruppe, keine doppelt, und die „Spiel wechseln“-Navigation
  im Spielmenü führt dieselben fünf Gruppen ohne leere Reihe.
- **`test/td.test.mjs`** – Tower Defense komplett (95+ Checks) über den
  Test-Hook `window.__td`: Spezialisierungen, Flammen-/Strahlenkegel,
  Superwaffen, Windmaschinen-Regel, Querformat-Eingaben, Stufe-4-Ausbau,
  Resistenzen, Railgun/Hypnose, Fernsehturm, Kids-Modus,
  Abschuss-/Schadenszähler, Statistik, Spiel-Historie und der
  Spielstand-Roundtrip über einen Seiten-Reload.
- **`test/clonk.test.mjs`** – Klonk (163 Checks) über den Test-Hook
  `window.__clonk`: alle Materialien (inkl. Wasser/Lava/Sand/Kohle/Erz),
  bodenlose Tiefe (Gelände und Erdbänder noch 60 000 px tief, nirgends
  Granit/Grundgestein), Granit-Sprengfestigkeit als Materialregel,
  alle Produktionsrezepte (Hochofen, Sägewerk, Schienenschmiede,
  Chemiefabrik), Kaufen/Verkaufen und Windrad-Strom, Schienenbau +
  Lorenfahrt, Fische, Graben inkl. Fels-Stopp, Sprengungen legen
  Gold frei, Einsammeln/Abliefern/Sieg, K. o./Respawn samt
  Mannschafts-Übergabe, Klettern, Hangeln, Schwimmen/Atem,
  Lava-Verbrennung, Lava+Wasser=Stein, rieselnder Sand, Lehmbrücken,
  Lore (Schiebetempo, Anfassen/Ziehen/Loslassen), Grubenlift (begehbarer
  Korb, bohren/hochfahren, explosionsfest, breit genug für die Lore,
  Joystick-Schrägbedienung),
  Chemiefabrik-Rezepte (Kohle/Holz/Gold), Baum→Holz, Wipfe,
  Katastrophen (Meteor/Erdbeben/Regen), Vulkane (Warnphase, wachsender
  Kegel mit Krater, überlaufende Lava, Ende des Ausbruchs), Ton
  (Audio-Engine, Effektsounds, Dauergeräusche, Entfernungs-Lautstärke,
  Musik-Scheduler, 🔇-Schalter samt Merken), Clonk-Wechsel, Solo-KI,
  Touch-Joysticks (beide Teams, 2P-Layout, ⛏️-Taste statt Stick-runter
  zum Graben), Graben aus dem Grubenlift, Hochgrab-Verbot (wie im
  Original), tragfähige Waagerecht-Stollen, Wurf-Inventar (Wechsel,
  Auto-Auswahl, Wieder-Aufsammeln), Hintergrund-Regel im See,
  Buddel-Modus (Standard, offen, Koop-Kamera), Menü-Button-Reihen,
  Spielstand-Roundtrip (RLE-Maske, localStorage), Kamera/Zoom und die
  Querformat-Drehung.
- **`test/kart.test.mjs`** – Kart-Rennen (83 Checks) über den Test-Hook
  `window.__kart`: Streckenaufbau (Asphalt/Gras/Randstein/Boost/Sand,
  Startaufstellung), Countdown, Gas/Bremse/Lenken, Gras als Bremse,
  Boost-Felder, Drift mit Mini-Turbo, Banden (niemand fährt hindurch),
  zweite Strecke (eigene Linienführung, Thema, Deko, KI-Runden),
  Item-Boxen samt Nachschub, alle acht Gadgets (Banane, Öl, Panzer,
  Lenkrakete mit Zielsuche, Rollkugel mit Abprall, Pilz, Schrumpfer,
  Blitz) und ihre Wirkung,
  gewichtsabhängiges Rempeln, Streckenposten beim Verlassen der Karte,
  Rundenzählung inklusive Falschfahrer-Regel, Platzierung, Zieleinlauf
  mit Bestzeit im Speicher, KI-Rennen über eine Minute (Rundenzeiten,
  Streckentreue), Fahrerwahl, Menü-Optionen, Ton- und Musikschalter
  (Musik startet erst beim Rennstart, zieht in der letzten Runde an und
  verstummt im Ziel), Querformat, die
  Mode-7-Darstellung selbst sowie das Handy-Layout: analoges Lenkfeld
  (anteiliger Einschlag, Rückstellung, richtige Achse in der gedrehten
  Bühne) und genug Abstand von Gashebel und Lenkfeld zur unteren
  Bildschirmecke.

- **`test/rechnen.test.mjs`** – Rechen-Rallye (37 Checks) über den
  Test-Hook `window.__rechnen`: der Aufgaben-Generator wird über alle
  Stufen geprüft (ganzzahlige Ergebnisse, nie negativ, Zahlenraum bis
  100/120, Division immer ohne Rest) und **4000 Aufgaben werden
  nachgerechnet**; dazu Sach- und Platzhalter-Aufgaben, Punkte- und
  Serienlogik, Stufenaufstieg nach fünf richtigen Aufgaben, mehr Punkte
  auf höheren Stufen, Zeitbonus, Leben und Rundenende samt Bestwert,
  Übungsmodus ohne Leben, Zahlenblock und Tastatur, Konfetti,
  Menü-Optionen, Tonschalter sowie die Einbindung in Navigation,
  Landing-Page und Highscore-Übersicht.

- **`test/wither.test.mjs`** – Wither-Duell (43 Checks) über den Test-Hook
  `window.__wither`: die Level-Kurve (mehr Leben, mehr Heilung, kürzere
  Angriffspausen, mehr Schädel, Feueratem ab Stufe 3) samt
  Schwierigkeitsfaktor, Armbrust und Nachladezeit, Kopftreffer als Crit,
  Trefferzonen (Schädel/Körper/daneben), die Regeneration und ihre
  Unterbrechung durch Treffer, Wither-Schädel als Geschosse (geblockt,
  ungeblockt, perfekter Block lädt sofort nach), Schild-Regeln (kein
  Nachladen mit erhobenem Schild), Feueratem, drei Leben bis zum
  Spielende mit Rekord im Speicher, Stufenaufstieg, Eingabe über Zeiger,
  Knöpfe und Tastatur, Menü-Optionen, Tonschalter, Querformat, die
  gezeichnete Darstellung des Ungetüms sowie die Einbindung in
  Navigation, Landing-Page und Highscore-Übersicht.

- **`test/flug.test.mjs`** – Flugsimulator (55 Checks) über den Test-Hook
  `window.__flug`: Aufbau der Welt (sieben Meshes, ebener Flugplatz über die
  ganze Piste, See und Hügel, Stadt mit Hochhäusern über 150 m), Aerodynamik
  (Auftrieb über den Anstellwinkel samt Abriss, Abrissgeschwindigkeit im
  Cessna-Bereich, Wirkung der Klappen, dünnere Luft mit der Höhe), Startlauf,
  Abheben und Steigrate, Eigenstabilität im Geradeausflug, Wirkung von
  Quer-, Seiten- und Höhenruder in beide Richtungen, Überziehen, Bremse,
  ein kompletter Anflug bis zur bewerteten Landung mit Rekord im Speicher,
  die Bruchfälle (zu hartes Aufsetzen, Hochhaus, Hang), beide Kameras,
  kein falsches „Gelandet“ beim Einfedern auf der Piste (geprüft von
  30 bis 144 Hz), der Handy-Ablauf (schon im Hilfefenster drehen, starten,
  nach Bruch per Knopf neu anfangen),
  Tastatur (Gas, Klappen, Sicht), Touch-Knüppel (Richtung, Seitenruder
  beim rechten Daumen), Menü-Optionen samt Wind,
  Tonschalter, Querformat, das gerenderte Bild (Himmel oben, Landschaft
  unten) und das gezeichnete Instrumentenbrett sowie die Einbindung in
  Navigation, Landing-Page und Highscore-Übersicht.

- **`test/zauber.test.mjs`** – Weihnachtszauber (48 Checks) über den Test-Hook
  `window.__zauber`: Raumkarte (auch verrauscht und winzig), Tutorial, Thermometer, ein kompletter
  Durchlauf mit echten Zeiger-Eingaben im Testzimmer und der AR-Betrieb gegen
  eine nachgebaute WebXR-Sitzung (mit und ohne Tiefenmessung, Anker,
  Verdeckung, verlorene Lage). Ein echtes Handy ersetzt das nicht.

Jede Datei startet ihren eigenen Server (In-Memory, `POW_BITS=4`) auf einem
zufälligen Port und einen Headless-Chromium via Playwright. Playwright wird
als npm-Paket aufgelöst; ist keines installiert, greifen die Systempfade der
Entwicklungs-Umgebung. Eigener Browser-Pfad: `TEST_CHROMIUM=/pfad/zu/chromium`.

## Persistenz auf Railway (wichtig!)

Der Server speichert **nur dann dauerhaft**, wenn die Umgebungsvariable
`DATABASE_URL` gesetzt ist. Ohne sie läuft er im **In-Memory-Modus**: alles
Serverseitige (Konten, Logins, Server-Spielstände, Spiel-Historie, Forum,
Bestenliste) geht bei **jedem Deploy oder Neustart verloren** – die
Landing-Page zeigt dann ein ⚠️-Warnbanner, und `/api/health` antwortet mit
`"store": "memory"` statt `"store": "postgres"`.

Einrichtung auf Railway:

1. Im Projekt **„+ New“ → „Database“ → „Add PostgreSQL“** hinzufügen.
2. Im Spiel-Service unter **Variables** eine Variable `DATABASE_URL` anlegen
   und als Wert die Referenz `${{Postgres.DATABASE_URL}}` eintragen (Railway
   bietet die Referenz beim Tippen an).
3. Redeploy. Im Deploy-Log muss `Speicher: postgres` stehen, und
   `https://<domain>/api/health` liefert `{"ok":true,"store":"postgres"}`.

Die Tabellen legt der Server beim Start selbst an (`CREATE TABLE IF NOT
EXISTS`), eine Migration ist nicht nötig. Lokale Browser-Daten (eigene
Bestwerte, lokaler Spielstand) sind davon unabhängig und bleiben immer.

## Multiplayer / Backend

Der Node-Dienst bietet:

- **Konten** (`/api/register`, `/api/login`, `/api/me`, `/api/logout`):
  feste Benutzerkonten, Passwörter mit scrypt gehasht, Bearer-Token.
- **Community** (`/api/forum/*`, `/api/feedback`, Seite `forum.html`):
  Forum (Themen + Antworten) und Feedback-Formular, beides **nur für
  eingeloggte Nutzer** (401 ohne Token) und mit Schreib-Rate-Limit.
  Feedback sieht jeder Nutzer nur von sich selbst; Admins (Namen in der
  Env-Variable `ADMIN_USERS`, kommasepariert) sehen alle Einsendungen.
  Rendering strikt über textContent -> kein XSS über Beiträge.
- **Spam-/Bot-Schutz** (`server/security.js`): Die Registrierung verlangt einen
  **Proof-of-Work** (SHA-256 mit führenden Null-Bits – im Browser < 1 s, für
  Massen-Bots teuer; per `POW_BITS` einstellbar), plus ein **Honeypot**-Feld
  und **Rate-Limits pro IP** (Registrieren 6/10 min, Login 12/5 min,
  Challenge 40/5 min). Login gleicht die Antwortzeit für unbekannte Namen an
  (kein User-Enumeration), der Chat und das Eröffnen von Runden haben eine
  Flut-Bremse. Dazu ein paar Sicherheits-Header (`nosniff`, `X-Frame-Options`
  usw.). Für stabile Challenges über Neustarts hinweg optional `APP_SECRET`
  als Env setzen.
- **Highscores** (`/api/scores`, `/api/leaderboard`): die Spiele speichern
  ihre Bestwerte weiterhin lokal; nach dem Login lädt die Landing-Page sie
  hoch und zeigt eine globale Bestenliste.
- **Spielstände** (`/api/save/:game`, ein Slot pro Nutzer und Spiel, nur
  eingeloggt): Tower Defense sichert zwischen den Wellen automatisch –
  immer lokal (localStorage) und zusätzlich in der Datenbank, sodass der
  Spielstand auf anderen Geräten weiterläuft. `data: null` löscht den Slot
  („Neues Spiel"/Game Over).
- **Caterpillar-Online-Sessions** über WebSocket (`/ws`): der **Host
  simuliert autoritativ** und schickt ~20×/s Snapshots (Würmer, Projektile,
  Wind, Zug, sowie Krater-Ereignisse fürs zerstörbare Gelände). Gäste
  erzeugen aus dem gemeinsamen Seed dasselbe Gelände und schicken nur ihre
  Eingaben, wenn sie am Zug sind. Der Server ist dabei reiner Relay +
  Session-Register (Räume sind flüchtig).
- **Open-Games-Browser & Chat**: eingeloggte Spieler sehen offene Runden
  live, eröffnen selbst welche (mit oder ohne **Passwort**) und treten per
  Klick oder Code bei. Ein kleiner **Ingame-Chat** (WebSocket-Relay) läuft in
  Lobby und Match; eingehende Nachrichten erscheinen als kurze Toasts.
- **Robuste Verbindung**: Ein App-Ping alle 20 s hält die WebSocket-Verbindung
  frisch (Proxys kappen sie sonst bei Inaktivität, z. B. während ein Mitspieler
  überlegt). Räume **überleben kurze Abbrüche** – wer rausfliegt (auch der Host)
  verbindet sich automatisch neu und bekommt Platz und Host-Rolle zurück; eine
  verwaiste Runde wird erst nach 30 min entsorgt. So kann eine Partie über
  Stunden laufen.

Der Ablauf: Auf der Landing-Page **Online-Lobby öffnen** (nur für angemeldete
Spieler) oder direkt mit **Code beitreten** → die Lobby läuft in `wurm.html`
(eine WebSocket-Verbindung bleibt vom Browser über die Lobby bis ins Match
bestehen). Der Host startet, sobald alle da sind. Ohne erreichbaren Server
fällt alles automatisch auf den lokalen Offline-Modus zurück
(localStorage-Konten, Hotseat am selben Gerät).

## Ideen für später

- Weitere Bootstypen (`BOAT_TYPES` in `boat.js`: Masse, Segelflächen,
  Widerstände, Drehfreudigkeit, Steifigkeit pro Typ).
- Echte Bojen-Rundung (Seite vorgeben), Strafen, Geisterboot der Bestzeit.
- Wenden/Halsen-Feedback, Sound. (Mehrspieler, Login & Bestenlisten sind für
  Caterpillars umgesetzt – als Nächstes ließe sich das auch auf die anderen
  Spiele ausweiten, z. B. Live-Rennen.)
