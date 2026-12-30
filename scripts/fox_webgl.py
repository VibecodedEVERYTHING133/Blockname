#!/usr/bin/env python3
"""Make FoxLite preview fully 3D via Three.js WebGL."""
from pathlib import Path
import re

# --- index.html: Three.js + loaders ---
ip = Path('index.html')
it = ip.read_text()
if 'three.min.js' not in it and 'three.js' not in it:
    tag = '''<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/three@0.134.0/examples/js/loaders/OBJLoader.js"></script>
<script src="https://cdn.jsdelivr.net/npm/three@0.134.0/examples/js/loaders/GLTFLoader.js"></script>
'''
    # insert before first js/ script
    m = re.search(r'<script src="js/', it)
    if not m:
        raise SystemExit('script js insert point missing')
    it = it[:m.start()] + tag + it[m.start():]
    print('three scripts')
it = re.sub(r'\?v=\d+', '?v=31', it)
ip.write_text(it)

# --- pickers.js: real THREE fox API ---
pp = Path('js/pickers.js')
pt = pp.read_text()

OLD_START = "    /* FoxLite preview stand-in (not real 3D \u2014 use Codename for that) */"
# try ascii dash variants
if 'FoxLite preview stand-in' not in pt:
    raise SystemExit('fox stand-in block missing in pickers')

# Replace from foxLog through foxDestroy inclusive
m = re.search(
    r"    /\* FoxLite preview stand-in[^*]*\*/\n    foxLog\(m\)\{log\('\[FoxLite\] '\+m\);\},\n",
    pt,
)
if not m:
    # looser
    m = re.search(r"    foxLog\(m\)\{log\('\[FoxLite\] '\+m\);\},\n", pt)
    if not m:
        raise SystemExit('foxLog not found')
    start = m.start()
else:
    start = m.start()

end_m = re.search(r"    foxDestroy\(scene\)\{[\s\S]*?log\('\[FoxLite\] scene destroyed'\);\n    \},\n", pt[start:])
if not end_m:
    raise SystemExit('foxDestroy end not found')
end = start + end_m.end()

