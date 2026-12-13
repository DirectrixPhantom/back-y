"""One-off pass: replace hard-coded colours and shadows in the CSS with Adobe Spectrum tokens."""
import io, re, sys, glob, json

spec = io.open('src/styles/spectrum.css', encoding='utf-8').read().split('@media')[0]
def tok(name):
    m = re.search(r'--spectrum-%s: ([^;]+);' % re.escape(name), spec)
    return m.group(1)
TB = {int(n): float(re.search(r'[\d.]+\)$', tok('transparent-black-%d' % n)).group(0)[:-1]) if n not in (1000,) else 1.0 for n in (25,50,75,100,200,300,400,500,600,700,800,900)}
TW = {int(n): float(re.search(r'[\d.]+\)$', tok('transparent-white-%d' % n)).group(0)[:-1]) for n in (25,50,75,100,200,300,400,500,600,700,800,900)}
GRAYS = {}
for n in (25,50,75,100,200,300,400,500,600,700,800,900,1000):
    r,g,b = map(int, re.findall(r'\d+', tok('gray-%d' % n))[:3]); GRAYS[n] = (r+g+b)/3

def nearest(table, a): return min(table, key=lambda k: abs(table[k]-a))
def hexlum(h):
    h = h.lstrip('#'); h = ''.join(c*2 for c in h) if len(h) in (3,4) else h
    r,g,b = int(h[0:2],16), int(h[2:4],16), int(h[4:6],16); return (r+g+b)/3

def rgb_repl(m):
    parts = re.findall(r'[\d.]+', m.group(0))
    r,g,b = map(float, parts[:3]); a = float(parts[3]) if len(parts) > 3 else 1.0
    if a >= 1: return 'var(--spectrum-gray-%d)' % min(GRAYS, key=lambda k: abs(GRAYS[k]-(r+g+b)/3))
    if (r+g+b)/3 > 200: return 'var(--spectrum-transparent-white-%d)' % nearest(TW, a)
    return 'var(--spectrum-transparent-black-%d)' % nearest(TB, a)

def hex_repl(m):
    h = m.group(0).lower()
    if h in ('#fff', '#ffffff'): return 'var(--spectrum-white)'
    if h in ('#000', '#000000'): return 'var(--spectrum-black)'
    return 'var(--spectrum-gray-%d)' % min(GRAYS, key=lambda k: abs(GRAYS[k]-hexlum(h)))

def shadow_repl(m):
    val = m.group(1)
    if 'var(' in val or not re.search(r'rgba?\(', val): return m.group(0)
    if 'inset' in val: new = 'inset 0 0 0 var(--spectrum-border-width-100) var(--spectrum-transparent-black-100)'
    else:
        blurs = [float(x) for x in re.findall(r'-?[\d.]+px\s+(-?[\d.]+)px\s+rgb', val.replace('0 ', '0px ').replace(' 0 ', ' 0px '))] or [0]
        y_blur = max(int(b) for b in re.findall(r'(\d+)px\s+rgb', val) or ['0'])
        new = 'var(--spectrum-drop-shadow-%s)' % ('emphasized' if y_blur <= 4 else 'elevated' if y_blur <= 14 else 'dragged')
    return 'box-shadow: %s;' % new

RGB = re.compile(r'rgba?\(\s*\d+[\s,]+\d+[\s,]+\d+(?:\s*[/,]\s*[\d.]+)?\s*\)')
HEX = re.compile(r'#[0-9a-fA-F]{3,8}\b')
changed = 0
for path in glob.glob('src/**/*.css', recursive=True):
    if path.replace('\\','/').endswith(('styles/spectrum.css', 'styles/tokens.css')): continue
    s = io.open(path, encoding='utf-8').read(); orig = s
    s = re.sub(r'box-shadow:\s*([^;{}]*);', shadow_repl, s)
    out = []
    for line in s.split('\n'):
        if 'gradient' in line and len(HEX.findall(line)) >= 3 and 'conic' in line or ('gradient' in line and len(HEX.findall(line)) >= 4):
            out.append(line); continue  # hue wheels and the any-colour swatch show every colour on purpose
        line = line.replace('#d8d0e2', 'var(--color-checker)')
        line = RGB.sub(rgb_repl, line)
        if not line.lstrip().startswith(('/*', '*')): line = HEX.sub(hex_repl, line)
        out.append(line)
    s = '\n'.join(out)
    if s != orig:
        io.open(path, 'w', encoding='utf-8', newline='').write(s); changed += 1
print('files changed:', changed)
