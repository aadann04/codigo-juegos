#!/usr/bin/env bash
# Instalación de una sola vez en la Mac. Se puede volver a correr sin problema.
# El repo «codigo-juegos» se clona en ~/codigo-juegos (sin espacios en la ruta).
#   1. Revisa que haya git (herramientas de línea de comandos de Xcode).
#   2. Instala nvm si falta y, con él, el Node que pide .nvmrc (24).
#   3. Activa pnpm con corepack, en la versión fijada en package.json.
#   4. Instala dependencias y compila la interfaz.
# Después, para jugar: scripts/mac-start.sh
set -euo pipefail

NVM_VERSION="v0.40.8"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "Plato Offline · instalación en $ROOT"

case "$ROOT" in
  *" "*) echo "Aviso: la ruta tiene espacios. Se recomienda clonar en ~/codigo-juegos." ;;
esac

# 1. git
if ! command -v git >/dev/null 2>&1 || ! git --version >/dev/null 2>&1; then
  echo "Falta git. En la Mac instálalo con: xcode-select --install"
  exit 1
fi

# 2. nvm y Node
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
if [ ! -s "$NVM_DIR/nvm.sh" ]; then
  echo "Instalando nvm $NVM_VERSION (agrega unas líneas a tu ~/.zshrc para cargarlo en cada terminal)…"
  curl -fsSL "https://raw.githubusercontent.com/nvm-sh/nvm/$NVM_VERSION/install.sh" | bash
fi
# nvm no tolera set -eu mientras se carga y trabaja; se apagan solo en este tramo.
set +eu
# shellcheck disable=SC1091
. "$NVM_DIR/nvm.sh"
echo "Instalando Node $(cat "$ROOT/.nvmrc") con nvm (lee .nvmrc)…"
nvm install
NVM_STATUS=$?
if [ "$NVM_STATUS" = "0" ]; then
  nvm use --silent >/dev/null
  # Que las terminales nuevas también usen Node 24 (solo si el predeterminado es otro).
  if [ "$(nvm version default)" != "$(nvm version "$(cat "$ROOT/.nvmrc")")" ]; then
    nvm alias default "$(cat "$ROOT/.nvmrc")" >/dev/null
  fi
fi
set -eu
if [ "$NVM_STATUS" != "0" ]; then
  echo "nvm no pudo instalar Node."
  exit 1
fi
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" != "24" ]; then
  echo "Se esperaba Node 24 y está activo $(node -v)."
  exit 1
fi
echo "Node $(node -v) listo."

# 3. pnpm con corepack (viene con Node; no necesita sudo porque Node vive en ~/.nvm).
export COREPACK_ENABLE_DOWNLOAD_PROMPT=0
corepack enable pnpm
echo "pnpm $(pnpm --version) listo."

# 4. Dependencias y compilación. --frozen-lockfile instala exactamente lo de pnpm-lock.yaml.
pnpm install --frozen-lockfile
pnpm build
# La versión de este compilado: mac-start.sh solo vuelve a instalar y compilar si cambia (A-24).
echo "$(git rev-parse HEAD 2>/dev/null || echo ninguno)" > node_modules/.plato-compilado

chmod +x "$ROOT/scripts/mac-start.sh"
echo
echo "Listo. Para jugar: \"$ROOT/scripts/mac-start.sh\""
echo "La guía completa está en docs/INSTALAR-MAC.md"
