#!/usr/bin/env python3
"""Joins rotty (asciiverse/rotty), the terminal screen (asciiverse/game.js)
and the browser game itself into one ES module for QuickJS: the scripts of
civ/index.html, in its order, become one classic script. The files stay as
they are; the few texts that speak of the browser are reworded here, and a
text that is no longer there stops the build.

    python3 asciiverse/build.py OUT.mjs VERSION
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE = ROOT / "civ"
RUNTIME = ["prelude.js", "dom.js", "web.js", "term.js", "main.js"]

# (file, the browser's words, ours); a space matches any white space. The
# last one makes room for the bigger little map (game.js)
REWORD = [
    ("js/help.js",
     "'The game is saved in this browser at the start of each of your ' + "
     "'turns; open the page again to continue it.'",
     "'The game is saved at the start of each of your turns; start it again "
     "to continue.'"),
    ("js/help.js",
     "this civilopedia.  The browser ' + 'zoom (Ctrl +/-) makes the screen "
     "bigger or smaller; `F2` ' + 'switches to sizes that keep every pixel "
     "of the letters exact.  `F3` music on or off.'",
     "this civilopedia   ' + '`F3` music on or off   `Ctrl+Q` quit.  A bigger "
     "window shows more of the map.'"),
    ("js/views.js",
     "'The game is saved in this browser at the start of each of your turns.'",
     "'The game is saved at the start of each of your turns.'"),
    ("js/views.js", "'There is a saved game in this browser:'",
     "'There is a saved game:'"),
    ("js/views.js", "`Enter` start the game'",
     "`Enter` start the game  `Esc` quit'"),
    ("js/views.js", "'`c` continue  `n` new game'",
     "'`c` continue  `n` new game  `Esc` quit'"),
    ("js/ui.js", "y = Math.floor((game.map.height + 2) / CHAR_HEIGHT) + 2;",
     "y = 10;"),
]


def script(name):
    text = (PAGE / name).read_text(encoding="utf-8")
    for file, old, new in REWORD:
        if file != name:
            continue
        pattern = r"\s+".join(re.escape(w) for w in old.split())
        text, n = re.subn(pattern, lambda m: new, text)
        if n != 1:
            sys.exit("build.py: %s: found %d times: %s" % (file, n, old))
    return "// " + name + "\n" + text


def main():
    out, version = Path(sys.argv[1]), sys.argv[2]
    html = (PAGE / "index.html").read_text(encoding="utf-8")
    scripts = re.findall(r'<script[^>]*\bsrc="([^"]+)"', html)
    if "UI.init(document.getElementById('screen'));" not in html:
        sys.exit("build.py: index.html no longer starts the game with UI.init")
    # the terminal's screen, keys and sound go in just before the game starts
    source = [script(s) for s in scripts]
    source.append("__civPatch();\nUI.init(document.getElementById('screen'));")

    here = ROOT / "asciiverse"
    parts = [(here / "rotty" / f).read_text(encoding="utf-8") for f in RUNTIME]
    parts.append((here / "game.js").read_text(encoding="utf-8"))
    parts.append("GAME.version = %s;" % json.dumps(version))
    parts.append("GAME.source = %s;" % json.dumps("\n;\n".join(source)))
    parts.append("GAME.body = %s;" % json.dumps('<canvas id="screen"></canvas>'))
    parts.append("MAIN.run();")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text("\n".join(parts) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
