# Konzept „Raus aus dem Kopf“ — Goal, Ist-Stand, Zielbild

> Stand: 22.12.2026 · Setzt auf [`DESIGN_GUIDE.md`](DESIGN_GUIDE.md) auf und ersetzt die Modul-Sicht aus [`MODUL_IDEEN.md`](MODUL_IDEEN.md) durch einen durchgehenden Ablauf.

## 1. Goal

**Was in einem Kopf steckt, landet mit einem Satz in der App, bekommt dort von selbst seinen Platz, wird sichtbar fair getragen — und macht am Ende Platz für Zeit zu zweit.**

Erreicht ist das Goal, wenn:

| # | Kriterium | Prüfung |
|---|---|---|
| G1 | Ein Gedanke ist von jedem Bildschirm aus mit 1 Tipp + 1 Satz abgeladen, ohne vorher ein Modul zu wählen. | „＋“ → „Mittwoch 15 Uhr Zahnarzt @Leon“ → liegt im Kalender |
| G2 | Jede Aufgabe und jeder Termin gehört zu einer Mental-Load-Blase; die Blase wächst und schrumpft mit dem, was gerade offen ist. | Aufgabe anlegen/abhaken → Punktzahl der Blase ändert sich |
| G3 | Die App denkt voraus, statt nur zu verwalten: Hinweise mit genau einer Aktion. | Geburtstag ohne verpacktes Geschenk → Hinweis → Aufgabe |
| G4 | Wiederkehrendes kommt von selbst wieder. | Wöchentliche Aufgabe abhaken → nächster Termin steht |
| G5 | Einmal pro Woche führt ein kurzer gemeinsamer Ablauf durch Danke, Zettel, Woche, Balance und Zeit zu zweit. | „Wochenrunde“ komplett durchklickbar |
| G6 | Inhalte vor Formularen: Auf dem Handy ist der Inhalt ohne Scrollen sichtbar. | Screenshot 390 × 844 |
| G7 | Die App lässt sich als Geschenk verpacken und auspacken. | Einstellungen → „Als Geschenk verpacken“ → Link/QR → Auspacken |
| G8 | Gleiche Designart „Sky & Tactile“, alle Szenen, hell/dunkel, offline. | `npm test`, `npm run lint`, `npm run build`, Sichtprüfung |

## 2. Ist-Stand

**Stark und unverändert behalten:** Szenen und Design-Tokens, klickbare Begleiter, Blasen-Physik, Ideen-Glas, Portemonnaies, Schach, Offline-Datenhaltung und Home-Server-Sync.

**Was nicht rund lief:**

1. **Mental Load war eine Insel.** Die Punkte wurden einmal von Hand vergeben. Aufgaben, Termine, Einkauf und Geburtstage hatten keinen Einfluss.
2. **Erfassen kostete selbst Mental Load.** Erst Modul wählen, dann Formular mit bis zu fünf Feldern.
3. **Formulare vor Inhalten.** Aufgaben und Einkauf begannen mit dem Eingabeformular, die Liste lag unterhalb des Bildschirms.
4. **Viel Rahmen, wenig Bild.** Zweizeiliger Kopf, Deko-Leiste, Cache-Meldung und Umschalter belegten rund die Hälfte des Handy-Bildschirms.
5. **Übersicht zählte nur.** Sechs Kacheln mit Zahlen, aber keine Antwort auf „Was ist heute?“.
6. **Wiederkehrende Aufgaben kamen nicht wieder.** Abgehakt blieb abgehakt.
7. **Bereiche zufällig sortiert.** Ideen-Glas unter Kalender, Schach unter Start.
8. **Begleiter ohne Aufgabe.** Schön animiert, aber ohne Verbindung zum Inhalt.
9. **Geschenk-Moment fehlte.**

## 3. Der Kreislauf

```text
   ABLADEN  ──▶  EINSORTIEREN  ──▶  TRAGEN  ──▶  MACHEN
  („＋“, ein     (App erkennt Art,   (Blase wächst,  (abhaken, kommt
   Satz)          Tag, Person,        Balance kippt)  von selbst wieder)
      ▲           Blase)                                  │
      │                                                   ▼
  VORAUSDENKEN  ◀──────────  WOCHENRUNDE  ◀────────  DURCHATMEN
  (Begleiter geben          (Danke · Zettel ·        (Ideen-Glas:
   Hinweise)                 Woche · Balance)         Zeit zu zweit)
```

