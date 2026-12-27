#!/usr/bin/env bash
# Copies the arcade page (made in Peasant-s-Bargain/vp, published in Peasant-s-Bargain/arcade) to planner/ here,
# and the files the arcade shares with the games to shared/. Then runs the tests that compare them.
# Usage, from the site root: planner/tools/copy-arcade.sh <folder with a checkout of the arcade repo>
# Run by .github/workflows/copy-arcade.yml. Not copied: sw.js (only the players' page works without internet).
set -euo pipefail
from=${1:?folder with the arcade repo}
SHARED=(settings posters creatures titles)

# Never empty the copy because something is missing over there.
for f in index.html beta.html trends.html manifest.webmanifest css js/app.js js/store.js icons tests/store.test.js "${SHARED[@]/%/.js}"; do
  [ -e "$from/$f" ] || [ -e "$from/js/$f" ] || { echo "Not in the arcade repo: $f" >&2; exit 1; }
done

cp "$from"/{index,beta,trends}.html "$from/manifest.webmanifest" planner/
rm -rf planner/css planner/js
cp -r "$from/css" "$from/js" planner/
cp -r "$from/icons/." planner/icons/
cp "$from/tests/store.test.js" planner/tests/
for f in "${SHARED[@]}"; do cp "$from/js/$f.js" "shared/$f.js"; done

node planner/tests/store.test.js > /dev/null
for t in settings trophies; do node "shared/tests/$t.test.js" > /dev/null; done
# The games without internet are kept by a list with the version of every file. Only when something came along: after a new
# game the planner-thumbnails workflow writes that list, at the same moment.
[ -z "$(git status --porcelain -- planner shared)" ] || node shared/tools/offline.js
