#!/usr/bin/env python3
from pathlib import Path
import re

p = Path('js/blocks.js')
t = p.read_text()

# fl_add — auto scenes[0]
old_fl_add = """def('FoxLite','fl_add','add %M to scene %S',[T('M','model'),T('S','scene')],'st',(f,l,g)=>{
  const m=g.spr(f.M),s=g.spr(f.S);
  return l==='js'?`R.foxAdd(${s},${m});`:`${s}.add(${m});`;
});"""

new_fl_add = """def('FoxLite','fl_add','add %M to scene %S',[T('M','model'),T('S','scene')],'st',(f,l,g)=>{
  const m=g.spr(f.M),s=g.spr(f.S);
  if(l==='js')return `R.foxAdd(${s},${m});`;
  return `if (${m} != null && ${m}.scenes != null && ${m}.scenes.length > 0) ${s}.add(${m}.scenes[0]);\nelse ${s}.add(${m});`;
});"""

if old_fl_add not in t:
    # try one-line form
    old_fl_add = "def('FoxLite','fl_add','add %M to scene %S',[T('M','model'),T('S','scene')],'st',(f,l,g)=>{\n  const m=g.spr(f.M),s=g.spr(f.S);\n  return l==='js'?`R.foxAdd(${s},${m});`:`${s}.add(${m});`;\n});"
if 'scenes.length > 0' in t and "def('FoxLite','fl_add'" in t:
    print('fl_add already patched')
else:
    if old_fl_add not in t:
        raise SystemExit('fl_add not found')
    t = t.replace(old_fl_add, new_fl_add, 1)
    print('fl_add')

# fl_remove
old_rm = """def('FoxLite','fl_remove','remove %M from scene %S',[T('M','model'),T('S','scene')],'st',(f,l,g)=>{
  const m=g.spr(f.M),s=g.spr(f.S);
  return l==='js'?'':`${s}.remove(${m});`;
});"""
new_rm = """def('FoxLite','fl_remove','remove %M from scene %S',[T('M','model'),T('S','scene')],'st',(f,l,g)=>{
  const m=g.spr(f.M),s=g.spr(f.S);
  if(l==='js')return '';
  return `if (${m} != null && ${m}.scenes != null && ${m}.scenes.length > 0) ${s}.remove(${m}.scenes[0]);\nelse ${s}.remove(${m});`;
});"""
if old_rm in t and 'scenes.length' not in t[t.find("def('FoxLite','fl_remove'"):t.find("def('FoxLite','fl_remove'")+400]:
    t = t.replace(old_rm, new_rm, 1)
    print('fl_remove')
elif 'fl_remove' in t and 'scenes.length' in t[t.find("def('FoxLite','fl_remove'"):t.find("def('FoxLite','fl_remove'")+500]:
    print('fl_remove already')
else:
    if old_rm in t:
        t = t.replace(old_rm, new_rm, 1)
        print('fl_remove')
    else:
        print('WARN fl_remove')

# fl_pos — apply to scenes[0] if glTF container
old_pos = """def('FoxLite','fl_pos','set %S position x %X y %Y z %Z',[T('S','model'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  return l==='js'?`R.foxPos(${s},${f.X},${f.Y},${f.Z});`:`${s}.setPosition(${f.X}, ${f.Y}, ${f.Z});`;
});"""
new_pos = """def('FoxLite','fl_pos','set %S position x %X y %Y z %Z',[T('S','model'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  if(l==='js')return `R.foxPos(${s},${f.X},${f.Y},${f.Z});`;
  return `var foxT = (${s} != null && ${s}.scenes != null && ${s}.scenes.length > 0) ? ${s}.scenes[0] : ${s};\nif (foxT != null) foxT.setPosition(${f.X}, ${f.Y}, ${f.Z});`;
});"""
if old_pos in t:
    t = t.replace(old_pos, new_pos, 1)
    print('fl_pos')
