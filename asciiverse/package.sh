#!/bin/sh
# Packs dist/civ-<target>.tar.gz (.zip for Windows) for av: the program and
# its music at the top, the license, PATCHES.md and the licenses of what is
# built in.
#
#   asciiverse/package.sh x86_64-unknown-linux-gnu
set -eu
cd "$(dirname "$0")/.."
target="$1"
case "$target" in *windows*) exe=.exe ;; *) exe= ;; esac
stage=stage/civ
rm -rf "$stage" && mkdir -p "$stage/music" dist
cp "out/civ$exe" LICENSE PATCHES.md "$stage/"
cp civ/README.md "$stage/README-browser.md"
cp civ/music/*.ogg "$stage/music/"
cp asciiverse/LICENSE-rotty "$stage/LICENSE-rotty"
cp asciiverse/quickjs/LICENSE "$stage/LICENSE-quickjs"
cp asciiverse/miniaudio/LICENSE "$stage/LICENSE-miniaudio"
cp asciiverse/miniaudio/LICENSE-stb_vorbis "$stage/LICENSE-stb_vorbis"
if [ -n "$exe" ]; then
  (cd "$stage" && zip -qr "../../dist/civ-$target.zip" .)
else
  tar -czf "dist/civ-$target.tar.gz" -C "$stage" .
fi
ls -l dist
