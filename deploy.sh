#!/usr/bin/env bash
# Holt die neueste geprüfte Version von GitHub und startet sie.
# Sichert vorher die Daten und kehrt zur alten Version zurück, wenn die neue nicht startet.
# Aufruf: ./deploy.sh   Anleitung: docs/DEPLOY.md
set -euo pipefail

IMAGE="${HAUSHALT_IMAGE:-ghcr.io/org-leon/hofsuche}"
CONTAINER=haushaltsplaner

healthy() {
  local _
  for _ in $(seq 40); do
    if docker exec "$CONTAINER" node -e \
      "fetch('http://127.0.0.1:3000/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))" 2>/dev/null; then
      return 0
    fi
    sleep 1
  done
  return 1
}

backup() {
  local file
  file="data/backups/vor-update-$(date +%Y-%m-%d-%H%M%S).json"
  mkdir -p data/backups
  if ! docker exec "$CONTAINER" node -e "
      const headers = process.env.HOUSEHOLD_TOKEN ? { Authorization: 'Bearer ' + process.env.HOUSEHOLD_TOKEN } : {};
      fetch('http://127.0.0.1:3000/api/backup', { headers }).then(async (r) => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        process.stdout.write(await r.text());
      }).catch((e) => { console.error(e.message); process.exitCode = 1; });" > "$file"; then
    rm -f "$file"
    return 1
  fi
  echo "Daten gesichert: $file"
  # Nur die eigenen Sicherungen aufräumen, die letzten zehn bleiben
  find data/backups -maxdepth 1 -name 'vor-update-*.json' | sort -r | tail -n +11 | xargs -r rm -f
}

main() {
  exec 9> .git/deploy.lock
  flock -n 9 || { echo "Es läuft schon eine Aktualisierung."; return 0; }
  echo "--- $(date '+%d.%m.%Y %H:%M')"

  local target running previous output profile=() failed=.git/deploy-failed
  git fetch -q origin main
  target=$(git rev-parse origin/main)
  running=$(docker inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$CONTAINER" 2>/dev/null || true)
  if [ "$running" = "$target" ] && healthy; then
    echo "Schon aktuell (${target:0:7})."
    return 0
  fi
  if [ "$(cat "$failed" 2>/dev/null)" = "$target" ] && [ "${1:-}" != "--nochmal" ]; then
    echo "Version ${target:0:7} ist schon einmal nicht gestartet. Neuer Versuch mit ./deploy.sh --nochmal"
    return 0
  fi

  if ! output=$(docker pull -q "$IMAGE:$target" 2>&1); then
    if grep -qiE "denied|unauthorized" <<< "$output"; then
      echo "Kein Zugriff auf das Paket. Ist es auf GitHub öffentlich? Siehe docs/DEPLOY.md"
      return 1
    fi
    if grep -qiE "not found|manifest unknown" <<< "$output"; then
      echo "Version ${target:0:7} ist noch nicht fertig geprüft. Später noch einmal versuchen."
      return 0
    fi
    echo "$output"
    return 1
  fi

  if ! git merge -q --ff-only origin/main; then
    echo "Eigene Änderungen stehen im Weg, nichts aktualisiert. Übersicht: git status"
    return 1
  fi

  previous=$(docker inspect --format '{{.Image}}' "$CONTAINER" 2>/dev/null || true)
  if [ -n "$previous" ] && [ "$(docker inspect --format '{{.State.Running}}' "$CONTAINER")" = "true" ]; then
    backup || { echo "Sicherung fehlgeschlagen, nichts aktualisiert."; return 1; }
  fi
  # Fredy nur mitnehmen, wenn er benutzt wird
  if [ -n "$(docker compose --profile hofsuche ps -aq fredy 2>/dev/null)" ]; then profile=(--profile hofsuche); fi

  docker tag "$IMAGE:$target" "$IMAGE:latest"
  if docker compose "${profile[@]}" up -d --no-build && healthy; then
    rm -f "$failed"
    docker rmi "$IMAGE:$target" > /dev/null
    echo "Aktualisiert auf ${target:0:7}: $(git log -1 --format=%s)"
    return 0
  fi

  echo "Version ${target:0:7} startet nicht."
  docker compose logs --tail 20 "$CONTAINER" || true
  echo "$target" > "$failed"
  if [ -n "$previous" ]; then
    docker tag "$previous" "$IMAGE:latest"
    docker compose "${profile[@]}" up -d --no-build
    if healthy; then echo "Die vorherige Version läuft wieder."; else echo "Auch die vorherige Version startet nicht."; fi
  fi
  return 1
}

# In einem Block, damit sich das Skript beim Aktualisieren gefahrlos selbst ersetzen kann
{
  cd "$(dirname "$(readlink -f "$0")")"
  mkdir -p data
  # Unterschale mit eigenem set -e: Hinter || würde Bash Fehler in main übergehen
  set +e
  (set -e; main "$@") 2>&1 | tee -a data/deploy.log
  exit "${PIPESTATUS[0]}"
}
