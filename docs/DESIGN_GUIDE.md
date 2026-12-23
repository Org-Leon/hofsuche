# Design Guide — Haushaltsplaner („Sky & Tactile“)

Dieser Design Guide ist verbindlich für alle bestehenden und zukünftigen Module des Haushaltsplaners. Ziel ist eine durchgängige, unverwechselbare Ästhetik, die **moderne Klarheit** nahtlos mit **charmanten Retro-Elementen** verbindet.

---

## 1. Design-Philosophie: Retro × Modern

Die App fühlt sich leicht, freundlich und aufgeräumt an — wie ein heller Himmel mit klar gezeichneten, fühlbaren Werkzeugen davor.

- **Moderne Basis (Struktur & Ruhe):**
  - Großzügige Abstände, weiche Rundungen (`12px`–`28px`), klare visuelle Hierarchie.
  - Schwebende Pill-Navigation und eine ruhige, helle Hauptfläche (`app-sheet`), die sich sauber vom lebendigen Hintergrund abhebt.
  - Moderne Accessibility, Tastaturbedienbarkeit und flüssige Feder-Animationen.
- **Retro-Schicht (Haptik & Charakter):**
  - Taktile Klick-Flächen mit feiner dunkler Kontur (`1.5px`) und kurzem 3D-Klickschatten (`0 3px 0`), der beim Drücken nachgibt.
  - Dezente Haarlinien-Titelleisten (`retro-titlebar`) als feine Strukturierung von Kartenköpfen.
  - Analoge/digitale Retro-Mikroelemente an passenden Stellen: Monospace-LCD-Kapseln (z. B. Wetter/Zeit), segmentierte VU-Fortschrittsbalken (Budgets), greifbare Haftnotizen (Pinnwand).
- **Nahtlose Integration von UI-Libraries:**
  - Moderne headless/primitive Libraries (z. B. **Radix UI**, **Base UI**, **Motion / Framer Motion**) sind ausdrücklich erwünscht für Dialoge, Popovers, Tabs und Physik-Animationen.
  - Ihr visuelles Styling erfolgt **ausschließlich über unsere zentralen CSS-Tokens und Komponentenklassen** — Library-Komponenten dürfen niemals wie fremde Standard-Widgets herausstechen.

### Explizite No-Gos
- **Keine Fake-OS-Fensterdekoration** — insbesondere **keine macOS-Ampel-Punkte** (rot/gelb/grün) in Karten oder Titelleisten.
- **Keine Filler- oder Erklärtexte:** Keine Marketing-Slogans, offensichtlichen Untertitel unter Überschriften (z. B. „Erfasse deine Einnahmen…“) oder dekorativen Status-Leisten — Titel, Daten und Bedienelemente sprechen für sich.
- **Keine hartcodierten Farben in Modulen:** Alle Farben über CSS-Custom-Properties (`var(--...)`) beziehen, damit Themen (z. B. *Weihnachten v1.0*) und dynamische Szenen automatisch greifen.
- **Kein dunkles Lila-/Neon-Cyberpunk-Design**, keine leuchtenden Glow-Rahmen, keine unnötig verschachtelten Karten-in-Karten.
- **Keine überladenen Icon-Wände:** Icons nur dort nutzen, wo sie Orientierung oder Aktion unterstützen.

---

## 2. Farbwelt & Theme-Tokens

Alle Farben werden zentral in `src/index.css` als Design-Tokens definiert und von Themes/Ereignissen überschrieben.

### 2.1 Standard-Theme: „Cirrus Sky“ (Fröhlich & Hell)
| Rolle | Token-Konzept | Referenzwert | Einsatz |
|---|---|---|---|
| Himmel-Verlauf | `--sky-gradient` | `#3ba3e2 → #72c2ee → #cde9fa → #eef7fd` | Hintergrund-Bühne (Sonnig/Standard) |
| App-Hauptfläche | `--surface-sheet` | `rgba(255, 255, 255, 0.94)` | Hauptcontainer über dem Himmel |
| Kartenfläche | `--surface-card` | `#ffffff` | Einzelne Modul-Karten |
| Kartenkopf | `--surface-titlebar` | `#f7fbff` | Dezente Haarlinien-Titelleiste |
| Haupttext & Kontur | `--ink` | `#141923` | Überschriften, Fließtext, Retro-Rahmen |
| Sekundärtext | `--ink-muted` | `#54657a` | Metadaten, Untertitel, Hinweise |
| Primär-Akzent | `--accent-primary` | `#38a3eb` | Fokus, aktive Zustände, Balken |
| Warmer Highlight | `--accent-warm` | `#ffd859` | Hervorgehobene Aktionen (z. B. Bündeln) |
| Erfolg / Positiv | `--status-ok` | `#22995f` / `#3ec483` | Freies Budget, Erledigt, Online |
| Warnung / Korall | `--status-warn` | `#ff9b6a` / `#ffae42` | Fast ausgeschöpfte Budgets, Hinweise |
| Fehler / Kritisch | `--status-danger` | `#d94848` | Löschen, Überschreitung |

