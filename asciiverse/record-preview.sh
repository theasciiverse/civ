#!/bin/sh
# Records the catalog preview, asciiverse/civ.cast, with hub's castrec.py at
# 133x30, the smallest size the game plays at: a game under way
# (preview-save.json.gz), a meeting, a city, the empire, the powergraph,
# units moving. Run from the repo root after building.
set -eu
CASTREC=${CASTREC:-../../hub/tools/castrec.py}
state=$(mktemp -d)
trap 'rm -rf "$state"' EXIT
mkdir "$state/civ"
gunzip -c asciiverse/preview-save.json.gz > "$state/civ/localStorage.json"
S="w1.5;kenter;w4;kenter;w2.5;kspace;w1;kspace;w1;kspace;w1;kspace;w1.5"
S="$S;kv;w4;ktab;w2.5;kesc;w1;kp;w4;k4;w2;kesc;w1;ke;w3;kesc;w1"
S="$S;r8:space:0.5;w1;kz;w2.5;kz;w2"
CAST_COLS=133 XDG_STATE_HOME="$state" python3 "$CASTREC" "${1:-asciiverse/civ.cast}" . "$S" -- ./out/civ
