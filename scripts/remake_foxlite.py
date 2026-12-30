#!/usr/bin/env python3
"""Remake FoxLite category from codename-engine.com/wiki/expert/3d/
Keep existing fox_* blocks under 'FoxLite Legacy'.
"""
from pathlib import Path
import re

# --- blocks.js ---
p = Path('js/blocks.js')
t = p.read_text()

# 1) Add legacy category registration next to FoxLite
if "cat('FoxLite Legacy'" not in t:
    t = t.replace(
        "cat('FoxLite','#ff7a18');",
        "cat('FoxLite','#ff7a18');\ncat('FoxLite Legacy','#a85a20');",
        1,
    )
    print('legacy cat')

# 2) Move all existing def('FoxLite',... to FoxLite Legacy
# Only those that already exist (fox_*) — new ones use fl_ and stay FoxLite
count = 0
out_lines = []
for line in t.splitlines(True):
    if line.startswith("def('FoxLite','fox_"):
        line = line.replace("def('FoxLite',", "def('FoxLite Legacy',", 1)
        count += 1
    out_lines.append(line)
t = ''.join(out_lines)
print('moved to legacy', count)

# 3) Append clean wiki-based FoxLite blocks if not present
NEW = r'''
/* ----- FoxLite (wiki: codename-engine.com/wiki/expert/3d) ----- */
def('FoxLite','fl_init','initialize FoxLite (once — global or create)',[],'st',(f,l,g)=>{
  if(l==='js')return 'R.foxLog("FoxLite init (preview only)");';
  g.imports.add('foxlite.renderer.FoxRenderer');
  g.imports.add('foxlite.loaders.FoxLoaderUtil');
  return 'FoxRenderer.initLibs();\nFoxLoaderUtil.initPathClass(Paths);';
});
def('FoxLite','fl_scene','create scene as %S (full screen, fixed to HUD)',[T('S','scene')],'st',(f,l,g)=>{
  const s=g.spr(f.S,true);
  if(l==='js')return `${s} = R.foxSetup(${q(f.S)},'cam','#222222',0,1.5,6);`;
  g.imports.add('foxlite.FoxScene');
  return `${s} = new FoxScene(FlxG.width, FlxG.height);\n${s}.zoomFactor = 0;\n${s}.scrollFactor.set(0, 0);\nadd(${s});`;
});
def('FoxLite','fl_cam','FPS camera %C on scene %S background %COL',[T('C','cam'),T('S','scene'),C('COL','#7a5cff')],'st',(f,l,g)=>{
  const c=g.spr(f.C,true),s=g.spr(f.S);
  if(l==='js')return `${c} = R.foxCam(${s},${q(f.C)},${q(f.COL||'#7a5cff')});`;
  g.imports.add('foxlite.extras.FoxFPSCamera');
  const col=(f.COL||'#7a5cff').replace('#','0xFF');
  return `${c} = new FoxFPSCamera();\n${c}.bgColor = ${col};\n${s}.foxCameras.push(${c});`;
});
def('FoxLite','fl_setup','setup 3D: init + scene %S + camera %C bg %COL',[T('S','scene'),T('C','cam'),C('COL','#4a4a4a')],'st',(f,l,g)=>{
  const s=g.spr(f.S,true),c=g.spr(f.C,true);
  if(l==='js')return `${s} = R.foxSetup(${q(f.S)},${q(f.C)},${q(f.COL||'#4a4a4a')},0,1.5,6);\n${c} = ${s}.cam;`;
  g.imports.add('foxlite.renderer.FoxRenderer');
  g.imports.add('foxlite.loaders.FoxLoaderUtil');
  g.imports.add('foxlite.FoxScene');
  g.imports.add('foxlite.extras.FoxFPSCamera');
  const col=(f.COL||'#4a4a4a').replace('#','0xFF');
  return [
    'FoxRenderer.initLibs();',
    'FoxLoaderUtil.initPathClass(Paths);',
    `${s} = new FoxScene(FlxG.width, FlxG.height);`,
    `${s}.zoomFactor = 0;`,
    `${s}.scrollFactor.set(0, 0);`,
    `add(${s});`,
    `${c} = new FoxFPSCamera();`,
    `${c}.bgColor = ${col};`,
    `${s}.foxCameras.push(${c});`,
  ].join('\n');
});
def('FoxLite','fl_destroy','destroy scene %S (call on state close)',[T('S','scene')],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  return l==='js'?`R.foxDestroy(${s});`:`if (${s} != null) ${s}.destroy();`;
});
def('FoxLite','fl_obj','new model %S load OBJ %P',[T('S','model'),T('P','models/mesh.obj')],'st',(f,l,g)=>{
  const s=g.spr(f.S,true);
  if(l==='js')return `${s} = R.foxModel(${q(f.S)},${q(f.P)});`;
  g.imports.add('foxlite.FoxModel');
  return `${s} = new FoxModel();\n${s}.loadOBJ(${q(f.P)});`;
});
def('FoxLite','fl_add','add %M to scene %S',[T('M','model'),T('S','scene')],'st',(f,l,g)=>{
  const m=g.spr(f.M),s=g.spr(f.S);
  return l==='js'?`R.foxAdd(${s},${m});`:`${s}.add(${m});`;
});
def('FoxLite','fl_remove','remove %M from scene %S',[T('M','model'),T('S','scene')],'st',(f,l,g)=>{
  const m=g.spr(f.M),s=g.spr(f.S);
  return l==='js'?'':`${s}.remove(${m});`;
});
def('FoxLite','fl_gltf','load GLTF %P into %S',[T('P','models/scene.gltf'),T('S','gltf')],'st',(f,l,g)=>{
  const s=g.spr(f.S,true);
  if(l==='js')return `${s} = R.foxModel(${q(f.S)},${q(f.P)});`;
  g.imports.add('foxlite.loaders.FoxGLTFLoader');
  return `${s} = FoxGLTFLoader.load(${q(f.P)});`;
});
def('FoxLite','fl_glb','load GLB %P into %S',[T('P','models/scene.glb'),T('S','gltf')],'st',(f,l,g)=>{
  const s=g.spr(f.S,true);
  if(l==='js')return `${s} = R.foxModel(${q(f.S)},${q(f.P)});`;
  g.imports.add('foxlite.loaders.FoxGLTFLoader');
  return `${s} = FoxGLTFLoader.loadBinary(${q(f.P)});`;
});
def('FoxLite','fl_gltf_add','add GLTF %G scene index %I to scene %S',[T('G','gltf'),N('I',0),T('S','scene')],'st',(f,l,g)=>{
  const gtf=g.spr(f.G),s=g.spr(f.S),i=Math.max(0,Math.round(+f.I||0));
  return l==='js'?`R.foxAdd(${s},${gtf});`:`${s}.add(${gtf}.scenes[${i}]);`;
});
def('FoxLite','fl_anim','play animation %A on GLTF %G scene %I',[T('A','Walk'),T('G','gltf'),N('I',0)],'st',(f,l,g)=>{
  const gtf=g.spr(f.G),i=Math.max(0,Math.round(+f.I||0));
  if(l==='js')return `R.foxLog("play anim ${f.A}");`;
  return `var foxAnim = ${gtf}.scenes[${i}].animation;\nif (foxAnim != null) foxAnim.play(${q(f.A)});`;
});
def('FoxLite','fl_pos','set %S position x %X y %Y z %Z',[T('S','model'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  return l==='js'?`R.foxPos(${s},${f.X},${f.Y},${f.Z});`:`${s}.setPosition(${f.X}, ${f.Y}, ${f.Z});`;
});
def('FoxLite','fl_rot','set %S rotation degrees x %X y %Y z %Z',[T('S','model'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g=>{
  const s=g.spr(f.S);
  return l==='js'?'':`${s}.setAngle(${f.X}, ${f.Y}, ${f.Z});`;
});
def('FoxLite','fl_scale','set %S scale x %X y %Y z %Z',[T('S','model'),V('X',1),V('Y',1),V('Z',1)],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  return l==='js'?'':`${s}.setScale(${f.X}, ${f.Y}, ${f.Z});`;
});
def('FoxLite','fl_cam_pos','set camera %C position x %X y %Y z %Z',[T('C','cam'),V('X',0),V('Y',1.5),V('Z',6)],'st',(f,l,g)=>{
  const c=g.spr(f.C);
  return l==='js'?'':`${c}.setPosition(${f.X}, ${f.Y}, ${f.Z});`;
});
def('FoxLite','fl_ambient','scene %S ambient light %COL',[T('S','scene'),C('COL','#404040')],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  if(l==='js')return '';
  const col=(f.COL||'#404040').replace('#','0xFF');
  return `${s}.environment.ambientLight = ${col};`;
});
def('FoxLite','fl_sun','directional light on scene %S angleX %A',[T('S','scene'),V('A',-30)],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  if(l==='js')return '';
  g.imports.add('foxlite.lights.FoxDirectionalLight');
  return `var foxSun = new FoxDirectionalLight();\nfoxSun.angleX = ${f.A};\n${s}.add(foxSun);`;
});
def('FoxLite','fl_objdata','load OBJ data %P into %S (for instancing)',[T('P','models/pear/pear.obj'),T('S','pearData')],'st',(f,l,g)=>{
  const s=g.spr(f.S,true);
  if(l==='js')return `${s} = {path:${q(f.P)}};`;
  g.imports.add('foxlite.loaders.FoxOBJLoader');
  return `${s} = FoxOBJLoader.load(${q(f.P)});`;
});
def('FoxLite','fl_instance','instanced model %S count %N on scene %SC from data %D',[T('S','instanced'),N('N',100),T('SC','scene'),T('D','pearData')],'st',(f,l,g)=>{
  const s=g.spr(f.S,true),sc=g.spr(f.SC),d=g.spr(f.D),n=Math.max(1,Math.round(+f.N||1));
  if(l==='js')return `${s} = R.foxModel(${q(f.S)},'instance');\nR.foxAdd(${sc},${s});`;
  g.imports.add('foxlite.FoxInstancedModel');
  return `${s} = new FoxInstancedModel(${n});\n${s}.meshes = ${d}.meshes;\n${sc}.add(${s});`;
});
def('FoxLite','fl_instance_scatter','scatter instances of %S in radius %R',[T('S','instanced'),V('R',5)],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  if(l==='js')return `R.foxLog("scatter instances");`;
  g.imports.add('openfl.geom.Vector3D');
  return `for (i in 0...${s}.instanceCount) {\n\tvar position = new Vector3D();\n\tposition.x = (Math.random() * 2 - 1) * ${f.R};\n\tposition.y = (Math.random() * 2 - 1) * ${f.R};\n\tposition.z = (Math.random() * 2 - 1) * ${f.R};\n\t${s}.setInstanceTransformSeparate(i, position, new Vector3D(), new Vector3D(1, 1, 1));\n}`;
});
def('FoxLite','fl_optimize','optimize shaders (1 sun, no shadows) before loading models',[],'st',(f,l,g)=>{
  if(l==='js')return 'R.foxLog("shader optimize");';
  g.imports.add('foxlite.FoxShader');
  return 'FoxShader.GLOBAL_FLAGS = ["MAX_DIRECTIONAL_LIGHTS=1", "MAX_POINT_LIGHTS=0", "MAX_SPOT_LIGHTS=0", "MAX_AREA_LIGHTS=0", "NO_ALPHA_SCISSOR", "NO_SHADOW_CODE"];';
});
def('FoxLite','fl_metrics','show render metrics overlay',[],'st',(f,l,g=>{
  if(l==='js')return '';
  g.imports.add('foxlite.extras.FoxRenderMetrics');
  return 'add(new FoxRenderMetrics());';
});
def('FoxLite','fl_sky','panorama sky on scene %S as %N',[T('S','scene'),T('N','sky')],'st',(f,l,g)=>{
  const s=g.spr(f.S),n=g.spr(f.N,true);
  if(l==='js')return '';
  g.imports.add('foxlite.sky.FoxPanoramaSky');
  return `${n} = new FoxPanoramaSky();\n${s}.add(${n});`;
});
def('FoxLite','fl_pic','2D picture plane %S image %I size %PX on scene %SC',[T('S','plane'),T('I','menus/menuBG'),V('PX',0.01),T('SC','scene')],'st',(f,l,g=>{
  const s=g.spr(f.S,true),sc=g.spr(f.SC);
  if(l==='js')return `${s} = R.foxPic(${q(f.S)},${q(f.I)},${f.PX});\nR.foxAdd(${sc},${s});`;
  g.imports.add('foxlite.flixel.FoxFlxSprite');
  const base=g.spr(f.S+'_2d',true);
  return `${base} = new FunkinSprite().loadGraphic(Paths.image(${q(f.I)}));\n${s} = new FoxFlxSprite(${base}, null, ${f.PX});\n${sc}.add(${s});`;
});
'''

