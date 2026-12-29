from pathlib import Path
p = Path('js/preview.js')
t = p.read_text()
old = "  if(img)o._s=+el.getAttribute('scale')||1;\n  const set=key=>{const a=o.anims[key];if(!a)return false;o.anim=key;o.time=0;o.offX=a.ox;o.offY=a.oy;return true;};"
new = "  if(img)o._s=+el.getAttribute('scale')||1;\n  /* Codename getCameraPosition() uses these offsets from the character .xml */\n  o.camX=el?(+el.getAttribute('camx')||0):0;\n  o.camY=el?(+el.getAttribute('camy')||0):0;\n  const set=key=>{const a=o.anims[key];if(!a)return false;o.anim=key;o.time=0;o.offX=a.ox;o.offY=a.oy;return true;};"
if 'o.camX=el?' in t:
    print('preview already patched')
elif old in t:
    p.write_text(t.replace(old, new, 1))
    print('preview patched')
else:
    raise SystemExit('preview pattern missing')
