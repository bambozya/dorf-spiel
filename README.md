# Younes' Dorf

Ein Dorf-Spiel, ausgedacht von Younes (12): Felder bestellen, Bäume fällen, eine Brücke über den Fluss bauen, auf dem Markt handeln, Häuser einrichten, im Hafen angeln, in der Grotte kämpfen und mit Pferden oder Fahrrädern unterwegs sein. Es gibt eine normale Ansicht, eine 3D-Ansicht und eine Karte.

## Spielen und Server starten

Das Spiel läuft online mit mehreren Spielern. Dafür gibt es einen kleinen Spielserver in `server/` (Node 18 oder neuer, eine Abhängigkeit: `ws`). Er liefert die Spieldateien aus und hält unter `/ws` die Verbindung zu allen Spielern: Passwort, wer gerade online ist, und den gemeinsamen Spielstand.

```sh
cd server
npm install
cp .env.example .env     # DORF_PASSWORD und DORF_OWNER_TOKEN eintragen
npm start                # http://127.0.0.1:8787
npm test                 # Rauchtest
```

- `DORF_PASSWORD`: das Dorf-Passwort, das alle Spieler einmal eingeben. Der Browser merkt es sich.
- `DORF_OWNER_TOKEN`: wer die Seite einmal mit `?owner=<Token>` öffnet, ist danach auf diesem Gerät Besitzer (Admin-Knopf, Bannen).
- `DORF_MAX_PLAYERS`: wie viele gleichzeitig ins Dorf dürfen (Standard 30).
- `DORF_FLIGHT_CODE`: der Code, mit dem man am geheimen Flughafen selbst ein Flugzeug fliegen darf. Der Server prüft ihn (Groß- und Kleinschreibung egal, höchstens 6 Versuche pro Minute). Ist er leer, kann niemand fliegen.
- Der ganze Spielstand liegt in `server/data/db.json`: der gemeinsame (Brücke, Hafen, Häuser, Stände, Haus-Codes, Bann-Liste), die Uhr und der persönliche Spielstand jedes Spielers (`players/<Kennung>`). Der Browser behält nur eine Kopie als Reserve.

Die Anleitung für den eigenen Server (systemd-Dienst, Reverse-Proxy, Aktualisieren, Sicherung) liegt lokal im Ordner `deploy/`, der nicht im Repository ist.

Gegen alte Browser-Caches hängt der Server an jede Stylesheet- und Skript-Adresse in `index.html` eine Prüfsumme des Dateiinhalts (`?v=…`). So laden alle Browser nach einem Deploy automatisch die neuen Dateien; `index.html` selbst wird nie gecacht. Ein Tab, der während eines Deploys offen bleibt, lädt sich beim Wiederverbinden einmal neu, weil der Server seine Build-Kennung mitschickt.

