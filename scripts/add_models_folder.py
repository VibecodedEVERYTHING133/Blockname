#!/usr/bin/env python3
from pathlib import Path
import re

# index.html — option + accept
ip = Path('index.html')
t = ip.read_text()
if 'value="models"' not in t:
    old = '<option value="data/stages">data/stages/</option></select>'
    new = '<option value="data/stages">data/stages/</option><option value="models">models/ (3D)</option></select>'
    if old not in t:
        raise SystemExit('aKind options missing')
    t = t.replace(old, new, 1)
    print('option')
else:
    print('option already')

old_acc = 'accept=".png,.xml,.json,.ogg,.ini,.mp4,.webm,.mkv,.mov"'
new_acc = 'accept=".png,.xml,.json,.ogg,.ini,.mp4,.webm,.mkv,.mov,.obj,.mtl,.gltf,.glb,.bin"'
if old_acc in t:
    t = t.replace(old_acc, new_acc, 1)
    print('accept')
elif '.obj' in t and 'aFile' in t:
    print('accept already')
else:
    # looser
    t2, n = re.subn(
        r'(id="aFile"[^>]*accept=")[^"]+(")',
        r'\1.png,.xml,.json,.ogg,.ini,.mp4,.webm,.mkv,.mov,.obj,.mtl,.gltf,.glb,.bin\2',
        t,
        count=1,
    )
    if n:
        t = t2
        print('accept regex')
    else:
        print('WARN accept not updated')

# help blurb near assets
if 'models/' not in t or 'OBJ' not in t:
    old_help = 'Add your own images (.png, plus .xml for animations), audio (.ogg) and video (.mp4 or .webm).'
    new_help = 'Add your own images (.png, plus .xml for animations), audio (.ogg), video (.mp4 or .webm), and 3D models (.obj, .gltf, .glb) under <code>models/</code>.'
    if old_help in t:
        t = t.replace(old_help, new_help, 1)
        print('help')

t = re.sub(r'\?v=\d+', '?v=29', t)
ip.write_text(t)

# project.js OWN regex — allow models in save/open project zip
pj = Path('js/project.js')
pt = pj.read_text()
old_own = r"const OWN=/^(images|sounds|music|videos|data|songs)\/(?!.*\.\.)[^\\]+\.(png|xml|json|ogg|ini|mp4|webm|mkv|mov)$/;"
# actual source may differ slightly
if 'models' in pt and 'obj' in pt and 'OWN' in pt:
    print('OWN already has models')
else:
    m = re.search(r'const OWN=/\^\([^)]+\)[^;]+;', pt)
    if not m:
        raise SystemExit('OWN not found')
    new_own = "const OWN=/^(images|sounds|music|videos|data|songs|models)\/(?!.*\.\.)[^\\\\]+\\.(png|xml|json|ogg|ini|mp4|webm|mkv|mov|obj|mtl|gltf|glb|bin)$/;"
    # careful with escaping in the file - match original style
    # Original: const OWN=/^(images|sounds|music|videos|data|songs)\/(?!.*\.\.)[^\\]+\.(png|xml|json|ogg|ini|mp4|webm|mkv|mov)$/;
    new_own = "const OWN=/^(images|sounds|music|videos|data|songs|models)\/(?!.*\\.\\.)[^\\\\]+\\.(png|xml|json|ogg|ini|mp4|webm|mkv|mov|obj|mtl|gltf|glb|bin)$/;"
    # Write like the source file encoding: in JS source, \\ is one backslash in the regex char class
    # From earlier: const OWN=/^(images|sounds|music|videos|data|songs)\/(?!.*\.\.)[^\\]+\.(png|xml|json|ogg|ini|mp4|webm|mkv|mov)$/;
    new_own = "const OWN=/^(images|sounds|music|videos|data|songs|models)/(?!.*\\.\\.)[^\\\\]+\\.(png|xml|json|ogg|ini|mp4|webb|mkv|mov|obj|mtl|gltf|glb|bin)$/;"

# Fix properly by reading the actual line
for line in pt.splitlines():
    if line.startswith('const OWN='):
        print('OLD:', line)
        # Build identical structure with models + extensions
        # JS source: const OWN=/^(images|sounds|music|videos|data|songs)\/(?!.*\.\.)[^\]+\.(png|...)$/;
        # In the file bytes: \\ for one \ in character class
        fixed = "const OWN=/^(images|sounds|music|videos|data|songs|models)\\/(?!.*\\.\\.)[^\\\\]+\\.(png|xml|json|ogg|ini|mp4|webm|mkv|mov|obj|mtl|gltf|glb|bin)$/;"
        # The read line has actual backslashes - replicate from the old line pattern
        fixed = line
        if '|models)' not in fixed:
            fixed = fixed.replace('(images|sounds|music|videos|data|songs)', '(images|sounds|music|videos|data|songs|models)')
        if 'obj' not in fixed:
            fixed = fixed.replace('mkv|mov)', 'mkv|mov|obj|mtl|gltf|glb|bin)')
        print('NEW:', fixed)
        pt = pt.replace(line, fixed, 1)
        break
else:
    raise SystemExit('OWN line not found')

pj.write_text(pt)
print('OWN updated')

# assets.js - allow model extensions in name sanitizer already uses general pattern
# Update listAssets labels if needed - skip
print('DONE')
