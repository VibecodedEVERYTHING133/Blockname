#!/usr/bin/env python3
from pathlib import Path
import re

NEW = r'''
def('FoxLite','fox_sky','add panorama sky as %S to scene %SCENE',[T('S','sky'),T('SCENE','foxScene')],'st',(f,l,g)=>{const s=g.spr(f.S,true),sc=g.spr(f.SCENE);if(l==='js')return '';g.imports.add('foxlite.sky.FoxPanoramaSky');return `${s} = new FoxPanoramaSky();\n${sc}.add(${s});`;});
def('FoxLite','fox_sky_offset','set sky %S offset x %X y %Y',[T('S','sky'),V('X',0),V('Y',0)],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='js'?'':`${s}.offset.set(${f.X}, ${f.Y});`;});
def('FoxLite','fox_pic','2D picture %S from image %I pixel size %PX in scene %SCENE',[T('S','plane'),T('I','menus/menuBG'),V('PX',0.01),T('SCENE','foxScene')],'st',(f,l,g)=>{
  const s=g.spr(f.S,true),sc=g.spr(f.SCENE);
  if(l==='js')return '';
  g.imports.add('foxlite.flixel.FoxFlxSprite');
  const base=g.spr(f.S+'_2d',true);
  return `${base} = new FunkinSprite().loadGraphic(Paths.image(${q(f.I)}));\n${s} = new FoxFlxSprite(${base}, null, ${f.PX});\n${sc}.add(${s});`;
});
def('FoxLite','fox_pic_from','make 2D plane %S from sprite %SRC pixel size %PX in scene %SCENE',[T('S','plane'),T('SRC','logo'),V('PX',0.01),T('SCENE','foxScene')],'st',(f,l,g)=>{
  const s=g.spr(f.S,true),src=g.spr(f.SRC),sc=g.spr(f.SCENE);
  if(l==='js')return '';
  g.imports.add('foxlite.flixel.FoxFlxSprite');
  return `${s} = new FoxFlxSprite(${src}, null, ${f.PX});\n${sc}.add(${s});`;
});
def('FoxLite','fox_funkin_plane','FunkinSprite plane %S from sprite %SRC pixel size %PX in scene %SCENE',[T('S','plane'),T('SRC','logo'),V('PX',0.01),T('SCENE','foxScene')],'st',(f,l,g)=>{
  const s=g.spr(f.S,true),src=g.spr(f.SRC),sc=g.spr(f.SCENE);
  if(l==='js')return '';
  g.imports.add('foxlite.funkin.FoxFunkinSprite');
  g.imports.add('flixel.graphics.tile.FlxGraphicsShader');
  return `${src}.useRenderTexture = true;\n${src}.shader = new FlxGraphicsShader();\n${s} = new FoxFunkinSprite(${src}, null, ${f.PX});\n${sc}.add(${s});`;
});
def('FoxLite','fox_pixel','set 2D plane %S pixel size %PX',[T('S','plane'),V('PX',0.01)],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='js'?'':`${s}.pixelSize = ${f.PX};`;});
'''

p = Path('js/blocks.js')
t = p.read_text()
if "def('FoxLite','fox_pic'" in t:
    print('already has fox_pic')
else:
    # append before end of file after last FoxLite line
    if "def('FoxLite','fox_metrics'" in t:
        # insert after fox_metrics line
        lines = t.splitlines(True)
        out = []
        done = False
        for line in lines:
            out.append(line)
            if (not done) and "def('FoxLite','fox_metrics'" in line and line.rstrip().endswith('});'):
                out.append(NEW)
                done = True
            elif (not done) and "def('FoxLite','fox_metrics'" in line:
                # multi-line metrics - wait for closing
                pass
        if not done:
            # find metrics end
            t2 = t
            idx = t2.find("def('FoxLite','fox_metrics'")
            if idx < 0:
                t2 = t2.rstrip() + '\n' + NEW
            else:
                end = t2.find('});', idx)
                if end < 0:
                    raise SystemExit('metrics end missing')
                end += 3
                t2 = t2[:end] + '\n' + NEW + t2[end:]
            p.write_text(t2)
            print('appended after metrics (search)')
        else:
            p.write_text(''.join(out))
            print('appended after metrics line')
    else:
        p.write_text(t.rstrip() + '\n' + NEW)
        print('appended at end')

# validate
t = p.read_text()
print('fox count', t.count("def('FoxLite'"))
print('brace', t.count('{') - t.count('}'))
if t.count('{') != t.count('}'):
    raise SystemExit('brace mismatch')

ip = Path('index.html')
if ip.exists():
    ip.write_text(re.sub(r'\?v=\d+', '?v=26', ip.read_text()))
    print('v=26')
print('DONE')
