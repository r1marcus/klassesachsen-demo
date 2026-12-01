# klasseSachsen – Demonstrator

Demonstrator zum Angebot der Rueb Holding UG (haftungsbeschränkt), Rüb Studio, für die Vergabe Nr. 10/26
„App-Entwicklung klasseSachsen (AT)“ (5. Sächsische Landesausstellung, Albrechtsburg Meißen).
Er setzt das Grobkonzept im kleinen Maßstab um. Er ist kein Produkt der Auftraggeberin.

Live: https://www.ruebstudio.de/demo/klassesachsen  
Quellcode: https://github.com/r1marcus/klassesachsen-demo (EUPL-1.2)

Die Live-Seite ist nicht indexiert: `noindex, nofollow` als Meta-Tag und `X-Robots-Tag`).

## Inhalt

- Gruppe ohne Login und ohne Personendaten (neutrale Vorschläge, Hinweis vor freien Bezeichnungen), Modus Schulklasse oder Familie (Familie: keine Erfassung).
- Themenwelt per Gruppenabstimmung (Fußball, Raketen & Weltall, Ritter & Prinzessinnen, Tiere). Rahmungen sind vorab geschrieben und werden regelbasiert ausgewählt – kein KI-System.
- Vereinfachte Sachsen-Karte, drei Quest-Orte in freier Reihenfolge (Albrechtsburg Meißen, Festung Königstein, Schloss Moritzburg), simulierte Ortsverifikation und Ersatzvariante.
- Sechs Minigames in vier Formaten (Quiz, Schätzfrage, Zeitstrahl, Zuordnen) mit Spurenkarte und gestuften Hilfen.
- Items für jede abgeschlossene Aufgabe (nie zufällig), Stempel, persistenter Fortschritt im localStorage, „Gerät für nächste Gruppe freigeben“.
- Finale Quest: Bildbeitrag als regelbasierte Item-Collage (Canvas), Export PNG 2048 × 2048, Vorschau WebP/JPEG, Metadaten-JSON ohne Gruppenbezeichnung.
- Lehrkräfte-Ansicht (Demo-Modus): nur Gruppenebene, nur Ereignisse E1–E10 nach Anlage 2, beschreibende Beobachtungen, „kein Prüfungsinstrument“, Freigabe des Bildbeitrags, Gruppenbericht, Löschung (automatisch nach 12 Wochen).
- Offline-fähige PWA (Service Worker, Manifest), keine Cookies, kein Tracking, keine externen Anfragen, Schrift lokal.

## Regeln der gestuften Hilfen

| Regel | Auslöser | Wirkung |
|---|---|---|
| Spurenkarte | immer | Nachschlagen (E5) |
| H1 | 1 Fehlversuch | Hilfe 1 wird angeboten |
| H2 | 2 Fehlversuche | Hilfe 2 (z. B. zwei falsche Antworten ausgegraut) |
| H3 | 3 Fehlversuche | Lösung ansehen; Aufgabe gilt als abgeschlossen |
| Lehrkraft „sofort“ | Einstellung | alle Stufen ohne Fehlversuch nacheinander abrufbar |

E6 („Wechsel des Vorgehens nach Fehlversuch“) = zwischen Fehlversuch und nächstem Versuch wurde nachgeschlagen oder eine Hilfe genutzt.

## Entwicklung

Keine Laufzeitabhängigkeiten, kein Framework, kein Bundler. Der ausgelieferte Code ist der Quellcode in `src/`.

```bash
npm install          # nur Testwerkzeuge (Playwright, axe-core)
npm run build        # src/ → dist/, setzt Version und Precache-Liste in sw.js
npm run serve        # lokaler Server mit Vercel-Verhalten: http://localhost:4173/demo/klassesachsen
npm test             # E2E + axe-core (WCAG 2.1 A/AA) + Offline-Test, Chromium/Pixel 7
BROWSER=webkit npm test               # WebKit/iPad
node tests/e2e.mjs https://www.ruebstudio.de/demo/klassesachsen   # gegen Live
```

Auslieferung: `dist/` nach `public/demo/klassesachsen/` des Website-Repositories kopieren.

## Quellen der Sachinhalte

- Albrechtsburg: https://de.wikipedia.org/wiki/Albrechtsburg, https://www.albrechtsburg-meissen.de/
- Festung Königstein: https://www.festung-koenigstein.de/de/festungsplan-station/brunnenhaus.html, https://de.wikipedia.org/wiki/Festung_K%C3%B6nigstein
- Schloss Moritzburg: https://www.schloss-moritzburg.de/, https://de.wikipedia.org/wiki/Schloss_Moritzburg_(Sachsen)

## Lizenz

Code: EUPL-1.2 (siehe `LICENSE`). Schrift Atkinson Hyperlegible: SIL Open Font License 1.1 (`src/fonts/OFL-Atkinson-Hyperlegible.txt`).
