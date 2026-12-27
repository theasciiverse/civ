// civ in the terminal. The browser game draws characters and rectangles on
// a canvas through its Screen object; here the same calls fill terminal
// cells. Its scripts run unchanged (build.py rewords the few lines of text
// that speak of the browser).

import * as sound from "civ:sound";

var GAME = {
    id: "civ",
    usage: "civ: lead a people from 4000 BC to Alpha Centauri.\n\n" +
        "  civ             play (at least 133x30; a bigger window shows more map)\n" +
        "  civ --version   the version\n\n" +
        "? in the game opens the civilopedia. Ctrl+Q quits.\n" +
        "CIV_LOG=debug records keys and a snapshot each second in the log.\n",
    idleMs: 1000
};

// ------------------------------------------------------------ the size

var MIN_W = 133, MIN_H = 30;      // the browser game's screen
var PANEL_W = 33;

// The screen grows with the terminal until the whole world is in view
GAME.fit = function () {
    var g = globalThis;
    g.MAP_WIDTH_TILES = Math.min(Math.max(TERM.w, MIN_W) - PANEL_W, g.MAP_WIDTH + 2);
    g.MAP_HEIGHT_TILES = Math.min(Math.max(TERM.h, MIN_H), g.MAP_HEIGHT + 5);
    g.SCREEN_WIDTH_TILES = g.MAP_WIDTH_TILES + PANEL_W;
    g.SCREEN_HEIGHT_TILES = g.MAP_HEIGHT_TILES;
    g.SCREEN_WIDTH = g.CHAR_WIDTH * g.SCREEN_WIDTH_TILES;
    g.SCREEN_HEIGHT = g.CHAR_HEIGHT * g.SCREEN_HEIGHT_TILES;
    g.VIEW_COLS = g.MAP_WIDTH_TILES - 2;
    g.VIEW_ROWS = g.MAP_HEIGHT_TILES - 5;
    g.PLOT_COLS = g.SCREEN_WIDTH_TILES - 45;
    g.PLOT_ROWS = g.SCREEN_HEIGHT_TILES - 9;
    g.MENU_ROWS = g.SCREEN_HEIGHT_TILES - 8;
    GRID.resize(g.SCREEN_WIDTH_TILES, g.SCREEN_HEIGHT_TILES);
};

// ------------------------------------------------------------ the screen

// Code page 437 as Unicode
var CP437 = (" ☺☻♥♦♣♠•◘○◙♂♀♪♫☼►◄↕‼¶§▬↨↑↓→←∟↔▲▼" +
    " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~⌂" +
    "ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀" +
    "αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ ").split("");

var CW = 8, CH = 16;              // the font's cell, in the game's pixels
var BLACK = [0, 0, 0];

