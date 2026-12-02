cd "$(dirname "$0")"
set -euo pipefail
audio_file=assets/audio/goatman-voice.mp3
bridge_file=assets/img/old-bridge-320x180.png
for asset in "$audio_file" "$bridge_file"; do
  if [ ! -f "$asset" ]; then
    echo "Missing $asset" >&2
    exit 1
  fi
done
mkdir -p docs
tmp_file=$(mktemp docs/index.html.XXXXXX)
trap 'rm -f "$tmp_file"' EXIT
{
  printf '<!doctype html>\n<html lang="en">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
  cat src/shell.html
  echo '<script>'
  cat src/data.js src/i18n.js src/save.js src/audio.js
  printf "const GOATMAN_AUDIO_SOURCE='data:audio/mpeg;base64,"
  base64 "$audio_file" | tr -d '\r\n'
  printf "';\nconst OLD_BRIDGE_SCENE_SOURCE='data:image/png;base64,"
  base64 "$bridge_file" | tr -d '\r\n'
  printf "';\n"
  cat src/game.js
  sed 's|__BRIDGE_IMG__|OLD_BRIDGE_SCENE_SOURCE|' src/draw.js
  cat src/art.js src/fx.js src/ui.js
  echo '</script>'
} > "$tmp_file"
mv "$tmp_file" docs/index.html
trap - EXIT