NEW_FOX = r'''    /* FoxLite — real WebGL preview via Three.js */
    foxLog(m){log('[FoxLite] '+m);},
    _foxGL:null,
    _foxEnsure(w,h){
      if(typeof THREE==='undefined'){this.foxLog('Three.js not loaded');return null;}
      if(!this._foxGL){
        const ren=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
        ren.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
        ren.setClearColor(0x000000,0);
        this._foxGL={renderer:ren};
      }
      this._foxGL.renderer.setSize(w,h,false);
      return this._foxGL;
    },
    _foxUrl(path){
      if(!path)return null;
      try{
        if(typeof assets!=='undefined'&&assets.has(path))return URL.createObjectURL(assets.get(path));
        if(typeof game!=='undefined'&&game.has(path))return URL.createObjectURL(game.get(path));
        if(typeof media!=='undefined'&&media.has(path)){const v=media.get(path);return typeof v==='string'?v:null;}
      }catch(e){}
      return null;
    },
    _foxLoadModel(meshObj,path){
      if(!path||typeof THREE==='undefined')return;
      const url=this._foxUrl(path);
      const apply=(root)=>{
        while(meshObj.children.length)meshObj.remove(meshObj.children[0]);
        meshObj.add(root);
        const box=new THREE.Box3().setFromObject(root);
        const size=box.getSize(new THREE.Vector3());
        const max=Math.max(size.x,size.y,size.z)||1;
        const s=2/max;
        root.scale.setScalar(s);
        box.setFromObject(root);
        const c=box.getCenter(new THREE.Vector3());
        root.position.sub(c);
        meshObj.userData.loaded=true;
      };
      const fallback=()=>{
        const g=new THREE.BoxGeometry(1,1,1);
        const mat=new THREE.MeshStandardMaterial({color:0xff7a18,metalness:0.2,roughness:0.6});
        meshObj.add(new THREE.Mesh(g,mat));
      };
      if(!url){fallback();this.foxLog('No asset for '+path+' (box placeholder)');return;}
      const low=path.toLowerCase();
      try{
        if(low.endsWith('.obj')&&THREE.OBJLoader){
          new THREE.OBJLoader().load(url,obj=>{
            obj.traverse(c=>{if(c.isMesh){c.material=c.material||new THREE.MeshStandardMaterial({color:0xcccccc});}});
            apply(obj);
          },undefined,()=>{fallback();this.foxLog('OBJ load failed: '+path);});
        }else if((low.endsWith('.gltf')||low.endsWith('.glb'))&&THREE.GLTFLoader){
          new THREE.GLTFLoader().load(url,gltf=>{
            apply(gltf.scene||gltf.scenes[0]);
            meshObj.userData.gltf=gltf;
          },undefined,()=>{fallback();this.foxLog('GLTF load failed: '+path);});
        }else{fallback();}
      }catch(e){fallback();this.foxLog('Load error: '+e.message);}
    },
    foxSetup(name,camName,col,x,y,z){
      if(typeof THREE==='undefined'){
        this.foxLog('Three.js missing — add CDN scripts');
        const scene=obj('rect',40,40,1200,640,{fill:col||'#1a1a2e',label:'3D',fox:true,foxName:name||'scene',models:[]});
        scene.hud=true;scene.scroll=0;scene._w=1200;scene._h=640;
        layer.objs.push(scene);return scene;
      }
      const scene=obj('rect',40,40,1200,640,{fill:col||'#1a1a2e',label:'',fox:true,foxName:name||'scene',models:[]});
      scene.hud=true;scene.scroll=0;scene._w=1200;scene._h=640;
      const tScene=new THREE.Scene();
      const bg=new THREE.Color(col||'#1a1a2e');
      tScene.background=bg;
      const camera=new THREE.PerspectiveCamera(60,1200/640,0.05,500);
      camera.position.set(+x||0,+y||1.5,+z||6);
      camera.lookAt(0,0,0);
      const hemi=new THREE.HemisphereLight(0xffffff,0x444466,0.85);
      tScene.add(hemi);
      const dir=new THREE.DirectionalLight(0xffffff,0.9);
      dir.position.set(5,8,3);tScene.add(dir);
      const grid=new THREE.GridHelper(20,20,0xff7a18,0x333344);
      tScene.add(grid);
      scene.three={scene:tScene,camera,grid,lights:true};
      scene.cam={x:+x||0,y:+y||1.5,z:+z||6,name:camName||'cam',yaw:0,pitch:0};
      layer.objs.push(scene);
      this.foxLog('WebGL scene ready');
      return scene;
    },
    foxSetupFull(name,camName){
      const s=this.foxSetup(name,camName,'#1a1a2e',0,1.5,6);
      if(s&&s.three){
        s.three.scene.background=new THREE.Color('#87a0c0');
        const amb=new THREE.AmbientLight(0x606080,0.5);
        s.three.scene.add(amb);
      }
      return s;
    },
    foxCam(scene,name,col){
      if(scene&&scene.three){
        scene.cam=scene.cam||{x:0,y:1.5,z:6,name:name||'cam'};
        scene.cam.name=name||'cam';
        if(col){scene.fill=col;scene.three.scene.background=new THREE.Color(col);}
      }
      return scene&&scene.cam;
    },
    foxModel(name,path){
      if(typeof THREE==='undefined')return {kind:'foxModel',name,path,x:0,y:0,z:0,color:'#ff7a18'};
      const group=new THREE.Group();
      group.name=name||'model';
      group.userData={kind:'foxModel',name:name||'model',path:path||''};
      this._foxLoadModel(group,path);
      return group;
    },
    foxPic(name,image,px){
      if(typeof THREE==='undefined')return {kind:'foxPic',name,image,x:0,y:0,z:0,color:'#7a5cff',px};
      const group=new THREE.Group();
      group.name=name||'plane';
      const url=this._foxUrl(image.endsWith('.png')?image:('images/'+image.replace(/^images\//,'')))||this._foxUrl(image);
      const w=2,h=2;
      const geo=new THREE.PlaneGeometry(w,h);
      let mat=new THREE.MeshBasicMaterial({color:0x7a5cff,side:THREE.DoubleSide});
      const mesh=new THREE.Mesh(geo,mat);
      group.add(mesh);
      if(url){
        new THREE.TextureLoader().load(url,tex=>{
          tex.colorSpace=THREE.SRGBColorSpace||tex.encoding;
          mesh.material=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,transparent:true});
        });
      }
      group.userData={kind:'foxPic',name:name||'plane',image,px};
      return group;
    },
    foxAdd(scene,model){
      if(!scene||!model)return;
      if(scene.three&&model.isObject3D){
        scene.three.scene.add(model);
        scene.models=scene.models||[];scene.models.push(model);
      }else if(scene.fox){
        scene.models=scene.models||[];scene.models.push(model);
      }
    },
    foxPos(m,x,y,z){
      if(!m)return;
      if(m.isObject3D)m.position.set(+x||0,+y||0,+z||0);
      else{m.x=+x;m.y=+y;m.z=+z;}
    },
    foxDestroy(scene){
      if(!scene)return;
      if(scene.three){
        scene.three.scene.traverse(o=>{
          if(o.geometry)o.geometry.dispose?.();
          if(o.material){
            if(Array.isArray(o.material))o.material.forEach(m=>m.dispose?.());
            else o.material.dispose?.();
          }
        });
        scene.three=null;
      }
      layer.objs=layer.objs.filter(o=>o!==scene);
      this.foxLog('scene destroyed');
    },
'''