### 3.1 Abladen (`＋`)
Ein Feld, ein Satz pro Zeile. `src/core/capture.ts` erkennt ohne Internet und ohne KI-Dienst:

| Eingabe | Wird zu |
|---|---|
| `Mittwoch 15 Uhr Zahnarzt @Leon` | Termin, Leon, Blase „Arzt-Vorsorge“ |
| `Jeden Montag Müll rausbringen` | Wöchentliche Aufgabe, Blase „Küche & Müll“ |
| `Milch, 6 Eier, Brot` | drei Artikel auf der Einkaufsliste |
| `Tanken 62,50 €` | Ausgabe „Mobilität“ |
| `Idee: Schlittschuhlaufen` | Zettel im Ideen-Glas |
| alles andere | Zettel am Kühlschrank — bleibt, bis ihr ihn einsortiert |

Jede Vermutung ist vor dem Speichern sichtbar und mit einem Tipp korrigierbar; danach gibt es „Rückgängig“.

### 3.2 Zuhause als Landkarte
Die Startseite ist ein Zimmer. Jeder Gegenstand ist ein Bereich und zeigt dessen Zustand:

| Gegenstand | Bereich | Zustand |
|---|---|---|
| Kühlschrank | Einkauf | Zettel an der Tür, Anzahl offener Artikel |
| Fenster | Wetter | Himmel der aktuellen Szene |
| Wandkalender | Kalender | heutiges Datum |
| Mobile an der Decke | Balance | kippt zur Person, die mehr trägt |
| Wäschekorb | Aufgaben | Stapel wächst mit offenen Aufgaben |
| Glas im Regal | Ideen-Glas | füllt sich mit Zetteln |
| Sparschwein | Geld | wird rot, wenn ein Budget überzogen ist |
| Schachbrett | Schach | laufende Partie |
| Bild an der Wand | Hofsuche | Höfe, die auf deinen Wisch warten |

Dazu wohnen vier Dinge im Zimmer, die nirgendwohin führen, sondern nur reagieren: Die **Katze** schläft und schnurrt beim Streicheln, die **Stehlampe** taucht das Zimmer in warmes Licht (abends ist sie schon an), die **Kuckucksuhr** zeigt die echte Zeit und ruft, das **Radio** spielt leise eine Melodie passend zur Szene. Von selbst bewegen sich nur Kleinigkeiten: Schnee vor dem Fenster, Dampf über der Tasse, ein Springer, der einen Zug probiert.

Darunter steht **Heute**: Termine und Aufgaben in einer Liste, direkt abhakbar.

### 3.3 Lebende Blasen
- **Kopf** = Grundlast der Blase (1–5) + 1 Punkt je Sache, die in den nächsten 7 Tagen offen ist (höchstens +3).
- **Hände** = offene Aufgaben dieser Woche + erledigte der letzten 7 Tage.
- Beides bleibt bewusst getrennt: Wer nur macht, was andere planen, trägt nicht denselben Kopf.
- Antippen zeigt, was in der Blase steckt; ziehen gibt sie ab. Bei Schieflage schlägt die App genau **eine** Blase zum Abgeben vor.

### 3.4 Begleiter denken mit
Die klickbaren Grafiken bekommen eine Stimme (`src/core/hints.ts`): ein Hinweis, eine Aktion, „Später“. Geschenke werden der beschenkten Person selbst nie angezeigt.

### 3.5 Wochenrunde
Fünf Schritte, etwa zehn Minuten: **Danke** (was wurde erledigt) → **Zettel** (Kühlschrank leeren) → **Woche** (Offenes verteilen) → **Balance** (eine Blase abgeben) → **Zeit zu zweit** (Zettel ziehen und direkt einplanen).

### 3.6 Navigation
`Zuhause` · `Alltag` (Aufgaben, Einkauf, Kalender) · **＋** · `Wir` (Balance, Wochenrunde, Ideen-Glas, Schach) · `Geld` (Haushaltsbuch, Budgets). Jeder Bereich merkt sich die zuletzt geöffnete Seite. Alte Links (`#tasks`, `#mentalload` …) funktionieren weiter.

## 4. Die App als Geschenk

