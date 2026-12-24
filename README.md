# Haushaltsplaner (PWA-Framework)

Ein persönlicher, modularer **Haushaltsplaner** als **Offline-first Progressive Web App (PWA)** auf Basis von **Vite + React + TypeScript**. Alle Daten werden lokal im Browser (`IndexedDB`) gespeichert und lassen sich jederzeit als JSON-Datei sichern und wiederherstellen.

> Der ursprüngliche Python-Code der **Hofsuche** wurde unverändert unter [`archive/hofsuche/`](archive/hofsuche/) archiviert.

## Funktionen des Frameworks

- **Offline-first PWA**: Web App Manifest (`standalone`), Workbox-Precaching über `vite-plugin-pwa`, Online/Offline-Erkennung, Installations-Prompt und Update-Hinweis.
- **Modulare Architektur**: Bereiche sind als eigenständige Module unter `src/modules/` gekapselt und über eine zentrale Registry (`src/modules/index.ts`) an die App-Shell angebunden.
- **Lokale Datenhaltung**: Typisierter, reaktiver IndexedDB-Wrapper (`src/core/db.ts`) + React-Hook `useCollection()` (`src/core/useCollection.ts`).
- **JSON-Backup**: Versionierter Voll-Export und validierter Import (Modi *Ersetzen* und *Ergänzen*) über alle registrierten Stores.
- **Design-System „Sky & Tactile“ (Retro × Modern)**: Schwebende Pill-Navigation (Desktop), mobile Bottom-Bar mit Safe-Area, dynamischer Wetter-/Jahreszeiten-/Ereignis-Hintergrund inkl. **Weihnachts-Edition v1.0** (Rot & Tannengrün), Hell/Dunkel-Modus und verbindlicher Leitfaden in [`docs/DESIGN_GUIDE.md`](docs/DESIGN_GUIDE.md).

- **Mental Load als Kreislauf**: Abladen, Einsortieren, Tragen, Machen, Durchatmen, Wochenrunde. Goal, Ist-Stand und Zielbild stehen in [`docs/KONZEPT.md`](docs/KONZEPT.md).
- **Die App als Geschenk**: *Einstellungen → Als Geschenk verpacken* erzeugt Link, QR-Code und druckbare Karte; beim Öffnen wird die App in vier Rätseln ausgepackt und eingerichtet.

### Enthaltene Module

| Modul | Beschreibung | IndexedDB-Store |
|---|---|---|
| **Übersicht** (`overview`) | Zuhause: klickbares Zimmer mit dem Stand aller Bereiche, Hinweis des Begleiters und „Heute“ | *(aggregiert)* |
| **Haushaltsbuch** (`finance`) | Einnahmen, Ausgaben, Fixkosten-Markierung, Monatswechsel und segmentierte Kategorie-Balken | `transactions` |
| **Einkaufsliste** (`shopping`) | Einkaufsliste mit Schnelleingabe, Läden, Filtern und direktem Eintragen des Einkaufsbetrags | `shoppingItems` |
| **Kalender** (`calendar`) | Tag-, Wochen-, Monats- & Jahresansicht, Block-Drag-&-Drop, 15-Min-Resize, `.ics`-Import & Geburtstags-Geschenkideen | `calendarEvents`, `members` |
| **Aufgaben** (`tasks`) | Aufgaben nach Fälligkeit; Wiederkehrendes kommt nach dem Abhaken von selbst wieder | `tasks` |
| **Mental Load** (`mentalload`) | Balance: Blasen wachsen mit offenen Aufgaben und Terminen; getrennt nach Kopf und Händen | `members`, `responsibilities` |
| **Wochenrunde** (`checkin`) | Fünf gemeinsame Schritte: Danke, Zettel, Woche, Balance, Zeit zu zweit | `checkins` |
| **Ideen-Glas** (`ideas`) | Zettel ziehen und direkt an einem freien Abend einplanen | `ideas` |
| **Hofsuche** (`homes`) | Höfe wischen, gemeinsames Match, Kosten und Bewertung; Funde kommen von Fredy (siehe [`docs/HOFSUCHE.md`](docs/HOFSUCHE.md)) | `homes`, `homeVotes`, `homeCriteria`, `homeSearch` |
| **Einstellungen** (`settings`) | Geschenk verpacken, Himmel-Stimmung & Weihnachts-Edition, Farbschema, JSON-Export/Import, Reset und Modul-Übersicht | – |

## Lokal starten

Voraussetzung: **Node.js 20+** (empfohlen Node 22).

```bash
npm install
npm run dev
```

Weitere Befehle:

