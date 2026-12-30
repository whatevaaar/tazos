#!/usr/bin/env bash
# Originales PNG circulares de 1024 px. Requiere ImageMagick con WebP.
set -euo pipefail
dest=${1:?Directorio de destino}
shift
mkdir -p "$dest"
for src in "${@:?Faltan originales}"; do
  [[ $(identify -format '%m %wx%h' "$src") == 'PNG 1024x1024' ]] || { echo "Original incorrecto $src" >&2; exit 1; }
  convert "$src" -resize 512x512 -strip -quality 95 -define webp:method=6 "$dest/$(basename "$src" .png).webp"
done
