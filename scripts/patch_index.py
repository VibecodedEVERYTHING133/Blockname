from pathlib import Path
p = Path('index.html')
t = p.read_text()
if 'id="ceCam"' in t:
    print('index already patched')
else:
    old = '<label><input type="checkbox" id="ceGhost" checked> Show idle ghost</label></div>'
    new = '<label><input type="checkbox" id="ceGhost" checked> Show idle ghost</label><label><input type="checkbox" id="ceCam" checked> Show camera</label></div>'
    if old not in t:
        raise SystemExit('index pattern missing')
    t = t.replace(old, new, 1)
    old2 = 'Pick a pose, then drag the picture (or use the arrow keys, Shift = 10) until its feet line up with the faded idle. <b>Position Y</b> moves the whole character so it stands on the green ground line.'
    new2 = old2 + ' The cyan frame is where the game camera looks — change <b>Camera X / Y</b> to move it.'
    if old2 in t:
        t = t.replace(old2, new2, 1)
    p.write_text(t)
    print('index patched')
