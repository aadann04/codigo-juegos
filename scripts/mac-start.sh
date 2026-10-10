#!/usr/bin/env bash
# Arranca Plato Offline en la Mac con un solo paso. El repo «codigo-juegos» se clona en ~/codigo-juegos.
#   1. Carga nvm por su cuenta (sirve desde el Dock, donde no se lee ~/.zshrc) y usa el Node de .nvmrc.
#   2. Trae cambios con git pull; si hubo, corre pnpm install y pnpm build.
#   3. Arranca el servidor envuelto en caffeinate -i para que la Mac no se duerma.
#   4. Imprime la IP local y abre el navegador en /host.
# Variables opcionales: PORT (8080), RECREO_NO_BROWSER=1 para no abrir el navegador.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
PORT="${PORT:-8080}"
export PORT

# 1. Node 24 con nvm, leyendo .nvmrc. Si falta algo, mac-setup.sh lo instala.
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
if [ ! -s "$NVM_DIR/nvm.sh" ]; then
  echo "No encontré nvm. Corre primero: \"$ROOT/scripts/mac-setup.sh\""
  exit 1
fi
# nvm no tolera set -eu mientras se carga; se apagan solo en este tramo.
set +eu
# shellcheck disable=SC1091
. "$NVM_DIR/nvm.sh"
nvm use --silent >/dev/null 2>&1
NVM_STATUS=$?
set -eu
if [ "$NVM_STATUS" != "0" ]; then
  echo "No está instalado el Node que pide .nvmrc ($(cat "$ROOT/.nvmrc")). Corre: \"$ROOT/scripts/mac-setup.sh\""
  exit 1
fi
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" != "24" ]; then
  echo "Plato Offline necesita Node 24 y nvm activó $(node -v)."
  exit 1
fi
if ! command -v pnpm >/dev/null 2>&1; then
  echo "No encontré pnpm. Corre: \"$ROOT/scripts/mac-setup.sh\""
  exit 1
fi

# 2. Actualizar solo si hay cambios.
BEFORE="$(git rev-parse HEAD 2>/dev/null || echo ninguno)"
if git remote get-url origin >/dev/null 2>&1; then
  echo "Buscando cambios…"
  git pull --ff-only || echo "Aviso: no se pudo actualizar; sigo con la versión que ya está aquí."
fi
AFTER="$(git rev-parse HEAD 2>/dev/null || echo ninguno)"
if [ "$BEFORE" != "$AFTER" ] || [ ! -d "$ROOT/node_modules" ] || [ ! -f "$ROOT/apps/web/dist/index.html" ]; then
  echo "Instalando y compilando…"
  pnpm install --frozen-lockfile
  pnpm build
fi

# 3. Dirección local para los celulares.
IP=""
if command -v ipconfig >/dev/null 2>&1; then
  IP="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || true)"
fi
echo
echo "Celulares: http://${IP:-<IP de esta Mac>}:${PORT}/play"
echo "Si macOS pregunta si Node puede recibir conexiones, elige «Permitir»."
echo

# 4. Abrir /host en cuanto el servidor responda.
if [ "${RECREO_NO_BROWSER:-0}" != "1" ] && [ "$(uname)" = "Darwin" ]; then
  (
    for _ in $(seq 1 100); do
      if curl -s -o /dev/null "http://localhost:${PORT}/play"; then
        open "http://localhost:${PORT}/host"
        break
      fi
      sleep 0.2
    done
  ) &
fi

# caffeinate -i evita que la Mac se duerma por inactividad mientras corre el servidor.
# Con la tapa cerrada y sin cargador se duerme de todos modos: tapa abierta.
if command -v caffeinate >/dev/null 2>&1; then
  exec caffeinate -i node "$ROOT/apps/server/src/index.ts"
else
  exec node "$ROOT/apps/server/src/index.ts"
fi
