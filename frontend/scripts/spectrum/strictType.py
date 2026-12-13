"""Puts all type on Adobe Spectrum tokens (Jet 2026-12-13, "hardcore spectrum"): font sizes are --spectrum-font-size-*
steps (BACK-Y's --text-* aliases and fluid clamp() sizes included), weights are --spectrum-*-font-weight, line heights
are --spectrum-line-height-100 (1.3) or -200 (1.5), and letter-spacing is dropped (Spectrum sets none for Latin text).
Run from frontend/: python scripts/spectrum/strictType.py"""
import io, os, re

SIZES = {10: 25, 11: 50, 12: 75, 14: 100, 16: 200, 18: 300, 20: 400, 22: 500, 25: 600, 28: 700, 32: 800, 36: 900, 40: 1000, 45: 1100, 51: 1200, 58: 1300, 65: 1400, 73: 1500}
size_tok = lambda px: 'var(--spectrum-font-size-%d)' % SIZES[min(SIZES, key=lambda s: (abs(s - px), -s))]
WEIGHT = {'100': 'light', '200': 'light', '300': 'light', '400': 'regular', 'normal': 'regular', '500': 'medium', '600': 'bold', '700': 'bold', 'bold': 'bold', '800': 'extra-bold', '900': 'black'}
weight_tok = lambda w: 'var(--spectrum-%s-font-weight)' % WEIGHT[w]
lh_tok = lambda n: 'var(--spectrum-line-height-%d)' % (100 if n < 1.4 else 200)
ALIAS = dict(re.findall(r'--text-(\w+):\s*(var\(--spectrum-font-size-\d+\))', io.open('src/styles/tokens.css', encoding='utf-8').read()))
LEAD = {'tight': 'var(--spectrum-line-height-100)', 'normal': 'var(--spectrum-line-height-200)'}

def fix_size(v):
    v = re.sub(r'var\(--text-(\w+)\)', lambda m: ALIAS.get(m.group(1), m.group(0)), v)
    # A fluid size becomes its largest step: Spectrum's own mobile scale already shrinks type on touch screens.
    v = re.sub(r'clamp\([^,]+,[^,]+,\s*(var\(--spectrum-font-size-\d+\))\s*\)', r'\1', v)
    return re.sub(r'(?<![\w.-])(\d*\.?\d+)(px|rem|em)\b', lambda m: size_tok(float(m.group(1)) * (16 if m.group(2) != 'px' else 1)), v)

def fix_lh(v):
    v = re.sub(r'var\(--leading-(\w+)\)', lambda m: LEAD.get(m.group(1), m.group(0)), v.strip())
    return lh_tok(float(v)) if re.fullmatch(r'\d*\.?\d+', v) else v

def fix_font(v):
    m = re.match(r'\s*(italic\s+)?(\d{3}|bold|normal)?\s*(\S+(?:\([^)]*\))?)\s*(?:/\s*(\S+?))?\s+(.+)$', v)
    if not m or v.strip() in ('inherit', 'initial', 'unset'): return v
    italic, w, size, lh, fam = m.groups()
    out = (italic or '') + (weight_tok(w) + ' ' if w else '') + fix_size(size)
    if lh: out += ' / ' + fix_lh(lh)
    return ' ' + out + ' ' + fam

DECL = re.compile(r'(^|[;{\s])(font-size|font-weight|line-height|letter-spacing|font)(\s*:)([^;{}]+)(;?)', re.M)
def fix(m):
    pre, prop, colon, val, semi = m.groups()
    if prop == 'font-size': val = ' ' + fix_size(val).strip()
    elif prop == 'font-weight': val = ' ' + (weight_tok(val.strip()) if val.strip() in WEIGHT else val.strip())
    elif prop == 'line-height': val = ' ' + fix_lh(val)
    elif prop == 'letter-spacing': return pre
    else: val = fix_font(val)
    return pre + prop + colon + val + semi

changed = 0
for root, _, files in os.walk('src'):
    for f in files:
        if not f.endswith('.css') or f in ('spectrum.css', 'tokens.css'): continue
        p = os.path.join(root, f); s = io.open(p, encoding='utf-8').read()
        n = DECL.sub(fix, s)
        n = re.sub(r'\n[ \t]*\n(?=[ \t]*\n)', '\n', n)
        if n != s:
            changed += 1; io.open(p, 'w', encoding='utf-8', newline='').write(n)
print(changed, 'files')
