# Hofsuche neu gedacht — Bestand, Recherche, Empfehlung

> Stand: 23.12.2026 · **Entschieden: Wir starten mit Fredy.** Der Mail-Weg aus Abschnitt 4 bleibt die Alternative, falls die Portale Fredy aussperren.

## Fredy starten

[Fredy](https://github.com/orangecoding/fredy) ist eine eigenständige, selbst gehostete Haussuche. Sie läuft neben dem Haushaltsplaner und hat keinen Zugriff auf dessen Daten. Nötig ist nur ein Gerät mit Docker; ein normaler PC reicht zum Ausprobieren.

1. In `.env` (Vorlage: `.env.example`) ein eigenes `FREDY_PASSWORT` eintragen.
2. Starten und einrichten:

   ```bash
   docker compose up -d fredy
   docker compose exec fredy node /hofsuche/einrichten.mjs
   ```

3. `http://localhost:9998` öffnen, als `admin` anmelden, unter *Jobs* auf *Run* klicken. Deutsch gibt es in den *User Settings*.

Das Skript setzt das Passwort, stellt den Abstand auf 12 Stunden, schaltet die Nutzungsstatistik ab und legt die Suchen aus [`fredy/suchen.json`](../fredy/suchen.json) an. Eigene Suchen: im Browser beim Portal filtern, nach Datum sortieren, Adresse kopieren und in Fredy als neuen Job einfügen.

**Vom Handy erreichbar machen:** erst einrichten, dann `FREDY_BIND=0.0.0.0` in `.env` setzen und `docker compose up -d fredy` erneut ausführen. Nur im Heimnetz, nicht ins Internet stellen.

**Gut zu wissen**
- Fredy ruft Portale automatisch ab. ImmoScout24 und Kleinanzeigen untersagen das (Abschnitt 2). Ein Portal kann die Internetadresse zeitweise sperren. Deshalb nur zweimal täglich, nur privat, keine Proxys.
- Fredy schreibt abgelehnte Passwörter im Klartext ins Protokoll. Dort kein Passwort verwenden, das auch woanders gilt, und Protokolle nicht weitergeben.
- Die Grundstücksgröße filtert nur ImmoScout24 über den Link. Bei den anderen Portalen steht sie im Inserat.
- Lizenz: für den eigenen Gebrauch frei, Verkauf nicht erlaubt.

## Wischen in der App

Unter *Wir → Höfe* (oder über das Bild an der Wohnzimmerwand) kommen die Funde als Kartenstapel:

- **Rechts** will ich, **links** nö, **hoch** Traumhof. Geht auch mit den Knöpfen und Pfeiltasten; der letzte Wisch lässt sich zurücknehmen.
- **Match**, wenn alle im Haushalt denselben Hof wollen. Ihr seht vorher nur, *dass* die andere Person gewischt hat, nicht *wie*.
- **Alles sehen** zeigt Bilder, alle Angaben samt Lücken, geschätzte Gesamtkosten, Bewertung und Originaltext. Fehlendes lässt sich eintragen oder als Inseratstext einfügen.
- Die Prozentzahl erscheint erst ab drei bekannten Kriterien. Höfe, die ein Muss-Kriterium sicher verfehlen, stehen nur unter *Alle*. Regeln: `src/core/homes.ts`.

**Suche einstellen** unter *Höfe → Wonach wir suchen*: Regionen, Umkreis um einen Ort, Kaufpreis, Portale, Suchwörter für Kleinanzeigen, gesperrte Wörter und eigene Suchlinks. Grundstück und Wohnfläche kommen aus *Unsere Kriterien*. Der Home-Server gibt das als Suche „Unsere Hofsuche“ an Fredy weiter (`server/fredy.mjs`) und schaltet beim ersten Speichern die Startsuchen aus `suchen.json` ab. *Jetzt suchen* geht höchstens alle 30 Minuten.

- Regionen und Preis der App überschreiben, was in Fredy an „Unsere Hofsuche“ geändert wird. Fahrzeit-Limit, Marktziel, Mindestzimmer und ausgeschlossene Orte aus Fredy bleiben erhalten. Weitere eigene Suchen in Fredy bleiben unberührt.
- Beim Umkreis fragt ImmoScout genau den Kreis ab. Die anderen Portale suchen weiter in den Regionen, Fredy sortiert danach aus. Höfe ohne erkennbare Adresse bleiben drin.
- Die Kleinanzeigen-Adressen für Sachsen-Anhalt, Thüringen und Mecklenburg-Vorpommern sind noch nicht am Portal geprüft.

*Unsere Kriterien* bestimmen zusätzlich, was im Stapel landet und in welcher Reihenfolge.

**ILB-Förderung:** Bei Höfen in Brandenburg schätzt die App ein, ob Gebiet, Sanierungsbedarf, Wohnfläche und Baujahr passen (`src/core/ilb.ts`), und verlinkt ILB, Richtlinie und Gebietskarte. Bestätigt über die offiziellen Seiten: mindestens 500 € Baukosten je m², 20 % mehr Wohnfläche beim Bestandserwerb, Baujahr vor Oktober 2009, und dass beim Bestandserwerb ein Gebiet irgendwo im Ort genügt. **Noch im Original zu prüfen:** die Grenze von 140 bzw. 200 m² speziell für den Bestandserwerb sowie die Gemeindeliste (Stand 30.06.2026).

**Fredy mit der App verbinden:** Der Haushaltsplaner muss über Docker laufen. In `.env` ein `HOFSUCHE_TOKEN` mit mindestens 16 Zeichen setzen, dann:

```bash
docker compose --profile hofsuche up -d --build
docker compose exec fredy node /hofsuche/einrichten.mjs
```

Neue Funde landen danach von selbst im Stapel. Schon vorher gefundene Inserate schickt Fredy nicht nach. Verbunden liest Fredy zu jedem neuen Hof auch die Inseratsseite, damit Bilder und Beschreibung ankommen; das ist ein zusätzlicher Abruf je Hof (abschaltbar über `mitDetails` in `fredy/suchen.json`).

**Sicherheit:** Der Home-Server meldet sich bei Fredy an, Fredy bekommt dadurch keinen Zugriff auf Haushaltsdaten. Der Schlüssel öffnet nur `POST /api/homes/inbox` und kann dort nur Höfe ablegen. Inserate gelten als fremder Text: Es werden nur bekannte Felder übernommen, gekürzt und als reiner Text angezeigt. Bilder lädt das Handy direkt beim Portal.

## 1. Was es schon gibt

Die ursprüngliche Hofsuche liegt vollständig unter [`archive/hofsuche/`](../archive/hofsuche/) und ihre Tests laufen noch (11 von 11). Übernehmen lohnt sich:

| Baustein | Inhalt | Wert für den Neubau |
|---|---|---|
| `config.example.toml` | Muss-Kriterien, Budget, Gewichte, Sanierungskosten je Zustand | Startwerte |
| `scoring.py` | Punkte für Budget, Bahn, Fahrzeit, Nebengelass, Ruhe, Zustand, ILB, Region | fast 1:1 übertragbar |
| `parse.py` | Exposé-Links aus Mails erkennen (auch hinter Tracking-Links), Angaben aus Text lesen | Kern der neuen Lösung |
| `sources/mail.py` | Suchauftrag-Mails per IMAP lesen, ohne etwas zu verändern | Kern der neuen Lösung |
| `data/startliste.json` | 34 Inserate vom 01.11.2026 (22 Brandenburg, 12 Sachsen) | Testdaten, vermutlich teils veraltet |
| `data/ilb_orte.txt` | 166 Gemeinden mit ILB-Gebietskulisse | vor Nutzung aktualisieren |

Schon damals war das Ergebnis: ImmoScout24 blockt Abrufe praktisch immer, der verlässliche Weg sind die Suchaufträge per Mail.

## 2. Wie kommt man an die Angebote?

| Weg | Geht das? | Bewertung |
|---|---|---|
| **Suchaufträge per Mail** | Ja. [Kleinanzeigen](https://hilfe.kleinanzeigen.de/hc/de/articles/17102975598492) bietet sie offiziell an, ImmoScout24 laut [Ratgeber](https://www.searchplace.ai/blog/immobilien-suchagent-einrichten) sofort, stündlich oder täglich. | **Empfohlen.** Vorgesehener Weg der Portale, stabil, kostenlos. |
| Portale automatisch abrufen | Technisch teils, erlaubt nein. | Die [ImmoScout24-AGB](https://www.immobilienscout24.de/agb/verbraucher-agb.html) untersagen Abfragen durch Skripte, Bots und Crawler; Kleinanzeigen schließt Crawler laut [Nutzungsbedingungen](https://themen.kleinanzeigen.de/nutzungsbedingungen/) ohne Zustimmung aus. |
| Fertige Software ([Fredy](https://github.com/orangecoding/fredy)) | Ja, deckt 38 Portale ab. | Bequem, arbeitet aber gegen die Regeln der Portale und an deren Bot-Schutz vorbei. Der Quellcode vermerkt, dass Immowelt seine Suchschnittstelle seit November 2026 sperrt. Risiko: Sperre, ständiges Nachbessern. |
| Offizielle ImmoScout24-Schnittstelle | Nur mit Registrierung und Freigabe, auf Partner ausgerichtet. | Für Privatleute kein realistischer Weg. |
| Offizielle KI-Anbindung | ImmoScout24 hat seit Januar 2026 eine [App in ChatGPT](https://www.scout24.com/fileadmin/user_upload/IS24_20260130_ChatGPT.pdf). Für Claude war im Verzeichnis keine Anbindung deutscher Portale zu finden. | Gut zum Stöbern von Hand, kein Baustein für die App. |
| Websuche durch einen Agenten | Im Test: einzelne passende Höfe, aber ohne verlässlichen Preis, Grundstücksgröße oder Datum. | Nur als Ergänzung. |

**Folge:** Der Engpass ist nicht die Intelligenz, sondern der Zugang. Auch ein Agent darf und kann die Portale nicht einfach öffnen. Die Suchauftrag-Mails sind für jede Variante der Eingang.

## 3. Was kann ein Agent übernehmen?

[Geplante Aufgaben in Claude Code](https://code.claude.com/docs/en/routines) laufen in der Cloud, auch wenn kein Rechner an ist. Alle 12 Stunden ist möglich (Mindestabstand eine Stunde), nötig ist ein bezahltes Abo, und jeder Lauf zählt auf dessen Nutzung.

| | A · Server liest Mails | B · Agent liest Mails |
|---|---|---|
| Einrichtung | Postfach + App-Passwort | Postfach + Gmail-Anbindung + privates Repository + Zugangsschlüssel für den Server |
| Kosten | keine | Abo-Nutzung je Lauf |
| Verlässlichkeit | feste Regeln, immer gleich | versteht Freitext besser, Ergebnis schwankt |
| Zugriff | bleibt auf dem eigenen Server | Die [Gmail-Anbindung](https://support.claude.com/en/articles/10166901-use-google-workspace-connectors) gilt für das ganze Konto und kann auch senden und weiterleiten |

Mails und Inserate sind fremder Text und können Anweisungen an einen Agenten enthalten. Deshalb: nie das private Postfach anbinden und dem Agenten nur geben, was er wirklich braucht.

## 4. Alternative ohne Portalabruf: Mails lesen, der Agent recherchiert

```text
Portale ──Suchauftrag──▶ eigenes Postfach ──▶ Home-Server ──▶ App
                         nur für die Suche    2× täglich:      Rangliste,
                                              lesen, Doppelte   merken, Notiz
                                              entfernen,            │
                                              bewerten              │ gemerkte Höfe
                                                  ▲                 ▼
                                                  └── Recherche ◀─ Agent
                                                      zurück       1× täglich
```

1. **Holen (ohne KI):** Der Home-Server liest morgens und abends das Postfach, erkennt neue Inserate, entfernt Doppelte und vergibt Punkte.
2. **Ansehen:** Ein neuer Bereich „Hofsuche“ zeigt die Rangliste. Ihr öffnet ein Inserat selbst beim Portal und könnt den Text einfügen; die App liest fehlende Angaben heraus.
3. **Recherchieren (Agent, Stufe 2):** Für gemerkte Höfe prüft der Agent, was nicht im Inserat steht: nächster Bahnhof und Takt, Ort, Förderung, Besonderheiten.

**Abschottung des Agenten:** Er arbeitet nur in einem eigenen privaten Repository mit der Liste der gemerkten Höfe. Keine Mails, keine Haushaltsdaten, kein Zugang zum Heimnetz. Der Server holt die Antworten dort ab und übernimmt nur erwartete Felder.

## 5. Reihenfolge

1. **Sofort möglich:** neues Postfach anlegen und Suchaufträge auf ImmoScout24, Immowelt, Kleinanzeigen und ohne-makler.net einrichten. Filter etwas weiter fassen als die Muss-Kriterien, weil Privatinserate oft Angaben weglassen.
2. Home-Server einrichten (siehe [`HOMESERVER.md`](HOMESERVER.md)).
3. Stufe 1 bauen: Abruf, Bewertung, Bereich in der App, Hinweis des Begleiters bei guten neuen Treffern.
4. Stufe 2 bauen: Recherche-Agent.

## 6. Noch zu prüfen

- **Echte Suchauftrag-Mails:** Welche Angaben stehen je Portal wirklich darin? Davon hängt ab, wie gut die automatische Bewertung ohne Nachtragen ist. Zwei bis drei Beispielmails je Portal genügen.
- **Portalregeln:** Die Bedingungen wurden nur über Suchergebnisse gelesen, nicht im Original. Zu Immowelt war kein Wortlaut zu finden.
- **App-Passwörter bei Gmail:** laut Suchergebnissen weiter nutzbar, von Google selbst nicht bestätigt gefunden.
- **Zwangsversteigerungen:** Fredy unterstützt das [ZVG-Portal](https://www.zvg-portal.de/) der Justiz. Die Länderkürzel `br` und `sn` in `suchen.json` sind noch nicht am echten Portal geprüft.
- **Kommunale Leerstandsbörsen:** in dieser Runde nichts Belastbares gefunden.