// One entry per cell: a character on a background, or, where something
// smaller than a cell was drawn (the little map, the powergraph's curves, borders),
// the cell's own pixels, shown as a sextant: two by three blocks
var GRID = { w: 0, h: 0, ch: [], fg: [], bg: [], px: [], layer: 0 };
GRID.resize = function (w, h) {
    if (GRID.w == w && GRID.h == h) return;
    GRID.w = w; GRID.h = h;
    GRID.clear();
};
GRID.clear = function () {
    var n = GRID.w * GRID.h;
    GRID.ch = new Array(n).fill(32);
    GRID.fg = new Array(n).fill(BLACK);
    GRID.bg = new Array(n).fill(BLACK);
    GRID.px = new Array(n).fill(null);
    GRID.layer = 0;
};
GRID.pixels = function (k) {
    var p = GRID.px[k];
    if (!p) {
        p = GRID.px[k] = { c: new Array(CW * CH).fill(GRID.bg[k]), l: new Uint16Array(CW * CH) };
        GRID.ch[k] = 32;
    }
    return p;
};
GRID.rect = function (x, y, w, h, color) {
    var x1 = Math.min(x + w, GRID.w * CW), y1 = Math.min(y + h, GRID.h * CH);
    x = Math.max(Math.round(x), 0); y = Math.max(Math.round(y), 0);
    x1 = Math.round(x1); y1 = Math.round(y1);
    if (x1 <= x || y1 <= y) return;
    if ((x1 - x == 1 && y1 - y >= 4 * CH) || (y1 - y == 1 && x1 - x >= 4 * CW)) return GRID.hairline(x, y, x1, y1, color);
    var layer = ++GRID.layer;
    for (var j = Math.floor(y / CH); j * CH < y1; j++)
        for (var i = Math.floor(x / CW); i * CW < x1; i++) {
            var k = j * GRID.w + i;
            var ax = Math.max(x - i * CW, 0), bx = Math.min(x1 - i * CW, CW);
            var ay = Math.max(y - j * CH, 0), by = Math.min(y1 - j * CH, CH);
            if (ax == 0 && ay == 0 && bx == CW && by == CH) {
                GRID.ch[k] = 32; GRID.bg[k] = color; GRID.px[k] = null;
                continue;
            }
            var p = GRID.pixels(k);
            for (var v = ay; v < by; v++)
                for (var u = ax; u < bx; u++) { p.c[v * CW + u] = color; p.l[v * CW + u] = layer; }
        }
};
// A long line one pixel thin (the powergraph's axes and grid) is drawn with
// line characters, joined where two cross
var LINES = { 196: 1, 179: 2, 197: 3 };
GRID.hairline = function (x, y, x1, y1, color) {
    var bit = y1 - y == 1 ? 1 : 2;
    for (var j = y >> 4; j * CH < y1; j++) for (var i = x >> 3; i * CW < x1; i++) {
        var k = j * GRID.w + i, had = GRID.px[k] ? 0 : LINES[GRID.ch[k]] || 0;
        GRID.char(i, j, [0, 196, 179, 197][had | bit], color, null);
    }
};
GRID.bitmap = function (x, y, w, h, colors) {
    var layer = ++GRID.layer;
    for (var v = 0; v < h; v++) for (var u = 0; u < w; u++) {
        var X = x + u, Y = y + v;
        if (X < 0 || Y < 0 || X >= GRID.w * CW || Y >= GRID.h * CH) continue;
        var i = X >> 3, j = Y >> 4, p = GRID.pixels(j * GRID.w + i), q = (Y & 15) * CW + (X & 7);
        p.c[q] = colors[v * w + u]; p.l[q] = layer;
    }
};
GRID.char = function (i, j, chr, fg, bg) {
    if (i < 0 || j < 0 || i >= GRID.w || j >= GRID.h) return;
    var k = j * GRID.w + i;
    if (bg) { GRID.bg[k] = bg; GRID.ch[k] = 32; GRID.px[k] = null; }
    chr &= 255;
    if (!fg || chr == 0 || chr == 32 || chr == 255) return;
    if (GRID.px[k]) { GRID.bg[k] = GRID.common(GRID.px[k], 0, CW, 0, CH, -1).c; GRID.px[k] = null; }
    GRID.ch[k] = chr; GRID.fg[k] = fg;
};
// The most frequent color among a block's pixels, of one layer or of all
GRID.common = function (p, x0, x1, y0, y1, layer) {
    var seen = [], best = null;
    for (var v = y0; v < y1; v++) for (var u = x0; u < x1; u++) {
        var q = v * CW + u;
        if (layer >= 0 && p.l[q] != layer) continue;
        var rgb = TERM.rgb(p.c[q]), s = null;
        for (var n = 0; n < seen.length; n++) if (seen[n].rgb == rgb) { s = seen[n]; break; }
        if (!s) { s = { rgb: rgb, c: p.c[q], n: 0, l: 0 }; seen.push(s); }
        s.n++; s.l = Math.max(s.l, p.l[q]);
        if (!best || s.n > best.n) best = s;
    }
    return best;
};
var BLOCK_X = [0, 4, 8], BLOCK_Y = [0, 5, 11, 16];
// The color of a block: that of the last thing drawn over a good part of
// it, so lines one pixel thin do not vanish
GRID.block = function (p, bx, by) {
    var x0 = BLOCK_X[bx], x1 = BLOCK_X[bx + 1], y0 = BLOCK_Y[by], y1 = BLOCK_Y[by + 1];
    var counts = {}, top = -1;
    for (var v = y0; v < y1; v++) for (var u = x0; u < x1; u++) {
        var l = p.l[v * CW + u];
        counts[l] = (counts[l] || 0) + 1;
        if (counts[l] >= 4 && l > top) top = l;
    }
    return GRID.common(p, x0, x1, y0, y1, top);
};
GRID.near = function (a, b) {
    var r = a[0] - b[0], g = a[1] - b[1], c = a[2] - b[2];
    return r * r + g * g + c * c;
};
// Six blocks as one character in two colors
GRID.sextant = function (p) {
    var blocks = [], kinds = [];
    for (var by = 0; by < 3; by++) for (var bx = 0; bx < 2; bx++) {
        var b = GRID.block(p, bx, by), s = null;
        blocks.push(b);
        for (var n = 0; n < kinds.length; n++) if (kinds[n].rgb == b.rgb) s = kinds[n];
        if (s) { s.n++; s.l = Math.max(s.l, b.l); }
        else kinds.push({ rgb: b.rgb, c: b.c, n: 1, l: b.l });
    }
    if (kinds.length == 1) return { ch: " ", fg: kinds[0].c, bg: kinds[0].c };
    kinds.sort(function (a, b) { return b.l - a.l || b.n - a.n; });
    var fg = kinds[0].c, bg = kinds[1].c, bits = 0;
    blocks.forEach(function (b, n) { if (GRID.near(b.c, fg) < GRID.near(b.c, bg)) bits |= 1 << n; });
    var ch = bits == 0 ? " " : bits == 63 ? "█" : bits == 21 ? "▌" : bits == 42 ? "▐" :
        String.fromCodePoint(0x1FB00 + bits - 1 - (bits > 21 ? 1 : 0) - (bits > 42 ? 1 : 0));
    return { ch: ch, fg: fg, bg: bg };
};

