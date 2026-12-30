#!/usr/bin/env python3
from pathlib import Path
import base64
root = Path('scripts/webgl_b64')
def join(prefix):
    files = sorted(root.glob(prefix + '*'))
    if not files:
        # single file
        p = root / (prefix.rstrip('_') + '.txt')
        if p.exists():
            return p.read_text().strip()
        raise SystemExit('missing ' + prefix)
    return ''.join(f.read_text().strip() for f in files)
# preview is single
p = (root / 'preview.txt').read_text().strip()
Path('js/preview.js').write_bytes(base64.b64decode(p))
print('preview', Path('js/preview.js').stat().st_size)
pick = ''.join((root / f'pickers_{i}.txt').read_text().strip() for i in range(4))
Path('js/pickers.js').write_bytes(base64.b64decode(pick))
print('pickers', Path('js/pickers.js').stat().st_size)
idx = ''.join((root / f'index_{i}.txt').read_text().strip() for i in range(3))
Path('index.html').write_bytes(base64.b64decode(idx))
print('index', Path('index.html').stat().st_size)
print('DONE')
