#!/usr/bin/env python3
from pathlib import Path

p = Path("js/project.js")
t = p.read_text()

if "const engineVer=" not in t:
    t = t.replace(
        '"use strict";',
        '"use strict";\nconst engineVer=()=>project?.engine===\'1.1.0\'?\'1.1.0\':\'1.0.1\';\nfunction syncEngine(){if($(\'engVer\'))$(\'engVer\').value=engineVer();}',
        1,
    )
    print("engineVer")

if "engine:['1.0.1'" not in t and "engine:[" not in t:
    t = t.replace(
        "return {shaders:validShaders",
        "return {engine:['1.0.1','1.1.0'].includes(p.engine)?p.engine:'1.0.1',shaders:validShaders",
        1,
    )
    print("valid")

needle = "for(const stage of project.stages||[])root.file(`data/stages/${stage.name}.xml`,stageXml(stage));\n  for(const c of project.chars||[])root.file(`data/characters/${c.name}.xml`,charXml(c));"
if "stage.script" not in t and needle in t:
    t = t.replace(
        needle,
        "for(const stage of project.stages||[]){root.file(`data/stages/${stage.name}.xml`,stageXml(stage));if((stage.script||'').trim())root.file(`data/stages/${stage.name}.hx`,stage.script.trim()+'\\n');}\n  for(const c of project.chars||[]){root.file(`data/characters/${c.name}.xml`,charXml(c));if((c.script||'').trim())root.file(`data/characters/${c.name}.hx`,c.script.trim()+'\\n');}",
        1,
    )
    print("buildZip")

if "syncEngine()" not in t:
    t = t.replace("$('home').hidden=true;show(0);", "$('home').hidden=true;syncEngine();show(0);", 1)
    print("use")

if "$('engVer')" not in t:
    t += "\n$('engVer')?.addEventListener('change',e=>{if(!project)return;project.engine=e.target.value==='1.1.0'?'1.1.0':'1.0.1';store();refresh();});\n"
    print("listener")

p.write_text(t)

b = Path("js/blocks.js")
bt = b.read_text()
if "FoxLite" not in bt:
    if "cat('Chance','#3d9a3d');" not in bt:
        raise SystemExit("cats missing")
    bt = bt.replace("cat('Chance','#3d9a3d');", "cat('Chance','#3d9a3d');\ncat('FoxLite','#ff7a18');", 1)
    bt += """
def('FoxLite','fox_init','initialize FoxLite (once)',[],'st',(f,l,g)=>{if(l==='js')return '/* FoxLite */';g.imports.add('foxlite.renderer.FoxRenderer');g.imports.add('foxlite.loaders.FoxLoaderUtil');return 'FoxRenderer.initLibs();\\nFoxLoaderUtil.initPathClass(Paths);';});
def('FoxLite','fox_scene','create FoxLite scene as %S',[T('S','foxScene')],'st',(f,l,g)=>{const s=g.spr(f.S,true);if(l==='js')return '';g.imports.add('foxlite.FoxScene');return `${s} = new FoxScene(FlxG.width, FlxG.height);\\n${s}.zoomFactor = 0;\\n${s}.scrollFactor.set(0, 0);\\nadd(${s});`;});
def('FoxLite','fox_cam','add FPS camera to scene %S',[T('S','foxScene')],'st',(f,l,g)=>{const s=g.spr(f.S);if(l==='js')return '';g.imports.add('foxlite.extras.FoxFPSCamera');return `var foxCam = new FoxFPSCamera();\\nfoxCam.bgColor = 0xFF222222;\\n${s}.foxCameras.push(foxCam);`;});
def('FoxLite','fox_obj','load OBJ %P into model %S',[T('P','models/mesh.obj'),T('S','model')],'st',(f,l,g)=>{const s=g.spr(f.S,true);if(l==='js')return '';g.imports.add('foxlite.FoxModel');return `${s} = new FoxModel();\\n${s}.loadOBJ(${q(f.P)});`;});
def('FoxLite','fox_add','add model %M to scene %S',[T('M','model'),T('S','foxScene')],'st',(f,l,g)=>{const m=g.spr(f.M),s=g.spr(f.S);return l==='js'?'':`${s}.add(${m});`;});
"""
    b.write_text(bt)
    print("fox")
print("DONE")