pt = pt[:start] + NEW_FOX + pt[end:]
pp.write_text(pt)
print('pickers fox API replaced')

# --- preview.js: draw fox with WebGL ---
pr = Path('js/preview.js')
prt = pr.read_text()

old_draw = None
# replace the o.fox branch
pat = re.compile(
    r"  \} else if\(o\.fox\)\{[\s\S]*?cx\.globalAlpha=1;\n  \} else",
    re.M,
)
# find the block more carefully
i = prt.find('} else if(o.fox){')
if i < 0:
    raise SystemExit('o.fox draw missing')
# find matching end: next "} else if" or "} else {" at same level after fox block
j = prt.find('cx.globalAlpha=1;', i)
if j < 0:
    # search for end of fox block - look for "  } else" after models loop
    j = prt.find('} else {', i)
    # might be wrong
# Read until we hit "  } else if(o.kind" or similar after fox
k = i
depth = 0
started = False
end = None
for idx in range(i, min(i+2500, len(prt))):
    ch = prt[idx]
    if ch == '{':
        depth += 1
        started = True
    elif ch == '}':
        depth -= 1
        if started and depth == 0:
            end = idx + 1
            break
if end is None:
    raise SystemExit('could not find end of o.fox block')

NEW_DRAW = '''} else if(o.fox){
    const W=Math.max(2,Math.round(w)),H=Math.max(2,Math.round(h));
    if(o.three&&typeof THREE!=='undefined'&&R._foxEnsure){
      const gl=R._foxEnsure(W,H);
      if(gl){
        const cam=o.three.camera;
        if(o.cam){
          const yaw=o.cam.yaw||0,pitch=o.cam.pitch||0;
          const dist=Math.hypot(o.cam.x||0,o.cam.z||6)||6;
          /* orbit from stored eye if no yaw */
          if(o.cam.yaw!=null||o.cam.pitch!=null){
            cam.position.x=Math.sin(yaw)*Math.cos(pitch)*dist;
            cam.position.y=(o.cam.y||1.5)+Math.sin(pitch)*dist*0.3;
            cam.position.z=Math.cos(yaw)*Math.cos(pitch)*dist;
          }else{
            cam.position.set(o.cam.x||0,o.cam.y||1.5,o.cam.z||6);
          }
          cam.lookAt(0,0.5,0);
          cam.aspect=W/H;cam.updateProjectionMatrix();
        }
        gl.renderer.setSize(W,H,false);
        gl.renderer.render(o.three.scene,cam);
        cx.drawImage(gl.renderer.domElement,0,0,W,H);
      }else{
        cx.fillStyle=o.fill||'#1a1a2e';cx.fillRect(0,0,w,h);
        cx.fillStyle='#ff7a18';cx.font='16px sans-serif';cx.fillText('WebGL unavailable',12,28);
      }
    }else{
      cx.fillStyle=o.fill||'#1a1a2e';cx.fillRect(0,0,w,h);
      cx.fillStyle='#888';cx.font='14px sans-serif';cx.fillText('FoxLite 3D (Three.js loading…)',12,28);
    }
  }'''

# The original starts with "} else if(o.fox){" — we need to replace from "} else if(o.fox){" through the closing "}" of that branch only, not including next branch.
# Our end is the closing brace of the if(o.fox) block. Replace [i:end]
# But i points to "} else if" — the first char is } of previous branch. Keep structure.
# Actually i = prt.find('} else if(o.fox){') — include full branch.

prt = prt[:i] + NEW_DRAW + prt[end:]
pr.write_text(prt)
print('preview draw replaced')
print('brace preview', prt.count('{')-prt.count('}'))
print('brace pickers', Path('js/pickers.js').read_text().count('{')-Path('js/pickers.js').read_text().count('}'))
print('DONE')
