#!/bin/bash
# Prueba de humo de la .app en la Mac de Actions (arm64):
#   1. se abre, el servidor responde /host y la base queda en ~/Library/Application Support/Plato Offline;
#   2. «Salir» (como Comando + Q) cierra la app y el servidor;
#   3. si el servidor se cierra solo (como con «Cerrar Plato Offline» en la consola), la app también se cierra.
#   bash tools/paquete/mac/probar.sh <ZIP de arm64>
set -euo pipefail

zip="$1"
tmp="$(mktemp -d)"
ditto -x -k "$zip" "$tmp"
app="$tmp/Plato Offline.app"
datos="$HOME/Library/Application Support/Plato Offline"

esperar() { # esperar <segundos> <descripción> <comando...>
  local limite=$1 que=$2
  shift 2
  for _ in $(seq 1 $((limite * 4))); do
    if "$@" >/dev/null 2>&1; then return 0; fi
    sleep 0.25
  done
  echo "No pasó en $limite s: $que"
  [ -f "$datos/servidor.log" ] && cat "$datos/servidor.log"
  return 1
}
responde() { curl -sf -o /dev/null http://localhost:8080/host; }
app_viva() { pgrep -f "Plato Offline.app/Contents/MacOS/Plato Offline"; }
servidor_vivo() { pgrep -f "servidor/servidor.mjs"; }
no() { ! "$@"; }

echo "Node de adentro: $("$app/Contents/Resources/node/bin/node" --version)"

echo "1. Abrir"
open "$app"
esperar 40 "el servidor responde /host" responde
test -f "$datos/recreo.db"
echo "   /host responde y la base está en la carpeta de datos"

echo "2. Salir"
osascript -e 'tell application id "local.plato-offline" to quit'
esperar 10 "la app se cierra" no app_viva
esperar 5 "el servidor se cierra" no servidor_vivo
echo "   la app y el servidor se cerraron"

echo "3. El servidor se cierra solo"
open "$app"
esperar 40 "el servidor responde /host otra vez" responde
pkill -TERM -f "servidor/servidor.mjs"
esperar 10 "la app se cierra sola" no app_viva
echo "   la app se cerró sola"

# Rosetta: si la Mac de Actions la tiene, también se revisa que el Node de Intel arranque.
x64="$(dirname "$zip")/$(basename "$zip" | sed 's/arm64/x64/')"
if [ -f "$x64" ] && arch -x86_64 /usr/bin/true 2>/dev/null; then
  ditto -x -k "$x64" "$tmp/x64"
  echo "Node de Intel (con Rosetta): $(arch -x86_64 "$tmp/x64/Plato Offline.app/Contents/Resources/node/bin/node" --version)"
fi
echo "Prueba de humo: bien"