### 2.2 Saison-Theme: „Weihnachten v1.0“ (Rot & Tannengrün)
Das Weihnachts-Theme tauscht nicht nur den Himmel, sondern färbt **alle zentralen UI-Akzente** konsistent um:
- **Himmel:** Tiefes, gemütliches Tannengrün-Winterabend-Gradient (`#0e2a21 → #174939 → #24644e → #dcece5`) mit leisem Schneefall.
- **Primär- & Navigationsakzente:** Kräftiges **Weihnachtsrot** (`#b8292f` / `#c42d34`) für aktive Nav-Pill, Primär-Buttons, Event-Pill, App-Sheet-Oberkante und Badges.
- **Sekundär- & Strukturakzente:** **Tannengrün** (`#17573f` / `#1d6f4e`) für Brand-Mark, aktive Filter, Kartenköpfe (`#f1f7f3`) und Schachbrett-Felder.
- **Warmgold & Creme:** `#d9ae4c` / `#fffdf8` als edle Highlights (Rahmen, Sterne, warme Oberfläche).

### 2.3 Szenen-adaptive 3-Ton-Architektur (`tone-1`, `tone-2`, `tone-3`)
Damit die Oberfläche nie trist weiß-in-grau wirkt und sich **alle Karten, Titelbalken, Icon-Badges und Chips** spürbar an Wetter, Jahreszeit und Events anpassen, stellt jede Szene drei harmonische Farb-Töne über CSS-Tokens bereit (`--tone-1-*`, `--tone-2-*`, `--tone-3-*`, nutzbar über `.tone-1`, `.tone-2`, `.tone-3`, `.stat-icon-badge` und `.badge-tone-*`):
- **Sonnig (Standard):** Himmelblau · Sonnengelb · Korall-Pfirsich
- **Regen:** Regen-Türkis · Kornblumenblau · Lavendel (+ Regenmantel-Gelb)
- **Herbst-Abend:** Bernstein-Gold · Kürbis-Terrakotta · Waldbeere
- **Weihnachten v1.0:** Tannengrün · Weihnachtsrot · Kerzengold
- **Geburtstag / Festtag:** Mint-Türkis · Konfetti-Pink · Zitronengelb

### 2.4 Personen-Tokens (Querschnitt)
Haushaltsmitglieder erhalten feste Personen-Tokens (`--person-1`, `--person-2`, …, `--person-open`), die sich je nach aktivem Theme harmonisch anpassen (z. B. Himmelblau/Korall im Standard, Tannenmint/Beerenrot im Weihnachts-Theme). Alle Module (*Mental Load*, *Kalender*, *Pinnwand*, *Chat*) verwenden dieselben Personen-Tokens.

---

## 3. Lebendiger Hintergrund (Wetter, Jahreszeit & Ereignisse)

Der Hintergrund ist ein eigenes, entkoppeltes Layer (`z-0`) hinter der App-Shell:
- **Wetter-Anbindung (Bright Sky / DWD):**
  - *Sonnig:* Leuchtendes Cirrus-Himmelblau + weiche treibende Wolken.
  - *Regen / Bewölkt:* Ruhiges Schieferblau + dezente Regentropfen.
  - *Schnee / Frost:* Klares Winterblau oder Tannenabend + sanfte Schneeflocken.
