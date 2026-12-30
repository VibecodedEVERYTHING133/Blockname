#!/usr/bin/env python3
from pathlib import Path
import re
API = Path("scripts/webgl_api.js").read_text()
DRAW = Path("scripts/webgl_draw.js").read_text()
if not API.endswith("\n"): API += "\n"
ip = Path("index.html")
it = ip.read_text()
if "r134/three" not in it:
    tag = """<script src=\"https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js\"></script>
<script src=\"https://cdn.jsdelivr.net/npm/three@0.134.0/examples/js/loaders/OBJLoader.js\"></script>
<script src=\"https://cdn.jsdelivr.net/npm/three@0.134.0/examples/js/loaders/GLTFLoader.js\"></script>
"""
    m = re.search(r'<script src="js/', it)
    it = it[:m.start()] + tag + it[m.start():]
it = re.sub(r"\?v=\d+", "?v=34", it)
ip.write_text(it)
print("index")

pt = Path("js/pickers.js").read_text()
if "WebGLRenderer" not in pt:
    m = re.search(r"    foxLog\(m\)\{log\('\[FoxLite\] '\+m\);\},\n", pt)
    if not m: raise SystemExit("foxLog")
    start = m.start()
    prev2 = pt.rfind("\n", 0, pt.rfind("\n", 0, start))
    if "FoxLite" in pt[prev2+1:start]: start = prev2+1
    end_m = re.search(r"    foxDestroy\(scene\)\{[\s\S]*?log\('\[FoxLite\] scene destroyed'\);\n    \},\n", pt[start:])
    if not end_m: raise SystemExit("foxDestroy")
    pt = pt[:start] + API + pt[start+end_m.end():]
    Path("js/pickers.js").write_text(pt)
    print("pickers inserted", pt.count("{")-pt.count("}"))
elif "window.__foxEnsure" not in pt:
    # replace existing webgl api block with updated one
    m = re.search(r"    /\* FoxLite — WebGL[\s\S]*?foxDestroy\(scene\)\{[\s\S]*?\},\n", pt)
    if m:
        pt = pt[:m.start()] + API + pt[m.end():]
        Path("js/pickers.js").write_text(pt)
        print("pickers updated", pt.count("{")-pt.count("}"))
    else:
        print("pickers has WebGL but pattern miss")
else:
    print("pickers ok")

prt = Path("js/preview.js").read_text()
# Always replace fox draw if R._foxEnsure still used or stand-in remains
need = "R._foxEnsure" in prt or "stand-in" in prt or "window.__foxEnsure" not in prt
if need:
    i = prt.find("} else if(o.fox){")
    if i < 0: raise SystemExit("no fox")
    e = prt.find("} else {\n    cx.fillStyle=o.color||o.fill", i)
    if e < 0: raise SystemExit("no end")
    body = DRAW[DRAW.find("else if(o.fox)"):]
    DRAW2 = DRAW.rstrip() + ("\n  }\n" if body.count("{") != body.count("}") else "\n")
    if prt[e:e+7] != "} else ": raise SystemExit(repr(prt[e:e+20]))
    prt = prt[:i] + DRAW2 + " else " + prt[e+7:]
    Path("js/preview.js").write_text(prt)
    print("preview updated", prt.count("{")-prt.count("}"))
else:
    print("preview ok")
print("DONE")
