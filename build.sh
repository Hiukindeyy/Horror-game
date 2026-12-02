cd "$(dirname "$0")"
set -euo pipefail
if [ ! -f goatman-voice.mp3 ]; then
  echo "Missing goatman-voice.mp3" >&2
  exit 1
fi
{
  cat src/shell.html
  echo '<script>'
  cat src/data.js src/audio.js
  printf "const GOATMAN_AUDIO_SOURCE='data:audio/mpeg;base64,"
  base64 goatman-voice.mp3 | tr -d '\r\n'
  printf "';\n"
  cat src/game.js src/draw.js src/art.js src/fx.js src/ui.js
  echo '</script>'
} > page.html
{ printf '<!doctype html>\n<html lang="en">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'; cat page.html; } > the-call-in-the-woods.html