- **Jahreszeit & Tageszeit:** Frisches Frühlings-/Sommerblau, warmes Herbst-Abendrot (`#4e6ca8 → #c87b8b → #f4b27a`), ruhige Abendstimmung.
- **Besondere Ereignisse:** Automatisch anhand hinterlegter Daten (z. B. *Weihnachten*, *Geburtstage*, *Jahrestage*) oder manuell in den Einstellungen umschaltbar.
- **Kontrast-Garantie:** Texte direkt auf dem Himmel schalten automatisch zwischen dunklem Tinten-Ton (`#111824`) auf hellem Himmel und Weiß (`#ffffff`) auf dunklem Abend-/Weihnachtshimmel. Module selbst liegen immer auf kontrastreichen, lesbaren Kartenflächen.
- **Bewegung & Akku:** Alle Hintergrund-Animationen pausieren bei `@media (prefers-reduced-motion: reduce)` oder wenn der Nutzer „Ruhiger Hintergrund“ aktiviert.

---

## 4. Typografie & Zahlen

- **UI- & Display-Schrift:** Moderne, gut lesbare Sans-Serif mit klarem Gewichts-Kontrast (`700–800` für Titel mit leicht engem Tracking `-0.02em`, `400–500` für Fließtext).
- **Retro-Monospace (`font-variant-numeric: tabular-nums`):** Verbindlich für Geldbeträge, Prozente, Temperaturen, Uhrzeiten, Mental-Load-Punkte, Schachnotation und Status-Badges.
- **Mindestgröße:** `12px` (`0.75rem`) als absolute Untergrenze (inkl. SVG-Labels und Badges).
- **Semantik:** Pro Modul-Ansicht genau eine `<h1>`-Überschrift, gefolgt von sauberer `<h2>`/`<h3>`-Hierarchie.

---

## 5. Standard-Komponentenmuster für Module

| Element | Stil-Vorgabe |
|---|---|
| **Primär-Aktion (`.btn`)** | Knackig abgerundet (`13px`), **`2px` dunkle Ink-Kontur**, harter Cartoon-Versatzschatten (`2px 3px 0`), fühlbarer Press-Effekt (`translate(1px, 2px)`). |
| **Modul-Karte (`.card`, `.card-framed`)** | Szenen-farbige 3-Ton-Fläche oder Weiß/Creme, **`2px` dunkle Ink-Kontur**, harter Versatzschatten (`3px 4px 0`), optional farbige `card-titlebar` mit `2px` Trennlinie (ohne OS-Fensterpunkte!). |
| **Navigation & Tabs (`.pill-nav`, `.bottombar`)** | Schwebende Container mit `2px` Ink-Kontur & hartem Schatten; aktive Tabs springen als fühlbare Comic-/Game-UI-Tabs mit `2px` Kontur und `0 3px 0` Schatten nach oben. |
| **Status / Messwert (`.retro-lcd`)** | Kompakte abgerundete Kapsel mit leicht vertieftem Innen-Schatten, `1.5–2px` Kontur und Monospace-Wert (z. B. Stimmung/Wetter, Restbudget, Spielzug). |
| **Fortschritt (`.progress-track` / `.progress-fill`)** | Abgerundete Rinne mit feiner Retro-Segmentierung für Budgets, Sparziele und Auslastungen. |
| **Filter & Badges (`.chip`, `.badge`)** | Knackige Kanten (`9px–11px`), dunkle Ink-Kontur und kleiner Versatzschatten mit klarem `aria-pressed`-Aktivzustand. |
| **Notizen (`sticky-note`)** | Leicht getönte Kärtchen mit klarer Kontur und kleinem Versatzschatten (nur für Pinnwand / freie Zettel). |
| **Abladen (`QuickAdd`, `CaptureSheet`)** | Ein Feld, ein Satz. Jede Vermutung der App ist vor dem Speichern sichtbar und mit einem Tipp korrigierbar. Lange Formulare stehen nie vor dem Inhalt. |
| **Aufklapper (`Disclosure`)** | Ausführliche Formulare und Einstellungen liegen zugeklappt unter dem Inhalt; der Kopf nennt den aktuellen Stand (z. B. `Nur lokal`). |
| **Rückmeldung (`showToast`)** | Kurzer Satz unten, bei jeder umkehrbaren Aktion mit „Rückgängig“ statt Sicherheitsabfrage davor. |
| **Begleiter (`CompanionArt`, `ChristmasGarland`)** | Kleine Figuren aus gemeinsamen Bausteinen (`Face`, `Holly`, `Flame`, `Bauble`): dunkle Kontur (`--contour`), Glanz oben links (`--art-shine`), Schatten rechts (`--art-shade`), Farben nur aus der `--art-*`-Palette in `src/styles/companions.css`. Jede Figur hat eine ruhige Eigenbewegung und **eine eigene** Reaktion aufs Antippen. Neue Figuren müssen bei 48 px lesbar bleiben. |
| **Landschaft (`SceneLandscape`)** | Jede Seite endet auf dem Boden der Szene (`--ground*`): Haus, Bäume, Zaun und die Bewohner. Figuren schweben nie frei im Verlauf, sie stehen, hängen oder fliegen erkennbar. Außer Sicht pausiert alles. |
| **Seitentitel (`PageCompanion`)** | Überschrift und Figur teilen sich eine Bodenlinie; die Figur steht rechts auf einem kleinen Hügel. |
| **Leere Liste (`EmptyState`)** | Die schlafende Katze und ein kurzer Satz, was leer ist. |
| **Mitfreuen (`cheer()`)** | Nach echten Erfolgen (Aufgabe erledigt, Einkauf fertig, Wochenrunde geschafft) hüpfen alle sichtbaren Figuren. Nicht für gewöhnliche Klicks. |
| **Himmel (`SkyFlyer`)** | Höchstens ein Flieger je Szene, hinter der App, mit langen Pausen dazwischen. |
| **Hinweis (`HintCard`, `PageCompanion`)** | Der Begleiter der Szene spricht: ein Hinweis, eine Aktion, „Später“. Nie mehrere Hinweise gleichzeitig. |
| **Zimmer (`components/room/`)** | Startseite als Bild. Jeder Gegenstand ist ein Bereich, zeigt dessen echten Zustand und trägt ein lesbares Schild. **Mitbewohner** (Katze, Lampe, Uhr, Radio) tragen kein Schild: Sie reagieren auf Antippen, führen aber nirgendwohin. Von selbst bewegt sich nur wenig und langsam; Ton gibt es nur nach einem Tipp. |
| **Geschenk (`components/gift/`)** | Vollbild in der aktuellen Szene. Jede Schicht ist ein Rätsel im gemeinsamen Rahmen (`GameFrame`): Titel, eine Zeile Regel, Stand, Tipp. Nie eine Sackgasse, per Tastatur spielbar. |
| **Interaktive Visualisierungen** | Z. B. Mental-Load-Bubbles: flächenproportionale Kreise mit klarer `2px`-Kontur, gut lesbaren Labels und sanfter Feder-Animation. |