Spieler müssen sich nicht registrieren: jedes Gerät bekommt beim ersten Besuch eine zufällige Kennung (localStorage), daraus macht der Server die Spieler-Kennung.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `index.html` | Markup: Canvas, HUD-Panels, Dialoge, Skript-Reihenfolge |
| `css/style.css` | Alle Styles |
| `js/config.js` | Konstanten, Welt-Maße, Gegenstände, Häuser, Stände, Zufall |
| `js/world.js` | Karte des Dorfs aufbauen (Wege, Zäune, Bäume) |
| `js/state.js` | Spielstand: Standardwerte, Laden, Speichern (localStorage) |
| `js/sprites.js` | Pixel-Sprites und gezeichnetes Gemüse |
| `js/draw-figures.js`, `js/draw-buildings.js` | Figuren, Pferde, Häuser, Scheune, Laden |
| `js/input.js` | Tastatur, Touch-Stick, Buttons |
| `js/logic.js` | Spiellogik: Bewegung, Kollision, Tagesablauf, Händler |
| `js/hud.js` | Anzeigen, Toasts, Dialoge, Figur-Editor |
| `js/interior.js`, `js/building.js`, `js/kitchen.js`, `js/garages.js` | Häuser von innen, Bauen, Möbel |
| `js/views.js`, `js/terrain.js`, `js/bike-3d.js`, `js/effects.js` | Normal-, 3D- und Kartenansicht, Boden, Bäume, Licht, Animationen |
| `js/workshop.js`, `js/harbor.js`, `js/grotto.js`, `js/barn.js`, `js/barn-sacks.js` | Werkstatt, Hafen und Meer, Grotte und Kampf, Scheune |
| `js/online.js`, `js/online-shared.js`, `js/player-stalls.js`, `js/admin.js`, `js/ban.js` | Online-Modus (siehe unten) |
| `js/house-sync.js` | Häuser für alle: Etagen, Garage, Aussehen, Strom und Wasser werden über den Server abgeglichen |
| `js/chat.js` | Chat: Gruppenchat für alle und private Gespräche |
| `js/players.js` | Spielerliste (wer ist online), Schenken und Tauschen zwischen Spielern |
| `js/tailor.js` | Schneiderei im Marktdorf |
| `js/winter.js` | Winter (Dezember bis 20. März, oder `?winter=1` / `?winter=0`): Schnee (nicht auf der Glücksinsel), Weihnachtsbäume, Rentiere, Gewächshaus |
| `js/portal.js` | Geheimer Raum unter dem Brunnen und die Spezialwelt hinter dem Portal |
| `js/race.js` | Autorennen in der Spezialwelt, Wettautomat, Autofarben und Tuning |
| `js/plots.js` | Eigene Gebiete in der Spezialwelt, Bauplan-Laden und Attraktionen |
| `js/polar.js` | Polarwelt (Boot vom Hafen, nur im Winter) mit Schneeballschlacht |
| `js/island.js` | Glücksinsel: große Stadt mit Straßen, Verkehr, Autohaus, Jobs, Hochhäusern und kaufbaren Häusern |
| `js/crime.js` | Verbrechen und Polizei auf der Glücksinsel: Totenköpfe, Streifenwagen, Festnahme |
| `js/planes.js` | Sechs berühmte Flugzeuge als 3D-Modelle (Dreiecke), gezeichnet von oben, in der 3D-Sicht und im Flug |
| `js/airport.js` | Gefängnis-Pausenhof, Edes Karte und der geheime Flughafen |
| `js/flight.js` | Fliegen: Pilot und Mitflieger, Absturz, Flugansicht über Dorf, Meer und Insel |
| `js/vilcar.js` | Geheimer Garagen-Bug: mit dem Inselauto ins Heimatdorf und dort fahren |
| `js/xmas.js` | Großer Weihnachtsbaum auf dem Marktplatz mit einem Geschenk für jeden Spieler |
| `js/wishes.js` | Umfrage-Schild in der Spezialwelt: Wünsche fürs Spiel abgeben |
| `js/ghost.js` | Der „nervige Geist“ (unsichtbar, schwebt durch Wände) |
| `js/commands.js` | Knopf „Befehle“: Abkürzungen wie `#Polarwelt`, `#Insel`, `.bet`, `%Markt(Name)` |
| `js/moments.js` | Erfolgsmomente und der Fernseher |
| `js/net.js` | Verbindung zum Spielserver: Passwort-Fenster, Anwesenheit, gemeinsamer Spielstand |
| `js/main.js` | Start und Spielschleife |
| `server/` | Spielserver (Node + ws) mit Rauchtest |

Die Skripte sind klassische Skripte und teilen sich einen globalen Scope. Die Reihenfolge in `index.html` ist deshalb wichtig: `config.js` zuerst, `main.js` zuletzt. Globale Namen: `state` (Spielstand), `player`, `ground`/`solid`/`fence` (Kacheln der Außenwelt), `MAP_W`/`MAP_H`/`TILE`.

