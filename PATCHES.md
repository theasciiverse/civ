# Changes from upstream

This is the Asciiverse terminal edition of civ, by Elefante entrerriano,
from github.com/elefante-entrerriano/elefante-entrerriano.github.io (the
`upstream` remote; this branch, `asciiverse`, starts from its main at
`551ed37`, 2026-12-27, with the full history).

**The game's own files are unchanged.** Everything new is in `asciiverse/`,
with this file, `README.md`, `.gitignore` and the release workflow, so
upstream changes merge as they are.

## How it works

The browser game draws a grid of code page 437 characters on a canvas, with
a few finer things in pixels. Here the same calls fill terminal cells.

- `asciiverse/game.js`: the screen, the keys, the music and the questions.
  Characters become Unicode in truecolor. What is finer than a cell (the
  powergraph's curves, the borders of boxes) is drawn in sextants, two by
  three blocks a cell; the powergraph's axes and grid in line characters.
- `asciiverse/sound.c`: the music, streamed from the `.ogg` files with
  miniaudio and stb_vorbis. Without a sound device the game is silent.
- `asciiverse/rotty/`: the browser as far as such games need it (from our
  Goldfish).
- `asciiverse/build.py`: joins these with the scripts of `civ/index.html`,
  in its order, and rewords the texts that speak of the browser. If a text
  is no longer there, the build stops and says which.
- `asciiverse/Makefile`: QuickJS-ng's `qjsc` compiles it all into one native
  program.

## Ours

- **The screen grows with the window:** 133x30 as in the browser at least; a
  bigger window shows more of the map, up to the whole world, with longer
  menus and a bigger powergraph.
- **The little map** is 30x8 cells of the side panel; the lines under it
  moved down for it.
- **Leaving:** `Q` asks in the game's own screen, then offers the saved game
  again. `Ctrl+Q` or `Ctrl+C` quits, asking first during a game; `Esc` quits
  from the first screens.
- **Keypad:** terminals send it as digits, so digits move on the map and in
  the city view.
- **`F2`** (the browser's letter sizes) does nothing here.
- **Files:** the saved game and settings are in the state folder
  (`$XDG_STATE_HOME/civ`, `~/.local/state/civ`, Application Support on macOS,
  `%LOCALAPPDATA%` on Windows).
- **Session log:** `civ.log` beside them, with each turn and the music;
  `CIV_LOG=debug` adds every key and a snapshot each second.

## Imported

- `asciiverse/quickjs/`: QuickJS-ng 0.17.0 as in our Goldfish, with the two
  changes to `quickjs-libc.c` listed there, MIT.
- `asciiverse/miniaudio/`: miniaudio 0.11.25 (public domain or MIT-0) and
  stb_vorbis 1.25 (MIT or public domain).

## Packaging

- `.github/workflows/release.yml`: Linux (glibc 2.35, x86-64 and ARM64),
  macOS (x86-64 and ARM64) and Windows (x86-64) archives plus SHA256SUMS, on
  tags `*-av.*`.
- `asciiverse/package.sh`: the archive (the program, `music/`, licenses).
- `asciiverse/record-preview.sh`: the catalog preview, from a game under way
  (`preview-save.json.gz`).
- `asciiverse/catalog/`: drafts of the catalog entry and the store page.