1. **Verpacken** — Einstellungen → „Als Geschenk verpacken“: Für, Von, Widmung, Öffnen ab, bis zu drei persönliche Zettel fürs Ideen-Glas. Ergebnis: Link, QR-Code und druckbare Karte.
2. **Warten** — Vor dem Datum lässt sich das Paket schütteln, aber nicht öffnen.
3. **Auspacken** — Vier Schichten, vier Rätsel, zusammen etwa fünf Minuten:

   | Schicht | Rätsel | Was es schwer macht |
   |---|---|---|
   | Schleife | **Knoten entwirren:** Perlen ziehen, bis sich keine Schnur kreuzt | zwei Runden mit 7 und 10 Perlen |
   | Band | **Siegel brechen:** im richtigen Moment tippen | drei Siegel à vier Treffer, immer schneller, daneben heilt ein Riss |
   | Papier | **Papier abreißen:** gleiche Gegenstände aus dem Zimmer finden | zehn Paare |
   | Schloss | **Schloss knacken:** vier Zeichen durch Kombinieren finden | es zählt nur, *wie viele* sitzen, nicht *welche* |

   Niemand bleibt stecken: Nach 40 Sekunden gibt es einen Tipp, nach drei Tipps lässt sich die Schicht überspringen. Der Fortschritt bleibt nach dem Schließen erhalten. Danach springt die Truhe auf, und die Widmung nennt die Zeit.
4. **Einziehen** — Das leere Zimmer: Aus dem Karton kommt Gegenstand für Gegenstand an seinen Platz. Das ist zugleich die Einführung in die App. Dann zieht eine Katze ein, und zuletzt kommt das Ideen-Glas mit den persönlichen Zetteln.
5. **Zuhause** — Die beschenkte Person ist angemeldet und steht im eingerichteten Zimmer. Kommt die App von einem offenen Home-Server, verbindet sich das leere Gerät von selbst: Personen, Aufgaben und Einkauf sind sofort da.

**Datenschutz:** Der Inhalt steckt vollständig im Teil hinter `#` des Links. Browser senden diesen Teil nicht an den Server. Wer den Link hat, kann die Widmung lesen; das Datum ist eine Überraschungs-Sperre, kein Schutz.

**Grenzen:** Ist ein `HOUSEHOLD_TOKEN` gesetzt, muss es auf dem neuen Gerät einmal unter *Einstellungen → Home-Server* eingetragen werden; es steht bewusst nicht im Geschenk-Link. Der Link funktioniert nur, wenn das Handy der beschenkten Person die Adresse der App erreicht (Home-Server per HTTPS, siehe [`HOMESERVER.md`](HOMESERVER.md)). Auf dem iPhone hat die App auf dem Startbildschirm einen eigenen Speicher; dort fragt sie beim ersten Start „Wer bist du?“, gemeinsame Daten kommen über den Home-Server.

## 5. So testest du es

```bash
npm ci
npm run build
npm run preview
```

Danach `http://localhost:4173` öffnen. Diese Vorschau läuft ohne Home-Server, der echte Haushalt bleibt unberührt. „Beispieldaten laden“ gibt es aus demselben Grund nur ohne aktiven Home-Server.

1. **Ankommen:** Person wählen, „Beispieldaten laden“.
2. **Abladen:** `＋` → `Mittwoch 15 Uhr Zahnarzt @Leon`, `Jeden Montag Müll rausbringen`, `Milch, 6 Eier, Brot`.
3. **Tragen:** *Wir → Balance*: Die Blase „Küche & Müll“ ist gewachsen. Aufgabe abhaken und noch einmal nachsehen.
4. **Wochenrunde:** *Wir → Runde* einmal durchgehen; am Ende steht ein Abend im Kalender.
5. **Geschenk ohne Risiko ansehen:** *Einstellungen → Als Geschenk verpacken → Probe-Auspacken*. Dabei wird nichts gespeichert, und jedes Rätsel lässt sich sofort überspringen.
6. **Geschenk wie echt:** „Öffnen ab“ auf heute stellen und den Link in einem privaten Fenster öffnen. Danach das Datum wieder zurückstellen und den endgültigen Link verschicken.

## 6. Ideen für danach
- Echte Konten statt lokaler Profile, Push bei „Neue Aufgabe für dich“
- Essensplan, der die Einkaufsliste füllt
- Tablet-Kiosk: Das Zimmer als Wandbild
- Kalender-Abgleich mit Google