GAME.layout = function () {
    if (TERM.w < MIN_W || TERM.h < MIN_H) {
        var lines = ["This game needs a window of at least " + MIN_W + "x" + MIN_H + ".",
            "This one is " + TERM.w + "x" + TERM.h + ": make it bigger, or its letters smaller.",
            "Ctrl+Q quits."];
        lines.forEach(function (s, n) {
            TERM.text(Math.max(0, (TERM.w - s.length) >> 1), (TERM.h >> 1) - 1 + n, s, n ? [140, 140, 140] : [255, 255, 0]);
        });
    } else {
        var dx = (TERM.w - GRID.w) >> 1, dy = (TERM.h - GRID.h) >> 1;
        for (var j = 0; j < GRID.h; j++) for (var i = 0; i < GRID.w; i++) {
            var k = j * GRID.w + i, c = TERM.cells[(j + dy) * TERM.w + i + dx];
            if (GRID.px[k]) {
                var s = GRID.sextant(GRID.px[k]);
                c.ch = s.ch; c.fg = s.fg; c.bg = s.bg;
            } else { c.ch = CP437[GRID.ch[k]]; c.fg = GRID.fg[k]; c.bg = GRID.bg[k]; }
        }
    }
    if (GAME.question) GAME.drawQuestion();
};

// ------------------------------------------------------------ questions

