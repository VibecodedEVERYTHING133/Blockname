#!/usr/bin/env python3
from pathlib import Path
import base64
root = Path('scripts/webgl_out')
def load(prefix):
    i = 0
    parts = []
    while (root / f'{prefix}_{i}.b64').exists():
        parts.append((root / f'{prefix}_{i}.b64').read_text().strip())
        i += 1
    if not parts:
        raise SystemExit('missing ' + prefix)
    return base64.b64decode(''.join(parts))
Path('js').mkdir(exist_ok=True)
Path('js/pickers.js').write_bytes(load('pickers'))
print('pickers', Path('js/pickers.js').stat().st_size)
Path('js/preview.js').write_bytes(load('preview'))
print('preview', Path('js/preview.js').stat().st_size)
Path('index.html').write_bytes(load('index'))
print('index', Path('index.html').stat().st_size)
print('DONE')
