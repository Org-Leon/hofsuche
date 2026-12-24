# Ausliefern

```
Änderung auf main ─ GitHub prüft (Tests, Lint, Build) ─ Docker-Paket ─ startet es? ─ veröffentlicht
                                                                                          │
                                       PC zu Hause: deploy.sh ─ Daten sichern ─ starten ─ prüfen ─┘
```

Der PC holt sich die Version selbst ab. GitHub hat keinen Zugang zu eurem Netz. Einen GitHub-Runner auf dem PC gibt es bewusst nicht: Bei öffentlichen Repositories könnten Fremde darüber Code auf dem Rechner ausführen ([GitHub rät davon ab](https://docs.github.com/en/actions/reference/security/secure-use)).

## Einmal einrichten

1. Nach dem ersten erfolgreichen Lauf auf `main` das [Paket öffentlich stellen](https://github.com/users/Org-Leon/packages/container/hofsuche/settings): *Danger Zone → Change visibility → Public*. Es enthält nur, was ohnehin im öffentlichen Repository steht, keine `.env` und keine Daten. Das lässt sich nicht rückgängig machen.
2. Skript holen, im Ubuntu-Fenster:

   ```bash
   cd ~/hofsuche && git pull
   ```

## Aktualisieren

```bash
~/hofsuche/deploy.sh
```

- Läuft nur mit einer Version, die alle Prüfungen bestanden hat. Ist sie noch nicht fertig, passiert nichts.
- Sichert vorher alle Daten nach `data/backups/vor-update-….json`, die letzten zehn bleiben.
- Startet die neue Version nicht, läuft danach wieder die alte. Dieselbe Version wird nicht noch einmal versucht, außer mit `./deploy.sh --nochmal`.
- Fredy läuft weiter, solange sich an seinen Einstellungen in `docker-compose.yml` oder `.env` nichts geändert hat.
- Protokoll: `data/deploy.log`

## Automatisch jede Nacht

PowerShell:

```powershell
schtasks /Create /TN "Haushaltsplaner Update" /SC DAILY /ST 04:30 /TR "wsl.exe --cd ~ -e bash hofsuche/deploy.sh"
```

Der PC muss an und angemeldet sein. Heißt die Standard-Distribution nicht Ubuntu, nach `wsl.exe` noch `-d Ubuntu` ergänzen. Sofort testen:

```powershell
schtasks /Run /TN "Haushaltsplaner Update"
```

Wieder abschalten:

```powershell
schtasks /Delete /TN "Haushaltsplaner Update"
```

## Eine Sicherung zurückspielen

In der App unter *Einstellungen → Daten und Backup → Backup importieren* die Datei aus `data/backups` mit *Ersetzen* einspielen. Unter Windows liegt der Ordner im Explorer unter `\\wsl$\Ubuntu\home\<Name>\hofsuche\data\backups`.

## Selbst bauen

`docker compose up -d --build` geht weiterhin, etwa zum Ausprobieren eigener Änderungen. Der nächste Lauf von `deploy.sh` ersetzt sie durch die Version von `main`.