// A yes or no question over the screen, in place of the browser's confirm()
GAME.question = null;
GAME.ask = function (lines, yes) { GAME.question = { lines: lines, yes: yes }; DOM.touch(); };
GAME.drawQuestion = function () {
    var lines = GAME.question.lines.concat(["", "y  yes      n  no"]);
    var w = Math.max.apply(null, lines.map(function (l) { return l.length; })) + 6, h = lines.length + 2;
    var x = (TERM.w - w) >> 1, y = (TERM.h - h) >> 1;
    TERM.fillRect(x - 1, y - 1, w + 2, h + 2, [128, 128, 128]);
    TERM.fillRect(x, y, w, h, [0, 0, 96]);
    lines.forEach(function (l, n) {
        TERM.text(x + ((w - l.length) >> 1), y + 1 + n, l, n == lines.length - 1 ? [0, 255, 0] : [255, 255, 255]);
    });
};
GAME.leave = function () {
    AV.write("leaving at " + GAME.snapshot());
    try { sound.stop(); } catch (e) {}
    MAIN.quit();
};
// Ctrl+Q and Ctrl+C: at once from the first screens, otherwise ask, since
// the game is saved when a turn starts; a second one always quits
GAME.askLeave = function () {
    var ui = globalThis.UI;
    if (GAME.question || !ui || !ui.game || ui.gameOver) return GAME.leave();
    GAME.ask(["Quit? The game is saved as it was", "when this turn started."], GAME.leave);
};

// ------------------------------------------------------------ keys

var MAP_KEYS = ["ViewingMap", "CurrentUnitActions", "TerrainView", "CityView"];
// A terminal sends the keypad as digits: they move where digits do nothing else
Object.defineProperty(GAME, "digitsAsNumpad", { get: function () {
    return !!globalThis.UI && MAP_KEYS.indexOf(UI.situation) >= 0;
} });

GAME.lastKey = "";
GAME.lastKeyAt = 0;
GAME.onKey = function (e) {
    // a terminal does not say when a key is held down; the same key again
    // this soon is one
    var now = Date.now(), name = e.key + e.shiftKey + e.ctrlKey;
    e.repeat = name == GAME.lastKey && now - GAME.lastKeyAt < 60;
    GAME.lastKey = name; GAME.lastKeyAt = now;
    if (GAME.question) {
        var q = GAME.question;
        if (e.key == "y" || e.key == "Y") { GAME.question = null; q.yes(); }
        else if (e.key == "n" || e.key == "N" || e.key == "Escape") GAME.question = null;
        DOM.touch();
        return false;
    }
    if (e.key == "F2") return false;             // the browser's font sizes
    if (e.key == "Escape" && (UI.situation == "Setup" || UI.situation == "Resume")) { GAME.leave(); return false; }
    return true;
};
var feed = TERM.feed;
TERM.feed = function (s) {
    if (s == "\x03" || s == "\x11") { GAME.askLeave(); DOM.touch(); return; }
    feed(s);
};

// ------------------------------------------------------------ music

