cd "$(dirname "$0")"
{ cat src/shell.html; echo '<script>'; cat src/data.js src/audio.js src/game.js src/draw.js src/art.js src/fx.js src/ui.js; echo '</script>'; } > page.html
{ printf '<!doctype html>\n<html lang="en">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'; cat page.html; } > the-call-in-the-woods.html