```bash
npm test          # Unit-Tests (Vitest + fake-indexeddb)
npm run lint      # Linting (Oxlint)
npm run build     # TypeScript-Check + Produktions-PWA-Build (inkl. Service Worker)
npm run preview   # Produktions-Build lokal prüfen (inkl. Service Worker & Manifest)
```

## Aufbau

```text
docs/
  DESIGN_GUIDE.md     Verbindlicher Design Guide („Sky & Tactile“)
src/
  core/
    types.ts          Datenmodelle, Store-Typen & AppModule-Schnittstelle
    db.ts             Typisierte IndexedDB-Schicht inkl. Subscribe & Backup
    useCollection.ts  Reaktiver CRUD-Hook für beliebige Stores
    backup.ts         JSON-Validierung, Datei-Download & Beispieldaten
    registry.ts       Modul-Registry
    skyScene.ts       Dynamischer Wetter-/Jahreszeiten-/Ereignis-Hintergrund
    theme.ts          System/Hell/Dunkel-Modus
    usePwa.ts         Service-Worker-, Offline- & Installations-Status
    format.ts         Deutsche Datums-, Monats- und Währungsformatierung
    capture.ts        Erkennt aus einem Satz Art, Tag, Person und Blase
    actions.ts        Speichern, Abhaken, Einplanen – jeweils mit Rückgängig
    bubbles.ts        Mental-Load-Berechnung (Kopf & Hände)
    homes.ts          Hofsuche: Inserate lesen, bewerten, Stapel & Match
    ilb.ts            Erste Einschätzung zur ILB-Förderung samt Gebietsliste
    hints.ts          Vorausschauende Hinweise der Begleiter
    gift.ts           Geschenk-Link kodieren, prüfen & Öffnungsdatum
    giftGame.ts       Regeln der vier Auspack-Rätsel & Fortschritt
    roomTune.ts       Melodien fürs Radio (Web Audio)
    moveIn.ts         Gerät für eine Person einrichten (inkl. Home-Server)
    __tests__/        Vitest-Tests
  components/
    AppShell.tsx      Schwebende Pill-Navigation, App-Sheet & mobile Bottom-Bar
    SkyBackdrop.tsx   Wolken-Kulisse & reduzierte Partikel-Effekte
    Icon.tsx          Leichtgewichtige SVG-Icons
    CaptureSheet.tsx  „Abladen“ von jeder Seite aus
    CompanionArt.tsx  Zeichnungen der Szenen-Begleiter und Tiere
    SceneLandscape.tsx  Landschaft mit Haus am Ende jeder Seite
    SkyFlyer.tsx      Ballon, Gänse & Co. am Himmel
    SleighArt.tsx     Weihnachtsschlitten mit Rentieren
    room/             Klickbares Zimmer der Startseite
    gift/             Geschenk-Werkstatt, Paket & Auspacken
  modules/
    index.ts          Zentrale Registrierung aller aktiven Module
    overview/         Startseite / Übersicht
    finance/          Haushaltsbuch
    shopping/         Einkaufsliste
    tasks/            Aufgaben
    mentalload/       Zuständigkeiten & Mental Load (Bubble-Ansicht)
    checkin/          Wochenrunde
    settings/         Einstellungen, Geschenk, Stimmung & Backup
  index.css           Design-System (Tokens, Szenen, Weihnachts-Theme, Dark Mode)
  styles/flow.css     Zimmer, Abladen, Wochenrunde & Geschenk
  styles/companions.css  Farbpalette & Bewegungen der Begleiter
  styles/landscape.css   Landschaft, Seitentitel, leere Listen & Himmel
public/               PWA-Icons (SVG, PNG 192/512, Maskable, Apple Touch Icon)
archive/hofsuche/     Archivierte ursprüngliche Hofsuche-Anwendung
```

## Neues Modul hinzufügen (3 Schritte)

1. **Store ergänzen** *(optional, falls das Modul eigene Daten speichert)*:
   Neuen Store-Namen in `src/core/types.ts` (`STORE_NAMES` & `StoreTypeMap`) eintragen und `DB_SCHEMA_VERSION` in `src/core/db.ts` um 1 erhöhen.
2. **Modul-Ordner erstellen**:
   Unter `src/modules/<name>/` eine React-Komponente (`<Name>Page.tsx` mit `useCollection('<store>')`) sowie ein `AppModule`-Manifest (`index.ts`) exportieren.
3. **Registrieren**:
   Das neue Modul in `src/modules/index.ts` in `registerModules([...])` eintragen — Navigation (Desktop & Mobil), Hash-Routing (`#<id>`) und Backup-Support greifen automatisch.
