"""Builds public/kit/: Yacermino's construction-kit pieces for the Characters and All Parts panels, plus the Themes.
Only the sheets in ComicMaker/Livia and ComicMaker/Other Characters for now (Jet 12-13: "let's just do livia stuff now.
and the 'other characters' folders. that's it."). Pieces are ComicApp's cut-outs of those sheets, copied as the
original PNGs (no re-encoding), with ComicApp's small thumbnails for the grids. Names are the sheet's own title and a
number: nothing is named or grouped by guesswork. Yacermino's posts say to assemble the pieces "in photoshop, the gimp,
or any other graphic program", moving, scaling and rotating each (Ctrl+T), so pieces are placed freely, no sockets.
Themes are Yacermino's background pictures whole, with their own backgrounds.
Run: python scripts/kit/buildKit.py <ComicApp folder> <ComicMaker folder>"""
import io, json, os, re, shutil, sys

APP, MAKER = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'kit')
SCENES = os.path.join(MAKER, 'Backgrounds and Environments')
FOLDERS = [('Livia', 'Livia'), ('Other Characters', 'Other Characters')]  # (panel name, ComicMaker folder)
# ComicApp's cutter fused these: several heads in one piece, two bodices, a boot stuck to a sword (checked on a
# contact sheet 12-13). Left out rather than recut.
FUSED = {'livia-barlow-05-006', 'livia-bust-000', 'asian-head-023', 'ninja-girl-kit-030', 'ninja-girl-kit-058',
         'villainess-head-000', 'villainess-head-003', 'villainess-head-004', 'villainess-head-007', 'villainess-head-008'}
THEMES = [('Castle', ['Castle', 'Castle corridor']), ('Inn', ['Inn']), ('Lake Placid', ['Lake Placid']), ('Remote Ruins', ['Remote Ruins'])]

def slug(s): return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
def title(s): return ' '.join(w if w.isupper() else w[:1].upper() + w[1:] for w in s.split())

man = json.load(io.open(os.path.join(APP, 'manifest.json'), encoding='utf-8'))
by_sheet = {}
for p in man['parts']: by_sheet.setdefault(p['sheet'], []).append(p)

os.makedirs(os.path.join(OUT, 'thumbs'), exist_ok=True)
parts, characters, themes = {}, [], []
for name, folder in FOLDERS:
    groups = []
    # Sheet titles are the file names before " - "; raw deviantArt download names (no " - ") are duplicates of titled ones.
    sheets = sorted({f.split(' - ')[0] for f in os.listdir(os.path.join(MAKER, folder)) if ' - ' in f}, key=str.lower)
    for sheet in sheets:
        cut = sorted((p for p in by_sheet.get(sheet, []) if p['id'] not in FUSED), key=lambda p: p['n'])
        if not cut: continue
        ids = []
        for i, p in enumerate(cut, 1):
            pid = p['id']
            parts[pid] = {'name': f'{title(sheet)} {i}', 'w': p['w'], 'h': p['h'], 'cat': p['category'], 'tags': [slug(name), slug(sheet)], 'thumb': f'thumbs/{pid}.png'}
            for src, dst in ((os.path.join(APP, 'parts', pid + '.png'), os.path.join(OUT, pid + '.png')), (os.path.join(APP, 'thumbs', pid + '.png'), os.path.join(OUT, 'thumbs', pid + '.png'))):
                if not os.path.exists(dst): shutil.copyfile(src, dst)
            ids.append(pid)
        groups.append({'name': title(sheet), 'parts': ids})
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
        parts[pid] = {'name': title(sheet), 'w': w, 'h': h, 'cat': 'Backgrounds', 'tags': [slug(name), 'background'], 'file': pid + ext}
        dst = os.path.join(OUT, pid + ext)
        if not os.path.exists(dst): shutil.copyfile(os.path.join(SCENES, f), dst)
        tname = 'thumbs/' + pid + ext
        if not os.path.exists(os.path.join(OUT, tname)):
            thumb = Image.open(os.path.join(SCENES, f)); thumb.thumbnail((480, 480))
            thumb.save(os.path.join(OUT, tname), **({'quality': 90} if ext == '.jpg' else {'optimize': True}))
        parts[pid]['thumb'] = tname
        ids.append(pid)
    themes.append({'slug': slug(name), 'name': name, 'parts': ids})

kit = {'characters': characters, 'themes': themes, 'parts': parts}
io.open(os.path.join(OUT, 'kit.json'), 'w', encoding='utf-8', newline='\n').write(json.dumps(kit, ensure_ascii=False, separators=(',', ':')))
# Files from an earlier kit that this one no longer uses, for the caller to send to the Recycle Bin.
keep = {'kit.json'} | {p.get('file', k + '.png') for k, p in parts.items()} | {p['thumb'] for p in parts.values()}
stale = [os.path.join('thumbs', f) if d else f for d in (0, 1) for f in os.listdir(os.path.join(OUT, 'thumbs') if d else OUT)
         if os.path.isfile(os.path.join(OUT, 'thumbs', f) if d else os.path.join(OUT, f)) and (('thumbs/' + f) if d else f) not in keep]
io.open(os.path.join(OUT, '..', '..', 'scripts', 'kit', 'stale.txt'), 'w', encoding='utf-8').write('\n'.join(stale))
print(len(parts), 'parts;', [(c['name'], [(g['name'], len(g['parts'])) for g in c['groups']]) for c in characters], len(stale), 'stale')
