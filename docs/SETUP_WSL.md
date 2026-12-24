# Einrichten unter Windows mit WSL, bereit zum Verschenken

Ziel: Der Haushaltsplaner läuft auf einem Windows-PC, zwei Handys erreichen ihn sicher per HTTPS, und das Geschenk lässt sich am vereinbarten Tag auspacken.

```
Handy 1 ─┐
         ├─ Tailscale (HTTPS) ─ Windows-PC ─ Docker Desktop (WSL 2) ─ Haushaltsplaner ─ ./data
Handy 2 ─┘
```

**Zwei Wege:** Mit Tailscale (Schritte 1 bis 8) läuft alles, auch unterwegs. Lässt sich das andere Handy vorher nicht vorbereiten, gilt [Nur im WLAN](#nur-im-wlan); Tailscale kommt dann später dazu.

Reihenfolge einhalten: Die Adresse aus Schritt 3 steckt im QR-Code. Ändert sie sich später, funktioniert die gedruckte Karte nicht mehr.

## 1. PC vorbereiten

1. PowerShell **als Administrator**:

   ```powershell
   wsl --install
   ```

   ```powershell
   wsl --update
   ```

   Falls WSL neu war: neu starten, Ubuntu öffnen, Benutzer anlegen.
2. [Docker Desktop](https://docs.docker.com/desktop/setup/install/windows-install/) installieren und starten. Unter *Settings → Resources → WSL Integration* Ubuntu einschalten, unter *General* den Start bei der Anmeldung.
3. Der PC darf nicht einschlafen, sonst ist die App weg. PowerShell als Administrator:

   ```powershell
   powercfg /change standby-timeout-ac 0
   ```

   ```powershell
   powercfg /change hibernate-timeout-ac 0
   ```

   Laptop: Netzteil anstecken und den Deckel offen lassen. Bildschirm sperren ist in Ordnung, abmelden nicht.

## 2. App starten

Im Ubuntu-Terminal, nicht unter `/mnt/c`:

```bash
cd ~ && git clone https://github.com/Org-Leon/hofsuche.git
```

```bash
cd ~/hofsuche && cp .env.example .env && sed -i 's/^BIND=.*/BIND=127.0.0.1/' .env
```

```bash
sudo chown -R 1000:1000 data
```

```bash
docker compose up -d --build
```

```bash
curl http://localhost:3000/api/health
```

**Passt, wenn** `"status":"ok"` erscheint und `http://localhost:3000` im Windows-Browser die App zeigt. Dort noch **nichts antippen**, eingerichtet wird erst über die endgültige Adresse.

`HOUSEHOLD_TOKEN` in `.env` leer lassen: Den Zugang schützt Tailscale, und nur ohne Schlüssel verbindet sich das Geschenk von selbst.

## 3. Sichere Adresse mit Tailscale

Tailscale auf **Windows** installieren, nicht in WSL.

1. [Tailscale](https://tailscale.com/download) installieren und anmelden.
2. In der [Verwaltung](https://login.tailscale.com/admin/machines) den PC umbenennen, zum Beispiel in `zuhause`. Der Name steht später in der Adresse und wird für das Zertifikat in ein öffentliches Verzeichnis eingetragen, also nichts Persönliches wählen.
3. Beim selben Gerät im Menü *Disable key expiry* wählen, sonst muss es sich nach 180 Tagen neu anmelden.
4. PowerShell als Administrator:

   ```powershell
   tailscale serve --bg 3000
   ```

   Fragt Tailscale nach HTTPS, den angezeigten Link öffnen und zustimmen. Die ausgegebene Adresse `https://zuhause.….ts.net` ist ab jetzt **die** Adresse der App.
5. Tailscale auf dem **eigenen Handy** installieren, mit demselben Konto anmelden, einschalten.

**Passt, wenn** das eigene Handy die Adresse mit **ausgeschaltetem WLAN** öffnet.

## 4. Die zwei Personen anlegen

Konten mit Passwort gibt es nicht. Jedes Gerät merkt sich, wer es benutzt; die Daten liegen gemeinsam auf dem Server.

1. Am PC die `https://…ts.net`-Adresse öffnen. Bei „Wer bist du?“ den eigenen Namen wählen oder über **Andere Namen** beide Namen eintragen. Später ergänzen oder umbenennen: Namenskreis oben rechts → *Wer wohnt hier?*
2. Auf dem eigenen Handy dieselbe Adresse öffnen und den eigenen Namen antippen. Dann installieren:
   - **Android (Chrome):** Menü → *App installieren*
   - **iPhone (Safari):** Teilen → *Zum Home-Bildschirm*. Die App fragt dort noch einmal, wer du bist.
3. Die zweite Person richtet sich beim Auspacken selbst ein. Ihr Name muss im Geschenk **genau gleich** geschrieben sein.

**Passt, wenn** ein Einkaufsartikel vom PC sofort auf dem Handy erscheint. Beispieldaten nicht laden, sie würden im echten Haushalt landen.

Schön zum Einzug: ein paar echte Aufgaben, Geburtstage und ein gemeinsamer Termin.

## 5. Geschenk packen

Am PC über die `https://…ts.net`-Adresse: *Einstellungen → Als Geschenk verpacken*.

1. Für, Von, Widmung, *Öffnen ab* und bis zu drei Zettel ausfüllen.
2. **Probe-Auspacken** ansehen. Dabei wird nichts gespeichert.
3. Prüfen, dass der Link mit `https://…ts.net` beginnt.
4. *Karte drucken*, den Link zusätzlich an sich selbst schicken.
5. Den **gedruckten** Code mit dem eigenen Handy scannen, in einem privaten Tab.

**Passt, wenn** dort „Morgen ist es so weit“ steht.

## 6. Handy der beschenkten Person

Ohne Tailscale erreicht ihr Handy die App nicht. Das ist der einzige Schritt, der die Überraschung streift, er zeigt aber noch nichts von der App:

1. Tailscale installieren, anmelden (mit demselben Konto oder als [eingeladene Person](https://login.tailscale.com/admin/users)), einschalten. Ein anderes VPN dabei ausschalten.
2. Zum Testen `https://…ts.net/api/health` öffnen, danach den Tab schließen.

**Passt, wenn** eine Zeile mit `"status":"ok"` erscheint.

## 7. Generalprobe

- [ ] PC einmal neu starten und anmelden, **kein** Terminal öffnen, zwei Minuten warten: Handy erreicht die App.
- [ ] Alle Terminals zu, zehn Minuten warten: Handy erreicht die App immer noch.
- [ ] `~/hofsuche/data/backups` enthält eine Datei von heute.

## 8. Am Tag selbst

1. PC an und angemeldet, Adresse auf dem eigenen Handy kurz öffnen.
2. Auf dem anderen Handy Tailscale eingeschaltet lassen.
3. Karte überreichen und mit der normalen Kamera scannen, der Link soll in Safari oder Chrome aufgehen.
4. Nach „Einziehen“ gemeinsam auf den Startbildschirm legen (wie in Schritt 4). Auf dem iPhone fragt die App dabei noch einmal „Wer bist du?“.

## Wenn etwas klemmt

| Problem | Lösung |
|---|---|
| Handy lädt ewig | Ist Tailscale auf beiden Geräten an? `tailscale serve status` am PC |
| `localhost:3000` geht nicht | `docker compose ps`, dann `docker compose logs --tail 30` |
| Server startet ständig neu, `unable to open database file` | `sudo chown -R 1000:1000 data`, dann `docker compose up -d` |
| Falscher Name oder Datum im Geschenk | Neu ausfüllen und neu drucken; der Inhalt steckt im Code selbst |
| Daten auf dem Server zurücksetzen | Nicht nur `data` leeren: Geräte, die schon verbunden waren, übertragen danach nicht mehr alles. Dort auch die Websitedaten löschen |

## Nur im WLAN

Auspacken, zwei Personen, Abgleich in Echtzeit, Schach und Höfe funktionieren. Erst mit Tailscale kommen dazu: Installation als App, Öffnen ohne Netz, Zugriff von unterwegs.

1. **PC vorbereiten** wie in Schritt 1.
2. **App starten** wie in Schritt 2, aber ohne den `sed`-Befehl. In `.env` muss `BIND=0.0.0.0` stehen (Vorgabe).
3. **Feste Adresse:** In PowerShell `ipconfig` ausführen und die IPv4-Adresse des WLAN- oder LAN-Adapters ablesen, zum Beispiel `192.168.178.20`. Nicht die von „vEthernet (WSL)“. Im Router einstellen, dass der PC immer diese Adresse bekommt (FRITZ!Box: *Heimnetz → Netzwerk → PC bearbeiten*). Sie steckt im QR-Code.
4. **Windows-Firewall öffnen.** Das Netzwerk muss in Windows als *Privat* eingestellt sein. PowerShell als Administrator:

   ```powershell
   New-NetFirewallRule -DisplayName "Haushaltsplaner" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private
   ```

   **Passt, wenn** das eigene Handy im WLAN `http://192.168.…:3000` öffnet.
5. **Personen und Geschenk** wie in Schritt 4 und 5, am PC ebenfalls über `http://192.168.…:3000`, nicht über `localhost`. Der Hinweis „nur im selben WLAN“ ist richtig so. Noch nichts auf den Startbildschirm legen, die Adresse ändert sich später.
6. **Generalprobe:** PC neu starten, anmelden, kein Terminal öffnen. Den gedruckten Code mit dem eigenen Handy in einem privaten Tab scannen: „Morgen ist es so weit“.
7. **Am Tag selbst:** Das andere Handy muss im selben WLAN sein, nicht im Gastnetz, und ohne VPN.

Erreicht das Handy die App nicht, obwohl sie am PC läuft: *Windows-Sicherheit → Firewall → App durch Firewall zulassen* und dort nachsehen, ob Docker Desktop für private Netze erlaubt ist. Eine Sperre geht der Freigabe aus Punkt 4 vor.

Alle im selben WLAN können die Daten öffnen.

**Später auf Tailscale umziehen:** Schritt 3 nachholen, in `.env` `BIND=127.0.0.1` setzen, `docker compose up -d`. Danach auf jedem Handy die neue Adresse öffnen, den eigenen Namen antippen und die App installieren. Die Daten liegen auf dem Server und sind sofort wieder da.

## Hofsuche mit Fredy (optional)

Erst wenn alles andere steht. In `.env` ein `FREDY_PASSWORT` (ab 10 Zeichen) und ein `HOFSUCHE_TOKEN` (ab 16 Zeichen) eintragen, dann:

```bash
docker compose --profile hofsuche up -d --build
```

```bash
docker compose exec fredy node /hofsuche/einrichten.mjs
```

Mehr dazu, auch zu den Regeln der Portale: [`HOFSUCHE.md`](HOFSUCHE.md).

## Später aktualisieren

```bash
~/hofsuche/deploy.sh
```

Einrichtung und automatische Aktualisierung: [`DEPLOY.md`](DEPLOY.md).