else:
    print('WARN fl_pos')

# fl_rot
old_rot = """def('FoxLite','fl_rot','set %S rotation degrees x %X y %Y z %Z',[T('S','model'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  return l==='js'?'':`${s}.setAngle(${f.X}, ${f.Y}, ${f.Z});`;
});"""
new_rot = """def('FoxLite','fl_rot','set %S rotation degrees x %X y %Y z %Z',[T('S','model'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  if(l==='js')return '';
  return `var foxT = (${s} != null && ${s}.scenes != null && ${s}.scenes.length > 0) ? ${s}.scenes[0] : ${s};\nif (foxT != null) foxT.setAngle(${f.X}, ${f.Y}, ${f.Z});`;
});"""
if old_rot in t:
    t = t.replace(old_rot, new_rot, 1)
    print('fl_rot')
else:
    print('WARN fl_rot')

# fl_scale
old_sc = """def('FoxLite','fl_scale','set %S scale x %X y %Y z %Z',[T('S','model'),V('X',1),V('Y',1),V('Z',1)],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  return l==='js'?'':`${s}.setScale(${f.X}, ${f.Y}, ${f.Z});`;
});"""
new_sc = """def('FoxLite','fl_scale','set %S scale x %X y %Y z %Z',[T('S','model'),V('X',1),V('Y',1),V('Z',1)],'st',(f,l,g=>{
  const s=g.spr(f.S);
  if(l==='js')return '';
  return `var foxT = (${s} != null && ${s}.scenes != null && ${s}.scenes.length > 0) ? ${s}.scenes[0] : ${s};\nif (foxT != null) foxT.setScale(${f.X}, ${f.Y}, ${f.Z});`;
});"""
# fix typo in new_sc - g=>{ should be g)=>{
new_sc = """def('FoxLite','fl_scale','set %S scale x %X y %Y z %Z',[T('S','model'),V('X',1),V('Y',1),V('Z',1)],'st',(f,l,g)=>{
  const s=g.spr(f.S);
  if(l==='js')return '';
  return `var foxT = (${s} != null && ${s}.scenes != null && ${s}.scenes.length > 0) ? ${s}.scenes[0] : ${s};\nif (foxT != null) foxT.setScale(${f.X}, ${f.Y}, ${f.Z});`;
});"""
if old_sc in t:
    t = t.replace(old_sc, new_sc, 1)
    print('fl_scale')
else:
    print('WARN fl_scale')

# Legacy fox_add
old_legacy = "def('FoxLite Legacy','fox_add','add model %M to scene %S',[T('M','model'),T('S','foxScene')],'st',(f,l,g)=>{const m=g.spr(f.M),s=g.spr(f.S);return l==='js'?`R.foxAdd(${s},${m});`:`${s}.add(${m});`;});"
new_legacy = "def('FoxLite Legacy','fox_add','add model %M to scene %S',[T('M','model'),T('S','foxScene')],'st',(f,l,g)=>{const m=g.spr(f.M),s=g.spr(f.S);if(l==='js')return `R.foxAdd(${s},${m});`;return `if (${m} != null && ${m}.scenes != null && ${m}.scenes.length > 0) ${s}.add(${m}.scenes[0]);\nelse ${s}.add(${m});`;});"
if old_legacy in t:
    t = t.replace(old_legacy, new_legacy, 1)
    print('legacy fox_add')
else:
    print('WARN legacy')

# bump cache if index has ?v=
ip = Path('index.html')
if ip.exists():
    it = ip.read_text()
    it2 = re.sub(r'js/blocks\.js\?v=\d+', 'js/blocks.js?v=32', it)
    if it2 != it:
        ip.write_text(it2)
        print('cache bump')

p.write_text(t)
if t.count('{') != t.count('}'):
    raise SystemExit(f"brace mismatch {t.count('{')}-{t.count('}')}")
print('OK')
