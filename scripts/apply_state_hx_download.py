#!/usr/bin/env python3
from pathlib import Path
import re

p = Path('index.html')
t = p.read_text()
if 'id="bStateHx"' not in t:
    old = '<button id="bDel">Delete</button>'
    new = '<button id="bDel">Delete</button>\n  <button id="bStateHx" title="Download the Haxe script for this state">Download .hx</button>'
    if old not in t:
        raise SystemExit('bDel missing')
    t = t.replace(old, new, 1)
    print('toolbar')
else:
    print('toolbar already')
t = re.sub(r'\?v=\d+', '?v=23', t)
p.write_text(t)

pj = Path('js/project.js')
t = pj.read_text()
if 'function downloadStateHx' not in t:
    old = "$('bHx').onclick=()=>download(fileName(project.states[cur])+'.hx',new Blob([$('code').textContent]));"
    new = """function downloadStateHx(){
  snapshot();
  const s=project.states[cur];
  const out=generate(ws,{...s,name:fileName(s)},'hx');
  download(fileName(s)+'.hx',new Blob([out.code],{type:'text/plain'}));
}
$('bHx').onclick=downloadStateHx;
if($('bStateHx'))$('bStateHx').onclick=downloadStateHx;"""
    if old not in t:
        raise SystemExit('bHx handler missing: ' + repr(t[t.find('bHx'):t.find('bHx')+120] if 'bHx' in t else 'none'))
    t = t.replace(old, new, 1)
    print('handler')
else:
    print('handler already')

old_copy = "$('bCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('code').textContent);$('bCopy').textContent='Copied';}catch(e){$('bCopy').textContent='Select the code to copy';}setTimeout(()=>$('bCopy').textContent='Copy code',1500);};"
new_copy = "$('bCopy').onclick=async()=>{try{snapshot();const s=project.states[cur];const out=generate(ws,{...s,name:fileName(s)},'hx');await navigator.clipboard.writeText(out.code);$('bCopy').textContent='Copied';}catch(e){$('bCopy').textContent='Select the code to copy';}setTimeout(()=>$('bCopy').textContent='Copy code',1500);};"
if old_copy in t:
    t = t.replace(old_copy, new_copy, 1)
    print('copy')
pj.write_text(t)
print('DONE')
