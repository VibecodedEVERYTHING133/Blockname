#!/usr/bin/env python3
"""Make FoxLite blocks do something visible in the 2D web preview."""
from pathlib import Path
import re

# --- 1) Update JS generators in blocks.js so they call R.fox* ---
p = Path('js/blocks.js')
t = p.read_text()

# Map: for each fox block, ensure js path is not empty string.
# We'll patch the common pattern: if(l==='js')return '';  inside FoxLite defs only is hard;
# instead replace fox generators with versions that call R.

def repl_fox(name, new_line):
    global t
    # find def starting with this name
    key = f"def('FoxLite','{name}'"
    i = t.find(key)
    if i < 0:
        print('missing', name)
        return
    j = t.find('});', i)
    if j < 0:
        raise SystemExit('no end '+name)
    # multi-line: keep searching until brace-balanced end of arrow function is messy;
    # for single-line defs, j is fine. For multi-line, find last }); of this def by scanning.
    # Prefer: match from key to next def(' or EOF
    nxt = t.find("\ndef('", i+1)
    if nxt < 0:
        nxt = len(t)
    # last }); before next def
    chunk = t[i:nxt]
    last = chunk.rfind('});')
    if last < 0:
        raise SystemExit('no close '+name)
    end = i + last + 3
    t = t[:i] + new_line.rstrip() + '\n' + t[end:]
    print('patched', name)

# Full setup - visible stub
repl_fox('fox_setup', r"""def('FoxLite','fox_setup','setup FoxLite: scene %S camera %C bg %COL at x %X y %Y z %Z',[T('S','foxScene'),T('C','foxCam'),C('COL','#1a1a2e'),V('X',0),V('Y',1.5),V('Z',6)],'st',(f,l,g)=>{
  const s=g.spr(f.S,true),c=g.spr(f.C,true);
  if(l==='js')return `${s} = R.foxSetup(${q(f.S)},${q(f.C)},${q(f.COL||'#1a1a2e')},${f.X},${f.Y},${f.Z});\n${c} = ${s}.cam;`;
  g.imports.add('foxlite.renderer.FoxRenderer');g.imports.add('foxlite.loaders.FoxLoaderUtil');g.imports.add('foxlite.FoxScene');g.imports.add('foxlite.extras.FoxFPSCamera');
  const col=(f.COL||'#1a1a2e').replace('#','0xFF');
  return ['FoxRenderer.initLibs();','FoxLoaderUtil.initPathClass(Paths);',`${s} = new FoxScene(FlxG.width, FlxG.height);`,`${s}.zoomFactor = 0;`,`${s}.scrollFactor.set(0, 0);`,`add(${s});`,`${c} = new FoxFPSCamera();`,`${c}.bgColor = ${col};`,`${c}.setPosition(${f.X}, ${f.Y}, ${f.Z});`,`${s}.foxCameras.push(${c});`].join('\n');
});""")

repl_fox('fox_setup_full', r"""def('FoxLite','fox_setup_full','setup FoxLite full: scene %S camera %C lights + sky',[T('S','foxScene'),T('C','foxCam')],'st',(f,l,g)=>{
  const s=g.spr(f.S,true),c=g.spr(f.C,true);
  if(l==='js')return `${s} = R.foxSetupFull(${q(f.S)},${q(f.C)});\n${c} = ${s}.cam;`;
  g.imports.add('foxlite.renderer.FoxRenderer');g.imports.add('foxlite.loaders.FoxLoaderUtil');g.imports.add('foxlite.FoxScene');g.imports.add('foxlite.extras.FoxFPSCamera');g.imports.add('foxlite.lights.FoxDirectionalLight');g.imports.add('foxlite.sky.FoxPanoramaSky');
  return ['FoxRenderer.initLibs();','FoxLoaderUtil.initPathClass(Paths);',`${s} = new FoxScene(FlxG.width, FlxG.height);`,`${s}.zoomFactor = 0;`,`${s}.scrollFactor.set(0, 0);`,`add(${s});`,`${s}.environment.ambientLight = 0xFF404050;`,'var foxSun = new FoxDirectionalLight();','foxSun.angleX = -35;',`${s}.add(foxSun);`,'var foxSky = new FoxPanoramaSky();',`${s}.add(foxSky);`,`${c} = new FoxFPSCamera();`,`${c}.bgColor = 0xFF1a1a2e;`,`${c}.setPosition(0, 1.5, 6);`,`${s}.foxCameras.push(${c});`].join('\n');
});""")

