# Home-Server Betriebsanleitung (Haushaltsplaner PWA)

Dieses Dokument beschreibt, wie du den **Haushaltsplaner** dauerhaft auf deinem eigenen Home-Server (Raspberry Pi, Mini-PC, Synology/TrueNAS, Proxmox, Unraid) betreibst — inklusive **SQLite-Datenbank**, **Offline-first Multi-Geräte-Sync**, **Echtzeit-Live-Updates (SSE)** und **automatischen täglichen JSON-Backups**.

---

## 1. Architektur im Überblick

- **Kein externes Datenbanksystem nötig:** Der Server nutzt das in **Node.js 22** eingebaute `node:sqlite` (WAL-Modus) und speichert alles in einer einzigen Datei (`data/haushalt.db`).
- **Null externe Laufzeit-Abhängigkeiten:** Läuft auf ARM64 (Raspberry Pi) wie x86_64 ohne native `node-gyp`-Kompilierung.
- **Offline-first bleibt voll erhalten:** Jedes Gerät arbeitet weiter blitzschnell auf seiner lokalen IndexedDB. Änderungen werden bei Netzverbindung automatisch über eine Outbox synchronisiert (Last-Write-Wins + Tombstones für Löschungen) und per Server-Sent Events (`/api/events`) in Echtzeit auf alle anderen Geräte gepusht.
- **Tägliche JSON-Backups:** Automatisch unter `data/backups/haushaltsplaner-backup-YYYY-MM-DD.json` (standardmäßig 14 Tage Rotation, 100 % kompatibel zum manuellen Import in der App).

---

## 2. Schnellstart mit Docker (empfohlen)

```bash
# 1. Konfiguration anlegen (optional HOUSEHOLD_TOKEN setzen)
cp .env.example .env

# 2. Bauen und im Hintergrund starten
docker compose up -d --build

# 3. Zustand prüfen
curl http://localhost:3000/api/health
```

- **Unter Windows mit WSL:** Schritt für Schritt in [`SETUP_WSL.md`](SETUP_WSL.md).
- Startet der Server immer wieder neu und meldet `unable to open database file`, darf er nicht in `./data` schreiben: `sudo chown -R 1000:1000 data`.
- Die App ist danach unter `http://<SERVER-IP>:3000` erreichbar.
- Alle Daten und Backups liegen dauerhaft im Ordner `./data/`.
- **Updates einspielen:** geprüft und mit Sicherung über [`deploy.sh`](DEPLOY.md), oder selbst gebaut:
  ```bash
  git pull
  docker compose up -d --build
  ```

---

## 3. Direkter Start ohne Docker (Node.js 22+)

```bash
npm ci
npm run start
```

`npm run start` baut zuerst die Produktions-PWA (`dist/`) und startet anschließend `node server/index.mjs`.  
Für die lokale Entwicklung parallel zu Vite (`npm run dev` proxyt `/api` automatisch an Port `3000`):

```bash
# Terminal 1: Home-Server-Backend
npm run server

# Terminal 2: Vite Dev-Server mit HMR
npm run dev
```

---

## 4. Geräte verbinden (Handy, Tablet, Laptop)

1. Öffne die App im Browser über deinen Home-Server (`https://haushalt.deine-domain.de` oder `http://<SERVER-IP>:3000`).
2. Gehe in **Einstellungen → Home-Server & Sync**.
3. Wenn die App direkt vom Home-Server geladen wird, lass **Server-URL** einfach leer (Same-Origin). Falls du ein `HOUSEHOLD_TOKEN` in `.env` gesetzt hast, trage es ein.
4. Klicke auf **Verbindung testen** und anschließend auf **Sync aktivieren**.
   - Vorhandene lokale Daten werden beim ersten Sync automatisch hochgeladen und mit dem Server zusammengeführt.

---

## 5. HTTPS für PWA-Installation auf dem Handy

Für die echte **PWA-Installation („Zum Home-Bildschirm“)** und Service Worker im Heimnetz benötigen iOS & Android **HTTPS**. Drei einfache Wege:

1. **Tailscale Serve (am einfachsten, keine Portweiterleitung nötig):**
   ```bash
   tailscale serve --bg 3000
   ```
   Liefert automatisch gültiges Let's-Encrypt-HTTPS für alle Geräte in deinem Tailnet.
2. **Caddy Reverse-Proxy** (automatisches TLS für eigene Domain oder `tls internal` im Heimnetz):
   ```caddyfile
   haushalt.home.arpa {
       reverse_proxy localhost:3000
   }
   ```
3. **Lokale Zertifikate (`mkcert`):** Zertifikate als `certs/key.pem` und `certs/cert.pem` ablegen — der Server aktiviert HTTPS dann automatisch.

---

## 6. API-Endpunkte (z. B. auch für Home Assistant / Kurzbefehle)

Alle Endpunkte außer `/api/health` prüfen bei gesetztem `HOUSEHOLD_TOKEN` den Header `Authorization: Bearer <TOKEN>`.

| Methode & Pfad | Beschreibung |
| --- | --- |
| `GET /api/health` | Status, Version, Revision, Anzahl Datensätze, Uptime |
| `GET /api/events` | Server-Sent-Events-Stream für Live-Sync (`?token=...` möglich) |
| `GET /api/sync?since=<rev>` | Delta-Pull aller Änderungen & Löschungen seit Revision `<rev>` |
| `POST /api/sync/push` | Atomarer Batch-Push (`{ upserts, deletes, clientId }`) |
| `GET /api/stores/:store` | Alle aktiven Einträge eines Stores (z. B. `shoppingItems`, `tasks`, `ideas`) |
| `PUT /api/stores/:store/:id` | Einzelnen Eintrag anlegen/aktualisieren |
| `DELETE /api/stores/:store/:id` | Einzelnen Eintrag als gelöscht markieren (Tombstone) |
| `POST /api/homes/inbox` | Eingang der Hofsuche, eigener Schlüssel `HOFSUCHE_TOKEN` (ohne Schlüssel abgeschaltet) |
| `GET /api/homes/search` | Stand der Haussuche in Fredy |
| `POST /api/homes/search/run` | Sofort suchen, höchstens alle 30 Minuten |
| `GET /api/backup` | Vollständiges JSON-Backup herunterladen |
| `POST /api/backup?mode=replace\|merge` | JSON-Backup einspielen |

Beispiel — einen Artikel per Kurzbefehl / Home Assistant auf die Einkaufsliste setzen:

```bash
curl -X PUT http://<SERVER-IP>:3000/api/stores/shoppingItems/ha-milch-1 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer DEIN_TOKEN" \
  -d '{"name":"Hafermilch","quantity":"2 Packungen","category":"Kühlregal","checked":false,"bio":true}'
```
