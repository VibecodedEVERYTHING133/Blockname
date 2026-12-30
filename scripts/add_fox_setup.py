#!/usr/bin/env python3
from pathlib import Path
import re

# --- blocks.js: setup + camera helpers ---
BLOCKS = r'''
def('FoxLite','fox_setup','setup FoxLite: scene %S camera %C bg %COL at x %X y %Y z %Z',[T('S','foxScene'),T('C','foxCam'),C('COL','#1a1a2e'),V('X',0),V('Y',1.5),V('Z',6)],'st',(f,l,g)=>{
  if(l==='js')return '/* FoxLite setup */';
  const s=g.spr(f.S,true),c=g.spr(f.C,true);
  g.imports.add('foxlite.renderer.FoxRenderer');
  g.imports.add('foxlite.loaders.FoxLoaderUtil');
  g.imports.add('foxlite.FoxScene');
  g.imports.add('foxlite.extras.FoxFPSCamera');
  const col=(f.COL||'#1a1a2e').replace('#','0xFF');
  return [
    'FoxRenderer.initLibs();',
    'FoxLoaderUtil.initPathClass(Paths);',
    `${s} = new FoxScene(FlxG.width, FlxG.height);`,
    `${s}.zoomFactor = 0;`,
    `${s}.scrollFactor.set(0, 0);`,
    `add(${s});`,
    `${c} = new FoxFPSCamera();`,
    `${c}.bgColor = ${col};`,
    `${c}.setPosition(${f.X}, ${f.Y}, ${f.Z});`,
    `${s}.foxCameras.push(${c});`,
  ].join('\n');
});
def('FoxLite','fox_setup_full','setup FoxLite full: scene %S camera %C lights + sky',[T('S','foxScene'),T('C','foxCam')],'st',(f,l,g)=>{
  if(l==='js')return '/* FoxLite full setup */';
  const s=g.spr(f.S,true),c=g.spr(f.C,true);
  g.imports.add('foxlite.renderer.FoxRenderer');
  g.imports.add('foxlite.loaders.FoxLoaderUtil');
  g.imports.add('foxlite.FoxScene');
  g.imports.add('foxlite.extras.FoxFPSCamera');
  g.imports.add('foxlite.lights.FoxDirectionalLight');
  g.imports.add('foxlite.sky.FoxPanoramaSky');
  return [
    'FoxRenderer.initLibs();',
    'FoxLoaderUtil.initPathClass(Paths);',
    `${s} = new FoxScene(FlxG.width, FlxG.height);`,
    `${s}.zoomFactor = 0;`,
    `${s}.scrollFactor.set(0, 0);`,
    `add(${s});`,
    `${s}.environment.ambientLight = 0xFF404050;`,
    'var foxSun = new FoxDirectionalLight();',
    'foxSun.angleX = -35;',
    `${s}.add(foxSun);`,
    'var foxSky = new FoxPanoramaSky();',
    `${s}.add(foxSky);`,
    `${c} = new FoxFPSCamera();`,
    `${c}.bgColor = 0xFF1a1a2e;`,
    `${c}.setPosition(0, 1.5, 6);`,
    `${s}.foxCameras.push(${c});`,
  ].join('\n');
});
def('FoxLite','fox_cam_bg','set camera %C background %COL',[T('C','foxCam'),C('COL','#222222')],'st',(f,l,g)=>{
  const c=g.spr(f.C);if(l==='js')return '';
  const col=(f.COL||'#222222').replace('#','0xFF');
  return `${c}.bgColor = ${col};`;
});
def('FoxLite','fox_cam_rot','set camera %C rotation (deg) x %X y %Y z %Z',[T('C','foxCam'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g)=>{
  const c=g.spr(f.C);
  return l==='js'?'':`${c}.setAngle(${f.X}, ${f.Y}, ${f.Z});`;
});
def('FoxLite','fox_cam_move','move camera %C by x %X y %Y z %Z',[T('C','foxCam'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g=>{
  const c=g.spr(f.C);
  return l==='js'?'':`${c}.x += ${f.X};\n${c}.y += ${f.Y};\n${c}.z += ${f.Z};`;
});
'''

# Fix typo in fox_cam_move - I had g=>{ instead of g)=>{
BLOCKS = BLOCKS.replace(
    "def('FoxLite','fox_cam_move','move camera %C by x %X y %Y z %Z',[T('C','foxCam'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g=>{\n  const c=g.spr(f.C);\n  return l==='js'?'':`${c}.x += ${f.X};\\n${c}.y += ${f.Y};\\n${c}.z += ${f.Z};`;\n});",
    "def('FoxLite','fox_cam_move','move camera %C by x %X y %Y z %Z',[T('C','foxCam'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g)=>{\n  const c=g.spr(f.C);\n  return l==='js'?'':`${c}.x += ${f.X};\\n${c}.y += ${f.Y};\\n${c}.z += ${f.Z};`;\n});"
)

