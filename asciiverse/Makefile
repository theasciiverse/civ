# civ in the terminal, as one native program: the browser game's own scripts
# joined with rotty (asciiverse/rotty, the browser as far as they need it)
# and asciiverse/game.js (its screen, keys and sound in the terminal) by
# build.py into one module, compiled by QuickJS-ng's qjsc into a C program,
# with miniaudio for the music.
# Run from the repo root:
#
#   make -j8 -f asciiverse/Makefile          # out/civ
#
# Needs python3 to build, nothing to run. CC, CFLAGS, LDFLAGS, HOSTCC, EXE
# (.exe for Windows) and VERSION can be set from outside.

NAME ?= civ
CC ?= cc
HOSTCC ?= cc
CFLAGS ?= -O2
LDFLAGS ?=
VERSION ?= dev
EXE ?=
# miniaudio finds PulseAudio, PipeWire or ALSA with dlopen; Windows has none of -ldl
LIBS ?= $(if $(EXE),,-ldl)
# the game's own files the build reads
GAMEFILES := civ/index.html $(wildcard civ/js/*.js)

Q := asciiverse/quickjs
QNAMES := quickjs libregexp libunicode dtoa quickjs-libc
QSRC := $(QNAMES:%=$(Q)/%.c)
QDEFS := -D_GNU_SOURCE -DCONFIG_VERSION=\"0.17.0\"
B := build
MOD := $(subst -,_,$(NAME))
# QuickJS-ng compiled once per file, for the build machine (qjsc) and for
# the target, so make -j builds them side by side
HOBJ := $(QNAMES:%=$(B)/host/%.o)
TOBJ := $(QNAMES:%=$(B)/target/%.o)

all: out/$(NAME)$(EXE)

$(B)/$(MOD).mjs: asciiverse/build.py asciiverse/game.js $(wildcard asciiverse/rotty/*.js) $(GAMEFILES)
	python3 asciiverse/build.py $@ $(VERSION)

$(B)/host/%.o: $(Q)/%.c
	@mkdir -p $(B)/host
	$(HOSTCC) -O2 $(QDEFS) -c -o $@ $<

$(B)/target/%.o: $(Q)/%.c
	@mkdir -p $(B)/target
	$(CC) $(CFLAGS) $(QDEFS) -I$(Q) -c -o $@ $<

$(B)/qjsc: $(Q)/qjsc.c $(HOBJ)
	$(HOSTCC) -O2 $(QDEFS) -o $@ $(Q)/qjsc.c $(HOBJ) -lm -lpthread

$(B)/$(MOD).c: $(B)/$(MOD).mjs $(B)/qjsc
	$(B)/qjsc -M civ:sound,civ_sound -e -m -N $(MOD) -o $@ $(B)/$(MOD).mjs

$(B)/target/sound.o: asciiverse/sound.c $(wildcard asciiverse/miniaudio/*)
	@mkdir -p $(B)/target
	$(CC) $(CFLAGS) $(QDEFS) -I$(Q) -c -o $@ $<

out/$(NAME)$(EXE): $(B)/$(MOD).c $(TOBJ) $(B)/target/sound.o
	mkdir -p out
	$(CC) $(CFLAGS) $(QDEFS) -I$(Q) $(LDFLAGS) -o $@ $(B)/$(MOD).c $(TOBJ) $(B)/target/sound.o -lm -lpthread $(LIBS)

clean:
	rm -rf $(B) out stage dist

.PHONY: all clean
