#!/usr/bin/env bash
# Arranca Plato Offline en la Mac con un solo paso. El repo «codigo-juegos» se clona en ~/codigo-juegos.
#   1. Carga nvm por su cuenta (sirve desde el Dock, donde no se lee ~/.zshrc) y usa el Node de .nvmrc.
#   2. Trae cambios con git pull; si hubo, corre pnpm install y pnpm build. Sin internet (router portátil)
#      salta todo lo que descarga, avisa y sigue con la versión que ya está aquí.
#   3. Arranca el servidor envuelto en caffeinate -i para que la Mac no se duerma.
#   4. Abre el navegador en /host; el servidor imprime la dirección para los celulares.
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

# 2. Actualizar solo si hay cambios y hay internet. Se prueba con un intento de 3 s para no quedarse esperando
#    en una red sin salida (el router portátil). Sin internet, corepack y pnpm no intentan descargar nada.
export npm_config_update_notifier=false
ONLINE=0
if curl -s -o /dev/null --max-time 3 https://registry.npmjs.org/ 2>/dev/null; then ONLINE=1; fi
if [ "$ONLINE" != "1" ]; then
  export COREPACK_ENABLE_NETWORK=0
  echo "Aviso: no hay internet. Me salto la actualización y sigo con la versión que ya está aquí."
fi
BEFORE="$(git rev-parse HEAD 2>/dev/null || echo ninguno)"
if [ "$ONLINE" = "1" ] && git remote get-url origin >/dev/null 2>&1; then
  echo "Buscando cambios…"
  GIT_TERMINAL_PROMPT=0 git pull --ff-only || echo "Aviso: no se pudo actualizar; sigo con la versión que ya está aquí."
fi
AFTER="$(git rev-parse HEAD 2>/dev/null || echo ninguno)"
# La versión del último compilado que terminó bien. Si una instalación o compilación falló (o se interrumpió), no
# coincide y se vuelve a intentar, en vez de arrancar con lo viejo (A-24).
MARCA="$ROOT/node_modules/.plato-compilado"
COMPILADO="$(cat "$MARCA" 2>/dev/null || echo ninguno)"
if [ "$BEFORE" != "$AFTER" ] || [ "$COMPILADO" != "$AFTER" ] || [ ! -d "$ROOT/node_modules" ] || [ ! -f "$ROOT/apps/web/dist/index.html" ]; then
  if [ "$ONLINE" = "1" ]; then
    echo "Instalando y compilando…"
    if ! pnpm install --frozen-lockfile; then
      echo "No se pudo instalar. Plato Offline no arranca con una instalación a medias: revisa la conexión y vuelve a correr este script."
      exit 1
    fi
  else
    # Sin internet solo sirve lo que ya está en el almacén de pnpm de esta Mac.
    echo "Aviso: hay que instalar y no hay internet. Intento instalar desde el almacén de esta Mac…"
    if ! pnpm install --frozen-lockfile --offline; then
      echo "No se pudo instalar sin internet. Conéctate a una red con internet una vez, corre de nuevo este script y regresa al router."
      exit 1
    fi
  fi
  echo "Compilando…"
  if ! pnpm build; then
    echo "No se pudo compilar. Plato Offline no arranca con el compilado viejo: copia las últimas 20 líneas de arriba en el reporte."
    exit 1
  fi
  echo "$AFTER" > "$MARCA"
fi

# 3. La dirección para los celulares la imprime el servidor al arrancar (la de la Wi-Fi primero).
echo
echo "Si macOS pregunta si Node puede recibir conexiones, elige «Permitir»."
echo "Si la Mac tiene varias redes (Wi-Fi y cable), la pantalla principal deja cambiar la del QR con un toque."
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

# caffeinate -di evita que la Mac se duerma por inactividad y que se apague la pantalla (la pantalla principal)
# mientras corre el servidor. Con la tapa cerrada y sin cargador se duerme de todos modos: tapa abierta.
if command -v caffeinate >/dev/null 2>&1; then
  exec caffeinate -di node "$ROOT/apps/server/src/index.ts"
else
  exec node "$ROOT/apps/server/src/index.ts"
fi
