#!/bin/bash
# Termina «Plato Offline.app» en una Mac (la de GitHub Actions): compila el lanzador para cada tipo de Mac, hace el
# ícono, firma la app sin cuenta de Apple (firma local, «ad hoc»), la prueba y deja un ZIP por tipo de Mac.
#   bash tools/paquete/mac/terminar.sh <carpeta de tools/paquete/mac.ts> <carpeta de salida>
# El Node de adentro no se vuelve a firmar: conserva la firma de sus autores.
set -euo pipefail

entrada="$1"
salida="$2"
aqui="$(cd "$(dirname "$0")" && pwd)"
version="$(cat "$entrada/version.txt")"
mkdir -p "$salida"

# Ícono: del PNG de 512 px a AppIcon.icns.
iconos="$(mktemp -d)/AppIcon.iconset"
mkdir -p "$iconos"
png="$entrada/arm64/Plato Offline.app/Contents/Resources/icono-512.png"
for t in 16 32 128 256 512; do
  sips -z "$t" "$t" "$png" --out "$iconos/icon_${t}x${t}.png" >/dev/null
  doble=$((t * 2))
  if [ "$doble" -le 512 ]; then sips -z "$doble" "$doble" "$png" --out "$iconos/icon_${t}x${t}@2x.png" >/dev/null; fi
done
iconutil -c icns "$iconos" -o "$(dirname "$iconos")/AppIcon.icns"

for arch in arm64 x64; do
  app="$entrada/$arch/Plato Offline.app"
  destino_swift="$arch"
  [ "$arch" = "x64" ] && destino_swift="x86_64"
  swiftc -O -parse-as-library -target "$destino_swift-apple-macos13.5" "$aqui/Lanzador.swift" -o "$app/Contents/MacOS/Plato Offline"
  cp "$(dirname "$iconos")/AppIcon.icns" "$app/Contents/Resources/AppIcon.icns"
  rm -f "$app/Contents/Resources/icono-512.png"
  # Sin --deep: firma el lanzador y sella los recursos, pero deja el Node con su propia firma.
  codesign --force --sign - "$app"
  codesign --verify --verbose=2 "$app"
  echo "Firma del Node incluido ($arch):"
  codesign -dv "$app/Contents/Resources/node/bin/node" 2>&1 | grep -E "Authority|TeamIdentifier" | head -3
  ditto -c -k --sequesterRsrc --keepParent "$app" "$salida/Plato-Offline-$version-mac-$arch.zip"
done
ls -lh "$salida"