repl_fox('fox_init', r"""def('FoxLite','fox_init','initialize FoxLite (once)',[],'st',(f,l,g)=>{if(l==='js')return 'R.foxLog("FoxLite init (preview only — real 3D runs in Codename)");';g.imports.add('foxlite.renderer.FoxRenderer');g.imports.add('foxlite.loaders.FoxLoaderUtil');return 'FoxRenderer.initLibs();\nFoxLoaderUtil.initPathClass(Paths);';});""")

repl_fox('fox_scene', r"""def('FoxLite','fox_scene','create FoxLite scene as %S',[T('S','foxScene')],'st',(f,l,g)=>{const s=g.spr(f.S,true);if(l==='js')return `${s} = R.foxSetup(${q(f.S)},'foxCam','#222222',0,1.5,6);`;g.imports.add('foxlite.FoxScene');return `${s} = new FoxScene(FlxG.width, FlxG.height);\n${s}.zoomFactor = 0;\n${s}.scrollFactor.set(0, 0);\nadd(${s});`;});""")

repl_fox('fox_cam', r"""def('FoxLite','fox_cam','add FPS camera to scene %S',[T('S','foxScene')],'st',(f,l,g)=>{const s=g.spr(f.S);if(l==='js')return `R.foxCam(${s},'foxCam','#222222');`;g.imports.add('foxlite.extras.FoxFPSCamera');return `var foxCam = new FoxFPSCamera();\nfoxCam.bgColor = 0xFF222222;\n${s}.foxCameras.push(foxCam);`;});""")

repl_fox('fox_cam_named', r"""def('FoxLite','fox_cam_named','add FPS camera as %C to scene %S (bg %COL)',[T('C','foxCam'),T('S','foxScene'),C('COL','#222222')],'st',(f,l,g)=>{const c=g.spr(f.C,true),s=g.spr(f.S);if(l==='js')return `${c} = R.foxCam(${s},${q(f.C)},${q(f.COL||'#222222')});`;g.imports.add('foxlite.extras.FoxFPSCamera');const col=(f.COL||'#222222').replace('#','0xFF');return `${c} = new FoxFPSCamera();\n${c}.bgColor = ${col};\n${s}.foxCameras.push(${c});`;});""")

repl_fox('fox_obj', r"""def('FoxLite','fox_obj','load OBJ %P into model %S',[T('P','models/mesh.obj'),T('S','model')],'st',(f,l,g)=>{const s=g.spr(f.S,true);if(l==='js')return `${s} = R.foxModel(${q(f.S)},${q(f.P)});`;g.imports.add('foxlite.FoxModel');return `${s} = new FoxModel();\n${s}.loadOBJ(${q(f.P)});`;});""")

repl_fox('fox_add', r"""def('FoxLite','fox_add','add model %M to scene %S',[T('M','model'),T('S','foxScene')],'st',(f,l,g)=>{const m=g.spr(f.M),s=g.spr(f.S);return l==='js'?`R.foxAdd(${s},${m});`:`${s}.add(${m});`;});""")

repl_fox('fox_pic', r"""def('FoxLite','fox_pic','2D picture %S from image %I pixel size %PX in scene %SCENE',[T('S','plane'),T('I','menus/menuBG'),V('PX',0.01),T('SCENE','foxScene')],'st',(f,l,g)=>{const s=g.spr(f.S,true),sc=g.spr(f.SCENE);if(l==='js')return `${s} = R.foxPic(${q(f.S)},${q(f.I)},${f.PX});\nR.foxAdd(${sc},${s});`;g.imports.add('foxlite.flixel.FoxFlxSprite');const base=g.spr(f.S+'_2d',true);return `${base} = new FunkinSprite().loadGraphic(Paths.image(${q(f.I)}));\n${s} = new FoxFlxSprite(${base}, null, ${f.PX});\n${sc}.add(${s});`;});""")