p = Path('js/blocks.js')
t = p.read_text()
if "def('FoxLite','fox_setup'" in t:
    print('setup already')
else:
    # append after last fox def
    idx = t.rfind("def('FoxLite'")
    if idx < 0:
        raise SystemExit('no fox')
    end = t.find('});', idx)
    # find true end of last def - may be multi-line
    # walk from idx to find matching
    pos = idx
    while True:
        e = t.find('});', pos)
        if e < 0:
            break
        # check if this closes the def - simple: next def or EOF
        nxt = t.find("def('", e+3)
        chunk = t[e+3:nxt if nxt>0 else len(t)].strip()
        if not chunk or chunk.startswith("def('") or nxt < 0:
            end = e + 3
            break
        pos = e + 3
    t = t[:end] + '\n' + BLOCKS + t[end:]
    p.write_text(t)
    print('blocks added')

t = p.read_text()
if t.count('{') != t.count('}'):
    raise SystemExit(f"brace mismatch {t.count('{')}-{t.count('}')}")
print('fox', t.count("def('FoxLite'"))

# --- tools.js: ready-made FoxLite setup ---
tp = Path('js/tools.js')
tt = tp.read_text()
if "foxsetup" in tt:
    print('ready already')
else:
    old = "  hey:['Boyfriend says hey (gameplay)',()=>[stack('ev_nbeat',[blk('ps_anim',{W:'boyfriend',A:'hey'})],{N:16})],true]\n};"
    new = """  hey:['Boyfriend says hey (gameplay)',()=>[stack('ev_nbeat',[blk('ps_anim',{W:'boyfriend',A:'hey'})],{N:16})],true],
  foxsetup:['FoxLite setup (scene + camera)',()=>[
    stack('ev_create',[
      blk('fox_setup',{S:'foxScene',C:'foxCam',COL:'#1a1a2e'},{X:nb(0),Y:nb(1.5),Z:nb(6)}),
      blk('ad_note',{T:'Add models / 2D planes / lights under FoxLite'})
    ]),
    stack('ev_destroy',[blk('fox_destroy',{S:'foxScene'})])
  ]],
  foxfull:['FoxLite full (lights + sky)',()=>[
    stack('ev_create',[
      blk('fox_setup_full',{S:'foxScene',C:'foxCam'}),
      blk('ad_note',{T:'Load an OBJ/GLTF or 2D picture next'})
    ]),
    stack('ev_destroy',[blk('fox_destroy',{S:'foxScene'})])
  ]]
};"""
    if old not in tt:
        # try without exact match
        if "hey:['Boyfriend" not in tt:
            raise SystemExit('hey ready missing')
        tt = tt.replace(
            "hey:['Boyfriend says hey (gameplay)',()=>[stack('ev_nbeat',[blk('ps_anim',{W:'boyfriend',A:'hey'})],{N:16})],true]\n};",
            new,
            1,
        )
        if 'foxsetup' not in tt:
            # alternate ending
            tt = re.sub(
                r"(hey:\[[^\]]+\],true)\s*\};",
                r"\1,\n  foxsetup:['FoxLite setup (scene + camera)',()=>[\n    stack('ev_create',[\n      blk('fox_setup',{S:'foxScene',C:'foxCam',COL:'#1a1a2e'},{X:nb(0),Y:nb(1.5),Z:nb(6)}),\n      blk('ad_note',{T:'Add models / 2D planes / lights under FoxLite'})\n    ]),\n    stack('ev_destroy',[blk('fox_destroy',{S:'foxScene'})])\n  ]],\n  foxfull:['FoxLite full (lights + sky)',()=>[\n    stack('ev_create',[\n      blk('fox_setup_full',{S:'foxScene',C:'foxCam'}),\n      blk('ad_note',{T:'Load an OBJ/GLTF or 2D picture next'})\n    ]),\n    stack('ev_destroy',[blk('fox_destroy',{S:'foxScene'})])\n  ]]\n};",
                tt,
                count=1,
            )
    else:
        tt = tt.replace(old, new, 1)
    if 'foxsetup' not in tt:
        raise SystemExit('failed to inject ready')
    tp.write_text(tt)
    print('ready added')

ip = Path('index.html')
if ip.exists():
    ip.write_text(re.sub(r'\?v=\d+', '?v=27', ip.read_text()))
print('DONE')