Formatierung mit [Prettier](https://prettier.io) (`.prettierrc` liegt bei):

```sh
npx prettier --write "js/*.js" css/style.css
```

## Glücksinsel

Wer innerhalb von 10 Sekunden fünfmal in die Scheune hinein- und wieder hinausgeht, wird von einem Wirbelwind auf die Glücksinsel geweht (Admins: Befehl `#Insel`). Zurück geht es mit der Fähre am Steg im Süden.

- **Stadt:** 20 Häuserblöcke mit Straßen (Rechtsverkehr, Zebrastreifen), Gehwegen und Fußwegen durch die Blöcke, Stadtpark, Fußgängerzone, Strand. Bewohner laufen auf den Gehwegen, Autos, Taxis und Busse fahren durch die Stadt und halten für Fußgänger.
- **Arbeiten:** Pizzeria, Blumenladen und Post liefern aus (je schneller, desto mehr Trinkgeld), Supermarkt-Kasse (rechnen), Café und Eisdiele (Bestellungen zusammenstellen), Autowerkstatt (Reihenfolge merken), Taxizentrale (nur mit eigenem Auto). Alle drei Schichten steigt man eine Stufe auf, bis +100 % Lohn.
- **Autohaus:** Kleinwagen 9.000, Kombi 12.000, Geländewagen 18.000, Sportwagen 50.000 Glücksmünzen, Farbe frei wählbar. Autos fahren auf Straßen, Parkplätzen und Bürgersteigen (Laternen sind im Weg); die Ansicht zoomt beim schnellen Fahren heraus. Leertaste hupt.
- **Wohnen:** Sechs Häuser mit rotem Schild sind zu verkaufen (12.000 bis 40.000). Jedes Haus gehört nur einem Spieler (Sammlung `ihomes` auf dem Server). Mit eigenem Haus landet man nach dem Scheunen-Wirbel vor der Haustür und kann dort schlafen.
- Autos, Erfahrung und eigenes Haus stehen im persönlichen Spielstand unter `isl`. Andere Spieler sehen, wer gerade welches Auto fährt.
- Auf der Insel gibt es nur die normale Sicht und die Karte, keine 3D-Sicht.
- **Straßenlaternen:** Wer mit Schwung dagegen fährt, knickt sie um. Am nächsten Morgen (oder nach zwei Minuten) stehen sie wieder.
- **Garagen-Bug:** Wer mit dem eigenen Auto langsam gegen ein Tor der Autowerkstatt fährt, steht in der dunklen Garage vor einem Zahlenschloss. Mit dem geheimen Code landet das Auto im Heimatdorf (`state.vcar`) und fährt dort überall, wo man laufen kann; im Dorf geht dabei nichts kaputt. Zurück auf die Insel holt man es im Autohaus.
- **Verbrechen und Polizei:** Leute schlagen (N, auf dem Handy „Faust“), Fußgänger umfahren oder andere Autos rammen ist verboten. Das eigene Auto bleibt heil, die Autos der Bewohner bekommen Beulen, qualmen und sind nach drei Treffern Schrott. Ein Zeuge ruft sofort die Polizei, oben rechts stehen 1 bis 10 Totenköpfe (je schlimmer, desto mehr; einen Polizisten umfahren gibt mindestens 7). Streifenwagen jagen dich. Hält einer an, steigt ein Polizist aus, und erreicht er dich, ohne dass du ihn umfährst, wirst du festgenommen: Strafe (50 bis 6.000 Münzen) und ein paar Sekunden Zelle. Ab 7 Totenköpfen kommt fast die ganze Inselpolizei und die Polizisten sind schneller als du. Wer lange genug außer Sicht der Polizei bleibt (oder sich im eigenen Inselhaus versteckt), ist die Totenköpfe los. In der Polizeiwache neben dem Rathaus kann man sich stellen und zahlt dann nur die Strafe. Solange man gesucht wird, fährt die Fähre nicht. Die Polizei läuft nur im eigenen Browser; die anderen Spieler sehen deine Totenköpfe über deinem Namen.

## Weihnachten und Umfrage

- **Weihnachtsbaum:** Ab dem 24. Dezember (Zeit in Berlin, der Server entscheidet) steht unten in der Mitte des Marktplatzes im Heimatdorf ein großer Weihnachtsbaum. Darunter liegt für jeden Spieler, der je online war (jeder mit Spielstand unter `players`), ein Geschenk mit 10.000 Glücksmünzen. Öffnen kann es nur sein Besitzer, und nur einmal; der Server merkt sich das in `_server/xmas<Jahr>`. Der Baum steht bis zum 6. Januar. Wer sein Geschenk bis dahin nicht ausgepackt hat, findet es danach weiter auf dem Marktplatz. Zum Testen tut `DORF_XMAS_TODAY=JJJJ-MM-TT` so, als wäre heute dieser Tag.
- **Umfrage:** In der Spezialwelt (Portalraum, dann durchs Portal) steht rechts neben dem Rennstrecken-Schild ein gelbes Schild „Umfrage“. Dort gibt man Wünsche und Kommentare ab (höchstens 400 Zeichen, 5 pro 10 Minuten). Sie liegen nur auf dem Server in `_server/wishes` und stehen auch im Server-Log. Jeder sieht seine eigenen; wer als Besitzer angemeldet ist (`?owner=…`), sieht am Schild alle und kann sie löschen.

## Geheimer Flughafen

Er steht auf keiner Karte. So kommt man hin:

1. Auf der Glücksinsel ein Verbrechen begehen und sich festnehmen lassen.
2. Wenn die Zellentür aufgeht, „Sitzen bleiben“ wählen. Kurz darauf ist Hofgang.
3. Auf dem Pausenhof mit Ede in der Ecke reden. Er erzählt vom Flughafen.
4. Durchs Tor zurück zur Wache. Jetzt liegt Edes Karte im Rucksack: antippen, in die Hand nehmen und hüpfen. Man landet am Flughafen.

Am Flughafen stehen sechs Flugzeuge: Cessna 172, Douglas DC-3, Lockheed Super Constellation, Boeing 747, Concorde und Airbus A380. Einsteigen geht nur in der 3D-Sicht an der Treppe:

- **Selbst fliegen** braucht den Flugcode (`DORF_FLIGHT_CODE`).
- **Mitfliegen** geht ohne Code, sobald jemand im Cockpit sitzt. Mitflieger können nichts steuern und bleiben auch nach einem Neustart im Flugzeug, bis der Pilot zum Flughafen zurückkehrt.

Im Flug: W/A/S/D lenken, R steigen, E sinken, L zurück zum Flughafen, N Absturz. Zwischen Dorf, Flughafen und Insel liegt Meer. Über einer Stadt zoomt die Ansicht etwas heraus.

Ein Absturz im Dorf macht nichts kaputt. Auf der Insel kommt man ins Gefängnis und zahlt zur Strafe noch den Schaden an der Stadt. Wer Mitflieger an Bord hat, zahlt jedem 100 Glücksmünzen.

Die Flüge laufen über die öffentlichen Sammlungen `flights`, `flightpax` und `flypay`.

## Steuerung

| Taste | Aktion |
|---|---|
| W / A / S / D | laufen |
| ← → / Maus | umschauen (3D) |
| Leertaste | springen / aufstehen |
| E | benutzen: Tür, Stand, Bett … |
| N | mit dem Schwert zuschlagen / Schneeball werfen (Polarwelt) |
| P | Möbel tragen |
| B | bauen (im Haus) |
| X | Möbel wegräumen |
| Q | Samen wechseln |
| V | Sicht wechseln |
| H | Tasten-Legende an/aus |
| C | Chat öffnen / schließen |

## Hinweis zum Online-Modus

Die Online-Dateien (`online.js`, `online-shared.js`, `player-stalls.js`, `barn-sacks.js`, `ban.js`, `admin.js`) sprechen eine kleine Schnittstelle an: einen Raum mit Anwesenheit, einen Dokumentenspeicher und eine Spieler-Kennung. `js/net.js` stellt sie über unseren Spielserver bereit. In der Claude-Artifact-Umgebung liefert `window.claude` dieselbe Schnittstelle, dann tut `net.js` nichts. Der Chat (Taste C) hat einen Gruppenchat für alle und private Gespräche zwischen zwei Spielern; der Server behält Nachrichten 24 Stunden und löscht sie dann. Oben links steht immer, wer gerade online ist; der Knopf „Spieler“ blendet die Liste aus und ein. Ein Klick auf einen Namen öffnet ein Menü: Münzen oder Sachen aus dem Rucksack schenken, einen Tausch vorschlagen (der andere nimmt an oder lehnt ab; Angebote verfallen nach einer Minute) oder privat schreiben. Der Server reicht Geschenke und Angebote nur weiter, gebucht wird im Browser der beiden Spieler. Was jemand an einem Haus baut, sehen alle: Etagen, Garage (auch ob das Tor offen ist), Aussehen sowie Strom und Wasser liegen als `houses/h<Nummer>` beim Server und werden bei jedem Spieler übernommen. Gebautes geht dabei nie verloren (es gilt immer das Meiste), beim Aussehen gilt die letzte Änderung; Möbel bleiben bei jedem Spieler selbst. Die Uhr gibt der Server vor: ein Tag dauert neun Minuten, und wenn alle, die online sind, im Bett liegen, beginnt sofort der nächste Morgen. Der persönliche Spielstand (Münzen, Rucksack, Haus) wird beim Anmelden vom Server geholt und alle paar Sekunden dorthin gespeichert. Die Gebiete in der Spezialwelt liegen gemeinsam in der Sammlung `splots`; Autorennen, Schneebälle und der Geist laufen über die Anwesenheit.
