# AGENTS.md — Arbeitsanweisungen für dieses Repository

Dieses Repository enthält einen persönlichen, modularen **Haushaltsplaner als Offline-first PWA** (Vite + React + TypeScript + IndexedDB). Der ursprüngliche Python-Code der früheren *Hofsuche* liegt archiviert unter `archive/hofsuche/` und wird nicht mehr aktiv weiterentwickelt.

---

## 1. Verbindlicher Design Guide

**Vor dem Erstellen neuer Module oder Änderungen an der Oberfläche muss [`docs/DESIGN_GUIDE.md`](docs/DESIGN_GUIDE.md) gelesen und strikt eingehalten werden.**

Wichtigste Leitplanken auf einen Blick:
- **Stil „Sky & Tactile“ (Retro × Modern):** Moderne Klarheit (schwebende Pill-Navigation, helle App-Hauptfläche, großzügige Abstände, saubere Zugänglichkeit) nahtlos kombiniert mit charmanten Retro-Elementen (taktile Buttons mit kurzem Klickschatten, dezente Haarlinien-Titelleisten, LCD-Wertkapseln, segmentierte VU-Balken).
- **Farbwelt & Themes:** Fröhliche Himmel-Farben im Standard; **Weihnachts-Edition v1.0** nutzt durchgehend kräftige **Weihnachtsrot- & Tannengrün-Akzente** plus Warmgold. Keine hartcodierten Farben in Modulen — immer zentrale CSS-Tokens aus `src/index.css` nutzen.
- **Dynamischer Hintergrund:** Der Hintergrund passt sich an Wetter (Bright Sky / DWD), Jahreszeit/Tageszeit und besondere Ereignisse (Weihnachten, Geburtstage etc.) an und liegt als eigenes Layer hinter lesbaren Kartenflächen.
- **UI-Libraries:** Moderne Libraries (z. B. Radix UI, Base UI, Motion) dürfen genutzt werden, müssen aber nahtlos über die zentralen Design-Tokens gestylt werden.
- **Strikte No-Gos:** **Keine Fake-OS-Fensterdekoration** (insbesondere **keine macOS-Ampel-Punkte**!) und **keine Filler-/Erklärtexte** (keine Marketing-Slogans oder offensichtlichen Untertitel unter Überschriften).
- **Barrierefreiheit & Motion:** `@media (prefers-reduced-motion: reduce)`, `:focus-visible`, mobile Touch-Ziele und `safe-area-inset-*` konsequent beachten.

---

## 2. Modul-Architektur & Konventionen

Neue fachliche Bereiche werden immer als eigenständige Module nach diesem Schema gebaut:

1. **Eigener Modul-Ordner:** `src/modules/<modulname>/`
   - `<ModulName>Page.tsx`: React-Komponente (exportiert nur Komponenten, damit Fast Refresh & Oxlint sauber bleiben).
   - `index.ts`: Exportiert das `AppModule`-Manifest (`id`, `title`, `shortTitle`, `description`, `icon`, `order`, `navGroup`, `stores`, `component`).
2. **Zentrale Registrierung:** Modul in `src/modules/index.ts` über `registerModules([...])` eintragen.
3. **Lokale Datenhaltung (IndexedDB):**
   - Neue Stores in `src/core/types.ts` (`STORE_NAMES` & `StoreTypeMap`) typisieren.
   - Bei neuen Object Stores `DB_SCHEMA_VERSION` in `src/core/db.ts` erhöhen.
   - Datenzugriffe in Komponenten über den reaktiven Hook `useCollection()` aus `src/core/useCollection.ts` umsetzen, damit Übersicht und JSON-Export/Import automatisch synchron bleiben.
4. **TypeScript-Regeln:**
   - `verbatimModuleSyntax: true` → reine Typ-Imports immer mit `import type`.
   - `erasableSyntaxOnly: true` → keine TS-`enum`s oder Parameter-Properties verwenden (`as const` / Union Types nutzen).
5. **Sprache:** Benutzeroberfläche, Kommentare und Dokumentation auf **Deutsch**.

---

## 3. Pflicht-Checks vor jedem Abschluss / Commit

Nach jeder Code-Änderung ausführen und sicherstellen, dass alle drei Schritte grün durchlaufen:

```bash
npm test      # Vitest Unit-Tests (inkl. fake-indexeddb)
npm run lint  # Oxlint (0 Fehler, 0 Warnungen)
npm run build # TypeScript-Prüfung + Produktions-PWA-Build
```
