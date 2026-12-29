#!/usr/bin/env python3
"""Add more FoxLite blocks to js/blocks.js based on official API."""
from pathlib import Path
import re

NEW = r'''
def('FoxLite','fox_gltf','load GLTF %P into %S',[T('P','models/scene.gltf'),T('S','gltf')],'st',(f,l,g)=>{
  const s=g.spr(f.S,true);
  if(l==='js')return '';
  g.imports.add('foxlite.loaders.FoxGLTFLoader');
  return `${s} = FoxGLTFLoader.load(${q(f.P)});`;
});
def('FoxLite','fox_glb','load GLB %P into %S',[T('P','models/scene.glb'),T('S','gltf')],'st',(f,l,g)=>{
  const s=g.spr(f.S,true);
  if(l==='js')return '';
  g.imports.add('foxlite.loaders.FoxGLTFLoader');
  return `${s} = FoxGLTFLoader.loadBinary(${q(f.P)});`;
});
def('FoxLite','fox_addgltf','add GLTF %G scene %I to scene %S',[T('G','gltf'),N('I',0),T('S','foxScene')],'st',(f,l,g)=>{
  const gtf=g.spr(f.G),s=g.spr(f.S),i=Math.max(0,Math.round(+f.I||0));
  return l==='js'?'':`${s}.add(${gtf}.scenes[${i}]);`;
});
def('FoxLite','fox_pos','set %S position x %X y %Y z %Z',[T('S','model'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  return l==='js'?'':`${s}.setPosition(${f.X}, ${f.Y}, ${f.Z});`;
});
def('FoxLite','fox_rot','set %S rotation (deg) x %X y %Y z %Z',[T('S','model'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  return l==='js'?'':`${s}.setAngle(${f.X}, ${f.Y}, ${f.Z});`;
});
def('FoxLite','fox_scale','set %S scale x %X y %Y z %Z',[T('S','model'),V('X',1),V('Y',1),V('Z',1)],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  return l==='js'?'':`${s}.setScale(${f.X}, ${f.Y}, ${f.Z});`;
});
def('FoxLite','fox_remove','remove %M from scene %S',[T('M','model'),T('S','foxScene')],'st',(f,l,g)=>{
  const m=g.spr(f.M),s=g.spr(f.S);
  return l==='js'?'':`${s}.remove(${m});`;
});
def('FoxLite','fox_dirlight','add directional light to scene %S (angleX %A)',[T('S','foxScene'),V('A',-30)],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  if(l==='js')return '';
  g.imports.add('foxlite.lights.FoxDirectionalLight');
  return `var foxDirLight = new FoxDirectionalLight();\nfoxDirLight.angleX = ${f.A};\n${s}.add(foxDirLight);`;
});
def('FoxLite','fox_pointlight','add point light %L at x %X y %Y z %Z to scene %S',[T('L','pointLight'),V('X',0),V('Y',2),V('Z',0),T('S','foxScene')],'st',(f,l,g)=>{
  const s=g.spr(f.S),n=g.spr(f.L,true);
  if(l==='js')return '';
  g.imports.add('foxlite.lights.FoxPointLight');
  return `${n} = new FoxPointLight();\n${n}.setPosition(${f.X}, ${f.Y}, ${f.Z});\n${s}.add(${n});`;
});
def('FoxLite','fox_ambient','set scene %S ambient light color %COL',[T('S','foxScene'),C('COL','#404040')],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  if(l==='js')return '';
  const col=(f.COL||'#404040').replace('#','0xFF');
  return `${s}.environment.ambientLight = ${col};`;
});
def('FoxLite','fox_cam_named','add FPS camera as %C to scene %S (bg %COL)',[T('C','foxCam'),T('S','foxScene'),C('COL','#222222')],'st',(f,l,g)=>{
  const c=g.spr(f.C,true),s=g.spr(f.S);
  if(l==='js')return '';
  g.imports.add('foxlite.extras.FoxFPSCamera');
  const col=(f.COL||'#222222').replace('#','0xFF');
  return `${c} = new FoxFPSCamera();\n${c}.bgColor = ${col};\n${s}.foxCameras.push(${c});`;
});
def('FoxLite','fox_cam_pos','set camera %C position x %X y %Y z %Z',[T('C','foxCam'),V('X',0),V('Y',1),V('Z',5)],'st',(f,l,g)=>{
  const c=g.spr(f.C);
  return l==='js'?'':`${c}.setPosition(${f.X}, ${f.Y}, ${f.Z});`;
});
def('FoxLite','fox_anim','play animation %A on GLTF %G scene %I',[T('A','Walk'),T('G','gltf'),N('I',0)],'st',(f,l,g)=>{
  const gtf=g.spr(f.G),i=Math.max(0,Math.round(+f.I||0));
  if(l==='js')return '';
  return `var foxAnim = ${gtf}.scenes[${i}].animation;\nif (foxAnim != null) foxAnim.play(${q(f.A)});`;
});
def('FoxLite','fox_destroy','destroy FoxLite scene %S',[T('S','foxScene')],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  return l==='js'?'':`if (${s} != null) ${s}.destroy();`;
});
def('FoxLite','fox_metrics','show FoxLite render metrics',[],'st',(f,l,g)=>{
  if(l==='js')return '';
  g.imports.add('foxlite.extras.FoxRenderMetrics');
  return 'add(new FoxRenderMetrics());';
});
def('FoxLite','fox_look','camera %C look at x %X y %Y z %Z',[T('C','foxCam'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g)=>{
  const c=g.spr(f.C);
  if(l==='js')return '';
  return `if (${c} != null && ${c}.lookAt != null) ${c}.lookAt(${f.X}, ${f.Y}, ${f.Z});`;
});
'''

p = Path('js/blocks.js')
t = p.read_text()
if "def('FoxLite','fox_gltf'" in t:
    print('already expanded')
else:
    # Append after last existing FoxLite block (fox_add)
    marker = "def('FoxLite','fox_add'"
    idx = t.find(marker)
    if idx < 0:
        raise SystemExit('fox_add not found')
    # find end of that def line (ends with });)
    end = t.find('});', idx)
    if end < 0:
        raise SystemExit('end of fox_add not found')
    end += 3
    t = t[:end] + '\n' + NEW + t[end:]
    p.write_text(t)
    print('blocks expanded')

# Bump cache bust on index
ip = Path('index.html')
if ip.exists():
    it = ip.read_text()
    it2 = re.sub(r'\?v=\d+', '?v=24', it)
    if it2 != it:
        ip.write_text(it2)
        print('cache v=24')
print('DONE')
