#!/usr/bin/env python3
from pathlib import Path
import re

ip = Path("index.html")
it = ip.read_text()
if "r134/three" not in it:
    tag = """<script src=\"https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js\"></script>
<script src=\"https://cdn.jsdelivr.net/npm/three@0.134.0/examples/js/loaders/OBJLoader.js\"></script>
<script src=\"https://cdn.jsdelivr.net/npm/three@0.134.0/examples/js/loaders/GLTFLoader.js\"></script>
"""
    m = re.search(r'<script src="js/', it)
    it = it[: m.start()] + tag + it[m.start() :]
it = re.sub(r"\?v=\d+", "?v=31", it)
ip.write_text(it)
print("index")

pp = Path("js/pickers.js")
pt = pp.read_text()
if "_foxEnsure" in pt and "WebGLRenderer" in pt:
    print("pickers already")
else:
    m = re.search(r"    foxLog\(m\)\{log\('\[FoxLite\] '\+m\);\},\n", pt)
    if not m:
        raise SystemExit("foxLog missing")
    start = m.start()
    prev_nl = pt.rfind("\n", 0, start)
    prev2 = pt.rfind("\n", 0, prev_nl)
    if "FoxLite" in pt[prev2 + 1 : start]:
        start = prev2 + 1
    end_m = re.search(
        r"    foxDestroy\(scene\)\{[\s\S]*?log\('\[FoxLite\] scene destroyed'\);\n    \},\n",
        pt[start:],
    )
    if not end_m:
        raise SystemExit("foxDestroy missing")
    end = start + end_m.end()
    NEW = Path("scripts/_fox_api.js").read_text()
    if not NEW.endswith("\n"):
        NEW += "\n"
    pt = pt[:start] + NEW + pt[end:]
    pp.write_text(pt)
    print("pickers", pt.count("{") - pt.count("}"))

pr = Path("js/preview.js")
prt = pr.read_text()
i = prt.find("} else if(o.fox){")
if i < 0:
    raise SystemExit("no fox draw")
e = prt.find("} else {\n    cx.fillStyle=o.color||o.fill", i)
if e < 0:
    raise SystemExit("no end")
NEW_DRAW = Path("scripts/_fox_draw.js").read_text().rstrip() + "\n"
if prt[e : e + 7] != "} else ":
    raise SystemExit(repr(prt[e : e + 20]))
prt = prt[:i] + NEW_DRAW + " else " + prt[e + 7 :]
pr.write_text(prt)
print("preview", prt.count("{") - prt.count("}"))
print("DONE")