# Fix typos in NEW string (g=>{ should be g)=>{
NEW = NEW.replace(
    "def('FoxLite','fl_rot','set %S rotation degrees x %X y %Y z %Z',[T('S','model'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g=>{\n  const s=g.spr(f.S);\n  return l==='js'?'':`${s}.setAngle(${f.X}, ${f.Y}, ${f.Z});`;\n});",
    "def('FoxLite','fl_rot','set %S rotation degrees x %X y %Y z %Z',[T('S','model'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g)=>{\n  const s=g.spr(f.S);\n  return l==='js'?'':`${s}.setAngle(${f.X}, ${f.Y}, ${f.Z});`;\n});",
)
NEW = NEW.replace(
    "def('FoxLite','fl_metrics','show render metrics overlay',[],'st',(f,l,g=>{\n  if(l==='js')return '';\n  g.imports.add('foxlite.extras.FoxRenderMetrics');\n  return 'add(new FoxRenderMetrics());';\n});",
    "def('FoxLite','fl_metrics','show render metrics overlay',[],'st',(f,l,g)=>{\n  if(l==='js')return '';\n  g.imports.add('foxlite.extras.FoxRenderMetrics');\n  return 'add(new FoxRenderMetrics());';\n});",
)
NEW = NEW.replace(
    "def('FoxLite','fl_pic','2D picture plane %S image %I size %PX on scene %SC',[T('S','plane'),T('I','menus/menuBG'),V('PX',0.01),T('SC','scene')],'st',(f,l,g=>{\n  const s=g.spr(f.S,true),sc=g.spr(f.SC);\n  if(l==='js')return `${s} = R.foxPic(${q(f.S)},${q(f.I)},${f.PX});\\nR.foxAdd(${sc},${s});`;\n  g.imports.add('foxlite.flixel.FoxFlxSprite');\n  const base=g.spr(f.S+'_2d',true);\n  return `${base} = new FunkinSprite().loadGraphic(Paths.image(${q(f.I)}));\\n${s} = new FoxFlxSprite(${base}, null, ${f.PX});\\n${sc}.add(${s});`;\n});",
    "def('FoxLite','fl_pic','2D picture plane %S image %I size %PX on scene %SC',[T('S','plane'),T('I','menus/menuBG'),V('PX',0.01),T('SC','scene')],'st',(f,l,g)=>{\n  const s=g.spr(f.S,true),sc=g.spr(f.SC);\n  if(l==='js')return `${s} = R.foxPic(${q(f.S)},${q(f.I)},${f.PX});\\nR.foxAdd(${sc},${s});`;\n  g.imports.add('foxlite.flixel.FoxFlxSprite');\n  const base=g.spr(f.S+'_2d',true);\n  return `${base} = new FunkinSprite().loadGraphic(Paths.image(${q(f.I)}));\\n${s} = new FoxFlxSprite(${base}, null, ${f.PX});\\n${sc}.add(${s});`;\n});",
)

