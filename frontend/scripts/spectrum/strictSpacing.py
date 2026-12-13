"""Puts every margin, padding, gap and offset on Adobe Spectrum's spacing scale: raw px/rem/em become the nearest
--spectrum-spacing-* step (ties go to the smaller step) and BACK-Y's --space-N aliases become the Spectrum token they
stood for. Run from frontend/: python scripts/spectrum/strictSpacing.py"""
import io, os, re, sys

STEPS = {1: 25, 2: 50, 4: 75, 6: 85, 8: 100, 12: 200, 16: 300, 20: 350, 24: 400, 32: 500, 40: 600, 48: 700, 64: 800, 80: 900, 96: 1000}
ALIAS = {}
for name, tok in re.findall(r'--space-(\w+):\s*var\(--spectrum-spacing-(\d+)\)', io.open('src/styles/tokens.css', encoding='utf-8').read()):
    ALIAS[name] = tok
# Spacing only: positions (top, left, inset) place things, they are not spacing, and stay as drawn.
PROPS = r'(?:margin|padding|gap|row-gap|column-gap|scroll-margin|scroll-padding)(?:-[a-z-]+)?'
DECL = re.compile(r'(^|[;{\s])(' + PROPS + r')(\s*:\s*)([^;{}]+)', re.M)
NUM = re.compile(r'(?<![\w.#-])(-?)(\d*\.?\d+)(px|rem|em)\b')

def step(px):
    best = min(STEPS, key=lambda s: (abs(s - px), s))
    return 'var(--spectrum-spacing-%d)' % STEPS[best]

def token(px):
    # Past Spectrum's largest step (96px) the value is built from whole steps added together.
    if px <= 96: return step(px)
    parts = []
    while px > 96:
        parts.append(step(96)); px -= 96
    if px >= 1: parts.append(step(px))
    return 'calc(%s)' % ' + '.join(parts)

def fix_value(v):
    v = re.sub(r'var\(--space-(\w+)\)', lambda m: 'var(--spectrum-spacing-%s)' % ALIAS[m.group(1)] if m.group(1) in ALIAS else m.group(0), v)
    def num(m):
        sign, n, unit = m.group(1), float(m.group(2)), m.group(3)
        px = n * 16 if unit in ('rem', 'em') else n
        if px == 0: return '0'
        t = token(px)
        return 'calc(-1 * %s)' % t if sign else t
    return NUM.sub(num, v)

changed = 0
for root, _, files in os.walk('src'):
    for f in files:
        if not f.endswith('.css') or f in ('spectrum.css', 'tokens.css'): continue
        p = os.path.join(root, f)
        s = io.open(p, encoding='utf-8').read()
        n = DECL.sub(lambda m: m.group(1) + m.group(2) + m.group(3) + fix_value(m.group(4)), s)
        if n != s:
            changed += sum(1 for a, b in zip(s.splitlines(), n.splitlines()) if a != b)
            io.open(p, 'w', encoding='utf-8', newline='').write(n)
print(changed, 'lines changed')
