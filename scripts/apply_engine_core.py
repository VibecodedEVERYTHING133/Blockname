#!/usr/bin/env python3
from pathlib import Path

def patch(path, old, new, label):
    p = Path(path)
    t = p.read_text()
    if old not in t:
        if new[:40] in t:
            print(label, 'already')
            return
        print(label, 'MISSING')
        raise SystemExit('missing '+label)
    p.write_text(t.replace(old, new, 1))
    print(label, 'ok')

patch('js/generate.js',
  "const head=hx?[`// ${st.name}.hx  (made with Blockname)`,",
  "const eng=(typeof engineVer==='function'?engineVer():'1.0.1');const head=hx?[`// ${st.name}.hx  (made with Blockname · Codename ${eng})`,",
  'generate')

patch('js/stages.js',
  "return {name,zoom:Math.min(5,Math.max(.1,numOr(s?.zoom,.9))),camX:numOr(s?.camX,null),camY:numOr(s?.camY,null),extra:extraAttrs(s?.extra),items:(Array.isArray(s?.items)?s.items:[]).slice(0,200).map(cleanItem).filter(Boolean)};",
  "return {name,zoom:Math.min(5,Math.max(.1,numOr(s?.zoom,.9))),camX:numOr(s?.camX,null),camY:numOr(s?.camY,null),extra:extraAttrs(s?.extra),script:String(s?.script||''),items:(Array.isArray(s?.items)?s.items:[]).slice(0,200).map(cleanItem).filter(Boolean)};",
  'stages valid')

patch('js/stages.js',
  "$('stZoom').value=s.zoom;$('stCamX').value=s.camX??'';$('stCamY').value=s.camY??'';",
  "$('stZoom').value=s.zoom;$('stCamX').value=s.camX??'';$('stCamY').value=s.camY??'';if($('stHx'))$('stHx').value=s.script||'';",
  'stages draw')

st = Path('js/stages.js').read_text()
if 'stDownHx' not in st:
    Path('js/stages.js').write_text(st + """
/* stage script (.hx) */
$('stHx')?.addEventListener('change',e=>{const s=stNow();if(!s)return;s.script=e.target.value;store();});
$('stHx')?.addEventListener('input',e=>{const s=stNow();if(!s)return;s.script=e.target.value;});
$('stDownHx')?.addEventListener('click',()=>{
  const s=stNow();if(!s)return;
  const code=(s.script||'').trim()||('// '+s.name+'.hx\\nfunction create() {\\n}\\n');
  download(s.name+'.hx', new Blob([code],{type:'text/plain'}));
});
""")
    print('stages handlers ok')

old_ch = """    return {name,sprite:fileBase(c?.sprite),icon:cleanName(c?.icon)||'face',color:hexOr(c?.color,'#a1a1a1'),scale:Math.min(20,Math.max(.05,numOr(c?.scale,1))),flip:!!c?.flip,player:!!c?.player,
      x:numOr(c?.x,0),y:numOr(c?.y,0),camx:numOr(c?.camx,0),camy:numOr(c?.camy,0),hold:numOr(c?.hold,4),extra:extraAttrs(c?.extra),inner:String(c?.inner||''),
      anims:(Array.isArray(c?.anims)?c.anims:[]).slice(0,100).map(a=>({name:String(a?.name||'idle').slice(0,60),anim:String(a?.anim||''),x:numOr(a?.x,0),y:numOr(a?.y,0),fps:numOr(a?.fps,24),loop:!!a?.loop,indices:String(a?.indices||'').replace(/[^0-9.,-]/g,''),extra:extraAttrs(a?.extra)}))};"""
new_ch = """    return {name,sprite:fileBase(c?.sprite),icon:cleanName(c?.icon)||'face',color:hexOr(c?.color,'#a1a1a1'),scale:Math.min(20,Math.max(.05,numOr(c?.scale,1))),flip:!!c?.flip,player:!!c?.player,
      x:numOr(c?.x,0),y:numOr(c?.y,0),camx:numOr(c?.camx,0),camy:numOr(c?.camy,0),hold:numOr(c?.hold,4),extra:extraAttrs(c?.extra),inner:String(c?.inner||''),script:String(c?.script||''),
      anims:(Array.isArray(c?.anims)?c.anims:[]).slice(0,100).map(a=>({name:String(a?.name||'idle').slice(0,60),anim:String(a?.anim||''),x:numOr(a?.x,0),y:numOr(a?.y,0),fps:numOr(a?.fps,24),loop:!!a?.loop,indices:String(a?.indices||'').replace(/[^0-9.,-]/g,''),extra:extraAttrs(a?.extra)}))};"""
patch('js/characters.js', old_ch, new_ch, 'chars valid')

t = Path('js/characters.js').read_text()
if 'ceDownHx' not in t:
    old = "for(const k of ['color','scale','x','y','camx','camy','hold'])$('ce_'+k).value=c[k];"
    if old in t and "ceHx" not in t[t.find(old):t.find(old)+120]:
        t = t.replace(old, old+"\nif($('ceHx'))$('ceHx').value=c.script||'';", 1)
    t += """
/* character script (.hx) */
$('ceHx')?.addEventListener('change',e=>{const c=ceNow();if(!c)return;c.script=e.target.value;store();});
$('ceHx')?.addEventListener('input',e=>{const c=ceNow();if(!c)return;c.script=e.target.value;});
$('ceDownHx')?.addEventListener('click',()=>{
  const c=ceNow();if(!c)return;
  const code=(c.script||'').trim()||('// '+c.name+'.hx\\nfunction create() {\\n}\\n');
  download(c.name+'.hx', new Blob([code],{type:'text/plain'}));
});
"""
    Path('js/characters.js').write_text(t)
    print('chars handlers ok')

print('DONE')
