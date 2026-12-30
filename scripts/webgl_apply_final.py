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
    print("pickers inserted")
elif "window.__foxEnsure" not in pt:
    m = re.search(r"    /\* FoxLite — WebGL[\s\S]*?foxDestroy\(scene\)\{[\s\S]*?this\.foxLog\('scene destroyed'\);\n    \},\n", pt)
    if not m:
        m = re.search(r"    /\* FoxLite — WebGL[\s\S]*?foxDestroy\(scene\)\{[\s\S]*?\},\n", pt)
    if m:
        pt = pt[:m.start()] + API + pt[m.end():]
        Path("js/pickers.js").write_text(pt)
        print("pickers updated")
    else:
        print("pickers pattern miss")
else:
    print("pickers ok")

prt = Path("js/preview.js").read_text()
need = "R._foxEnsure" in prt or "stand-in" in prt or "window.__foxEnsure" not in prt
if need:
    i = prt.find("} else if(o.fox){")
    if i < 0: raise SystemExit("no fox")
    # Flexible end: next branch default rect fill
    e = None
    for pat in [
        "} else {\n    cx.fillStyle=o.color||o.fill||",
        "} else {\n    cx.fillStyle=o.color||o.fill",
        "\n else {\n    cx.fillStyle=o.color||o.fill",
        "\n else {\n    cx.fillStyle=o.color",
    ]:
        j = prt.find(pat, i)
        if j >= 0:
            e = j + (1 if pat.startswith("\n") else 0)  # point at }
            if pat.startswith("\n"):
                e = j + 1  # skip newline, land on space before else? 
                # We want index of `}` that starts `} else` or the space+else case
                # For "\n else {": the fox branch already closed; replace through that close
                # Structure: `  }\n else {` — i is start of fox branch including leading `}`
                # Find the closing of fox branch: after i, the `  }\n else`
                e = prt.find("\n else {", i)
                if e < 0:
                    e = prt.find("} else {", i)
                break
            e = j
            break
    if e is None:
        raise SystemExit("no end near: " + repr(prt[i:i+200]))
    # If e points to `\n else`, the fox branch closed just before — include that close in replacement
    # DRAW already ends with `  }` closing fox branch
    # prt[e] should be start of ` else {` or `} else {`
    chunk_end = e
    if prt[e:e+7] == "} else ":
        rest = " else " + prt[e+7:]
    elif prt[e:e+6] == " else ":
        rest = prt[e:]  # already has space else
    elif prt.startswith("\n else", e):
        rest = prt[e:]  # \n else {
    else:
        # try find else
        ee = prt.find(" else ", e)
        if ee < 0: raise SystemExit("no else " + repr(prt[e:e+40]))
        rest = prt[ee:]
    body = DRAW[DRAW.find("else if(o.fox)"):]
    DRAW2 = DRAW.rstrip() + ("\n  }" if body.count("{") != body.count("}") else "")
    DRAW2 = DRAW2.rstrip() + "\n"
    prt = prt[:i] + DRAW2 + (rest if rest.startswith(" else") or rest.startswith("\n else") else " else " + rest)
    # normalize: DRAW2 ends with }\n, rest should be " else {..."
    if not (rest.lstrip().startswith("else")):
        prt = prt[:i] + DRAW2 + " else {" + prt[prt.find("{", e):]
    else:
        prt = prt[:i] + DRAW2 + " " + rest.lstrip()
    Path("js/preview.js").write_text(prt)
    print("preview updated", prt.count("{")-prt.count("}"))
    if "R._foxEnsure" in prt:
        raise SystemExit("still has R._foxEnsure")
else:
    print("preview ok")
print("DONE")
