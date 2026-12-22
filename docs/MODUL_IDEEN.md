# Haushaltsplaner — Gesamte Ideensammlung & Modul-Konzepte

> Lebendes Dokument zum Sammeln, Zusammenführen und Priorisieren aller Ideen vor der Umsetzung.  
> **Stand:** 05.12.2026 *(inkl. Ideen aus `app-ideensammlung-v3.md` & Tablet-Kiosk-Modus)*

---

## 1. Release-Konzept & Designsprache

### 1.1 Version 1.0 als Weihnachtsgeschenk (Weihnachtsoptik + Unboxing)
- **Ziel:** Version 1.0 wird als persönliches Weihnachtsgeschenk (Ziel: rechtzeitig vor dem **24.12.**) übergeben — z. B. per QR-Code auf einer gedruckten Weihnachtskarte inkl. Homescreen-Installationshinweis.
- **Geschenk-Unboxing beim ersten Start:** Einmaliger, liebevoller Willkommens-Screen mit persönlicher Widmung und „Geschenk auspacken“-Moment. *(umgesetzt, siehe [`KONZEPT.md`](KONZEPT.md#4-die-app-als-geschenk))*
- **Festliches v1.0-Theme (umschaltbar):** *(umgesetzt)*
  - Weihnachtliche Farbpalette über CSS-Design-Tokens mit kräftigen **Weihnachtsrot- & Tannengrün-Akzenten** plus warmem Gold und Schnee-/Cremeweiß (in Navigation, 3D-Push-Buttons, Badges, Budget-Balken, Schachbrett und Hell-/Dunkelmodus) + automatischer Start nach Totensonntag bis 26.12.
  - Passendes weihnachtliches App-Icon & PWA-Splash-Screen für v1.0. *(optional)*
  - **Nach Weihnachten:** Automatischer oder 1-Klick-Wechsel auf die Standard-Designsprache — die Weihnachts-Edition bleibt als auswählbares Saison-Theme erhalten.

### 1.2 Designsprache: Retro × Modern („Sky & Tactile“) + Dynamischer Hintergrund *(umgesetzt)*
- **Stilrichtung:** Nahtlose Verbindung aus **modernen UI-Bausteinen** (schwebende 5er-Pill-Navigation, luftige helle Karten, weiche Rundungen, klare Typografie) und **charmanten Retro-Elementen** (taktile 3D-Push-Buttons, analoge LCD-Kapseln, dezente Retro-Titelleisten, segmentierte VU-Balken).
- **Farbwelt:** Fröhliche, freundliche **Himmel-Farben** inkl. vollständig abgestimmter Hell- & Dunkelmodus-Paletten für alle Szenen.
- **Lebendiger Hintergrund (Wetter, Jahreszeit & besondere Ereignisse):**
  - **Wetter (über Bright Sky / DWD):** Klarer blauer Himmel bei Sonne, Schieferblau mit Regen/Schnee bei Niederschlag, automatische Feiertags- & Geburtstags-Stimmungen — jederzeit in den Einstellungen überschreibbar oder ruhigstellbar (`prefers-reduced-motion`).

---

## 2. Kern-Module (Wunschliste & Status)

### 2.1 Zuständigkeiten & Mental Load (Bubble-Visualisierung) *(umgesetzt)*
- **Einzelblasen-Ansicht & 1-Klick-Zusammenfassung:** Schwebende Blasen mit 60fps-Federphysik pro Person und Zusammenführung zu Gesamt-Blasen inkl. Score & Prozentanteil.
- **Querschnitts-Basis:** Zentrale **Personen-Profile** (`members`: Name, Kürzel, Farbe), gekoppelt an Aufgaben, Kalender, Mock-Accounts und Schach.

### 2.2 Budgetplaner *(umgesetzt)*
- **Budget-Töpfe:** Monatsbudgets pro Kategorie (z. B. *Lebensmittel*, *Freizeit*) und Projekt-/Sparbudgets (z. B. *Urlaub*, *Möbel*, *Geschenke*).
- **Kopplung ans Haushaltsbuch:** Ausgaben werden automatisch gegen das jeweilige Budget gerechnet (Verbraucht, Restbetrag, Retro-VU-Balken, Warnhinweis + Benachrichtigung bei Überschreitung).

### 2.3 Terminkalender (Google Calendar Sync + Arbeitstermine + Filter + Geburtstagsplaner) *(lokal umgesetzt; Google-Live-Sync offen)*
- **Lokal umgesetzt:** Monats-/Wochen-/Tages-/Jahresansicht, `.ics`-Import, Arbeitstermine optional als *„Belegt“*-Blöcke, Ebenen-Filter, Geburtstagsplaner mit Geschenkideen-Verknüpfung (*Idee*, *Bestellt*, *Verpackt*) und automatischer Geburtstags-Szene.
- **Offen (Backend-Stufe):** Live-Synchronisation mit Google Calendar & externen Arbeitskalender-Feeds.

### 2.4 Aufgaben- & Einkaufslisten-Erweiterungen *(umgesetzt)*
- **Aufgaben:** Personen-Zuweisung (`members`), Inline-Person-Anlegen, Personen-Filter, `(Ich)`-Markierung über aktives Konto.
- **Einkaufsliste:** 14 Laden-Presets mit eigenen Logos + eigene Läden, Laden-Filter, Gruppierung nach Geschäft sowie EU-Bio-Kennzeichnung & Bio-Filter.

### 2.5 Wettermodul (Bright Sky / DWD Open Data) *(umgesetzt)*
- Kostenlose DWD-Live-Daten über `api.brightsky.dev` ohne API-Key, 20-Min.-Offline-Cache, Übersichtskachel + Header-LCD-Temperatur, 24h-Verlauf, 5-Tages-Vorschau, amtliche DWD-Unwetterwarnungen (inkl. Benachrichtigung) & Standortsuche.

### 2.6 Pinnwand *(offen)*
- **Digitale Kühlschranktür:** Haftnotizen, Erinnerungen, wichtige Infos (WLAN, Handwerker, Abholzeiten), kleine Nachrichten oder Bild-Kärtchen — frei anpinnbar, farblich markierbar, schnell wieder abnehmbar.

### 2.7 Langwieriges Schachbrett („Dauer-Brett“ / Fernschach) *(lokal + Offline-KI umgesetzt; Online-Fernschach offen)*
- Vollständiges 8×8-Wohnzimmer-Schachbrett mit FIDE-Regeln (Rochade, En Passant, Umwandlung, Schach/Matt/Patt), Zug-Historie & PGN-Export, Pass-and-Play oder Offline-KI.
- **Offen (Backend-Stufe):** Asynchrones Fernschach über zwei Geräte + Push-Benachrichtigung bei neuem Zug.

### 2.8 Kleines Chatfenster *(offen · Backend-ready)*
- **Funktion:** Kompakte Haushalts-Absprachen direkt in der App (*„Bin einkaufen, fehlt noch was?“*), optional mit Schnellverweisen auf Einkaufsliste oder Termine.
- **Architektur:** Wird mehrgerätefähig, sobald ein kleines Backend / NAS-Bridge-Service dazukommt.

### 2.9 Tablet-Kiosk-Modus (Wand- / Tisch-Dashboard) *(neu · geplant)*
- **Ziel:** Die App dauerhaft als übersichtliches Familien-/Haushalts-Dashboard auf einem Wand- oder Tisch-Tablet im Dauerbetrieb laufen lassen.
- **App-Funktionen:**
  - **Querformat-Manifest:** `orientation` im PWA-Manifest von `portrait-primary` auf `any` öffnen + `display_override: ['fullscreen', 'standalone']`.
  - **Kiosk-Schalter / URL-Modus (`?kiosk=1`):** Startet direkt im Vollbild-Kiosk (`Fullscreen API`), hält das Display über die **Screen Wake Lock API** wach (mit automatischem Re-Acquire) und blendet unnötige Header-Elemente/Install-Banner aus.
  - **Querformat-Dashboard (Split-Screen ohne Scrollen):** Große Uhrzeit + Live-Wetter, heutige Termine, offene Aufgaben, Einkaufsliste und optional das Dauer-Schachbrett nebeneinander auf einer Fläche.
  - **Auto-Rücksprung & Live-Ticker:** Nach Inaktivität (z. B. 2 Min.) automatischer Rücksprung aufs Dashboard; automatischer Mitternachts-, Wetter- und Feiertags-Refresh ohne manuellen Reload.
  - **Nachtmodus / Bildschirmschoner:** Zeitgesteuertes Abdunkeln (z. B. 23:00–06:30 Uhr) auf eine dezente dunkle Uhr zum Schutz von Display & Stromverbrauch.
  - **Optionaler PIN-Schutz:** Sensible Bereiche (*Finanzen*, *Budgets*, *Einstellungen / Daten löschen*) per 4-stelliger PIN sperrbar, wenn Gäste am Tablet vorbeigehen.
- **Tablet-Setup & Betrieb:**
  - **Hosting per HTTPS** (Voraussetzung für PWA, Service Worker & Wake Lock).
  - **Android-Tablet *(empfohlen)*:** *Fully Kiosk Browser* (Vollbild, Aufwecken per Frontkamera-Bewegungserkennung, Nacht-Zeitplan, Autostart) oder installierte PWA + Android *Screen Pinning*.
  - **iPad:** Safari „Zum Home-Bildschirm“ + iPadOS *Geführter Zugriff* (*Guided Access*).
  - **Akku-Schutz:** 80-%-Ladelimit am Tablet oder zeitgesteuerte Steckdose für schonenden Dauerbetrieb.

### 2.10 Konten & Benachrichtigungen *(lokal als Mock umgesetzt; echter Sync offen)*
- **Mock-Accounts:** Lokaler Kontowechsler, Gast-Modus, Rollen (Admin/Mitglied) und persönliche Begrüßung/Filter.
- **Benachrichtigungs-Center:** Glocke im Header mit Ungelesen-Badge und automatischen Meldungen bei Budget-Überschreitungen, Sparzielen, Aufgaben, Schachzügen, Terminen, Unwetterwarnungen und Backup-Importen.

---

## 3. Infrastruktur-Idee: NAS-Zugriff & eigener Sync-Hub

### NAS-Integration & Geräte-Sync (Handy ↔ Wand-Tablet)
Da Browser aus Sicherheitsgründen kein direktes SMB/NFS sprechen und IndexedDB gerätelokal ist, bieten sich drei Wege an:
1. **Kleiner Backend-/API-Bridge-Service auf dem NAS (z. B. Docker / PocketBase) oder Supabase** *(stärkste Option für das Gesamtbild)*:
   - Synchronisiert gemeinsame Haushaltsdaten in Echtzeit zwischen **Handy unterwegs** und **Wand-Tablet zu Hause** (z. B. Einkaufsliste, Aufgaben, Kalender, Pinnwand, Chatfenster, Fernschach-Züge).
   - Kann auf einem eigenen NAS gleichzeitig auf Ordner zugreifen (Notizen, Dokumente, automatische Backups) — komplett selbstgehostet ohne Drittanbieter-Cloud.
2. **WebDAV über HTTPS vom NAS:** Schlank für reinen Dateizugriff (z. B. `.md`-Notizen, Backup-JSONs, Pinnwand-Anhänge).
3. **File System Access API (Desktop/Chromium):** Für bereits im Betriebssystem gemountete Netzlaufwerke (ohne Zusatzservice, aber eingeschränkt auf Desktop-Chromium).
- **Offline-Queue:** Änderungen bei fehlender Verbindung landen in der lokalen IndexedDB und werden bei Wiederverbindung nachsynchronisiert.

---

## 4. Weitere ergänzende Ideen (Backlog)

- **Essensplan & Rezepte** (Wochenplan + Zutaten direkt in die Einkaufsliste)
- **Vorratskammer** (Mindestbestand → automatisch auf Einkaufsliste)
- **Verträge, Abos & Fixkosten-Radar** (Kündigungsfristen & Übernahme ins Haushaltsbuch)
- **Haus-, Garten- & Wartungsintervalle** (Heizung, Rauchmelder, Zählerstände, Reifenwechsel)
- **Kostenaufteilung pro Person** (50/50 oder einkommensproportional)
- **Wochen-Check-in / Review** (kurzer Sonntags-Überblick) *(umgesetzt als „Wochenrunde“)*

---

## 5. Übersicht: Lokal sofort machbar vs. NAS/Backend-Stufe

| Baustein | Sofort lokal (Offline-first PWA) | Mit kleinem NAS-/Backend-Service |
|---|---|---|
| **Design-System + Weihnachts-Theme v1.0** | Vollständig lokal *(umgesetzt inkl. Unboxing)* | – |
| **Wettermodul (Bright Sky / DWD)** | Vollständig lokal *(umgesetzt)* | – |
| **Mental Load & Zuständigkeiten (Bubbles)** | Vollständig lokal *(umgesetzt)* | Live-Sync zwischen Personen |
| **Aufgaben & Einkaufsliste (Personen, Läden, Bio)** | Vollständig lokal *(umgesetzt)* | Live-Sync zwischen Personen |
| **Budgetplaner & Haushaltsbuch** | Vollständig lokal *(umgesetzt)* | Live-Sync zwischen Personen |
| **Schachbrett (Dauer-Brett)** | Lokal + Offline-KI *(umgesetzt)* | Asynchrones Fernschach über 2 Geräte + Push |
| **Terminkalender + Geburtstagsplaner & Geschenkideen** | Lokal + `.ics`-Import *(umgesetzt)* | Live-Sync Google Calendar & Arbeits-Feeds |
| **Mock-Accounts & Benachrichtigungen** | Lokal *(umgesetzt)* | Echte Logins + Push-Benachrichtigungen |
| **Tablet-Kiosk-Modus (Wand-Dashboard)** | Vollständig lokal (Standalone-Tablet, Wake Lock, Split-Screen, Nacht-Dimming, PIN) | Live-Sync Handy ↔ Wand-Tablet |
| **Pinnwand** | Vollständig lokal | Gemeinsame Live-Pinnwand + NAS-Bilder |
| **Chatfenster** | Entwurf / Platzhalter | Echtes Messaging |
| **NAS-Dateizugriff & Auto-Backup** | File System Access API (Desktop) | Docker-Bridge / WebDAV + Offline-Queue |

---

## 6. Offene Fragen für die weitere Planung

1. **Weihnachts-Deadline (24.12.):** Soll die **Pinnwand** noch vor dem 24.12. rein? (Das Geschenk-Unboxing ist umgesetzt.)
2. **Tablet-Kiosk-Hardware:** Android-Tablet oder iPad, und eher Quer- oder Hochformat?
3. **Sync / NAS-Setup:** Läuft bereits ein NAS / Homeserver (Synology, QNAP, Raspberry Pi mit Docker) oder wäre für den Start ein leichtgewichtiger Sync-Dienst (z. B. Supabase / PocketBase) sinnvoller?
