from pathlib import Path
p = Path('js/characters.js')
t = p.read_text()
if 'camera (camx' in t:
    print('characters already patched')
else:
    needle = "      draw(o);\n    }finally{cx=main;}"
    insert = """      draw(o);
      /* camera target: midpoint + camx/camy (same as the game) */
      if($('ceCam')?.checked!==false){
        const fx=o.x+o.width/2+(c.camx||0),fy=o.y+o.height/2+(c.camy||0);
        const w=1280,h=720;
        g.strokeStyle='#38d9ff';g.lineWidth=2/z;g.setLineDash([8/z,6/z]);
        g.strokeRect(fx-w/2,fy-h/2,w,h);g.setLineDash([]);
        g.beginPath();g.moveTo(fx-18/z,fy);g.lineTo(fx+18/z,fy);g.moveTo(fx,fy-18/z);g.lineTo(fx,fy+18/z);g.stroke();
        g.fillStyle='#38d9ff';g.font=`${13/z}px sans-serif`;
        g.fillText('camera (camx '+Math.round(c.camx||0)+', camy '+Math.round(c.camy||0)+')',fx-w/2+8/z,fy-h/2+16/z);
      }
    }finally{cx=main;}"""
    if needle not in t:
        raise SystemExit('characters pattern missing')
    p.write_text(t.replace(needle, insert, 1))
    print('characters patched')
