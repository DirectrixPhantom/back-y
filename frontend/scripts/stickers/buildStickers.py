"""Writes public/stickers/: a few of Doory's own CC0 graphic sets (drawn by backend/data/graphics) as SVG files plus
stickers.json, so Shapes & Stickers works on the static site. Run from the repo root: python frontend/scripts/stickers/buildStickers.py"""
import io, json, os, re, sys
sys.path.insert(0, os.path.join('backend', 'data'))
import graphics  # noqa: E402

SETS = [('speech-bubbles', 'Speech Bubbles', 'shape'), ('doodle-accents', 'Doodle Accents', 'graphic'), ('frames-badges', 'Frames & Badges', 'frame')]
OUT = os.path.join('frontend', 'public', 'stickers')
packs, items = [], []
for set_id, name, kind in SETS:
    files = graphics.render(set_id)
    for rel, svg in sorted(files.items()):
        path = os.path.join(OUT, set_id, rel)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        io.open(path, 'w', encoding='utf-8', newline='\n').write(svg)
        vb = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg)
        colors = sorted(set(c.lower() for c in re.findall(r'(?:fill|stroke)="(#[0-9a-fA-F]{3,6})"', svg)))
        stem = os.path.splitext(os.path.basename(rel))[0]
        items.append({'id': f'{set_id}/{rel[:-4]}', 'name': stem.replace('-', ' ').title(), 'kind': kind, 'style': '',
                      'pack': {'id': set_id, 'slug': set_id, 'name': name}, 'tags': [w for w in re.split(r'[-/]', rel[:-4]) if w],
                      'svg_url': f'stickers/{set_id}/{rel}', 'width': float(vb.group(1)) if vb else 200, 'height': float(vb.group(2)) if vb else 200,
                      'colors': colors, 'is_recolorable': bool(colors)})
    packs.append({'id': set_id, 'slug': set_id, 'name': name, 'kind': kind, 'thumbnail_url': None, 'element_count': len(files),
                  'license': 'CC0-1.0', 'license_url': 'https://creativecommons.org/publicdomain/zero/1.0/', 'attribution': '', 'source_url': 'https://github.com/shaongitbd/doory'})
io.open(os.path.join(OUT, 'stickers.json'), 'w', encoding='utf-8', newline='\n').write(json.dumps({'packs': packs, 'items': items}, separators=(',', ':')))
print([(p['name'], p['element_count']) for p in packs])
