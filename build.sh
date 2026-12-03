cd "$(dirname "$0")"
set -euo pipefail
audio_file=assets/audio/goatman-voice.mp3
bridge_file=assets/img/old-bridge-320x180.png
goat_sheet=assets/img/goat_idle.png
reach_sheet=assets/img/goat_reach.png
vy_sheet=assets/img/vy.png
goat_model=assets/models/goatman.glb
vy_model=assets/models/vy.glb
vm_model=assets/models/viewmodel.glb
three_js=assets/vendor/three.min.js
gltf_loader=assets/vendor/GLTFLoader.js
for asset in "$audio_file" "$bridge_file" "$goat_sheet" "$reach_sheet" "$vy_sheet" "$goat_model" "$vy_model" "$vm_model" "$three_js" "$gltf_loader"; do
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
  cat assets/vendor/three.min.js assets/vendor/GLTFLoader.js
  echo ';'
  cat src/data.js src/i18n.js src/save.js src/audio.js
  printf "const GOATMAN_AUDIO_SOURCE='data:audio/mpeg;base64,"
  base64 "$audio_file" | tr -d '\r\n'
  printf "';\nconst OLD_BRIDGE_SCENE_SOURCE='data:image/png;base64,"
  base64 "$bridge_file" | tr -d '\r\n'
  printf "';\nconst GOAT_IDLE_SHEET_SOURCE='data:image/png;base64,"
  base64 "$goat_sheet" | tr -d '\r\n'
  printf "';\nconst GOAT_REACH_SHEET_SOURCE='data:image/png;base64,"
  base64 "$reach_sheet" | tr -d '\r\n'
  printf "';\nconst VY_SHEET_SOURCE='data:image/png;base64,"
  base64 "$vy_sheet" | tr -d '\r\n'
  printf "';\nconst GOATMAN_MODEL_SOURCE='"
  base64 "$goat_model" | tr -d '\r\n'
  printf "';\nconst VY_MODEL_SOURCE='"
  base64 "$vy_model" | tr -d '\r\n'
  printf "';\nconst VIEWMODEL_MODEL_SOURCE='"
  base64 "$vm_model" | tr -d '\r\n'
  printf "';\n"
  cat src/game.js
  sed 's|__BRIDGE_IMG__|OLD_BRIDGE_SCENE_SOURCE|' src/draw.js
  cat src/models3d.js
  cat src/art.js src/fx.js src/ui.js
  echo '</script>'
} > "$tmp_file"
mv "$tmp_file" docs/index.html
trap - EXIT