if "def('FoxLite','fl_init'" in t:
    print('new FoxLite already present')
else:
    t = t.rstrip() + '\n' + NEW
    print('appended new FoxLite')

p.write_text(t)
if t.count('{') != t.count('}'):
    raise SystemExit(f"brace mismatch {t.count('{')}-{t.count('}')}")
print('foxlite defs', t.count("def('FoxLite','fl_"))
print('legacy defs', t.count("def('FoxLite Legacy'"))

# --- project.js toolbox ---
pj = Path('js/project.js')
pt = pj.read_text()
if "FoxLite Legacy" not in pt:
    # custom('FoxLite',CATS.FoxLite.c) -> both
    old = "custom('FoxLite',CATS.FoxLite.c)"
    new = "custom('FoxLite',CATS.FoxLite.c),custom('FoxLite Legacy',CATS['FoxLite Legacy'].c)"
    if old not in pt:
        raise SystemExit('toolbox FoxLite missing')
    # CATS may use bracket for space name
    # In toolbox builder: CATS.FoxLite works; for space need CATS['FoxLite Legacy']
    # But custom() uses CATS[name].c - need to check custom function
    # custom=(name,c,extra=[])=>({kind:'category',name,colour:c,contents:[...CATS[name].items,...extra]});
    # so custom('FoxLite Legacy', CATS['FoxLite Legacy'].c) works if CATS has that key
    pt = pt.replace(old, new, 1)
    # Fix if CATS.FoxLite Legacy invalid - use bracket in source
    pt = pt.replace(
        "custom('FoxLite Legacy',CATS['FoxLite Legacy'].c)",
        "custom('FoxLite Legacy',CATS['FoxLite Legacy'].c)",
        1,
    )
    # Actually the replace already has brackets. But wait - original replace used CATS['FoxLite Legacy']
    if "CATS['FoxLite Legacy']" not in pt:
        pt = pt.replace(
            "custom('FoxLite Legacy',CATS.FoxLite Legacy.c)",
            "custom('FoxLite Legacy',CATS['FoxLite Legacy'].c)",
            1,
        )
    pj.write_text(pt)
    print('toolbox updated')
