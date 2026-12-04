"""Retheme: rename warm-editorial tokens to Mist & Pine palette across src.

Word-boundary renames (tokens appear only in class names/gradients):
  sand->mist, terracotta->pine, rust->fir, violet->brass, plum->bronze,
  lilac->celadon, amberglow->brass
globals.css is handled separately with Edit (structure matters there).
"""
import re
from pathlib import Path

ROOT = Path('/home/z/my-project/src')
MAP = [
    (r'\bterracotta\b', 'pine'),
    (r'\bamberglow\b', 'brass'),
    (r'\bviolet\b', 'brass'),
    (r'\brust\b', 'fir'),
    (r'\bplum\b', 'bronze'),
    (r'\blilac\b', 'celadon'),
    (r'\bsand\b', 'mist'),
]

count = 0
files = list(ROOT.rglob('*.tsx')) + list(ROOT.rglob('*.ts'))
for f in files:
    src = f.read_text()
    out = src
    for pat, rep in MAP:
        out = re.sub(pat, rep, out)
    if out != src:
        f.write_text(out)
        n = sum(len(re.findall(p, src)) for p, _ in MAP)
        count += n
        print(f'{f.relative_to(ROOT)}: ~{n}')
print('total renames:', count)