---

## 6. Mobile-First & PWA-Ergonomie

- **Navigation:** Schwebende Pill-Navigation auf Desktop/Tablet; auf schmalen Smartphones (`< 768px`) kompakte Top-Bar + daumenfreundliche Bottom-Bar mit `env(safe-area-inset-bottom)`. Vier Bereiche (`Zuhause`, `Alltag`, `Wir`, `Geld`) und in der Mitte `＋` zum Abladen; neue Module kommen in einen dieser Bereiche.
- **Inhalt zuerst:** Auf 390 × 844 ist der eigentliche Inhalt ohne Scrollen sichtbar.
- **Touch-Ziele:** Interaktive Buttons, Chips und Checkboxen mindestens `40–44px` groß (oder mit ausreichend Klickfläche).
- **Offline-Ehrlichkeit:** Offline-Status, gecachte Daten (z. B. Wetter-Stand) oder Warteschlangen (NAS-Sync) immer ruhig und transparent anzeigen, nie als aggressive Fehlermeldung.

---

## 7. Checkliste beim Erstellen neuer Module

Vor Abschluss jedes neuen Moduls prüfen:
1. Nutzt das Modul **ausschließlich CSS-Tokens** (keine hartcodierten Farben)?
2. Funktioniert die Ansicht optisch sowohl im **Standard-Himmel-Theme** als auch im **Weihnachts-Theme (Rot/Grün)**?
3. Sind **keine Fake-OS-Elemente** (wie macOS-Punkte) enthalten?
4. Nutzen alle Zahlen, Beträge, Scores und Zeiten **Monospace mit `tabular-nums`**?
5. Ist die Bedienung auf **Smartphone (~360px) und Desktop** ohne horizontales Abschneiden nutzbar?
6. Respektieren Animationen **`prefers-reduced-motion`**?
7. Sind Kontraste, Fokus-Ringe (`:focus-visible`) und ARIA-Attribute (`aria-pressed`, `aria-label`) sauber gesetzt?
8. Passt der Stil nahtlos zu den bestehenden Modulen (auch bei Einsatz externer UI-Libraries)?