else:
    print('toolbox already')

# --- tools.js ready-made use new fl_setup ---
tp = Path('js/tools.js')
if tp.exists():
    tt = tp.read_text()
    if "blk('fl_setup'" not in tt and 'foxsetup' in tt:
        tt = tt.replace(
            "blk('fox_setup',{S:'foxScene',C:'foxCam',COL:'#1a1a2e'},{X:nb(0),Y:nb(1.5),Z:nb(6)})",
            "blk('fl_setup',{S:'scene',C:'cam',COL:'#4a4a4a'})",
        )
        tt = tt.replace(
            "blk('fox_destroy',{S:'foxScene'})",
            "blk('fl_destroy',{S:'scene'})",
        )
        tt = tt.replace(
            "blk('fox_setup_full',{S:'foxScene',C:'foxCam'})",
            "blk('fl_setup',{S:'scene',C:'cam',COL:'#4a4a4a'}),blk('fl_ambient',{S:'scene',COL:'#404050'}),blk('fl_sun',{S:'scene'},{A:nb(-30)}),blk('fl_sky',{S:'scene',N:'sky'})",
        )
        tp.write_text(tt)
        print('ready scripts updated')

ip = Path('index.html')
if ip.exists():
    ip.write_text(re.sub(r'\?v=\d+', '?v=30', ip.read_text()))
print('DONE')