repl_fox('fox_pos', r"""def('FoxLite','fox_pos','set %S position x %X y %Y z %Z',[T('S','model'),V('X',0),V('Y',0),V('Z',0)],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='js'?`R.foxPos(${s},${f.X},${f.Y},${f.Z});`:`${s}.setPosition(${f.X}, ${f.Y}, ${f.Z});`;});""")

repl_fox('fox_destroy', r"""def('FoxLite','fox_destroy','destroy FoxLite scene %S',[T('S','foxScene')],'st',(f,l,g)=>{const s=g.spr(f.S);return l==='js'?`R.foxDestroy(${s});`:`if (${s} != null) ${s}.destroy();`;});""")

p.write_text(t)
if t.count('{') != t.count('}'):
    raise SystemExit('blocks brace mismatch')
print('blocks ok', t.count("def('FoxLite'"))

# --- 2) Add R.fox* methods in pickers.js api() ---
pp = Path('js/pickers.js')
pt = pp.read_text()
if 'foxSetup:' in pt or 'foxSetup(' in pt:
    print('pickers already has fox')
else:
    # Insert before closing of R={ ... } - find a stable anchor near end of R object
    # Look for elapsed:0, which is early - better find stop of R definition
    # Use: after jiggle or pop method
    anchor = "pop(o,v){if(!o)return;const b=o._s;o._s=b+v;R.tween(o,'_s',b,.3,'quadOut');},"
    if anchor not in pt:
        raise SystemExit('anchor missing in pickers')
    FOX_API = r'''
    /* FoxLite preview stand-in (not real 3D — use Codename for that) */
    foxLog(m){log('[FoxLite] '+m);},
    foxSetup(name,camName,col,x,y,z){
      log('[FoxLite] Preview stand-in — real 3D only in Codename Engine');
      const scene=obj('rect',40,40,1200,640,{fill:col||'#1a1a2e',label:'',fox:true,foxName:name||'scene',cam:{x:+x||0,y:+y||1.5,z:+z||6},models:[]});
      scene.hud=true;scene.scroll=0;scene._w=1200;scene._h=640;
      layer.objs.push(scene);
      scene.cam={x:+x||0,y:+y||1.5,z:+z||6,name:camName||'foxCam'};
      return scene;
    },
    foxSetupFull(name,camName){
      const s=R.foxSetup(name,camName,'#1a1a2e',0,1.5,6);
      s.full=true;s.sky=true;s.light=true;
      log('[FoxLite] Full setup (lights + sky) — preview only');
      return s;
    },
    foxCam(scene,name,col){
      if(scene&&scene.fox){scene.cam=scene.cam||{x:0,y:1.5,z:6};scene.cam.name=name||'foxCam';if(col)scene.fill=col;}
      return scene&&scene.cam;
    },
    foxModel(name,path){
      log('[FoxLite] Model "'+(path||name)+'" (box in preview)');
      return {kind:'foxModel',name:name||'model',path:path||'',x:0,y:0,z:0,color:'#ff7a18'};
    },
    foxPic(name,image,px){
      log('[FoxLite] 2D picture "'+image+'" as plane');
      return {kind:'foxPic',name:name||'plane',image:image||'',x:0,y:0,z:0,color:'#7a5cff',px:px};
    },
    foxAdd(scene,model){
      if(scene&&scene.fox&&model){scene.models=scene.models||[];scene.models.push(model);}
    },
    foxPos(m,x,y,z){if(m){m.x=+x;m.y=+y;m.z=+z;}},
    foxDestroy(scene){
      if(!scene)return;
      layer.objs=layer.objs.filter(o=>o!==scene);
      log('[FoxLite] scene destroyed');
    },
'''
    pt = pt.replace(anchor, anchor + '\n' + FOX_API, 1)
    pp.write_text(pt)
    print('pickers api patched')

