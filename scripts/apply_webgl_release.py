#!/usr/bin/env python3
from pathlib import Path
import base64, zipfile, io
root = Path('scripts/webgl_release')
b = ''.join((root / f'part{i}.b64').read_text().strip() for i in range(3))
data = base64.b64decode(b)
with zipfile.ZipFile(io.BytesIO(data)) as z:
    for name in z.namelist():
        target = Path(name)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(z.read(name))
        print('wrote', name, target.stat().st_size)
print('DONE')
