"""Builds public/kit/: a few of Yacermino's construction-kit parts, copied as the original PNGs (no re-encoding),
plus kit.json for the Characters, Themes and All Parts panels. Add to CHARACTERS and THEMES to ship more.
Themes are Yacermino's background pictures whole, with their own backgrounds (not the kit's cut-outs).
Run: python scripts/kit/buildKit.py <ComicApp folder> <Yacermino Comic Builder/parts folder> <ComicMaker/Backgrounds and Environments>"""
import io, json, os, re, shutil, sys

APP, CURATED, SCENES = sys.argv[1], sys.argv[2], sys.argv[3]
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'kit')

CHARACTERS = ['Dona Miranda', 'Livia Barlow']  # hand-named sets in the Yacermino Comic Builder parts folder
THEMES = [('Castle', ['Castle', 'Castle corridor']), ('Inn', ['Inn']), ('Lake Placid', ['Lake Placid']), ('Remote Ruins', ['Remote Ruins'])]  # file name starts

def slug(s): return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
os.makedirs(OUT, exist_ok=True)
parts, characters, themes = {}, [], []

def ship(src, pid):
    dst = os.path.join(OUT, pid + '.png')
    if not os.path.exists(dst): shutil.copyfile(src, dst)

for name in CHARACTERS:
    cur = json.load(io.open(os.path.join(CURATED, slug(name), 'parts.json'), encoding='utf-8'))
    groups = []
    for g in cur['groups']:
        ids = []
        for p in g['parts']:
            pid = slug(p['id'])
            parts[pid] = {'name': p['name'], 'w': p['w'], 'h': p['h'], 'cat': g['name'], 'tags': [slug(name), slug(g['name'])]}
            if p.get('joint'): parts[pid]['joint'] = p['joint']
            if p.get('fits'): parts[pid]['fits'] = p['fits']
            ship(os.path.join(CURATED, '..', p['file'].replace('/', os.sep)), pid); ids.append(pid)
        groups.append({'name': g['name'], 'parts': ids})
    characters.append({'slug': slug(name), 'name': name, 'groups': groups})

from PIL import Image
files = sorted(os.listdir(SCENES))
for name, sheets in THEMES:
    ids = []
    for sheet in sheets:
        f = next(f for f in files if f.startswith(sheet + ' - '))
        ext = os.path.splitext(f)[1].lower()
        pid = 'scene-' + slug(sheet)
        w, h = Image.open(os.path.join(SCENES, f)).size
        parts[pid] = {'name': sheet.title(), 'w': w, 'h': h, 'cat': 'Backgrounds', 'tags': [slug(name), 'background'], 'file': pid + ext}
        dst = os.path.join(OUT, pid + ext)
        if not os.path.exists(dst): shutil.copyfile(os.path.join(SCENES, f), dst)
        # A small preview for the Themes grid only; the page always gets the original file above.
        os.makedirs(os.path.join(OUT, 'thumbs'), exist_ok=True)
        thumb = Image.open(os.path.join(SCENES, f)); thumb.thumbnail((480, 480))
        tname = 'thumbs/' + pid + ext
        thumb.save(os.path.join(OUT, tname), **({'quality': 90} if ext == '.jpg' else {'optimize': True}))
        parts[pid]['thumb'] = tname
        ids.append(pid)
    themes.append({'slug': slug(name), 'name': name, 'parts': ids})

kit = {'characters': characters, 'themes': themes, 'parts': parts}
io.open(os.path.join(OUT, 'kit.json'), 'w', encoding='utf-8', newline='\n').write(json.dumps(kit, ensure_ascii=False, separators=(',', ':')))
print(len(parts), 'parts;', [(c['name'], sum(len(g['parts']) for g in c['groups'])) for c in characters], [(t['name'], len(t['parts'])) for t in themes])