# --- 3) Draw fox scene in draw() in preview.js ---
pr = Path('js/preview.js')
pt2 = pr.read_text()
if 'o.fox' in pt2:
    print('draw already')
else:
    # In draw(), after fillRect for generic rect, special-case o.fox
    old = """  } else {
    cx.fillStyle=o.color||o.fill||'#4b447f';cx.fillRect(0,0,w,h);
    if(o.label){cx.strokeStyle='#fff';cx.setLineDash([10,8]);cx.strokeRect(0,0,w,h);cx.fillStyle='#fff';cx.font='24px sans-serif';cx.fillText(o.label,10,30);}
  }"""
    new = r'''  } else if(o.fox){
    /* FoxLite viewport stand-in */
    cx.fillStyle=o.fill||'#1a1a2e';cx.fillRect(0,0,w,h);
    /* floor grid */
    cx.strokeStyle='rgba(255,122,24,0.25)';cx.lineWidth=1;
    const horizon=h*0.55;
    for(let i=0;i<=12;i++){
      const t=i/12, y=horizon+(h-horizon)*t*t;
      cx.beginPath();cx.moveTo(0,y);cx.lineTo(w,y);cx.stroke();
      const x=w/2+(i-6)*(40+t*80);
      cx.beginPath();cx.moveTo(w/2,horizon);cx.lineTo(x,h);cx.stroke();
    }
    if(o.sky){const g=cx.createLinearGradient(0,0,0,horizon);g.addColorStop(0,'#3a4a6a');g.addColorStop(1,'#1a1a2e');cx.fillStyle=g;cx.fillRect(0,0,w,horizon);}
    /* models as boxes in perspective */
    const models=o.models||[];
    for(const m of models){
      const depth=Math.max(0.15, 1/(1+(m.z||0)*0.15));
      const cx3=w/2+(m.x||0)*80*depth, cy3=horizon-(m.y||0)*60*depth-30*depth;
      const sz=Math.max(20, 90*depth);
      cx.fillStyle=m.color||'#ff7a18';cx.globalAlpha=0.9;
      cx.fillRect(cx3-sz/2,cy3-sz/2,sz,sz);
      cx.strokeStyle='#fff';cx.lineWidth=2;cx.strokeRect(cx3-sz/2,cy3-sz/2,sz,sz);
      cx.fillStyle='#fff';cx.font='14px sans-serif';cx.fillText(m.name||m.path||'model',cx3-sz/2,cy3-sz/2-6);
      cx.globalAlpha=1;
    }
    cx.fillStyle='rgba(255,122,24,0.9)';cx.font='bold 22px sans-serif';
    cx.fillText('FoxLite preview (not real 3D)',16,32);
    cx.font='14px sans-serif';cx.fillStyle='#c8c0ff';
    const cam=o.cam||{};
    cx.fillText(`camera ${cam.name||'foxCam'}  x=${(cam.x||0).toFixed?.(1)??cam.x} y=${(cam.y||0).toFixed?.(1)??cam.y} z=${(cam.z||0).toFixed?.(1)??cam.z}`,16,54);
    if(o.light)cx.fillText('directional light on',16,74);
    if(o.sky)cx.fillText('panorama sky on',16,o.light?94:74);
    cx.fillText('Export mod and open in Codename Engine for real FoxLite 3D',16,h-20);
    cx.strokeStyle='#ff7a18';cx.lineWidth=3;cx.strokeRect(2,2,w-4,h-4);
  } else {
    cx.fillStyle=o.color||o.fill||'#4b447f';cx.fillRect(0,0,w,h);
    if(o.label){cx.strokeStyle='#fff';cx.setLineDash([10,8]);cx.strokeRect(0,0,w,h);cx.fillStyle='#fff';cx.font='24px sans-serif';cx.fillText(o.label,10,30);}
  }'''
    if old not in pt2:
        raise SystemExit('draw() branch not found')
    pr.write_text(pt2.replace(old, new, 1))
    print('draw patched')

# cache bust
ip = Path('index.html')
if ip.exists():
    ip.write_text(re.sub(r'\?v=\d+', '?v=28', ip.read_text()))
print('DONE')