// The browser's Audio, as far as js/music.js uses it. The files are in
// music/ beside the program (civ/music when run from the source)
GAME.musicDirs = function () {
    var exe = "";
    try { exe = os.exePath() || ""; } catch (e) {}
    var dir = exe.replace(/\\/g, "/").replace(/\/[^\/]*$/, "") || ".";
    return [dir + "/music/", dir + "/../civ/music/"];
};
function TermAudio(src) {
    this.src = src; this.loop = false; this.volume = 1; this.paused = true; this.error = null;
    this.started = false;
}
TermAudio.prototype.play = function () {
    if (this.started) { sound.resume(); this.paused = false; return; }
    var name = this.src.replace(/^music\//, ""), self = this;
    var path = GAME.musicDirs().map(function (d) { return d + name; }).find(function (p) {
        var f = std.open(p, "rb");
        if (f) f.close();
        return !!f;
    });
    if (path && sound.play(path, this.volume)) { this.started = true; this.paused = false; }
    else this.error = path ? "no sound device" : "no file";
    AV.write("music " + name + " " + (this.error || "playing"));
};
TermAudio.prototype.pause = function () {
    if (this.started) sound.pause();
    this.paused = true;
};

// ------------------------------------------------------------ the game

// Runs after the game's scripts and before UI.init (see build.py)
GAME.patch = function () {
    globalThis.Audio = TermAudio;

    Screen.init = function (canvas) { this.canvas = canvas; GAME.fit(); };
    Screen.clear = GRID.clear;
    Screen.rect = GRID.rect;
    Screen.bitmap = GRID.bitmap;
    Screen.putChar = GRID.char;
    Screen.flip = function () { DOM.touch(); };
    UI.fit = function () { GAME.fit(); this.draw(); };

    // The little map, 30 by 8 cells of the side panel: 60 by 24 blocks
    UI.drawLittleMap = function () {
        var map = this.game.map, W = 60, H = 24, x, y;
        var X = (MAP_WIDTH_TILES + 1) * CW, Y = CH;
        var put = function (bx, by, color) {
            var row = Math.floor(by / 3), part = by % 3;
            GRID.rect(X + bx * 4, Y + row * CH + BLOCK_Y[part], 4, BLOCK_Y[part + 1] - BLOCK_Y[part], color);
        };
        GRID.rect(X, Y, W * 4, H / 3 * CH, COL_BLACK);
        for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
            var land = 0, sea = 0;
            for (var v = Math.floor(y * map.height / H); v < (y + 1) * map.height / H; v++)
                for (var u = Math.floor(x * map.width / W); u < (x + 1) * map.width / W; u++) {
                    var pos = map.idx(u, v);
                    if (this.known(pos)) { if (map.tiles[pos].type == "Ocean") sea++; else land++; }
                }
            if (land + sea) put(x, y, land >= sea ? COL_GREEN : COL_BLUE);
        }
        // what the big map shows, around the world's seam too
        var x0 = Math.floor((this.vx - Math.floor(VIEW_COLS / 2)) * W / map.width);
        var y0 = Math.floor((this.vy - Math.floor(VIEW_ROWS / 2)) * H / map.height);
        var w = Math.min(W, Math.round(VIEW_COLS * W / map.width)), h = Math.round(VIEW_ROWS * H / map.height);
        var top = Math.max(0, y0), bottom = Math.min(H - 1, y0 + h - 1);
        var line = function (a, b) { put(((a % W) + W) % W, b, COL_WHITE); };
        for (x = x0; x < x0 + w; x++) { line(x, top); line(x, bottom); }
        if (w < W) for (y = top; y <= bottom; y++) { line(x0, y); line(x0 + w - 1, y); }
    };

    // After leaving a game, the first screen offers the saved one again
    UI.quit = function () {
        GAME.ask(["Leave this game? It is saved as it was", "when this turn started."], function () {
            var saved = UI.loadSave();
            UI.openSetup();
            if (saved) UI.openResume(saved);
        });
    };

    var startTurn = UI.startTurn;
    UI.startTurn = function () {
        var r = startTurn.apply(this, arguments);
        AV.write("turn " + this.game.turn + " cities " + this.ownCities().length);
        return r;
    };
    var endGame = UI.endGame;
    UI.endGame = function (how, won) {
        AV.write("game over, " + (won ? "won" : "lost") + ": " + how);
        return endGame.apply(this, arguments);
    };
};
globalThis.__civPatch = function () { GAME.patch(); };

GAME.snapshot = function () {
    var ui = globalThis.UI, g = ui && ui.game;
    if (!ui) return "";
    var u = g && ui.selectedUnit();
    return ui.situation + (g ? " turn " + g.turn + " player " + g.current + " cursor " + ui.cx + "," + ui.cy +
        (u ? " unit " + u.type + " moves " + u.moves : "") + (ui.endOfTurn ? " end-of-turn" : "") : "") +
        " music " + sound.position().toFixed(1);
};

/* BUILD {"inline": ["__civPatch(); UI.init(document.getElementById('screen'));"]} */
