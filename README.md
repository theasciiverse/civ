<p align="center"><a href="https://asciiverse.sh"><img src="https://asciiverse.sh/img/logo.png" alt="Asciiverse: where text comes alive" width="396"></a></p>

> Part of [Asciiverse](https://asciiverse.sh), a free collection of over 400 terminal games and programs, old and new, installed and launched by one small client, [av](https://asciiverse.sh/get-av.html).

# civ, in the terminal

Four thousand years before our era, two bands of Settlers and one Militia
stand in the dark. Sixty centuries later somebody lands on Alpha Centauri.
Elefante entrerriano's [civ](https://elefante-entrerriano.github.io/civ/) is
a whole game of empire drawn in text: cities, wonders, governments, ships,
aircraft, diplomats, up to six computer rivals, and music for each of
fourteen peoples.

This is the Asciiverse edition, a fork of
[Elefante entrerriano's original](https://github.com/elefante-entrerriano/elefante-entrerriano.github.io/tree/main/civ):
the browser game's own scripts as one native program for the terminal. You
can [play the original in your browser](https://elefante-entrerriano.github.io/civ/). Install and start it with
[av](https://asciiverse.sh).

To build it (a C compiler, make and python3):

    make -j8 -f asciiverse/Makefile
    ./out/civ

It wants a window of at least 133x30, and a bigger one shows more of the
world. `?` opens the civilopedia with the rules and every key; `Ctrl+Q`
quits. The game is saved at the start of each of your turns.

What changed, and how it runs, is in [PATCHES.md](PATCHES.md). The game's own
notes are in [civ/README.md](civ/README.md).
