"""Remove kicker/eyebrow spans above headings (impeccable: kicker-above-heading).

Removes:
  A. <Reveal> blocks whose sole child is an eyebrow span
  B. standalone eyebrow span elements (single- or multi-line)
Keeps Footer's eyebrow-styled h3 column headings (real headings, not kickers).
"""
import re
from pathlib import Path

ROOT = Path('/home/z/my-project/src')
FILES = [p for p in (ROOT / 'components').rglob('*.tsx') if p.name != 'Footer.tsx']
FILES += [p for p in (ROOT / 'app').rglob('*.tsx')]

span_re = re.compile(
    r'[ \t]*<span className="eyebrow"[^>]*>.*?</span>[ \t]*\n',
    re.DOTALL,
)
reveal_re = re.compile(
    r'[ \t]*<Reveal[^>]*>\n[ \t]*<span className="eyebrow"[^>]*>.*?</span>\n[ \t]*</Reveal>[ \t]*\n',
    re.DOTALL,
)

total = 0
for f in FILES:
    src = f.read_text()
    before = src
    src, n_a = reveal_re.subn('', src)
    src, n_b = span_re.subn('', src)
    if src != before:
        f.write_text(src)
        total += n_a + n_b
        print(f'{f.relative_to(ROOT)}: -{n_a} reveal-wrapped, -{n_b} spans')
print('total removed:', total)
